# hunt_merge.py <worktree>: during a merge of origin/main, writes kb/reference/area_hunt_seeds.json as main's file plus this branch's own rows and edits.
import json, subprocess, sys
W = sys.argv[1]; P = 'kb/reference/area_hunt_seeds.json'
g = lambda *a: subprocess.check_output(['git', '-C', W] + list(a))
ours = json.loads(g('show', 'HEAD:' + P)); raw = g('show', 'origin/main:' + P).decode(); main = json.loads(raw)
base = json.loads(g('show', g('merge-base', 'HEAD', 'origin/main').decode().strip() + ':' + P))
form = next((i, a, e) for i in (1, 2, None) for a in (False, True) for e in ('\n', '') if json.dumps(main, ensure_ascii=a, indent=i) + e == raw)
B = {r['id']: r for r in base['rows']}; M = {r['id']: k for k, r in enumerate(main['rows'])}; O = {r['id']: r for r in ours['rows']}
new = [i for i in O if i not in B]; ch = [i for i in O if i in B and O[i] != B[i]]; gone = [i for i in B if i not in O]
clash = [i for i in ch if i in M and main['rows'][M[i]] != B[i]] + [i for i in new if i in M and main['rows'][M[i]] != O[i]]
assert not clash, ('changed on both sides', clash)
for i in ch:
    main['rows'][M[i]] = O[i]
for i in gone:
    main['rows'] = [r for r in main['rows'] if r['id'] != i]
have = {r['id'] for r in main['rows']}
main['rows'] += [O[i] for i in new if i not in have]
for k in ours:
    if k == 'rows' or not isinstance(ours[k], list) or ours[k] == base.get(k):
        continue
    add = [x for x in ours[k] if x not in base.get(k, []) and x not in main.get(k, [])]
    main.setdefault(k, []).extend(add); print('list', k, '+', len(add))
open(W + '/' + P, 'w', encoding='utf-8').write(json.dumps(main, ensure_ascii=form[1], indent=form[0]) + form[2])
sys.path.insert(0, W + '/kb')
import hunt_rows  # its save() counts the totals again and keeps the file's form
hunt_rows.save(hunt_rows.load(W + '/' + P), W + '/' + P)
print('new', len(new), 'changed', len(ch), 'gone', len(gone), 'rows now', len(main['rows']))
