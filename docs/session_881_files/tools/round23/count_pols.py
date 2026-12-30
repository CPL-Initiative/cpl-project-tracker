import json,glob,re,os
import common as K
out=[]
for f in sorted(glob.glob(K.REPO+'kb/program_requirements_college/los_medanos/records/*.json')):
    d=json.load(open(f)); codes={K.norm(e['code']) for b in (d.get('record') or {}).get('blocks') or [] for c in b['courses'] for e in [c]+(c.get('alternatives') or [])}
    hit={re.sub(r'(?<=[A-Z])0+(?=\d)','',c) for c in codes if re.match(r'(POLS|PSYC)\d',c)}
    listed={re.sub(r'(?<=[A-Z])0+(?=\d)','',K.norm(c['code'])) for c in K.LIVE.closed_list('Los Medanos College',d['control_number'])}
    old={x:re.sub(r'^POLSC','POLS',re.sub(r'^PSYCH','PSYC',x)) for x in listed if re.match(r'(POLSC|PSYCH)\d',x)}
    same={x for x,y in old.items() if y in hit}
    if hit or old: out.append((d['control_number'],d['title'],sorted(same),(d['score']['coverage'].get('placed'),d['score']['coverage'].get('listed')),d['score'].get('pass')))
print(len(out),'with either;',sum(1 for x in out if x[2]),'where the state and the page print one course under the two spellings'); [print('  ',x) for x in out]
