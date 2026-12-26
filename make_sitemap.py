"""Run:  python make_sitemap.py   (Node.js installed hona chahiye)
Reads data.js and writes sitemap.xml (all exam / subject / topic / syllabus / PYQ pages).
Run it again every time you add an exam, subject or topic, then commit sitemap.xml."""
import json, datetime, subprocess
from xml.sax.saxutils import escape

BASE = "https://emerging-sciences.github.io/emergingsciences.github.io/"   # change only if your site address changes

# data.js JavaScript hai (strict JSON nahi), isliye Node.js se padhte hain
D = json.loads(subprocess.check_output(["node", "-e",
    'global.window={};require("./data.js");process.stdout.write(JSON.stringify(window.ES_DATA))'], encoding="utf-8"))

subs = {s["id"]: s for s in D["subjects"]}
urls = []                                   # (path, priority)
def add(path, pr="0.6"):
    if path not in [u[0] for u in urls]:
        urls.append((path, pr))

for p, pr in [("index.html", "1.0"), ("lectures.html", "0.9"), ("material.html", "0.9"),
              ("mock.html", "0.9"), ("notes.html", "0.6"), ("support.html", "0.3"),
              ("graph.html", "0.8"), ("calculator.html", "0.8"), ("assistant.html", "0.7"),
              ("community.html", "0.6"), ("doubts.html", "0.6"), ("discuss.html", "0.6"), ("suggestion.html", "0.3"),
              ("focus.html", "0.5"), ("how-to-use.html", "0.3"), ("create-site.html", "0.3"), ("privacy.html", "0.2")] + [(g + ".html", "0.8") for g in "iit-jam csir-net cuet-pg gate tifr-gs nbhm isi-mmath cmi-msc-maths".split()]:
    add(p, pr)

# sirf wahi pages jinme content hai (khali "coming soon" pages Google ko nahi bhejte)
L = {l["s"] for l in D["lectures"]}
M = {x["s"] for x in D["material"]}
def paper(x): return x.get("p") or "ma"
for ex in D["exams"]:
    e = ex["id"]
    topics = [subs[i] for i in ex.get("subjects", []) if i in subs]
    mocks = [x for x in D.get("mocks", []) if x["e"] == e]
    has = {"lectures": any(s["id"] in L for s in topics), "material": True, "mock": bool(mocks)}
    for page in ("lectures", "material", "mock"):
        if has[page]:
            add(f"{page}.html?e={e}", "0.8")
    for p in (ex.get("papers") or [None]):
        q = f"&p={p}" if p else ""
        mine = [s for s in topics if not p or paper(s) == p]
        if p:
            if any(s["id"] in L for s in mine): add(f"lectures.html?e={e}&p={p}", "0.7")
            add(f"material.html?e={e}&p={p}", "0.7")
        for key, name in (("syllabus", "syllabus"), ("pyqs", "pyqs")):
            if any(r["e"] == e and (not p or paper(r) == p) for r in D.get(key, [])):
                add(f"material.html?e={e}{q}&s={name}", "0.8")
    for s in topics:
        if s["id"] in L: add(f"lectures.html?e={e}&s={s['id']}", "0.7")
        if s["id"] in M: add(f"material.html?e={e}&s={s['id']}", "0.6")

today = datetime.date.today().isoformat()
out = ['<?xml version="1.0" encoding="UTF-8"?>',
       '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for path, pr in urls:
    out.append(f"  <url><loc>{escape(BASE + path)}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>")
out.append("</urlset>")
open("sitemap.xml", "w", encoding="utf-8").write("\n".join(out) + "\n")
print(f"sitemap.xml written with {len(urls)} URLs")
