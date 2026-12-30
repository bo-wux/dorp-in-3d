"""Maak een gecontroleerde proefbuurt zonder de actieve spelkaart te wijzigen."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from kaartcontrole import controleer

ROOT = Path(__file__).resolve().parents[1]


def stap(script, *args):
    subprocess.run([sys.executable, '-X', 'utf8', ROOT/'tools'/script, *map(str, args)],
                   cwd=ROOT, check=True)


def zoek(adres):
    import requests
    r = requests.get('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free',
                     params={'q': adres, 'fq': 'type:adres', 'rows': 5}, timeout=30)
    r.raise_for_status()
    opties = r.json()['response']['docs']
    if not opties:
        raise ValueError('Geen adres gevonden. Probeer straat, huisnummer en postcode.')
    for i, d in enumerate(opties, 1):
        print(i, d['weergavenaam'], '· BAG', d['woonplaatscode'])
    k = input('Controleer ook huisnummer, postcode en plaats. Kies het juiste nummer of Enter om te stoppen: ').strip()
    if not k:
        sys.exit('Gestopt zonder scan.')
    if k not in [str(i+1) for i in range(len(opties))]:
        raise ValueError('Ongeldige keuze. Er is niets geïmporteerd.')
    d = opties[int(k)-1]
    x, y = map(float, re.findall(r'-?\d+(?:\.\d+)?', d['centroide_rd']))
    return dict(adres=d['weergavenaam'], code=d['woonplaatscode'], punt=[round(x), round(y)])


def maak(naam, adres=None):
    if not re.fullmatch('[a-zA-Z0-9_-]+', naam):
        raise ValueError('Gebruik letters, cijfers, streepjes of underscores voor de naam.')
    mapje = ROOT/'data'/'dorpscans'/naam
    keuze = mapje/'keuze.json'
    if adres:
        if mapje.exists():
            raise ValueError('Naam bestaat al. Kies een nieuwe naam of gebruik --hervat '+naam)
        d = zoek(adres)
        mapje.mkdir(parents=True)
        keuze.write_text(json.dumps(d, ensure_ascii=False), encoding='utf8')
    elif keuze.exists():
        d = json.loads(keuze.read_bytes())
        print('Hervat', d['adres'])
    else:
        raise ValueError('Geen opgeslagen keuze. Start met een adres en een nieuwe naam.')
    laag = mapje/'bouwlaag.json'
    if not laag.exists():
        stap('dorpscan.py', d['code'], '--punt', *d['punt'], '--straal', 150,
             '--bgt', '--daken', '--naam', naam)
    data = json.loads(laag.read_bytes())
    rapport = controleer(data)
    if rapport['fouten'] or rapport['oefenterrein'] or data['info']['code'] != d['code']:
        raise ValueError('Controleer de gekozen plaats en kaart. '+str(rapport['fouten']))
    html = mapje/'index.html'
    lijst = mapje/'werklijst.md'
    if not html.exists():
        stap('maak.py', laag)
    if not lijst.exists():
        stap('werklijst.py', laag, '--uit', lijst)
    status = mapje/'START-HIER.md'
    t = rapport['telling']
    zoekadres = d['adres'].split(',')[0].strip()
    woningen = {adres.casefold(): (adres, pand['id']) for pand in data['panden']
                for _, adres in pand['adressen']}
    if zoekadres.casefold() in woningen:
        voorbeeld = woningen[zoekadres.casefold()]
        tip = 'Het gekozen adres is gekoppeld.'
    else:
        voorbeeld = min(woningen.values(), key=lambda x: (x[0].rsplit(' ', 1)[0] != zoekadres.rsplit(' ', 1)[0], x[0]), default=None)
        tip = 'Geen exacte tekstmatch voor het middelpunt in de woonadressen. Controleer ook spelling en huisnummertoevoeging.'
    if voorbeeld:
        tip += f' Test de stratenkaart met {voorbeeld[0]} en controleer BAG-code `{voorbeeld[1]}`.'
    tekst = f"""# Proefbuurt · {d['adres']}

[Open de maquette](index.html) · [Werk per pand](werklijst.md)

- {rapport['uniekePanden']} getekende panden, waarvan {rapport['randpanden']} randpanden.
- {t['met3DBAG']} modellen uit 3DBAG en {t['zonder3DBAG']} geschatte volumes.
- {t['woonadressen']} woonadressen en {t['wegvakken']} wegvakken.
- Aandachtspunten bij de scan: {' / '.join(rapport['aandacht']) or 'geen automatische meldingen'}.

{tip}

## Controleer in de maquette

- [ ] Klopt het gebied rond het gekozen adres? Controleer twee panden en een kruising.
- [ ] Kies een hoekpand. Noteer voorzijde, zijstraat en de zichtlijn terug naar de hoek.
- [ ] Bekijk opritten, stoepen en bermen in beide richtingen. Markeer schattingen.
- [ ] Noteer welk detail bij de volgende ronde behouden moet blijven.

## Zelf rijden

Stop je eigen proefserver en voer dit uit in de hoofdmap van de proefkopie. De import vervangt de actieve kaart. Bewaar eigen correcties apart.

```sh
node importeer.mjs data/dorpscans/{naam}/bouwlaag.json
node start.mjs
```

Open het spel en controleer na een rit hetzelfde pand via Beheer → Stratenkaart. De maquette en de werklijst zijn momentopnamen. Gebruik een nieuwe naam voor een nieuwe scan.
"""
    if not (ROOT/'importeer.mjs').exists():
        tekst = tekst.split('## Zelf rijden')[0]+"""## Verder in de starterskit

Open index.html en gebruik de werklijst. Deze kit heeft geen spelserver. Om te rijden pak je de [game-engine](https://langenboom.wuxai.nl/Dorp-in-3D-Engine.zip) in een nieuwe map uit. Kopieer deze scanmap naar een vrije map onder data/dorpscans/ in de engine en volg START.md vanaf de import. Houd je bronbestanden lokaal.
"""
    if not status.exists():
        status.write_text(tekst, encoding='utf8')
    print(tekst)
    print('Open', html.resolve(), '\nLees', status.resolve())
    print('De actieve spelkaart is ongewijzigd.')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('adres', nargs='?')
    p.add_argument('--naam')
    p.add_argument('--hervat')
    a = p.parse_args()
    if not ((a.hervat and not (a.adres or a.naam)) or (a.adres and a.naam and not a.hervat)):
        p.error('Geef "straat huisnummer plaats" --naam buurt-01 of --hervat buurt-01')
    try:
        maak(a.hervat or a.naam, a.adres)
    except ImportError:
        sys.exit('Installeer de Python-pakketten uit requirements.txt volgens START.md.')
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError, EOFError) as e:
        sys.exit(f'Buurt niet afgerond. {e}\nNa een onderbroken scan gebruik je --hervat met de gekozen naam.')

