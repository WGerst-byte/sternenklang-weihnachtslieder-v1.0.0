<div align="center">
  <img src="assets/images/icon.png" width="112" alt="Sternenklang – App-Icon mit goldenem Stern über einer Tanne" />
  <h1>Sternenklang</h1>
  <p><strong>Weihnachtslieder zum Mitsingen</strong></p>
  <p>Ein stilles, offline-fähiges Liederbuch für Advent und Weihnachten:<br>
  <strong>20 bekannte deutsche Weihnachtslieder</strong> mit allen Strophen –<br>
  liebevoll gestaltet für Web, Android und iOS.</p>
  <p>
    <a href="https://expo.dev"><img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white"></a>
    <a href="https://react.dev"><img alt="React 19.3" src="https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=0B2A22"></a>
    <a href="https://reactnative.dev"><img alt="React Native 0.88" src="https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=0B2A22"></a>
    <a href="https://www.typescriptlang.org"><img alt="TypeScript 6.0" src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white"></a>
    <a href="https://developer.mozilla.org/de/docs/Web/Progressive_web_apps"><img alt="PWA – offline-fähig" src="https://img.shields.io/badge/PWA-offline--f%C3%A4hig-E7B75C"></a>
    <a href="LICENSE"><img alt="Lizenz: MIT" src="https://img.shields.io/badge/Lizenz-MIT-0B2A22"></a>
  </p>
</div>

> **Kurz gesagt:** Sternenklang ist ein ruhiges digitales Liederbuch für Advent und
> Weihnachten – vollständig, durchsuchbar, ohne Ablenkung. Die App läuft im Browser als
> installierbare PWA (nach dem ersten Laden auch offline) und ist für native
> Android-/iOS-Builds über Expo vorbereitet. Es gibt keine Konten, kein Tracking und kein
> Backend; Favoriten und Leseeinstellungen bleiben auf deinem Gerät.

## Inhalt

