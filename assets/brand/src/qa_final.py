"""Final QA: verify every runtime asset, build a visual QA sheet, write a report."""
from __future__ import annotations

import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import brandkit as bk  # noqa: E402

P = bk.PROOF_DIR


def png_sig_ok(path: pathlib.Path) -> bool:
    with open(path, "rb") as f:
        return f.read(8) == b"\x89PNG\r\n\x1a\n"


def main() -> None:
    P.mkdir(parents=True, exist_ok=True)
    files = {
        "assets/images/icon.png": (1024, 1024, "RGB"),
        "assets/images/android-icon-foreground.png": (1024, 1024, "RGBA"),
        "assets/images/android-icon-background.png": (1024, 1024, "RGB"),
        "assets/images/android-icon-monochrome.png": (1024, 1024, "RGBA"),
        "assets/images/splash-icon.png": (1024, 1024, "RGBA"),
        "assets/images/favicon.png": (64, 64, "RGBA"),
        "public/icons/icon-192.png": (192, 192, "RGB"),
        "public/icons/icon-512.png": (512, 512, "RGB"),
        "public/icons/icon-maskable-512.png": (512, 512, "RGB"),
        "public/icons/apple-touch-icon-180.png": (180, 180, "RGB"),
        "public/icons/favicon-32.png": (32, 32, "RGBA"),
        "public/icons/favicon-16.png": (16, 16, "RGBA"),
        "public/og-image.png": (1200, 630, "RGB"),
        "assets/brand/brand-preview.png": None,
    }
    lines = []
    ok = True
    for rel, exp in files.items():
        p = bk.ROOT / rel
        if not p.exists():
            lines.append(f"MISSING  {rel}")
            ok = False
            continue
        im = Image.open(p)
        sig = png_sig_ok(p)
        good = sig and im.format == "PNG"
        if exp is not None:
            good = good and im.size == exp[:2] and im.mode == exp[2]
        lines.append(
            f"{'OK ' if good else 'FAIL'} {rel}  {im.size[0]}x{im.size[1]} {im.mode} {p.stat().st_size/1024:.1f} KiB  png_sig={sig}"
        )
        ok = ok and good
    ico = bk.PUBLIC_DIR / "favicon.ico"
    ico_im = Image.open(ico)
    sizes = sorted(ico_im.info.get("sizes", []))
    lines.append(f"ICO {ico.relative_to(bk.ROOT)}  frames={sizes}  bytes={ico.stat().st_size}  format={ico_im.format}")
    # detailed alpha/radius checks
    fg = Image.open(bk.IMAGES_DIR / "android-icon-foreground.png").convert("RGBA")
    mono = Image.open(bk.IMAGES_DIR / "android-icon-monochrome.png").convert("RGBA")
    splash = Image.open(bk.IMAGES_DIR / "splash-icon.png").convert("RGBA")
    mask = Image.open(bk.PUBLIC_ICONS_DIR / "icon-maskable-512.png").convert("RGB")

    def core_radius(img: Image.Image, th: int = 200) -> float:
        a = np.asarray(img.convert("RGBA"))[..., 3]
        ys, xs = np.where(a > th)
        return float(np.sqrt((xs - 511.5) ** 2 + (ys - 511.5) ** 2).max())

    lines.append(f"foreground core radius (alpha>200): {core_radius(fg):.1f}px  / safe 66dp = {1024*33/108:.1f}px")
    lines.append(f"mono core radius (alpha>200):       {core_radius(mono):.1f}px")
    lines.append(f"splash alpha bounds: {bk.alpha_bounds(splash)}")
    marr = np.asarray(mask).astype(np.int16)
    mm = (marr[..., 0] > 200) & (marr[..., 1] > 140)
    ys, xs = np.where(mm)
    mr = float(np.sqrt((xs - 255.5) ** 2 + (ys - 255.5) ** 2).max())
    lines.append(f"maskable mark max radius: {mr:.1f}px / safe 40% = {512*0.4:.1f}px -> {'OK' if mr <= 204.8 else 'FAIL'}")
    lines.append(f"report overall: {'ALL RIGHT' if ok else 'CHECK FAILURES'}")

    report = "\n".join(lines)
    (bk.SRC / "qa-report.txt").write_text(report + "\n", encoding="utf-8")
    print(report)

    # ---- visual QA sheet -------------------------------------------------
    W, H = 2400, 1640
    sheet = Image.new("RGB", (W, H), (30, 32, 31))
    d = ImageDraw.Draw(sheet)

    def put(img: Image.Image, x: int, y: int, w: int | None = None, label: str = "", bg=None, radius: float | None = None) -> None:
        if w:
            h = round(img.height * w / img.width)
            img = img.resize((w, h), Image.Resampling.LANCZOS)
        base = Image.new("RGBA", img.size, (bg if bg else (30, 32, 31, 255)))
        if img.mode == "RGBA":
            if radius:
                m = Image.new("L", img.size, 0)
                ImageDraw.Draw(m).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius=radius, fill=255)
                a = np.minimum(np.asarray(img)[..., 3], np.asarray(m))
                tmp = img.copy()
                tmp.putalpha(Image.fromarray(a))
                base.alpha_composite(tmp)
            else:
                base.alpha_composite(img)
        else:
            base.paste(img.convert("RGBA"), (0, 0))
        sheet.paste(base.convert("RGB"), (x, y))
        if label:
            d.text((x, y + base.height + 10), label, fill=(232, 216, 184))

    icon = Image.open(bk.IMAGES_DIR / "icon.png").convert("RGB")
    put(icon, 40, 40, 520, "assets/images/icon.png — 1024 opaque (shown 520)")
    put(Image.open(bk.PUBLIC_ICONS_DIR / "icon-maskable-512.png").convert("RGB"), 600, 40, 360, "public/icons/icon-maskable-512.png — 512; ring = 80% safe circle")
    put(Image.open(bk.IMAGES_DIR / "android-icon-foreground.png"), 1000, 40, 360, "android-icon-foreground.png — transparent", bg=(58, 74, 68, 255))
    put(Image.open(bk.IMAGES_DIR / "android-icon-monochrome.png"), 1400, 40, 360, "android-icon-monochrome.png — white/alpha", bg=(38, 56, 50, 255))
    put(Image.open(bk.IMAGES_DIR / "android-icon-background.png").convert("RGB"), 1800, 40, 360, "android-icon-background.png — opaque #071B17")
    put(Image.open(bk.IMAGES_DIR / "splash-icon.png"), 40, 660, 520, "splash-icon.png — transparent on #071B17", bg=(7, 27, 23, 255))
    put(Image.open(bk.PUBLIC_ICONS_DIR / "icon-512.png").convert("RGB"), 620, 660, 300, "public/icons/icon-512.png")
    put(Image.open(bk.PUBLIC_ICONS_DIR / "icon-192.png").convert("RGB"), 960, 660, 192, "icon-192.png")
    put(Image.open(bk.PUBLIC_ICONS_DIR / "apple-touch-icon-180.png").convert("RGB"), 1200, 660, 180, "apple-touch-icon-180.png", radius=40)
    fav = Image.open(bk.IMAGES_DIR / "favicon.png").convert("RGBA")
    put(fav, 1440, 660, 128, "favicon.png (64; 2x zoom)", bg=(244, 240, 232, 255))
    put(fav.resize((64, 64), Image.Resampling.LANCZOS), 1620, 660, 64, "64 actual", bg=(40, 40, 40, 255))
    put(fav.resize((48, 48), Image.Resampling.LANCZOS), 1730, 660, 48, "48", bg=(40, 40, 40, 255))
    put(fav.resize((32, 32), Image.Resampling.LANCZOS), 1820, 660, 32, "32", bg=(40, 40, 40, 255))
    put(fav.resize((16, 16), Image.Resampling.LANCZOS), 1900, 660, 16, "16", bg=(40, 40, 40, 255))
    og = Image.open(bk.PUBLIC_DIR / "og-image.png").convert("RGB")
    put(og, 40, 1200, 760, "public/og-image.png — 1200×630 (shown 760)")
    # adaptive composite with circle mask
    fg = Image.open(bk.IMAGES_DIR / "android-icon-foreground.png").convert("RGBA")
    bg = Image.open(bk.IMAGES_DIR / "android-icon-background.png").convert("RGBA")
    comp = bg.copy()
    comp.alpha_composite(fg)
    m = Image.new("L", (1024, 1024), 0)
    ImageDraw.Draw(m).ellipse([512 - 1024 * 36 / 108, 512 - 1024 * 36 / 108, 512 + 1024 * 36 / 108, 512 + 1024 * 36 / 108], fill=255)
    circ = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    circ.paste(comp, (0, 0), m)
    put(circ, 860, 1200, 360, "adaptive composite — 72dp circle mask", bg=(36, 46, 42, 255))

    sheet.save(P / "final-qa-sheet.png")
    print("wrote", P / "final-qa-sheet.png")


if __name__ == "__main__":
    main()
