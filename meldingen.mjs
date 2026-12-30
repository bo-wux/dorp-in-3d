import {join} from 'node:path'
import {isIP} from 'node:net'


// Node 22.13+ op Kespy. Houd oudere lokale spelservers bruikbaar.
export function meldingen(log){
 const sqlite=process.getBuiltinModule?.('node:sqlite')
 if(!log||!sqlite)return ()=>false
 const db=new sqlite.DatabaseSync(join(log.map,'meldingen.sqlite'))
 db.exec(`CREATE TABLE IF NOT EXISTS melding(
 id INTEGER PRIMARY KEY, tijd INTEGER NOT NULL, straat TEXT, x REAL, z REAL,
 modus TEXT, tekst TEXT, foto BLOB, klaar INTEGER DEFAULT 0)`)
 db.exec('CREATE TABLE IF NOT EXISTS technisch (code TEXT PRIMARY KEY, tijd INTEGER NOT NULL, aantal INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS recent ON technisch(tijd)')
 const verval=()=>Date.now()-14*86400000
 const opruimen=()=>{
  db.prepare('DELETE FROM melding WHERE tijd < ?').run(Date.now()-90*86400000)
  db.prepare('DELETE FROM technisch WHERE tijd < ?').run(verval())
 }
 const opslaan=db.prepare('INSERT INTO technisch VALUES(?,?,1) ON CONFLICT(code) DO UPDATE SET tijd=excluded.tijd,aantal=aantal+1')
 const begrens=db.prepare('DELETE FROM technisch WHERE rowid IN (SELECT rowid FROM technisch ORDER BY tijd DESC LIMIT -1 OFFSET 500)')
 const bronnen=new Map()
 let minuut=0,ontvangen=0
 async function technisch(req,reply,bron,nu){
  if(nu-minuut>=60000){bronnen.clear();minuut=nu;ontvangen=0}
  const n=bronnen.get(bron)||0
  if(n>=12||ontvangen>=120)return reply(429)
  bronnen.set(bron,n+1);ontvangen++
  let data=''
  for await(const stuk of req){
   if(data.length+stuk.length>768)return reply(413)
   data+=stuk.toString('latin1')
  }
  const {fase,type,versie,frames,apparaat}=JSON.parse(data)
  if(!['Script','Spelbestand','Promise','Opstarten','WebGL','Aanmelden','Verbinding','Sessie verlopen','Spelgegevens','Verwerking'].includes(fase)||
     !['Error','TypeError','RangeError','ReferenceError','SyntaxError','SecurityError','AbortError','QuotaExceededError','NetworkError'].includes(type)||
     !['Touch','Desktop'].includes(apparaat)||typeof versie!=='string'||!/^[a-zA-Z0-9._-]{1,48}$/.test(versie)||
     !Array.isArray(frames)||frames.length>3||!frames.every(f=>typeof f==='string'&&/^(?:(?:game|hud|microfoon|meting)\.js|spel\.html):\d{1,8}:\d{1,8}$/.test(f)))return reply(400)
  const r=opslaan.run(JSON.stringify({fase,type,versie,frames,apparaat}),nu)
  if(r.changes)begrens.run()
  return reply(201)
 }
 opruimen()
 const timer=setInterval(opruimen,3600000)
 timer.unref()
 const limiet=new Map()
 let uur=0,teller=0
 const api=async(req,res,reply)=>{
  const url=new URL(req.url,'http://localhost'),id=Number(url.searchParams.get('id'))
  if(url.pathname==='/beheer-meldingen'){
   if(!log.toegang(req))return reply(401)
   if(req.method==='POST'&&id>0){
    const klaar=url.searchParams.get('klaar')==='1'?1:0
    db.prepare('UPDATE melding SET klaar=? WHERE id=?').run(klaar,id)
    return reply(200)
   }
   if(req.method!=='GET')return reply(405)
   if(url.searchParams.has('technisch')){
    const offset=Math.max(0,parseInt(url.searchParams.get('offset'))||0)
    const rows=db.prepare('SELECT * FROM technisch WHERE tijd>=? ORDER BY tijd DESC,rowid DESC LIMIT 26 OFFSET ?').all(verval(),offset)
    return reply(200,{meer:rows.length>25,items:rows.slice(0,25).map(r=>({...JSON.parse(r.code),tijd:r.tijd,aantal:r.aantal}))})
   }
   if(id){
    const r=db.prepare('SELECT foto FROM melding WHERE id=?').get(id)
    if(!r)return reply(404)
    res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    return res.end(r.foto)
   }
   const offset=Math.max(0,parseInt(url.searchParams.get('offset'))||0)
   return reply(200,{items:db.prepare('SELECT id,tijd,straat,x,z,modus,tekst,klaar FROM melding ORDER BY id DESC LIMIT 20 OFFSET ?').all(offset),...db.prepare('SELECT count(*) totaal,count(*) FILTER (WHERE klaar=0) open FROM melding').get()})
  }
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')return reply(400)
  if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply(403)
  const nu=Date.now(),ip=req.headers['x-forwarded-for']?.split(',').at(-1).trim()
  const bron=req.socket.remoteAddress==='127.0.0.1'&&isIP(ip||'')?ip:req.socket.remoteAddress
  if(url.pathname==='/spelfout')return technisch(req,reply,bron,nu)
  if(nu-uur>=3600000){uur=nu;teller=0;limiet.clear()}
  if(teller>=120||nu-(limiet.get(bron)||0)<10000)return reply(429)
  let data=''
  req.setEncoding('utf8')
  for await(const stuk of req){data+=stuk;if(data.length>900000)return reply(413)}
  const {straat,x,z,modus,tekst,foto}=JSON.parse(data)
  if(![x,z].every(v=>Number.isFinite(v)&&Math.abs(v)<10000)||!['Solo','Multiplayer'].includes(modus)||
   typeof straat!=='string'||straat.length>120||typeof tekst!=='string'||!tekst.trim()||tekst.length>1200||
   typeof foto!=='string'||!foto.startsWith('data:image/jpeg;base64,'))return reply(400)
  const jpg=Buffer.from(foto.slice(23),'base64')
  if(jpg.length<100||jpg.readUInt16BE(0)!==0xffd8||jpg.readUInt16BE(jpg.length-2)!==0xffd9)return reply(400)
  if(teller>=120||nu-(limiet.get(bron)||0)<10000)return reply(429)
  limiet.set(bron,nu);teller++
  const r=db.prepare('INSERT INTO melding(tijd,straat,x,z,modus,tekst,foto) VALUES(?,?,?,?,?,?,?)').run(nu,straat,x,z,modus,tekst.trim(),jpg)
  return reply(201,{id:r.lastInsertRowid})
 }
 api.sluit=()=>{clearInterval(timer);db.close()}
 return api
}
