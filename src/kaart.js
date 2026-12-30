import {spelbestand} from './spelverzoek.js'
import {startCache} from './spelcache.js'
import {speel} from './speel.js'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'

const el=id=>document.getElementById(id)
async function openKaart(){
const [d]=await Promise.all([spelbestand('/bouwlaag.json','no-cache'),startCache()]);d.stijl??={}
const i=d.info, bgt=d.wegdelen?.length
const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.1,50000)
const view=el('view')
let renderer
try{
 renderer=new T.WebGLRenderer({antialias:!view?.dataset.herstel,canvas:view||undefined})
}catch(e){
 if(!view||view.dataset.herstel)throw e
 view.dataset.herstel='1'
 renderer=new T.WebGLRenderer({antialias:false,canvas:view})
}
if(!el('rijden'))renderer.setPixelRatio(Math.min(2,devicePixelRatio))
const canvas=renderer.domElement
canvas.id='view';document.body.prepend(canvas)
const orbit=new OrbitControls(camera,canvas)
orbit.maxPolarAngle=Math.PI*.49
scene.background=new T.Color('#c7e0e5')
scene.add(new T.HemisphereLight(0xfffaff,0xffe6d5,1.9))
const zon=new T.DirectionalLight(0xfff4db,2.1)
zon.position.set(-110,160,70)
scene.add(zon)
const V=T.Vector3, voorwerpen=[], assen=new T.Group()
const palet=new Map()
// Houd de pandviewer per pand selecteerbaar. Bundel in het spel per vak en materiaal.
const groepen=new Map()
function voegToe(pos,tint,pand){
  if(!pos.length)return
  if(pand&&el('rijden')){
    const sleutel=[Math.floor(pos[0]/96),Math.floor(pos[2]/96),tint].join('/')
    if(!groepen.has(sleutel))groepen.set(sleutel,{pos:[],tint})
    const groep=groepen.get(sleutel)
    for(const n of pos)groep.pos.push(n)
    return
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  if(!palet.has(tint))palet.set(tint,new T.MeshLambertMaterial({color:tint,side:T.DoubleSide}))
  const m=new T.Mesh(g,palet.get(tint))
  scene.add(m)
  if(pand){m.userData.pand=pand;voorwerpen.push(m)}
}
// Projecteer elk vlak op de twee assen die het grootste oppervlak behouden.
function vlak(pos,ringen){
  const n=new V(), buiten=ringen[0]
  for(let j=0;j<buiten.length;j++)n.add(new V().crossVectors(buiten[j],buiten[(j+1)%buiten.length]))
  const [a,b]=['x','y','z'].sort((a,b)=>Math.abs(n[a])-Math.abs(n[b]))
  const vlak2=ringen.map(r=>r.map(p=>new T.Vector2(p[a],p[b])))
  for(let j=0;j<vlak2.length;j++){
    const r=vlak2[j]
    if(r.length>2 && r[0].equals(r.at(-1))){r.pop();ringen[j].pop()}
  }
  const punten=ringen.flat()
  for(const tri of T.ShapeUtils.triangulateShape(vlak2[0],vlak2.slice(1)))
    for(const k of tri){const v=punten[k]; pos.push(v.x,v.y,v.z)}
}
function polygonen(g){
  return g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:
    (g.geometries||[]).flatMap(polygonen)
}
function horizontaal(pos,g,y){
  for(const poly of polygonen(g))vlak(pos,poly.map(r=>r.map(([x,z])=>new V(x,y,z))))
}
const grond=[]
horizontaal(grond,d.grens,-.045)
voegToe(grond,'#a4b994')
const bounds=new T.Box3().setFromObject(scene)
const centrum=bounds.getCenter(new V()), maat=bounds.getSize(new V()), span=Math.max(maat.x,maat.z)
const wegen=[]
for(const [functie,materiaal,g] of d.wegdelen||[]){
  const pos=[]
  horizontaal(pos,g,0)
  voegToe(pos,/voet|parkeren/.test(functie)?'#cec6b6':/fiets/.test(functie)?'#b57763':/asfalt|gesloten/.test(materiaal)?'#707981':'#a39789')
}
const lijnen=new T.LineBasicMaterial({color:0xffe552,depthTest:false})
const segmenten=[]
for(const [naam,lijn] of d.wegen){
  const as=new T.Line(new T.BufferGeometry().setFromPoints(lijn.map(([x,z])=>new V(x,.1,z))),lijnen)
  as.renderOrder=5
  assen.add(as)
  for(let k=1;k<lijn.length;k++){
    const [x,z]=lijn[k-1], [u,v]=lijn[k],len=Math.hypot(u-x,v-z)
    if(len<.02)continue
    segmenten.push([x,z,u,v,naam])
    if(bgt)continue
    const a=2.8*(z-v)/len,b=2.8*(u-x)/len
    wegen.push(x+a,0,z+b,x-a,0,z-b,u+a,0,v+b,u+a,0,v+b,x-a,0,z-b,u-a,0,v-b)
  }
}
voegToe(wegen,'#848b90')
assen.visible=false
scene.add(assen)
for(const p of d.panden){
  const stijl=d.stijl[p.id]||{}, dak=[],muur=[]
  if(p.faces.length){
    let basis=Infinity
    for(const [, ...ringen] of p.faces)for(const r of ringen)for(const q of r)basis=Math.min(basis,q[2])
    for(const [type,...ringen] of p.faces)
      vlak(type?dak:muur,ringen.map(r=>r.map(([x,z,y])=>new V(x,y-basis,z))))
  }else{
    const h=stijl.hoogte??(p.adressen.length?6:3)
    horizontaal(dak,p.contour,h)
    for(const poly of polygonen(p.contour))for(const r of poly)for(let k=1;k<r.length;k++){
      const [x,z]=r[k-1], [u,v]=r[k]
      muur.push(x,0,z,u,0,v,u,h,v,x,0,z,u,h,v,x,h,z)
    }
  }
  const nr=Number(p.id.slice(-3))
  voegToe(muur,stijl.steen||['#d7c4a6','#c7aa91','#dccdb9'][nr%3],p)
  voegToe(dak,stijl.dak||(p.model?['#51616a','#ac5840','#835950','#45515a'][nr%4]:'#f4a037'),p)
}
for(const [id,g] of groepen){
  voegToe(g.pos,g.tint)
  groepen.delete(id)
}
if(el('rijden'))return speel({scene,camera,renderer,orbit,d,segmenten,centrum,span,polygonen,zon,bounds})
el('naam').textContent=document.title=i.woonplaats+' · 3D'
el('info').textContent=d.panden.length+' panden in beeld · '+i.met3DBAG+' met 3DBAG · '+(bgt?'BGT-wegdelen':'geschatte wegbreedte')
let straat=false, doel=centrum.clone(), draai=0, kantel=0, druk, vorig
const toetsen=new Set()
function overzicht(){
  straat=false; orbit.enabled=true
  camera.position.copy(centrum).add(new V(.28,.91,1.02).multiplyScalar(span*(innerWidth<innerHeight?1.5:1)))
  orbit.target.copy(centrum);orbit.update()
}
function kijk(){
  camera.rotation.set(kantel,draai,0,'YXZ')
}
function loop(){
  let best=Infinity, start
  for(const [x,z,u,v] of segmenten){
    const t=T.MathUtils.clamp(((doel.x-x)*(u-x)+(doel.z-z)*(v-z))/((u-x)**2+(v-z)**2),0,1)
    const punt=new V(x+(u-x)*t,1.65,z+(v-z)*t),afstand=punt.distanceTo(doel)
    if(afstand<best){best=afstand;start=punt}
  }
  if(!start)return
  straat=true;orbit.enabled=false;camera.position.copy(start)
  draai=Math.atan2(start.x-doel.x,start.z-doel.z);kantel=.12;kijk()
}
el('reset').onclick=()=>{doel=centrum.clone();overzicht();el('pand').textContent='Klik op een pand voor de BAG-code.'}
el('laag').onclick=loop
el('as').onclick=()=>assen.visible=!assen.visible
canvas.onpointerdown=e=>{druk=vorig=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
  if(!straat||!vorig)return
  draai-=(e.clientX-vorig[0])*.005;kantel=T.MathUtils.clamp(kantel-(e.clientY-vorig[1])*.005,-1.45,1.45)
  vorig=[e.clientX,e.clientY];kijk()
}
canvas.onpointercancel=()=>{vorig=druk=null}
canvas.onpointerup=e=>{
  vorig=null
  if(e.button||!druk||Math.hypot(e.clientX-druk[0],e.clientY-druk[1])>5)return
  const ray=new T.Raycaster()
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  const hit=ray.intersectObjects(voorwerpen,false)[0]
  if(!hit)return
  const p=hit.object.userData.pand
  doel=new T.Box3().setFromObject(hit.object).getCenter(new V());doel.y=1.65
  el('pand').textContent=(p.adressen.map(a=>a[1]).join(', ')||'Geen gekoppeld woonadres')+'\nBAG '+p.id+' · '+p.year+'\n'+(p.model?'3DBAG · LoD 2.2':'Geschat volume')
}
window.onkeydown=e=>toetsen.add(e.code)
window.onkeyup=e=>toetsen.delete(e.code)
window.onblur=()=>toetsen.clear()
window.onresize=()=>{
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
window.onresize();overzicht()
const id=location.hash.slice(1)
if(!d.panden.length)el('pand').textContent='Lege kaart · voer node importeer.mjs uit met een bouwlaag.'
if(id){
 const m=voorwerpen.find(o=>o.userData.pand.id===id)
 if(m){
  const p=m.userData.pand
  for(const deel of voorwerpen)if(deel.userData.pand===p){deel.material=deel.material.clone();deel.material.emissive.set(0x563515)}
  doel=new T.Box3().setFromObject(m).getCenter(new V())
  orbit.target.copy(doel)
  camera.position.copy(doel).add(new V(16,19,29));orbit.update()
  el('pand').textContent=p.adressen.map(r=>r[1]).join(', ')+' · BAG '+id+' · '+p.year+' · '+(p.model?'3DBAG':'Geschat')
 }
}
window.addEventListener('hashchange',()=>location.reload())
const klok=new T.Clock()
renderer.setAnimationLoop(()=>{
 const dt=Math.min(.06,klok.getDelta())
 if(straat){
  const key=(a,b)=>Number(toetsen.has(a)||toetsen.has(b))
  const dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
  const dz=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
  camera.position.add(new V(dx,0,dz).normalize().applyAxisAngle(new V(0,1,0),draai).multiplyScalar(dt*6))
 }
 renderer.render(scene,camera)
})

}
openKaart().catch(e=>{window.dispatchEvent(new CustomEvent('loadfailed',{detail:e}));console.error(e);el('naam').textContent='Laden mislukt · '+e.message})
