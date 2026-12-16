import json,csv,glob
R='/workspace/lay/repo'
M=json.load(open('match.json'))
rows=[x for x in csv.DictReader(open(R+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='TAFT' and x['STATUS']=='Active']
recs={}
for f in glob.glob(R+'/kb/program_requirements_college/taft/records/*.json'):
    d=json.load(open(f)); recs[d['control_number']]=d
matched={m['cn'] for m in M if m['cn']}
FLAG="active on the Chancellor's Office curriculum inventory but not in the current college catalog (optional COCI cleanup; not a gap)"
cls={
 '46023':('not_in_handed_file','Noncredit; the online 2026-27 catalog has its page, which already supplied its outcomes.'),
 '46024':('not_in_handed_file','Noncredit; the online 2026-27 catalog has its page, which already supplied its outcomes.'),
 '46021':('not_in_handed_file','Noncredit; the online 2026-27 catalog has its page, which already supplied its outcomes.'),
 '46028':('not_in_handed_file','Noncredit; the online 2026-27 catalog has its page, which already supplied its outcomes.'),
 '46031':('not_in_handed_file','Noncredit; the online 2026-27 catalog has its page, which already supplied its outcomes.'),
 '46515':('printed_under_old_title','The online 2026-27 catalog still lists "Criminal Justice Administration: Associate in Science"; its section page prints 4 outcomes under the lead-in "After completing the Criminal Justice Administration major". Not staged: the source is the web page, not the handed file, and the title differs.'),
 '38661':('coci_cleanup',FLAG+'. The catalog says Cal-GETC replaced CSU GE-Breadth from Fall 2025.'),
 '38662':('coci_cleanup',FLAG+'. The catalog says Cal-GETC replaced IGETC from Fall 2025.'),
 '46197':('coci_cleanup',FLAG+'. Not printed in the handed file; the online index has no such section.'),
 '46319':('coci_cleanup',FLAG+'. Not printed in the handed file; the online index has no such section.'),
}
printed_noblock={
 '20602':'Administrative Services certificate: the section prints one block, before the A.S. award, with lead-in "Administrative Services major".',
 '30284':'Administrative Services II certificate: same section; no block of its own.',
 '20605':'Direct Support Education certificate: printed with no outcomes block.',
 '19514':'Early Care, Education, and Family Studies certificate: the section block sits before the A.S. award, lead-in "... major".',
 '15509':'Early Intervention Assistant I: printed with no outcomes block.',
 '15508':'Early Intervention Assistant II: printed with no outcomes block.',
 '30282':'Printed as "Child Development Associate Teacher: Certificate of Achievement"; no outcomes block.',
 '30283':'Printed as "Teacher: Certificate of Achievement"; no outcomes block.',
 '30281':'Printed as "Master Teacher: Certificate of Achievement"; no outcomes block.',
 '14669':'Graphic Design certificate: printed with no outcomes block.',
 '30009':'Liberal Arts Area of Emphasis: Allied Health: printed with no outcomes block.',
 '30011':'Liberal Arts Area of Emphasis: Business and Technology: printed with no outcomes block.',
 '30013':'Liberal Arts Area of Emphasis: Health and Physical Education: printed with no outcomes block.',
 '30015':'Liberal Arts Area of Emphasis: Natural Science-Life Science: printed with no outcomes block.',
 '18009':'Management certificate: the section block sits before the A.S. award, lead-in "Management major".',
 '36460':'Pipe Code Welding certificate: the Welding block lead-in says "Welding Technology degree".',
 '36461':'Structural Code Welding certificate: the Welding block lead-in says "Welding Technology degree".',
 '45469':'Political Science for Transfer: printed with no outcomes block.',
}
out=[]
for x in sorted(rows,key=lambda x:x['TITLE']):
    cn=x['CONTROL NUMBER']
    if cn in matched: continue
    d=recs.get(cn); o=len(d['record']['program'].get('outcomes') or []) if d else 0
    if cn in cls: k,why=cls[cn]
    else: k,why='printed_no_block',printed_noblock[cn]
    out.append({'control_number':cn,'title':x['TITLE'].strip(),'award':x['AWARD'],'group':k,'why':why,'committed_outcomes':o,'has_record':bool(d)})
json.dump(out,open('active_without_block.json','w'),ensure_ascii=False,indent=1)
import collections
print(collections.Counter(o['group'] for o in out))
