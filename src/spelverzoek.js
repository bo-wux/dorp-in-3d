import {lokaalPad} from './spelcache.js'
const wacht=ms=>new Promise(resolve=>setTimeout(resolve,ms))

// 425 komt van de HTTPS-proxy voordat een verzoek de spelserver bereikt.
// Alleen bij zo'n expliciete weigering dezelfde POST (ook chat) herhalen.
export async function spelverzoek(pad,opties){
 for(let i=0;;i++){
  const r=await fetch(pad,opties)
  if(r.status!==425||i===2)return r
  await r.body?.cancel()
  await wacht(i?450:125)
 }
}

// Alleen voor bestanden: herstel ook wanneer de download zelf afbreekt.
export async function herhaalDownload(werk){
 for(let i=0;;i++){
  try{return await werk()}
  catch(e){
   const status=e.status??e.response?.status
   if(i>=2||status>=400&&status<500&&![408,425,429].includes(status))throw e
   await wacht(i?1500:400)
  }
 }
}

export function spelbestand(pad,cache='default'){
 return herhaalDownload(async()=>{
  const url=lokaalPad(pad)
  const r=await fetch(url,{cache:url===pad?cache:"default",signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw Object.assign(Error('Laden van '+pad+' mislukt ('+r.status+')'),{status:r.status})
  return pad.endsWith('.bin')?r.arrayBuffer():r.json()
 })
}
