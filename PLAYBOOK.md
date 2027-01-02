# Je eigen dorp in 3D

**Welke bestanden heb je?** In de spelversie op GitHub en in de engine-zip begin je met [START.md](START.md). De oude voorbeelden met `demo/` en `referentie/` horen bij de losse 3D-starterskit. Voorbeelden met `bouwronde.mjs`, kaartvakken en bestaande woningdossiers beschrijven het oorspronkelijke spel. Gebruik in de engine `tools/buurt.py`, de werklijst en het beheerportaal.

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

## Vijf lessen uit de bouw van Langenboom

### Een hoekhuis van opzij bekijken

Bij D’n Tip zag ik vanuit de zijstraten delen van het gebouw die vanaf het plein buiten beeld bleven. Voor een goede controle liep ik in het spel voorbij de hoek en keek ik terug.

**Opdracht 16 voor je eigen dorp**

> Bekijk [hoekpand] vanaf de voorkant, vanuit elke zijstraat en schuin terug vanaf voorbij de hoek. Zet de camera echt op een andere plek. Vergelijk met de beschikbare referenties. Noteer per kant wat je ziet, wat je schat en wat verborgen blijft. Werk de vrije zijgevel, garage en toegang uit. Laat de goedgekeurde voorkant intact. Toon voor en na vanuit dezelfde posities.

### Een kruising berijdbaar maken

Op de Dominicanenstraat vroeg ik specifiek om de vluchtheuvel en een wegversmalling. Zo’n ingreep merk je tijdens het rijden. Ook de ruimte tussen het obstakel en de stoeprand moet kloppen.

**Opdracht 17 voor je eigen dorp**

> Controleer bij [kruising] de rijbaan, stoepranden, middengeleider en vrije doorgang aan beide kanten. Baseer de vorm op beschikbare beelden en wegvlakken. Maak zichtbaar wat nog onzeker is. Controleer of de botsingsgrens bij de zichtbare rand ligt. Rijd langzaam vanuit beide richtingen en test ook de afslag met een brede auto.

### Een plein en de tuinen eromheen

Rond de kerk bekeek ik de samenhang tussen hagen, poorten, paadjes en de huizen aan de overkant. Een pad dat achter een hek verdwijnt valt pas op als je het zelf volgt.

**Opdracht 18 voor je eigen dorp**

> Volg bij [plein] de looproute vanaf de overkant tot aan de ingang. Vergelijk bestrating, bomen, hagen, paaltjes, bankjes en aansluitende erven. Plaats gedeelde objecten één keer. Behoud doorgangen en controleer de zichtlijn op ooghoogte. Test de route lopend. Geef aan welke informatie ontbreekt.

### Een tweede buurt toevoegen

Bij de uitbreiding richting Mill moest de aansluiting op de bestaande wereld kloppen. Twee losse scans gebruiken vaak elk een ander middelpunt. Een gewone import vervangt de kaart.

**Opdracht 19 voor je eigen dorp**

> Vergelijk [bestaande kaart] en [nieuwe buurt] eerst zonder import. Lees de RD-oorsprong van beide scans uit de brongegevens. Stop als die ontbreekt. Reken één gedeeld punt na, vergelijk overlappende BAG-codes en controleer wegverbindingen en hoogtes. Maak een samenvoegplan met een herstelstap. Laat beide originele kaarten intact.

### Een trage wereld onderzoeken

Toen de wereld groeide, kreeg ik meldingen dat laden en rondrijden traag werden. Ik wilde weten op welk moment het misging. Dat vraagt om dezelfde rit met verschillende instellingen.

**Opdracht 20 voor je eigen dorp**

> Meet [route] vanaf een koude start en herhaal de rit met dezelfde camera. Noteer apparaat, resolutie, tijd tot de eerste bestuurbare auto, beeldtijd en zichtbare haperingen. Vergelijk solo met twee spelers. Kies één oorzaak en test één wijziging in een proefkopie. Controleer na afloop ook gebouwen in de verte, de terugrit en de bediening op een klein scherm.

Zo is Langenboom gebouwd. Praktijkgids met een eigen proefkaart voor Nederlandse dorpen.

## Van één weg naar een woonplaats

De eerste kaart draaide om de Schaapsdijkweg. Daarna kwamen de dorpskern, de buitenwegen en de verbinding richting Mill. Die volgorde kun je voor je eigen dorp ook gebruiken.

