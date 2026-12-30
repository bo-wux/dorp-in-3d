"""Zoek een adres en toon de BAG-woonplaatscode en het RD-punt."""
import argparse, re
import requests

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('adres',help='Straat met huisnummer en plaatsnaam')
a=p.parse_args()
r=requests.get('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free',
               params=dict(q=a.adres,fq='type:adres',rows=5),timeout=30)
r.raise_for_status()
print('Controleer de volledige naam. Kies alleen een exacte treffer.')
for d in r.json()['response']['docs']:
    x,y=map(float,re.findall(r'-?\d+(?:\.\d+)?',d['centroide_rd']))
    print(d['weergavenaam'],' | ',d['woonplaatscode'],'--punt',round(x),round(y))
