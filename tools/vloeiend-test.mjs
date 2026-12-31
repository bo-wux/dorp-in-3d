import assert from 'node:assert/strict'
import {Playback} from '../src/snapshots.mjs'

// Twee asynchrone clients. Elk leest alleen de nieuwste positie bij de server.
// De auto rijdt met 90 km/u. Bij netwerkverlies rijdt hij een bocht in.
function rit(label,interval,jitter,verlies=false){
 const step=1000/60,frames=[]
 let next=0,send=0,cursor=0,stamp=-1
 const radius=30
 const position=t=>{
  const d=t*.025
  if(!verlies)return [d,0,0]
  const a=Math.max(0,d-100)/radius
  return [Math.min(d,100)+radius*Math.sin(a),radius*(1-Math.cos(a)),a]
 }
 for(let i=0;next<10000;i++){
  const delay=jitter[i%jitter.length]
  while(send+12<=next){
   stamp=Math.floor(send/step)*step
   send+=40
  }
  if(stamp>=0&&!(verlies&&next>=3990&&next<4270))frames.push([next+delay,stamp])
  next+=Math.max(interval,delay+5)
 }
 const player=new Playback(),ages=[],errors=[]
 let last,stalls=0
 for(let i=0;i<600;i++){
  const now=i*step
  while(cursor<frames.length&&frames[cursor][0]<=now){
   const [arrival,t]=frames[cursor++]
   const [x,z,r]=position(t)
   player.push(t,[x,z,r,25,x,0,z,r,.1,0,0,0,1,0,0,0,0,0,0],arrival)
  }
  if(!player.frames.length)continue
  const [x,z]=player.sample(now)
  if(now>3000){
   const v=Math.hypot(x-last[0],z-last[1])*1000/step
   if(v<.1)stalls++
   errors.push(Math.abs(v-25))
   if(!verlies)ages.push(now-x/.025)
  }
  last=[x,z]
 }
 const mean=a=>a.reduce((s,n)=>s+n,0)/a.length
 const age=mean(ages),peak=Math.max(...errors)
 console.log(label, {vertragingMs:ages.length?age.toFixed(1):'–',stil:stalls,gemAfwijking:mean(errors).toFixed(2),piekAfwijking:peak.toFixed(1)})
 return {age,peak,stalls}
}
const goed=rit('Stabiel',40,[12,14,13,16])
const mobiel=rit('Wisselend',50,[15,45,20,24,70,30,12,16,30,58])
const ver=rit('Afstand',200,[12,18,16,22])
const bocht=rit('Onderbreking',40,[12,14,13,16],true)
assert.ok(goed.age<140&&goed.peak<1&&goed.stalls===0)
assert.ok(mobiel.age<145&&mobiel.peak<3&&mobiel.stalls===0)
assert.ok(ver.age<285&&ver.peak<2&&ver.stalls===0)
assert.ok(bocht.peak<=25&&bocht.stalls===0)
