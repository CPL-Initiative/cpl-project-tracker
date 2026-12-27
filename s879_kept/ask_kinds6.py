import sys,collections,json,re
sys.path.insert(0,'kb')
import _pile_mint_dryrun as pm
inp=pm.load_inputs(); plan=pm.compute_plan(inp, pm.date.today().isoformat()); H=plan['held']['shell_title_no_convention']
print('held',len(H),'colleges',len({r['college'] for r in H}),'codes',len({r['subject'] for r in H}))
W=re.compile(r'\b(practicum|practice|practices|clinical|field|work|fieldwork|experience|experiences|study|studies|seminar|seminars|apprenticeship|apprentice|service|learning|volunteer|student|instructional|assistant|directed|community|on|the|job|in|for|of|and|to|a|an|with|i{1,3}|iv|v|vi{0,3}|ix|x|xi{0,2}|[0-9]+[a-z]?|[a-z]|advanced|beginning|intermediate|introduction|introductory|topics|special|course|lab|level)\b',re.I)
bare=[r for r in H if not re.sub(r'[^A-Za-z]','',W.sub(' ',r['title']))]; print('titles that name no field',len(bare),collections.Counter(r['kind'] for r in bare).most_common(6)); print([ (r['college'],r['subject'],r['title']) for r in bare[:5]])
hold=pm.holders(inp['members']); P=collections.Counter(); T=collections.Counter()
for c in inp['courses']:
    ids=hold.get(c['ctrl']) or []
    if len(ids)==1 and pm.shell_pattern(c['title'])=='practicum': m=list(ids)[0]; P[m.split(' ')[0]]+=1; T['our number' if ' M' in m else 'state number']+=1
print('practicums with a common course',sum(P.values()),dict(P),dict(T))
R=json.load(open('/tmp/claude-0/s/846507693353/scratchpad/cc1/mr.json')); L=R.get('rulings') or R.get('rows'); L=L if isinstance(L,list) else list(L.values())
print([ (x['mid'],x['title'],x['ruling'],x.get('to')) for x in L if 'Older Adults: Noncredit' in json.dumps(x.get('to'))])
print('moved whole',sum(x['ruling']=='move' for x in L),'split',sum(x['ruling']=='split' for x in L),'second subject only',sum(x['ruling']=='crosslist' for x in L),'keep',sum(x['ruling']=='keep' for x in L))
