"""
Per-product QA for the generated catalogue. For every slug given it:
  1. opens the live demo (desktop 1440x900 and phone 390x844),
  2. fails on any JavaScript error or failed request,
  3. runs the product's own interaction checks from manifest.json,
  4. checks for horizontal overflow on the phone layout,
  5. saves desktop + mobile screenshots used as the store thumbnails.
Writes results to seed-assets/catalog/qa/<slug>.json and prints a summary.

  python3 scripts/catalog/test_products.py <slug,slug,...>
"""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = "seed-assets/catalog"
slugs = sys.argv[1].split(",")
manifest = {p["slug"]: p for p in json.load(open(f"{ROOT}/manifest.json"))}
os.makedirs(f"{ROOT}/qa", exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8767", "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)

SNAP = """(sel) => { const el = document.querySelector(sel); if (!el) return null;
  return el.getAttributeNames().map(a => a + '=' + el.getAttribute(a)).join('&') + '|' + el.innerHTML.length + '|' + el.innerHTML.slice(0, 4000) + '|' + (el.textContent || '').slice(0, 400); }"""

def poll(pg, get, ok, timeout_ms=6000):
    """Re-read a value until it satisfies ok() or the time runs out (for animated or delayed states)."""
    waited = 0; v = get()
    while not ok(v) and waited < timeout_ms:
        pg.wait_for_timeout(150); waited += 150; v = get()
    return v

def run_checks(pg, checks):
    for i, c in enumerate(checks):
        d = c["do"]; label = f"#{i} {d} {c.get('sel', c.get('key', ''))}"
        if d == "click":
            pg.locator(c["sel"]).first.click(timeout=4000)
        elif d == "fill":
            loc = pg.locator(c["sel"]).first
            if loc.evaluate("e => e.type", timeout=4000) == "range":
                # a range slider can't be typed into: set it the way a drag would, then fire the same events
                loc.evaluate("(e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); }", c["value"])
            else:
                loc.fill(c["value"], timeout=4000)
        elif d == "press":
            pg.keyboard.press(c["key"])
        elif d == "countMin":
            n = poll(pg, lambda: pg.locator(c["sel"]).count(), lambda n: n >= c["n"])
            if n < c["n"]: return f"{label}: expected ≥{c['n']}, found {n}"
        elif d == "countMax":
            pg.wait_for_timeout(150); n = poll(pg, lambda: pg.locator(c["sel"]).count(), lambda n: n <= c["n"])
            if n > c["n"]: return f"{label}: expected ≤{c['n']}, found {n}"
        elif d == "visible":
            try: pg.locator(c["sel"]).first.wait_for(state="visible", timeout=4000)
            except Exception: return f"{label}: not visible"
        elif d == "text":
            pg.wait_for_timeout(250)
            txt = poll(pg, lambda: pg.locator(c["sel"]).first.text_content(timeout=4000) or "", lambda t: c["has"] in t)
            if c["has"] and c["has"] not in txt: return f"{label}: text {txt[:80]!r} lacks {c['has']!r}"
        elif d == "changed":
            before = pg.evaluate(SNAP, c["sel"])
            err = run_checks(pg, c["after"])
            if err: return err
            pg.wait_for_timeout(400)
            if pg.evaluate(SNAP, c["sel"]) == before: return f"{label}: nothing changed"
        pg.wait_for_timeout(120)
    return None

summary = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    desk = b.new_context(viewport={"width": 1440, "height": 900})
    mob = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    for slug in slugs:
        prod = manifest[slug]; res = {"slug": slug, "errors": [], "checks": None, "overflow": None, "screens": False}
        url = f"http://127.0.0.1:8767/{slug}/demo/index.html"
        shots = f"{ROOT}/{slug}/shots"; os.makedirs(shots, exist_ok=True)
        for name, ctx in (("desktop", desk), ("mobile", mob)):
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: res["errors"].append(f"{name}: {e}"))
            pg.on("requestfailed", lambda r: res["errors"].append(f"{name}: failed {r.url}"))
            pg.on("console", lambda m: res["errors"].append(f"{name}: console {m.text}") if m.type == "error" else None)
            resp = pg.goto(url)
            if not resp or resp.status != 200: res["errors"].append(f"{name}: HTTP {resp.status if resp else 'none'}")
            pg.wait_for_timeout(1300)
            if prod.get("shot"):
                try: err = run_checks(pg, prod["shot"])
                except Exception as e: err = str(e).splitlines()[0][:160]
                if err: res["errors"].append(f"{name}: preview setup {err}")
                pg.wait_for_timeout(500)
            if name == "desktop" and prod.get("type") == "component" and not pg.evaluate("!!document.querySelector('dialog[open], .scrim.on, .scrim.open')"):
                # crop to the component (16:10, never smaller than 760x475) so the thumbnail isn't mostly background
                r = pg.evaluate("""() => { let a=1e9,b=1e9,c=-1e9,d=-1e9; for (const e of document.body.querySelectorAll('*')) { if (e.tagName==='SCRIPT') continue; const s=getComputedStyle(e); if (s.visibility==='hidden'||s.display==='none'||s.opacity==='0') continue; const q=e.getBoundingClientRect(); if (!q.width||!q.height||q.width>=innerWidth-1&&q.height>=innerHeight-1||q.right<0||q.bottom<0||q.left>innerWidth||q.top>innerHeight) continue; a=Math.min(a,q.left);b=Math.min(b,q.top);c=Math.max(c,q.right);d=Math.max(d,q.bottom);} return [Math.max(0,a),Math.max(0,b),Math.min(innerWidth,c),Math.min(innerHeight,d)]; }""")
                cw, ch = r[2] - r[0] + 120, r[3] - r[1] + 120
                w = min(max(760, cw, ch * 1.6), 1440); h = min(w / 1.6, 900); w = h * 1.6
                x = min(max(0, (r[0] + r[2]) / 2 - w / 2), 1440 - w); y = min(max(0, (r[1] + r[3]) / 2 - h / 2), 900 - h)
                pg.screenshot(path=f"{shots}/{name}.jpg", type="jpeg", quality=82, clip={"x": x, "y": y, "width": w, "height": h})
            else:
                pg.screenshot(path=f"{shots}/{name}.jpg", type="jpeg", quality=78)
            if name == "mobile":
                over = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                res["overflow"] = over
                if over > 4: res["errors"].append(f"mobile: page is {over}px wider than the screen")
            if name == "desktop":
                if prod.get("shot"): pg.reload(); pg.wait_for_timeout(1300)
                try:
                    res["checks"] = run_checks(pg, prod["checks"]) or "passed"
                except Exception as e:
                    res["checks"] = f"exception: {str(e).splitlines()[0][:200]}"
            pg.close()
        res["screens"] = os.path.exists(f"{shots}/desktop.jpg") and os.path.exists(f"{shots}/mobile.jpg")
        res["passed"] = res["checks"] == "passed" and not res["errors"] and res["screens"]
        json.dump(res, open(f"{ROOT}/qa/{slug}.json", "w"), indent=1)
        summary[slug] = res
    b.close()
srv.terminate()
bad = {s: (r["checks"] if r["checks"] != "passed" else "") + " " + "; ".join(r["errors"][:3]) for s, r in summary.items() if not r["passed"]}
print(json.dumps({"tested": len(summary), "passed": len(summary) - len(bad), "failed": bad}, ensure_ascii=False, indent=1))
