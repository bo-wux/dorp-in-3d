import {bots,raakvlak,taycan,wagenContact} from './autobotsing.mjs'
import {breukgrens} from './botskracht.mjs'
// Horizontal rigid-body contacts. Distances in metres, velocities in m/s.
// Overlappende cirkels voor de vaste wereld, georiënteerde rechthoeken tussen voertuigen.
export const stations=[-1.5,-.75,0,.75,1.5]
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
// Vanaf de lengteas naar het geraakte paneel, in de eigen assen van de auto.
function raakpunt({nx,nz,d},s,c,w){
 return [-w*(nx*c-nz*s),d-w*(nx*s+nz*c)]
}
export function paaldeuk(vx,vz,yaw,omega,w,contact){
 const {object,nx,nz,d}=contact
 if(!contact.paal||object?.val)return
 const [x,z]=raakpunt(contact,Math.sin(yaw),Math.cos(yaw),w)
 // Bij een slip kan de achterkant nog naar de paal draaien terwijl het midden al weg beweegt.
 const normaal=-vx*nx-vz*nz+omega*d*x/w
 if(normaal<.5)return
 // Alleen onder zijdelingse druk telt een deel van de schuifsnelheid mee.
 const veeg=Math.abs(x)/w*Math.min(3,1.5*normaal,.16*Math.abs(vz*nx-vx*nz))
 const grens=object?breukgrens(object):Infinity
 const kracht=Math.min(normaal,grens)+.22*Math.max(0,normaal-grens)+veeg
 return [x,z,kracht]
}
export function obstacle(x,z,yaw,walls,trees,rails,wagen){
 const s=Math.sin(yaw),c=Math.cos(yaw)
 const w=wagen?.w??.96,as=wagen?wagen.l-w:1.5
 let best=null
 function test(d,dx,dz,r,soft=false,object=null,arm=0,paal=false){
  if(dx*dx+dz*dz>=r*r)return
  const distance=Math.hypot(dx,dz),depth=r-distance
  if(distance<1e-7&&!paal)return
  // Bij twee staanders van hetzelfde bord mag een paal langs de flank
  // de frontale klap tegen de andere staander niet verbergen.
  const bumper=Math.abs(d)===as
  if(object?.verkeersbord&&object===best?.object&&bumper!==(Math.abs(best.d)===as)){
   if(!bumper)return
  }else if(depth<=(best?.depth||0))return
  // Staat een paal exact op de lengteas, duw de auto dan zijwaarts vrij.
  best={nx:distance<1e-7?c:dx/distance,nz:distance<1e-7?-s:dz/distance,depth,d,soft,object,paal}
  if(object?.fiets)best.arm=arm
  return best
 }
 // Een smalle paal glijdt langs één doorlopende flank, ook tussen twee meetpunten.
 function rond(a,b,r,object){
  const dx=x-a,dz=z-b,d=clamp(-dx*s-dz*c,-as,as)
  test(d,dx+d*s,dz+d*c,w+r,false,object,0,true)
 }
 for(const t of trees(x,z))if(!t.val)rond(t[0],t[1],t.straal??t[2]*.018,t.drager??t)
 for(const punt of stations){
  const d=punt*as/1.5
  const X=x+d*s,Z=z+d*c
  function segment(a,b,u,v,r,soft,fiets){
   const t=clamp(((X-a)*u+(Z-b)*v)/(u*u+v*v||1),0,1)
   return test(d,X-a-t*u,Z-b-t*v,r,soft,fiets,fiets?(t-.5)*Math.hypot(u,v):0)
  }
  for(const wand of walls(X,Z)){
   if(wand.fiets?.val)continue
   const [a,b,u,v,h=0,hard=false]=wand
   // Vaste bermpaaltjes en kleine bomen staan als punten in de lijst met muren.
   if(hard&&!u&&!v&&h>0&&!wand.fiets){
    if(punt===0)rond(a,b,h)
    continue
   }
   const hit=segment(a,b,u,v,w+h,!!h&&!hard,wand.fiets)
   if(hit&&wand.gevel)hit.plek=raakpunt(hit,s,c,w)
  }
  for(const {a,b,u,v} of rails(X,Z))segment(a,b,u,v,w+.05,false)
 }
 return best
}

// Keep tangential momentum on a sideswipe. Allow only a small rebound on
// a direct hit, with no bounce at parking speed or against a hedge.
export function deflect(vx,vz,yaw,{nx,nz,d,soft,plek}){
 const closing=Math.max(0,-vx*nx-vz*nz)
 const bounce=soft?0:Math.min(.16,Math.max(0,closing-1)*.025)
 const tangent=-vx*nz+vz*nx
 const drag=clamp(tangent,-closing*(soft?.6:.23),closing*(soft?.6:.23))
 const impulse=closing*(1+bounce)
 const reactie={vx:vx+nx*impulse+nz*drag,vz:vz+nz*impulse-nx*drag,
  spin:clamp(d*(Math.cos(yaw)*nx-Math.sin(yaw)*nz)*impulse*.105,-2.7,2.7),
  power:closing*(soft?.55:1)}
 if(plek&&closing>0){
  reactie.plek=plek
  reactie.meting={normaal:closing,langs:Math.abs(tangent)}
 }
 return reactie
}

