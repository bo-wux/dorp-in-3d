import * as T from 'three'

// Read the same BGT and courtyard rasters as the terrain shader once at load.
// 0 = soft ground, 1 = loose material, 2 = paved.
export function streetTypes(roads,green,x0=-400,z0=0,breedte=2400){
 const c=document.createElement('canvas'),n=c.width=roads.width
 c.height=128
 const ctx=c.getContext('2d',{willReadFrequently:true}),out=new Uint8Array(n*roads.height)
 for(let y=0;y<roads.height;y+=128){
  ctx.drawImage(roads,0,y,n,128,0,0,n,128)
  const p=ctx.getImageData(0,0,n,128).data
  ctx.drawImage(green,0,y,n,128,0,0,n,128)
  const g=ctx.getImageData(0,0,n,128).data
  for(let i=0,k=y*n;i<p.length;i+=4,k++)out[k]=p[i+1]>125?1:p[i]+p[i+2]>120||g[i+1]>49?2:0
 }
 return (x,z)=>out[Math.floor((z-z0)*n/breedte)*n+Math.floor((x-x0)*n/breedte)]||0
}
export function surfaceAt(roads,plots,index){
 function labels(image,yard){
  const c=document.createElement('canvas'),n=c.width=image.width
  const out=new Uint8Array(n*image.height)
  c.height=128
  const ctx=c.getContext('2d',{willReadFrequently:true})
  for(let y=0;y<image.height;y+=128){
   const h=Math.min(128,image.height-y)
   ctx.drawImage(image,0,y,n,h,0,0,n,h)
   const p=ctx.getImageData(0,0,n,h).data
   for(let j=0,i=y*n;j<p.length;j+=4,i++){
    const r=p[j],g=p[j+1],b=p[j+2]
    out[i]=yard?(r>124?2:b>124?1:0):r+g+b<123?0:r>=Math.max(g,b)?2:1
   }
  }
  return out
 }
 const lanes=labels(roads,false),gardens=labels(plots,true)
 const n=roads.width,schaal=n/1600,breedte=plots.width,vak=breedte/8,rand=breedte/2048
 return (x,z)=>{
  if(x> -150&&x< -100&&z> -91&&z< -26){
   const segment=(a,b,u,v)=>{
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
    return Math.hypot(x-a-u*t,z-b-v*t)
   }
   if((z>=-81.6&&Math.abs(Math.hypot((x+118.5)*1.05,z+79)-6.5)<1.96)||segment(-126.94,-70.72,5.94,-2.28)<.74)return 1
   if(segment(-142.59,-40.54,7.3,3.8)<.93)return 2
  }
  if(x>131.8&&x<134.1&&z>181.6&&z<194){
   const t=Math.max(0,Math.min(1,((x-132.66)*.55-(z-193.06)*10.65)/113.725))
   if(Math.hypot(x-132.66-.55*t,z-193.06+10.65*t)<.79)return 2
  }
  const u=x-112.6,v=z-162.1
  if(Math.abs(.857*u-.515*v)<7.67&&Math.abs(.515*u+.857*v)<4.96)return 1
  x+=800;z+=800
  if(x<0||x>=1600||z<0||z>=1600)return 0
  const lane=lanes[Math.floor(z*schaal)*n+Math.floor(x*schaal)]
  if(lane===2)return lane
  const cell=index[Math.floor(z/100)*16+Math.floor(x/100)]-1
  if(cell<0)return lane
  const i=(cell%8)*vak+rand+Math.floor(x%100*((vak-2*rand)/100))
  const j=Math.floor(cell/8)*vak+rand+Math.floor(z%100*((vak-2*rand)/100))
  return gardens[j*breedte+i]||lane
 }
}

// Volgorde linksvoor, linksachter, rechtsvoor, rechtsachter. Meet het
// loopvlak aan de onderste 15 mm van de band, zonder de bolle zijwanden.
export function meetBanden(g){
 const {position:p,onderdeel:part}=g.attributes
 const {x:voor,y:achter}=g.userData.assen
 const maten=Array.from({length:4},()=>({laag:Infinity,min:Infinity,max:-Infinity}))
 for(let i=0;i<p.count;i++){
  const as=part.getY(i)
  if(!as)continue
  const m=maten[(p.getX(i)>0?2:0)+as-1]
  m.laag=Math.min(m.laag,p.getY(i))
 }
 for(let i=0;i<p.count;i++){
  const as=part.getY(i)
  if(!as)continue
  const x=p.getX(i),m=maten[(x>0?2:0)+as-1]
  if(p.getY(i)>m.laag+.015)continue
  m.min=Math.min(m.min,x);m.max=Math.max(m.max,x)
 }
 return maten.map(({min,max},i)=>({
  x:(min+max)/2,z:i%2?achter:voor,width:max-min,angle:i%2?()=>0:steer=>steer
 }))
}

