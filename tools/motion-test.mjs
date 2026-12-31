import {drive,fullLock,wheelAngle,wheelbase,rearSlide,kmh,gauge,maxSpeed,motoren} from '../motion.mjs'
import assert from 'node:assert/strict'
const rest={turn:0,yawRate:0,speed:0,throttle:0,brakePressure:0}
const speed50=50/3.6
const dry={grip:1.01},wet={grip:1.01*.74},gravel={grip:.73,gravel:1},grass={grip:.57,off:1}
function advance(state,seconds,input,dt=.01){
 for(let j=0;j<Math.round(seconds/dt);j++){
  state=drive(state,{dt,accel:0,steer:0,...input})
  assert(Object.values(state).every(Number.isFinite))
 }
 return state
}
function stop(input,initial=speed50){
 let state={...rest,speed:initial},dist=0
 for(let j=0;j<900&&state.speed>0;j++){
  const prev=state.speed
  state=advance(state,.01,{accel:-1,...input})
  dist+=.005*(prev+state.speed)
 }
 assert.equal(state.speed,0)
 return dist
}
const distances=[dry,wet,gravel,grass].map(surface=>stop(surface))
assert(distances[0]<distances[1]&&distances[0]<distances[2]&&distances[1]<distances[3])
console.log('50-0 metres dry, wet, gravel, grass',distances)
const stops=[dry,wet,gravel,grass].map(surface=>stop(surface,100/3.6))
assert(Math.abs(stops[0]-34.3)<.15)
assert(stops.slice(1).every(d=>d>stops[0]))
assert(Math.abs(stop({...dry,braking:true,accel:0},100/3.6)-stops[0])<.01)
assert(stop({...dry,grade:.08})>distances[0])
assert(stop({...dry,grade:-.08})<distances[0])
console.log('100-0 metres dry, wet, gravel, grass',stops)
for(const v of [-9,0,30/3.6,speed50,100/3.6,130/3.6,maxSpeed]){
 const metres=Math.abs(v)*10
 assert.equal(kmh(v),Math.round(metres/10*3.6))
 assert(Math.abs(gauge(v)*motoren.base.top-kmh(v))<=.5)
}
assert(gauge(120/3.6)<gauge(maxSpeed))
for(const [id,motor] of Object.entries(motoren)){
 for(const fps of [30,60,120]){
  let s=rest,t=0
  const input={...dry,motor,accel:1,steer:0,dt:1/fps}
  while(s.speed*3.6<motor.doel&&t<40){s=drive(s,input);t+=input.dt}
  assert(Math.abs(t-motor.tijd)<.045,id+' sprint '+t)
  s=advance(s,120,input,input.dt)
  assert.equal(kmh(s.speed),motor.top)
  assert(Math.abs(gauge(s.speed,motor.top)-1)<1e-6)
  if(fps===60)console.log(id,t.toFixed(2),'s',kmh(s.speed),'km/h')
 }
}
const flat=advance(rest,5,{...dry,accel:1})
const field=advance(rest,5,{...grass,accel:1})
assert(field.speed>13&&field.speed<flat.speed)
const crossing=advance({...rest,speed:18},1,{...grass,accel:1})
assert(crossing.speed>16)
// Gras moet snelheid geleidelijk afbouwen bij een uitstap vanaf de weg.
const grassTop=advance(rest,45,{...grass,accel:1}).speed*3.6
const grassEntry=advance({...rest,speed:120/3.6,throttle:1},2,{...grass,accel:1}).speed*3.6
assert(grassTop>96&&grassTop<100)
assert(grassEntry>104&&grassEntry<109)
assert(stops[3]>57&&stops[3]<59)
const reverse=advance({...rest,speed:1},.33,{accel:-1})
assert.equal(reverse.speed,0)
assert(advance(reverse,.42,{accel:-1}).speed<-.4)
const sliding=advance({...rest,speed:15},.72,{...dry,steer:1,handbrake:true})
assert(sliding.lock>.96&&sliding.slip<-.22&&sliding.yawRate>1)
const recover=advance(sliding,.85,{accel:1})
assert(Math.abs(recover.slip)<.08&&Math.abs(recover.turn)<.01)
assert.equal(advance(flat,8,{accel:1,handbrake:true}).speed,0)
// Beide pedalen bedienen is iets anders dan een noodstop of een handrem.
for(const fps of [30,60,144]){
 const dt=1/fps
 const beide={burnout:true,braking:true}
 const stil=advance(rest,1,beide,dt)
 assert.equal(stil.speed,0)
 assert(stil.wheelspin>.99&&stil.brakePressure>.3&&stil.lock===0)
 assert.equal(advance(stil,1,{},dt).speed,0)
 const vertrek=advance(stil,.3,{accel:1},dt)
 assert(vertrek.speed>0&&vertrek.wheelspin>.35&&vertrek.yawRate===0)
 const weg=advance(stil,1,{accel:1},dt)
 assert(weg.speed>5&&weg.wheelspin===0)
 assert.equal(advance(stil,.15,{accel:-1},dt).speed,0)
 assert(advance(stil,1,{accel:-1},dt).speed<0)
 const achteruit=advance({...rest,speed:-4},.2,beide,dt)
 assert(achteruit.speed<0&&achteruit.wheelspin===0)
 for(const steer of [-1,1]){
  // De achterkant breekt uit en de auto beschrijft een kleine cirkel.
  const rond={...beide,steer}
  const donut=advance(stil,2,rond,dt)
  const straal=s=>s.speed/Math.abs(s.yawRate)
  assert(steer*donut.yawRate>1.5&&steer*donut.slip<-.5)
  assert(straal(donut)>1&&straal(donut)<2.5&&donut.wheelspin>.95)
  assert.equal(advance(donut,1.5,beide,dt).speed,0)
  // LT doseren, helemaal loslaten en weer aantrekken onder vol gas.
  const half=advance(donut,1,{...rond,accel:.5},dt)
  const ruim=advance(half,5,{accel:1,steer},dt)
  assert(donut.speed<half.speed&&half.speed<ruim.speed)
  assert(straal(donut)<straal(half)&&straal(half)<straal(ruim))
  assert(ruim.wheelspin>.6&&steer*ruim.slip<-.35&&steer*ruim.yawRate>.8)
  assert(straal(advance(ruim,1.5,rond,dt))<2.5)
  const recht=advance(ruim,1,{accel:1},dt)
  assert(recht.speed>ruim.speed&&recht.wheelspin===0&&Math.abs(recht.slip)<.04)
  assert.equal(advance(ruim,.1,{...rond,handbrake:true},dt).wheelspin,0)
  assert(advance(donut,1,{...rond,steer:-steer},dt).yawRate*steer<0)
  const drift=advance({...rest,speed:15},.85,{...beide,steer},dt)
  assert(drift.speed>8&&drift.speed<15&&steer*drift.slip<-.25)
  const herstel=advance(drift,1.5,{},dt)
  assert(herstel.wheelspin===0&&Math.abs(herstel.slip)<.04)
 }
 for(const input of [{braking:true},{accel:-1},{handbrake:true,accel:1}])
  assert.equal(advance({...rest,speed:15},.5,input,dt).wheelspin,0)
}

