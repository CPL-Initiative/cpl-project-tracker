import glob,re,sys
P=[('LATTC 21852','Use electrical trade hand and power tools in accordance'),('Shasta 09113','Effectively use appointment scheduling and patient recall'),('Pierce 46459','two viable options for a biomanufacturing process'),('Cosumnes 04584','Use the principles of pharmacology to assist the veterinarian'),('Ohlone 45895','Apply principles of mathematics, physics, and engineering to analyze and solve problems in computer'),('Mendocino 10593','fundamental melodic, harmonic, and rhythmic structure of music'),('Copper Mtn 14751','identify minimum qualifications and entry-level skills for fire'),('Sac City 45822','risk management, and skills associated with airman and medical'),('San Mateo 05748','business management concepts and principles as applied to a business'),('SD City 31168','successfully pass the National Council Licensure Exam')]
B='/tmp/claude-0/s/191517059510/scratchpad/plo6/'
files=glob.glob(B+'reads/**/*',recursive=True)+glob.glob(B+'logs/*.txt')+glob.glob(B+'work/**/*.txt',recursive=True)
import os
txt={f:open(f,encoding='utf-8',errors='replace').read() for f in files if os.path.isfile(f) and os.path.getsize(f)<60_000_000}
norm=lambda s:re.sub(r'\s+',' ',s)
for name,ph in P:
    hit=None
    pat=re.compile(r'\s+'.join(re.escape(w) for w in ph.split()))
    for f,t in txt.items():
        m=pat.search(t)
        if m: hit=(f,t,m); break
    print('##',name,'|',(hit[0][len(B):] if hit else 'NOT FOUND'))
    if hit:
        f,t,m=hit; a=t[max(0,m.start()-900):m.start()]; L=[re.sub(r'^\S+Z\s','',x).strip() for x in a.split('\n')]; L=[x for x in L if x][-9:]
        for x in L: print('   ',x[:130])
        print('    >>',norm(t[m.start():m.start()+110]))
