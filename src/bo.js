import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {herhaalDownload} from './spelverzoek.js'

const {smoothstep,lerp}=T.MathUtils
// Lower the existing hood onto the shoulders in the bind pose. The cloth
// stays with the torso when the player's head turns.
function lowerHood(body){
 const geometry=body.geometry=body.geometry.clone()
 const {position,skinWeight,skinIndex}=geometry.attributes
 const chest=body.skeleton.bones.findIndex(b=>b.name==='Bip01_Spine2')
 const v=new T.Vector3(),p=new T.Vector3()
 const upperLimit=.619
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i)
  if(p.y<upperLimit)continue
  if(Math.abs(p.x)>.127){
   const slope=(1-smoothstep(Math.abs(p.x),.128,.201))*smoothstep(p.y,.62,.661)
   position.setY(i,p.y-.008*slope)
   continue
  }
  const shoulder=smoothstep(Math.abs(p.x),.044,.127)*(1-smoothstep(p.z,-.02,.051))
  const line=upperLimit+.035*shoulder+.031*(1-shoulder)*(1-smoothstep(p.z,-.096,-.034))
  if(p.y<line)continue
  const t=(p.y-line)/(1-line)
  const d=Math.hypot(p.x,p.z)
  const front=smoothstep(p.z,-.022,.097)
  const k=smoothstep(t,0,.114)
  const f=(.061+.006*Math.sin(t*7)+.004*Math.cos(t*22))/Math.max(.01,d)
  v.set(p.x*lerp(1,f,k),line-Math.sin(t*2.35)*.025-front*.021*k,
     p.z*lerp(1,f,k)-(.017+.040*front)*t)
  const fold=lerp(1-smoothstep(Math.abs(p.x),.105,.127),1,smoothstep(p.y,.656,.686))
  v.lerp(p,1-fold)
  position.setXYZ(i,v.x,v.y,v.z)
  skinWeight.setXYZW(i,1,0,0,0);skinIndex.setXYZW(i,chest,0,0,0)
 }
 geometry.computeVertexNormals()
}
function neck(body,map){
 const p=[],t=[],w=[],bones=[],colors=[]
 const joint=name=>body.skeleton.bones.findIndex(b=>b.name==='Bip01_'+name)
 const n=96,uv=[]
 const rings=[
  [1454,80,73,-7,.41],[1484,75,71,-4,.64],[1504,68,65,-3,.82],
  [1522,61,60,-1,.91],[1536,56,59,1,.97],[1549,54,60,2,1],
  [1561,54,60,4,1],[1571,55,61,5,.95],[1583,56,62,7,.90],
  [1595,58,63,9,.78],[1607,60,63,8,.74],[1634,60,62,7,.69]
 ]
 const [head,throat,spine]=['Head','Neck','Spine2'].map(joint)
 for(const [j,[y,rx,rz,z,l]] of rings.entries())for(let i=0;i<n;i++){
  const a=i/n*2*Math.PI
  const front=Math.cos(a),side=Math.sin(a)
  // Smooth sternomastoid ridges converge toward the collarbone.
  const height=smoothstep(y,1470,1594)
  const ridge=Math.exp(-(((Math.acos(front)-.65-height*.84)/.18)**2))
  const adam=Math.exp(-((a<Math.PI?a:2*Math.PI-a)**2*39+((y-1531)/13)**2))
  const line=1+.047*ridge+.043*adam
  p.push(.001*rx*side*line,.001*y,.001*(z+rz*front*line))
  const s=smoothstep(y,1506,1575),h=smoothstep(y,1534,1602)
  bones.push(head,throat,spine,0);w.push(h,s-h,1-s,0)
  const angle=Math.acos(front)
  const under=smoothstep(y,1498,1556-13*front)*smoothstep(front,-.75,.78)
  const rim=smoothstep(y,1496-front*21,1540-front*21)
  const hairShadow=smoothstep(-front,.06,.92)*smoothstep(y,1534,1582)
  const shade=l*(1-.59*under)*(1-.48*hairShadow)*(.69+.31*rim)*(.91+.09*ridge)*(1-.18*smoothstep(y,1538,1578))
  // Reuse a small patch from the same head atlas, including its fine grain.
  const u=.06+.88*Math.abs(((a/Math.PI*4+.55)%2)-1)
  const v=.06+.88*Math.abs(((y-1450)/35+angle*.17)%2-1)
  uv.push((1586+u*390)/2048,(32+v*198)/1536)
  colors.push(.545*shade,.229*shade,.15*shade)
  const k=j*n+i,b=j*n+(i+1)%n
  if(j)t.push(k-n,b-n,k,k,b-n,b)
 }
 const g=new T.BufferGeometry()
 for(const [key,v,size] of [['position',p,3],['skinWeight',w,4],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(v,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
 g.setIndex(t);g.computeVertexNormals()
 const part=new T.SkinnedMesh(g,new T.MeshStandardMaterial({map,roughness:.86,vertexColors:true,side:T.DoubleSide}))
 part.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 grain=texture2D(map,vMapUv).rgb;
   vec3 base=textureLod(map,vMapUv,4.0).rgb;
   diffuseColor.rgb*=1.+clamp((grain-base)*1.12,-.14,.14);
  `)
 }
 part.name='Hals';part.frustumCulled=false;part.castShadow=part.receiveShadow=true
 body.parent.add(part)
 // The skinned clothing uses a quantized bind volume, not metre space.
 body.skeleton.bones[head].updateWorldMatrix(true,false)
 const toMesh=body.skeleton.bones[head].matrixWorld.clone().multiply(body.skeleton.boneInverses[head]).invert()
 g.applyMatrix4(toMesh)
 part.bind(body.skeleton,new T.Matrix4())
 // Fitted ribbed collar between the shirt and the folded hood.
 const lining=new T.BufferGeometry(),points=[],faces=[],yarn=[]
 const profile=[
  [50,49,1516],[60,59,1531],[65,65,1535],[68,67,1535],[70,69,1533],
  [74,73,1527],[77,77,1517],[79,80,1514],[82,83,1513],[86,85,1511],
  [91,88,1507],[94,89,1504],[103,91,1501],[114,93,1495],[121,95,1487],[125,95,1483],[126,96,1481],[125,94,1479],[120,82,1465],[108,68,1439]
 ]
 for(const [j,[x,z,y]] of profile.entries())for(let i=0;i<192;i++){
  const a=i/96*Math.PI,s=Math.sin(a),c=Math.cos(a)
  const h=y-5-21*c+1.6*Math.cos(3*a)+.9*Math.sin(7*a+.3*j)+smoothstep(j,8,13)*(3*Math.sin(9*a-.3*j)+3.6*Math.sin(6*a))
  const rib=j<8?1+.004*Math.cos(i*Math.PI):1+.012*Math.sin(13*a+j*.59)+.007*Math.cos(21*a-.2*j)
  points.push(.001*x*s*rib,.001*h,.001*(z*c*rib-3))
  const l=(j<8?.006+.004*(i%2):.013)*(1-.27*Math.exp(-((j-8)**2))-.43*Math.exp(-((j-17)**2)))
  yarn.push(l*.89,l*.97,l*1.1)
  const b=j*192+i,k=j*192+(i+1)%192
  if(j)faces.push(b-192,b,k-192,k-192,b,k)
 }
 lining.setAttribute('position',new T.Float32BufferAttribute(points,3))
 lining.setAttribute('color',new T.Float32BufferAttribute(yarn,3))
 lining.setIndex(faces);lining.computeVertexNormals()
 const spineTransform=body.skeleton.boneInverses[spine].clone().multiply(toMesh)
 lining.applyMatrix4(spineTransform)
 const inner=new T.Mesh(lining,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}))
 inner.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 yarnP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nyarnP=position;')
  shader.fragmentShader='varying vec3 yarnP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb*=.85+.30*fract(sin(dot(floor(yarnP*1700.),vec3(34.56,77.21,21.65)))*781.2);
  `)
 }
 inner.castShadow=inner.receiveShadow=true
 body.skeleton.bones[spine].add(inner)
}
// The root, crown and side planes each have a different growth direction.
function hairMaterial(mat){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 strand;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstrand=position;')
  shader.fragmentShader='varying vec3 strand;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=strand;
   float x=abs(p.x);
   float angle=degrees(atan(x,p.z));
   vec2 waveUV=vec2(526.+7.12*p.x,243.+1247.-7.60*p.y);
   vec3 wave=texture2D(map,clamp(waveUV,vec2(4.,517.),vec2(1020.,1018.))/vec2(1024.,1536.)).rgb;
   vec2 shortUV=vec2(494.-p.z*6.6-38.*sin(p.y*.067),1029.+abs(255.-abs(248.-p.y*5.15)));
   vec3 crop=texture2D(map,shortUV/vec2(1024.,1536.)).rgb;
   float w=smoothstep(51.,85.,p.y)*(1.-smoothstep(27.,62.,angle))
           *(1.-smoothstep(104.,134.,p.y))*(1.-smoothstep(300.,485.,abs(526.-waveUV.x)));
   wave=min(wave,vec3(.095,.084,.085));
   float s=smoothstep(39.,63.,angle)*(1.-smoothstep(72.,125.,p.y));
   vec3 fibre=diffuseColor.rgb*vec3(.78,.78,.85);
   fibre=mix(fibre,crop*vec3(.53,.53,.57)*vColor.rgb,.72*s);
   diffuseColor.rgb=mix(fibre,wave*vColor.rgb,.86*w);
   float lok=p.x+.44*p.y+5.*sin(p.y*.067+p.z*.035);
   float fijn=(1.-smoothstep(.42,2.1,fwidth(lok)))*smoothstep(38.,80.,p.y);
   float draad=sin(5.14*lok+.85*sin(11.*lok));
   diffuseColor.rgb*=1.+.17*fijn*draad;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.57+.083*draad,.65*fijn);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float randlicht=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
   totalEmissiveRadiance+=vec3(.008,.006,.004)*randlicht*(.69+.31*draad);
  `)
 }
}
const skinProjection=`
     // Project the temple and stubble from a second angle. Fold the
     // projection back onto skin where the reference is occluded.
     vec2 photo=vec2(1238.+5.75*(x-47.)+4.72*(78.-pt.z),1510.-7.64*pt.y);
     float limit=1488.+97.*smoothstep(1460.,1720.,photo.y)-156.*smoothstep(1820.,2170.,photo.y)
                 -242.*smoothstep(2150.,2390.,photo.y)-169.*smoothstep(1240.,1460.,2600.-photo.y);
     photo.x=limit-abs(limit-photo.x);
     photo.x=max(photo.x,1105.+217.*(1.-smoothstep(40.,61.,abs(pt.y))));
     photo.y=clamp(photo.y,1050.,2300.);
     vec2 sideUV=(vec2(1030.,4.)+(photo-vec2(1070.,960.))*vec2(533./575.,1024./1460.))/vec2(2048.,1536.);
     vec3 layer=texture2D(map,sideUV).rgb*vec3(1.11,1.12,1.33);
     vec3 tint=vec3(.565,.255,.171)*mix(.48,1.,smoothstep(-110.,-37.,pt.y));
     float section=smoothstep(-22.,26.,pt.z)*smoothstep(18.,51.,x);
     vec3 profile=mix(tint,layer,section*.82);
`
const contact=`
     vec2 ear=(vec2(pt.z,pt.y)-vec2(-7.,-17.))/vec2(21.,38.);
     skin*=1.-.4*exp(-dot(ear,ear))*smoothstep(55.,72.,x);
     skin*=.955+.09*fract(sin(dot(floor(pt*4.),vec3(19.2,87.65,7.27)))*7324.32);
     float angle=degrees(atan(x,pt.z));
     float root=89.-14.*smoothstep(8.,34.,angle)-27.*smoothstep(29.,53.,angle)-25.*smoothstep(52.,70.,angle);
     root-=34.*smoothstep(61.,73.,angle)-21.*smoothstep(77.,87.,angle);
     root-=73.*smoothstep(96.,127.,angle)+16.*smoothstep(125.,171.,angle);
     float stray=fract(63.13*sin(floor(angle*5.+pt.y*.09)))*3.;
     skin*=1.-.91*smoothstep(root-10.-stray,root+3.,pt.y);
`
function earMaterial(mat){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 earPoint,baseNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   earPoint=position;
   vec3 tangentNormal=vec3(sign(position.x),-.057-.115*smoothstep(23.,31.,-position.y),.1+.008*position.z);
   baseNormal=normalize(normalMatrix*tangentNormal);
  `)
  shader.fragmentShader='varying vec3 earPoint,baseNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 pt=earPoint;
   float x=abs(pt.x);
   float surface=78.12+.057*pt.y-.115*max(0.,-pt.y-24.)-.095*max(0.,pt.z)-.004*pt.z*pt.z;
   float join=(1.-smoothstep(.6,4.4,x-surface))*smoothstep(-2.,5.,pt.z);
   ${skinProjection}
   vec3 skin=profile;
   ${contact}
   float warm=smoothstep(.5,8.,x-surface);
   vec3 cartilage=diffuseColor.rgb*mix(vec3(1.,.945,.94),vec3(.99,.88,.92),warm);
   diffuseColor.rgb=mix(cartilage,skin,max(join,smoothstep(7.,11.,pt.z)));
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(mix(normal,baseNormal,max(join,smoothstep(7.,11.,pt.z))));
  `)
 }
}
export async function boHead(rig,head){
 const {scene}=await herhaalDownload(()=>new GLTFLoader().loadAsync('bo.glb?v=6'))
 let body
 rig.updateMatrixWorld(true)
 rig.traverse(m=>{
  if(!m.isSkinnedMesh)return
  if(m.material.name.endsWith('_head'))m.visible=false
  if(m.material.name.endsWith('_body'))body=m
 })
 lowerHood(body)
 neck(body,scene.getObjectByName('Gezicht').material.map)
 scene.traverse(m=>{
  if(!m.isMesh)return
  m.castShadow=m.receiveShadow=true
  m.material.envMapIntensity=.34
  if(m.name==='Kapsel')hairMaterial(m.material)
  if(m.name.startsWith('Oor'))earMaterial(m.material)
  if(m.name==='Gezicht'){
   const mimiek={value:new T.Vector2()}
   m.onBeforeRender=()=>{
    const t=performance.now()*.001,ronde=t%15.6
    const kort=Math.min(...[2.12,6.45,6.77,10.96,14.61].map(s=>Math.abs(ronde-s)))
    m.morphTargetInfluences[0]=1-smoothstep(kort,.016,.105)
    const groet=rig.userData.groet||0
    mimiek.value.set(.31*Math.sin(t*1.17)+groet,.29*Math.sin(t*.79+.21)+.86*groet)
   }
   m.material=m.material.clone()
   m.material.onBeforeCompile=shader=>{
    shader.uniforms.mimiek=mimiek
    shader.vertexShader='uniform vec2 mimiek; varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     localP=position;
     vec2 q=vec2(abs(position.x),position.y);
     float voor=smoothstep(43.,80.,position.z);
     vec2 wenk=(q-vec2(34.,18.))/vec2(26.,10.);
     vec2 wang=(q-vec2(33.,-69.))/vec2(19.,15.);
     float lach=voor*mimiek.y*exp(-dot(wang,wang));
     transformed.y+=voor*mimiek.x*2.35*exp(-dot(wenk,wenk))+3.22*lach;
     transformed.x+=sign(position.x)*lach*1.42;
    `)
    shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 pt=localP;
     float x=abs(pt.x);
     float jaw=smoothstep(42.,105.,-pt.y);
     float temple=smoothstep(43.,62.,x);
     ${skinProjection}
     float edge=smoothstep(39.+jaw*17.,73.+jaw*14.,pt.z);
     edge*=1.-.89*temple*(1.-smoothstep(65.,82.,pt.z));
     float outerLid=smoothstep(47.,59.,x)*(1.-smoothstep(3.,16.,abs(pt.y)));
     edge*=1.-.88*outerLid;
     vec3 skin=mix(profile,diffuseColor.rgb,edge);
     vec2 offset=(vec2(x,pt.y)-vec2(32.,1.))/vec2(29.,18.);
     float orbit=exp(-dot(offset,offset));
     skin*=1.+.39*orbit;
     vec2 underEye=(vec2(x,pt.y)-vec2(34.,-10.))/vec2(19.,7.6);
     float lid=exp(-dot(underEye,underEye))*smoothstep(68.,77.,pt.z);
     skin+=vec3(.029,.020,.014)*lid+vec3(.008,.006,.003)*orbit;
     vec2 cheek=(vec2(x,pt.y)-vec2(53.,-29.))/vec2(18.,22.);
     skin*=1.+.095*exp(-dot(cheek,cheek));
     ${contact}
     vec2 cheekBase=(vec2(x,pt.y)-vec2(36.,-47.))/vec2(24.,20.);
     float glow=exp(-dot(cheekBase,cheekBase))*smoothstep(47.,80.,pt.z);
     diffuseColor.rgb=skin*(1.+vec3(.032,.009,.014)*glow);
    `).replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     vec2 nose=vec2(x/22.,(pt.y+45.)/8.);
     float soft=exp(-dot(nose,nose))*smoothstep(80.,101.,pt.z);
     normal=normalize(mix(normal,normalize(mat3(viewMatrix)*vec3(0.,1.,0.)),.33*soft));
    `).replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float grazend=1.-clamp(abs(dot(normalize(vViewPosition),normal)),.0,1.);
     totalEmissiveRadiance+=diffuseColor.rgb*(.021+.075*orbit+vec3(.108,.047,.029)*grazend*grazend);
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec2 eye=(vec2(abs(localP.x),localP.y)-vec2(33.,-.8))/vec2(12.,4.7);
     float cornea=(1.-smoothstep(.61,1.,dot(eye,eye)))*smoothstep(80.,85.,localP.z);
     float tZone=exp(-x*x/330.)*smoothstep(-52.,9.,pt.y);
     roughnessFactor=mix(.66,.48,tZone);
     roughnessFactor=mix(roughnessFactor,.24,cornea);
     diffuseColor.rgb*=1.-.19*cornea;
    `)
   }
  }
  if(m.material.map)m.material.map.anisotropy=4
 })
 // Orient from rest space, retaining all neck, seat and gait motion.
 const rest=head.matrixWorld.clone().invert()
 scene.position.set(0,1.66,.025).applyMatrix4(rest)
 scene.quaternion.setFromRotationMatrix(rest)
 head.add(scene)
}
