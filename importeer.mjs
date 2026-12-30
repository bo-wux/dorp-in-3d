import {readFileSync,writeFileSync,renameSync,copyFileSync,mkdirSync,existsSync,constants} from 'node:fs'
import {randomUUID} from 'node:crypto'
const bron=process.argv[2]
if(!bron)throw Error('Gebruik node importeer.mjs PAD/naar/bouwlaag.json of --leeg')
const d=JSON.parse(readFileSync(bron==='--leeg'?new URL('./oefenterrein.json',import.meta.url):bron,'utf8').replace(/^\uFEFF/,''))
if(!d.info?.woonplaats||!d.grens?.coordinates||!Array.isArray(d.panden)||!Array.isArray(d.wegen))throw Error('Geen bouwlaag. Gebruik tools/dorpscan.py.')
const ids=new Set()
for(const p of d.panden){
 if(!/^\d{16}$/.test(p.id)||ids.has(p.id)||!p.contour?.coordinates||!Array.isArray(p.faces)||!Array.isArray(p.adressen))throw Error('Ongeldig of dubbel pand '+p.id)
 ids.add(p.id)
}
for(const [n,p] of d.wegen)if(!n||p.length<2||p.some(([x,z])=>!Number.isFinite(x+z)))throw Error('Ongeldige weg')
const oefening=d.info.woonplaats==='Oefenterrein'&&!ids.size&&!d.wegen.length
if(!oefening&&(!ids.size||!d.wegen.length))throw Error('Geen panden of wegen')
const pad=new URL('./site/bouwlaag.json',import.meta.url)
const tmp=new URL('./kaart-tijdelijk.json',import.meta.url)
const vorige=new URL('./vorige-kaart.json',import.meta.url)
const map=new URL('./backups/',import.meta.url)
const ronde=new Date().toISOString().replaceAll(':','-')+'-'+randomUUID().slice(0,8)
for(const [bestand,naam] of [[vorige,'eerder'],[pad,'actief']]){
 if(!existsSync(bestand))continue
 mkdirSync(map,{recursive:true})
 const kopie=ronde+'-'+naam+'.json'
 copyFileSync(bestand,new URL(kopie,map),constants.COPYFILE_EXCL)
 console.log('Herstel '+naam+': node importeer.mjs backups/'+kopie)
}
writeFileSync(tmp,JSON.stringify(d))
if(existsSync(pad))copyFileSync(pad,vorige)
renameSync(tmp,pad)
console.log(d.info.woonplaats,ids.size,'panden.',d.wegen.length,'wegvakken. Herstart de server en vernieuw de pagina.')
