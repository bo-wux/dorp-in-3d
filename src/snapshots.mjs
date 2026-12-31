// Play snapshots on the sender's animation clock. Arrival times include two
// independent polling intervals, so they are unsuitable for measuring speed.
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d))
const delay=120
const axes=[0,1,2,4,5,6,7]
const difference=(a,b,i)=>i===2||i===7?angle(b[i]-a[i]):b[i]-a[i]
// De negen waarden zijn state[3..11] van een auto met gesloten portier.
export function unpackMotion(state){
 if(state.length!==9)return state
 const [speed,x,y,z,yaw,steer,signal,lights,brake]=state
 return [x,z,yaw,speed,x,y,z,yaw,steer,signal,lights,brake,1,0,0,0,0,0,0]
}
export class Playback {
 constructor(){
  this.frames=[]
  this.offset=Infinity
  this.current=[]
  this.buffer=delay
  this.correction=new Float64Array(8)
  this.moving=0
 }
 push(stamp,state,arrival){
  const queue=this.frames,last=queue.at(-1)
  if(last&&stamp<=last.stamp)return
  const gap=last?stamp-last.stamp:0
  if(gap>650||last&&Math.hypot(state[4]-last.state[4],state[6]-last.state[6])>5+gap*.105){
   queue.length=0
   this.offset=Infinity
   this.clock=undefined
   this.buffer=delay
   this.moving=0
   this.correction.fill(0)
   this.predicted=false
  }
  // Follow the least delayed packet and allow for slow clock drift.
  this.offset=Math.min(this.offset+gap*.001,arrival-stamp)
  // Measure how far we had to play past the previous packet. Build up
  // quickly on sparse links, shrink slowly once motion is predictable.
  if(queue.length&&gap<360&&state[12]===last.state[12]&&
     (state[0]!==last.state[0]||state[1]!==last.state[1])){
   // One frame of prediction is harmless. Ignore small fluctuations
   // so the playback clock does not chase individual polling delays.
   const needed=Math.max(gap,arrival-this.offset-last.stamp-12)
   const minimum=++this.moving<6?delay:70
   const wanted=needed<minimum+25?minimum:Math.min(290,needed)
   this.buffer+=(wanted-this.buffer)*(wanted>this.buffer ? .32 : .10)
  }
  queue.push({stamp,state})
  if(queue.length>24)queue.shift()
  if(queue.length===1)this.current=state.slice()
 }
 sample(now){
  const queue=this.frames,s=this.current
  if(queue.length<2)return s
  const target=now-this.offset-this.buffer
  const elapsed=now-this.lastTime
  if(this.clock===undefined||elapsed>400){
   this.clock=target
   this.predicted=false
   this.correction.fill(0)
  }
  else{
   // Compare the old prediction to the newly known position at the SAME
   // time, so smoothing a late packet does not also delay normal movement.
   if(this.predicted&&queue.at(-1).stamp>this.predictedStamp){
    let j=1
    while(j<queue.length-1&&queue[j].stamp<this.clock)j++
    const a=queue[j-1],b=queue[j]
    this.correction.fill(0)
    if(a.state[12]===b.state[12]&&s[12]===b.state[12]&&this.clock>=a.stamp){
     const u=Math.min(1,(this.clock-a.stamp)/(b.stamp-a.stamp))
     for(const i of axes){
      const d=difference(a.state,s,i)-difference(a.state,b.state,i)*u
      this.correction[i]=i===2||i===7?angle(d):d
     }
     if(Math.hypot(this.correction[0],this.correction[1])>9)this.correction.fill(0)
    }
   }
   const error=target-(this.clock+elapsed)
   const rate=Math.max(-.08,Math.min(.08,error*.0025))
   this.clock+=elapsed+Math.min(elapsed,250)*rate
  }
  this.lastTime=now
  while(queue.length>2&&queue[1].stamp<=this.clock)queue.shift()
  const [a,b]=queue,span=b.stamp-a.stamp
  const u=Math.max(0,Math.min(1,(this.clock-a.stamp)/span))
  const from=a.state,to=b.state
  this.predicted=this.clock>b.stamp
  this.predictedStamp=b.stamp
  if(from[12]!==to[12]){
   // Walking, door animation and seating use different reference frames.
   for(let i=0;i<to.length;i++)s[i]=u<1?from[i]:to[i]
   this.correction.fill(0)
   return s
  }
  // Bridge brief delays, but never let a disconnected car drive away.
  const over=Math.max(0,this.clock-b.stamp)
  // After 40 ms coast to a stop, never exceeding 90 ms of predicted travel.
  const ahead=over<=40?over:over>=350?90:90-50*Math.exp((40-over)/50)
  const predict=to[12]!==2&&Math.abs(to[3])>.25&&span>=12&&span<320
   ?ahead/span:0
  for(let i=0;i<to.length;i++){
   if(i>=9&&i<=12){s[i]=u<1?from[i]:to[i];continue}
   const delta=difference(from,to,i)
   const extrapolate=to[12]===1?i<=7&&i!==3:i<2&&Math.abs(delta)<span*.012
   s[i]=from[i]+delta*(u+(extrapolate?predict:0))
  }
  const length=Math.hypot(this.correction[0],this.correction[1])
  const decay=elapsed>0?Math.exp(-elapsed/Math.max(65,length*65)):1
  for(const i of axes){
   this.correction[i]*=decay
   s[i]+=this.correction[i]
  }
  return s
 }
}
