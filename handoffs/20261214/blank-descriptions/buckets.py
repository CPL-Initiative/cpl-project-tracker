
import pickle,csv,collections,json,difflib,re,gzip
rows=pickle.load(open('/tmp/bd_rows3.pkl','rb')); f25=pickle.load(open('/tmp/f25.pkl','rb'))
st={}
for r in csv.DictReader(gzip.open('/workspace/lay/repo/kb/reference/coci_program_course_file.csv.gz','rt',encoding='utf-8',errors='replace')): st[r['CourseControlNumber']]=r['CourseStatus']
def nn(s): return re.sub(r'[^a-z]','',str(s).lower())
def sim(a,b): return difflib.SequenceMatcher(None,nn(a),nn(b)).ratio()
PERALTA={'Merritt College','College of Alameda','Laney College','Berkeley City College'}
BLOCK={
 'North Orange Continuing Education':'Not in the 2026-27 NOCE CourseLeaf catalog we hold (kb/hand_filed_catalogs, 1,088 courses); the NOCE catalog archive PDFs (catalog.nocccd.edu/noce/catalog-archives/) exist but catalog.nocccd.edu answers our fetcher with an AWS WAF challenge (HTTP 202), so they were not read; COCI CatalogDescription blank',
 'Glendale Community College':'Legacy codes not printed in the 2023-24 GCC catalog PDF (sampled: 4 code mentions, none a description); the public outline library glendale.elumenapp.com/public is on the eLumen hold; COCI CatalogDescription blank',
 'Allan Hancock College':'Not among the 1,703 Active outlines on hancockcollege.curriqunet.com (index of Nov 14); no historical listing tested; most titles are placeholders such as "PHY SC 190"; COCI CatalogDescription blank',
 'Southwestern College':'Not in the Southwestern catalog we hold (kb/hand_filed_catalogs); catalog.swccd.edu answers with a challenge page (on the skip list); COCI CatalogDescription blank',
 'Ohlone College':'Not in the 2026-27 Ohlone catalog chapter 8 we hold (912 courses); Ohlone outlines sit on www.curricunet.com, which we never request; COCI CatalogDescription blank',
 'El Camino College':'None of the 33 codes is among the 1,455 outline PDFs on the El Camino COR index (10 division pages read today); COCI CatalogDescription blank',
 'Victor Valley College':'Victor Valley currIQunet has no public catalog or course list (only report pages by id), so ids cannot be found; COCI CatalogDescription blank',
 'College of Marin':'Not in the Marin eLumen outline read we hold; more eLumen reads are on hold; COCI CatalogDescription blank',
 'Skyline College':'SMCCCD outlines sit on www.curricunet.com/SMCCCD, which we never request (robots also disallow); COCI CatalogDescription blank',
 'Feather River College':'Not among the 594 Active outlines on frc.curriqunet.com (index of Nov 19); historical rows not tested; COCI CatalogDescription blank',
 'Grossmont College':'Not among the 1,231 outline files on the Grossmont COR index read today; catalog.gcccd.edu not sampled; COCI CatalogDescription blank',
}
out=[]
for r in rows:
    if r['coci_desc'] and len(re.sub(r'[^A-Za-z]','',r['coci_desc']))<15: r['coci_bad']=r['coci_desc']; r['coci_desc']=''
    r['offered_f25']=r['ctrl'] in f25; r['program_status']=st.get(r['ctrl'],'')
    if r['coci_desc']:
        b,src,conf,desc='A','COCI catalog description already in the tracker (coci_lookup_desc_*.js, from kb/reference/coci_course_list.xlsx CatalogDescription, MAP course list 2026-05-21); matched by control number',95,r['coci_desc']
    elif r['cor_desc']:
        b,src,conf,desc='A','%s (%s)'%(r['cor_src'],r['cor_how']),r['cor_conf'],r['cor_desc']
    elif r.get('idx_url'):
        s=sim(r.get('idx_title',''),r['title'])
        b,src,conf,desc='B','currIQunet outline report found in kb/course_outline_index (plain GET, no login; 4 samples read today all print a description): '+r['idx_url'],(80 if s>=0.6 else 60),''
    elif r.get('b_url'):
        c={'grossmont_cor_docx_index':75,'sdcce_catalog_2011_12_pdf':65,'glendale_catalog_2023_24_pdf':30}[r['b_src']]
        if r['b_src']=='glendale_catalog_2023_24_pdf':
            b,src,conf,desc='C','Glendale: code appears in the 2023-24 catalog PDF only as a mention, not as a course entry; '+BLOCK['Glendale Community College'],0,''
        else:
            b,src,conf,desc='B',r['b_src']+': '+r['b_url'],c,''
    elif r['college'] in PERALTA:
        b,src,conf,desc='B','Peralta currIQunet (lan.curriqunet.com) lists 15,585 Historical outline rows that the Nov 22 index skipped (it kept Active only); report 416 or 314 by course id is a plain GET; one historical sample (id 12653) opened without a description section',40,''
    else:
        k=r['college'].replace(' Credit','')
        b,src,conf,desc='C',BLOCK.get(k,'Not in COCI (CatalogDescription blank), not in any course outline read, catalog capture, hand-filed catalog or outline index we hold; small cluster, not probed further today'),0,''
    r.update(bucket=b,source=src,confidence=conf,description=desc)
    out.append(r)
