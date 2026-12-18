# Sternenklang – Design-Leitfaden

Dieser Leitfaden beschreibt die visuelle und interaktive Sprache der App. Er ist die gemeinsame Grundlage für Home- und Liedansicht.

## Leitidee

**„Ein modernes Liederbuch für stille Abende.“**

Tiefes Tannengrün und ein funkelnder Winterhimmel treffen auf warmes Papier, Champagnergold und sparsame Beerenrot-Siegel. Die Anmutung ist redaktionell, hochwertig und ruhig – kein verspieltes Clipart, keine grellen Verläufe, keine generischen Dashboard-Karten. Der Text steht immer im Zentrum.

- **Displayschrift:** Fraunces (700/600, 600 Italic) für Überschriften, Liedtitel und Zitate.
- **Leseschrift:** Lora (400/400 Italic) für Liedtexte, Notizen und lyrische Einschübe.
- **UI-Schrift:** DM Sans (400/500/600/700) für Metadaten, Buttons, Labels und Fließtext.
- **Farbwelt:** `colors.night #071B17`, `colors.pine #0B2A22`, `colors.cream #FAF4E6`, `colors.paper #FFFCF4`, `colors.ink #18342C`, `colors.gold #E7B75C`, `colors.goldText #8A5A16`, `colors.berry #B44132`.
- **Kontrast:** Dunkle Schrift auf Creme nutzt `ink`, `inkSoft` oder `goldText` (nicht `gold`). Auf dunklem Grund sind `cream`, `sage`, `gold` und `mist` erlaubt. Kleine Texte nie in `inkFaint` oder `gold` auf Creme.
- **Form:** großzügige Rundungen (24–36 px), hauchfeine Linien in `colors.line`, weiche Schatten nur für schwebende Elemente. Keine harten schwarzen Schatten.
- **Bewegung:** sparsam und ruhig. Schneefall im Hero, dezentes Press-Feedback. `useReducedMotion` respektieren; keine Dauer-Animationen im Lesetext.

Alle Tokens stehen in `src/theme/tokens.ts`: `colors`, `fonts`, `spacing`, `radii`, `layout`, `lyricSizes`, `motion`, `hitSlop`, `shadows`.

## Gemeinsame Bausteine (bereits vorhanden – nicht ändern)

- `@/data/songs`: `songs`, `Song`, `categoryLabels`, `SongCategory`.
- `@/lib/songs`: `FILTERS`, `filterSongs`, `formatSongForSharing`, `getSongById`, `getAdjacentSongs`, `getRandomSongId`, `getStanzaCountLabel`, `getPrimaryCategoryLabel`, `getCategoryLabels`, `getFirstLine`, `getSongCountLabel`, `getTotalStanzaCount`, `getSongBy…`.
- `@/providers/app-settings`: `useAppSettings()` mit `favoriteIds`, `favoriteCount`, `isFavorite(id)`, `toggleFavorite(id)`, `lyricSize` (0–3, Standard 1), `setLyricSize(index)`.
- `@/lib/feedback`: `tapFeedback`, `pressFeedback`, `successFeedback`, `warningFeedback` (auf Web stille No-ops).
- `@/lib/share`: `copySongText(song)` → `'copied' | 'failed'`; `shareSongText(song)` → `'shared' | 'copied' | 'cancelled' | 'failed'`.
- `@/hooks/use-app-insets`: `useAppInsets()` (nativ echte Insets, Web 0).
- `@/hooks/use-reduced-motion`: `useReducedMotion()`.
- `@/components/Snowfall`: absoluter, nicht-interaktiver Schneefall; Props `count`, `opacity`; braucht einen `overflow: 'hidden'`-Elterncontainer mit definierter Höhe.
- `@/components/StarGlyph`: `FourPointStar`, `EightPointStar`.
- `@/components/StarDivider`: Linie mit funkelndem Stern; Props `width`, `color`, `lineColor`, `style`.
- Icons: `lucide-react-native` (z. B. `Search`, `X`, `Heart`, `Shuffle`, `ArrowLeft`, `ArrowRight`, `ArrowUpRight`, `Copy`, `Share2`, `ChevronRight`, `Minus`, `Plus`, `Home`). Keine Emoji als UI-Icons.
- Schriftarten werden im Root-Layout geladen; in Styles ausschließlich `fonts.*` verwenden.
- Markenicon für Heads: `require('@/assets/images/icon.png')` als `Image` (38–40 px, `borderRadius` 11). Das finale Brand-Asset wird vom Brand-Team gesetzt; während der Entwicklung kann dort noch das Template-Icon liegen.

