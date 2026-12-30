// Spelmodel in meters en seconden. Alleen de snelheid loodrecht op het
// raakvlak breekt de stam of de mast. De tangentiële beweging blijft bestaan.
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b))
export function breukgrens(t){
 if(t.verkeersbord)return t.grens
 if(t.mast)return 7.8
 // De gemodelleerde voetstraal komt uit dezelfde kroondata als het beeld.
 const r=t.straal??t[2]*.018
 return clamp(6.6+43*r+30*r*r,9,38)
}
export function stoot(vx,vz,yaw,{nx,nz,d,object,walker,arm=0}){
 const normaal=Math.max(0,-vx*nx-vz*nz),snelheid=Math.hypot(vx,vz)
 if(object?.fiets||walker?.fiets){
  if((object||walker).val)return null
  // Snelheidsverschil met de fiets, ook bij inhalen en tegemoetrijden.
  const bx=walker?-Math.sin(walker.yaw)*walker.v:0,bz=walker?-Math.cos(walker.yaw)*walker.v:0
  const ux=vx-bx,uz=vz-bz,rel=Math.hypot(ux,uz)
  const raak=Math.max(0,-ux*nx-uz*nz),massa=walker?94:18
  const verlies=Math.min(normaal,raak)*massa/(2280+massa)
  const x=-nx*.63+.37*ux/(rel||1),z=-nz*.63+.37*uz/(rel||1),len=Math.hypot(x,z)
  return {vx:vx+nx*verlies,vz:vz+nz*verlies,spin:d*(Math.cos(yaw)*nx-Math.sin(yaw)*nz)*verlies*.06,
   power:Math.min(5,raak*(walker?.18:.11)),soort:'fiets',arm,bx,bz,dx:x/len,dz:z/len,raak,snelheid:rel}
 }
 if(!walker&&(!object||object.val||normaal<breukgrens(object)))return null
 const grens=walker?0:breukgrens(object)
 // Trek de breukenergie af van de normale component. Behoud snelheid
 // langs de stam. Bij mensen is de massa van de auto doorslaggevend.
 const verlies=walker?normaal*76/(2280+76)*.91:
   normaal-Math.sqrt(Math.max(0,normaal*normaal-grens*grens))*(object.verkeersbord?.993:object.mast?.984:.947)
 const w=walker?.59:.31
 const x=-nx*(1-w)+vx*w/(snelheid||1),z=-nz*(1-w)+vz*w/(snelheid||1)
 const len=Math.hypot(x,z)||1
 const twist=d*(Math.cos(yaw)*nx-Math.sin(yaw)*nz)
 return {vx:vx+nx*verlies,vz:vz+nz*verlies,spin:clamp(twist*verlies*.077,-1.7,1.7),
  power:walker?Math.min(5,normaal*.18):Math.max(object.verkeersbord?1.85:3,verlies),soort:walker?'mens':object.mast||object.verkeersbord?'metaal':'hout',
  dx:x/len,dz:z/len,raak:normaal,snelheid}
}
export function startVal(t,stoot,grond,verhoging=()=>0){
 const [x,z,h]=t,{raak}=stoot
 let {dx,dz}=stoot
 if(t.verkeersbord&&t.staanders.length===2){
  // Beide voeten van het kombord vormen samen één scharnieras.
  const u=Math.sin(t.hoek),v=Math.cos(t.hoek),kant=dx*u+dz*v<0?-1:1
  dx=kant*u;dz=kant*v
 }
 const lang=t.verkeersbord?t.lengte:t.mast?5.98:h
 const voet=t.verkeersbord?t.voet:t.mast?.49:.18
 const y=grond(x,z)+voet
 const arm=lang-voet
 const X=x+dx*arm,Z=z+dz*arm
 const dal=grond(X,Z)-y
 if(t.verkeersbord){
  // De voorste rand van een schuin geraakt bord raakt eerder de grond.
  const dwars=Math.abs(dx*Math.cos(t.hoek)-dz*Math.sin(t.hoek))
  const rand=dwars*t.breedte*.5+.068
  const limiet=Math.acos(clamp((dal+verhoging(X,Z)+.017)/Math.hypot(arm,rand),-.38,.46))-Math.atan2(rand,arm)
  // Een lage, lichte paal wordt ter hoogte van de bumper weggedrukt.
  // Hij moet al plat liggen wanneer de vooras over de voet rijdt.
  const omega=clamp(raak/(.77-voet),3.7,44)
  return {x,z,y,voet,dx,dz,limiet,lang,hoek:0,omega,
   rust:false,geraakt:false,veer:Math.min(.11,.85/omega)}
 }
 // Een breed bladerdek vangt het eerste grondcontact op. Een armatuur
 // kan eerder landen als de lichtarm in de valrichting uitsteekt.
 const uit=t.mast?Math.max(0,dx*Math.cos(h)+dz*Math.sin(h))*1.36:0
 const steun=t.mast?.16+uit:Math.min(lang*.27,Math.max(.58,(t.straal??h*.018)*8.5))
 const limiet=Math.acos(clamp((dal+steun)/arm,-.18,.5))
 return {x,z,y,voet,dx,dz,limiet,lang,hoek:0,omega:clamp(.65+raak*1.04/lang,.83,4.6),
  rust:false,geraakt:false,veer:t.mast?.18:.105}
}
// Reken vanuit de knik naar de carrosserie. Bij een doorgeschoten auto
// kan de paal op het dak steunen en daarna over de achterklep afglijden.
export function steunhoek(t,car){
 const v=t.val
 if(v.geraakt||v.rust||!car||t.verkeersbord)return v.limiet
 const x=v.x-car.position.x,z=v.z-car.position.z
 const projectie=-(x*v.dx+z*v.dz)
 if(projectie<-.6||projectie>v.lang+2.55)return v.limiet
 const s=Math.sin(car.rotation.y),c=Math.cos(car.rotation.y)
 const straal=t.mast?.083:t.straal??.23
 let hoek=v.limiet
 for(let d=Math.max(.54,projectie-2.67);d<=Math.min(v.lang-v.voet,projectie+2.67);d+=.094){
  const u=x+d*v.dx,w=z+d*v.dz
  const langs=u*s+w*c,dwars=Math.abs(u*c-w*s)
  if(dwars>.98+straal||Math.abs(langs)>2.38+straal)continue
  const dak=clamp((1.85-Math.abs(langs-.14))/1.27,0,1)
  const h=car.position.y+.82+.65*dak+straal-v.y
  if(h>0&&Math.hypot(d,h)<v.lang-v.voet)hoek=Math.min(hoek,Math.atan2(d,h))
 }
 return hoek
}
export function valStap(v,dt,steun=v.limiet){
 let grondslag=false
 if(v.rust)return false
 while(dt>1e-8){
  const k=Math.min(dt,1/120)
  dt-=k
  v.omega+=(14.715/v.lang*Math.sin(v.hoek)-v.omega*.34)*k
  v.hoek+=k*v.omega
  if(steun<v.limiet&&v.hoek>=steun){
   v.hoek=steun;v.omega=0;v.steunt=true
   break
  }
  v.steunt=false
  if(v.hoek>=v.limiet){
   v.hoek=v.limiet
   if(!v.geraakt){grondslag=true;v.geraakt=true}
   v.omega*=-v.veer
   if(Math.abs(v.omega)<.083){v.rust=true;v.omega=0;break}
  }
 }
 return grondslag
}
