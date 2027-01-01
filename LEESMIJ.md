# Wereldmacht

Jij en je vrienden besturen elk een land vanuit je kapitool, in 1914, 1936, 1950 of vandaag. De AI bestuurt de rest.

## Hoe je speelt

In het spel staat bovenaan een knop **Hulp** met uitleg per onderwerp.

Je schrijft wat je wil doen, tot vijf bevelen per maand. Alles mag. De AI beslist wat ervan komt, wie het merkt en hoe groot de kans is dat het lukt.

Grote dingen vragen opbouw, en de server dwingt dat af:

- **Oorlog** bereid je maanden voor. Aanvallen zonder aanleiding kan, maar kost je veel steun en vrienden.
- **Spionage** gaat in drie stappen: een contact, een netwerk, iemand hogerop. Pas met een netwerk kan je saboteren, pas met iemand hogerop kan je omkopen. Word je betrapt, dan begin je van nul.
- **De atoombom** kent vijf fasen en duurt ruim drie jaar, met uranium en tegenslag onderweg. In 1914 kan het niet. Inzetten kan enkel in een lange oorlog, bij hoge wereldspanning, en na een maand bedenktijd.
- **Uitvindingen** duren negen maanden tot drie jaar.
- **Grote landen** geven zich pas over na meerdere doorbraken.

## Je kapitool

Je loopt zelf rond als leider, met een klik of met de pijltjes, door deuren en in liften. Een bevel geef je aan iemand: loop naar een minister, of ga aan je eigen bureau zitten.

- **Gevolgen zie je aan het gebouw:** betogers, barricades, zandzakken, bouwkranen, een lege straat of een gouden koepel. In de Inkomhal staat wat je ziet en waarom.
- **Staatsbezoek:** nodig een speler of een AI-land uit, of ga zelf. Vrienden zie je live rondlopen en praten.
- **Raadsgebouw:** elk land kan er een raad oprichten en bijeenroepen. Wat wordt goedgekeurd, wordt uitgevoerd. AI-landen kiezen zelf of ze meedoen, soms op een voorwaarde. In de zaal lopen alle leiders rond: praat apart, ga samen aan tafel, en let op wat je belooft.
- **Staatsinstelling:** parlement, volkscongres, grote raad, kroonraad of krijgsraad, met twaalf zetels, wetten, moties en verkiezingen om de zes maanden.

## De computer

Op het bureau in je kabinet staat een computer (of een telegraaf, in oudere tijden). Daarmee schrijf je naar leiders, ministers, burgemeesters en andere figuren in elk land. Spelers antwoorden zelf, de rest via de AI.

- Win het vertrouwen van een minister in een ander land en hij kan in het geheim voor jou gaan werken.
- Bij **Toezicht** zie je met wie je eigen ministers schrijven, en kan je berichten laten openen.
- Verder: adresboek, bronnen, geheime kas, archief (met lekken naar de pers) en kladblok.

## Oorlog per provincie

De kaart telt ruim 1400 provincies. In een oorlog zie je waar er gevochten wordt en hoe ver elke aanval staat, van 0 tot 100%. Bij 100% wisselt de provincie van eigenaar.

- Stuur je leger met tekst: "Richt de aanval op Beieren" of "Verdedig Antwerpen met alles wat we hebben". Je kan ook eerst op de provincie klikken.
- Het tempo hangt af van legers, budget, grondstoffen, uitvindingen, de schatkist, bondgenoten, de winter en of je over zee moet.
- Bij vrede kies je: elk houdt wat hij heeft, of de oude grenzen. Je kan ook provincies afstaan.
- Veroverde streken kunnen in opstand komen.
- AI-landen vallen ook aan, maar enkel bij een echte vete, als ze sterker zijn, en na maanden voorbereiding. Hoe strijdlustig ze zijn, stel je in bij Beheer.

## Eigen karakters

Je maakt er vijf in je eigen land (bij Binnenlandse Zaken) en één in elk ander land (klik in de kaartenkamer op dat land). In het buitenland kies je: helpen of tegenwerken.

- In een democratie moet een karakter een toespraak houden en verkozen raken om minister te worden. In elk ander land benoemt de leider.
- In een ander land leeft je karakter onder een schuilnaam met een verzonnen levensverhaal. De leider ziet nooit voor wie iemand werkt. Er duiken ook gewone AI-kandidaten op die er precies hetzelfde uitzien, en soms werkt er zo een voor een AI-land.
- Vanaf de derde maand geef je opdrachten: "Doe iets als …". Zonder functie kan je karakter luisteren, roddelen en netwerken. Als minister kan het echt ingrijpen: troepen verplaatsen, akkoorden opzeggen, aan de begroting draaien of dossiers doorspelen, afhankelijk van de dienst.
- Is het land van een speler, dan schrijf je ook zelf het advies dat die speler te lezen krijgt, en bepaal je hoe je karakter zich in gesprekken gedraagt.
- Opdrachten voor karakters tellen niet mee bij je vijf bevelen: één per karakter, hoogstens vier per maand.
- Een karakter kan een zetel winnen in de staatsinstelling, stemmen over wetten, moties indienen en minister worden. Bevelen die op het bureau van jouw infiltrant komen, kan je laten uitvoeren, laten liggen of laten verdraaien.
- Je kan ook zelf vermomd rondlopen in dat kapitool en gesprekken afluisteren.
- Hoe brutaler je bent, hoe meer argwaan. Een spion laat sporen na en kan ontmaskerd worden. Oorlog verklaren of kernwapens inzetten kan een karakter nooit.

