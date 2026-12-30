"""Maak een tussenbestand voor een woonplaats zonder de spelkaart te overschrijven."""
import argparse
from collections import defaultdict
import json
import math
from pathlib import Path
import re
from urllib.parse import urlsplit

import shapely as sh
from shapely.geometry import shape, box, Point
from bouwdaken import modellen, dakmodel

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = [177700,414100]  # Oorsprong van de oorspronkelijke lokale broncache



def lokaal(geo):
    return sh.transform(geo, lambda a: (a-ORIGIN)*[1., -1.])


def pagina(laag, i):
    return f'{laag}_{i:03}.json'


def bronnen(mapje, laag):
    for i in range(10000):
        pad = mapje / pagina(laag, i)
        if not pad.exists():
            raise ValueError(f'Ontbrekende bronpagina {pad}')
        data = json.loads(pad.read_bytes())
        for f in data['features']:
            p = f['properties']
            if not p.get('eind_registratie') and not p.get('termination_date'):
                yield f
        if not any(l['rel']=='next' for l in data['links']):
            return
    raise ValueError('Te veel bronpagina’s')


def haal(bd, laag, grenzen):
    base = 'rws/nationaal-wegenbestand-wegen/ogc/v1' if laag=='net' else 'kadaster/bag/ogc/v2'
    if laag=='wegdeel': base='kadaster/bgt/ogc/v1'
    naam = 'wegvakken' if laag=='net' else laag
    bbox = ','.join(map(str, grenzen))
    url = f'https://api.pdok.nl/{base}/collections/{naam}/items?bbox={bbox}&bbox-crs={bd.crs}&crs={bd.crs}&limit=1000&f=json'
    gezien = set()
    for i in range(10000):
        if not url:
            return
        adres = urlsplit(url)
        if adres.scheme!='https' or adres.netloc!='api.pdok.nl' or url in gezien:
            raise ValueError('Ongeldige vervolgpagina van PDOK')
        gezien.add(url)
        data = json.loads(bd.cache(pagina(laag,i), url).read_bytes())
        url = next((l['href'] for l in data['links'] if l['rel']=='next'), None)
    raise ValueError('Te veel bronpagina’s')


def vakken(grens):
    x,z,X,Z = grens.buffer(80).bounds
    for i in range(math.floor(x/800), math.ceil(X/800)):
        for j in range(math.floor(z/800), math.ceil(Z/800)):
            if box(800*i,800*j,800*i+800,800*j+800).distance(grens)<=80:
                yield f'vak_{i}_{j}', (800*i,800*j,800,800)


