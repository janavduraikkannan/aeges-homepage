"""Download each manifest original into art/source (skips files already there)."""
import json, sys, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "aeges-art-fetch/1.0"}


def get(url):
    for attempt in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180)
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 15 * (attempt + 1)))


def main():
    dest = ROOT / "art/source"
    dest.mkdir(parents=True, exist_ok=True)
    wanted, failed = set(sys.argv[1:]), []
    for e in json.loads((ROOT / "art/manifest.json").read_text()):
        if (wanted and e["id"] not in wanted) or any(dest.glob(e["id"] + ".*")):
            continue
        try:
            r = get(e["fileUrl"])
            kind = r.headers.get_content_type()
            ext = {"image/jpeg": "jpg", "image/png": "png", "image/tiff": "tif", "image/webp": "webp"}.get(kind)
            if not ext:
                raise ValueError(f"not an image: {kind}")
            (dest / f"{e['id']}.{ext}").write_bytes(r.read())
            print("fetched", e["id"])
        except Exception as err:
            failed.append(f"{e['id']}: {err}")
        time.sleep(2)
    if failed:
        sys.exit("\n".join(failed))


if __name__ == "__main__":
    main()