const left=advance({...rest,speed:11},.6,{steer:1})
const right=advance({...rest,speed:11},.6,{steer:-1})
assert(left.yawRate>0&&Math.abs(left.yawRate+right.yawRate)<1e-5)
const corner=dt=>advance(advance(rest,2,{accel:1},dt),3,{accel:1,steer:.4},dt)
const a=corner(1/60),b=corner(1/120)
assert(a.speed>20&&a.speed<37&&a.yawRate>0&&a.speed*a.yawRate<9.91)
assert(Math.abs(a.speed-b.speed)<.15&&Math.abs(a.yawRate-b.yawRate)<.01)
// At full lock the outer front tyre traces the nominal kerb circle.
const parking=advance(rest,1.5,{steer:1})
assert.equal(parking.turn,fullLock)
const creep=advance({...parking,speed:1.3},.01,{steer:1})
const back=advance({...parking,speed:-1.3},.01,{steer:1})
assert(Math.abs(creep.yawRate+back.yawRate)<1e-6)
assert(rearSlide(creep.speed,creep.slip,creep.yawRate)<1e-6)
const r=creep.speed*Math.cos(creep.slip)/creep.yawRate
const diameter=2*Math.hypot(r+.84,wheelbase)+.245
assert(Math.abs(diameter-11.7)<.01)
for(const x of [-.84,.84]){
 assert(Math.abs(wheelbase/Math.tan(wheelAngle(creep.turn,x))-x-r)<.001)
}
// Integrate a 100 ms correction with the speed held at 50 km/h.
function correction(fps,sensitivity=1){
 let state=rest,heading=0
 for(let i=0;i<fps;i++){
  const prev=state.yawRate
  state=drive({...state,speed:speed50},{dt:1/fps,accel:0,steer:i<fps/10?1:0,sensitivity,...dry})
  heading+=(prev+state.yawRate)*.5/fps
  if(i>=fps*.35)assert(Math.abs(state.yawRate)<.02)
 }
 return heading*180/Math.PI
}
const tap=correction(120)
assert(tap>.3&&tap<.7)
for(const fps of [30,60,90])assert(Math.abs(correction(fps)-tap)<.035)
assert(correction(60,.55)<tap&&correction(60,1.6)>tap)
const partial=steer=>advance({...rest,speed:speed50},.5,{steer,analog:true})
assert(partial(.2).yawRate>0&&partial(.2).yawRate<partial(.5).yawRate*.5)
assert(advance(left,.48,{steer:-1}).yawRate<0)
// Measure travel direction, including slip. Hold full throttle throughout.
function snelleBocht(kmh,steer=1,fps=60,analog=false,weg=dry){
 let s={...rest,speed:kmh/3.6,throttle:1},hoek=0
 for(let j=0;j<2*fps;j++){
  const prev=s.yawRate
  s=advance(s,1/fps,{steer,analog,accel:1,...weg},1/fps)
  hoek+=(prev+s.yawRate)*.5/fps
  assert(Math.abs(s.slip)<.19)
 }
 return (hoek+s.slip)*180/Math.PI
}
for(const kmh of [80,100,120,150]){
 const angle=snelleBocht(kmh)
 assert(angle>4300/kmh&&angle<6300/kmh)
 assert(Math.abs(angle+snelleBocht(kmh,-1,30))<.25)
 assert(snelleBocht(kmh,1,60,true)>angle*.95)
 assert(snelleBocht(kmh,1,60,false,wet)<angle)
 console.log(kmh,'km/h, 2 s turn',angle.toFixed(1),'deg')
}
for(const k of [80,100,120,150,170])for(const fps of [30,60,120])for(const sensitivity of [.55,1,1.6]){
 let s={...rest,speed:k/3.6,throttle:1}
 for(let i=0;i<fps*3;i++){
  s=drive(s,{accel:1,steer:i<fps?1:i<fps*2?-1:0,dt:1/fps,sensitivity})
  assert(Math.abs(s.slip)<.19)
  if(i===2*fps-1)assert(s.yawRate<0)
 }
 assert(Math.abs(s.yawRate)<.01,JSON.stringify({k,fps,sensitivity,yaw:s.yawRate}))
}
console.log("45 steering and recovery runs OK")
// Compare the direction of travel at release to the settled direction.
for(const km of [50,70,90,120,150]){
 let s={...rest,throttle:1},angle=0,release
 for(let i=0;i<260;i++){
  const prev=s.yawRate
  s=drive({...s,speed:km/3.6},{...dry,dt:.005,accel:1,steer:i<60?1:0})
  angle+=.0025*(prev+s.yawRate)
  if(i===59)release=angle+s.slip
 }
 const after=(angle+s.slip-release)*180/Math.PI
 assert(Math.abs(after)<1.5)
 assert(angle>.025&&angle<.07)
 console.log(km,'km/h, 300 ms steering: degrees after release',after.toFixed(2))
}
const bend=surface=>advance({...rest,speed:speed50},1,{steer:1,...surface})
assert(bend(dry).yawRate>bend(wet).yawRate)
console.log('Turning diameter (m)',diameter,'100 ms tap at 50 km/h (deg)',tap)
console.log('5 s full throttle km/h',{asphalt:flat.speed*3.6,grass:field.speed*3.6},'slide degrees',sliding.slip*180/Math.PI)
