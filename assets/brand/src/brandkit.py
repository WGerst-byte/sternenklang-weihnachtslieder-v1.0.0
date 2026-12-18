"""Sternenklang brand kit - shared drawing + rendering helpers.

Everything is built from vector geometry (SVG) rendered with Microsoft Edge
headless, then finished (resize / grain / validation) with Pillow. No project
dependencies are required; the tooling here is only used to (re)generate the
static PNG deliverables.

Run `python assets/brand/src/build_brand.py` from the project root.
"""
from __future__ import annotations

import base64
import math
import pathlib
import shutil
import subprocess
import tempfile
from typing import Iterable

import numpy as np
from PIL import Image

# --------------------------------------------------------------------------
# Paths
# --------------------------------------------------------------------------
SRC = pathlib.Path(__file__).resolve().parent
BRAND_DIR = SRC.parent
ASSETS_DIR = BRAND_DIR.parent
ROOT = ASSETS_DIR.parent
IMAGES_DIR = ASSETS_DIR / "images"
PUBLIC_DIR = ROOT / "public"
PUBLIC_ICONS_DIR = PUBLIC_DIR / "icons"
FONTS_DIR = SRC / "fonts"
SVG_DIR = SRC / "svg"
PROOF_DIR = SRC / "proof"

EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

# --------------------------------------------------------------------------
# Palette
# --------------------------------------------------------------------------
INK = "#071B17"          # evergreen 900 - primary field
PINE = "#0B2A22"         # evergreen 800
PINE_MID = "#123A30"     # evergreen 700 (gradient lift)
PINE_LIGHT = "#1B4C3E"   # evergreen 600 (rare highlight)
CREAM = "#FAF4E6"
CREAM_WARM = "#F3E8D0"
GOLD = "#E7B75C"
GOLD_LIGHT = "#F8DDA2"
GOLD_PALE = "#FFF1CD"
GOLD_DEEP = "#C4903F"
BERRY = "#B44132"
BERRY_LIGHT = "#D25B48"

# --------------------------------------------------------------------------
# Small helpers
# --------------------------------------------------------------------------


def _f(v: float) -> str:
    """Compact float formatting for SVG attributes."""
    return f"{v:.2f}".rstrip("0").rstrip(".") or "0"


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def rgb_to_hex(rgb: Iterable[float]) -> str:
    r, g, b = (max(0, min(255, int(round(c)))) for c in rgb)
    return f"#{r:02X}{g:02X}{b:02X}"


def mix_hex(a: str, b: str, t: float) -> str:
    """Linear mix between two hex colours, t=0 -> a, t=1 -> b."""
    ra, ga, ba = hex_to_rgb(a)
    rb, gb, bb = hex_to_rgb(b)
    return rgb_to_hex((ra + (rb - ra) * t, ga + (gb - ga) * t, ba + (bb - ba) * t))


# --------------------------------------------------------------------------
# Signature mark geometry (local coordinates, visual centre at 0,0)
#   - eight-point faceted Christmas star (top point at y = -401)
#   - three-tier stylised fir silhouette in warm cream (base at y = +403)
#   - slim trunk, tiny berry ornaments, four-point glints
# --------------------------------------------------------------------------
STAR_CY = -270.0
STAR_TIPS = [  # (angle in degrees, tip radius) - screen coords, 0 deg = right
    (-90, 147.0),
    (-45, 75.0),
    (0, 106.0),
    (45, 75.0),
    (90, 126.0),
    (135, 75.0),
    (180, 106.0),
    (225, 75.0),
]
STAR_VALLEY_R = 31.0
STAR_HALF_STEP = 22.5

TIERS = [
    # apex y, tip y, half-width, belly y (bottom centre)
    (-130.0, 4.0, 88.0, 62.0),
    (-54.0, 106.0, 134.0, 166.0),
    (36.0, 218.0, 180.0, 282.0),
    (136.0, 334.0, 226.0, 398.0),
]

