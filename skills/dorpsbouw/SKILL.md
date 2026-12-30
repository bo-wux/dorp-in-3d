---
name: dorpsbouw
description: Bouw en controleer realistische huizen, erven, straten en dorpen in een spel. Bekijk hoekwoningen vanuit alle aangrenzende straten. Gebruik ook voor tuinen, stoepen, lantaarnpalen, verkeersborden, trafohuisjes, paaltjes, bankjes en de voorbereiding van een nieuwe woonplaats.
---

# Dorpsbouw

**In de kaartloze engine** gebruik je START.md, tools/dorpscan.py, tools/werklijst.py en importeer.mjs. De bouwronde en HUIZENBOUW.md hieronder horen bij het oorspronkelijke spel. Gebruik voor de engine de controleprincipes uit references/detailronde.md, de zoekfunctie van /beheer en de actieve site/bouwlaag.json. Pas zo nodig src/kaart.js aan en bundel opnieuw met npm run build. Geef bij een inventaris alleen een verslag.

Werk vanuit het actieve spelproject. Lees voor een reconstructie [de detailronde](references/detailronde.md) en de relevante technische stappen in `HUIZENBOUW.md` als die aanwezig is. Bij een verzoek om beoordeling of inventarisatie rapporteer je de bevindingen. Bij een bouwopdracht werk je de gevonden verschillen uit en verifieer je het resultaat.

## Kies de woonplaats

- Bepaal de bedoelde woonplaats uit de opdracht en het actieve kaartgebied. Controleer bij gelijknamige straten het dorp, de BAG-code en de coördinaten. Vraag alleen om verduidelijking als meerdere plaatsen mogelijk blijven.
- Controleer vóór selectie welk woonplaatsregister de scripts lezen. Een rondenaam kiest alleen de uitvoermap. Gebruik `--alles` pas als het register bij het bedoelde dorp hoort. Houd bronbestanden en correcties per dorp gescheiden.
- Ontbreekt het dorp op de kaart, begin dan met de voorbereiding van een nieuwe woonplaats. Controleer lokale grenzen, RD-oorsprong, kaartvakken en dekking voordat je adressen selecteert. Gebruik in een ander spelproject de overeenkomstige import-, bouw- en testfuncties als de genoemde scripts ontbreken.

## Selecteer het hele zichtbare straatbeeld

- Maak een ronde met `node tools/bouwronde.mjs plan NAAM --adres "STRAAT HUISNUMMER"`, herhaalde `--straat`, `--bag` of `--alles`. Vul het echte adres in en kies een rondenaam met de plaatsnaam. Hervat eerder werk in dezelfde map. Gebruik `--open` alleen als een beperking tot matig of ontbrekend voorgevelbeeld gewenst is. Goed zicht op de voorkant zegt niets over de zijkant of de openbare ruimte.
- Open `data/bouwrondes/NAAM/index.html`. Lees `basis.json`, `kijkplan.json` en `omgeving.json`. Voor een oudere ronde maakt `node tools/bouwronde.mjs omgeving NAAM` ontbrekende omgevingsbestanden aan en vernieuwt de werkkaart. Neem per pand de voortuin, vrije zijden, oprit en openbare ruimte tot aan de rijbaan mee. Controleer daarnaast de overkant, beide buren en aansluitende hoeken op doorlopende details.
- Volg bij een nieuwe woonplaats de sectie “Een nieuwe Nederlandse woonplaats voorbereiden” in `HUIZENBOUW.md`. Controleer de code en de RD-ligging. Gebruik `tools/dorpscan.py` voor de basislaag. Houd terrein, kaartvakken, aansluitingen en lokale uitzonderingen apart. Valideer een klein blok voor uitbreiding.

## Kijk vanaf de juiste plek

