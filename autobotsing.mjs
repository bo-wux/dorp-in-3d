// Geschatte massa met inzittenden in kg, halve carrosseriematen in m.
const types=[
 ['golf',1350,4.27,1.8],['208',1170,4.055,1.76],['a4',1580,4.55,1.78],
 ['clio',1150,4.067,1.74],['golf',1350,4.27,1.8],['a4',1580,4.55,1.78],
 ['208',1170,4.055,1.76],['500',570,2.97,1.335],['clio',1150,4.067,1.74],
 ['golf',1350,4.27,1.8],['208',1170,4.055,1.76],['a4',1580,4.55,1.78]
]
const type=([model,mass,l,w])=>({model,mass,l:l/2,w:w/2,inertia:mass*(l*l+w*w)/12})
export const vloot=types.map(type),taycan=type(['taycan',2320,4.96,1.965])
export const lakkleuren=new Map([
 ['#101114','Diepzwart'],['#242731','Grafiet'],['#787e85','Staalgrijs'],['#bfc9d1','Zilver'],['#ededdf','Parelwit'],
 ['#dfbf91','Champagne'],['#965634','Koperbruin'],['#edaa22','Okergeel'],['#ffdb25','Zonnegeel'],['#f46719','Oranje'],
 ['#711e38','Bordeaux'],['#bd233a','Kersenrood'],['#fa3024','Vuurrood'],['#ef599d','Framboos'],['#8d4ed1','Violet'],
 ['#162c60','Nachtblauw'],['#2264ea','Koningsblauw'],['#5e899a','IJsblauw'],['#19bcb2','Turquoise'],['#126242','Bosgroen']
])
// De basiskleur is ook de unieke netwerksleutel. Alleen lakkleuren mag in de lobby.
export const exclusief=new Map([
 ['#abff09',{naam:'Gifgroen',effect:1}],
 ['#09dbff',{naam:'Poolblauw',effect:1}],
 ['#c5a5ff',{naam:'Lila parel',effect:2}],
 ['#fa06cc',{naam:'Neonroze',effect:1}],
 ['#f5b444',{naam:'Champagnegoud',effect:3}],
 ['#1042c8',{naam:'Rallyblauw',effect:4,wrap:true}],
 ['#f24a62',{naam:'Zonsondergang',effect:5,wrap:true}],
 ['#7142db',{naam:'Noorderlicht',effect:6,wrap:true}],
 ['#20232c',{naam:'Finishvlag',effect:7,wrap:true}],
 ['#9aaec3',{naam:'IJscamo',effect:8,wrap:true}],
 ['#ff641c',{naam:'Magma',effect:9,wrap:true}],
 ['#122338',{naam:'Neonpuls',effect:10,wrap:true}],
 ['#f5f0dc',{naam:'Martini Classic',effect:11,wrap:true}],
 ['#391065',{naam:'Synthwave',effect:12,wrap:true}],
 ['#075440',{naam:'British Racing',effect:13,wrap:true}]
])
export const geldigeLak=kleur=>lakkleuren.has(kleur)||exclusief.has(kleur)
export const autokeuzes=new Map([
 ['base','Taycan'],['sport','Taycan Sport'],['golf','Volkswagen Golf 7'],
 ['208','Peugeot 208'],['a4','Audi A4 Avant'],['clio','Renault Clio IV'],['500','Fiat 500'],
 ['turbo','Porsche 911 Turbo (930)'],['gtr','Nissan GT-R'],['supra','Toyota Supra Mk4'],['ferrari','Ferrari 458 Italia'],['p1','McLaren P1 GTR'],
 ['veyron','Bugatti Veyron Super Sport'],['gemera','Koenigsegg Gemera'],
 ['amg','Mercedes-AMG GT Black Series'],['nsx','Honda NSX (1990)']
])
export const sportwagens=[['turbo',1220,4.29,1.78],['gtr',1750,4.67,1.895],['supra',1560,4.52,1.81],['ferrari',1485,4.527,1.937],['p1',1450,4.63,2.01],
 ['veyron',1915,4.46,1.998],['gemera',1980,4.975,1.99],['amg',1615,4.61,2.02],['nsx',1390,4.43,1.81]].map(type)