cols=['bucket','source','confidence','description','college','local_subject','number','title','control_number','m_id','all_m_ids','blank_description_m_ids','credit_status','top','units','offered_fall_2025','coci_program_course_status','alt_cor_or_catalog_description_source']
with open('blank_descriptions_14547.csv','w',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow(cols)
    for r in out:
        w.writerow([r['bucket'],r['source'],r['confidence'],r['description'],r['college'],r['subj'],r['num'],r['title'],r['ctrl'],r['mid'],r['mids'],r['nodesc_mids'],r['credit'],r['top'],r['units'],r['offered_f25'],r['program_status'], r['cor_src'] if (r['coci_desc'] and r['cor_desc']) else ''])
B=collections.Counter(r['bucket'] for r in out); print('rows',len(out),B)
sub=collections.Counter((r['bucket'],r['source'].split(' ')[0] if r['bucket']!='A' or not r['coci_desc'] else 'COCI') for r in out)
print(sub.most_common(20))
by=collections.defaultdict(list)
for r in out:
    for m in r['nodesc_mids'].split(';'): by[m].append(r)
allcards=pickle.load(open('/tmp/bd_rows.pkl','rb'))['nodesc']
cA={m for m,l in by.items() if any(r['bucket']=='A' for r in l)}
cAB={m for m,l in by.items() if any(r['bucket'] in 'AB' for r in l)}
cCOCI={m for m,l in by.items() if any(r['coci_desc'] for r in l)}
print('cards',len(allcards),'with rows',len(by),'A',len(cA),'A coci only',len(cCOCI),'A+B',len(cAB),'C-only',len(allcards)-len(cAB))
cc=collections.Counter(r['college'] for r in out)
top=[]
for c,n in cc.most_common(12):
    bb=collections.Counter(r['bucket'] for r in out if r['college']==c); top.append((c,n,dict(bb)))
    print(c,n,dict(bb))
stuckC=collections.Counter(r['college'] for r in out if r['bucket']=='C'); print('C by college',stuckC.most_common(15))
Bc=collections.Counter((r['college'],r['source'].split(':')[0][:40]) for r in out if r['bucket']=='B'); print('B by college',Bc.most_common(20))
Cf=[r for r in out if r['bucket']=='C']; print('C offered f25',sum(r['offered_f25'] for r in Cf),'C in active program',sum(1 for r in Cf if r['program_status'].startswith('Active')))
# credit mix per bucket
print({b:collections.Counter(r['credit'] for r in out if r['bucket']==b) for b in 'ABC'})
# cards per bucket for 'remaining' C-only cards top colleges
conly=[m for m in by if m not in cAB]
print('C-only cards by credit', collections.Counter(m.split()[1][1] if len(m.split())>1 else '?' for m in conly).most_common(3))
json.dump(dict(rows=len(out),buckets=B,cards=len(allcards),cards_with_rows=len(by),cards_A=len(cA),cards_A_coci=len(cCOCI),cards_AB=len(cAB),top=top,C_by_college=stuckC.most_common(),B_by_college=[(list(k),v) for k,v in Bc.most_common()],no_row_cards=sorted(set(allcards)-set(by))),open('summary.json','w'),indent=1,default=str)
pickle.dump(out,open('/tmp/bd_out.pkl','wb'))
