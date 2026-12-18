"""Open Graph / social preview artwork (1200 x 630 design space)."""
from __future__ import annotations

import pathlib
import sys

from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import brandkit as bk  # noqa: E402

W, H = 1200, 630

# mark placement on the 1200x630 canvas
MARK_X, MARK_Y = 950.0, 312.0
MARK_SCALE = 0.50
RING_R = 198.0
RULE_X = 724.0

SNOW = [
    # x, y, r, opacity
    (64, 556, 2.0, 0.32), (116, 66, 1.7, 0.42), (218, 44, 2.4, 0.28),
    (418, 72, 1.5, 0.30), (636, 50, 2.2, 0.36), (704, 92, 1.7, 0.30),
    (1104, 78, 2.4, 0.44), (1154, 206, 1.7, 0.32), (1118, 476, 2.1, 0.36),
    (1168, 562, 1.7, 0.30), (1034, 590, 2.2, 0.28), (866, 56, 1.5, 0.34),
    (764, 580, 1.7, 0.28), (556, 578, 1.5, 0.24), (420, 546, 1.9, 0.24),
    (102, 424, 1.3, 0.22), (286, 600, 1.4, 0.22), (980, 606, 1.5, 0.24),
    (1190, 300, 1.2, 0.26), (742, 44, 1.3, 0.28),
]
GLINTS = [
    (1092, 118, 6.5, 0.55), (694, 58, 4.5, 0.45), (846, 596, 5.5, 0.42),
    (302, 74, 3.6, 0.38), (1174, 362, 4.0, 0.36), (36, 296, 3.2, 0.32),
    (700, 590, 3.0, 0.30),
]


