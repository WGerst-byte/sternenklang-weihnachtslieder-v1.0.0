# Rechte an Inhalten und Gestaltung

## Quellensammlung

Die Liedtexte, Strophenangaben und Autorenzuordnungen in dieser App stammen aus der vom
Auftraggeber bereitgestellten Sammlung `content/weihnachtslieder-original.md`
(„Gängige deutsche Weihnachtslieder und ihre Texte“). Die Datei enthält die Sammlung
zweimal; die App verwendet ausschließlich die erste, vollständige Fassung mit 20 Liedern,
57 Strophen und 339 Zeilen. Die Texte wurden nicht umgeschrieben, gekürzt oder sprachlich
korrigiert. Rechtschreibung, Mundart, Apostrophe und Zeilenumbrüche entsprechen der
Vorlage.

Die Sammlung enthält überwiegend gemeinfreie Volks- und Kirchenlieder. Bei einzelnen
Liedern können Text, Übersetzung, Bearbeitung oder Melodie noch urheberrechtlich geschützt
sein. Dazu zählen insbesondere:

- **„In der Weihnachtsbäckerei“** – Text und Musik: Rolf Zuckowski (1987)
- **„Der kleine Trommler“** – traditionelle englische Weihnachtsweise; die deutschsprachige
  Nachdichtung kann urheberrechtlich geschützt sein
- **„Süßer die Glocken nie klingen“** – Text: Friedrich Wilhelm Kritzinger (1856); Melodie
  und Bearbeitungen können je nach Fassung Schutz genießen
- **„Tochter Zion, freue dich“** – Melodie nach Georg Friedrich Händel; Bearbeitungen können
  geschützt sein

Die Zuordnung „traditionell“ oder eine Jahresangabe in der Sammlung ist keine rechtliche
Prüfung. Für eine **öffentliche Veröffentlichung** (z. B. öffentliches GitHub-Repository,
App-Store-Veröffentlichung oder gewerbliche Nutzung) sollte vorher geprüft werden, ob für
die enthaltenen Texte und Melodien Rechte Dritter bestehen und ob eine Erlaubnis oder
Lizenz erforderlich ist. Das gilt auch für ein öffentliches Repository, über das die
Liedtexte über GitHub Pages abrufbar sind. Für rein private Nutzung im Familien- und
Freundeskreis ist das Risiko in der Regel geringer; eine Rechtsberatung ersetzt dieser
Hinweis nicht.

Die App spielt bewusst **keine Audioaufnahmen oder Melodien** ab und stellt keine Noten
bereit. Sie ist ein digitales Liederbuch zum Lesen und Mitsingen. Auch Texte werden nicht
an Dritte übermittelt: „Kopieren“ und „Teilen“ sind Aktionen, die du selbst auslöst.

## Code und Gestaltung

Der Quellcode, die App-Gestaltung, die eigens erstellten Illustrationen und die
Markenassets „Sternenklang“ stehen – soweit nicht anders gekennzeichnet – unter der
MIT-Lizenz (siehe [`LICENSE`](LICENSE)). Die MIT-Lizenz erstreckt sich **nicht** auf die
Liedtexte oder auf fremde Schriften, Icons und Bibliotheken.

## Schriften, Icons und Open Source

- **Fraunces**, **Lora** und **DM Sans** – App-Schriften, Google Fonts, SIL Open Font
  License 1.1.
- **Jost** – nur in der Markenkunst (OG-Bild, Markenblatt) verwendet, Owen Earl /
  Google Fonts, SIL Open Font License 1.1; keine App-Schrift zur Laufzeit.
- **Lucide Icons** – ISC-Lizenz.
- **Expo, React, React Native, Expo Router, React Native Web** – MIT-Lizenz.
- Weitere Bibliotheken und ihre Lizenzen sind in [`docs/CREDITS.md`](docs/CREDITS.md) und den
  jeweiligen Paketen unter `node_modules/` dokumentiert.

Marke, App-Icon, Social-Preview und die im Code gezeichneten Illustrationen wurden für
dieses Projekt neu entworfen. Die im Brand-Arbeitsordner verwendeten Schriftdateien
unterliegen den jeweiligen Open-Font-Lizenzen.

## Entfernung einzelner Lieder

Falls ein Lied aus rechtlichen Gründen nicht öffentlich gezeigt werden soll, ist die
Sammlung bewusst nicht als „Ein-Klick-Auswahl“ gebaut: Struktur und Vollständigkeit sind
über Parser und Tests abgesichert. Für eine solide Entfernung gehst du so vor:

1. Streiche das Lied in `content/weihnachtslieder-original.md` – in der ersten Fassung und
   sinnvollerweise auch in der zweiten, damit die Quelle eindeutig bleibt. Die Nummerierung
   der verbleibenden Lieder muss lückenlos bei 1 beginnen.
2. Entferne den zugehörigen Slug aus `SONG_SLUGS` und den Eintrag aus `CATEGORIES_BY_SLUG`
   in `scripts/parse-songs.mjs`. Prüfe, ob jede Kategorie noch belegt ist; andernfalls
   passe die Kategorie-Labels bzw. -Listen an.
3. Erzeuge die Daten mit `pnpm songs:build` neu.
4. Passe die Erwartungswerte in `tests/content/` und `tests/e2e/helpers/content.ts` an
   (u. a. 20 Lieder, 57 Strophen, 339 Zeilen, Kategorienzahlen) und lasse
   `pnpm test:content` sowie – nach `pnpm build:web` – `pnpm test:e2e` laufen. Die Tests
   zeigen dir, welche Erwartungen noch nicht passen.

Alternativ kannst du für eine öffentliche Veröffentlichung die nötigen Rechte einholen
oder das Repository privat halten; ob GitHub Pages für private Repositories verfügbar
ist, hängt vom GitHub-Plan ab. Für eine reine Privatkopie ohne Veröffentlichung ist dieser
Aufwand in der Regel nicht nötig.
