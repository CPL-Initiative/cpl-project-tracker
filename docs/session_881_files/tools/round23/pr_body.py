"""missing21/pr_body.md: the pull request's text; its tables are read from the round file and the records.
Usage: pr_body.py TESTS_FILE (the lines of the Tests section, written after the runs)."""
import collections, json, re, sys
W = '/tmp/claude-0/s/191517059510/scratchpad/missing23/'
REPO = '/tmp/claude-0/s/191517059510/scratchpad/elumen2/'
FILE = 'kb/reference/programs/catalog_check_round_s880w_2026-12-30.json'
SHORT = (('las_positas', 'Las Positas'), ('lemoore', 'Lemoore'), ('los_angeles_valley', 'Los Angeles Valley'), ('los_medanos', 'Los Medanos'), ('merced', 'Merced'), ('porterville', 'Porterville'))
rows = collections.defaultdict(list)
for r in json.load(open(REPO + FILE))['programs']:
    rows[r['slug']].append(r)
assert set(rows) == {s for s, _ in SHORT} and all(len(v) == 7 for v in rows.values())
kind = lambda r: ('filed' if r.get('record') else 'left') if r['answer'] == 'a' else 'retired' if r['verdict'] == 'RETIRED' else r['answer']
n = {s: collections.Counter(kind(r) for r in v) for s, v in rows.items()}
filed = [r for s, _ in SHORT for r in rows[s] if r.get('record')]
conf = lambda r: r['record']['confidence']
say = lambda names: names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1]
BULLETS = json.load(open(W + 'work/pr_bullets.json'))
M = json.load(open(REPO + 'kb/program_requirements_college/hand_filed_20261230_missing_21.json'))
A = json.load(open(REPO + 'kb/program_requirements_college/reread_20261230_own_entry.json'))
line = A['colleges']['las_positas']['reread']
assert len(filed) == M['records'] == 21 and M['public'] == 20 and not any(n[s]['left'] or n[s]['d'] for s in n) and [(r['cn'], conf(r)) for r in filed if conf(r) < 80] == [('30354', 60)] and all(r['verdict'] == 'EXACT' for r in filed)
out = ['## Summary', '',
       "42 active programs at six colleges, seven each at Las Positas College, Lemoore College, Los Angeles Valley College, Los Medanos College, Merced College and Porterville College, have no catalog record in COBI. This gives each one a verdict from its "
       "college's 2026-27 catalog, and files a record, ready to load, for each of the 21 the catalogs print. It serves the missing pieces run (Sam, December 26, 2026: *\"I would like to make another run at the "
       "missing pieces of our college collections next\"*). It also mends two older records at Las Positas College.", '']
out += ['| Verdict | %s |' % ' | '.join(x for _, x in SHORT), '|---|%s' % ('---|' * len(SHORT))]
for a, words in (('filed', 'Printed; its record is filed here'), ('b', 'Printed under another state number, which holds a record'), ('retired', 'Retired for Cal-GETC'),
                 ('c', 'Not in the 2026-27 catalog'), ('d', 'Could not be read')):
    out.append('| %s | %s |' % (words, ' | '.join(str(n[s][a]) for s, _ in SHORT)))
out += ['', '21 records are filed: %s. Each prints under its own title and award. *Occupational Safety and Health* (30354), the one at 60, loads with the others and shows with a low bar and a flag.' % say(['%d at %d' % (k, c) for c, k in sorted(collections.Counter(conf(r) for r in filed).items(), reverse=True)]), '',
        '| College | State number | Program | Award | Courses listed | Confidence |', '|---|---|---|---|---|---|']
for s, x in SHORT:
    for r in sorted((r for r in rows[s] if r.get('record')), key=lambda r: (-conf(r), r['cn'])):
        d = json.load(open(REPO + r['record']['file']))['record']
        k = len({e['code'] for b in d['blocks'] for c in b['courses'] for e in [c] + c['alternatives']})
        a = (r['award'] or 'Noncredit').split(' requiring')[0].split(':')[0].rstrip('.')
        out.append('| %s | %s | %s | %s | %d | %d |' % (x, r['cn'], ' '.join(r['title'].split()), a, k, conf(r)))
out.append('')
for s, _ in SHORT:
    out += ['- ' + b for b in BULLETS[s]]
out += ['- ' + BULLETS['mended'][0], '', '  ```', '  ' + line, '  ```', '']
out += ['- ' + b for b in BULLETS['all']]
out += ['', "**Not loaded by this change.** The batch's manifest holds its load command, one for each of the six colleges, and its one-line undo: `kb/program_requirements_college/hand_filed_20261230_missing_21.json`. "
        "After the loads and the re-read line above, the display is built again in its own change (`python3 kb/_build_roep_display.py`) and applied with `step=display`.", '',
        "The verdicts are in `%s`." % FILE, '', '## Tests', '',
        open(sys.argv[1], encoding='utf-8').read().rstrip(), '', '🤖 Generated with [Claude Code](https://claude.com/claude-code)', '', 'https://claude.ai/code/session_01Rvwe2UaMAdgvtiW7Xsxb43']
text = '\n'.join(out) + '\n'
assert not re.search(r'\S+@\S+', text)
open(W + 'pr_body.md', 'w', encoding='utf-8').write(text)
print(text)
