// Units are metres, radians and seconds. Positive acceleration is forward.
// Sprint op droog vlak asfalt, topsnelheid in km/h. De laatste twee
// parameters bepalen de trekkracht bij vertrek en de afname bij snelheid.
const motor=(type,top,tijd,kracht,knik,doel=100)=>({type,top,tijd,kracht,knik,doel})
export const motoren={
 base:motor('Turbo',260,3.2,10.251,40),
 sport:motor('Turbo S',260,2.8,11.615,45),
 turbo:motor('3.0 Turbo',250,5.5,6.417,26),
 gtr:motor('V6 Twin Turbo',315,2.9,11.020,46),
 supra:motor('2JZ Twin Turbo',280,4.6,7.265,32),
 ferrari:motor('4.5 V8',325,3.4,9.468,40),
 p1:motor('V8 Hybrid',350,2.5,13.764,52),
 veyron:motor('W16 Super Sport',415,2.5,13.669,54),
 gemera:motor('Hybrid AWD',385,2.6,12.182,51),
 amg:motor('4.0 V8 Biturbo',325,3.2,10.023,42),
 nsx:motor('3.0 V6 VTEC',270,5.9,5.918,26),
 golf:motor('1.4 TSI 125',204,9.1,4.732,16),
 '208':motor('PureTech 100',188,9.9,4.435,16),
 a4:motor('1.8 T quattro',223,8.9,4.626,17),
 clio:motor('TCe 90',182,12.2,3.740,15),
 '500':motor('500 L · 1968',95,29.1,1.837,10,80)
}
export const maxSpeed=motoren.base.top/3.6
export const kmh=speed=>Math.round(Math.abs(speed)*3.6)
export const gauge=(speed,top=motoren.base.top)=>Math.min(1,Math.abs(speed)*3.6/top)
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const lerp=(a,b,t)=>a+(b-a)*t
// Distances from the origin of the rendered car to its wheel centres.
// Target kerb-to-kerb 11.7 m, 245 mm front tyre, no rear steering.
// Porsche Taycan Turbo data sheet, see LEESMIJ.md.
const front=1.48027,rear=1.4031
export const wheelbase=front+rear
const radius=Math.sqrt((11.7/2-.245/2)**2-wheelbase**2)-.84
export const fullLock=Math.atan(wheelbase/radius)
export const rearSlide=(speed,slip,yawRate)=>Math.abs(speed*Math.sin(slip)-rear*yawRate)/Math.max(1,Math.abs(speed))
export const steeringWheel=angle=>angle*(15.5-3.1*Math.min(1,Math.abs(angle)/fullLock))
export const wheelAngle=(angle,x)=>Math.atan2(Math.tan(angle),1+x*Math.tan(angle)/wheelbase)
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}

// Limit the driver's steering demand with speed, leaving full parking lock.
// A key press winds the wheel progressively. Short taps start gently and
// unwinding to neutral is faster than applying the same amount of lock.
function steeringLimit(v){
 return fullLock/Math.hypot(1,Math.max(0,v*v-2)/59)+.013*smooth((v-8)/18)
}
function rack(turn,limit,steer,dt,sensitivity,analog,fast,v,lock){
 const command=analog?steer*(.66+.34*Math.abs(steer))**(1/sensitivity):steer
 const target=limit*command*(1+.79*fast*command*command)
 const unwinding=turn*target<0||Math.abs(turn)>Math.abs(target)
 const fraction=Math.min(1,Math.abs(turn)/limit)
 const road=smooth((v-3)/7)*(1-lock)
 const rate=unwinding?Math.min(3,limit*(6.5+road*9.5+7*fast)):
  Math.min(1.95,Math.min(.79+.75*fraction,limit*(analog?5.7+4*fast:2.65+1*fast+.32*fraction))*sensitivity)
 const diff=target-turn
 return turn+clamp(diff,-rate*dt,rate*dt)
}

