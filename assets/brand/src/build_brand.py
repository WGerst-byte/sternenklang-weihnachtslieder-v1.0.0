"""Build every Sternenklang brand deliverable (icons, PWA, OG, preview, notes).

Usage (from the project root, bundled Python with Pillow + numpy):

    python assets/brand/src/build_brand.py            # everything
    python assets/brand/src/build_brand.py icons      # only runtime icons
    python assets/brand/src/build_brand.py og         # only OG image
    python assets/brand/src/build_brand.py preview    # only brand board

The script never edits app.json, package.json, screens or source data.
It writes SVG sources to assets/brand/src/svg, intermediate proofs to
assets/brand/src/proof, and final deliverables to assets/images, public/icons,
public/og-image.png, public/favicon.ico and assets/brand/brand-preview.png.
"""
from __future__ import annotations

import json
import sys
import pathlib

import numpy as np
from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import brandkit as bk  # noqa: E402

REPORT_PATH = bk.SRC / "build-report.json"
ADAPTIVE_BG_COLOR = "#071B17"


# --------------------------------------------------------------------------
# Render pipeline for the 1024 design-space square art
# --------------------------------------------------------------------------
def render_square(svg_1024: str, name: str, transparent: bool, grain: float = 0.0, master: int = 2048) -> Image.Image:
    """Render a 1024-space SVG at 2048, downsample to 1024, optional grain."""
    out = bk.PROOF_DIR / f"build-{name}-2048.png"
    svg_master = svg_1024.replace('width="1024" height="1024"', f'width="{master}" height="{master}"', 1)
    bk.render_standalone_svg(svg_master, out, master, master, transparent=transparent)
    im = Image.open(out).convert("RGBA")
    if im.size != (master, master):
        raise RuntimeError(f"{name}: expected {master}px render, got {im.size}")
    im = im.resize((1024, 1024), Image.Resampling.LANCZOS)
    if grain > 0:
        if transparent:
            raise ValueError("grain only for opaque art")
        im = bk.add_grain(im.convert("RGB"), grain, seed=13).convert("RGBA")
    return im


