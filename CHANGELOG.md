# Changelog

Alle nennenswerten Änderungen an Sternenklang werden in dieser Datei festgehalten.
Das Format orientiert sich an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/);
die Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).

## [1.0.0] – 2026-12-18

### Hinzugefügt

- Vollständiges digitales Liederbuch mit **20 deutschen Weihnachtsliedern**, **57 Strophen**
  und **339 Liedzeilen** aus der bereitgestellten Sammlung – mit Credits, Strophennotizen
  und unveränderter Schreibweise.
- Marke „Sternenklang“ mit dem Motiv „Stern auf Tanne“: App-Icon, adaptive Android-Icons,
  Splash-Symbol, PWA-Icons, Favicon, Social Preview (1200 × 630) und Markenblatt.
- Festliche, redaktionelle Gestaltung mit Winterhimmel, Sternenstaub, Schneefall und
  warmem Papier-Lesemodus; Design-Tokens für Farben, Schriften, Abstände und Radien.
- Startseite mit Live-Suche (inkl. Umlaut-/ß-Faltung und `ue/oe/ae`-Schreibweisen),
  Kategorie-Filtern, Favoritenfilter, Zufallslied, Leerzuständen und responsivem Layout.
- Leseansicht mit vier Schriftgrößen, Credits, Strophennummern, Notizen, vorherigem und
  nächstem Lied, Kopieren/Teilen (Web-Share mit Zwischenablage-Fallback), Toast,
  gestalteter 404-Seite und Keep-Awake.
- Persistente Favoriten und Lesegröße über AsyncStorage (`sternenklang.preferences.v1`),
  ohne Anmeldung, Tracking oder Backend.
- Offline-fähige PWA: relatives Manifest, 20 vorgerenderte Liedseiten, `404.html`,
  `.nojekyll`, versionierter Service Worker mit Precache, Network-first-Navigationen und
  Cache-first-Assets.
- Automatisches GitHub-Pages-Deployment über
  [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml): Basis-Pfad
  und Site-URL kommen aus `actions/configure-pages`, davor laufen `pnpm check` und
  `pnpm build:web`; das Artifact enthält `.nojekyll`. Trigger: Push auf `main` und
  `workflow_dispatch`.
- CI-Workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) für Pull Requests,
  Pushes auf `main` und manuelle Läufe: `pnpm check`, Web-Build für das Wurzelverzeichnis
  und Smoke-Checks (u. a. 20 Liedseiten, `sw.js`, `404.html`, `manifest.webmanifest`).
- Native Bereitschaft: Expo-Go-Anleitung sowie EAS-Profile `development`, `preview`
  (Android-APK) und `production` (Android-AAB, iOS) in [`eas.json`](eas.json), inklusive
  `submit.production` und App-IDs in [`app.config.ts`](app.config.ts).
  **EAS-Cloud-Builds, Store-Einreichungen und Gerätetests wurden in dieser Umgebung nicht
  ausgeführt.**
- Content-Pipeline: strenger, deterministischer Parser aus der Markdown-Sammlung (nur die
  erste Fassung wird verwendet), generierte typisierte Daten in `src/data/songs.ts` und
  **46 Inhaltstests**.
- End-to-End-Tests mit Playwright gegen den Produktions-Export (Mobile 390 × 844 und
  Desktop 1440 × 1000), inklusive Offline-, Metadaten-, Barrierefreiheits-, Responsive-,
  Reduced-Motion- und visuellen Prüfungen.
- Dokumentation: deutsches [`README.md`](README.md) mit Installations-, GitHub- und
  EAS-Anleitung, [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), Design-Leitfaden,
  Markennotizen, Credits und Rechtehinweise.

### Qualitätssicherung (in dieser Umgebung)

- **`pnpm check`:** exit 0 – `tsc --noEmit` ohne Fehler, `eslint .` mit 0 Fehlern und
  0 Warnungen, **46/46 Inhaltstests** in 10 Suites.
- **Finaler Produktions-Build:** `pnpm build:web` erfolgreich (Service-Worker-Build
  `sternenklang-fb844f90452c`); 20 Liedseiten, `404.html`, `.nojekyll`, Manifest, Icons
  und OG-Bild im Export; der Service Worker precacht 104 URLs (ca. 11,2 MB), darunter
  alle 20 Liedseiten, den `[id]`-Chunk und 44 Schriftdateien.
- **Playwright-E2E auf dem finalen Build:** 85 Tests in 9 Spec-Dateien über zwei
  Projekte (390 × 844 mobil, 1440 × 1000 Desktop; Edge/Chromium) – **83 bestanden,
  2 projektbedingt übersprungen, 0 fehlgeschlagen, 0 flaky** (ca. 1,8 min). Abgedeckt
  u. a. Suche und Faltung, Favoriten, alle 20 Liedseiten mit jeder Zeile,
  Schriftgrößen, Kopieren/Teilen, Metadaten, PWA/Offline, Barrierefreiheit, reduzierte
  Bewegung, Responsive 320–1440 px und visuelle Aufnahmen.
- **Zusätzliche PWA-Prüfungen (PWA-Team):** Root-Build 94/94 und Unterpfad-Build mit
  `/weihnachtslieder-app` 84/84 – u. a. Manifest, OG-Bild, Assets unter dem Präfix,
  Redirects, Service-Worker-Scope, Offline und Cache-Update.
- **Screenshots:** `docs/screenshots/home-mobile.png`, `song-mobile.png`,
  `home-desktop.png` und `song-desktop.png` (390 × 844 bzw. 1440 × 1000) sowie optional
  `favorites-mobile.png`, alle aus dem finalen Build.
- **Nicht geprüft:** EAS-Cloud-Builds, Expo Go, echte iOS-/Android-Geräte,
  Store-Einreichungen, echtes System-Teilen-Menü sowie Safari/Firefox. Die visuellen
  Prüfungen sind gesichtete Aufnahmen, keine Golden-Image-Diffs.

### Bekannt

- Die App enthält bewusst keine Audio-Wiedergabe, keine Melodien und keine Noten.
- EAS-Cloud-Builds, Expo Go auf echten Geräten und Store-Einreichungen wurden nicht
  ausgeführt; die native Konfiguration ist vorbereitet. Ohne Apple Developer Account
  bleibt auf dem iPhone die PWA der Weg.
- EAS Update/OTA ist nicht eingerichtet (`expo-updates` fehlt); native Aktualisierungen
  brauchen einen neuen Build, die PWA aktualisiert sich über ihren Service Worker.
- Die E2E-Suite ist kein Bestandteil des CI-Workflows; `ci.yml` führt Typecheck, Lint,
  Inhaltstests, Web-Build und Smoke-Checks aus.
- Bei öffentlicher Veröffentlichung sind die Rechte an modernen Liedern zu prüfen (siehe
  [`COPYRIGHT.md`](COPYRIGHT.md)); einige Lieder können urheberrechtlich geschützt sein.
- Die E2E-Suite läuft in Chromium/Edge mit Mobile- und Desktop-Emulation, nicht auf echten
  iOS-/Android-Geräten und nicht in Safari.