export const carrosserie=id=>sportwagens.find(a=>a.model===id)??vloot.find(a=>a.model===id)??taycan
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function afstand(a,x,z){
 const dx=x-a.x,dz=z-a.z,s=Math.sin(a.yaw),c=Math.cos(a.yaw)
 const X=Math.abs(c*dx-s*dz)-a.w,Z=Math.abs(s*dx+c*dz)-a.l
 return Math.hypot(Math.max(0,X),Math.max(0,Z))+Math.min(Math.max(X,Z),0)
}
// Vier scheidingsassen. Neem het midden van het gedeelde vlak bij een
// rechte botsing en het raakpunt van de hoek bij een schuine klap.
export function raakvlak(a,b){
 const dx=a.x-b.x,dz=a.z-b.z
 if(dx*dx+dz*dz>31)return
 const ax=Math.sin(a.yaw),az=Math.cos(a.yaw),bx=Math.sin(b.yaw),bz=Math.cos(b.yaw)
 let depth=Infinity,nx,nz,h
 const steun=(o,s,c,x,z)=>o.l*Math.abs(x*s+z*c)+o.w*Math.abs(x*c-z*s)
 for(const [x,z] of [[ax,az],[az,-ax],[bx,bz],[bz,-bx]]){
  const u=steun(a,ax,az,x,z),v=steun(b,bx,bz,x,z)
  const d=dx*x+dz*z,over=u+v-Math.abs(d)
  if(over<=0)return
  if(over<depth){depth=over;nx=d<0?-x:x;nz=d<0?-z:z;h=u}
 }
 const tx=-nz,tz=nx
 // Meet de overlappende delen van de twee bumper- of deurvlakken.
 const rand=(o,s,c,sign)=>{
  let min=0,max=0
  for(const [u,v,r] of [[s,c,o.l],[c,-s,o.w]]){
   const proj=sign*(nx*u+nz*v),arm=tx*u+tz*v
   const m=Math.sign(proj)*Math.max(0,r-.039/Math.max(.00001,Math.abs(proj)))
   const d=(r-Math.abs(m))*Math.abs(arm)
   min+=m*arm-d;max+=m*arm+d
  }
  return [min,max]
 }
 const [l,r]=rand(a,ax,az,-1),[u,v]=rand(b,bx,bz,1),offset=dx*tx+dz*tz
 const t=(Math.max(l,u-offset)+Math.min(r,v-offset))*.5
 const x=nx*(depth*.5-h)+tx*t,z=nz*(depth*.5-h)+tz*t
 return {nx,nz,depth,x,z,X:x+dx,Z:z+dz}
}
function vitesse(a){
 return a.los?[a.vx,a.vz,a.omega]:[-Math.sin(a.yaw)*a.v,-Math.cos(a.yaw)*a.v,0]
}
function deuk(a,x,z,klap){
 if(klap<2.4||a.model==='taycan')return
 const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
 const sterkte=Math.min(.46,.036*(klap-1.6))
 if((a.deuk?.[2]||0)<sterkte)a.deuk=[x*c-z*s,x*s+z*c,sterkte]
}
// Impuls op het raakpunt. De armen om het zwaartepunt tellen mee voor
// zowel de relatieve snelheid als de effectieve massa van beide voertuigen.
export function bots(a,b,h=raakvlak(a,b),meting){
 if(!h)return
 const {nx,nz,depth,x,z,X,Z}=h
 const A=vitesse(a),B=vitesse(b)
 const arm=(x,z,u,v)=>z*u-x*v
 function sluit(u,v){
  return (B[0]-A[0])*u+(B[1]-A[1])*v+B[2]*arm(X,Z,u,v)-A[2]*arm(x,z,u,v)
 }
 function impuls(u,v,dv,max=Infinity){
  const i=arm(x,z,u,v),j=arm(X,Z,u,v)
  const J=clamp(dv/(1/a.mass+1/b.mass+i*i/a.inertia+j*j/b.inertia),-max,max)
  A[0]+=J*u/a.mass;A[1]+=J*v/a.mass;A[2]+=i*J/a.inertia
  B[0]-=J*u/b.mass;B[1]-=J*v/b.mass;B[2]-=j*J/b.inertia
  return J
 }
 const snelheid=sluit(nx,nz)
 // Meet de oorspronkelijke snelheid langs de carrosserie vóór de wrijving.
 if(meting){
  meting.normaal=Math.max(0,snelheid)
  meting.langs=Math.abs(sluit(-nz,nx))
 }
 const fractie=b.mass/(a.mass+b.mass)
 const verplaats=depth+.001
 const stoot=snelheid>.001
 if(!stoot&&!b.los){a.x+=nx*verplaats;a.z+=nz*verplaats;return 0}
 a.x+=nx*verplaats*fractie;a.z+=nz*verplaats*fractie
 b.x-=nx*verplaats*(1-fractie);b.z-=nz*verplaats*(1-fractie)
 if(!stoot)return 0
 const terug=clamp((snelheid-.6)*.035,0,.135)*Math.min(1,12/snelheid)
 // Wrijving verandert ook de draaisnelheid. Herhaal de normaal- en
 // dwarsimpuls tot het contact na die draai daadwerkelijk loskomt.
 let J=0,T=0
 for(let iter=0;iter<6;iter++){
  J+=impuls(nx,nz,sluit(nx,nz)+snelheid*terug)
  const grens=Math.max(0,.31*J)
  const dv=sluit(-nz,nx)
  T+=impuls(-nz,nx,dv,Math.max(0,grens-Math.sign(dv)*T))
 }
 function pas(o,[vx,vz,omega],x,z){
  o.vx=vx;o.vz=vz;o.omega=clamp(omega,-5.7,5.7)
  o.los=true;o.rust=0;o.brake=true;o.signal=0
  o.v=Math.hypot(vx,vz)
  deuk(o,x,z,J/o.mass)
 }
 pas(a,A,x,z);pas(b,B,X,Z)
 return J/a.mass
}
export function wagenContact(a,lijst){
 let best,doel
 for(const b of lijst){
  if(b===a||Math.abs(b.x-a.x)>5.6||Math.abs(b.z-a.z)>5.6)continue
  const h=raakvlak(a,b)
  if(h&&(!best||h.depth>best.depth)){best=h;doel=b}
 }
 if(best)return {doel,h:best}
}
export function herstel(a){
 if(a.start)Object.assign(a,a.start)
 a.los=false;a.deuk=null;a.rust=a.v=a.vx=a.vz=a.omega=0;a.brake=false
}
