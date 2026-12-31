
import {botsgeluid} from './botsgeluid.js'
// Locally synthesised tyre, airflow and electric drive noise. Audio starts on user input.
export function soundscape(){
 let ctx,master,motor,hum,wind,road,filter,skid,ruis,bui,muted=false
 let botsAuto,noise
 // Haal alle varianten tegelijk op. Decoderen kan zodra er een audiocontext is.
 const bestand=fetch('botsing-v2.wav').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
 function setup(){
  if(ctx||!window.AudioContext)return
  ctx=new AudioContext()
  master=ctx.createGain();master.gain.value=muted?0:.46;master.connect(ctx.destination)
  update.stem={ctx,master}
  bestand.then(async data=>{
   if(data)botsAuto=botsgeluid(ctx,master,await ctx.decodeAudioData(data))
  }).catch(()=>{}) // Ook met een ontbrekend geluidsbestand blijft het spel werken.
  function bus(){
   const gain=ctx.createGain();gain.gain.value=0;gain.connect(master);return gain
  }
  motor=ctx.createOscillator();hum=bus();motor.connect(hum);motor.start()
  noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  let src=ctx.createBufferSource();src.buffer=noise;src.loop=true
  wind=bus();road=bus()
  let low=ctx.createBiquadFilter();low.frequency.value=355
  src.connect(low);low.connect(wind)
  filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=.72
  const scrub=ctx.createBiquadFilter();scrub.type='bandpass';scrub.frequency.value=1460;scrub.Q.value=5
  skid=bus();src.connect(scrub);scrub.connect(skid)
  src.connect(filter);filter.connect(road);src.start()
  ruis=ctx.createBiquadFilter();ruis.type='lowpass';ruis.frequency.value=3500
  bui=bus();src.connect(ruis);ruis.connect(bui)
  
 }
 // Een telefoon kan tijdens een oproep of tabwissel audio weigeren.
 // Probeer bij de volgende aanraking opnieuw, ook na een iOS-onderbreking.
 async function audioPauze(pauze){
  if(!ctx||ctx.state==='closed')return
  try{
   if(pauze)await ctx.suspend()
   else if(ctx.state!=='running')await ctx.resume()
  }catch(e){console.warn('Geluid tijdelijk onderbroken',e)}
 }
 function unlock(){
  if(document.hidden)return
  try{setup()}catch(e){
   console.warn('Geluid kon niet starten',e)
   ctx?.close().catch(()=>{})
   ctx=null;update.stem=null
   return
  }
  if(ctx&&ctx.state!=='running')audioPauze(false)
 }
 update.luister=unlock
 document.addEventListener('keydown',unlock)
 document.addEventListener('pointerdown',unlock)
 document.addEventListener('visibilitychange',()=>audioPauze(document.hidden))
 const toggle=document.getElementById('sound')
 toggle.onclick=()=>{
  muted=!muted
  toggle.textContent=muted?'Geluid aan':'Geluid uit'
  if(ctx)master.gain.setTargetAtTime(muted?0:.46,ctx.currentTime,.04)
 }
 function update(v,gravel,wet,slide=0,regen=0,binnen=false,wheelspin=0){
  if(!ctx)return
  let t=ctx.currentTime
  bui.gain.setTargetAtTime(regen*(binnen?.072:.102)*(.91+.074*Math.sin(.82*t)+.06*Math.sin(1.63*t)),t,.34)
  ruis.frequency.setTargetAtTime(binnen?1180:3700+360*Math.sin(t*.96),t,.18)
  skid.gain.setTargetAtTime(Math.max(Math.min(.64,v*.047)*slide,.46*wheelspin)*(gravel?.4:1),t,.064)
  motor.frequency.setTargetAtTime(82+Math.max(v,22*wheelspin)*11,t,.05)
  hum.gain.setTargetAtTime(Math.min(.037,(v+22*wheelspin)*.003),t,.08)
  wind.gain.setTargetAtTime(.041+.013*Math.sin(t*.51)+Math.min(.46,v*.013),t,.25)
  filter.frequency.setTargetAtTime((gravel?950:420)+v*14+wet*680,t,.12)
  const modulation=gravel?.86+.19*Math.sin(t*37)+.15*Math.sin(t*26):1
  road.gain.setTargetAtTime(Math.min(.49,v*(gravel?.029:.011)+wet*v*.009)*modulation,t,gravel?.042:.15)
 }
 update.step=(gravel,power)=>{
  if(!ctx||ctx.state!=='running')return
  const t=ctx.currentTime,buf=ctx.createBuffer(1,Math.floor(.17*ctx.sampleRate),ctx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),env=ctx.createGain()
  eq.frequency.value=(gravel?2050:490)*(.91+Math.random()*.18)
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(.71*power,t+.012)
  env.gain.exponentialRampToValueAtTime(.0001,t+.16)
  src.buffer=buf;src.connect(eq);eq.connect(env);env.connect(master);src.start()
 }
 // Short, quiet phrases between the trees. Pitch, rhythm and stereo
 // position vary together so the call stays in one place within a phrase.
 update.birds=(level,side=0,toon=.5)=>{
  if(!ctx||ctx.state!=='running'||!ctx.createStereoPanner)return
  const base=2160+Math.abs(toon)*1230
  const notes=Math.abs(toon)<.34?[1,.86,1.14,1.09]:Math.abs(toon)<.68?[.86,1,.86]:[1.13,1.09,.92,.82,1]
  for(const [i,pitch] of notes.entries()){
   const t=ctx.currentTime+i*.142+(i===0?0:.028),f=base*pitch
   const o=ctx.createOscillator(),env=ctx.createGain(),pan=ctx.createStereoPanner()
   pan.pan.value=side
   o.frequency.setValueAtTime(f*.81,t)
   o.frequency.exponentialRampToValueAtTime(f*1.14,t+.043)
   o.frequency.exponentialRampToValueAtTime(f*(i%2?.74:1.04),t+.108)
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.016*level,t+.016)
   env.gain.exponentialRampToValueAtTime(.00001,t+.114)
   o.connect(env);env.connect(pan);pan.connect(master);o.start(t);o.stop(t+.12)
  }
 }
 // Een kort ritme met meerdere pulsen per streek, afgewisseld met stilte.
 update.krekels=(niveau,kant,toon)=>{
  if(!ctx||ctx.state!=='running'||!ctx.createStereoPanner)return
  const t=ctx.currentTime,pan=ctx.createStereoPanner()
  pan.pan.value=kant;pan.connect(master)
  const o=ctx.createOscillator(),env=ctx.createGain(),f=3690+Math.abs(toon)*824
  env.gain.value=0
  for(let i=0;i<5;i++){
   for(let j=0;j<4;j++){
    const k=t+.02+i*(.292+.035*toon)+j*.023
    o.frequency.setValueAtTime(f*(1+.012*j),k)
    o.frequency.linearRampToValueAtTime(f*.983,k+.018)
    env.gain.setValueAtTime(0,k)
    env.gain.linearRampToValueAtTime(.0067*niveau*(.72+.28*Math.sin(i)),k+.006)
    env.gain.linearRampToValueAtTime(0,k+.019)
   }
  }
  o.connect(env);env.connect(pan);o.start(t);o.stop(t+1.5)
 }
 function burst(freq,end,duration,level,type){
  if(!ctx||ctx.state!=='running')return
  const t=ctx.currentTime,o=ctx.createOscillator(),env=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,t+.008)
  if(freq===end)env.gain.setValueAtTime(level,t+duration-.04)
  env.gain.exponentialRampToValueAtTime(.00001,t+duration)
  o.connect(env);env.connect(master);o.start();o.stop(t+duration+.01)
 }
 update.horn=(volume=1)=>{for(const hz of [398,502])burst(hz,hz,.27,.078*volume,'sawtooth')}
 update.lakKlaar=wrap=>{
  if(muted)return
  unlock()
  if(!ctx)return
  // Een korte veeg bij folie of een spuitstoot bij lak, gevolgd door dezelfde ping.
  const t=ctx.currentTime,src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),env=ctx.createGain()
  src.buffer=noise
  eq.type='bandpass';eq.Q.value=wrap?1.4:.75
  eq.frequency.setValueAtTime(wrap?620:3200,t)
  eq.frequency.exponentialRampToValueAtTime(wrap?2350:5400,t+.17)
  env.gain.setValueAtTime(0,t)
  env.gain.linearRampToValueAtTime(wrap?.36:.19,t+.035)
  env.gain.linearRampToValueAtTime(0,t+.19)
  src.connect(eq);eq.connect(env);env.connect(master);src.start(t);src.stop(t+.2)
  const start=t+.145
  for(const [hz,volume] of [[1080,.15],[2170,.04]]){
   const o=ctx.createOscillator(),gain=ctx.createGain()
   o.frequency.value=hz
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(volume,start+.006)
   gain.gain.exponentialRampToValueAtTime(.0001,start+.36)
   o.connect(gain);gain.connect(master);o.start(start);o.stop(start+.37)
  }
 }
 update.tok=()=>{
  burst(920,390,.15,.17,'triangle')
  burst(1460,710,.09,.055,'sine')
 }
 update.feest=(soort,k)=>{
  if(k<.01)return
  if(soort==='water'){
   burst(534,103,.084,.24*k,'sine');update.step(true,.95*k)
   burst(206,530,.165,.075*k,'triangle')
  }else if(soort==='lont')burst(610,1880,.82,.055*k,'sine')
  else{
   burst(soort==='confetti'?306:122,40,soort==='confetti'?.16:.53,.64*k,'triangle')
   update.step(true,k*1.15)
  }
 }
 // Een korte gedempte tik als het laden of decoderen nog niet klaar is.
 let volgendeTik=0
 function noodgeluid(k){
  if(ctx.currentTime<volgendeTik||k<.04)return
  volgendeTik=ctx.currentTime+.22
  update.step(false,Math.min(.8,k))
 }
 update.auto=(power,kant,meting,binnen)=>{
  if(!ctx||ctx.state!=='running'||muted)return
  if(botsAuto)botsAuto(power,kant,meting,binnen)
  else noodgeluid(power/12)
 }
 update.klap=(materiaal,k)=>{
  if(!ctx||ctx.state!=='running'||muted||k<=.01)return
  if(botsAuto)botsAuto.val(materiaal,k)
  else noodgeluid(k)
 }
 update.latch=close=>{
  if(!ctx||ctx.state!=='running')return
  const t=ctx.currentTime
  for(const [delay,hz,level] of close?[[0,164,.66],[.028,79,.46],[.048,680,.1]]:[[0,562,.12],[.056,219,.26]]){
   const env=ctx.createGain(),o=ctx.createOscillator(),start=t+delay
   o.type='triangle';o.frequency.setValueAtTime(hz,start)
   o.frequency.exponentialRampToValueAtTime(.42*hz,start+.11)
   env.gain.setValueAtTime(level,start);env.gain.exponentialRampToValueAtTime(.0001,start+.16)
   o.connect(env);env.connect(master);o.start(start);o.stop(start+.17)
  }
 }
 return update
}
