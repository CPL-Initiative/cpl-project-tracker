
import json,glob,pickle,re,collections
rows=pickle.load(open('/tmp/bd_rows2.pkl','rb'))
H={'hancockcollege':['Allan Hancock College'],'lan':['Merritt College','College of Alameda','Laney College','Berkeley City College'],'frc':['Feather River College'],
'sdccd':['San Diego City College','San Diego Mesa College','San Diego Miramar College','San Diego College of Continuing Education','San Diego College of Continuing Education Credit'],
'ccsf':['City College of San Francisco'],'craftonhills':['Crafton Hills College'],'shasta':['Shasta College'],'chabot':['Chabot College'],'cuesta':['Cuesta College'],
'laspositas':['Las Positas College'],'sac':['Santa Ana College'],'rccd':['Riverside City College','Moreno Valley College','Norco College'],'palomar':['Palomar College'],'riohondo':['Rio Hondo College'],'saddleback':['Saddleback College']}
def nk(s): return re.sub(r'[^A-Z0-9]','',str(s).upper())
def nk2(s): # strip leading zeros in number part
    s=nk(s); return re.sub(r'(?<=[A-Z])0+(?=\d)','',s)
idx=collections.defaultdict(list)
for p in glob.glob('/workspace/lay/repo/kb/course_outline_index/index_*.json'):
    d=json.load(open(p)); host=re.sub(r'https?://([^.]+)\..*',r'\1',str(d.get('url','')))
    I=d.get('index')
    if not isinstance(I,dict): continue
    for code,lst in I.items():
        for c in H.get(host,[]):
            for e in lst: idx[(c,nk2(code))].append((p.split('/')[-1],e))
stuck=[r for r in rows if not r['coci_desc'] and not r['cor_desc']]
hit=collections.Counter(); ex={}
for r in stuck:
    k=(r['college'],nk2(r['subj']+r['num']))
    if k in idx:
        f,e=idx[k][0]; r['idx_url']=(e.get('reports') or [''])[0]; r['idx_title']=e.get('title'); hit[r['college']]+=1
        ex.setdefault(r['college'],[]).append((r['subj'],r['num'],r['title'],e.get('title'),r['idx_url']))
print('stuck rows with an indexed outline URL', sum(hit.values()), hit.most_common())
for c,l in ex.items():
    for t in l[:3]: print(c,t)
pickle.dump(rows,open('/tmp/bd_rows3.pkl','wb'))
