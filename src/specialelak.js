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
   vec3 ijs=k<.21?vec3(.055,.105,.17):k<.42?vec3(.15,.23,.31):k<.75?vec3(.38,.53,.62):vec3(.73,.84,.9);
   float randvlak=z+.28*abs(x)-.54*(p.y-.65);
   kleur=mix(vec3(.29,.44,.56),ijs,smoothstep(-.63,.19,randvlak));
   kleur=mix(kleur,vec3(.015,.68,.94),lakBand(randvlak,.14,.018));
   metaal=.36;ruw=.29;
  }else if(lakEffect==9){
   float d=z-.68*(p.y-.53)+.16*abs(x);
   kleur=mix(vec3(.96,.105,.008),vec3(.83,.012,.002),smoothstep(-.9,.05,d));
   kleur=mix(kleur,vec3(.023,.026,.037),smoothstep(.01,.055,d));
   kleur=mix(kleur,vec3(1.,.19,.006),min(1.,lakBand(d,.13,.042)+lakBand(d,.23,.012)));
   kleur=mix(kleur,inkt,lakBand(abs(x),.31,.048)*(1.-smoothstep(-.6,.02,z)));
  }else if(lakEffect==10){
   kleur=vec3(.023,.047,.09);
   float d=abs(x)-.48-.12*z;
   float flank=p.y-.44-.24*max(0.,z+.2);
   float a=mix(lakBand(d,0.,.042),lakBand(flank,0.,.036),zij);
   float b=mix(lakBand(d,.098,.019),lakBand(flank,-.078,.014),zij);
   kleur=mix(kleur,vec3(.01,1.,.86),a);
   kleur=mix(kleur,vec3(1.,.01,.36),b);
  }else if(lakEffect==11){
   float d=mix(abs(x),abs(p.y-.52-.12*z)*1.6,zij);
   kleur=mix(kleur,vec3(.012,.036,.14),lakBand(d,0.,.21));
   kleur=mix(kleur,vec3(.14,.64,1.),lakBand(d,0.,.11));
   kleur=mix(kleur,vec3(.86,.01,.025),lakBand(d,0.,.06));
  }else if(lakEffect==12){
   float t=smoothstep(-.85,.94,z+.27*abs(x));
   kleur=mix(vec3(.048,.008,.23),vec3(.81,.008,.32),t);
   float d=z-.59*(p.y-.55)+.13*abs(x);
   float lijnen=lakBand(d,.18,.013)+lakBand(d,.29,.023)+lakBand(d,.415,.039);
   kleur=mix(kleur,vec3(.04,.77,1.),min(1.,lijnen)*smoothstep(.15,.6,abs(x)));
   kleur=mix(kleur,vec3(1.,.035,.52),lakBand(abs(x),.38,.024)*(1.-smoothstep(-.6,.05,z)));
   metaal=.52;
  }else if(lakEffect==13){
   float d=abs(x-.29);
   kleur=mix(kleur,vec3(1.,.61,.074),min(1.,lakBand(d,0.,.115)+lakBand(d,.16,.012)+zij*lakBand(p.y,.35,.025)));
   metaal=.68;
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
