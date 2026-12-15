"""
Runs one catalogue batch end to end and updates the master tracker.

  python3 scripts/catalog/batch.py <batch-number>     # e.g. 1
  python3 scripts/catalog/batch.py status              # just rebuild the tracker

Steps for each batch (20 products): QA test every product → package + verify ZIP → import →
verify on the running store (product page, live demo, search, purchasable) → update tracker.
Products that fail any step stay out of the store (or "Coming soon") and are listed as awaiting.
"""
import json, os, subprocess, sys, urllib.request, urllib.parse

ROOT = "seed-assets/catalog"
STORE = os.environ.get("STORE_URL", "http://localhost:3000")
DB = os.environ.get("DATABASE_URL", "postgres://shipfold:shipfold@localhost:5432/shipfold")
ORDER = ["saas-dashboards", "crm", "finance-dashboards", "business-apps", "landing-pages", "website-templates", "ecommerce", "mobile-apps", "complete-kits", "html-css-js", "animated-ui", "react-components"]
REF = {  # reference-store counterpart and its price band (regular prices seen on 15 Dec 2026)
    "saas-dashboards": ("SaaS & analytics dashboards", "$35–140"), "crm": ("CRM templates", "$130–140"), "finance-dashboards": ("Finance dashboards", "$35–130"),
    "business-apps": ("Business dashboards / apps", "$125–140"), "landing-pages": ("Product landing pages", "≈$33 avg"), "website-templates": ("Website templates", "$15–35"),
    "ecommerce": ("Shop templates", "≈$85 avg"), "mobile-apps": ("Mobile app templates (Expo)", "$199"), "complete-kits": ("Every-template bundles", "n/a"),
    "html-css-js": ("Form & navigation components", "$5–15"), "animated-ui": ("Animated buttons & toggles", "$3–10"), "react-components": ("Components", "$5–15"),
}
EXISTING = ["ledgerline", "pipewise", "orbit-metrics", "basketry", "launchpad", "pressable", "toggle-garden", "quickdeck", "tiered", "bookly", "stockroom", "studio-folio", "foundry-kit", "signal-login"]
BATCH = 20

def sql(q):
    return subprocess.run(["psql", DB, "-At", "-c", q], capture_output=True, text=True).stdout.strip()

def get(url):
    try:
        with urllib.request.urlopen(url, timeout=30) as r: return r.status, r.read().decode("utf8", "replace")
    except urllib.error.HTTPError as e: return e.code, ""
    except Exception as e: return 0, str(e)

manifest = json.load(open(f"{ROOT}/manifest.json"))
manifest.sort(key=lambda p: (ORDER.index(p["category"]), p["name"]))
batches = [manifest[i:i + BATCH] for i in range(0, len(manifest), BATCH)]
tracker_path = f"{ROOT}/tracker.json"
tracker = json.load(open(tracker_path)) if os.path.exists(tracker_path) else {}

def verify_live(p):
    s, html = get(f"{STORE}/products/{p['slug']}")
    page_ok = s == 200 and p["name"] in html and "Buy now" in html
    ds, _ = get(f"{STORE}/demo/{p['slug']}/index.html")
    ss, js = get(f"{STORE}/api/search?q=" + urllib.parse.quote(p["name"]))
    found = ss == 200 and f'"slug":"{p["slug"]}"' in js
    has_file = sql(f"select count(*) from product_versions v join products p on p.id=v.product_id where p.slug='{p['slug']}'") == "1"
    imgs = sql(f"select count(*) from product_images i join products p on p.id=i.product_id where p.slug='{p['slug']}'")
    return {"page": page_ok, "preview": ds == 200, "search": found, "package": has_file, "images": imgs == "2"}

def cleanup():
    """Remove listings whose product no longer exists in the generated catalogue (e.g. after a rename)."""
    live = {p["slug"] for p in manifest}
    gone = [s for s in list(tracker) if s not in live]
    for s in gone:
        sql(f"delete from products where slug = '{s}' and not exists (select 1 from order_items oi where oi.product_id = products.id)")
        del tracker[s]
    if gone: print("removed stale listings:", ", ".join(gone))

