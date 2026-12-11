import json, csv, re, glob, difflib, hashlib, collections
ROOT='/workspace/programs/tracker-main'
P=json.load(open('parsed.json'))['programs']
rows=[x for x in csv.DictReader(open(ROOT+'/tmc/source_data/coci_program_export_2026-06-17.csv',encoding='utf-8-sig')) if x['COLLEGE']=='SAN JOAQUIN DELTA']
for x in rows: x['TITLE']=x['TITLE'].strip()
bycn={x['CONTROL NUMBER']:x for x in rows}
recs={}
for f in glob.glob(ROOT+'/kb/program_requirements_college/san_joaquin_delta/records/*.json'):
    d=json.load(open(f)); recs[d['control_number']]=d
def rec_out(cn):
    d=recs.get(cn)
    return [str(o).strip() for o in (((d or {}).get('record') or {}).get('program') or {}).get('outcomes') or [] if str(o).strip()]

def award_class(a):
    a=a.lower()
    if 'for transfer (aa-t)' in a or a.startswith('a.a- t'): return 'AAT'
    if 'for transfer (as-t)' in a or a.startswith('a.s. t'): return 'AST'
    if a.startswith('associate in science') or a.startswith('a.s. degree'): return 'AS'
    if a.startswith('associate in arts') or a.startswith('a.a. degree'): return 'AA'
    if 'certificate of achievement' in a: return 'COA'
    if 'noncredit' in a or 'completion' in a or 'competency' in a: return 'NC'
    if 'other instructional' in a: return 'OTHER'
    return a
def norm(t):
    t=t.lower().replace('&',' and ').replace('\u2013','-').replace('\u2014','-')
    t=re.sub(r'\bfor transfer\b|\(as-t\)|\(aa-t\)|\bdegree\b|\bassociate in arts\b',' ',t)
    t=t.replace(':',' ').replace('-',' ').replace(',',' ')
    t=re.sub(r'\b2\.0\b',' ',t)
    t=re.sub(r'[^a-z0-9 ]',' ',t)
    return ' '.join(t.split())
def n(s): return ' '.join(re.sub(r'[^a-z0-9 ]',' ',s.lower()).split())
def overlap(book, rec):
    """share of book outcomes found in record outcomes (fuzzy >=0.9)"""
    if not book: return None
    hit=0
    for b in book:
        if any(difflib.SequenceMatcher(None,n(b),n(r)).ratio()>=0.9 for r in rec): hit+=1
    return hit/len(book)

