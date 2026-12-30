import json,re,collections,random,sys
S='/tmp/claude-0/s/191517059510/scratchpad/'; src=open(S+'paths/kb/_seed_coci_minted_mids.py',encoding='utf-8').read()
i=src.index('r"independent stud"'); a=src.rfind('\n\n',0,i); b=src.index('\n\n',i); block=src[a:b]; print(block.strip()[:1500])
ns={'re':re}; exec(block.strip(),ns); pat=[v for k,v in ns.items() if hasattr(v,'search') and hasattr(v,'pattern')]
R=json.load(open(S+'nocard/split3.json')); H=R['held, no card']; hit=[x for x in H if any(p.search(str(x[3]).lower()) for p in pat)]; rest=[x for x in H if x not in hit]
print('held, no card',len(H),'| the shell rule names',len(hit),'| rest',len(rest))
random.seed(3)
for x in random.sample(rest,min(16,len(rest))): print('  ',x[0][:24],'|',x[2],'|',str(x[3])[:60],'|',x[4])
print(collections.Counter(x[0] for x in rest).most_common(8)); json.dump(rest,open(S+'nocard/off_card_rest.json','w'))
N=R['not held']; nh=[x for x in N if any(p.search(str(x[3]).lower()) for p in pat)]; print('not held',len(N),'| of those the shell rule would leave off',len(nh),'| left',len(N)-len(nh))