## Home (`src/app/index.tsx` + `src/features/home/**`)

### Aufbau

1. **Winterhimmel-Hero** (volle Breite, tiefes Tannengrün, `LinearGradient` von `night` nach `#123A2F`/`pine`):
   - oben Markenzeile: Markenicon + Wortmarke „Sternenklang“ (Fraunces 600, ca. 22 px, cream); rechts ein kleines, ruhiges Saison-Label (z. B. Pill „Adventszeit“ mit `FourPointStar`, `sage`/`gold`).
   - Eyebrow in Gold: `DEIN WEIHNACHTSLIEDERBUCH` (DM Sans 600, 10–11 px, letterSpacing 2.2, uppercase).
   - Headline zweizeilig: **„Lieder für“** (cream) / **„stille Abende.“** (gold, Fraunces 600 Italic). Mobil ca. 46–48/52 px, Desktop ca. 64–70/70 px. Kein Textüberlauf bei 320 px!
   - Subzeile: „20 bekannte Weihnachtslieder zum Mitsingen, Innehalten und Teilen – alle Texte auch offline.“ (DM Sans 400, 15/24, `sage`/`mist`, maxWidth 500).
   - Dezente Metazeile: `20 Lieder · 57 Strophen` (aus den Daten berechnet, nicht hartkodiert), mit kleinem Goldstern.
   - **Hero-Szene:** eigener, sorgfältig komponierter `HeroScene`-Baustein (`react-native-svg` + absolute Views): funkelnder achtzackiger Weihnachtsstern mit weichem Goldschimmer/Halo rechts oben, feine Sterne, dunkle Tannensilhouetten am unteren Rand, evtl. dünne goldene Umlaufbahn. Auf Mobil so anordnen, dass die Headline frei und kontrastreich bleibt; `pointerEvents="none"`, `accessibilityElementsHidden`. Keine externen Bilder, keine Emoji. Dazu `Snowfall` (ca. 20 Flocken, opacity ca. 0.8) über die Hero-Höhe, an den Rändern geclippt.
   - Hero-Innenabstand: `useAppInsets().top + 14` oben, 22–24 px seitlich, unten ca. 60 px, damit das Papierblatt überlappen kann. Inhalt auf Desktop in `maxWidth: layout.homeWidth` zentrieren.

