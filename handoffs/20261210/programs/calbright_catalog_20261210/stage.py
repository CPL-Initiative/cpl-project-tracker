import json, csv, glob, os, copy, gzip, hashlib, collections
D='/workspace/programs/calbright_catalog_20261210'
ROOT='/workspace/programs/tracker-main'
SLUG='calbright_credit'
os.chdir(D)
P=json.load(open('parsed.json'))
PDF_SHA=hashlib.sha256(open('calbright_catalog_2026-27.pdf','rb').read()).hexdigest()
TXT_SHA=hashlib.sha256(open('catalog.txt','rb').read()).hexdigest()
URL='https://www.calbright.edu/wp-content/uploads/2026/09/Final-Calbright-College-Academic-Catalog-2026-2027-September-18-2026.docx.pdf'
prov_base={
 'source_document':'Calbright College Academic Catalog 2026-2027, effective July 1, 2026 (102 pages; PDF title "Final Calbright College Academic Catalog 2026-2027 (September 18, 2026).docx")',
 'source_file':D+'/calbright_catalog_2026-27.pdf',
 'source_sha256':PDF_SHA,
 'text_file':D+'/catalog.txt',
 'text_sha256':TXT_SHA,
 'source_url':URL,
 'source_url_note':'handed over as a file; the same bytes (sha256 match) are served publicly at source_url, fetched with one plain request on 2026-12-10 (robots.txt allows it). This is the catalog the Oct 17 capture already read.',
 'handed_over':'handed over as a file attachment, 2026-12-10',
 'road':'handover',
 'catalog_year':'2026-2027',
 'flag':'source_handover_calbright_catalog_2026_27',
 'confidence':90,
 'confidence_basis':"same bar as Delta's 2026-27 SLO book hand-over (S786, #4458) and the Delta PLO hand-over staging",
 'parsed_by':'Programs bot, parse_catalog.py, 2026-12-10',
 'page_note':'page = PDF page; the printed page number is one less',
}
json.dump({'college':'Calbright College Credit','slug':SLUG,'url':URL,
  'fetched_by':'handed over as a file attachment on 2026-12-10; identical bytes served at the public address (plain request, robots.txt allows)',
  'fetched_at':'2026-12-10','catalog_year':'2026-2027','file':D+'/calbright_catalog_2026-27.pdf',
  'sha256':PDF_SHA,'bytes':os.path.getsize('calbright_catalog_2026-27.pdf'),'pages':102,
  'note':'Staged only, not filed in the repo. The Oct 17 capture (kb/program_requirements_college/calbright_credit/capture.json) already read this same public PDF but only its program-options table (PDF pages 15-17).'},
  open('staged_hand_filed_catalog_calbright_credit.json','w'),indent=1)

