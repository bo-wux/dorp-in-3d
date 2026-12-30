const $=id=>document.getElementById(id)
let kaart,volg,live=[],versie=0,timer,laatst=0
const pagina={s:0,c:0,l:0}
const duur=ms=>Math.floor(ms/60000)+' min '+Math.floor(ms/1000%60)+' s'
 const acties={binnen:'Binnengekomen',vertrek:'Vertrokken',beheer:'Verwijderd door beheer',timeout:'Time-out',laadtimeout:'Time-out vóór eerste positie',onbekend:'Laatste contact'}
const tijd=t=>new Date(t).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})
function rij(id,naam,info,tekst){
 const a=document.createElement('article'),b=document.createElement('b'),s=document.createElement('small')
 b.textContent=naam;s.textContent=info;a.append(b,s)
 if(tekst)a.append(document.createTextNode(tekst))
 $(id).append(a)
 return a
}
const punten=[]
$('map').onclick=e=>{
 const r=e.currentTarget.getBoundingClientRect()
 const x=(e.clientX-r.left)*1000/r.width,y=(e.clientY-r.top)*720/r.height
 let afstand=24
 for(const [u,v,id] of punten){
  const d=Math.hypot(u-x,v-y)
  if(d<afstand){afstand=d;volg=id}
 }
 teken()
}
function meespeel(id){
 window.open('/spel.html?modus=multi#beheer='+encodeURIComponent(id),'_blank','noopener')
}
$('join').onclick=()=>meespeel(volg)
function teken(){
 punten.length=0
 const c=$('map').getContext('2d'),doel=live.find(p=>p.id===volg)?.positie
 $('join').hidden=!doel
 if(doel)$('join').textContent='Meespelen bij '+live.find(p=>p.id===volg).naam+''
 const [x,z]=doel||[0,0],k=doel?2.3:(kaart?.schaal||1.7)
 c.setTransform(k,0,0,k,500-k*x,360-k*z)
 c.fillStyle='#0a1c1c';c.fillRect(x-100000,z-100000,200000,200000)
 if(kaart){
  c.strokeStyle='#39544e';c.lineWidth=1.6/k;c.stroke(kaart.weg)
 }
 c.resetTransform()
 for(const p of live)if(p.positie){
  const u=500+k*(p.positie[0]-x),v=360+k*(p.positie[1]-z)
  punten.push([u,v,p.id])
  c.beginPath();c.arc(u,v,10,0,7);c.fillStyle=p.id===volg?'#ffbf68':'#cff77d';c.fill()
  c.font='bold 22px system-ui';c.lineWidth=6;c.strokeStyle='#081919'
  c.strokeText(p.naam,u+14,v+6);c.fillText(p.naam,u+14,v+6)
 }
}
function locatie([x,z]){
 let d=Infinity,naam=''
 for(const [a,b,,n] of kaart?.spawns||[]){
  const r=(a-x)**2+(b-z)**2
  if(r<d){d=r;naam=n}
 }
 return (d<22500?'Bij '+naam+' · ':'')+Math.round(x)+', '+Math.round(z)
}
let bezig=false,berichtTimer
function bericht(tekst){
 clearTimeout(berichtTimer)
 $('actieStatus').textContent=tekst
 berichtTimer=setTimeout(()=>$('actieStatus').textContent='',6000)
}
function verwijderKnop(rij,sessie,actie,label,vraag,gelukt){
 const knop=document.createElement('button')
 knop.className='verwijder'
 knop.textContent=label
 knop.onclick=async e=>{
  e.stopPropagation()
  if(bezig||!confirm(sessie.naam+' · '+sessie.modus+' · '+tijd(sessie.start)+'\n\n'+vraag))return
  bezig=true;knop.disabled=true
  try{
   const r=await fetch('/beheer-sessie',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sessie.id,actie}),redirect:'error',signal:AbortSignal.timeout(15000)})
   if(r.ok)bericht(gelukt)
   else bericht(({401:'Log opnieuw in.',404:'Die sessie is niet meer beschikbaar.',409:'Deze sessie is nog actief.'})[r.status]||'Wijziging mislukt. Controleer de sessie.')
  }catch{bericht('Geen bevestiging ontvangen. Controleer de sessie.')}
  finally{bezig=false;knop.disabled=false;haal(true)}
 }
 rij.append(knop)
}
function speeltijd(ms){
 const sec=Math.floor(ms/1000)
 return sec<3600?duur(ms):Math.floor(sec/3600)+' u '+Math.floor(sec/60%60)+' min'
}
function statistiek(s){
 $('cijfers').replaceChildren()
 $('spelersStats').replaceChildren()
 $('sinds').textContent=''
 if(!s){$('uitleg').textContent='Statistieken niet beschikbaar. Vereist Node 22.13+ met SQLite.';return}
 $('sinds').textContent='Sinds '+new Date(s.sinds).toLocaleDateString('nl-NL')
 const pct=s.uniek?Math.round(100*s.terug/s.uniek):0
 for(const [label,waarde] of [
  ['Unieke namen',s.uniek],['Actief in 7 dagen',s.week],['Teruggekeerd',s.terug+' · '+pct+'%'],
  ['5+ sessies',s.vaak],['Sessies',s.sessies],['Totale speeltijd',speeltijd(s.duur)],
  ['Per sessie',speeltijd(s.duur/(s.sessies||1))],['Sessies per speler',(s.sessies/(s.uniek||1)).toLocaleString('nl-NL',{maximumFractionDigits:1})]
 ]){
  const vak=document.createElement('div'),getal=document.createElement('b'),titel=document.createElement('small')
  getal.textContent=waarde;titel.textContent=label;vak.append(titel,getal);$('cijfers').append(vak)
 }
 $('uitleg').textContent='Eén naam telt als één speler, ongeacht hoofdletters. Elke nieuwe verbinding na de eerste telt als terugkeer, ook na opnieuw verbinden. Speeltijd loopt van aanmelden tot laatste contact. Solo telt niet mee.'
 for(const p of s.recent){
  const tr=$('spelersStats').insertRow()
  for(const waarde of [p.naam,p.bezoeken,p.bezoeken-1,speeltijd(p.duur),speeltijd(p.duur/p.bezoeken),tijd(p.laatst)])tr.insertCell().textContent=waarde
 }
}
function toon(data){
 live=data.live
 $('msg').textContent=data.fout?'Opslagfout. Controleer het logboek op de server.':''
 const m=live.filter(p=>p.modus==='Multiplayer').length
 const laden=live.filter(p=>p.modus==='Multiplayer'&&!p.positie).length
 $('count').textContent=(m-laden)+' multiplayer · '+(live.length-m)+' solo'+(laden?' · '+laden+' aan het laden':'')
 $('players').textContent=live.length?'':'Er speelt nu niemand.'
 for(const p of live){
  const a=rij('players',p.naam,p.modus+' · sinds '+tijd(p.start),p.positie?locatie(p.positie)+(p.rijdt?' · rijdt':''):p.modus==='Solo'?'':'Wacht op positie')
  if(p.positie){
   a.onclick=()=>{volg=p.id;teken()}
   const knop=document.createElement('button')
   knop.textContent='Meespelen'
   knop.onclick=e=>{e.stopPropagation();meespeel(p.id)}
   a.append(knop)
  }
   if(p.modus==='Multiplayer')verwijderKnop(a,p,'verwijder','Uit spel zetten',
    'Deze speler terugsturen naar de lobby? De speler kan daarna opnieuw meedoen. De geschiedenis blijft bewaard.',
    p.naam+' is uit het spel gezet.')
 }
 teken()
 $('update').textContent='Bijgewerkt '+tijd(Date.now())+' · Posities volgens het spel'
 if(!data.sessies)return
 statistiek(data.stats)
 $('eventCount').textContent=data.regels
 $('events').textContent=data.regels?'':'Geen gebeurtenissen gevonden.'
 for(const r of data.logboek){
  const regel=rij('events',acties[r.actie],tijd(r.tijd),r.naam+' · '+r.modus+(r.duur==null?'':' · '+duur(r.duur)))
  regel.className=r.actie
 }
 $('total').textContent=data.totaal
 $('amount').textContent=data.aantal
 $('sessions').textContent=data.sessies.length?'':'Geen sessies gevonden.'
 $('chat').textContent=data.chat.length?'':'Geen berichten gevonden.'
 for(const r of data.sessies){
  const nu=live.find(p=>p.id===r.id),einde=nu?.tijd??r.tijd
  rij('sessions',r.naam+' · '+r.modus,tijd(r.start)+' → '+(nu?'live':tijd(einde)),duur(einde-r.start))
 }
 for(const r of data.chat)rij('chat',r.naam,tijd(r.tijd),r.tekst)
 for(const [id,n] of [['l',data.regels],['s',data.totaal],['c',data.aantal]]){
  const max=Math.max(1,Math.ceil(n/50))
  $(id).replaceChildren()
  for(const delta of [-1,1]){
   const b=document.createElement('button')
   b.textContent=delta<0?'Vorige':'Volgende'
   b.disabled=pagina[id]+delta<0||pagina[id]+delta>=max
   b.onclick=()=>{pagina[id]+=delta;$({s:'sessions',c:'chat',l:'events'}[id]).scrollTop=0;haal(true)}
   $(id).append(b)
   if(delta<0)$(id).append((pagina[id]+1)+' / '+max)
  }
 }
}
async function haal(vol=false,herstel=false){
 clearTimeout(timer)
 const v=++versie
 const volledig=vol||Date.now()-laatst>9500
 const params=volledig?new URLSearchParams({...pagina,zoek:$('search').value,modus:$('mode').value}):'live'
 try{
  const r=await fetch('/beheer-data?'+params,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
  if(v!==versie)return
  if(!r.ok){
   if(r.status===401&&herstel){$('login').hidden=false;return}
   if(r.status===401||r.status===503){$('exit').hidden=true;$('panel').hidden=true;$('login').hidden=false}
   throw Error(r.status===401?'Onjuiste beheersleutel.':r.status===503?'Registratie staat uit op deze server.':'Server niet bereikbaar.')
  }
  const data=await r.json()
  if(v!==versie)return
  if(volledig)laatst=Date.now()
  $('panel').hidden=false;$('login').hidden=true;$('exit').hidden=false
  if(!nummer){rapporten();spelfouten()}
  toon(data)
  if(!kaart){
   kaart={weg:new Path2D(),spawns:[]}
   fetch('/bouwlaag.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{
    const lines=d.wegen
    let bereik=180
    for(const [naam,rij] of lines)for(const [x,z] of rij){
     kaart.spawns.push([x,z,0,naam]);bereik=Math.max(bereik,Math.abs(x),Math.abs(z))
    }
    kaart.schaal=330/bereik
    for(const [,punten] of lines){kaart.weg.moveTo(...punten[0]);for(const p of punten)kaart.weg.lineTo(...p)}
    teken()
   }).catch(()=>{kaart=null})
  }
 }catch(e){if(v===versie)$('msg').textContent=e.message+' Gegevens mogelijk verouderd.'}
 finally{
  if(v===versie){
   const wacht=$('panel').hidden&&$('login').hidden
   $('controle').hidden=!wacht
   if(wacht)timer=setTimeout(()=>haal(true,true),2500)
   else if(!$('panel').hidden)timer=setTimeout(()=>haal(),2000)
  }
 }
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 if(!isSecureContext){$('msg').textContent='Gebruik HTTPS of open het dashboard via localhost.';return}
 const sleutel=$('key').value.trim()
 $('key').value=''
 ++versie
 try{
  const r=await fetch('/beheer-login',{method:'POST',headers:{Authorization:'Bearer '+sleutel},redirect:'error'})
  if(!r.ok)throw Error(r.status===401?'Onjuiste beheersleutel.':'Beheer niet beschikbaar.')
  await haal(true)
 }catch(e){$('msg').textContent=e.message}
}
$('filters').oninput=()=>{pagina.s=pagina.c=pagina.l=0;haal(true)}
$('exit').onclick=async()=>{
 try{
  const r=await fetch('/beheer-uit',{method:'POST',redirect:'error'})
  if(!r.ok)throw Error()
  location.reload()
 }catch{bericht('Uitloggen mislukt. Probeer opnieuw.')}
}
$('reset').onclick=()=>{volg=null;teken()}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
let offset=0,nummer=0
async function rapporten(){
 const n=++nummer
 const vraag=async(query,method='GET')=>{
  const r=await fetch('/beheer-meldingen?'+query,{method,cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error()
  return r
 }
 try{
  const data=await (await vraag('offset='+offset)).json()
  if(n!==nummer)return
  $('meldAantal').textContent=data.open+' open · '+data.totaal+' totaal'
  $('meldInfo').textContent=data.totaal?'Laatste 90 dagen · Klik op een spelbeeld om het te vergroten.':'Nog geen foutmeldingen.'
  $('nieuwer').disabled=!offset;$('ouder').disabled=offset+20>=data.totaal
  for(const img of $('meldLijst').querySelectorAll('img'))URL.revokeObjectURL(img.src)
  $('meldLijst').replaceChildren()
  for(const r of data.items){
   const a=rij('meldLijst','#'+r.id+' · '+r.straat+(r.klaar?' · Opgelost':''),tijd(r.tijd)+' · '+r.modus+' · X '+r.x.toFixed(2)+' / Z '+r.z.toFixed(2),'')
   const tekst=document.createElement('p'),knop=document.createElement('button'),img=new Image()
   tekst.style.cssText='color:white;font-size:16px;white-space:pre-wrap'
   tekst.textContent=r.tekst
   knop.textContent=r.klaar?'Heropenen':'Markeer als opgelost'
   knop.onclick=async()=>{
    knop.disabled=true
    try{await vraag('id='+r.id+'&klaar='+(r.klaar?0:1),'POST');await rapporten()}
    catch{knop.disabled=false;$('meldInfo').textContent='Status wijzigen mislukt.'}
   }
   img.alt='Spelbeeld #'+r.id
   img.style.cssText='display:block;width:100%;max-width:380px;border-radius:10px;margin-bottom:10px;cursor:zoom-in'
   img.onclick=()=>{img.style.maxWidth=img.style.maxWidth==='380px'?'100%':'380px'}
   a.append(tekst,img,knop)
   vraag('id='+r.id).then(res=>res.blob()).then(blob=>{if(n===nummer)img.src=URL.createObjectURL(blob)}).catch(()=>img.alt='Beeld laden mislukt')
  }
 }catch{$('meldInfo').textContent='Meldingen ophalen mislukt. Probeer opnieuw.'}
}
$('ververs').onclick=()=>{offset=0;rapporten()}
$('nieuwer').onclick=()=>{offset=Math.max(0,offset-20);rapporten()}
$('ouder').onclick=()=>{offset+=20;rapporten()}

let foutOffset=0,foutVraag=0
async function spelfouten(){
 const nr=++foutVraag
 try{
  const res=await fetch('/beheer-meldingen?technisch=1&offset='+foutOffset,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(nr!==foutVraag)return
  $('foutInfo').textContent='Maximaal 500 groepen · 14 dagen na de laatste melding · Herhalingen per pagina worden overgeslagen.'
  $('foutLijst').textContent=data.items.length?'':'Geen automatische fouten gevonden.'
  for(const f of data.items){
   rij('foutLijst',f.aantal+'× '+f.fase+' · '+f.type,tijd(f.tijd)+' · '+f.apparaat+' · versie '+f.versie,f.frames.join(' ← '))
  }
  $('foutTerug').disabled=!foutOffset
  $('foutVerder').disabled=!data.meer
 }catch{if(nr===foutVraag)$('foutInfo').textContent='Foutlog ophalen mislukt.'}
}
$('foutRefresh').onclick=()=>{foutOffset=0;spelfouten()}
$('foutTerug').onclick=()=>{foutOffset=Math.max(0,foutOffset-25);spelfouten()}
$('foutVerder').onclick=()=>{foutOffset+=25;spelfouten()}

if(isSecureContext)haal(true,true)
else $('controle').textContent='Gebruik HTTPS of open het dashboard via localhost.'