# Tiny berry accents (local x, y, radius) - a sparse, zig-zag constellation.
BERRIES = [
    (-42.0, 22.0, 9.5),
    (56.0, 120.0, 8.5),
    (-66.0, 250.0, 9.5),
    (84.0, 346.0, 9.0),
]

# Trunk span (local y) and half-widths
TRUNK_TOP = 356.0
TRUNK_BOTTOM = 446.0

# Four-point glints around the star: (x, y, radius, colour role, opacity)
SPARKLES = [
    (166.0, -378.0, 21.0, "gold", 0.95),
    (-188.0, -328.0, 13.0, "cream", 0.85),
    (200.0, -238.0, 11.5, "berry", 1.0),
    (-158.0, -178.0, 8.0, "gold", 0.8),
]


def sparkle_path(cx: float, cy: float, r: float, waist: float = 0.16) -> str:
    """Slender four-point glint with concave sides (compass-sparkle)."""
    w = r * waist
    return (
        f"M {_f(cx)} {_f(cy - r)} "
        f"Q {_f(cx + w)} {_f(cy - w)} {_f(cx + r)} {_f(cy)} "
        f"Q {_f(cx + w)} {_f(cy + w)} {_f(cx)} {_f(cy + r)} "
        f"Q {_f(cx - w)} {_f(cy + w)} {_f(cx - r)} {_f(cy)} "
        f"Q {_f(cx - w)} {_f(cy - w)} {_f(cx)} {_f(cy - r)} Z"
    )


def star_points() -> list[tuple[float, float]]:
    """16 outline vertices (tip, valley, tip, ...), clockwise from top tip."""
    pts: list[tuple[float, float]] = []
    for ang, rad in STAR_TIPS:
        pts.append(_polar(0, STAR_CY, ang, rad))
        pts.append(_polar(0, STAR_CY, ang + STAR_HALF_STEP, STAR_VALLEY_R))
    return pts


def _polar(cx: float, cy: float, deg: float, r: float) -> tuple[float, float]:
    a = math.radians(deg)
    return (cx + r * math.cos(a), cy + r * math.sin(a))


def star_outline_path() -> str:
    pts = star_points()
    return "M " + " L ".join(f"{_f(x)} {_f(y)}" for x, y in pts) + " Z"


def star_facets() -> list[tuple[str, str, float]]:
    """Return (path, fill, opacity) for the 16 facets of the faceted star.

    The facets are lit as champagne-foil: light falls from the upper-left, so
    top / left facets glow pale gold while bottom / right facets sink to deep
    honey. Facet brightness is the dot product of its centroid direction with
    the light vector.
    """
    out: list[tuple[str, str, float]] = []
    cx, cy = 0.0, STAR_CY
    for ang, rad in STAR_TIPS:
        tip = _polar(cx, cy, ang, rad)
        v_prev = _polar(cx, cy, ang - STAR_HALF_STEP, STAR_VALLEY_R)
        v_next = _polar(cx, cy, ang + STAR_HALF_STEP, STAR_VALLEY_R)
        for valley, a0, a1 in ((v_prev, ang - STAR_HALF_STEP, ang), (v_next, ang, ang + STAR_HALF_STEP)):
            mid = math.radians((a0 + a1) / 2.0)
            t = -0.42 * math.cos(mid) - 0.91 * math.sin(mid)  # -1..1, light from upper-left
            # piecewise colour ramp: deep honey -> champagne -> pale highlight
            if t <= 0:
                col = mix_hex("#B7813A", GOLD, (t + 1.0))  # t=-1 -> deep, t=0 -> gold
            elif t <= 0.62:
                col = mix_hex(GOLD, "#F9DFA6", t / 0.62)
            else:
                col = mix_hex("#F9DFA6", "#FFF4D8", (t - 0.62) / 0.38)
            d = (
                f"M {_f(cx)} {_f(cy)} L {_f(valley[0])} {_f(valley[1])} "
                f"L {_f(tip[0])} {_f(tip[1])} Z"
            )
            out.append((d, col, 1.0))
    return out


