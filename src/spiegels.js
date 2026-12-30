import * as T from 'three'

// Glasvlakken van het lokale Taycan-model. Volg de drie gemeten vlakken
// in modelruimte zodat de randen en hoeken samenvallen met de behuizing.
export function achterzicht(car,body,door,media){
 const target=new T.WebGLRenderTarget(800,384,{type:T.UnsignedByteType})
 const achter=new T.PerspectiveCamera(54,800/384,.09,205)
 const spiegels=[]
 for(const [groep,naam,kant] of [[body,'interior',0],[door,'paint',-1],[body,'paint',1]]){
  const pos=[],uv=[]
  for(const mesh of groep.children){
   if(!mesh.name.includes('_'+naam))continue
   const g=mesh.geometry,a=g.attributes.position
   for(let i=0;i<(g.index?.count??a.count);i+=3){
    const t=[i,i+1,i+2].map(j=>new T.Vector3().fromBufferAttribute(a,g.index?g.index.getX(j):j))
    const juist=t.every(({x,y,z})=>kant?
     x*kant>.916&&y>.919&&y<1.047&&Math.abs(z-(.43925*x*kant+.00255*y-.9269))<.0017:
     Math.abs(x)<.106&&y>1.177&&y<1.232&&Math.abs(z-(.103374*x+.049073*y-.510248))<.00012)
    if(!juist)continue
    for(const {x,y,z} of t){
     pos.push(x,y,z+.0017)
     // Eén perspectiefbeeld, drie verschillende uitsneden. De omkering
     // links/rechts zit al in de UV-transformatie van de gedeelde textuur.
     if(kant)uv.push(.5+.269*kant+(x-.991*kant)*1.76,.569+(y-.981)*3.78)
     else uv.push(.5+x*1.94,.627+(y-1.205)*4.04)
    }
   }
  }
  if(!pos.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const spiegel=new T.Mesh(g,new T.MeshBasicMaterial({map:target.texture,side:T.DoubleSide,color:0xe4ecf1}))
  if(kant===-1)spiegel.position.copy(door.position).negate()
  spiegel.visible=false;groep.add(spiegel);spiegels.push(spiegel)
 }
 target.texture.repeat.x=-1;target.texture.offset.x=1
 const scherm=body.children.find(m=>m.name.includes('_screen'))
 // Het brede paneel beslaat twee schermen. Alleen op het linker scherm
 // vervangt het achteruitbeeld de kaart. Behoud de verhouding van de camera.
 const cameraScherm=new T.MeshBasicMaterial({map:media.map,side:T.DoubleSide})
 cameraScherm.onBeforeCompile=s=>{
  s.uniforms.achterbeeld={value:target.texture}
  s.fragmentShader='uniform sampler2D achterbeeld;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(vMapUv.x<.49){
    vec2 p=vec2(1.-vMapUv.x/.49,.707*vMapUv.y+.077);
    diffuseColor=texture2D(achterbeeld,p);
   }
  `)
 }
 let laatste=-1e6,kaartTijd=-1e6,zichtbaar=false
 function kaart(straten,straat){
  const c=media.ctx,{x,z}=car.position
  c.fillStyle='#06121b';c.fillRect(0,0,1024,256)
  c.save()
  c.beginPath();c.rect(0,0,502,256);c.clip()
  c.fillStyle='#122434';c.fillRect(0,0,502,256)
  c.translate(251,159);c.scale(.69,1);c.rotate(car.rotation.y);c.scale(2.84,2.84)
  c.lineCap=c.lineJoin='round'
  for(const [naam,punten] of straten){
   const hier=naam===straat
   c.beginPath()
   for(let i=0;i<punten.length;i++){
    const [u,v]=punten[i]
    if(!i)c.moveTo(u-x,v-z);else c.lineTo(u-x,v-z)
   }
   c.strokeStyle=hier?'#53bcdf':'#517088';c.lineWidth=hier?6:3;c.stroke()
  }
  c.restore()
  c.fillStyle='#c8f76d';c.beginPath()
  c.moveTo(251,126);c.lineTo(266,175);c.lineTo(251,166);c.lineTo(236,175);c.fill()
  c.fillStyle='#9fcef0';c.font='bold 30px Arial';c.fillText('LANGENBOOM',534,62)
  c.fillStyle='#ffffff';c.font='bold 51px Arial';c.fillText(straat,534,148,435)
  c.font='27px Arial';c.fillStyle='#9cb6c5';c.fillText('NAVIGATIE     /     POSITIE',534,215)
  media.map.needsUpdate=true
 }
 return function update(renderer,scene,nu,actief,achteruit,straten,straat){
  if(actief!==zichtbaar){
   zichtbaar=actief
   for(const m of spiegels)m.visible=actief
   laatste=kaartTijd=-1e6
  }
  if(scherm)scherm.material=actief&&achteruit?cameraScherm:media.mat
  if(!actief)return
  if(nu-kaartTijd>190){kaart(straten,straat);kaartTijd=nu}
  const snel=scene.userData.mobielSnel
  if(nu-laatste<(snel&&!achteruit?95:55))return
  if(target.width!==(snel?500:800)){
   target.setSize(snel?500:800,snel?240:384)
   achter.far=snel?125:205
   achter.updateProjectionMatrix()
  }
  laatste=nu
  achter.position.set(0,1.27,1.9).applyQuaternion(car.quaternion).add(car.position)
  achter.rotation.set(-.143,Math.PI,0,'YXZ')
  achter.quaternion.premultiply(car.quaternion)
  const oud=renderer.getRenderTarget(),schaduw=renderer.shadowMap.autoUpdate
  renderer.shadowMap.autoUpdate=false
  car.visible=false
  try{
   renderer.setRenderTarget(target);renderer.render(scene,achter)
  }finally{
   renderer.setRenderTarget(oud);renderer.shadowMap.autoUpdate=schaduw;car.visible=true
  }
 }
}
