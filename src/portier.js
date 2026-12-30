import * as T from 'three'

// Omtrek in het zijaanzicht [z,y], van dorpel via B-stijl naar voorruit.
// De zijwand helt boven de raamlijn naar binnen.
const vormen={
 veyron:[.96,[[-.82,.22],[.55,.22],[.48,1.15],[-.17,1.15],[-.86,.75]]],
 gemera:[.97,[[-.95,.26],[.94,.26],[.86,1.26],[-.28,1.25],[-.97,.78]]],
 amg:[.97,[[-.55,.23],[.76,.23],[.73,1.25],[.03,1.24],[-.63,.8]]],
 nsx:[.88,[[-.84,.22],[.51,.22],[.53,1.13],[-.27,1.13],[-.87,.74]]],
 turbo:[.87,[[-.82,.21],[.42,.21],[.47,1.25],[-.21,1.22],[-.82,.82]]],
 gtr:[.93,[[-.86,.24],[.52,.24],[.62,1.32],[-.11,1.29],[-.86,.91]]],
 supra:[.89,[[-.8,.22],[.5,.22],[.61,1.21],[-.02,1.19],[-.8,.83]]],
 ferrari:[.94,[[-.77,.25],[.52,.25],[.55,1.19],[-.16,1.19],[-.83,.77]]],
 p1:[.96,[[-.89,.25],[.43,.25],[.46,1.17],[-.19,1.17],[-.91,.73]]],
 golf:[.88,[[-.81,.22],[.42,.22],[.54,1.39],[-.12,1.36],[-.81,.93]]],
 '208':[.86,[[-.74,.26],[.22,.26],[.38,1.4],[-.12,1.36],[-.77,.97]]],
 a4:[.87,[[-.84,.23],[.18,.23],[.31,1.37],[-.12,1.36],[-.87,.94]]],
 clio:[.85,[[-.78,.22],[.31,.22],[.46,1.31],[-.09,1.29],[-.82,.9]]],
 '500':[.64,[[-.56,.23],[.27,.23],[.27,1.23],[-.34,1.21],[-.61,.91]]]
}