export function wagenstap(dt,lijst,muren,bomen,rails,nat=0){
 if(!(dt>0))return
 const grip=1-.29*nat
 for(const a of lijst){
  if(!a.los)continue
  if(a.v<.035&&Math.abs(a.omega)<.02){a.v=a.vx=a.vz=a.omega=0;a.rust+=dt;continue}
  const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
  const langs=a.vx*s+a.vz*c,dwars=a.vx*c-a.vz*s
  // Geremde wielen en dwars slippende banden delen dezelfde wrijvingscirkel.
  const du=clamp(langs,-5.3*grip*dt,5.3*grip*dt),dv=clamp(dwars,-8.6*grip*dt,8.6*grip*dt)
  const k=Math.min(1,8.6*dt*grip/Math.max(.00001,Math.hypot(du,dv)))
  a.vx-=k*(du*s+dv*c);a.vz-=k*(du*c-dv*s)
  a.x+=a.vx*dt;a.z+=a.vz*dt
  a.omega-=clamp(a.omega,-dt*(1.9+.68*Math.abs(a.omega))*grip,dt*(1.9+.68*Math.abs(a.omega))*grip)
  a.yaw+=dt*a.omega
  for(let i=0;i<3;i++){
   const h=obstacle(a.x,a.z,a.yaw,muren,bomen,rails,a)
   if(!h)break
   a.x+=h.nx*(h.depth+.001);a.z+=h.nz*(h.depth+.001)
   const r=deflect(a.vx,a.vz,a.yaw,h)
   a.vx=r.vx;a.vz=r.vz;a.omega=clamp(a.omega+r.spin,-5.7,5.7)
  }
  a.v=Math.hypot(a.vx,a.vz)
  const contact=wagenContact(a,lijst)
  if(contact)bots(a,contact.doel,contact.h)
 }
}

function body(state,model=taycan){
 const yaw=state[7],moving=state[12]===1,v=moving?state[3]:0
 return {...model,x:state[4],z:state[6],yaw,moving,v,vx:-Math.sin(yaw)*v,vz:-Math.cos(yaw)*v,omega:0,los:true}
}
// De tegenpartij is een kopie van de getoonde auto. Alleen de eigen
// positie wordt hier aangepast, ook tussen twee berichten van de server.
export function spelerContact(zelf,hoogte,s,model,eerste){
 if(Math.abs(zelf.x-s[4])>5.6||Math.abs(zelf.z-s[6])>5.6||Math.abs(hoogte-s[5])>1.8)return
 const ander=body(s,model)
 const h=raakvlak(zelf,ander)
 if(!h)return
 const {nx,nz,depth}=h
 const x=zelf.x,z=zelf.z,omega=zelf.omega
 const tegen=ander.vx*nx+ander.vz*nz
 const meting={}
 const power=eerste?bots(zelf,ander,h,meting):0
 // Niet beide auto's hier verplaatsen: de andere browser beheert zijn auto.
 zelf.x=x+nx*(depth+.002);zelf.z=z+nz*(depth+.002)
 const druk=Math.min(0,zelf.vx*nx+zelf.vz*nz-Math.min(0,tegen))
 zelf.vx-=druk*nx;zelf.vz-=druk*nz
 const c=Math.cos(zelf.yaw),sin=Math.sin(zelf.yaw)
 return {vx:zelf.vx,vz:zelf.vz,spin:zelf.omega-omega,power,meting,
  plek:power>0?[h.x*c-h.z*sin,h.x*sin+h.z*c]:undefined}
}

// Controleer alleen een aaneengesloten rit. Een sprong via de kaart mag geen
// auto's raken langs een lijn dwars door het dorp. Tijden zijn in ms.
function rit(state,previous,ms){
 if(!previous||previous[12]!==1||state[12]!==1)return 0
 const afstand=Math.hypot(previous[4]-state[4],previous[6]-state[6])
 if(afstand<=8)return afstand
 const v=Math.max(Math.abs(previous[3]),Math.abs(state[3]))
 return ms>0&&ms<=500&&afstand<=Math.min(45,1.3+v*ms*.0012)?afstand:0
}

// Vergelijk de trajecten op hetzelfde moment. De twee browsers hebben
// verschillende klokken, dus gebruik alleen tijdsverschillen per speler.
export function carHit(state,other,previous,model,otherModel,ms=0,otherPrevious=null,otherMs=0,age=0){
 if(state[12]!==1&&other[12]!==1)return
 const da=rit(state,previous,ms)
 const db=age<ms&&otherMs>0?rit(other,otherPrevious,otherMs):0
 const a=body(state,model),b=body(other,otherModel)
 const fraction=db?Math.min(1,(ms-age)/otherMs):0
 const steps=Math.max(1,Math.ceil((da+db*fraction)/.35))
 const draai=(end,start,t)=>end+t*Math.atan2(Math.sin(start-end),Math.cos(start-end))
 function plaats(o,s,vorig,t){
  if(t===0){o.x=s[4];o.z=s[6];o.yaw=s[7];return s[5]}
  o.x=s[4]+(vorig[4]-s[4])*t
  o.z=s[6]+(vorig[6]-s[6])*t
  o.yaw=draai(s[7],vorig[7],t)
  return s[5]+(vorig[5]-s[5])*t
 }
 for(let i=steps-1;i>=0;i--){
  const t=i/steps
  const hoogte=plaats(a,state,previous,da?t:0)
  const ander=plaats(b,other,otherPrevious,db?clamp((t*ms-age)/otherMs,0,1):0)
  if(Math.abs(hoogte-ander)>1.8)continue
  const h=raakvlak(a,b)
  if(!h||(b.vx-a.vx)*h.nx+(b.vz-a.vz)*h.nz<=.01)continue
  const meting={}
  const power=bots(a,b,h,meting)
  function resultaat(o,x,z){
   if(!o.moving)return null
   const c=Math.cos(o.yaw),s=Math.sin(o.yaw)
   return {x:o.x,z:o.z,vx:o.vx,vz:o.vz,spin:o.omega,power,meting,plek:[x*c-z*s,x*s+z*c]}
  }
  return [resultaat(a,h.x,h.z),resultaat(b,h.X,h.Z)]
 }
}
