export function maakMelding(view,plek,vrij){
 const $=id=>document.getElementById(id)
 const venster=$('melding'),formulier=$('meldForm'),beeld=$('meldFoto'),veld=$('meldTekst')
 const stuur=$('meldStuur'),sluit=$('meldSluit'),status=$('meldStatus')
 let context,wacht=false,bezig=false
 function open(){
  if(venster.open||bezig)return
  context=plek();vrij()
  $('meldPlek').textContent=context.straat+' · '+context.modus
  sluit.textContent='Annuleren';stuur.hidden=false;stuur.disabled=true;veld.disabled=false
  beeld.removeAttribute('src');veld.value='';status.textContent='Spelbeeld vastleggen…'
  wacht=true;venster.showModal()
 }
 $('meldMenu').onclick=$('meldActie').onclick=open
 sluit.onclick=()=>venster.close()
 venster.oncancel=e=>{if(bezig)e.preventDefault()}
 venster.onclose=()=>{wacht=false;beeld.removeAttribute('src');veld.value=''}
 for(const type of ['keydown','keyup','pointerdown','wheel'])venster.addEventListener(type,e=>e.stopPropagation())
 formulier.onsubmit=async e=>{
  e.preventDefault()
  if(stuur.disabled||bezig)return
  if(!veld.value.trim()){status.textContent='Beschrijf eerst de fout.';veld.focus();return}
  bezig=sluit.disabled=stuur.disabled=veld.disabled=true
  status.textContent='Versturen…'
  try{
   const r=await fetch('/melding',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...context,tekst:veld.value,foto:beeld.src}),signal:AbortSignal.timeout(20000)})
   if(!r.ok)throw Error(r.status===429?'Even wachten en opnieuw proberen.':'Versturen mislukt. Probeer het opnieuw.')
   const {id}=await r.json()
   status.textContent='Bedankt! Melding #'+id+' is ontvangen.'
   stuur.hidden=true;sluit.textContent='Terug naar het spel'
  }catch(e){status.textContent=e.name==='Error'?e.message:'Geen verbinding. Probeer het opnieuw.';stuur.disabled=veld.disabled=false}
  finally{bezig=sluit.disabled=false}
 }
 return {open,foto(){
  if(!wacht)return
  wacht=false
  try{
   const c=document.createElement('canvas'),s=Math.min(1,1280/view.width,900/view.height)
   c.width=Math.round(view.width*s);c.height=Math.round(view.height*s)
   c.getContext('2d').drawImage(view,0,0,c.width,c.height)
   let foto=c.toDataURL('image/jpeg',.84)
   if(foto.length>850000)foto=c.toDataURL('image/jpeg',.6)
   if(!foto.startsWith('data:image/jpeg')||foto.length>850000)throw Error()
   beeld.src=foto;stuur.disabled=false;status.textContent=''
  }catch{status.textContent='Geen spelbeeld beschikbaar. Sluit dit venster en probeer opnieuw.'}
 }}
}
