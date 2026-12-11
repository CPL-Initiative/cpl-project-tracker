import json, re, csv
from collections import defaultdict, Counter
R='/workspace/courses-fold-spec/cpl-project-tracker/'
d=json.load(open(R+'kb/status/local_subject_titles.json'))
cols=d['columns']
rows={}
for c in d['colleges']:
  for r in c['rows']:
    x=dict(zip(cols,r)); x['slug']=c['slug']; x['college']=c['college']
    rows[(c['slug'],x['code'])]=x

# classification: (target, slug, code, class, reason)
C=[]
def add(t,s,c,k,why): C.append((t,s,c,k,why))
# ---- MUSC
for s,c in [('long_beach_city','CMUSIC'),('monterey_peninsula','MUSC'),('antelope_valley','MUSC'),('lake_tahoe_community','CMU'),('laney','MUSIC-CM'),('moreno_valley','MIS'),('san_diego_city','MUSC')]:
  add('MUSC',s,c,'CLEAR','Heading names Commercial Music.')
add('MUSC','citrus','MUS','CLEAR','State-list label is Music-Commercial; legacy state-only code (12 courses), catalog now prints MUSC.')
for s,c in [('american_river','MUSM'),('cosumnes_river','MUSM'),('folsom_lake','MUSM')]:
  add('MUSC',s,c,'MIXED','Same "Specializations in Music" heading as Sacramento City MUSM, already on MUSC, but the heading does not say commercial.')
add('MUSC','college_of_the_siskiyous','MUSI','MIXED','"Music Industry" is commercial in substance, but the heading does not say commercial.')
add('MUSC','diablo_valley','MUSX','MIXED','"Music Industry Studies" is commercial in substance; COBI set MUSI; heading does not say commercial.')
add('MUSC','norco','MIS','MIXED','"Music Industry Studies"; Moreno Valley MIS with the same heading is printed "Commercial Music (Music Industry Studies)".')
add('MUSC','mt_san_antonio','MUSA','MIXED','"Music Audio" is audio production, like Miramar AUDI and Mt. San Jacinto AUD already on MUSC; heading does not say commercial.')
add('MUSC','chabot','MURT','MIXED','"Music Recording Technology", like Los Medanos RA and Citrus REC already on MUSC; heading does not say commercial.')
add('MUSC','rio_hondo','MUST','MIXED','"Music and Integrated Technology": most courses already sit on MUSC M-IDs, but the heading does not say commercial.')
for s,c in [('bakersfield','MUSC'),('cerro_coso_community','MUSC'),('modesto_junior','MUSC'),('pasadena_city','MUSC'),('porterville','MUSC'),('santa_rosa_junior','MUSC'),('solano_community','MUSC'),('taft','MUSC'),('victor_valley','MUSC'),('west_valley','MUSC')]:
  add('MUSC',s,c,'EXCLUDED','Local code MUSC but the heading is plain Music.')
add('MUSC','north_orange_continuing_education','MUSC','EXCLUDED','Local code MUSC; heading "Music - Noce", noncredit older-adult music on OLAD.')
add('MUSC','pasadena_city','MUSP','EXCLUDED','"Popular Music" is not Commercial Music by its heading.')
# ---- VNRS
for s,c in [('long_beach_city','VN'),('southwestern','VN'),('antelope_valley','VN'),('bakersfield','VNRS'),('chaffey','NURVN'),('city_of_san_francisco','VOCN'),('college_of_the_desert','NVN'),('college_of_the_desert','VN'),('copper_mountain','VN'),('crafton_hills','VNUR'),('crafton_hills','VNUR/N'),('cuesta','LVN'),('imperial_valley','VN'),('lassen','VN'),('los_medanos','VONUR'),('madera','LVN'),('mendocino','LVN'),('merced','VOCN'),('porterville','VNRS'),('rio_hondo','VN'),('riverside_city','NVN'),('sacramento_city','VN'),('santa_barbara_city','VN'),('shasta','VOCN')]:
  add('VNRS',s,c,'CLEAR','Heading names Vocational or Licensed Vocational Nursing only.')
add('VNRS','modesto_junior','VOCNR','MIXED','Heading is plain "Nursing", but the code is VOCNR and all 19 courses are vocational nursing.')
add('VNRS','college_of_marin','VOCN','MIXED','Sam set VOCE on Dec 1 (noncredit short-term vocational); heading "Nursing Education Vocational"; courses are RN preceptor, TEAS prep, activity leader.')
add('VNRS','coalinga','VNPT','MIXED','Combined heading "Vocational Nursing and Psych T"; on NURP; its one course is Math for the Medical Professions.')
add('VNRS','porterville','PTVN','MIXED','Combined heading "Psychiatric Technology/Voc Nursing"; catalog-only, no courses, no common code.')
add('VNRS','merritt','V/NUR','EXCLUDED','Heading "Nursing"; all 11 courses are Fundamentals of Nursing on NRSR M-IDs.')
# ---- ACCT
for (s,c),x in rows.items():
  if (x['printed_name'] or '').strip().lower()=='accounting' and x['common']!='ACCT' and (s,c)!=('san_diego_of_continuing_education','ACCT'):
    add('ACCT',s,c,'CLEAR','Heading is Accounting.')
add('ACCT','santa_barbara_city','ACTV','CLEAR','Heading "Accounting Vocational": accounting taught as noncredit vocational; no common code yet.')
add('ACCT','mt_san_jacinto','ACCT','MIXED','Heading "Accounting/Bookkeeping" joins two names; courses are accounting and bookkeeping.')
for s,c,nm in [('mt_san_antonio','BUSA','Business: Accounting'),('college_of_the_desert','BUAC','Business/Accounting'),('copper_mountain','BUAC','Business – Accounting'),('diablo_valley','BUSAC','Business Accounting'),('north_orange_continuing_education','BUSA','Business Accounting')]:
  add('ACCT',s,c,'MIXED',f'Combined heading "{nm}".' + (' Noncredit, on VOCE by family rule.' if s.startswith('north_orange') else ''))
