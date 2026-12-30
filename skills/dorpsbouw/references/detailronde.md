# Detailronde per huis en straatvak

Gebruik bij een bouwopdracht het zichtbare straatbeeld als uitgangspunt. Bepaal de grenzen van het werkvak aan herkenbare overgangen zoals een perceelsgrens, kruising, brug of verandering van bestrating. Laat een object tussen twee huizen bij één gedeeld straatvak horen.

## Kijkvolgorde bij een hoekhuis

| Standpunt | Vergelijk in bron en spel |
|---|---|
| Recht tegenover het huis | Rooilijn, breedte, voordeur, verdiepingen, dak, voortuin, stoep en oprit |
| Aankomst van links én rechts | Diepte erker en portiek, terugliggende delen, hek, bomen en obstakels voor de gevel |
| Vlak vóór de hoek | Begin en einde van lage haag, zicht op verkeer, straal van de band, bocht in de stoep en dragers van borden |
| Vanuit de zijstraat tegenover de zijwand | Registreer straatnaam en eigen standpunt. Controleer kopgevel, blinde stukken, hoog toiletraam, meterkast, roosters, hulpdeur, goten en dakvlak |
| Verder in de zijstraat, terugkijkend | Volg tuinmuur, schutting en poort tot de achterste zichtbare hoek. Zoek garage, carport, achterpad, schuur, tweede inrit en overgang naar het volgende erf |
| Overkant en bovenaanzicht | Controleer dieptes, verschillen tussen opnamejaren, welke zijden vrij zijn en bij welk gebouw elk object hoort |

Doe dit voor alle zijstraten, inclusief een derde arm, parallelweg of toegankelijk zijpad. Bij eenzelfde straatnaam onderscheid je twee posities. Controleer dat de bron werkelijk de bedoelde woning toont aan de hand van hoekvorm, buurvolgorde, deuren en dak. Laat onzichtbaar metselwerk achter een haag onbekend. Een lege raamlijst is geen bewijs voor een blinde wand.

## Kijk in stroken van de gevel naar buiten

1. **Gevelvoet en toegang.** Plint, kelderrooster, leiding, regenpijp met beugels, spatstrook, drempel, deurbel, huisnummer, buitenkraan, buitenlamp, brievenbus, opstap, leuning en oprijplaat. Meet van een vaste hoek tot het midden van elk element.
2. **Voortuin.** Vorm van gazon, perken, grindkleur, tegelformaat, legverband, stapstenen, opsluitbanden, bloembakken, lage muurtjes met afdekkers, toegangshek, tuinverlichting en brievenbuspaal. Let op asymmetrie en openingen. Controleer of een border voor of achter de haag ligt.
3. **Zijtuin en achterom.** Volg de volledige rand. Leg per stuk vast waar de hoogte verandert, waar een lage haag overgaat in een dichte schutting, waar de poort draait en waar de oprit begint. Controleer hout- of betonpalen, schuttingrichting, gaas, klimop, zijdeur, losse garage en overstek van de carport. Schat verborgen achtertuinen terughoudend.
4. **Groen.** Vergelijk stampositie en stamdiameter, kroonhoogte, stamvrije onderzijde, snoeivorm, boomspiegel, boompalen met banden, hagen, berm, slootkant en plantsoen. Varieer aantoonbare verschillen. Vermijd dubbel groen met de bestaande bomenlaag en houd een toegang vrij.
5. **Overgang naar de rijbaan.** Meet stoepbreedte, tegelformaat en verband, halve tegels, reparatiestroken, bolle of schuine hoek, verlaagde inritbanden, oprithelling, goten, kolken, putdeksels, markering, parkeervak, berm, fietspad, vluchtheuvel en drempel. Controleer waarop het wandelpad aansluit. Een doorlopende stoeprand voor een garage is verdacht.

## Zoek ook de kleine objecten actief op

