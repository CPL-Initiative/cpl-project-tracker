import re,subprocess,os
R='/tmp/claude-0/s/191517059510/scratchpad/elumen2/'; W='/tmp/claude-0/s/191517059510/scratchpad/missing23/'
sec={m.group(2):int(m.group(1)) for m in re.finditer(r'(?m)^\d+ (\d+)s (\S+)',open(W+'logs/lane1.txt').read())}
rest=open(W+'work/rest.s').read().split()
pick=[]
for t in rest:
    s=open(R+t,encoding='utf-8').read()
    if t.startswith('tests/missing_records_') or t=='tests/catalog_check_round_s880_test.py': continue      # catalog_check_round_test starts these
    # what could turn on one record's confidence or flags: a reader's line, the census, the display build, the Commons status build, Las Positas by name, the hand-filed batches
    if re.search(r'READER_LINE|READER_LOW|PUBLIC_AT|with_reader|_harvest_gap_census|_build_roep_display|roep_data|_program_requirements_hand_filed|hand_filed_20|_commons_status|_build_commons|las_positas|Las Positas|catalog_check_round_s880w',s): pick.append(t)
print(len(pick),sum(sec.get(t,0) for t in pick)); [print(sec.get(t),t) for t in pick]
open(W+'work/more.txt','w').write('\n'.join(pick)+'\n')
