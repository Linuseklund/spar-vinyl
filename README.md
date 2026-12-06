# SPÅR — Vinylarkiv

En responsiv, statisk webbapp för vinylsamlingar med en CSS 3D-hylla, svep, fram-/baksida, kategorier och Discogs-sökning.

## Publicera på Vercel

1. Lägg `index.html`, `vercel.json` och denna README i roten på ett GitHub-repository.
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
