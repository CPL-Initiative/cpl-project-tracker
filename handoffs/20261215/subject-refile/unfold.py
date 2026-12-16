import json, collections, os, glob
R="/workspace/courses-fold-spec/cpl-project-tracker"
scan=json.load(open("/workspace/subjects/plo_crosscheck/refile_20261215/scan.json"))
minted=json.load(open(R+"/kb/coci_minted_courses.json"))["courses"]
canon=json.load(open(R+"/kb/discipline_canonical_subj4.json"))["disciplines"]
disc2code={k:v["canonical_subj4"] for k,v in canon.items() if isinstance(v,dict) and v.get("canonical_subj4")}
mv=json.load(open(R+"/kb/status/mq_view.json"))["rows"]
code2disc={r["code"]:r["name"] for r in mv}
def mid_common(mid):
    m=minted.get(mid)
    if m and m.get("discipline"):
        c=disc2code.get(m["discipline"])
        if c: return c, "minted discipline"
    return mid.split(" ")[0], "id prefix"
# targets: (slug, code) -> new common
targets={}
for o in scan:
    cu=o["code"].upper()
    if cu in ("PE","P.E.") and o["state"]>0: targets[(o["slug"],o["code"])]=("PE",("KINE"))
    if o["slug"]=="antelope_valley" and cu=="CA": targets[(o["slug"],o["code"])]=("CA","ITIS")
    if o["slug"]=="madera" and cu=="PLS": targets[(o["slug"],o["code"])]=("PLS","HORT")
    if o["slug"]=="modesto_junior" and cu=="PLSC": targets[(o["slug"],o["code"])]=("PLSC","HORT")
    if cu=="CHICANO": targets[(o["slug"],o["code"])]=("CHICANO","ETHN")
res=collections.defaultdict(lambda: collections.Counter())
detail=[]
pref_src=collections.Counter()
for (slug,code),(grp,new) in targets.items():
    d=json.load(open(R+"/kb/status/subject_courses/%s.json"%slug))
    C=d["columns"]; J={k:i for i,k in enumerate(C)}
    rows=d["codes"].get(code,[])
    for r in rows:
        band=r[J["band"]]; mid=r[J["mid"]]
        res[grp]["courses"]+=1
        res[grp]["credit" if band=="C" else "noncredit"]+=1
        if band!="C": continue
        if not mid:
            res[grp]["credit_no_mid"]+=1; continue
        mc, how = mid_common(mid); pref_src[how]+=1
        idp=mid.split(" ")[0]
        if mc!=new:
            res[grp]["credit_mid_other_discipline"]+=1
            if idp!=mc: res[grp]["prefix_differs_from_discipline_code"]+=1
            detail.append((grp,slug,code,r[J["number"]],r[J["title"]],mid,mc,idp,new))
        else:
            res[grp]["credit_mid_same_discipline"]+=1
        if idp!=new and mc==new: res[grp]["same_discipline_but_id_prefix_differs"]+=1
for g,v in res.items(): print(g, dict(v))
print(pref_src)
c=collections.Counter((x[0],x[6]) for x in detail)
print(sorted(c.items(), key=lambda t:-t[1])[:40])
json.dump(dict(res={k:dict(v) for k,v in res.items()}, detail=detail), open("/workspace/subjects/plo_crosscheck/refile_20261215/unfold_detail.json","w"), indent=0)
