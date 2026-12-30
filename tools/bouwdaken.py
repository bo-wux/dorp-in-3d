"""Zet de gedeelde 3DBAG-cache om naar dak- en wandringen van het spel."""
import json
import numpy as np
import shapely as sh
from shapely.geometry import Polygon

def modellen(paden):
 city={}
 for path in paden:
  j=json.loads(path.read_bytes())
  for obj in j['features']:
   pid=next(k for k in obj['CityObjects'] if '-' not in k).split('.')[-1]
   city[pid]=obj,j['metadata']['transform']
 return city

def dakmodel(city,pid,g,oorsprong=(177700,414100)):
 if pid not in city:return []
 obj,t=city[pid]
 v=np.array(obj['vertices'])*t['scale']+t['translate']
 v=np.round((v-[*oorsprong,0])*[1,-1,1],2).tolist()
 out=[];roofs=[]
 for o in obj['CityObjects'].values():
  for geo in o.get('geometry',[]):
   if geo['lod']!='2.2':continue
   sem=geo['semantics']
   for face,idx in zip(geo['boundaries'][0],sem['values'][0]):
    typ=sem['surfaces'][idx]['type']
    if typ=='GroundSurface':continue
    rings=[ [v[i] for i in ring] for ring in face if len(ring)>=3 ]
    if not rings:continue
    dak=typ=='RoofSurface'
    if dak:roofs.append(Polygon([q[:2] for q in rings[0]]).buffer(0))
    out.append([int(dak),*rings])
 roof=sh.union_all(roofs)
 if roof.intersection(g).area<.66*max(g.area,roof.area):return []
 return out