add('ACCT','chaffey','ACCTGFS','MIXED','Combined heading "Accounting and Financial Planning"; 3 of its 4 courses are finance or tax.')
add('ACCT','san_diego_of_continuing_education','ACCT','MIXED','Sam set VOCE on Nov 30 (noncredit short-term vocational), moving it off BUSI.')
add('ACCT','saddleback','EACT','MIXED','Sam set OLAD on Nov 30 (noncredit older adults); "Emeritus Accounting".')
add('ACCT','santa_rosa_junior','BBK','EXCLUDED','"Business Bookkeeping" is not headed Accounting.')
add('ACCT','copper_mountain','ACC','EXCLUDED','Local code ACC but heading is Access.')
# already on target
for (s,c),x in rows.items():
  if x['common'] in ('MUSC','VNRS','ACCT'):
    add(x['common'],s,c,'ALREADY','Already on '+x['common']+'.')

keys=[(t,s,c) for t,s,c,k,w in C]
assert len(keys)==len(set(keys)), [k for k in keys if keys.count(k)>1]
for t,s,c,k,w in C:
  assert (s,c) in rows, (s,c)

# held
h=json.load(open(R+'kb/status/held_subject_codes.json'))
def norm(s): return re.sub(r'[^A-Z0-9]','',s.upper())
def cnorm(s): return re.sub(r'\s+',' ',re.sub(r'[^a-z0-9]+',' ',s.lower())).strip()
held={}
for hc in h['codes']:
  for x in hc['colleges']:
    held[(norm(hc['code']),cnorm(x['college']))]=x['held']

# folds
M=json.load(open(R+'kb/coci_minted_memberships.json'))['memberships']
S=json.load(open(R+'kb/coci_minted_singletons.json'))['courses']
bycn=defaultdict(set)
for mid,mem in M.items():
  for x in mem: bycn[x['control_number']].add(mid)
for mid,x in S.items(): bycn[x['control_number']].add(mid)
size={mid:len(mem) for mid,mem in M.items()}
sc_cache={}
def courses(slug,code):
  if slug not in sc_cache: sc_cache[slug]=json.load(open(R+f'kb/status/subject_courses/{slug}.json'))
  cds=sc_cache[slug]['codes']
  if code in cds: return cds[code]
  for k in cds:
    if k.strip().upper()==code.strip().upper(): return cds[k]
  return []

out=[]
for t,s,c,k,why in C:
  x=rows[(s,c)]
  cs=courses(s,c)
  n=len(cs); merged_diff=0; merged_same=0; single=0; nomid=0; prefixes=Counter()
  for co in cs:
    cn=co[9]
    mids=bycn.get(cn) if cn else None
    if not mids:
      nomid+=1; continue
    mg=[m for m in mids if size.get(m,1)>=2]
    if not mg:
      single+=1; continue
    diff=[m for m in mg if m.split()[0]!=t]
    if diff:
      merged_diff+=1
      for m in diff: prefixes[m.split()[0]]+=1
    else: merged_same+=1
  hv=held.get((norm(c),cnorm(x['college'])))
  out.append(dict(target=t,college=x['college'],slug=s,local_code=c,printed_name=x['printed_name'],current_common=x['common'] or '',current_discipline=x['discipline'] or '',state_courses=x['state_courses'],catalog_courses=x['catalog_courses'],side=x['side'],common_source=x['common_source'] or '',**{'class':k},reason=why,held_courses=hv if hv is not None else '',
    courses_listed=n,courses_in_merged_fold_other_discipline=merged_diff,fold_prefixes=' '.join(f'{p}:{v}' for p,v in prefixes.most_common()),courses_in_merged_fold_same_discipline=merged_same,courses_on_single_mid=single,courses_no_mid=nomid,noncredit_courses=x['noncredit_courses']))
order={'MUSC':0,'VNRS':1,'ACCT':2}; co={'CLEAR':0,'MIXED':1,'EXCLUDED':2,'ALREADY':3}
out.sort(key=lambda r:(order[r['target']],co[r['class']],-(r['state_courses'] or 0),r['college'],r['local_code']))
fields=list(out[0].keys())
with open('/workspace/subjects/statewide_acct_vnrs_musc.csv','w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=fields); w.writeheader(); w.writerows(out)
json.dump(out,open('/workspace/subjects/statewide_acct_vnrs_musc.json','w'),indent=1)
for t in ('MUSC','VNRS','ACCT'):
  for k in ('CLEAR','MIXED','EXCLUDED','ALREADY'):
    rs=[r for r in out if r['target']==t and r['class']==k]
    if not rs: continue
    print(t,k,'codes',len(rs),'colleges',len({r['slug'] for r in rs}),'state',sum(r['state_courses'] or 0 for r in rs),'catalog',sum(r['catalog_courses'] or 0 for r in rs),'held',sum(r['held_courses'] or 0 for r in rs if r['held_courses']!=''),'| listed',sum(r['courses_listed'] for r in rs),'merged-other',sum(r['courses_in_merged_fold_other_discipline'] for r in rs),'merged-same',sum(r['courses_in_merged_fold_same_discipline'] for r in rs),'single',sum(r['courses_on_single_mid'] for r in rs),'nomid',sum(r['courses_no_mid'] for r in rs))
