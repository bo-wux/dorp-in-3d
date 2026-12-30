---
name: straatcontrole
description: Controleer woningblokken, dakvormen, gevels en erven in een Nederlandse 3D-bouwlaag. Gebruik voor een waarnemingslijst per BAG-pand, vergelijking met aangeleverde beelden en een lokale stijlproef met het pakket Dorp-in-3D.
---

Zoek de gevraagde bouwlaag.json. Gebruik in Dorp-in-3D de voorbeelden uit START.md voor tools/werklijst.py en tools/maak.py. Het Langenboom-spel heeft een eigen correctieformaat. Gebruik daar bij een echte bouwronde HUIZENBOUW.md en de bijbehorende projecttools.

- Selecteer op straatnaam. Groepeer woonadressen per BAG-pand en behoud toevoegingen en voorloopnullen. Controleer aangrenzende schuren en hoekpanden ook zonder gekoppeld woonadres. Kies een gewone woning en een afwijkend uiteinde van het blok.
- Scheid gemeten vorm, waarneming met zijde en opnamedatum, afleiding en onbekende delen. Een render, berekend kijkpunt of huisnummer bewijst geen raamindeling. Bewaar eigen notities en bronverwijzingen. Laat ontbrekend zicht open.
- Controleer eerst nok, goot, gedeelde wand, voordeurzijde, spiegeling en pad tot de stoep. Meet raamassen vanaf één gekozen hoek in een gecorrigeerd gevelvlak. Controleer het blok ook schuin vanaf beide uiteinden.
- Maak bij een gevraagde proef een aparte stijl-JSON. Ondersteund zijn steen en dak als #RRGGBB, en hoogte in meter alleen bij een geschat volume. Geef een nieuwe --uit op. De lijst is geen automatische invoer. Voor echte kozijnen of een nieuwe opening is een geometriewijziging nodig.
- Vergelijk dezelfde camera voor en na. Rapporteer per pand wat werkelijk gewijzigd is, welke werkpunten openstaan en waar het resultaat staat. Claim geen loop- of botsingsproef op basis van de vrije camera.