def blade_path(cx: float, ay: float, ty: float, W: float, by: float) -> str:
    """A single elegant fir tier: pointed upturned tips, softly hanging belly."""
    dy1 = ty - ay
    dy2 = by - ty
    return " ".join(
        [
            f"M {_f(cx)} {_f(ay)}",
            f"C {_f(cx + 0.16 * W)} {_f(ay + 0.26 * dy1)}, {_f(cx + 0.58 * W)} {_f(ay + 0.82 * dy1)}, {_f(cx + W)} {_f(ty)}",
            f"C {_f(cx + 0.62 * W)} {_f(ty + 0.60 * dy2)}, {_f(cx + 0.32 * W)} {_f(by + 0.02 * dy2)}, {_f(cx)} {_f(by)}",
            f"C {_f(cx - 0.32 * W)} {_f(by + 0.02 * dy2)}, {_f(cx - 0.62 * W)} {_f(ty + 0.60 * dy2)}, {_f(cx - W)} {_f(ty)}",
            f"C {_f(cx - 0.58 * W)} {_f(ay + 0.82 * dy1)}, {_f(cx - 0.16 * W)} {_f(ay + 0.26 * dy1)}, {_f(cx)} {_f(ay)}",
            "Z",
        ]
    )


def trunk_path() -> str:
    top = TRUNK_TOP
    bot = TRUNK_BOTTOM
    mid = bot - 12.0
    return (
        f"M -12 {_f(top)} L 12 {_f(top)} L 17.5 {_f(mid - 1)} Q 18 {_f(bot)} 5 {_f(bot)} L -5 {_f(bot)} "
        f"Q -18 {_f(bot)} -17.5 {_f(mid - 1)} Z"
    )


def mark_defs(prefix: str = "mk") -> str:
    """Gradients + filters shared by the full-colour mark."""
    tree_top = TIERS[0][0] - 10
    tree_bot = TRUNK_BOTTOM + 14
    return f"""
    <linearGradient id="{prefix}-tree" x1="0" y1="{_f(tree_top)}" x2="0" y2="{_f(tree_bot)}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFFBF0"/>
      <stop offset="0.42" stop-color="#FBF2DE"/>
      <stop offset="0.78" stop-color="#F1E1BE"/>
      <stop offset="1" stop-color="#E8D2A6"/>
    </linearGradient>
    <linearGradient id="{prefix}-trunk" x1="0" y1="{_f(TRUNK_TOP)}" x2="0" y2="{_f(TRUNK_BOTTOM)}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#D9B678"/>
      <stop offset="1" stop-color="#B88C4A"/>
    </linearGradient>
    <radialGradient id="{prefix}-halo" cx="0" cy="{_f(STAR_CY)}" r="270" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#F5CD82" stop-opacity="0.32"/>
      <stop offset="0.42" stop-color="#E7B75C" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#E7B75C" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="{prefix}-star-overlay" cx="0" cy="{_f(STAR_CY)}" r="168" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFF9E8" stop-opacity="0.52"/>
      <stop offset="0.5" stop-color="#FFF1CE" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#FFF1CE" stop-opacity="0"/>
    </radialGradient>
    <filter id="{prefix}-star-glow" x="-90%" y="-90%" width="280%" height="280%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <filter id="{prefix}-star-glow-tight" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="8"/>
    </filter>
    <filter id="{prefix}-tier-shadow" x="-30%" y="-60%" width="160%" height="240%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="9"/>
    </filter>
    <filter id="{prefix}-sparkle-glow" x="-150%" y="-150%" width="400%" height="400%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="5"/>
    </filter>
    """


def mark_extents() -> tuple[float, float]:
    """Top and bottom of the opaque mark in local coordinates."""
    return STAR_CY - STAR_TIPS[0][1], TRUNK_BOTTOM


def mark_translate_y() -> float:
    """Y translation that optically centres the mark on a 1024 canvas."""
    top, bottom = mark_extents()
    return 512.0 - (top + bottom) / 2.0


