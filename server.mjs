import {naamFout} from './naamfilter.mjs'
import {lakkleuren,geldigeLak,autokeuzes,carrosserie} from './autobotsing.mjs'
import {createServer} from 'node:http'
import {randomUUID,createHash} from 'node:crypto'
import {createReadStream, statSync} from 'node:fs'
import {realpath,readFile,readdir,stat} from 'node:fs/promises'
import {gunzip} from 'node:zlib'
import {promisify} from 'node:util'
import {networkInterfaces} from 'node:os'
import {pathToFileURL} from 'node:url'
import {extname} from 'node:path'
import {carHit} from './impacts.mjs'
import {freePlace,limit} from './pleinstart.mjs'
import {maakSamenspel} from './samen-server.mjs'
const inbox=new WeakMap(),cooldown=new WeakMap()
const streams=new WeakMap()
let sequence=0,nextId=0
function resolveCars(p,now){
 for(const q of sessions.values()){
  if(p===q||!q.state||now-q.time>500||cooldown.get(p).get(q)>now)continue
  if(p.state[12]!==1&&q.state[12]!==1)continue
  const dx=p.state[4]-q.state[4],dz=p.state[6]-q.state[6]
  const afstand=5.6+streams.get(p).reis+streams.get(q).reis
  if(dx*dx+dz*dz>afstand*afstand)continue
  const pair=carHit(p.state,q.state,p.previous?.state,carrosserie(p.edition),carrosserie(q.edition),
   streams.get(p).duur,q.previous?.state,streams.get(q).duur,now-q.time)
  if(!pair)continue
  cooldown.get(p).set(q,now+240)
  cooldown.get(q).set(p,now+240)
  for(const [driver,hit] of [[p,pair[0]],[q,pair[1]]]){
   if(hit)inbox.set(driver,{...hit,id:++sequence,time:now,stamp:driver.stamp-(streams.get(driver).basis??0),tegen:driver===p?q.id:p.id})
  }
 }
}

const sessions=new Map()
const verwijderd=new Set()
import {registratie} from './registratie.mjs'
import {meldingen} from './meldingen.mjs'
const log=registratie()
const melden=meldingen(log)
const samen=maakSamenspel(sessions,log?.bericht)
// Encode each player's public state once for all recipients. Always include
// the active IDs so a skipped update never looks like a disconnect.
let groepVersie=1
function packet(p,now,hit,delta,refresh,packed,groep){
 // Alleen een client die de huidige groep bevestigt kan de namenlijst
 // overslaan. Oudere clients en een herstel krijgen altijd alle id's.
 const kort=delta&&Number.isSafeInteger(groep)
 if(kort&&groep===0)refresh=true
 const ids=kort&&!refresh&&groep===groepVersie?null:[]
 const updates=[],sent=streams.get(p).sent
 let count=1
 const [x,z]=p.state
 for(const q of sessions.values()){
  if(q===p||!q.state)continue
  count++
  ids?.push(q.id)
  const stream=streams.get(q),last=sent.get(q)
  if(last&&!refresh){
   if(kort&&last.version===stream.version&&q.state[3]===0)continue
   const age=now-last.time
   if(last.stamp===q.stamp&&last.version===stream.version&&age<500)continue
   if(last.version===stream.version&&age<400)continue
   // Houd snelle tegenliggers al vóór de ontmoeting op volle frequentie.
   // Buiten zicht is alleen de kaartpositie nodig. Veranderingen aan
   // het profiel en een expliciet herstel gaan altijd direct door.
   const [px,pz,,,cx,,cz]=q.state
   const d2=Math.min((px-x)**2+(pz-z)**2,(cx-x)**2+(cz-z)**2)
   if(last.profile===stream.profile&&age<(d2>450**2?420:d2>160**2?180:0))continue
  }
  // Schade hoort net als de lak bij het profiel, ook voor een latere deelnemer.
  if(delta&&!refresh&&last?.profile===stream.profile){
   // Bij rijden zijn positie en richting van speler en auto gelijk.
   if(packed&&stream.canPack){
    updates.push(stream.packed??=JSON.stringify([q.id,q.stamp,q.state.slice(3,12),q.horn,null]))
   }else updates.push(stream.motion??=JSON.stringify([q.id,q.stamp,q.state,q.horn,stream.seat]))
  }else{
   if(!stream.row){
    const row=[q.id,q.stamp,q.state,q.horn,q.avatar,q.name,q.paint,q.sport,q.edition,stream.seat]
    if(q.deuken?.length)row.push(q.deuken)
    stream.row=JSON.stringify(row)
   }
   updates.push(stream.row)
  }
  const record=last||{}
  record.time=now;record.stamp=q.stamp;record.version=stream.version;record.profile=stream.profile
  if(!last)sent.set(q,record)
 }
 const lijst=ids?'"ids":['+ids.join(',')+'],'+(kort?'"groep":'+groepVersie+',':''):''
 return '{'+(streams.get(p).hernoemd?'"naam":'+JSON.stringify(p.name)+',':'')+lijst+'"updates":['+updates.join(',')+'],"count":'+count+',"hit":'+JSON.stringify(hit)+',"samen":'+JSON.stringify(samen.ontvang(p,now))+'}'
}
const types={'.mp4':'video/mp4','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.wav':'audio/wav'}
let controleVanaf=0
function prune(){
 // Tijdens het laden en de eerste WebGL-compilatie kan de browser de ping tijdelijk uitstellen.
 const now=Date.now()
 // Controleer niet voor elk bewegingsbericht opnieuw alle time-outs.
 // Nieuwe contacten hebben minstens 30 s. Een eerder verval blijft leidend.
 if(now<controleVanaf)return
 controleVanaf=now+1000
 for(const [key,p] of sessions){
  const stream=streams.get(p)
  // Achtergrondtabs worden soms maar eens per minuut wakker. Geef ook
  // een bevestigde download extra tijd voor de eerste shadercompilatie.
  const limiet=stream.pauze||stream.laden?75000:p.previous?30000:45000
  if(now-p.time<=limiet){
   controleVanaf=Math.min(controleVanaf,p.time+limiet+1)
   continue
  }
  if(p.state)groepVersie++
  log?.stop(p,p.state?'timeout':'laadtimeout')
  sessions.delete(key)
 }
}
setInterval(prune,3000).unref()

