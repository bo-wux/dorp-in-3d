import assert from 'node:assert/strict'
import {Playback} from '../src/snapshots.mjs'
const frame=(x,yaw=0)=>[x,0,yaw,25,x,0,0,yaw,.1,0,0,0,1,0,0,0,0,0,0]
for(const hz of [30,60,120]){
 const playback=new Playback()
 let old=0,latest=0,prev,oldError=0,error=0,n=0,stamp=0
 const dt=1000/hz
 // 90 km/h with alternating network delays and an occasional missed poll.
 const delay=[12,25,16,30,18,14,24,17,13,21]
 for(let i=0;i<10*hz;i++){
  const now=i*dt
  while(now>=stamp+delay[stamp/40%10]){
   if(stamp/40%13!==12){
    latest=stamp*.025
    if(stamp)playback.push(stamp-40,frame((stamp-40)*.025),now)
    playback.push(stamp,frame(stamp*.025),now)
   }
   stamp+=40
  }
  if(!playback.frames.length)continue
  const x=playback.sample(now)[4],before=old
  old+=(latest-old)*(1-Math.exp(-16*dt/1000))
  if(now>1000){
   error+=Math.abs((x-prev)*1000/dt-25)
   oldError+=Math.abs((old-before)*1000/dt-25)
   n++
  }
  prev=x
 }
 console.log(hz+' fps, mean absolute speed error (m/s):', {old:oldError/n,new:error/n})
 assert.ok(error/n<.1)
}
const p=new Playback()
p.push(0,frame(0,3.13),0)
p.push(40,frame(1,-3.13),40)
p.push(40,frame(2),50)
assert.ok(Math.abs(p.sample(140)[7]-Math.PI)<.001)
assert.equal(p.sample(160)[4],1)
assert.equal(p.sample(600)[4],3.25)
p.push(620,frame(500),620)
assert.equal(p.sample(620)[4],500)
console.log('OK: rotation, duplicates, bounded prediction, teleport')
const doors=new Playback()
for(const [i,mode] of [0,2,1,2,0].entries()){
 const state=frame(3)
 state[12]=mode
 doors.push(i*40,state,i*40)
 if(i)assert.equal(doors.sample(i*40+119)[12],[0,2,1,2][i-1])
 assert.equal(doors.sample(i*40+120)[12],mode)
}
console.log('OK: enter and exit mode transitions')

// Verre spelers en een wandelaar bij korte netwerkonderbrekingen.
for(const [interval,mode,speed] of [[200,1,25],[160,0,4]]){
 const playback=new Playback()
 let last,stamp=0,stalls=0
 for(let now=0;now<8000;now+=10){
  if(now>=stamp){
   const f=frame(stamp*speed/1000)
   f[3]=speed;f[12]=mode
   if(!mode)f[4]=0
   playback.push(stamp,f,now)
   stamp+=interval
  }
  const pos=playback.sample(now)
  if(now>1500&&pos[0]<=last)stalls++
  if(!mode)assert.equal(pos[4],0)
  last=pos[0]
 }
 assert.equal(stalls,0)
 console.log('Geen stilstaande frames bij',interval,'ms tussen updates, modus',mode)
}
