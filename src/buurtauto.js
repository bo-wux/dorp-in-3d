import {meetBanden} from './tyres.js'
import {herhaalDownload,spelbestand} from './spelverzoek.js'
import * as T from 'three'
import {laklaag,cabine} from './autolak.js'
import {laklicht} from './schemer.js'
import {vloot,sportwagens} from '../autobotsing.mjs'

// Elk bestand heeft één geïndexeerd model. De wielgroep en het materiaal
// zitten per hoekpunt in twee bytes. Zo blijft het één tekenopdracht per auto.
const modellen=new Map()
export const deukdiepte=power=>Math.min(.46,.036*(power-1.6))
let bestuurders,wux
// Alleen een geparkeerd object. Zelfde halve maten en traagheidsmoment als de vloot.
const lengte=4.04,breedte=1.735,massa=1130
export const fiesta={model:'fiesta',mass:massa,l:lengte/2,w:breedte/2,inertia:massa*(lengte**2+breedte**2)/12}
export const parkeertypes=[...vloot,fiesta,...sportwagens]
const kleuren=[0x235380,0x29679b,0x606a6e,0x972d26,0xdbdddf,0x272c33,0xe6e1d9,0x97b1a6,0xcacdd0,0x282e39,0x9b3632,0x47566c,0x50be39]
const palet=[0x222327,0xffffff,0x233440,0xb6bec2,0xa51a20,0xccd6d6,0xefa410,0xffbd25,0x626366,0x151516,0x7c8285,0x394044,0x19438d,0x202020].map(c=>new T.Color(c))
function geometrie(buf){
 const g=new T.BufferGeometry(),v=new DataView(buf),n=v.getUint32(0,true),m=v.getUint32(4,true)
 if(n>65535||m%3||20+11*n+2*m!==buf.byteLength)throw Error('Ongeldig automodel')
 const pos=new Float32Array(3*n),norm=new Int8Array(3*n),kleur=new Float32Array(3*n),rol=new Uint8Array(2*n)
 for(let i=0,j=20;i<n;i++,j+=11){
  for(let k=0;k<3;k++){
   pos[3*i+k]=v.getInt16(j+k*2,true)*.0005
   norm[3*i+k]=v.getInt8(j+6+k)
  }
  rol[i*2]=v.getUint8(j+9);rol[i*2+1]=v.getUint8(j+10)
  palet[rol[i*2]].toArray(kleur,i*3)
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(norm,3,true))
 g.setAttribute('color',new T.BufferAttribute(kleur,3))
 g.setAttribute('onderdeel',new T.BufferAttribute(rol,2))
 g.setIndex(new T.BufferAttribute(new Uint16Array(buf.slice(20+n*11)),1))
 g.userData.assen=new T.Vector3(...new Float32Array(buf,8,3))
 g.userData.banden=meetBanden(g)
 g.computeBoundingSphere()
 return g
}
export async function laadWagens(lees=spelbestand,model){
 if(!bestuurders&&typeof document!=='undefined'){
  const laad=pad=>herhaalDownload(()=>new T.TextureLoader().loadAsync(pad))
  ;[bestuurders,wux]=await Promise.all([laad('bestuurders.webp'),laad('wux.png')])
  bestuurders.colorSpace=T.SRGBColorSpace
  wux.flipY=false
  wux.anisotropy=4
 }
 await Promise.all((model?[model]:[...new Set(parkeertypes.flatMap(a=>[a.model,a.model+'-ver']))]).map(async naam=>{
  if(!modellen.has(naam))modellen.set(naam,geometrie(await lees('wagen-'+naam+'.bin')))
 }))
}