2. **Papierblatt / Liederbuch** (`colors.cream`, oben abgerundet 36 px, überlappt den Hero um ca. 28–32 px, auf Desktop `maxWidth: layout.homeWidth`, zentriert, mit weichem Schatten):
   - **Suche** schwebt halb über der Blattkante (negativer oberer Abstand, `zIndex`): Pill/Karte in `colors.paper`, 56–58 px hoch, `radius.xl`/pill, dünne Linie, `shadows.floating`, Lupe links, `TextInput` mit `placeholder="Lied oder Zeile suchen …"`, `accessibilityLabel="Weihnachtslieder durchsuchen"`, `returnKeyType="search"`, `autoCorrect={false}`, `autoCapitalize="none"`, `clearButtonMode="never"`. Bei Eingabe: X-Button (44 px Touchziel) mit Label „Suche leeren“. Fokus sichtbar (Goldrahmen). Live-Filterung über `filterSongs`; Tastatur darf Treffer nicht blockieren (`keyboardShouldPersistTaps="handled"`).
   - **Filter-Chips** horizontal scrollbar (`FILTERS` in Reihenfolge, inkl. „Favoriten“ mit Herz und optionalem Zähler): 40–42 px hoch, Pill; inaktiv transparent mit `line`-Rand und `inkSoft`, aktiv `pine` mit `cream` (bzw. für Favoriten gerne `berry`); `accessibilityState={{ selected }}`, `accessibilityRole="button"`, `testID="filter-${id}"`.
   - **Abschnittskopf** dynamisch: bei „Alle“ z. B. „Alle Lieder“; bei Kategorie deren Label; bei Favoriten „Deine Favoriten“; bei Suche „Suchergebnisse“. Darunter/ daneben die Anzahl (z. B. „3 von 20 Liedern“) mit `accessibilityLiveRegion="polite"`. Rechts ein kleiner „Zufallslied“-Button (Shuffle-Icon + Text) in Gold/Pine, der ein zufälliges Lied aus den aktuell sichtbaren Treffern öffnet (`router.push`), `testID="random-song-button"`. Bei 0 Treffern ausblenden/deaktivieren.
   - **Liederliste:** redaktionelle Zeilen statt schwerer Karten. Jede Zeile:
     - links große laufende Nummer (`01`…`20`, Fraunces 600 ~20 px, `goldText`, feste Breite ~40 px);
     - Mitte: Titel (Fraunces 600, 21–22 px, `ink`, bis 2 Zeilen) und Metazeile (DM Sans 500, 11–12 px, uppercase, letterSpacing 0.8, `inkSoft`, z. B. `3 STROPHEN · BESINNLICH`);
     - rechts Herz-Button (44×44 Touchziel): inaktiv `inkSoft` auf transparent/`paperWarm` mit `line`-Rand; aktiv gefülltes Herz in `berry` auf `berrySoft` oder `berry`-Kreis mit Creme-Herz (klar erkennbar als „Favorit“). `accessibilityRole="button"`, `accessibilityLabel` mit Liedtitel und Aktion, `accessibilityState={{ selected: favorite }}`, `testID="favorite-${song.id}"`.
     - Der Hauptbereich der Zeile navigiert zu `/lied/[id]` (`Pressable` mit `accessibilityRole="link"`, Label inkl. Titel und Metadaten, `testID="song-row-${song.id}"`); das Herz liegt als eigener Geschwister-Button daneben (kein verschachtelter Button). Feine Trennlinie `colors.line`; großzügiges vertikales Padding (16–18 px), Press-Feedback (Hintergrundhelligkeit/Opacity), keine Sprünge.
     - Optional: dezenter Pfeil (`ChevronRight`/`ArrowUpRight`) im Hauptbereich, aber nur wenn genug Platz bleibt; das Herz bleibt das einzige rechte Bedienelement.
   - **Leerzustände:** (a) Favoriten leer: Herz-/Sternmotiv, „Noch keine Favoriten“, Erklärung „Tippe bei einem Lied auf das Herz, um es hier zu sammeln.“, Button „Alle Lieder ansehen“ (setzt Filter auf `all`); (b) Suche/Filter ohne Treffer: „Kein Lied gefunden“, „Versuch es mit einem anderen Titel oder einer Zeile.“, Button „Suche zurücksetzen“ (leert Query; ggf. Filter auf `all`). Buttons als echte Pressables mit 44 px Höhe, `testID`.
   - **Footer** im Blatt: `StarDivider`, „Frohe Weihnachten“ (Fraunces 600 Italic, 24–28 px), kleine Zeile „20 Lieder · 57 Strophen · mit Sorgfalt gesammelt“, evtl. Wortmarke. Mobiles Bottom-Padding inkl. `useAppInsets().bottom + 28`.
   - ScrollView: `showsVerticalScrollIndicator={false}`, `keyboardShouldPersistTaps="handled"`, Web: schöne Scrollbarkeit; bei Filter-/Suchwechsel nicht unnötig nach oben springen; Liste performant (18–20 Zeilen, kein FlatList nötig, aber `contentContainerStyle` mit `flexGrow: 1`).

