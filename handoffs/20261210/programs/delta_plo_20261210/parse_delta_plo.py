"""Parse Delta's 2026-27 Program Learning Outcomes book text into one row per program per outcome."""
import re, json, sys, csv
src = sys.argv[1]
lines = open(src, encoding='utf-8').read().split('\n')
page = 1
dept = None
progs = []
cur = None
started = False
dept_counts = {}
pending_heading = False
for i, raw in enumerate(lines):
    l = raw.replace('\x0c', '')
    s = l.strip()
    m = re.search(r'Page (\d+) of 43', s)
    if m:
        page = int(m.group(1)) + 1
        continue
    if not started:
        if s == 'ACCOUNTING' and page >= 4:
            started = True
        else:
            continue
    if not s:
        continue
    if re.match(r'^\d+ Programs?$', s):
        dept_counts[dept] = int(s.split()[0]); pending_heading = False
        continue
    if '—' in s and not s.startswith('•'):
        title, award = [x.strip() for x in s.split('—', 1)]
        cur = {'dept': dept, 'title_printed': title, 'award_printed': award, 'page': page, 'line': i + 1, 'outcomes': []}
        progs.append(cur); pending_heading = False
        continue
    if s.startswith('•'):
        cur['outcomes'].append({'text': s.lstrip('• ').strip(), 'page': page})
        continue
    # heading line wrapped award continuation ("Achievement", "Degree") right after a heading
    if cur is not None and not cur['outcomes'] and s in ('Achievement', 'Degree', 'Completion', 'Competency'):
        cur['award_printed'] += ' ' + s
        continue
    # department heading: all caps, before any bullet of a program? Department headings are uppercase and followed by 'N Programs'
    nxt = ''
    for j in range(i + 1, len(lines)):
        if lines[j].strip():
            nxt = lines[j].strip(); break
    if re.match(r'^\d+ Programs?$', nxt) and '—' not in s:
        dept = s; cur = None
        continue
    # continuation of the current outcome
    if cur is not None and cur['outcomes']:
        cur['outcomes'][-1]['text'] += ' ' + s
        continue
    print('UNPLACED', page, i + 1, repr(s))
json.dump({'programs': progs, 'dept_counts': dept_counts}, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
print('programs', len(progs), 'outcomes', sum(len(p['outcomes']) for p in progs), 'depts', len(dept_counts), 'dept sum', sum(dept_counts.values()))
print('programs with no outcomes', [p['title_printed'] for p in progs if not p['outcomes']])
