"""pr_tests.md: the Tests section, its figures read from the logs of the runs."""
import json, re
S = '/tmp/claude-0/s/191517059510/scratchpad/'
W = S + 'missing21/'
R = S + 'ladders/'
M = json.load(open(R + 'kb/program_requirements_college/hand_filed_20261230_missing_21.json'))
recs = [json.load(open(R + 'kb/program_requirements_college/%s/records/%s.json' % (s, r['control_number'])))['record'] for s, c in M['colleges'].items() for r in c['records']]
entries = sum(1 + len(c.get('alternatives') or []) for r in recs for b in r['blocks'] for c in b['courses'])
outcomes = sum(len(r['program']['outcomes']) for r in recs); careers = sum(len(r['program']['careers']) for r in recs)
assert (entries, outcomes, careers) == (1004, 84, 30), (entries, outcomes, careers)
def runs(p, stop='done'):
    t = open(p).read().split('\n'); assert stop in t, p
    x = [m for m in (re.match(r'(\d+) (\d+)s (\S+)', l) for l in t) if m]
    assert all(m.group(1) == '0' for m in x), [m.group(0) for m in x if m.group(1) != '0']
    return [m.group(3) for m in x]
before, after, js = runs(W + 'logs/lane1.txt'), sorted(set(runs(W + 'logs/lane3.txt')) | set(runs(W + 'logs/more3.txt'))), runs(W + 'logs/js_all3.txt')
assert open(W + 'logs/gen3.log').read().rstrip().endswith('exit 0') and set(after) <= set(before)
one = open(W + 'logs/lane3.txt.one').read()
whole = re.search(r'\n(\d+) checks, 0 failed\s*$', one).group(1)
words = re.findall(r'(\d+) checks?, 0 failed', one)
rnd = re.search(r'(?s).*?(\d+) checks, 0 failed', one)
s880 = one.split('tests/catalog_check_round_s880_test.py passes')[0]
rchecks = len(re.findall(r'(?m)^ok ', s880))
page = json.loads(re.search(r'"inputs": (\{.*?\n  "records": \d+)', open(R + 'cpl_pathways_roep_data.js').read(9000), re.S).group(1) + '}')
build = re.search(r'"build": "(\w+)"', open(R + 'cpl_pathways_roep_data.js').read(3000)).group(1)
mut = open(W + 'logs/mutate_round.txt').read(); assert 'all as wanted' in mut
print(len(before), len(after), len(js), whole, rchecks, page['records'], build, words[-6:])
text = '\n'.join([
    "- `tests/missing_records_s880w_test.py` reads the 21 records a second time from the printed lines, with a reader for each college that knows nothing of the record: {:,} course entries, {} outcomes and {} careers agree. Each of 17 kinds of spoiled copy goes red. 21 checks, 0 failed. Its last part reads the two mended records the same way, and each kind of check in it was seen red on the fault it stands for.".format(entries, outcomes, careers),
    "- `tests/catalog_check_round_s880_test.py` pins this round: 42 programs, one verdict each, and the 21 records post once. The clauses this round added were each seen red with their ground taken out.",
    "- `tests/catalog_check_round_test.py` ran with every round's own test: %s checks, 0 failed." % whole,
    "- `main` is merged in at `6f1324fd04`, with the loader's fix (#5854) and round 20 (#5855), and every round stands on each shared list. The pathways, the subject listing, the certifications, the outcome rechecks and the page's display data are built again from the merged tree, and `scripts/check_generated.sh` finds each one current. The display data is build `%s`, %s records: the 20,665 of `main` and these 21." % (build, format(page['records'], ',')),
    "- The other tests that name these colleges, or that read the round, batch, record, page and Commons files, passed here: %d Python files and %d page tests. After the last change, the correction of 30354, the %d Python files that read the records, the round, the batch or the built files ran again, and so did the page tests. The other %d ran before `main` was merged in." % (len(before), len(js), len(after), len(before) - len(after)),
    "- This change adds data and no page code, so the accessibility check did not run."])
open(W + 'work/pr_tests.md', 'w', encoding='utf-8').write(text + '\n'); print(text)