### Verhalten

- Filter- und Suchzustand lokal in der Home-Komponente. Suche und Filter kombinieren (UND).
- Favoriten aus `useAppSettings`; Änderungen sind sofort sichtbar (bei aktivem Favoriten-Filter verschwindet ein entferntes Lied).
- Navigation via `useRouter().push({ pathname: '/lied/[id]', params: { id } })` oder `Link`; Home bleibt im Stack, Back führt zurück.
- „Zufallslied“ wählt aus den aktuell gefilterten Treffern; nie bei 0 Treffern.
- `export function generateMetadata()` (Typ `Metadata` aus `expo-router/server`) mit Titel „Sternenklang – Weihnachtslieder zum Mitsingen“ und deutscher Beschreibung.
- Test-IDs: `home-screen`, `search-input`, `search-clear`, `filter-${id}`, `song-list`, `song-row-${id}`, `favorite-${id}`, `random-song-button`, `empty-state`, `empty-action`.
- Keine Netzwerkaufrufe, keine externen Fonts/Bilder, keine neuen Abhängigkeiten.

## Liedansicht (`src/app/lied/[id].tsx` + `src/features/song/**`)

### Aufbau

- Gesamtgrund `colors.night`. **Fester oberer Balken** (immer sichtbar, `colors.night`/pine, dünne goldene Unterkante, `paddingTop: useAppInsets().top + 8`, Innenbreite max. 760 zentriert):
  - links runder Zurück-Button (44×44, `rgba(250,244,230,0.10)`, hauchfeine helle Umrandung, `ArrowLeft` cream), Label „Zurück“, Verhalten: `router.canGoBack() ? router.back() : router.replace('/')`; `testID="back-button"`.
  - Mitte: kleines Label `LIED 01 / 20` (DM Sans 600, 10–11 px, letterSpacing 1.8, gold) – dynamisch.
  - rechts Herz-Button (44×44): aktiv `berry`-Kreis mit Creme-Herz, inaktiv transluzent mit Creme-Herz; Label „Zu Favoriten hinzufügen“ / „Aus Favoriten entfernen“; `accessibilityState={{ selected }}`, `testID="favorite-button"`.