export function contacts(surface,x,z,yaw,wheels){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return wheels.map(({x:u,z:v,width,angle})=>{
  const X=x+u*c+v*s,Z=z-u*s+v*c
  return {x:X,z:Z,width,angle,ground:surface(X,Z)}
 })
}

// Bounded ring of ribbons. Short segments follow slopes and the steering arc.
// Each end reuses the previous cross section, so the tread stays continuous.
export function tyreMarks(scene,height){
 const limit=12000
 const geo=new T.BufferGeometry()
 const attribute=(name,n)=>{
  const a=new T.BufferAttribute(new Float32Array(limit*6*n),n).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a)
  return a
 }
 const positions=attribute('position',3),coord=attribute('uv',2),tones=attribute('tone',3)
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 tone;
   varying vec3 ink;
   varying vec2 v;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    ink=tone;v=uv;
    ink.z*=1.-smoothstep(42.,105.,-p.z);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 ink;
   varying vec2 v;
   void main(){
    float x=abs(v.x);
    float noise=fract(sin(dot(floor(v*vec2(9.,23.)),vec2(11.9,14.4)))*4153.);
    float edge=1.-smoothstep(.76,1.,x+noise*.095);
    float rib=smoothstep(.15,.26,abs(fract(x*2.9+.2)-.5));
    float lug=smoothstep(.06,.22,fract(v.y*7.9+x*.49));
    vec3 col=mix(vec3(.053,.038,.018),vec3(.014,.013,.012),ink.x);
    col=mix(col,vec3(.081,.078,.023),ink.y);
    gl_FragColor=vec4(col,edge*(.47+.15*noise+.38*lug*rib)*ink.z);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh)
 geo.setDrawRange(0,0)
 let cursor=0,count=0
 const prev=[]
 function update(points,yaw,steer,speed,lock,slip,brake,wet){
  const start=cursor
  for(let i=0;i<4;i++){
   const {x,z,ground}=points[i],rear=i%2===1
   const skid=Math.min(1,Math.abs(slip)*1.6+(rear?lock:0)+Math.max(0,brake-.88)*2)
   const strength=ground===0?.62+.22*wet:ground===1?.26+.22*skid:skid>.27?.82*skid:0
   if(!strength||Math.abs(speed)<.32){prev[i]=null;continue}
   let last=prev[i]
   const d=last?Math.hypot(x-last.x,z-last.z):0
   if(last&&d<.145)continue
   const angle=yaw+points[i].angle(steer),w=points[i].width*.5
   const next={x,z,u:w*Math.cos(angle),v:-w*Math.sin(angle),dist:(last?.dist||0)+d}
   prev[i]=next
   if(!last||d>Math.max(1.5,Math.abs(speed)*.12))continue
   let j=cursor*6
   function point(p,sign){
    const X=p.x+sign*p.u,Z=p.z+sign*p.v
    positions.setXYZ(j,X,height(X,Z)+.012,Z)
    coord.setXY(j,sign,p.dist)
    tones.setXYZ(j++,Number(ground===2),ground===0?.47*(1-wet):0,strength)
   }
   point(last,-1);point(last,1);point(next,1)
   point(last,-1);point(next,1);point(next,-1)
   cursor=(cursor+1)%limit;count=Math.min(limit,count+1)
  }
  if(cursor===start)return
  geo.setDrawRange(0,count*6)
  for(const a of [positions,coord,tones]){
   const n=a.itemSize*6
   a.addUpdateRange(start*n,((cursor<start?limit:cursor)-start)*n)
   if(cursor<start&&cursor)a.addUpdateRange(0,cursor*n)
   a.needsUpdate=true
  }
 }
 return {update,breakPath:()=>{prev.length=0},get count(){return count}}
}
