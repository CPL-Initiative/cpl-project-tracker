import re,html,sys
for f in sys.argv[1:]:
    t=open(f,errors='ignore').read()
    print('===',f,len(t))
    title=re.search(r'<title>(.*?)</title>',t,re.S)
    print(' title:', html.unescape(title.group(1)).strip() if title else None)
    hs=[re.sub('<[^>]+>','',m.group(1)).strip() for m in re.finditer(r'<h[1-4][^>]*>(.*?)</h[1-4]>',t,re.S)]
    print(' headings:',hs)
    i=t.find('Student Learning Outcomes')
    if i>=0:
        s=html.unescape(re.sub(r'<[^>]+>',' | ',t[i:i+5000]))
        print(' ',re.sub(r'(\s*\|\s*)+',' | ',s)[:1400])