coci=[x for x in csv.DictReader(open(ROOT+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='CALBRIGHT']
for x in coci: x['TITLE']=x['TITLE'].strip()
bycn={x['CONTROL NUMBER']:x for x in coci}
recs={}
for f in glob.glob(ROOT+f'/kb/program_requirements_college/{SLUG}/records/*.json'):
    d=json.load(open(f)); recs[d['control_number']]=d
pcf=collections.defaultdict(list)
for x in csv.DictReader(gzip.open(ROOT+'/kb/reference/coci_program_course_file.csv.gz','rt',encoding='utf-8-sig')):
    if x['CollegeCode']=='211': pcf[x['ProgramControlNumber']].append(x['CrsId'].strip())

MAP={
 'Community Health Worker (CHW) Program':('44618','title variant: catalog adds "(CHW) Program"'),
 'Medical Coding Program':('38571','title variant: catalog adds "Program"'),
 'Information Technology Support Program':('38573','title variant: catalog adds "Program". 46480 carries the same title but is an Approved credit Certificate of Achievement; the catalog program is noncredit, so it pairs with the Active noncredit 38573'),
 'Network Technology Program':('41516','title variant: catalog adds "Program"'),
 'Defensive Cybersecurity Program':('38572','title variant: catalog adds "Program"'),
 'Offensive Cybersecurity Program':('44851','title variant: catalog adds "Program"; COCI status Approved (not Active)'),
 'CRM Platform Administration Program':('46233','title variant: catalog adds "Program"; the Inactive 40597 shares the title and was not used'),
 'Data Analysis Program':('42338','title variant: catalog adds "Program"'),
 'Human Resources Learning and Development Program':('43529','title variant: COCI "Human Resources: Learning and Development"'),
 'Human Resources Talent Acquisition Program':('43528','title variant: COCI "Human Resources: Talent Acquisition"'),
 'Project Management Program':('43231','title variant: catalog adds "Program"'),
 'Career Readiness':(None,'continuing-education micro-credentials; no COCI program'),
}
def spaced(c): return c[:-3]+' '+c[-3:]
def norm_code(c): return c.replace(' ','').upper()

for d in ('staged_records','staged_new_records','staged_no_catalog_entry','unmatched_catalog_programs'):
    os.makedirs(d,exist_ok=True)
    for f in glob.glob(d+'/*'): os.remove(f)

manifest=[]; rows=[]; course_rows=[]
matched_active=set()
for p in P:
    cn,note=MAP[p['title_printed']]
    outs=[o['text'] for o in p['outcomes']]
    cat_codes=[c['code'] for c in p['courses']]
    for i,o in enumerate(p['outcomes'],1):
        x=bycn.get(cn,{})
        rows.append([ 'Calbright College', cn or '', x.get('STATUS',''), x.get('TITLE',''), x.get('AWARD',''), p['title_printed'], i, o['text'], o['page'], o['page']-1, 'source_handover_calbright_catalog_2026_27', 90])
    for c in p['courses']:
        course_rows.append({'control_number':cn,'catalog_program':p['title_printed'],'code_printed':c['code'],'code':spaced(c['code']),'title_printed':c['title'],'clock_hours':c['clock_hours'],'pdf_page':c['page'],'description':c['description']})
    if cn is None:
        json.dump({'college':'Calbright College Credit','control_number':None,'title_printed':p['title_printed'],'pdf_page':p['pdf_page'],
                   'outcomes':outs,'note':note+'. Its 2 learning outcomes are staged here only; not a program record.',
                   'description':p['description'],'provenance':prov_base},open('unmatched_catalog_programs/career_readiness.json','w'),indent=1,ensure_ascii=False)
        manifest.append({'catalog_program':p['title_printed'],'pdf_page':p['pdf_page'],'control_number':'','coci_status':'','coci_title':'','coci_award':'',
            'match_note':note,'catalog_clock_hours':'','catalog_courses':'','catalog_outcomes':len(outs),'has_committed_record':False,
            'record_courses':'','record_course_hours':'','record_total':'','record_measure':'','record_outcomes':'','course_file_codes':'',
            'requirements_comparison':'not a COCI program','outcomes_action':'not a COCI program','staged_file':'unmatched_catalog_programs/career_readiness.json'})
        continue
    x=bycn[cn]
    if x['STATUS']=='Active': matched_active.add(cn)
    rec=recs.get(cn)
    listed=sorted(set(pcf.get(cn,[])))
    m={'catalog_program':p['title_printed'],'pdf_page':p['pdf_page'],'control_number':cn,'coci_status':x['STATUS'],'coci_title':x['TITLE'],'coci_award':x['AWARD'],
       'match_note':note,'catalog_clock_hours':p['clock_hours'],'catalog_courses':' '.join(f"{spaced(c['code'])}({c['clock_hours']}h)" for c in p['courses']),
       'catalog_outcomes':len(outs),'has_committed_record':bool(rec),'course_file_codes':' '.join(listed)}
    prov=dict(prov_base); prov.update({'catalog_entry':{'title_printed':p['title_printed'],'pdf_page':p['pdf_page'],'printed_page':p['pdf_page']-1},
        'match_method':'title variant (award: catalog noncredit / Certificate of Competency = COCI Noncredit program)' if cn!='44851' else 'title variant',
        'match_note':note,'coci_status':x['STATUS']})
    cat_req={'measure':'hours','program_clock_hours':p['clock_hours'],
             'courses':[{'code':spaced(c['code']),'code_printed':c['code'],'title_printed':c['title'],'clock_hours':c['clock_hours'],'pdf_page':c['page']} for c in p['courses']],
             'entry_requirements_printed':p['entry_requirements'] or None}
    if rec:
        r=rec['record']; blocks=r.get('blocks') or []
        rc=[c for b in blocks for c in b['courses']]
        rcodes=[norm_code(c['code']) for c in rc]
        same_codes = sorted(rcodes)==sorted(cat_codes)
        diffs=[]
        if not same_codes: diffs.append('course list differs')
        if any(c['units'] is None for c in rc): diffs.append('course hours not recorded')
        tu=r['program']['total_units']
        if tu.get('min') is None: diffs.append('program clock hours not recorded')
        if r['program']['measure']!='hours': diffs.append(f"measure recorded as {r['program']['measure']}")
        missing_listed=[c for c in listed if norm_code(c) not in cat_codes]
        m.update({'record_courses':' '.join(c['code'] for c in rc),'record_course_hours':'all null' if rc and all(c['units'] is None for c in rc) else ('n/a' if not rc else 'some'),
                  'record_total':tu.get('min'),'record_measure':r['program']['measure'],'record_outcomes':len(r['program'].get('outcomes') or [])})
        comp=('same courses; ' if same_codes else 'course list differs; ')+'; '.join(d for d in diffs if d!='course list differs')
        if missing_listed: comp+=f"; state course list also lists {' '.join(missing_listed)}, which the catalog does not print"
        m['requirements_comparison']=comp
        d=copy.deepcopy(rec)
        # fill proposed values in the staged copy
        d['record']['program']['outcomes']=outs
        d['record']['program']['measure']='hours'
        d['record']['program']['total_units']={'min':p['clock_hours'],'max':p['clock_hours']}
        hrs={c['code']:c['clock_hours'] for c in p['courses']}
        for b in d['record']['blocks']:
            for c in b['courses']:
                if norm_code(c['code']) in hrs: c['units']=hrs[norm_code(c['code'])]
        action='add_outcomes_and_hours_to_existing_record'
        d['staged_catalog_handover']={'action':action,'committed_record':f'kb/program_requirements_college/{SLUG}/records/{cn}.json',
            'committed':{'courses':[c['code'] for c in rc],'course_units_or_hours':[c['units'] for c in rc],'total_units':tu,'measure':r['program']['measure'],'outcomes':r['program'].get('outcomes') or [],
                         'source_url':rec['source_url'],'score_pass':rec['score'].get('pass')},
            'catalog':cat_req,'catalog_outcomes':outs,'requirements_comparison':comp,
            'state_course_list':listed,'state_listed_not_in_catalog':missing_listed,
            'provenance':prov,
            'note':'Staged copy of the committed record with the catalog program-page values filled in (outcomes, clock hours, measure). The committed record was read from the program-options table (PDF pages 15-17), which prints no hours or outcomes. Sky decides whether to load the filled copy or only the outcomes delta.'}
        if cn=='44851':
            d['staged_catalog_handover']['note']+=' COCI status Approved (not Active), so this is outside the Active count.'
        path=f'staged_records/{cn}.json'
        json.dump(d,open(path,'w'),indent=1,ensure_ascii=False)
        m['outcomes_action']='add_outcomes_to_existing_record' if not (r['program'].get('outcomes') or []) else 'compare'
    else:
        m.update({'record_courses':'','record_course_hours':'','record_total':'','record_measure':'','record_outcomes':0})
        m['requirements_comparison']='no committed record; catalog gives '+str(len(cat_codes))+' courses with clock hours and a program total'
        blocks=[{'name':p['title_printed'],'rule':'all','minimum':None,'option_group':None,'stated':{'min':p['clock_hours'],'max':p['clock_hours']},
                 'courses':[{'code':spaced(c['code']),'units':c['clock_hours'],'units_max':None,'alternatives':[],'catalog_addition':False} for c in p['courses']]}]
        d={'college':'Calbright College Credit','control_number':cn,'shape':'noncredit','title':x['TITLE'],'award':x['AWARD'],
           'source_url':URL+f"#page={p['pdf_page']}",'record_shape':6,'model':None,
           'record':{'program':{'section_heading':p['title_printed'],'measure':'hours','total_units':{'min':p['clock_hours'],'max':p['clock_hours']},
                     'open_elective_units':None,'degree_elective_units':{'min':None,'max':None},'ge_pattern':None,'degree_total':{'min':None,'max':None},
                     'ge_units':{'min':None,'max':None},'electives_fill_degree':False,'outcomes':outs,'careers':[]},
                     'blocks':blocks,'course_outcomes':[],'missing_explained':[],
                     'notes':['Built by hand from the catalog program page (hand-over). Not machine-scored.',
                              'The catalog lists the courses under "Core Courses" with no stated rule; recorded as all required, as the other Calbright records do.',
                              'Hours are clock hours as printed.']},
           'staged_catalog_handover':{'action':'new_record_from_catalog','committed_record':None,'catalog':cat_req,'catalog_outcomes':outs,
               'state_course_list':listed,'provenance':prov,
               'note':'No committed record exists. The harvest marks 42338 no_closed_list (reason courses_all_retired, kb/status/harvest_no_closed_list.json), yet the state course file lists BUS500 and BUS501 with course status Revision and the 2026-27 catalog prints both. Sky decides whether this record can load, since the reader skipped it for having no closed list.'}}
        path=f'staged_new_records/{cn}.json'
        json.dump(d,open(path,'w'),indent=1,ensure_ascii=False)
        m['outcomes_action']='new_record_with_outcomes'
    m['staged_file']=path
    manifest.append(m)

# COCI programs with no catalog entry
FLAG="active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)"
notcat=[]
matched_cn={MAP[p['title_printed']][0] for p in P}
for x in coci:
    cn=x['CONTROL NUMBER']
    if cn in matched_cn: continue
    rec=recs.get(cn)
    e={'control_number':cn,'status':x['STATUS'],'title':x['TITLE'],'award':x['AWARD'],'state_course_list':sorted(set(pcf.get(cn,[]))),
       'has_committed_record':bool(rec)}
    if x['STATUS']=='Active': e['flag']=FLAG
    elif x['STATUS']=='Approved': e['flag']='Approved (not Active) on the Chancellor\'s Office curriculum inventory and not in the current college catalog'
    else: e['flag']=f"{x['STATUS']}; not in the current catalog"
    if rec:
        e['committed_record_note']='committed record read from the program-options table; '+('places no courses' if not rec['record'].get('blocks') else 'copies the Information Technology Support courses')
    notcat.append(e)
    if rec:
        d=copy.deepcopy(rec); d['staged_catalog_handover']={'action':'no_change_not_in_catalog','flag':e['flag'],'provenance':prov_base}
        json.dump(d,open(f'staged_no_catalog_entry/{cn}.json','w'),indent=1,ensure_ascii=False)
json.dump(notcat,open('coci_not_in_catalog.json','w'),indent=1,ensure_ascii=False)

with open('manifest.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(manifest[0].keys())); w.writeheader(); w.writerows(manifest)
with open('plo_rows.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['college','control_number','coci_status','coci_title','coci_award','catalog_program','outcome_seq','outcome_text','pdf_page','printed_page','source','confidence']); w.writerows(rows)
with open('course_rows.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(course_rows[0].keys())); w.writeheader(); w.writerows(course_rows)

active=[x for x in coci if x['STATUS']=='Active']
counts={'catalog_programs':len([p for p in P if p['title_printed']!='Career Readiness']),'catalog_plus_career_readiness':len(P),
 'catalog_program_outcomes':sum(len(p['outcomes']) for p in P if p['title_printed']!='Career Readiness'),
 'career_readiness_outcomes':sum(len(p['outcomes']) for p in P if p['title_printed']=='Career Readiness'),
 'catalog_matched_active':len(matched_active),
 'catalog_matched_approved':sum(1 for m in manifest if m['coci_status']=='Approved'),
 'catalog_no_coci_match':1,
 'active_coci':len(active),'active_coci_not_in_catalog':len([e for e in notcat if e['status']=='Active']),
 'approved_coci':len([x for x in coci if x['STATUS']=='Approved']),
 'distinct_catalog_courses':len({c['code_printed'] for c in course_rows}),
 'course_level_outcomes_printed':0,
 'pdf_sha256':PDF_SHA}
json.dump(counts,open('counts.json','w'),indent=1)
print(json.dumps(counts,indent=1))
for m in manifest: print(m['control_number'],m['catalog_program'],'|',m['coci_status'],'|',m['catalog_courses'],'|',m['record_courses'],'|',m['requirements_comparison'],'|',m['outcomes_action'],'|',m['course_file_codes'])
for e in notcat: print('NOT IN CATALOG',e['control_number'],e['status'],e['title'],e['has_committed_record'],e['state_course_list'])
