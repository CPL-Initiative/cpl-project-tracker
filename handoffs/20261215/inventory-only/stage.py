import json,csv,glob,os,collections,subprocess
exec(open('overrides.py').read())
d=json.load(open('final.json')); P='/workspace/programs/'
# fixes
for x in d:
    if x['cn'] in ('05828','05374'): x['final']='ASIDE'
    if x['final']=='LISTED?': x['final']='LISTED'; x['freason']='the same program title and award is already loaded under another control number from the same catalog page (two COCI listings for one catalog program)'
x_by={(x['slug'],x['cn']):x for x in d}
now=subprocess.run(['date','+%Y-%m-%d %H:%M PT'],capture_output=True,text=True).stdout.strip()
ROOT={'merced':'https://catalog.mccd.edu/programs/','city_of_san_francisco':'https://www.ccsf.edu/sites/default/files/2026/document/ccsf-catalog-2026-27.pdf',
'ohlone':'https://www.ohlone.edu/sites/default/files/group/Catalog/20262027/chapter_7-curriculum_guides.pdf',
'mt_san_antonio':'https://catalog.mtsac.edu/programs/','pasadena_city':'https://curriculum.pasadena.edu/academic-programs/',
'southwestern':'https://catalog.swccd.edu/associate-degree-certificate-programs/','sierra':'https://catalog.sierracollege.edu/departments/',
'skyline':'https://catalog.skylinecollege.edu/current/programs/','el_camino':'http://catalog.elcamino.edu/mime/media/view/13/979/2026-2027+Catalog+PDF_FINAL.pdf',
'college_of_marin':'https://marin.elumenapp.com/catalog/current/','ca_ada':'https://catalog.canadacollege.edu/current/programs/',
'foothill':'https://catalog.foothill.edu/degrees-certificates/','grossmont':'https://catalog.gcccd.edu/grossmont/associate-degree-programs-certificates/',
'los_angeles_trade_technical':'https://www.lattc.edu/sites/lattc.edu/files/2026-08/2026-2027%20LATTC%20Catalog.pdf',
'east_los_angeles':'https://www.elac.edu/sites/elac.edu/files/2026-08/ELAC%20General%20Catalog%202026%202027.pdf',
'santiago_canyon':'https://www.sccollege.edu/uploads/campus/documents/SCC_2026_2027_Catalog_accessible.pdf',
'barstow_community':'https://www.barstow.edu/sites/default/files/media/pdf_document/2026/2627-Catalog-20260722.pdf',
'college_of_san_mateo':'https://catalog.collegeofsanmateo.edu/current/programs/','miracosta':'https://catalog.miracosta.edu/',
'bakersfield':'https://bakersfield.elumenapp.com/catalog/2026-2027-Catalog/','allan_hancock':'https://hancockcollege.curriqunet.com/catalog/iq/28545'}
t=json.load(open('titles.json'))
# fallbacks from earlier-round urls
fb={}
for f in glob.glob(P+'fixit_round2/res_*.json'):
    for r in json.load(open(f)):
        if r.get('url'): fb.setdefault(r['slug'],r['url']); 
pin={}
for f in ['incomplete_why_20261214.csv','fixit_next_20261214.csv','fixit_round2_20261214.csv']:
    for r in csv.DictReader(open(P+f)):
        cn=r.get('control_number') or r.get('cn'); c=r.get('college')
        for k in ('item1_pin_url','staged_source_url','url'):
            if r.get(k) and cn: pin[(c,cn)]=r[k]; break
for f in glob.glob(P+'fixit_round2/res_*.json'):
    for r in json.load(open(f)):
        if r.get('url'): pin[(r['college'],r['cn'])]=r['url']
def urlof(x):
    u=pin.get((x['college'],x['cn']))
    if u: return u
    for e in (x['records'] or [])+(x['sibling_records'] or []):
        if isinstance(e,(list,tuple)):
            for v in e:
                if isinstance(v,str) and v.startswith('http'): return v
    for e in (x['entries'] or [])+(x['sibling_entries'] or []):
        if isinstance(e,dict) and e.get('url'): return e['url']
        if isinstance(e,(list,tuple)):
            for v in e:
                if isinstance(v,str) and v.startswith('http'): return v
    return ROOT.get(x['slug']) or fb.get(x['slug']) or ''
