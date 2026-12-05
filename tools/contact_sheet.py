"""Write art/preview/contact.html from processed (already covered) images only."""
import argparse
import json
import shutil
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHAPTERS = {"opening": "Opening", "cursus": "I. The Round", "concilium": "II. The Council", "tabulae": "III. The Tablets",
            "tributum": "IV. The Tribute", "tabularium": "V. The Archive", "aegis": "VI. The Aegis", "finale": "Finale"}


def main():
    global ROOT
    args = argparse.ArgumentParser()
    args.add_argument("--root", type=Path, default=ROOT)
    ROOT = args.parse_args().root.resolve()
    out = ROOT / "art/preview"
    # Safari will not let a local page load files above its own folder, so the pictures are copied in.
    (out / "img").mkdir(parents=True, exist_ok=True)
    entries = json.loads((ROOT / "art/manifest.json").read_text())
    parts = ["<!doctype html><meta charset=utf-8><title>Aeges art contact sheet</title><style>"
             "body{background:#0b0a09;color:#e9ddc4;font:15px/1.4 Georgia,serif;margin:32px}a{color:#c9a24a}"
             "h2{border-bottom:1px solid #5a4a30;padding-bottom:6px;margin-top:48px}"
             "h1{font-size:34px}h2{font-size:23px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:22px}"
             "figure{margin:0}img{width:100%;height:360px;object-fit:contain;background:repeating-conic-gradient(#26231f 0 25%,#1b1916 0 50%) 0/22px 22px}"
             "b.flag{color:#d4735f}</style><body><h1>Aeges — artwork picks</h1>"]
    for key, label in CHAPTERS.items():
        mine = [e for e in entries if e["chapter"] == key and e["outputs"]]
        parts.append(f"<h2>{label}</h2><div class=g>")
        for e in mine:
            img = "img/" + e["outputs"][-1]
            shutil.copyfile(ROOT / "site/assets/art" / e["outputs"][-1], out / img)
            flags = "".join(f" <b class=flag>{f}</b>" for f in
                            (["covered"] if e["nudity"] == "covered" else []) + (["gore: " + e["gore"]] if e["gore"] != "none" else []))
            parts.append(f"<figure id='{e['id']}'><a href='{img}'><img loading=lazy src='{img}' alt='{escape(e['alt'])}'></a>"
                         f"<figcaption><code>{e['id']}</code><br><i>{escape(e['title'])}</i>, {escape(e['artist'])}, {escape(e['date'])}<br>"
                         f"{escape(e['institution'])} · {e['license']} · <a href='{escape(e['sourceUrl'])}'>source</a>{flags}<br>"
                         f"<small>{escape('; '.join(e['edits']))}</small></figcaption></figure>")
        parts.append("</div>")
    pending = sorted((ROOT / "art/preview/pending").glob("*.jpg"))
    if pending:
        parts.append("<h2>Needs your approval (not in the site)</h2><div class=g>")
        parts += [f"<figure><img src='pending/{p.name}' alt=''><figcaption><code>{escape(p.stem)}</code> <b class=flag>gory</b></figcaption></figure>" for p in pending]
        parts.append("</div>")
    (out / "contact.html").write_text("".join(parts))
    print(out / "contact.html")


if __name__ == "__main__":
    main()
