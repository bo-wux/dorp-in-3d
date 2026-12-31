import {naamFout} from './naamfilter.mjs'
import {writeFileSync,renameSync,mkdirSync,readFileSync,readdirSync,unlinkSync,createWriteStream,existsSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID,createHmac,timingSafeEqual} from 'node:crypto'

export function registratie(){
 const map=process.env.SPEL_LOGMAP||join(process.cwd(),'prive')
 const bestand=join(map,'beheer.txt')
 const sleutel=process.env.SPEL_BEHEER||(!process.env.SPEL_LOGMAP&&existsSync(bestand)?readFileSync(bestand,'utf8').trim():'')
 if(!sleutel||sleutel.length<32)return null
 mkdirSync(map,{recursive:true,mode:0o700})
 const verwacht=Buffer.from('Bearer '+sleutel)
 const dag=t=>new Date(t).toISOString().slice(0,10)
 const actief=new Map(),solo=new Map(),historie=new Map(),chat=[]
 let datum,uit,fout=false
 function wissel(){
  const nu=Date.now(),vanaf=dag(nu-6*86400000)
  uit?.end()
  for(const naam of readdirSync(map)){
   if(!/^spel-\d{4}-\d\d-\d\d\.jsonl$/.test(naam))continue
   if(naam.slice(5,15)<vanaf){unlinkSync(join(map,naam));continue}
   if(!datum)for(const regel of readFileSync(join(map,naam),'utf8').split('\n')){
    if(!regel)continue
    try{
     const r=JSON.parse(regel)
     if(r.tekst)chat.push(r)
     else if(!(historie.get(r.id)?.tijd>r.tijd))historie.set(r.id,r)
    }catch{fout=true}
   }
  }
  chat.sort((a,b)=>a.tijd-b.tijd)
  while(chat.length&&dag(chat[0].tijd)<vanaf)chat.shift()
  for(const [id,r] of historie)if(dag(r.tijd)<vanaf)historie.delete(id)
  datum=dag(nu)
  uit=createWriteStream(join(map,'spel-'+datum+'.jsonl'),{flags:'a',mode:0o600})
  uit.on('error',()=>{fout=true;console.error('Spellog schrijven mislukt')})
 }
 wissel()
 let cijfers
 try{
  cijfers=spelcijfers(map,historie)
 }catch(e){fout=true;console.error('Statistieken niet beschikbaar',e.message)}
 function schrijf(r){
  if(!uit.destroyed)uit.write(JSON.stringify(r)+'\n')
 }
 function bewaar(p,ronde){
  const r=actief.get(p)
  if(!r)return
  r.tijd=p.time
  historie.set(r.id,r)
  schrijf(r)
  if(ronde)ronde.push(r)
  else try{cijfers?.tel(r)}catch{fout=true}
 }
 function bewaarActief(alles=false){
  const ronde=[]
  for(const [p,r] of actief)if(alles||p.time-r.tijd>=60000)bewaar(p,ronde)
  try{if(ronde.length)cijfers?.telSamen(ronde)}catch{fout=true}
 }
 function start(p,modus='Multiplayer'){
  actief.set(p,{id:randomUUID(),naam:p.name,modus,start:p.time,tijd:p.time})
  bewaar(p)
 }
 function hernoem(p,naam){
  p.name=naam
  actief.get(p).naam=naam
  bewaar(p)
 }
 function stop(p,reden='vertrek'){
  const r=actief.get(p)
  if(!r)return
  r.reden=reden
  bewaar(p);actief.delete(p)
 }
 function bericht(p,tekst,tijd){
  const r=actief.get(p)
  if(!r)return
  const regel={id:r.id,naam:r.naam,tekst,tijd}
  chat.push(regel);schrijf(regel)
 }
 const timer=setInterval(()=>{
  if(dag(Date.now())!==datum)try{wissel();cijfers?.opruimen()}catch{fout=true}
  for(const [key,p] of solo)if(Date.now()-p.time>75000){stop(p,'timeout');solo.delete(key)}
  bewaarActief()
 },5000)
 timer.unref()
 function alleen({key,name,einde,poging},reply){
  if(!key){
   const error=naamFout(name)
   if(error)return reply(400,{error})
   const geldig=typeof poging==='string'&&/^[a-f0-9]{32}$/.test(poging)
   if(geldig)for(const [token,p] of solo){
    if(p.poging===poging&&p.name===name.trim()){
     p.time=Date.now()
     return reply(200,{key:token})
    }
   }
   if(solo.size>=256)return reply(429)
   const p={name:name.trim(),time:Date.now(),poging:geldig?poging:undefined}
   key=randomUUID();solo.set(key,p);start(p,'Solo')
   return reply(200,{key})
  }
  const p=solo.get(key)
  if(!p)return reply(401)
  p.time=Date.now()
  if(einde){stop(p);solo.delete(key)}
  return reply(200)
 }
 const bestandSessies=join(map,'beheer-sessies.json')
 const sessies=new Map(existsSync(bestandSessies)?JSON.parse(readFileSync(bestandSessies,'utf8')):[])
 const hash=waarde=>createHmac('sha256',sleutel).update(waarde).digest('hex')
 const cookie=req=>req.headers.cookie?.match(/(?:^|; *)dorp_engine_beheer=([a-f0-9-]{36})(?:;|$)/)?.[1]
 function login(req,res,reply,uit){
  if(!uit&&!sleutelGeldig(req))return reply(401)
  const duur=uit?0:60*86400,waarde=uit?'':randomUUID()
  const oud=cookie(req)
  if(oud)sessies.delete(hash(oud))
  for(const [id,einde] of sessies)if(einde<=Date.now())sessies.delete(id)
  if(!uit)sessies.set(hash(waarde),Date.now()+duur*1000)
  writeFileSync(bestandSessies+'.tmp',JSON.stringify([...sessies]),{mode:0o600})
  renameSync(bestandSessies+'.tmp',bestandSessies)
  const lokaal=/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host)
  res.setHeader('Set-Cookie','dorp_engine_beheer='+waarde+'; Max-Age='+duur+'; Path=/; HttpOnly; SameSite=Strict'+(lokaal?'':'; Secure'))
  return reply(200)
 }
 function toegang(req){
  if(req.headers.authorization)return sleutelGeldig(req)
  const waarde=cookie(req)
  return !!waarde&&sessies.get(hash(waarde))>Date.now()
 }
 function sleutelGeldig(req){
  const auth=Buffer.from(req.headers.authorization||'')
  return auth.length===verwacht.length&&timingSafeEqual(auth,verwacht)
 }
 function lees(req,reply){
  if(!toegang(req))return reply(401)
  const live=Array.from(actief,([p,r])=>({...r,spelerId:p.id,tijd:p.time,positie:p.state?.slice(0,2),rijdt:p.state?.[12]===1}))
  const params=new URL(req.url,'http://localhost').searchParams
  if(params.has('live'))return reply(200,{live,fout})
  const zoek=(params.get('zoek')||'').trim().toLowerCase(),modus=params.get('modus')
  const past=r=>r.naam.toLowerCase().includes(zoek)&&(!modus||r.modus===modus)
  const lijst=Array.from(historie.values()).filter(past).sort((a,b)=>b.start-a.start)
  const online=new Set(live.map(r=>r.id))
  const gebeurtenissen=[]
  const vanaf=dag(Date.now()-6*86400000)
  for(const r of lijst){
   const {id,naam,modus,start,tijd}=r
   if(dag(start)>=vanaf)gebeurtenissen.push({id,naam,modus,tijd:start,actie:'binnen'})
   if(!online.has(id))gebeurtenissen.push({id,naam,modus,tijd,actie:r.reden||'onbekend',duur:tijd-start})
  }
  gebeurtenissen.sort((a,b)=>b.tijd-a.tijd||Number(a.actie==='binnen')-Number(b.actie==='binnen'))
  const berichten=modus==='Solo'?[]:chat.filter(r=>r.naam.toLowerCase().includes(zoek)).reverse()
  const pagina=(items,k)=>{const i=Math.max(0,parseInt(params.get(k))||0)*50;return items.slice(i,i+50)}
  let stats
  try{stats=cijfers?.lees(live)}catch{fout=true}
  reply(200,{live,fout,stats,logboek:pagina(gebeurtenissen,'l'),regels:gebeurtenissen.length,sessies:pagina(lijst,'s'),chat:pagina(berichten,'c'),totaal:lijst.length,aantal:berichten.length})
 }
 return {map,login,toegang,sessieId:p=>actief.get(p)?.id,start,stop,hernoem,bericht,alleen,lees,sluit(){clearInterval(timer);bewaarActief(true);cijfers?.sluit();uit.end()}}
}

