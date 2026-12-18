# Sternenklang — Brand Assets

**Sternenklang – Weihnachtslieder zum Mitsingen**
Modern editorial Christmas · deep evergreen, warm cream, champagne gold, a whisper of berry.

---

## 1. The idea

A faceted eight-point Christmas star in champagne gold crowns a tall, four-tier fir in warm cream. The fir is built from overlapping, softly shadowed tiers that read like cut paper or a letterpress relief, while the star is lit as brushed foil (upper-left light, honeyed shadow facets); four tiny berry ornaments and one berry-red glint are the only warm counterpoints. A hairline orbit ring, sparse snow/star-dust and a whisper of grain sit on a deep evergreen field, keeping the mark editorial and high-end rather than cartoonish — and at 48 px the cream silhouette plus the gold star still read instantly.

The icon contains **no lettering** and relies on a single, ownable gesture: **Stern über Tanne** — the star piercing its orbit ring above the tiered fir.

### Palette

| Role | Colour | Hex |
| --- | --- | --- |
| Evergreen 900 — base / night | Tannengrün 900 | `#071B17` |
| Evergreen 800 — fields / depth | Tannengrün 800 | `#0B2A22` |
| Evergreen 600 — centre lift / light | Tannengrün 600 | `#1B4C3E` |
| Warm cream — fir, type on dark | Warmes Creme | `#FAF4E6` |
| Champagne — star, rules | Champagner | `#E7B75C` |
| Champagne light — glints | Champagner hell | `#F8DDA2` |
| Deep gold — star facets | Tiefes Gold | `#C4903F` |
| Berry — *accents only* (≈1 %) | Beere | `#B44132` |

Supporting field tones used inside the radial behind the mark: `#184639 → #0F352C → #0B2A22 → #071B17 → #051310`.
Board text uses a darker gold for print contrast: `#94652A` (the app token `goldText` is `#8A5A16`; both are fine on cream).

### Typography (brand artwork only)

- **Fraunces** — display serif, weight 600, optical size 144, `SOFT 30`, `WONK 0` (wordmark, section titles, OG headline).
- **Jost** — text sans, weights 300–500, generous tracking for eyebrows/labels (tagline, captions, specs).
- Both are Google Fonts under the **SIL Open Font License**; the Latin woff2 subsets + `OFL-*.txt` live in `assets/brand/src/fonts/`. They are embedded only while rendering the board and OG image and are **not** runtime app assets. The app's own UI fonts are independent.

---

## 2. Runtime deliverables

All files are real PNGs (RGB or RGBA; verified by signature and Pillow format), generated from vector SVG sources.

### `assets/images/` — Expo / native

| File | Dimensions | Mode | Bytes | Notes |
| --- | --- | --- | --- | --- |
| `icon.png` | 1024 × 1024 | RGB (opaque) | 1,448,774 | Full-bleed app icon for iOS / Expo (`expo.icon`). Mark has ~80 px breathing room; no transparency. |
| `android-icon-foreground.png` | 1024 × 1024 | RGBA (transparent) | 192,382 | Adaptive foreground, mark at 68 % scale; opaque core max radius **304.4 px** vs. 66 dp safe radius **312.9 px**. Transparent corners. |
| `android-icon-background.png` | 1024 × 1024 | RGB (opaque) | 1,401,346 | Adaptive background: radial evergreen field (`#184639 → #071B17`), orbit ring r≈270, snow. |
| `android-icon-monochrome.png` | 1024 × 1024 | RGBA (white/alpha) | 22,776 | Themed-icon layer. Pure white RGB, alpha only, same 68 % scale (core radius **304.1 px**). |
| `splash-icon.png` | 1024 × 1024 | RGBA (transparent) | 288,473 | Luminous mark for the dark splash background (`#071B17`), scale 90 %, glow included, transparent margins (alpha bounds 303, 45 → 721, 899). |
| `favicon.png` | 64 × 64 | RGBA (rounded tile) | 6,497 | Dedicated small-size tile (no grain, simpler snow, 25 % larger mark), transparent rounded corners. Wired as `expo.web.favicon`. |

### `public/icons/` — PWA (relative URLs from the web root)

| File | Dimensions | Mode | Bytes | Manifest purpose |
| --- | --- | --- | --- | --- |
| `icon-192.png` | 192 × 192 | RGB | 38,205 | `any` |
| `icon-512.png` | 512 × 512 | RGB | 286,106 | `any` |
| `icon-maskable-512.png` | 512 × 512 | RGB | 225,906 | `maskable` — mark at 78 % scale, ring r≈310; mark max radius **173.0 px** vs. 80 %-safe radius **204.8 px** |
| `apple-touch-icon-180.png` | 180 × 180 | RGB | 33,410 | iOS home-screen / `<link rel="apple-touch-icon">` |
| `favicon-32.png` | 32 × 32 | RGBA | 2,222 | optional `<link rel="icon">` |
| `favicon-16.png` | 16 × 16 | RGBA | 752 | optional `<link rel="icon">` |

