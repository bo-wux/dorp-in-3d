import assert from 'node:assert/strict'
import {beeld} from '../src/beeld.js'

const maten=[]
Object.assign(globalThis,{
 devicePixelRatio:1,innerWidth:1000,innerHeight:600,
 window:{addEventListener(){}},document:{hidden:false}
})
const renderer={domElement:{dataset:{},style:{},addEventListener(){}},
 setDrawingBufferSize(w,h,r){maten.push(Math.round(w*r))}}
const keuze={}
const stap=beeld(renderer,{updateProjectionMatrix(){}},keuze)
function meet(fps,snelheid){
 for(let i=0;i<4*fps+1;i++)stap(1/fps,snelheid)
}
meet(20,50)
assert.deepEqual(maten,[1000,850])
for(const v of [25,72,-30])meet(60,v)
assert.deepEqual(maten,[1000,850])
meet(60,24)
assert.deepEqual(maten,[1000,850,1000])
// Bij een tweede terugval herstelt het beeld rustiger.
meet(20,0);meet(60,0)
assert.deepEqual(maten,[1000,850,1000,850,950])
// Ook bij aanhoudende traagheid blijft 65% van de resolutie over.
for(let i=0;i<5;i++)meet(20,0)
assert.equal(maten.at(-1),650)
maten.length=0
keuze.value='hoog'
keuze.onchange()
meet(20,60)
assert.deepEqual(maten,[1000])
console.log('Automatische schaal bij hoge en lage snelheid en vaste keuze Hoog OK')
