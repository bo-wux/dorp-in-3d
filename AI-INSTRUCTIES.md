# Bouw je eigen dorp met AI

Deze gids hoort bij de kaartloze editie van **Dorp in 3D**. Hij is geschreven voor de persoon die de opdracht geeft én voor de AI die het werk uitvoert. Het eerste doel is een buurt die je kunt doorrijden, met een pand dat je in het beheerportaal kunt terugvinden. Daarna kun je straat voor straat de herkenbaarheid verbeteren.

## 1. Begin hier

Pak de zip uit. Open de map **Dorp-engine** in een AI-programmeeromgeving die lokale bestanden kan bewerken en opdrachten kan uitvoeren. Controleer of je daar `AGENTS.md`, `START.md` en `start.mjs` ziet. Kopieer de volgende opdracht en vervang de tekst tussen vierkante haken.

> Lees AGENTS.md, START.md en AI-INSTRUCTIES.md in deze map. Bouw een lokaal speelbare buurt rond **[straat, huisnummer, postcode en plaats]**. Begin met een vierkant van **300 bij 300 meter**. Zoek het adres op, controleer de woonplaatscode en het RD-punt en gebruik BAG, NWB, BGT en 3DBAG. Werk in een aparte proefkopie als hier al een andere kaart staat. Behoud mijn eerdere wijzigingen. Maak de scan, controleer hem en importeer de kaart in de proef. Start het spel en controleer of ik kan rijden, uitstappen en het gekozen pand via Beheer → Stratenkaart kan bekijken. Maak een werklijst voor de straat. Beschrijf welke gebouwen geschat zijn en wat je daadwerkelijk hebt getest. Geef me de lokale links en de locatie van de bestanden. Publiceer niets.

**Als je alleen een plaatsnaam hebt**, voeg dan toe “Kies zelf een herkenbare kruising met woonhuizen in het centrum. Vermeld het gekozen adres en waarom het geschikt is.” Bij een dubbelzinnige plaatsnaam helpt de gemeente of postcode.

**Als de AI alleen kan chatten**, geef haar deze gids en START.md. Vraag om de opdrachten één voor één en plak de terminaluitvoer terug. Een AI zonder toegang tot jouw bestanden kan wel code schrijven en de uitkomst beoordelen. Laat haar ontbrekende controles benoemen. Deel geen beheerwachtwoord of complete privémap.

**Kies de juiste omvang.** Voor één woning is ook context nodig van de buren en de overkant. Voor een hele plaats is het nuttig eerst één proefvak te beoordelen. Als de opdracht het hele dorp omvat, leg dan ook vast welke delen na de proef nog volgen. Een proefvak alleen is dan een tussenresultaat.

## 2. Bepaal wat de opdracht mag veranderen

| Vraag van de gebruiker | Wat de AI oplevert | Wat er met het actieve spel gebeurt |
|---|---|---|
| “Hoe staat het ervoor?” | Tellingen, aanwezige bestanden, open punten en teststatus | Geen wijzigingen |
| “Maak een voorbeeld” | Nieuwe scan, losse HTML en werklijst | Kaart blijft staan |
| “Bouw een speelbare proef” | Geïmporteerde proef in een eigen spelmap, met lokale links | Bestaand project blijft behouden |
| “Werk mijn kaart bij” | Versie met correcties, back-up, import en hertest | Actieve kaart verandert |
| “Maak een pakket om te delen” | Schone zip en test vanuit een nieuwe uitpakmap | Geen publicatie |

Leg per bouwronde de plaats, straat, afbakening, gevraagde wijzigingen en acceptatiecriteria vast. Houd dit kort. Als het doel duidelijk is, voer de opdracht uit. Vraag alleen ontbrekende informatie die de uitkomst echt beïnvloedt, zoals welke van twee gelijknamige straten bedoeld is.

### Wie doet welk werk?

| Onderdeel | Begin hier |
|---|---|
| Adres, scan en dekking | `skills/dorp-in-3d/SKILL.md`, `tools/zoek.py`, `tools/dorpscan.py` |
| Gevelobservaties en kleurenproef | `skills/straatcontrole/SKILL.md`, `tools/werklijst.py`, `tools/maak.py` |
| Tuin, zijstraat, overkant en straatmeubilair | `skills/dorpsbouw/references/detailronde.md` |
| Actieve wereld en pandviewer | `importeer.mjs`, `site/bouwlaag.json`, `src/kaart.js` |
| Looproute, botsingen, starten en rijden | `src/speel.js`, `src/player.js`, `motion.mjs`, `src/spelersauto.js` |
| Portaal en livekaart | `site/beheer.html` bevat ook scripts voor de tabs. `site/beheer.js` regelt onder meer aanmelden, livegegevens en meldingen. |
| Server en registratie | `start.mjs`, `server.mjs`, `registratie.mjs`, `meldingen.mjs`, `samen-server.mjs` |

De lokale skillbestanden kun je direct laten lezen. De originele bouwrondes uit Langenboom gebruiken aanvullende registers en scripts. In deze editie vervult een nieuwe scanmap met een werklijst, een aparte correctielaag en een proefimport die rol.

## 3. Van een adres naar een rijdende proef

**Begeleide route.** Volg de installatie in START.md en gebruik `tools/buurt.py` als je samen met de gebruiker één klein gebied maakt. Laat de volledige PDOK-treffer zien. Kies alleen een gecontroleerde exacte match. Het volgnummer kan veranderen. Lees de gegenereerde `START-HIER.md` en bewaar de werklijst in dezelfde scanmap. Een volgende run gebruikt `--hervat` en schrijft bestaande notities niet over. Gebruik bij een omgeving zonder invoermogelijkheid de losse opdrachten hieronder. Voer de twee routes niet onder dezelfde naam uit.

Dit voorbeeld gebruikt Kerkstraat 1 in Mill. De opdrachten zijn voor Windows PowerShell, vanuit de uitgepakte engine. Vervang voor een andere plek ook de code, beide coördinaten en alle verwijzingen naar de rondenaam. Controleer na iedere opdracht de uitvoer. Ga bij een fout geen ontbrekend resultaat simuleren.

### 3.1 Controleer de uitgangssituatie

```powershell
node -v
py -3.12 --version
py -3.12 -X utf8 tools/kaartcontrole.py
```

De engine is getest met Node 22.22.0 en Python 3.12. De kaartcontrole gebruikt alleen de standaardbibliotheek. Op een verse kopie verwacht je `oefenterrein: true`, nul panden en nul wegvakken. Staat er al een gebied, leg dan de naam en tellingen vast. Bewaar ook het originele bronbestand en eventuele correcties.

