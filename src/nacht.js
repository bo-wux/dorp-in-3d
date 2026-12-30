import * as T from 'three'

// Eén equirectangulaire hemel voor achtergrond, water en lak. De richting
// van het maanlicht en de positie van de schijf komen uit dezelfde vector.
export const maan=[66,25,30]
export function nachtlucht(){
 const w=2048,h=1024,p=new Uint8Array(w*h*4)
 const [x,y,z]=new T.Vector3(...maan).normalize().toArray()
 const sx=[],sz=[]
 for(let i=0;i<w;i++){
  const a=((i+.5)/w-.5)*Math.PI*2
  sx.push(Math.cos(a));sz.push(Math.sin(a))
 }
 let seed=2175
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let j=0;j<h;j++){
  const b=((j+.5)/h-.5)*Math.PI,v=Math.sin(b),r=Math.cos(b)
  const rand=Math.exp(-Math.abs(v)*6.8),onder=v<0?.12+.88*rand:1
  for(let i=0;i<w;i++){
   const k=(i+j*w)*4,u=sx[i]*r,t=sz[i]*r
   const d2=(u-x)**2+(v-y)**2+(t-z)**2
   const kraag=1/(1+235*d2)
   const disk=1-T.MathUtils.smoothstep(d2,.000116,.000218)
   const licht=rand*(.68+.19*sx[i]+.13*Math.sin(sz[i]*7))
   const ster=v>.105&&rnd()<.0028*r?Math.min(1,(v-.105)*4)*(42+158*rnd()**3):0
   const maanlicht=186*disk+72*kraag+49/(1+3210*d2)+ster
   p[k]=Math.min(255,(17+47*licht+maanlicht)*onder)
   p[k+1]=Math.min(255,(26+34*rand+maanlicht*1.04)*onder)
   p[k+2]=Math.min(255,(48+21*rand+maanlicht*1.18)*onder)
   p[k+3]=255
  }
 }
 const tex=new T.DataTexture(p,w,h)
 tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

// Vaste bovengrens voor het aantal bundels, ook in een lange rij auto's.
export function verkeerslicht(){
 const lampen={value:Array.from({length:4},()=>new T.Vector4())}
 const kracht={value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))}
 function belicht(i,p,yaw,aan,remmen,hoogte,factor){
  lampen.value[i].set(p.x,p.z,Math.sin(yaw),Math.cos(yaw))
  kracht.value[i].set(aan*factor,remmen?factor:.13*aan*factor,hoogte,0)
 }
 function stap(camera,auto,licht,remmen,verkeer,donker){
  belicht(0,auto.position,auto.rotation.y,licht,remmen,auto.position.y,1)
  const q=camera.position
  const d=a=>(a.x-q.x)**2+(a.z-q.z)**2
  let i=1
  if(donker&&verkeer){
   const autos=[]
   for(const a of verkeer)if(a.vehicle&&d(a)<65**2)autos.push(a)
   autos.sort((a,b)=>d(a)-d(b))
   for(const a of autos.slice(0,3)){
    belicht(i++,a,a.yaw,.83,a.brake,a.hoogte-.54,1-T.MathUtils.smoothstep(d(a),43**2,65**2))
   }
  }
  while(i<4)kracht.value[i++].set(0,0,0,0)
 }
 return {lampen,kracht,stap}
}

export const rijlicht=`
 uniform vec4 lampen[4],kracht[4];
 vec3 lichtbundel(vec3 p,vec3 kleur,float bodem,float nat){
  vec3 licht=vec3(0.);
  for(int i=0;i<4;i++){
   vec4 k=kracht[i];
   if(k.x+k.y<.001)continue;
   vec2 q=p.xz-lampen[i].xy;
   if(dot(q,q)>1089.)continue;
   float x=-dot(q,lampen[i].zw),zijde=dot(q,vec2(lampen[i].w,-lampen[i].z)),z=abs(zijde);
   float y=mix(p.y-k.z,.0,bodem);
   if(y>2.65||y<-.87)continue;
   if(x>1.91){
    float breed=max(.36,.34+(x-1.6)*.248);
    float grens=.86-.009*x+.235*smoothstep(.0,2.1,zijde);
    float afsnede=1.-smoothstep(grens-.09,grens+.22+.014*x,y);
    float bundel=1.-smoothstep(.08*breed,breed,abs(z-.74));
    float ver=k.x*smoothstep(1.95,3.54,x)*(1.-smoothstep(5.,30.,x));
    float kern=1.-smoothstep(.06,.32+.087*x,abs(z-.73));
    float berm=.22*(1.-smoothstep(.0,1.7*breed,z));
    licht+=vec3(1.53,1.64,1.83)*(bundel+.53*kern+berm)*ver*afsnede;
   }else if(x< -1.9){
    float staart=smoothstep(1.9,2.4,-x)*(1.-smoothstep(2.42,5.86+nat*1.34,-x));
    float r=1.-smoothstep(.08,.87-.126*x,abs(z-.69));
    licht+=vec3(2.88,.059,.013)*staart*r*k.y*(1.-smoothstep(.82,1.42,y));
   }
  }
  return licht*(kleur+vec3(.029))*(1.+nat*.44);
 }
`