def _sparkle_svg(prefix: str, colour_mode: str = "color") -> str:
    """Four-point glints around the star; colour role resolved per mode."""
    out: list[str] = []
    for x, y, r, role, op in SPARKLES:
        if colour_mode == "mono":
            fill = "#FFFFFF"
            opacity = op * 0.9
        else:
            fill = {"gold": "#F8DFA8", "cream": "#FAF4E6", "berry": BERRY_LIGHT}[role]
            opacity = op
        out.append(
            f'<g opacity="{_f(opacity)}"><path d="{sparkle_path(x, y, r * 1.9)}" fill="{fill}" '
            f'opacity="0.20" filter="url(#{prefix}-sparkle-glow)"/>'
            f'<path d="{sparkle_path(x, y, r)}" fill="{fill}"/></g>'
        )
    return "".join(out)


def mark_group(prefix: str = "mk", mode: str = "color", glow: bool = True, sparkles: bool = True) -> str:
    """The signature mark in local coordinates (visual centre at 0,0).

    mode: "color" -> cream fir + faceted champagne star + berry accents
          "mono"  -> pure white, alpha-only (Android themed icon)
    """
    parts: list[str] = []
    if mode == "mono":
        # ---- monochrome: flat white silhouette, no glow / grain -----------
        parts.append(f'<path d="{trunk_path()}" fill="#FFFFFF"/>')
        for ay, ty, W, by in TIERS:
            parts.append(f'<path d="{blade_path(0, ay, ty, W, by)}" fill="#FFFFFF"/>')
        parts.append(f'<path d="{star_outline_path()}" fill="#FFFFFF"/>')
        if sparkles:
            for x, y, r, role, op in SPARKLES[:2]:
                parts.append(f'<path d="{sparkle_path(x, y, r)}" fill="#FFFFFF" opacity="{_f(op)}"/>')
        return f'<g id="{prefix}-mark">' + "".join(parts) + "</g>"

    # ---- colour ------------------------------------------------------------
    if glow:
        parts.append(f'<circle cx="0" cy="{_f(STAR_CY)}" r="270" fill="url(#{prefix}-halo)"/>')
    if sparkles:
        parts.append(_sparkle_svg(prefix, "color"))

    # soft glow behind the star: blurred star silhouette in bright gold
    if glow:
        parts.append(
            f'<g filter="url(#{prefix}-star-glow)" opacity="0.72">'
            f'<path d="{star_outline_path()}" fill="#F8D182"/></g>'
        )
        parts.append(
            f'<g filter="url(#{prefix}-star-glow-tight)" opacity="0.55">'
            f'<path d="{star_outline_path()}" fill="#FCE3AC"/></g>'
        )

    # trunk
    parts.append(f'<path d="{trunk_path()}" fill="url(#{prefix}-trunk)"/>')

    # tiers bottom -> top, each upper tier casting a soft shadow on the one below
    tiers = list(enumerate(TIERS))
    for idx, (ay, ty, W, by) in reversed(tiers):
        if idx < len(TIERS) - 1:
            parts.append(
                f'<g transform="translate(0 13)" filter="url(#{prefix}-tier-shadow)" opacity="0.55">'
                f'<path d="{blade_path(0, ay, ty, W, by)}" fill="#04110E"/></g>'
            )
        parts.append(f'<path d="{blade_path(0, ay, ty, W, by)}" fill="url(#{prefix}-tree)"/>')

    # subtle warm rim-light line on the upper-right shoulder of each tier
    for ay, ty, W, by in TIERS:
        parts.append(
            f'<path d="{blade_path(0, ay, ty, W, by)}" fill="none" stroke="#FFF6DC" '
            f'stroke-opacity="0.0" stroke-width="1.5"/>'
        )

    # berry accents
    for bx, by_, br in BERRIES:
        parts.append(f'<circle cx="{_f(bx)}" cy="{_f(by_)}" r="{_f(br)}" fill="{BERRY}"/>')
        parts.append(
            f'<circle cx="{_f(bx - br * 0.28)}" cy="{_f(by_ - br * 0.30)}" r="{_f(br * 0.30)}" '
            f'fill="#E27A62" opacity="0.9"/>'
        )

    # faceted eight-point star
    facets = star_facets()
    parts.append('<g id="' + prefix + '-star">')
    for d, col, _op in facets:
        parts.append(f'<path d="{d}" fill="{col}" stroke="{col}" stroke-width="0.35" stroke-linejoin="round"/>')
    # luminous centre overlay, clipped to the star
    clip_id = f"{prefix}-star-clip"
    parts.append(
        f'<clipPath id="{clip_id}"><path d="{star_outline_path()}"/></clipPath>'
        f'<circle cx="0" cy="{_f(STAR_CY)}" r="168" fill="url(#{prefix}-star-overlay)" clip-path="url(#{clip_id})"/>'
    )
    # crisp central glint (a tiny four-point star catching the light)
    parts.append(f'<path d="{sparkle_path(0, STAR_CY, 26, 0.13)}" fill="#FFF9EA" opacity="0.92"/>')
    parts.append("</g>")

    return f'<g id="{prefix}-mark">' + "".join(parts) + "</g>"


