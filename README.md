# SPÅR — Vinylarkiv

En responsiv, statisk webbapp för vinylsamlingar med en CSS 3D-hylla, svep, fram-/baksida, kategorier och Discogs-sökning.

## Publicera på Vercel

1. Lägg `index.html`, `rack.js`, `rack.css`, `manifest.webmanifest`, `vercel.json`, mapparna `api/` och `icons/` och denna README i roten på ett GitHub-repository.
2. Importera repositoryt från Vercel → Add New → Project.
3. Välj Framework Preset **Other**, Root Directory `./`, ingen byggkommando eller särskild output directory.
4. Deploy. Ändringar på huvudgrenen distribueras därefter via Vercels GitHub-integration.

## Data och begränsningar

- Katalog och foton lagras lokalt i IndexedDB per webbläsare och webbursprung; ingen molnsynkronisering.
- Använd export/import av JSON för säkerhetskopiering och överföring.
- Discogs-token anges i appens inställningar och hålls bara i sessionens minne. Lägg aldrig token i repositoryt.
- Discogs pris är lägsta aktuella annonspris, inte median för historiska försäljningar. Egna uppskattningar kan anges manuellt.
- Demoposterna är fiktiva och kan tas bort. Streckkodsläsning beror på webbläsarstöd; OCR laddas från extern CDN.
- CSS 3D använder perspektiv och separata omslagsytor, inte en WebGL-motor.

## Omslagstext med Google Cloud Vision

Lägg till `GOOGLE_VISION_API_KEY` som en hemlig miljövariabel för Production i Vercel och publicera på nytt. Begränsa nyckeln till Cloud Vision API i Google Cloud. Skanningen skickar vid behov omslagsbilder via Vercels funktion till Google för textigenkänning. Om Cloud Vision saknas, ger fel eller inte hittar text försöker appen läsa omslaget lokalt med Tesseract.

Produktionssidan och dess OCR-endpoint är publika. Sätt en lämplig användningskvot för Cloud Vision i Google Cloud innan nyckeln aktiveras för den publika sidan.


## Hyllplats och sökning

Ange hylla eller fack på en enskild skiva eller för en hel snabbimport. Sök på exempelvis `B2 jazz` för att kombinera plats och genre. Sökningen omfattar även årtal, anteckningar, katalognummer och Discogs-ID. Välj **Visa alla** för att nollställa sökningen och kategorin.

## Visuell webbsökning

Knappen **Bildsök på webben** använder en separat funktion. Ange både `GOOGLE_VISION_API_KEY` och `SPAR_SCAN_PASSWORD` (minst 16 tecken) i Vercels miljövariabler och publicera på nytt. Ange sedan lösenordet i SPÅR under inställningar. GET `/api/identify` visar om funktionen är aktiverad. Lösenordet gäller bara webbsökningen. Vanlig textavläsning via `/api/vision` är fortfarande publik.

## Webbläsartest

Kör från projektroten med Node.js 22 eller senare och Google Chrome installerat.

```sh
npm install --no-save --package-lock=false playwright-core@1.66.0
node tests/browser.cjs
```

Testet använder en isolerad profil, lokala bilder och simulerade API-svar. Det testar bland annat liggande läge, fotokön efter omladdning, hyllplats och matchning av streckkoder.