- [Was die App kann](#was-die-app-kann)
- [Ein Blick hinein](#ein-blick-hinein)
- [Schnellstart](#schnellstart)
- [Auf GitHub hochladen und veröffentlichen](#auf-github-hochladen-und-veröffentlichen)
- [Auf dem Smartphone installieren](#auf-dem-smartphone-installieren)
  - [Weg A: PWA über GitHub Pages (empfohlen)](#weg-a-pwa-über-github-pages-empfohlen)
  - [Weg B: Native App mit Expo (optional)](#weg-b-native-app-mit-expo-optional)
- [Technik](#technik)
- [Projektstruktur](#projektstruktur)
- [Skripte](#skripte)
- [Inhalte pflegen](#inhalte-pflegen)
- [Design und Marke](#design-und-marke)
- [Datenschutz und Offline](#datenschutz-und-offline)
- [Tests und Qualität](#tests-und-qualität)
- [Fehlerbehebung](#fehlerbehebung)
- [Grenzen und Ideen](#grenzen-und-ideen)
- [Lizenz und Rechte](#lizenz-und-rechte)
- [Danke](#danke)

## Was die App kann

| **20** Lieder | **57** Strophen | **339** Liedzeilen | **5** Kategorien | **4** Schriftgrößen |
| :---: | :---: | :---: | :---: | :---: |
| aus der Sammlung | vollständig | unverändert | zum Filtern | Klein bis XL |

- **Alle Texte an einem Ort** – 20 deutsche Weihnachtslieder mit sämtlichen Strophen,
  Original-Credits (Text, Melodie, Text und Musik) und Notizen der Vorlage; Nummerierung
  und Zeilenumbrüche bleiben erhalten.
- **Suche mit Gespür für Umlaute** – live über Titel, Liedzeilen, Credits, Kategorien und
  Nummern. Umlaute und `ß` werden gefaltet: `suesser`, `süsser` und `susser` finden
  „Süßer die Glocken nie klingen“, `frohliche` findet „Fröhliche“, `strasse` findet
  „Straße“. Zu Treffern erscheint die passende Liedzeile mit hervorgehobener Stelle.
- **Kategorien und Favoriten** – Filterchips für *Alle*, *Favoriten*, *Klassiker*,
  *Besinnlich*, *Fröhlich*, *Kirchlich* und *Für Kinder*; Suche und Filter lassen sich
  kombinieren. Favoriten bleiben auf dem Gerät gespeichert, auch nach einem Neustart.
  Dazu ein **Zufallslied** aus den gerade sichtbaren Treffern und freundliche Leerzustände.
- **Lesen nach Wunsch** – vier Schriftgrößen (*Klein*, *Mittel*, *Groß*, *XL*) mit
  großzügigem Zeilenabstand; die Wahl bleibt gespeichert.
- **Kopieren und Teilen** – kopiert den vollständigen Liedtext mit Credits und
  Quellenzeile. Auf Android/iOS öffnet „Teilen“ das System-Menü; im Browser wird die
  Web-Share-API genutzt, wenn vorhanden, sonst die Zwischenablage. Ein Toast bestätigt.
- **Weiterlesen & Bildschirm wach** – vorheriges/nächstes Lied, Zurück zur Übersicht und
  eine gestaltete „Seite nicht gefunden“-Ansicht. Beim Lesen bleibt der Bildschirm wach
  (nativ; im Browser, wo die Screen Wake Lock API verfügbar ist); der Hinweis darunter
  erscheint nur, wenn die Funktion wirklich verfügbar ist.
- **Offline als PWA** – Manifest, Icons und ein versionierter Service Worker laden alle
  20 Liedseiten und die App-Hülle in den Cache. Nach dem ersten vollständigen Besuch
  funktioniert das Liederbuch ohne Netz.
- **Privat by Design** – keine Anmeldung, keine Konten, kein Tracking, keine Werbung, kein
  Backend, keine Drittanbieter-Aufrufe. Favoriten und Schriftgröße liegen lokal.
- **Festlich und zugänglich** – Marke „Stern auf Tanne“, warmes Papier und Champagnergold;
  mobile-first, Fokusringe, beschriftete Bedienelemente, Touchziele ab 44 px,
  `prefers-reduced-motion`, deutsche Screenreader-Texte – die Oberfläche ist durchgängig
  deutsch.
- **Bewusst ohne Audio und Noten** – es werden keine Aufnahmen oder Melodien abgespielt und
  keine Noten angezeigt. Sternenklang ist ein Liederbuch zum Lesen, Mitsingen und Teilen.

## Ein Blick hinein

| Startseite (mobil) | Liedansicht (mobil) |
| :---: | :---: |
| <a href="docs/screenshots/home-mobile.png"><img src="docs/screenshots/home-mobile.png" width="290" alt="Startseite von Sternenklang auf dem Smartphone mit Winterhimmel-Hero, Suche, Kategorie-Filtern und Liederliste"></a> | <a href="docs/screenshots/song-mobile.png"><img src="docs/screenshots/song-mobile.png" width="290" alt="Liedansicht von Sternenklang auf dem Smartphone mit Liedtitel, Strophen, Schriftgrößen-Steuerung sowie Kopieren- und Teilen-Buttons"></a> |
| **Sternenhimmel, Suche und Liederliste** | **Lesefläche mit Strophen, Schriftgröße, Kopieren und Teilen** |

| Startseite (Desktop) | Liedansicht (Desktop) |
| :---: | :---: |
| <a href="docs/screenshots/home-desktop.png"><img src="docs/screenshots/home-desktop.png" width="100%" alt="Startseite von Sternenklang auf dem Desktop mit zentriertem Liederbuch, Suche und Liederliste"></a> | <a href="docs/screenshots/song-desktop.png"><img src="docs/screenshots/song-desktop.png" width="100%" alt="Liedansicht von Sternenklang auf dem Desktop mit zentrierter Lesespalte und Strophen"></a> |
| **Redaktionelles Liederbuch für große Bildschirme** | **Zentrierte Lesespalte auf warmem Papier** |

Die Aufnahmen stammen aus dem finalen Produktions-Build (Mobile: 390 × 844, Desktop:
1440 × 1000). Klicke ein Bild an, um es in voller Größe zu öffnen.

## Schnellstart

**Voraussetzungen:** [Node.js 24](https://nodejs.org) (siehe [`.nvmrc`](.nvmrc)) und
[pnpm 11](https://pnpm.io) – festgelegt auf `pnpm@11.28.5`. Am einfachsten über Corepack:

```bash
corepack enable
pnpm install
pnpm start        # Expo-Dev-Server: QR-Code für Expo Go (Android) bzw. Kamera (iOS)
pnpm web          # Web-Entwicklung im Browser (Expo Dev-Server)
```

Kein Corepack? `npm install -g pnpm@11.28.5`. Der Service Worker ist im Entwicklungsmodus
absichtlich aus; Installierbarkeit und Offline-Betrieb testest du mit dem
Produktions-Build:

```bash
pnpm build:web    # statischer Export nach dist/ inkl. Service Worker und 404-Seite
pnpm serve:web    # dist/ lokal ausliefern: http://127.0.0.1:4173/
```

Prüfen und testen:

```bash
pnpm check        # TypeScript, ESLint und 46 Inhaltstests
EXPO_BASE_PATH="" pnpm build:web
pnpm test:e2e     # E2E gegen dist/; startet den statischen Server selbst
```

In PowerShell `$env:EXPO_BASE_PATH = ""` vor `pnpm build:web` setzen. Lokal nutzt
Playwright ein installiertes Microsoft Edge; ohne Edge einmalig
`pnpm exec playwright install chromium`. Die Suite erwartet `dist/index.html` und bricht
sonst mit klarem Hinweis ab. Für lokale Entwicklung sind keine Umgebungsvariablen nötig;
`EXPO_BASE_PATH` und `EXPO_PUBLIC_SITE_URL` setzt der Pages-Workflow automatisch. Wie du
einen Unterpfad-Build nachstellst, steht in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Auf GitHub hochladen und veröffentlichen

Die **GitHub-Pages-Seite** ist der einfachste Weg zur installierbaren App: kostenlos, ohne
Store und ohne Entwicklerkonto. Das Projekt ist als lokales Git-Repository mit einem
Initial-Commit auf dem Branch `main` vorbereitet; ein GitHub-Remote ist noch nicht
verbunden. Der Deploy-Workflow baut die PWA bei jedem Push auf `main` und ist auch manuell
startbar.

### 1. Leeres Repository anlegen

Neues, **leeres** GitHub-Repository anlegen (ohne README, `.gitignore`, Lizenz) – z. B.
`sternenklang`. Ob öffentlich oder privat, entscheidest du; beachte
[`COPYRIGHT.md`](COPYRIGHT.md). Pages in privaten Repositories kann einen
kostenpflichtigen GitHub-Plan erfordern.

### 2. Projekt verbinden und pushen

```bash
git status
git branch -M main
git remote add origin https://github.com/<DEIN-GITHUB-NAME>/<REPO-NAME>.git
git push -u origin main
```

Ohne vorhandenen `.git`-Ordner vorher `git init`, `git add .` und
`git commit -m "Initial commit: Sternenklang 1.0.0"` ausführen. Mit **GitHub Desktop**
geht es über *Add Local Repository* → *Publish repository*. Beim **Web-Upload** müssen
`.github/` (beide Workflows), `.gitignore` und `.nvmrc` mit – Browser-Uploads übersehen
Punktdateien leicht. `node_modules/`, `dist/` und Testartefakte schließt die
[`.gitignore`](.gitignore) aus.

### 3. GitHub Pages aktivieren

**Einmalig und möglichst vor dem ersten Deploy:** **Settings → Pages → Build and
deployment → Source: GitHub Actions**. Der Workflow kann Pages nicht selbst einschalten;
lief der erste Deploy davor, scheitert er am Schritt *Configure GitHub Pages*. Danach neu
starten: **Actions → „Deploy PWA to GitHub Pages“ → „Run workflow“** (Branch `main`).

[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) läuft bei Push
auf `main` und über `workflow_dispatch`, prüft mit `pnpm check`, ermittelt über
`actions/configure-pages` **Basis-Pfad und Seiten-URL** und baut damit `pnpm build:web`.
Du musst also **keinen Basis-Pfad und keine Domain** eintragen. Details (inkl.
`.nojekyll` und eigene Domain) stehen in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

### 4. Seite öffnen

Nach dem grünen Deploy (Link `page_url` im Actions-Log):

| Seiten-Typ | Repository-Name | URL |
| --- | --- | --- |
| Projektseite (Standard) | `<REPO-NAME>` | `https://<DEIN-GITHUB-NAME>.github.io/<REPO-NAME>/` |
| User-/Organisationsseite | `<DEIN-GITHUB-NAME>.github.io` | `https://<DEIN-GITHUB-NAME>.github.io/` |
| Eigene Domain | beliebig | `https://<DEINE-DOMAIN>/` |

Die Projektseite ist der Normalfall; der Workflow baut dann mit `/<REPO-NAME>`. Für eine
**eigene Domain**: unter *Settings → Pages → Custom domain* eintragen, DNS beim Registrar
setzen (CNAME für Subdomains, A/AAAA für Apex), HTTPS aktivieren und neu deployen –
Details in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#13-eigene-domain).

### Beschreibung und Topics

Vorschlag für die Repository-Beschreibung:

> Sternenklang – ein stilles, offline-fähiges Weihnachtsliederbuch mit 20 deutschen
> Weihnachtsliedern als PWA (Expo, React Native, TypeScript).

Topics: `weihnachtslieder`, `christmas-carols`, `expo`, `expo-router`, `react-native`,
`pwa`, `offline`, `typescript`, `github-pages`.

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) prüft bei Pull Requests, Pushes auf
`main` und manuell Typecheck, Lint, Inhaltstests sowie den Web-Build mit Smoke-Checks
(u. a. 20 exportierte Liedseiten, `sw.js`, `404.html`). Die E2E-Suite ist derzeit kein
CI-Job (siehe [Tests und Qualität](#tests-und-qualität)).

## Auf dem Smartphone installieren

**Weg A (PWA)** ist für die meisten der richtige: kostenlos, ohne Store, ohne Apple- oder
Google-Konto. **Weg B (native App)** ist optional und braucht Entwicklerkonten.

### Weg A: PWA über GitHub Pages (empfohlen)

Voraussetzung: der erfolgreiche Deploy aus dem vorigen Abschnitt. Öffne die Pages-URL auf
dem Gerät:

| Gerät | Installation |
| --- | --- |
| **Android** (Chrome/Edge) | URL öffnen → Menü **⋮** → **„App installieren“** bzw. **„Zum Startbildschirm hinzufügen“**; Chrome bietet die Installation oft auch selbst an. |
| **iPhone / iPad** (Safari) | URL in **Safari** öffnen → **Teilen**-Symbol → **„Zum Home-Bildschirm“** → **„Hinzufügen“**. |
| **Desktop** (Chrome/Edge) | Installationssymbol in der Adressleiste bzw. Menü → **„App installieren“**. |

1. Seite online öffnen und **vollständig laden lassen** – erst dann legt der Service
   Worker den Offline-Cache an.
2. Über das jeweilige Menü installieren bzw. zum Home-Bildschirm hinzufügen und die App
   über das neue Symbol starten (ohne Browserleiste).
3. **Offline testen:** Flugmodus an, App schließen und erneut öffnen – alle 20 Lieder und
   die Suche funktionieren weiter.

In jedem modernen Browser läuft die Seite auch ohne Installation; ein Installationsangebot
gibt es vor allem in Chromium-Browsern und auf iOS über Safari. HTTPS ist Voraussetzung
für Service Worker und Installation – GitHub Pages liefert das automatisch.

**Updates:** Jeder Deploy erzeugt einen neuen, inhaltlich gehashten Cache
(`sternenklang-<build-id>`). Der Service Worker lädt die neue Fassung, ersetzt die alte
und räumt den vorherigen Cache auf; Schließen und erneutes Öffnen bzw. Neuladen holt den
neuen Stand. Ein bereits offener Tab kann bis dahin die alte Hülle zeigen. **Offline:**
Startseite, alle 20 Liedseiten, Schriften, Icons und Skripte liegen im Cache; Navigationen
lädt die App zuerst aus dem Netz und fällt sonst auf die gecachte Seite zurück. Der erste
Besuch und jedes Update brauchen eine Verbindung.

Technik: [Post-Export-Skript](scripts/postexport-web.mjs),
[Service-Worker-Vorlage](scripts/pwa/sw-template.js),
[PWA-Manifest](public/manifest.webmanifest), [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

### Weg B: Native App mit Expo (optional)

Die native Konfiguration ist vorbereitet. **EAS-Cloud-Builds, Expo Go und ein Lauf auf
echten Geräten wurden in dieser Umgebung nicht ausgeführt** – dafür sind eigene Expo-,
Apple- bzw. Google-Konten nötig. Die PWA ist der geprüfte und einfachste Weg.

**Expo Go (schnell ausprobieren):**

```bash
pnpm install
pnpm start
```

QR-Code mit **Expo Go** (Android) bzw. der Kamera (iOS) scannen; Gerät und Rechner im
selben WLAN. Expo Go muss SDK 58 unterstützen – halte die App aktuell. Expo Go ist kein
Store-Build: eigene Icons, Splash und Verteilung kommen über EAS.

**EAS Build (Android und iOS):** Voraussetzungen sind ein kostenloses **Expo-Konto**, die
[EAS CLI](https://docs.expo.dev/build/setup/) (≥ 16 laut `eas.json`) – z. B.
`npm install -g eas-cli` –, für **iOS** das **Apple Developer Program** (kostenpflichtig;
ohne Apple-Konto bleibt auf dem iPhone die PWA der Weg) und für **Google Play** ein
**Play-Console-Konto** (für die interne Test-APK nicht nötig). In den Befehlen unten steht
`eas` für die installierte CLI; ohne globale Installation kannst du überall
`pnpm dlx eas-cli@latest` statt `eas` schreiben.

```bash
eas login
eas init        # legt das EAS-Projekt an / verknüpft es – braucht Expo-Konto
```

`app.config.ts` enthält noch keine EAS-Projekt-ID; da die Konfiguration dynamisch ist,
kann `eas init` sie nicht automatisch hineinschreiben. Ergänze die von EAS ausgegebene
UUID selbst als `extra.eas.projectId` (bei Organisationskonten ggf. zusätzlich `owner`).
Die voreingestellten IDs
`de.sternenklang.weihnachtslieder` (iOS) und der Android-Package-Name solltest du für
einen eigenen Store-Auftritt vorher auf freie IDs ändern.

| Profil (`eas.json`) | Ergebnis | Wofür |
| --- | --- | --- |
| `development` | Development Client, intern | setzt `expo-dev-client` voraus (nicht in `package.json`; `npx expo install expo-dev-client`); für den Einstieg reicht Expo Go |
| `preview` | interne Testversion; Android als **APK** | APK direkt installieren; iOS: Ad-hoc-Verteilung an registrierte Geräte |
| `production` | Store-Build; Android als **AAB**; `autoIncrement: true` | Google Play, App Store, TestFlight |

```bash
# Android: interne Test-APK (kein Play-Console-Konto nötig)
eas build --platform android --profile preview

# Android: Store-Bundle + Einreichung bei Google Play
eas build --platform android --profile production
eas submit --platform android --profile production

# iOS: TestFlight / App Store (Apple Developer Account nötig)
eas build --platform ios --profile production
eas submit --platform ios --profile production
```

EAS baut in der Cloud und liefert Download-Link/QR-Code; die APK installierst du auf
Android („Installation aus unbekannten Quellen“ erlauben). Für Google Play brauchst du
App-Eintrag und Zugangsdaten bzw. ein Service-Account für `eas submit` (oder manueller
AAB-Upload). Für iOS sind Apple-ID, App-Eintrag und Zugangsdaten nötig; eine interne
iOS-Vorschau (`--profile preview`) braucht registrierte Geräte (`eas device:create`).
`eas.json` nutzt `appVersionSource: "remote"`: EAS verwaltet `buildNumber` und
`versionCode` serverseitig und erhöht sie im `production`-Profil automatisch
(`autoIncrement: true`). Die Werte in `app.config.ts` (`version: "1.0.0"`,
`buildNumber: "1"`, `versionCode: 1`) sind Startwerte; die nutzerseitige `version` pflegst
du bei einem Release selbst.

**Kein OTA:** EAS Update ist nicht eingerichtet (`expo-updates` fehlt). Native Änderungen
erfordern bislang einen neuen Build; die PWA aktualisiert sich über ihren Service Worker.
Mehr zu Signierung, Stores und Fehlersuche: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Technik

| Baustein | Einsatz im Projekt |
| --- | --- |
| **Expo SDK 58** (`~58.1.4`) | Managed Workflow, Build und Web-Export |
| **React 19.3** · **React Native 0.88.2** · **React Native Web 0.21** | gemeinsame UI für Android, iOS und Web |
| **Expo Router 58.1** | dateibasiertes Routing, typisierte Routen, statischer Export |
| **TypeScript 6.0** (strict) | Typen für Songs, Routen und Komponenten |
| **Expo Fonts & SVG** | gebündelte Schriften (Fraunces, Lora, DM Sans); gezeichnete Sterne und Tannen |
| **AsyncStorage 2.2** · **Lucide React Native** | lokale Favoriten/Lesegröße; lokale Bedien-Icons |
| **Node 24 · pnpm 11.28.5** | Entwicklung, Skripte, CI |
| **Node Test Runner · Playwright 1.66** | 46 Inhaltstests; E2E für Mobile und Desktop |
| **GitHub Actions & Pages** · **EAS Build** | automatischer PWA-Deploy; optionale native Builds (vorbereitet, hier nicht ausgeführt) |

- **Statisches Rendering mit Metadaten:** `web.output: 'static'`; Startseite und alle 20
  Liedseiten werden vorgerendert. `generateStaticParams()` erzeugt `/lied/<slug>/`,
  `generateMetadata()` liefert Titel und Beschreibung pro Seite, und
  [`src/app/+html.tsx`](src/app/+html.tsx) ergänzt `<html lang="de">`, Open Graph, Twitter
  Card, Canonical-URL, Fokus-Stile, PWA-Links und die Service-Worker-Registrierung.
- **React Compiler und typisierte Routen** sind in [`app.config.ts`](app.config.ts)
  aktiviert (`experiments.reactCompiler`, `experiments.typedRoutes`).
- **Eigene PWA-Pipeline:** [`scripts/postexport-web.mjs`](scripts/postexport-web.mjs)
  normalisiert die Routen zu Verzeichnis-URLs, erzeugt `404.html` und `.nojekyll`, prüft
  Manifest, Icons, Head-Tags und Precache-Liste und generiert aus
  [`scripts/pwa/sw-template.js`](scripts/pwa/sw-template.js) den versionierten `dist/sw.js`.
- **Design-Tokens statt Streumuster:** Farben, Schriften, Abstände, Radien und Lesegrößen
  stehen zentral in [`src/theme/tokens.ts`](src/theme/tokens.ts).
- **Keine externen Laufzeit-Ressourcen:** Schriften und Icons sind gebündelt; es gibt
  keine CDN- oder Google-Fonts-Anfragen und keine `fetch`-Aufrufe in `src/`.
- **Datensparsamkeit:** minimale Workflow-Rechte (`contents: read`, `pages: write`,
  `id-token: write`), keine Geheimnisse im Repository, keine Backend-Verbindung.

## Projektstruktur

```text
weihnachtslieder-app/
├── .github/workflows/          # ci.yml, deploy-pages.yml (GitHub Actions)
├── assets/
│   ├── brand/                  # Markenquelle: SVG-Master, Build-Skripte, Notizen, Vorschau
│   └── images/                 # App-Icon, Splash, adaptive Android-Icons, Favicon
├── content/
│   └── weihnachtslieder-original.md   # Quellensammlung (erste Fassung maßgeblich)
├── docs/
│   ├── CREDITS.md · DESIGN.md · DEPLOYMENT.md
│   └── screenshots/            # finale Aufnahmen für dieses README
├── public/                     # PWA-Manifest, Icons, OG-Bild, robots.txt, .nojekyll
├── scripts/
│   ├── parse-songs.mjs         # Markdown → typisierte Lieddaten
│   ├── postexport-web.mjs      # PWA-Nachbearbeitung nach dem Web-Export
│   ├── serve-web.mjs           # statischer Server für QA und lokal
│   └── pwa/sw-template.js      # Service-Worker-Vorlage
├── src/
│   ├── app/                    # Expo-Router: _layout, index, lied/[id], +html, +not-found
│   ├── components/             # Snowfall, StarDivider, StarGlyph
│   ├── data/songs.ts           # generiert – nicht von Hand bearbeiten
│   ├── features/
│   │   ├── home/               # Hero, Suche, Filter, Liederliste, Leerzustände
│   │   └── song/               # Reader, Toolbar, Strophen, Navigation, Topbar, Toast
│   ├── hooks/ · lib/ · providers/   # Insets/Bewegung; Suche, Teilen, Feedback; Einstellungen
│   └── theme/tokens.ts         # Farben, Schriften, Abstände, Lesegrößen
├── tests/
│   ├── content/                # 46 Inhaltstests (Node Test Runner)
│   └── e2e/                    # Playwright-Specs und Helfer
├── app.config.ts · eas.json · playwright.config.ts · package.json · tsconfig.json
├── eslint.config.js · .prettierrc · .editorconfig · .nvmrc · .gitignore
└── CHANGELOG.md · COPYRIGHT.md · LICENSE · README.md
```

**Wo du was findest**

| Datei | Rolle |
| --- | --- |
| [`src/app/_layout.tsx`](src/app/_layout.tsx) · [`src/app/index.tsx`](src/app/index.tsx) · [`src/app/lied/[id].tsx`](src/app/lied/[id].tsx) | Schriften und Provider; Start- und Liedroute mit Metadaten und statischen Parametern |
| [`src/features/home/HomeScreen.tsx`](src/features/home/HomeScreen.tsx) · [`src/features/song/SongReader.tsx`](src/features/song/SongReader.tsx) | Such-, Filter- und Favoritenlogik; Leseansicht, Keep-Awake, Kopieren/Teilen, Navigation |
| [`src/lib/songs.ts`](src/lib/songs.ts) · [`src/providers/app-settings.tsx`](src/providers/app-settings.tsx) | Suche mit Umlaut-/ß-Faltung, Filter, Nachbarlieder; lokale Favoriten und Lesegröße |
| [`scripts/parse-songs.mjs`](scripts/parse-songs.mjs) · [`src/data/songs.ts`](src/data/songs.ts) | Inhaltspipeline und generierte Lieddaten |
| [`scripts/postexport-web.mjs`](scripts/postexport-web.mjs) · [`scripts/pwa/sw-template.js`](scripts/pwa/sw-template.js) | PWA-Build, Precache und Service Worker |
| [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) · [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Pages-Deploy; CI-Prüfungen und Smoke-Checks |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) · [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/CREDITS.md`](docs/CREDITS.md) | Deployment-Details, Gestaltung, Lizenzen |

## Skripte

Alle Befehle laufen im Projektordner.

| Skript | Befehl | Zweck |
| --- | --- | --- |
| `pnpm start` | `expo start` | Expo-Dev-Server starten; QR-Code für Expo Go |
| `pnpm android` | `expo start --android` | Dev-Server mit Android-Ziel (Emulator oder Gerät) |
| `pnpm ios` | `expo start --ios` | Dev-Server mit iOS-Ziel (Simulator, macOS) |
| `pnpm web` | `expo start --web` | Web-Entwicklung im Browser |
| `pnpm songs:build` | `node scripts/parse-songs.mjs` | `src/data/songs.ts` aus der Markdown-Sammlung erzeugen |
| `pnpm export:web` | `expo export --platform web` | statischer Web-Export nach `dist/` (ohne PWA-Nachbearbeitung) |
| `pnpm postexport:web` | `node scripts/postexport-web.mjs` | PWA-Nachbearbeitung: Routen, 404, `.nojekyll`, Service Worker, Prüfungen |
| `pnpm build:web` | `expo export --platform web && node scripts/postexport-web.mjs` | vollständiger Produktions-Build der PWA nach `dist/` |
| `pnpm serve:web` | `node scripts/serve-web.mjs dist` | `dist/` lokal ausliefern (Standard: `http://127.0.0.1:4173/`) |
| `pnpm typecheck` | `tsc --noEmit` | TypeScript-Prüfung |
| `pnpm lint` | `eslint .` | ESLint |
| `pnpm format` | `prettier --write .` | Dateien gemäß `.prettierignore` formatieren (nicht Inhalte, Assets oder generierte Daten) |
| `pnpm format:check` | `prettier --check .` | Formatierung prüfen |
| `pnpm test:content` | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/content/*.test.mjs` | 46 Inhaltstests |
| `pnpm test:e2e` | `playwright test` | E2E-Suite gegen `dist/` (Server wird automatisch gestartet) |
| `pnpm test:e2e:ui` | `playwright test --ui` | E2E-Suite im interaktiven Playwright-UI-Modus |
| `pnpm test` | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/content/*.test.mjs && playwright test` | Inhaltstests und E2E (vorher `pnpm build:web`) |
| `pnpm check` | `tsc --noEmit && eslint . && node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/content/*.test.mjs` | schnelle Gesamtprüfung (auch im CI-Workflow) |

> **E2E-Hinweis:** `pnpm test:e2e` braucht einen frischen Produktions-Build in `dist/`
> (`EXPO_BASE_PATH="" pnpm build:web`). Lokal wird Microsoft Edge verwendet, falls
> installiert; sonst einmalig `pnpm exec playwright install chromium`. Der Server startet
> auf Port `4173`; `PW_BASE_URL`, `PW_CHANNEL`, `PW_EXECUTABLE_PATH`, `PW_WORKERS` und
> `PORT` überschreiben die Konfiguration (siehe [`playwright.config.ts`](playwright.config.ts)).

## Inhalte pflegen

Die Lieddaten werden **nicht von Hand** in der App gepflegt, sondern deterministisch aus
der Quellsammlung erzeugt:

```text
content/weihnachtslieder-original.md
        │  scripts/parse-songs.mjs  (streng, deterministisch)
        ▼
src/data/songs.ts   (generiert, typisiert, eingecheckt)
        │
        ├─ Home: Suche, Filter, Liedliste
        └─ /lied/<slug>/: Reader, Metadaten, Teilen
```

- **Quelle:** [`content/weihnachtslieder-original.md`](content/weihnachtslieder-original.md)
  enthält die Sammlung zweimal. Der Parser verwendet ausschließlich die **erste** Fassung
  und verwirft alles ab der ersten Überschrift `## 💎 Zusammenfassung`; die zweite Kopie
  kann nicht in die App gelangen.
- **Parser:** [`scripts/parse-songs.mjs`](scripts/parse-songs.mjs) erwartet ein strenges
  Muster: `## N. Titel`, Credit-Zeilen (`**Text:** …`, `**Melodie:** …`),
  Strophenüberschriften (`**1. Strophe**`, optional mit Klammernotiz) und reine
  Liedzeilen. Unbekanntes Markdown, fehlende Strophen, Whitespace-Fehler oder eine falsche
  Liedzahl lassen den Build fehlschlagen, statt still Texte zu verändern.
- **Ergebnis:** 20 Lieder, 57 Strophen, 339 Zeilen, 26 Credit-Einträge; 1–2 Kategorien pro
  Lied aus *Klassiker* (8), *Besinnlich* (11), *Fröhlich* (7), *Kirchlich* (7) und *Für
  Kinder* (7). Die Summe übersteigt 20, weil Lieder mehreren Kategorien angehören.
- **Slugs und Kategorien** stehen fest in `SONG_SLUGS` und `CATEGORIES_BY_SLUG` (z. B.
  `stille-nacht`, `o-du-froehliche`, `suesser-die-glocken-nie-klingen`).

```ts
export type Song = {
  id: string;             // Slug, z. B. "stille-nacht"
  number: number;         // 1–20 in Sammlungsreihenfolge
  title: string;          // Titel wie in der Quelle
  credits: { label: string; value: string }[];
  categories: ('klassiker' | 'besinnlich' | 'froehlich' | 'kirchlich' | 'kinder')[];
  stanzas: { label: string; note?: string; lines: string[] }[];
};
```

**So änderst du Texte oder fügst Lieder hinzu**

1. Bearbeite die Quelle in `content/weihnachtslieder-original.md`.
2. Regeneriere die Daten: `pnpm songs:build`.
3. Prüfe mit `pnpm test:content` und `pnpm check`.
4. Für **neue oder entfernte Lieder** zusätzlich anpassen: `SONG_SLUGS` und
   `CATEGORIES_BY_SLUG` im Parser, die Erwartungen in
   `tests/content/support/content-fixture.mjs` sowie die Zählwerte in
   `tests/e2e/helpers/content.ts`. Die Nummerierung in der Quelle muss lückenlos bei 1
   beginnen; die Tests zeigen, was noch nicht passt. Beachte die Rechtehinweise in
   [`COPYRIGHT.md`](COPYRIGHT.md).
5. `node scripts/parse-songs.mjs --check` meldet, ob `src/data/songs.ts` zur Quelle passt;
   `--stdout` gibt die erzeugte Datei nur aus.

Die **46 Inhaltstests** in `tests/content/` prüfen u. a. die erste Fassung, Titel, Slugs,
Strophen- und Zeilenzahlen, Credits, Kategorien, den Erhalt von Umlauten, ß, Apostrophen
und Mundart, Determinismus sowie das TypeScript-Schema. Sie parsen die Quelle unabhängig
vom Produktionsparser – Abweichungen fallen sofort auf.

## Design und Marke

**Leitidee:** „Ein modernes Liederbuch für stille Abende.“ Tiefes Tannengrün und ein
funkelnder Winterhimmel treffen auf warmes Papier, Champagnergold und sparsame
Beerenrot-Siegel. Die Anmutung ist redaktionell und ruhig – der Text steht im Zentrum.

**Marke „Stern auf Tanne“:** Ein facettierter Achtzackstern in Champagnergold krönt eine
vielstufige Tanne in warmem Creme auf tiefem Tannengrün. Die Tanne wirkt wie geschichtetes
Papier oder ein Letterpress-Relief, der Stern wie gebürstete Folie; eine hauchfeine
Umlaufbahn, Schneeflocken und Körnung halten das Motiv editorial statt cartoonhaft. Das
Icon trägt keine Schrift und bleibt bis 24 px lesbar. Mehr in
[`assets/brand/brand-notes.md`](assets/brand/brand-notes.md) und im Markenblatt
[`assets/brand/brand-preview.png`](assets/brand/brand-preview.png).

| Rolle | Farbe | Token |
| --- | --- | --- |
| Winterhimmel / Tannengrün | `#071B17` / `#0B2A22` | `night` / `pine` |
| Warmes Creme / Papier | `#FAF4E6` / `#FFFCF4` | `cream` / `paper` |
| Tinte auf Papier | `#18342C` | `ink` |
| Champagnergold | `#E7B75C` | `gold` |
| Beere (sparsamer Akzent) | `#B44132` | `berry` |

Alle Tokens stehen in [`src/theme/tokens.ts`](src/theme/tokens.ts). **Schriften:**
Fraunces für Überschriften und Liedtitel, Lora für Liedtexte, DM Sans für Metadaten,
Buttons und Fließtext. **Jost** kommt nur in der Markenkunst (OG-Bild, Markenblatt) vor
und wird zur Laufzeit nicht geladen. Alle Schriften sind gebündelt.

- **Responsiv:** mobile-first für 320–430 px; auf Desktop eine zentrierte, redaktionelle
  Seite (max. 860 px Übersicht, max. 720 px Leseansicht), keine horizontalen Überläufe.
- **Lesefläche:** warmes Papierblatt über dunklem Hero, Strophennummern, Notizen und
  Credits; vier persistierte Schriftgrößen von Klein (17/29) bis XL (25/42).
- **Zugänglichkeit:** semantische Rollen und deutsche Labels, `accessibilityState`,
  Live-Regionen für Trefferzahlen/Toasts, sichtbare Fokusringe, Touchziele ab 44 px,
  dekorative Elemente ausgeblendet, `prefers-reduced-motion`. Ein vollständiger
  Screenreader-Test und ein formeller WCAG-Audit stehen noch aus.

Leitfaden: [`docs/DESIGN.md`](docs/DESIGN.md); Markenregeln:
[`assets/brand/brand-notes.md`](assets/brand/brand-notes.md).

## Datenschutz und Offline

**Es verlässt nichts dein Gerät.** Kein Backend, keine Konten, keine Anmeldung, keine
Analyse, kein Tracking, keine Werbung, keine Telemetrie; die App ruft keine
Drittanbieter-Dienste auf. Liedtexte, Schriften, Icons und Skripte sind Teil des Builds.
Die einzige Verbindung ist das Laden der Webseite selbst – und was du selbst auslöst:
„Teilen“ übergibt den Text an das System-Menü, „Kopieren“ an die Zwischenablage.

| Speicherort | Inhalt |
| --- | --- |
| `sternenklang.preferences.v1` (AsyncStorage; im Web `localStorage`) | `{ favoriteIds: string[], lyricSize: 0–3 }` – Favoriten und Lesegröße |
| Service-Worker-Cache (Web/PWA) | statische Dateien der App unter einem Build-Hash; keine persönlichen Daten |

Im privaten Modus bzw. bei gesperrtem Speicher bleibt die App nutzbar; Einstellungen
gelten dann nur für die Sitzung. Beim Löschen der Websitedaten bzw. App-Daten sind
Favoriten und Lesegröße zurückgesetzt. Es werden keine zusätzlichen Berechtigungen
angefordert (kein Standort, keine Kamera, kein Mikrofon, keine Kontakte).

**Offline-Verhalten der PWA**

- Nach dem ersten vollständigen Laden sind Startseite, alle 20 Liedseiten, Schriften,
  Icons, Skripte und Manifest im Cache; Suche, Filter und Favoriten funktionieren offline.
- **Navigationen** beantwortet der Service Worker zuerst aus dem Netz und fällt offline
  auf die passende gecachte Seite zurück, zuletzt auf die 404-Seite. **Statische Dateien**
  kommen zuerst aus dem Cache.
- Der Cache heißt `sternenklang-<build-id>`; die Build-ID ist ein Inhalts-Hash über alle
  vorab gecachten Dateien, die Vorlage und den Basis-Pfad. Jeder neue Build bekommt einen
  neuen Cache; der Worker wartet nicht auf alte Tabs (`skipWaiting`), übernimmt die
  Kontrolle und löscht veraltete Caches.
- Der Service Worker wird nur im **Produktions-Build** registriert, nicht im Dev-Server.
  `EXPO_PUBLIC_PWA_SW=false` schaltet ihn für einen Build bewusst ab. Er behandelt nur
  Same-Origin-`GET`-Anfragen unter dem Basis-Pfad; fremde Ursprünge und andere Methoden
  bleiben unberührt.
- Ein Update braucht einen Online-Besuch: Der neue Worker wird geladen, aktiviert und
  ersetzt den alten Cache; Neuladen bzw. Schließen und Öffnen holt den neuen Stand.

**Bildschirm wachhalten:** `expo-keep-awake` hält den Bildschirm in der Liedansicht wach
(Android/iOS; im Web über die Screen Wake Lock API, sofern verfügbar und sichtbar). Beim
Verlassen wird die Sperre freigegeben. Tiefergehende Details und Debugging stehen in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#15-pwa-pipeline-im-detail) und im
[Service-Worker-Template](scripts/pwa/sw-template.js).

## Tests und Qualität

**Inhaltstests (Node Test Runner):** 46 Tests in 10 Suites, alle grün. Sie prüfen die
Quelle unabhängig vom Parser und vergleichen sie mit dem generierten `src/data/songs.ts`
(u. a. 20 Lieder, 57 Strophen, 339 Zeilen, Zeilenzahlen, Credits, Kategorien, Slugs,
Titel, Typografie, Determinismus, Schema). Lauf: `pnpm test:content`.

**End-to-End-Tests (Playwright):** Die Suite prüft den **Produktions-Export** (`dist/`)
gegen einen echten statischen Server in zwei Projekten – *mobile* (390 × 844, Touch,
isMobile) und *desktop* (1440 × 1000) – mit Microsoft Edge bzw. Chromium. Abgedeckt sind
unter anderem:

- **Startseite:** Hero, Metadaten und alle 20 Lieder; Kategoriechips mit erwarteten
  Zählern; Suche inkl. Umlaut-/ß-Faltung, Trefferzeile und Zurücksetzen; UND-Kombination
  aus Suche und Filter; Favoriten (Toggle, Persistenz, Leerzustände); Zufallslied;
  Navigation und Zurück; alle Zeilen erreichbar.
- **Liedansicht:** Deep Links mit vollständigem Text, Credits und Notizen; Vor-/Zurück-
  Karten inklusive Grenzen; Scroll-Reset beim Liedwechsel; synchroner Favoritenstatus;
  vier Schriftgrößen inklusive Grenzen und Persistenz; Kopieren mit Toast; Teilen mit
  Web-Share-Erfolg/Abbruch und Zwischenablage-Fallback; ungültige Lied-ID und 404-Seite.
- **Inhalt und Metadaten:** 20 Lieder, 57 Strophen, 339 Zeilen; originale
  Strophennummerierung (Lieder 8 und 9); Dialektnotiz bei Lied 18; alle 20 Liedseiten
  direkt erreichbar; Titel, Beschreibung, Canonical, Open Graph, Manifest und Icons je
  Seite.
- **PWA und Offline:** Registrierung und Kontrolle des Service Workers; Precache von
  App-Hülle und 20 Liedseiten; Offline-Neuladen von Startseite und Lied-URLs inklusive
  Weiter-Navigation; Serververtrag (no-cache für HTML/`sw.js`, Redirects, cachebare
  Assets, echte 404-Antworten).
- **Barrierefreiheit, Bewegung, Layout:** Rollen, Namen, States, Live-Regionen und
  Überschriften; Tab-Reihenfolge, Fokusring und Tastaturbedienung; Touchziele ab 44 px;
  WCAG-AA-Kontraste; reduzierte Bewegung; 320–1440 px; visuelle Aufnahmen von Start,
  Suche, Leerzuständen, Favoriten, Liedansicht, XL-Text, Toast und 320-px-Ansicht.

**Ergebnis auf dem finalen Build (`sternenklang-fb844f90452c`):** 85 Tests in 9
Spec-Dateien über beide Projekte – **83 bestanden, 2 absichtlich übersprungen,
0 fehlgeschlagen, 0 flaky** (Laufzeit ca. 1,8 min; Microsoft Edge/Chromium). Die beiden
Skips sind projektbedingt: Der 320-px-Screenshot-Test läuft nur im Desktop-Projekt, die
44-px-Touchziel-Messung nur im Mobile-Projekt. Automatische Fixtures lassen keine
Konsolen- oder Seitenfehler zu (außer den erwarteten 404-Antworten).

**Weitere Prüfungen**

- `pnpm check` ist grün: `tsc --noEmit`, `eslint .` (0 Fehler, 0 Warnungen) und 46/46
  Inhaltstests. `pnpm check` enthält **nicht** die E2E-Suite; `pnpm test` kombiniert
  Inhaltstests und E2E (nach `pnpm build:web`).
- Der Produktions-Build validiert sich selbst: Manifest, Icons (Größe und PNG-Signatur),
  OG-Bild (1200 × 630), PWA-Head-Tags in allen HTML-Seiten, Precache-URLs und
  Service-Worker-Syntax. Der CI-Smoke-Check prüft zusätzlich 20 Liedseiten, `404.html`,
  `.nojekyll`, `sw.js` und `manifest.webmanifest`.
- **Unterpfad-Build geprüft:** Ein separater Build mit
  `EXPO_BASE_PATH=/weihnachtslieder-app` wurde getestet – Manifest, Icons, Assets und
  Service-Worker-Scope lagen korrekt unter dem Präfix; Redirects und Offline-Betrieb
  funktionierten.
- Die Aufnahmen in `docs/screenshots/` stammen aus dem Produktions-Build (390 × 844 und
  1440 × 1000).

**GitHub Actions:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) führt bei Pull
Requests, Pushes auf `main` und manuell `pnpm check`, den Web-Build für das
Wurzelverzeichnis und die Smoke-Checks aus. Die E2E-Suite ist derzeit **kein** CI-Job; sie
läuft lokal und wurde in dieser Umgebung auf dem finalen Build bestanden. Der
Deploy-Workflow führt vor dem Deploy ebenfalls `pnpm check` aus.

**Stand der Verifikation (18.12.2026):** `pnpm check` ist grün (TypeScript strict,
ESLint, 46/46 Inhaltstests). Der finale Produktions-Build (`pnpm build:web`,
Service-Worker-Build `sternenklang-fb844f90452c`) enthält 20 Liedseiten und einen
Precache von 104 URLs (ca. 11,2 MB); der Service Worker registriert sich und precacht die
App-Hülle samt aller Liedseiten. Die Playwright-Suite lief auf diesem Build mit
**83 bestandenen von 85 Tests** (2 projektbedingt übersprungen, 0 fehlgeschlagen,
0 flaky) in 9 Spec-Dateien. Zusätzlich geprüft: ein Unterpfad-Build mit
`/weihnachtslieder-app` (Manifest, Assets, Service-Worker-Scope, Redirects, Offline)
sowie die vier Aufnahmen in `docs/screenshots/`. **Nicht geprüft:** EAS-Cloud-Builds,
Expo Go, echte iOS-/Android-Geräte, echtes System-Teilen-Menü (Web-Share mit Stubs) und
Safari/Firefox.

## Fehlerbehebung

| Problem | Ursache | Lösung |
| --- | --- | --- |
| *Configure GitHub Pages* scheitert; Seite 404 oder ohne CSS | Pages nicht auf „GitHub Actions“ gestellt, Deploy unvollständig oder Jekyll verwirft `_expo/` | **Settings → Pages → Source: GitHub Actions**, dann Workflow neu starten; URL mit `/<REPO-NAME>/`; `.nojekyll` muss im Artifact sein (`include-hidden-files: true`); Actions-Log prüfen; nicht `dist/` manuell in einen Pages-Branch laden |
| Deploy startet nicht | Push nicht auf `main` oder Workflow fehlt | Auf `main` pushen oder **Actions → „Run workflow“**; prüfen, ob `.github/workflows/deploy-pages.yml` im Repo liegt |
| Kein Installationsangebot | Browser ohne PWA-Installation oder Seite unvollständig geladen | Chrome/Edge nutzen; iOS: **Safari → Teilen → „Zum Home-Bildschirm“**; einmal vollständig laden; die App läuft auch ohne Installation im Browser |
| Alte Version oder kein Offline | Service Worker/alter Tab; Dev-Server statt Produktions-Build; erster Besuch unvollständig | Tab neu laden bzw. App schließen und neu öffnen; notfalls Websitedaten löschen; `pnpm build:web` + `pnpm serve:web` bzw. Pages nutzen (nicht `pnpm web`); einmal online vollständig laden |
| `pnpm test:e2e` bricht sofort ab | `dist/index.html` fehlt | `EXPO_BASE_PATH="" pnpm build:web` (PowerShell: `$env:EXPO_BASE_PATH = ""` voranstellen) |
| Playwright findet keinen Browser | Kein Edge installiert und Chromium nicht geladen | `pnpm exec playwright install chromium` oder Edge installieren; in CI `--with-deps chromium` |
| Expo Go öffnet die App nicht / SDK-Fehler | Expo Go zu alt oder Gerät nicht im selben Netz | Expo Go aktualisieren (SDK 58); gleiches WLAN; alternativ `pnpm web` oder EAS-Build |
| Schriften fehlen oder sehen anders aus | `dist/index.html` per `file://` geöffnet oder Assets fehlen | Über `pnpm serve:web` bzw. GitHub Pages öffnen; Schriften sind gebündelt und werden nicht von Google geladen |
| `eas build` bricht bei Anmeldung/Projekt ab | Nicht eingeloggt, kein EAS-Projekt oder fehlendes Konto | `eas login`, `eas init`; Expo-Konto; App-IDs prüfen; iOS braucht Apple Developer, Google Play ein Play-Console-Konto |
| Eigene Domain zeigt 404 | DNS oder Pages-Domain noch nicht aktiv | Domain unter **Settings → Pages → Custom domain** eintragen, DNS setzen (CNAME für Subdomains, A/AAAA für Apex), HTTPS aktivieren, neu deployen |
| `pnpm` oder `node` nicht gefunden | Node 24 fehlt oder Terminal-PATH veraltet | Node 24 installieren, Terminal neu öffnen, `corepack enable`; `node -v` und `pnpm -v` prüfen |

Mehr zu Pages, eigener Domain, Unterpfad-Builds und EAS steht in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Grenzen und Ideen

**Bewusst nicht enthalten**

- **Kein Audio, keine Melodien, keine Noten:** Sternenklang ist ein Liederbuch zum Lesen
  und Mitsingen – ohne Wiedergabe, Playback oder Notensätze.
- **Kein Dark Mode / Theme-Umschalter:** Die Gestaltung ist fest – dunkler Winterhimmel
  für Hero und Leseansicht, warmes Papier für den Text.
- **Keine Konten, keine Synchronisierung:** Favoriten und Lesegröße leben nur auf dem
  jeweiligen Gerät bzw. Browserprofil.

**Grenzen der Lieferung**

- **Native Builds sind vorbereitet, nicht gebaut:** EAS-Profile und App-Konfiguration
  existieren; Cloud-Builds, Store-Einreichung und Gerätetests wurden hier nicht
  ausgeführt. Ohne Apple Developer Account bleibt auf dem iPhone die PWA der praktikable
  Weg.
- **Kein OTA/EAS Update:** `expo-updates` ist nicht eingerichtet. Native Aktualisierungen
  brauchen derzeit einen neuen Build; die PWA aktualisiert sich über ihren Service Worker.
- **E2E nicht im CI:** Der CI-Workflow prüft Typen, Lint, Inhaltstests, Web-Build und
  Smoke-Checks; die Playwright-Suite läuft lokal bzw. in der QA-Umgebung. Sie nutzt
  Chromium/Edge-Emulation – keine echten Geräte, kein Safari und kein Firefox. Das echte
  System-Teilen-Menü wurde nicht auf Geräten getestet; Web-Share wurde mit Stubs für
  Erfolg, Abbruch und Verweigerung sowie dem Zwischenablage-Fallback geprüft.
- **Inhaltlicher Umfang:** Nur die 20 Lieder der Sammlung; neue Lieder erfordern
  Parser-, Test- und ggf. Rechtearbeit (siehe [Inhalte pflegen](#inhalte-pflegen)).
- **PWA-Grenzen:** Erster Besuch und Updates brauchen eine Verbindung; das
  Installationsangebot hängt vom Browser ab; beim Löschen der Websitedaten verschwinden
  Favoriten und Offline-Cache.
- **Barrierefreiheit:** Viele Maßnahmen sind umgesetzt und getestet (Rollen, Labels,
  Tastaturbedienung, Fokusringe, 44-px-Ziele, Kontraste). Bekannte Eigenheit: In der
  Liedansicht beginnt die Tab-Reihenfolge in der Lese-Toolbar; die Buttons der oberen
  Leiste (Zurück, Favorit) folgen zuletzt. Alle Bedienelemente sind erreichbar, die
  Fokusringe sichtbar und es gibt keine Tastaturfalle. Ein vollständiger
  Screenreader-Test und ein formeller WCAG-Audit stehen noch aus.

**Ideen für später** (keine Zusagen): Audio- oder Melodiebegleitung (nur mit geklärten
Rechten), Transponieren bzw. Notenansicht, Dark Mode, weitere Sammlungen oder Sprachen,
EAS Update, die E2E-Suite in CI und ein Screenreader-Audit.

## Lizenz und Rechte

- **Code und eigene Gestaltung:** MIT-Lizenz – siehe [`LICENSE`](LICENSE). Das umfasst
  Quellcode, App-Design, die eigens erstellten Illustrationen und die Markenassets.
- **Liedtexte:** Nicht Teil der MIT-Lizenz. Die Texte stammen aus der bereitgestellten
  Sammlung; Rechte an Text, Übersetzung, Bearbeitung oder Melodie können bei Dritten
  liegen. Für öffentliche Repositories, App-Stores oder gewerbliche Nutzung bitte vorher
  prüfen – Details und Hinweise zum Entfernen einzelner Lieder stehen in
  [`COPYRIGHT.md`](COPYRIGHT.md).
- **Schriften und Icons:** Fraunces, Lora, DM Sans und Jost unter SIL Open Font License
  1.1; Lucide unter ISC; weitere Bibliotheken unter ihren jeweiligen Lizenzen. Die
  vollständige Übersicht steht in [`docs/CREDITS.md`](docs/CREDITS.md).
- **Marke:** „Sternenklang“ und „Stern auf Tanne“ wurden für dieses Projekt neu entworfen;
  die Markenassets stehen – soweit nicht anders gekennzeichnet – unter MIT. Die Rechte an
  den Liedtexten bleiben davon unberührt.

## Danke

Dieses Liederbuch wäre ohne die Menschen hinter den Liedern, Schriften, Icons und
Open-Source-Werkzeugen nicht möglich. Alle Quellen und Lizenzen stehen in
[`docs/CREDITS.md`](docs/CREDITS.md), der rechtliche Rahmen in [`COPYRIGHT.md`](COPYRIGHT.md).
Der [Design-Leitfaden](docs/DESIGN.md) und die [Markennotizen](assets/brand/brand-notes.md)
zeigen, wie daraus „Sternenklang“ wurde.

Frohe Weihnachten und fröhliches Mitsingen! ✨
