# What placing them would show: cards with approved credit elsewhere, and the active programs that name the course.
import json,re,csv,gzip,io,collections
S='/tmp/claude-0/s/191517059510/scratchpad/'; T=S+'paths/'; key=lambda n: re.sub(r'^CCC0*','',str(n or '').strip())
A=json.load(open(T+'kb/coci_articulations.json'))['articulations']; cred=collections.defaultdict(set)
for a in A:
    for c in a.get('earned_by_colleges') or []: cred[a['course_id']].add(c)
P=json.load(open(S+'nocard/place.json')); R=json.load(open(S+'nocard/split3.json')); L=[]
for k,v in P.items():
    if k[0] in '1234':
        for x in v:
            if len(x)>4 and x[4]: L.append((k,x[0],x[1],x[2],x[3],x[4]))
for k in ('another code, same title once',):
    for x in R[k]:
        if x[6]: L.append(('0 same college, another code',x[0],x[1],x[2],x[3],x[6]))
prog=collections.defaultdict(set)
for row in csv.DictReader(io.TextIOWrapper(gzip.open(T+'kb/reference/coci_program_course_file.csv.gz'),encoding='utf-8',errors='replace',newline='')):
    if row['ProgramStatus']=='Active': prog[key(row['CourseControlNumber'])].add(row['ProgramControlNumber'])
G=collections.defaultdict(lambda:[0,0,set(),set()]); allp=set(); gp=set()
for k,c,n,code,t,card in L:
    g=G[k]; g[0]+=1; pr={(c,p) for p in prog.get(n,())}; g[2]|=pr; allp|=pr
    if cred.get(card,set())-{c}: g[1]+=1; g[3]|=pr; gp|=pr
for k in sorted(G): print(k,'placed',G[k][0],'| on a card with credit at another college',G[k][1],'| active programs naming them',len(G[k][2]),'| that would gain a chip',len(G[k][3]))
print('all placed',len(L),'with credit elsewhere',sum(g[1] for g in G.values()),'| programs',len(allp),'| programs that would gain at least one',len(gp)); print(collections.Counter(c for c,p in gp).most_common(10))