# --------------------------------------------------------------------------
# Background layers (1024 design space)
# --------------------------------------------------------------------------


def _seeded_points(seed: int, count: int, avoid: tuple[float, float, float], rng_range=(620, 760)) -> list[tuple[float, float]]:
    """Deterministic snow positions in a 1024 box, kept outside `avoid`."""
    rng = np.random.default_rng(seed)
    pts: list[tuple[float, float]] = []
    tries = 0
    while len(pts) < count and tries < 5000:
        tries += 1
        a = rng.uniform(0, math.tau)
        rad = math.sqrt(rng.uniform(0.0, 1.0)) * 520
        x = 512 + rad * math.cos(a)
        y = 512 + rad * math.sin(a)
        if not (40 <= x <= 984 and 40 <= y <= 984):
            continue
        ax, ay, ar = avoid
        if (x - ax) ** 2 + (y - ay) ** 2 < ar * ar:
            continue
        if any((x - px) ** 2 + (y - py) ** 2 < 46 ** 2 for px, py in pts):
            continue
        pts.append((x, y))
    return pts


def snow_layer(prefix: str, seed: int, count: int, avoid_r: float, ring_r: float | None = None) -> str:
    """Sparse snow / star-dust field. `ring_r` draws a fine champagne orbit."""
    rng = np.random.default_rng(seed + 7)
    out: list[str] = []
    if ring_r:
        out.append(
            f'<circle cx="512" cy="512" r="{_f(ring_r)}" fill="none" stroke="{GOLD}" stroke-opacity="0.22" stroke-width="1.8"/>'
            f'<circle cx="512" cy="512" r="{_f(ring_r + 14)}" fill="none" stroke="{GOLD}" stroke-opacity="0.08" stroke-width="1.2"/>'
        )
    # tiny four-point star-dust (a few, subtle)
    glints = [(126, 170, 9, 0.55), (898, 142, 12, 0.5), (886, 880, 8, 0.42), (140, 878, 11, 0.4), (804, 300, 6, 0.35)]
    for gx, gy, gr, go in glints:
        if (gx - 512) ** 2 + (gy - 512) ** 2 > (avoid_r + 150) ** 2:
            out.append(f'<path d="{sparkle_path(gx, gy, gr)}" fill="{GOLD_LIGHT}" opacity="{_f(go)}"/>')
    pts = _seeded_points(seed, count, (512, 512, avoid_r))
    for i, (x, y) in enumerate(pts):
        r = float(rng.uniform(1.2, 3.6))
        op = float(rng.uniform(0.12, 0.46))
        col = CREAM if rng.random() > 0.25 else GOLD_LIGHT
        out.append(f'<circle cx="{_f(x)}" cy="{_f(y)}" r="{_f(r)}" fill="{col}" opacity="{_f(op)}"/>')
    return "".join(out)