// Knip driehoeken langs de paneelnaden. Bewaar de oorspronkelijke
// materiaalcodes, wielgroepen en geïnterpoleerde normalen aan beide kanten.
export function portier(car,mesh,id){
 const [breedte,vorm]=vormen[id],g=mesh.geometry
 const {position:p,onderdeel:deel}=g.attributes
 const laag=['ferrari','p1','nsx','amg','veyron','gemera'].includes(id)
 const voor=Math.min(...vorm.map(v=>v[0])),achter=Math.max(...vorm.map(v=>v[0]))
 if(laag)car.userData.instap={x:-breedte-.54,z:achter+.13,stoel:id==='p1'?.015:.09}
 const vlakken=vorm.map(([z,y],i)=>{
  const [u,v]=vorm[(i+1)%vorm.length]
  return (x,h,d)=>(u-z)*(h-y)-(v-y)*(d-z)
 })
 vlakken.unshift((x,y)=>-x-breedte+(laag?.215:.16)+(laag?.56:.37)*Math.max(0,y-(laag?.69:.8)))
 const romp=[],deur=[],sneden=[]
 function waaier(lijst,poly){
  for(let i=2;i<poly.length;i++)lijst.push(poly[0],poly[i-1],poly[i])
 }
 const coord=(i,k)=>i<p.count?p.getComponent(i,k):sneden[i-p.count].pos[k]
 function snij(a,b,t){
  const pos=[0,1,2].map(k=>coord(a,k)*(1-t)+coord(b,k)*t)
  return p.count+sneden.push({a,b,t,pos})-1
 }
 for(let i=0;i<g.index.count;i+=3){
  const [a,b,c]=g.index.array.subarray(i,i+3)
  if(deel.getY(a)||Math.min(p.getX(a),p.getX(b),p.getX(c))>-.3||
     Math.min(p.getZ(a),p.getZ(b),p.getZ(c))>achter||Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<voor){
   romp.push(a,b,c);continue
  }
  let poly=[a,b,c]
  for(const vlak of vlakken){
   const d=poly.map(j=>vlak(coord(j,0),coord(j,1),coord(j,2)))
   if(d.every(v=>v>=0))continue
   if(d.every(v=>v<=0)){waaier(romp,poly);poly=[];break}
   const binnen=[],buiten=[]
   for(let j=0;j<poly.length;j++){
    const k=(j+1)%poly.length
    if(d[j]>=0)binnen.push(poly[j])
    if(d[j]<=0)buiten.push(poly[j])
    if(d[j]*d[k]<0){
     const n=snij(poly[j],poly[k],d[j]/(d[j]-d[k]))
     binnen.push(n);buiten.push(n)
    }
   }
   waaier(romp,buiten)
   poly=binnen
  }
  waaier(deur,poly)
 }
 const paneel=new T.BufferGeometry()
 for(const [naam,attr] of Object.entries(g.attributes)){
  const n=attr.itemSize,buffer=new attr.array.constructor((p.count+sneden.length)*n)
  buffer.set(attr.array)
  sneden.forEach(({a,b,t},i)=>{
   for(let k=0;k<n;k++)buffer[(p.count+i)*n+k]=buffer[a*n+k]*(1-t)+buffer[b*n+k]*t
  })
  const uitgebreid=new T.BufferAttribute(buffer,n,attr.normalized)
  g.setAttribute(naam,uitgebreid)
  paneel.setAttribute(naam,uitgebreid)
 }
 g.setIndex(romp)
 paneel.setIndex(deur)
 const scharnier=new T.Group(),blad=new T.Mesh(paneel,mesh.material)
 scharnier.name='Bestuurdersportier'
 scharnier.position.set(-breedte,.65,vorm[0][0]+.035)
 blad.position.copy(scharnier.position).negate()
 blad.castShadow=blad.receiveShadow=true
 scharnier.add(blad);car.add(scharnier)
 const stof=new T.MeshStandardMaterial({color:0x24262b,roughness:.88})
 const rand=new T.MeshStandardMaterial({color:0x48494c,roughness:.52})
 function blok(parent,x,y,z,w,h,l,mat=stof){
  const m=new T.Mesh(new T.BoxGeometry(w,h,l),mat)
  m.position.set(x,y,z);parent.add(m)
  return m
 }
 const lengte=vorm[1][0]-vorm[0][0],midden=vorm[0][0]+lengte/2
 const bekleding=new T.Group()
 bekleding.position.copy(blad.position);scharnier.add(bekleding)
 blok(bekleding,-breedte+.061,.58,midden,.081,.55,lengte-.12)
 blok(bekleding,-breedte+.126,.65,midden,.084,.063,lengte*.63,rand)
 blok(bekleding,-breedte+.11,.787,midden-.17,.04,.027,.136,rand)
 const cabine=new T.Group()
 car.add(cabine)
 blok(cabine,0,.225,0,breedte*1.84,.082,1.87)
 blok(cabine,0,.71,vorm[0][0]+.03,breedte*1.7,.26,.23)
 for(const x of [-breedte*.44,breedte*.44]){
  blok(cabine,x,.38,.015,breedte*.6,.14,.47)
  blok(cabine,x,.68,.233,breedte*.6,.59,.117).rotation.x=.17
  blok(cabine,x,1.045,.30,.24,.18,.12)
 }
 return fractie=>{
  if(id==='p1'||id==='gemera')scharnier.rotation.set(-1.06*fractie,-.76*fractie,0,'YXZ')
  else scharnier.rotation.y=-1.108*fractie
  cabine.visible=bekleding.visible=!['p1','ferrari','amg','gemera'].includes(id)&&fractie>.001
 }
}