2.083 panden binnen de grens · 920 panden met woonadres · 992 actieve woonadressen

### Waar het werk in zit

De kaart levert de ligging van straten en gebouwen. Met hoogtegegevens krijgen de huizen hun silhouet. Pas op ooghoogte zie je of de voordeur aan de juiste kant zit, of een auto de inrit haalt en of de kerktuin herkenbaar is. Daarom wisselde de bouw steeds tussen kaart, model en proefrit.

### Kies je eigen startpunt

- **03–05   /   Start**  **Een eerste maquette maken.** Open de demo en bouw je eigen proefvak.

- **06–09   /   Straat**  **De straat laten kloppen.** Lees de bronlagen, werk een gevel uit en vergelijk twee versies.

- **10–13   /   Spel**  **Van maquette naar spel.** Gebruik Codex, bekijk de oorspronkelijke bouwstappen en voeg beweging toe.

- **14–16   /   Oplevering**  **Uitbreiden en delen.** Test een tweede gebied, los fouten op en controleer de bronnen.

**Wat zit er in het pakket?**  
De nieuwe startversie levert een draaibare 3D-kaart met vrije camera. Het volledige spel heeft daarnaast terrein, bewoners, auto’s en multiplayer. De gids beschrijft hoe die lagen zijn gemaakt. De spelcode en grote bronarchieven blijven in het oorspronkelijke project.

## Open eerst de voorbeeldbuurt

Pak de hele zip uit. Dubbelklik op demo/index.html. Je ziet een vierkant van 300 bij 300 meter rond Dorpsstraat 40 in Langenboom. De pagina werkt ook zonder internet.

### Probeer deze drie handelingen

**1   Zoek de kruising.** Sleep met de linkermuisknop om te draaien. Zoom met het wiel. Sleep met rechts om de kaart te verschuiven. Klik op **Assen** om de gele hartlijnen van de wegen te vergelijken met de verharding.

**2   Klik op een dak.** Het blok bij Dorpsstraat 38 en 40 heeft één BAG-pandcode, `0815100000007185`. Beide adressen verschijnen bij dezelfde selectie. Eén gebouw kan dus meerdere voordeuren hebben.

**3   Ga naar Straatniveau.** Je begint op een nabije wegas. Kijk rond door te slepen en beweeg met WASD of de pijltjestoetsen. Klik op **Overzicht** om terug te keren. De vrije camera kan door muren heen.

**Waarom dit beeld eenvoudiger is dan het spel**  
De demo zet alle panden op een vlakke grondplaat. Ramen, materialen, groen, rijgedrag en botsingen volgen pas in een volgende bouwfase. De eerste controle gaat over pandvormen, straatverloop en schaal.

## Bouw de eerste buurt in Mill

Gebruik één herkenbaar adres in een woonstraat. Met de onderstaande opdrachten bouw je een tweede voorbeeld. Voor je eigen dorp verander je de zoektekst, code, het punt en de naam.

### 1   Maak een werkmap met Python