def scan(bron, code, naam, grens, delen, extra, proef=False):
    panden, sleutels, adressen = {}, {}, defaultdict(list)
    fouten = []
    for f in bronnen(bron,'pand'):
        p = f['properties']
        if p['status'] not in ('Pand in gebruik','Verbouwing pand'):
            continue
        pid = p['identificatie']
        if pid in panden:
            raise ValueError('Dubbel actief pand '+pid)
        g = lokaal(sh.make_valid(shape(f['geometry'])))
        if g.is_empty:
            fouten.append(dict(id=pid,reden='Lege BAG-contour'))
            continue
        panden[pid] = (g,p['bouwjaar'])
        sleutels[f['id']] = pid
    uniek = set()
    for f in bronnen(bron,'verblijfsobject'):
        p = f['properties']
        if p['woonplaats_identificatie']!=code or 'woonfunctie' not in (p['gebruiksdoel'] or ''):
            continue
        if p['status'] not in ('Verblijfsobject in gebruik','Verbouwing verblijfsobject','Verblijfsobject in gebruik (niet ingemeten)'):
            continue
        if proef and not grens.covers(lokaal(shape(f['geometry']))): continue
        straat = p['openbare_ruimte_naam']
        adres = straat+' '+str(p['huisnummer'])+(p['huisletter'] or '')+(p['toevoeging'] or '')
        ids = {sleutels.get(u.split('/')[-1]) for u in p['pand.href'] or []}
        if len(ids)!=1 or None in ids or adres in uniek:
            fouten.append(dict(adres=adres,reden='Controleer koppeling BAG-pand en verblijfsobject',ids=sorted(filter(None,ids))))
            continue
        uniek.add(adres)
        adressen[ids.pop()].append([straat,adres])
    wegen = []
    for f in bronnen(bron,'net'):
        p = f['properties']
        if p['wpsnaam']!=naam or p['bst_code']!='RB' or not p['stt_naam']:
            continue
        g=lokaal(shape(f['geometry']))
        for lijn in sh.get_parts(g.intersection(grens) if proef else g):
            if lijn.geom_type=='LineString' and lijn.length>.25:
                wegen.append([p['stt_naam'],[[round(x,2),round(z,2)] for x,z,*_ in lijn.coords]])
    straatnamen = {rij[0] for rij in wegen}
    paden = []
    for mapje in extra:
        bestanden = sorted(mapje.glob('city_*.json')) + sorted(mapje.glob('lod[0-9]*'))
        if not bestanden:
            raise ValueError(f'Geen dakmodellen in {mapje}')
        paden.extend(bestanden)
    city = modellen(paden + sorted(bron.glob('city_*.json')))
    gebouwen, straten = [], defaultdict(set)
    for pid,(g,jaar) in sorted(panden.items()):
        binnen = grens.covers(g.centroid)
        if not binnen and pid not in adressen:
            continue
        delen_g = [q for q in sh.get_parts(g) if q.geom_type=='Polygon' and q.area>0]
        if not delen_g:
            fouten.append(dict(id=pid,reden='Geen geldige BAG-contour'))
            continue
        faces = dakmodel(city,pid,g,ORIGIN)
        for straat,adres in adressen.get(pid,[]):
            straten[straat].add(pid)
        gebouwen.append(dict(id=pid,year=jaar,binnen=bool(binnen),adressen=sorted(adressen.get(pid,[])),
                             contour=sh.geometry.mapping(g),faces=faces,model=bool(faces)))
    if not gebouwen or not adressen or not wegen:
        raise ValueError('Onvoldoende panden, adressen of wegen. Controleer woonplaats, bronuitsnede en EPSG:28992.')
    info = dict(woonplaats=naam,code=code,panden=sum(b['binnen'] for b in gebouwen),woonpanden=len(adressen),
                woonadressen=len(uniek),met3DBAG=sum(b['model'] for b in gebouwen),
                zonder3DBAG=sum(not b['model'] for b in gebouwen),woonpandenMet3DBAG=sum(b['model'] for b in gebouwen if b['adressen']),straatnamen=len(straatnamen),
                wegvakken=len(wegen),controlepunten=len(fouten),zonderEigenWegas=sorted(set(straten)-straatnamen))
    dakcontrole = {b['id']:b['adressen'] for b in gebouwen if b['adressen'] and not b['model']}
    return dict(info=info,dakcontrole=dakcontrole,oorsprong_rd=ORIGIN,grens=sh.geometry.mapping(grens),vakken=delen,
                straten={n:sorted(ids) for n,ids in sorted(straten.items())},wegen=wegen,panden=gebouwen,controle=fouten)


def verharding(bron,grens):
    for f in bronnen(bron,'wegdeel'):
        p=f['properties']
        if p.get('status')!='bestaand' or p.get('relatieve_hoogteligging')!=0: continue
        g=lokaal(sh.make_valid(shape(f['geometry']))).intersection(grens)
        for q in sh.get_parts(g):
            if q.geom_type=='Polygon' and q.area>.05:
                yield [p.get('functie'),p.get('plus_fysiek_voorkomen') or p.get('fysiek_voorkomen'),sh.geometry.mapping(q)]

