# The last changes to the closing checkpoint (S880, Dec 30, 11 AM PT). Run once.
import json
S = '/tmp/claude-0/s/191517059510/scratchpad/'
p = S + 'cp21.py'; s = open(p, encoding='utf-8').read()
a = 's = s[:k] + """| 2026-12-30 | "can you add a toggle to show all the college names'
assert s.count(a) == 1 and 'once those are live' not in s
rows = ('| 2026-12-30 | "can we nest the bars in each other the way the mountains are? so there\'s just one row of bars" · "smallest a11y font '
        'allowable for the college names when they\'re all showing" · "Put the nested bars live and show the average per student applied and '
        'transcribed units under the headline number along with what\'s there now" · "once those are live, go ahead with the closing handoff" | '
        'Typed in session, S880, about 9:56 to 10:28 AM PT, on pictures of the front page | Each college is one column of three nested bars on one '
        'zero line; units share one scale and students have their own. The names are 10 px on a computer and 11 px on a phone. *4.9 per student* and '
        '*2.4 per student* stand under the two unit figures. '
        '`r-front-page-bars-nested-in-one-row-sam-2026-12-30` `r-front-page-college-names-smallest-size-sam-2026-12-30` '
        '`r-front-page-averages-per-student-sam-2026-12-30` | |\n')
s = s.replace(a, 's = s[:k] + """' + rows + a[len('s = s[:k] + """'):])
open(p, 'w', encoding='utf-8').write(s)

p = S + 'cp21_fill_front.py'; s = open(p, encoding='utf-8').read()
a = "a['order'] = order"
assert s.count(a) == 1
s = s.replace(a, """pr3 = pr(5884)
a['front'] = a['front'].replace('turns the same mountains into three rows of bars, by district and college, in the same three colors, with the same outline and details (',
    'turns the same mountains into one row of nested bars, by district and college: students in front, applied behind, transcribed at the back (').replace('**The wall:**',
    '**Averages:** 4.9 units applied and 2.4 transcribed per student stand under the two figures (nested bars, averages and the smaller names: %s, which merges on its own beside this handoff). **The wall:**' % pr3)
a['front_plan'] = a['front_plan'].replace("Each bar row has its own zero line and its own even scale, and the rows are never stacked: people and units do not add up.",
    "The bars stand in one row on one zero line (%s): transcribed at the back and widest, applied, then students in front, so all three always show. They overlap and are never stacked. Units share one scale, so the pale bar against the brown one shows how much applied credit is transcribed; students have their own." % pr3)
assert 'nested bars' in a['front'] and 'one zero line' in a['front_plan']
a['open'] = [5884]
""" + a)
open(p, 'w', encoding='utf-8').write(s)

p = S + 'cp21_args.json'; a = json.load(open(p, encoding='utf-8'))
a['hh'] = '19:20'; a['pt'] = '11:20 AM'
a['letgo'] = ('Every pull request subscription (#5884 and this one merge by themselves), the watch on the front page\'s mock, and every background job '
              'and helper. No check-in or reminder of this session is left. The CPL Queue routine runs on its own schedule. **On your first turn, look '
              'that #5884 has merged and that the front page shows one row of nested bars** (Bars, above the mountains on the right). Two looks this '
              'session could not make: a save from the Admin tab\'s *Front page* card, which Sam may try, and College Collections missing from the '
              'wall of a visitor who has not signed in.')
json.dump(a, open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('ok')
