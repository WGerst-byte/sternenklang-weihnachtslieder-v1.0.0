"""Compose the Sternenklang brand contact sheet (`assets/brand/brand-preview.png`).

The board is an editorial review sheet: it shows the actual final runtime PNG
files at large and small sizes, on light and dark grounds, the adaptive-icon
anatomy with its safe zone, the PWA icon family, the OG image, palette and type.

Layout is 2400px wide, height is whatever the content needs. It is rendered
with Edge headless on a transparent page and cropped to the board's alpha
bounds, so the final height always matches the content.
"""
from __future__ import annotations

import math
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import brandkit as bk  # noqa: E402

BOARD_DIR = bk.PROOF_DIR / "board"
W = 2400


# --------------------------------------------------------------------------
# Board-only proof assets derived from the final runtime files
# --------------------------------------------------------------------------
def _dashed_arc(draw: ImageDraw.ImageDraw, cx: float, cy: float, r: float, width: int, fill, on: float = 9.0, off: float = 6.0) -> None:
    """Dashed ellipse outline in degrees (clockwise from top)."""
    a = -90.0
    while a < 270.0:
        draw.arc([cx - r, cy - r, cx + r, cy + r], start=a, end=min(a + on, 270.0), fill=fill, width=width)
        a += on + off


def board_assets() -> dict:
    """Create 2x proof crops / masked previews for the board from the FINAL
    runtime PNGs only (no dependency on intermediate build masters)."""
    BOARD_DIR.mkdir(parents=True, exist_ok=True)
    paths: dict = {}

    icon = Image.open(bk.IMAGES_DIR / "icon.png").convert("RGB")

    # size ladder (light + dark strips) - pre-rendered with LANCZOS for crisp tiny sizes
    from PIL import ImageFilter

    for s in (128, 96, 64, 48, 32, 24, 16):
        im = bk.resize_icon(icon, s)
        if s <= 32:
            im = im.filter(ImageFilter.UnsharpMask(radius=0.55, percent=45, threshold=1))
        p = BOARD_DIR / f"ladder-{s}.png"
        im.save(p, "PNG", optimize=True)
        paths[f"ladder-{s}"] = p

    # splash crop: trim the transparent breathing room, keep the glow, render at 2x display height
    splash = Image.open(bk.IMAGES_DIR / "splash-icon.png").convert("RGBA")
    x0, y0, x1, y1 = bk.alpha_bounds(splash, threshold=2)  # type: ignore[misc]
    pad = 26
    crop = splash.crop((max(0, x0 - pad), max(0, y0 - pad), min(1024, x1 + pad), min(1024, y1 + pad)))
    target_h = 720
    target_w = round(crop.width * target_h / crop.height)
    crop = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)
    p = BOARD_DIR / "splash-crop.png"
    crop.save(p, "PNG", optimize=True)
    paths["splash-crop"] = p
    paths["splash-crop-size"] = (target_w, target_h)

    # adaptive layers: the final 1024 runtime files (shown at 240 CSS px → 480 = 2x)
    fg = Image.open(bk.IMAGES_DIR / "android-icon-foreground.png").convert("RGBA")
    bg = Image.open(bk.IMAGES_DIR / "android-icon-background.png").convert("RGBA")
    mono = Image.open(bk.IMAGES_DIR / "android-icon-monochrome.png").convert("RGBA")
    comp = bg.copy()
    comp.alpha_composite(fg)

    out = 480  # displayed at 240 CSS px → 2x
    S = 1024
    r_vis = S * 36 / 108  # 72 dp visible mask circle
    r_safe = S * 33 / 108  # 66 dp safe zone

    # background
    p = BOARD_DIR / "adapt-bg.png"
    bg.convert("RGB").resize((out, out), Image.Resampling.LANCZOS).save(p, "PNG", optimize=True)
    paths["adapt-bg"] = p
    # foreground
    p = BOARD_DIR / "adapt-fg.png"
    fg.resize((out, out), Image.Resampling.LANCZOS).save(p, "PNG", optimize=True)
    paths["adapt-fg"] = p
    # monochrome
    p = BOARD_DIR / "adapt-mono.png"
    mono.resize((out, out), Image.Resampling.LANCZOS).save(p, "PNG", optimize=True)
    paths["adapt-mono"] = p

    # safe-zone diagram on the composite
    z = comp.copy()
    d = ImageDraw.Draw(z)
    d.ellipse([S / 2 - r_vis, S / 2 - r_vis, S / 2 + r_vis, S / 2 + r_vis], outline=(231, 183, 92, 240), width=4)
    _dashed_arc(d, S / 2, S / 2, r_safe, 4, (250, 244, 230, 235), on=8.0, off=5.5)
    p = BOARD_DIR / "adapt-zone.png"
    z.resize((out, out), Image.Resampling.LANCZOS).save(p, "PNG", optimize=True)
    paths["adapt-zone"] = p

    # masks at 1024, antialiased alpha, then downsampled
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    dx = xx - (S - 1) / 2
    dy = yy - (S - 1) / 2
    r = np.sqrt(dx * dx + dy * dy)
    aa = np.clip((r_vis - r) / 1.3 + 0.5, 0, 1)
    arr = np.asarray(comp).copy()
    arr[..., 3] = (arr[..., 3].astype(np.float32) * aa).astype(np.uint8)
    p = BOARD_DIR / "adapt-circle.png"
    Image.fromarray(arr, "RGBA").resize((out, out), Image.Resampling.LANCZOS).save(p, "PNG", optimize=True)
    paths["adapt-circle"] = p

    # squircle mask (superellipse, same 72 dp footprint)
    a = r_vis
    n = 4.4
    q = (np.abs(dx) / a) ** n + (np.abs(dy) / a) ** n
    aa = np.clip((1.0 - q) / 0.028 + 0.5, 0, 1)
    arr = np.asarray(comp).copy()
    arr[..., 3] = (arr[..., 3].astype(np.float32) * aa).astype(np.uint8)
    p = BOARD_DIR / "adapt-squircle.png"
    Image.fromarray(arr, "RGBA").resize((out, out), Image.Resampling.LANCZOS).save(p, "PNG", optimize=True)
    paths["adapt-squircle"] = p

    # favicon 48 (derived from the 64 runtime tile; the ICO also carries a 48 frame)
    fav = Image.open(bk.IMAGES_DIR / "favicon.png").convert("RGBA")
    p = BOARD_DIR / "favicon-48.png"
    bk.resize_icon(fav, 48).save(p, "PNG", optimize=True)
    paths["favicon-48"] = p

    return paths