function lak(scene,i,assen,banden){
 const {model}=parkeertypes[i]
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.41,roughness:.31,side:T.DoubleSide})
 if(model==='fiesta')mat.defines.WUX=1
 if(scene.userData.surface)laklicht(scene,mat)
 const licht=mat.onBeforeCompile
 const koets=new T.Color(kleuren[i])
 const stand=new T.Vector4(),lamp=new T.Vector4(0,0,0,0),deuk=new T.Vector3()
 mat.userData={koets,stand,lamp,deuk}
 mat.customProgramCacheKey=()=>scene.userData.surface?'buurtLak2':'proefLak2'
 mat.onBeforeCompile=s=>{
  licht(s)
  const lenzen={veyron:[.58,.74,.08],gemera:[.62,.76,.08],amg:[.61,.78,.08],nsx:[.46,.72,.07],turbo:[.64,.72,.09],gtr:[.69,.75,.085],supra:[.59,.66,.08],ferrari:[.62,.75,.085],p1:[.55,.76,.08],golf:[.641,.64,.079],clio:[.583,.665,.088],a4:[.588,.59,.077],'500':[.435,.598,.073],'208':[.582,.67,.078],fiesta:[.562,.726,.078]}
  Object.assign(s.uniforms,{koets:{value:koets},assen:{value:assen},stand:{value:stand},lamp:{value:lamp},deuk:{value:deuk},lens:{value:new T.Vector3(...lenzen[model])}})
  if(model==='fiesta')s.uniforms.opdruk={value:wux}
  s.uniforms.spoor={value:new T.Vector2(banden[0].x,banden[2].x)}
  s.uniforms.passagiers={value:bestuurders}
  s.uniforms.ruitenNat=scene.userData.surface?.wet||{value:0}
  s.uniforms.buitenRegen=scene.userData.surface?.regen||{value:0}
  s.uniforms.donkerBuiten=scene.userData.surface?.dusk||{value:0}
  const hoogte={veyron:.94,gemera:1,amg:1.04,nsx:.91,turbo:1.04,gtr:1.08,supra:.99,ferrari:.95,p1:.91,golf:1.209,clio:1.135,a4:1.167,'500':1.096,'208':1.193}
  s.uniforms.bestuurder={value:new T.Vector2(hoogte[model],(i*.618+.26)%1)}
  const vary='varying vec4 vDeel; varying vec3 blikInAuto;\n'
  s.vertexShader=vary+`
   attribute vec2 onderdeel;
   uniform vec3 assen,koets,deuk;
   uniform vec2 spoor;
   uniform vec4 stand;
   #ifdef USE_INSTANCING
    attribute vec3 schadeplek;
    #ifdef SPELERLAK
     attribute vec3 spelerLak;
    #endif
   #endif
   mat2 draai(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void band(inout vec3 p){
    p.yz=draai(stand.x+(onderdeel.y>1.5?stand.z:0.))*p.yz;
    if(onderdeel.y<1.5)p.zx=draai(stand.y)*p.zx;
   }
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   if(onderdeel.y>.5)band(objectNormal);
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef SPELERLAK
    if(onderdeel.x==1.)vColor.rgb=spelerLak;
   #else
    if(onderdeel.x==1.)vColor.rgb=koets;
   #endif
   #ifdef USE_INSTANCING
    vec3 kneus=schadeplek;
   #else
    vec3 kneus=deuk;
   #endif
   float druk=0.;
   if(onderdeel.y>.5){
    vec3 asPunt=vec3(position.x<0.?spoor.x:spoor.y,assen.z,onderdeel.y<1.5?assen.x:assen.y);
    transformed-=asPunt;band(transformed);transformed+=asPunt;
   }else if(kneus.z>.0){
    vec3 delta=position-vec3(kneus.x,.58,kneus.y);
    druk=(1.-smoothstep(.06,1.08,length(delta)))*kneus.z;
    transformed.xz-=normalize(kneus.xy+vec2(.0001))*druk;
    transformed.y+=druk*(.21+.11*sin(position.x*25.+position.z*13.));
   }
   #ifndef USE_INSTANCING
    blikInAuto=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;
    blikInAuto=blikInAuto*mat3(modelMatrix);
   #else
    blikInAuto=vec3(0.);
   #endif
   vDeel=vec4(onderdeel.x,position.x,position.z,position.y);
   vColor.rgb*=1.-.84*druk;
  `)
  s.fragmentShader=vary+laklaag+cabine+`
   #ifdef WUX
    uniform sampler2D opdruk;
    // Projecteer beide zijden afzonderlijk in de onbeschadigde lokale coördinaten.
    float belettering(vec3 p){
     vec2 uv;
     vec3 dx=dFdx(p)*394.,dy=dFdy(p)*394.;
     vec2 sx,sy;
     if(abs(p.x)>.59 && abs(p.z)<1.56 && p.y<1.12){
      uv=p.x>0.?vec2(664.-410.*p.z,450.-394.*p.y):vec2(355.+410.*p.z,837.-430.*p.y);
      uv.y=p.x>0.?clamp(uv.y,2.,380.):clamp(uv.y,384.,756.);
      sx=dx.zy*vec2(-sign(p.x),-1.);sy=dy.zy*vec2(-sign(p.x),-1.);
     }else if(p.z < -1.22 && p.y>.69 && abs(p.x)<.34){
      uv=vec2(135.-394.*p.x,821.-394.*(p.z+1.53));
      uv.y=clamp(uv.y,765.,889.);
      sx=-dx.xz;sy=-dy.xz;
     }else if(p.z>1.92 && abs(p.x)<.5){
      uv=vec2(495.+394.*p.x,804.-394.*(p.y-.59));
      uv.y=clamp(uv.y,780.,830.);
      sx=vec2(dx.x,-dx.y);sy=vec2(dy.x,-dy.y);
     }else return 0.;
     vec2 maat=vec2(1024.,896.);
     return textureGrad(opdruk,uv/maat,sx/maat,sy/maat).r;
    }
   #endif
  `+'uniform vec4 lamp,stand;uniform vec3 lens;uniform float ruitenNat,buitenRegen,donkerBuiten;uniform vec2 bestuurder;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   if(code==1.){
    #ifdef WUX
     vec3 schoon=diffuseColor.rgb;
    #endif
    patina(vDeel.ywz,ruitenNat,buitenRegen,diffuseColor.rgb,roughnessFactor,normal);
    #ifdef WUX
     diffuseColor.rgb=mix(schoon,diffuseColor.rgb,.2);
    #endif
   }
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   float code=round(vDeel.x);
   #ifdef WUX
    if(code==1.){
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),belettering(vDeel.ywz));
     metalnessFactor=.14;
     roughnessFactor=.4;
    }
   #endif
   if(code==2.){metalnessFactor=.45;roughnessFactor=.092;}
   else if(code==3.){metalnessFactor=.68;roughnessFactor=.232;}
   else if(code==9.||code==0.){metalnessFactor=.07;roughnessFactor=.61;}
  `).replace('#include <opaque_fragment>',`
   #ifndef USE_INSTANCING
    if(stand.w<.5&&code==2.&&vDeel.w>.79&&length(vViewPosition)<36.){
     vec3 interieur=inzittende(vDeel.ywz,normalize(blikInAuto),blikInAuto,bestuurder.x,bestuurder.y,stand.y);
     float hoek=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
     float zien=smoothstep(.04,.65,hoek)*(1.-smoothstep(24.,36.,length(vViewPosition)));
     outgoingLight=mix(outgoingLight,interieur*(1.-.81*donkerBuiten)+.27*outgoingLight,.87*zien);
    }
   #endif
   bool achterlicht=code==4.&&vDeel.z>.97;
   bool koplamp=code==5.&&vDeel.z<-.96;
   if(achterlicht){
    float rib=.55+.45*smoothstep(-.4,.6,sin(107.*vDeel.w+3.*abs(vDeel.y)));
    outgoingLight=outgoingLight*(.38+.62*rib)+vec3(2.4,.015,.006)*lamp.y*rib;
   }
   if(koplamp){
    vec2 uv=vec2(abs(vDeel.y),vDeel.w)-lens.xy;
    float cirkel=length(uv)/lens.z;
    float randLicht=1.-smoothstep(.06,.17,abs(cirkel-.87));
    float strook=1.-smoothstep(.005,.013,abs(uv.y+.052-.12*uv.x));
    float led=max(strook,randLicht);
    float kern=1.-smoothstep(.08,.58,cirkel);
    outgoingLight=outgoingLight*(.105+led*.795+kern*.41)+vec3(2.8,2.72,2.41)*lamp.x*(.12+led+1.6*kern);
   }
   float knipper=vDeel.y<0.?lamp.z:lamp.w;
   if(knipper>.5&&((abs(vDeel.y)>.63&&(achterlicht||koplamp))||code==6.))
    outgoingLight=vec3(3.2,.51,.008);
   #include <opaque_fragment>
  `)
 }
 return mat
}
export function wagenMesh(scene,i,aantal=0,ver=false){
 const bron=modellen.get(parkeertypes[i].model+(ver?'-ver':''))
 const mat=lak(scene,i,bron.userData.assen,bron.userData.banden)
 let mesh
 if(aantal){
  const g=new T.BufferGeometry()
  g.setIndex(bron.index)
  for(const [k,v] of Object.entries(bron.attributes))g.setAttribute(k,v)
  g.setAttribute('schadeplek',new T.InstancedBufferAttribute(new Float32Array(3*aantal),3))
  mesh=new T.InstancedMesh(g,mat,aantal)
 }else mesh=new T.Mesh(bron,mat)
 mesh.receiveShadow=mesh.castShadow=true
 mesh.name=parkeertypes[i].model
 return mesh
}
export function auto(i,scene){
 const root=new T.Group(),mesh=wagenMesh(scene,i)
 root.add(mesh)
 const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({transparent:true,opacity:.46,depthWrite:false,color:0x0c1012}))
 shade.rotation.x=-Math.PI/2;shade.scale.set(parkeertypes[i].w*1.14,parkeertypes[i].l*1.05,1);shade.position.y=.038;root.add(shade)
 const {stand,lamp,deuk}=mesh.material.userData
 return {root,move(a,dt,lights){
  const v=a.los?-Math.sin(a.yaw)*a.vx-Math.cos(a.yaw)*a.vz:a.v
  stand.x=(stand.x-v*dt/mesh.geometry.userData.assen.z)%(2*Math.PI)
  stand.y+=((a.los?0:a.stuur||0)-stand.y)*(1-Math.exp(-7*dt))
  const aan=performance.now()%760<380
  lamp.set(lights?1:.041,a.brake?1:lights?.34:.014,aan&&(a.los||a.signal===-1)?1:0,aan&&(a.los||a.signal===1)?1:0)
  if(a.deuk)deuk.fromArray(a.deuk);else deuk.set(0,0,0)
 }}
}
