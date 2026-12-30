# Fill the settled parts of the closing handoff (S880, Dec 30). The front page's three parts come from cp21_fill_front.py.
import json
P = '/tmp/claude-0/s/191517059510/scratchpad/cp21_args.json'
a = json.load(open(P, encoding='utf-8'))


def pr(n):
    return '[#%d](https://github.com/CPL-Initiative/cpl-project-tracker/pull/%d)' % (n, n)


a['sierra'] = ('runs from `main` with %s, deployed 8:22 AM PT, December 30; its quick test passed 119 checks.' % pr(5873))
a['display'] = ('Both are live: the display step wrote 2,858 of 2,858 at 8:12 AM PT, no errors.')
a['plo6'] = ('live 9:04 AM PT, read back row by row: 741 learning outcomes for 151 programs at 16 colleges, each copied from the '
             'college\'s own catalog page (%s, %s, receipts %s). 327 of the 500 programs that lacked them stay, at 48 colleges.'
             % (pr(5872), pr(5880), pr(5881)))
a['asks'] = ('all done. (1) The daily count of public questions is never refused, so no question passes uncounted (%s, live 8:22 AM PT). '
             '(2) Every Commons link opens with its heading in sight, 64 of 64 (%s). (3) The six exhibit titles accepted on December 26 '
             'drop *(Industry Certification)*, written 7:41 AM PT with an undo (%s). (4) The 37 course subjects are written, 21 and 16 '
             'as ruled, WELD M1137 still in Welding, with the receipt on %s (%s, %s).'
             % (pr(5873), pr(5877), pr(5874), pr(5837), pr(5875), pr(5879)))
a['smoke'] = ('**Two answer checks of Sierra\'s quick test are out of date** (7q and 7t in `chatbox/smoke_test.sh`): El Camino\'s Welding '
              'record passes every check now and states 26 to 28 units, and Cerritos\'s answer reads *34–38 units*. Both answers are right, '
              'so the checks change, not Sierra.')
a['flight'] = '''1. **After the site build of about 07:40Z, December 31** (the nightly job; nothing to start by hand):
   - The 507 missing courses (''' + pr(5869) + ''') and ENGL C1000E's own card join the Common Courses list. Then rebuild the program pages' file and start the display step: 115 programs gain about 201 *Adopt* chips.
   - Compare the live card with its receipt, `kb/migrations/2026-12-30_s880_engl_c1000e_own_card_receipt.json` (`live_read`).
   - The two courses whose subjects moved (KINE M1864, ENVR M1027) show under their new subjects, and the six exhibit titles leave *Another look*.
2. **Round 23 of the missing catalog records:** 29 programs filed and read, on `claude/missing-records-23-s880` (head `df84f6dfc8`), no pull request yet. Bring it onto today's `main`, run its tests, open the pull request, load each college after the merge, then the page file and the display step.
3. **Round 24:** 38 programs at 16 colleges, the brief and the list ready (`missing_24_list.tsv`).
4. **Round 7 of program outcomes:** the 327 that stay, at 48 colleges (`program_outcomes_7_open.json`).'''
a['letgo'] = '@@letgo'
a['open'] = []
json.dump(a, open(P, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('left:', [k for k, v in a.items() if isinstance(v, str) and v.startswith('@@')])
