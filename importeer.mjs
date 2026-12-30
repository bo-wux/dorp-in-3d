import {readFileSync,writeFileSync,renameSync,copyFileSync} from 'node:fs'
const bron=process.argv[2]
if(!bron)throw Error('Gebruik node importeer.mjs PAD/naar/bouwlaag.json of --leeg')
const d=bron==='--leeg'?{info:{woonplaats:'Oefenterrein',met3DBAG:0},panden:[],wegen:[],grens:{type:'Polygon',coordinates:[[[-180,-180],[180,-180],[180,180],[-180,180],[-180,-180]]]}}:JSON.parse(readFileSync(bron,'utf8').replace(/^\uFEFF/,''))
if(!d.info?.woonplaats||!d.grens?.coordinates||!Array.isArray(d.panden)||!Array.isArray(d.wegen))throw Error('Geen bouwlaag. Gebruik tools/dorpscan.py.')
const ids=new Set()
for(const p of d.panden){
 if(!/^\d{16}$/.test(p.id)||ids.has(p.id)||!p.contour?.coordinates||!Array.isArray(p.faces)||!Array.isArray(p.adressen))throw Error('Ongeldig of dubbel pand '+p.id)
 ids.add(p.id)
}
for(const [n,p] of d.wegen)if(!n||p.length<2||p.some(([x,z])=>!Number.isFinite(x+z)))throw Error('Ongeldige weg')
if(bron!=='--leeg'&&(!ids.size||!d.wegen.length))throw Error('Geen panden of wegen')
const pad=new URL('./site/bouwlaag.json',import.meta.url)
const tmp=new URL('./kaart-tijdelijk.json',import.meta.url)
writeFileSync(tmp,JSON.stringify(d))
try{copyFileSync(pad,new URL('./vorige-kaart.json',import.meta.url))}catch(e){if(e.code!=='ENOENT')throw e}
renameSync(tmp,pad)
console.log(d.info.woonplaats,ids.size,'panden.',d.wegen.length,'wegvakken. Herstart de server en vernieuw de pagina.')
