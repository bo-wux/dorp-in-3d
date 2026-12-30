"""Lees een bouwlaag en rapporteer controles als JSON. Wijzigt geen bestanden."""
import argparse
import json
import math
import re
from pathlib import Path


def controleer(d):
    fouten, aandacht = [], []
    panden, wegen = d['panden'], d['wegen']
    info = d['info']
    if not isinstance(panden, list) or not isinstance(wegen, list):
        raise ValueError('panden en wegen moeten lijsten zijn')
    leeg = not panden and not wegen and info['woonplaats'] == 'Oefenterrein'
    if not leeg and (not panden or not wegen):
        fouten.append('Geen panden of geen wegen')
    if not d['grens']['coordinates']:
        fouten.append('Lege kaartgrens')
    ids, adressen = set(), {}
    for p in panden:
        pid = p['id']
        if not isinstance(pid, str) or not re.fullmatch('[0-9]{16}', pid):
            fouten.append(f'Ongeldige BAG-code {pid!r}')
        if pid in ids:
            fouten.append(f'Dubbel pand {pid}')
        ids.add(pid)
        if not p['contour']['coordinates'] or bool(p['faces']) != p['model']:
            fouten.append(f'Controleer contour en vlakken van {pid}')
        for straat, adres in p['adressen']:
            if adres in adressen:
                fouten.append(f'Dubbele adresregel {adres} bij {adressen[adres]} en {pid}')
            adressen[adres] = pid
    for naam, lijn in wegen:
        if not naam or len(lijn) < 2 or not all(math.isfinite(x) and math.isfinite(z) for x,z in lijn):
            fouten.append(f'Controleer wegvak {naam}')
    telling = dict(panden=sum(bool(p['binnen']) for p in panden),
                   woonpanden=sum(bool(p['adressen']) for p in panden),
                   woonadressen=len(adressen), met3DBAG=sum(bool(p['model']) for p in panden),
                   zonder3DBAG=sum(not p['model'] for p in panden), wegvakken=len(wegen))
    for k, v in telling.items():
        if not leeg and info.get(k) != v:
            fouten.append(f'{k} in info is {info.get(k)}, geteld {v}')
    for pid in d.get('stijl', {}):
        if pid not in ids:
            fouten.append(f'Stijl verwijst naar onbekend pand {pid}')
    if d.get('controle'):
        aandacht.append(f"Bronkoppelingen controleren: {len(d['controle'])}")
    if d.get('dakcontrole'):
        aandacht.append(f"Woonpanden zonder passend dak: {len(d['dakcontrole'])}")
    if info.get('zonderEigenWegas'):
        aandacht.append('Geen eigen wegas: ' + ', '.join(info['zonderEigenWegas']))
    return dict(gebied=info['woonplaats'], oefenterrein=leeg, uniekePanden=len(ids),
                randpanden=len(panden)-telling['panden'], telling=telling,
                fouten=fouten, aandacht=aandacht)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bestand', type=Path, nargs='?', default=Path('site/bouwlaag.json'))
    args = parser.parse_args()
    try:
        rapport = controleer(json.loads(args.bestand.read_bytes()))
    except (OSError, KeyError, ValueError, TypeError, AttributeError) as exc:
        rapport = {'fouten': [f'Onleesbare of onvolledige bouwlaag: {exc}']}
    print(json.dumps(rapport, ensure_ascii=False, indent=2))
    return int(bool(rapport['fouten']))


if __name__ == '__main__':
    raise SystemExit(main())
