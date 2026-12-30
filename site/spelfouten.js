// Alleen vaste categorieën en locaties in eigen spelcode. Geen vrije tekst of URL's.
(()=>{
 const script=document.querySelector('script[src^="game.js"]')
 const versie=(new URL(script.src).searchParams.get('v')||'basis').slice(-48)
 const gezien=new Set()
 const soorten=['TypeError','RangeError','ReferenceError','SyntaxError','SecurityError','AbortError','QuotaExceededError','NetworkError']
 let venster=0,pogingen=0
 function meld(fase,e,bron='',regel=0,kolom=0){
  if(gezien.size>=5)return
  const nu=performance.now()
  if(nu-venster>1000){venster=nu;pogingen=0}
  if(++pogingen>12&&fase==='Script')return
  try{
   const type=soorten.includes(e?.name)?e.name:'Error'
   const frames=[]
   function frame(url,l,k){
    if(!url)return
    const u=new URL(url,location.href)
    if(u.origin!==location.origin||!/^\/(game|hud|microfoon|meting)\.js$|^\/spel\.html$/.test(u.pathname))return
    const f=u.pathname.slice(1)+':'+l+':'+k
    if(!frames.includes(f))frames.push(f)
   }
   frame(bron,regel,kolom)
   for(const m of String(e?.stack||'').slice(0,2000).matchAll(/(https?:\/\/[^\s()]+?):(\d+):(\d+)/g)){
    frame(m[1],m[2],m[3])
    if(frames.length===3)break
   }
   if(bron&&!frames.length)return
   const apparaat=matchMedia('(pointer:coarse)').matches?'Touch':'Desktop'
   const body=JSON.stringify({fase,type,versie,frames,apparaat})
   if(gezien.has(body))return
   gezien.add(body)
   fetch('/spelfout',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,credentials:'omit',redirect:'error'}).catch(()=>{})
  }catch{}
 }
 window.addEventListener('error',e=>{
  if(e.target===window)meld('Script',e.error,e.filename,e.lineno,e.colno)
  else if(e.target===script){knop.hidden=false;meld('Spelbestand')}
 },true)
 window.addEventListener('unhandledrejection',e=>meld('Promise',e.reason))
 window.addEventListener('netwerkfout',e=>meld(e.detail.fase,e.detail.fout))
 const terug=()=>{
  try{sessionStorage.removeItem('dorp-rit:'+location.pathname)}catch{}
  window.dispatchEvent(new Event('naarlobby'))
  location.replace('/spel.html'+location.search)
 }
 const knop=document.getElementById('herlaad')
 knop.onclick=terug
 // Ook een download die niet afrondt mag de speler niet opsluiten.
 setTimeout(()=>{if(!document.getElementById("start").hidden&&document.getElementById("rijden").disabled)knop.hidden=false},45000)
 window.addEventListener('loadfailed',e=>{
  knop.hidden=false
  meld('Opstarten',e.detail)
 })
 const canvas=document.getElementById('view')
 // Behoud de keuze van de speler. Gebruik bij een recente onderbreking
 // alleen in dit tabblad een kleinere beeldbuffer, ook na opnieuw laden.
 const zuinig=()=>{
  canvas.dataset.herstel=canvas.dataset.herstel?'2':'1'
  try{
   sessionStorage.setItem('dorp-beeldherstel',String(Date.now()+1800000))
   sessionStorage.setItem('dorp-beeldverlies',canvas.dataset.herstel)
  }catch{}
 }
 try{
  if(Number(sessionStorage.getItem('dorp-beeldherstel'))>Date.now())
   canvas.dataset.herstel=sessionStorage.getItem('dorp-beeldverlies')==='2'?'2':'1'
 }catch{}
 let herstel
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  zuinig()
  meld('WebGL')
  if(herstel)return
  herstel=document.createElement('dialog')
  const tekst=document.createElement('p'),opnieuw=document.createElement('button')
  tekst.textContent='Het spelbeeld is onderbroken. We proberen het te herstellen.'
  opnieuw.textContent='Terug naar de lobby'
  opnieuw.onclick=terug
  herstel.append(tekst)
  if(document.getElementById('start')?.hidden){
   const hervat=document.createElement('button')
   hervat.textContent='Rit opnieuw laden'
   hervat.onclick=()=>{
    if(!window.dispatchEvent(new CustomEvent('ritbewaren',{detail:'update',cancelable:true}))){
     tekst.textContent='Rit bewaren is niet gelukt. Wacht op beeldherstel of ga terug naar de lobby.'
     return
    }
    location.reload()
   }
   herstel.append(hervat,' ')
  }
  herstel.append(opnieuw)
  herstel.oncancel=e=>e.preventDefault()
  document.body.append(herstel)
  herstel.showModal()
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  herstel?.close();herstel?.remove();herstel=null
 })
})()
