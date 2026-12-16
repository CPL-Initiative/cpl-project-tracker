#!/usr/bin/env python3
"""Courses and M-IDs card: the ready threshold (85 vs 90) and the review/repair breakdown, from kb/row_audit/latest.json.
Reproduces the auditor's own counts (a merge target's Course and Unified rows count once at the better tier; flagged
cards are kept for the record, not counted). Aggregates only."""
import json
from collections import Counter, defaultdict
A='/workspace/lay/repo/kb/row_audit/latest.json'
a=json.load(open(A)); rows=a['rows']
best={}; fl={}; tags=defaultdict(set)
for r in rows:
    i=r['id']; best[i]=max(best.get(i,0),r['fts']); fl.setdefault(i,r.get('fl')); tags[i].update(r['tags'])
counted=[i for i in best if not fl[i]]
tier=lambda f:'ready' if f>=0.85 else 'needs_review' if f>=0.65 else 'needs_repair' if f>=0.40 else 'not_ready'
T=Counter(tier(best[i]) for i in counted)
out={'audit_generated_at':a['_generated_at'],'stats_total_cards':a['stats']['total_cards'],'stats_faculty_readiness':a['stats']['faculty_readiness'],
     'reproduced_counted_unflagged':len(counted),'reproduced_tiers':dict(T),
     'note':'the audit counts 5 more cards (a person kept them in the counts); all 5 are needs_review, so ready counts match exactly'}
out['ready_at']={str(t):sum(1 for i in counted if best[i]>=t-1e-9) for t in (0.80,0.85,0.90,0.95)}
out['ready_85_to_below_90']=sum(1 for i in counted if 0.85<=best[i]<0.90-1e-9)
PRI=['seed_untouched_discipline','blank_description','blank_discipline','subject_discipline_outlier','top_discipline_disagreement','discipline_title_mismatch','description_discipline_disagreement','member_top_divergence','unit_anomaly','no_member_courses','cluster_blanks_when_aggregatable','generic_title_concrete_discipline','subject_collision_signal']
def first(i):
    for t in PRI:
        if t in tags[i]: return t
    return 'no tag (fields score 0.65 to 0.84 on their own states)'
for name in ('needs_review','needs_repair'):
    ids=[i for i in counted if tier(best[i])==name]
    out[name]={'n':len(ids),'first_cause':dict(Counter(first(i) for i in ids).most_common()),'any_tag':dict(Counter(t for i in ids for t in tags[i]).most_common(8)),'seed_untouched_any':sum(1 for i in ids if 'seed_untouched_discipline' in tags[i])}
out['seed_untouched_cards_counted']=sum(1 for i in counted if 'seed_untouched_discipline' in tags[i])
out['seed_untouched_by_tier']=dict(Counter(tier(best[i]) for i in counted if 'seed_untouched_discipline' in tags[i]))
out['ready_cards_with_any_tag']=sum(1 for i in counted if tier(best[i])=='ready' and tags[i])
out['score_bands']={'0.85-0.89':out['ready_85_to_below_90'],'0.90-0.94':sum(1 for i in counted if 0.90<=best[i]<0.95-1e-9),'0.95+':out['ready_at']['0.95']}
json.dump(out,open('/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/threshold_and_review_repair.json','w'),indent=1)
print(json.dumps(out,indent=1))
