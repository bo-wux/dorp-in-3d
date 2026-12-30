# Dorp in 3D

Bouw een speelbare versie van je eigen straat met de basis van [GTA Langenboom](https://langenboom.wuxai.nl/). Je begint op een leeg oefenterrein met auto's, personages, multiplayer en een lokaal beheerportaal. De kaart van Langenboom blijft buiten dit pakket.

**[Maak een eigen GitHub-project](https://github.com/bo-wux/dorp-in-3d/generate)** · [Download de zip](https://github.com/bo-wux/dorp-in-3d/archive/refs/heads/main.zip) · [Bekijk de bouwgids met beelden](https://langenboom.wuxai.nl/zelf-bouwen.html)

**Nieuw in 1.2.0**

- Kies uit 16 auto-uitvoeringen en zeven personages. Je eigen auto en die van andere spelers worden op aanvraag geladen. De credits voor de negen nieuwe sportwagens staan in [site/modellen.txt](site/modellen.txt).
- Laat de beeldkwaliteit op **Automatisch** staan voor aanpassing aan de beeldsnelheid. Kies **Hoog** of **Ultra** voor een vaste scherpe weergave. Bij verlies van het WebGL-beeld probeert het tabblad tijdelijk een kleinere resolutie. Met **Rit opnieuw laden** kun je de rit hervatten.
- De server en het startmenu controleren namen op scheldwoorden en ziekten. Open **Beheer → Spelbeheer → Naam wijzigen** om een actieve multiplayernaam aan te passen. De naam verandert tijdens de rit. Dubbele namen worden geweigerd.
- Bij een tijdelijke netwerkstoring probeert het spel opnieuw te verbinden. Met **Uit spel zetten** stuur je iemand terug naar de lobby. De speler kan daarna zelf opnieuw meedoen.

## Met AI beginnen

Open een lege werkmap in Codex of een andere programmeerassistent met toegang tot je bestanden. Vervang de tekst tussen blokhaken. Heb je al een eigen kopie gemaakt via GitHub? Open dan eerst die kopie op je computer. De adreszoekopdracht gaat naar PDOK. Kies bijvoorbeeld een openbaar adres bij een kruising.

```text
Maak mijn eigen 3D-buurt rond [straat, huisnummer en plaats]. Gebruik de geopende kopie van dorp-in-3d. Als er nog geen project is, clone dan https://github.com/bo-wux/dorp-in-3d.git naar een nieuwe map en werk daarin. Lees AGENTS.md, START.md en AI-INSTRUCTIES.md. Controleer Node en Python, start het oefenterrein en test spel en beheer. Zoek het adres via PDOK en controleer de volledige treffer. Bouw in een nieuwe werkmap een proefvak van 300 bij 300 meter met wegen, BGT en 3DBAG. Controleer de scan en importeer hem in de proefkopie. Bescherm bestaande kaarten en lokale wijzigingen. Test de eerste rit en open een pand via Beheer → Stratenkaart. Geef de lokale links, testresultaten en één concrete vervolgstap. Houd sleutels privé. Publiceer niets.
```

## Zelf lokaal spelen

Installeer [Node.js](https://nodejs.org/) 22.22 of 24 met ingebouwde SQLite. Met de zip pak je de map uit en kun je op Windows direct dubbelklikken op **Start.cmd**. Met Git gebruik je deze drie regels.

```sh
git clone https://github.com/bo-wux/dorp-in-3d.git
cd dorp-in-3d
node start.mjs
```

Open [het spel](http://127.0.0.1:18780/) en [beheer](http://127.0.0.1:18780/beheer). De sleutel staat lokaal in `prive/beheer.txt`. Rijd met WASD en stap bij stilstand uit met F. Stop de server met Ctrl+C. Je hebt voor deze proef geen Python of npm-installatie nodig.

## Begeleide buurtproef

Volg [stap 2 in START.md](START.md) om Python klaar te zetten. Start daarna in PowerShell met een eigen adres.

```powershell
.\.venv\Scripts\python.exe -X utf8 tools/buurt.py "Kerkstraat 1 Mill" --naam buurt-01
```

Kies de juiste treffer. Je krijgt een maquette, een werklijst en een rapport met de importopdracht in `data/dorpscans/buurt-01/`. De scan laat je actieve spelkaart ongemoeid. De [vijf praktijkvoorbeelden](PLAYBOOK.md) helpen je daarna een kruising, huis of heel plein uit te werken.

## Engine 1.2.0 · Een bestaande wereld bijwerken

**Heb je al een dorp?** Bewaar je huidige project en pak de nieuwe engine in een tweede map uit. Test eerst het lege terrein. Kopieer je eigen `site/bouwlaag.json` naar `werk/mijn-dorp.json` in de nieuwe map. Maak de map `werk` eerst aan. Stop je proefserver. Gebruik de Python-omgeving uit START.md voor de controle.

```powershell
.\.venv\Scripts\python.exe -X utf8 tools/kaartcontrole.py werk/mijn-dorp.json
node importeer.mjs werk/mijn-dorp.json
node start.mjs
```

Ga alleen verder bij een geslaagde controle. Vergelijk ook eigen wijzigingen in `src/`, het menu en modellen. Neem ze afzonderlijk over en bouw bij bronwijzigingen opnieuw. Behoud de nieuwe `site/game.js` totdat je zelf bouwt. Deel geen `prive/`, scans of back-ups. Een project op basis van een GitHub-template krijgt latere wijzigingen niet vanzelf.

**Zoek een bestemming.** Druk op M, gebruik + en −, het scrollwiel of twee vingers. Sleep om te verschuiven. Met Mijn positie ga je terug naar jezelf, met Hele kaart naar het overzicht. Groen is jouw positie, oranje het gekozen startpunt en blauw een andere speler. Zoek een volledig woonadres of klik op de kaart. Controleer de straat voordat je op Verplaats naar weg drukt. Het dichtstbijzijnde vrije startpunt kan aan de overkant of in een zijstraat liggen.

**Tijdens een update.** De spelpagina controleert elke 30 seconden de lokale server. Als de versie wijzigt, zie je een melding van 15 seconden. Bij een geldige hervatting op dezelfde kaart ga je vanuit stilstand verder met je auto, lak, personage, schade, camera en dag- of avondstand. Je kunt ook te voet terugkomen. Het tijdelijke herstel geldt voor dit tabblad en verloopt na twee minuten. Een nieuwe kaart, een afgesloten browser of een onderbroken verbinding kan een nieuwe start vereisen. Een gewone handmatige refresh is geen opslagfunctie.

**Grotere kaarten.** De engine groepeert de gevels en daken tijdens het spelen per materiaal in vakken van 96 meter. De botsingscontrole zoekt in vakken van 64 meter. De pandviewer houdt de panden afzonderlijk selecteerbaar. Het volledige kaartbestand gaat nog steeds in één keer naar de browser. De lokale streamingbestanden en bebouwing van Langenboom en Mill worden niet meegeleverd.

## Waar ga je verder?

| Ik wil… | Open |
| --- | --- |
| Mijn buurt ophalen met Python 3.12 en activeren | [START.md, stap 2](START.md) |
| De AI een nieuwe taak geven | [22 opdrachten en een testplan](AI-INSTRUCTIES.md) en [projectregels](AGENTS.md) |
| Straten, stoepen en huizen verbeteren | [Skills](skills) en [bouwgids](PLAYBOOK.md) |
| Een personage of auto toevoegen | [Hoofdstuk 10](AI-INSTRUCTIES.md) en [modelcredits](site/modellen.txt) |
| De spelcode aanpassen | Bewerk `src/`, voer bij de eerste bouw `npm ci` uit en daarna `npm run build` |
| De achtergrond lezen | [Geïllustreerde handleiding](Dorp-in-3D.pdf) |

## Houd je eigen gegevens lokaal

De eerste start maakt alleen een oefenkaart aan als er geen actieve kaart bestaat. Git slaat onder andere de actieve kaart, lokale sleutels, back-ups, scans en de werkmap over. Controleer vóór elke push zelf `git status` en `git diff --cached --stat`. Plaats privéfoto's en lokale exports in `werk/`. Zet de projectmap nooit als geheel online. Deze server is ingericht voor lokaal gebruik.

## Licentie en herkomst

De eigen code van Bo Pennings valt onder de [MIT-licentie](LICENSE). Je mag die ook commercieel gebruiken en aanpassen. Neem de copyrightvermelding en de licentietekst mee. De MIT-licentie op de eigen code omvat geen modellen, afbeeldingen, geluiden, kaartgegevens, merken of onderdelen van derden. Controleer per onderdeel wat je wilt hergebruiken.

Gemaakt door Bo Pennings. Bewaar de [modelvermeldingen](site/modellen.txt), [Fiesta-credits](site/fiesta.txt), [Rocketbox-licentie](site/LICENSE-ROCKETBOX.md), [loaderlicentie](site/rocketbox-loader-LICENSE.txt) en [Three.js-licentie](THREE-LICENSE.txt). Voor kaartbronnen en de verschillen met het oorspronkelijke spel zie [START.md](START.md). De meegeleverde onderdelen van derden behouden hun eigen voorwaarden.

