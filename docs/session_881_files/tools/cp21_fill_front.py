# python3 cp21_fill_front.py <admin pr> <names live, PT> <wall live, PT> <order> : the front page's parts of the closing handoff
import json, sys
P = '/tmp/claude-0/s/191517059510/scratchpad/cp21_args.json'
n2, t1, t2, order = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
a = json.load(open(P, encoding='utf-8'))
pr = lambda n: '[#%s](https://github.com/CPL-Initiative/cpl-project-tracker/pull/%s)' % (n, n)
a['front'] = ('live. **College names** shows all 115 in small faint letters over the mountains, and **Bars** turns the same mountains into three '
              'rows of bars, by district and college, in the same three colors, with the same outline and details (%s, %s). **The wall:** CPL '
              'Pathways has the large window, the Credential Catalog and the CPL Fact Sheet join, and SkyView leaves the front page only; it '
              'stays in the menu, in search and at its address. **The Admin tab\'s *Front page* card** chooses what shows and in what order '
              '(%s, %s).' % (pr(5882), t1, pr(n2), t2))
a['front_plan'] = ('- **College names** and **Mountains / Bars** stand on the *See 2030* line and last only while the page is open (%s). Each bar row '
                   'has its own zero line and its own even scale, and the rows are never stacked: people and units do not add up. The districts come '
                   'from `kb/reference/funding_college_map.json`, never from `college_lookup.js`, which names ten of them wrong.\n'
                   '- **The bars look more uneven than the mountains** on purpose: the mountains keep small colleges in sight, the bars keep true '
                   'proportion.\n'
                   '- **What the wall shows** is one row of `cobi_nav` (kind `tab`, key `front-page`, the views in `orgs`), written by the Admin tab\'s '
                   '*Front page* card (%s). A place outside a reader\'s menu is skipped, so the public front shows only what the public may open. With '
                   'no row, or no answer in a second and a half, `WALL` in `cobi_front.js` hangs.' % (pr(5882), pr(n2)))
pr3 = pr(5884)
a['front'] = a['front'].replace('turns the same mountains into three rows of bars, by district and college, in the same three colors, with the same outline and details (',
    'turns the same mountains into one row of nested bars, by district and college: students in front, applied behind, transcribed at the back (').replace('**The wall:**',
    '**Averages:** 4.9 units applied and 2.4 transcribed per student stand under the two figures (nested bars, averages and the smaller names: %s, which merges on its own beside this handoff). **The wall:**' % pr3)
a['front_plan'] = a['front_plan'].replace("Each bar row has its own zero line and its own even scale, and the rows are never stacked: people and units do not add up.",
    "The bars stand in one row on one zero line (%s): transcribed at the back and widest, applied, then students in front, so all three always show. They overlap and are never stacked. Units share one scale, so the pale bar against the brown one shows how much applied credit is transcribed; students have their own." % pr3)
assert 'nested bars' in a['front'] and 'one zero line' in a['front_plan']
a['open'] = [5884]
a['order'] = order
json.dump(a, open(P, 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print('left:', [k for k, v in a.items() if isinstance(v, str) and v.startswith('@@')])