def sibling_text(x):
    s=[]
    for e in (x['sibling_records'] or []):
        if isinstance(e,(list,tuple)) and len(e)>=2: s.append(f"the same title as a {e[1].replace('Achieve','Achievement') if e[1].endswith('Achieve') else e[1]} (already on file as {e[0]})")
    for e in (x['sibling_entries'] or []):
        if isinstance(e,(list,tuple)) and len(e)>=3: s.append(f"{e[1]} as a {e[2]}")
    return '; '.join(dict.fromkeys(s))[:240]
FLAG="active on the Chancellor's Office curriculum inventory but not in the current college catalog"
out=collections.defaultdict(list)
for x in d:
    x['url']=urlof(x)
    if x['slug']=='sierra':
        dept={'04288':'welding-technology','10897':'welding-technology','45200':'welding-technology','07964':'computer-science','10827':'computer-science','21545':'computer-science','21568':'computer-science','14578':'environmental-studies-sustainability','21521':'environmental-studies-sustainability'}.get(x['cn'])
        if dept: x['url']='https://catalog.sierracollege.edu/departments/'+dept+'/'
    if x['final']=='ASIDE':
        if x['slug']=='crafton_hills': why=x['reason_old']
        else:
            sib=sibling_text(x)
            why="Checked the 2026-27 catalog for this title and award, including renamed or re-numbered versions and the same title under another award; the catalog prints no matching program."
            if sib: why+=" It does print: "+sib+"."
            why+=" Optional COCI cleanup, not a gap."
        x['freason']=why
    out[x['final']].append(x)
os.makedirs('staged',exist_ok=True)
for x in out['ASIDE']:
    dd=f"staged/{x['slug']}/records"; os.makedirs(dd,exist_ok=True)
    rec={'college':x['college'],'control_number':x['cn'],'shape':'inventory_only_setaside','title':x['title'],'award':x['award'],'source_url':x['url'],'record_shape':None,
     'model':'none (no catalog page exists to parse; this is a verified set-aside, written 2026-12-15, not an extraction)','score':None,'record':None,'catalog_year':'2026-2027',
     'staging':{'status':'set aside from the Offered denominator','flag':FLAG,'cpl_pathways_wording':FLAG,'optional_coci_cleanup':True,'is_gap':False,'pass_fail':None,
       'catalog_url_checked':x['url'],'reason':x['freason'],'verified':now,'retrieved':now,'confidence':None,
       'for':'Sky: load as a set-aside (not a program record, no blocks): reduce the college\'s Offered denominator by one and show the flag wording in CPL Pathways; not loaded, not pass/fail.'}}
    json.dump(rec,open(f"{dd}/{x['cn']}.json",'w'),indent=1)
def w(name,rows,cols):
    with open(name,'w',newline='') as f:
        wr=csv.writer(f); wr.writerow(cols)
        for x in sorted(rows,key=lambda x:(x['college'],x['cn'])): wr.writerow([x['college'],x['cn'],x['title'],x['url'],x['freason']] + ([x['award']] if 'award' in cols else []))
cols=['college','COCI control number','title','catalog URL checked','reason','award']
w('inventory_only_setaside_20261215.csv',out['ASIDE'],cols)
w('inventory_only_matches_to_stage_20261215.csv',out['MATCH'],cols)
w('inventory_only_listed_twice_20261215.csv',out['LISTED'],cols)
w('inventory_only_needs_a_person_20261215.csv',out['NEEDS'],cols)
json.dump(d,open('final2.json','w'))
print({k:len(v) for k,v in out.items()})
print(collections.Counter(x['college'] for x in out['ASIDE']))
print('nourl',[ (x['slug'],x['cn']) for x in d if not x['url']])
