import json,collections,csv,re,glob,os
exec(open('../analyze3.py').read().split("print('=====PART2')")[0].replace("print(","(lambda *a,**k:None)("))  # reuse defs quietly
# ---- reference indexes
art=json.load(open('kb/coci_articulations.json'))['articulations']
art_by=collections.defaultdict(list)
for a in art: art_by[a['course_id']].append(a['exhibit_id'])
cur_key=collections.Counter(cur.keys())
cur_ptr=collections.Counter(v['merge_into'] for v in cur.values() if 'merge_into' in v)  # M-ID is target of N merges
cur_src=set(k for k,v in cur.items() if 'merge_into' in v)
prom_n={k:len(v.get('official_targets',{})) for k,v in prom.items()}
blast=json.load(open('prototype/ccr_remint_blast.json'))['identities']
rank=list(csv.DictReader(open('/workspace/cobix/cte-remint/mapped_remint_rank_20261202_pool.csv')))
rank_by={r['mid']:r for r in rank}
rank500=set(r['mid'] for r in rank if r.get('rank','').replace('pool ','').isdigit() and int(r['rank'].replace('pool ',''))<=500)
print('rank rows',len(rank),'rank <=500',len(rank500), rank[0]['rank'], rank[-1]['rank'])
TOK=re.compile(r'\b[A-Z0-9]{2,5} M[0-9A-Z]{4}\b')
def tok(txt): return collections.Counter(TOK.findall(txt))
hunts=tok(json.dumps(json.load(open('kb/status/collect_hunts.json'))))
prio=tok(json.dumps(json.load(open('kb/status/priority_items.json'))))
doubt=tok(json.dumps(json.load(open('kb/ccr_doubt.json'))))
cd=tok(json.dumps(json.load(open('kb/status/commons_data.json'))))
fr=tok(json.dumps(json.load(open('kb/reference/foldretire_rulings.json')))+json.dumps(json.load(open('kb/reference/foldlook_rulings.json'))))
cw=tok(json.dumps(json.load(open('kb/course_crosswalk.json'))))
look=tok(open('coci_lookup_data.js',encoding='utf-8',errors='ignore').read())
pf_flag=set(); 
for x in pf.get('flagged_for_review',[]):
    pf_flag.add(x.get('from_mid'))
pf_folded=collections.Counter(x.get('from_mid') for x in pf.get('folded',[]))
kine=['KINE M1524','KINE M1553','KINE M1568','KINE M1762','KINE M1847']
def refs(mid):
    return dict(
      artic=len(art_by.get(mid,())),
      cur_row=1 if mid in cur else 0,
      cur_merge_pointer_in=cur_ptr.get(mid,0),
      cur_is_merged_source=1 if mid in cur_src else 0,
      promotions=prom_n.get(mid,0),
      blast=1 if mid in blast else 0,
      rank_pool=1 if mid in rank_by else 0,
      rank_top500=1 if mid in rank500 else 0,
      hunts=hunts[mid], prio=prio[mid], doubt=doubt[mid], commons_data=cd[mid], foldrulings=fr[mid],
      cw=cw[mid], lookup_rows=look[mid],
      cid_pattern_from=pf_folded.get(mid,0)+(1 if mid in pf_flag else 0)+(1 if mid in emptied else 0),
    )
sets={}
def mids_of(name): return set(keep[name].keys())
import sys
# rebuild keep via part1 (exec ran add() already) + part2 sets
exec(open('../analyze3.py').read().split("print('=====PART2')")[1].replace("print(","(lambda *a,**k:None)("))
sets['TRVL held set (12 cards + 4 outside members)']=set(['TRVL M1001','TRVL M1002','TRVL M1003','TRVL M1004']+['TRVL M10A'+c for c in 'ABCDEFGH']+['ATC M10AU','ATC M10AV','TT M10AD','TT M10AF'])
sets['WEXP A1 (9 old ids)']=set(plan['moves'].keys())
sets['WEXP A1 (9 new ids)']=set(m['new_id'] for m in plan['moves'].values())
sets['WEXP A2 + splits (CRIM M10HY, WEXP M10HY, WEXP M10CZ, HORT M1106, CRIM M1330, HORT M10KU, CRIM M10HX, CRIM M10HZ)']=set(['CRIM M10HY','WEXP M10HY','WEXP M10CZ','HORT M1106','CRIM M1330','HORT M10KU','CRIM M10HX','CRIM M10HZ'])
sets['Citrus batch (89 M-IDs whose prefix differs)']=set(keep['Citrus batch, only courses whose M-ID prefix differs from the new code'])
sets['Citrus batch (all 125)']=set(keep['Citrus batch, all 9 codes (courses with an M-ID)'])
sets['WEXP B (51 M-IDs whose prefix differs)']=set(keep['WEXP cleanup B, only where M-ID prefix differs from the new code'])
sets['G2b (289)']=set(keep['G2b same, decision dated Nov 28 or later'])
sets['G2 (2,079)']=set(keep['G2 decision changed the common code and the M-ID still carries the old code'])
sets['G3 upper bound (20,405)']=set(keep['G3 upper bound: any course whose M-ID prefix differs from its local subject common code'])
named=set()
for k in ['TRVL held set (12 cards + 4 outside members)','Citrus batch (89 M-IDs whose prefix differs)','WEXP B (51 M-IDs whose prefix differs)']: named|=sets[k]
sets['Named sets union (TRVL + Citrus 89 + WEXP B 51)']=named
out={}
for name,ms in sets.items():
    agg=collections.Counter(); has=collections.Counter()
    for m in ms:
        r=refs(m)
        for k,v in r.items():
            agg[k]+=v
            if v: has[k]+=1
    out[name]=dict(mids=len(ms),total_refs=dict(agg),mids_with_ref=dict(has))
    print(name,len(ms)); print('  total',dict(agg)); print('  mids with',dict(has))
# kinesiology
print('Kinesiology five')
for k in kine:
    print(k, refs(k), 'in G3?',k in sets['G3 upper bound (20,405)'],'G2?',k in sets['G2 (2,079)'], 'in rank:',rank_by.get(k,{}).get('rank'))
# which sets include rank-500 M-IDs
for name,ms in sets.items():
    print('top500 overlap',name,len(ms&rank500),'pool',len(ms&set(rank_by)))
json.dump(out,open('../refs_by_set.json','w'),indent=1)
