import json,csv,glob,os,re,copy,hashlib,difflib
R='/workspace/lay/repo'
M=json.load(open('match.json'))
P=json.load(open('paras.json'))
rows={x['CONTROL NUMBER']:x for x in csv.DictReader(open(R+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='TAFT'}
recs={}
for f in glob.glob(R+'/kb/program_requirements_college/taft/records/*.json'):
    d=json.load(open(f)); recs[d['control_number']]=d
DOCX='/workspace/programs/handovers/taft-2026-27-catalog.docx'
TXT='/workspace/programs/handovers/taft-2026-27-catalog.txt'
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
DSHA,TSHA=sha(DOCX),sha(TXT)
assert DSHA=='5895bc99e10b3539ab9019e3aec9a9107056cb1c3dc6e263c121a25430c22e2e'
assert TSHA=='05859f2bb3822b9b33ea61044b9e601b4b428fd0ec9fa7a8dd042a7057981b4e'
FLAG='source_handover_taft_catalog_2026_27'
def n(s): return ' '.join(re.sub(r'[^a-z0-9 ]',' ',s.lower().replace('\u00a0',' ')).split())
# second Dental Hygiene printing (uppercase heading, inside the award section)
dh2=[]
for s in P[5323]['segs']:
    s=s.replace('\u00a0',' ').replace('\t',' ').strip()
    m=re.match(r'^\d+\.\s*(.*)$',s)
    if m: dh2.append(m.group(1).strip())
assert len(dh2)==6
lines=open(TXT,encoding='utf-8').read().split('\n')
dh2_line=next(k+1 for k,l in enumerate(lines) if l.strip()=='PROGRAM LEARNING OUTCOMES')

def receipt(m, extra=None):
    r={'source_document':'Taft College 2026-2027 Catalog (Word file handed over by Sam on Dec 15, 2026)',
       'source_file':DOCX,'source_sha256':DSHA,'text_file':TXT,'text_sha256':TSHA,
       'source_url':None,'source_url_note':'handed over as a file; no public address recorded',
       'road':'handover','catalog_year':'2026-2027','flag':FLAG,
       'section':'Degrees and Certificates > '+m['section'],
       'heading':'Program Learning Outcomes',
       'award_heading_in_catalog':m['catalog_award_heading'].strip(),
       'docx_paragraph_index':m['docx_para'],'text_file_line':m['txt_line'],
       'block_number':m['block'],
       'parsed_by':'Programs bot, parse_blocks.py, 2026-12-15'}
    if extra: r.update(extra)
    return r

for d in ('staged/taft/records','staged/taft/outcomes_only','staged/taft/keep_existing','unmatched_blocks'):
    os.makedirs(d,exist_ok=True)
manifest=[]
for m in M:
    cn=m['cn']
    if not cn:
        json.dump({'block':m['block'],'section':m['section'],'catalog_award_heading':m['catalog_award_heading'],'lead_in':m['lead_in'],
                   'outcomes':m['outcomes'],'why_unmatched':m['note'],'receipt':receipt(m)},
                  open('unmatched_blocks/block_%02d.json'%m['block'],'w'),ensure_ascii=False,indent=1)
        manifest.append({'block':m['block'],'control_number':'','coci_status':'','coci_title':'','catalog_award_heading':m['catalog_award_heading'],
                         'outcomes':len(m['outcomes']),'confidence':0,'action':'block_no_active_coci_program','file':''})
        continue
    x=rows[cn]; d=recs.get(cn)
    committed=(d['record']['program'].get('outcomes') or []) if d else []
    bo=m['outcomes']
    if not d: action='outcomes_only_no_record_yet'
    elif not committed: action='add_outcomes_to_existing_record'
    elif [n(a) for a in committed]==[n(b) for b in bo]: action='keep_existing_same'
    elif cn=='31290' and all(any(n(c)==n(b) for b in bo) for c in committed) and len(committed)<len(bo): action='complete_partial_outcomes'
    else: action='keep_existing_wording_differs'
    prov=receipt(m)
    prov.update({'match_method':m['method'],'match_confidence':m['confidence'],'match_note':m['note'] or None,'coci_status':x['STATUS']})
    if cn=='40806':
        prov['second_printing']={'heading':'PROGRAM LEARNING OUTCOMES','docx_paragraph_index':5323,'text_file_line':dh2_line,
            'where':'inside the "Dental Hygiene:  Associate of Science" award section, before Program Requirements','outcomes':dh2,
            'note':'The committed record matches this second printing word for word; block 13 (the section-level block) words the same six outcomes slightly differently.'}
    staged_block={'action':action,'comparison_with_committed_record':('no_record' if not d else 'no_outcomes_in_record' if not committed else
                     'same' if action=='keep_existing_same' else 'record_partial_cut_off' if action=='complete_partial_outcomes' else 'wording_differs'),
        'committed_record':('kb/program_requirements_college/taft/records/%s.json'%cn) if d else None,
        'committed_outcome_count':len(committed) if d else 0,'catalog_outcome_count':len(bo),
        'confidence':m['confidence'],'provenance':prov,'catalog_outcomes':bo,
        'loaded':False,'for':'Sky: load as a hand-over read; nothing loaded, nothing on any branch'}
    if action in ('keep_existing_same','keep_existing_wording_differs'):
        out=copy.deepcopy(d); out['staged_plo_handover']=staged_block
        path='staged/taft/keep_existing/%s.json'%cn
    elif action in ('add_outcomes_to_existing_record','complete_partial_outcomes'):
        out=copy.deepcopy(d)
        out['record']['program']['outcomes']=list(bo)
        if action=='complete_partial_outcomes': staged_block['committed_outcomes']=committed
        out['staged_plo_handover']=staged_block
        path='staged/taft/records/%s.json'%cn
    else:
        out={'college':'Taft College','control_number':cn,'title':x['TITLE'].strip(),'award':x['AWARD'],'source_url':None,'record_shape':5,
             'record':{'program':{'section_heading':m['catalog_award_heading'].strip(),'outcomes':list(bo)}},
             'staged_plo_handover':staged_block}
        staged_block['note']='Outcomes only. This program has no committed requirements record, so there is no record to copy. Sky decides how an outcomes-only program is filed; do not load this as a full requirements record.'
        path='staged/taft/outcomes_only/%s.json'%cn
    json.dump(out,open(path,'w'),ensure_ascii=False,indent=1)
    manifest.append({'block':m['block'],'control_number':cn,'coci_status':x['STATUS'],'coci_title':x['TITLE'].strip(),'catalog_award_heading':m['catalog_award_heading'].strip(),
                     'outcomes':len(bo),'confidence':m['confidence'],'action':action,'file':path})
with open('manifest.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(manifest[0])); w.writeheader(); w.writerows(manifest)
import collections
print(collections.Counter(m['action'] for m in manifest))
for m in manifest: print(m['block'],m['control_number'],m['action'],m['outcomes'],m['confidence'],m['file'])
