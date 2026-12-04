"""Draw the Phone-Ready Check icons (phone with a check badge) in brand colors.

Usage: python scripts/make_icons.py   (needs Pillow)
Writes icons/icon-16.png, icon-32.png, icon-48.png, icon-128.png
"""
from pathlib import Path

from PIL import Image, ImageDraw

BLUE = (47, 91, 255, 255)      # #2F5BFF
LIME = (198, 244, 50, 255)     # #C6F432
DARK = (11, 12, 15, 255)       # #0B0C0F
WHITE = (255, 255, 255, 255)

OUT = Path(__file__).resolve().parent.parent / "icons"
S = 1024  # master canvas


def master(simple: bool) -> Image.Image:
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Rounded-square tile
    d.rounded_rectangle([24, 24, S - 24, S - 24], radius=220, fill=BLUE)

    # Phone body (white) with blue screen
    px0, py0, px1, py1 = 250, 150, 610, 860
    d.rounded_rectangle([px0, py0, px1, py1], radius=80, fill=WHITE)
    inset = 46 if not simple else 62
    d.rounded_rectangle(
        [px0 + inset, py0 + inset + 50, px1 - inset, py1 - inset - 60],
        radius=26,
        fill=BLUE,
    )
    if not simple:
        # earpiece slot and home dot
        d.rounded_rectangle([385, 178, 475, 200], radius=11, fill=BLUE)
        d.ellipse([408, 785, 452, 829], fill=BLUE)

    # Lime check badge, ringed in blue so it separates from the phone
    cx, cy, r = 690, 690, 250 if not simple else 270
    ring = 40
    d.ellipse([cx - r - ring, cy - r - ring, cx + r + ring, cy + r + ring], fill=BLUE)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=LIME)
    w = 78 if not simple else 100
    pts = [(cx - 130, cy + 5), (cx - 35, cy + 100), (cx + 135, cy - 95)]
    d.line(pts, fill=DARK, width=w, joint="curve")
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=DARK)
    return im


def main() -> None:
    OUT.mkdir(exist_ok=True)
    detailed = master(simple=False)
    simple = master(simple=True)
    for size in (16, 32, 48, 128):
        src = simple if size <= 32 else detailed
        src.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png", optimize=True)
    detailed.resize((512, 512), Image.LANCZOS).save(OUT.parent / "store" / "icon-512.png", optimize=True)
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
