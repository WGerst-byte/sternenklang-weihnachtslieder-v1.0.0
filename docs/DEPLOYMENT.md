# Deployment & native Builds

Dieses Dokument ergänzt das [README](../README.md) um die Details hinter dem
GitHub-Pages-Deployment, die PWA-Pipeline und die optionalen nativen Builds mit EAS.
Kurzfassung und Schritt-für-Schritt-Anleitung für Einsteiger:innen stehen im README unter
[Auf GitHub hochladen](../README.md#auf-github-hochladen-und-veröffentlichen) und
[Auf dem Smartphone installieren](../README.md#auf-dem-smartphone-installieren).

**Status in dieser Lieferung:** Der statische Web-Build, die PWA und der Offline-Betrieb
wurden geprüft. Die EAS-Profile sind vorbereitet; **EAS-Cloud-Builds, Expo Go auf echten
Geräten und Store-Einreichungen wurden hier nicht ausgeführt** – dafür braucht es eigene
Expo-, Apple- und Google-Konten.

## 1. GitHub Pages

### 1.1 Was der Workflow tut

[`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml) heißt im
Actions-Tab **„Deploy PWA to GitHub Pages“** und läuft

- bei jedem Push auf `main`,
- manuell über **Actions → „Deploy PWA to GitHub Pages“ → „Run workflow“**
  (`workflow_dispatch`).

Er nutzt die Rechte `contents: read`, `pages: write` und `id-token: write`. Die
Concurrency-Gruppe `pages` verhindert parallele Deployments; ein laufender Deploy wird
nicht abgebrochen (`cancel-in-progress: false`).

| Schritt | Was passiert |
| --- | --- |
| Checkout & Setup | Repository auschecken, pnpm in der Version aus `packageManager` (11.28.5) und Node 24 einrichten, `pnpm install --frozen-lockfile` |
| **Configure GitHub Pages** | `actions/configure-pages` liest die Pages-Konfiguration und liefert `base_path` (z. B. `/weihnachtslieder-app`) und `base_url` (z. B. `https://name.github.io/weihnachtslieder-app`) |
| Prüfen | `pnpm check` – Typecheck, Lint und Inhaltstests |
| Bauen | `pnpm build:web` mit `EXPO_BASE_PATH=${{ steps.pages.outputs.base_path }}` und `EXPO_PUBLIC_SITE_URL=${{ steps.pages.outputs.base_url }}`; `EXPO_NO_TELEMETRY=1` |
| Artifact | `actions/upload-pages-artifact` lädt `dist/` hoch – mit `include-hidden-files: true`, damit `.nojekyll` mitkommt |
| Deploy | `actions/deploy-pages` veröffentlicht das Artifact in der Umgebung `github-pages`; die URL steht in `steps.deployment.outputs.page_url` |

**Warum `.nojekyll`?** GitHub Pages würde sonst Jekyll über die Seite laufen lassen;
Jekyll ignoriert Verzeichnisse, die mit `_` beginnen – und damit `_expo/` mit JavaScript,
CSS und Schriften. Die Seite käme dann ohne Gestaltung und Skripte an. Der
Post-Export-Schritt erzeugt `.nojekyll` immer; der Workflow sorgt dafür, dass die
versteckte Datei im Artifact landet.

**Warum braucht es die Pages-Einstellung?** `actions/configure-pages` benötigt eine
aktivierte Pages-Site. `GITHUB_TOKEN` kann Pages nicht selbst einschalten. Daher einmalig
**Settings → Pages → Build and deployment → Source: GitHub Actions** wählen. Lief der
erste Deploy davor, scheitert er im Schritt *Configure GitHub Pages*; nach dem Umstellen
den Workflow unter **Actions** neu starten.

### 1.2 Basis-Pfad und Seiten-URL

`actions/configure-pages` liefert je nach Site-Typ unterschiedliche Werte; der Workflow
reicht sie an den Build weiter:

| Site-Typ | `base_path` | `base_url` | Öffentliche URL |
| --- | --- | --- | --- |
| Projektseite (`<user>.github.io/<repo>`) | `/<repo>` | `https://<user>.github.io/<repo>` | `https://<user>.github.io/<repo>/` |
| User-/Organisationsseite (`<user>.github.io`) | `""` | `https://<user>.github.io` | `https://<user>.github.io/` |
| Eigene Domain | `""` | `https://<domain>` | `https://<domain>/` |

- `EXPO_BASE_PATH` steuert in [`app.config.ts`](../app.config.ts) den Router-Basispfad
  (`experiments.baseUrl`), in [`src/app/+html.tsx`](../src/app/+html.tsx) Manifest-,
  Icon- und Canonical-Links sowie in [`scripts/postexport-web.mjs`](../scripts/postexport-web.mjs)
  die Precache-URLs, den Service-Worker-Scope und die Cache-Schlüssel.
- `EXPO_PUBLIC_SITE_URL` wird für absolute URLs im `<head>` gebraucht (Canonical,
  `og:image`, `og:url`, Twitter-Image). Ohne diesen Wert fällt der Build auf
  `http://localhost:4173` zurück; für lokale Builds ist das in Ordnung.
- Für einen lokalen Build ohne gesetzte Variablen ist der Basis-Pfad leer
  (Wurzelverzeichnis).

Prüfe nach dem Deploy im Log die tatsächlich verwendete `page_url`; sie ist die
verlässlichste Adresse für den ersten Aufruf.

### 1.3 Eigene Domain

1. Im Repository **Settings → Pages → Custom domain** eintragen und speichern.
2. Beim DNS-Anbieter die Einträge setzen: für eine Subdomain einen `CNAME` auf
   `<user>.github.io`, für eine Apex-Domain die von GitHub empfohlenen `A`/`AAAA`-Einträge
   (oder einen Alias, falls der Anbieter das unterstützt). Die jeweils aktuellen Werte
   stehen in der GitHub-Dokumentation
   ([Managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)).
3. Warten, bis GitHub die DNS-Prüfung bestätigt, dann **Enforce HTTPS** aktivieren.
4. Einen neuen Deploy auslösen (Push auf `main` oder „Run workflow“), damit
   `configure-pages` die eigene Domain als `base_url` liefert und der Build ohne Unterpfad
   entsteht.

Bei Deployments über GitHub Actions wird die Domain in den Pages-Einstellungen verwaltet;
eine `CNAME`-Datei im Artefakt ist dafür nicht erforderlich und wird bei
Actions-Deployments ignoriert. Ein Wechsel der Domain oder des Repository-Namens wirkt
sich auf die öffentliche URL aus – lasse danach einen frischen Deploy laufen.

### 1.4 Einen Unterpfad-Build lokal nachstellen

Der Workflow baut für Projektseiten unter `/<repo>`. Das lässt sich mit denselben
Variablen lokal nachstellen (Bash/macOS/Linux):

```bash
EXPO_BASE_PATH="/weihnachtslieder-app" \
EXPO_PUBLIC_SITE_URL="http://127.0.0.1:4173/weihnachtslieder-app" \
pnpm build:web

node scripts/serve-web.mjs dist --base-path /weihnachtslieder-app
```

PowerShell:

```powershell
$env:EXPO_BASE_PATH = "/weihnachtslieder-app"
$env:EXPO_PUBLIC_SITE_URL = "http://127.0.0.1:4173/weihnachtslieder-app"
pnpm build:web
node scripts/serve-web.mjs dist --base-path /weihnachtslieder-app
```

Die Seite läuft dann unter `http://127.0.0.1:4173/weihnachtslieder-app/`.
`serve-web.mjs` verhält sich wie GitHub Pages: Verzeichnisse werden über
`index.html` ausgeliefert, URL ohne Schrägstrich leitet auf die Variante mit Schrägstrich
um, unbekannte Pfade liefern `404.html`. Für den normalen Root-Build (und für die
E2E-Suite) setzt du die Variablen nicht bzw. startest ein neues Terminal, damit
`EXPO_BASE_PATH` wieder leer ist.

Ein solcher Unterpfad-Build mit Basis `/weihnachtslieder-app` wurde aus dem finalen
Quellstand separat geprüft: Manifest, Icons, Assets und Service-Worker-Scope lagen unter
dem Präfix, Redirects und Offline-Betrieb funktionierten.

### 1.5 PWA-Pipeline im Detail

**Manifest und `<head>`**

- [`public/manifest.webmanifest`](../public/manifest.webmanifest) nutzt bewusst relative
  URLs: `id: "./"`, `start_url: "./"`, `scope: "./"`, Icons unter `icons/…`. Dadurch bleibt
  das Manifest unter jedem Basis-Pfad gültig.
- [`src/app/+html.tsx`](../src/app/+html.tsx) rendert die deutsche Grundstruktur
  (`<html lang="de">`), Manifest-Link, Favicons, Apple-Touch-Icon, Canonical-URL, Open
  Graph/Twitter-Tags, Theme-Farbe, Fokus-Stile und die Registrierung des Service Workers.
  Die Registrierung erfolgt mit `{ scope: basePath + '/', updateViaCache: 'none' }`.
- Im Expo-Dev-Server (`NODE_ENV === 'development'`) wird kein Service Worker registriert.
  `EXPO_PUBLIC_PWA_SW=false` schaltet ihn auch in einem Produktions-Build ab – nützlich
  zum Debuggen, aber dann gibt es keine Offline-Funktion.

**Post-Export (`pnpm build:web`)**

1. `expo export --platform web` erzeugt den statischen Export nach `dist/` (Startseite,
   20 Liedseiten, `_expo/`-Assets, `public/`-Dateien).
2. [`scripts/postexport-web.mjs`](../scripts/postexport-web.mjs) normalisiert die Routen
   zu Verzeichnis-URLs (`lied/<slug>.html` → `lied/<slug>/index.html`), damit
   `/repo/lied/<slug>/` auf GitHub Pages funktioniert. Es entfernt die von Expo zusätzlich
   exportierten dynamischen Platzhalter-Seiten (z. B. `lied/[id].html`), die keine echten
   Seiten sind, und erzeugt `404.html` aus der `+not-found`-Seite.
3. Es prüft Manifest, Icons (Existenz, PNG-Signatur, deklarierte Größe), Pflicht-Assets,
   OG-Bild (1200 × 630), PWA-Head-Tags in allen HTML-Dateien und die Precache-Liste.
4. Es sammelt alle auszuliefernden Dateien, berechnet einen Inhalts-Hash (über Dateien,
   Vorlage und Basis-Pfad) und schreibt daraus `dist/sw.js` mit `sternenklang-<build-id>`
   als Cache-Namen. Fehlt etwas oder ist der Worker syntaktisch ungültig, bricht der Build
   ab.

Der Precache umfasst die App-Hülle, alle 20 Liedseiten, `404.html`, Manifest, Icons,
OG-Bild sowie sämtliche JS/CSS- und Schriftdateien (die Schriften liegen im Export unter
`assets/node_modules/.pnpm/…`). Die Chunks unter `_expo/` bleiben unangetastet – auch der
dynamische Route-Chunk `[id]-….js`, den Expo literal referenziert; er wird literal und
zusätzlich URL-kodiert (`%5Bid%5D`) geprecacht.

**Service Worker zur Laufzeit** ([Vorlage](../scripts/pwa/sw-template.js))

| Phase | Verhalten |
| --- | --- |
| `install` | Alle Precache-URLs werden einzeln mit `cache: 'reload'` geladen und abgelegt. Für `404.html` ist der von statischen Hosts gelieferte Status 404 ausdrücklich erlaubt, damit die Offline-Fehlerseite in den Cache kommt. Scheitert eine andere Datei, wird der halb gefüllte Cache gelöscht und die Installation schlägt fehl. Danach `skipWaiting()`. |
| `activate` | Alte Caches mit Präfix `sternenklang-` werden gelöscht; `clients.claim()` übernimmt offene Seiten. |
| Navigation | **Network-first**: zuerst versuchen, die Seite aus dem Netz zu holen; die Antwort wird (ohne Redirect-Hülle) für den Offline-Fall mitgespeichert. Offline werden passende Cache-Schlüssel probiert (mit/ohne Schrägstrich, `index.html`, `.html`), danach die gecachte 404-Seite mit Status 404, zuletzt eine schlichte Offline-Meldung mit Status 503. |
| Statische Dateien | **Cache-first**: Treffer aus dem Cache, sonst aus dem Netz; gleiche-Origin-`GET`-Antworten werden zur Laufzeit mitgespeichert. |
| Grenzen | Nur `GET`-Anfragen derselben Origin unter dem Basis-Pfad werden behandelt; fremde Ursprünge und andere Methoden nicht. |

**Updates:** Jeder Build mit geänderten Dateien erhält eine neue Build-ID und damit einen
neuen Cache. Der neue Worker installiert, wartet nicht auf alte Tabs und übernimmt beim
nächsten Aktivieren die Kontrolle; alte Caches werden entfernt. Ein bereits geöffneter Tab
kann bis zum Neuladen noch die alte App-Hülle anzeigen. In der installierten PWA genügt
in der Regel Schließen und erneutes Öffnen; notfalls in den Websitedaten die Cache-/
Site-Daten löschen und die Seite neu laden.

**Lokal debuggen:** In den Entwicklerwerkzeugen unter *Application → Service Workers* und
*Cache Storage* nachsehen. Der Cache heißt `sternenklang-<build-id>`; die Build-ID wird
beim Post-Export-Log ausgegeben. `pnpm serve:web` liefert HTML mit `no-cache` und
`sw.js` mit `no-store` aus, damit lokale Tests nicht an alten Antworten hängen. Der
Service Worker läuft nur in einem sicheren Kontext: lokal also unter
`http://127.0.0.1:4173` bzw. `http://localhost:4173` – nicht über eine LAN-IP mit
`http://`.

### 1.6 Smoke-Checks, CI und E2E

- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) läuft bei Pull Requests, Pushes
  auf `main` und manuell. Er führt `pnpm check`, einen Web-Build für das Wurzelverzeichnis
  und Smoke-Checks aus: `dist/index.html`, `404.html`, `.nojekyll`, `sw.js`,
  `manifest.webmanifest`, `og-image.png`, keine `dist/lied/stille-nacht.html` sowie genau
  20 exportierte Liedseiten unter `dist/lied/*/index.html`.
- **Nicht im CI:** die Playwright-Suite. Sie braucht einen Browser (lokal Edge, sonst
  Chromium) und einen frischen Build. Lokal:

  ```bash
  EXPO_BASE_PATH="" pnpm build:web
  pnpm test:e2e
  ```

  In PowerShell zuerst `$env:EXPO_BASE_PATH = ""`. `playwright.config.ts` startet
  `node scripts/serve-web.mjs dist` auf Port 4173 selbst und bricht früh mit Hinweis ab,
  wenn `dist/index.html` fehlt. Nützliche Umgebungsvariablen: `PW_BASE_URL` (bereits
  laufende Instanz statt eigenem Server), `PW_CHANNEL=msedge|chromium`,
  `PW_EXECUTABLE_PATH`, `PW_WORKERS`, `PORT`. In CI-Umgebungen wäre zuerst
  `pnpm exec playwright install --with-deps chromium` nötig.
- Screenshots für das README liegen unter `docs/screenshots/` und werden aus dem
  Produktions-Build bei 390 × 844 bzw. 1440 × 1000 erstellt.

## 2. Native Builds mit EAS

### 2.1 Was vorbereitet ist – und was nicht

| Vorhanden | Nicht vorhanden / nicht ausgeführt |
| --- | --- |
| `app.config.ts` mit Name, Slug, Scheme, iOS-Bundle-ID, Android-Package, Icons, Splash, `usesNonExemptEncryption: false` | keine `extra.eas.projectId`, kein `owner` (wird beim Verknüpfen ergänzt) |
| [`eas.json`](../eas.json) mit `appVersionSource: "remote"`, den Profilen `development`, `preview`, `production` und `submit.production` | keine EAS-Cloud-Builds, keine Store-Einreichung, keine Gerätetests in dieser Umgebung |
| Expo-Go-Anleitung über `pnpm start` | kein `expo-dev-client` in `package.json` (für das Profil `development` nötig) |
| `expo-keep-awake`, `expo-clipboard`, `expo-haptics`; Teilen über React Native `Share`/Web-Share-API | kein `expo-updates`/EAS Update, keine OTA-Konfiguration |

Die App ist ein **Managed-Workflow**-Projekt: `android/` und `ios/` werden nicht
eingecheckt (siehe `.gitignore`), native Projekte erzeugt EAS bei Bedarf in der Cloud.
Vor dem ersten Build solltest du `version` und die App-IDs in
[`app.config.ts`](../app.config.ts) prüfen; `ios.buildNumber` und `android.versionCode`
dienen als Startwerte für die Remote-Verwaltung.

### 2.2 Voraussetzungen

- **Expo-Konto** (kostenlos) für EAS Build, auch für die interne Android-APK.
- **EAS CLI** in Version ≥ 16 (laut `eas.json`): `npm install -g eas-cli` (oder
  `pnpm add -g eas-cli`) – alternativ jeweils `pnpm dlx eas-cli@latest …`. In den
  Befehlen unten steht `eas` für die global installierte CLI.
- **Apple Developer Program** für iOS-Geräte, TestFlight und App Store. Ohne
  Apple-Konto bleibt auf dem iPhone die PWA der Weg.
- **Google Play Console** für die Veröffentlichung im Play Store; für die interne
  `preview`-APK nicht nötig.
- Für iOS- und Android-Store-Builds fallen zusätzlich die Bedingungen der jeweiligen
  Plattform an (App-Eintrag, Datenschutzangaben, ggf. Signierung/Service-Account).

### 2.3 Projekt verknüpfen

```bash
eas login
eas whoami
eas init
```

`eas init` legt ein EAS-Projekt an oder verknüpft ein bestehendes. Die Konfiguration ist
jedoch dynamisch ([`app.config.ts`](../app.config.ts)); EAS kann die Projekt-ID deshalb
nicht automatisch hineinschreiben („Cannot automatically write to dynamic config …“).
Ergänze die von `eas init` ausgegebene UUID selbst – z. B.:

```ts
extra: {
  eas: { projectId: '<DEINE-EAS-PROJECT-ID>' },
},
```

Falls dein Expo-Konto zu einer Organisation gehört, kann zusätzlich `owner: '<konto-oder-org>'`
nötig sein. Die Projekt-ID ist kein Geheimnis und darf eingecheckt werden; Zugangsdaten
und Tokens gehören niemals ins Repository. Welche Werte EAS erwartet, zeigt dir der
Hinweis beim Ausführen von `eas init` bzw. `eas build`; mit `eas project:info` prüfst du
die Verknüpfung.

Die Bundle-ID `de.sternenklang.weihnachtslieder` (iOS) und der Android-Package-Name sind
voreingestellt. Für einen eigenen Store-Auftritt ändere sie vor dem ersten Build – am
besten, bevor du `eas init` ausführst – auf eine ID, die zu deinem Konto passt und noch
nicht vergeben ist.

### 2.4 Profile und Befehle

[`eas.json`](../eas.json):

| Profil | Einstellungen | Ergebnis |
| --- | --- | --- |
| `development` | `developmentClient: true`, `distribution: "internal"` | Development Client; setzt `expo-dev-client` voraus (`npx expo install expo-dev-client`), sonst nicht verwendbar |
| `preview` | `distribution: "internal"`, Android `buildType: "apk"` | interne Testversion; Android als APK; iOS als Ad-hoc-Build für registrierte Geräte |
| `production` | `autoIncrement: true`, Android `buildType: "app-bundle"` | Store-Build: AAB für Google Play bzw. iOS-Build für TestFlight/App Store |
| `submit.production` | `{}` | EAS Submit nutzt die interaktiv hinterlegten Store-Zugänge; keine zusätzliche Konfiguration nötig |

**Android – Test-APK (ohne Play-Konto)**

```bash
eas build --platform android --profile preview
```

EAS baut in der Cloud, zeigt Fortschritt und Download-Link/QR-Code. Die APK auf dem
Android-Gerät installieren („Installation aus unbekannten Quellen“ erlauben). EAS
verwaltet den Android-Keystore standardmäßig; beim ersten Build wirst du ggf. gefragt,
ob EAS ihn erzeugen soll.

**Android – Google Play**

```bash
eas build --platform android --profile production
eas submit --platform android --profile production
```

Für den Play Store brauchst du ein Play-Console-Konto, einen App-Eintrag und Zugänge für
`eas submit` (z. B. ein Google-Service-Account-JSON). Alternativ lädst du das erzeugte
AAB manuell in der Play Console hoch. Der erste Store-Upload kann je nach Konto auch
manuell einfacher sein.

**iOS – intern (Ad hoc)**

```bash
eas build --platform ios --profile preview
```

Setzt einen Apple Developer Account voraus. Die Geräte, auf denen die App laufen soll,
müssen bei EAS registriert sein; EAS fragt beim ersten internen Build danach bzw. du
registrierst sie vorher mit `eas device:create`. Die Installation erfolgt über den
Einladungslink bzw. die QR-Seite von EAS.

**iOS – TestFlight / App Store**

```bash
eas build --platform ios --profile production
eas submit --platform ios --profile production
```

Der Build landet über `eas submit` bei App Store Connect (bzw. TestFlight). Dafür sind
Apple-ID, ein App-Eintrag und Zugangsdaten nötig; EAS kann App-spezifische Passwörter
oder API-Keys verwalten. TestFlight-Builds müssen vor der Veröffentlichung ggf. die
Beta-Prüfung durchlaufen. Auch Zertifikate und Provisioning-Profile kann EAS verwalten –
beim ersten Build wirst du ggf. durch die Anmeldung bei Apple geführt.

**Versionen:** `eas.json` setzt `cli.appVersionSource` auf `remote`. EAS verwaltet
`ios.buildNumber` und `android.versionCode` damit serverseitig; das `production`-Profil
aktiviert `autoIncrement`, sodass die Build-Nummern bei jedem Production-Build
automatisch steigen. Die Werte in `app.config.ts` (`version: "1.0.0"`,
`ios.buildNumber: "1"`, `android.versionCode: 1`) sind Startwerte für die Remote-
Verwaltung und werden von EAS nicht fortgeschrieben. Die nutzerseitige Version
(`version`) pflegst du bei einem Release bewusst selbst.
`usesNonExemptEncryption: false` ist für iOS gesetzt (Export-Compliance); prüfe die
Angaben bei Bedarf für deinen Store-Eintrag.

**Kein OTA:** Es gibt kein `expo-updates` und keine Update-Kanäle. Native Änderungen
erfordern einen neuen Build. EAS Update wäre eine eigene Einrichtung
(`expo-updates`, Update-Konfiguration, Channels/Runtime-Version, neuer Build); die PWA
aktualisiert sich dagegen über ihren Service Worker. Falls du EAS Update später ergänzt,
achte darauf, dass die Update-Kanäle zu den Build-Profilen passen.

**Was du auf echten Geräten prüfen solltest** (in dieser Umgebung nicht ausgeführt):
App-Icon und Splash auf Android/iOS, sichere Bereiche (Notch/Statusleiste), Keep-Awake,
System-Teilen-Menü und Zwischenablage, Haptik, Favoriten/Schriftgröße nach Neustart sowie
die Darstellung auf kleinen und großen Geräten.

## 3. Checkliste vor der Veröffentlichung

- [ ] **Rechte geklärt:** Kann das Repository öffentlich sein, oder müssen Lieder entfernt
      werden? Siehe [`COPYRIGHT.md`](../COPYRIGHT.md). Für private Repositories hängt die
      Pages-Verfügbarkeit vom GitHub-Plan ab.
- [ ] `pnpm check` ist grün; `EXPO_BASE_PATH="" pnpm build:web` und `pnpm test:e2e` sind
      grün (letzteres lokal, da E2E nicht im CI läuft).
- [ ] Repository hochgeladen, inklusive `.github/`; **Pages-Source = GitHub Actions**;
      Deploy-Lauf grün; URL auf dem Smartphone geöffnet.
- [ ] PWA auf Android und iPhone installiert und im Flugmodus getestet; Update-Fall
      (neuer Push → App neu öffnen) einmal nachvollzogen.
- [ ] Optional: Custom Domain mit DNS und HTTPS; Deploy neu ausgelöst.
- [ ] Optional native: App-IDs geprüft, `eas init`/Projekt-ID, Konten und Store-Einträge
      vorhanden; Android-APK bzw. iOS-Build getestet; Store-Datenschutzangaben ausgefüllt.
- [ ] Screenshots, README, CHANGELOG und Credits aktuell; keine Geheimnisse oder
      `.env*.local`-Dateien im Repository.
