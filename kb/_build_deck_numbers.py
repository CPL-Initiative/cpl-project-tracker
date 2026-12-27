#!/usr/bin/env python3
"""The counted figures of the College Collections slide deck (Sam, 2026-12-26: each raw total beside its consolidated count).

Counted at every publish from what main holds, and never committed, as kb/_build_how_numbers.py is. The words live here and every number in
them is counted, so none is typed. A figure whose source is missing is left out and named in the run's log, never written as zero.

  pairs     a raw total beside the count it comes down to. "Consolidated" is said only where a common list exists: courses and subjects.
  outcomes  students, units and dollars from the daily read of the MAP dashboard, unrounded.
  cards     the number seven lists show on their tabs to a signed-in person, so a visitor sees the same number. Each is counted from the file
            its list reads, by its loader's own rule in commons_canonical_lists.js: a rule changed there is changed here too.

    python3 kb/_build_deck_numbers.py --out _site/kb/status/deck_numbers.json
"""
import argparse
import collections
import datetime
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUS = 'kb/status/commons_data.json'
REGISTRY = 'kb/status/canonical_lists_registry.json'
HANDBOOK = 'kb/reference/mq_handbook_20th.json'


def read(root, rel):
    """A committed file's data: JSON, or a script that assigns one object."""
    with open(os.path.join(root, rel), encoding='utf8') as f:
        s = f.read()
    return json.loads(s[s.index('{', s.index('=')):s.rindex('}') + 1] if rel.endswith('.js') else s)


def maybe(what, get):
    """What get() finds, or None with the reason in the log: a source that is missing or changed costs its own figure and nothing else."""
    try:
        return get()
    except Exception as e:
        print('left out: %s (%s: %s)' % (what, type(e).__name__, e))


