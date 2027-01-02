// Automatisch begint scherp. Verander de schaal pas na aanhoudend lage of hoge fps.
export function beeld(renderer,camera,keuze){
 const canvas=renderer.domElement
 let schaal=1,tijd=0,frames=0,keren=0
 try{keuze.value=localStorage.getItem('dorp-beeld')||'auto'}catch{}
 if(!keuze.value)keuze.value='auto'
 function resize(){
  const max=Math.min(devicePixelRatio,2)
  const basis=({hoog:max,ultra:Math.max(1.5,Math.min(devicePixelRatio,2.5)),licht:1,laag:.72})[keuze.value]??max*schaal
  const grens=canvas.dataset.herstel==='2'?.65:canvas.dataset.herstel?1:Infinity
  const pixels=canvas.dataset.herstel==='2'?800000:canvas.dataset.herstel?1800000:keuze.value==='ultra'?16000000:9000000
  const ratio=Math.min(basis,grens,Math.sqrt(pixels/Math.max(1,innerWidth*innerHeight)))
  renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  canvas.style.width='100vw';canvas.style.height='100vh'
  camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()
  tijd=frames=0
 }
 keuze.onchange=()=>{
  try{localStorage.setItem('dorp-beeld',keuze.value)}catch{}
  schaal=1;keren=0;resize()
 }
 window.addEventListener('resize',resize)
 canvas.addEventListener('webglcontextrestored',resize)
 resize()
 return (dt,snelheid=0)=>{
  if(keuze.value!=='auto'||document.hidden||dt>.25){tijd=frames=0;return}
  tijd+=dt;frames++
  if(tijd<4)return
  const fps=frames/tijd,oud=schaal
  tijd=frames=0
  if(fps<30){
   if(schaal===1)keren++
   schaal=Math.max(.65,schaal-.15)
  }
  // Stel het opschalen van de tekenbuffer uit tot onder 90 km/u.
  // Na de eerste terugval, vaak door het laden, herstelt het beeld sneller.
  else if(fps>52&&Math.abs(snelheid)<25)schaal=Math.min(1,schaal+(keren<2?.2:.1))
  if(oud!==schaal)resize()
 }
}
