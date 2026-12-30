"""Compacte versie van de cache en 3DBAG-download uit Langenboom."""
from pathlib import Path
import time, json
import requests
crs='http://www.opengis.net/def/crs/EPSG/0/28992'
D=None
delen={}
origin=None

def cache(name,url):
    p=D/name
    if not p.exists():
        for i in range(4):
            try:
                r=requests.get(url,timeout=60)
                r.raise_for_status()
                r.json()
                tmp=p.with_suffix('.tmp')
                tmp.write_bytes(r.content)
                tmp.replace(p)
                print(name,len(r.content),flush=True)
                break
            except (ValueError,requests.RequestException) as e:
                if i==3: raise
                print(str(e)[:160],flush=True)
                time.sleep(2**i)
    return p

def stad(n):
    x,z,w,h=delen[n]
    l,t=origin[0]+x,origin[1]-z
    url=f'https://api.3dbag.nl/collections/pand/items?bbox={l},{t-h},{l+w},{t}&limit=100'
    def page(i):
        return cache(f'city_{n}_{i:03}.json',url+f'&offset={1+i*100}')
    count=json.loads(page(0).read_bytes())['numberMatched']
    for i in range(1,(count+99)//100):
        page(i)