function bestandId(info){
 return [info.ino,info.size,info.mtimeMs].map(n=>n.toString(36)).join('-')
}
// Houd bij een wisseling van de live-symlink elk verzoek binnen één release.
async function spelMap(){
 return process.env.SPEL_SITE?pathToFileURL(await realpath(siteMap)+'/'):siteMap
}
const inhoudIds=new Map()
function inhoudId(url,info){
 const sleutel=bestandId(info)+':'+info.ctimeMs
 const naam=url.pathname.split('/').pop()
 const vorig=inhoudIds.get(naam)
 if(vorig?.sleutel===sleutel)return vorig.id
 const id=readFile(url).then(data=>createHash('sha256').update(data).digest('hex'))
 inhoudIds.set(naam,{sleutel,id})
 id.catch(()=>{if(inhoudIds.get(naam)?.id===id)inhoudIds.delete(naam)})
 return id
}
const uitpakken=promisify(gunzip),scripts=new Map()
// Een recente wijzigingsdatum bewijst niet dat het script bij de gzip hoort.
// Controleer een nieuw paar één keer, ook bij gelijktijdige aanmeldingen.
function controleerScript(bron,info,gz,zip){
 const versie=[bestandId(info),info.ctimeMs,bestandId(zip),zip.ctimeMs].join(':')
 const naam=bron.pathname.split('/').pop()
 const vorig=scripts.get(naam)
 if(vorig?.versie===versie)return vorig.resultaat
 const resultaat=Promise.all([readFile(bron),readFile(gz)]).then(async([js,data])=>{
  if(data.length!==zip.size||js.length!==info.size)return null
  const inhoud=await uitpakken(data,{maxOutputLength:Math.max(1,js.length)})
  return inhoud.equals(js)?data:null
 }).catch(()=>null)
 scripts.set(naam,{versie,resultaat})
 return resultaat
}
const vast=/^(?:vak|rij)-[\w-]+-[a-f0-9]{16}\.(?:bin|json)$/
async function handle(req,res){
 const path=req.url.split('?')[0]
 function reply(code,data={}){
  res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(data))
 }
 if(path==='/spelbestanden'&&req.method==='GET'){
  const lijst=Object.create(null)
  const map=await spelMap()
  const namen=(await readdir(map)).filter(n=>/^[\w-]+[.](png|jpg|webp|hdr|glb|json|bin)$/.test(n)&&n!=='bouwlaag.json'&&!vast.test(n)&&!/^(zicht|avond-|erf-|hoogte-|lucht-)/.test(n))
  // Beperk gelijktijdige schijflezingen bij de eerste start.
  async function lees(){
   while(namen.length){
    const n=namen.pop(),url=new URL(n,map)
    const info=await stat(url).catch(()=>null)
    if(info?.isFile())lijst[n]=await inhoudId(url,info)
   }
  }
  await Promise.all(Array.from({length:6},lees))
  return reply(200,lijst)
 }
 if(path.startsWith('/beheer-')&&req.method==='POST'){
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return reply(403)
  if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply(403)
  if(path==='/beheer-login'||path==='/beheer-uit'){
   if(!log)return reply(503)
   return log.login(req,res,reply,path==='/beheer-uit')
  }
 }
 if(path==='/spelfout'||path==='/melding'||path==='/beheer-meldingen'){
  if(!melden.sluit)return reply(503)
  return melden(req,res,reply)
 }
 if(path==='/beheer-data'){
  if(!log)return reply(503)
  prune()
  return log.lees(req,reply)
 }
 if(path==='/online'){
  prune()
  // De publicatiecontrole gebruikt de totale bezetting, inclusief reserveringen.
  if(req.url==='/online?spelers'){
   const count=[...sessions.values()].filter(p=>p.state).length
   return reply(200,{count,laden:sessions.size-count,limit})
  }
  return reply(200,{count:sessions.size,limit})
 }
 if(req.method==='POST'){
  if(!['/join','/move','/leave','/ping','/solo','/beheer-sessie'].includes(path)||req.headers['content-type']!=='application/json')return reply(400)
  if(path==='/beheer-sessie'&&!log?.toegang(req))return reply(401)
  if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)return reply(403)
  let body=''
  req.setEncoding('utf8')
  for await(const part of req){body+=part;if(body.length>4096)return reply(413)}
  if(path==='/beheer-sessie'){
   const {id,actie,naam}=JSON.parse(body)
   if(!['verwijder','hernoem'].includes(actie)||typeof id!=='string'||!id)return reply(400)
   prune()
   for(const [token,speler] of sessions){
    if(log.sessieId(speler)!==id)continue
    if(actie==='hernoem'){
     const error=naamFout(naam)
     if(error)return reply(400,{error})
     const nieuw=naam.trim()
     if([...sessions.values()].some(q=>q!==speler&&q.name.toLowerCase()===nieuw.toLowerCase()))
      return reply(409,{error:'Die naam is al in gebruik.'})
     log.hernoem(speler,nieuw)
     const stream=streams.get(speler)
     stream.row=null
     stream.version++
     stream.profile=(stream.profile||0)+1
     stream.hernoemd=true
     return reply(200,{naam:nieuw})
    }
    speler.time=Date.now()
    log.stop(speler,'beheer')
    if(speler.state)groepVersie++
    sessions.delete(token)
    // Een gewone 401 laat de client automatisch opnieuw aanmelden.
    verwijderd.add(token)
    setTimeout(()=>verwijderd.delete(token),86400000).unref()
    return reply(200,{verwijderd:true})
   }
   return reply(404)
  }
  if(path==='/solo')return log?log.alleen(JSON.parse(body),reply):reply(503)
  const {key,name,paint,sport,edition=sport?'sport':'base',avatar,state,stamp,events,horn,ready,compact,delta,refresh,packed,groep,actie,voice,deuken,poging,hervat,overdracht,pauze,laden}=JSON.parse(body)
  prune()
  if(path==='/join'){
   const error=naamFout(name)
   if(error)return reply(400,{error})
   if(
      !lakkleuren.has(paint)||typeof sport!=='boolean'||!autokeuzes.has(edition)||sport!==(edition==='sport'))return reply(400)
   // Bij verlies van het antwoord mag dezelfde browser de reservering ophalen.
   // Bewaar het eenmalige kenmerk buiten het publieke spelersprofiel.
   const geldig=typeof poging==='string'&&/^[a-f0-9]{32}$/.test(poging)
   if(geldig)for(const [token,p] of sessions){
    if(p.name.toLowerCase()!==name.trim().toLowerCase())continue
    const stream=streams.get(p)
    if(p.state){
     // Alleen de vertrekkende pagina kan een eenmalige overdracht klaarzetten.
     // Houd het spelersobject, de stoel en de zichtbare auto in de wereld.
     if(!stream.overdracht||stream.overdracht!==overdracht||p.edition!==edition)continue
     if(stream.poging&&stream.poging!==poging)continue
     stream.poging=poging
     p.time=Date.now()
     return reply(200,{key:token,slot:p.slot,bo:true,id:p.id})
    }
    if(stream.poging===poging&&p.edition===edition&&p.paint===paint){
     p.time=Date.now()
     return reply(200,{key:token,slot:p.slot,bo:true,id:p.id})
    }
    // Een herladen tab mag alleen zijn eigen nog ongebruikte plek terugnemen.
    // Vervang de sleutel zodat een vertraagd vertrek van de oude pagina niets doet.
    if(stream.poging&&stream.poging===hervat){
     const nieuw=randomUUID()
     stream.poging=poging
     Object.assign(p,{edition,sport,paint,time:Date.now()})
     sessions.delete(token);sessions.set(nieuw,p)
     return reply(200,{key:nieuw,slot:p.slot,bo:true,id:p.id})
    }
   }
   const taken=[...sessions.values()]
   if(taken.length>=limit)return reply(409,{error:'Het dorp is vol.'})
   if(taken.some(p=>p.name.toLowerCase()===name.trim().toLowerCase()))return reply(409,{error:'Die naam is al in gebruik.'})
   const slot=freePlace(taken)
   if(slot<0)return reply(409,{error:'Het startterrein is bezet. Probeer het zo opnieuw.'})
   const token=randomUUID()
   const driver={id:++nextId,name:name.trim(),paint,sport,edition,slot,time:Date.now()}
   streams.set(driver,{sent:new WeakMap(),version:0,poging:geldig?poging:undefined})
   cooldown.set(driver,new WeakMap())
   sessions.set(token,driver)
   log?.start(driver)
   return reply(200,{key:token,slot,bo:true,id:driver.id})
  }
  const p=sessions.get(key)
  if(!p)return reply(verwijderd.has(key)?410:401)
  if(path==='/ping'){
   p.time=Date.now()
   const stream=streams.get(p)
   stream.pauze=pauze===true
   stream.laden=(!p.state||!!stream.overdracht)&&(laden===true||ready===true)
   if(ready&&!p.state){
    const slot=freePlace([...sessions.values()].filter(q=>q!==p),p.slot)
    if(slot<0)return reply(409,{error:'Even wachten op een vrije plek op het startterrein.'})
    p.slot=slot
   }
   return reply(200,{slot:p.slot,naam:stream.hernoemd?p.name:undefined})
  }
  if(path==='/leave'){
   p.time=Date.now()
   sessions.delete(key)
   if(p.state&&typeof overdracht==='string'&&/^[a-f0-9]{32}$/.test(overdracht)){
    const stream=streams.get(p)
    // De nieuwe pagina begint met een nieuwe performance.now()-klok.
    // Andere spelers verwachten oplopende tijdstempels voor hetzelfde id.
    p.previous=undefined
    p.state[3]=0
    p.stamp++
    stream.basis=p.stamp+1000
    stream.overdracht=overdracht
    stream.laden=true
    stream.poging=undefined
    stream.sent=new WeakMap()
    stream.version++
    stream.row=stream.motion=stream.packed=null
    stream.reis=stream.duur=0
    inbox.delete(p)
    sessions.set(randomUUID(),p)
   }else{
    if(p.state)groepVersie++
    log?.stop(p)
   }
   return reply(200)
  }
  if(!['18','07','12','urban','milan','finn','joep'].includes(avatar)||!Array.isArray(state)||state.length!==19||state[18]<0||state[18]>1||
    !state.every(v=>Number.isFinite(v)&&Math.abs(v)<10000))return reply(400)
  const [x,z,yaw,speed,cx,cy,cz,rotation,turn,signal,lights,brake,mode,door,lift,duck,wave,air]=state
  if(Math.abs(speed)>200||Math.abs(turn)>2||![0,1,2].includes(mode)||door<0||door>1||
    lift<0||lift>10||duck<0||duck>1||wave<0||wave>15||air<0||air>1)return reply(400)
  const now=Date.now()
  const stream=streams.get(p),beep=Number.isSafeInteger(horn)?horn:0
  const at=(Number.isFinite(stamp)&&stamp>=0&&stamp<1e12?stamp:now)+(stream.basis??0)
  // Een achterhaald verzoek kan na een nieuwere positie binnenkomen.
  // Laat het geen lak, schade, chat of botsing terugzetten.
  const verouderd=at<p.stamp&&p.stamp<1e12&&!stream.overdracht
  // Ontbrekend veld behoudt de schade. Een lege lijst is een reparatie.
  if(!verouderd&&deuken!==undefined){
   const taycan=p.edition==='base'||p.edition==='sport'
   if(!Array.isArray(deuken)||deuken.length>(taycan?6:1)||deuken.some(d=>
    !Array.isArray(d)||d.length!==3||!d.every(Number.isFinite)||
    Math.abs(d[0])>4||Math.abs(d[1])>4||d[2]<(taycan?2.35:2.4)||d[2]>200))return reply(400)
   if(JSON.stringify(deuken)!==JSON.stringify(p.deuken??[])){
    p.deuken=deuken
    stream.profile=(stream.profile||0)+1
    stream.version++
    stream.row=null
   }
  }
  if(!verouderd&&(p.stamp!==at||actie||stream.seat)){
   stream.pauze=stream.laden=false
   stream.poging=undefined
   p.previous=!stream.overdracht&&p.state?{stamp:p.stamp,state:p.state}:undefined
   stream.overdracht=undefined
   stream.duur=p.previous?at-p.previous.stamp:0
   stream.reis=p.previous?Math.min(45,Math.hypot(cx-p.previous.state[4],cz-p.previous.state[6])):0
   const changedPaint=paint!==p.paint&&geldigeLak(paint)
   if(!p.previous||changedPaint||stream.avatar!==avatar)stream.profile=(stream.profile||0)+1
   if(changedPaint){p.paint=paint;stream.version++}
   if(!p.state)groepVersie++
   Object.assign(p,{state,avatar,stamp:at})
   const seat=samen.kies(p,actie,now)
   if(!p.previous||stream.avatar!==avatar||p.horn!==beep||stream.seat!==seat||state.some((v,i)=>v!==p.previous.state[i]))stream.version++
   stream.seat=seat;stream.avatar=avatar
   // Bewaar elke gevraagde vorm eenmaal per positie, ook bij 63 ontvangers.
   stream.row=stream.motion=stream.packed=null
   stream.canPack=mode===1&&x===cx&&z===cz&&yaw===rotation&&
    !door&&!lift&&!duck&&!wave&&!air&&!state[18]&&!seat
   p.horn=beep
   if(events===true)resolveCars(p,now)
  }
  p.time=now
  const event=inbox.get(p),hit=event&&now-event.time<350?event:null
  if(compact===true){
   if(!verouderd)samen.spraak(p,voice,now)
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
   return res.end(packet(p,now,hit,delta===true,refresh===true,packed===true,groep))
  }
  const peers=[...sessions.values()].filter(q=>q!==p&&q.state).map(({time,slot,...q})=>q)
  return reply(200,events===true?{peers,hit}:peers)
 }
 if(!['GET','HEAD'].includes(req.method))return reply(405)
 const file=path==='/'?'index.html':path==='/beheer'?'beheer.html':decodeURIComponent(path.slice(1))
 if(!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(file))return reply(404)
 const basis=await spelMap()
 let url=new URL(file,basis),info=statSync(url,{throwIfNoEntry:false})
 if(!info?.isFile())return reply(404)
 const ext=extname(file)
 const gevraagd=new URLSearchParams(req.url.split('?')[1]).get('bestand')
 const versie=vast.test(file)||(gevraagd&&/^[.](png|jpg|webp|hdr|glb|json|bin)$/.test(ext)&&
  gevraagd===await inhoudId(url,info))
 res.setHeader('Cache-Control',versie?'public,max-age=31536000,immutable':ext==='.html'?'no-store':'private, no-cache, must-revalidate')
 if(file==='spel.html'||file==='index.html'){
  const id=[file,'game.js','bouwlaag.json','spelupdate.js'].map(n=>{
   const f=statSync(new URL(n,basis),{bigint:true})
   return f.mtimeNs.toString(36)+'-'+f.size.toString(36)
  }).join('.')
  res.setHeader('X-Spelversie',id)
  res.setHeader('Server-Timing','spel;desc="'+id+'"')
 }
 let script
 // De varianten worden vooraf gemaakt. Geen compressiewerk tijdens /move.
 if(['.json','.bin','.js'].includes(ext)){
  res.setHeader('Vary','Accept-Encoding')
  if((req.headers['accept-encoding']||'').split(',').some(s=>/^gzip$/i.test(s.trim()))){
   const gz=new URL(file+'.gz',basis),zip=statSync(gz,{throwIfNoEntry:false})
   if(zip?.isFile()&&zip.mtimeMs>=info.mtimeMs){
    if(ext==='.js')script=await controleerScript(url,info,gz,zip)
    if(ext!=='.js'||script){
     url=gz;info=zip;res.setHeader('Content-Encoding','gzip')
    }
   }
  }
 }
 res.setHeader('Content-Type',types[ext]||'application/octet-stream')
 if(ext!=='.html'&&!versie){
  // Ongewijzigde bestanden zijn hardlinks. Houd gzip en de gewone variant apart.
  const tag='W/"'+[info.ino,info.size,info.mtimeMs,info.ctimeMs,res.hasHeader('Content-Encoding')?1:0].join('-')+'"'
  res.setHeader('ETag',tag)
  const tags=req.headers['if-none-match']?.split(/\s*,\s*/)
  if(tags?.includes(tag)||tags?.includes('*')){
   res.statusCode=304
   return res.end()
  }
 }
 let range
 if(ext==='.mp4'){
  res.setHeader('Accept-Ranges','bytes')
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  if(m){
   const start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),info.size-1):info.size-1
   if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+info.size});return res.end()}
   res.statusCode=206
   res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+info.size)
   range={start,end}
  }
 }
 res.setHeader('Content-Length',range?range.end-range.start+1:info.size)
 if(req.method==='HEAD')return res.end()
 if(script)return res.end(script)
 const stream=createReadStream(url,range)
 res.on('close',()=>stream.destroy())
 stream.on('error',()=>res.destroy()).pipe(res)
}
const siteMap=new URL(process.env.SPEL_SITE||'./site/',import.meta.url)
const lan=process.argv.includes('--lan'),port=Number(process.env.PORT||(lan?18766:18765))
export const server=createServer((req,res)=>handle(req,res).catch(()=>{if(!res.headersSent)res.writeHead(400);res.end()}))
.on('listening',()=>{
 console.log('Deze pc: http://127.0.0.1:'+server.address().port+'/')
 if(lan)for(const ip of Object.values(networkInterfaces()).flat())
  if(ip.family==='IPv4'&&!ip.internal)console.log('Netwerk: http://'+ip.address+':'+server.address().port+'/')
 console.log('Sluit dit venster om de server te stoppen.')
})
// Houd op de host inactieve verbindingen iets langer open dan Caddy (2 min).
if(process.env.SPEL_SITE)server.keepAliveTimeout=130000
server.on('error',err=>{
 if(err.code!=='EADDRINUSE')throw err
 if(import.meta.url.endsWith('?starter')&&port){
  console.warn('Poort '+port+' is bezet. Op het tijdelijke adres gelden aparte browserinstellingen.')
  server.listen(0,lan?'0.0.0.0':'127.0.0.1')
  return
 }
 console.error('Poort '+port+' is bezet. Controleer http://127.0.0.1:'+port+'/online')
 console.error('Zie je count en limit? Dan draait de spelserver al op http://127.0.0.1:'+port+'/')
 process.exitCode=1
})
server.once('close',()=>{melden.sluit?.();log?.sluit()})
server.listen(port,lan?'0.0.0.0':'127.0.0.1')

