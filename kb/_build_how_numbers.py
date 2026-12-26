#!/usr/bin/env python3
"""The figures in the database view of College Collections (Sam, 2026-12-26: "add in any metrics to dba view ... how many sessions we've run").

Counted at every publish from what main holds, and never committed, as kb/_build_session_spend.py is. No figure is typed on the page: with no
file, the view leaves the band out.

    python3 kb/_build_how_numbers.py --out _site/kb/status/how_numbers.json [--merged N]
"""
import argparse
import datetime
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def build(root=ROOT, merged=None, now=None):
    live = json.load(open(os.path.join(root, 'kb', 'status', 'commons_data.json'), encoding='utf8'))['live']['statewide']
    hand = [int(m.group(1)) for m in (re.search(r'session_(\d+)_handoff\.md$', f) for f in glob.glob(os.path.join(root, 'docs', 'session_*_handoff.md'))) if m]
    rulings = open(os.path.join(root, 'docs', 'reference', 'sam_rulings.md'), encoding='utf8').read()
    tests = len(glob.glob(os.path.join(root, 'tests', '*.test.js'))) + len(glob.glob(os.path.join(root, 'tests', '*_test.py')))
    rows = [
        ('colleges', (live.get('registry') or {}).get('catalog_link'), 'colleges with published catalogs on file'),
        ('outcomes', (live.get('outcomes') or {}).get('slo_courses'), 'local courses with faculty-written learning outcomes'),
        ('links', (live.get('program_courses') or {}).get('rows'), 'connections between programs and courses'),
        ('rulings', len(re.findall(r'^\| 20\d\d-\d\d-\d\d \|', rulings, re.M)), 'rulings recorded in the person\u2019s own words'),
        # session N writes the handoff for session N + 1, so the highest handoff names the session that comes next
        ('sessions', max(hand) - 1 if hand else None, 'working sessions with Claude Code'),
        ('merged', merged, 'changes tested and merged') if merged else ('tests', tests, 'test files run to protect each change'),
    ]
    at = (now or datetime.datetime.now(datetime.timezone.utc)).strftime('%Y-%m-%dT%H:%M:%SZ')
    return {'schema': 1, 'counted_at': at, 'rows': [{'id': i, 'n': n, 'says': w} for i, n, w in rows if isinstance(n, int) and n > 0]}


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--out', required=True)
    a.add_argument('--merged', type=lambda v: int(v) if v.strip().isdigit() else None, default=None)
    o = a.parse_args()
    d = build(merged=o.merged)
    os.makedirs(os.path.dirname(os.path.abspath(o.out)), exist_ok=True)
    json.dump(d, open(o.out, 'w', encoding='utf8'), ensure_ascii=False)
    print('how numbers:', ', '.join('%s %s' % (r['id'], format(r['n'], ',')) for r in d['rows']))
