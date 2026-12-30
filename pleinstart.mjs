export const limit=64
export function freePlace(others,preferred){
 const vrij=n=>!others.some(p=>p.slot===n)
 if(Number.isInteger(preferred)&&vrij(preferred))return preferred
 return Array.from({length:limit},(_,i)=>i).find(vrij)??-1
}
