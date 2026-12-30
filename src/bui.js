import * as T from 'three'

// Gedeeld patroon voor inslagen op rijbaan, straatstenen en open water.
export const kringen=`
 float inslag(vec2 p,float t){
  p*=2.6;
  vec2 id=floor(p);
  vec3 h=fract(id.xyx*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  vec3 r=fract((h.xxy+h.yzz)*h.zyx);
  float leeftijd=fract(t*1.52+r.z);
  float straal=length(fract(p)-.5-(r.xy-.5)*.51);
  float golf=1.-smoothstep(.004,.029,abs(straal-.217*sqrt(leeftijd)));
  return (golf+.52*(1.-smoothstep(.0,.034,straal)))*(1.-leeftijd)*(1.-leeftijd);
 }
`

// De regendruppels liggen in wereldruimte. Laat ze terugkeren aan de
// overkant van het volume rond de camera zonder de regen met de auto mee te slepen.
export function bui(scene,car,grond){
 const tijd=scene.userData.wind,snelheid={value:0},bodem={value:0}
 const {regen,wet,pose}=scene.userData.surface
 const geo=new T.BufferGeometry(),pos=[],fase=[]
 let seed=873
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<6200;i++){
  const x=r()*32,y=r()*16,z=r()*32,a=r()
  pos.push(x,y,z,x,y,z);fase.push(a,0,a,1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('fase',new T.Float32BufferAttribute(fase,2))
 const val=new T.LineSegments(geo,new T.ShaderMaterial({
  uniforms:{tijd,regen,pose,bodem,kaart:scene.userData.groenkaart},
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec2 fase;
   uniform sampler2D kaart;
   uniform float tijd,bodem,regen;
   uniform vec4 pose;
   varying float dicht;
   void main(){
    vec3 grenzen=vec3(32.,16.,32.);
    vec3 snelheid=vec3(1.71+fase.x*.93,-8.7-fase.x*3.,.56);
    vec3 p=mod(position+snelheid*tijd-cameraPosition+grenzen*.5,grenzen)-grenzen*.5;
    float d=length(p);
    dicht=regen*smoothstep(.86,2.1,d)*(1.-smoothstep(8.,16.,d))*(.044+.144*fase.x)*(.32+.68*fase.y);
    p+=cameraPosition;
    float dak=texelFetch(kaart,ivec2(floor(p.xz+800.)),0).b*255.;
    if(dak>1.&&dak<48.&&p.y<bodem+dak)dicht=0.;
    vec2 v=p.xz-pose.xy;
    if(abs(dot(v,pose.zw))<2.39&&abs(dot(v,vec2(pose.w,-pose.z)))<1.01&&p.y<bodem+1.51)dicht=0.;
    p+=snelheid*fase.y*(.009+.011*fase.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float dicht;
   void main(){gl_FragColor=vec4(.84,.9,1.,dicht);}
  `
 }))
 val.frustumCulled=false;val.visible=false;val.renderOrder=2;scene.add(val)
 const nevel=new T.BufferGeometry()
 const drup=Array.from({length:1250*3},r)
 nevel.setAttribute('position',new T.Float32BufferAttribute(drup,3))
 const pluim=new T.Points(nevel,new T.ShaderMaterial({
  uniforms:{tijd,snelheid,regen,wet},depthWrite:false,transparent:true,
  vertexShader:`
   uniform float tijd,snelheid,regen,wet;
   varying float dicht;
   void main(){
    float t=fract(position.z+tijd*(1.9+.5*position.y));
    float kant=position.x>.5?1.:-1.;
    float v=min(1.,snelheid/23.);
    vec3 p=vec3(kant*(.86+t*(.09+.63*position.y)),.09+3.1*t*(1.-t)*(.11+v*.78)*fract(position.x*63.1),1.69+t*(1.33+v*5.2));
    vec4 q=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*q;
    gl_PointSize=clamp((14.+t*55.)/max(1.,-q.z),1.,22.);
    dicht=wet*(.09+.08*regen)*v*(1.-t)*smoothstep(1.,2.,-q.z);
   }`,
  fragmentShader:`
   varying float dicht;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(.71,.775,.82,dicht*max(0.,1.-dot(p,p)*4.));
   }`
 }))
 pluim.frustumCulled=false;pluim.visible=false;car.add(pluim)
 return (camera,v,verhard,binnen=false)=>{
  val.visible=regen.value>0&&!binnen
  if(val.visible)bodem.value=grond(camera.position.x,camera.position.z)
  pluim.visible=wet.value>0&&verhard&&v>3
  snelheid.value=v
 }
}

// Het glas volgt het bestaande model. De wisserstaaf en de natte zone gebruiken
// dezelfde hoek. Elke druppel keert pas terug nadat de wisser gepasseerd is.
export function voorruit(body){
 const bron=body.children.find(m=>m.name.includes('_window'))
 if(!bron)return ()=>{}
 const tijd={value:0}
 const water=new T.Mesh(bron.geometry,new T.ShaderMaterial({
  uniforms:{tijd},transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
   varying vec3 lokaal;
   void main(){
    lokaal=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 lokaal;
   uniform float tijd;
   float hash(vec2 p){return fract(sin(dot(mod(p,512.),vec2(23.27,57.96)))*4782.27);}
   float veeg(vec2 p,float fase,out float wisser){
    float hoek=atan(p.y,p.x),r=length(p);
    float nu=.08+1.63*(.5-.5*cos(6.28318*fase));
    float bereik=smoothstep(.094,.106,r)*(1.-smoothstep(.74,.749,r));
    wisser=(1.-smoothstep(.006,.009,abs(hoek-nu)*r))*bereik;
    float heen=acos(clamp(1.-2.*(hoek-.08)/1.63,-1.,1.))/6.28318;
    float sinds=min(fract(fase-heen),fract(fase+heen));
    return mix(1.,smoothstep(.023,.54,sinds),bereik*step(.08,hoek)*step(hoek,1.71));
   }
   vec2 druppels(vec2 p,float k){
    vec2 id=floor(p);float n=hash(id);
    vec2 q=fract(p)-.5+vec2(n-.5,hash(id+2.)-.5)*.49;
    q.y*=.82;
    float r=length(q)/(.068+.139*hash(id+4.));
    float v=1.-smoothstep(.67,1.,r);
    float a=smoothstep(.0,.18,k-.66*hash(id+7.));
    return vec2(.19+smoothstep(-.06,.08,q.y)*.71,a*v*(.16+.42*r*r));
   }
   void main(){
    if(lokaal.z>-.395||lokaal.y<.89||abs(lokaal.x)>.694)discard;
    vec2 p=vec2(lokaal.x,(lokaal.y-.89)*2.);
    float a,b,t=fract(tijd*.69);
    float l=veeg(p-vec2(-.615,.014),t,a);
    float r=veeg(p-vec2(-.015,.014),t,b);
    float schoon=min(l,r);
    vec2 k=druppels(p*63.,schoon);
    vec2 m=druppels(p*29.+vec2(13.13,.37*tijd),schoon);
    vec2 d=k.y>m.y?k:m;
    gl_FragColor=vec4(vec3(.88,.94,1.)*d.x,d.y);
    if(max(a,b)>.0)gl_FragColor=vec4(.047,.052,.059,max(a,b));
   }`
 }))
 water.visible=false;water.renderOrder=6;body.add(water)
 return (aan,t)=>{water.visible=aan;tijd.value=t}
}
