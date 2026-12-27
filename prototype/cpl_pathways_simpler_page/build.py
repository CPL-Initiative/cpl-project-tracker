"""The picture of the simpler page: one journey, from before college to a career, with real Cerritos figures (data.json)."""
import collections, html, json, re, sys
K = json.load(open("chip.json")); d = json.load(open("data.json")); src = open(sys.argv[1] + "/index.html").read(); e = html.escape
root = src[src.index(":root"):]; root = root[:root.index("}") + 1]
A = d["as"]; C = A["courses"]; units = {}; groups = []
for b in A["record"]["blocks"]:
    codes = [x for x in re.findall(r'"(IWAP [0-9.]+)"', json.dumps(b)) if x in C]
    groups.append((b.get("title") or b.get("name") or b.get("heading") or "", list(dict.fromkeys(codes))))
    for m in re.finditer(r'\{[^{}]*"(IWAP [0-9.]+)"[^{}]*\}', json.dumps(b)):
        u = re.search(r'"units[a-z_]*": "?([0-9.]+)', m.group(0)); units.setdefault(m.group(1), u.group(1) if u else "")
cred = collections.Counter(c for x in C.values() for c in x["here"]["credentials"])
adopt = {k for k, x in C.items() if (x.get("adopt") or {}).get("credentials_n") or (x.get("adopt") or {}).get("n")}
print("groups", [(g[0][:40], len(g[1])) for g in groups], "| units", list(units.items())[:3], "| credentials", len(cred), cred.most_common(3), "| adopt", len(adopt), [k for k in C[next(iter(C))]])
stops = [("Before college", "High school, adult school and free pre-apprenticeship courses", "188 hours, free"),
         ("Apprenticeship", "Paid work with classroom instruction, Ironworkers Locals 433 and 416", "Four years, paid"),
         ("Associate degree", "A.S. in Field Ironworkers, with a Reinforcing or a Structural certificate", "60 units"),
         ("Bachelor’s degree", "B.S., Field Ironworker Supervisor, for journeyworkers moving up", "120 units"),
         ("Career", "Median pay for structural ironworkers in Los Angeles and Orange counties", "$35 to $37 an hour")]
credit = ["", "This training earns the credit ahead", "All %d major courses earn credit" % A["counts"]["here"], "The associate degree’s credit carries in", ""]
strip = "".join('<li class="%s"><button type="button"%s><i></i><b>%s</b><strong>%s</strong><span>%s</span>%s</button></li>' % (
    "on" if i == 2 else "", ' aria-current="step"' if i == 2 else "", e(a), e(f), e(t), '<em>%s</em>' % e(credit[i]) if credit[i] else "") for i, (a, t, f) in enumerate(stops))
def card(k):
    x = C[k]; u = units.get(k); u = (u.rstrip("0").rstrip(".") if u and "." in u else u) or ""
    return '<li class="card"><button type="button" class="code">%s</button><span class="u">%s</span><p>%s</p><span class="chips">%s</span></li>' % (e(k), (u + (" unit" if u == "1" else " units")) if u else "", e(re.sub(r"^(FIW|IWS?) ?- ", "", x["title"]).replace(" /", "/").replace("- R", " - R")), K["chip"])
core, opts = groups[0], groups[1:]
name = lambda g: re.sub(r"^Option \d+: | Program$", "", g[0])
sec = '<h3>Core courses</h3><ul class="cards">%s</ul><div class="pick"><h3>Certificate option</h3><button aria-pressed="true">%s</button><button aria-pressed="false">%s</button></div><ul class="cards">%s</ul>' % (
    "".join(map(card, core[1])), e(name(opts[0])), e(name(opts[1])), "".join(map(card, opts[0][1])))
fam = collections.defaultdict(set)
for k, x in C.items():
    for c in x["here"]["credentials"]: fam[re.sub(r",? Period \d+.*$", "", c)].add(k)
