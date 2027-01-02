import {bankAfstand,bankplekken,chatAfstand,instapAfstand,passagiers,spreekafstand,zitplek,laagsteWorp} from './samenspel.mjs'
import {chatFout} from './naamfilter.mjs'

// Tijdelijke gegevens blijven buiten de publieke spelerobjecten en bewegingshistorie.
export function maakSamenspel(sessions,registreerChat){
 const gegevens=new WeakMap()
 function van(p){
  if(!gegevens.has(p))gegevens.set(p,{post:[],audio:[],seat:null,chat:0,speel:0,volgend:0})
  return gegevens.get(p)
 }
 function kies(p,actie,now){
  const info=van(p),[x,z]=p.state
  let auto
  if(info.seat?.host){
   auto=[...sessions.values()].find(q=>q.id===info.seat.host)?.state
   if(!auto)info.seat=null
  }
  if(p.state[12]!==0||actie?.seat===null)info.seat=null
  else if(actie?.seat&&!info.seat){
   const {host,slot}=actie.seat
   const spelers=[...sessions.values()]
   auto=spelers.find(q=>q.id===host)?.state
   const bank=bankplekken[slot]
   const dichtbij=Number.isSafeInteger(slot)&&slot>=0&&(host===0?
    slot<bankplekken.length&&Math.hypot(bank.x-x,bank.z-z)<=bankAfstand+.35:
    host!==p.id&&auto&&slot<passagiers.length&&Math.hypot(auto[4]-x,auto[6]-z)<=instapAfstand+.35&&
    (auto[12]!==1||Math.abs(auto[3])<=.65))
   const bezet=dichtbij&&spelers.some(q=>van(q).seat?.host===host&&van(q).seat.slot===slot)
   if(dichtbij&&!bezet&&p.state[14]<.08)info.seat={host,slot}
   else info.melding=bezet?'Die plek is al bezet.':'Ga dichter bij de bank of een stilstaande auto staan.'
  }
  if(info.seat){
   const plek=zitplek(info.seat,auto)
   p.state.splice(0,4,plek.x,plek.z,plek.yaw,0)
  }
  if(typeof actie?.chat==='string'&&now>=info.chat){
   const tekst=actie.chat.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
   if(tekst&&tekst.length<=120){
    info.chat=now+650
    if(!chatFout(tekst)){
     registreerChat?.(p,tekst,now)
     rond(p,{tekst},chatAfstand,now)
    }
   }
  }
  const worp=actie?.worp
  if(worp&&!info.seat&&p.state[12]===0&&now>=info.speel&&
    ['confetti','water','vuurwerk'].includes(worp.soort)&&Number.isFinite(worp.yaw)&&Number.isFinite(worp.hoek)){
   const {soort,yaw,hoek}=worp
   info.speel=now+(soort==='vuurwerk'?2000:soort==='water'?550:850)
   rond(p,{soort,x,z,lift:p.state[14],yaw,hoek:Math.max(soort==='water'?laagsteWorp:-.55,Math.min(.85,hoek)),seed:Math.floor(Math.random()*2147483647)},soort==='vuurwerk'?180:65,now)
  }
  return info.seat
 }
 function afstand(p,q){
  return Math.hypot(p.state[0]-q.state[0],p.state[1]-q.state[1])
 }
 function rond(p,bericht,bereik,now){
  const item={id:p.id,...bericht}
  for(const q of sessions.values()){
   if(!q.state||afstand(p,q)>bereik)continue
   const post=van(q).post
   post.push({item,tot:now+(bericht.tekst?3500:900)})
   if(post.length>32)post.shift()
  }
 }
 function spraak(p,voice,now){
  const v=van(p)
  v.luistert=voice?.listen===true
  const data=voice?.data
  // 40–120 ms mono, 16 kHz, één byte per sample. Begrens ook een opeenstapeling van pakketten.
  if(typeof data!=='string'||![856,1708,2560].includes(data.length)||v.volgend>now+120||
     !/^[a-zA-Z0-9+/]+={0,2}$/.test(data)||![640,1280,1920].includes(Buffer.byteLength(data,'base64')))return
  v.volgend=Math.max(now-120,v.volgend)+Buffer.byteLength(data,'base64')/16
  for(const q of sessions.values()){
   if(q===p||!q.state||!van(q).luistert||afstand(p,q)>=spreekafstand)continue
   const rij=van(q).audio
   rij.push({p,data,now})
   if(rij.length>24)rij.shift()
  }
 }
 function ontvang(p,now){
  const v=van(p),result={seat:v.seat}
  if(v.melding){result.melding=v.melding;delete v.melding}
  if(v.post.length)result.post=v.post.splice(0).filter(f=>f.tot>now).map(f=>f.item)
  if(v.audio.length){
   const actief=new Set(sessions.values())
   const rij=v.audio.splice(0).filter(f=>v.luistert&&actief.has(f.p)&&now-f.now<230&&afstand(p,f.p)<spreekafstand)
   const dichtbij=[...new Set(rij.map(f=>f.p))].sort((a,b)=>afstand(p,a)-afstand(p,b)).slice(0,6)
   result.audio=rij.filter(f=>dichtbij.includes(f.p)).map(f=>[f.p.id,f.data])
  }
  return result
 }
 return {kies,spraak,ontvang}
}
