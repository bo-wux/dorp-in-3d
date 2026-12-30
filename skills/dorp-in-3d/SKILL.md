---
name: dorp-in-3d
description: Maak met het pakket Dorp-in-3D een Nederlandse proefkaart of woonplaatsscan van BAG, NWB, optionele BGT-wegdelen en 3DBAG. Gebruik voor het zoeken van een RD-punt, bouwen van de lokale HTML-maquette en controleren van dekking.
---

Werk vanuit de uitgepakte map met START.md en tools/dorpscan.py. Controleer met --help of dit de versie met --straal is. Lees START.md voor de juiste Python-opdracht en uitvoerpaden. Een geïnstalleerde skill bevat zelf geen kaartsoftware. Als alleen een inventaris gevraagd is, rapporteer de uitkomst zonder een spel te bouwen.

1. Zoek een expliciet gekozen adres met tools/zoek.py. Controleer de volledige naam en gemeente, de viercijferige BAG-woonplaatscode als tekst en RD-oost en -noord in meter. Neem bij een dubbelzinnige match geen willekeurige eerste treffer. Gebruik bij een brede dorpsvraag een herkenbaar, openbaar gelegen adres bij een woonstraat en vermeld de keuze.
2. Kies een nieuwe korte naam per gebied en meetmoment. Gebruik bijvoorbeeld --straal 150 --bgt --daken voor een vierkant van 300 m. Een hele woonplaats vraagt veel meer data. Bij een onderbroken download herhaal je exact dezelfde opdracht. Hergebruik geen onvolledige cache als volledige bron. De scan houdt het gekozen punt als lokale oorsprong.
3. Controleer info, controle, dakcontrole, zonderEigenWegas en de panden met binnen=false. Tel de unieke tekst-ID’s en rapporteer apart het aantal binnen de grens, het aantal weergegeven volumes en het aantal gekoppelde woonadressen. Bij een uitsnede kan een as of een gekoppeld gebouw buiten de rand liggen.
4. Genereer met tools/maak.py de zelfstandige HTML. Kijk in de browser naar een kruispunt en twee panden, test Assen en Straatniveau. Meld afzonderlijk welke visuele controles niet zijn uitgevoerd. Geef het pad en het resultaat met bronbeperkingen. Houd spelintegratie en eventuele publicatie apart.
