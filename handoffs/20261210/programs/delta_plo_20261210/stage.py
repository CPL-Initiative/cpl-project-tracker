import json, csv, re, glob, difflib, hashlib, collections, os, copy
ROOT='/workspace/programs/tracker-main'
OUT='.'
M=json.load(open('match.json'))
rows=[x for x in csv.DictReader(open(ROOT+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='SAN JOAQUIN DELTA']
for x in rows: x['TITLE']=x['TITLE'].strip()
act={x['CONTROL NUMBER']:x for x in rows if x['STATUS']=='Active'}
recs={}
for f in glob.glob(ROOT+'/kb/program_requirements_college/san_joaquin_delta/records/*.json'):
    d=json.load(open(f)); recs[d['control_number']]=d
PDF_SHA='00b0f849fc55e1d1695a5dcbdb0e6cefff734e75e9fdb0424e2076b9133691b5'
TXT_SHA='b7e9b18677719fbe9590f29d1af66cda36b0784370dfd2586d19e35adce47d76'
FLAG='source_handover_delta_plo_2026_27'
def n(s): return ' '.join(re.sub(r'[^a-z0-9 ]',' ',s.lower()).split())
def compare(b, ro):
    if not ro: return 'no_outcomes_in_record'
    if sorted(map(n,b))==sorted(map(n,ro)): return 'same'
    ub=[x for x in b if not any(difflib.SequenceMatcher(None,n(x),n(y)).ratio()>=0.85 for y in ro)]
    ur=[y for y in ro if not any(difflib.SequenceMatcher(None,n(x),n(y)).ratio()>=0.85 for x in b)]
    if not ub and not ur: return 'wording_differs'
    # lead-in differences the fuzzy test misses: strip common lead-ins and compare again
    def strip(t):
        t=n(t)
        for p in ('upon successful completion of the ',):
            if t.startswith(p):
                k=t.find(' will ')
                if k>0: t=t[k+6:]
        for p in ('students will have ','students will ','the major in ','demonstrate '):
            if t.startswith(p): t=t[len(p):]
        return t
    ub2=[x for x in b if not any(difflib.SequenceMatcher(None,strip(x),strip(y)).ratio()>=0.85 for y in ro)]
    ur2=[y for y in ro if not any(difflib.SequenceMatcher(None,strip(x),strip(y)).ratio()>=0.85 for x in b)]
    return 'wording_differs' if not ub2 and not ur2 else 'content_differs'

prov_base={
 'source_document':'San Joaquin Delta College, Program Learning Outcomes, 2026-2027 Academic Year, Office of Instruction and Planning (43 pages)',
 'source_file':'/workspace/commons-bots/courses/evidence/delta_plo/delta_program_learning_outcomes.pdf',
 'source_sha256':PDF_SHA,
 'text_file':'/workspace/commons-bots/courses/evidence/delta_plo/dplo.txt',
 'text_sha256':TXT_SHA,
 'source_url':None,
 'source_url_note':'handed over as a file; no public address recorded',
 'handed_over':'handed to the Courses bot, saved 2026-12-09 06:46 PT',
 'road':'handover',
 'catalog_year':'2026-2027',
 'flag':FLAG,
 'confidence':90,
 'confidence_basis':'same bar as Delta\'s 2026-27 SLO book hand-over (S786, #4458)',
 'parsed_by':'Programs bot, parse_delta_plo.py, 2026-12-10',
}

# group book entries by cn
by_cn=collections.defaultdict(list)
unmatched=[]
for r in M:
    if r['cn']: by_cn[r['cn']].append(r)
    else: unmatched.append(r)

os.makedirs('staged_records',exist_ok=True)
os.makedirs('staged_outcomes_only',exist_ok=True)
os.makedirs('unmatched_book_programs',exist_ok=True)
for d in ('staged_records','staged_outcomes_only','unmatched_book_programs'):
    for f in glob.glob(d+'/*'): os.remove(f)

manifest=[]
for cn, rs in sorted(by_cn.items()):
    primary=rs[0]
    if cn=='31651':
        primary=[r for r in rs if r['book']['title_printed']=='Physics 2.0'][0]
    book=[o['text'] for o in primary['book']['outcomes']]
    x=primary['coci']
    cmp_=compare(book, primary['rec_outcomes'])
    has_rec=cn in recs
    if not has_rec: action='outcomes_only_no_record_yet'
    elif cmp_=='no_outcomes_in_record': action='add_outcomes_to_existing_record'
    elif cmp_=='same': action='keep_existing_same'
    elif cmp_=='wording_differs': action='keep_existing_wording_differs'
    else: action='review_content_differs'
    prov=dict(prov_base)
    prov['book_entries']=[{'department':r['book']['dept'],'title_printed':r['book']['title_printed'],'award_printed':r['book']['award_printed'],'page':r['book']['page'],'outcomes':len(r['book']['outcomes'])} for r in rs]
    prov['match_method']=primary['method']
    prov['match_note']=primary['note']
    prov['coci_status']=x['STATUS']
    if len(rs)>1:
        prov['duplicate_book_entries_note']='The book lists this program twice (Physics 2.0, p. 39, and Physics for Transfer (AS-T), p. 40) with the same four outcomes apart from "problem"/"problems". The Physics 2.0 entry is staged, since the 2026-27 catalog names the program Physics 2.0, AS-T.'
    staged_meta={'action':action,'comparison_with_committed_record':cmp_,'committed_record':'kb/program_requirements_college/san_joaquin_delta/records/%s.json'%cn if has_rec else None,
                 'committed_outcome_count':len(primary['rec_outcomes']),'book_outcome_count':len(book),
                 'provenance':prov}
    if has_rec:
        d=copy.deepcopy(recs[cn])
        if action=='add_outcomes_to_existing_record':
            d['record']['program']['outcomes']=book
            d.setdefault('reconciled',[])
        d['staged_plo_handover']=staged_meta
        if action!='add_outcomes_to_existing_record':
            d['staged_plo_handover']['book_outcomes']=book
        path=f'staged_records/{cn}.json'
    else:
        d={'college':'San Joaquin Delta College','control_number':cn,'title':x['TITLE'],'award':x['AWARD'],
           'source_url':None,'record_shape':5,
           'record':{'program':{'section_heading':f"{primary['book']['title_printed']} — {primary['book']['award_printed']}",'outcomes':book}},
           'staged_plo_handover':staged_meta}
        d['staged_plo_handover']['note']='Outcomes only. This program has no committed requirements record (it is one of Delta\'s programs with no closed course list or no page found), so there is no record to copy. Sky decides how an outcomes-only program is filed; do not load this as a full requirements record.'
        path=f'staged_outcomes_only/{cn}.json'
    json.dump(d,open(path,'w'),indent=1,ensure_ascii=False)
    manifest.append({'control_number':cn,'coci_status':x['STATUS'],'coci_title':x['TITLE'],'coci_award':x['AWARD'],
        'book_title':primary['book']['title_printed'],'book_award':primary['book']['award_printed'],'book_page':primary['book']['page'],
        'match_method':primary['method'],'match_note':primary['note'] or '','book_outcomes':len(book),
        'committed_outcomes':len(primary['rec_outcomes']),'has_committed_record':has_rec,'comparison':cmp_,'action':action,'staged_file':path})

for r in unmatched:
    b=r['book']
    fn='unmatched_book_programs/'+re.sub(r'[^a-z0-9]+','_',b['title_printed'].lower()).strip('_')+'.json'
    json.dump({'college':'San Joaquin Delta College','control_number':None,'title_printed':b['title_printed'],'award_printed':b['award_printed'],
      'department':b['dept'],'page':b['page'],'outcomes':[o['text'] for o in b['outcomes']],'note':r['note'],'provenance':prov_base},open(fn,'w'),indent=1,ensure_ascii=False)
    r['file']=fn

with open('manifest.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(manifest[0].keys())); w.writeheader(); w.writerows(manifest)

# one row per program per outcome
with open('plo_rows.csv','w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['college','control_number','coci_status','coci_title','coci_award','department','book_title','book_award','outcome_seq','outcome_text','page','match_method','source','confidence'])
    for r in M:
        b=r['book']; x=r.get('coci') or {}
        for i,o in enumerate(b['outcomes'],1):
            w.writerow(['San Joaquin Delta College',r['cn'] or '',x.get('STATUS',''),x.get('TITLE',''),x.get('AWARD',''),b['dept'],b['title_printed'],b['award_printed'],i,o['text'],o['page'],r['method'],FLAG,90])

# active COCI not in book
matched_active={cn for cn,rs in by_cn.items() if rs[0]['coci']['STATUS']=='Active'}
coci_only=[]
for cn in sorted(set(act)-matched_active, key=lambda c: act[c]['TITLE']):
    coci_only.append({'control_number':cn,'title':act[cn]['TITLE'],'award':act[cn]['AWARD'],
      'flag':"active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)",
      'has_committed_record':cn in recs})
json.dump(coci_only,open('active_coci_not_in_book.json','w'),indent=1,ensure_ascii=False)

C=collections.Counter
summ={
 'book_programs':len(M),'book_outcomes':sum(len(r['book']['outcomes']) for r in M),
 'book_matched_to_active_coci_entries':sum(1 for r in M if r['cn'] and r['coci']['STATUS']=='Active'),
 'book_matched_to_active_coci_distinct':len(matched_active),
 'book_matched_to_approved_coci':sum(1 for r in M if r['cn'] and r['coci']['STATUS']=='Approved'),
 'book_no_coci_match':len(unmatched),
 'active_coci':len(act),'active_coci_not_in_book':len(coci_only),
 'actions':dict(C(m['action'] for m in manifest)),
 'actions_active':dict(C(m['action'] for m in manifest if m['coci_status']=='Active')),
 'match_methods':dict(C(r['method'] for r in M)),
}
json.dump(summ,open('counts.json','w'),indent=1)
print(json.dumps(summ,indent=1))
for c in coci_only: print(' ',c['control_number'],c['title'])