def bg_defs(prefix: str = "bg") -> str:
    return f"""
    <radialGradient id="{prefix}-field" cx="512" cy="486" r="690" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#184639"/>
      <stop offset="0.34" stop-color="#0F352C"/>
      <stop offset="0.64" stop-color="#0B2A22"/>
      <stop offset="0.86" stop-color="#071B17"/>
      <stop offset="1" stop-color="#051310"/>
    </radialGradient>
    <radialGradient id="{prefix}-vignette" cx="512" cy="480" r="760" gradientUnits="userSpaceOnUse">
      <stop offset="0.55" stop-color="#02100C" stop-opacity="0"/>
      <stop offset="1" stop-color="#02100C" stop-opacity="0.55"/>
    </radialGradient>
    """


def background_layer(prefix: str = "bg", ring_r: float | None = 388, seed: int = 23, count: int = 24, avoid_r: float = 345) -> str:
    """Deep evergreen field with a soft centre lift, orbit rings and snow."""
    return (
        f'<rect width="1024" height="1024" fill="url(#{prefix}-field)"/>'
        f'<rect width="1024" height="1024" fill="url(#{prefix}-vignette)"/>'
        + snow_layer(prefix, seed, count, avoid_r, ring_r)
    )


# --------------------------------------------------------------------------
# Rendering helpers (Edge headless) + Pillow finishing
# --------------------------------------------------------------------------

FONT_CSS = """
@font-face { font-family: 'Fraunces'; font-style: normal; font-weight: 100 900;
  src: url(data:font/woff2;base64,__FRAUNCES__) format('woff2'); }
@font-face { font-family: 'Jost'; font-style: normal; font-weight: 100 900;
  src: url(data:font/woff2;base64,__JOST__) format('woff2'); }
"""


def font_css() -> str:
    """Embed the two brand artwork typefaces (Latin subsets, OFL) as data URIs.

    These woff2 files are used only while rendering the brand board and OG
    image; they are not runtime dependencies of the app.
    """

    def b64(name: str) -> str:
        return base64.b64encode((FONTS_DIR / name).read_bytes()).decode("ascii")

    return FONT_CSS.replace("__FRAUNCES__", b64("fraunces-latin.woff2")).replace(
        "__JOST__", b64("jost-latin.woff2")
    )


def find_edge() -> str:
    for p in EDGE_CANDIDATES:
        if pathlib.Path(p).exists():
            return p
    raise RuntimeError("Microsoft Edge was not found; cannot render SVG/HTML to PNG.")


