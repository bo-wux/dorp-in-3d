# Dorp in 3D

Bouw je eigen straat met openbare Nederlandse kaartgegevens en rijd er in je browser doorheen. **Dorp in 3D** is de basis van [GTA Langenboom](https://langenboom.wuxai.nl/), met een leeg oefenterrein voor je eerste rit. Daarna kies je zelf welk dorp je importeert.

**[Download de engine](https://github.com/bo-wux/dorp-in-3d/archive/refs/heads/main.zip)** · [Maak je eigen GitHub-project](https://github.com/bo-wux/dorp-in-3d/generate) · [Bekijk de bouwgids met beelden](https://langenboom.wuxai.nl/zelf-bouwen.html)

![Een rode sportwagen nadert een kruising in de Voorbeeldbuurt](docs/voorbeeldrit.jpg)

*Een rit in versie 1.2.0 op een fictieve testkaart. De voorbeeldstraat en de uitgewerkte kaart van Langenboom zitten niet in de download.*

## Nieuw in 1.2.4

Bij **Automatisch** blijft het beeld scherper. Een trage computer houdt minstens 65% van de resolutie over, eerder was dat 55%. Na de eerste terugval, bijvoorbeeld tijdens het laden, herstelt het beeld twee keer zo snel. Test dit met `node tools/beeld-test.mjs`.

De nabijheidschat weigert scheldwoorden, ook met cijfers of losse letters. Je ziet dan een melding en het bericht wordt niet verstuurd. Het naamfilter herkent meer schrijfwijzen. Test beide met `node tools/naamfilter-test.mjs`.

## Sinds 1.2.3

Bij **Automatisch** wacht de engine met het verhogen van de resolutie tot je langzamer rijdt dan 90 km/u. Bij een lage beeldsnelheid kan de resolutie ook tijdens een snelle rit omlaag. Test dit met `node tools/beeld-test.mjs`.

Houd **W en S** ingedrukt en stuur met **A** of **D** om een rondje te draaien. Laat S los terwijl je blijft sturen om de bocht ruimer te maken. Het naamfilter voor multiplayer is uitgebreid.

## Sinds 1.2.2

Houd **W en S** tegelijk ingedrukt voor een burn-out. De achterwielen draaien door en er verschijnt bandenrook. Laat S los om weg te rijden. Dit effect zie je op je eigen scherm.

Vijf kledingvarianten delen één grafisch programma. De engine hoeft bij het verschijnen van een andere speler minder nieuwe programma’s aan te maken. Met de ontwikkelpakketten geïnstalleerd kun je dit testen via `node tools/kleding-test.mjs`. De rijproef start je met `node tools/motion-test.mjs`.

## Multiplayer sinds 1.2.1

Andere spelers bewegen nu ook tussen netwerkberichten door. De server slaat ongewijzigde stilstaande spelers over en stuurt een nieuwe spelerslijst zodra de groep verandert. Na een onderbreking haalt het spel opnieuw alle posities op. Een herhaald botsingsbericht remt je auto één keer af.

Met `node tools/groep-test.mjs`, `node tools/playback-test.mjs` en `node tools/vloeiend-test.mjs` test je lokaal groepswissels, vertraagde berichten en de beweging van andere spelers.

## Je eerste rit

Je hebt [Node.js](https://nodejs.org/) 22.22 of 24 met ingebouwde SQLite en een browser met WebGL 2 nodig. De spelbestanden zijn al gebouwd. Python en npm kun je voor deze stap overslaan.

**Met de zip op Windows** pak je het bestand uit en dubbelklik je op `Start.cmd` in de uitgepakte map `dorp-in-3d-main`. Laat het terminalvenster open. Op macOS en Linux voer je in de uitgepakte map `node start.mjs` uit.

**Met Git** voer je deze drie opdrachten uit.

```sh
git clone https://github.com/bo-wux/dorp-in-3d.git
cd dorp-in-3d
node start.mjs
```

1. Open [het lokale spel](http://127.0.0.1:18780/). Kies een van de 16 auto-uitvoeringen, een kleur en een van de zeven personages.
2. Kies **Alleen** en klik op **Start de rit**. Rijd met **WASD** of de pijltjestoetsen. Kom tot stilstand en druk op **F** om uit te stappen.
3. Probeer **V** voor een andere camera en **M** voor de kaart. Met **R** zet je de auto terug op het startpunt. Stop de server na afloop met **Ctrl+C**.

**Samen spelen?** Open het spel in twee tabbladen, kies beide keren **Multiplayer** en gebruik verschillende namen. Druk op **Enter** om met spelers in de buurt te chatten.

## Bouw je eigen buurt

Begin met één kruising en een paar huizen. Zo kun je al tijdens je eerste rit controleren of de wegen aansluiten en de gevels aan de juiste kant staan. De adreszoekopdracht gaat naar PDOK. De scan gebruikt onder meer BAG, BGT, NWB en 3DBAG.

### Met Codex

Open de projectmap met `start.mjs` in Codex. Vervang het adres in deze opdracht en plak de tekst in de chat.

```text
Lees AGENTS.md, START.md en AI-INSTRUCTIES.md in deze map.
Maak een speelbare buurt van 300 bij 300 meter rond [straat, huisnummer en plaats].
Controleer de adrestreffer en werk in een proefkopie. Bewaar mijn bestaande kaart.
Maak en controleer de scan, importeer hem in de proefkopie en start het spel.
Test een rit en zoek hetzelfde pand in Beheer → Stratenkaart en in de pandviewer.
Geef de lokale links, de werklijst en de punten die nog onzeker zijn.
Houd sleutels privé en publiceer niets.
```

### Zelf met Python

Installeer [Python 3.12](https://www.python.org/downloads/). Open een tweede terminal in de projectmap. De eerste twee regels maken de Python-omgeving klaar. Vervang in de derde regel het voorbeeldadres en kies voor elke nieuwe scan een eigen mapnaam.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -X utf8 tools/buurt.py "Kerkstraat 1 Mill" --naam buurt-01
```

Op macOS en Linux vervang je `py -3.12` door `python3.12` en `.\.venv\Scripts\python.exe` door `.venv/bin/python`.

1. Kies de juiste adrestreffer. De scan laat je actieve spelkaart intact.
2. Open `data/dorpscans/buurt-01/index.html` en controleer de kruising en twee huizen. Noteer verschillen in `werklijst.md`.
3. Volg de importopdracht in `START-HIER.md` in dezelfde map. Na de import kun je via **M** een adres zoeken en een startpunt op de weg kiezen.

**Heb je al een eigen dorp?** Bewaar je oude project en volg de [instructies voor het overzetten van je kaart](START.md#engine-120--een-bestaande-wereld-bijwerken). Een eigen kopie via de GitHub-template krijgt updates niet automatisch.

## Spel en beheer

Open [het lokale beheerportaal](http://127.0.0.1:18780/beheer) met de sleutel uit `prive/beheer.txt`. Die maakt de server bij de eerste start aan.

| Wat wil je doen? | Waar vind je het? |
| --- | --- |
| Een speler volgen of bij iemand starten | Klik in **Spelbeheer** op de speler of kies **Meespelen**. |
| Een naam aanpassen | Kies **Naam wijzigen** bij een online speler. De wijziging is meteen zichtbaar. Het spel controleert op dubbele namen, scheldwoorden en ziekten. |
| Een adres controleren | Zoek in **Stratenkaart** op adres of BAG-code. Klik op een resultaat om het pand te bekijken in **Panden & erven**. |
| Scherper beeld krijgen | Kies in het startmenu **Hoog** of **Ultra**. **Automatisch** past de resolutie aan de beeldsnelheid aan. |

Bij tijdelijke verbindingsproblemen probeert het spel opnieuw verbinding te maken. Valt het beeld weg, dan kun je via **Rit opnieuw laden** verder. De [spelhandleiding](START.md#4-bediening) beschrijft ook de bediening te voet en het hervatten na een update.

## Verder ontwikkelen

De spelwereld gebruikt Three.js. De lokale Node.js-server verzorgt multiplayer en beheer. De kaart wordt in één keer geladen, dus begin bij voorkeur met een klein gebied.

| Bestand | Functie |
| --- | --- |
| [src/kaart.js](src/kaart.js) | De bouwlaag omzetten naar wegen en gebouwen in 3D |
| [src/speel.js](src/speel.js) | Rijden, lopen, bediening en contact met de server |
| [server.mjs](server.mjs) | Spelbestanden, sessies en multiplayer |
| [site/beheer.js](site/beheer.js) | Livekaart, spelers en meldingen |
| [tools/buurt.py](tools/buurt.py) en [importeer.mjs](importeer.mjs) | Een buurt scannen en de gecontroleerde kaart activeren |

Voer voor een eerste lokale bouw `npm ci` uit. Bouw na een wijziging in `src/` de bundel opnieuw met `npm run build`. Test het [spel](http://127.0.0.1:18780/) en de [pandviewer](http://127.0.0.1:18780/panden.html) afzonderlijk. Met `node tools/beheer-test.mjs` test je beheer en naamcontrole in een tijdelijke map.

- [START.md](START.md) bevat de installatie, kaartimport, bediening en stappen voor een update.
- [AI-INSTRUCTIES.md](AI-INSTRUCTIES.md) bevat 22 opdrachten, modelinstructies en een testplan. Zie ook de [projectregels](AGENTS.md) en [skills](skills/).
- [PLAYBOOK.md](PLAYBOOK.md) en de [geïllustreerde gids](Dorp-in-3D.pdf) laten zien hoe je een straat verder uitwerkt.

## Privacy en licenties

De server is bedoeld voor lokaal gebruik. Het beheer registreert bij multiplayer onder meer spelnamen, speelduur en tekstchat. Houd `prive/`, scans, eigen kaarten en back-ups buiten Git. Controleer vóór een push met `git status` en `git diff --cached --stat` welke bestanden meegaan. Publiceer nooit de volledige projectmap als website.

De eigen code van Bo Pennings valt onder de [MIT-licentie](LICENSE). Je mag die code ook commercieel gebruiken en aanpassen. Bewaar de copyrightvermelding en de licentietekst. Modellen, afbeeldingen, geluiden, merken, kaartgegevens en andere onderdelen van derden hebben eigen voorwaarden.

Bekijk de [modelcredits](site/modellen.txt), [Fiesta-credits](site/fiesta.txt), [Rocketbox-licentie](site/LICENSE-ROCKETBOX.md), [loaderlicentie](site/rocketbox-loader-LICENSE.txt), [Three.js-licentie](THREE-LICENSE.txt) en [kaartbronnen](START.md#5-verder-ontwikkelen).
