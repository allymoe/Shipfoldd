"""Card thumbnails: crop each desktop screenshot to its visible content.

Small components sit in the middle of a 1440x900 page, so a full-page screenshot makes an
almost empty card. This finds the content's bounding box against the page background,
pads it, fits it to the card's 16:10 frame and writes shots/card.jpg (1200x750).
Full-bleed layouts (dashboards, sites) come out as the original framing.

  python3 scripts/catalog/make_cards.py            # every product in the manifest
  python3 scripts/catalog/make_cards.py slug,slug  # just these
"""
import json, os, sys
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "seed-assets", "catalog")
W, H, RATIO = 1200, 750, 16 / 10


def bg_colour(im: Image.Image):
    w, h = im.size
    pts = [im.getpixel((x, y)) for x in (2, w // 2, w - 3) for y in (2, h - 3)] + [im.getpixel((2, h // 2)), im.getpixel((w - 3, h // 2))]
    return max(set(pts), key=pts.count)


def content_box(im: Image.Image):
    bg = Image.new("RGB", im.size, bg_colour(im))
    diff = ImageChops.difference(im, bg).convert("L").point(lambda v: 255 if v > 18 else 0)
    diff = diff.filter(ImageFilter.MaxFilter(5))  # join nearby glyphs, ignore single-pixel noise
    return diff.getbbox(), bg.getpixel((0, 0))


def make(slug: str) -> str:
    src = os.path.join(ROOT, slug, "shots", "desktop.jpg")
    im = Image.open(src).convert("RGB")
    box, bg = content_box(im)
    w, h = im.size
    if not box:
        crop = (0, 0, w, h)
    else:
        x0, y0, x1, y1 = box
        bw, bh = x1 - x0, y1 - y0
        if bw * bh > 0.55 * w * h:  # already fills the page: keep the original framing
            crop = (0, 0, w, h)
        else:
            pad = max(32, int(0.12 * max(bw, bh)))
            x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad
            cw, ch = x1 - x0, y1 - y0
            if cw / ch < RATIO:  # too tall: widen
                extra = ch * RATIO - cw; x0 -= extra / 2; x1 += extra / 2
            else:  # too wide: heighten
                extra = cw / RATIO - ch; y0 -= extra / 2; y1 += extra / 2
            min_w = 520  # never zoom further than ~2.3x, text stays crisp
            if x1 - x0 < min_w:
                grow = (min_w - (x1 - x0)) / 2; x0 -= grow; x1 += grow; y0 -= grow / RATIO; y1 += grow / RATIO
            crop = tuple(int(round(v)) for v in (x0, y0, x1, y1))
    # crop may run past the page edge: paint the background colour there
    cw, ch = crop[2] - crop[0], crop[3] - crop[1]
    canvas = Image.new("RGB", (cw, ch), bg)
    canvas.paste(im.crop((max(0, crop[0]), max(0, crop[1]), min(w, crop[2]), min(h, crop[3]))), (max(0, -crop[0]), max(0, -crop[1])))
    out = canvas.resize((W, H), Image.LANCZOS)
    dst = os.path.join(ROOT, slug, "shots", "card.jpg")
    out.save(dst, quality=82, optimize=False)
    return "zoomed" if crop != (0, 0, w, h) else "full"


if __name__ == "__main__":
    manifest = json.load(open(os.path.join(ROOT, "manifest.json")))
    want = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None
    stats = {"zoomed": 0, "full": 0}
    for p in manifest:
        if want and p["slug"] not in want:
            continue
        stats[make(p["slug"])] += 1
    print(json.dumps(stats))
