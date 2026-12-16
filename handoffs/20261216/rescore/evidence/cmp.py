import json, sys
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
common = set(a) & set(b)
down = [i for i in common if b[i] < a[i] - 1e-9]; up = [i for i in common if b[i] > a[i] + 1e-9]
print(sys.argv[3], "common", len(common), "only_base", len(set(a)-set(b)), "only_new", len(set(b)-set(a)), "down", len(down), "up", len(up), down[:10])
