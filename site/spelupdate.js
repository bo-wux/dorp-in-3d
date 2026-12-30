// De navigatie bevat de versie van de getoonde pagina, ook als de server
// tijdens het laden van de scripts alweer van release wisselt.
;(()=>{
 const navigatie=performance.getEntriesByType('navigation')[0]
 let versie=navigatie?.serverTiming?.find(t=>t.name==='spel')?.description
 let bezig=false,herladen=false,melding,timer
 const pad=location.pathname
 function annuleer(){
  clearInterval(timer)
  melding?.remove()
  melding=null
 }
 async function controle(){
  if(document.hidden||bezig||herladen||!navigator.onLine)return
  bezig=true
  try{
   const r=await fetch(pad,{method:'HEAD',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
   const actief=r.headers.get('X-Spelversie')
   if(!r.ok||!actief)return
   versie ||= actief
   if(versie===actief){annuleer();return}
   if(!melding){
    melding=document.createElement('div')
    melding.setAttribute('role','status')
    melding.style.cssText='position:fixed;z-index:2147483647;top:max(16px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:85vw;padding:12px 18px;border-radius:12px;background:#10241f;color:#fff;font:600 16px/1.4 system-ui;text-align:center;pointer-events:none'
    document.body.append(melding)
    let seconden=15
    const toon=()=>melding.textContent=document.getElementById('start')?.hidden
     ?'Update over '+seconden+' seconden. Je rit gaat daarna automatisch verder.'
     :'Nieuwe spelversie beschikbaar. De pagina vernieuwt over '+seconden+' seconden.'
    toon()
    timer=setInterval(()=>{
     if(document.hidden)return
     if(--seconden>0){toon();return}
     clearInterval(timer)
     melding.textContent='Nieuwe versie laden…'
     timer=null
     controle()
    },1000)
   }else if(timer===null){
    // Laat een lopende start eerst afronden zodat er een rit is om op te slaan.
    if(document.getElementById('melding')?.open||(!document.getElementById('start').hidden&&document.getElementById('rijden').disabled)){
     annuleer()
     return
    }
    if(!window.dispatchEvent(new CustomEvent('ritbewaren',{detail:'update',cancelable:true}))){
     melding.textContent='Je rit kon niet worden opgeslagen. Je kunt verder spelen en later zelf vernieuwen.'
     setTimeout(annuleer,8000)
     herladen=true
     return
    }
    herladen=true
    location.reload()
   }
  }catch{
   // Geen herlaadlus bij wegvallend internet of een tijdelijke herstart.
   annuleer()
  }finally{bezig=false}
 }
 window.addEventListener('pageshow',controle)
 window.addEventListener('online',controle)
 document.addEventListener('visibilitychange',controle)
 setInterval(controle,30000)
})()