Installeer [Python 3.12](https://www.python.org/downloads/) met de Windows-launcher. Open in de uitgepakte map Dorp-in-3D een PowerShell-venster. Controleer of je daar START.md, requirements.txt en de map tools ziet. Voer de regels één voor één uit.

```
py -3.12 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
```

In een nieuw venster hoef je alleen de regel met `$py` opnieuw uit te voeren. Op macOS of Linux gebruik je `python3.12 -m venv .venv` en daarna `.venv/bin/python` in plaats van `& $py`. Voor scans is internet nodig. Three.js zit al in de viewer.

### 2   Zoek code en coördinaten

```
& $py tools/zoek.py "Kerkstraat 1 Mill"
```

De juiste treffer is Kerkstraat 1, 5451BM Mill. Neem de vier cijfers **1976** en het RD-punt **182314 410948** over. Controleer ook de postcode. Het zoekprogramma kan vergelijkbare adressen tonen. De woonplaatscode verschilt van de postcode.

### 3   Download, bouw en open

```
& $py tools/dorpscan.py 1976 --punt 182314 410948 --straal 150 --bgt --daken --naam mill-01
& $py tools/maak.py mill-01
```

Dubbelklik op `data/dorpscans/mill-01/index.html`. De eerste regel is één opdracht. `--straal 150` betekent 150 meter vanaf het midden naar iedere zijde. `--bgt` haalt wegvlakken op en `--daken` voegt 3DBAG toe. De regels staan ook in START.md.

**Kies een bruikbaar proefvak**  
Een kruising, een rij woningen en een vrijstaand pand geven snel zicht op drie verschillende problemen. Bij een afgelegen boerderij kan het vak te weinig woonadressen of benoemde rijbanen bevatten. Verschuif dan het midden of vergroot de straal tot maximaal 400 m.

## Lees de uitkomst van je scan

Na de download staat in data/dorpscans/mill-01 een map bron met de opgehaalde pagina’s. De bouwlaag bevat de bewerkte geometrie. De HTML is het bestand dat je opent of deelt.

230 zwaartepunten binnen · 234 getekende panden · 220 met passend 3DBAG-model

Vier panden hebben een gekoppeld woonadres in het vak en een zwaartepunt erbuiten. Ze blijven zichtbaar. Van de 234 volumes zijn 14 geschat. Dit is een momentopname. Nieuwe brondata kunnen andere aantallen geven.

- **controle**  Bekijk ontbrekende of meervoudige koppelingen. Nul meldingen zegt alleen iets over de uitgevoerde gegevenscontroles.

- **dakcontrole**  In deze proef ontbreken passende dakvlakken voor drie woonpanden. De overige elf schattingen hebben geen gekoppeld woonadres in de scan.

- **zonderEigenWegas**  Markt en Schoolstraat vragen hier controle. Zoek naar een andere straatnaam, een voetpad of een wegas net buiten de uitsnede.

### Neem nu je eigen adres

Herhaal stap 2 en 3 met je eigen zoekresultaat. Kies bijvoorbeeld `centrum-01` als nieuwe naam en vervang ook de mapnaam bij het openen. Bewaar de ruwe download en de handmatige aanpassingen apart.

## Welke kaart vertelt wat?

Begin bij één pand. Elk register beantwoordt een andere vraag. Bewaar bij elke bron de datum, het gebied, de oorspronkelijke bestanden en de omzetting naar spelmeters.

- **BAG   /   identiteit**  Het Kadaster registreert panden en verblijfsobjecten. De scan koppelt actieve woonadressen aan panden. Bewaar het pandnummer als tekst, inclusief voorloopnullen. Een schuur kan ook zonder woonadres op de kaart staan.

- **NWB   /   verbinding**  Het Nationaal Wegenbestand van Rijkswaterstaat levert wegassen en straatnamen. De scan kiest benoemde rijbanen met code RB in dezelfde woonplaats. Gebruik de lijn voor routes en kijkpunten.

- **BGT   /   straat**  De Basisregistratie Grootschalige Topografie levert vlakken. De proef tekent bestaande wegdelen op niveau nul. Het spel betrekt ook water, groen, terreinen en afscheidingen bij de inrichting.

- **3DBAG   /   vorm**  Het model op detailniveau 2.2 bevat dak- en wandvlakken. Het vertelt waar de kap knikt. Voor de indeling van ramen en deuren is aanvullende informatie nodig.

- **AHN   /   hoogte**  Het Actueel Hoogtebestand Nederland levert een maaiveldmodel (DTM) en een oppervlaktemodel (DSM). Hun verschil kan wijzen op een dak of boomkruin. Controleer dat met de pandcontour en luchtfoto.

- **Luchtfoto   /   kleur**  Gebruik een recht van boven opgenomen en gecorrigeerde foto om dakbedekking, oprit en groen te beoordelen. Kies voor kleur meerdere plekken zonder schaduw, glans of zonnepanelen.

- **Straat   /   detail**  Gebruik eigen foto’s, toegestane beelden en waarnemingen. In Langenboom zijn ook kijklinks en Street View-notities gebruikt. De gevels zijn opnieuw gemodelleerd. Bewaar een eigen render voor de vergelijking.

### Als je gebied geen woonplaats is

Voor een wijk binnen één Nederlandse woonplaats werkt het proefvierkant. De grens knipt de kaart af. Een gebied over een grens vraagt twee scans, een gemeenschappelijke oorsprong en ontdubbeling op BAG-ID. Voor een bedrijventerrein zonder woningen moet ook de woonadrescontrole in `scan()` veranderen.

**Buiten Nederland**  
Vervang de Nederlandse registers door lokale gebouwpolygonen, hoogtebronnen en wegen. Zet ze eerst om naar één assenstelsel in meters. Controleer licenties en pas de koppeling tussen adres en gebouw aan.

## Van kaartpunt naar dakvlak

Een fout in de assen spiegelt een hele straat. Controleer de richting met twee punten voordat je honderden panden omzet.

### Leg één oorsprong vast

Het oorspronkelijke spel gebruikt RD New (EPSG:28992) en NAP voor de hoogte. In de nieuwe starter is het ingevoerde RD-punt zelf de oorsprong. Daardoor staan de geselecteerde panden dicht bij nul, ook in een ander deel van Nederland.

```
x = RD-oost  - oorsprong-oost
z = oorsprong-noord - RD-noord
y = hoogte in meters ten opzichte van NAP

Langenboom in het spel    (178544, 412941) -> (844, 1159) in x,z
Dezelfde plek in de demo  (178544, 412941) -> (  0,    0) in x,z
```

Tien meter naar het noorden maakt z tien meter kleiner. In de bouwlaag staat een punt als `[x,z,y]`. De viewer wisselt de laatste twee waarden voor Three.js. De maquette trekt de laagste hoogte per gebouw af. Het spel gebruikt een terrein en bewaart de onderlinge hoogteverschillen.

### Zo verwerken de scripts een gebouw

- **01   /   Koppelen**  `dorpscan.py` controleert de status en maakt de contour geldig. Het koppelt een verblijfsobject via de pandverwijzing. Onzekere gevallen komen op de controlelijst.

- **02   /   Uitpakken**  `bouwdaken.py` rekent de schaal en verschuiving van CityJSON terug naar meters. Het bewaart dakvlakken met code 1 en wanden met code 0. De grondvlakken vallen weg.

- **03   /   Vergelijken**  De gezamenlijke dakprojectie moet minstens 66% van het grootste oppervlak van dakprojectie en BAG-contour overlappen. Dit is een grove selectie. Een aanbouw kan nog steeds ontbreken.

- **04   /   Tekenen**  `kijker.js` projecteert elk vlak op twee assen en verdeelt het in driehoeken. Ook binnenringen tellen mee. Zonder passend model krijgt een woonpand een vlak volume van 6 m, een ander pand 3 m.

**Controle in Langenboom**  
Van 2.083 panden in de oorspronkelijke scan kregen er 1.935 een passend model. Bij de 920 woonpanden waren het er 908. De twaalf overige woonpanden vormen een concrete lijst voor handwerk.

## Verander één huis en kijk terug

Gebruik de meegeleverde demo om te oefenen. Bewaar de bouwlaag zoals hij is. Een kleine correctie in een apart bestand kun je later opnieuw toepassen of terugdraaien.

### 1   Maak een werklijst

```
& $py tools/werklijst.py demo/bouwlaag.json --straat Dorpsstraat --uit ronde-01.md
```

Open `ronde-01.md` in een teksteditor. De lijst bevat 35 panden in deze uitsnede. Vul per pand de zijde, bron, opnamedatum, waarneming en schatting in. Houd Dorpsstraat 38 en 40 op dezelfde regel. Neem bij een hoekpand ook de tweede straatzijde mee.

### 2   Bekijk het voorbeeld in demo/stijl.json

```
{
  "0815100000007185": {"steen": "#e6d6bc", "dak": "#294c51"},
  "0815100000006636": {"hoogte": 7.5, "steen": "#964e34"}
}
```

Het eerste pand krijgt een lichtgekleurde muur en een donkergroen dak. Voor het tweede pand, Berkenlaan 8, ontbreekt een passend 3DBAG-model. De 7,5 meter is een oefenwaarde. JSON gebruikt een punt voor decimalen. De sleutel `hoogte` is alleen beschikbaar bij geschatte volumes.

### 3   Maak een tweede versie

```
& $py tools/maak.py demo/bouwlaag.json --stijl demo/stijl.json --uit proef-01.html
```

Open `proef-01.html` naast `demo/index.html` en vergelijk hetzelfde dak. Zoek de twee BAG-codes door een pand aan te klikken. Kopieer voor je eigen dorp de indeling naar een nieuw bestand en gebruik de codes uit jouw eigen bouwlaag.

### 4   Ga van een huis naar een rij

Kies een gewone woning en een afwijkende hoekwoning. Controleer eerst nok, goot en gedeelde muren. Werk daarna per adres spiegeling, deuren en oprit bij. Een andere raamindeling vraagt extra geometrie. Het stijlbestand past alleen kleur en geschatte hoogte aan.

**Herhaalbaar werken**  
De werklijst is een notitieblad. Het programma leest alleen het stijlbestand voor de visuele proef. Geef iedere nieuwe HTML een eigen naam, bijvoorbeeld proef-02.html.

## Wat een plek herkenbaar maakt

Twee voorbeelden uit het spel. Links staat telkens het eerdere model en rechts de herwerkte versie. Vergelijk beide vanaf hetzelfde standpunt.

Bij **Eikenlaan 5** vormden de gemeten dakvorm, de PDOK-luchtfoto en gevelnotities uit april 2025 de basis. De zijramen, beplanting en kleine details bij de deur zijn geschat. In `eikenlaan5.js` kreeg het erf een eigen uitvoering. De test controleert ook de doorgang naar de garage.

Bij de **kerktuin** kun je het verschil van bovenaf aanwijzen. Leg eerst de buitenrand en ingang vast. Volg het pad naar binnen en controleer daarna de haagbreedte en doorgangen op ooghoogte. Herhaal deze werkwijze bij een marktplein of schoolplein.

### Een raam meten op een rechte gevel

Een gevel van 8,40 m breed beslaat na perspectiefcorrectie 840 pixels. Een raam van pixel 120 tot 300 is dan 1,80 m breed. Het midden ligt 2,10 m vanaf links. Gebruik voor hoogtes een verticale referentie op hetzelfde vlak. Een erker vraagt een eigen meting.

**Bewaar de onzekerheid**  
Schrijf bijvoorbeeld “voordeur rechts, voorzijde gezien op eigen foto, opnamedatum bekend, achterzijde achter haag”. Een berekend kijkpunt of een render bewijst geen raamindeling.

## Geef Codex één bouwtaak tegelijk

Een skill is een leesbare werkinstructie. De Python-scripts halen de data op en Three.js tekent de kaart. Je kunt alle opdrachten ook zonder Codex uitvoeren.

### Gebruik de twee meegeleverde skills

Open de uitgepakte projectmap in Codex. Vraag om `skills/dorp-in-3d/SKILL.md` te lezen en te volgen. Dat werkt ook zonder installatie. Voor herkenning via de skillnaam kopieer je de twee mappen uit `skills/` naar `.agents/skills/` in het project. Houd elke SKILL.md in zijn eigen map. Herstart Codex als de namen ontbreken. Zie de [instructies voor skills](https://developers.openai.com/codex/skills/).

### Opdracht 1   /   Maak een proefkaart

“Gebruik **$dorp-in-3d** voor Kerkstraat 1 in Mill. Controleer het zoekresultaat, maak een proefvak van 300 bij 300 meter met BGT en 3DBAG en kies een vrije mapnaam. Open de HTML. Vergelijk de kruising met de wegassen en meld hoeveel panden een geschat dak hebben. Geef me de lokale link.”

### Opdracht 2   /   Controleer één straat

“Gebruik **$straatcontrole** voor de Dorpsstraat in demo/bouwlaag.json. Maak een werklijst met één regel per pand. Zoek een rijwoning en een hoekwoning. Vergelijk alleen de zichtbare delen met de bijgevoegde foto’s. Noteer wat onbekend blijft. Maak een kleurproef in een nieuwe HTML en bewaar het origineel.”

### Opdracht 3   /   Bouw verder aan de viewer

“Lees tools/kijker.js en demo/stijl.json. Voeg voor één gekozen vrije wand ramen toe. Gebruik een horizontale afstand vanaf de linkerhoek, breedte, onderkant en hoogte in meter. Wijs openingen buiten de wand af. Behoud de oude viewer en lever een proef met vooraanzicht en twee schuine beelden.”

**Wat uit Langenboom komt**  
De projectskill **$dorpsbouw** is de opvolger van **$langenboom-huizen**. In referentie/dorpsbouw staat ook de detailronde voor tuinen, zijstraten en straatmeubilair. De twee overdraagbare skills en de bovenstaande voorbeeldopdrachten zijn voor dit pakket geschreven.

## Zo groeide de spelkaart

De volgende bestanden horen bij de broncode van Langenboom. Deze pagina geeft de bouwvolgorde en de rol van elk script. Gebruik voor de zelfstandige maquette de opdrachten op pagina 4.

### De basis langs de Schaapsdijkweg

De eerste uitsnede in `tools/gebied.json` is 1,6 bij 1,6 km. `download.py` en latere aanvullingen verzamelden bronbestanden in `data/`. `build.py` en `microterrain.py` bouwden de kaart en het terrein. `panden.py` combineerde metingen en erven, waarna `kavel.py` percelen en bouwdelen aan elkaar koppelde.

### De kern en de buitengebieden

Voor de dorpskern van 2,4 bij 2,4 km volgden `dorp_data.py`, `dorp.py` en `dorp_register.py`. De latere uitbreiding kreeg eigen terreintegels. `woonregister.py` koppelde adres, gebouw, weg en kijkpunt. De BAG-woonplaats omvat meer dan de bebouwde kom.

```
$env:PYTHONPATH='.deps;tools'
py -3.12 -X utf8 tools/woonplaatsdata.py
py -3.12 -X utf8 tools/buitengebied.py --woonplaats
py -3.12 -X utf8 tools/wegdek.py --woonplaats
node tools/mobiele-kaart.mjs
```

Deze fase verwacht de bestaande basislagen, bewuste correcties en de lokale GIS-pakketten, waaronder Rasterio, SciPy en Pillow. In het spel blijven gebouwen en bomen uit eerdere lagen hun eigen index houden. De zelfstandige bouwlaag heeft een andere structuur dan `site/woonplaats.json`.

### Pas dit aan voor een eigen spel

- **Gebiedsinstellingen**  Zet oorsprong, tegelgrenzen, laagvolgorde, startpositie en projectnaam in één eigen configuratie. Controleer alle vaste getallen, ook in wegdek en adreszoeker.

- **Inlezen**  Registreer het gebied in de kaart, terreinlader, bouwer en pandweergave. In Langenboom zijn dit onder meer `kaartvakken.mjs`, `buitengebied.js`, `world.js` en `site/panden.html`.

- **Versies**  Bewaar ruwe bronnen, gegenereerde kaart en handwerk gescheiden. Bouw eerst in een kopie. Enkele oorspronkelijke scripts vervangen bestaande databases en webbestanden.

## Een gevel corrigeren in het spel

De eerste 3D-laag geeft een hoofdvorm. Voor het straatbeeld gebruikte ik herhaalbare bouwrondes met per pand een eigen dossier, invoer en lokale proef.

### Selecteer en bewaar de uitgangssituatie

```
node tools/bouwronde.mjs plan rij-01 --straat Abeelweg --straat Acacialaan
```

In `data/bouwrondes/rij-01/` staan een werkkaart, `basis.json` en `invoer.json`. Gebruik `kijkplan.json` voor de standpunten en `omgeving.json` voor de zichtbare zijden en gedeelde objecten. Laat de basis ongemoeid. Bewaar in de invoer per pand id, adres, versie, bron, opname, waarneming en schatting. Gebruik `wacht` voor notities, `vervang` voor een complete extra correctie en `herstel` om die correctie weg te halen.

- **gevelplan**  678 panden. Een raamregel bevat type, horizontaal midden, breedte, onderkant en **bovenkant**. Bewaar deuren en poorten in hun bestaande volgorde.

```
["kamer", 2.10, 1.80, 0.78, 2.38]   // voorbeeld gevelplan in meters
```

- **buitengevel**  205 panden. Werk vanaf het begin van de wand. Vul midden, onderkant, breedte en **hoogte** in. De nieuwe lijst vervangt de automatische ramen op die wand.

```
[2.10, 0.78, 1.80, 1.60]             // voorbeeld buitengevel in meters
```

- **kavel en maatwerk**  26 kavels en 11 aparte modellen. Kijk in de eigen bouwfunctie. Een gevelcorrectie kan daar onzichtbaar blijven doordat andere code het huis tekent.

### Probeer vóór je de lokale versie vervangt

```
node tools/bouwronde.mjs controle rij-01
node tools/bouwronde.mjs proef rij-01
py -3.12 tools/bouwproef.py rij-01
```

De proef opent via de getoonde links, doorgaans op poort 18766. Bekijk het draaibare model en de rit in beide richtingen. Controleer ook de vrije doorgang naar de entree. Een oud stilstaand aanzicht kan achterlopen.

**Alleen in de volledige spelmap**  
Na goedkeuring verwerkt `node tools/bouwronde.mjs bouw rij-01` de correcties lokaal. Het maakt een back-up en bundelt ook andere lokale bronwijzigingen. De voorbeeldbestanden in referentie zijn bedoeld om de techniek te bestuderen.

## Van maquette naar speelbare straat

Bouw eerst een traject van één kruising naar één voordeur. Als lopen, rijden en terugkeren daar werken, kun je dezelfde aanpak per kaartvak toepassen.

- **1   /   Terrein**  Gebruik de AHN-maaiveldhoogte voor de grond. In Langenboom is het raster van 50 cm gladgestreken en voor de browser op 2 m bemonsterd. Laat randen van buurtegels dezelfde hoogtes delen. Controleer alle hoeken van een woning.

- **2   /   Wegdek**  Snijd de BGT-vlakken uit en kies asfalt, klinkers of tegels op basis van het materiaalveld. Het spel bewaart een raster van 25 cm per pixel. Kleur komt deels uit de luchtfoto. Het patroon van de voegen wordt getekend.

- **3   /   Beweging**  Laat een eenvoudige speler op maaiveldhoogte lopen. Gebruik pandcontouren voor botsingen. Leg een startpunt op een gecontroleerde rijbaan en voeg sturen, versnellen, remmen en herstel toe. Zie `player.js`, `car.js` en `motion.mjs`.

- **4   /   Interactie**  Controleer de keten weg, inrit, tuinpad, drempel en deur. Gebruik één positie voor de opening, botsingsvorm en scharnier. Test ook van binnen naar buiten. Een interieur zonder plattegrond blijft een spelinterpretatie.

- **5   /   Omgeving**  Plaats bomen waar hoogteverschil én luchtfoto op groen wijzen. Houd de doorgang vrij. Voeg daarna schaduw, straatlicht, verkeer en geluid toe. Hergebruik materialen en herhaalde modellen.

**Een eenvoudige acceptatietest**  
Loop langs beide zijden van de straat, rijd dezelfde route terug en draai om bij de kruising. Controleer een donkere en een lichte scène. Noteer zwevende randen, onzichtbare obstakels en de plek waar het beeld hapert.

## Breid uit zonder alles te laden

De verbinding naar Mill laat zien hoe je de kaart stapsgewijs kunt vergroten. De proef uit het spel begint aan de westkant van Mill. Het voorbeeld van pagina 5 ligt in het centrum.

1.257 m extra weg bij benadering · 460 toegevoegde panden · 36 geschatte modellen

### Een complete Nederlandse woonplaats scannen

```
& $py tools/dorpscan.py 1978 --punt 178544 412941 --naam lang-vol
```

Laat `--straal` en `--bgt` weg voor de volledige BAG-woonplaats. Deze opdracht haalt de basisregisters op. Voor een tweede scan mét daken voeg je `--daken` toe en kies je een nieuwe naam. De download kan groot zijn. Kies voor een eerste blik liever een klein vak. Een dorpsbrede maquette zonder BGT gebruikt geschatte wegbreedtes.

### Hoe het spel de extra kilometers verwerkt

De scan verdeelt een woonplaats in vakken van 800 m met 80 m uitloop bij de selectie. De rijdende spelversie gebruikt kleinere detailvakken van 200 m. `kaartstroom.js` kijkt naar afstand, snelheid en rijrichting. De eenvoudige ondergrond en botsingsgegevens blijven beschikbaar bij een trage download.

`kaartpakketten.py` schrijft compacte bestanden. Een Web Worker bereidt de Mill-modellen per 100 m voor. De hoofdthread voegt ze in stappen toe en geeft oude details vrij. De oorspronkelijke kern en botsingsindex zijn bij het starten nog nodig.

**Proef voor je eigen uitbreiding**  
Rijd naar de rand, keer om en rijd opnieuw hetzelfde vak binnen. Herhaal op een telefoon en met vertraagd netwerk. Laat één detailbestand in de test ontbreken. Het basiswegdek en de botsingen moeten blijven werken.

## Controleer vóór je iets deelt

De zelfstandige maquette en de volledige spelversie hebben verschillende bouwstappen. Test precies het bestand of de map die iemand anders krijgt.

### Als een stap vastloopt

- **Geen woonplaats**  Controleer de viercijferige code, de volgorde oost/noord en de plaatsnaam. Kies een adres binnen de grens. GPS-graden passen niet in de RD-velden.

- **Download stopt**  Herhaal dezelfde scan met dezelfde naam en opties. De bronmap hergebruikt opgeslagen pagina’s. Kies bij een gewijzigd punt of een voltooide ronde een nieuwe naam.

- **Geen daken**  Zonder `--daken` zijn volumes geschat. Met die optie kunnen enkele modellen nog afvallen door een afwijkende contour. Kijk in `dakcontrole` en controleer de brondata.

- **Lege kaart**  Pak de zip volledig uit. Probeer demo/index.html in een browser met WebGL 2. Werkt de demo wel, controleer dan of je eigen bouwlaag panden en wegen bevat. Test bij grote gebieden eerst een kleiner vak.

- **Bestand bestaat al**  Maak een nieuwe uitvoer met `--uit proef-02.html`. Een nieuwe rendering hoeft geen nieuwe download te starten.

### Controle in het oorspronkelijke project

```
node tools/bouwronde-test.mjs
node tools/gevelcontrole.mjs
node --no-warnings tools/woonplaats-test.mjs
node --no-warnings tools/mill-test.mjs
```

De lokale controle bevestigde 992 woonadressen, 330 wegvakken en 3.334 gecontroleerde gevelopeningen zonder geometriefouten in die test. Vergelijk ook voor en na op dezelfde hardware. Meet laadtijd, beeldtijd, geheugengebruik en het aantal tekenopdrachten.

**Wat stuur je door?**  
Voor een maquette volstaat het gegenereerde HTML-bestand met ingebouwde bronvermelding. Om zelf te bouwen deel je de hele starterszip. Een spel met multiplayer heeft naast de webmap ook een draaiende server nodig. Houd registraties, beheer, logbestanden en persoonlijke bronmappen buiten een publiek pakket.

## Bronnen en gereedschap

De cijfers en spelbeelden in deze gids komen uit de lokale projectversie van december 2026. De voorbeelden voor de starter zijn opnieuw opgebouwd met openbare kaartgegevens.

### Kaartgegevens en naamsvermelding

[PDOK Locatieserver](https://www.pdok.nl/introductie/-/article/pdok-locatieserver-1) voor het zoeken van een adres. [BAG van het Kadaster](https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand) voor panden, [verblijfsobjecten](https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject) en [woonplaatsen](https://api.pdok.nl/kadaster/bag/ogc/v2/collections/woonplaats). [NWB van Rijkswaterstaat](https://api.pdok.nl/rws/nationaal-wegenbestand-wegen/ogc/v1/collections/wegvakken) voor wegassen. [BGT via PDOK](https://api.pdok.nl/kadaster/bgt/ogc/v1/collections/wegdeel) voor wegdelen. De starter selecteert een gebied en rekent de geometrie om naar lokale meters.

[3DBAG](https://docs.3dbag.nl/nl/copyright/) © 3D geoinformation group en 3DGI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). De dak- en wandvlakken zijn geselecteerd, verplaatst en getrianguleerd. De maquette past ook de basishoogte aan. De spelbeelden gebruiken daarnaast [AHN](https://www.ahn.nl/) en PDOK-luchtfoto RGB © Samenwerkingsverband Beeldmateriaal Nederland, bewerkt als kleur- en terreininformatie, CC BY 4.0.

Beelden uit het Langenboom-project. Voor onder meer de rit is de [Taycan van martin002](https://sketchfab.com/3d-models/2020-porsche-taycan-875072396ef541e3b106152e6dea6978) aangepast in schaal, materialen en animatie, CC BY 4.0. Materialen en hemelbeelden komen onder meer van [Poly Haven](https://polyhaven.com/) en [ambientCG](https://ambientcg.com/). Meer modelcredits staan in referentie/modellen.txt.

### Gereedschap in de zip

- **tools/**  Python verwerkt de gegevens met NumPy, Shapely en Requests. [Three.js](https://threejs.org/) 0.180.0 tekent de browserkaart. De bron en de gebouwde versie van de viewer zitten erbij, inclusief de MIT-licentie.

- **demo/**  Open index.html. Gebruik bouwlaag.json als invoer voor je eerste stijlproef. Werklijst en stijlbestand zijn voorbeelden. De kleurkeuzes zijn illustratief.

- **skills/**  Twee nieuwe instructies voor Codex. Elke map bevat een SKILL.md met de werkwijze en een bestand voor de weergave van de skill.

- **referentie/**  De oorspronkelijke huizenaanpak, de projectskill dorpsbouw met detailronde en een selectie bronbestanden. Die voorbeelden hebben de rest van het spel nodig.

**Klaar voor de eerste straat**  
Vraag iemand uit de buurt om de route zonder straatnamen te herkennen. Noteer waar diegene verkeerd loopt en welk herkenningspunt ontbreekt. Dat is een concrete opdracht voor je volgende bouwronde.