| Groep | Onderscheidende details |
|---|---|
| Stroomvoorziening | Onderscheid vrijstaand trafohuisje, lage verdeelkast en telecomkast. Controleer contour, hoogte, metselwerk of gelakt metaal, dakrand, plint, deurvlakken, naden, scharnieren, ventilatieroosters, klein waarschuwingsteken, bestrating en begroeiing bij de voet. Controleer of het gebouw al een eigen BAG-contour heeft. |
| Lantaarnpalen | Tel de masten per straatkant. Bepaal positie ten opzichte van band en inrit, voet, taps verloop, kleur, serviceluik, uithouder, armatuur, draairichting en lichtkleur. Controleer de plek van de lichtvlek in de avond. |
| Borden | Controleer verkeerscode, vorm, maat, opdruk, onderbord, bevestigingsbeugels, achterzijde en leesrichting. Meerdere platen kunnen één drager delen. Denk aan straatnaamborden, wijk- en komgrenzen, bewegwijzering, parkeren, bushalte en huisnummerverwijzingen. |
| Paaltjes en afscheidingen | Vergelijk aantal, onderlinge afstanden, diameter, kop, reflectiebanden, kleur, materiaal, kettingen, hekwerk, geleiderail en doorgang voor fietsers. Zet ritme en uitzonderingen afzonderlijk uit. |
| Bankjes en verblijfsplekken | Meet oriëntatie van het zitvlak, rugleuning, latten, kleur, poten, armleuningen, tegelvlak en vrije beenruimte. Controleer afvalbak, fietsenrek, picknicktafel, haltepaal, abri en instapband. Test zitten, opstaan en naderen. |
| Lokale herkenningspunten | Brandkraan, boomrooster, glas- en textielbak, buurtkastje, plantenbak, kunstwerk, speeltoestel, wegspiegel, keerwand, duiker, brugleuning of afwijkende straatsteen. Noteer wat juist hier herkenbaar is. |

Registreer het **aantal** en de **volgorde** langs de stoep. Meet bijvoorbeeld de afstand langs de band vanaf de hoek en loodrecht vanaf de band tot het midden van de voet. Bewaar lokale `[x,z]`, draairichting met eenheid en referentieas, maat, materiaal, bron en onzekerheid. Controleer vanaf de overkant welke objecten voor elkaar staan. Een rij willekeurig verdeelde decoraties maakt de situering minder betrouwbaar.

## Waar het spel deze onderdelen bouwt

- Hoeken en erven staan onder meer in `site/kernhoeken.mjs`, `site/hoekkijkpunten.mjs`, `site/hoekerven.mjs`, `site/hoekmuren.mjs`, `site/gevelplan.mjs` en `straatdetail.js`. Zoek ook op BAG-ID in de bronprogramma’s onder `tools/`. Controleer de generator voordat je gegenereerde tabellen bijwerkt. Gebruik `Hoekcontrole.md` voor eerdere waarnemingen.
- Controleer bij het trafohuisje aan de Zandvoortsestraat het bestaande voorbeeld `trafo` in `hoekhuizen.js` en `spel.html#plek=hoektrafo`. Kleine verdeelkasten hebben een eigen bouwer in `straatmeubilair.js`.
- `straatmeubilair.js` bevat onder meer `zitbank`, `afvalbak`, `verdeelkast`, `bermpaal`, `halteband` en `meubelGrenzen`. Controleer bij een bank ook `banken` en `bankplekken` in `samenspel.mjs`. De zitkant is lokaal −z. Controleer de gekoppelde bak en bestaande indexvolgorde.
- `rvv.js` gebruikt de rijrichting naar het bord in graden vanaf noord. Houd voor- en achterplaten op de juiste drager. Controleer de geometrie én botsingsreactie. Voor lantaarns zie `site/dorp.json` onder `lamps`, losse toevoegingen in `world.js` en `verlichting` in `dorpsdetails.js`. `straatlicht.js` behandelt onder meer gevel- en entreelicht.
- Kijk voor trottoir en bestrating naar `woonerven.js`, `wegdek.js`, `verharding.js`, `tools/wegdek.py` en de BGT-wegdelen. Controleer terrein, losse geometrie, eventuele looproutes en botsingsvlakken samen. Controleer bomen en struiken ook in `world.js` en `bomen.js`.

Test naar gelang de ingreep met `node --no-warnings tools/hoekpanden-test.mjs`, `node --no-warnings tools/hoekerven-test.mjs`, `node --no-warnings tools/pleinrand-test.mjs` en `node --no-warnings tools/samenspel-test.mjs`. Gebruik daarnaast `node --no-warnings tools/bouwronde-test.mjs` en `node tools/gevelcontrole.mjs` bij wijzigingen aan gevelprofielen. Voer een dag- en avondrit met zichtbaar groen uit. Kijk dicht bij de voet, vanaf de overkant en tijdens het afslaan naar zweven, flikkering, afsnijden van de stoep en details die plots verdwijnen.