Voor alleen spelen volstaat Node met ingebouwde SQLite. Voor een nieuwe scan gebruik je een Python-omgeving. Hergebruik een werkende installatie. Bij een eerste installatie gebruik je de volgende opdrachten.

```powershell
py -3.12 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py -X utf8 tools/zoek.py "Kerkstraat 1 Mill"
```

In een nieuw PowerShell-venster zet je `$py` opnieuw. De adreszoeker stuurt de zoektekst naar PDOK. Controleer de volledige naam en postcode van de treffer. Kerkstraat 1, 5451BM Mill gaf in de voorbeeldronde woonplaatscode `1976` en RD-punt `182314 410948`. Gebruik de actuele treffer voor je eigen opdracht.

### 3.2 Scan en lees de kwaliteit uit

```powershell
& $py -X utf8 tools/dorpscan.py 1976 --punt 182314 410948 --straal 150 --bgt --daken --naam mill-01
$laag = "data/dorpscans/mill-01/bouwlaag.json"
& $py -X utf8 tools/kaartcontrole.py $laag
& $py -X utf8 tools/werklijst.py $laag --straat "Kerkstraat" --uit mill-01-kerkstraat.md
& $py -X utf8 tools/maak.py mill-01
```

Controleer de volgende uitkomsten.

- `--straal 150` betekent 150 meter naar elke kant. Het vierkant wordt aan de woonplaatsgrens afgekapt. Toegestane halve zijden lopen van 50 tot 400 meter. De bronmap bevat ook een marge voor koppelingen.
- `--bgt` levert de bestaande wegdelen op niveau nul in een proefvak. Zonder die optie tekent de viewer stroken met geschatte breedte. `--daken` vraagt de modellen bij 3DBAG op. Ontbrekende modellen blijven als eenvoudige volumes zichtbaar.
- `kaartcontrole.py` geeft exitcode 1 bij gevonden fouten, bijvoorbeeld een dubbele BAG-code, een afwijkend totaal of een onleesbaar bestand. Los de oorzaak op vóór import. Onder `aandacht` staan onzekerheden die een beoordeling vragen. De controle beoordeelt geen foto's, oriëntatie, terreincontact of rijgedrag.
- Vergelijk `uniekePanden` met `telling.panden`. Het eerste getal omvat ook gekoppelde panden waarvan het zwaartepunt buiten het gebied ligt. Het verschil staat bij `randpanden`. Controleer ook het aantal adressen per pand. Eén gebouw mag meer dan één adres hebben.
- `controle` bevat onder meer onduidelijke koppelingen. `dakcontrole` noemt woonpanden zonder passend 3D-model. `info.zonderEigenWegas` kan duiden op een voetpad, grensgeval of afwijkende straatnaam. Kijk eerst op de kaart.
- Open `data/dorpscans/mill-01/index.html` voor de losse maquette. Zoek een rij woningen, een los gebouw en een kruising. Vergelijk met de situatie die je op basis van de bronnen verwacht.

De eerdere Mill-proef had 230 zwaartepunten binnen de grens, 234 getekende gebouwen, 220 passende modellen en 14 schattingen. Dat is een rekenvoorbeeld. Andere brondata mogen andere aantallen geven.

### 3.3 Importeer, start en herstel

**Let op het verschil tussen het zoekpunt en een woonadres.** PDOK kan een geldig middelpunt vinden dat niet aan een woonadres in de scan is gekoppeld. In de Mill-proef was Kerkstraat 1 het middelpunt. Voor het testen van de pandviewer gebruikten we Kerkstraat 10 met BAG-code `0815100000001867`. Neem bij een nieuwe scan een voorbeeld uit de eigen werklijst. Een gedeeltelijke zoektreffer is geen bewijs dat je het juiste huis hebt. Controleer het volledige adres en de BAG-code in de viewer.

Voer dit uit in de bedoelde proefmap. Stop een eigen testserver vooraf. De import bewaart de actieve en eerdere kaart als die bestaan in `backups/`. Bewaar ook je eigen beginsituatie bij de ronde.

```powershell
$ronde = "werk/mill-01"
New-Item -ItemType Directory -Path $ronde -ErrorAction Stop
Copy-Item site/bouwlaag.json "$ronde/voor.json" -ErrorAction Stop
if (Test-Path vorige-kaart.json) { Copy-Item vorige-kaart.json "$ronde/eerdere-backup.json" }
node importeer.mjs data/dorpscans/mill-01/bouwlaag.json
& $py -X utf8 tools/kaartcontrole.py
node start.mjs
```

