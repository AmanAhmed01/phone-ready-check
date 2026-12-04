"""Render the Chrome Web Store screenshot (1280x800) and small promo tile (440x280).

The screenshot loads the real popup.html with a mocked `chrome` API and example data
for a placeholder site (www.example.com). Nothing is a real business.

Usage: python scripts/render_store_assets.py   (needs Playwright + Google Chrome)
"""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
STORE = ROOT / "store"

MOCK = {
    "ok": True, "version": 1,
    "url": "https://www.example.com/", "host": "www.example.com", "protocol": "https:",
    "viewportWidth": 1280, "viewportHeight": 800, "checkedAt": "2026-12-05T10:00:00.000Z", "errors": [],
    "tapToCall": {
        "telTotal": 1, "telVisible": 1, "telInFirstScreen": 0,
        "examples": [{"href": "tel:+15550100", "text": "Call us"}],
        "broken": 1, "brokenVisible": 1,
        "brokenExamples": [{"href": "http://5550100", "text": "Call Now"}],
    },
    "viewport": {"present": True, "content": "width=device-width, initial-scale=1", "deviceWidth": True, "blocksZoom": False},
    "weight": {
        "totalBytes": 3840000, "requests": 64, "unmeasured": 6,
        "largest": [
            {"name": "https://www.example.com/images/hero-banner.jpg", "size": 1420000, "type": "img"},
            {"name": "https://www.example.com/video/intro.mp4", "size": 610000, "type": "video"},
            {"name": "https://www.example.com/js/page-builder.min.js", "size": 388000, "type": "script"},
        ],
    },
    "lcp": {
        "available": True, "timeMs": 3400, "size": 640000,
        "url": "https://www.example.com/images/hero-banner.jpg", "tag": "img", "elementRemoved": False,
        "kind": "img", "selector": "img.hero-image",
        "img": {"loading": "lazy", "fetchpriority": "", "jsLazy": False, "width": "1600", "height": "900", "alt": "Hero"},
    },
    "meta": {
        "title": "Example Home Services | Repairs in Your Town", "titleLength": 44, "descriptionPresent": True,
        "description": "Fast, friendly home repairs in your town. Same-day appointments, upfront prices and a 1-year guarantee. Call for a free quote today.",
        "descriptionLength": 131,
    },
    "schema": {"jsonLdBlocks": 1, "invalidBlocks": 0, "localTypes": [], "microdataLocalTypes": [], "otherTypes": ["WebSite", "WebPage"]},
    "https": {"secure": True},
}

INIT = """
if (location.pathname.endsWith('/popup.html')) {
  const MOCK = %s;
  window.chrome = {
    tabs: { query: async () => [{ id: 1, url: MOCK.url }] },
    scripting: { executeScript: async () => [{ result: MOCK }] }
  };
}
""" % json.dumps(MOCK)

SHOT = """<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box} body{margin:0;width:1280px;height:800px;overflow:hidden;
background:radial-gradient(900px 600px at 85% 20%, rgba(47,91,255,.28), transparent 60%),#0B0C0F;color:#F4F5F7;
font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;display:flex;align-items:center;gap:64px;padding:0 72px}
.copy{flex:1} .brand{display:flex;align-items:center;gap:14px;font-weight:700;font-size:22px;margin-bottom:34px}
.brand img{width:48px;height:48px;border-radius:12px}
h1{font-size:54px;line-height:1.06;margin:0 0 22px;letter-spacing:-.02em} h1 em{font-style:normal;color:#C6F432}
p.lead{font-size:21px;line-height:1.5;color:#C9CDD6;margin:0 0 28px;max-width:560px}
ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:12px 26px;font-size:17px;color:#E4E6EB}
li{display:flex;gap:10px;align-items:center} li:before{content:"\\2713";display:inline-grid;place-items:center;width:22px;height:22px;
border-radius:50%;background:#C6F432;color:#0B0C0F;font-weight:800;font-size:13px;flex:none}
.foot{margin-top:34px;font-size:15px;color:#A9AEBB}
.frame{flex:none;width:396px;height:720px;border-radius:18px;overflow:hidden;border:1px solid #2A2E39;
box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 8px rgba(47,91,255,.12);background:#0B0C0F}
iframe{border:0;width:396px;height:720px;display:block}
</style></head><body>
<div class="copy">
 <div class="brand"><img src="../icons/icon-128.png" alt=""> Phone-Ready Check</div>
 <h1>Is this website <em>ready for phones?</em></h1>
 <p class="lead">One click checks the page you are on for the problems that cost small businesses calls, with a plain-English fix for each.</p>
 <ul><li>Tap-to-call button</li><li>Broken call links</li><li>Mobile viewport tag</li><li>Page weight</li>
 <li>Main content load time</li><li>Hero image setup</li><li>Title and description</li><li>Local business schema</li></ul>
 <p class="foot">Free and private: nothing leaves your browser. Example results shown for a placeholder site.</p>
</div>
<div class="frame"><iframe src="../popup.html" title="Popup"></iframe></div>
</body></html>"""

PROMO = """<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box} body{margin:0;width:440px;height:280px;overflow:hidden;
background:radial-gradient(320px 240px at 90% 10%, rgba(47,91,255,.45), transparent 65%),#0B0C0F;color:#F4F5F7;
font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:30px 32px;display:flex;flex-direction:column;justify-content:space-between}
.top{display:flex;align-items:center;gap:14px} img{width:64px;height:64px;border-radius:14px}
.name{font-size:27px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
h1{font-size:25px;line-height:1.2;margin:0;font-weight:700} h1 em{font-style:normal;color:#C6F432}
.tags{display:flex;gap:8px;font-size:13px;color:#C9CDD6}
.tags span{border:1px solid #2A2E39;border-radius:999px;padding:4px 10px;background:#15171D}
</style></head><body>
<div class="top"><img src="../icons/icon-128.png" alt=""><div class="name">Phone-Ready<br>Check</div></div>
<h1>Is your website <em>ready for phone visitors?</em></h1>
<div class="tags"><span>Tap-to-call</span><span>Speed</span><span>Schema</span><span>Free</span></div>
</body></html>"""


def main() -> None:
    STORE.mkdir(exist_ok=True)
    (STORE / "_shot.html").write_text(SHOT, encoding="utf-8")
    (STORE / "_promo.html").write_text(PROMO, encoding="utf-8")
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(channel="chrome")
            ctx = b.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            ctx.add_init_script(INIT)
            pg = ctx.new_page()
            errors = []
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto((STORE / "_shot.html").as_uri())
            pg.wait_for_timeout(1200)
            pg.screenshot(path=str(STORE / "screenshot-1.png"))
            pg.set_viewport_size({"width": 440, "height": 280})
            pg.goto((STORE / "_promo.html").as_uri())
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(STORE / "promo-small.png"))
            b.close()
            if errors:
                raise SystemExit("page errors: %s" % errors)
    finally:
        (STORE / "_shot.html").unlink(missing_ok=True)
        (STORE / "_promo.html").unlink(missing_ok=True)
    print("wrote store/screenshot-1.png and store/promo-small.png")


if __name__ == "__main__":
    main()