def star_emblem_svg(px: int = 64, uid: str = "bem") -> str:
    """Faceted eight-point star alone (header emblem), centred on 0,0."""
    facets = "".join(f'<path d="{d}" fill="{col}" stroke="{col}" stroke-width="0.5" stroke-linejoin="round"/>' for d, col, _ in bk.star_facets())
    return (
        f'<svg width="{px}" height="{px}" viewBox="-150 -150 300 300" aria-hidden="true">'
        f'<defs><radialGradient id="{uid}-glow" cx="0" cy="0" r="150" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0" stop-color="#E7B75C" stop-opacity="0.26"/><stop offset="1" stop-color="#E7B75C" stop-opacity="0"/></radialGradient></defs>'
        f'<circle cx="0" cy="0" r="148" fill="url(#{uid}-glow)"/>'
        f'<g transform="translate(0 270)">{facets}</g>'
        f'</svg>'
    )


def spark_svg(px: int = 14, color: str = "#E7B75C", uid: str = "sp") -> str:
    return (
        f'<svg width="{px}" height="{px}" viewBox="0 0 16 16" aria-hidden="true">'
        f'<path d="{bk.sparkle_path(8, 8, 7.2, 0.17)}" fill="{color}"/></svg>'
    )


def uri(p: pathlib.Path) -> str:
    return p.resolve().as_uri()


