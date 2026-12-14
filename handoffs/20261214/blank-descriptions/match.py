
import pickle, re, collections, difflib, os, json
x=pickle.load(open('/tmp/bd_rows.pkl','rb')); rows=x['rows']
recs=pickle.load(open('/tmp/bd_recs.pkl','rb'))
recs=[r for r in recs if '/exhibits/' not in r['path'] and '/top500_queue' not in r['path'] and '/root_cause/' not in r['path'] and '/gh' not in r['path'] and 'issue_' not in r['path'] and 'commons_data' not in r['path']]
def nn(s): return re.sub(r'[^a-z]','',str(s).lower())
colleges=sorted(set(r['college'] for r in rows))
ALIAS={'deanza':'De Anza College','elac':'East Los Angeles College','bakersfield':'Bakersfield College','marin':'College of Marin','sccollege':'Santiago Canyon College','lattc':'Los Angeles Trade Technical College','pierce':'Los Angeles Pierce College','lavc':'Los Angeles Valley College','avc':'Antelope Valley College','lacc':'Los Angeles City College','westvalley':'West Valley College','solano':'Solano Community College','wlac':'West Los Angeles College','lamission':'Los Angeles Mission College','lahc':'Los Angeles Harbor College','lasc':'Los Angeles Southwest College','porterville':'Porterville College','westhillslemoore':'West Hills College Lemoore','glendale':'Glendale Community College','mccd':'Merced College','pierceelumenappcom':'Los Angeles Pierce College'}
cn={nn(c):c for c in colleges}
def colof(r):
    c=r['college']; p=r['path']
    if 'mpc_cor' in p: return 'Monterey Peninsula College'
    if 'ohlone' in p: return 'Ohlone College'
    if nn(c) in ALIAS: c=ALIAS[nn(c)]
    k=nn(c)
    if k in cn: return cn[k]
    for kk,v in cn.items():
        if k and (k in kk or kk in k) and len(k)>6: return v
    return None
unmapped=collections.Counter()
byctrl=collections.defaultdict(list); bycode=collections.defaultdict(list)
for r in recs:
    r['col']=colof(r)
    if r['ctrl']: byctrl[r['ctrl']].append(r)
    if r['col'] and r['ncode']: bycode[(r['col'],r['ncode'])].append(r)
    if not r['col']: unmapped[(r['college'][:30],os.path.dirname(r['path'])[-50:])]+=1
print('unmapped', unmapped.most_common(15))
# credit/noncredit twins: 'X Credit' college names share catalog with base college
def base(c): return re.sub(r' Credit$','',c)
def prio(r):
    p=r['path']
    return 0 if '/course_outcomes/' in p or 'mpc_cor' in p else 1
def tsim(a,b): return difflib.SequenceMatcher(None,nn(a),nn(b)).ratio()
for row in rows:
    row['cor_desc']=''; row['cor_src']=''; row['cor_conf']=0; row['cor_how']=''
    cands=[(r,'ctrl') for r in byctrl.get(row['ctrl'],[])]
    nc=re.sub(r'[^A-Z0-9]','',(row['subj']+row['num']).upper())
    for c in {row['college'], base(row['college'])}:
        cands+= [(r,'code') for r in bycode.get((c,nc),[])]
    if not cands: continue
    cands.sort(key=lambda t:(t[1]!='ctrl', prio(t[0]), -tsim(t[0]['title'],row['title']) if t[0]['title'] else 0, -len(t[0]['desc'])))
    r,how=cands[0]; s=tsim(r['title'],row['title']) if r['title'] else None
    conf=90 if how=='ctrl' else (85 if s is None or s>=0.6 else 60)
    if prio(r)==1: conf-=5
    row.update(cor_desc=r['desc'], cor_src=os.path.relpath(r['path'],'/workspace'), cor_conf=conf, cor_how=how+('' if s is None else ' title_sim=%.2f'%s))
pickle.dump(rows,open('/tmp/bd_rows2.pkl','wb'))
miss=[r for r in rows if not r['coci_desc']]
print('all rows with cor/catalog desc', sum(1 for r in rows if r['cor_desc']))
print('missing-coci rows now found', sum(1 for r in miss if r['cor_desc']), 'of', len(miss))
print(collections.Counter(r['cor_how'].split()[0] for r in miss if r['cor_desc']))
print(collections.Counter('/'.join(r['cor_src'].split('/')[:5]) for r in miss if r['cor_desc']).most_common(15))
left=collections.Counter(r['college'] for r in miss if not r['cor_desc'])
print('still missing', sum(left.values())); print(left.most_common(40))