// Alleen de recente logboeken bevatten namen. De cumulatieve tellers gebruiken
// een eigen sleutel zodat een nieuwe beheersleutel de telling niet splitst.
function spelcijfers(map,historie){
 const sqlite=process.getBuiltinModule?.('node:sqlite')
 if(!sqlite)return
 const db=new sqlite.DatabaseSync(join(map,'spelcijfers.sqlite'))
 db.exec(`
  CREATE TABLE IF NOT EXISTS instelling (id INTEGER PRIMARY KEY, zout TEXT, sinds INTEGER);
  CREATE TABLE IF NOT EXISTS spelers (code TEXT PRIMARY KEY, bezoeken INTEGER, duur INTEGER);
  CREATE TABLE IF NOT EXISTS recent (id TEXT PRIMARY KEY, code TEXT, duur INTEGER, dag TEXT);
  CREATE TRIGGER IF NOT EXISTS eerste AFTER INSERT ON recent BEGIN
   INSERT INTO spelers VALUES(new.code,1,new.duur) ON CONFLICT(code)
    DO UPDATE SET bezoeken=bezoeken+1, duur=duur+new.duur;
  END;
  CREATE TRIGGER IF NOT EXISTS hernoemd BEFORE UPDATE OF code ON recent WHEN old.code<>new.code BEGIN
   UPDATE spelers SET bezoeken=bezoeken-1,duur=duur-old.duur WHERE code=old.code;
   DELETE FROM spelers WHERE code=old.code AND bezoeken=0;
   INSERT INTO spelers VALUES(new.code,1,old.duur) ON CONFLICT(code)
    DO UPDATE SET bezoeken=bezoeken+1,duur=duur+old.duur;
  END;
  CREATE TRIGGER IF NOT EXISTS langer AFTER UPDATE OF duur ON recent BEGIN
   UPDATE spelers SET duur=duur+new.duur-old.duur WHERE code=new.code;
  END;
 `)
 let sinds=Date.now()
 for(const r of historie.values())if(r.modus==='Multiplayer')sinds=Math.min(sinds,r.start)
 db.prepare('INSERT OR IGNORE INTO instelling VALUES(1,?,?)').run(randomUUID(),sinds)
 const config=db.prepare('SELECT * FROM instelling').get()
 const code=naam=>createHmac('sha256',config.zout).update(naam.trim().toLowerCase()).digest('hex')
 const update=db.prepare(`INSERT INTO recent VALUES(?,?,?,?) ON CONFLICT(id)
  DO UPDATE SET code=excluded.code,duur=max(recent.duur,excluded.duur),dag=excluded.dag WHERE excluded.duur>recent.duur OR excluded.code<>recent.code`)
 const dag=t=>new Date(t).toISOString().slice(0,10)
 const schoon=db.prepare('DELETE FROM recent WHERE dag < ?')
 const opruimen=()=>schoon.run(dag(Date.now()-6*86400000))
 function tel(r){
  if(r.modus!=='Multiplayer')return
  update.run(r.id,code(r.naam),Math.max(0,r.tijd-r.start),dag(r.tijd))
 }
 // Eén schijftransactie per meetmoment, ook als 64 spelers tegelijk begonnen.
 function telSamen(ronde,eerste=false){
  db.exec('BEGIN')
  try{
   if(eerste)opruimen()
   for(const r of ronde)tel(r)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 try{telSamen(historie.values(),true)}catch(e){db.close();throw e}
 const totaal=db.prepare(`SELECT count(*) uniek, count(*) FILTER(WHERE bezoeken>1) terug,
  count(*) FILTER(WHERE bezoeken>=5) vaak, total(bezoeken) sessies,total(duur) duur FROM spelers`)
 const speler=db.prepare('SELECT bezoeken,duur FROM spelers WHERE code=?')
 function lees(live){
  const stats=totaal.get(),nu=new Map(live.map(p=>[p.id,p.tijd])),namen=new Map()
  for(const r of historie.values()){
   if(r.modus!=='Multiplayer')continue
   const id=r.naam.trim().toLowerCase()
   if(!namen.has(id))namen.set(id,{naam:r.naam,extra:0,laatst:0})
   const p=namen.get(id),tijd=nu.get(r.id)??r.tijd
   if(tijd>=p.laatst){p.naam=r.naam;p.laatst=tijd}
   p.extra+=tijd-r.tijd
   stats.duur+=tijd-r.tijd
  }
  const recent=[...namen.values()].sort((a,b)=>b.laatst-a.laatst)
  const lijst=recent.slice(0,50).map(({naam,laatst,extra})=>{
   const {bezoeken,duur}=speler.get(code(naam))
   return {naam,laatst,bezoeken,duur:duur+extra}
  })
  return {...stats,sinds:config.sinds,week:recent.length,recent:lijst}
 }
 return {tel,telSamen,lees,opruimen,sluit:()=>db.close()}
}