# --------------------------------------------------------------------------
# Board CSS
# --------------------------------------------------------------------------
CSS = r"""
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 2400px; background: transparent; }
body {
  font-family: var(--sans); color: var(--ink);
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
}
:root {
  --ink: #071B17; --ink-2: #0B2A22; --ink-3: #123A30; --ink-soft: rgba(7,27,23,.64);
  --ink-faint: rgba(7,27,23,.42);
  --paper: #F4EDDE; --card: #FFFCF5; --cream: #FAF4E6;
  --gold: #E7B75C; --gold-deep: #94652A; --gold-pale: #F8DDA2; --gold-dark: #C4903F; --berry: #B44132;
  --hair: rgba(7,27,23,.14);
  --serif: 'Fraunces', Georgia, serif; --sans: 'Jost', 'Segoe UI', sans-serif;
}
.board {
  position: relative; width: 2400px; padding: 68px 96px 58px 96px; overflow: hidden;
  background:
    radial-gradient(95% 42% at 8% 0%, #FCF8EF 0%, rgba(252,248,239,0) 62%),
    radial-gradient(70% 40% at 100% 100%, #EEE4CF 0%, rgba(238,228,207,0) 70%),
    #F4EDDE;
}
.board .rule { position: relative; height: 1px; background: var(--hair); margin-top: 40px; }
.board .rule:before { content: ''; position: absolute; left: 0; top: -1px; width: 88px; height: 3px; background: var(--gold-deep); border-radius: 2px; }

/* ---------- header ---------- */
.header { display: flex; justify-content: space-between; align-items: flex-end; }
.brand { display: flex; align-items: center; gap: 24px; }
.brand .emblem { width: 80px; height: 80px; flex: none; }
.wordmark { font-family: var(--serif); font-weight: 600; font-size: 88px; line-height: .94; letter-spacing: -.024em; color: var(--ink); font-variation-settings: 'opsz' 144, 'wght' 600, 'SOFT' 30, 'WONK' 0; }
.brand .tagline { font-size: 26.5px; font-weight: 300; letter-spacing: .05em; color: var(--ink-soft); margin-top: 11px; }
.meta { text-align: right; padding-bottom: 7px; }
.meta .kicker { font-size: 15px; font-weight: 500; letter-spacing: .3em; color: var(--gold-deep); text-transform: uppercase; }
.meta .lines { margin-top: 13px; font-size: 20.5px; font-weight: 300; letter-spacing: .025em; color: var(--ink-soft); line-height: 1.5; }
.meta .lines b { font-weight: 500; color: var(--ink); }

/* ---------- section headers ---------- */
.section { margin-top: 54px; }
.sec-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 24px; }
.sec-left { display: flex; align-items: baseline; gap: 20px; }
.sec-num { font-size: 15px; font-weight: 500; letter-spacing: .22em; color: var(--gold-deep); }
.sec-title { font-family: var(--serif); font-weight: 600; font-size: 48px; line-height: 1; letter-spacing: -.014em; color: var(--ink); font-variation-settings: 'opsz' 96, 'wght' 600, 'SOFT' 30, 'WONK' 0; }
.sec-note { font-size: 19.5px; font-weight: 300; letter-spacing: .035em; color: var(--ink-soft); }
.eyebrow { font-size: 14px; font-weight: 500; letter-spacing: .24em; color: var(--gold); text-transform: uppercase; }
.eyebrow.deep { color: var(--gold-deep); }

/* ---------- hero row ---------- */
.hero { display: grid; grid-template-columns: 620px 800px 724px; gap: 32px; align-items: stretch; }
.hero-icon { display: flex; flex-direction: column; align-items: center; }
.hero-icon .tile { width: 520px; height: 520px; border-radius: 118px; overflow: hidden; box-shadow: 0 38px 66px -26px rgba(7,27,23,.55), 0 14px 30px rgba(7,27,23,.15); }
.hero-icon .tile img { display: block; width: 100%; height: 100%; }
.hero-icon .cap { text-align: center; margin-top: 27px; }
.hero-icon .cap .cap-main { font-size: 21px; font-weight: 400; letter-spacing: .015em; margin-top: 8px; }
.hero-icon .cap .pill { display: inline-block; margin-top: 11px; font-size: 14.5px; letter-spacing: .045em; color: var(--ink-soft); background: rgba(7,27,23,.055); border: 1px solid rgba(7,27,23,.085); border-radius: 999px; padding: 6px 15px; }

.night { position: relative; border-radius: 32px; padding: 36px 40px 32px 40px; display: flex; flex-direction: column; overflow: hidden; color: var(--cream); background: radial-gradient(125% 145% at 18% 8%, #1D4E40 0%, #123B30 30%, #0B2A22 60%, #071B17 100%); box-shadow: 0 34px 64px -32px rgba(7,27,23,.62); }
.night:after { content: ''; position: absolute; right: -130px; top: -150px; width: 520px; height: 520px; border-radius: 50%; border: 1px solid rgba(231,183,92,.12); pointer-events: none; }
.night .top { display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 2; }
.night .filename { font-size: 14.5px; font-weight: 400; letter-spacing: .05em; color: rgba(250,244,230,.5); }
.night .mid { display: flex; align-items: center; gap: 30px; flex: 1; padding: 10px 0 14px; position: relative; z-index: 2; }
.night .mid .mark { flex: none; display: flex; justify-content: center; width: 190px; }
.night .mid .mark img { display: block; width: auto; height: 348px; }
.night h3 { font-family: var(--serif); font-weight: 600; font-size: 48px; line-height: 1.04; letter-spacing: -.012em; color: #FCF7EB; font-variation-settings: 'opsz' 144, 'wght' 600, 'SOFT' 30, 'WONK' 0; }
.night p { font-size: 20.5px; font-weight: 300; line-height: 1.55; color: rgba(250,244,230,.8); margin-top: 15px; letter-spacing: .012em; }
.night .facts { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 19px; }
.night .fact { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 400; letter-spacing: .05em; color: rgba(250,244,230,.72); border: 1px solid rgba(231,183,92,.25); border-radius: 999px; padding: 5px 12px 5px 9px; }
.night .fact i { width: 5px; height: 5px; border-radius: 50%; background: var(--gold); display: block; }
.night .bottom { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(250,244,230,.13); padding-top: 15px; font-size: 14.5px; letter-spacing: .045em; color: rgba(250,244,230,.52); position: relative; z-index: 2; }
.night .bottom b { font-weight: 400; color: rgba(250,244,230,.86); }

.light { background: var(--card); border: 1px solid rgba(7,27,23,.09); border-radius: 32px; padding: 34px 38px 30px; display: flex; flex-direction: column; box-shadow: 0 26px 52px -36px rgba(7,27,23,.38); }
.light h3 { font-family: var(--serif); font-weight: 600; font-size: 43px; line-height: 1.06; letter-spacing: -.012em; margin-top: 12px; font-variation-settings: 'opsz' 96, 'wght' 600, 'SOFT' 30, 'WONK' 0; }
.ladder { display: flex; align-items: flex-end; gap: 36px; margin-top: 26px; }
.ladder .it { display: flex; flex-direction: column; align-items: center; gap: 9px; }
.ladder .it img { display: block; border-radius: 22%; box-shadow: 0 9px 18px -10px rgba(7,27,23,.42); }
.ladder .lbl { font-size: 14px; font-weight: 400; color: var(--ink-soft); letter-spacing: .035em; }
.darkstrip { margin-top: 25px; background: #071B17; border-radius: 20px; padding: 19px 24px 17px; display: flex; align-items: center; justify-content: space-between; color: var(--cream); }
.darkstrip .ds-label { font-size: 16px; font-weight: 400; color: rgba(250,244,230,.88); letter-spacing: .03em; }
.darkstrip .ds-sub { font-size: 13.5px; font-weight: 300; color: rgba(250,244,230,.48); margin-top: 4px; letter-spacing: .03em; }
.darkstrip .row { display: flex; align-items: flex-end; gap: 22px; }
.darkstrip .it { display: flex; flex-direction: column; align-items: center; gap: 7px; }
.darkstrip .it img { display: block; border-radius: 22%; }
.darkstrip .lbl { font-size: 12.5px; color: rgba(250,244,230,.5); letter-spacing: .03em; }
.light .note { margin-top: 19px; font-size: 16px; line-height: 1.52; color: var(--ink-soft); letter-spacing: .012em; }
.light .note b { font-weight: 500; color: var(--ink); }

/* ---------- adaptive panel ---------- */
.adaptive { border-radius: 32px; padding: 42px 48px; display: flex; gap: 40px; align-items: center; color: var(--cream); background: radial-gradient(120% 150% at 82% 0%, #1D4E40 0%, #123B30 30%, #0B2A22 58%, #071B17 100%); box-shadow: 0 34px 64px -34px rgba(7,27,23,.62); }
.adleft { width: 420px; flex: none; }
.adleft h3 { font-family: var(--serif); font-weight: 600; font-size: 46px; line-height: 1.04; letter-spacing: -.012em; color: #FCF7EB; margin-top: 12px; font-variation-settings: 'opsz' 144, 'wght' 600, 'SOFT' 30, 'WONK' 0; }
.adleft p { font-size: 19.5px; font-weight: 300; line-height: 1.55; color: rgba(250,244,230,.79); margin-top: 13px; letter-spacing: .012em; }
.adfiles { margin-top: 18px; display: flex; flex-direction: column; gap: 8px; }
.adfile { display: flex; align-items: center; gap: 9px; font-size: 14.5px; color: rgba(250,244,230,.9); letter-spacing: .015em; white-space: nowrap; }
.adfile .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--gold); flex: none; }
.adfile .spec { color: rgba(250,244,230,.44); font-weight: 300; margin-left: 2px; }
.adtiles { display: flex; gap: 24px; flex: 1; justify-content: space-between; align-items: flex-start; }
.adtile { width: 240px; flex: none; text-align: center; }
.adtile .shot { position: relative; width: 240px; height: 240px; border-radius: 22px; overflow: hidden; background: #0D3028; }
.adtile .shot img { display: block; width: 100%; height: 100%; }
.adtile .shot.checker { background-color: #0E3129; background-image: linear-gradient(45deg, rgba(255,255,255,.04) 25%, transparent 25%, transparent 75%, rgba(255,255,255,.04) 75%), linear-gradient(45deg, rgba(255,255,255,.04) 25%, transparent 25%, transparent 75%, rgba(255,255,255,.04) 75%); background-size: 24px 24px; background-position: 0 0, 12px 12px; }
.adtile .shot.bordered:before { content: ''; position: absolute; inset: 0; border-radius: 22px; box-shadow: inset 0 0 0 1px rgba(231,183,92,.25); pointer-events: none; z-index: 2; }
.adtile .shot.masked { background: transparent; overflow: visible; }
.adtile .name { margin-top: 13px; font-size: 16.5px; font-weight: 400; color: rgba(250,244,230,.9); letter-spacing: .025em; }
.adtile .sub { font-size: 13px; font-weight: 300; color: rgba(250,244,230,.45); margin-top: 3px; letter-spacing: .035em; }
.adlegend { display: flex; gap: 22px; margin-top: 16px; font-size: 13.5px; font-weight: 300; color: rgba(250,244,230,.6); letter-spacing: .03em; justify-content: center; }
.adlegend span { display: inline-flex; align-items: center; gap: 8px; }
.adlegend i { display: block; width: 18px; height: 0; border-top: 2px solid var(--gold); }
.adlegend i.dash { border-top: 2px dashed rgba(250,244,230,.75); }

/* ---------- PWA + OG ---------- */
.pwa-row { display: flex; gap: 40px; align-items: flex-start; }
.pwa-card { width: 968px; flex: none; background: var(--card); border: 1px solid rgba(7,27,23,.09); border-radius: 30px; padding: 30px 38px 30px; box-shadow: 0 26px 52px -36px rgba(7,27,23,.38); }
.pwa-top { display: flex; justify-content: space-between; align-items: baseline; }
.pwa-top .sub { font-size: 14px; color: var(--ink-faint); letter-spacing: .04em; }
.pwa-icons { display: flex; align-items: flex-end; justify-content: space-between; gap: 26px; margin-top: 22px; }
.pwa-it { display: flex; flex-direction: column; align-items: center; text-align: center; }
.pwa-it img { display: block; }
.pwa-it .big { border-radius: 23%; box-shadow: 0 20px 34px -18px rgba(7,27,23,.52); }
.pwa-it .circ { border-radius: 50%; box-shadow: 0 20px 34px -18px rgba(7,27,23,.52); }
.pwa-it .name { margin-top: 15px; font-size: 15.5px; font-weight: 500; letter-spacing: .015em; color: var(--ink); }
.pwa-it .dim { margin-top: 3px; font-size: 13.5px; font-weight: 300; color: var(--ink-soft); letter-spacing: .025em; }
.pwa-div { border: 0; border-top: 1px dashed rgba(7,27,23,.18); margin: 24px 0 18px; }
.fav-row { display: flex; align-items: center; justify-content: space-between; }
.fav-copy .name { font-size: 18px; font-weight: 500; letter-spacing: .015em; }
.fav-copy .desc { font-size: 14px; font-weight: 300; color: var(--ink-soft); margin-top: 5px; letter-spacing: .025em; line-height: 1.45; }
.fav-icons { display: flex; align-items: flex-end; gap: 16px; }
.fav-icons img { display: block; }
.fav-icons .it { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.fav-icons .lbl { font-size: 11.5px; color: var(--ink-faint); letter-spacing: .04em; }
.pwa-foot { margin-top: 20px; font-size: 13.5px; color: var(--ink-faint); letter-spacing: .02em; line-height: 1.5; }
.ogblock { flex: 1; min-width: 0; }
.ogframe { border-radius: 22px; overflow: hidden; line-height: 0; box-shadow: 0 34px 60px -28px rgba(7,27,23,.6), 0 12px 26px rgba(7,27,23,.16); }
.ogframe img { display: block; width: 1200px; height: 630px; }
.ogcap { display: flex; justify-content: space-between; align-items: baseline; margin-top: 17px; }
.ogcap .nm { font-size: 17px; font-weight: 500; letter-spacing: .015em; }
.ogcap .dt { font-size: 14px; font-weight: 300; color: var(--ink-soft); letter-spacing: .03em; }

/* ---------- palette + type ---------- */
.palette-row { display: flex; gap: 62px; align-items: flex-start; }
.pal { width: 1156px; flex: none; }
.palgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px 20px; }
.sw .chip { height: 122px; border-radius: 18px; border: 1px solid rgba(7,27,23,.1); box-shadow: inset 0 1px 0 rgba(255,255,255,.12); }
.sw .nm { margin-top: 11px; font-size: 19px; font-weight: 500; letter-spacing: .01em; color: var(--ink); }
.sw .hx { font-size: 15px; color: var(--ink-soft); letter-spacing: .065em; margin-top: 2px; }
.sw .role { font-size: 12.5px; font-weight: 500; color: var(--gold-deep); letter-spacing: .13em; margin-top: 6px; text-transform: uppercase; }
.type { flex: 1; min-width: 0; padding-top: 2px; }
.type .label-row { display: flex; justify-content: space-between; align-items: baseline; }
.type .label-row .meta { font-size: 14px; color: var(--ink-faint); letter-spacing: .04em; }
.type .sample1 { font-family: var(--serif); font-weight: 600; font-size: 94px; line-height: 1.04; letter-spacing: -.022em; color: var(--ink); margin-top: 13px; font-variation-settings: 'opsz' 144, 'wght' 600, 'SOFT' 30, 'WONK' 0; }
.type .type-meta { display: flex; justify-content: space-between; align-items: baseline; font-size: 14px; color: var(--ink-soft); letter-spacing: .05em; padding-bottom: 18px; border-bottom: 1px solid var(--hair); }
.type .type-meta b { font-weight: 500; color: var(--gold-deep); }
.type .sample2 { font-family: var(--sans); font-weight: 300; font-size: 42px; letter-spacing: .05em; line-height: 1.25; margin-top: 22px; color: var(--ink); }
.type .note { font-size: 16.5px; line-height: 1.55; color: var(--ink-soft); margin-top: 20px; max-width: 920px; letter-spacing: .012em; }
.type .note b { font-weight: 500; color: var(--ink); }

/* ---------- footer ---------- */
.footer { margin-top: 58px; padding-top: 23px; border-top: 1px solid var(--hair); display: flex; justify-content: space-between; align-items: center; font-size: 15px; color: var(--ink-soft); letter-spacing: .045em; }
.footer .fl { display: flex; align-items: center; gap: 11px; }
.footer .fr { display: flex; align-items: center; gap: 12px; }
.footer .sep { width: 4px; height: 4px; border-radius: 50%; background: var(--gold-deep); display: inline-block; }
"""


