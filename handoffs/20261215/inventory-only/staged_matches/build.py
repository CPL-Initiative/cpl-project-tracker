import sys,csv,json,re,subprocess,os
sys.path.insert(0,'.'); sys.path.insert(0,'/workspace/programs/fixit_next'); sys.path.insert(0,'/workspace/programs/fixit_round2')
import stage_common as SC
from stage_common import stage, program, closed
SC.OUT=os.getcwd()+"/"
from stage_common import stage, program, closed
import smc2, sierra2, foot2, marin_parse, mira2, swc19319, elac2
import courseleaf as C
import pdfprog
rows={r['COCI control number']:r for r in csv.DictReader(open('matches49.csv'))}
SLUG={'Cañada College':'ca_ada','College of Marin':'college_of_marin','College of San Mateo':'college_of_san_mateo','East Los Angeles College':'east_los_angeles','El Camino College':'el_camino','Foothill College':'foothill','MiraCosta College':'miracosta','Pasadena City College':'pasadena_city','Sierra College':'sierra','Skyline College':'skyline','Southwestern College':'southwestern'}
SMCU={}
exec(open('smc_try_urls.py').read()); SMCU=urls
SIE={'04292':('music','Music','AA or AS'),'10861':('music','Music','AA or AS'),'04302':('chemistry','Chemistry','AS Degree'),'04303':('earth-science','Geology','AS Degree'),'04308':('human-development-family','Early Childhood Education','AA or AS'),'10839':('human-development-family','Early Childhood Education','AA or AS'),'13871':('philosophy','Philosophy','AA Degree'),'10509':('advanced-manufacturing','Mechanical Computer Aided Design and Drafting','AA or AS'),'10836':('advanced-manufacturing','Mechanical Computer Aided Design and Drafting','AA or AS'),'21575':('advanced-manufacturing','Mechanical Computer Aided Design and Drafting','Certificate of Achievement')}
FOOT={'06044':('Art History','D'),'06057':('Spanish','D'),'06086':('Physics','D'),'06097':('History','D'),'06099':('Political Science','D'),'06100':('Sociology','D'),'19484':('Art History','C')}
# match confidence and why
MC={}
for c in '05707 05711 05715 05719 05725 05729 05733 05734 05737'.split(): MC[c]=(95,'the 2026-27 catalog prints this local A.A./A.S. degree on its own page, same title and award as COCI')
MC['05789']=(95,'the 2026-27 catalog prints the local Physics A.S. on its own page, same title and award as COCI')
MC['09103']=(95,'the 2026-27 catalog prints the local Electronic Music A.A. on its own page, same title and award as COCI')
MC['21925']=(80,'renamed: COCI "CIS: Applications and Development" certificate; the catalog prints "Computer Science Applications and Development" Certificate of Achievement (COCI units 31-34, catalog 30-34)')
MC['03396']=(80,'renamed: COCI "Nursing: Registered" A.S.; the catalog prints "A.S. in Nursing, Registered, Occupational or Transfer"')
MC['08267']=(90,'the catalog prints "Licensed Vocational Nurse to Registered Nurse, Associate in Science Degree (E008267C)", the same control number')
MC['02533']=(95,'the catalog prints "Administration of Justice, AA" with its own requirements, same title and award as COCI')
for c in '06044 06057 06086 06097 06099 06100'.split(): MC[c]=(95,'the 2026-27 Foothill page prints the local A.A./A.S. degree requirements, same title and award as COCI')
MC['19484']=(90,'the Foothill Art History page prints "Certificate of Achievement in Art History", same title and award as COCI')
MC['34012']=(90,'the MiraCosta Biotechnology page prints "Bachelor of Science Degree, Biomanufacturing", same title and award as COCI')
for c in ('03123','14689','43088'): MC[c]=(90,'the Pasadena page prints this program as an Associate in Science degree together with the certificate; the A.S. is the same title and award as COCI')
MC['22595']=(90,'the Pasadena Video Production page prints the certificate of achievement requirements, same title and award as COCI')
MC['19245']=(95,'the Pasadena Music A.A. page, same title and award as COCI')
for c in ('04292','10861','04308','10839'): MC[c]=(90,'Sierra prints this program under the heading "AA or AS Degree", so both the A.A. and the A.S. are printed; same title as COCI')
for c in ('04302','04303'): MC[c]=(95,'Sierra prints this local A.S. degree, same title and award as COCI')
MC['13871']=(95,'Sierra prints the Philosophy A.A., same title and award as COCI')
for c in ('10509','10836'): MC[c]=(85,'renamed: the catalog prints "Mechanical Computer Aided Design and Drafting" (AA or AS Degree), formerly "Drafting and Engineering Support - Mechanical/Civil"')
MC['21575']=(85,'renamed: the catalog prints "Mechanical Computer Aided Design and Drafting" Certificate of Achievement, formerly "Drafting and Engineering Support - Mechanical/Civil"; COCI units 24.5-28, catalog 25')
MC['18615']=(85,'renamed: COCI "Interdisc Studies (Opt II,III,IV): Social & Natural Sciences"; the catalog prints "Interdisciplinary Studies: Social and Natural Sciences" A.A.')
MC['18682']=(80,'renamed: COCI option of Interdisciplinary Studies, Social & Behavioral Sciences; the catalog prints "Interdisciplinary Studies: Social and Behavioral Sciences" A.A. (two COCI listings, 18682 and 18683, point to this one page)')
MC['18683']=(80,'renamed: COCI option of Interdisciplinary Studies, Social & Behavioral Sciences; the catalog prints "Interdisciplinary Studies: Social and Behavioral Sciences" A.A. (two COCI listings, 18682 and 18683, point to this one page)')
MC['18827']=(85,'renamed: COCI "Interdisciplinary Studies (Opt 1): Health & Physical Education"; the catalog prints "Interdisciplinary Studies: Health and Physical Education" A.A.')
MC['08159']=(95,'the Southwestern Business Administration A.A. page, same title and award as COCI (the page is currently cited by main record 08156, titled Accounting)')
MC['19319']=(95,'the Southwestern "Liberal Arts: Emphasis in Social and Behavioral Sciences" A.A. page, same title and award as COCI')
MC['33655']=(95,'the Southwestern Journalism transfer (A.A.-T) page, same title and award as COCI')
MC['38018']=(95,'the Southwestern Social Work and Human Services transfer (A.A.-T) page, same title and award as COCI')
NOT={'21963':'not staged: the rename is not confirmed. The only drafting certificate printed is "CAD/Drafting Technology" Certificate of Achievement, 18 units, while COCI lists "Computer Aided Drafting" at 21 units, and the catalog prints no "formerly" note. Needs a person.',
 '02529':'not staged: the El Camino catalog prints the heading "Physics, AS" and a description, but no course list, units or outcomes under it. There is no full record to stage. Needs a person.',
 '02540':'not staged: the El Camino catalog prints the heading "Geography, AS" and a description, but no course list, units or outcomes under it. There is no full record to stage. Needs a person.'}
