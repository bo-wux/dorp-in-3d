"""Maak één offline HTML uit een bouwlaag en optioneel een bestand met kleurcorrecties."""
import argparse, json, re, html
from pathlib import Path
from datetime import date

root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('bron',help='Naam van de scan of pad naar bouwlaag.json')
p.add_argument('--stijl',type=Path,help='JSON per BAG-id met steen, dak en/of hoogte voor een schatting')
p.add_argument('--uit',type=Path,help='Nieuwe HTML, standaard naast bouwlaag.json')
a=p.parse_args()
bron=Path(a.bron) if a.bron.endswith('.json') else root/'data'/'dorpscans'/a.bron/'bouwlaag.json'
d=json.loads(bron.read_bytes())
stijl=d.get('stijl',{})
if a.stijl:
    for pid, wijzigingen in json.loads(a.stijl.read_bytes()).items():
        stijl[pid]={**stijl.get(pid,{}), **wijzigingen}
ids={b['id']:b for b in d['panden']}
for pid,keuzes in stijl.items():
    if pid not in ids: p.error('Onbekend pand '+pid)
    for k,v in keuzes.items():
        if k in ('dak','steen') and isinstance(v,str) and re.fullmatch('#[a-fA-F0-9]{6}',v): continue
        if k=='hoogte' and not ids[pid]['model'] and type(v) in (float,int) and 1<=v<=100: continue
        p.error(f'{pid} {k} moet een hexkleur zijn of een hoogte van 1–100 m voor een pand zonder 3DBAG')
d['stijl']=stijl
naam=a.uit or bron.with_name('index.html')
tekst=(root/'tools/sjabloon.html').read_text('utf8')
tekst=tekst.replace('@@LIC@@',html.escape((root/'THREE-LICENSE.txt').read_text('utf8')))
tekst=tekst.replace('@@APP@@',(root/'tools/kijker.min.js').read_text('utf8'))
tekst=tekst.replace('@@DATUM@@',date.today().isoformat())
tekst=tekst.replace('@@DATA@@',json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<',r'\u003c'))
with naam.open('x',encoding='utf8') as f: f.write(tekst)
print('Open in je browser:',naam.resolve())