def build_html(assets: dict[str, pathlib.Path]) -> str:
    a = assets
    sc_w, sc_h = assets["splash-crop-size"]  # type: ignore[misc]
    splash_h = 348
    splash_w = round(sc_w * splash_h / sc_h)

    ladder_light = "".join(
        f'<div class="it"><img src="{uri(a[f"ladder-{s}"])}" width="{s}" height="{s}" alt=""><span class="lbl">{s}</span></div>'
        for s in (128, 96, 64, 48, 32, 24, 16)
    )
    ladder_dark = "".join(
        f'<div class="it"><img src="{uri(a[f"ladder-{s}"])}" width="{s}" height="{s}" alt=""><span class="lbl">{s}</span></div>'
        for s in (64, 48, 32, 24, 16)
    )

    def adtile(img_key: str, name: str, sub: str, shot_cls: str = "") -> str:
        return (
            f'<div class="adtile"><div class="shot {shot_cls}"><img src="{uri(a[img_key])}" alt=""></div>'
            f'<div class="name">{name}</div><div class="sub">{sub}</div></div>'
        )

    defensive = "\u2014"
    return f'''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>Sternenklang — Brand Sheet</title><style>
{bk.font_css()}
{CSS}
</style></head>
<body>
<div class="board">

  <!-- ================= HEADER ================= -->
  <div class="header">
    <div class="brand">
      <div class="emblem">{star_emblem_svg(80, "bem")}</div>
      <div>
        <div class="wordmark">Sternenklang</div>
        <div class="tagline">Weihnachtslieder zum Mitsingen</div>
      </div>
    </div>
    <div class="meta">
      <div class="kicker">Markenblatt · Brand Sheet 01</div>
      <div class="lines">App-Icon &nbsp;·&nbsp; Adaptive Icon &nbsp;·&nbsp; PWA &nbsp;·&nbsp; Social Preview<br><b>Modern Editorial Christmas</b> &nbsp;—&nbsp; Tiefe, Wärme, ein Hauch Beere</div>
    </div>
  </div>
  <div class="rule"></div>

  <!-- ================= 01 · HERO ================= -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-left"><span class="sec-num">01</span><span class="sec-title">Das Zeichen</span></div>
      <div class="sec-note">App-Icon &nbsp;·&nbsp; Splash-Symbol &nbsp;·&nbsp; Lesbarkeit auf hell und dunkel</div>
    </div>
    <div class="hero">
      <div class="hero-icon">
        <div class="tile"><img src="{uri(bk.IMAGES_DIR / "icon.png")}" alt="Sternenklang App-Icon"></div>
        <div class="cap">
          <div class="eyebrow deep">App-Icon</div>
          <div class="cap-main">1024 × 1024 px &nbsp;·&nbsp; randlos &amp; opak &nbsp;·&nbsp; für iOS &amp; Expo</div>
          <div class="pill">assets/images/icon.png</div>
        </div>
      </div>

      <div class="night">
        <div class="top"><span class="eyebrow">Splash · Dunkler Grund</span><span class="filename">splash-icon.png</span></div>
        <div class="mid">
          <div class="mark"><img src="{uri(a["splash-crop"])}" width="{splash_w}" height="{splash_h}" alt="Splash-Symbol"></div>
          <div>
            <h3>Stern über Tanne.</h3>
            <p>Ein achtzackiger Stern aus geschliffenem Champagner-Gold, getragen von einer ruhigen, vierstufigen Tanne. Kein Text, keine Requisiten {defensive} nur Licht, Silhouette und ein Hauch Beere.</p>
            <div class="facts"><span class="fact"><i></i>8 Zacken</span><span class="fact"><i></i>4 Stufen</span><span class="fact"><i></i>Beere als Akzent</span></div>
          </div>
        </div>
        <div class="bottom"><span><b>Transparent</b> &nbsp;·&nbsp; 1024 × 1024 px</span><span>für Splash-Hintergrund <b>#071B17</b></span></div>
      </div>

      <div class="light">
        <div class="eyebrow deep">Lesbarkeit · Licht &amp; Schatten</div>
        <h3>Klein, aber unverkennbar.</h3>
        <div class="ladder">{ladder_light}</div>
        <div class="darkstrip">
          <div><div class="ds-label">Auf dunklem Grund</div><div class="ds-sub">Der Stern bleibt bis 24 px als Lichtpunkt lesbar.</div></div>
          <div class="row">{ladder_dark}</div>
        </div>
        <div class="note"><b>Bei 48 px</b> trägt die Silhouette allein: goldener Stern über cremefarbener Tanne. Feine Beeren, Facetten und Sternenstaub treten erst auf größeren Flächen hervor.</div>
      </div>
    </div>
  </div>

  <!-- ================= 02 · ADAPTIVE ================= -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-left"><span class="sec-num">02</span><span class="sec-title">Adaptive Icon</span></div>
      <div class="sec-note">Drei Ebenen für Android 8+ &nbsp;·&nbsp; 66-dp-Schutzzone &nbsp;·&nbsp; monochrom für Themed Icons</div>
    </div>
    <div class="adaptive">
      <div class="adleft">
        <div class="eyebrow">Android · Adaptive Icon</div>
        <h3>Mit Sicherheitszone.</h3>
        <p>Vordergrund, Hintergrund und eine monochrome Ebene. Das Zeichen bleibt innerhalb der 66-dp-Schutzzone und übersteht Kreis-, Squircle- und Rauten-Masken.</p>
        <div class="adfiles">
          <div class="adfile"><span class="dot"></span>android-icon-foreground.png<span class="spec">· 1024 · Alpha</span></div>
          <div class="adfile"><span class="dot"></span>android-icon-background.png<span class="spec">· 1024 · opak</span></div>
          <div class="adfile"><span class="dot"></span>android-icon-monochrome.png<span class="spec">· 1024 · Weiß / Alpha</span></div>
        </div>
      </div>
      <div>
        <div class="adtiles">
          {adtile("adapt-bg", "Hintergrund", "#071B17 · 1024 × 1024", "bordered")}
          {adtile("adapt-fg", "Vordergrund", "transparent · 1024 × 1024", "checker bordered")}
          {adtile("adapt-mono", "Monochrom", "Weiß / Alpha · 1024 × 1024", "checker bordered")}
          {adtile("adapt-zone", "Schutzzone", "66 dp sicher · 72 dp sichtbar", "bordered")}
          {adtile("adapt-circle", "Kreis-Maske", "72-dp-Maske · Vorschau", "masked")}
          {adtile("adapt-squircle", "Squircle-Maske", "72-dp-Maske · Vorschau", "masked")}
        </div>
        <div class="adlegend"><span><i></i>72 dp sichtbare Maske</span><span><i class="dash"></i>66 dp Schutzzone</span><span>Hintergrundfarbe in der App-Konfiguration: #071B17</span></div>
      </div>
    </div>
  </div>

  <!-- ================= 03 · PWA + OG ================= -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-left"><span class="sec-num">03</span><span class="sec-title">PWA &amp; Social Preview</span></div>
      <div class="sec-note">Web-App-Manifest &nbsp;·&nbsp; Open Graph &nbsp;·&nbsp; relative URLs ab Web-Root</div>
    </div>
    <div class="pwa-row">
      <div class="pwa-card">
        <div class="pwa-top"><span class="eyebrow deep">PWA-Icons · Manifest</span><span class="sub">public/icons/</span></div>
        <div class="pwa-icons">
          <div class="pwa-it"><img class="big" src="{uri(bk.PUBLIC_ICONS_DIR / "icon-512.png")}" width="204" height="204" alt=""><div class="name">icon-512.png</div><div class="dim">512 × 512 · any</div></div>
          <div class="pwa-it"><img class="circ" src="{uri(bk.PUBLIC_ICONS_DIR / "icon-maskable-512.png")}" width="196" height="196" alt=""><div class="name">icon-maskable-512.png</div><div class="dim">512 × 512 · maskable</div></div>
          <div class="pwa-it"><img class="big" src="{uri(bk.PUBLIC_ICONS_DIR / "apple-touch-icon-180.png")}" width="168" height="168" alt=""><div class="name">apple-touch-icon-180.png</div><div class="dim">180 × 180 · opak</div></div>
          <div class="pwa-it"><img class="big" src="{uri(bk.PUBLIC_ICONS_DIR / "icon-192.png")}" width="140" height="140" alt=""><div class="name">icon-192.png</div><div class="dim">192 × 192 · any</div></div>
        </div>
        <hr class="pwa-div">
        <div class="fav-row">
          <div class="fav-copy">
            <div class="name">Favicon</div>
            <div class="desc">Abgerundete Kachel mit vereinfachtem Sternenstaub &nbsp;·&nbsp; <b>assets/images/favicon.png</b> (64 px)<br>plus <b>public/favicon.ico</b> mit 16 / 32 / 48 / 64 px.</div>
          </div>
          <div class="fav-icons">
            <div class="it"><img src="{uri(bk.IMAGES_DIR / "favicon.png")}" width="64" height="64" alt=""><span class="lbl">64</span></div>
            <div class="it"><img src="{uri(a["favicon-48"])}" width="48" height="48" alt=""><span class="lbl">48</span></div>
            <div class="it"><img src="{uri(bk.PUBLIC_ICONS_DIR / "favicon-32.png")}" width="32" height="32" alt=""><span class="lbl">32</span></div>
            <div class="it"><img src="{uri(bk.PUBLIC_ICONS_DIR / "favicon-16.png")}" width="16" height="16" alt=""><span class="lbl">16</span></div>
          </div>
        </div>
        <div class="pwa-foot">Manifest-Pfade relativ: <b>icons/icon-192.png</b> · <b>icons/icon-512.png</b> · <b>icons/icon-maskable-512.png</b> &nbsp;·&nbsp; <b>theme_color #071B17</b> · <b>background_color #071B17</b></div>
      </div>
      <div class="ogblock">
        <div class="ogframe"><img src="{uri(bk.PUBLIC_DIR / "og-image.png")}" width="1200" height="630" alt="Sternenklang Open Graph Bild"></div>
        <div class="ogcap"><span class="nm">og-image.png &nbsp;·&nbsp; 1200 × 630 px</span><span class="dt">Open Graph &amp; Twitter Card &nbsp;·&nbsp; public/og-image.png</span></div>
      </div>
    </div>
  </div>

  <!-- ================= 04 · PALETTE + TYPE ================= -->
  <div class="section">
    <div class="sec-head">
      <div class="sec-left"><span class="sec-num">04</span><span class="sec-title">Farbwelt &amp; Typografie</span></div>
      <div class="sec-note">Tiefes Tannengrün, warmes Creme, Champagner-Gold &nbsp;·&nbsp; Beere nur als Akzent</div>
    </div>
    <div class="palette-row">
      <div class="pal">
        <div class="palgrid">
          <div class="sw"><div class="chip" style="background:#071B17"></div><div class="nm">Tannengrün 900</div><div class="hx">#071B17</div><div class="role">Basis &amp; Nacht</div></div>
          <div class="sw"><div class="chip" style="background:#0B2A22"></div><div class="nm">Tannengrün 800</div><div class="hx">#0B2A22</div><div class="role">Flächen &amp; Tiefe</div></div>
          <div class="sw"><div class="chip" style="background:#1B4C3E"></div><div class="nm">Tannengrün 600</div><div class="hx">#1B4C3E</div><div class="role">Lichtschein</div></div>
          <div class="sw"><div class="chip" style="background:#FAF4E6"></div><div class="nm">Warmes Creme</div><div class="hx">#FAF4E6</div><div class="role">Tanne &amp; Schrift</div></div>
          <div class="sw"><div class="chip" style="background:#E7B75C"></div><div class="nm">Champagner</div><div class="hx">#E7B75C</div><div class="role">Stern &amp; Linien</div></div>
          <div class="sw"><div class="chip" style="background:#F8DDA2"></div><div class="nm">Champagner hell</div><div class="hx">#F8DDA2</div><div class="role">Glanz &amp; Glint</div></div>
          <div class="sw"><div class="chip" style="background:#C4903F"></div><div class="nm">Tiefes Gold</div><div class="hx">#C4903F</div><div class="role">Facettenschatten</div></div>
          <div class="sw"><div class="chip" style="background:#B44132"></div><div class="nm">Beere</div><div class="hx">#B44132</div><div class="role">Nur Akzente</div></div>
        </div>
      </div>
      <div class="type">
        <div class="label-row"><span class="eyebrow deep">Typografie</span><span class="meta">Google Fonts · SIL Open Font License</span></div>
        <div class="sample1">Sternenklang</div>
        <div class="type-meta"><span><b>Fraunces</b> &nbsp;·&nbsp; Display-Serif &nbsp;·&nbsp; 600, optische Größe 144</span><span>Editorial &amp; charaktervoll</span></div>
        <div class="sample2">Weihnachtslieder zum Mitsingen</div>
        <div class="type-meta" style="border-bottom:0;padding-bottom:0"><span><b>Jost</b> &nbsp;·&nbsp; Text-Sans &nbsp;·&nbsp; 300–500</span><span>Ruhig, geometrisch, gut lesbar</span></div>
        <div class="note">Beide Schriften stammen aus Google Fonts (SIL Open Font License) und werden <b>nur für Brand-Artwork, Social-Motiv und dieses Blatt</b> verwendet {defensive} nicht als App-Asset gebündelt. Die App selbst nutzt ihre eigenen UI-Fonts.</div>
      </div>
    </div>
  </div>

  <!-- ================= FOOTER ================= -->
  <div class="footer">
    <div class="fl">{spark_svg(15, "#94652A", "fs")}<span>Sternenklang &nbsp;—&nbsp; Weihnachtslieder zum Mitsingen</span></div>
    <div class="fr"><span>Brand Sheet 01 &nbsp;·&nbsp; 2026</span><span class="sep"></span><span>Quellen, SVG-Master &amp; Regeneration: assets/brand/src</span></div>
  </div>

</div>
</body></html>'''


