import re,html,json,glob,os
def sect(t, name, stops):
    hs=[(m.start(), m.end(), html.unescape(re.sub('<[^>]+>','',m.group(1))).strip()) for m in re.finditer(r'<h3[^>]*>(.*?)</h3>',t,re.S)]
    for i,(s,e,h) in enumerate(hs):
        if h.startswith(name):
            end = hs[i+1][0] if i+1<len(hs) else len(t)
            return t[e:end]
    return None
rows=[]
for k,subj,st in json.load(open('sample/sample30.json')):
    f=f'sample/r225_{k}.body'
    t=open(f,errors='ignore').read()
    code=re.search(r'<h2[^>]*>(.*?)</h2>',t,re.S)
    title=html.unescape(re.sub('<[^>]+>','',code.group(1))).strip() if code else ''
    slo=sect(t,'Student Learning Outcomes',None)
    obj=sect(t,'Course Objectives',None)
    slos=[html.unescape(re.sub('<[^>]+>','',x)).strip() for x in re.findall(r'<li[^>]*>(.*?)</li>',slo or '',re.S)]
    slos=[x for x in slos if x]
    aces=sum(1 for x in slos if 'ACES-ILO' in x)
    objs=len(re.findall(r'class="field-label"',obj or ''))
    units=re.search(r'Units:?\s*</[^>]+>\s*(?:<[^>]+>\s*)*([0-9.]+)',t)
    rows.append(dict(id=k,subject=subj,title=title,slo_heading=slo is not None,slos=len(slos),aces_ilo_lines=aces,discipline_slos=len(slos)-aces,objective_entries=objs,sample_slo=slos[0][:160] if slos else ''))
json.dump(rows,open('sample/sample30_counts.json','w'),indent=1)
for r in rows: print(r['id'],r['subject'][:22],'|',r['title'][:40],'| slohead',r['slo_heading'],'slos',r['slos'],'aces',r['aces_ilo_lines'],'obj',r['objective_entries'])
print('with SLOs:',sum(1 for r in rows if r['slos']>0),'of',len(rows))
