import json,collections,csv,re,sys
D=json.load(open('courses_with_mid.json'))
mem=json.load(open('kb/coci_minted_memberships.json'))['memberships']
sing=json.load(open('kb/coci_minted_singletons.json'))['courses']
cur=json.load(open('kb/coci_curation.json'))['curations']
prom=json.load(open('kb/promotions.json'))['promotions']
pf=json.load(open('kb/reference/cid_pattern_folds.json'))
pf_from=set()
def walk(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in('from_mid',) and isinstance(v,str): pf_from.add(v)
            walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
walk(pf)
emptied=set(e['mid'] if isinstance(e,dict) else e for e in pf.get('emptied_mids',[]))
mt=collections.defaultdict(set)
for k,v in cur.items():
    if 'merge_into' in v: mt[v['merge_into']].add(k)
cidmid=collections.defaultdict(set)
for d in D:
    if d['cid'] or d['ccn']: cidmid[d['mid']].add(d['cid'] or d['ccn'])
def total_members(mid):
    if mid in mem: return len(mem[mid])
    if mid in sing: return 1
    return 0
def stats(name,rows,note=''):
    mids=collections.defaultdict(list)
    for d in rows: mids[d['mid']].append(d)
    fold_rows=[d for d in rows if total_members(d['mid'])>=2]
    fold_mids=set(d['mid'] for d in fold_rows)
    single_mids=set(mids)-fold_mids
    retired=[m for m in fold_mids if len(mids[m])>=total_members(m)]
    reduced=[m for m in fold_mids if m not in retired]
    left1=[m for m in reduced if total_members(m)-len(mids[m])==1]
    carriers=[m for m in mids if m in prom or m in cidmid or m in pf_from or m in emptied]
    carr_fold=[m for m in fold_mids if m in prom or m in cidmid or m in pf_from or m in emptied]
    r=dict(set=name,courses=len(rows),mids=len(mids),fold_courses=len(fold_rows),fold_mids=len(fold_mids),single_courses=len(rows)-len(fold_rows),single_mids=len(single_mids),
        fold_mids_retired_entirely=len(retired),fold_mids_left_with_fewer=len(reduced),of_which_left_with_one=len(left1),
        mids_with_cid_ccn_evidence=len(carriers),fold_mids_with_cid_ccn_evidence=len(carr_fold),mids_in_promotions=sum(1 for m in mids if m in prom),mids_with_cid_ccn_member_col=sum(1 for m in mids if m in cidmid),
        in_pattern_folds_from=sum(1 for m in mids if m in pf_from),
        )
    r['note']=note
    return r,mids
res=[]; keep={}
def add(name,rows,note=''):
    r,m=stats(name,rows,note); res.append(r); keep[name]=m
# Citrus
CIT={'SOC':'SOCI','CS':'COMP','MTRK':'DIES','ACCT':'ACCT','UAS':'UASY','VNRS':'VNRS','LIBT':'LIBT','EOPS':'EOPS','MUSC':'MUSC'}
cit=[d for d in D if d['slug']=='citrus' and d['code'] in CIT]
add('Citrus batch, all 9 codes (courses with an M-ID)',cit)
add('Citrus batch, only courses whose M-ID prefix differs from the new code',[d for d in cit if d['prefix']!=CIT[d['code']]],'prefix differs')
# TRVL
trvl=[d for d in D if d['mid'].startswith('TRVL ')]
print('trvl in D',len(trvl), collections.Counter(d['college'] for d in trvl))
# WEXP csv
def csvrows(f):
    return list(csv.DictReader(open(f)))
W=csvrows('kb/subject_title_hunt/20261207_common_picks_sam_rulings_wexp.csv')
byname={}
for d in D: byname.setdefault((d['college'],d['code']),[]).append(d)
secB=[];secC=[];miss=[]
for r in W:
    sec='B' if 'cleanup B' in r['basis'] else ('C' if 'cleanup C' in r['basis'] else '?')
    rows=byname.get((r['college'],r['local_subject_code']),[])
    for d in rows: d=dict(d); d['newcommon']=r['common_code']
    if not rows: miss.append((sec,r['college'],r['local_subject_code'],r['common_code']))
    (secB if sec=='B' else secC).extend([dict(d,newcommon=r['common_code']) for d in rows])
print('WEXP csv rows',len(W),'B codes',sum(1 for r in W if 'cleanup B' in r['basis']),'C codes',sum(1 for r in W if 'cleanup C' in r['basis']),'no-M-ID rows',len(miss))
print(miss)
add('WEXP cleanup B (off WEXP, 19 codes), courses with an M-ID',secB)
add('WEXP cleanup C (to WEXP), courses with an M-ID',secC)
add('WEXP C, only where M-ID prefix is not already WEXP',[d for d in secC if d['prefix']!='WEXP'])
add('WEXP B, only where M-ID prefix is still WEXP',[d for d in secB if d['prefix']=='WEXP'])
json.dump(res,open('../sets_summary_part1.json','w'),indent=1)
for r in res: print(json.dumps(r))

print('=====PART2')
res2=[]
def add2(name,rows,note=''):
    r,m=stats(name,rows,note); res2.append(r); keep[name]=m
add2('WEXP cleanup B, only where M-ID prefix differs from the new code',[d for d in secB if d['prefix']!=d['newcommon']])
# A1/A2 plan
plan=json.load(open('kb/wexp_remint_out/2026-12-07/plan.json'))
print('A1 moves',len(plan['moves']),sum(m['members'] for m in plan['moves'].values()))
print('mt HORT M1106',sorted(mt['HORT M1106']),'mt CRIM M1330',sorted(mt['CRIM M1330']))
for k in sorted(mt['HORT M1106'])+sorted(mt['CRIM M1330']):
    s=sing.get(k) 
    print(k, (s['college'],s['subject'],s['course_number']) if s else ('fold' if k in mem else 'none'))
# S776 swaps
for old,new in [('HOTL','HOSP'),('BFIN','FINA'),('DTTC','DIET'),('MDIV','MDTC'),('SHME','SMTL')]:
    ids=[k for k in list(mem)+list(sing) if k.startswith(old+' ')]
    print('prefix',old,'->',new,'M-IDs still under old prefix:',len(ids),'folds',sum(1 for k in ids if k in mem), 'members',sum(len(mem[k]) if k in mem else 1 for k in ids))
    ids2=[k for k in list(mem)+list(sing) if k.startswith(new+' ')]
    print('   new prefix existing M-IDs',len(ids2))
# general slices
mm=[d for d in D if d['common'] and d['prefix']!=d['common']]
person_post=[d for d in mm if d['src']=='person' and d['dec_at']>='2026-11-28']
add2('G1 person rulings dated Nov 28 or later, prefix differs',person_post)
t3=[d for d in mm if d['was'] and d['was']!=d['common'] and d['prefix']==d['was']]
add2('G2 decision changed the common code and the M-ID still carries the old code',t3)
t3b=[d for d in t3 if d['dec_at']>='2026-11-28']
add2('G2b same, decision dated Nov 28 or later',t3b)
add2('G3 upper bound: any course whose M-ID prefix differs from its local subject common code',mm)
fold_cobi=[d for d in mm if d['src']=='cobi']
add2('G3b of upper bound: source cobi (picked by Sam or COBI)',fold_cobi)
for r in res2: print(json.dumps(r))
json.dump(res2,open('../sets_summary_part2.json','w'),indent=1)
