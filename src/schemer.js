import * as T from 'three'
import {rijlicht} from './nacht.js'
// Een hemelbol met de bestaande wolken, een warmere westelijke horizon en koel bovenlicht.
// Maak de verkleinde versie pas bij de eerste wissel naar schemer.
export function avondlucht(bron,bui=false){
 const {width:w,height:h,data}=bron.image,W=1024,H=512
 const pixels=new Uint8Array(W*H*4)
 const lees=bron.type===T.HalfFloatType?T.DataUtils.fromHalfFloat:x=>x
 for(let y=0;y<H;y++){
  const hoog=Math.sin(((bron.flipY?.5-y/H:y/H-.5))*Math.PI)
  const rand=Math.exp(-Math.abs(hoog)*4.8)
  for(let x=0;x<W;x++){
   const j=4*(Math.floor(y*h/H)*w+Math.floor(x*w/W)),i=4*(y*W+x)
   const warm=rand**1.8*Math.max(0,Math.cos(2*Math.PI*x/W))**3
   const wolk=Math.min(.85,Math.max(0,(lees(data[j])-lees(data[j+2])*.51)*.87))
   const licht=hoog<0?.12+.88*rand:1
   const grijs=.13+rand*.3+wolk*.245
   const tint=bui?[grijs*.84,grijs*.96,grijs*1.08]:[.007+.065*rand+.36*warm+.043*wolk,.022+.095*rand+.115*warm+.045*wolk,.077+.15*rand+.041*warm+.055*wolk]
   for(let c=0;c<3;c++)pixels[i+c]=Math.min(255,255*Math.sqrt(licht*tint[c]))
   pixels[i+3]=255
  }
 }
 const tex=new T.DataTexture(pixels,W,H)
 tex.flipY=bron.flipY;tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

// Gedeelde lichtkaart voor grond, gevels en parkeervakken. Geen afzonderlijke
// schaduwberekening per armatuur. De coördinaten volgen hetzelfde RD-raster.
export function straatlicht(scene,v,grond){
 const n=2048,kaart=new Uint8Array(n*n*4),punten=[],bronnen=[]
 // Het rode kanaal bevat het straatlicht. Groen gebruikt een fijner raster
 // over de dorpskern voor de contactschaduw onder hagen en langs huizen.
 function schaduw(x,z,r,k){
  x=(x-328)*n/1472-.5;z=(z-590)*n/1472-.5;r*=n/1472
  for(let j=Math.max(0,Math.ceil(z-r));j<=Math.min(n-1,z+r);j++)
   for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(n-1,x+r);i++){
    const d=((x-i)**2+(z-j)**2)/(r*r),a=4*(i+j*n)+1
    if(d<1)kaart[a]=Math.max(kaart[a],Math.round(255*k*(1-d)**2))
   }
 }
 function lijn([x,z],[u,v],r,k){
  const N=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.51))
  for(let j=0;j<=N;j++)schaduw(x+(u-x)*j/N,z+(v-z)*j/N,r,k)
 }
 for(const [,ring] of v.shrubs||[]){
  for(let i=1;i<ring.length;i++)lijn(ring[i-1],ring[i],1.34,.24)
 }
 function vlek(x,z,r,k){
  bronnen.push([x,z,r,k])
  teken(x,z,r,k)
 }
 function teken(x,z,r,k){
  x=(x+400)*n/2400-.5;z=z*n/2400-.5;r*=n/2400
  for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(n-1,x+r);i++)
   for(let j=Math.max(0,Math.ceil(z-r));j<=Math.min(n-1,z+r);j++){
    const d=((x-i)**2+(z-j)**2)/(r*r)
    const a=4*(i+j*n)
    if(d<1)kaart[a]=Math.min(255,kaart[a]+Math.round(255*k*(1-d)**2/(1+d*4)))
   }
 }
 for(const [x,z,r] of v.lamps){
  const u=Math.cos(r),a=Math.sin(r)
  vlek(x+u*1.82,z+a*1.82,13.7,.94)
  punten.push(x+u,grond(x,z)+5.855,z+a)
 }
 // Blauw bevat de lichtval van de ramen. In een plattegrond
 // modelleren we het kozijn en de middenstijl als een zachte projectie.
 function raam(p,o){
  const [x,z]=p.world(o.t,o.d),[a,b]=p.world(o.t,o.d+1)
  const dx=a-x,dz=b-z
  const w=Math.min(2.35,.5*o.breedte),s=n/2400
  if(!Number.isFinite(w))return
  const i0=Math.floor((x+400)*s),j0=Math.floor(z*s)
  for(let i=i0-5;i<=i0+5;i++)for(let j=j0-5;j<=j0+5;j++){
   if(i<0||j<0||i>=n||j>=n)continue
   const u=(i+.5)/s-x-400,v=(j+.5)/s-z
   const d=u*dx+v*dz,h=Math.abs(u*dz-v*dx)
   if(d<0||d>4.9)continue
   const rand=1-T.MathUtils.smoothstep(h,w*.74,w+.48*d+.53)
   const k=rand*(1-T.MathUtils.smoothstep(d,.62,4.9))*(.62+.38*Math.min(1,h*2))
   const t=4*(j*n+i)+2
   kaart[t]=Math.min(255,kaart[t]+Math.round(k*221))
  }
 }
 for(const b of v.buildings){
  const p=b.gevelplan
  if(!p)continue
  for(const [x,z,u,v] of p.tuin?.hagen||[])lijn(p.world(x,z),p.world(u,v),1.18,.37)
  for(const [x,z,h] of p.tuin?.struiken||[])schaduw(...p.world(x,z),.91+h*.54,.36)
  for(const f of p.fronten)lijn(p.world(f.a,f.z),p.world(f.c,f.Z),1.86,.34)
  for(const o of p.openingen){
   if(o.soort==='raam'&&o.onder<2&&o.breedte>.64)raam(p,o)
   if(o.soort==='deur')vlek(...p.world(o.t,o.d+.58),4.22,.257)
  }
  if(p.stijl==='cuypers')for(const x of [3.1,7.65,12.2])vlek(...p.world(x,.92),6.4,.63)
 }
 const tex=new T.DataTexture(kaart,n,n,T.RGBAFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(punten,3))
 const m=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   varying float fade;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    fade=1.-smoothstep(55.,166.,-p.z);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(1700./max(1.,-p.z),3.,210.);
   }`,
  fragmentShader:`
   varying float fade;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float licht=(1.-smoothstep(.0,.097,r))+.35*exp(-r*5.7)+.043*(1.-smoothstep(.0,1.,r));
    gl_FragColor=vec4(1.,.79,.52,licht*fade);
   }`
 })
 const gloed=new T.Points(g,m);gloed.visible=false;scene.add(gloed)
 scene.userData.doof=mast=>{
  const index=v.lamps.indexOf(mast)
  if(index<0)return
  // De eerste lichtvlekken staan in dezelfde volgorde als de masten.
  // Houd overlappende lichtbundels en voordeurverlichting intact.
  bronnen[index]=null
  for(let i=0;i<kaart.length;i+=4)kaart[i]=0
  for(const b of bronnen)if(b)teken(...b)
  tex.needsUpdate=true
  g.attributes.position.setY(index,-10000)
  g.attributes.position.needsUpdate=true
 }
 // De lichtkaart raakt de statische straat. Laat de dichtstbijzijnde
 // lantaarn ook op de carrosserie, wandelaars en het bladerdek schijnen.
 const armatuur=new T.PointLight(0xffdbac,0,12,2)
 scene.add(armatuur)
 function voorbij(pos){
  if(!gloed.visible){armatuur.intensity=0;return}
  let d=15,k=-1
  for(let i=0;i<punten.length;i+=3){
   if(!bronnen[i/3])continue
   const r=Math.hypot(pos.x-punten[i],pos.z-punten[i+2])
   if(r<d){d=r;k=i}
  }
  if(k>=0)armatuur.position.fromArray(punten,k)
  armatuur.intensity=17*(1-T.MathUtils.smoothstep(d,6,14))
 }
 return {tex,gloed,voorbij}
}
export const lichtveld=`
 ${rijlicht}
 uniform sampler2D lantaarns;
 uniform float schemer;
 float erfschaduw(vec2 p){
  vec2 uv=(p-vec2(328.,590.))/1472.;
  float rand=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  return texture2D(lantaarns,uv).g*smoothstep(0.,.015,rand);
 }
 vec3 lichtOp(vec2 p,vec3 albedo){
  vec2 uv=(p+vec2(400.,0.))/2400.;
  vec3 veld=texture2D(lantaarns,uv).rgb;
  vec3 kamer=vec3(1.,.49,.18)*veld.b*(albedo+.036)*1.62;
  return (vec3(1.,.623,.298)*albedo*veld.r*1.8+kamer)*schemer;
 }
