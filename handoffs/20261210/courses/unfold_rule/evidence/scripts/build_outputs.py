import json,csv,collections,re,os
exec(open('../analyze4.py').read().split("sets={}")[0])   # reuse indexes + refs()
exec(open('../analyze3.py').read().split("print('=====PART2')")[1].replace("print(","(lambda *a,**k:None)("))
T=json.load(open('../../top500_queue_2026-12-10/top500_sets_and_summary.json'))
u567=set(T['S8'])|set(T['V8']); u585=u567|set(T['S10'])|set(T['V10'])
print('union567',len(u567),'union585',len(u585))
CIT={'SOC':'SOCI','CS':'COMP','MTRK':'DIES','ACCT':'ACCT','UAS':'UASY','VNRS':'VNRS','LIBT':'LIBT','EOPS':'EOPS','MUSC':'MUSC'}
Wb={(r['college'],r['local_subject_code']):r['common_code'] for r in W if 'cleanup B' in r['basis']}
rows=[]
def addrow(setname,d,newc):
    rows.append(dict(set=setname,college=d['college'],local_code=d['code'],number=d['number'],title=d['title'],mid=d['mid'],mid_prefix=d['prefix'],new_common=newc,mid_total_members=total_members(d['mid']),control=d['control'],cid_or_ccn=d['cid'] or d['ccn'] or ''))
for d in D:
    if d['slug']=='citrus' and d['code'] in CIT and d['prefix']!=CIT[d['code']]: addrow('Citrus batch',d,CIT[d['code']])
    k=(d['college'],d['code'])
    if k in Wb and d['prefix']!=Wb[k]: addrow('WEXP cleanup B',d,Wb[k])
# TRVL
for k in ['TRVL M10AA','TRVL M10AB','TRVL M10AC','TRVL M10AD','TRVL M10AE','TRVL M10AF','TRVL M10AG','TRVL M10AH']:
    s=sing[k]; rows.append(dict(set='Saddleback TRVL to TOUR (held)',college=s['college'],local_code=s['subject'],number=s['course_number'],title=s['common_title'],mid=k,mid_prefix='TRVL',new_common='TOUR',mid_total_members=1,control=s['control_number'],cid_or_ccn=''))
# merge groups for TRVL cards
grp={'TRVL M1001':['TRVL M10AA','TRVL M10AB'],'TRVL M1002':['TRVL M10AH','ATC M10AU','TT M10AD'],'TRVL M1003':['TRVL M10AG','ATC M10AV'],'TRVL M1004':['TRVL M10AF','TT M10AF']}
with open('../trvl_merge_groups.json','w') as f: json.dump(grp,f,indent=1)
G2=[d for d in D if d['common'] and d['was'] and d['was']!=d['common'] and d['prefix']==d['was']]
for d in G2: addrow('G2 recoded since filing, M-ID still on old code',d,d['common'])
fields=['set','college','local_code','number','title','mid','mid_prefix','new_common','mid_total_members','control','cid_or_ccn']
with open('../touched_courses.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=fields); w.writeheader(); w.writerows(rows)
print('course rows',len(rows),collections.Counter(r['set'] for r in rows))
# M-ID table
bymid=collections.defaultdict(list)
for r in rows: bymid[(r['set'],r['mid'])].append(r)
out=[]
for (sname,mid),rs in bymid.items():
    tm=total_members(mid); n=len(rs); r=refs(mid)
    if sname.startswith('Saddleback'): outcome='held: re-key singleton (curation merge card follows)'
    elif tm<=1: outcome='singleton: not a fold, re-key only'
    elif n>=tm: outcome='fold retired entirely'
    elif tm-n==1: outcome='fold left with 1 member (a singleton in effect)'
    else: outcome='fold left with %d members'%(tm-n)
    out.append(dict(set=sname,mid=mid,set_courses=n,mid_total_members=tm,outcome=outcome,
       carries_cid_ccn_evidence='yes' if (mid in prom or mid in cidmid or mid in pf_from or mid in emptied) else 'no',
       in_promotions=r['promotions'],in_pattern_fold_files=r['cid_pattern_from'],
       exhibit_articulations=r['artic'],kb_curation_rows=r['cur_row'],merged_into_this_card=r['cur_merge_pointer_in'],this_card_merged_into_another=r['cur_is_merged_source'],
       blast_radius_listed=r['blast'],coci_lookup_rows=r['lookup_rows'],rank_pool=rank_by.get(mid,{}).get('rank',''),top500_union_567='yes' if mid in u567 else 'no',top500_union_585='yes' if mid in u585 else 'no',
       hunts=r['hunts'],priority_items=r['prio'],ccr_doubt=r['doubt'],commons_data=r['commons_data']))
fn=list(out[0].keys())
with open('../touched_mids.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=fn); w.writeheader(); w.writerows(out)
# summaries
summ={}
for sname in set(o['set'] for o in out):
    os_=[o for o in out if o['set']==sname]
    c=collections.Counter(o['outcome'].split(' left with')[0] if 'left with' in o['outcome'] else o['outcome'] for o in os_)
    summ[sname]=dict(mids=len(os_),courses=sum(o['set_courses'] for o in os_),outcomes=dict(c),
      cid_ccn_mids=sum(1 for o in os_ if o['carries_cid_ccn_evidence']=='yes'),
      in_top500_567=sum(1 for o in os_ if o['top500_union_567']=='yes'),in_top500_585=sum(1 for o in os_ if o['top500_union_585']=='yes'),
      refs={k:sum(o[k] for o in os_) for k in ['exhibit_articulations','kb_curation_rows','merged_into_this_card','this_card_merged_into_another','in_promotions','in_pattern_fold_files','blast_radius_listed','coci_lookup_rows','hunts','priority_items','ccr_doubt','commons_data']},
      mids_with_ref={k:sum(1 for o in os_ if o[k]) for k in ['exhibit_articulations','kb_curation_rows','merged_into_this_card','this_card_merged_into_another','in_promotions','in_pattern_fold_files','blast_radius_listed','coci_lookup_rows','hunts','priority_items','ccr_doubt','commons_data']})
json.dump(summ,open('../touched_summary.json','w'),indent=1)
print(json.dumps(summ,indent=1))
# union of named
nm=set(o['mid'] for o in out if not o['set'].startswith('G2'))
print('named union mids',len(nm),'courses', sum(1 for r in rows if not r['set'].startswith('G2')))
