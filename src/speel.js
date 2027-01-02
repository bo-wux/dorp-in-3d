import {bandenrook} from './bandenrook.js'
import {Playback,unpackMotion} from './snapshots.mjs'
import {wegwijzer} from './wegwijzer.js'
import {maakMelding} from './melden.js'
import * as T from 'three'
import {drive,motoren} from '../motion.mjs'
import {autokeuzes,lakkleuren} from '../autobotsing.mjs'
import {spelersauto} from './spelersauto.js'
import {chatFout,naamFout} from '../naamfilter.mjs'
import {spelverzoek} from './spelverzoek.js'
import {aanmeldpoging} from './aanmeldpoging.js'
import {beeld} from './beeld.js'
import {makePlayer} from './player.js'
import {soundscape} from './sound.js'

const el=id=>document.getElementById(id)
const nieuw=()=>({turn:0,yawRate:0,speed:0,throttle:0,brakePressure:0,slip:0,lock:0,wheelspin:0})
async function post(pad,data){
 const r=await spelverzoek('/'+pad,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
 if(!r.ok){
  const j=await r.json().catch(()=>({}))
  throw Object.assign(Error(j.error||'Verbinding gestopt ('+r.status+')'),{status:r.status})
 }
 return r.json()
}
function binnen(r,x,z){
 let hit=false
 for(let j=0,k=r.length-1;j<r.length;k=j++){
  const [a,b]=r[j],[u,v]=r[k]
  if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a)hit=!hit
 }
 return hit
}
export function speel({scene,camera,renderer,orbit,d,segmenten,centrum,span,polygonen,zon,bounds}){
 orbit.dispose()
 const canvas=renderer.domElement, sound=soundscape(),rook=bandenrook(scene)
 const keys=new Set(),down=(...codes)=>Number(codes.some(c=>keys.has(c)))
 const profiel={},namen=new Map(),onderweg=new Map()
 let voertuig,speler,online,actief=false,lopen=false,auto=nieuw(),x,z,a,cx,cz,ca,snelheid=0,stuk=0,chat,volg=Number(location.hash.match(/^#beheer=(\d+)$/)?.[1])
 const start=el('start'),menu=el('kaartmenu'),hud=el('hud')
 let nacht=false,zicht=0
 const hemel=scene.children.find(m=>m.isHemisphereLight)
 scene.fog=new T.FogExp2(0xc7e0e5,.0025)
 const koplamp=new T.SpotLight(0xffefca,0,65,.56,.45,1.3)
 scene.add(koplamp,koplamp.target)
 el('licht').onclick=()=>{
  nacht=!nacht;el('licht').textContent=nacht?'Dag':'Avond'
  scene.background.set(nacht?0x213049:0xc7e0e5);scene.fog.color.copy(scene.background)
  zon.intensity=nacht?.25:2.1;hemel.intensity=nacht?.43:1.9
  koplamp.intensity=nacht?92:0
 }
 const melding=maakMelding(canvas,()=>{
  let afstand=Infinity,straat=bron
  for(const [u,v,a,b,n] of segmenten){
   const t=T.MathUtils.clamp(((x-u)*(a-u)+(z-v)*(b-v))/((a-u)**2+(b-v)**2),0,1)
   const r=Math.hypot(u+(a-u)*t-x,v+(b-v)*t-z)
   if(r<afstand){afstand=r;straat=n}
  }
  return {x,z,straat,modus:online?'Multiplayer':'Solo'}
 },()=>{keys.clear();kaart(false)})
 el('openm').onclick=()=>kaart(menu.hidden)
 el('stop').onclick=()=>location.href='/'
 for(const b of document.querySelectorAll('[data-code]')){
  b.onpointerdown=e=>{try{b.setPointerCapture(e.pointerId)}catch{return}keys.add(b.dataset.code);if(b.dataset.code==='KeyF')stap()}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.code)
 }
 const vraag=document.createElement('p');hud.append(vraag)
 const bron=d.info.woonplaats
 el('naam').textContent=bron
 el('info').textContent=d.panden.length?d.panden.length+' panden · '+d.wegen.length+' wegvakken':'Vrij oefenterrein zonder kaartgegevens. Importeer een bouwlaag om je eigen buurt te spelen.'
 if(location.search.includes('multi')){el('modus').value='multi';el('speler').value='Gast'+Math.floor(Math.random()*10000)}
 if(new URLSearchParams(location.search).has('verwijderd'))el('fout').textContent='De beheerder heeft je uit het spel gezet.'
 el('modus').onchange=()=>el('privacy').hidden=el('modus').value!=='multi'
 el('modus').onchange()
 for(const [id,naam] of autokeuzes)el('auto').add(new Option(naam,id))
 for(const [hex,naam] of lakkleuren)el('lak').add(new Option(naam,hex))
 el('lak').value='#dfbf91'
 const vakken=polygonen(d.grens)
 const blokken=d.panden.flatMap(p=>polygonen(p.contour)).map(r=>{
  const b=new T.Box2()
  for(const [x,z] of r[0])b.expandByPoint(new T.Vector2(x,z))
  return {r,b}
 })
 // Indexeer contouren eenmaal. Alleen het vak van het testpunt kan raken.
 const vakkenIndex=new Map()
 for(const blok of blokken){
  const {min,max}=blok.b
  for(let i=Math.floor(min.x/64);i<=Math.floor(max.x/64);i++)
   for(let j=Math.floor(min.y/64);j<=Math.floor(max.y/64);j++){
    const id=i+','+j
    if(!vakkenIndex.has(id))vakkenIndex.set(id,[])
    vakkenIndex.get(id).push(blok)
   }
 }
 function bezet(x,z){
  const buurt=vakkenIndex.get(Math.floor(x/64)+','+Math.floor(z/64))||[]
  return !vakken.some(r=>binnen(r[0],x,z)&&!r.slice(1).some(q=>binnen(q,x,z)))||buurt.some(({b,r})=>x>=b.min.x&&x<=b.max.x&&z>=b.min.y&&z<=b.max.y&&binnen(r[0],x,z)&&!r.slice(1).some(q=>binnen(q,x,z)))
 }
 function raakt(x,z,a){
  const s=Math.sin(a),c=Math.cos(a)
  for(const v of [-2.25,0,2.25])for(const u of [-.9,.9])if(bezet(x+c*u+s*v,z-s*u+c*v))return true
  return false
 }
 const startpunten=[]
 for(const [x,z,u,v,n] of segmenten){
  const a=Math.atan2(x-u,z-v),X=(x+u)/2,Z=(z+v)/2
  if(!raakt(X,Z,a))startpunten.push([X,Z,a,n])
 }
 if(!segmenten.length){
  const grid=new T.GridHelper(360,90,0x829e8c,0x92ac99);grid.position.y=-.018;scene.add(grid)
  const baan=new T.Mesh(new T.PlaneGeometry(16,354),new T.MeshStandardMaterial({color:0x566367}))
  baan.rotation.x=-Math.PI/2;scene.add(baan)
  for(let n=-170;n<=170;n+=8){
   const lijn=new T.Mesh(new T.BoxGeometry(.14,.02,3),new T.MeshBasicMaterial({color:0xfdf6e2}))
   lijn.position.z=n;scene.add(lijn)
  }
  for(let j=0;j<64;j++)startpunten.push([3-(j%2)*6,-30+Math.floor(j/2)*6,0,'Oefenterrein'])
 }
 if(!segmenten.length)startpunten.sort((u,v)=>u[1]-v[1])
 if(!startpunten.length)throw Error('Geen vrij startpunt gevonden. Kies een andere uitsnede.')
 startpunten.sort((u,v)=>Math.hypot(u[0],u[1])-Math.hypot(v[0],v[1]))
 const straten=new Map()
 startpunten.forEach((v,j)=>{if(!straten.has(v[3]))straten.set(v[3],j)})
 for(const [n,j] of [...straten].sort())for(const id of ['plek','bestemming'])el(id).add(new Option(n,j))
 for(const id of ['plek','bestemming'])el(id).value='0'
 function plaats(n){
  ;[cx,cz,ca]=startpunten[n];x=cx;z=cz;a=ca;snelheid=0
  lopen=false;auto=nieuw();speler.visible(false);voertuig.openDoor?.(0);voertuig.herstel();keys.clear()
 }
 const kaartje=wegwijzer({d,centrum,span,blokken,startpunten,speler:()=>[x,z],
  spelers:()=>Array.from(onderweg.values(),r=>r.plek).filter(Boolean)})
 const ritKey='dorp-rit:'+location.pathname
 const uniek=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 const gebied=JSON.stringify([bron,d.info.code,d.panden.length,d.wegen.length,centrum.x,centrum.z,span,d.panden[0]?.id,d.wegen[0]?.[1]?.[0]])
 let overdracht,hervat
 try{
  const rit=JSON.parse(sessionStorage.getItem(ritKey))
  sessionStorage.removeItem(ritKey)
  if(rit&&rit.gebied===gebied&&rit.url===location.href&&Date.now()-rit.tijd<120000&&
    [rit.x,rit.z,rit.a,rit.cx,rit.cz,rit.ca].every(Number.isFinite)&&!raakt(rit.cx,rit.cz,rit.ca)&&
    !bezet(rit.x,rit.z)&&Array.isArray(rit.schade)&&rit.schade.length<=6&&
    rit.schade.every(g=>Array.isArray(g)&&g.length===3&&g.every(Number.isFinite))&&
    ['auto','lak','avatar','plek','modus'].every(id=>[...el(id).options].some(o=>o.value===rit[id]))){
   for(const id of ['auto','lak','avatar','plek','modus','speler'])el(id).value=rit[id]
   el('modus').onchange()
   hervat=rit
  }
 }catch{}
 window.addEventListener('ritbewaren',e=>{
  if(!actief||e.detail!=='update')return
  try{
   const rit={gebied,url:location.href,tijd:Date.now(),x,z,a,cx,cz,ca,lopen,zicht,nacht,blik:speler.blik,
    schade:voertuig.deuken,stil:el('sound').textContent==='Geluid aan',overdracht:online?uniek():undefined}
   for(const id of ['auto','lak','avatar','plek','modus','speler'])rit[id]=el(id).value
   sessionStorage.setItem(ritKey,JSON.stringify(rit))
   overdracht=rit.overdracht
  }catch{e.preventDefault()}
 })
 const klok=new T.Clock()
 const meetBeeld=beeld(renderer,camera,el('kwaliteit'))
 canvas.addEventListener('webglcontextlost',()=>keys.clear())
 canvas.addEventListener('webglcontextrestored',()=>{if(!actief)renderer.render(scene,camera)})
 const netwerkfout=(fase,fout)=>window.dispatchEvent(new CustomEvent('netwerkfout',{detail:{fase,fout}}))
 const aanmelden=gegevens=>aanmeldpoging(post,gegevens,netwerkfout)
 camera.position.copy(centrum).add(new T.Vector3(.2,.82,.84).multiplyScalar(span));camera.lookAt(centrum)
 renderer.render(scene,camera)
 el('rijden').disabled=false
 el('rijden').onclick=async()=>{
  el('rijden').disabled=true;el('fout').textContent='Modellen laden…'
  try{
   const edition=el('auto').value
   Object.assign(profiel,{edition,name:el('speler').value.trim(),paint:el('lak').value,sport:edition==='sport'})
   const fout=naamFout(profiel.name)
   if(fout)throw Error(fout)
   if(speler&&speler.id!==el('avatar').value){scene.remove(speler.root,speler.blob);speler=null}
   speler??=await makePlayer(scene,()=>0,sound.step,el('avatar').value)
   voertuig=await spelersauto(scene,profiel)
   if(el('modus').value==='multi'){
    const aanvraag={...profiel,poging:uniek(),overdracht:hervat?.overdracht}
    try{online=await aanmelden(aanvraag)}
    catch(e){
     if(!hervat?.overdracht||e.status!==409)throw e
     await new Promise(resolve=>setTimeout(resolve,650))
     online=await aanmelden(aanvraag)
    }
   }
   scene.add(voertuig.car)
   plaats((+el('plek').value+(online?.slot||0))%startpunten.length)
   if(hervat){
    volg=0
    const rit=hervat
    x=rit.x;z=rit.z;a=rit.a;cx=rit.cx;cz=rit.cz;ca=rit.ca
    zicht=rit.zicht;lopen=rit.lopen;snelheid=0
    if(lopen){speler.spawn(x,z,a,rit.blik);voertuig.openDoor?.(.65)}
    for(const deuk of rit.schade)voertuig.deuk(...deuk)
    if(rit.nacht)el('licht').click()
    if(rit.stil)el('sound').click()
    hervat=null
   }
   camera.far=600;camera.updateProjectionMatrix()
   start.hidden=true;el("tip").hidden=el("touch").hidden=hud.hidden=false;actief=true;klok.start()
   renderer.setAnimationLoop(frame)
   if(online)uitwisselen()
  }catch(e){hervat=null;el('fout').textContent=e.message;el('rijden').disabled=false;if(!naamFout(profiel.name)&&!e.status)console.error(e)}
 }
 if(hervat)el('rijden').click()
 function kaart(open){menu.hidden=!open;keys.clear();if(open)kaartje.open();else document.activeElement?.blur()}
 el('ga').onclick=()=>{plaats(kaartje.index());kaart(false)}
 el('terug').onclick=()=>kaart(false)
 function stap(){
  if(lopen){
   if(Math.hypot(x-cx,z-cz)>4)return
   speler.visible(false);lopen=false;voertuig.openDoor?.(0)
  }else if(Math.abs(auto.speed)<1){
   for(const u of [-1.9,1.9]){
    const X=cx+u*Math.cos(ca),Z=cz-u*Math.sin(ca)
    if(bezet(X,Z))continue
    lopen=true;auto=nieuw();speler.spawn(x=X,z=Z,a=ca);voertuig.openDoor?.(.65);break
   }
  }
 }
 window.addEventListener('keydown',e=>{
  if(!actief||e.repeat)return
  const k=e.code
  if(k==='Escape'){if(!menu.hidden)kaart(false);else location.href='/';return}
  if(e.target===el('zoek')||e.target===el('bestemming'))return
  if(k==='KeyM'){kaart(menu.hidden);return}
  if(!menu.hidden)return
  keys.add(k)
  if(k==='KeyR')plaats(+el('plek').value)
  if(k==='KeyF')stap()
  if(k==='Space'&&lopen)speler.jump()
  if(k==='KeyH')sound.horn()
  if(k==='KeyC'&&lopen)speler.crouch()
  if(k==='KeyV'){if(lopen)speler.change();else zicht=(zicht+1)%3}
  if(k==='Enter'&&online){keys.clear();chat=prompt('Bericht voor nabije spelers (max. 120 tekens)')?.slice(0,120);const fout=chat&&chatFout(chat);if(fout){chat=null;alert(fout)}}
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>keys.clear())
 canvas.onpointermove=e=>{if(lopen&&e.buttons)speler.look(e.movementX*.005,e.movementY*.005)}
 const geenSlip=[0,0,0,0]
 function tekenSpelers(nu,dt){
  for(const r of onderweg.values()){
   const st=r.beweging.sample(nu)
   r.plek[0]=st[0];r.plek[1]=st[1]
   if(r.m){
    const {car}=r.m
    const afstand=Math.hypot(st[4]-car.position.x,st[6]-car.position.z)
    const rol=st[12]===1&&afstand<dt*125+.5?Math.sign(st[3])*afstand:0
    car.position.set(st[4],.018,st[6]);car.rotation.y=st[7]
    r.m.update(rol,st[8],st[11]>.2,geenSlip,0,0,dt)
    r.m.indicate(st[9],nu,st[10])
   }
   if(!r.mens)continue
   if(st[12]===0)r.mens.replay(dt,st[0],st[1],st[2],st[3],st[14],st[15],st[16],st[17])
   else if(r.mens.root.visible)r.mens.visible(false)
  }
 }
 function frame(){
  const verstreken=klok.getDelta()
  if(document.hidden||renderer.getContext().isContextLost())return
  meetBeeld(verstreken,lopen?0:auto.speed)
  const dt=Math.max(.001,Math.min(.06,verstreken))
  tekenSpelers(performance.now(),dt)
  if(el('melding').open){renderer.render(scene,camera);melding.foto();return}
  const gas=down('KeyW','ArrowUp'),rem=down('KeyS','ArrowDown')
  const accel=gas-rem,steer=down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')
  if(lopen){
   ;[x,z,snelheid,a]=speler.simulate(dt,x,z,accel,steer,down('ShiftLeft','ShiftRight')*2,(x,z,u,v)=>bezet(u,v)?[x,z]:[u,v],false,()=>({dist:Infinity}))
   speler.camera(camera,dt,x,z,(x,z)=>bezet(x,z),false)
  }else{
   const oud=auto.speed
   // Houd de afstanden voor botsingscontrole klein, ook na een traag beeld.
   const stappen=Math.ceil(dt/.012),stap=dt/stappen
   for(let i=0;i<stappen;i++){
    auto=drive(auto,{dt:stap,accel,steer,burnout:!!(gas&&rem),handbrake:!!down('Space'),motor:motoren[profiel.edition]})
    const hoek=ca+auto.yawRate*stap
    const X=cx-Math.sin(hoek+auto.slip)*auto.speed*stap,Z=cz-Math.cos(hoek+auto.slip)*auto.speed*stap
    if(raakt(X,Z,hoek)){
     if(Math.abs(oud)>3){voertuig.deuk(0,-2,Math.abs(oud));sound.tok()}
     auto=nieuw()
     break
    }
    cx=X;cz=Z;ca=hoek
   }
   x=cx;z=cz;a=ca;snelheid=auto.speed
   voertuig.update(auto.speed*dt,auto.turn,auto.brakePressure>.2,[0,0,0,0],(auto.speed-oud)/dt,auto.yawRate*auto.speed,dt,auto.lock,auto.slip,auto.yawRate,auto.speed,auto.wheelspin)
   voertuig.indicate(0,performance.now(),nacht)
   const afstand=[7.7,12,-2.62][zicht]
   camera.position.set(x+afstand*Math.sin(a),[3.35,6.8,1.31][zicht],z+afstand*Math.cos(a))
   camera.lookAt(x-5*Math.sin(a),1,z-5*Math.cos(a))
  }
  voertuig.car.position.set(cx,.018,cz);voertuig.car.rotation.y=ca
  const doorslip=lopen?0:auto.wheelspin
  rook(dt,voertuig.car,voertuig.wheels,doorslip)
  sound(Math.abs(auto.speed),false,0,auto.lock,0,false,doorslip)
  const tekst=(lopen?speler.state:Math.round(Math.abs(auto.speed)*3.6)+' km/u')+(doorslip>.2?' · BURN-OUT':'')+' · '+bron+(online?' · '+profiel.name+' · '+(onderweg.size+1)+' online · Enter chat':'')
  if(el('snel').textContent!==tekst)el('snel').textContent=tekst
  koplamp.position.set(cx-2.6*Math.sin(ca),.84,cz-2.6*Math.cos(ca))
  koplamp.target.position.set(cx-15*Math.sin(ca),0,cz-15*Math.cos(ca))
  renderer.render(scene,camera)
  melding.foto()
 }
 let timer,bezig=false,weg=false,poging,storing=false
 let groep=0,laatsteKlap=0,ververs=true,verstuurd
 function pasSchadeToe(r){
  if(!r.m)return
  r.m.herstel()
  for(const deuk of r.schade)r.m.deuk(...deuk)
 }
 // De modellen van vertrokken spelers moeten ook uit het GPU-geheugen.
 function vrij(...delen){
  const middelen=new Set()
  for(const deel of delen){
   deel.removeFromParent()
   deel.traverse(o=>{
    if(o.geometry)middelen.add(o.geometry)
    if(o.skeleton)middelen.add(o.skeleton)
    for(const mat of [o.material].flat())if(mat){
     middelen.add(mat)
     for(const v of Object.values(mat))if(v?.isTexture)middelen.add(v)
    }
   })
  }
  for(const middel of middelen)middel.dispose()
 }
 function verwijder(id,r){
  if(r.m)vrij(r.m.car)
  if(r.mens)vrij(r.mens.root,r.mens.blob)
  onderweg.delete(id);namen.delete(id)
 }
 function vertrek(){
  if(weg)return
  weg=true;clearTimeout(timer)
  if(!online)return
  const body=new Blob([JSON.stringify({key:online.key,overdracht})],{type:'application/json'})
  try{if(navigator.sendBeacon('/leave',body))return}catch{}
  fetch('/leave',{method:'POST',body,keepalive:true}).catch(()=>{})
 }
 function direct(){ververs=true;clearTimeout(timer);uitwisselen()}
 window.addEventListener('naarlobby',vertrek)
 window.addEventListener('pagehide',vertrek)
 window.addEventListener('pageshow',e=>{if(e.persisted){weg=false;direct()}})
 window.addEventListener('online',direct)
 document.addEventListener('visibilitychange',()=>{keys.clear();if(actief)klok.start();direct()})
 function eigenNaam(data){
  if(data.naam)profiel.name=el('speler').value=data.naam
  if(storing){vraag.textContent='';storing=false}
 }
 async function uitwisselen(){
  if(!online||bezig||weg)return
  bezig=true
  let wacht=65
  const begin=performance.now()
  try{
   if(poging&&document.hidden)return
   if(poging){
    online=await aanmelden({...profiel,poging})
    poging=null
    // Na een serverherstart kunnen dezelfde nummers andere spelers zijn.
    for(const [id,r] of onderweg)verwijder(id,r)
    groep=laatsteKlap=0;ververs=true;verstuurd=undefined
    if(weg){await post('leave',{key:online.key});return}
   }
   if(document.hidden){
    eigenNaam(await post('ping',{key:online.key,pauze:true}))
    return
   }
   const pose=lopen?speler.snapshot(voertuig.car,false):[1,0,0,0,0,0,0]
   const state=[x,z,a,snelheid,cx,0,cz,ca,auto.turn,0,+nacht,auto.brakePressure,...pose].map(v=>Math.round(v*1000)/1000)
   const actie=chat?{chat}:undefined;chat=null
   const schade=voertuig.deuken,refresh=ververs
   ververs=false
   const data=await post('move',{key:online.key,state,avatar:speler.id,stamp:performance.now(),
    compact:true,delta:true,packed:true,groep,refresh,events:true,actie,deuken:schade===verstuurd?undefined:schade})
   if(weg)return
   verstuurd=schade
   eigenNaam(data)
   const nu=performance.now()
   if(data.ids){
    const zichtbaar=new Set(data.ids)
    for(const [id,r] of onderweg)if(!zichtbaar.has(id))verwijder(id,r)
   }
   for(const rij of data.updates){
    const [id,stamp,waarden,,av,naam,paint,sport,edition,,deuken=[]]=rij
    const st=unpackMotion(waarden)
    if(id===online.id)continue
    if(volg===id){
     volg=0
     const [px,pz]=st
     let beste=Infinity,punt
     startpunten.forEach(([u,v],i)=>{
      const afstand=Math.hypot(u-px,v-pz)
      if(afstand>=5&&afstand<beste){beste=afstand;punt=i}
     })
     if(punt!==undefined)plaats(punt)
     history.replaceState(null,'',location.pathname+location.search)
    }
    let r=onderweg.get(id)
    if(!r){
     if(!naam)throw Error('Spelersprofiel ontbreekt')
     r={beweging:new Playback(),plek:[st[0],st[1]],schade:[]}
     onderweg.set(id,r)
    }
    if(naam){
     namen.set(id,naam)
     r.profiel={paint,sport,edition,remote:true}
     r.avatar=av
     if(JSON.stringify(deuken)!==JSON.stringify(r.schade)){
      r.schade=deuken
      pasSchadeToe(r)
     }
    }
    r.beweging.push(stamp,st,nu)
    if(st[12]===0)r.loper=true
   }
   if(onderweg.size+1!==data.count)throw Error('Spelerslijst onvolledig')
   groep=data.groep??groep
   // Een stilstaande speler krijgt geen herhaalde positie. Probeer een
   // onderbroken modeldownload ook zonder nieuwe beweging opnieuw.
   for(const [id,r] of onderweg){
    if(!r.m&&!r.autoLaadt&&!(r.autoWacht>nu)){
     r.autoLaadt=true
     spelersauto(scene,r.profiel,true).then(m=>{
      if(onderweg.get(id)!==r)return vrij(m.car)
      r.m=m
      pasSchadeToe(r)
      const st=r.beweging.current
      m.car.position.set(st[4],.018,st[6]);m.car.rotation.y=st[7];scene.add(m.car)
     }).catch(()=>{r.autoLaadt=false;r.autoWacht=performance.now()+5000})
    }
    if(r.loper&&!r.laadt&&!(r.wacht>nu)){
     r.laadt=true
     makePlayer(scene,()=>0,()=>{},r.avatar,false,'mid').then(m=>{
      if(onderweg.get(id)!==r)return vrij(m.root,m.blob)
      r.mens=m;m.visible(false)
     }).catch(()=>{r.laadt=false;r.wacht=performance.now()+5000})
    }
   }
   if(!menu.hidden)kaartje.teken()
   // Hetzelfde botsingsbericht blijft 350 ms beschikbaar bij pakketverlies.
   if(data.hit&&data.hit.id>laatsteKlap){
    laatsteKlap=data.hit.id
    if(!lopen)auto.speed*=.3
   }
   wacht=Math.max(5,50-(performance.now()-begin))
   for(const m of data.samen.post||[])if(m.tekst){vraag.textContent=(namen.get(m.id)||'Jij')+' · '+m.tekst;clearTimeout(stuk);stuk=setTimeout(()=>vraag.textContent='',4500)}
  }catch(e){
   if(weg)return
   ververs=true
   clearTimeout(stuk)
   if(e.status===410){
    online=null
    location.replace('/spel.html?modus=multi&verwijderd=1')
    return
   }
   if(e.status===401){
    poging??=uniek()
    wacht=300
   }else if(e.status>=400&&e.status<500&&![408,425,429].includes(e.status)){
    vraag.textContent=e.message+' · Druk Esc om terug te keren'
    vertrek();online=null
    return
   }else wacht=1800
   if(!storing)netwerkfout('Verbinding',e)
   storing=true;vraag.textContent='Verbinding herstellen…'
  }finally{
   bezig=false
   if(online&&!weg)timer=setTimeout(uitwisselen,document.hidden?15000:wacht)
  }
 }
}
