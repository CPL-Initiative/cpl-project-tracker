import sys,os,re,json,collections,glob
W='/tmp/claude-0/s/191517059510/scratchpad/elumen2'; sys.path.insert(0,W+'/kb'); os.chdir(W)
from _course_outcomes_load import rows_from, read_files
NAME=r'(?:C?SLO|(?:course )?(?:student )?(?:learning )?outcomes?)'
LAB=re.compile(r'^\s*[("\'.*•-]{0,3}\s*(?P<code>(?:[A-Z][A-Z&/.-]{0,11}[ -]{0,2}){1,3}[0-9][0-9A-Z./-]{0,9}(?:/[A-Z ]{1,8}[0-9][0-9A-Z.]{0,6})?)?\s*[-–—:]?\s*'+NAME+r'\s*[#(]?\s*(?P<n>[0-9]{1,2}[a-zA-Z]?)\)?(?P<sep>\s*[-–—:.;)]+\s*|\s+)(?P<rest>.*)$',re.I|re.S)
key=lambda c: re.sub(r'(?<![0-9])0+(?=[0-9])','',re.sub(r'[^A-Z0-9]','',c.upper()))
hosts=sorted(d for d in os.listdir('kb/course_outcomes') if os.path.isdir('kb/course_outcomes/'+d))
rows=collections.Counter(); T=collections.defaultdict(collections.Counter); ex=collections.defaultdict(list)
for h in (sys.argv[1:] or hosts):
    try: R=rows_from(read_files(h),h)[0]
    except SystemExit as e: print('skip',h,str(e)[:80]); continue
    except Exception as e: print('ERR',h,repr(e)[:90]); continue
    for r in R:
        if r['kind']!='slo': continue
        own=key(r['course_code']); hit=False
        for o in r['outcomes']:
            m=LAB.match(o)
            if not m: continue
            c=r['college']; hit=True; T[c]['lines']+=1; rest=m['rest']
            if not rest: T[c]['alone']+=1; ex[c+' alone'].append((r['course_code'],o[:60]))
            elif not m['sep'].strip() and not rest[:1].isupper(): T[c]['space then small']+=1; ex['space then small'].append((c,r['course_code'],o[:90]))
            elif re.match(r'[#,&]|(and|or|to)\b',rest): T[c]['two numbers']+=1; ex['two numbers'].append((c,r['course_code'],o[:90]))
            if m['code']:
                k=key(m['code'])
                if k==own: T[c]['own code']+=1
                elif re.sub(r'\D','',k)==re.sub(r'\D','',own): T[c]['same number, other subject']+=1; ex[c+' same number'].append((r['course_code'],m['code']))
                elif k.startswith(own) or own.startswith(k): T[c]['part of the code']+=1; ex[c+' part'].append((r['course_code'],m['code']))
                else: T[c]['other code']+=1; ex[c+' other'].append((r['course_code'],m['code'],o[:70]))
        rows[r['college']]+=hit
for c,n in rows.most_common(30):
    if n: print(c,n,dict(T[c]))
print()
for k,v in sorted(ex.items(),key=lambda x:-len(x[1])):
    s=[]; [s.append(x) for x in v if x not in s]; print(k,len(v),len(s),s[:9])
