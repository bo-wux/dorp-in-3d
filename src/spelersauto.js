import {specialeLak} from './specialelak.js'
import {portier} from './portier.js'
import {taycan} from './car.js'
import {auto,laadWagens,deukdiepte} from './buurtauto.js'
import {parkeertypes as vloot} from './buurtauto.js'

const garage=new Map()
export async function spelersauto(scene,profile,preview=false){
 const model=profile.edition,index=vloot.findIndex(a=>a.model===model)
 if(index<0)return taycan(profile)
 if(!garage.has(model))garage.set(model,laadWagens(undefined,model).catch(e=>{garage.delete(model);throw e}))
 await garage.get(model)
 const {root:car}=auto(index,scene)
 const mesh=car.children[0]
 // De garage en online spelers worden afzonderlijk opgeruimd.
 mesh.geometry=mesh.geometry.clone()
 const {koets,stand,lamp,deuk}=mesh.material.userData
 const radius=mesh.geometry.userData.assen.z
 const style=specialeLak(mesh.material,koets,vloot[index],'compact')
 style(profile.paint)
 car.name=profile.edition
 car.userData.verkeersmodel=true
 const openDoor=preview?null:portier(car,mesh,profile.edition)
 let braking=false,plekken=[]
 return {car,wheels:mesh.geometry.userData.banden,style,get braking(){return braking},
  update(distance,angle,brake,contact,ax,ay,dt=0,lock,slip,yawRate,indicated,wheelspin=0){
   stand.x=(stand.x-distance/radius)%(2*Math.PI)
   stand.z=(stand.z-wheelspin*22*dt/radius)%(2*Math.PI)
   stand.y=angle
   braking=brake
  },
  indicate(signal,time,lights){
   const blink=time%710<360
   lamp.set(lights?1:.041,braking?1:lights?.34:.014,blink&&signal===-1?1:0,blink&&signal===1?1:0)
  },
  deuk(x,z,power){
   const depth=deukdiepte(power)
   if(power>=2.4&&depth>deuk.z){
    deuk.set(x,z,depth)
    plekken=[[x,z,power]]
   }
  },
  get deuken(){return plekken},
  get beschadigd(){return deuk.z>0},
  herstel(){deuk.set(0,0,0);if(plekken.length)plekken=[]},
  bezet(ja){stand.w=ja&&profile.edition!=='ferrari'?0:1},
  openDoor,spiegels(){},ruit(){}
 }
}
