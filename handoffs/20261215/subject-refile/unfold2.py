import json, collections, os, sys
R="/workspace/courses-fold-spec/cpl-project-tracker"
sys.path.insert(0,R+"/kb"); os.chdir(R)
import _build_subject_courses as B, _statewide_subject_codes as W, subject_decisions as sd, _mid_readiness as MR
scan=json.load(open("/workspace/subjects/plo_crosscheck/refile_20261215/scan.json"))
st=B.read_state("."); names=st["colleges"]
slug_of={}
L=json.load(open("kb/status/local_subject_titles.json"))
for c in L["colleges"]: slug_of[B.college_key(W.college_name(c["college"]))]=c["slug"]
members, _ = MR._compare_module().load_members(".", not_applied=[])
mid_of={}
for mid in sorted(members):
    for x in members[mid]:
        s,n=MR.split_code(x["code"])
        mid_of.setdefault((B.college_key(W.college_name(MR.sd_clean(x["college"]))), sd.map_key(s), B.num_key(n)), mid)
minted=json.load(open("kb/coci_minted_courses.json"))["courses"]
canon=json.load(open("kb/discipline_canonical_subj4.json"))["disciplines"]
disc2code={k:v["canonical_subj4"] for k,v in canon.items() if isinstance(v,dict) and v.get("canonical_subj4")}
def mid_common(mid):
    m=minted.get(mid)
    if m and m.get("discipline") and disc2code.get(m["discipline"]): return disc2code[m["discipline"]], "minted"
    return mid.split(" ")[0], "prefix"
targets={}
for o in scan:
    cu=o["code"].upper()
    if cu in ("PE","P.E.") and o["state"]>0: targets[(o["slug"],o["code"])]=("PE","KINE")
    if o["slug"]=="antelope_valley" and cu=="CA": targets[(o["slug"],o["code"])]=("CA","ITIS")
    if o["slug"]=="madera" and cu=="PLS": targets[(o["slug"],o["code"])]=("PLS","HORT")
    if o["slug"]=="modesto_junior" and cu=="PLSC": targets[(o["slug"],o["code"])]=("PLSC","HORT")
    if cu=="CHICANO": targets[(o["slug"],o["code"])]=("CHICANO","ETHN")
res=collections.defaultdict(collections.Counter); detail=[]; bycollege=collections.defaultdict(collections.Counter)
how=collections.Counter()
for r in st["rows"]:
    college=W.college_name(names[r[0]]); slug=slug_of.get(B.college_key(college))
    code=str(r[2]).strip()
    k=(slug,code)
    if k not in targets: continue
    grp,new=targets[k]
    res[grp]["courses"]+=1; bycollege[k]["courses"]+=1
    if r[6]!="C": res[grp]["noncredit"]+=1; bycollege[k]["noncredit"]+=1; continue
    res[grp]["credit"]+=1; bycollege[k]["credit"]+=1
    mid=mid_of.get((B.college_key(college), sd.map_key(code), B.num_key(r[3])))
    if not mid: res[grp]["credit_no_mid"]+=1; continue
    idp=mid.split(" ")[0]; mc,h=mid_common(mid); how[h]+=1
    if idp!=new:
        res[grp]["credit_mid_prefix_differs"]+=1; bycollege[k]["prefix_differs"]+=1
    if mc!=new:
        res[grp]["credit_mid_discipline_differs"]+=1; bycollege[k]["discipline_differs"]+=1
        detail.append(dict(group=grp,slug=slug,code=code,number=str(r[3]),title=str(r[4]),control=str(r[1]),mid=mid,mid_common=mc,id_prefix=idp,new=new))
    else: res[grp]["credit_mid_same_discipline"]+=1
for g,v in res.items(): print(g, dict(v))
print(how)
c=collections.Counter((x["group"],x["mid_common"]) for x in detail); print(sorted(c.items(), key=lambda t:-t[1]))
json.dump(dict(res={k:dict(v) for k,v in res.items()}, detail=detail, bycollege={"|".join(k):dict(v) for k,v in bycollege.items()}), open("/workspace/subjects/plo_crosscheck/refile_20261215/unfold_detail.json","w"), indent=0)