MODEL={'smc':'none (deterministic parse of the 2026-27 web catalog program page, staged 2026-12-15; not an extraction run)','sierra':'none (deterministic parse of the 2026-27 Courseleaf department page, Degrees/Certificates tab; staged 2026-12-15; not an extraction run)','cl':'none (deterministic parse of the 2026-27 Courseleaf catalog program page, staged 2026-12-15; not an extraction run)','foot':'none (deterministic parse of the 2026-27 Courseleaf program page, one award section; staged 2026-12-15; not an extraction run)','mira':'none (deterministic parse of the 2026-27 Courseleaf discipline page, one award section; staged 2026-12-15; not an extraction run)','marin':'none (deterministic parse of the eLumen catalog program page via its public content feed, staged 2026-12-15; not an extraction run)','elac':'none (deterministic layout-aware read of the owner-uploaded 2026-27 catalog PDF, two columns read separately, transcribed by hand; staged 2026-12-15; not an extraction run)','elc':'none (deterministic layout-aware parse of the 2026-27 catalog PDF section, staged 2026-12-15; not an extraction run); source is the owner-uploaded hand-filed copy (Dec 14)'}
res=[];cannot=[]
def elcamino_aj():
    t=subprocess.run(['pdftotext','-layout','-f','74','-l','74','/workspace/programs/el_camino_20261214/el_camino_2026-27_catalog.pdf','-'],capture_output=True,text=True).stdout
    L=t.split('\n')
    a=[i for i,l in enumerate(L) if l.strip()=='Administration of Justice, AA'][0]
    b=[i for i,l in enumerate(L) if l.strip()=='Art, AA'][0]
    sec=L[a:b]
    blocks,total,outs=pdfprog.parse_lines(sec)
    rec={'program':program('Administration of Justice, AA',total,outs),'blocks':blocks}
    return rec,'\n'.join(sec),'Administration of Justice, AA',total,'http://catalog.elcamino.edu/mime/media/view/13/979/2026-2027+Catalog+PDF_FINAL.pdf#page=74'
