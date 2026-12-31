import * as T from 'three'

// Local screen print in bind space. It follows the folds of the skinned mesh.
function print(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const c=canvas.getContext('2d')
 c.save();c.beginPath();c.arc(384,323,237,0,Math.PI*2);c.clip()
 const sunset=c.createLinearGradient(0,95,0,551)
 sunset.addColorStop(0,'#ffb34e');sunset.addColorStop(.7,'#ff4c29');sunset.addColorStop(1,'#be2932')
 c.fillStyle=sunset;c.fillRect(0,0,768,600)
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<14;i++)c.fillRect(0,226+23*i,768,3+i*.87)
 function fir(x,h){
  c.beginPath();c.moveTo(x,562-h)
  for(const s of [-1,1]){
   c.moveTo(x,562-h)
   for(let i=1;i<=12;i++){
    c.lineTo(x+s*(i*.013+.03)*h,562-h+i*h*.087)
    c.lineTo(x+s*(i*.011)*h,562-h+(i-.75)*h*.087)
   }
   c.lineTo(x,565)
  }
  c.fill()
 }
 for(let [x,h] of [[145,320],[194,358],[269,252],[314,165],[351,135],[429,166],[478,195],[543,343],[602,378]])fir(x,h)
 c.beginPath();c.moveTo(81,419);c.quadraticCurveTo(393,373,674,426);c.lineTo(710,600);c.lineTo(82,600);c.fill()
 c.restore()
 c.fillStyle='#ff713b';c.beginPath();c.moveTo(368,390);c.bezierCurveTo(470,439,306,438,491,546);c.lineTo(339,563);c.bezierCurveTo(306,479,446,435,368,390);c.fill()
 c.textAlign='center';c.fillStyle='#fff0cc';c.font='italic 1000 91px Arial';c.fillText('LANGENBOOM',384,619,725)
 c.font='bold 35px Arial';c.fillStyle='#ffb865';c.fillText('5 4 5 3    /    B R A B A N T',384,681)
 let t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// Sam's two texture atlases use separate islands for his hands and face.
// Keep fabric, eye and mouth textures untouched. Retain the original skin
// detail and baked occlusion, including the shadow cast by the hood.
const plooien=`
 float plooi(vec3 p){
  float v=p.y+.041*sin(13.*p.x+3.*p.z)+.016*cos(p.z*27.+p.y*9.);
  float vouw=sin(v*76.)+.36*sin(v*138.+p.x*6.);
  float draad=sin(1240.*p.x+282.*p.y)*sin(p.y*925.);
  return 1.+.077*vouw*(1.-smoothstep(.004,.023,fwidth(v)))+.047*draad*(1.-smoothstep(.001,.003,fwidth(p.y)));
 }`
const complexion=`
 vec3 lightSkin(vec3 source){
  float l=dot(source,vec3(.39,.5,.11));
  float contrast=pow(max(.00001,l)/.135,.66);
  vec3 chroma=source/max(.002,l);
  vec3 skin=vec3(.825,.485,.345)*contrast;
  skin*=clamp(vec3(1.)+.38*(chroma-vec3(1.63,.65,.38)),.72,1.3);
  return min(skin,vec3(.97,.82,.71));
 }
`
export function outfit(mesh,id){
 const mat=mesh.material,g=mesh.geometry
 const weights=g.attributes.skinWeight,joints=g.attributes.skinIndex
 const hands=mesh.skeleton.bones.map(b=>/Hand|Finger/i.test(b.name))
 const mask=new Float32Array(weights.count)
 for(let i=0;i<weights.count;i++)for(let j=0;j<4;j++){
  if(hands[joints.getComponent(i,j)])mask[i]+=weights.getComponent(i,j)
 }
 g.setAttribute('handMask',new T.BufferAttribute(mask,1))
 const tint={milan:0xc42424,finn:0x167c68,joep:0x2847a3}[id]
 // Deel de shader tussen voorbijgangers. Kleur en strepen zijn eigenschappen
 // van het materiaal en hoeven geen nieuw programma te laten compileren.
 mat.customProgramCacheKey=()=> 'outfit'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.jacket={value:new T.Color(tint||0xffffff)}
  shader.uniforms.jacketStyle={value:id==='milan'?2:tint?1:0}
  shader.vertexShader='attribute float handMask; varying vec2 garment; varying vec3 kleren;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   garment=vec2(handMask,position.y); kleren=position;
  `)
  shader.fragmentShader=plooien+complexion+'varying vec3 kleren; uniform vec3 jacket; uniform float jacketStyle; varying vec2 garment;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 cloth=diffuseColor.rgb;
   float exposed=smoothstep(.12,.62,garment.x)*smoothstep(.001,.022,cloth.r-cloth.b);
   float tone=dot(cloth,vec3(.35,.5,.15));
   vec3 dyed=cloth;
   if(jacketStyle>.5){
    float upper=smoothstep(-.09,.025,garment.y);
    vec3 fabric=jacket;
    if(jacketStyle>1.5&&(abs(garment.y-.368)<.034||abs(garment.y-.44)<.009))fabric=vec3(.96,.91,.81);
    dyed=mix(cloth*.50,fabric*min(1.7,.09+pow(tone,.69)*2.6),upper);
   }
   diffuseColor.rgb=mix(dyed*plooi(kleren),lightSkin(cloth),exposed);
  `)
 }
}
export function samHead(mat){
 mat.customProgramCacheKey=()=> 'samHead'
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=complexion+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 base=diffuseColor.rgb;
   float facial=step(vMapUv.y,.69)*smoothstep(.004,.028,base.r-base.b);
   facial*=smoothstep(.007,.038,base.r);
   diffuseColor.rgb=mix(base,lightSkin(base),facial);
  `)
 }
}
export function localHoodie(mat,bo=false){
 const art=print()
 mat.onBeforeCompile=shader=>{
  shader.uniforms.emblem={value:art}
  shader.vertexShader='varying vec3 restPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n restPoint=position;')
  shader.fragmentShader=plooien+complexion+'varying vec3 restPoint;uniform sampler2D emblem;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 p=restPoint;
   float textile=smoothstep(-.16,-.1,p.y)*(1.-smoothstep(.827,.838,vMapUv.y));
   vec3 original=diffuseColor.rgb;
   diffuseColor.rgb=mix(original,original*vec3(.055,.078,.099),textile);
   float hand=step(.834,vMapUv.y)*step(.247,abs(vMapUv.x-.5))*smoothstep(.008,.04,original.r-original.b);
   diffuseColor.rgb=mix(diffuseColor.rgb,${bo?'vec3(.62,.304,.191)*clamp(.65+original.r*1.12,.6,1.1)':'lightSkin(original)'},hand);
   diffuseColor.rgb*=mix(1.,plooi(p),textile*(1.-hand));
   vec2 ink=vec2(.5-p.x/.326,.5+(p.y-.373)/.34);
   if(p.z>0.)ink=vec2(.5+(p.x-.107)/.086,.5+(p.y-.494)/.085);
   if(min(ink.x,ink.y)>.0&&max(ink.x,ink.y)<1.&&abs(p.z)>.067){
    vec4 printColor=texture2D(emblem,ink);
    diffuseColor.rgb=mix(diffuseColor.rgb,printColor.rgb*(.25+original.r*1.14),printColor.a);
   }
  `)
 }
 mat.customProgramCacheKey=()=>bo?'brabantBo':'brabantPrint'
}
