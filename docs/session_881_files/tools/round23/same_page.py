"""read-only: the records whose own heading is the exact title and award of another program of the college, and not their own, that names_another does not name"""
import collections, glob, json, os, sys
os.chdir('/tmp/claude-0/s/191517059510/scratchpad/elumen2'); sys.dont_write_bytecode = True; sys.path.insert(0, 'kb')
import _program_confidence_bar as B
import _program_requirements_score as S
found, named, n = [], 0, 0
for d in sorted(glob.glob('kb/program_requirements_college/*/')):
    slug = d.split('/')[-2]
    src = d + 'sources.json'
    if not os.path.exists(src):
        continue
    E = json.load(open(src)); E = E if isinstance(E, list) else E.get('programs') or []
    H = B.url_holders(E)
    recs = {}
    for f in glob.glob(d + 'records/*.json'):
        r = json.load(open(f)); recs[str(r.get('control_number'))] = r
    titles = [(cn, r['title'], r['award']) for cn, r in recs.items()]
    for cn, r in recs.items():
        head = ((r.get('record') or {}).get('program') or {}).get('section_heading') or ''
        n += 1
        if not head or B.exact_label(r['title'], head, r['award']):
            continue
        if B.names_another(r, H):
            named += 1
            continue
        own = {B._label_words(r['title'])}
        for c2, t2, a2 in titles:
            if c2 != cn and B._label_words(t2) not in own and B.exact_label(t2, head, a2) and S.award_type(a2) == S.award_type(r['award']) and recs[c2].get('source_url') == r.get('source_url') and B.exact_label(t2, ((recs[c2].get('record') or {}).get('program') or {}).get('section_heading') or '', a2):
                same = [x for x in r['record']['program'].get('outcomes') or [] if x in (recs[c2]['record']['program'].get('outcomes') or [])]
                found.append((slug, cn, r['title'], c2, t2, len(same), len(r['record']['program'].get('outcomes') or []), '#page' in (r.get('source_url') or ''), (r.get('score') or {}).get('pass')))
                break
print(n, 'records read;', named, 'named by the rule;', len(found), 'share the page of a program whose exact title is their heading')
print(collections.Counter(bool(x[5] and x[5] == x[6]) for x in found), collections.Counter(x[7] for x in found))
for x in found: print('  ', x)
