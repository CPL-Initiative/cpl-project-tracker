import common as K, cq, json
j=json.loads(cq.answer(cq.load(K.RUN2,'reedley_p4_001')))
v=j if isinstance(j,list) else j
print(type(j).__name__, list(j)[:10] if isinstance(j,dict) else len(j))
def walk(o,d=0):
    if isinstance(o,dict):
        if 'Title' in o or 'title' in o: print('   '*d,{k:o.get(k) for k in ('Id','id','Title','title','PublicTitle','Status','StatusAlias','StatusTitle','StatusBase','PublishDate','StartDate','EndDate','ImplementDate','IsActive','Active','IsPublic','CatalogYear','Effective','CreatedDate','CreatedOn','ApprovedDate') if o.get(k) not in (None,'')})
        for k,x in o.items(): walk(x,d+1)
    elif isinstance(o,list):
        for x in o: walk(x,d)
walk(j)
a=json.dumps(j); i=a.find('Spring-2027'); print(len(a)); print(a[max(0,i-1500):i+600])