# manual decisions keyed by (title_printed, award_printed)
MANUAL={
 ('Studio Art','Associate in Arts for Transfer (AA-T)'): ('31692','title variant: book "Studio Art", COCI "Studio Arts"'),
 ('Administrative Assistant II','Certificate of Achievement'): ('07408','title variant: COCI "Administrative Office Assistant II"; outcome text matches the record'),
 ('Administrative Executive Assistant','Certificate of Achievement'): ('07407','title variant: COCI "Administrative Office Executive"; outcome text matches the record'),
 ('Medical Administrative Assistant','Certificate of Achievement'): ('13977','title variant: COCI "Medical Office Assistant"; outcome text matches the record'),
 ('Paralegal/Legal Assistant Studies','Associate in Science Degree'): ('37612','title variant: COCI "Paralegal/Legal Assistant" (A.S.)'),
 ('Nursing','Associate in Science Degree'): ('05623','title variant: COCI "Nursing R.N." (A.S.)'),
 ('Logistics and Transportation','Associate in Science Degree'): ('19693','possible rename: COCI 19693 "Transportation" A.A. Degree; the only Active logistics/transportation degree'),
 ('Nurse Assistant and Home Health Aide','Certificate of Achievement'): ('46502','exact title and award, but COCI status Approved (not Active)'),
 ('Nurse Assistant and Home Health Aide','Certificate of Completion'): ('45195','noncredit: book Certificate of Completion, COCI Active Noncredit program'),
 ('Spanish for Medical Professions','Certificate of Achievement'): ('46287','award: book Certificate of Achievement = COCI credit certificate'),
 ('Spanish for Medical Professions','Certificate of Completion'): ('46410','noncredit: book Certificate of Completion = COCI Noncredit program'),
 ('Administration of Justice','Associate in Science for Transfer (AS-T)'): ('32914','exact title and award, but COCI status Approved (not Active)'),
 ('Computer Science','Associate in Science for Transfer (AS-T)'): ('33018','exact title and award, but COCI status Approved (not Active)'),
 ('Electronics Technology - Manufacturing Associate','Certificate of Achievement'): ('46499','exact title and award, but COCI status Approved (not Active)'),
 ('Viticulture - Level 1','Certificate of Achievement'): ('46500','exact title and award, but COCI status Approved (not Active)'),
 ('Viticulture - Level 2','Certificate of Achievement'): ('46501','exact title and award, but COCI status Approved (not Active)'),
}
NOMATCH_NOTE={
 ('Biology AS-T','Associate in Science for Transfer (AS-T)'): 'listed in the 2026-27 catalog (Biology 2.0, AS-T) but not in the 2026-06-17 COCI export for Delta',
 ('Geography Associate in Arts for Transfer Degree','Associate in Arts for Transfer (AA-T)'): 'listed in the 2026-27 catalog (Geography, AA-T) but not in the 2026-06-17 COCI export for Delta',
 ('Associate Degree General Education Requirements','Other Instructional Program'): 'a general education pattern, not a COCI program',
}
res=[]
for p in P:
    key=(p['title_printed'],p['award_printed'])
    book=[o['text'] for o in p['outcomes']]
    r={'book':p,'cn':None,'method':None,'note':None}
    if key in MANUAL:
        r['cn'],r['note']=MANUAL[key]; r['method']='manual'
    else:
        pc=award_class(p['award_printed']); pt=norm(p['title_printed'])
        ex=[x for x in rows if norm(x['TITLE'])==pt and award_class(x['AWARD'])==pc]
        exa=[x for x in ex if x['STATUS']=='Active']
        if len(exa)==1:
            r['cn']=exa[0]['CONTROL NUMBER']; r['method']='exact title+award'
            if len(ex)>1: r['note']='an Inactive COCI row with the same title and award also exists; the Active one is used'
        else:
            r['method']='none'; r['note']=NOMATCH_NOTE.get(key)
    if r['cn']:
        x=bycn[r['cn']]
        r['coci']=x
        ro=rec_out(r['cn'])
        r['rec_outcomes']=ro
        r['overlap']=overlap(book,ro)
    res.append(r)
json.dump([{k:(v if k!='coci' else {kk:v[kk] for kk in ('CONTROL NUMBER','TITLE','AWARD','STATUS')}) for k,v in r.items()} for r in res], open('match.json','w'), indent=1, ensure_ascii=False)

# report
c=collections.Counter()
for r in res:
    st=r['coci']['STATUS'] if r['cn'] else 'none'
    c[(r['method'],st)]+=1
for k,v in sorted(c.items()): print(k,v)
print()
for r in res:
    if r['cn']:
        x=r['coci']
        flag = '' if (r['overlap'] is None or r['overlap']>=0.5 or not r['rec_outcomes']) else 'LOW-OVERLAP'
        if r['method']!='exact title+award' or flag or r['note']:
            print(r['method'],'|',r['book']['title_printed'],'|',r['book']['award_printed'],'=>',r['cn'],x['STATUS'],x['TITLE'],'|',x['AWARD'][:25],'| rec',len(r['rec_outcomes']),'book',len(r['book']['outcomes']),'ov',r['overlap'],flag,'|',r['note'] or '')
    else:
        print('NOMATCH |',r['book']['title_printed'],'|',r['book']['award_printed'],'|',r['note'])
# duplicate cn
cc=collections.Counter(r['cn'] for r in res if r['cn'])
print('dup cn',[k for k,v in cc.items() if v>1])
