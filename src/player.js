import {gait,strideLength} from './gait.js'
import {herhaalDownload} from './spelverzoek.js'
import {streetModel} from './urban.js'
import * as T from 'three'
import {localHoodie,samHead,outfit} from './streetwear.js'
import {boHead} from './bo.js'
import {loadAvatar,loadClipSet} from 'rocketbox-threejs'

const {clamp,lerp,smoothstep}=T.MathUtils
const tau=Math.PI*2
const approach=(a,b,rate,dt)=>lerp(a,b,1-Math.exp(-rate*dt))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const V=T.Vector3,Q=T.Quaternion

export async function makePlayer(scene,ground,footstep,id="18",local=true,lod="high"){
 let entry=null
 const base=({bo:'18',urban:'18',milan:'18',finn:'12',joep:'07'})[id]||id
 const [avatar,clips]=await Promise.all([
  herhaalDownload(()=>loadAvatar({id:'Male_Adult_'+base,lod})),
  herhaalDownload(()=>loadClipSet('rocketbox-anims-male.glb'))
 ])
 const rig=avatar.scene
 const root=new T.Group()
 root.add(rig);scene.add(root)
 const bones={}
 rig.traverse(o=>{
  if(o.isBone)bones[o.name]=o
  if(o.isMesh){
   o.castShadow=o.receiveShadow=true;o.frustumCulled=false
   o.material.envMapIntensity=.58
   if(id!=='urban'){
    o.material=o.material.clone()
    if(o.material.name.endsWith('_body')){
     if(id==='18'||id==='bo')localHoodie(o.material,id==='bo')
     else outfit(o,id)
    }
    if(o.material.name.endsWith('_head'))samHead(o.material)
   }
   if(o.material.map)o.material.map.anisotropy=4
  }
 })
 const mixer=new T.AnimationMixer(rig)
 const action=name=>{
  const clip=clips.clipFor(name,avatar).clone()
  if(name==='walk'){
   const t=clip.tracks.find(track=>track.name==='Bip01_Pelvis.position')
   for(let j=2;j<t.values.length;j+=3)t.values[j]=0
  }
  return mixer.clipAction(clip).play().setEffectiveWeight(0)
 }
 const idle=action('idle'),look=action('idle_look_around'),walk=action('walk'),wave=action('wave')
 // Save the mixed pose before applying the contact and stride corrections.
 const rest=Object.values(bones).map(b=>[b,b.position.clone(),b.quaternion.clone()])
 const seatedRest=rest.map(([b,p,q])=>[b,p.clone(),q.clone()])
 const bone=name=>avatar.getBone('Bip01 '+name)
 Object.assign(bones,{hips:bone('Pelvis'),head:bone('Head'),neck:bone('Neck'),spine:bone('Spine1')})
 if(id==='bo')await boHead(rig,bones.head)
 for(const s of ['L','R'])for(const [key,name] of Object.entries({thigh:'Thigh',calf:'Calf',toe:'Toe0',foot:'Foot',upperarm:'UpperArm',forearm:'Forearm'}))bones[key+'_'+s]=bone(s+' '+name)
 const skin=id==='urban'?await streetModel(root,rig,bones,bone,ground):null
 // De naam van een expressie is stabiel over de verschillende gezichten.
 const gezichten=[]
 rig.traverse(m=>{
  if(m.morphTargetDictionary?.AK_09_EyeBlinkLeft!==undefined&&m.visible)gezichten.push(m)
 })
 const startGezicht=performance.now()*.001+Math.random()*12
 function expressie(groet,inspanning){
  rig.userData.groet=groet
  const t=performance.now()*.001+startGezicht,u=t%12.47
  const oog=1-smoothstep(Math.min(Math.abs(u-2),Math.abs(u-5.3),Math.abs(u-10.61)),.014,.102)
  for(const m of gezichten){
   const zet=(naam,f)=>{
    const i=m.morphTargetDictionary[naam]
    if(i!==undefined)m.morphTargetInfluences[i]=f
   }
   zet('AK_09_EyeBlinkLeft',oog);zet('AK_10_EyeBlinkRight',oog)
   zet('AK_03_BrowInnerUp',.047+.036*Math.cos(t*1.59)+.12*groet)
   zet('AK_19_EyeSquintLeft',.12*inspanning);zet('AK_20_EyeSquintRight',.12*inspanning)
   zet('AK_44_MouthSmileLeft',.055+.42*groet);zet('AK_45_MouthSmileRight',.054+.37*groet)
  }
 }
 const waveDuration=wave.getClip().duration
 const save=()=>rest.forEach(([b,p,q])=>{p.copy(b.position);q.copy(b.quaternion)})
 const restore=()=>rest.forEach(([b,p,q])=>{b.position.copy(p);b.quaternion.copy(q)})
 const blob=new T.Mesh(new T.PlaneGeometry(1.05,.78),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{opacity:{value:.65}},
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 coord;uniform float opacity;void main(){gl_FragColor=vec4(.009,.008,.006,opacity*(1.-smoothstep(.0,.5,length(coord-.5))));}'
 }))
 blob.rotation.x=-Math.PI*.5;scene.add(blob)
 const displacement=new V(),direction=new V(),from=new V(),to=new V(),temp=new Q(),parentQ=new Q()
 // Aim a joint in the character's sagittal plane, retaining its original twist.
 function aim(name,angle,out,weight,orientation=root.quaternion){
  const bone=bones[name]
  bone.updateWorldMatrix(true,false)
  bone.parent.getWorldQuaternion(parentQ)
  from.set(1,0,0).applyQuaternion(bone.quaternion)
  if(name.startsWith("foot"))angle-=.93
  to.set(out,-Math.cos(angle),Math.sin(angle)).normalize()
   .applyQuaternion(orientation).applyQuaternion(parentQ.invert())
  temp.setFromUnitVectors(from,to).multiply(bone.quaternion)
  bone.quaternion.slerp(temp,weight)
 }
 let vx=0,vz=0,lift=0,vertical=0,landing=0,face=0,phase=0,move=0,duck=0,idleTime=0,waving=0,air=0
 let fenceDistance=Infinity,cameraRise=0,cameraYaw=0,elevation=.16,distance=3.36,first=false,compressed=3.36
 let sprinting=false,crouched=false,run=0,bank=0
 let windup=0,prepTime=0,flight=0,duration=0,approachSpeed=0,lead=1,vaulting=false
 const pulse=(t,peak)=>smoothstep(t,0,peak)*(1-smoothstep(t,peak,1))
 const orientation=new Q()
 let worp,kanon,mikken=false,schouder=0,ballon
 function mik(aan){
  mikken=aan
  if(aan&&!ballon){
   ballon=new T.Group()
   const bol=new T.Mesh(new T.SphereGeometry(.112,22,14),new T.MeshStandardMaterial({color:0x159cff,roughness:.19}))
   bol.scale.y=1.14;ballon.add(bol)
   const tuit=new T.Mesh(new T.ConeGeometry(.033,.048,10),bol.material)
   tuit.position.y=-.14;ballon.add(tuit)
   root.add(ballon)
  }
  if(ballon)ballon.visible=aan&&!worp
  if(aan)waving=0
 }
 function gooi(soort,yaw,hoek){
  if(soort==='vuurwerk')return
  if(!kanon){
   kanon=new T.Group()
   for(const [h,r,k,z] of [[.42,.065,0x2454ca,0],[.09,.068,0xff4488,.04],[.06,.078,0xffcf30,.2],[.005,.065,0x201c42,.232], [.05,.067,0x45fff2,-.11]]){
    const ring=new T.Mesh(new T.CylinderGeometry(r,r,h,18),new T.MeshStandardMaterial({color:k}))
    ring.position.z=z;ring.rotation.x=Math.PI/2;kanon.add(ring)
   }
   root.add(kanon)
  }
  kanon.visible=false
  worp={soort,yaw,hoek,t:0}
 }
 function handeling(dt){
  if(!worp){
   if(mikken){
    root.getWorldQuaternion(orientation)
    const h=1.53-.18*duck
    ballon.position.set(-.29,h+.1,-.055)
    grab('R',root.localToWorld(wrist.set(-.29,h,-.12)),1)
    grab('L',root.localToWorld(wrist.set(.29,h-.28,.38)),.84)
   }
   return
  }
  const {soort,yaw,hoek}=worp,schiet=soort==='confetti'
  const f=(worp.t+=dt)/(schiet?.81:.48)
  kanon.visible=schiet&&f<.83
  if(f>=1){worp=null;return}
  const gewicht=1-smoothstep(f,.58,1),draai=wrap(yaw-face)*gewicht
  root.rotation.y+=draai
  root.getWorldQuaternion(orientation)
  const h=schiet?1.31+hoek*.29:1.75-.82*f
  const d=schiet?.55-.085*Math.sin(Math.min(1,f*3)*Math.PI):.45+.12*Math.sin(f*Math.PI)
  kanon.position.set(-.27,h+.055,d+.06);kanon.rotation.x=-hoek-.18-.14*(1-f)
  grab('R',root.localToWorld(wrist.set(-.27,h,d)),gewicht)
  if(schiet)grab('L',root.localToWorld(wrist.set(-.14,h-.06,d+.09)),gewicht)
 }
 function wegleggen(){worp=null;if(kanon)kanon.visible=false;mik(false);schouder=0}
 // Passagiers blijven in wereldcoördinaten. Zo blijft het personage ook bestaan
 // als het automodel van een andere speler wordt vervangen of verwijderd.
 function sit(x,y,z,yaw,bank,zichtbaar=true){
  wegleggen()
  if(root.parent!==scene)visible(true)
  root.position.set(x,y,z);root.rotation.set(0,yaw+Math.PI,0);root.scale.setScalar(bank?1:.935)
  root.visible=zichtbaar;blob.visible=false
  for(const [b,p,q] of seatedRest){b.position.copy(p);b.quaternion.copy(q)}
  bones.hips.position.set(0,bank?.583:.445,0)
  bones.spine.rotateZ(-.07);bones.neck.rotateZ(.09)
  expressie(0,0)
  for(const side of [-1,1]){
   const suffix=side===1?'_L':'_R'
   aim('thigh'+suffix,bank?1.54:1.75,side*.14,1)
   aim('calf'+suffix,bank?.11:.53,-side*.035,1)
   aim('foot'+suffix,bank?1.12:1.37,side*.05,1)
   aim('upperarm'+suffix,.15,side*.13,1)
   aim('forearm'+suffix,1.02,-side*.19,1)
  }
  if(skin)skin.seat(0,bank)
 }
 function driveSeat(car,turn,cockpit){
  wegleggen()
  if(root.parent!==car)car.add(root)
  const instap=car.userData.instap
  root.position.set(-.37,0,instap?.stoel??.102);root.rotation.set(0,Math.PI,0);root.scale.setScalar(instap?.91:.955)
  root.visible=!cockpit&&(!car.userData.verkeersmodel||car.name==='ferrari')
  expressie(0,0)
  if(skin){skin.seat(turn);return}
  // The original Rocketbox skeleton. Aim each limb in car space
  // from a neutral pose, without modifying the saved walking animation.
  for(const [b,p,q] of seatedRest){b.position.copy(p);b.quaternion.copy(q)}
  root.getWorldQuaternion(orientation)
  bones.hips.position.set(0,instap?.342:.442,0)
  bones.spine.rotateZ(-.105)
  bones.neck.rotateZ(.1)
  bones.head.rotateX(turn*.38)
  for(const s of [-1,1]){
   const suffix=s===1?'_L':'_R'
   aim('thigh'+suffix,1.73,s*.1,1,orientation)
   aim('calf'+suffix,.59,-s*.035,1,orientation)
   aim('foot'+suffix,1.4,s*.03,1,orientation)
   aim('upperarm'+suffix,.71+s*turn*.34,s*.055,1,orientation)
   aim('forearm'+suffix,2.06+s*turn*.32,-s*.15,1,orientation)
  }
 }
 function approachDoor(dt,x,z,rotation,speed){
  wegleggen()
  if(root.parent!==scene)scene.add(root)
  root.visible=blob.visible=true
  root.position.set(x,ground(x,z),z)
  root.rotation.y+=wrap(rotation-root.rotation.y)*(1-Math.exp(-16*dt))
  blob.position.set(x,ground(x,z)+.021,z)
  crouched=false;duck=waving=landing=0
  pose(dt,speed,0,false)
 }
 // Entry and exit share a trajectory in door-local time. Right leg goes in
 // first, then the pelvis moves across the sill and the left foot follows.
 const wrist=new V(),elbow=new V(),shoulder=new V(),reach=new V(),bend=new V()
 function grab(side,target,weight){
  const upper=bones['upperarm_'+side],fore=bones['forearm_'+side],hand=bone(side+' Hand')
  upper.getWorldPosition(shoulder)
  const lengthA=fore.position.length(),lengthB=hand.position.length()
  reach.subVectors(target,shoulder)
  const dist=clamp(reach.length(),Math.abs(lengthA-lengthB)+.01,lengthA+lengthB-.005)
  reach.normalize()
  bend.set(side==='L'?.6:-.6,-1,-.28).applyQuaternion(orientation)
  bend.addScaledVector(reach,-bend.dot(reach)).normalize()
  const along=(lengthA**2-lengthB**2+dist**2)/(2*dist)
  elbow.copy(shoulder).addScaledVector(reach,along).addScaledVector(bend,Math.sqrt(Math.max(0,lengthA**2-along**2)))
  function point(joint,end){
   joint.getWorldPosition(from)
   to.subVectors(end,from).normalize()
   joint.parent.getWorldQuaternion(parentQ)
   to.applyQuaternion(parentQ.invert())
   from.set(1,0,0).applyQuaternion(joint.quaternion)
   temp.setFromUnitVectors(from,to).multiply(joint.quaternion)
   joint.quaternion.slerp(temp,weight)
  }
  point(upper,elbow);point(fore,target)
 }
 function enterPose(car,t,door){
  wegleggen()
  entry=[t,door]
  if(root.parent!==car)car.add(root)
  root.visible=true;blob.visible=false
  for(const [b,p,q] of seatedRest){b.position.copy(p);b.quaternion.copy(q)}
  const s=(a,b)=>smoothstep(t,a,b)
  const instap=car.userData.instap
  const inside=s(.415,.756),low=instap?s(.30,.555):s(.32,.615),sit=s(.65,.85)
  const dip=low*(1-sit)
  root.position.set(lerp((instap?.x??-1.39)-.13*door,-.37,inside),0,instap?lerp(lerp(instap.z,-.04,s(.26,.45)),instap.stoel,s(.45,.73)):lerp(.42-.46*s(.19,.42),.102,s(.42,.73)))
  root.rotation.set(0,lerp(1.98,Math.PI,s(.245,.73)),0)
  root.scale.setScalar(lerp(1,instap?.91:.955,inside))
  root.getWorldQuaternion(orientation)
  bones.hips.position.set(0,.897-(instap?.555:.455)*low,0)
  bones.spine.rotateZ(.18+.86*dip-.285*sit)
  bones.spine.rotateY(-.33*dip)
  bones.neck.rotateZ(.16*dip+.1*sit)
  bones.head.rotateX(-.32*(1-inside))
  for(const side of [-1,1]){
   const suffix=side===1?'_L':'_R',right=side===-1
   const leg=right?s(.285,.55):s(.54,.815)
   const step=right?pulse(clamp((t-.285)/.39,0,1),.47):pulse(clamp((t-.54)/.31,0,1),.48)
   const spread=right?0:dip
   aim('thigh'+suffix,.05+1.68*leg+.43*step+.78*spread*(1-leg),side*(.10+spread*.86),1,orientation)
   aim('calf'+suffix,-.04+.63*leg-1.11*step-.65*spread*(1-leg),-side*.035,1,orientation)
   aim('foot'+suffix,1.12+.28*leg-.31*step,side*.03,1,orientation)
   const arms=s(.31,.77)
   aim('upperarm'+suffix,lerp(-.12,.71,arms),side*(.21-.155*arms),1,orientation)
   aim('forearm'+suffix,lerp(.23,2.06,arms),-side*.15,1,orientation)
  }
  const pull=s(.005,.112)*(1-s(.216,.337))
  const close=s(.703,.84)*(1-s(.953,1))
  const angle=1.108*door
  if(pull+close>0){
   const lever=close?.69:.918
   wrist.set(-.898-lever*Math.sin(angle)+(close?.139:-.035),close?.765:.85,-.897+lever*Math.cos(angle))
   grab('L',car.localToWorld(wrist),pull+close)
  }
  if(dip>0)grab('R',car.localToWorld(wrist.set(-.37,.93,-.34)),dip)
  if(skin)skin.entry(low,dip,sit,inside)
 }
 function visible(v){
  if(root.parent!==scene){scene.add(root);root.scale.setScalar(1)}
  root.visible=blob.visible=v
  if(local)document.body.classList.toggle('onfoot',v)
 }
 function spawn(x,z,yaw,blik){
  wegleggen()
  visible(true)
  root.scale.setScalar(1)
  vx=vz=lift=vertical=landing=phase=move=duck=idleTime=waving=air=run=bank=0
  windup=flight=0;vaulting=false;fenceDistance=Infinity
  face=yaw;cameraYaw=yaw;cameraRise=0;first=crouched=false;elevation=.142;distance=compressed=3.92
  if(blik&&[blik.cameraYaw,blik.elevation,blik.distance].every(Number.isFinite)){
   cameraYaw=wrap(blik.cameraYaw);elevation=clamp(blik.elevation,-1.47,1.35)
   distance=compressed=clamp(blik.distance,.72,5.6)
   first=!!blik.first;crouched=!!blik.crouched
  }
  root.position.set(x,ground(x,z),z);root.rotation.set(0,yaw+Math.PI,0);visible(true)
 }
 function jump(){
  if(windup||flight||lift>.001||vertical||landing>.32)return
  crouched=false;waving=0
  approachSpeed=smoothstep(Math.hypot(vx,vz),.4,4.7)
  prepTime=windup=lerp(.174,.089,approachSpeed)
  lead=Math.cos(phase*tau)>0?-1:1
 }
 function pose(dt,speed,turn,gravel){
  run=approach(run,smoothstep(speed,1.99,3.11)*(1-duck),speed>2?16:13,dt)
  bank=approach(bank,clamp(turn*1.35,-.24,.24)*run,8,dt)
  const stride=lerp(1.2139,strideLength(speed),smoothstep(speed,1.55,3.15)*(1-duck))
  const previous=phase
  phase+=speed*dt/stride
  if(!flight&&!windup&&landing<.1&&speed>.5&&Math.floor(phase*2)!==Math.floor(previous*2))footstep(gravel,.4+speed*.11)
  phase%=1
  const cycle=gait(speed,phase)
  const pre=windup?pulse(1-windup/prepTime,.58):0
  const settle=pulse(1-landing,.29)
  const progress=flight?clamp(flight/duration,0,1):0
  const tuck=pulse(progress,.47)
  const weight=run*(1-air)*(1-.66*settle)*(1-.43*pre)
  move=approach(move,smoothstep(speed,.05,1.3),16,dt)
  if(speed>.16||flight||windup||mikken){idleTime=0;waving=0}else idleTime+=dt
  waving=Math.max(0,waving-dt)
  const greet=smoothstep(Math.min(waving,waveDuration-waving),0,.29),scan=(1-greet)*smoothstep(idleTime,3,4)
  restore()
  walk.setEffectiveWeight(move);walk.paused=true;walk.time=(phase%1)*walk.getClip().duration
  wave.setEffectiveWeight((1-move)*greet);wave.paused=true;wave.time=waveDuration-waving
  look.setEffectiveWeight((1-move)*scan)
  idle.setEffectiveWeight((1-move)*(1-greet-scan))
  mixer.update(dt);expressie(greet,run);save()
  const hips=bones.hips
  const flex=clamp(duck+pre*(.78-.41*approachSpeed)+settle*(vaulting?.89:.66),0,1)
  hips.position.y-=flex*.204
  hips.position.y=lerp(hips.position.y,cycle.pelvis-.026,weight)
  hips.position.y=lerp(hips.position.y,.906+.026*tuck,air)
  bones.spine.rotateZ(cycle.lean*weight+.51*flex+(.09+.26*tuck)*air)
  bones.spine.rotateY(clamp(turn,-1,1)*.095*move)
  bones.neck.rotateZ(-.14*run-.17*flex)
  bones.head.rotateX(clamp(wrap(cameraYaw-face),-.57,.57)*(1-move*.83)*(1-greet))
  for(const [suffix,offset,sign] of [['_L',0,1],['_R',.5,-1]]){
   const t=(phase+offset+.24)*tau
   const {thigh,shin,pitch,upper,fore}=sign>0?cycle.left:cycle.right
   const leading=sign===lead
   const amount=Math.max(air,run,flex,pre,settle)
   const step=lerp(thigh,.84+Math.cos(t)*.32*move,flex)
   const bend=lerp(shin,-.68+.33*Math.cos(t)*move,flex)
   const stride=approachSpeed*(leading?1:-1)
   const recovery=smoothstep(progress,.55,.98)
   const knee=.15+tuck*(vaulting?1.12:.76)+stride*(.64*tuck+.16)
   const shinJump=-.14-(vaulting?1.18:.88)*tuck+stride*.42*tuck
   aim('thigh'+suffix,lerp(step,knee,air),sign*(.064-.105*weight+.08*tuck),amount)
   aim('calf'+suffix,lerp(bend,shinJump,air),-sign*.019,amount)
   aim('foot'+suffix,lerp(lerp(1.12-pitch,1.12,flex),1.11-(1-recovery)*(.54-.23*stride),air),sign*.045,amount)
   const swing=(1-smoothstep(progress,.27,1))*(.79-stride*1.17)
   const armWeight=Math.max(run,air,pre,settle)
   const upperJump=lerp(swing,-.28,recovery)
   const foreJump=upperJump+.43+.62*tuck
   const arms=lerp(lerp(upper,-.94,pre),.21,settle)
   const hands=lerp(lerp(fore,-.52,pre),.97,settle)
   aim('upperarm'+suffix,lerp(arms,upperJump,air),sign*(.19+.45*tuck+.18*settle),armWeight)
   aim('forearm'+suffix,lerp(hands,foreJump,air),sign*lerp(-(.018+.32*smoothstep(upper,-.9,.26)),.13,air),armWeight)
  }
  // Sample the height below both soles, including the toe while pushing off.
  let correction=-Infinity
  for(const name of ['toe_L','toe_R','foot_L','foot_R']){
   bones[name].getWorldPosition(displacement)
   let h=ground(displacement.x,displacement.z)
   correction=Math.max(correction,h+lift+(name.startsWith('toe')?.019:.115)-displacement.y)
  }
  hips.position.y+=clamp(correction,-.085,.102)*(1-air)*lerp(1,Math.max(cycle.left.support,cycle.right.support),weight)
  handeling(dt)
  skin?.update(weight,flex,air,clamp(wrap(cameraYaw-face),-.57,.57)*(1-move*.83),cycle,bank)
 }
 function integrate(dt,x,z,forward,left,sprint,slide,gravel,rail){
  let power=Math.min(1,Math.hypot(forward,left))
  const s=Math.sin(cameraYaw),c=Math.cos(cameraYaw)
  direction.set(-s*forward-c*left,0,-c*forward+s*left).normalize()
  if(sprint===2&&power)crouched=false
  sprinting=sprint&&power>.05
  duck=approach(duck,crouched?1:0,11,dt)
  const pace=power*(crouched?(sprint?1.83:1.02):sprint===2?5.65:sprint===1?3.22:1.97)
  // A standing vault needs a push forward once the feet clear the rail.
  if(windup){
   windup=Math.max(0,windup-dt)
   if(!windup){
    vaulting=fenceDistance<1.85&&power>.15
    vertical=vaulting?4.52:3.04+.37*approachSpeed
    duration=2*vertical/9.81
    flight=.00001
    footstep(gravel,.72)
   }
  }
  const vault=vaulting&&flight&&vertical>0&&fenceDistance<.56&&power>.2
  let inertia=vault?15:flight?.76:power?(sprint?8.7:17):16
  const target=vault?Math.max(2.35,pace):pace
  vx=approach(vx,direction.x*target,inertia,dt)
  vz=approach(vz,direction.z*target,inertia,dt)
  let turn=power?wrap(Math.atan2(-vx,-vz)-face):0
  face+=clamp(turn*dt*21,-dt*13,dt*13)
  if(first||mikken)face=cameraYaw
  face=wrap(face)
  let [X,Z]=slide(x,z,x+vx*dt,z+vz*dt)
  vx=(X-x)/dt;vz=(Z-z)/dt
  let speed=Math.hypot(vx,vz)
  landing=Math.max(0,landing-dt/.325)
  if(flight){
   flight+=dt
   lift+=ground(x,z)-ground(X,Z)+vertical*dt-4.905*dt*dt
   vertical-=9.81*dt
   if(lift<=0&&vertical<0){
    footstep(gravel,clamp(-vertical*.36,.76,1.65))
    lift=vertical=flight=0;landing=1
   }else lift=Math.max(0,lift)
  }
  const fence=rail(X,Z)
  fenceDistance=fence.dist
  if(lift<.72&&fence.dist<.33){
   const push=.33-fence.dist
   X+=fence.nx*push;Z+=fence.nz*push
   const inward=Math.min(0,vx*fence.nx+vz*fence.nz)
   vx-=inward*fence.nx;vz-=inward*fence.nz
   speed=Math.hypot(vx,vz)
  }
  air=flight?smoothstep(flight,0,.118)*(1-smoothstep(flight/duration,.81,1)):0
  return [X,Z,speed,turn]
 }
 function simulate(dt,X,Z,forward,left,sprint,slide,gravel,rail){
  const n=Math.ceil(dt/.016)
  let speed,turn
  for(let i=0;i<n;i++)[X,Z,speed,turn]=integrate(dt/n,X,Z,forward,left,sprint,slide,gravel,rail)
  const y=ground(X,Z)
  root.position.set(X,y+lift,Z);root.rotation.y=face+Math.PI
  blob.position.set(X,y+.021,Z);blob.material.uniforms.opacity.value=.67/(1+lift*6)
  blob.rotation.set(-Math.PI/2,0,face)
  pose(dt,speed,turn,gravel)
  return [X,Z,speed,face]
 }
 function camera(cam,dt,x,z,intersects,behind,binnen=false){
  schouder=approach(schouder,mikken?1:0,17,dt)
  if(schouder<.001)schouder=0
  const y=ground(x,z)+lift*.77-duck*.22-landing*.047
  const yaw=cameraYaw+(behind?Math.PI:0)
  const s=Math.sin(yaw),c=Math.cos(yaw)
  if(first||binnen){
   root.visible=false
   cam.position.set(x,y+1.665+.018*move*Math.sin(phase*2*tau),z)
   cam.rotation.set(-elevation,yaw,0,'YXZ')
   return
  }
  root.visible=true
  let target=lerp(distance,2.02,schouder)*clamp(.65/cam.aspect,1,1.47)+smoothstep(Math.hypot(vx,vz),2.1,5.6)*.32
  const close=(1-smoothstep(distance,.72,2.1))*(1-schouder)
  const shift=lerp(lerp(.41,.24,smoothstep(distance,2.25,3.55)),Math.min(.62,cam.aspect*.44),schouder)*(1-close)
  let tx=x+c*shift,tz=z-s*shift,ty=y+lerp(lerp(1.32,1.12,smoothstep(distance,2.25,3.55)),1.54,schouder),rise=0
  if(close){
   bones.head.getWorldPosition(displacement)
   tx=lerp(tx,displacement.x,close);tz=lerp(tz,displacement.z,close)
   ty=lerp(ty,displacement.y+.018,close)
  }
  for(let d=.42;d<target;d+=.14){
   let X=tx+d*s*Math.cos(elevation),Z=tz+d*c*Math.cos(elevation),Y=ty+d*Math.sin(elevation)
   if(intersects(X,Z,Y)){
    if(!intersects(X,Z,ground(X,Z)+1.85)){
     rise=Math.max(rise,(ground(X,Z)+1.66-Y)*target/Math.max(.83,d))
    }else{target=Math.max(.79,d-.21);break}
   }
  }
  compressed=target<compressed?target:approach(compressed,target,6,dt)
  cameraRise=approach(cameraRise,clamp(rise,0,2.1),rise>cameraRise?18:6,dt)
  const X=tx+compressed*s*Math.cos(elevation),Z=tz+compressed*c*Math.cos(elevation)
  cam.position.set(X,Math.max(ground(X,Z)+.22,ty+compressed*Math.sin(elevation)+cameraRise),Z)
  cam.lookAt(tx,ty,tz)
 }
 visible(false)
 return {spawn,driveSeat,sit,mik,gooi,approachDoor,enterPose,simulate,camera,jump,visible,
  id,root,blob,
  gewrichten:{...bones,hand_L:bone('L Hand'),hand_R:bone('R Hand')},
  snapshot(car,boarding,walk){
   if(!boarding)entry=null
   const seated=root.parent===car
   return [seated?(boarding&&entry?2:1):0,entry?.[1]||0,lift,duck,waving,air,entry?.[0]||0]
  },
  replay(dt,x,z,yaw,speed,height,bend,greeting,jumping){
   if(root.parent!==scene)visible(true)
   root.scale.setScalar(1)
   root.visible=blob.visible=true
   face=cameraYaw=yaw
   lift=height;duck=bend;waving=Math.min(waveDuration,greeting);air=jumping
   root.position.set(x,ground(x,z)+lift,z)
   root.rotation.set(0,yaw+Math.PI,0)
   blob.position.set(x,ground(x,z)+.021,z)
   pose(dt,Math.min(9,Math.abs(speed)),0,false)
  },
  look(dx,dy){cameraYaw=wrap(cameraYaw-dx);elevation=clamp(elevation+dy,first?-1.47:-.67,1.35)},
  zoom(value){distance=clamp(distance+value,id==='bo'?.72:2.1,5.6);first=false},
  change(){if(first){first=false;distance=3.36}else if(distance>3)distance=2.28;else{first=true;elevation=.04}},
  crouch(){if(!lift)crouched=!crouched},
  wave(){if(!lift){crouched=false;waving=waveDuration}},
  get state(){return flight?'In de lucht':crouched?'Gehurkt':sprinting&&Math.hypot(vx,vz)>.43?(Math.hypot(vx,vz)>4?'Sprinten':'Rennen'):move>.2?'Lopen':'Te voet'},
  faceDoor(yaw){face=yaw},
  get blik(){return {cameraYaw,elevation,distance,first,crouched}},
  get yaw(){return cameraYaw},get worphoek(){return .27-elevation},get grounded(){return !flight&&!windup}
 }
}
