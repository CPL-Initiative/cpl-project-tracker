import re
def sides(s):
    out=[]; i=0
    for m in re.finditer(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n', s, re.S): out.append((m.start(),m.end(),m.group(1),m.group(2)))
    return out
def put(p, fn):
    s=open(p,encoding='utf-8').read(); S=sides(s); assert S,p
    for k,(a,b,ours,theirs) in reversed(list(enumerate(S))): s=s[:a]+fn(k,ours,theirs)+s[b:]
    assert '<<<<<<<' not in s and '>>>>>>>' not in s; open(p,'w',encoding='utf-8').write(s); print(p,len(S))
put('kb/_program_requirements_hand_filed.py', lambda k,o,t: o+"\n"+t if k==0 else o+t)
def s811(k,o,t):
    assert o.count('HF.MISSING_20}')==1 and t.count('HF.HELD_3}')==1
    return o.replace('HF.MISSING_20}','HF.MISSING_20, HF.HELD_3}')
put('tests/program_requirements_hand_filed_s811_test.py', s811)
def rounds(k,o,t):
    # main's half on the named gaps, this round's half on a retired certificate at a college the collection lane holds
    a=t.index("    check(all(place[k] == \"collected\" and member[k][\"bar\"] == 0"); b=o.index("    # The census gives no label of its own")
    return t[:a]+o[b:]
put('tests/catalog_check_round_s880_test.py', rounds)
