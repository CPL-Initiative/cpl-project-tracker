# Self-recall of the placing rules: hide each course we hold, place it by the rules, compare with its card.
import json,re,collections
S='/tmp/claude-0/s/191517059510/scratchpad/'
fold=lambda t: re.sub(r'[^a-z0-9]+',' ',str(t or '').lower()).strip()
def code(s): s=re.sub(r'[\s\-/&]+','',str(s or '')).upper(); return re.sub(r'(^|[^0-9.])0+([0-9])',r'\1\2',s)
subj=lambda s: re.match(r'[A-Z]*',code(s)).group(0)
V=[v for v in json.load(open(S+'twocourse/work/courses.json')).values() if v.get('card')]
T=collections.defaultdict(collections.Counter); ST=collections.defaultdict(collections.Counter); CT=collections.defaultdict(collections.Counter)
for v in V:
    f=fold(v['title']); T[f][v['card']]+=1; ST[(subj(v['code']),f)][v['card']]+=1; CT[(code(v['code']),f)][v['card']]+=1
def left(cn,card): # the cards that remain once this course is taken away
    c=dict(cn); c[card]=c.get(card,0)-1; return [k for k,n in c.items() if n>0]
out=collections.defaultdict(collections.Counter)
for v in V:
    f=fold(v['title']); kind='official (C-ID or common number)' if v.get('cid') or re.search(r'C[12]\d{3}[A-Z]?$',str(v['card']).replace(' ','')) else 'M-ID'
    s=left(CT[(code(v['code']),f)],v['card']); r='2 code and title'
    if len(s)!=1: s=left(ST[(subj(v['code']),f)],v['card']); r='3 subject and title'
    if len(s)!=1: s=left(T[f],v['card']); r='4 title alone'
    if len(s)==1: out[(r,kind)]['right' if s[0]==v['card'] else 'wrong']+=1
    else: out[('no answer',kind)]['several' if s else 'none']+=1
for k in sorted(out):
    c=out[k]; t=c['right']+c['wrong']; print(k,dict(c),('right %.1f%%'%(100*c['right']/t)) if t else '')
# what the placed ones would gain: cards with approved credit
A=json.load(open(S+'paths/kb/coci_articulations.json'))['articulations']; bc={(v['college'],code(v['code'])):v['card'] for v in V}
print(list(A[0].keys())[:12], str(A[0].get('local_courses'))[:160], str(A[0].get('earned_by_colleges'))[:120])
