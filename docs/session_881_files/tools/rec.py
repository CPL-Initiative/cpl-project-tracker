import json,sys
for a in sys.argv[1:]:
    d=json.load(open('kb/program_requirements_college/%s/records/%s.json'%tuple(a.split('/')))); r=d['record']; p=r['program']; h=d.get('hand_filed') or {}
    t=p.get('total_units') or {}
    print('##',a,'|',d['title'],'|',d.get('award'),'| conf',h.get('confidence'),'|',p.get('section_heading'),'|',t.get('min'),t.get('max'),'|',d['source_url'][-80:])
    print('   why:',(h.get('match_why') or '')[:200])
    for b in r['blocks']:
        st=b.get('stated') or {}
        print('   -',(b.get('name') or '')[:60],'|',b['rule'],b.get('minimum'),b.get('option_group') or '','| stated',st.get('min'),st.get('max'),'|',' '.join('%s(%s)%s'%(c['code'],(c.get('units') or {}).get('min') if isinstance(c.get('units'),dict) else c.get('units'),'/'+'/'.join((x.get('code') if isinstance(x,dict) else str(x)) for x in c.get('alternatives') or []) if c.get('alternatives') else '') for c in b['courses'])[:330])
    for n in (r.get('notes') or [])[:4]: print('   note:',str(n)[:230])