big = [(re.sub(r" — ", ", ", c), len(v)) for c, v in fam.items() if len(v) > 3]; small = [c for c, v in fam.items() if len(v) <= 3]
rows = "".join('<li><b>%s</b><span>%d courses</span></li>' % (e(c), n) for c, n in sorted(big, key=lambda t: -t[1])) + '<li><b>An exam or a certificate for one course</b><span>%d of them</span></li>' % len(small)
open("pathway.html", "w").write("""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Field Ironworkers at Cerritos College</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=swap"><style>%s
*{box-sizing:border-box}body{margin:0;background:var(--surface-subtle,#f5f7fa);color:var(--text-body);font:16px/1.5 "Source Sans 3","Source Sans Pro",system-ui,sans-serif}main{max-width:1320px;margin:0 auto;padding:22px clamp(16px,3vw,40px) 60px}
.crumb,.crumb button{font-size:.92rem;color:var(--text-muted)}button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left}.crumb button,.who button,.code,.links button{text-decoration:underline;text-underline-offset:3px;color:var(--cobalt)}
.top{display:flex;gap:24px;align-items:flex-end;justify-content:space-between;flex-wrap:wrap}h1{font:700 clamp(2rem,4vw,2.9rem)/1.1 "Playfair Display",Georgia,serif;color:var(--seal-blue-text);margin:8px 0 4px}.lead{font-size:1.15rem;margin:0;max-width:none}.who button{margin-left:16px}.who [aria-pressed=true]{color:var(--text-strong);font-weight:700;text-decoration:none}
.path{list-style:none;margin:26px 0 0;padding:0;display:grid;grid-template-columns:repeat(5,1fr);background:var(--surface-opaque);border:1px solid var(--border);border-radius:14px 14px 0 0;overflow:hidden}.path li{position:relative}.path button{display:block;width:100%%;height:100%%;padding:46px 18px 18px;position:relative}
.path li:before{content:"";position:absolute;top:28px;left:0;right:0;height:2px;background:var(--cobalt-on-dark)}.path li:first-child:before{left:18px}.path li:last-child:before{right:calc(100%% - 32px)}.path i{position:absolute;top:21px;left:18px;width:16px;height:16px;border-radius:50%%;background:var(--surface-opaque);border:2px solid var(--cobalt)}.path .on i{background:var(--mustard-fill,#E3B23C);border-color:var(--seal-blue)}
.path button{display:flex;flex-direction:column;justify-content:flex-start}.pick{display:flex;gap:18px;align-items:baseline;margin-top:8px}.pick button{text-decoration:underline;text-underline-offset:3px;color:var(--cobalt)}.pick [aria-pressed=true]{text-decoration:none;color:var(--text-strong);font-weight:700}
%s
.path b{display:block;color:var(--text-muted);font-size:.92rem;font-weight:600}.path strong{display:block;font-size:1.25rem;line-height:1.25;color:var(--text-strong);margin:1px 0 4px}.path span{display:block;font-size:.94rem;line-height:1.4}.path em{display:block;font-style:normal;font-weight:600;font-size:.92rem;color:var(--seal-blue-text);margin-top:8px}.path .on{background:color-mix(in srgb,var(--cobalt-on-dark) 16%%,transparent)}.path .on b{color:var(--seal-blue-text)}
.stop{background:var(--surface-opaque);border:1px solid var(--border);border-top:0;border-radius:0 0 14px 14px;padding:24px clamp(16px,2.4vw,30px) 28px;display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:34px}h2{margin:0 0 4px;font-size:1.5rem;line-height:1.2;color:var(--text-strong)}h3{margin:24px 0 10px;font-size:1.02rem;color:var(--text-strong)}.big{font-size:1.08rem;margin:0}
.cards{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:10px}.card{border:1px solid var(--border);border-radius:12px;padding:10px 14px 12px;display:grid;grid-template-columns:1fr auto;gap:2px 10px}.code{font-weight:700}.u{color:var(--text-muted);font-size:.9rem}.card p{grid-column:1/-1;margin:0 0 6px;line-height:1.3;min-height:2.6em}.chips{grid-column:1/-1;margin-left:-10px}.chip{font-size:.84rem;font-weight:600;color:var(--seal-blue-text);border:1px solid var(--cobalt-on-dark);border-radius:6px;padding:1px 8px}
aside h3:first-child{margin-top:0}.next{display:block;width:100%%;text-align:center;background:var(--seal-blue,#002F6D);color:#fff;font-weight:700;border-radius:8px;padding:12px 14px;margin:0 0 8px}.quiet{color:var(--text-muted);font-size:.94rem;margin:0}.creds{list-style:none;margin:0;padding:0}.creds li{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid var(--border);line-height:1.3}.creds b{font-weight:600}.creds span{white-space:nowrap;color:var(--text-muted)}.links button{display:block;margin:6px 0}
.college{margin-top:16px;background:var(--surface-opaque);border:1px solid var(--border);border-radius:14px;padding:14px clamp(16px,2.4vw,30px)}.college summary{cursor:pointer;font-weight:700;color:var(--text-strong)}
@media(max-width:900px){.path{grid-template-columns:1fr}.path button{padding:14px 16px 14px 52px}.path li:before{top:0;bottom:0;left:27px!important;right:auto!important;width:2px;height:auto}.path i{top:20px;left:20px}.stop{grid-template-columns:1fr}.cards{grid-template-columns:1fr}.card p{min-height:0;grid-column:1}.card .u{grid-row:1;grid-column:2}.chips{grid-column:2;grid-row:2}.who button:first-of-type{margin-left:10px}}
</style></head><body><main><p class="crumb"><button>CPL Pathways</button> / <button>Cerritos College</button></p>
<div class="top"><div><h1>Field Ironworkers</h1><p class="lead">From high school to a bachelor’s degree and a career, with credit for what a student already knows.</p></div><p class="who">View as <button aria-pressed="true">Student</button><button aria-pressed="false">College</button></p></div>
<ol class="path" aria-label="The pathway, from before college to a career">%s</ol>
<section class="stop"><div><h2>Associate degree in Field Ironworkers</h2><p class="big">%s to %s units in the major, and each of its %d courses can be earned through apprenticeship training or an exam.</p>%s</div>
<aside><button class="next">Get credit at Cerritos College</button><p class="quiet">Opens the college’s own credit for prior learning page.</p><h3>Credentials that count here</h3><ul class="creds">%s</ul><div class="links"><button>See all %d credentials</button></div><h3>Missing a class?</h3><p class="quiet">The California Virtual Campus lists online classes at every college.</p><div class="links"><button>Find an online class</button><button>Transfer to CSU or UC</button><button>Ask a counselor</button></div></aside></section>
<details class="college"><summary>For the college: %d courses could also take another credential, the record’s checks, and links to MAP and the Program Pathways Mapper</summary></details></main></body></html>""" % (
    root, K["css"], strip, A["figure"]["total"]["min"], A["figure"]["total"]["max"], A["counts"]["courses"], sec, rows, len(cred), A["counts"]["adopt"]))
