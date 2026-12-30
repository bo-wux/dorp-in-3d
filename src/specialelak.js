import {exclusief} from '../autobotsing.mjs'

// Werk in de ongedraaide ruimte van de auto. Een deur en de aangrenzende
// schermen gebruiken daardoor hetzelfde patroon, ook tijdens het uitstappen.
const patronen=`
 uniform int lakEffect;
 uniform vec2 halveKoets;
 float lakBand(float x,float midden,float breedte){
  float aa=max(.0006,.55*fwidth(x));
  return 1.-smoothstep(breedte-aa,breedte+aa,abs(x-midden));
 }
 void folie(vec3 p,float hoek,inout vec3 kleur,inout float ruw,inout float metaal){
  if(lakEffect==0)return;
  float x=p.x/halveKoets.x,z=p.z/halveKoets.y;
  float zij=smoothstep(.58,.8,abs(x));
  float rand=pow(1.-clamp(hoek,0.,1.),1.8);
  vec3 wit=vec3(.99,.97,.90),inkt=vec3(.007,.009,.019);
  ruw=.21;metaal=.43;
  if(lakEffect==1){
   // Heldere snoeplak met een lichtere rand.
   kleur=mix(kleur,sqrt(kleur),.45*rand);metaal=.27;ruw=.17;
  }else if(lakEffect==2){
   kleur=mix(kleur,vec3(.38,.93,1.),rand);metaal=.55;
  }else if(lakEffect==3){
   kleur=mix(kleur,vec3(1.,.83,.41),rand*.62);metaal=.93;ruw=.22;
  }else if(lakEffect==4){
   float lijn=lakBand(abs(x),.135,.098)+lakBand(abs(x),.269,.012);
   float dorpel=lakBand(p.y,.392,.052)+lakBand(p.y,.48,.012);
   kleur=mix(kleur,wit,min(1.,lijn+zij*dorpel));
  }else if(lakEffect==5){
   float t=clamp(.47+.46*z-.27*(p.y-.65),0.,1.);
   kleur=mix(vec3(1.,.38,.018),vec3(.93,.014,.17),smoothstep(.03,.54,t));
   kleur=mix(kleur,vec3(.094,.012,.39),smoothstep(.49,1.,t));
   float d=z-.46*(p.y-.58)-.18*abs(x);
   kleur=mix(kleur,vec3(1.,.68,.22),lakBand(d,.03,.019));
   kleur=mix(kleur,vec3(1.,.28,.052),lakBand(d,.108,.038));
   kleur=mix(kleur,vec3(.8,.026,.28),lakBand(d,.235,.061));
   metaal=.24;
  }else if(lakEffect==6){
   float t=clamp(.13+.34*(z+1.)+.26*x+.93*rand-.16*p.y,0.,1.);
   kleur=mix(vec3(.48,.015,.82),vec3(.04,.067,.91),smoothstep(.05,.46,t));
   kleur=mix(kleur,vec3(.005,.91,.72),smoothstep(.43,.88,t));
   metaal=.61;ruw=.145;
  }else if(lakEffect==7){
   vec3 goud=vec3(1.,.61,.012);
   float baan=lakBand(x,.34,.166);
   vec2 raster=vec2((x-.174)/.166,p.z/(.166*halveKoets.x));
   float vak=mod(floor(raster.x)+floor(raster.y),2.);
   float blok=mix(1.,vak,smoothstep(-.86,-.77,z)*(1.-smoothstep(-.49,-.43,z)));
   float s=p.y-.25*z;
   kleur=mix(kleur,goud,min(1.,baan*blok+lakBand(x,.098,.022)+zij*lakBand(s,.58,.064)));
   kleur=mix(kleur,wit,zij*lakBand(s,.465,.013));
   ruw=.34;
  }else if(lakEffect==8){
   // Schuine vlakken in vier ijstinten, zonder naden tussen de plaatdelen.
   vec2 uv=vec2(x+1.37*p.y+.4*z,p.z-.6*p.y+.21*x)*2.12;
   vec2 cel=floor(uv);
   float driehoek=step(1.,fract(uv.x)+fract(uv.y));
   float k=fract(dot(cel,vec2(.371,.734))+driehoek*.419+fract(.143*cel.x*cel.y));
   kleur=k<.21?inkt:k<.42?vec3(.089,.146,.211):k<.75?vec3(.38,.53,.62):wit;
   metaal=.18;ruw=.42;
  }
 }
`

// De compacte modellen hebben alle materialen in één mesh. Het masker
// houdt ruiten, banden, interieur en verlichting vrij van de wrap.
export function specialeLak(mat,kleur,maat,type='taycan'){
 const effect={value:0},basis=mat.onBeforeCompile,sleutel=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>sleutel+'-folie-'+type
 mat.onBeforeCompile=shader=>{
  basis.call(mat,shader)
  shader.uniforms.lakEffect=effect
  shader.uniforms.halveKoets={value:[maat.w,maat.l]}
  let declaratie='',punt='vDeel.ywz',masker='code==1.'
  if(type!=='compact'){
   declaratie='varying vec4 vLakPunt;\n'
   const ver=type==='ver'
   shader.vertexShader=declaratie+(ver?'attribute float lakDeel;\n':'')+shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\n vLakPunt=vec4(position,'+(ver?'lakDeel':'1.')+');')
   punt='vLakPunt.xyz';masker='vLakPunt.w>.5'
  }
  shader.fragmentShader=declaratie+patronen+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   if(${masker})folie(${punt},abs(dot(normal,normalize(vViewPosition))),diffuseColor.rgb,roughnessFactor,metalnessFactor);
  `)
 }
 return lak=>{
  kleur.set(lak)
  effect.value=exclusief.get(lak)?.effect??0
 }
}
