"""The text of one page the reader printed, blank lines left out: python3 -I pt.py RUN NAME [first] [last] [width]"""
import json,sys
p=json.load(open('/tmp/claude-0/s/191517059510/scratchpad/missing23/reads/%s/%s.json'%(sys.argv[1],sys.argv[2]))); L=p['lines']
k=next((i for i,x in enumerate(L) if x.startswith("--- the capture's text")),-1)
t=[x for x in (' '.join(x.replace('\xa0',' ').split()) for x in L[k+1:]) if x and x!='(blank)']
a=int(sys.argv[3]) if len(sys.argv)>3 else 0; b=int(sys.argv[4]) if len(sys.argv)>4 else len(t); w=int(sys.argv[5]) if len(sys.argv)>5 else 300
print('##',p['url'],p.get('title'),len(t))
for i,x in enumerate(t[a:b],a): print(i,x[:w])
