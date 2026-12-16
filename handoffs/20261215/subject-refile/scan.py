import json, collections, os, sys
R="/workspace/courses-fold-spec/cpl-project-tracker"
L=json.load(open(R+"/kb/status/local_subject_titles.json"))
cols=L["columns"]; I={k:i for i,k in enumerate(cols)}
SW=json.load(open(R+"/kb/status/statewide_subject_codes.json"))
swc={x["code"]:x for x in SW["codes"]}
# rows per (slug, code) for the targets
want={"PE":"PEDS","P.E.":"PEDS","CA":None,"PLS":"LEGL","PLSC":"POLS","CHICANO":"ETHN"}
out=[]
for c in L["colleges"]:
    for r in c["rows"]:
        code=str(r[I["code"]]).strip().upper()
        if code in want:
            out.append(dict(slug=c["slug"], college=c["college"], code=r[I["code"]], title=r[I["printed_name"]], common=r[I["common"]], src=r[I["common_source"]],
                credit=r[I["credit_courses"]], nc=r[I["noncredit_courses"]], state=r[I["state_courses"]], side=r[I["side"]], dec=(r[I["decision"]] or {}).get("key")))
json.dump(out, open("/workspace/subjects/plo_crosscheck/refile_20261215/scan.json","w"), indent=0)
pe=[o for o in out if o["code"].upper() in ("PE","P.E.")]
print("PE rows", len(pe), collections.Counter((o["common"],o["src"]) for o in pe), "state courses", sum(o["state"] for o in pe), "credit", sum(o["credit"] for o in pe), "nc", sum(o["nc"] for o in pe))
for o in pe:
    if o["state"]==0 or o["nc"]: print("  note", o)