- **ScrollView** (`showsVerticalScrollIndicator={false}`) mit:
  1. **Hero** (dunkler Verlauf, max. 760 zentriert, Padding 22 px seitlich, oben 22–28, unten 40–46): Kategorie-Eyebrow mit kleinem Goldstern (z. B. `BESINNLICH · KLASSIKER`, DM Sans 600, 10–11 px, letterSpacing 2, `gold`/`mist`), Titel in Fraunces 700 (mobil ca. 36–40/43, Desktop bis 48/54, cream, `accessibilityRole="header"`), Credits als ruhige Zeilen (Labels `TEXT`, `MELODIE`, `TEXT UND MELODIE` etc. in `goldSoft`/`gold`, Werte in `sage`/`mist`, DM Sans 13/21; Originalgroßschreibung der Werte erhalten). Optional dezente Hero-Deko: großer Goldstern/Zahl-Wasserzeichen, sehr zurückhaltend, `pointerEvents="none"`; ggf. `Snowfall` mit 8–12 Flocken, opacity 0.45–0.65 in einem `overflow:'hidden'`-Hero. Keine Ablenkung vom Text.
  2. **Papierblatt** (`colors.cream`, oben abgerundet 32 px, überlappt Hero um 24 px; mobil volle Breite, Desktop `maxWidth: 760` zentriert mit unteren Rundungen und etwas Abstand): Padding 22–24 px seitlich, oben 24–28.
     - **Werkzeugleiste** (dezent schwebende Karte `colors.paper`, 1 px `line`, `radius.lg`, `shadows.soft`, Padding 12–14, `flexWrap` für schmale Geräte):
       - links Schriftgröße: kleines Label `SCHRIFT` / `Schriftgröße` (DM Sans 600, 10–11 px, uppercase, `inkSoft`), Stepper mit `A−` (kleines A + Minus bzw. `A` in 13 px) / aktuellem Größenlabel (`Klein`/`Mittel`/`Groß`/`XL` aus `lyricSizes[lyricSize].label`) / `A+` (größeres A). Buttons 36–40 px, `paperWarm`/`cream`, Radius 12; an Grenzen deaktiviert/ausgegraut. `testID="font-decrease"`, `font-increase`, `font-size-label`. Bei Änderung `setLyricSize` + Haptik. Persistiert automatisch.
       - rechts zwei klar beschriftete Aktionen: „Kopieren“ (Copy-Icon) und „Teilen“ (Share2-Icon), je als kleine Pill/Icon-über-Text-Button, 44 px Touchziel, `testID="copy-song"`, `share-song`. Auf sehr schmalen Screens dürfen sie in eine zweite Zeile umbrechen.
       - Kopieren: `copySongText(song)`; Erfolg → Toast „Text kopiert“ + `successFeedback`; Fehler → „Kopieren nicht möglich“ + `warningFeedback`. Teilen: `shareSongText(song)`; bei `'copied'` Toast „Text kopiert“ (Web-Fallback), `'failed'` „Teilen nicht möglich“; `'shared'`/`'cancelled'` kein Fehler-Toast.
       - **Toast**: schwebende dunkle Pill (`pine`/`ink`, Creme-Text, Check-/Info-Icon) unten mittig über dem Inhalt, `pointerEvents="none"`, `accessibilityLiveRegion="polite"`/`accessibilityRole="alert"`, sanft ein-/ausblenden, automatisch nach ca. 2,2 s verschwinden; `testID="toast"`. Kein Alert-Popup.
     - **Liedtext**: kleines Kopf-Label `LIEDTEXT` + Anzahl Strophen (z. B. `3 Strophen`), dann Strophen:
       - Jede Strophe: Kopfzeile mit großer zweistelliger Nummer (`01`, Fraunces 600 20 px, `goldText`) + Original-Strophenlabel (z. B. `1. STROPHE`, DM Sans 600, 10–11 px, letterSpacing 2, `inkSoft`); bei `stanza.note` eine kleine Lora-Italic-Notiz (z. B. „Original in österreichischer Mundart“, 14 px, `inkSoft`).
       - Liedzeilen in Lora 400 mit `lyricSizes[lyricSize]` (17/29 … 25/42), Farbe `ink`, linksbündig, gut lesbar, `selectable`, Zeilenumbrüche exakt erhalten (am besten ein `<Text>` mit `stanza.lines.join('\n')`; visuell prüfen, dass Umbrüche auf Web erhalten bleiben). Keine Zeile abschneiden, kein `numberOfLines`. Rechtschreibung/Punktuation nicht verändern.
       - Zwischen Strophen ruhiger Abstand (28–34 px) und ein kleiner `StarDivider` (Breite ca. 60–72) oder eine feine Linie; kein Overkill. Nach der letzten Strophe ein Abschlussmoment: `StarDivider`, „Frohe Weihnachten“ (Fraunces 600 Italic, 24 px, `ink`).
     - **Weiterlesen-Navigation**: Label `WEITER IM LIEDERBUCH` (DM Sans 600, 10–11 px, letterSpacing 2, `inkSoft`/`goldText`). Darunter bis zu zwei volle Zeilen-Karten (gestapelt, `colors.paper`, `line`-Rand, `radius.md`/`lg`, `shadows.soft`): „Vorheriges Lied“ mit `ArrowLeft` und Titel des vorherigen Songs, „Nächstes Lied“ mit `ArrowRight` und Titel des nächsten Songs (aus `getAdjacentSongs(id)`). Ganze Karte klickbar, 44+ px hoch, `testID="prev-song"` / `next-song`; `router.push` auf das Ziel. Darunter ein ruhiger Text-Link „Zurück zur Übersicht“ → `/` (`testID="back-to-library"`).
     - **Footer-Hinweis** (klein, `inkSoft`/`sage`): „Der Bildschirm bleibt beim Lesen automatisch an.“ – nur wenn Keep-Awake tatsächlich aktiviert ist (nativ via `useKeepAwake`; Web via expo-keep-awake/Wake Lock, Fehler abfangen). Kann sonst weggelassen werden.
  3. Mobiles Bottom-Padding: `useAppInsets().bottom + 36`.
