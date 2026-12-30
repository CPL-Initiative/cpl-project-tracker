import json,csv,gzip,re,collections
S='/tmp/claude-0/s/191517059510/scratchpad'
L=json.load(open(S+'/low22.json')); T=S+'/plan/'
want={r['cn'] for r in L}
state=collections.defaultdict(list)
for r in csv.DictReader(gzip.open(T+'kb/reference/coci_program_course_file.csv.gz','rt',encoding='utf-8',errors='replace')):
    n=r['ProgramControlNumber'].strip().zfill(5)
    if n in want: state[n].append((r['CrsId'],r['Title'],r['CourseStatus'],r['CourseControlNumber']))
sheet=json.load(open(S+'/nocard/sheet.json')); k0=next(iter(sheet)); print('sheet row',k0,str(sheet[k0])[:200])
def ck(c): return re.sub(r'(?<![\d.])0+(?=\d)','',re.sub(r'[\s\-]','',str(c).upper()))
W=set('the of and in a an for to with i ii iii iv introduction intro lab laboratory'.split())
def tk(t): return frozenset(w for w in re.sub(r'[^a-z0-9 ]',' ',str(t).lower().replace('&',' and ')).split() if w not in W)
by=collections.defaultdict(dict)
for cn,r in sheet.items():
    by[str(r[0]).lower()][ck(r[1])]=r[2]
slug={'fresno_city':'fresno city','san_joaquin_delta':'san joaquin delta','victor_valley':'victor valley','cabrillo':'cabrillo','san_diego_of_continuing_education':'san diego college of continuing','allan_hancock':'allan hancock','reedley':'reedley','los_angeles_mission':'los angeles mission','santa_barbara_city':'santa barbara','pasadena_city':'pasadena','modesto_junior':'modesto','miracosta':'miracosta','el_camino':'el camino','san_jose_city':'san jose city'}
for r in L:
    c=[x for x in by if slug[r['slug']] in x]; idx={}
    for x in c: idx.update(by[x])
    rec=json.load(open(T+'kb/program_requirements_college/%s/records/%s.json'%(r['slug'],r['cn'])))
    codes=[x for b in rec['record']['blocks'] for x in b.get('courses') or []]
    mine=[(x['code'],idx.get(ck(x['code'])) or x.get('title')) for x in codes]
    st=state[r['cn']]; mt={tk(t) for _,t in mine if t}
    hit=[t for _,t,_,_ in st if tk(t) in mt]
    num=lambda c: re.sub(r'\D','',str(c)).lstrip('0')
    mn={num(c) for c,_ in mine}; nh=[c for c,_,_,_ in st if num(c) and num(c) in mn]
    act=sum(1 for x in st if (x[2] or '').lower().startswith('act'))
    print(r['slug'],r['cn'],r['title'][:34],'| state',len(st),'active',act,'| same title',len(hit),'same number',len(nh),'| rec',len(mine),'titled',sum(1 for _,t in mine if t),'|S:',[ (a,b[:26]) for a,b,_,_ in st[:3]],'|R:',[(a,(b or '')[:26]) for a,b in mine[:3]])