def build() -> pathlib.Path:
    assets = board_assets()
    html = build_html(assets)
    raw = bk.PROOF_DIR / "board-raw.png"
    # generous viewport; board is cropped to its alpha bounds afterwards
    for win_h in (5200, 6200, 7400):
        bk.render_html(html, raw, W, win_h, transparent=True)
        img = Image.open(raw).convert("RGBA")
        bbox = bk.alpha_bounds(img, threshold=2)
        if bbox and bbox[3] < win_h - 4:
            break
    else:
        raise RuntimeError("board did not fit the viewport")
    x0, y0, x1, y1 = bbox  # type: ignore[misc]
    cropped = img.crop((x0, y0, x1, y1))
    if cropped.width != W:
        raise RuntimeError(f"board width {cropped.width} != {W}; bbox={bbox}")
    # subtle print grain, applied to RGB only
    arr = np.asarray(cropped).astype(np.float32)
    rng = np.random.default_rng(77)
    h, w = arr.shape[:2]
    noise = rng.normal(0.0, 1.15, (h, w, 1)).astype(np.float32)
    arr[..., :3] = np.clip(arr[..., :3] + noise, 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), "RGBA").convert("RGB")
    target = bk.BRAND_DIR / "brand-preview.png"
    target.parent.mkdir(parents=True, exist_ok=True)
    out.save(target, "PNG", optimize=True)

    # QA / overview copies (not runtime files)
    ov = out.resize((1200, round(out.height * 1200 / out.width)), Image.Resampling.LANCZOS)
    ov.save(bk.PROOF_DIR / "brand-preview-1200.png")
    # section crops at native resolution for close inspection
    sections = {
        "header": (0, 0, W, 360),
        "hero": (0, 300, W, 1020),
        "adaptive": (0, 960, W, 1610),
        "pwa": (0, 1500, W, 2330),
        "palette": (0, 2230, W, out.height),
    }
    for nm, box in sections.items():
        box = (box[0], box[1], min(box[2], W), min(box[3], out.height))
        if box[3] > box[1]:
            out.crop(box).save(bk.PROOF_DIR / f"board-crop-{nm}.png")
    print("board:", out.size, "->", target)
    return target


if __name__ == "__main__":
    build()
