#!/usr/bin/env python3
"""Writes the narration script with visual cues and final timings from narration.json and narration_layout.json.
python3 script_doc.py > 20261207_MAP_Tech_Showcase_Narration_Script.md"""
import json
N = json.load(open('narration.json')); L = json.load(open('narration_layout.json')); F = json.load(open('facts.json'))
CUES = {
 'why': ('Designed motion', 'Headline; four sources of learning arrive as cards; they fade to dashed outlines with the three costs; faculty recognition fills the path to a credential; 116 colleges light up under the MAP name; the six-step story thread draws.'),
 'portal': ('Live now', 'Public Student Portal home, then its "Ways to demonstrate your knowledge" cards, ringed one by one. Then a simulated learner view (labeled as a designed illustration, no real record): possible matches at three simulated colleges, Petition for CPL Review, Ask Sierra, and the notice that matches are not guaranteed credit.'),
 'college': ('Live now', "Cabrillo College's public CPL page: the instructions, the contacts card, the approved courses, and the Petition for CPL button with a pointer. The staff email is masked."),
 'adopt': ('Live now', 'CPL dashboard, CPL Opportunities: the Colleges Adopted and Student Count columns ringed, a pointer on Request Quick Adopt, then the Non-Military Credit cards. The frame starts below the table note.'),
 'exhibit': ('New, rolling out', 'Designed illustration: an exhibit token travels five steps (adopt or create; add alignment and evidence; faculty and local review; approve and publish; reuse statewide) while each step lists its functions.'),
 'funding': ('Live now', 'Public funding page: the 118 institutions line, the Max Funds and Funds Qualified So Far columns, then a close view of the Statewide row. No college row is in frame.'),
 'results': ('Live now', 'MAP dashboard: Students Served, then Savings, each ringed with its dated figure. Then "For one student" (illustration): three benefits and a shorter path, with the faculty-review condition.'),
 'cplai': ('Live now', 'CPL/AI catalog: the recommendations count, the certification filter set to CompTIA Security+, the evidence tier column, then the page\'s own notice that colleges make final determinations.'),
 'cobi': ('Internal, in development', 'Designed illustration: six connected sources flow into the COBI working layer; a simulated college profile; two questions answered; two next-step outputs marked In development; the staff guardrail and the logged feedback loop.'),
 'close': ('Public beta, then the close', "Sierra's public page: the sample question is chosen and fills the box (it is not sent); the beta notice. Then the four phrases, \"MAP connects them,\" and the QR frame with the plain-text address."),
}
mmss = lambda t: '%d:%04.1f' % (t // 60, t % 60)
print('# MAP Tech Showcase film: narration script, visual cues and final timing\n')
print('Running time %s. Voice: %s, model %s. Figures as of %s; sources in `facts.json`.\n' % (mmss(L['total']), N['voice']['name'], N['voice']['model_id'], F['as_of']))
for sc, lay in zip(N['scenes'], L['scenes']):
    label, cue = CUES[sc['id']]
    print('## %s to %s: %s\n' % (mmss(lay['start']), mmss(lay['end']), sc['label']))
    print('Status shown: %s.\n\nPicture: %s\n\nNarration and captions:\n' % (label, cue))
    for c in lay['captions']: print('- %s  %s' % (mmss(c['start']), c['text']))
    print()
