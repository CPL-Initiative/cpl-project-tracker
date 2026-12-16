import json,csv,copy,hashlib,os
R='/workspace/lay/repo'
M={m['block']:m for m in json.load(open('match.json'))}
rows={x['CONTROL NUMBER']:x for x in csv.DictReader(open(R+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='TAFT'}
DOCX='/workspace/programs/handovers/taft-2026-27-catalog.docx'; TXT='/workspace/programs/handovers/taft-2026-27-catalog.txt'
sha=lambda p: hashlib.sha256(open(p,'rb').read()).hexdigest()
DSHA,TSHA=sha(DOCX),sha(TXT)
assert DSHA.startswith('5895bc99') and TSHA.startswith('05859f2b')
RULING="Block applied at the section level under the owner's ruling of Dec 15, 2026: in Taft's Administrative Services, Early Care, Management and Welding sections, the outcomes block placed before the degree also counts for the certificates in that same section."
# cn, section block, certificate award heading, para, text line, match note, confidence
C=[
 ('20602',2,'Administrative Services: Certificate of Achievement',4322,2488,'Administrative Services certificate of achievement, printed in the Administrative Services section.',85),
 ('30284',2,'Administrative Services II: Certificate of Achievement',4377,2495,'Administrative Services II certificate of achievement, printed in the Administrative Services section.',85),
 ('19514',18,'Early Care, Education, and Family Studies: Certificate of Achievement',5722,3152,'Early Care, Education, and Family Studies certificate, printed in the Early Care, Education, and Family Studies section.',85),
 ('15509',18,'Early Intervention Assistant I: Certificate of Achievement',5767,3167,'Early Intervention Assistant I certificate, printed in the Early Care, Education, and Family Studies section.',85),
 ('15508',18,'Early Intervention Assistant II: Certificate of Achievement',5800,3173,'Early Intervention Assistant II certificate, printed in the Early Care, Education, and Family Studies section.',85),
 ('30282',18,'Child Development Associate Teacher: Certificate of Achievement',5914,3187,'COCI "Associate Teacher in Early Care, Education, and Family Studies"; printed as "Child Development Associate Teacher: Certificate of Achievement" in the Early Care, Education, and Family Studies section. No committed record.',80),
 ('30283',18,'Teacher: Certificate of Achievement',5932,3193,'COCI "Teacher in Early Care, Education, and Family Studies"; printed as "Teacher: Certificate of Achievement" in the Early Care, Education, and Family Studies section. No committed record.',80),
 ('30281',18,'Master Teacher: Certificate of Achievement',5962,3199,'COCI "Master Teacher in Early Care Education & Family Studies"; printed as "Master Teacher: Certificate of Achievement" in the Early Care, Education, and Family Studies section. No committed record.',80),
 ('18009',36,'Management: Certificate of Achievement',8765,4006,'Management certificate of achievement, printed in the Management section.',85),
 ('36461',51,'Structural Code Welding: Certificate of Achievement',10498,4636,'Structural Code Welding certificate, printed in the Welding Technology section.',85),
 ('36460',51,'Pipe Code Welding: Certificate of Achievement',10514,4640,'Pipe Code Welding certificate, printed in the Welding Technology section.',85),
]
os.makedirs('staged/taft/section_certificates',exist_ok=True)
man=[]
for cn,b,award,para,line,note,conf in C:
    x=rows[cn]; assert x['STATUS']=='Active',cn
    m=M[b]; bo=m['outcomes']
    rf=R+'/kb/program_requirements_college/taft/records/%s.json'%cn
    d=json.load(open(rf)) if os.path.exists(rf) else None
    committed=(d['record']['program'].get('outcomes') or []) if d else []
    assert not committed, cn
    prov={'source_document':'Taft College 2026-2027 Catalog (Word file handed over by Sam on Dec 15, 2026)',
      'source_file':DOCX,'source_sha256':DSHA,'text_file':TXT,'text_sha256':TSHA,
      'source_url':None,'source_url_note':'handed over as a file; no public address recorded',
      'road':'handover','catalog_year':'2026-2027','flag':'source_handover_taft_catalog_2026_27',
      'section':'Degrees and Certificates > '+m['section'].strip(),'heading':'Program Learning Outcomes',
      'award_heading_in_catalog':award,'certificate_award_docx_paragraph_index':para,'certificate_award_text_file_line':line,
      'docx_paragraph_index':m['docx_para'],'text_file_line':m['txt_line'],'block_number':b,
      'block_lead_in':m['lead_in'],
      'parsed_by':'Programs bot, parse_blocks.py and stage_section_certs.py, 2026-12-15',
      'match_method':'section-level application under the owner ruling of Dec 15, 2026',
      'match_confidence':conf,'match_note':note,'coci_status':x['STATUS'],
      'ruling_note':RULING,'section_block_degree_control_number':m['cn']}
    action='add_outcomes_to_existing_record' if d else 'outcomes_only_no_record_yet'
    sb={'action':action,'comparison_with_committed_record':'no_outcomes_in_record' if d else 'no_record',
        'committed_record':('kb/program_requirements_college/taft/records/%s.json'%cn) if d else None,
        'committed_outcome_count':0,'catalog_outcome_count':len(bo),'confidence':conf,
        'provenance':prov,'catalog_outcomes':list(bo),'loaded':False,
        'for':'Sky: load as a hand-over read; nothing loaded, nothing on any branch'}
    if d:
        out=copy.deepcopy(d); out['record']['program']['outcomes']=list(bo)
    else:
        out={'college':'Taft College','control_number':cn,'title':x['TITLE'].strip(),'award':x['AWARD'],'source_url':None,'record_shape':5,
             'record':{'program':{'section_heading':award,'outcomes':list(bo)}}}
        sb['note']='Outcomes only. This program has no committed requirements record, so there is no record to copy. Sky decides how an outcomes-only program is filed; do not load this as a full requirements record.'
    out['staged_plo_handover']=sb
    path='staged/taft/section_certificates/%s.json'%cn
    json.dump(out,open(path,'w'),ensure_ascii=False,indent=1)
    man.append({'block':b,'control_number':cn,'coci_status':x['STATUS'],'coci_title':x['TITLE'].strip(),'catalog_award_heading':award,
                'outcomes':len(bo),'confidence':conf,'action':'section_level_'+action,'file':path})
json.dump(man,open('section_certs_manifest.json','w'),ensure_ascii=False,indent=1)
for m in man: print(m)
print(len(man), sum(m['outcomes'] for m in man))
