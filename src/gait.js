import {MathUtils} from 'three'
import captured from './running.json'
const {lerp,clamp,smoothstep}=MathUtils
const tau=Math.PI*2

// Periodic Catmull-Rom interpolation so a slow frame never resets the cycle.
function sample(track,f,k){
 const t=f*32,i=Math.floor(t),u=t-i
 const a=track[(i+31)&31][k],b=track[i&31][k],c=track[(i+1)&31][k],d=track[(i+2)&31][k]
 return b+.5*u*((c-a)+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
}
export const strideLength=speed=>lerp(2.42,3.08,smoothstep(speed,3.18,5.65))
export function gait(speed,phase){
 const fast=smoothstep(speed,3.18,5.65)
 const stride=strideLength(speed)
 const channel=(p,k,w=fast)=>lerp(sample(captured[0],p,k),sample(captured[1],p,k),w)
 const rise=(channel(phase,5)+channel(phase+.5,5))*.5
 const pelvis=.91+(rise-.991)*.94
 const swing=Math.cos(tau*(phase+.056))
 const twist=-(.12+.09*fast)*swing
 const lean=.115+.126*fast
 function limb(f){
  // At first contact the ankle is over the heel. The centre of pressure
  // passes forward, then the heel lifts while the toe stays planted.
  const release=lerp(.3,.245,fast)
  const pitch=clamp(channel(f,2),0,1.79)*smoothstep(f,.08,.2)+clamp(channel(f,2),-.19,0)
  const roll=Math.max(0,pitch)
  const floor=.102*Math.cos(pitch)+(pitch>0?.19:-.065)*Math.sin(pitch)
  const planted=lerp(.218,.252,fast)-f*stride+.19*(1-Math.cos(roll))-.102*Math.sin(roll)
  const support=1-smoothstep(f,release-.045,release+.054)+smoothstep(f,.927,1)
  const ankleZ=lerp(channel(f,0),planted+(f>.9?stride:0),support)
  const ankleY=lerp(Math.max(floor,channel(f,1)+.022),floor,support)
  // Two-bone inverse kinematics. Both knees bend towards the front.
  const down=pelvis-.032-ankleY
  const reach=clamp(Math.hypot(down,ankleZ),.15,.823)
  const angle=Math.atan2(ankleZ,down)
  const thigh=angle+Math.acos(clamp((.42**2+reach**2-.409**2)/(.84*reach),-1,1))
  const shin=angle-Math.acos(clamp((.409**2+reach**2-.42**2)/(.818*reach),-1,1))
  const upper=channel(f,3,.18*fast)*(1.08+.43*fast)+.16+.2*fast
  const fore=channel(f,4,.09*fast)+.055+.17*fast*Math.cos(tau*(f-.34))
  return {thigh,shin,pitch,upper,fore,ankleY,support}
 }
 return {stride,pelvis,twist,lean,fast,swing,left:limb(phase),right:limb((phase+.5)%1)}
}