- **Keep Awake:** `useKeepAwake('song-reading')` aus `expo-keep-awake` (unterstützt Web mit Wake Lock, Fehler dürfen die Ansicht nicht stören). Beim Verlassen wird automatisch freigegeben.
- **Scroll-Reset:** Bei Wechsel der `id` (falls die Route wiederverwendet wird) nach oben scrollen.
- **Ungültige ID:** Ruhiger Fallback im gleichen Design: „Dieses Lied gibt es nicht.“ + Button „Zurück zum Liederbuch“; kein Crash.
- **Metadaten/Statik:**
  - `export async function generateStaticParams() { return songs.map(({ id }) => ({ id })); }`
  - `export async function generateMetadata(_request: unknown, params: Record<string, string | string[]>)` (Typ `Metadata` aus `expo-router/server`): Titel `${song.title} – Sternenklang`, Beschreibung mit Titel, Kategorie und „Liedtext mit allen Strophen – offline lesen, mitsingen und teilen.“; Fallback-Titel bei unbekannter ID.
- **Weitere Interaktionen:** Favoriten-Schalter in Topbar (mit `pressFeedback`/`tapFeedback`); `accessibilityRole="header"` für Titel; Back-Button Label; `testID="song-screen"`; Link-/Karten-TestIDs; bei Textgrößenwechsel keine Navigation/Scroll-Sprünge.
- Keine Netzwerkaufrufe, keine externen Ressourcen, keine neuen Abhängigkeiten.

## Qualitätsansprüche für beide Ansichten

- Mobil optimal bei 360–430 px Breite; Desktop (≥ 1024 px) als zentrierte, redaktionelle Seite mit maximaler Lesebreite; nichts wirkt wie eine hochskalierte Handy-App.
- Alle Touchziele ≥ 44×44 px (oder `hitSlop`), Fokus sichtbar (globale CSS-Regeln ergänzt der PWA-Bereich), semantische Rollen und deutsche Labels, `accessibilityState` für ausgewählte/gedrückte Zustände, dekorative Elemente ausgeblendet.
- Keine Konsolenfehler/React-Warnungen (insbesondere keine verschachtelten Buttons oder `key`-Warnungen), kein horizontales Überlaufen bei 320 px, keine abgeschnittenen Titel.
- Farben/Schriften ausschließlich aus Tokens; keine Magic-Hex-Werte außer ggf. transparenten Overlays.
- Code: funktionale Komponenten, TypeScript strict, `StyleSheet.create`, keine ungenutzten Imports. Prettier-kompatibel (`.prettierrc` mit `singleQuote: true`, `printWidth: 100` wird vom Lead ergänzt).
- Vor Abgabe selbst im Browser prüfen (Expo-Web-Dev-Server oder statischer Export, sobald verfügbar) und Screenshots bei 390×844 und 1440×1000 ansehen; Agent darf dafür temporäre Testskripte/Screenshots außerhalb der Runtime-Ordner nutzen.
