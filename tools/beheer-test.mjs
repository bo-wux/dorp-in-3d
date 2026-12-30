import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'speltest-'))
process.env.SPEL_LOGMAP=dir
process.env.SPEL_BEHEER=randomUUID()
process.env.PORT='0'
const oud=join(dir,'spel-2001-01-01.jsonl')
writeFileSync(oud,'')
const {server}=await import('../server.mjs')
if(!server.listening)await once(server,'listening')
const basis='http://127.0.0.1:'+server.address().port
const headers={Authorization:'Bearer '+process.env.SPEL_BEHEER}
async function post(p,body){
 const r=await fetch(basis+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 assert.equal(r.status,200)
 return r.json()
}
const lees=async(q='')=>(await fetch(basis+'/beheer-data'+q,{headers})).json()
try{
 assert(!existsSync(oud))
 assert.equal((await fetch(basis+'/beheer-data')).status,401)
 const login=await fetch(basis+'/beheer-login',{method:'POST',headers})
 assert.equal(login.status,200)
 const cookie=login.headers.get('set-cookie')
 assert.match(cookie,/Max-Age=5184000/)
 assert.match(cookie,/HttpOnly/)
 assert(!cookie.includes(process.env.SPEL_BEHEER))
 const browser={headers:{Cookie:cookie.split(';')[0]}}
 assert.equal((await fetch(basis+'/beheer-data?live',browser)).status,200)
 assert.equal((await fetch(basis+'/beheer-uit',{...browser,method:'POST'})).status,200)
 assert.equal((await fetch(basis+'/beheer-data',browser)).status,401)
 const {key,id:spelerId}=await post('/join',{name:'Test',sport:false,paint:'#5e899a'})
 const soloPoging={name:'Alleen',poging:randomUUID().replaceAll('-','')}
 const solo=await post('/solo',soloPoging)
 assert.deepEqual(await post('/solo',soloPoging),solo)
 const state=[155,202,0,1,152,0,202,0,0,0,0,0,0,0,0,0,0,0,0]
 await post('/move',{key,state,avatar:'18',actie:{chat:' Hallo '}})
 const d=await lees()
 assert.equal(d.live.length,2)
 assert.deepEqual(d.logboek.map(r=>r.actie),['binnen','binnen'])
 assert.deepEqual(d.live[0].positie,[155,202])
 assert.equal(d.chat[0].tekst,'Hallo')
 assert.equal((await lees('?modus=Solo')).aantal,0)
 assert.equal((await lees('?zoek=tes')).totaal,1)
 const verwijder=async(id,auth=headers)=>(await fetch(basis+'/beheer-sessie',{
  method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({id,actie:'verwijder'})
 })).status
 assert.equal(d.live[0].spelerId,spelerId)
 const id=d.live[0].id
 const stuur=async(path,body,auth={})=>(await fetch(basis+path,{
  method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify(body)
 })).status
 const wijzig=(naam,auth=headers)=>stuur('/beheer-sessie',{id,actie:'hernoem',naam},auth)
 for(const name of ['K4n_k3r','T.y.f.u.s','KUUUT','xHoer99','kkr','   ']){
  assert.equal(await stuur('/join',{name,sport:false,paint:'#5e899a'}),400)
  assert.equal(await stuur('/solo',{name}),400)
  assert.equal(await wijzig(name),400)
 }
 assert.equal(await wijzig('Kris',{}),401)
 assert.equal(await wijzig('Kris'),200)
 assert.equal((await post('/ping',{key,ready:true})).naam,'Kris')
 assert.equal((await lees()).live.find(p=>p.id===id).naam,'Kris')
 assert.equal((await post('/move',{key,state,avatar:'18',compact:true})).naam,'Kris')
 assert.equal(await wijzig('Test'),200)
 assert.equal(await verwijder(id,{}),401)
 assert.equal(await verwijder(d.live[1].id),404)
 assert.equal((await lees()).live.length,2)
 assert.equal(await verwijder(id),200)
 assert.equal((await lees()).live.length,1)
 for(const path of ['/ping','/move']){
  const r=await fetch(basis+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})})
  assert.equal(r.status,410)
 }
 const terug=await post('/join',{name:'Test',sport:false,paint:'#5e899a'})
 assert.equal(await verwijder(id),404)
 await post('/ping',terug)
 await post('/leave',terug)
 await post('/solo',{...solo,einde:true})
 const events=(await lees('?zoek=tes&modus=Multiplayer')).logboek
 assert.equal(events.length,4)
 const stats=(await lees()).stats
 if(process.getBuiltinModule?.('node:sqlite')){
  assert.equal(stats.uniek,1)
  assert.equal(stats.terug,1)
  assert.equal(stats.sessies,2)
  assert.equal(stats.recent[0].bezoeken,2)
  assert.equal(stats.duur,events.reduce((sum,e)=>sum+(e.duur||0),0))
 }
 assert.equal(events.find(r=>r.id===id&&r.actie!=='binnen').actie,'beheer')
 assert.ok(events.some(r=>r.actie==='vertrek'&&r.duur>=0))
 assert.ok(events.every((r,i)=>!i||events[i-1].tijd>=r.tijd))
 assert.equal((await lees('?l=1')).logboek.length,0)
 assert.equal((await lees()).live.length,0)
}finally{
 server.close();await once(server,'close')
}
await new Promise(r=>setTimeout(r,100))
const data=readFileSync(join(dir,readdirSync(dir).find(n=>n.endsWith('.jsonl'))),'utf8')
assert(!/positie|voice|state|key|audio/.test(data))
const {registratie}=await import('../registratie.mjs')
const log=registratie()
log.lees({headers:{authorization:headers.Authorization},url:'/beheer-data'},(code,d)=>{
 if(process.getBuiltinModule?.('node:sqlite'))assert.equal(d.stats.sessies,2)
 assert.equal(d.regels,6)
 assert.equal(d.logboek.filter(r=>r.actie==='vertrek').length,2)
 assert.equal(code,200);assert.equal(d.totaal,3);assert.equal(d.aantal,1);assert.equal(d.live.length,0)
})
log.sluit()
await new Promise(r=>setTimeout(r,100))
rmSync(dir,{recursive:true})
console.log('Beheer, afscherming, chat, solo, verval en herstart OK')