def render_html(html: str, out_png: pathlib.Path, width: int, height: int, transparent: bool = False) -> None:
    """Screenshot an HTML document with Edge headless at exact pixel size."""
    out_png = pathlib.Path(out_png)
    out_png.parent.mkdir(parents=True, exist_ok=True)
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="sk-render-"))
    try:
        page = tmp / "page.html"
        page.write_text(html, encoding="utf-8")
        profile = tmp / "profile"
        cmd = [
            find_edge(),
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-extensions",
            "--allow-file-access-from-files",
            f"--user-data-dir={profile}",
            f"--window-size={width},{height}",
            f"--screenshot={out_png}",
            f"--default-background-color={'00000000' if transparent else '071B17'}",
            "--virtual-time-budget=6000",
            page.as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if not out_png.exists():
            raise RuntimeError(f"Edge did not produce {out_png}: {res.stderr[-800:]}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def wrap_svg(svg: str, width: int, height: int, transparent: bool = True, css: str = "") -> str:
    bg = "transparent" if transparent else INK
    return (
        "<!doctype html><html><head><meta charset='utf-8'><style>"
        + css
        + "html,body{margin:0;padding:0;width:"
        + str(width)
        + "px;height:"
        + str(height)
        + "px;overflow:hidden;background:"
        + bg
        + ";}svg{display:block;width:"
        + str(width)
        + "px;height:"
        + str(height)
        + "px;}</style></head><body>"
        + svg
        + "</body></html>"
    )


def render_standalone_svg(svg: str, out_png: pathlib.Path, width: int, height: int, transparent: bool = True, out_svg: pathlib.Path | None = None) -> None:
    if out_svg is not None:
        out_svg.parent.mkdir(parents=True, exist_ok=True)
        out_svg.write_text(svg, encoding="utf-8")
    render_html(wrap_svg(svg, width, height, transparent=transparent), out_png, width, height, transparent=transparent)


def open_rgba(path: pathlib.Path) -> Image.Image:
    img = Image.open(path)
    return img.convert("RGBA")


def save_png(img: Image.Image, path: pathlib.Path, opaque: bool | None = None) -> None:
    """Save PNG; optionally force opaque (drop alpha) or verify transparency."""
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    out = img
    if opaque is True:
        if out.mode == "RGBA":
            bg = Image.new("RGBA", out.size, INK)
            bg.alpha_composite(out)
            out = bg.convert("RGB")
        elif out.mode != "RGB":
            out = out.convert("RGB")
    elif opaque is False:
        if out.mode != "RGBA":
            out = out.convert("RGBA")
    out.save(path, "PNG", optimize=True)


def resize_icon(img: Image.Image, size: int, sharpen: float = 0.0) -> Image.Image:
    """High-quality LANCZOS downscale; optional gentle unsharp mask."""
    out = img.resize((size, size), Image.Resampling.LANCZOS)
    if sharpen > 0:
        from PIL import ImageFilter

        out = out.filter(ImageFilter.UnsharpMask(radius=0.62, percent=int(sharpen * 100), threshold=1))
    return out


def add_grain(img: Image.Image, sigma: float = 2.2, seed: int = 11) -> Image.Image:
    """Fine film grain / dithering on opaque RGB art (alpha untouched)."""
    has_alpha = img.mode == "RGBA"
    arr = np.asarray(img).astype(np.float32)
    rng = np.random.default_rng(seed)
    h, w = arr.shape[:2]
    noise = rng.normal(0.0, sigma, (h, w, 1)).astype(np.float32)
    # very slight chroma component so grain feels organic rather than digital
    chroma = rng.normal(0.0, sigma * 0.28, (h, w, 3)).astype(np.float32)
    arr[..., :3] = np.clip(arr[..., :3] + noise + chroma, 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), img.mode)
    return out if has_alpha else out.convert("RGB")


def crop_preview(img: Image.Image, box: tuple[int, int, int, int], out: pathlib.Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    img.crop(box).save(out, "PNG")


# --------------------------------------------------------------------------
# SVG documents for the raster deliverables
# --------------------------------------------------------------------------


def icon_svg(size: int = 1024, scale: float = 1.0, ring_r: float | None = 380, seed: int = 23, avoid_r: float = 345, snow_count: int = 24, prefix: str = "icon") -> str:
    """Full app icon artboard: evergreen field + full-colour mark."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">'
        f"<defs>{bg_defs(prefix)}{mark_defs(prefix)}</defs>"
        + background_layer(prefix, ring_r, seed, snow_count, avoid_r)
        + f'<g transform="translate(512 {_f(mark_translate_y())}) scale({_f(scale)})">{mark_group(prefix, "color")}</g>'
        + "</svg>"
    )


def background_svg(size: int = 1024, ring_r: float = 270, seed: int = 41, avoid_r: float = 250, snow_count: int = 20, prefix: str = "adbg") -> str:
    """Android adaptive background layer: radial evergreen + orbit ring + snow."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">'
        f"<defs>{bg_defs(prefix)}</defs>"
        + background_layer(prefix, ring_r, seed, snow_count, avoid_r)
        + "</svg>"
    )


def foreground_svg(size: int = 1024, scale: float = 0.68, prefix: str = "adfg") -> str:
    """Android adaptive foreground: transparent, mark inside the 66dp safe circle."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">'
        f"<defs>{mark_defs(prefix)}</defs>"
        f'<g transform="translate(512 {_f(mark_translate_y())}) scale({_f(scale)})">{mark_group(prefix, "color")}</g>'
        "</svg>"
    )


def mono_svg(size: int = 1024, scale: float = 0.68, prefix: str = "admono") -> str:
    """Android themed (monochrome) icon layer: white, alpha only, safe-zone aware."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">'
        f'<g transform="translate(512 {_f(mark_translate_y())}) scale({_f(scale)})">{mark_group(prefix, "mono")}</g>'
        "</svg>"
    )


