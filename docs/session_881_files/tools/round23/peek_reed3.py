import common as K, re
for run in (K.RUN2,K.RUN4,K.RUN5,K.RUN6):
    for u,p in K.load(run,'reedley').items():
        for x in p['lines']:
            for m in re.finditer('addend',x,re.I): print(run,u[-60:],'...',x[max(0,m.start()-200):m.end()+260].replace('\n',' '),'\n')