def main():
    global ORIGIN
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('code',help='Viercijferige BAG-woonplaatscode')
    parser.add_argument('--bron',type=Path,help='Bestaande lokale cache, alleen lezen')
    parser.add_argument('--punt',type=int,nargs=2,metavar=('OOST','NOORD'),help='RD-punt binnen woonplaats voor nieuwe PDOK-cache')
    parser.add_argument('--daken',action='store_true',help='Haal ook 3DBAG op bij --punt')
    parser.add_argument('--extra-daken',type=Path,nargs='+',default=[],help='Andere lokale mappen met city_*.json of lod-bestanden')
    parser.add_argument('--naam',help='Unieke naam voor een nieuwe ronde')
    parser.add_argument('--straal',type=int,help='Halve zijde van een proefvierkant in meter (50–400), alleen met --punt')
    parser.add_argument('--bgt',action='store_true',help='Ook BGT-wegdelen voor een proefvierkant')
    a = parser.parse_args()
    if a.straal is not None and (not a.punt or not 50<=a.straal<=400):
        parser.error('Gebruik --straal 50 t/m 400 met --punt')
    if a.bgt and not a.straal: parser.error('--bgt vereist --straal')
    if not re.fullmatch('[0-9]{4}',a.code) or not re.fullmatch('[a-zA-Z0-9_-]+',a.naam or a.code):
        parser.error('Controleer woonplaatscode en naam')
    if bool(a.bron)==bool(a.punt) or a.daken and not a.punt:
        parser.error('Kies --bron MAP of --punt OOST NOORD [--daken]')
    doel = ROOT/'data'/'dorpscans'/(a.naam or a.code)
    pad = doel/'bouwlaag.json'
    if pad.exists():
        parser.error('Bouwlaag bestaat al. Kies een andere --naam.')
    bron = a.bron or doel/'bron'
    if a.punt:
        import buitendata as bd
        ORIGIN=bd.origin=a.punt
        bd.D=bron
        bron.mkdir(exist_ok=True,parents=True)
        meta=bron/'scan.json'
        keuze=dict(punt=a.punt,code=a.code,straal=a.straal,bgt=a.bgt,daken=a.daken)
        if meta.exists() and json.loads(meta.read_bytes())!=keuze:
            parser.error('Deze cache hoort bij een andere keuze. Kies een nieuwe --naam.')
        meta.write_text(json.dumps(keuze),encoding='utf8')
        x,y = a.punt
        haal(bd,'woonplaats',(x-2,y-2,x+2,y+2))
    if a.bron and (bron/'scan.json').exists():
        m=json.loads((bron/'scan.json').read_bytes())
        if m['code']!=a.code: parser.error('De code verschilt van de bron')
        ORIGIN=m['punt']
        x,y=ORIGIN
        a.straal,a.bgt=m['straal'],m['bgt']
    plaatsen = [f for f in bronnen(bron,'woonplaats') if f['properties']['identificatie']==a.code]
    if len(plaatsen)!=1:
        parser.error('Woonplaats ontbreekt of is niet uniek in de bron')
    plaats = plaatsen[0]
    rd = shape(plaats['geometry'])
    if rd.area<100 or a.punt and not rd.covers(Point(*a.punt)):
        parser.error('Controleer woonplaatsgrens en RD-punt')
    if a.straal:
        h=a.straal
        rd=rd.intersection(box(x-h,y-h,x+h,y+h))
    grens = lokaal(rd)
    delen = dict(vakken(grens))
    if a.punt:
        l,b,r,t = rd.bounds
        for laag in ('pand','verblijfsobject','net'):
            haal(bd,laag,(math.floor(l)-100,math.floor(b)-100,math.ceil(r)+100,math.ceil(t)+100))
        if a.bgt: haal(bd,'wegdeel',(x-h,y-h,x+h,y+h))
        if a.daken:
            bd.delen = {'proef':(-h-30,-h-30,2*h+60,2*h+60)} if a.straal else delen
            for n in bd.delen:
                bd.stad(n)
    data = scan(bron,a.code,plaats['properties']['woonplaats'],grens,delen,a.extra_daken,a.straal)
    if a.straal:
        # Geef de marge alleen aan de koppeling, niet aan de telling.
        data['uitsnede']=a.straal
    if a.bgt:
        data['wegdelen']=list(verharding(bron,grens))
        data['info']['wegdelen']=len(data['wegdelen'])
    doel.mkdir(exist_ok=True,parents=True)
    with pad.open('x',encoding='utf8') as out:
        json.dump(data,out,ensure_ascii=False,allow_nan=False,separators=(',',':'))
    print(json.dumps(data['info'],ensure_ascii=False,indent=2),pad,sep='\n')


if __name__=='__main__':
    main()
