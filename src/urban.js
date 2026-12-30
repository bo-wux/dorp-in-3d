// Custom skin for AlekseiPresnaykov's static CyberPunk Character, CC BY 4.0.
// Motion is sampled from the hidden Rocketbox armature in player-local space.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {herhaalDownload} from './spelverzoek.js'
const V=T.Vector3,Q=T.Quaternion
const {smoothstep,clamp}=T.MathUtils
export async function streetModel(root,guide,source,bone,ground){
 const scene=(await herhaalDownload(()=>new GLTFLoader().loadAsync('urban.glb'))).scene
 guide.visible=false
 const list=[],index={},rest={}
 function joint(name,parent,x,y,z){
  const b=new T.Bone()
  b.name=name
  rest[name]=new V(x,y,z)
  b.position.copy(rest[name])
  if(parent)b.position.sub(rest[parent])
  ;(parent?list[index[parent]]:root).add(b)
  index[name]=list.length;list.push(b)
 }
 joint('hips',null,0,.959,0)
 joint('back','hips',0,1.083,0)
 joint('chest','back',0,1.30,0)
 joint('head','chest',0,1.591,.005)
 for(const [s,k] of [['L',1],['R',-1]]){
  joint('arm'+s,'chest',.201*k,1.486,-.018)
  joint('elbow'+s,'arm'+s,.265*k,1.21,-.019)
  joint('hand'+s,'elbow'+s,.294*k,1.018,.027)
  joint('fingers'+s,'hand'+s,.294*k,.922,.018)
  joint('upper'+s,'hips',.102*k,.927,.002)
  joint('knee'+s,'upper'+s,.137*k,.508,.024)
  joint('shoe'+s,'knee'+s,.15*k,.102,.008)
 }
 // A curved peak, six stitched panels, a contrasting strap and a woven patch.
 const cap=new T.Group()
 cap.position.set(0,.202,-.003)
 list[index.head].add(cap)
 const fabric=new T.MeshStandardMaterial({color:0x161b22,roughness:.89,side:T.DoubleSide})
 const thread=new T.MeshStandardMaterial({color:0x353942,roughness:.9})
 const piping=new T.MeshStandardMaterial({color:0x963c28})
 function piece(g,m,x=0,y=0,z=0){
  const mesh=new T.Mesh(g,m)
  mesh.position.set(x,y,z);cap.add(mesh);mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
 piece(new T.SphereGeometry(1,36,16,0,Math.PI*2,0,Math.PI*.52).scale(.098,.103,.119),fabric)
 piece(new T.CylinderGeometry(.098,.097,.022,40,1,true).scale(1,1,1.21),fabric,0,.001)
 piece(new T.SphereGeometry(.008,10,6),thread,0,.102)
 piece(new T.BoxGeometry(.091,.018,.006),thread,0,0,-.116)
 piece(new T.BoxGeometry(.021,.019,.007),piping,.024,0,-.119)
 for(let i=0;i<6;i++){
  const a=Math.PI*(i+.5)/3
  const path=Array.from({length:14},(_,k)=>{
   const t=k*Math.PI/26
   return new V(.0985*Math.sin(t)*Math.sin(a),.103*Math.cos(t),.119*Math.sin(t)*Math.cos(a))
  })
  piece(new T.TubeGeometry(new T.CatmullRomCurve3(path),14,.0012,4),thread)
 }
 const peak=new T.SphereGeometry(1,32,8).scale(.094,.004,.079)
 const pos=peak.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)-2.9*pos.getX(i)**2-.105*pos.getZ(i))
 peak.computeVertexNormals();piece(peak,fabric,0,.002,.112)
 const mark=piece(new T.BoxGeometry(.064,.037,.006),piping,0,.044,.108);mark.rotation.x=-.35
 for(const x of [-.018,-.003,.012]){
  const bar=piece(new T.BoxGeometry(.007,.021,.005),new T.MeshStandardMaterial({color:0xe9e0ca}),x,.045,.113)
  bar.rotation.set(-.35,0,-.29)
 }
 root.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(list)
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld).translate(0,.006,-.049)
  const pos=g.attributes.position
  const indices=[],weights=[],colors=[]
  const material=o.material
  const face=/Head|Mask|Cornea|^material$/.test(material.name)
  const pants=material.name==='Legs2'
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),w=Math.abs(x),s=x>0?'L':'R'
   let a='hips',b='back',mix=smoothstep(y,1.01,1.18)
   if(face){a=b='head'}
   else if(pants&&y<1.035){
    if(y<.219){a='shoe'+s;b='knee'+s;mix=smoothstep(y,.07,.19)}
    else if(y<.74){a='knee'+s;b='upper'+s;mix=smoothstep(y,.422,.585)}
    else {a='upper'+s;b='hips';mix=smoothstep(y,.827,.999)}
   }else if(!pants&&w>.199&&y<1.56){
    if(y<.94){a='fingers'+s;b='hand'+s;mix=smoothstep(y,.896,.938)}
    else if(y<1.13){a='hand'+s;b='elbow'+s;mix=smoothstep(y,.97,1.057)}
    else if(y<1.336){a='elbow'+s;b='arm'+s;mix=smoothstep(y,1.144,1.288)}
    else{a='arm'+s;b='chest';mix=Math.max(smoothstep(y,1.434,1.569),1-smoothstep(w,.195,.247))}
   }else if(y>1.17){
    a='back';b='chest';mix=smoothstep(y,1.17,1.42)
   }
   const tint=pants?(y<.165?.58:.19):1
   // The forearms share a texture with the jacket. Fade out at the cuffs.
   const skin=material.name==='Head1'?1:
    material.name==='Chest2'&&w>.222?1-smoothstep(y,1.104,1.137):0
   colors.push(tint+skin*1.1,tint+skin*1.28,tint+skin*1.18)
   indices.push(index[a],index[b],0,0);weights.push(1-mix,mix,0,0)
  }
  material.vertexColors=true
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const mesh=new T.SkinnedMesh(g,material)
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
  material.envMapIntensity=.64
  if(material.map)material.map.anisotropy=4
  root.add(mesh);mesh.bind(skeleton,new T.Matrix4())
 })
 const inv=new T.Matrix4(),v=new V(),dest=new V(),q=new Q(),parentQ=new Q()
 const get=(b,out)=>out.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv)
 const j=name=>list[index[name]]
 function orient(key,child,a,b,xFactor=1){
  const driver=get(b,dest).sub(get(a,v)).normalize()
  driver.x*=xFactor;driver.normalize()
  const part=j(key)
  part.parent.getWorldQuaternion(parentQ).invert()
  driver.applyQuaternion(root.quaternion).applyQuaternion(parentQ)
  part.quaternion.setFromUnitVectors(v.copy(rest[child]).sub(rest[key]).normalize(),driver)
 }
 const L=bone('L Hand'),R=bone('R Hand')
 function seat(turn,bank=false){
  const hips=j('hips')
  hips.position.set(0,bank?.59:.425,0)
  hips.rotation.set(0,0,0)
  j('back').rotation.set(-.21,0,0);j('chest').rotation.set(.095,0,0)
  j('head').rotation.set(.11,turn*.42,0)
  for(const s of ['L','R']){
   const side=s==='L'?1:-1
   j('fingers'+s).rotation.z=-side*1.04
   j('upper'+s).rotation.set(bank?-1.54:-1.36,0,0)
   j('knee'+s).rotation.set(bank?1.44:.92,0,0)
   j('shoe'+s).rotation.set(bank?.1:.18,0,0)
   j('arm'+s).rotation.set(bank?-.14:-.61-side*turn*.34,side*.1,-side*.14)
   j('elbow'+s).rotation.set(bank?-.92:-1.36,side*.08,-side*.12)
  }
 }
 function update(run,flex,air,look,cycle,bank){
  root.updateMatrixWorld(true)
  inv.copy(root.matrixWorld).invert()
  const hips=j('hips')
  get(source.hips,dest)
  hips.position.set(dest.x*.7,.95+clamp(dest.y-.93,-.26,.08),dest.z*.6)
  hips.position.y=T.MathUtils.lerp(hips.position.y,cycle.pelvis,run)
  hips.position.x+=run*.018*cycle.swing
  hips.rotation.set(0,cycle.twist*run*.35,-bank*.27)
  const sway=get(source['upperarm_L'],v).sub(get(source['upperarm_R'],dest))
  const twist=T.MathUtils.lerp(clamp(-sway.z*.95,-.22,.22),-cycle.twist,run)
  j('back').rotation.set(run*cycle.lean*.54+flex*.22+air*.12,twist*.42-cycle.twist*run*.35,-bank*.48+run*cycle.swing*.035)
  j('chest').rotation.set(run*cycle.lean*.46+flex*.17,twist*.58,-bank*.25)
  j('head').rotation.set(-run*cycle.lean*.78-flex*.24,look-twist*.82,bank*.55)
  let delta=-Infinity,contact=0
  for(const s of ['L','R']){
   const side=s==='L'?1:-1
   const thigh=source['thigh_'+s],calf=source['calf_'+s],foot=source['foot_'+s]
   orient('upper'+s,'knee'+s,thigh,calf,.77)
   orient('knee'+s,'shoe'+s,calf,foot,.81)
   orient('arm'+s,'elbow'+s,source['upperarm_'+s],source['forearm_'+s])
   orient('elbow'+s,'hand'+s,source['forearm_'+s],s==='L'?L:R)
   j('fingers'+s).rotation.z=-side*1.18*Math.max(run,air)
   const limb=s==='L'?cycle.left:cycle.right
   const shoe=j('shoe'+s)
   shoe.parent.getWorldQuaternion(parentQ)
   q.copy(root.quaternion).multiply(new Q().setFromEuler(new T.Euler(.21*air+run*limb.pitch,side*.056,0)))
   shoe.quaternion.copy(parentQ.invert().multiply(q))
   shoe.updateWorldMatrix(true,false)
   delta=Math.max(delta,.102-get(shoe,dest).y)
   if(limb.support>0&&run>.01){
    // Use only the stance foot for the height correction. Sample the
    // heel and forefoot separately as the shoe rolls over the ground.
    let supportY=-Infinity
    for(const z of [-.065,.153,.197]){
     v.set(0,z>.17?-.092:-.101,z).applyMatrix4(shoe.matrixWorld)
     supportY=Math.max(supportY,ground(v.x,v.z)-v.y)
    }
    contact+=limb.support*clamp(supportY,-.055,.055)
   }
  }
  hips.position.y+=T.MathUtils.lerp(clamp(delta,-.14,.11),contact,run)*(1-air)
 }
 function entry(low,dip,sit,inside){
  root.updateMatrixWorld(true)
  inv.copy(root.matrixWorld).invert()
  const hips=j('hips')
  hips.position.set(0,.95-.525*low,0)
  hips.rotation.set(0,0,0)
  j('back').rotation.set(.15+.69*dip-.36*sit,0,0)
  j('chest').rotation.set(.21*dip+.095*sit,0,0)
  j('head').rotation.set(.11*sit,-.32*(1-inside),0)
  for(const s of ['L','R']){
   orient('upper'+s,'knee'+s,source['thigh_'+s],source['calf_'+s])
   orient('knee'+s,'shoe'+s,source['calf_'+s],source['foot_'+s])
   orient('arm'+s,'elbow'+s,source['upperarm_'+s],source['forearm_'+s])
   orient('elbow'+s,'hand'+s,source['forearm_'+s],s==='L'?L:R)
   j('shoe'+s).rotation.set(.18*sit,0,0)
  }
 }
 return {update,seat,entry}
}
