import sys,json
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/wt_p4m/'; sys.path.insert(0,B+'kb')
import os; os.chdir(B)
import exhibit_ai_checked as A, _sweep_exhibit_titles as S
ut=json.load(open('kb/unified_titles.json')); before=S.build('.')
ch=A.name_checks('.',A.person_saves(A._load('.',A.OVERLAY_REL,{})))
for r in ch: ut[r].update(reviewed_at='2026-12-27',reviewed_by=A.COHORT,review_kind=A.KIND)
real=S.load_json
S.load_json=lambda p,d=None: ut if p.replace('\\','/').endswith('kb/unified_titles.json') else real(p,d)
after=S.build('.'); k=lambda W:{(c['current'],c['proposed']) for c in W['cards']}
new=sorted(k(after)-k(before)); print(len(ch),'MAP titles stamped on evidence; cards before',len(before['cards']),'after',len(after['cards']),'new',len(new)); print(new[:14])
