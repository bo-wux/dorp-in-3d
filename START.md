# Dorp in 3D · kaartloze speldistributie

Werk je vanuit GitHub? Gebruik de gekloonde map als projectmap. Start eerst het spel volgens stap 1 om de lokale oefenkaart aan te maken. De stappen voor de uitgepakte zip gelden ook voor je clone.

**Met AI bouwen?** Open de uitgepakte map in Codex of een andere programmeeromgeving en kopieer de [startopdracht in AI-INSTRUCTIES.md](AI-INSTRUCTIES.md). Hoofdstuk 9 bevat 22 opdrachten voor losse bouwrondes. Hoofdstuk 10 behandelt de bronnen, bestanden en tests voor auto’s en personages. [AGENTS.md](AGENTS.md) geeft de AI de projectregels. De kaartcontrole werkt met `py -3.12 -X utf8 tools/kaartcontrole.py`.

Pak de zip in een nieuwe map uit. De bestaande Langenboom-installatie blijft apart. Voor deze editie is dit het startdocument. De meegeleverde gids beschrijft ook de eerdere demoversie en het oorspronkelijke spel. De voorbeelden met `demo/` en `referentie/` staan alleen in het eerdere starterspakket.

## 1. Start het spel

Gebruik [Node.js](https://nodejs.org/) met ingebouwde SQLite. Getest met Node 22.22.0 op Windows. Voer `node -v` uit om je versie te controleren. Er is geen npm-installatie nodig om te spelen.

1. Dubbelklik op `Start.cmd` of voer `node start.mjs` uit in deze map. Laat de terminal open.
2. Open [het spel](http://127.0.0.1:18780/) in een browser met WebGL 2. Kies een auto, lak, personage en spelmodus. Het oefenterrein wordt in de browser getekend. Er zijn geen gebouwen, wegenregisters, luchtfoto’s of hoogtemodellen meegeleverd.
3. Open [het beheerportaal](http://127.0.0.1:18780/beheer). Bij de eerste start ontstaat `prive/beheer.txt`. Kopieer de sleutel naar het inlogveld. Elke nieuwe uitpakmap krijgt een eigen sleutel. Voor meerdere spelers op één computer open je het spel in twee tabbladen met verschillende namen en kies je telkens Multiplayer.
4. Stop de server met Ctrl+C in de terminal. Als de poort bezet is, gebruik je in PowerShell `$env:PORT='18781'` en daarna `node start.mjs`. Gebruik de adressen uit de terminal.

De server luistert standaard alleen lokaal. De map `site` bevat de publieke spelbestanden. Zet de hoofdmap niet als webroot online. Deel de oorspronkelijke schone zip. Houd `prive/` met sleutel, spelregistratie, meldingen en sessies bij jezelf. Deel evenmin een eigen broncache of de back-up van je kaart.

## 2. Bouw een buurt en activeer die in het spel

### Begeleid beginnen

Met Python 3.12 en internet maak je een maquette en werklijst zonder je spelkaart te vervangen. Voer in PowerShell vanuit de projectmap de eerste twee regels één keer uit. Gebruik daarna de derde regel per nieuwe buurt. De adresvraag gaat naar PDOK. Vervang het voorbeeldadres en kies een eigen korte naam.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -X utf8 tools/buurt.py "Kerkstraat 1 Mill" --naam buurt-01
```

Op macOS en Linux gebruik je `python3.12` in plaats van `py -3.12` en `.venv/bin/python` in plaats van `.\.venv\Scripts\python.exe`.

1. Kies het nummer van de juiste treffer. Druk bij twijfel op Enter om te stoppen.
2. Open `data/dorpscans/buurt-01/index.html`. Controleer een kruising en twee huizen. Vul je bevindingen in `werklijst.md` in.
3. Lees `START-HIER.md` in dezelfde map. Daar staan de tellingen, aandachtspunten en de importopdracht voor jouw ronde. Volg die als je wilt rijden. Sla de handmatige scan hieronder dan over.
4. Viel de verbinding weg? Vervang in de derde regel het adres en `--naam buurt-01` samen door `--hervat buurt-01`. Gebruik voor een andere locatie of een nieuwe meting altijd een nieuwe naam.

### Handmatig scannen als alternatief

Voor het scannen heb je [Python 3.12](https://www.python.org/downloads/) en internet nodig. Met een bestaande bouwlaag kun je direct naar de import. Voer de volgende regels in PowerShell uit vanuit de uitgepakte map.

```powershell
py -3.12 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py tools/zoek.py "Kerkstraat 1 Mill"
& $py tools/dorpscan.py 1976 --punt 182314 410948 --straal 150 --bgt --daken --naam mill-01
```

De zoekopdracht stuurt de adresvraag naar PDOK. Vervang voor een andere plaats de zoektekst, viercijferige BAG-woonplaatscode, beide RD-coördinaten en de mapnaam. Controleer het volledige zoekresultaat. Begin bij een woonstraat. De straal is de halve zijde van het proefvak, hier 300 bij 300 meter. Gebruik een nieuwe naam per afgeronde scan. Bij een onderbroken download herhaal je exact dezelfde opdracht.

**Stop de server, importeer de kaart en start opnieuw.**

```powershell
node importeer.mjs data/dorpscans/mill-01/bouwlaag.json
node start.mjs
```

Vernieuw het spel en beheer. Dezelfde gegevens sturen de spelwereld, de startpunten, het kaartmenu, de stratenkaart, de livekaart en de pandviewer aan. Importeer alleen een vertrouwde, door de scanner gemaakte bouwlaag. De inhoud wordt als publiek spelbestand in `site/bouwlaag.json` geplaatst. Een eventueel vorig bestand wordt als `vorige-kaart.json` bewaard. De importer maakt daarnaast gedateerde kopieën van de actieve en eerdere kaart in `backups/` als ze bestaan. Voor herstel stop je de proefserver en voer je de getoonde herstelopdracht voor de gewenste versie uit. Start daarna het spel opnieuw. Bewaar alleen de herstelpunten die je nog nodig hebt. Gebruik `node importeer.mjs --leeg` voor het oefenterrein.

Voor een los, zelfstandig HTML-voorbeeld en een bewerkbare werklijst gebruik je desgewenst ook deze opdrachten. Deze stap verandert de actieve spelkaart niet.

```powershell
& $py tools/maak.py mill-01
& $py tools/werklijst.py data/dorpscans/mill-01/bouwlaag.json --uit ronde-01.md
```

## 3. Eén portaal

- **Spelbeheer** toont verbonden multiplayerdeelnemers en hun posities, statistieken, logboek, tekstchat en meldingen. Klik op een speler om de livekaart te laten volgen. Meespelen opent het spel met multiplayer geselecteerd. Kies een vrije naam en start de rit. Solo wordt in deze editie niet bijgehouden.
- **Stratenkaart** toont wegassen en panden van de actieve scan. Filter op straat, adres of BAG-code. Klik op een punt of een resultaat. Bij meerdere adressen op één pand is de lijst het handigst.
- **Panden & erven** opent de interactieve kaart met het gekozen volume uitgelicht. Sleep om te draaien en scroll om te zoomen. Het openbare 3D-model is ook buiten beheer bereikbaar. De beheergegevens vereisen een geldige sessie.
- De aanvullende **Bouwkaart** in het originele Langenboom-portaal gebruikt de plaatselijke bouwdossiers en kijkplannen. Die privéwerkbestanden zijn in deze editie weggelaten.

## 4. Bediening

WASD of de pijltjestoetsen sturen en bewegen. F stapt bij stilstand uit of bij de auto weer in. Spatie is handrem of springen. Shift is sprinten. C is hurken, H is claxon en V wisselt camera. Sleep te voet om rond te kijken. M opent de kaart met bestemmingen en geluid. R herstelt de auto. Enter opent de nabijheidschat in multiplayer. Esc sluit de kaart of verlaat het spel. Bovenin staan dag/avond en het formulier voor een foutmelding met spelbeeld. Op een aanraakscherm zijn basisknoppen beschikbaar.

## Engine 1.2.4 · Een bestaande wereld bijwerken

**Nieuw in 1.2.4**

- Automatisch houdt bij een trage computer minstens 65% van de resolutie over. Dat was 55%. Na de eerste terugval herstelt het beeld twee keer zo snel.
- De nabijheidschat weigert scheldwoorden, ook met cijfers of losse letters. De afzender krijgt een melding. Het naamfilter herkent meer schrijfwijzen.

**Sinds 1.2.3**

- Automatisch verhoogt de resolutie pas weer onder 90 km/u. Bij aanhoudend lage beeldsnelheid blijft terugschakelen mogelijk.
- Stuur met A of D tijdens een burn-out om een kleine cirkel te rijden. Laat S los om de cirkel te vergroten.
- Het naamfilter voor multiplayer is uitgebreid.

**Sinds 1.2.2**

- Houd W en S tegelijk ingedrukt voor een burn-out. Laat S los om weg te rijden. De handrem heeft voorrang. De rook en de draaiende achterwielen zie je op je eigen scherm.
- Vijf kledingvarianten delen één grafisch programma. Dat scheelt werk wanneer een ander personage voor het eerst in beeld komt. Kleuren en strepen blijven per personage ingesteld.

**Sinds 1.2.1**

- Bij multiplayer bewegen de andere auto's en voetgangers ook tussen twee berichten door. De server stuurt de spelerslijst opnieuw als iemand erbij komt of vertrekt. Na een onderbreking vraagt het spel alle posities en profielen opnieuw op.
- Bij een trage beeldwissel controleert het spel de beweging van de auto in stappen van maximaal 12 milliseconden. Krijg je dezelfde botsing meermaals door, dan remt het spel je één keer af.
- Werk de server en de browserbestanden samen bij. Open daarna twee vensters met verschillende namen. Rijd langs elkaar, stap uit en controleer of de ander je blijft zien. Sluit één venster en kijk of de teller van twee naar één springt.

**Ook beschikbaar sinds 1.2.0**

- Kies uit 16 auto-uitvoeringen en zeven personages. Je eigen auto en die van andere spelers worden op aanvraag geladen. De credits voor de negen nieuwe sportwagens staan in [site/modellen.txt](site/modellen.txt).
- Laat de beeldkwaliteit op **Automatisch** staan voor aanpassing aan de beeldsnelheid. Kies **Hoog** of **Ultra** voor een vaste scherpe weergave. Bij verlies van het WebGL-beeld probeert het tabblad tijdelijk een kleinere resolutie. Met **Rit opnieuw laden** kun je de rit hervatten.
- De server en het startmenu controleren namen op scheldwoorden en ziekten. Open **Beheer → Spelbeheer → Naam wijzigen** om een actieve multiplayernaam aan te passen. De naam verandert tijdens de rit. Dubbele namen worden geweigerd.
- Bij een tijdelijke netwerkstoring probeert het spel opnieuw te verbinden. Met **Uit spel zetten** stuur je iemand terug naar de lobby. De speler kan daarna zelf opnieuw meedoen.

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

## 5. Verder ontwikkelen

De spelvariant gebruikt de bestaande voertuigmodellen, stuur- en bandenberekening, animaties, geluiden, server en beheerfuncties. De nieuwe wereldlader en spellus in `src/kaart.js` en `src/speel.js` werken zonder vaste dorpskaart. Het terrein is vlak, gebouwen zijn eenvoudige 3D-volumes en de botsingscontrole gebruikt contouren. De kaart wordt in één keer ingelezen. Start klein. Plaatsgebonden maatwerk, uitgewerkte interieurs, omgevingsverkeer, dieren, spraak, missies, gedetailleerd weer en het streamen van kaartvakken zijn niet actief in deze editie.

Bewerk de bron in `src/`. Gebruik voor ontwikkelwerk `npm ci` en `npm run build`. De bundel is `site/game.js`. De twee startpagina’s heten `site/index.html` en `site/spel.html`. Houd beide gelijk bij HTML-wijzigingen. Het beheerscherm gebruikt `site/beheer.html` en `site/beheer.js`.

Open deze projectmap in Codex en vraag bijvoorbeeld “Lees skills/dorp-in-3d/SKILL.md. Maak een proefvak van 300 bij 300 meter bij mijn gekozen adres en controleer de scan. Importeer de kaart met importeer.mjs en test de route via de stratenkaart naar een pand.” Gebruik `skills/straatcontrole` voor werklijsten en `skills/dorpsbouw/references/detailronde.md` voor handwerk aan gevels, erven en openbare ruimte.

De kaartbronnen zijn BAG, BGT en NWB via PDOK en [3DBAG](https://docs.3dbag.nl/nl/copyright/) © 3D geoinformation group en 3DGI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). De geometrie wordt uitgesneden, omgezet naar lokale meters, in hoogte aangepast en getrianguleerd. Modelcredits en licenties staan in `site/modellen.txt`, `site/fiesta.txt` en de licentiebestanden in `site/`. Bewaar deze bij verspreiding.
