# Wereldmacht

Jij en je vrienden besturen elk een land vanuit je kapitool, in 1914, 1936, 1950 of vandaag. De AI bestuurt de rest.

## Hoe je speelt

Je schrijft wat je wil doen, tot vijf bevelen per maand. Alles mag. De AI beslist wat ervan komt, wie het merkt en hoe groot de kans is dat het lukt.

Grote dingen vragen opbouw, en de server dwingt dat af:

- **Oorlog** bereid je maanden voor. Aanvallen zonder aanleiding kan, maar kost je veel steun en vrienden.
- **Spionage** gaat in drie stappen: een contact, een netwerk, iemand hogerop. Pas met een netwerk kan je saboteren, pas met iemand hogerop kan je omkopen. Word je betrapt, dan begin je van nul.
- **De atoombom** kent vijf fasen en duurt ruim drie jaar, met uranium en tegenslag onderweg. In 1914 kan het niet. Inzetten kan enkel in een lange oorlog, bij hoge wereldspanning, en na een maand bedenktijd.
- **Uitvindingen** duren negen maanden tot drie jaar.
- **Grote landen** geven zich pas over na meerdere doorbraken.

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
- **Oude spellen** uit versie 1 werken niet meer in versie 2.
- **Grenzen** zijn altijd die van vandaag. Rijken en koloniën ontstaan doordat landen bij een ander land horen, dus Oost-Duitsland staat bijvoorbeeld niet apart op de kaart.

## Op je eigen pc

Installeer Node 20 of nieuwer, hernoem `.env.voorbeeld` naar `.env` en dubbelklik op `start-op-mijn-pc.bat`. Draait Ollama al, dan wordt het vanzelf gevonden.

Cijfers zijn speelbare schattingen. De geschiedenis is een vertrekpunt: elke grote gebeurtenis kan ook niet gebeuren. Kaart: Natural Earth (publiek domein). Lettertypes: Jersey 15, Barlow en Special Elite (vrije licenties).
