"""Maak een bewerkbare veldlijst met één regel per pand als Markdown."""
from pathlib import Path
import json,argparse
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('bron',type=Path,help='Pad naar bouwlaag.json')
p.add_argument('--straat',help='Exacte straatnaam van een woonadres')
p.add_argument('--uit',type=Path,default=Path('werklijst.md'))
a=p.parse_args()
d=json.loads(a.bron.read_bytes())
panden=[b for b in d['panden'] if not a.straat or any(s.casefold()==a.straat.casefold() for s,_ in b['adressen'])]
if not panden: p.error('Geen treffer. Beschikbare straten: '+', '.join(d['straten']))
with a.uit.open('x',encoding='utf8') as f:
    print('#',d['info']['woonplaats'], '·',a.straat or 'alle panden','·',len(panden),'panden',file=f)
    print('\nVul bron en datum per zijde in. Behoud alle adressen bij een gedeeld pand.\n',file=f)
    print('| BAG | Woonadressen | Volume | Bron en opname | Zichtbaar | Schatting | Controle |\n|---|---|---|---|---|---|---|',file=f)
    for b in sorted(panden,key=lambda b:b['adressen']):
        adressen=', '.join(adres for _,adres in b['adressen']) or '—'
        vorm='3DBAG' if b['model'] else 'schatting'
        if not b['binnen']: vorm+=' · rand'
        print(f"| `{b['id']}` | {adressen} | {vorm} | | | | open |",file=f)
print(a.uit,len(panden),'panden')
