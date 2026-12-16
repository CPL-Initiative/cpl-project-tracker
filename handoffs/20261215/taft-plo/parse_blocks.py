import json,re
B=json.load(open('blocks_raw.json'))
MARK=re.compile(r'^\s*(?:\d+\.|[•▪◦\-])\s*')
def clean(s):
    s=s.replace('\u00a0',' ').replace('\t',' ')
    return s
for b in B:
    items=[]; lead=[]
    for x in b['body']:
        for s in x['segs']:
            if not s.strip(): continue
            c=clean(s)
            if MARK.match(c):
                t=MARK.sub('',c).strip()
                # continuation: lowercase start and previous item not ending in sentence end
                if items and t[:1].islower():
                    items[-1]['text']=items[-1]['text'].rstrip()+' '+t
                    items[-1]['paras'].append(x['para']); items[-1]['joined_continuation']=True
                else:
                    items.append({'text':t,'paras':[x['para']],'marker':MARK.match(c).group(0).strip()})
            else:
                if items:
                    items[-1].setdefault('trailing_unmarked',[]).append(c.strip())
                else:
                    lead.append(c.strip())
    # block 34: single unmarked sentence is the outcome
    if not items and len(lead)==1:
        items=[{'text':lead[0],'paras':[b['body'][0]['para']],'marker':None}]; lead=[]
    b['lead_in']=lead; b['outcomes']=items
json.dump(B,open('blocks_parsed.json','w'),ensure_ascii=False,indent=1)
tot=0
for b in B:
    print(b['block'], b['section'][1][:55],'| lead',len(b['lead_in']),'| outcomes',len(b['outcomes']), '| joined' if any(o.get('joined_continuation') for o in b['outcomes']) else '', '| trailing' if any(o.get('trailing_unmarked') for o in b['outcomes']) else '')
    tot+=len(b['outcomes'])
print('total outcomes',tot)
