# Danksagungen & Lizenzen

Sternenklang wäre ohne die Arbeit vieler Open-Source-Projekte, Gestalter:innen und
Schriftgestalter:innen nicht möglich. Danke an alle, die ihre Arbeit freiwillig teilen.

## Lieder und Quellen

- **Liedtexte, Strophen und Autorenangaben:** Sammlung „Gängige deutsche Weihnachtslieder
  und ihre Texte“, bereitgestellt für dieses Projekt (`content/weihnachtslieder-original.md`).
  Die Rechte an den einzelnen Werken liegen bei den jeweiligen Autor:innen, Komponist:innen
  und Verlagen. Siehe [`COPYRIGHT.md`](../COPYRIGHT.md).
- **Redaktionelle Einordnung:** Die Kategorien (Klassiker, Besinnlich, Fröhlich, Kirchlich,
  Für Kinder) sind eine Gestaltungshilfe dieses Projekts und keine musikwissenschaftliche
  Klassifikation. Die Zuordnung der Lieder zu den Kategorien steht in
  `scripts/parse-songs.mjs`.

## Schriften

Die App liefert alle Schriften lokal mit; es werden zur Laufzeit keine Schriften von
Google-Servern oder anderen CDNs geladen.

| Schrift | Gestaltung | Verwendung | Lizenz |
| --- | --- | --- | --- |
| **Fraunces** | Undercase Type (Phaedra Charles & Flavia Zimbardi) | Überschriften und Liedtitel in der App; Markenkunst | SIL Open Font License 1.1 |
| **Lora** | Cyreal | Liedtexte und Notizen | SIL Open Font License 1.1 |
| **DM Sans** | Colophon Foundry | Oberflächen-Schrift: Metadaten, Buttons, Fließtext | SIL Open Font License 1.1 |
| **Jost** | Owen Earl (indestructible type*) | **Nur Markenkunst:** Schriftzug „Weihnachtslieder zum Mitsingen“ im OG-Bild und im Markenblatt; keine App-Schrift zur Laufzeit | SIL Open Font License 1.1 |

Die App-Schriften kommen über die Pakete `@expo-google-fonts/fraunces`,
`@expo-google-fonts/lora` und `@expo-google-fonts/dm-sans` ins Projekt und werden über
`expo-font` gebündelt ausgeliefert. Jost liegt ausschließlich als Latin-WOFF2-Subset in
`assets/brand/src/fonts/` und wird nur beim Rendern von Social-Preview und Markenblatt
verwendet. Die zugehörigen Lizenztexte `OFL-Fraunces.txt` und `OFL-Jost.txt` liegen
ebenfalls in diesem Ordner; die OFL-Texte der App-Schriften sind in den jeweiligen Paketen
enthalten.

## Icons

- **Lucide** (`lucide-react-native`) – ISC-Lizenz. Verwendet für Bedien-Icons in der
  Oberfläche (Suche, Herz, Teilen, Pfeile, Kopieren u. a.).
- Die dekorativen Sterne, Tannensilhouetten und der Winterhimmel in Hero und Liedansicht
  sind eigens für dieses Projekt mit `react-native-svg` gezeichnet.

## Marke und Illustrationen

Die Marke „Sternenklang“ mit dem Motiv **Stern auf Tanne** – ein facettierter
Achtzackstern in Champagnergold über einer vielstufigen Tanne auf tiefem Tannengrün –
wurde für dieses Projekt neu entworfen. Zum Markenpaket gehören:

- **App-Icons:** `assets/images/icon.png` (1024 × 1024), die adaptiven Android-Ebenen
  `android-icon-foreground.png`, `android-icon-background.png`,
  `android-icon-monochrome.png`, das Splash-Symbol `splash-icon.png` und
  `favicon.png`.
- **PWA-Assets:** `public/icons/icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png`, `apple-touch-icon-180.png`, `favicon-32.png`,
  `favicon-16.png` sowie `public/favicon.ico`.
- **Social Preview:** `public/og-image.png` (1200 × 630).
- **Markenblatt:** `assets/brand/brand-preview.png` (2400 × 3085) mit Heroszenen,
  Adaptive-Icon-Anatomie, PWA-Iconfamilie, Palette und Typografie.
- **Quellen:** SVG-Master, Python-Build-Skripte, QA-Bericht und die eingebetteten
  Schrift-Subsets liegen unter `assets/brand/src/`. Hinweise und Pflegeregeln stehen in
  [`assets/brand/brand-notes.md`](../assets/brand/brand-notes.md); eine Vorschau zeigt
  [`brand-preview.png`](../assets/brand/brand-preview.png).

Die Markenassets, das App-Design und die im Code gezeichneten Illustrationen stehen unter
der MIT-Lizenz (siehe [`LICENSE`](../LICENSE)); die eingebetteten Schriften Jost und
Fraunces bleiben unter SIL OFL 1.1. Die Rechte an den Liedtexten sind davon nicht berührt
– siehe [`COPYRIGHT.md`](../COPYRIGHT.md).

## Technologie

- [Expo SDK 58](https://expo.dev) und [Expo Router 58](https://docs.expo.dev/router/introduction/)
  mit statischem Web-Export und Metadaten pro Route
- [React 19](https://react.dev) und [React Native 0.88](https://reactnative.dev)
- [React Native Web](https://necolas.github.io/react-native-web/)
- [TypeScript](https://www.typescriptlang.org), [ESLint](https://eslint.org) und
  [Prettier](https://prettier.io)
- [Lucide](https://lucide.dev) für Icons
- [`@react-native-async-storage/async-storage`](https://react-native-async-storage.github.io/async-storage/)
  für lokale Favoriten und Leseeinstellungen
- [Playwright](https://playwright.dev) für End-to-End-Tests und den Node-Test-Runner
  (`node --test`) für Inhaltstests
- [GitHub Pages](https://pages.github.com) und [GitHub Actions](https://github.com/features/actions)
  für das automatische PWA-Deployment
- [EAS Build](https://docs.expo.dev/build/introduction/) für optionale native Builds

Die vollständigen Lizenztexte der Abhängigkeiten werden von den jeweiligen Paketen unter
`node_modules/` mitgeliefert. Für eine App-Store-Veröffentlichung empfiehlt sich ein
automatisierter Lizenzreport (z. B. `license-checker`).

## Gestaltung und Code

Idee, Gestaltung, Illustrationen und Marke: für Sternenklang neu entworfen (2026).
Quellcode: Sternenklang contributors, MIT-Lizenz.