Als de werkmap al bestaat, kies een nieuwe rondenaam voor de back-up. Open het adres uit de terminal. Standaard zijn dat [spel](http://127.0.0.1:18780/), [beheer](http://127.0.0.1:18780/beheer) en [panden](http://127.0.0.1:18780/panden.html). Gebruik een tweede terminal voor andere opdrachten. Bij een bezette poort kun je vooraf `$env:PORT='18781'` instellen.

Test de gekozen straat in de startlijst. Het spel kiest vrije middelpunten van wegsegmenten. Een geselecteerde straat garandeert geen start vóór het gekozen huis. Bij de juiste woning stap je uit en vergelijk je het model met het pand in beheer.

**Herstel bij een verkeerde import.** Stop je proefserver. Gebruik `node importeer.mjs werk/mill-01/voor.json` bij een eerdere gevulde scan. Was de uitgangssituatie het lege oefenterrein, gebruik dan `node importeer.mjs --leeg`. De importer toont ook herstelopdrachten voor de gedateerde kopieën in `backups/`. Kies de kopie met `actief` voor de situatie direct vóór de laatste import. Herhaal de controle en start opnieuw. Een codewijziging vraagt daarnaast afzonderlijk herstel van de broncode en de bundel.

## 4. Maak het dorp herkenbaar

### Waarnemingen vastleggen

Werk eerst één huis en een afwijkende hoekwoning uit. Bewaar per pand een rij per zichtbare zijde. Gebruik een eigen foto, geoorloofde bron of een concrete beschrijving van de gebruiker. Vermeld de opnamedatum als die bekend is. Maak een onderscheid tussen deze vier statussen.

| Status | Voorbeeld | Vervolg |
|---|---|---|
| Gemeten | Dakvlak uit 3DBAG past bij de BAG-contour | Controleer de dakrand op een schuine opname |
| Gezien | Twee ramen links van de deur op de voorfoto | Meet de positie ten opzichte van een vaste hoek |
| Afgeleid | De goot lijkt even hoog als bij het buurpand | Leg de aanname en reden vast |
| Onbekend | Zijmuur achter een haag | Behoud bestaand werk en vraag zo nodig om een extra aanzicht |

Een berekend kijkpunt, een modelrender of een huisnummer bewijst geen raamindeling. Zet de zichtstatus per zijde. Ga bij een hoekpand werkelijk de zijstraat in. Kijk vanaf de overkant naar de zijwand en verderop terug naar de hoek. Controleer achterom, garage, zijpad en de plek waar een lage haag overgaat in een schutting.

### Bouwvolgorde per straat

1. **Ligging en dak.** Vergelijk voorgevelrooilijn, nokrichting, aanbouw, garage en gedeelde muren. Controleer bij een woningblok welke adressen bij dezelfde BAG-code horen.
2. **Vrije gevels.** Teken eerst plint, verdiepingslijnen, portiek en grote raamgroepen. Leg per wand een linkeranker vast, gezien vanaf de straat. Controleer spiegeling per huis. Voeg daarna kozijnen, vensterbanken, lateien, goten en regenpijpen toe.
3. **Erf.** Volg de looplijn van voordeur tot stoep en de rijlijn van garage tot rijbaan. Plaats pas daarna heggen, bomen, hek en brievenbus. Laat de poort kunnen draaien.
4. **Openbare ruimte.** Controleer verlaagde stoepranden, tegelrichting, bermen en kolken. Plaats een gedeelde lantaarnpaal of bank één keer. Controleer de leesrichting van borden en de vrije ruimte om obstakels.
5. **Omgeving.** Vergelijk buren en overkant. Rijd in twee richtingen en loop terug. Herhaal bij avondlicht. Bewaar dezelfde camerastandpunten voor de vergelijking na elke correctie.

### Rekenvoorbeeld voor een raam

Een rechte gevel van 8,40 m beslaat na perspectiefcorrectie 840 pixels. Een raam van pixel 120 tot 300 is 1,80 m breed. Het midden ligt 2,10 m vanaf links. Gebruik voor de verticale maat een referentie op hetzelfde vlak. Houd erkers en terugliggende deuren apart. Laat een programmeeragent eerst controleren of de opening binnen de wand valt en geen deur of buurraam overlapt.

## 5. Van correctie naar zichtbaar resultaat

### Kleuren en hoogte

Maak buiten `site/` een bestand `stijl.json`. Gebruik de eigen BAG-codes uit de werklijst. De volgende voorbeeldcode is fictief en moet worden vervangen.

```json
{
  "0000000000000001": {
    "steen": "#a4664b",
    "dak": "#4d555b"
  }
}
```

De sleutels `steen` en `dak` bevatten een hexkleur. Alleen bij een geschat model mag ook `hoogte` worden ingevuld, in meter van 1 tot 100. De export in de engine behoudt de bestaande stijl en vervangt per pand alleen de opgegeven velden. Gebruik steeds de bouwlaag met het recentste handwerk.

```powershell
& $py -X utf8 tools/maak.py mill-01 --stijl stijl.json --uit mill-01-kleur.html
```

Open de proef, kies het pand en controleer de wijziging. Voor een actieve spelwijziging voeg je de gevalideerde correcties samen met de bestaande `stijl` op het hoogste niveau van een **kopie** van de bouwlaag. De volgende opdracht schrijft een nieuw bestand en laat andere bestaande kleurkeuzes intact. Gebruik als invoer de versie met het recentste handwerk. Voer de opdracht pas uit nadat de stijlproef met diezelfde bron is gelukt.

```powershell
node -e "const f=require('node:fs'), lees=p=>JSON.parse(f.readFileSync(p,'utf8').replace(/^\uFEFF/,'')), d=lees(process.argv[1]), s=lees(process.argv[2]); d.stijl=d.stijl||{}; for(const [id,v] of Object.entries(s)) d.stijl[id]={...d.stijl[id],...v}; f.writeFileSync(process.argv[3],JSON.stringify(d),{flag:'wx'})" data/dorpscans/mill-01/bouwlaag.json stijl.json mill-01-kleur.json
& $py -X utf8 tools/kaartcontrole.py mill-01-kleur.json
```

Controleer het verschil met de bron. Alleen de bedoelde stijlvelden mogen veranderen. Importeer na de back-up met `node importeer.mjs mill-01-kleur.json` en herstart de proef. Vergelijk het pand in het spel én in het portaal. Bewaar `stijl.json` voor de volgende bronupdate. Controleer bij die update of de BAG-code nog bestaat en of het pand inmiddels een echt dakmodel heeft.

### Geometrie, terrein en spelcode

De stijl-JSON ondersteunt geen raamindelingen, tuinen of echte deuropeningen. Voor zulke wensen moet de AI de engine uitbreiden.

- **Coördinaten.** Bij een nieuwe scan is het gekozen RD-punt de lokale oorsprong. Bereken `x = oost − oost0` en `z = noord0 − noord`. Tien meter naar het noorden verlaagt z dus met tien. In de bronringen staat `[x,z,y]`, in Three.js `[x,y,z]`. De viewer neemt de laagste hoogte per model als basis. Houd daar rekening mee bij het toevoegen van terrein.
- **Opbouw.** `src/kaart.js` tekent de wereld en de pandviewer. Gebruik een aparte module voor nieuwe gevels. Leg wijzigingen vast per BAG-code en vrije wand. Een vlaknummer kan na een nieuwe scan veranderen. Controleer dus ook eindpunten, lengte en buitenzijde. Laat het oorspronkelijke model werken als er geen extra gegevens zijn.
- **Ramen en deuren.** Bereken de wandrichting van linkerhoek A naar rechterhoek B. Plaats een raam op A plus de afstand maal de genormaliseerde richting. Controleer met een punt net buiten de wand of de normaal naar buiten wijst. Geef glas en kozijn een verschillende diepte. Een getekende deur blijft dicht voor de speler zolang de botsingscontrole de volledige contour blokkeert.
- **Botsingen.** Controleer `bezet`, `raakt` en de loopfunctie in `src/speel.js`. Pas een doorgang lokaal aan. Test links en rechts van de opening, de drempel, teruglopen en de camera. Laat de rest van de muur gesloten.
- **Terrein.** AHN, orthofoto’s en individuele erven zitten niet automatisch in deze scan. Voeg voor terrein eerst een gemeenschappelijk hoogteveld toe. Grond, gebouwvoeten, speler, wielen, camera en botsingen moeten dezelfde hoogte gebruiken. Controleer een helling en de grens tussen twee vakken.
- **Prestaties.** Meet dezelfde route op dezelfde computer. Noteer laadtijd, beeldtijd en aantal tekenopdrachten voor en na. Deel herhaalde materialen en geometrie. Voeg detail voor grote gebieden in stappen toe. De basisengine laadt de volledige scan tegelijk.

Gebruik voor bronwijzigingen de projectversies uit de lockfile. `npm ci` installeert de afhankelijkheden opnieuw en vervangt een bestaande `node_modules`. Doe dit in de ontwikkelkopie als de juiste pakketten er nog niet staan.

```powershell
npm ci
npm run build
```

Controleer `site/game.js` na de bouw. Bewerk de gegenereerde bundel niet rechtstreeks. Houd `site/index.html` en `site/spel.html` bij dezelfde bediening gelijk. De zelfstandige export gebruikt `tools/kijker.js`, `tools/kijker.min.js` en `tools/sjabloon.html`. Als je daar ook een wijziging wilt zien, pas die viewer afzonderlijk aan en bundel vanuit de enginehoofdmap met `npx esbuild tools/kijker.js --bundle --minify --outfile=tools/kijker.min.js`. Genereer daarna een nieuwe HTML.

## 6. Beheer en spel testen

Gebruik voor een beheerproef een schone, lokale testmap met eigen registraties. De eerste start maakt `prive/beheer.txt` aan. Gebruik de sleutel alleen in het inlogveld of via een lokale test die hem geheim houdt. Neem de sleutel nooit op in een verslag. Voer een foutmelding alleen op een eigen testserver in.

| Proef | Handeling | Waarneembaar resultaat |
|---|---|---|
| Lege start | Start een schone uitpakmap | Oefenterrein zichtbaar, nul echte panden, rijden werkt |
| Import | Vergelijk kaartcontrole vóór en na | Verwachte plaats, unieke panden en wegvakken kloppen |
| Beheer | Open /beheer zonder sessie, log in en later uit | Voor en na de sessie blijft het beheerpaneel verborgen |
| Zoeken | Zoek op straat, huisnummer en volledige BAG-code | Lijst en kaart reageren. Hele kaart maakt de selectie ongedaan |
| Gedeeld pand | Kies twee adressen met dezelfde BAG-code als die er zijn | Beide openen hetzelfde bouwvolume |
| Viewer | Kies een adres en daarna een ander pand | De gekozen BAG-code en het uitgelichte model veranderen mee |
| Rit | Kies de straat, rijd met W, rem, stap bij stilstand uit met F | Snelheid verandert, de speler kan lopen en weer instappen |
| Kaart | Open M, kies een andere bestemming, gebruik R | Auto start vrij op een weg en herstel werkt |
| Licht en mobiel | Wissel dag en avond. Probeer smal scherm en aanraakbediening | Geen onbereikbare knoppen of onleesbare panelen |
| Multiplayer | Open twee tabbladen met verschillende namen | Beide spelers zien elkaar. In beheer zijn twee posities zichtbaar |
| Melding | Meld in de proef een herkenbaar testprobleem met beeld | Beheer toont de melding, positie en het spelbeeld. Oplossen en heropenen werken |

Schrijf bij elke relevante proef de status en het concrete bewijs. Gebruik **niet van toepassing** als de testgegevens ontbreken, bijvoorbeeld bij een kaart zonder gedeelde panden. Een geslaagde HTTP-aanvraag zegt niets over WebGL. Een test op desktop zegt niets over een echte telefoon.

### Problemen oplossen

| Symptoom | Eerst onderzoeken |
|---|---|
| Geen exacte treffer | Controleer postcode, toevoeging, plaatsnaam en gemeente. Kies geen willekeurige eerste treffer. |
| Download onderbroken | Herhaal dezelfde opdracht met dezelfde naam en opties. Controleer bij herhaald falen welke bronpagina ontbreekt. |
| Geen panden of wegen | Controleer RD-volgorde en grens. De scanner verwacht woonadressen én benoemde rijbanen. Een bosgebied vraagt andere selectiecode. |
| Alle daken zijn vlak | Controleer `--daken`, de gedownloade modellen en de overlaptest in `bouwdaken.py`. De grens van 66% is een grove vergelijking. |
| Adres ontbreekt in de straatlijst | Zoek op pandcode. Bekijk de adreskoppeling en straatnaam. Een schuur kan geen woonadres hebben. |
| Een straat verschijnt in beheer maar ontbreekt als startpunt | Controleer de vrije segmentmiddelpunten en botsingscontouren in `src/speel.js`. |
| Oude kaart blijft zichtbaar | Controleer poort, draaiende projectmap en de door de browser geladen `bouwlaag.json`. Herlaad na de import. |
| Nieuwe gevel alleen zichtbaar in HTML | Controleer of je de losse export of de actieve spelbron hebt aangepast. Vergelijk bestandspaden en bouw de juiste bundel. |
| Beheer toont geen spelers | Controleer of beide gebruikers Multiplayer kozen en al een positie hebben. De kaartloze editie registreert geen solospelers. |
| Kaart hapert of browser sluit | Test een kleiner vak en vergelijk geheugengebruik en tekenopdrachten. Bewaar de grote scan apart. |

## 7. Uitbreiden naar een heel dorp

Maak per straat een voortgangsregel met aantal panden, gecontroleerde aanzichten, gewijzigde modellen, open twijfels en laatste testdatum. Groepeer vergelijkbare woningen. Controleer per groep ten minste een tussenwoning en een afwijkend uiteinde voordat je een bouwrecept hergebruikt.

Voor de hele BAG-woonplaats laat je `--straal` en `--bgt` weg. Bijvoorbeeld `& $py tools/dorpscan.py 1976 --punt 182314 410948 --naam mill-vol-01`. Voeg `--daken` toe als de grotere download gewenst is. Deze opdracht levert geen complete BGT-weglaag. Volledige dekking met BGT vraagt aanvullend werk, bijvoorbeeld ophalen en samenvoegen per tegel.

Voeg twee scans nooit blind samen. Reken eerst de lokale punten terug naar RD en daarna naar één gemeenschappelijke oorsprong. Doe dit voor contouren, wand- en dakringen, kaartgrens, wegen en wegdelen. Ontdubbel panden op BAG-ID en controleer doorsneden wegstukken. Herbereken de tellingen. Test de aansluiting vanuit beide richtingen. Voor een gebied buiten Nederland zijn vervangende databronnen en een aangepaste importer nodig.

## 8. Opleveren en de volgende sessie starten

Bewaar een kort verslag buiten de webmap, bijvoorbeeld in `werk/mill-01/OVERDRACHT.md`. Gebruik dit invulmodel.

```markdown
# Overdracht · [plaats en ronde]

- Gevraagd resultaat en afbakening
- Actieve spelmap en lokale URL
- Bronbestanden, meetmoment, woonplaatscode, oorsprong en straal
- Voorversie, correcties en herstelopdracht
- Panden binnen de grens, randpanden, adressen, 3D-modellen en schattingen
- Gewijzigde bestanden en wat er in beeld is veranderd
- Bekeken adressen, zijstraten en standpunten
- Onzekerheden en ontbrekende bronnen

| Test | Status | Bewijs of foutmelding |
|---|---|---|
| Kaartcontrole | | |
| Spel en rit | | |
| Stratenkaart en pand | | |
| Overige gevraagde tests | | |

## Eerstvolgende concrete stap
[Adres of bestand, gewenste wijziging en controle.]
```

Maak voor een deelbare engine een aparte schone uitpakmap. Gebruik de oorspronkelijke distributie als basis en neem alleen bedoelde wijzigingen mee. Controleer de archieflijst op `backups/`, `prive/`, `data/`, `werk/`, sleutels, logs, testfoto’s, persoonlijke correcties, back-ups, `vorige-kaart.json`, `.venv/` en `node_modules/`. Vergeet de basiskaart niet. Alleen `--leeg` uitvoeren laat een kopie van de oude kaart achter. Controleer ook los gegenereerde HTML-bestanden waarin een volledige kaart kan zijn ingebed. Behoud bronvermeldingen en licenties. Test de uiteindelijke zip vanuit een nieuwe map.

## 9. Opdrachten om los te kopiëren

Vervang de blokhaken. Geef één opdracht per bouwronde en voeg alleen de relevante foto’s of notities toe.

**01 · Project overnemen**

> Lees AGENTS.md, START.md en de laatste overdracht. Vergelijk ze met de huidige bestanden en draai de kaartcontrole. Vertel welke kaart actief is, wat al werkt, welke onderdelen elders zijn beschreven en wat nog ontbreekt. Laat de bestanden ongewijzigd.

**02 · Een straat inventariseren**

> Gebruik de straatcontrole voor [straat, plaats]. Maak een nieuwe werklijst per uniek BAG-pand. Houd alle gekoppelde adressen zichtbaar. Zoek ook schuren zonder adres, hoekpanden en vrije zijwanden. Geef per pand aan welk bewijs nog nodig is.

**03 · Eén huis nauwkeurig uitwerken**

> Werk [adres] uit op basis van [foto’s en notities]. Controleer eerst BAG-code, buren, dakvorm en entreezijde. Maak een tabel met maten, bron, zekerheid en voorgestelde wijziging. Bouw de onderbouwde correcties in een proefkopie. Toon vóór en na vanaf dezelfde drie standpunten en vermeld wat verborgen blijft.

**04 · Een hoek controleren**

> Controleer [adres] vanaf [straat A] én vanuit [straat B]. Beschrijf de vrije kopgevel, zijtuin, achterom, inrit en overgang naar de stoep. Kijk terug vanaf voorbij de hoek. Markeer ontbrekend zicht expliciet. Controleer of de auto de bocht kan nemen en de speler vrij kan passeren.

**05 · Een huizenrij bouwen**

> Groepeer [huisnummers] op breedte, bouwvorm, dak en raamritme. Werk eerst een referentiewoning en een eindwoning uit. Pas daarna het recept toe per BAG-code. Leg uitzonderingen vast voor spiegeling, deuren, aanbouwen en tuinen. Controleer de hele rij vanuit beide richtingen.

**06 · Rijbaan, stoepen en bermen uitwerken**

Kies een kort stuk tussen twee kruisingen. Voeg als het kan foto’s uit beide richtingen toe en vermeld waar je stond. Ik vroeg de AI vaak opnieuw naar dezelfde straat te kijken. Per ronde gaf ik aan wat al klopte en waar ik nog een verschil zag.

> Werk [straat, plaats] van [beginpunt] tot [eindpunt] zo nauwkeurig mogelijk uit in een proefkopie. Vergelijk de BGT met mijn foto’s en notities. Bekijk links en rechts apart, gezien vanaf het beginpunt.
> 
> Volg eerst de breedte, bochten en bestrating van de rijbaan. Laat zijstraten goed aansluiten. Werk daarna per kant uit waar de stoep begint en ophoudt, waar de stoeprand daalt bij een oprit en waar gras, grind of een sloot langs de weg ligt. Laat een berm doorlopen tot aan de inrit. Voeg alleen een stoep toe waar je die kunt onderbouwen.
> 
> Behoud de huizen en eerder goedgekeurde details. Rijd het stuk in beide richtingen, loop langs de stoep en test de inritten. Toon vóór en na vanuit dezelfde posities. Meld wat je hebt geschat en wat je niet kon testen.

Geef na je proefrit één gerichte correctie, bijvoorbeeld “De bocht klopt nu. Laat die zo. Rechts na de kruising loopt de stoep te ver door. Laat hem bij de laatste oprit eindigen en trek de grasberm vanaf daar door tot de volgende zijweg.”

Vraag pas daarna om de losse details.

> Lees de detailronde. Controleer [straatvak] van gevel tot rijbaan. Werk zichtbare stoepen, verlaagde banden, kolken, hagen, lichtmasten, borden, paaltjes, bankjes en kasten uit. Controleer de overkant. Voorkom dubbele objecten en test de looplijn.

**07 · Een beheerfunctie uitbreiden**

> Voeg [functie] toe aan het bestaande beheerportaal. Hergebruik de actieve bouwlaag en de bestaande aanmelding. Behoud straatfilter en selectie waar dat logisch is. Test een lege kaart, twee adressen op één pand, een onbekende zoekterm en een smal scherm. Controleer dat uitloggen het beheerscherm sluit.

**08 · Een fout uit het spel oplossen**

> Reproduceer [fout] op [plek] in een afzonderlijke proef. Leg de invoer en het verwachte gedrag vast. Herstel de oorzaak in de bron, bundel indien nodig en herhaal exact dezelfde test. Controleer ook een naburig pand en het oefenterrein.

**09 · Prestaties verbeteren**

> Meet op [route] laadtijd, beeldtijd en tekenopdrachten bij dezelfde camera en resolutie. Onderzoek welk onderdeel de meeste tijd kost. Voer één gerichte verbetering uit en herhaal de meting. Meld de cijfers en eventuele zichtbare nadelen.

**10 · Een bouwronde afronden**

> Vergelijk de opdracht met het zichtbare resultaat. Controleer spel, beheer en pandviewer. Noteer per proef wat geslaagd, mislukt of niet uitgevoerd is. Maak een overdrachtsbestand met herstelpad en meteen uitvoerbare vervolgstap. Laat alle sleutels en spelersgegevens uit het verslag.

**11 · Een schone distributie maken**

> Maak een nieuwe zip met mijn enginewijzigingen, de handleidingen en de skills. Houd de actieve kaart en mijn werkmap intact. Controleer het archief op privégegevens en ingebedde kaarten. Pak de zip in een nieuwe map uit en test het lege oefenterrein en de eerste beheerlogin. Publiceer niets.

**12 · Een model beoordelen**

> Lees AGENTS.md en hoofdstuk 10 van AI-INSTRUCTIES.md. Beoordeel [modelbestand en bronpagina] voor [rol in het spel]. Controleer maker, licentie, bewerkingen en of ik het bestand mag meeleveren in een openbare engine-zip. Noteer ontbrekend bewijs. Inventariseer afmetingen, materialen, texturen, onderdelen, skelet en animaties. Geef de eenvoudigste werkende aanpak, de verwachte knelpunten en de namen van de te wijzigen bestanden. Wijzig nog niets.

**13 · Een auto toevoegen**

> Lees AGENTS.md en hoofdstuk 10 van AI-INSTRUCTIES.md. Werk in een proefkopie. Voeg [bestand] van [bron] eerst als stilstaande auto toe op [plek]. Behoud de bestaande garage. Controleer schaal, rijrichting, wielcontact en materiaal in daglicht. Toon voor-, zij- en achteraanzicht. Maak de auto daarna bestuurbaar als de onderdelen dat toelaten. Test sturen, remmen, achteruitrijden, verlichting, in- en uitstappen en botsingen. Leg vast wat nog ontbreekt. Werk de bronvermelding bij. Publiceer niets.

**14 · Een personage toevoegen**

> Lees AGENTS.md en hoofdstuk 10 van AI-INSTRUCTIES.md. Maak in een proefkopie een extra speelbaar personage op basis van [bestand of bestaand personage]. Behoud de andere keuzes. Controleer skelet en kleding voordat je bewegingen koppelt. Test stilstaan, lopen, rennen, springen en in- en uitstappen. Bekijk de voeten vanaf de zijkant en de handen bij het stuur. Toon wat je hebt getest en waar het model nog door kleding of de auto heen gaat. Werk de bronvermelding bij. Publiceer niets.

**15 · Een model opnieuw controleren**

> Vergelijk [model] met [referentie] vanuit dezelfde hoek en op dezelfde afstand. Behoud [wat al klopt]. Herstel alleen [concreet verschil]. Herhaal de proef op korte en grote afstand en in twee spelvensters. Vergelijk laadtijd en beeldtijd met de vorige versie. Geef beelden van vóór en na, de testresultaten, open punten en de stappen om de wijziging terug te draaien.

**16 · Een hoekhuis van opzij bekijken**

> Bekijk [hoekpand] vanaf de voorkant, vanuit elke zijstraat en schuin terug vanaf voorbij de hoek. Zet de camera echt op een andere plek. Vergelijk met de beschikbare referenties. Noteer per kant wat je ziet, wat je schat en wat verborgen blijft. Werk de vrije zijgevel, garage en toegang uit. Laat de goedgekeurde voorkant intact. Toon voor en na vanuit dezelfde posities.

**17 · Een kruising berijdbaar maken**

> Controleer bij [kruising] de rijbaan, stoepranden, middengeleider en vrije doorgang aan beide kanten. Baseer de vorm op beschikbare beelden en wegvlakken. Maak zichtbaar wat nog onzeker is. Controleer of de botsingsgrens bij de zichtbare rand ligt. Rijd langzaam vanuit beide richtingen en test ook de afslag met een brede auto.

**18 · Een plein en de tuinen eromheen**

> Volg bij [plein] de looproute vanaf de overkant tot aan de ingang. Vergelijk bestrating, bomen, hagen, paaltjes, bankjes en aansluitende erven. Plaats gedeelde objecten één keer. Behoud doorgangen en controleer de zichtlijn op ooghoogte. Test de route lopend. Geef aan welke informatie ontbreekt.

**19 · Een tweede buurt toevoegen**

> Vergelijk [bestaande kaart] en [nieuwe buurt] eerst zonder import. Lees de RD-oorsprong van beide scans uit de brongegevens. Stop als die ontbreekt. Reken één gedeeld punt na, vergelijk overlappende BAG-codes en controleer wegverbindingen en hoogtes. Maak een samenvoegplan met een herstelstap. Laat beide originele kaarten intact.

**20 · Een trage wereld onderzoeken**

> Meet [route] vanaf een koude start en herhaal de rit met dezelfde camera. Noteer apparaat, resolutie, tijd tot de eerste bestuurbare auto, beeldtijd en zichtbare haperingen. Vergelijk solo met twee spelers. Kies één oorzaak en test één wijziging in een proefkopie. Controleer na afloop ook gebouwen in de verte, de terugrit en de bediening op een klein scherm.

**21 · Een bestaand dorp naar engine 1.2.0 overzetten**

> Lees START.md en vergelijk mijn map met de nieuwe release. Werk in een tweede map. Inventariseer kaart, stijlen, bronwijzigingen, modellen en menu’s. Valideer een kopie van mijn bouwlaag vóór de import. Zet handwerk gericht over, zonder oude bundel of beheersleutel. Test rijden, uitstappen, kaartzoom en een exact adres in beheer. Controleer met twee testspelers de naamfilter, Naam wijzigen, Meespelen en opnieuw verbinden. Probeer Automatisch en Ultra en controleer of je na beeldherstel verder kunt. Bewaar de oude map als herstelpunt. Rapporteer conflicten, verschillen en overgeslagen tests.

**22 · Een update tijdens multiplayer testen**

> Open twee spelvensters in een geïsoleerde proefmap. Noteer spelersnummers, voertuig, lak, zicht, locatie en dagstand. Laat één persoon uitstappen. Wijzig de wijzigingstijd van site/game.js in de proefmap. Wacht tot de update en het aftellen voorbij zijn. Controleer per tabblad of de speler op dezelfde plek terugkomt, de auto stilstaat en er geen dubbel spelersnummer is. Test daarna een afwijkende kaart en een ongeldige bestemming. Deel geen sessiesleutels of opslaginhoud.

## 10. Auto’s en personages toevoegen

Gebruik dit hoofdstuk ook als je alleen een ander voertuig of personage wilt. Een nieuwe kaartscan is daarvoor overbodig. Maak een kopie van de engine en test eerst de meegeleverde modellen op het oefenterrein. Kies één nieuw model per ronde en noteer welke bestaande keuze als vergelijking dient.

### 10.1 Waar de modellen vandaan komen

De makers, oorspronkelijke modelpagina’s en bewerkingen staan in [site/modellen.txt](site/modellen.txt) en [site/fiesta.txt](site/fiesta.txt). Die lijst bevat ook dieren uit het oorspronkelijke spel. Kijk in de uitgepakte map wat daadwerkelijk is meegeleverd.

| Bron en maker | Wat ik ermee deed | Waar je begint in de engine |
| --- | --- | --- |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) en [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs) | Basislichamen en bewegingen laden, kleding en uiterlijk aanpassen | `src/player.js`, `src/streetwear.js`, `site/Male_Adult_07.high.glb` en de varianten 12 en 18, ook in mid, plus `site/rocketbox-anims-male.glb` |
| [CMU Graphics Lab](https://mocap.cs.cmu.edu/), [omzetting door Bruce Hahne](https://github.com/una-dinosauria/cmu-mocap) | Opnamen 09_07 en 78_12 bewerken voor het rennen | `src/running.json` en `src/gait.js` |
| [CyberPunk Character van AlekseiPresnaykov](https://sketchfab.com/3d-models/cyberpunk-character-bd161bb708a941f0b436c2e95eafc755) | Voor Ravi een stilstaand model laten meebewegen met een Rocketbox-figuur | `site/urban.glb` en `src/urban.js` |
| [Porsche Taycan van martin002](https://sketchfab.com/3d-models/2020-porsche-taycan-875072396ef541e3b106152e6dea6978) | Onderdelen groeperen, omzetten naar meters en onder meer lak, lampen, deuren en wielen aansturen | `src/car.js` en `site/taycan.glb`, met lichtere versies voor andere spelers |
| Golf en Audi van Mona x Supercars, Peugeot van muha692, Clio en Fiesta van Merc_TV, Fiat van Invictus.Art.00 en simonecazzaniga | Spelversies van Sketchfab-auto’s met aparte wiel- en materiaalgegevens | `src/buurtauto.js`, `site/wagen-*.bin` en de bestanden met `-ver` |

Een deel van de Sketchfab-modellen kwam via [Objaverse 1.0 van het Allen Institute for AI](https://huggingface.co/datasets/allenai/objaverse). De afzonderlijke modelvermeldingen blijven belangrijk. Voor de Clio en Peugeot zijn bijvoorbeeld ook wielen van de Golf gebruikt. Bewaar bij een afgeleide versie de bijdragen van alle betrokken makers. Houd de Rocketbox-licenties en de vermelding van de CMU-opnamen bij het pakket.

Mijn eigen hoofd is in het oorspronkelijke project uit eigen foto’s gemaakt. De download bevat geen `bo.glb` of persoonlijke bronfoto’s. Een verwijzing in `src/bo.js` is dus geen beschikbaar model. Begin voor een eigen avatar bijvoorbeeld met de kleding van een bestaand personage.

### 10.2 Een geschikt bestand kiezen

1. **Bepaal de rol.** Een geparkeerde auto moet goed op de grond staan. Voor een bestuurbare auto zijn ook wielassen, bestuurderspositie en bewegingen nodig. Voor een wandelaar wil je een beweegbaar skelet. Zoek bijvoorbeeld op Sketchfab met de naam van het voertuig en “low poly”, of met “rigged character” voor een figuur met skelet.
2. **Bewaar de herkomst.** Gebruik een eigen bestand of een model met een toegestane download. Leg vast wat is toegestaan voor bewerken, tonen in het spel en opnieuw verspreiden in een zip. Als een toestemming onduidelijk is, houd het bestand buiten de distributie en test de aansluiting met een bestaand model. Behandel herkenbare portretten apart en bewaar privéfoto’s buiten de webmap.
3. **Maak een werkmap** zoals `werk/modellen/proef-01/`. Bewaar het origineel daarin ongewijzigd. Controleer in een 3D-editor zoals Blender of de afmetingen, materialen en losse onderdelen kloppen. Een GLB kan vorm, afbeeldingen, skelet en bewegingen bundelen. Controleer of alle benodigde afbeeldingen daadwerkelijk meekomen door het geëxporteerde bestand vanuit een lege map opnieuw te openen.
4. **Maak een overzicht.** Noteer lengte, breedte en hoogte in meters, de richting van de voorkant, het grondpunt, de namen van onderdelen en materialen, het aantal driehoeken, textuurmaten, botnamen en beschikbare animaties. Noteer ontbrekende waarden als onbekend. Laat AI geen echte voertuigmaten afleiden uit alleen de bestandsnaam.
5. **Exporteer een spelkopie.** Gebruik een unieke naam zoals `proefauto-01.glb`. Houd een lichte versie apart. Controleer dat je geen camera’s, ongebruikte modellen, verborgen referentiefoto’s of externe bestandspaden meelevert. Zet alleen de bedoelde spelbestanden in de webmap van de proefkopie.

Gebruik per model dit invulblad en verwerk de uiteindelijke gegevens in de bronvermelding.

```text
Model, versie en rol =
Maker(s), bronpagina en datum =
Licentienaam, link en bewaard bewijs =
Bewerken / tonen / doorgeven in zip =
Bron van losse onderdelen, texturen en bewegingen =
Origineel en afgeleide spelbestanden =
Schaal, assen, contactpunten en afmetingen =
Wijzigingen en onzekerheden =
Testbeelden, meetresultaten en herstelkopie =
```

### 10.3 Van een stilstaande auto naar een bestuurbaar voertuig

- **Eerste weergave.** Gebruik voor een losse GLB een eigen laadfunctie met `GLTFLoader` zoals in `src/car.js`. Toon het model eerst naast een bestaande auto op een vlakke, vrije plek in de proefwereld. Meet de begrenzing na alle transformaties. Schaal gelijkmatig en laat de vier banden op de grond rusten. Controleer motorkap en achterzijde vanuit de rijrichting.
- **Onderdelen.** Maak een expliciete koppeling tussen de namen uit het bestand en carrosserie, glas, lampen, vier wielen en bestuurdersdeur. Bij één samengevoegde vorm moeten de beweegbare delen eerst worden losgemaakt. Zet de draaipunten in de wielcentra en op het deurscharnier. Test bij lage snelheid of sturen en rollen onafhankelijk werken en of achteruitrijden de draairichting omkeert.
- **Formaat.** De bestanden `wagen-*.bin` hebben een eigen binaire indeling. Bekijk `geometrie` in `src/buurtauto.js`. Alleen de extensie van een GLB veranderen werkt hier niet. Kies een eigen GLB-laadroute of schrijf en test een passende omzetter. De bestaande Taycan-code verwacht eveneens specifieke onderdeelnamen.
- **Selectie en gedrag.** Volg de gekozen auto van het menu naar `src/spelersauto.js` en de lijst `vloot` in `autobotsing.mjs`. Een onbekende editie kan terugvallen op de Taycan. Controleer dus ook welk bestand echt wordt geladen. De Fiesta is in `src/buurtauto.js` als geparkeerd model gedefinieerd. Een bestand in de map maakt een auto nog geen garagekeuze.
- **Afwerking.** Stem botsingsmaten, wielbasis, bestuurdersstoel, camera en uitstapplek af op de nieuwe vorm. Controleer de eenheden en halve afmetingen in de bestaande code. Test deur en instapruimte naast een stoep. Vergelijk remlichten overdag en in het donker. Houd een nieuwe keuze herkenbaar in de garage en in beide spelvensters. Pas zo nodig ook de toegestane modelkeuzes op de server aan.

### 10.4 Van een figuur naar een speelbaar personage

- **Begin klein.** Geef in een proefkopie één bestaande figuur een andere jas. Controleer dat de wijziging geen andere speler verkleurt. Deel statische vormen waar mogelijk en kopieer materialen die per speler verschillen.
- **Kies de aanpak.** Een model met skelet heeft botten met een rusthouding en gewichten die bepalen welk deel van het lichaam meebeweegt. Vergelijk heup, rug, armen, benen, handen en voeten met het voorbeeld in `src/player.js`. Koppel bewegingen aan de juiste botten en corrigeer afwijkende rusthoudingen. Test eerst één stap. Heeft het model geen skelet, gebruik dan eerst een stilstaande proef. De koppeling in `src/urban.js` is op Ravi afgestemd en vraagt aanpassing voor een andere lichaamsvorm.
- **Controleer de beweging.** Film of bekijk dezelfde vijf meter vanaf de zijkant. De voet die het gewicht draagt hoort tijdens de stap op dezelfde plek te blijven. Controleer bij schuiven eerst schaal, staplengte, snelheid en dubbele verplaatsing door animatie én spelcode. Kijk bij draaien en springen naar knieën, schouders en kleding.
- **Controleer de auto.** Test instappen, zitten, sturen en uitstappen bij een lage en een hogere auto. Kijk of het hoofd binnen het dak blijft, de handen bij het stuur komen en beide voeten bij het uitstappen naast de auto landen. Controleer ook een tweede speler en de lichtere versie op afstand.

### 10.5 Bouwen, fouten vinden en opleveren

Volg hoofdstuk 5 voor de ontwikkelkopie. Bewerk de bron in `src/`, bouw met `npm run build` en start met `node start.mjs`. Start na een serverwijziging alleen je eigen proefserver opnieuw. Controleer in de browser welke modellen zijn geladen. Vergelijk met de oorspronkelijke proefrit op hetzelfde apparaat, dezelfde resolutie en dezelfde route.

| Wat je ziet | Eerste controle | Geslaagd als |
| --- | --- | --- |
| Model ontbreekt | Bestandsnaam, hoofdletters, netwerkantwoord en eerste laadfout | Na herladen verschijnt de juiste keuze zonder terugval |
| Wit of zwart oppervlak | Afbeeldingspaden, materiaalnamen, vlakrichting en belichting | Lak, glas en kleding blijven herkenbaar bij dag en nacht |
| Wielen draaien om de auto | Lokale assen, draaipunten en volgorde van transformaties | De wielcentra volgen de assen bij sturen en remmen |
| Personage zweeft of zakt weg | Voetzolen, oorsprong en terreinmeting | De voeten raken de grond op vlak terrein en bij een hoogteverschil als dat aanwezig is |
| Andere speler ziet de verkeerde auto | Verstuurde modelkeuze, servercontrole en lichte variant | Beide vensters tonen hetzelfde type en dezelfde kleur, ook na opnieuw verbinden |
| Haperingen na wisselen | Meet beeldtijd, tekenopdrachten en geheugen na vijf wissels | Oude objecten verdwijnen en de belasting blijft stabiel binnen het afgesproken doel |

Lever een overzicht van gewijzigde bestanden, bijgewerkte credits, beelden van vóór en na, meetwaarden en een herstelroute. Meld per test geslaagd, mislukt of niet uitgevoerd. Verpak alleen de goedgekeurde spelbestanden. Pak de nieuwe zip in een schone map uit en herhaal de modelkeuze en proefrit voordat je het pakket deelt.



## 11. Kaart en spelupdates controleren

- Controleer bij kaartwijzigingen zowel `src/kaartbeeld.mjs` (zoomen, slepen en aanwijzen) als `src/wegwijzer.js` (adressen, startpunten, kleuren). Controleer de werking op een smal scherm en na draaien. Test ook het lege oefenterrein.
- Houd de bundeling per vak in `src/kaart.js` gescheiden van het selecteren in de pandviewer. Meet de eerste rit en de terugweg. Controleer bij een gevel die over een vakgrens loopt beide kanten op botsingen.
- De server geeft de paginaversie via X-Spelversie en Server-Timing door. Controleer de HTML, game.js, bouwlaag.json en spelupdate.js in dezelfde installatie. Een wijziging van alleen een model activeert geen automatische update. Bouw dan ook de bundel opnieuw.
- Het herstel in `src/speel.js` gebruikt tijdelijk sessionStorage en de overdracht op de server. Bewaar geen beheersleutels of multiplayer-sessiesleutels in die opslag. Sluit een open meldformulier af voordat je het hervatten test.
- De starterskit bevat de losse maquette. Gebruik voor rijden, de interactieve spelkaart en sessieherstel de engine. Registreer voor elk onderdeel wat je daadwerkelijk hebt getest.
