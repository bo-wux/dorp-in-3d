import {mkdirSync,readFileSync,writeFileSync,existsSync,copyFileSync,constants} from 'node:fs'
try { await import('node:sqlite') } catch {
 console.error('Installeer Node.js 22.22 of 24 met SQLite via https://nodejs.org/ en open een nieuwe terminal.')
 process.exit(1)
}
const kaart=new URL('./site/bouwlaag.json',import.meta.url)
if(!existsSync(kaart))copyFileSync(new URL('./oefenterrein.json',import.meta.url),kaart,constants.COPYFILE_EXCL)
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const map=fileURLToPath(new URL('./prive/',import.meta.url))
mkdirSync(map,{recursive:true,mode:0o700})
const pad=map+'beheer.txt'
if(!existsSync(pad))writeFileSync(pad,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
process.env.SPEL_LOGMAP=map
process.env.SPEL_BEHEER=readFileSync(pad,'utf8').trim()
process.env.PORT ||= '18780'
console.log('Beheersleutel in prive/beheer.txt. Deel de map prive nooit.')
const {server}=await import('./server.mjs')
server.on('listening',()=>console.log('Beheer: http://127.0.0.1:'+server.address().port+'/beheer'))
