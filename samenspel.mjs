export const banken=[]
export const bankplekken=banken.flatMap(([x,z,a,straat])=>[-.61,0,.61].map(u=>({
 x:x+u*Math.cos(a)+.045*Math.sin(a),z:z+u*Math.sin(a)-.045*Math.cos(a),yaw:-a,bx:x,bz:z,straat
})))
export const spreekafstand=24
export const chatAfstand=45
export const laagsteWorp=-1.26
export const instapAfstand=3.65
export const bankAfstand=2.1
export const passagiers=[[.37,.102],[.38,.98],[-.38,.98]]

export function naast(x,z,yaw,u,v){
 return {x:x+u*Math.cos(yaw)+v*Math.sin(yaw),z:z-u*Math.sin(yaw)+v*Math.cos(yaw),yaw}
}
export function zitplek(seat,state){
 if(!seat.host)return bankplekken[seat.slot]
 return naast(state[4],state[6],state[7],...passagiers[seat.slot])
}
export function kiesPlek(x,z,autos,bezet){
 let best,afstand=Infinity
 function probeer(host,slot,d,max){
  if(d<=max&&d<afstand&&!bezet.some(s=>s?.host===host&&s.slot===slot)){
   best={host,slot}
   afstand=d
  }
 }
 bankplekken.forEach((b,i)=>probeer(0,i,Math.hypot(x-b.x,z-b.z),bankAfstand))
 if(best)return best
 for(const {id,current:s} of autos){
  if(!s||s[12]===1&&Math.abs(s[3])>.65||Math.hypot(x-s[4],z-s[6])>instapAfstand)continue
  for(let i=0;i<passagiers.length;i++){
   const p=zitplek({host:id,slot:i},s)
   probeer(id,i,Math.hypot(x-p.x,z-p.z)+(i?.85:0),Infinity)
  }
 }
 return best
}

// Een lokale speler kiest uit dezelfde zitposities en gebruikt dezelfde
// animatie. In een gedeeld spel regelt de server de bezetting per plaats.
export function lokaleBanken(grond){
 return {
  seat:null,
  doel(x,z){return kiesPlek(x,z,[],[])},
  label(plek){return plek?'E  ·  Op bankje zitten':''},
  zit(plek){
   if(this.seat){this.verlaat();return true}
   if(!plek||plek.host!==0||!bankplekken[plek.slot])return false
   this.seat=plek
   return true
  },
  verlaat(){this.seat=null},
  plek(s){
   if(!s)return
   const p=bankplekken[s.slot]
   return {...p,y:grond(p.bx,p.bz),bank:true,slot:s.slot,zichtbaar:true}
  }
 }
}
