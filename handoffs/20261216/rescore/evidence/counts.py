import json, sys, csv
from collections import defaultdict
snap, audit, label = sys.argv[1], sys.argv[2], sys.argv[3]
sys.path.insert(0, snap + "/kb")
import _flags
fl = _flags.load_flags(snap)
d = json.load(open(audit))
best, tags = {}, defaultdict(set)
for c in d["rows"]:
    i = c["id"]; tags[i].update(c["tags"])
    if i not in best or c["fts"] > best[i]: best[i] = c["fts"]
cnt = [i for i in best if fl.counted(i)]
tier = lambda f: "ready" if f >= 0.85 - 1e-9 else "needs_review" if f >= 0.65 - 1e-9 else "needs_repair" if f >= 0.40 - 1e-9 else "not_ready"
print(label, json.dumps({"counted": len(cnt), "at_85": sum(best[i] >= 0.85 - 1e-9 for i in cnt), "at_90": sum(best[i] >= 0.90 - 1e-9 for i in cnt),
  "needs_repair": sum(tier(best[i]) == "needs_repair" for i in cnt), "stats": d["stats"]["faculty_readiness"]}))
json.dump({i: best[i] for i in cnt}, open(sys.argv[4], "w"))
