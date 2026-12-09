import re, json, csv, sys
lines=open(sys.argv[1]).read().splitlines()
hdr=re.compile(r'^([A-Z][A-Z&\-]{0,7}(?: [A-Z]{1,4})?) (C?\d{1,4}[A-Z]{0,3})\s+—\s+(.+?)\s*$')
recs=[];cur=None;bul=None
for l in lines:
    s=l.strip()
    if not s or 'Course Learning Outcomes' in s and 'Page' in s: continue
    m=hdr.match(s)
    if m:
        cur={'subject':m[1],'number':m[2],'title':m[3],'slos':[]};recs.append(cur);bul=None;continue
    if cur is None: continue
    if s.startswith('•'):
        cur['slos'].append(s.lstrip('• ').strip());bul=True
    elif bul and cur['slos'] and l.startswith('    '):
        cur['slos'][-1]+=' '+s
    elif s.isupper(): bul=None
json.dump(recs,open(sys.argv[2],'w'),indent=1)
with open(sys.argv[3],'w',newline='') as f:
    w=csv.writer(f);w.writerow(['college','subject','number','title','slo_seq','slo_text','source','confidence'])
    for r in recs:
        for i,t in enumerate(r['slos'],1): w.writerow(['San Joaquin Delta',r['subject'],r['number'],r['title'],i,t,'source_handover_sam_delta_clo_2026_27',90])
n=len(recs);z=sum(1 for r in recs if not r['slos']);tot=sum(len(r['slos']) for r in recs)
print(n,'courses',tot,'SLOs',z,'with none', 'median',sorted(len(r['slos']) for r in recs)[n//2])
print(len({r['subject'] for r in recs}),'subjects')