// Axle forces per unit mass in the car's frame. Slip is measured at each
// contact patch, so countersteering and rear lock need no scripted yaw.
function corner(speed,turn,slip,yawRate,grip,load,lock,grass,loose,dt,slide){
 const v=Math.abs(speed)
 if(v<.001)return {slip:0,yawRate:0}
 const tan=Math.tan(turn)
 const rollingSlip=Math.atan(rear*tan/wheelbase)
 const rollingYaw=speed*Math.cos(rollingSlip)*tan/wheelbase
 // Rolling constraints at parking speeds. Blend into tyre forces as speed
 // builds. Reverse uses the same wheel geometry and a grip-limited arc.
 const friction=9.81*grip*Math.sqrt(Math.max(.23,1-load*load))
 const rolling=(1-smooth((speed-3.3)/3.7))*(1-slide)
 const dynamic=1-rolling-slide
 let lowYaw=clamp(rollingYaw,-friction/v,friction/v)
 let lowSlip=Math.asin(clamp(rear*lowYaw/speed,-1,1))
 if(slide){
  // Bij doorslaan zwaait de achteras om de geremde vooras. Met meer
  // vaart wordt de cirkel groter en neemt de drifthoek geleidelijk af.
  const stuur=clamp(turn/steeringLimit(v),-1,1)
  const draai=Math.min(v/1.7,2,9.81*grip/v)
  const aandeel=slide/(rolling+slide)
  // Bij tegensturen verandert de rijrichting trager dan de voorwielen.
  const hoek=-stuur*lerp(.88,.55,smooth((v-3.3)/4.7))
  const stap=dt*14*grip/v
  lowYaw=lerp(lowYaw,stuur*draai,aandeel)
  lowSlip=lerp(lowSlip,clamp(hoek,slip-stap,slip+stap),aandeel)
 }
 if(dynamic<=0)return {slip:lowSlip,yawRate:lowYaw}
 const stiffness=1-.28*grass-.14*loose
 const F=friction*(rear/wheelbase+.126*lock),R=friction*front/wheelbase
 const vx=speed*Math.cos(slip),vy=speed*Math.sin(slip)
 const alphaF=turn-Math.atan2(vy+front*yawRate,vx)
 const alphaR=-Math.atan2(vy-rear*yawRate,vx)
 // Let the rear axle pull the car straight once the handbrake releases.
 // Reduce front demand while the rear is sliding out, keeping countersteer.
 const recovery=smooth((Math.abs(alphaR)-.066)/.2)*(1-lock)
 const assist=alphaR*alphaF>0?recovery:0
 const frontForce=F*Math.tanh(alphaF*13.8*stiffness)*(1-.82*assist)
 const rearForce=R*Math.tanh(alphaR*17*stiffness)*(1-.91*lock)
 const moment=front*frontForce*Math.cos(turn)-rear*rearForce
 const side=frontForce*Math.cos(turn-slip)+rearForce*Math.cos(slip)
 // Approximate squared yaw radius of gyration. Damping adds stability
 // in a large slide and fades as the tyres recover.
 // Settle the chassis when the rack returns to centre at speed.
 const centre=smooth((v-15)/12)*(1-smooth(Math.abs(turn)/steeringLimit(v)/.46))*(1-lock)*(1-grass)*(1-loose)
 const settling=centre*(4+14*smooth(slip*yawRate/.00025))
 const damping=(.15+.34*lock+1.95*smooth((Math.abs(slip)-.24)/.42)+3.45*recovery+settling)*yawRate
 const nextYaw=yawRate+dt*(moment/2.34-damping)
 const nextSlip=slip+dt*(side/speed-(nextYaw+yawRate)*.5)
 const response=Math.exp(-dt*22*(1-dynamic)/dynamic)
 return {slip:lerp(lowSlip,clamp(nextSlip,-1.02,1.02),response),
         yawRate:lerp(lowYaw,nextYaw,response)}
}