def save_rgb(img: Image.Image, path: pathlib.Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(path, "PNG", optimize=True)


def save_rgba(img: Image.Image, path: pathlib.Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGBA").save(path, "PNG", optimize=True)


def core_radius(img: Image.Image, alpha_threshold: int = 200) -> float:
    a = np.asarray(img.convert("RGBA"))[..., 3]
    h, w = a.shape
    ys, xs = np.where(a > alpha_threshold)
    dx = xs - (w - 1) / 2.0
    dy = ys - (h - 1) / 2.0
    return float(np.sqrt(dx * dx + dy * dy).max()) if len(xs) else 0.0


def build_icons(report: dict) -> None:
    print("== icons ==")
    bk.IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    bk.PUBLIC_ICONS_DIR.mkdir(parents=True, exist_ok=True)
    bk.SVG_DIR.mkdir(parents=True, exist_ok=True)

    # ---- 1. main app icon (1024, opaque, full-bleed) ----------------------
    icon_svg = bk.icon_svg(1024, prefix="icon")
    (bk.SVG_DIR / "app-icon.svg").write_text(icon_svg, encoding="utf-8")
    icon = render_square(icon_svg, "icon", transparent=False, grain=2.2)
    icon_rgb = icon.convert("RGB")
    save_rgb(icon_rgb, bk.IMAGES_DIR / "icon.png")
    # PWA any-purpose icons + Apple touch icon derive from the same master
    save_rgb(bk.resize_icon(icon_rgb, 512), bk.PUBLIC_ICONS_DIR / "icon-512.png")
    save_rgb(bk.resize_icon(icon_rgb, 192, sharpen=0.35), bk.PUBLIC_ICONS_DIR / "icon-192.png")
    save_rgb(bk.resize_icon(icon_rgb, 180), bk.PUBLIC_ICONS_DIR / "apple-touch-icon-180.png")

    # ---- 2. Android adaptive foreground (transparent, safe zone) ---------
    fg_svg = bk.foreground_svg(1024, scale=0.68, prefix="adfg")
    (bk.SVG_DIR / "android-adaptive-foreground.svg").write_text(fg_svg, encoding="utf-8")
    fg = render_square(fg_svg, "adaptive-foreground", transparent=True)
    save_rgba(fg, bk.IMAGES_DIR / "android-icon-foreground.png")

    # ---- 3. Android adaptive background (opaque) --------------------------
    bg_svg = bk.background_svg(1024, ring_r=270, avoid_r=290, snow_count=28, seed=41, prefix="adbg")
    (bk.SVG_DIR / "android-adaptive-background.svg").write_text(bg_svg, encoding="utf-8")
    bg = render_square(bg_svg, "adaptive-background", transparent=False, grain=2.2)
    save_rgb(bg, bk.IMAGES_DIR / "android-icon-background.png")

    # ---- 4. Android monochrome layer (white, alpha only) ------------------
    mono_svg = bk.mono_svg(1024, scale=0.68, prefix="admono")
    (bk.SVG_DIR / "android-adaptive-monochrome.svg").write_text(mono_svg, encoding="utf-8")
    mono = render_square(mono_svg, "adaptive-monochrome", transparent=True)
    save_rgba(mono, bk.IMAGES_DIR / "android-icon-monochrome.png")

    # ---- 5. Splash icon (transparent, glow, safe margins) -----------------
    splash_svg = bk.splash_svg(1024, scale=0.90, prefix="splash")
    (bk.SVG_DIR / "splash-icon.svg").write_text(splash_svg, encoding="utf-8")
    splash = render_square(splash_svg, "splash", transparent=True)
    save_rgba(splash, bk.IMAGES_DIR / "splash-icon.png")

    # ---- 6. Favicon (64 tile) + multi-size .ico --------------------------
    fav_svg = bk.favicon_svg(256, scale=0.063, round_r=14.5)
    (bk.SVG_DIR / "favicon.svg").write_text(fav_svg, encoding="utf-8")
    fav_master_out = bk.PROOF_DIR / "build-favicon-256.png"
    bk.render_standalone_svg(fav_svg, fav_master_out, 256, 256, transparent=True)
    fav_master = Image.open(fav_master_out).convert("RGBA")
    if fav_master.size != (256, 256):
        raise RuntimeError(f"favicon master size {fav_master.size}")
    fav64 = bk.resize_icon(fav_master, 64)
    save_rgba(fav64, bk.IMAGES_DIR / "favicon.png")
    # multi-size ICO (16, 32, 48, 64) assembled from LANCZOS-downscaled frames
    frames = [bk.resize_icon(fav_master, s) for s in (16, 32, 48, 64)]
    ico_path = bk.PUBLIC_DIR / "favicon.ico"
    ico_path.parent.mkdir(parents=True, exist_ok=True)
    # Pillow's ICO writer takes the largest frame and `sizes`; to guarantee
    # high-quality per-size frames we build from the 64px variant and request
    # the standard 16/32/48 frames as well.
    frames[-1].save(ico_path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    # small PNG favicons for PWA / browsers that prefer them
    save_rgba(bk.resize_icon(fav_master, 32), bk.PUBLIC_ICONS_DIR / "favicon-32.png")
    save_rgba(bk.resize_icon(fav_master, 16), bk.PUBLIC_ICONS_DIR / "favicon-16.png")

    # ---- 7. PWA maskable 512 (safe zone, full-bleed opaque) ---------------
    mask_svg = bk.icon_svg(1024, scale=0.78, ring_r=310, avoid_r=300, snow_count=28, seed=57, prefix="mask")
    # render from 2048 for crispness
    mask_out = bk.PROOF_DIR / "build-maskable-2048.png"
    mask_master = mask_svg.replace('width="1024" height="1024"', 'width="2048" height="2048"', 1)
    bk.render_standalone_svg(mask_master, mask_out, 2048, 2048, transparent=False)
    m = Image.open(mask_out).convert("RGB")
    m = bk.add_grain(m, 2.0, seed=17)
    m = m.resize((1024, 1024), Image.Resampling.LANCZOS)
    m = bk.resize_icon(m, 512)
    save_rgb(m, bk.PUBLIC_ICONS_DIR / "icon-maskable-512.png")
    (bk.SVG_DIR / "pwa-maskable-512.svg").write_text(mask_svg, encoding="utf-8")

    # ---- QA ---------------------------------------------------------------
    files = [
        "icon.png", "android-icon-foreground.png", "android-icon-background.png",
        "android-icon-monochrome.png", "splash-icon.png", "favicon.png",
    ]
    q: dict = {"images": {}, "public_icons": {}, "checks": {}}
    for f in files:
        p = bk.IMAGES_DIR / f
        d = bk.describe(p)
        q["images"][f] = d
    for f in ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon-180.png", "favicon-32.png", "favicon-16.png"]:
        q["public_icons"][f] = bk.describe(bk.PUBLIC_ICONS_DIR / f)
    # ICO frames
    ico = Image.open(ico_path)
    q["favicon_ico"] = {"path": str(ico_path), "bytes": ico_path.stat().st_size, "format": ico.format, "sizes": sorted(ico.info.get("sizes", []))}

    checks = q["checks"]
    checks["icon_is_1024_rgb"] = icon_rgb.size == (1024, 1024) and icon_rgb.mode == "RGB"
    checks["foreground_core_radius_px"] = round(core_radius(fg), 1)
    checks["foreground_safe_radius_66dp_px"] = round(1024 * 33 / 108, 1)
    checks["foreground_within_safe_circle"] = core_radius(fg) <= 1024 * 33 / 108
    checks["mono_core_radius_px"] = round(core_radius(mono), 1)
    checks["mono_within_safe_circle"] = core_radius(mono) <= 1024 * 33 / 108
    mono_arr = np.asarray(mono)
    nz = mono_arr[..., 3] > 0
    checks["mono_is_pure_white_rgb"] = bool((mono_arr[..., :3][nz] == 255).all())
    checks["mono_alpha_nonzero_pct"] = round(float((mono_arr[..., 3] > 0).mean() * 100), 2)
    checks["splash_alpha_bounds"] = bk.alpha_bounds(splash)
    checks["splash_has_transparent_margin"] = bool(
        bk.alpha_bounds(splash)[0] > 8 and bk.alpha_bounds(splash)[2] < 1016
        and bk.alpha_bounds(splash)[1] > 8 and bk.alpha_bounds(splash)[3] < 1016
    )
    fg_arr = np.asarray(fg)
    checks["foreground_transparent_pct"] = round(float((fg_arr[..., 3] == 0).mean() * 100), 2)
    checks["foreground_corners_alpha_zero"] = bool(
        fg_arr[0, 0, 3] == 0 and fg_arr[0, -1, 3] == 0 and fg_arr[-1, 0, 3] == 0 and fg_arr[-1, -1, 3] == 0
    )
    checks["background_opaque"] = q["images"]["android-icon-background.png"]["mode"] == "RGB"
    checks["maskable_opaque"] = q["public_icons"]["icon-maskable-512.png"]["mode"] == "RGB"
    # maskable safe zone: measure where the cream/gold mark sits. Background,
    # snow (max R ~ 125) and orbit ring (R ~ 65) are much darker than the mark
    # (cream R=250, gold R~230); berry-red accents sit inside the mark anyway.
    marr = np.asarray(m).astype(np.int16)
    mark_mask = (marr[..., 0] > 200) & (marr[..., 1] > 140)
    ys, xs = np.where(mark_mask)
    mr = float(np.sqrt((xs - 255.5) ** 2 + (ys - 255.5) ** 2).max()) if len(xs) else 0.0
    checks["maskable_mark_max_radius_px"] = round(mr, 1)
    checks["maskable_safe_radius_40pct_px"] = round(512 * 0.40, 1)
    checks["maskable_within_safe_zone"] = mr <= 512 * 0.40
    checks["adaptive_bg_color"] = ADAPTIVE_BG_COLOR
    q["checks"] = checks
    report["icons"] = q
    report["adaptive_files"] = {
        "foregroundImage": "./assets/images/android-icon-foreground.png",
        "backgroundImage": "./assets/images/android-icon-background.png",
        "monochromeImage": "./assets/images/android-icon-monochrome.png",
        "backgroundColor": ADAPTIVE_BG_COLOR,
    }
    print(json.dumps(checks, indent=2))


# --------------------------------------------------------------------------
# OG image
# --------------------------------------------------------------------------
def build_og(report: dict) -> None:
    print("== og ==")
    import og

    out = bk.PUBLIC_DIR / "og-image.png"
    og.build(out_1200=out, out_svg=bk.SVG_DIR / "og-image.svg")
    d = bk.describe(out)
    report["og"] = d
    print(d)


# --------------------------------------------------------------------------
# Brand board
# --------------------------------------------------------------------------
def build_preview(report: dict) -> None:
    print("== brand preview ==")
    import preview

    out = preview.build()
    d = bk.describe(out)
    report["brand_preview"] = d
    print(d)


def main() -> None:
    targets = sys.argv[1:] or ["icons", "og", "preview"]
    report: dict = {}
    if REPORT_PATH.exists():
        try:
            report = json.loads(REPORT_PATH.read_text(encoding="utf-8"))
        except Exception:
            report = {}
    if "icons" in targets:
        build_icons(report)
    if "og" in targets:
        build_og(report)
    if "preview" in targets:
        build_preview(report)
    REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("report:", REPORT_PATH)


if __name__ == "__main__":
    main()