Extras (not required by the brief, included because they were cheap and useful):
`public/favicon.ico` — real multi-resolution ICO, frames **16 / 32 / 48 / 64**, 14,339 bytes;
`public/icons/favicon-32.png`, `public/icons/favicon-16.png` as above.

### `public/og-image.png`

1200 × 630, RGB, 752,635 bytes. Split editorial composition: Fraunces headline **Sternenklang**, tracked eyebrow *ADVENT & WEIHNACHTEN*, ornament rule with a berry dot, Jost tagline **Weihnachtslieder zum Mitsingen**, footer *EINE SAMMLUNG DEUTSCHER WEIHNACHTSLIEDER*, inset gold hairline frame, snow, and the faceted star/fir mark on the right with its orbit ring. Text stays inside ~60 px safe margins; grain and vignette are subtle so it stays legible in a feed.

### `assets/brand/`

| File | Dimensions | Mode | Bytes |
| --- | --- | --- | --- |
| `brand-preview.png` | 2400 × 3085 | RGB | 6,882,019 |
| `brand-notes.md` | — | Markdown | this file |

`brand-preview.png` is the review board, built from the **final runtime files**: 01 hero (520 px app icon on cream, splash on deep evergreen, size ladders 128→16 px on light and 64→16 px on dark), 02 adaptive anatomy (background, foreground on alpha checker, monochrome, 66/72 dp safe-zone diagram, circle & squircle masks), 03 PWA icon family + favicon ladder + full-size OG preview, 04 palette and type specimen.

---

## 3. Wiring notes

### Expo — `app.config.ts` (already wired; no change needed)

As of this build, `app.config.ts` already points at the right files and colours:

```ts
icon: './assets/images/icon.png',
android: {
  adaptiveIcon: {
    backgroundColor: '#071B17',
    foregroundImage: './assets/images/android-icon-foreground.png',
    backgroundImage: './assets/images/android-icon-background.png',
    monochromeImage: './assets/images/android-icon-monochrome.png',
  },
},
web: { favicon: './assets/images/favicon.png' },
plugins: [['expo-splash-screen', {
  backgroundColor: '#071B17',
  image: './assets/images/splash-icon.png',
  imageWidth: 180,          // 160–220 looks right; the PNG has built-in breathing room
  resizeMode: 'contain',
}]],
```

- If `app.json` is ever reintroduced: remove `expo.ios.icon` (the template `assets/expo.icon` bundle is deleted — `icon.png` covers iOS now).
- `ios.icon` is intentionally omitted; `expo.icon` handles it. `android.adaptiveIcon` should also set `backgroundColor: '#071B17'` (done) so API < 26 and themed launchers fall back to the same evergreen.
- Splash background must stay dark (`#071B17`); the splash artwork is transparent with a gold glow and is **not** meant for cream.
- `expo.icon` path in `app.config.ts`: `./assets/images/icon.png` ✓.

### PWA manifest (relative URLs, suggested)

```json
{
  "name": "Sternenklang – Weihnachtslieder",
  "short_name": "Sternenklang",
  "description": "Weihnachtslieder zum Mitsingen",
  "lang": "de",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#071B17",
  "theme_color": "#071B17",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

- Manifest paths are **relative to the manifest URL**. With the manifest at the web root and files in `public/icons/`, `icons/…` is correct — including when `EXPO_BASE_PATH` serves the app from a sub-path (the scope/start_url stay relative; do not hard-code `/icons/...`).
- Add `<link rel="apple-touch-icon" href="icons/apple-touch-icon-180.png" />` (or base-path-prefixed) and optionally `favicon-32.png` / `favicon-16.png`; browsers still auto-request `/favicon.ico` at the site root, which `public/favicon.ico` covers for a root deployment. Under a sub-path, emit the link with the base path prefix.
- `theme_color` and `background_color`: `#071B17`.

> **Status at hand-off (verified in the repo):** `public/manifest.webmanifest` already declares exactly these three icons with relative URLs, and `src/app/+html.tsx` already links `favicon.ico`, `favicon-32.png`, `favicon-16.png`, `apple-touch-icon-180.png`, the manifest and the absolute `og-image.png` URL. The snippets above are therefore documentation of the live wiring, not pending work.

### Open Graph / Twitter

