"""COBIx's 2,604 rows against main's own lists: who lists each course, under which subject, and who already holds a row."""
import csv,io,json,subprocess,sys,collections,re
W='/tmp/claude-0/s/846507693353/scratchpad/cc1/wt_p4m/'; sys.path.insert(0,W+'kb')
G='/home/user/cpl-project-tracker'
def show(p,ref='FETCH_HEAD'): return subprocess.run(['git','-C',G,'show',ref+':'+p],capture_output=True,text=True).stdout
rows=[]
for f in ('batch1','batch2','batch3','block86','batch4','batch5'):
    for r in csv.DictReader(io.StringIO(show('courses-rulings-2026-12-26/'+f+'.csv'))): rows.append((f,r['course_id'],r['kind'],r['discipline']))
allr=list(csv.DictReader(io.StringIO(show('courses-rulings-2026-12-26/all_disciplines_to_confirm.csv'))))
print('all file same rows:', sorted((r['course_id'],r['kind'],r['discipline']) for r in allr)==sorted((b,c,d) for a,b,c,d in rows))
subprocess.run(['git','-C',G,'fetch','-q','origin','main'])
C=json.loads(show('kb/status/commons.json','FETCH_HEAD')); T=None
for r in C['rows']:
    t=(r.get('facts') or {}).get('to_confirm')
    if t: T=t
listed={}
for d in T['by_discipline']:
    for t in (d.get('courses') or '').split(';'):
        m=re.match(r'^(.+):(\d+)(w?)$',t)
        if m: listed[m.group(1)]=(d['discipline'],int(m.group(2)),m.group(3))
first=set(T.get('batch1_ids') or [])
print('listed on main now',len(listed),'first batch',len(first))
c=collections.Counter(); odd=[]
for f,i,k,d in rows:
    L=listed.get(i)
    if not L: c[(k,'not listed')]+=1; odd.append((f,i,k,d,'NOT LISTED')); continue
    same=L[0]==d; c[(k,'same subject' if same else 'other subject')]+=1
    if (k in('bulk','full')) != same: odd.append((f,i,k,d,'listed under '+L[0]))
    if L[2]=='w': odd.append((f,i,k,d,'WAITS ON A FILING'))
    if k=='full' and i not in first: odd.append((f,i,k,d,'full but not first batch'))
    if k=='bulk' and i in first: odd.append((f,i,k,d,'first batch, asked as bulk'))
print(dict(c)); print(len(odd),'to look at'); [print(' ',x) for x in odd[:30]]
json.dump([list(r) for r in rows],open('/tmp/claude-0/s/846507693353/scratchpad/cc1/rulings_rows.json','w'))
canon=set(json.load(open(W+'kb/discipline_canonical_subj4.json')).keys()) if True else set()
hb=json.load(open(W+'kb/reference/mq_handbook_20th.json')); names=set()
def walk(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in('name','discipline','title') and isinstance(v,str): names.add(v)
            walk(v)
    elif isinstance(o,list): [walk(x) for x in o]
    elif isinstance(o,str): names.add(o)
walk(hb); D=collections.Counter(d for _,_,_,d in rows)
print('subjects',len(D),'not in the canonical list:',[d for d in D if d not in canon][:12],'not in the handbook:',[d for d in D if d not in names][:12])
