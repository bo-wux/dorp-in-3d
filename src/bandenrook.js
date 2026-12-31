import * as T from 'three'

// Eén wolk per achterband, in wereldruimte zodat de rook achterblijft.
export function bandenrook(scene){
 const aantal=36
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const data=new T.InstancedBufferAttribute(new Float32Array(aantal*4),4)
 data.setUsage(T.DynamicDrawUsage)
 g.setAttribute('wolk',data)
 g.instanceCount=aantal
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 wolk;
   varying vec2 plek;
   varying float dekking;
   void main(){
    plek=uv*2.-1.;
    dekking=wolk.w;
    vec4 punt=viewMatrix*vec4(wolk.xyz,1.);
    punt.xy+=position.xy*(.48+1.65*(1.-dekking));
    gl_Position=projectionMatrix*punt;
   }`,
  fragmentShader:`
   varying vec2 plek;
   varying float dekking;
   void main(){
    float rand=max(0.,1.-dot(plek,plek));
    gl_FragColor=vec4(.76,.79,.82,.22*rand*rand*dekking);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,m)
 mesh.visible=mesh.frustumCulled=false
 scene.add(mesh)
 const bron=new T.Vector3(),wind=new Float32Array(aantal*2)
 let index=0,tijd=0
 return (dt,auto,wielen,spin)=>{
  if(spin<.12&&!mesh.visible)return
  let actief=false
  for(let i=0;i<aantal;i++){
   const a=data.getW(i)
   if(a<=0)continue
   data.setXYZW(i,data.getX(i)+wind[2*i]*dt,data.getY(i)+dt*.85,
    data.getZ(i)+wind[2*i+1]*dt,Math.max(0,a-dt*.86))
   actief=true
  }
  tijd=spin>.12?tijd+dt*spin:0
  if(tijd>=.065){
   tijd%=.065
   for(const i of [1,3]){
    const band=wielen[i]
    bron.set(band.x,.13,band.z+.18).applyQuaternion(auto.quaternion).add(auto.position)
    data.setXYZW(index,bron.x,bron.y,bron.z,1)
    wind[index*2]=(Math.random()-.5)*1.25
    wind[index*2+1]=(Math.random()-.5)*1.25
    index=(index+1)%aantal
   }
   actief=true
  }
  mesh.visible=actief
  data.needsUpdate=true
 }
}