```html
<meta property="og:type" content="website" />
<meta property="og:title" content="Sternenklang – Weihnachtslieder" />
<meta property="og:description" content="Weihnachtslieder zum Mitsingen" />
<meta property="og:image" content="https://<domain>/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="Sternenklang – Weihnachtslieder zum Mitsingen" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="https://<domain>/og-image.png" />
```

`og:image` **must be an absolute URL**; prepend the deployment origin and (if applicable) the `EXPO_BASE_PATH` sub-path so it resolves to `…/og-image.png`. `public/og-image.png` is served from the web root.

### Usage rules (short)

- Clear space around the mark ≥ one star-point length (≈ 25 % of mark height); never set text inside the icon.
- Minimum display: full icon **24 px** on dark, **32 px** on light; below that use the dedicated favicon tile.
- Do not recolour the star or tree, add outlines, gradients from other palettes, emoji, or additional ornaments; berry is an accent only.
- On cream, use the dark-green ink (`#071B17` / `#0B2A22` for text, `#94652A` or `#8A5A16` for gold text); on evergreen, use cream + `#E7B75C`.

---

## 4. QA evidence

- Every runtime PNG verified as real PNG (signature + Pillow format), dimensions/mode as tabled; full log in `assets/brand/src/qa-report.txt`.
- **Safe zones:** foreground core radius 304.4 px ≤ 312.9 px (66 dp of 108 dp); mono 304.1 px; maskable mark max radius 173.0 px ≤ 204.8 px (80 % of 512). Glow may extend softly past the core; it fades to <2 % alpha before the mask edge.
- **Transparency:** foreground 84.8 % fully transparent, corner alpha 0; mono pure white RGB with alpha; splash bounds (303, 45, 721, 899) → clean margins; icon/background/PWA/maskable/apple-touch are RGB with no alpha.
- **Favicon:** inspected at 64 / 48 / 32 / 16 px on light and dark; star + fir remain legible; dedicated tile avoids the fine grain of the large icon.
- **Brand preview** inspected at 2400 px (overview + full-res section crops); visual sign-off by the lead: “Die Preview sieht ausgezeichnet aus.”
- Checked `src/`, `scripts/`, `docs/` for references to removed template assets — none.

### Template cleanup performed

Removed from `assets/images/`: `expo-badge.png`, `expo-badge-white.png`, `expo-logo.png`, `logo-glow.png`, `react-logo.png`, `react-logo@2x.png`, `react-logo@3x.png`, `tutorial-web.png`, `tabIcons/` (6 files). Removed `assets/expo.icon/` (icon.json, expo-symbol 2.svg, grid.png) — no runtime files needed anymore; `app.config.ts` no longer references it and `icons` are not referenced by any source file. `assets/images/` now contains **only** the six runtime files listed above. Also removed from the brand source tree: unused Cormorant subset, Google Fonts CSS scratch files, experiment scripts and all `proof/`/`__pycache__` intermediates.

---

## 5. Source, SVG masters & regeneration

Everything is reproducible from `assets/brand/src/` — no project dependencies were added.

```
assets/brand/src/
  brandkit.py        mark geometry, palette, SVG artboards, Edge render + Pillow finishing, QA helpers
  og.py              editorial OG artwork (HTML/CSS + inline SVG, rendered 2× and downsampled)
  preview.py         the 2400-px brand board (uses only final runtime files)
  build_brand.py     CLI orchestrator: icons | og | preview  (default: all)
  qa_final.py        verifies every runtime file; writes qa-report.txt + proof/final-qa-sheet.png
  build-report.json  machine-readable dimensions/modes/bytes/checks of the last build
  qa-report.txt      human-readable QA log
  fonts/             Fraunces + Jost Latin woff2 subsets with OFL licence texts
  svg/               vector masters: app-icon, android-adaptive-{foreground,background,monochrome},
                     splash-icon, favicon, pwa-maskable-512, og-image
```

From the project root (bundled Python with Pillow + numpy; Microsoft Edge installed):

```powershell
python assets/brand/src/build_brand.py            # icons + OG + brand preview
python assets/brand/src/build_brand.py icons      # runtime icons only
python assets/brand/src/build_brand.py og preview # OG + board only
python assets/brand/src/qa_final.py               # verify deliverables (recreates proof/ QA sheet)
```

Rendering uses `msedge --headless=new` (SVG/HTML → PNG) and Pillow for LANCZOS downsampling, gentle film grain and validation. `assets/brand/src/proof/` is a build scratch directory (masters, board crops, QA sheet) that is regenerated on demand and is intentionally absent from the delivered tree.

**Design / asset credit:** Sternenklang brand identity, 2026 · Brand Sheet 01. Fonts: Fraunces (Undercase Type / Google Fonts) & Jost (Owen Earl / Google Fonts), SIL Open Font License — see `src/fonts/OFL-*.txt`.
