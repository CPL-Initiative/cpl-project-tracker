"""The simpler CPL Pathways page as a working mock: every view, start to end, real figures (data.json, chip.json, walk.json).
python3 mock.py ROOT > writes index.html beside this file."""
import base64, json, os, re, shutil, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); J = lambda f: json.load(open(os.path.join(H, f)))
d, K = J("data.json"), J("chip.json"); src = open(sys.argv[1] + "/index.html").read(); root = src[src.index(":root"):]; root = root[:root.index("}") + 1]
A, B = d["as"], d["bs"]; C = A["courses"]; units = {}; groups = []
clean = lambda t: re.sub(r"\s*/\s*", "/", re.sub(r"^(FIW|IWS?)( ?[-—])? (?=[A-Z])", "", t)).replace("- R", " - R").replace("  ", " ")
short = lambda u: ("%g" % float(u)) if u not in (None, "") else ""
for b in A["record"]["blocks"]:
    raw = json.dumps(b); groups.append(list(dict.fromkeys(x for x in re.findall(r'"(IWAP [0-9.]+)"', raw) if x in C)))
    for m in re.finditer(r'\{[^{}]*"(IWAP [0-9.]+)"[^{}]*\}', raw):
        u = re.search(r'"units[a-z_]*": "?([0-9.]+)', m.group(0)); units.setdefault(m.group(1), u.group(1) if u else "")
course = lambda k: {"c": k, "t": clean(C[k]["title"]), "u": short(units.get(k)), "cpl": 1, "adopt": [[x["credential"], x["colleges"][0]] for x in (C[k].get("adopt") or {}).get("credentials", [])]}
fam = {}
for k, x in C.items():
    for c in x["here"]["credentials"]: fam.setdefault(re.sub(r",? Period \d+.*$", "", c), set()).add(k)
sec = lambda word: next(s for s in B["sections"] if word in s["title"])
plain = lambda c: {"c": c.get("code", ""), "t": clean(c["title"]), "u": short(c.get("units"))}
data = {"core": [course(k) for k in groups[0]], "Reinforcing": [course(k) for k in groups[1]], "Structural": [course(k) for k in groups[2]],
        "ge": [plain(c) for c in sec("admission gate")["courses"]], "upper": [plain(c) for c in sec("Upper-division major")["courses"]],
        "creds": sorted([[c.replace(" — ", ", "), len(v)] for c, v in fam.items() if len(v) > 3], key=lambda t: -t[1]), "one": sum(len(v) <= 3 for v in fam.values()),
        "all": len({c for x in C.values() for c in x["here"]["credentials"]}), "units": [A["figure"]["total"]["min"], A["figure"]["total"]["max"]], "n": A["counts"]["courses"], "here": A["counts"]["here"], "chip": K["chip"]}
W = J("walk.json"); U = lambda ks: "%g" % sum(float(units.get(k) or 0) for k in ks)
found = {}
def walk(x):
    if isinstance(x, dict):
        k = x.get("course_code") or x.get("code") or ""
        if str(k).startswith("IWAP") and x.get("outcomes"): found[k] = [o if isinstance(o, str) else o.get("text", "") for o in x["outcomes"]]
        [walk(v) for v in x.values()]
    elif isinstance(x, list): [walk(v) for v in x]
walk(json.load(open(sys.argv[1] + "/kb/course_outcomes/cerritos_simplesyllabus/read_48193440338_p1of1.json")))
code = lambda k: re.sub(r"\.0+$", "", k)
W["courses"] = {k: {"slo": found.get(k, []), "here": [c.replace(" — ", ", ") for c in x["here"]["credentials"]], "common": "%s, %s" % (x["identity"]["title"], x["identity"]["id"]) if x.get("identity") else ""} for k, x in C.items()}
print("courses with outcomes", sum(bool(v["slo"]) for v in W["courses"].values()), "of", len(W["courses"])); R = sys.argv[1]; band = json.loads(subprocess.run(["node", os.path.join(H, "band.js"), R], capture_output=True, text=True, check=True).stdout)
h = open(R + "/library/my-cpl-story/index.html").read(); stories = [p for p in json.loads(h[h.index("var S=") + 6:].split("\n")[0].rstrip().rstrip(";")) if p.get("photo") and "_cta." not in p["photo"]]
from PIL import Image
out = os.path.join(H, "publish", "stories"); [os.makedirs(os.path.join(out, k), exist_ok=True) for k in ("photos", "logos", "assets")]
for p in stories:
    im = Image.open(R + "/library/my-cpl-story/" + p["photo"]).convert("RGB"); im.thumbnail((1500, 1500)); im.save(os.path.join(out, p["photo"]), quality=82, optimize=True)
    if p.get("logo"): shutil.copy(R + "/library/my-cpl-story/" + p["logo"], os.path.join(out, p["logo"]))
shutil.copy(R + "/library/my-cpl-story/assets/sam_signature.png", os.path.join(out, "assets")); shutil.copy(R + "/commons_seal.svg", out); shutil.copy(R + "/library/story_hero.js", out); print("stories", len(stories))
clearer = lambda t: t.replace("FIW Orientation", "Field Ironworker Orientation")
W["list"] = [[clearer(c.replace(" — ", ", ")), "%d courses" % len(v) if len(v) > 1 else next(iter(v)), U(v)] for c, v in sorted(fam.items(), key=lambda t: -len(t[1]))[:3]] + [["OSHA 30, by Cerritos’s own exam", "IWAP 41.09", U(["IWAP 41.09"])]]
page = open(os.path.join(H, "page.html")).read().replace("/*HEROCSS*/", ":root{--cmn-beam:#5C9CE4;--cmn-beam-deep:#1671D9}" + band["hero"]).replace("/*BANDWIDE*/", band["wide"]).replace("/*BANDHALF*/", band["half"]).replace("/*BANDPHONE*/", band["phone"]).replace("/*SIG*/", "data:image/png;base64," + base64.b64encode(open(R + "/library/my-cpl-story/assets/sam_signature.png", "rb").read()).decode()).replace("/*STORIES*/null", json.dumps(stories, ensure_ascii=False).replace("</", "<\\/")).replace("/*ROOT*/", root).replace("/*CHIP*/", K["css"]).replace("/*WALK*/null", json.dumps(W, ensure_ascii=False)).replace("/*DATA*/null", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
open(os.path.join(H, "publish", "index.html"), "w").write(page); print(len(page) // 1024, "KB;", {k: len(v) if isinstance(v, list) else v for k, v in data.items() if k != "chip"})
