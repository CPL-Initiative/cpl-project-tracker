import json, glob, re, common as K
for slug in ('los_angeles_valley','porterville'):
    rows=[]
    for f in sorted(glob.glob(K.REPO+'kb/program_requirements_college/%s/records/*.json'%slug)):
        d=json.load(open(f)); p=((d.get('record') or {}).get('program') or {})
        if not p.get('outcomes'): rows.append((d['control_number'],d['title'],d['award'][:40],d['source_url'],len((d.get('record') or {}).get('blocks') or []),p.get('section_heading')))
    print(slug,len(rows))
    for r in rows: print('  ',r)