def counted(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and n > 0


def words(text, *counts):
    """The sentence with its counts in it, or None while one is missing, so no sentence is shown with a gap."""
    return text % tuple(format(n, ',') for n in counts) if all(map(counted, counts)) else None


def oldest(*stamps):
    """A pair is only as fresh as its oldest source. The sources write their time four ways; a day alone is put at noon UTC, which is the same
    day in California, so a page that shows the day shows the right one."""
    found = [re.match(r'(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(:\d\d)?)?', str(s or '')) for s in stamps]
    return min(('%sT%s%sZ' % (m[1], m[2] or '12:00', m[3] or ':00') for m in found if m), default=None)


def totals(root):
    """The totals only the database holds, as the live counts last read them (kb/_commons_data_live.py)."""
    return read(root, STATUS)['live']['statewide']['totals']


def courses(root):
    t, common = totals(root), read(root, 'unified_courses_data.js')
    ids = collections.defaultdict(set)   # sets, because an id can hold two rows
    for r in common['rows']:
        ids[r['id_system']].add(r['id'])
    parts = [ids[k] for k in ('C-ID', 'CCN-ID', 'M-ID')]

    def covered():
        members = read(root, 'unified_courses_members.js')['members']
        return len({m['cn'] for i in set().union(*parts) for m in members.get(i) or []})   # a control number is one course, however many hold it
    return {'name': 'Courses', 'raw': t['local_courses'], 'raw_says': 'local courses in the state inventory (COCI)', 'joins': 'consolidated to',
            'n': sum(map(len, parts)) if all(parts) else None, 'says': 'common courses',   # a kind that vanished is a changed file, not a smaller list
            'detail': words('C-ID %s, CCN %s and M-ID %s, covering %s local courses', *map(len, parts),
                            maybe('the local courses covered', covered)),
            'target': maybe('the courses target', lambda: read(root, 'kb/reference/deck_targets.json')['targets']['courses']['words']),
            'source': 'State course inventory (COCI) and the common course list', 'read_at': oldest(t['read_at'], common['generated_at'])}


def subjects(root):
    local, common = read(root, 'kb/status/statewide_subject_codes.json'), read(root, 'kb/discipline_canonical_subj4.json')
    edition = re.search(r'(\d+\w\w)\.json$', HANDBOOK)[1]   # the file is named for its edition
    disciplines = maybe('the Minimum Qualifications disciplines', lambda: read(root, HANDBOOK)['count'])
    return {'name': 'Subjects', 'raw': local['totals']['codes'], 'raw_says': 'local subject codes', 'joins': 'consolidated to',
            'n': len(common['disciplines']), 'says': 'common subjects',
            'detail': words('%s disciplines in the ' + edition + ' edition of Minimum Qualifications', disciplines),
            'source': 'State course inventory (COCI) and the common subject list',
            'read_at': oldest(local['_sources']['state_list_built_at'], common['_synced_at'])}


def programs(root):
    c = read(root, STATUS)['catalog_coverage']
    n = c['statewide']['fields']['programs']
    return {'name': 'Programs', 'raw': c['statewide']['coci_active'], 'raw_says': 'programs active in COCI', 'joins': 'requirements collected for',
            'n': n['collected'], 'says': 'programs', 'detail': words('%s programs offered. A common program list comes later.', n['needed']),
            'source': 'State program inventory (COCI) and college catalogs', 'read_at': oldest(c['read_at'], c['census_at'])}


def slos(root):
    t = totals(root)
    return {'name': 'Student learning outcomes', 'raw': t['slo_statements'], 'raw_says': 'local learning outcome statements',
            'joins': 'distinct by wording', 'n': t['slo_wordings'], 'says': 'statements',
            'detail': words('From %s courses at %s colleges. Consolidation to basic forms comes next.', t['slo_courses'], t['slo_colleges']),
            'source': 'Course outlines and catalogs published by the colleges', 'read_at': oldest(t['read_at'])}


def plos(root):
    t = totals(root)
    return {'name': 'Program learning outcomes', 'raw': t['plo_statements'], 'raw_says': 'local program outcome statements',
            'joins': 'distinct by wording', 'n': t['plo_wordings'], 'says': 'statements',
            'detail': words('From %s programs at %s colleges. Consolidation to basic forms comes next.', t['plo_programs'], t['plo_colleges']),
            'source': 'College catalogs', 'read_at': oldest(t['read_at'])}


def ppm(root):
    held = read(root, REGISTRY)
    return {'name': 'Program Pathways Mapper', 'n': len(held['ppm']['R']),
            'says': words('of %s colleges with a Program Pathways Mapper on file', read(root, STATUS)['statewide']['colleges']),
            'source': 'Program Pathways Mapper member list and college websites', 'read_at': oldest(held['_as_of'])}


def outcomes(root):
    d = read(root, 'live_metrics.json')
    raw = d['raw']
    rows = [
        ('students', raw.get('Students'), 'students served', None),
        ('units', raw.get('Units'), 'units students are eligible for', None),
        ('transcribed', raw.get('TranscribedUnits'), 'units transcribed', None),
        ('savings', raw.get('Savings'), 'estimated savings', 'dollars'),
        ('impact', raw.get('YearImpact'), 'estimated 20-year economic impact', 'dollars'),
        ('active_colleges', d.get('active_college_count'), words('of %s colleges active', d.get('college_count')), None),
    ]
    return [dict({'id': i, 'n': n, 'says': w}, **({'unit': u} if u else {}), read_at=d['scraped_at']) for i, n, w, u in rows if counted(n) and w]


def exhibits(root):
    """The reference's titles. The titles waiting for a person stand beside the list and are not in its count."""
    d = read(root, 'kb/unified_titles.json')
    return len({r['unified_title'] for k, r in d.items() if not k.startswith('_') and isinstance(r, dict) and r.get('unified_title')})


def credentials(root):
    """The catalog's rows, the reference's ASE titles, and each credential a learning partner names that no single row already carries."""
    names = [c.get('name') or c.get('id') or '' for c in read(root, 'kb/it_ai_credential_catalog.json')['credentials']]
    ref, offers = read(root, 'kb/exhibits_related.json'), read(root, 'kb/caep_offerings.json')
    ase = re.compile('Automotive Service Excellence', re.I)
    names += [t[0] for t in ref['titles'] if t[4] == 0 and t[1] is not None and ase.search(ref['issuers'][t[1]] or '')]
    fields, tables = offers['fields'], offers['tables']
    rows = [{f: tables[f][v] if f in tables else v for f, v in zip(fields, r)} for r in offers['rows']]
    taught = {c for r in rows if r['taught_by'] != 'national_online_catalog' for c in r['credentials']}   # resold listings are left out
    had = collections.Counter(n.strip().lower() for n in names)
    return len(names) + sum(had[c.strip().lower()] != 1 for c in taught)


CARDS = {
    'exhibits': exhibits,
    'crs': lambda root: len(read(root, 'kb/cr_reference_worklist.json')['groups']),
    'credentials': credentials,
    'skills': lambda root: len({line[0] for r in read(root, 'library/adopt/credential_skills.json')['skills'].values()
                                for line in r.get('s') or [] if line and str(line[0] or '').strip()}),
    'agency_issuers': lambda root: len(read(root, REGISTRY)['agency_issuers']['R']),
    'training_agencies': lambda root: len(read(root, REGISTRY)['training_agencies']['R']),
    'connections': lambda root: len(read(root, 'kb/status/cdc_integrations.json')['integrations']),
}


def build(root=ROOT, now=None):
    pairs = []
    for count in (courses, subjects, programs, slos, plos, ppm):
        p = maybe('the pair ' + count.__name__, lambda: count(root))
        # A total below its own count is a table caught in the middle of a load, so that pair waits for the next read too.
        if p and p['says'] and counted(p['n']) and ('raw_says' not in p or counted(p['raw']) and p['raw'] >= p['n']):
            pairs.append({'id': count.__name__, **{k: v for k, v in p.items() if v is not None}})
        elif p:
            print('left out: the pair %s (a figure is missing, or the total is below its count)' % count.__name__)
    cards = {k: maybe('the card ' + k, lambda: count(root)) for k, count in CARDS.items()}
    at = (now or datetime.datetime.now(datetime.timezone.utc)).strftime('%Y-%m-%dT%H:%M:%SZ')
    return {'schema': 1, 'counted_at': at, 'pairs': pairs, 'outcomes': maybe('the outcomes', lambda: outcomes(root)) or [],
            'cards': {k: n for k, n in cards.items() if counted(n)}}


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--out', required=True)
    o = a.parse_args()
    d = build()
    os.makedirs(os.path.dirname(os.path.abspath(o.out)), exist_ok=True)
    json.dump(d, open(o.out, 'w', encoding='utf8'), ensure_ascii=False)
    print('deck numbers:', ', '.join('%s %s' % (r.get('id'), format(r['n'], ',')) for r in d['pairs'] + d['outcomes']),
          '| cards:', ', '.join('%s %s' % (k, format(n, ',')) for k, n in d['cards'].items()))
