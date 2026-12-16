import sys,json
sys.path.insert(0,'/workspace/programs/inventory_only_setaside_20261215/staged_matches')
sys.path.insert(0,'/workspace/programs/fixit_next')
import smccd
urls={
'05707':'https://catalog.canadacollege.edu/current/programs/kinesiology-aa.php',
'05711':'https://catalog.canadacollege.edu/current/programs/theatre-arts-aa.php',
'05715':'https://catalog.canadacollege.edu/current/programs/spanish-aa.php',
'05719':'https://catalog.canadacollege.edu/current/programs/english-aa.php',
'05725':'https://catalog.canadacollege.edu/current/programs/physics-as.php',
'05729':'https://catalog.canadacollege.edu/current/programs/psychology-aa.php',
'05733':'https://catalog.canadacollege.edu/current/programs/economics-aa.php',
'05734':'https://catalog.canadacollege.edu/current/programs/history-aa.php',
'05737':'https://catalog.canadacollege.edu/current/programs/sociology-aa.php',
'05789':'https://catalog.collegeofsanmateo.edu/current/programs/physics-as.php',
'09103':'https://catalog.collegeofsanmateo.edu/current/programs/electronic-music-aa.php',
'21925':'https://catalog.collegeofsanmateo.edu/current/programs/computer-science-applications-and-development-ca.php',
'21963':'https://catalog.collegeofsanmateo.edu/current/programs/cad-drafting-technology-ca.php',
'18615':'https://catalog.skylinecollege.edu/current/programs/interdisciplinary-studies-social-and-natural-sciences-aa.php',
'18682':'https://catalog.skylinecollege.edu/current/programs/interdisciplinary-studies-social-and-behavioral-sciences-aa.php',
'18683':'https://catalog.skylinecollege.edu/current/programs/interdisciplinary-studies-social-and-behavioral-sciences-aa.php',
'18827':'https://catalog.skylinecollege.edu/current/programs/interdisciplinary-studies-health-and-physical-education-aa.php',
}
out={}
for cn,u in urls.items():
    try:
        rec,text,heading,total=smccd.parse(u)
        out[cn]=dict(rec=rec,text=text,heading=heading,total=total,url=u)
        print(cn,heading[:60],'| total',total,'| blocks',[(b['name'][:40],b['rule'],b['minimum'],len(b['courses'])) for b in rec['blocks']],'| outs',len(rec['program']['outcomes']),'| degtot',rec['program']['degree_total'])
    except Exception as e: print(cn,'ERR',e)
json.dump(out,open('smc_parsed.json','w'))
