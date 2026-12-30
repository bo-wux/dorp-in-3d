// Begin en speelduur in seconden binnen de mono-opname van tools/botsgeluid.py.
const tik=[0,.6],deuk=[.6,.6],blik=[1.2,1],front=[2.2,2],schuif=[4.2,1.3],gruis=[5.5,1.1]
const paal=[6.6,1],mast=[7.6,1.3],knak=[8.9,.9],stam=[9.8,1.4]
const fractie=x=>Math.min(1,Math.max(0,x))

// De impuls bepaalt de massa van de klap. Een snelle veeg met weinig
// snelheidsverlies langs de normaal geeft vooral schurend plaatwerk.
export function botsmix(power,{normaal=power*2.5,langs=0,materiaal}={}){
 if(materiaal==='zacht'||materiaal==='mens'||materiaal==='fiets'){
  if(power<.18)return
  const fiets=materiaal==='fiets'
  return {stuk:fiets?mast:tik,sterkte:fractie(power/6),schuren:0,glas:0}
 }
 const kracht=Math.min(power*1.6,power*.74+normaal*.104)
 const schuren=fractie((langs-2.4)/9)*fractie(langs/(normaal+1))*fractie(power/.38)
 if(kracht<.23&&schuren<.13)return
 const stuk=kracht<.95?tik:kracht<2.1?deuk:materiaal==='metaal'?paal:
  materiaal==='hout'||kracht<5.4?blik:front
 const sterkte=fractie((kracht-.17)/8.8)
 return {stuk,sterkte,schuren,glas:materiaal?0:fractie((kracht-6.1)/5.5)*(1-schuren)}
}

export function botsgeluid(ctx,master,bank){
 let laatste=-10,vorige=0,schurenTot=-10
 function speel([start,duur],volume,tempo,richting,binnen,vertraging=0,lengte=duur){
  const nu=ctx.currentTime
  const bron=ctx.createBufferSource(),gain=ctx.createGain(),t=nu+vertraging
  bron.buffer=bank
  bron.playbackRate.value=tempo
  bron.connect(gain)
  const eind=t+lengte/tempo
  gain.gain.setValueAtTime(volume,t)
  gain.gain.setValueAtTime(volume,eind-.045)
  gain.gain.linearRampToValueAtTime(0,eind)
  let uit=gain
  if(binnen){
   const laag=ctx.createBiquadFilter()
   laag.type='lowpass';laag.frequency.value=3100;laag.Q.value=.47
   uit.connect(laag);uit=laag
  }
  if(ctx.createStereoPanner){
   const stereo=ctx.createStereoPanner()
   stereo.pan.value=richting
   uit.connect(stereo);uit=stereo
  }
  uit.connect(master)
  bron.start(t,start,lengte)
 }
 function klap(power,kant,meting,binnen){
  const mix=botsmix(power,meting)
  if(!mix)return
  const nu=ctx.currentTime
  const {stuk,sterkte:k,schuren,glas}=mix
  const pan=Math.max(-.69,Math.min(.69,kant*.54))
  const variatie=1+(Math.random()-.5)*.105
  // Eén klap per contact. Lang schuren mag doorlopen zonder nieuwe klappen.
  const nieuw=nu-laatste>.215||power>vorige*1.9+.6
  laatste=nu
  if(nieuw){
   vorige=power
   const materiaal=meting?.materiaal
   const zacht=materiaal==='mens'||materiaal==='zacht'
   const niveau=(.12+1.03*Math.sqrt(k))*(1-.72*schuren)
   if(k>.005){
    if(zacht)speel(stuk,.37*niveau,.82*variatie,pan,true)
    else if(materiaal==='fiets')speel(stuk,.54*niveau,1.12*variatie,pan,binnen)
    else{
     speel(stuk,niveau,variatie*(1.04-.14*k),pan*.8,binnen)
     if(materiaal==='hout'&&k>.08)speel(knak,niveau*(meting.breekt?.86:.34),variatie,pan,binnen,.023)
     if(stuk===paal&&k>.24)speel(blik,.56*niveau,.92/variatie,pan*.7,binnen,.014)
     if(glas>0)speel(gruis,glas*.26,1.06/variatie,pan*.57,binnen,.21+Math.random()*.11)
    }
   }
  }
  if(schuren>.08&&nu>=schurenTot){
   const lengte=.18+.69*schuren,tempo=.94*variatie
   speel(schuif,.12+.53*schuren,tempo,pan,binnen,.009,lengte)
   schurenTot=nu+lengte/tempo
  }
 }
 // Het omgevallen voorwerp raakt de grond later dan de auto.
 klap.val=(materiaal,volume)=>speel(materiaal==='metaal'?mast:stam,volume,.92+.12*Math.random(),0,false)
 return klap
}