def og_svg() -> str:
    ring = (
        f'<circle cx="{MARK_X}" cy="{MARK_Y}" r="{RING_R}" fill="none" stroke="{bk.GOLD}" stroke-opacity="0.30" stroke-width="1.6"/>'
        f'<circle cx="{MARK_X}" cy="{MARK_Y}" r="{RING_R + 12}" fill="none" stroke="{bk.GOLD}" stroke-opacity="0.10" stroke-width="1.1"/>'
    )
    snow = "".join(
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="{bk.CREAM if i % 5 else bk.GOLD_LIGHT}" opacity="{op}"/>'
        for i, (x, y, r, op) in enumerate(SNOW)
    )
    glints = "".join(
        f'<path d="{bk.sparkle_path(x, y, r)}" fill="{bk.GOLD_LIGHT}" opacity="{op}"/>'
        for x, y, r, op in GLINTS
    )
    # vertical hairline + tiny star at its middle
    divider = (
        f'<line x1="{RULE_X}" y1="126" x2="{RULE_X}" y2="504" stroke="url(#og-rule)" stroke-width="1.2"/>'
        f'<path d="{bk.sparkle_path(RULE_X, 315, 6.0)}" fill="{bk.GOLD}" opacity="0.9"/>'
    )
    mark = f'<g transform="translate({MARK_X} {MARK_Y}) scale({MARK_SCALE})">{bk.mark_group("og", "color")}</g>'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <defs>
        {bk.mark_defs("og")}
        <linearGradient id="og-rule" x1="0" y1="126" x2="0" y2="504" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="{bk.GOLD}" stop-opacity="0"/>
          <stop offset="0.18" stop-color="{bk.GOLD}" stop-opacity="0.46"/>
          <stop offset="0.82" stop-color="{bk.GOLD}" stop-opacity="0.46"/>
          <stop offset="1" stop-color="{bk.GOLD}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      {snow}
      {glints}
      {ring}
      {mark}
      {divider}
    </svg>'''


def og_html(scale: int = 2) -> str:
    """Full HTML document for the OG image, rendered at `scale`x."""
    s = scale
    css = bk.font_css()
    return f'''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><style>
{css}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: {W * s}px; height: {H * s}px; overflow: hidden; background: {bk.INK}; }}
.og {{
  position: relative; width: {W * s}px; height: {H * s}px; overflow: hidden;
  background:
    radial-gradient(circle at 78% 50%, #1D4D3F 0%, #143D32 22%, #0E342B 40%, #0B2A22 57%, #071B17 81%, #04120F 100%);
  color: {bk.CREAM};
  font-family: 'Jost', sans-serif;
}}
.vignette {{ position: absolute; inset: 0;
  background: radial-gradient(ellipse 78% 95% at 62% 50%, rgba(2,16,12,0) 38%, rgba(2,16,12,0.42) 100%); }}
.art {{ position: absolute; left: 0; top: 0; width: {W * s}px; height: {H * s}px; }}
.art svg {{ display: block; width: 100%; height: 100%; }}
.frame {{ position: absolute; left: {26 * s}px; top: {26 * s}px; right: {26 * s}px; bottom: {26 * s}px;
  border: {max(1, round(1.15 * s))}px solid rgba(231,183,92,0.30); border-radius: {16 * s}px; }}
.copy {{ position: absolute; left: {86 * s}px; top: {150 * s}px; width: {640 * s}px; }}
.eyebrow {{ display: flex; align-items: center; gap: {14 * s}px; height: {24 * s}px;
  font-family: 'Jost', sans-serif; font-weight: 500; font-size: {18.5 * s}px; line-height: {24 * s}px; letter-spacing: {0.315 * 18.5 * s}px;
  color: {bk.GOLD}; text-transform: uppercase; }}
.eyebrow svg {{ width: {16 * s}px; height: {16 * s}px; flex: none; }}
h1 {{ margin-top: {23 * s}px; font-family: 'Fraunces', serif; font-weight: 600; font-size: {105 * s}px; line-height: {1.04 * 105 * s}px;
  letter-spacing: {-0.017 * 105 * s}px; color: #FBF6EA; font-variation-settings: 'opsz' 144, 'wght' 600, 'SOFT' 30, 'WONK' 0;
  text-shadow: 0 {2 * s}px {22 * s}px rgba(2,12,9,0.35); white-space: nowrap; }}
.rule {{ display: flex; align-items: center; gap: {12 * s}px; margin-top: {24 * s}px; height: {16 * s}px; }}
.rule .line {{ height: {max(1, round(1.4 * s))}px; width: {66 * s}px;
  background: linear-gradient(90deg, rgba(231,183,92,0.72), rgba(231,183,92,0.18)); }}
.rule .star {{ width: {16 * s}px; height: {16 * s}px; display: block; }}
.rule .dot {{ width: {5 * s}px; height: {5 * s}px; border-radius: 50%; background: {bk.BERRY}; box-shadow: 0 0 0 {3 * s}px rgba(180,65,50,0.16); }}
p.tagline {{ margin-top: {23 * s}px; font-family: 'Jost', sans-serif; font-weight: 300; font-size: {35 * s}px; line-height: {1.3 * 35 * s}px;
  letter-spacing: {0.045 * 35 * s}px; color: #F2E8D2; white-space: nowrap; }}
p.tagline b {{ font-weight: 400; color: #FCF8EF; }}
.foot {{ position: absolute; left: {88 * s}px; bottom: {57 * s}px; display: flex; align-items: center; gap: {14 * s}px;
  font-family: 'Jost', sans-serif; font-weight: 400; font-size: {13.5 * s}px; line-height: {18 * s}px; letter-spacing: {0.26 * 13.5 * s}px;
  color: rgba(231,183,92,0.84); text-transform: uppercase; }}
.foot .bar {{ width: {26 * s}px; height: {max(1, round(1.2 * s))}px; background: rgba(231,183,92,0.55); }}
</style></head>
<body>
<div class="og">
  <div class="vignette"></div>
  <div class="art">{og_svg()}</div>
  <div class="frame"></div>
  <div class="copy">
    <div class="eyebrow">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="{bk.sparkle_path(8, 8, 7.2, 0.17)}" fill="{bk.GOLD}"/></svg>
      <span>Advent &amp; Weihnachten</span>
    </div>
    <h1>Sternenklang</h1>
    <div class="rule">
      <span class="line"></span>
      <svg class="star" viewBox="0 0 16 16" aria-hidden="true"><path d="{bk.sparkle_path(8, 8, 7.0, 0.17)}" fill="{bk.GOLD_LIGHT}"/></svg>
      <span class="dot"></span>
    </div>
    <p class="tagline">Weihnachtslieder <b>zum Mitsingen</b></p>
  </div>
  <div class="foot"><span class="bar"></span><span>Eine Sammlung deutscher Weihnachtslieder</span></div>
</div>
</body></html>'''


def build(proof: bool = True, out_1200: pathlib.Path | None = None, out_svg: pathlib.Path | None = None) -> pathlib.Path:
    tmp = bk.PROOF_DIR
    tmp.mkdir(parents=True, exist_ok=True)
    raw = tmp / "og-2400.png"
    if out_svg is not None:
        out_svg.parent.mkdir(parents=True, exist_ok=True)
        out_svg.write_text(og_svg(), encoding="utf-8")
    bk.render_html(og_html(2), raw, W * 2, H * 2, transparent=False)
    img = Image.open(raw).convert("RGB")
    img = bk.add_grain(img, sigma=1.6, seed=31)
    out = bk.resize_icon(img, W) if False else img.resize((W, H), Image.Resampling.LANCZOS)
    target = out_1200 or (tmp / "og-1200.png")
    target.parent.mkdir(parents=True, exist_ok=True)
    bk.save_png(out, target, opaque=True)
    print("wrote", target)
    return target


if __name__ == "__main__":
    build()
