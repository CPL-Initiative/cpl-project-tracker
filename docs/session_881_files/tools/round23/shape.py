"""shape.py CN...: a filed record's outline and its fixture lines, cut short"""
import json,sys
R='/tmp/claude-0/s/191517059510/scratchpad/elumen2/'
P=json.load(open(R+'tests/fixtures/missing_records_s880r_pages.json'))['programs']
cut=int(sys.argv[1]); lo,hi=int(sys.argv[2]),int(sys.argv[3])
for cn in sys.argv[4:]:
    p=P[cn]; d=json.load(open(R+'kb/program_requirements_college/%s/records/%s.json'%(p['slug'],cn)))
    r=d['record']; g=r['program']
    print('==',cn,d['title'],'|',d['award'],'|',g['section_heading'],'| total',g['total_units'],'| deg',g['degree_total'],'ge',g['ge_units'],'el',g['degree_elective_units'],'| out',len(g['outcomes']),'| car',g['careers'],'| lines',len(p['lines']))
    if lo==0:
        for b in r['blocks']:
            print('   ',b['name'][:100],'|',b['rule'],b['minimum'],b['stated'],b['option_group'],len(b['courses']),[c['code']+(('/'+'/'.join(a['code'] for a in c['alternatives'])) if c['alternatives'] else '') for c in b['courses']][:6])
    for i,x in enumerate(p['lines'][lo:hi],lo): print(i,repr(x[:cut]))