def splash_svg(size: int = 1024, scale: float = 0.90, prefix: str = "splash") -> str:
    """Transparent splash artwork: luminous mark for a dark splash background."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">'
        f"<defs>{mark_defs(prefix)}</defs>"
        f'<g transform="translate(512 {_f(mark_translate_y())}) scale({_f(scale)})">{mark_group(prefix, "color")}</g>'
        "</svg>"
    )


def favicon_svg(size: int = 256, scale: float = 0.063, round_r: float = 14.5) -> str:
    """Dedicated small-size tile: simplified snow, no grain, rounded evergreen square.

    Design space is 64px; the signature mark is drawn slightly larger than the
    app icon so the star + fir stay legible at 16-32px in a browser tab.
    """
    p = "fav"
    top, bottom = mark_extents()
    ty = 32.0 - ((top + bottom) / 2.0) * scale  # centre the mark in the tile
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 64 64">
  <defs>
    <radialGradient id="{p}-field" cx="32" cy="26" r="46" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#1C4B3D"/><stop offset="0.48" stop-color="#0F332A"/><stop offset="0.8" stop-color="#0A251F"/><stop offset="1" stop-color="#071B17"/>
    </radialGradient>
    <clipPath id="{p}-tile"><rect width="64" height="64" rx="{_f(round_r)}"/></clipPath>
    {mark_defs(p)}
  </defs>
  <g clip-path="url(#{p}-tile)">
    <rect width="64" height="64" fill="url(#{p}-field)"/>
    <circle cx="32" cy="32" r="22.5" fill="none" stroke="{GOLD}" stroke-opacity="0.24" stroke-width="0.55"/>
    <g fill="{CREAM}">
      <circle cx="12.5" cy="17" r="0.55" opacity="0.5"/><circle cx="52.5" cy="12.5" r="0.45" opacity="0.5"/>
      <circle cx="54" cy="48" r="0.55" opacity="0.42"/><circle cx="10" cy="45" r="0.6" opacity="0.38"/>
      <circle cx="48" cy="56" r="0.4" opacity="0.32"/>
    </g>
    <g transform="translate(32 {_f(ty)}) scale({_f(scale)})">
      {mark_group(p, "color")}
    </g>
  </g>
</svg>'''


# --------------------------------------------------------------------------
# QA helpers
# --------------------------------------------------------------------------


def alpha_bounds(img: Image.Image, threshold: int = 8) -> tuple[int, int, int, int] | None:
    a = np.asarray(img.convert("RGBA"))[..., 3]
    mask = a > threshold
    if not mask.any():
        return None
    ys, xs = np.where(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def max_radius_from_centre(img: Image.Image, threshold: int = 8) -> float:
    a = np.asarray(img.convert("RGBA"))[..., 3]
    h, w = a.shape
    ys, xs = np.where(a > threshold)
    if len(xs) == 0:
        return 0.0
    dx = xs - (w - 1) / 2.0
    dy = ys - (h - 1) / 2.0
    return float(np.sqrt(dx * dx + dy * dy).max())


def describe(path: pathlib.Path) -> dict:
    with Image.open(path) as im:
        info = {
            "path": str(path),
            "format": im.format,
            "size": im.size,
            "mode": im.mode,
            "bytes": path.stat().st_size,
        }
        if im.mode in ("RGBA", "LA"):
            a = np.asarray(im.convert("RGBA"))[..., 3]
            info["alpha_min"] = int(a.min())
            info["alpha_max"] = int(a.max())
            info["transparent_pct"] = float((a == 0).mean() * 100.0)
    return info