## Muziek

Het spel maakt zelf muziek, met een andere sfeer per tijdperk. Wil je eigen muziek, zet dan een bestand met de naam `muziek.mp3` in de map `public`. Gebruik enkel muziek die je mag gebruiken, zeker als je repository openbaar is.

## Gratis online zetten

Je hoeft niets te installeren.

1. **Pak de zip uit.**
2. **GitHub.** Maak een account op github.com, klik op *New repository* en kies *Private*. Klik op *uploading an existing file* en sleep alles wat ín de map `wereldmacht` zit naar je browser. Klik op *Commit changes*.
3. **Render.** Maak een account op render.com met je GitHub-login. Kies *New*, dan *Blueprint*, en kies je repository. Render vraagt om:
   - `ADMIN_WACHTWOORD`: het wachtwoord voor het beheerscherm. Kies iets dat je vrienden niet raden.
   - `GEMINI_API_KEYS` en `GROQ_API_KEYS`: gratis sleutels van aistudio.google.com en console.groq.com, met komma's ertussen. Mag leeg blijven, je kan ze later in het beheerscherm toevoegen.
   - `TOEGANGSCODE`: een code die iedereen nodig heeft om mee te spelen. Mag leeg blijven.
4. Na een paar minuten krijg je een link op `onrender.com`. Start een spel en stuur de uitnodigingslink naar je vrienden.

Lukt *Blueprint* niet? Kies *New*, *Web Service*, build command `npm install`, start command `npm start`, plan *Free*, en vul de waarden in bij *Environment*. Voeg dan ook `OPSLAG_GEHEIM` toe met een lange willekeurige tekst.

## Het beheerscherm

Open het via de Inkomhal of tijdens het kiezen van je land. Achter je wachtwoord kan je, ook midden in een spel:

- sleutels toevoegen, uitzetten of verwijderen (Gemini, Groq, of elke dienst die werkt zoals OpenAI)
- omschakelen tussen online AI, enkel Ollama, of gemengd
- een testvraag stellen en zien welke sleutel vastzit
- de tijd per maand, de lengte van het spel, het aantal bevelen en de crisissen aanpassen
- spelers verwijderen, een andere gastheer kiezen of de maand afsluiten

## Ollama gebruiken

Met Ollama denkt je eigen pc na, dus zonder gratis limieten. Dat werkt ook als het spel op Render staat: jouw browser geeft de vragen door.

1. Installeer Ollama van ollama.com en haal een model binnen. Met een videokaart van 6 GB passen bijvoorbeeld `gemma4:e2b` of `qwen3.5:4b`.
2. Sluit Ollama af in de taakbalk. Zoek in Windows naar "omgevingsvariabelen" en voeg `OLLAMA_ORIGINS` toe met het adres van je spel, bijvoorbeeld `https://wereldmacht.onrender.com`. Start Ollama opnieuw.
3. Open het beheerscherm en klik op *Gebruik Ollama op deze pc*. Vraagt je browser toegang tot je lokale netwerk, sta dat toe.

Hou dat tabblad open. Kleine modellen schrijven minder mooi Nederlands en zijn trager dan de online diensten. De gemengde stand is daarom meestal het best: online voor de grote beslissingen, Ollama voor gesprekken, krant en ministers. De vragen van alle spelers passeren langs die pc.

## Goed om te weten

- **De server slaapt** na 15 minuten zonder spelers en wordt wakker in ongeveer een minuut. Render wist dan zijn schijf. Daarom bewaart de browser van elke speler een versleutelde kopie van het spel, en die van de beheerder een kopie van de instellingen.
- **Sleutels** uit hetzelfde Google-project of dezelfde Groq-organisatie delen één limiet.
- **Zonder AI** speelt het spel verder met vaste regels. Die begrijpen enkel gewone bevelen.
- **Oude spellen** uit versie 1 en 2 werken niet meer in versie 3.
- **Wachten op het maandeinde** duurt korter: krant en adviezen worden op de achtergrond geschreven terwijl jij al verder speelt. In Beheer kies je tussen Snel en Uitgebreid.
- **Grenzen** zijn altijd die van vandaag. Rijken en koloniën ontstaan doordat landen bij een ander land horen, dus Oost-Duitsland staat bijvoorbeeld niet apart op de kaart.

## Op je eigen pc

Installeer Node 20 of nieuwer, hernoem `.env.voorbeeld` naar `.env` en dubbelklik op `start-op-mijn-pc.bat`. Draait Ollama al, dan wordt het vanzelf gevonden.

Cijfers zijn speelbare schattingen. De geschiedenis is een vertrekpunt: elke grote gebeurtenis kan ook niet gebeuren. Kaart: Natural Earth (publiek domein). Lettertypes: Jersey 15, Barlow en Special Elite (vrije licenties).
