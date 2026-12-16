import json,csv,glob,os
B=json.load(open('blocks_parsed.json'))
R='/workspace/lay/repo'
rows={x['CONTROL NUMBER']:x for x in csv.DictReader(open(R+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='TAFT'}
recs={}
for f in glob.glob(R+'/kb/program_requirements_college/taft/records/*.json'):
    d=json.load(open(f)); recs[d['control_number']]=d
# block -> (cn, confidence, method, note, catalog award heading)
M={
1:('32456',95,'title and award','Section "Administration of Justice for Transfer: Associate in Science"; award heading "Administration of Justice: Associate in Science Degree for Transfer".','Administration of Justice: Associate in Science Degree for Transfer'),
2:('10426',92,'title and award','Lead-in says "Administrative Services major"; the block sits directly before the A.S. award heading. The two Administrative Services certificates in the same section print no outcomes block of their own.','Administrative Services: Associate of Science'),
3:('02107',95,'title and award','', 'Art: Associate of Arts'),
4:('31290',95,'title and award','The committed record holds 2 of these 5 outcomes; its notes say the read text was cut off inside the outcomes.','Art History: Associate in Arts Degree for Transfer'),
5:('02091',95,'title and award','','Biology: Associate of Science'),
6:('35547',95,'title and award','COCI title "AS-T in Biology". One outcome was split across two bullets in the file (the second starts in lower case) and is joined.','Biology for Transfer: Associate in Science'),
7:('02094',95,'title and award','','Business Administration: Associate of Arts'),
8:('41771',95,'title and award','COCI title "Business Administration 2.0", A.S.-T.','Business Administration for Transfer 2.0: Associate in Science'),
9:('44611',95,'title and award','COCI title "Communication Studies 2.0", A.A.-T.','Communication Studies for Transfer 2.0: Associate in Arts'),
10:('44656',95,'title and award','','Computer Science for Transfer: Associate in Science'),
11:('44521',95,'title and award','Court Reporting A.S.','Court Reporting: Associate of Science'),
12:('36178',95,'title and award','Court Reporting certificate; the block sits under the certificate award heading, after its description.','Court Reporting: Certificate of Achievement'),
13:('40806',90,'title and award','The same award is printed again later in the section under "PROGRAM LEARNING OUTCOMES" with slightly different wording ("The graduates will..."), and the committed record matches that second printing.','Dental Hygiene:  Associate of Science'),
14:('43601',95,'title and award','','Dental Hygiene Administration: Bachelor of Science'),
15:('17861',92,'title and award','Direct Support Education A.S.; no committed record.','Direct Support Education:  Associate of Science'),
16:('40076',85,'section and award heading','The lead-in reads "After completing the Direct Support Education major", but the section heading and the award heading right after the block both read "Disability Services: Associate of Science", and the outcomes differ from the Direct Support Education block.','Disability Services: Associate of Science'),
17:('31443',95,'title and award','','Early Childhood Education for Transfer: Associate in Science'),
18:('02115',90,'title and award','Lead-in says "Early Care, Education, and Family Studies major"; the block sits directly before the A.S. award heading. The certificates in the same section print no outcomes block of their own.','Early Care, Education, and Family Studies: Associate of Science'),
19:('37366',95,'title and award','','Economics for Transfer: Associate in Arts'),
20:('40272',95,'title and award','','Elementary Teacher Education for Transfer: Associate in Arts'),
21:('36928',95,'title and award','','Energy Technology: Associate of Science'),
22:('43511',95,'title and award','','Engineering: Associate of Science'),
23:('32259',95,'title and award','','English for Transfer: Associate in Arts'),
24:('02092',95,'title and award','','General Business: Associate of Science'),
25:('44612',95,'title and award','','History for Transfer: Associate in Arts'),
26:('41722',95,'title and award','','Industrial Electronics: Associate of Science'),
27:(None,0,'no active COCI program','"Advanced Information Technology and Management: Certificate (Locally Approved Certificate)". COCI lists "Information Management and Technology" (20604) as Inactive; no Active COCI program matches.','Advanced Information Technology and Management: Certificate (Locally Approved Certificate)'),
28:('44343',95,'title and award','COCI title "Associate in Arts in Kinesiology".','Kinesiology: Associate of Arts'),
29:('44006',95,'title and award','','Kinesiology Sport Management: Associate of Arts'),
30:('45145',95,'title and award','','Kinesiology for Transfer: Associate in Arts'),
31:('43025',95,'title and award','','Law, Public Policy, and Society for Transfer: Associate in Arts'),
32:('30010',95,'title and award','The block sits under the award heading "Liberal Arts Area of Emphasis: Arts and Humanities: Associate of Arts". No committed record.','Liberal Arts Area of Emphasis: Arts and Humanities: Associate of Arts'),
33:('30012',95,'title and award','The block sits under the award heading "Liberal Arts Area of Emphasis: Communication: Associate of Arts". No committed record.','Liberal Arts Area of Emphasis: Communication: Associate of Arts'),
34:('30014',95,'title and award','','Liberal Arts Area of Emphasis: Math and Science: Associate of Arts'),
35:('30016',95,'title and award','','Liberal Arts Area of Emphasis: Natural Science-Physical Science: Associate of Arts'),
36:('19723',92,'title and award','Lead-in says "Management major"; the block sits directly before the A.S. award heading. The Management certificate prints no outcomes block of its own.','Management:  Associate of Science'),
37:(None,0,'no COCI program','"Management - Customer Service: Certificate (Locally Approved Certificate)"; no COCI program of this name at Taft.','Management - Customer Service: Certificate (Locally Approved Certificate)'),
38:('02112',95,'title and award','','Mathematics: Associate of Science'),
39:('45767',95,'title and award','','Mathematics for Transfer 2.0: Associate in Science'),
40:('44615',95,'title and award','','Administrative Medical Assisting: Certificate of Achievement'),
41:('44621',95,'title and award','','Clinical Medical Assisting: Certificate of Achievement'),
42:('16725',90,'title and award','Occupational Safety and Health A.S. Not applied to 46197 Environmental Health and Safety, which the catalog does not print.','Occupational Safety and Health: Associate of Science'),
43:('44582',95,'title and award','The block sits under the award heading, after its description. Each outcome carries its printed "Assessment: ..." text.','Paramedic: Certificate of Achievement'),
44:('02099',88,'title and award','Section "Physical Education" and award heading "Physical Education: Associate of Arts". The committed record for 02099 was read from the "Liberal Arts Area of Emphasis: Health and Physical Education" section instead; that section prints no outcomes.','Physical Education: Associate of Arts'),
45:('02113',95,'title and award','','Physical Science: Associate of Science'),
46:('45903',95,'title and award','','Psychology for Transfer: Associate in Arts'),
47:('44749',95,'title and award','','Sociology for Transfer: Associate in Arts'),
48:('36763',95,'title and award','','Spanish for Transfer: Associate in Arts'),
49:('31460',95,'title and award','','Studio Arts for Transfer: Associate in Arts'),
50:('45358',92,'title and award','Section "California General Education Transfer Curriculum (Cal-GETC)", award "Cal-GETC: Certificate of Achievement".','Cal-GETC: Certificate of Achievement'),
51:('19722',92,'title and award','Lead-in says "Welding Technology degree"; the block sits before the A.S. award heading. The welding certificates print no outcomes block of their own.','Welding Technology: Associate of Science'),
}
out=[]
for b in B:
    cn,conf,meth,note,award=M[b['block']]
    x=rows.get(cn) if cn else None
    d=recs.get(cn) if cn else None
    out.append({'block':b['block'],'docx_para':b['para'],'txt_line':b['txt_line'],'section':b['section'][1].strip(),'catalog_award_heading':award,
      'lead_in':b['lead_in'],'outcomes':[o['text'] for o in b['outcomes']],'outcome_paras':[o['paras'] for o in b['outcomes']],
      'cn':cn,'confidence':conf,'method':meth,'note':note,
      'coci_status':x['STATUS'] if x else None,'coci_title':x['TITLE'].strip() if x else None,'coci_award':x['AWARD'] if x else None,
      'has_record':bool(d),'record_outcomes':len(d['record']['program'].get('outcomes') or []) if d else None})
json.dump(out,open('match.json','w'),ensure_ascii=False,indent=1)
for m in out:
    print(m['block'],m['cn'],m['coci_status'],(m['coci_title'] or '')[:45],'| conf',m['confidence'],'| rec',m['has_record'],'| recout',m['record_outcomes'],'| n',len(m['outcomes']))
