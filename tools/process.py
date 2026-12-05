"""Turn a licensed original into web images by running its recipe.

Usage: python tools/process.py <id> [<id> ...] | --all   [--root DIR]
"""
import argparse, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

Image.MAX_IMAGE_PIXELS = 400_000_000
TINTS = {  # shadow, mid, light
    "silver": ((8, 8, 9), (122, 120, 116), (236, 233, 224)),
    "sepia": ((18, 12, 8), (138, 104, 72), (240, 225, 194)),
    "bronze": ((20, 12, 6), (140, 92, 52), (236, 204, 150)),
    "gold": ((24, 15, 4), (168, 126, 52), (250, 226, 156)),
}


def source(root, ident):
    hits = sorted((root / "art/source").glob(ident + ".*"))
    if not hits:
        sys.exit(f"{ident}: no file in art/source (run tools/fetch.py)")
    return Image.open(hits[0]).convert("RGBA")


def with_alpha(im, mask):
    a = np.asarray(im.getchannel("A"), np.float32) * np.asarray(mask, np.float32) / 255
    out = im.copy()
    out.putalpha(Image.fromarray(a.astype(np.uint8)))
    return out


def crop(im, root, box):
    w, h = im.size
    return im.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)))


def resize(im, root, width):
    if im.width <= width:
        return im
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def cover(im, root, leaf, x, y, scale, rotate=0, flip=False, tone=None):
    """Bake a covering leaf into the pixels. x, y: centre; scale: leaf width, all as fractions."""
    patch = source(root, leaf) if isinstance(leaf, str) else leaf
    recipe = root / "art/recipes" / f"{leaf}.json"
    if recipe.exists():  # the leaf's own preparation, minus its export
        for op in json.loads(recipe.read_text()):
            if op["op"] != "export":
                patch = apply(patch, root, op)
    if tone:
        patch = OPS["tone"](patch, root, preset=tone) if isinstance(tone, str) else OPS["tone"](patch, root, **tone)
    if flip:
        patch = ImageOps.mirror(patch)
    width = max(1, round(im.width * scale))
    patch = patch.resize((width, round(patch.height * width / patch.width)), Image.LANCZOS)
    patch = patch.rotate(rotate, expand=True, resample=Image.BICUBIC)
    out = im.copy()
    out.alpha_composite(patch, (round(x * im.width - patch.width / 2), round(y * im.height - patch.height / 2)))
    return out


def cutout(im, root, model="isnet-general-use", erode=0, feather=1.0):
    from rembg import new_session, remove
    mask = remove(im.convert("RGB"), session=new_session(model), only_mask=True, post_process_mask=False)
    if erode:
        mask = mask.filter(ImageFilter.MinFilter(erode * 2 + 1))
    return with_alpha(im, mask.filter(ImageFilter.GaussianBlur(feather)))


def mask(im, root, shape, box=None, points=None, feather=0.0, invert=False):
    w, h = im.size
    m = Image.new("L", im.size, 0)
    draw = ImageDraw.Draw(m)
    if shape == "ellipse":
        draw.ellipse((box[0] * w, box[1] * h, box[2] * w, box[3] * h), fill=255)
    else:
        draw.polygon([(px * w, py * h) for px, py in points], fill=255)
    if invert:
        m = ImageOps.invert(m)
    if feather:
        m = m.filter(ImageFilter.GaussianBlur(feather * w))
    return with_alpha(im, m)


def fade(im, root, left=0, right=0, top=0, bottom=0):
    w, h = im.size
    def ramp(n, start, end):
        t = (np.arange(n) + 0.5) / n
        r = np.ones(n)
        if start:
            r *= np.clip(t / start, 0, 1)
        if end:
            r *= np.clip((1 - t) / end, 0, 1)
        return r * r * (3 - 2 * r)
    m = np.outer(ramp(h, top, bottom), ramp(w, left, right)) * 255
    return with_alpha(im, Image.fromarray(m.astype(np.uint8)))


def plug(im, root, points):
    """Fill see-through gaps inside a polygon with the covering's own middle colour."""
    arr = np.asarray(im, np.uint8).copy()
    solid = arr[..., 3] >= 250
    area = Image.new("L", im.size, 0)
    ImageDraw.Draw(area).polygon([(x * im.width, y * im.height) for x, y in points], fill=255)
    gaps = (np.asarray(area) > 0) & ~solid
    arr[gaps, :3] = np.median(arr[solid][:, :3], axis=0)
    arr[gaps, 3] = 255
    return Image.fromarray(arr)


