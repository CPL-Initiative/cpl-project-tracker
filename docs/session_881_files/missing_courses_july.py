import csv,gzip,io,json,re,collections
miss=json.load(open('/tmp/claude-0/s/191517059510/scratchpad/nocard/missing.json'))
key=lambda n: re.sub(r'^CCC0*','',str(n or ''))
want={n for m in miss.values() for n in m}
f=io.TextIOWrapper(gzip.open('/home/user/cpl-project-tracker/kb/reference/coci_program_course_file.csv.gz'),encoding='utf-8',errors='replace',newline='')
r=csv.DictReader(f); print(r.fieldnames)
seen={}
for row in r:
    for h,v in row.items():
        if h and 'ontrol' in h and 'ourse' in h and key(v) in want: seen.setdefault(key(v),row)
print('missing',len(want),'found in the July file',len(seen))
x=[v for v in seen.values()][:2]
for v in x: print({k:(str(w)[:50]) for k,w in v.items()})
print(collections.Counter(v['CourseStatus'] for v in seen.values()).most_common(5))
print('classification',collections.Counter(v['CourseClassificationCode'] for v in seen.values()).most_common(6))
C=json.load(open('/tmp/claude-0/s/191517059510/scratchpad/twocourse/work/courses.json')); V=list(C.values())
codes=collections.defaultdict(set); titles=collections.defaultdict(set); fold=lambda t: re.sub(r'[^a-z0-9]+',' ',(t or '').lower()).strip()
for v in V: codes[v['college']].add(re.sub(r'\s+','',v['code'] or '').upper()); titles[fold(v['title'])].add(v['card'])
new=[(c,n,k,seen[n]) for c,m in miss.items() for n,k in m.items() if k.upper() not in codes[c] and n in seen]
act=[x for x in new if x[3]['CourseStatus']=='Active']
print('no card and no course of ours with that code',len(new),'| active',len(act),'| common number in the code',sum(1 for x in act if re.search(r'C1\d{3}',x[2])))
one=sum(1 for x in act if len(titles.get(fold(x[3]['Title']),()))==1); some=sum(1 for x in act if len(titles.get(fold(x[3]['Title']),()))>1)
print('active ones whose exact title stands on one card of ours',one,'| on several',some,'| on none',len(act)-one-some)
