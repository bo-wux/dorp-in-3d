import {DefaultLoadingManager} from 'three'
let versies={}
export function lokaalPad(pad){
 const naam=pad.split('?')[0]
 if(!Object.hasOwn(versies,naam)||pad.includes('bestand='))return pad
 return pad+(pad.includes('?')?'&':'?')+'bestand='+versies[naam]
}
export async function startCache(){
 try{
  const r=await fetch('/spelbestanden',{cache:'no-store',signal:AbortSignal.timeout(3000)})
  if(!r.ok)return
  const lijst=await r.json()
  if(!lijst||typeof lijst!=='object')return
  versies=lijst
  DefaultLoadingManager.setURLModifier(lokaalPad)
 }catch{} // Ook speelbaar op een gewone statische webserver.
}