// Signed speed follows the direction of travel. Slip is the difference
// between that direction and the chassis, also in reverse.
export function drive(state,input){
 // Small stable tyre steps, also when the GPU misses a frame.
 const n=Math.max(1,Math.ceil(input.dt*180-1e-8))
 const h=input.dt/n
 for(let j=0;j<n;j++)state=step(state,input,h)
 return state
}
function step(state,input,dt){
  let {turn,yawRate,speed,throttle,brakePressure,slip=0,lock=0,hold=0,wheelspin=0}=state
  const {accel,steer,grade=0,grip=.99,braking=false,handbrake=false}=input
  const grass=Number(input.off||0),loose=Number(input.gravel||0)
  const v=Math.abs(speed),friction=9.81*grip
  const approach=(v,t,rate)=>lerp(v,t,1-Math.exp(-rate*dt))
  const limit=steeringLimit(v),fast=handbrake?0:smooth((v-11)/13)*(1-lock)
  turn=rack(turn,limit,steer,dt,(input.sensitivity??1)*(handbrake?1.7:1),input.analog??false,fast,v,lock)
  // De voorrem houdt de auto vast terwijl de achterwielen doorslaan.
  // Eerst afremmen bij achteruitrijden. De handrem heeft altijd voorrang.
  const burnout=input.burnout&&!handbrake&&speed>=0
  const gas=clamp(accel,0,1)
  const instuur=smooth((Math.abs(turn)/limit-.06)/.5)
  const langzaam=1-smooth((v-8.5)/2)
  // Alleen bestaande wielspin vasthouden op gas. Bij rechtuit wegrijden
  // is er nog even tijd om in te sturen voordat de banden weer pakken.
  const doorrijden=wheelspin>0&&speed>=0&&gas>0&&!braking&&!handbrake
  if(burnout)wheelspin=approach(wheelspin,1,8)
  else if(doorrijden){
   const doel=wheelspin>.25?.8*gas*instuur*langzaam:0
   wheelspin=clamp(doel,wheelspin-dt*1.35,wheelspin+dt*3)
  }else wheelspin=Math.max(0,wheelspin-dt*3)
  if(wheelspin<.001||handbrake||speed<0)wheelspin=0
  const slide=langzaam*smooth((wheelspin-.06)/.66)
  const opposite=accel*speed<0
  if(!accel||accel*speed>0)hold=0
  if(opposite)hold=.23
  else if(!speed)hold=Math.max(0,hold-dt)
  if(burnout)hold=.23
  else if(wheelspin&&accel>0)hold=0
  const brake=burnout?.4*(1-gas):Math.max(Number(braking||!!input.burnout),opposite?Math.abs(accel):0)
  lock=approach(lock,handbrake?1:0,handbrake?16:10.5)
  if(lock<.001)lock=0
  throttle=approach(throttle,brake||hold||handbrake?0:accel,brake||handbrake?35:7.6)
  brakePressure=approach(brakePressure,brake,brake?21:13)
  const motor=input.motor??motoren.base
  const top=motor.top/3.6
  const weerstand=.16+.00028*v*v
  const kracht=weerstand+motor.kracht*(1-.94*(v/top)**2)/Math.hypot(1,v/motor.knik)
  const request=throttle*(throttle>0?kracht:3.9)
  // Full dry service brake calibrated to the 34.3 m cold stop from
  // 100 km/h (AUTO ZEITUNG 10/2020). Loose surfaces remain grip limited.
  const brakeGrip=friction*(1+.154*(1-grass-loose)*smooth((grip-.75)/.26))
  const brakeForce=Math.max(Math.min(brakeGrip,brakePressure*11.44),lock*Math.min(friction,6.65))
  const drag=grass*(.49+.041*v+.0017*v*v+.009*Math.max(0,v-11)**2)+loose*(.19+.023*v)
  // The off-road speed limiter is not extra braking power.
  const rolling=weerstand+lerp(drag,Math.min(drag,.72),brakePressure)
  const regen=!accel&&!brake&&!handbrake?1.22:0
  const demand=clamp(v*v*Math.abs(Math.tan(turn))/wheelbase/friction,0,1)
  // Reduce power in a turn before reaching the total tyre friction limit.
  const traction=friction*(motor.kracht>9?1+.19*(1-grass-loose)*smooth((grip-.8)/.21):1)*Math.sqrt(1-.65*demand*demand)
  const rearSkid=rearSlide(speed,slip,yawRate)*v
  // Arcade corner assist builds with actual rack travel. Keep small corrections,
  // low-speed manoeuvres, loose surfaces and handbrake slides unassisted.
  const assist=fast*smooth((Math.abs(turn)/limit-.32)/.93)*(1-lock)*(1-grass)*(1-loose)
  const push=brake||hold||handbrake?0:clamp(request,-traction,traction)*(1-.85*smooth((rearSkid-.8)/2.8))*(1-.88*assist)
  const resist=brakeForce+rolling+regen+rearSkid*.29+assist*1.65*(1-brake)
  let next=speed+dt*(push+4.905*grade)
  next=Math.sign(next)*Math.max(0,Math.abs(next)-dt*resist)
  if((brake||handbrake||hold)&&(next*speed<=0||Math.abs(next)<.045))next=0
  if(slide&&(doorrijden||burnout)&&(gas||instuur)){
   // Gas min rem bepaalt hoeveel de auto vooruit mag rollen. Vanuit
   // stilstand blijft hij zonder stuuruitslag op zijn plek bij volle rem.
   const doel=lerp(3.35*instuur,8,gas)
   const aandrijving=clamp((doel-speed)*3.2,-5.5,Math.min(motor.kracht,friction*.82))
   next=lerp(next,speed+aandrijving*dt,slide)
  }
  speed=clamp(next,-9,top)

  const used=clamp((Math.abs(push)+brakePressure*10)/friction,0,1)
  const highSpeed=smooth((v-16)/12)
  ;({slip,yawRate}=corner(speed,turn,slip,yawRate,grip*(1+(.54+.16*highSpeed)*assist),used,Math.max(lock,wheelspin),grass,loose,dt,slide))
  // Ease off steering assistance during a slide. Keep parking geometry intact.
  if(!handbrake&&!burnout&&(!steer||steer*yawRate<0)){
   const ease=Math.exp(-dt*9*smooth((v-4)/8)*(1-lock)*(1-grass*.6-loose*.35))
   yawRate*=ease;slip*=Math.sqrt(ease)
  }
  return {turn,yawRate,speed,throttle,brakePressure,slip,lock,hold,wheelspin}
}