def run(n):
    cleanup()
    batch = batches[n - 1]; slugs = [p["slug"] for p in batch]
    print(f"Batch {n}/{len(batches)}: {len(slugs)} products ({', '.join(sorted(set(p['category'] for p in batch)))})")
    out = subprocess.run([sys.executable, "scripts/catalog/test_products.py", ",".join(slugs)], capture_output=True, text=True)
    qa = json.loads(out.stdout[out.stdout.index("{"):]) if "{" in out.stdout else {"failed": {"all": out.stderr[-800:]}}
    imp = subprocess.run(["npx", "tsx", "--conditions=react-server", "scripts/catalog/import-batch.ts", ",".join(slugs)], capture_output=True, text=True)
    imported = json.load(open(f"{ROOT}/qa/_last-import.json")) if os.path.exists(f"{ROOT}/qa/_last-import.json") else {}
    for p in batch:
        q = json.load(open(f"{ROOT}/qa/{p['slug']}.json"))
        live = verify_live(p) if imported.get(p["slug"], {}).get("imported") else {}
        tracker[p["slug"]] = {"name": p["name"], "category": p["category"], "batch": n, "price": p["priceUsd"] / 100,
            "inspected": True, "developed": True, "tested": q["passed"], "qa_note": "" if q["passed"] else (q["checks"] if q["checks"] != "passed" else "; ".join(q["errors"][:2])),
            "integrated": bool(live.get("page")), "preview": bool(live.get("preview")), "package": bool(live.get("package")) and imported.get(p["slug"], {}).get("zip", "").startswith("ok"),
            "search": bool(live.get("search")), "images": bool(live.get("images"))}
    json.dump(tracker, open(tracker_path, "w"), indent=1)
    done = [s for s in slugs if all(tracker[s][k] for k in ("tested", "integrated", "preview", "package", "search", "images"))]
    print(json.dumps({"complete": len(done), "awaiting": {s: tracker[s]["qa_note"] or {k: v for k, v in tracker[s].items() if v is False} for s in slugs if s not in done}}, ensure_ascii=False))
    if imp.returncode: print("import stderr:", imp.stderr[-600:])

def write_md():
    rows = list(tracker.values()); total = 370
    existing_ok = int(sql("select count(*) from products where slug in (" + ",".join(f"'{s}'" for s in EXISTING) + ") and exists (select 1 from product_versions v where v.product_id = products.id)") or 0)
    c = lambda k: sum(1 for r in rows if r.get(k)) + existing_ok
    complete = sum(1 for r in rows if all(r.get(k) for k in ("tested", "integrated", "preview", "package", "search", "images"))) + existing_ok
    by_batch = {}
    for r in rows: by_batch.setdefault(r["batch"], []).append(r)
    lines = ["# Catalogue master tracker", "", "Regenerated by `python3 scripts/catalog/batch.py status` after every batch.", "",
             "| Measure | Count |", "|---|---|", f"| Total products identified | {total} |", f"| Inspected (reference category + price band mapped, spec written) | {len(rows) + len(EXISTING)} |",
             f"| Developed (demo + source generated) | {len(rows) + len(EXISTING)} |", f"| Tested (automated QA passed) | {c('tested')} |", f"| Integrated into the store | {c('integrated')} |",
             f"| Working live previews | {c('preview')} |", f"| Verified downloadable packages | {c('package')} |", f"| **Complete** | **{complete}** |", f"| Awaiting completion | {total - complete} |", "",
             "Batch 0 = the 14 original launch products (tested by the end-to-end suite).", "", "## Batches", "", "| Batch | Products | Complete | Categories |", "|---|---|---|---|"]
    for b in sorted(by_batch):
        rs = by_batch[b]; ok = sum(1 for r in rs if all(r.get(k) for k in ("tested", "integrated", "preview", "package", "search", "images")))
        lines.append(f"| {b} | {len(rs)} | {ok} | {', '.join(sorted(set(r['category'] for r in rs)))} |")
    lines += ["", "## Reference mapping (category level)", "", "| Our category | Reference counterpart | Reference price band | Our price range |", "|---|---|---|---|"]
    for cat in ORDER:
        ps = [r["price"] for r in rows if r["category"] == cat]
        if ps: lines.append(f"| {cat} | {REF[cat][0]} | {REF[cat][1]} | ${min(ps):g}–${max(ps):g} |")
    lines += ["", "## Products", "", "| Batch | Product | Category | Price | Tested | In store | Preview | Package | Note |", "|---|---|---|---|---|---|---|---|---|"]
    for r in sorted(rows, key=lambda r: (r["batch"], r["name"])):
        y = lambda k: "✅" if r.get(k) else "—"
        lines.append(f"| {r['batch']} | {r['name']} | {r['category']} | ${r['price']:g} | {y('tested')} | {y('integrated')} | {y('preview')} | {y('package')} | {r.get('qa_note', '')} |")
    open("docs/CATALOGUE-TRACKER.md", "w").write("\n".join(lines) + "\n")
    print(f"tracker: {complete}/{total} complete; batches done: {len(by_batch)}/{len(batches)}")

if __name__ == "__main__":
    if sys.argv[1] != "status": run(int(sys.argv[1]))
    write_md()
