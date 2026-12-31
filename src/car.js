// 2020 Porsche Taycan by martin002, Sketchfab, CC BY 4.0. See modellen.txt.
import {specialeLak} from './specialelak.js'
import {taycan as koetsmaat} from '../autobotsing.mjs'
import {voorruit} from './bui.js'
import {achterzicht} from './spiegels.js'
import {steeringWheel,wheelAngle,kmh,gauge} from '../motion.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {herhaalDownload} from './spelverzoek.js'

const material=(color,metalness=0,roughness=.45,extras={})=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...extras})
const pane=(opacity,tint=0x638096)=>material(tint,.41,.09,{transparent:true,opacity,depthWrite:false,side:T.FrontSide})
const lamp=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false})
export async function taycan({paint:color=0x5e899a,sport=false,remote=false}={}){
 const src=await herhaalDownload(()=>new GLTFLoader().loadAsync(remote==='far'?'taycan-far.glb':remote?'taycan-remote.glb':'taycan.glb'))
 const car=new T.Group(),body=new T.Group(),groups={body},axles=[]
 const paint=new T.MeshPhysicalMaterial({color:0x5e899a,roughness:.19,metalness:.68,clearcoat:1,clearcoatRoughness:.085,side:T.DoubleSide})
 const m={paint,window:pane(.33,0x243b53),glass:pane(.21),panorama:material(0x16212a,.48,.12),
  trim:material(0x121518,.16,.41),interior:material(0x222225),rubber:material(0x121314,.015,.83),
  gloss:material(0x101212,.45,.16),housing:material(0x12171a,.66,.23),grille:material(0x1d1e1e,.46,.58),
  silver:material(0xa6abad,.83,.21),alloy:material(0xe5e8ec,.84,.17),gold:material(0xc69b48,.57,.29),
  graphite:material(0x282c30,.78,.28),disc:material(0x6a6c6d,.68,.39),caliper:material(0xcd2110,.31,.31),
  leather:material(0x1c1c21,0,.53),carpet:material(0x141619,0,.91),suede:material(0x19191b,0,.8),
  wine:material(0x741328,.05,.46),seam:material(0xa03932),button:material(0x383c41,.24,.31),
  display:material(0x101722,.26,.18),stitch:material(0xc0bda9),grey:material(0x373d40,.29,.26),
  redglass:material(0x5d0307,.44,.17),lens:pane(.21,0x641018),reflector:material(0x920a0e,.45,.19),
  daylight:lamp(0xe1f4ff),blade:lamp(0xfb0d1d),tailL:lamp(0xf30919),tailR:lamp(0xf30919),
  signalL:material(0x24292a,.45,.24),signalR:material(0x24292a,.45,.24),text:material(0xd0d5d9,.74,.18)}
 Object.assign(m,{belt:m.carpet,bolt:m.trim,badge:m.gloss,plate:m.trim,red:m.caliper,carbon:m.graphite})
 paint.userData.carrosserie=true
 for(const mat of [paint,m.glass,m.window,m.panorama,m.alloy,m.silver])mat.userData.polished=true
 // Digital instrument textures follow the curved displays of the source model.
 function panel(){
  const c=document.createElement('canvas');c.width=1024;c.height=256
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const ctx=c.getContext('2d')
  ctx.fillStyle='#06121b';ctx.fillRect(0,0,1024,256)
  return {ctx,map,mat:new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false})}
 }
 const cluster=remote?null:panel(),media=remote?null:panel()
 if(!remote){m.instruments=cluster.mat;m.screen=media.mat}
 let last=-100
 function speedometer(speed){
  const value=kmh(speed),signed=speed<0?-value:value
  if(signed===last)return
  last=signed
  const c=cluster.ctx
  c.fillStyle='#030810';c.fillRect(0,0,1024,256)
  for(const x of [269,512,755]){
   c.lineWidth=5;c.beginPath();c.arc(x,139,92,.79*Math.PI,2.21*Math.PI);c.strokeStyle='#497797';c.stroke()
   c.lineWidth=8;c.beginPath();c.arc(x,139,92,.79*Math.PI,(.79+1.42*(x===512?gauge(speed):.69))*Math.PI);c.strokeStyle='#60dbfc';c.stroke()
  }
  c.textAlign='center';c.fillStyle='#fff';c.font='bold 90px Arial';c.fillText(value,512,159)
  c.font='bold 30px Arial';c.fillText('km/h',512,202);c.fillText(speed<0?'R':value?'D':'P',269,157);c.fillText('Taycan',755,157)
  cluster.map.needsUpdate=true
 }
 const door=groups.door=new T.Group()
 door.position.set(-.898,0,-.897)
 body.add(door)
 const axis=new T.Group(),steer=groups.steer=new T.Group()
 axis.position.set(-.37,.875,-.385);axis.rotation.x=-.267
 axis.add(steer);body.add(axis);car.add(body)

 for(const side of ['L','R'])for(const axle of ['F','B']){
  const name=axle+side,front=axle==='F',hub=groups['hub'+name]=new T.Group(),wheel=groups['wheel'+name]=new T.Group()
  hub.position.set((side==='L'?-1:1)*(front?.84:.832),.37409,front?-1.48027:1.4031)
  car.add(hub);hub.add(wheel);axles.push({wheel,hub,front})
 }
 const panelen=[],platen=[]
 for(const o of [...src.scene.children]){
  const [part,key]=o.name.split('_'),parent=groups[part]
  if((part==='body'||part==='door')&&!['screen','display','instruments','carpet','wine','leather','belt','stitch','interior'].includes(key))panelen.push(o)
  if(!parent||!m[key])throw Error('Onbekend onderdeel '+o.name)
  if(key==='instruments'||key==='screen'){
   const a=o.geometry.attributes.position,uv=[]
   o.geometry.computeBoundingBox()
   const bounds=o.geometry.boundingBox
   for(let i=0;i<a.count;i++)uv.push((a.getX(i)-bounds.min.x)/(bounds.max.x-bounds.min.x),(a.getY(i)-bounds.min.y)/(bounds.max.y-bounds.min.y))
   o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  if(parent===door)o.position.copy(door.position).negate()
  else if(parent===steer){
   o.geometry.translate(.37,-.875,.385).rotateX(.267)
  }else if(parent!==body)o.position.copy(part.startsWith('wheel')?parent.parent.position:parent.position).negate()
  o.material=m[key];o.castShadow=remote?key==='paint':!m[key].transparent;o.receiveShadow=true
  if(m[key].transparent)o.renderOrder=key==='window'?3:2
  parent.add(o)
 }
 function add(geo,mat,x,y,z){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);body.add(o);return o
 }
 function plane(w,h,x,y,z,draw){
  let c=document.createElement('canvas');c.width=1024;c.height=224
  const ctx=c.getContext('2d');draw(ctx)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const mat=new T.MeshBasicMaterial({map,transparent:true,toneMapped:false})
  return add(new T.PlaneGeometry(w,h),mat,x,y,z)
 }
 if(remote!=='far')for(const side of [-1,1]){
  const rear=side>0
  const tag=plane(.5,.103,0,rear?.42:.479,rear?2.463:-2.469,ctx=>{
   ctx.fillStyle='#ffbb16';ctx.fillRect(0,0,1024,224)
   ctx.fillStyle='#063984';ctx.fillRect(0,0,94,224)
   ctx.fillStyle='white';ctx.font='bold 49px Arial';ctx.fillText('NL',14,194)
   ctx.fillStyle='#f8cb23'
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6;ctx.fillRect(44+Math.sin(a)*31,57+Math.cos(a)*31,6,7)
   }
   ctx.fillStyle='#11151c';ctx.font='bold 175px Arial';ctx.fillText('LB-004-S',157,176,837)
   ctx.lineWidth=8;ctx.strokeRect(4,4,1016,216)
  })
  tag.rotation.set(rear?-.155:.01,rear?0:Math.PI,0,'YXZ')
  platen.push([tag,tag.position.clone()])
 }
 const wing=new T.Group()
 for(const x of [-.54,.54])wing.add(add(new T.BoxGeometry(.045,.22,.085),m.graphite,x,1.085,2.09))
 wing.add(add(new T.BoxGeometry(1.87,.046,.28),m.gloss,0,1.2,2.09))
 body.add(wing)
 const lak=specialeLak(paint,paint.color,koetsmaat)
 function style(color,sport){
  lak(color)
  wing.visible=sport
  m.alloy.color.set(sport?0x282c30:0xe5e8ec)
  m.caliper.color.set(sport?0xffba14:0xcd2110)
 }
 style(color,sport)
 const high=add(new T.BoxGeometry(.46,.015,.009),lamp(0xff3526),0,1.235,1.342)
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128
 const ctx=shadeCanvas.getContext('2d'),g=ctx.createRadialGradient(64,64,5,64,64,64)
 g.addColorStop(0,'#000f');g.addColorStop(.58,'#000c');g.addColorStop(1,'#0000')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const shade=add(new T.PlaneGeometry(3.35,6.65),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}),0,.043,0)
 shade.rotation.x=-Math.PI*.5;car.add(shade)
 let pitch=0,roll=0,pitchRate=0,rollRate=0,braking=false
 const clamp=T.MathUtils.clamp
 // Beperk een deuk tot het getroffen paneel. Gebruik de coördinaten van
 // de gesloten deur, want het scharnier draait pas ná deze vervorming.
 const origineel=new Map()
 let plekken=[]
 function herstel(){
  for(const [a,oud] of origineel){a.array.set(oud);a.needsUpdate=true}
  for(const [tag,p] of platen)tag.position.copy(p)
  origineel.clear()
  if(plekken.length)plekken=[]
 }
 function deuk(x,z,kracht){
  if(kracht<2.35||plekken.length>=6||plekken.some(([a,b])=>(x-a)**2+(z-b)**2<.39))return
  // Een nieuwe lijst per wijziging laat een lopend netwerkverzoek intact.
  plekken=[...plekken,[x,z,kracht]]
  const diepte=Math.min(.353,(kracht-1.6)*.032),r=.56+diepte*1.72
  const langs=Math.abs(z)>1.86
  const dx=langs?x*.19:Math.sign(x),dz=langs?Math.sign(z):z*.15
  const indruk=(u,h,v)=>{
   const d=((u-x)**2+(h-.582)**2+(v-z)**2)/(r*r)
   return d>=1?0:diepte*(1-d)**2
  }
  for(const o of panelen){
   const a=o.geometry.attributes.position
   for(let j=0;j<a.count;j++){
    const u=a.getX(j),h=a.getY(j),v=a.getZ(j),k=indruk(u,h,v)
    if(!k)continue
    if(!origineel.has(a))origineel.set(a,a.array.slice())
    const vouw=k*(.224+.097*Math.sin(28*u+17*v+9*h))
    a.setXYZ(j,u-dx*k,h+vouw,v-dz*k)
   }
   if(origineel.has(a))a.needsUpdate=true
  }
  for(const [tag,p] of platen){
   const k=indruk(p.x,p.y,p.z)
   tag.position.add(new T.Vector3(-dx*k,k*.21,-dz*k))
  }
 }
 const spiegels=remote?null:achterzicht(car,body,door,media)
 // Breedte van het loopvlak onderaan de rubber-mesh, zonder zijwanden.
 const wheels=axles.map(({hub,front})=>({
  x:hub.position.x,z:hub.position.z,width:front?.245:.280,
  angle:steer=>front?wheelAngle(steer,hub.position.x):0
 }))
 return {car,wheels,style,spiegels,deuk,herstel,get deuken(){return plekken},get beschadigd(){return plekken.length>0},ruit:remote?null:voorruit(body),get braking(){return braking},openDoor:(fraction)=>{door.rotation.y=-1.108*fraction},indicate(signal,time,on){
  for(const key of ['L','R']){
   const lit=signal===(key==='L'?-1:1)&&time%710<360
   m['tail'+key].color.set(lit?0xff9010:braking?0xff4630:0xea0512)
   m['signal'+key].emissive.set(lit?0xff8400:0x000000);m['signal'+key].emissiveIntensity=3
  }
  m.daylight.color.set(on?0xe9f3ff:0xccdfef).multiplyScalar(on?4.8:1)
  m.blade.color.set(0xfb0d1d).multiplyScalar(braking?3.6:on?1.55:1)
 },update(d,angle,brake,contact,ax,ay,dt,lock=0,slip=0,yawRate=0,indicated=d/dt,wheelspin=0){
  if(!remote)speedometer(indicated)
  steer.rotation.z=steeringWheel(angle)
  axles.forEach(({wheel,hub,front},i)=>{
   hub.rotation.y=front?wheelAngle(angle,hub.position.x):0
   hub.position.y=.37409+clamp(contact[i],-.107,.107)
   // Project each hub's actual travel onto its own rolling axis.
   const forward=d*Math.cos(slip)+yawRate*dt*hub.position.x
   const lateral=d*Math.sin(slip)-yawRate*dt*hub.position.z
   wheel.rotation.x-=(forward*Math.cos(hub.rotation.y)+lateral*Math.sin(hub.rotation.y))*(front?1:1-lock)/.37409
   if(!front)wheel.rotation.x-=wheelspin*22*dt/.37409
  })
  braking=high.visible=brake
  pitchRate+=((clamp(ax,-10,8)*.00255-pitch)*172-18*pitchRate)*dt
  rollRate+=((-clamp(ay,-10,10)*.0046-roll)*132-16*rollRate)*dt
  pitch+=pitchRate*dt;roll+=rollRate*dt
  body.rotation.set(pitch,0,roll)
  m.blade.color.set(brake?0xff453c:0xed0b19)
 }}
}