1. Bepaal de echte situatie uit luchtfoto, contouren, straatnamen, wegassen, voetpaden en beschikbare beelden. Controleer ook een geregistreerd regulier huis op een vrije zijkant of achterom. Het kijkplan levert suggesties en kan zijstraten missen.
2. **Bekijk bij een hoekpand iedere aangrenzende straat vanuit die straat.** Verplaats de camera voorbij de hoek tot tegenover de zijgevel. Kijk vervolgens schuin terug naar de hoek én langs de zijtuin richting de achtergrens. Controleer de garage en zijingang. Alleen draaien vanuit hetzelfde panorama of een tweede vooraanzicht telt niet als zijstraatcontrole. Controleer waar Maps de camera werkelijk plaatst.
3. Volg een bocht met dezelfde straatnaam tot voorbij het huis. Controleer bij een eindwoning het pad of plantsoen langs de vrije kopgevel. Is de wand afgeschermd, probeer een tweede openbaar standpunt. Bewaar bij onvoldoende zicht het bekende model waar mogelijk en vermeld precies welk deel onzeker blijft.
4. Houd per aanzicht bron, werkelijk standpunt, opnamedatum, zicht en waarnemingen bij. Gebruik eigen spelrenders voor vergelijking, houd verwijzingen en notities van straatbeelden lokaal. Meld het als alleen berekende kijkpunten of oudere notities beschikbaar zijn. Maak nooit een visueel gecontroleerde status van een berekend punt.

## Werk per laag en per object

- Bouw eerst ligging, maaiveld, gevelsprongen en dak. Controleer per vrije wand ramen, kozijnverdeling, neggen, gevelsteen, goot, regenpijp, ventilatie, lamp en huisnummer. Controleer spiegeling per huis, ook bij identieke buren.
- Volg de looplijn van voordeur tot rijbaan en vervolgens de volledige zijgrens. Vergelijk beplanting, hoogteverloop, bestrating, kantopsluiting, erfafscheiding, toegang en bijgebouwen. Werk de stoep ook rond de bocht uit.
- Loop elke straatkant tweemaal langs, eenmaal voor de doorlopende inrichting en eenmaal voor losse objecten. Zoek onder meer naar stroomhuisjes, kasten, kolken, lichtmasten, verkeers- en straatnaamborden, paaltjes, bankjes, haltes en afvalbakken. Controleer vorm, maat, kleur, materiaal, voet, kijkrichting en onderlinge afstand. Gebruik de detailronde ook als een categorie in de brondata leeg is.
- Leg één gedeeld object op één positie vast. Controleer welke objecten of botsingsvlakken al bestaan. Verplaats, vervang of verfijn die bij afwijkingen. Voeg alleen onderbouwde details toe. Een gefotografeerde tijdelijke situatie hoeft geen permanent onderdeel van de straat te worden.
- Vul `omgeving.json` in volgens de handleiding. Dit blad documenteert het werk. Bouw tuin en straat in de verantwoordelijke spelcode en databronnen. Gebruik `invoer.json` voor ondersteunde gevelcorrecties. `gevelplan.openingen` gebruikt de bovenkant, `buitengevel.wanden` de hoogte. Behoud functionele deuren, paden en botsingen. Controleer bij `kavel` en `maatwerk` de eigen bouwer.

## Controleer in het spel

- Gebruik `node tools/bouwronde.mjs controle NAAM` en `node tools/bouwronde.mjs proef NAAM` gevolgd door `py -3.12 tools/bouwproef.py NAAM`. De proef bundelt ook bij uitsluitend tuin- of straatwerk de actuele broncode. Controleer de volledige straat in de spelwereld. De losse modelviewer laat veel omgevingsdetails weg. Bij definitieve verwerking van uitsluitend broncodewijzigingen zonder modelinvoer is een afzonderlijke lokale bundeling nodig, zie `LEESMIJ.md`.
- Loop op ooghoogte vanaf beide kanten langs het huis en sla bij elke hoek vanuit beide straten af. Controleer de zichtlijn van de bestuurder, begaanbare stoep, obstakels, zitpositie op bankjes, avondverlichting, schaduwen, terreincontact en prestaties. Vergelijk met de nulmeting op dezelfde posities.
- Draai `node tools/bouwronde.mjs omgeving NAAM`. Beoordeel resterende lege onderdelen, niet-zichtbare zijden en verschillen met de bron. Draai toepasselijke tests uit de detailronde. Verwerk bij een lokale bouwopdracht de definitieve invoer met `node tools/bouwronde.mjs bouw NAAM` en controleer opnieuw. Publicatie staat los van deze procedure.
- Rapporteer per straat welke panden en zijstraten daadwerkelijk zijn bekeken, welke tuin- en straatdetails zijn gebouwd of behouden, welke bronnen en tests zijn gebruikt en wat nog onzeker of onbereikbaar is. Houd een ingevulde checklist, een zichtbaar model en een geslaagde speltest uit elkaar.
