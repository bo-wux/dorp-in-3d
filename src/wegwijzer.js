import {kaartbeeld} from './kaartbeeld.mjs'

export function wegwijzer({d,centrum,span,blokken,startpunten,speler,spelers}){
 const el=id=>document.getElementById(id)
 const canvas=el('mini'),m=canvas.getContext('2d'),keuze=el('bestemming')
 const kandidaten=new Map(),straat=new Map()
 for(const [j,[x,z,,naam]] of startpunten.entries()){
  if(!straat.has(naam))straat.set(naam,j)
  if(!kandidaten.has(naam.toLowerCase()))kandidaten.set(naam.toLowerCase(),[naam,x,z])
 }
 for(const p of d.panden){
  const [x,z]=p.contour.coordinates.flat(Infinity)
  for(const [,adres] of p.adressen)kandidaten.set(adres.toLowerCase(),[adres,x,z])
 }
 function selecteer(x,z){
  let afstand=Infinity,idx=0
  startpunten.forEach(([u,v],j)=>{
   const a=(u-x)**2+(v-z)**2
   if(a<afstand){afstand=a;idx=j}
  })
  keuze.value=String(straat.get(startpunten[idx][3]))
  keuze.dataset.punt=idx
  teken()
 }
 const kaart=kaartbeeld(canvas,teken,(x,z)=>{
  wisZoekvraag()
  selecteer(x,z)
 },centrum,span,speler)
 const index=()=>Number(keuze.dataset.punt??keuze.value)
 keuze.onchange=()=>{
  delete keuze.dataset.punt
  wisZoekvraag()
  const [x,z]=startpunten[index()]
  kaart.centreer(x,z)
 }
 el('zoek').oninput=e=>{
  const q=e.target.value.trim().toLowerCase()
  el('ga').disabled=!!q&&!kandidaten.has(q)
  el('adressen').replaceChildren()
  el('treffer').textContent=''
  if(!q)return
  let aantal=0
  for(const [key,[naam]] of kandidaten)if(key.includes(q)){
   el('adressen').append(new Option(naam,naam))
   if(++aantal===15)break
  }
  const match=kandidaten.get(q)
  if(!match){el('treffer').textContent=aantal?'Kies een volledig adres of een straat.':'Geen treffer. Probeer alleen de straatnaam.';return}
  const [naam,x,z]=match
  selecteer(x,z)
  kaart.centreer(x,z)
  el('treffer').textContent=naam+' · dichtstbijzijnde vrije startpunt op '+startpunten[index()][3]
 }
 function teken(){
  const {cx,cz,k}=kaart.stand,w=canvas.width,h=canvas.height
  const punt=(x,z)=>[w/2+(x-cx)*k,h/2+(z-cz)*k]
  m.fillStyle='#193c36';m.fillRect(0,0,w,h)
  function lijn(r){
   m.moveTo(...punt(...r[0]))
   for(let j=1;j<r.length;j++)m.lineTo(...punt(...r[j]))
  }
  m.fillStyle='#43635a'
  for(const {b,r} of blokken){
   if(b.max.x<cx-w/2/k||b.min.x>cx+w/2/k||b.max.y<cz-h/2/k||b.min.y>cz+h/2/k)continue
   m.beginPath();for(const ring of r)lijn(ring)
   m.fill('evenodd')
  }
  m.strokeStyle='#92afa3';m.lineWidth=Math.max(2,Math.min(15,4*k))
  m.beginPath()
  for(const [,r] of d.wegen)lijn(r)
  if(!d.wegen.length)lijn([[0,-177],[0,177]])
  m.stroke()
  const schaal=w/canvas.clientWidth
  function stip(x,z,kleur,r){
   m.fillStyle=kleur;m.beginPath();m.arc(...punt(x,z),r*schaal,0,7);m.fill()
  }
  for(const [x,z] of spelers())stip(x,z,'#79c8ff',5)
  stip(...startpunten[index()].slice(0,2),'#ffb25d',9)
  stip(...speler(),'#c9ff80',5)
 }
 function wisZoekvraag(){
  el('ga').disabled=false
  el('zoek').value='';el('treffer').textContent=''
 }
 return {index,open(){kaart.focus(false)},teken}
}