def lumakey(im, root, low=0.55, high=0.85, keep="dark"):
    """Alpha from brightness: lifts ink off paper (keep dark) or light off black (keep light)."""
    g = np.asarray(im.convert("L"), np.float32) / 255
    a = np.clip((g - low) / max(high - low, 1e-3), 0, 1)
    if keep == "dark":
        a = 1 - a
    return with_alpha(im, Image.fromarray((a * 255).astype(np.uint8)))


def tone(im, root, preset, black=0.0, white=1.0, gamma=1.0, saturation=1.0):
    rgb = np.asarray(im.convert("RGB"), np.float32) / 255
    rgb = np.clip((rgb - black) / max(white - black, 1e-3), 0, 1) ** gamma
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    if preset == "color":
        out = np.clip(luma[..., None] + (rgb - luma[..., None]) * saturation, 0, 1) * 255
    else:
        stops = np.array(TINTS[preset], np.float32)
        out = np.stack([np.interp(luma, [0, 0.5, 1], stops[:, c]) for c in range(3)], axis=-1)
    res = Image.fromarray(out.astype(np.uint8)).convert("RGBA")
    res.putalpha(im.getchannel("A"))
    return res


def grain(im, root, amount=0.04, seed=7):
    arr = np.asarray(im, np.float32).copy()
    noise = np.random.default_rng(seed).normal(0, amount * 255, arr.shape[:2])
    arr[..., :3] = np.clip(arr[..., :3] + noise[..., None], 0, 255)
    return Image.fromarray(arr.astype(np.uint8))


def halftone(im, root, cell=6):
    """Screen the alpha into dots, so soft edges break up like a printed plate."""
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    u, v = (xx + yy) / 1.41421356, (xx - yy) / 1.41421356
    d = np.hypot((u % cell) / cell - 0.5, (v % cell) / cell - 0.5)
    a = np.asarray(im.getchannel("A"), np.float32) / 255
    dots = (d < np.sqrt(a) * 0.72).astype(np.float32)
    dots[a > 0.97] = 1
    out = im.copy()
    out.putalpha(Image.fromarray((dots * 255).astype(np.uint8)))
    return out


OPS = {f.__name__: f for f in (crop, resize, cover, cutout, mask, fade, plug, lumakey, tone, grain, halftone)}


def apply(im, root, op):
    args = {k: v for k, v in op.items() if k != "op"}
    return OPS[op["op"]](im, root, **args)


def flatten(ops):
    for op in ops:
        yield from flatten(op["ops"]) if op["op"] == "branch" else [op]


def covered_before_export(ops):
    names = [o["op"] for o in flatten(ops)]
    return "export" in names and "cover" in names[: names.index("export")]


def run(im, root, ops, outputs):
    for op in ops:
        if op["op"] == "branch":
            run(im, root, op["ops"], outputs)
        elif op["op"] == "export":
            for width in sorted({min(w, im.width) for w in op["widths"]}):
                name = f"{op['name']}-{width}.webp"
                resize(im, root, width).save(root / "site/assets/art" / name, quality=op.get("quality", 82), method=6)
                outputs.append(name)
        else:
            im = apply(im, root, op)
    return im


def process(root, ident, entries):
    entry = next((e for e in entries if e["id"] == ident), None)
    if entry is None:
        sys.exit(f"{ident}: not in art/manifest.json")
    ops = json.loads((root / "art/recipes" / f"{ident}.json").read_text())
    if entry["nudity"] == "covered" and not covered_before_export(ops):
        sys.exit(f"{ident}: nudity is 'covered' but the recipe exports without a cover op first")
    outputs = []
    run(source(root, ident), root, ops, outputs)
    entry["outputs"] = outputs
    print(ident, outputs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--root", default=Path(__file__).resolve().parent.parent, type=Path)
    a = ap.parse_args()
    path = a.root / "art/manifest.json"
    entries = json.loads(path.read_text())
    ids = [e["id"] for e in entries if (a.root / "art/recipes" / f"{e['id']}.json").exists()] if a.all else a.ids
    (a.root / "site/assets/art").mkdir(parents=True, exist_ok=True)
    for ident in ids:
        process(a.root, ident, entries)
        text = json.dumps(entries, indent=2, ensure_ascii=False) + "\n"
        path.write_text(text)
        (a.root / "site/assets/art/manifest.json").write_text(text)


if __name__ == "__main__":
    main()
