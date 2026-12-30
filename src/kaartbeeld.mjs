// De korte zijde van de kaart meet 'size' meter. Alle invoer en tekenlagen
// gebruiken dezelfde schaal, ook na het draaien van een telefoon.
export function kaartbeeld(canvas,teken,kies,centrum,span,speler){
 const atlas=canvas.closest('#kaartmenu'),knop=id=>atlas.querySelector('#'+id)
 const minimum=Math.min(65,span/4),begrens=(x,min,max)=>Math.max(min,Math.min(x,max))
 const maximum=span*1.14, dichtbij=Math.min(maximum/2,360)
 let cx=centrum.x,cz=centrum.z,size=maximum,k=1
 function verplaats(x,z,meters){
  size=begrens(meters,minimum,maximum)
  k=Math.min(canvas.width,canvas.height)/size
  // Begrens op de korte zijde zodat het punt onder de muis ook bij de
  // eerste zoomstap vanuit het overzicht op zijn plek blijft.
  const bereik=(maximum-size)/2
  cx=centrum.x+begrens(x-centrum.x,-bereik,bereik)
  cz=centrum.z+begrens(z-centrum.z,-bereik,bereik)
  knop('zoomIn').disabled=size===minimum
  knop('zoomUit').disabled=size===maximum
  knop('focus').textContent=size===maximum?'Mijn positie':'Hele kaart'
  teken()
 }
 function formaat(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const resolutie=Math.min(2,3000/Math.max(w,h))
  const breedte=Math.round(w*resolutie),hoogte=Math.round(h*resolutie)
  if(canvas.width===breedte&&canvas.height===hoogte)return false
  canvas.width=breedte
  canvas.height=hoogte
  return true
 }
 function focus(dorp){
  formaat()
  if(dorp)verplaats(...speler(),dichtbij)
  else verplaats(centrum.x,centrum.z,maximum)
 }
 new ResizeObserver(()=>{
  if(!atlas.hidden&&formaat())verplaats(cx,cz,size)
 }).observe(canvas)
 knop('focus').onclick=()=>focus(size===maximum)
 function centreer(x,z){verplaats(x,z,Math.min(size,dichtbij))}

 // Posities in canvaspixels ten opzichte van het midden.
 function punt(e){
  const r=canvas.getBoundingClientRect()
  return {x:((e.clientX-r.left)/r.width-.5)*canvas.width,
          z:((e.clientY-r.top)/r.height-.5)*canvas.height}
 }
 function zoom(factor,van={x:0,z:0},naar=van){
  const nieuw=begrens(size/factor,minimum,maximum)
  verplaats(cx+(van.x-naar.x*nieuw/size)/k,cz+(van.z-naar.z*nieuw/size)/k,nieuw)
 }
 knop('zoomIn').onclick=()=>zoom(1.5)
 knop('zoomUit').onclick=()=>zoom(1/1.5)
 window.addEventListener('keydown',e=>{
  if(atlas.hidden||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select'))return
  if(['+','=','-'].includes(e.key)){
   e.preventDefault()
   zoom(e.key==='-'?1/1.5:1.5)
  }
 })
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  const delta=e.deltaY*(e.deltaMode===0?1:32)
  zoom(Math.exp(-begrens(delta,-160,160)*.003),punt(e))
 },{passive:false})

 const vingers=new Map()
 let gesleept=false
 function gebaar(){
  const [a,b]=vingers.values()
  if(!b)return {...a,afstand:1}
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,afstand:Math.max(1,Math.hypot(a.x-b.x,a.z-b.z))}
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||vingers.size>=2)return
  gesleept=vingers.size>0
  vingers.set(e.pointerId,punt(e))
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!vingers.has(e.pointerId))return
  const van=gebaar(),p=punt(e)
  if(!gesleept&&Math.hypot(p.x-van.x,p.z-van.z)<5*canvas.width/canvas.clientWidth)return
  gesleept=true
  vingers.set(e.pointerId,p)
  const naar=gebaar()
  zoom(naar.afstand/van.afstand,van,naar)
 }
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>vingers.delete(e.pointerId)
 atlas.addEventListener('close',()=>vingers.clear())
 canvas.onclick=e=>{
  if(gesleept)return
  const p=punt(e)
  kies(cx+p.x/k,cz+p.z/k,k)
 }
 function zichtbaar(x,z){
  return Math.abs(x-cx)*k<canvas.width/2-24&&Math.abs(z-cz)*k<canvas.height/2-24
 }
 return {focus,centreer,zichtbaar,get stand(){return {cx,cz,size,k}}}
}
