import assert from 'node:assert/strict'
import {once} from 'node:events'
import {tmpdir} from 'node:os'

process.env.PORT='0'
process.env.SPEL_LOGMAP=tmpdir()
process.env.SPEL_BEHEER=''
const {server}=await import('../server.mjs')
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
async function post(pad,data){
 const res=await fetch(url+pad,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 assert.equal(res.status,200,pad)
 return res.json()
}
const join=name=>post('join',{name,sport:false,paint:'#5e899a'})
const move=({key},stamp,x,extra={})=>post('move',{key,stamp,avatar:'18',
 state:[x,0,0,0,x,0,0,0,0,0,1,0,1,0,0,0,0,0,0],compact:true,delta:true,packed:true,...extra})
const klok=Date.now
try{
 const a=await join('Kijker'),b=await join('Bezoek')
 await move(b,10,8)
 const eerste=await move(a,10,0,{groep:0})
 const {groep}=eerste
 assert.ok(groep>0)
 assert.deepEqual(eerste.ids,[b.id])
 assert.equal(eerste.updates[0][5],'Bezoek')
 const begin=klok()
 Date.now=()=>begin+900
 await move(b,910,8)
 const stil=await move(a,910,0,{groep})
 assert.equal(stil.count,2)
 assert.equal(stil.ids,undefined)
 assert.deepEqual(stil.updates,[])
 await move(b,960,9)
 const nieuw=await move(a,960,0,{groep})
 assert.equal(nieuw.updates[0][2].length,9)
 await move(b,920,20,{paint:'#fa3024',actie:{chat:'te laat'}})
 const herstel=await move(a,1010,0,{groep,refresh:true})
 assert.deepEqual(herstel.ids,[b.id])
 assert.equal(herstel.updates[0][2][0],9)
 assert.equal(herstel.updates[0][6],'#5e899a')
 assert.equal(herstel.samen.post,undefined)
 // Zelfde aantal maar andere spelers. Een verloren antwoord moet herstelbaar zijn.
 await post('leave',b)
 const c=await join('Tweede')
 await move(c,10,8)
 const wissel=await move(a,1060,0,{groep})
 assert.notEqual(wissel.groep,groep)
 assert.deepEqual(wissel.ids,[c.id])
 assert.equal(wissel.updates[0][5],'Tweede')
 const opnieuw=await move(a,1110,0,{groep,refresh:true})
 assert.deepEqual(opnieuw.ids,[c.id])
 assert.equal(opnieuw.updates[0][5],'Tweede')
 const oud=await move(a,1160,0)
 assert.deepEqual(oud.ids,[c.id])
 await post('leave',c)
 assert.deepEqual((await move(a,1210,0,{groep:opnieuw.groep})).ids,[])
 await post('leave',a)
 console.log('Groepswissel, stilstand, oude client, vertraagde positie en herstel OK')
}finally{
 Date.now=klok
 server.close()
}