for cn,r in rows.items():
    college=r['college']; slug=SLUG[college]; award=r['award']; title=r['title']
    if cn in NOT:
        cannot.append(dict(college=college,cn=cn,title=title,award=award,why=NOT[cn])); continue
    notes=[]; extra=[]
    if cn in SMCU:
        u=SMCU[cn]; rec,text,h,tot,notes=smc2.parse(u); model=MODEL['smc']
    elif cn in SIE:
        d,t,a=SIE[cn]; sec=[s for s in sierra2.sections(d) if s['title'].strip()==t and s['h4'].startswith(a)][0]
        rec,text,h,tot=sierra2.parse(sec); u='https://catalog.sierracollege.edu/departments/%s/'%d; model=MODEL['sierra']
    elif cn in FOOT:
        t,k=FOOT[cn]
        if k=='D': rec,text,h,tot,u,notes=foot2.parse_degree(t)
        else: rec,text,h,tot,u,notes=foot2.parse_cert_art_history()
        model=MODEL['foot']
    elif cn=='03396':
        rec,text,iss=marin_parse.get(); h=rec['program']['section_heading']; tot=None;
        u='https://marin.elumenapp.com/catalog/current/program/a-s-in-nursing-registered-occupational-or-transfer-fall-2026-credit-noncredit'; model=MODEL['marin']
        notes=['the "Choose one: PSY112 or PSY114" pair is recorded as one course with the other as its alternative']
    elif cn=='34012':
        rec,text,h,tot,notes=mira2.parse(); u=mira2.URL; model=MODEL['mira']
    elif cn=='19319':
        rec,text,h,tot,notes=swc19319.parse(); u=swc19319.URL; model=MODEL['cl']
    elif cn=='08267':
        rec,text,h,tot,notes=elac2.parse(); u=elac2.URL; model=MODEL['elac']; extra=['hand_filed_catalog_owner_upload']
    elif cn=='02533':
        rec,text,h,tot,u=elcamino_aj(); model=MODEL['elc']; extra=['hand_filed_catalog_owner_upload']
    elif slug in ('pasadena_city','southwestern'):
        u=r['catalog URL checked']; rec,text,h,tot=C.parse(u,award); model=MODEL['cl']
        if slug=='pasadena_city' and cn in ('03123','14689','43088','22595'):
            notes.append('Pasadena prints the certificate requirements and then the general education for the associate degree; the degree is the certificate requirements plus general education')
    else:
        cannot.append(dict(college=college,cn=cn,title=title,award=award,why='no parser')); continue
    if not any(b['courses'] for b in rec['blocks']):
        cannot.append(dict(college=college,cn=cn,title=title,award=award,why='no course rows parsed from '+u)); continue
    mc,why=MC[cn]
    st=stage(college,slug,cn,title,award,u,rec,text,mc,why,model,extra_flags=extra)
    # add receipts to the staged file
    p='staged_matches_placeholder'
    fp='%s%s/records/%s.json'%(os.getcwd()+'/',slug,cn)
    j=json.load(open(fp))
    j['staging']['parser_notes']=notes
    j['staging']['found_in_catalog_after_all']=True
    j['staging']['was_in_inventory_only_list']='one of the 392 programs active in COCI but thought missing from the current catalog; the Dec 15 check found it in the catalog'
    j['staging']['for']='Sky: load via kb/_program_requirements_load.py as a hand-filed read; not loaded, not on any branch'
    json.dump(j,open(fp,'w'),indent=1)
    res.append(dict(college=college,slug=slug,cn=cn,title=title,award=award,url=u,heading=h,conf=st['conf'],bar=st['bar'],arith=st['arith'],computed=st['computed'],stated=st['stated'],cov=st['cov'],plo=st['plo'],courses=st['courses'],flags=st['flags'],match_conf=mc,why=why,notes=notes,closed=len(closed(cn))))
json.dump(dict(staged=res,cannot=cannot),open('build_result.json','w'),indent=1)
for x in res: print(x['cn'],x['slug'][:10],'| conf',x['conf'],'| bar',x['bar'],'|',x['arith'],x['computed'],x['stated'],'| outs',x['plo'],'| courses',x['courses'],'| closed',x['closed'],'|',x['flags'])
print('staged',len(res),'80+',sum(1 for x in res if x['conf']>=80),'cannot',len(cannot))
for c in cannot: print(' CANNOT',c['cn'],c['why'][:100])