`

// De vaste parkeerplekken en het passerende verkeer gebruiken dezelfde
// lichtbronnen als de rijbaan, ook wanneer een lantaarn is omgereden.
export function laklicht(scene,mat){
 mat.onBeforeCompile=s=>{
  const veld=scene.userData.surface
  for(const k of ['lantaarns','schemer','lampen','kracht','wet','nacht'])s.uniforms[k]=veld[k]
  const v='varying vec3 plek;\n'
  s.vertexShader=v+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 pLak=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    pLak=instanceMatrix*pLak;
   #endif
   plek=(modelMatrix*pLak).xyz;
  `)
  s.fragmentShader=v+lichtveld+'uniform float wet,nacht;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float ruit=1.-smoothstep(.001,.003,length(vColor.rgb-vec3(.016,.02956,.04231)));
   roughnessFactor=mix(roughnessFactor-.131*wet,.146,ruit);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 zicht=normalize(vViewPosition);
   float rand=pow(1.-clamp(abs(dot(zicht,normal)),0.,1.),3.);
   vec3 lak=diffuseColor.rgb+vec3(.031);
   vec3 schijn=lichtOp(plek.xz,lak);
   vec3 bundel=lichtbundel(plek,lak,0.,wet);
   float plaat=step(.73,vColor.r)*step(.28,vColor.g)*(1.-step(.095,vColor.b));
   totalEmissiveRadiance+=schijn*(.21+.53*rand)+bundel*(.47+plaat*1.63);
   totalEmissiveRadiance+=vec3(.019,.028,.052)*nacht*(.082+rand*.63+ruit*.25);
  `)
 }
 return mat
}
