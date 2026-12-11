#!/usr/bin/env python3
"""Build the CPL Funding in Motion video pages (a 90-second introduction per scenario).

  python3 prototype/funding_video/build.py               -> funding_in_motion.html (Scenario 1)
  python3 prototype/funding_video/build.py s2            -> funding_in_motion_s2.html (Scenario 2)
  python3 prototype/funding_video/build.py n1|n2        -> funding_in_motion_n1.html / _n2.html (the narrated drafts, Scenario 1 / 2)
  python3 prototype/funding_video/build.py [s2] --render -> also render[_s2].html, the 1920x1080 frame page render.sh drives

ONE source, funding_in_motion.src.html, carries the animation, the score and
the arrow's flight. What differs per scenario is the CONFIG below: the
priorities scene, the example allocation and its target, the appropriation's
destinations, and the explainer link. Every figure
here is typed from the engine under the stored scenario config on its date; if
a dial moves, update the figure here and re-render (render.sh).

Image placeholders: __LOGO__ (the CPL Initiative logo), __MAP__ (the MAP
wordmark with its arrow cut out) and __ARROW__ (the arrow, which flies). Every
image is inlined so a built page is one file.
"""
import base64, json, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
ASSETS = HERE / 'assets'
LOGO = HERE.parent.parent / 'sierra' / 'cpl-initiative-logo-navy.png'
BASE = 'https://cpl-initiative.github.io/cpl-project-tracker/funding-model/'
# The Implementation Funding tab opened on its Public view (cpl_funding.js reads ?fundview=public).
PUBLIC_VIEW = 'https://cpl-initiative.github.io/cpl-project-tracker/?fundview=public#implementation-funding'

# Access counts every applied unit (Sam, 2026-10-01: "P1 no longer requires CPL
# requests to originate from landing page, portal, or batch upload"). Scenario
# 1's narrated draft keeps ACCESS_VOICED, the box its voice reads, until re-voiced.
ACCESS = 'Applied CPL units, from every CPL request.'
ACCESS_VOICED = 'Applied CPL units from students who start at the CPL Portal, your college’s CPL landing page, or a batch upload.'
COMPLETION = 'Transcribed CPL units, with the MAP counselor step checked.'

# THE APPROPRIATION'S DESTINATIONS. The introductions show two (Sam, 2026-10-01:
# "combine in one box the Projects & Supports with Staff funding together with
# projects in one value"): $8,959,692 of projects and technology plus $800,000
# for the two posts. Scenario 1's narrated draft keeps the three its voice names.
SPLIT_TWO = {
    'text': 'The state set aside 35 million dollars in one-time funding for 2026–27. 25.2 million goes directly to 118 institutions, and 9.8 million funds statewide CPL projects and technology and two Chancellor’s Office positions that support colleges.',
    'segs': [[0, 72.1, 'var(--stage-blue)'], [72.1, 27.9, 'var(--stage-navy)']],
    'labs': [[4.5, '$25,240,308', 'directly to 118 institutions', 'var(--stage-blue)', 40],
             [52, '$9,759,692', 'statewide CPL projects and technology, and two Chancellor’s Office positions supporting colleges', 'var(--stage-navy)', 43.5]],
}
SPLIT_THREE = {
    'text': 'The state set aside 35 million dollars in one-time funding for 2026–27. 25.2 million goes directly to 118 institutions, 9.0 million funds statewide CPL projects and technology, and 800 thousand funds two Chancellor’s Office positions that support colleges.',
    'segs': [[0, 72.1, 'var(--stage-blue)'], [72.1, 25.6, 'var(--stage-navy)'], [97.7, 2.3, 'var(--stage-seg3)']],
    'labs': [[4.5, '$25,240,308', 'directly to 118 institutions', 'var(--stage-blue)'],
             [36, '$8,959,692', 'statewide CPL projects and technology', 'var(--stage-navy)'],
             [67, '$800,000', 'two Chancellor’s Office positions supporting colleges', 'var(--stage-muted)']],
}
# THE EXAMPLE ALLOCATION. The introductions show the average (Sam, 2026-10-01:
# "replacing 'Sample College' with average funding (showing an average CR/NC
# funding split as well)"): the 118 max awards, credit shares and noncredit
# shares, each averaged by the engine under config md5 e21658f9 (saved
# 2026-10-01 18:35 UTC). The credit figure is the average less the noncredit
# one, so the split sums to the figure it splits. `pos` is where the marker
# sits on the base-to-cap track: (213,901 - 150,000) / 250,000.
# The same in both scenarios: the award, the base, the cap and the split do
# not depend on the priorities.
AVERAGE = {'name': 'Average allocation', 'max': 213901, 'cr': 198542, 'nc': 15359, 'pos': 25.6,
           'ticks': [[0, '$150,000', 'base'], [100, '$400,000', 'cap']],
           'maxText': 'The average maximum allocation is 213,901 dollars.',
           'splitHead': 'The average splits in two',
           'splitText': ' On average, 198,542 dollars is credit and 15,359 dollars noncredit.',
           'targetLead': 'The average Access target is', 'qualifier': 'an institution',
           # Sam, 2026-10-01: "Priority 1 · Access · average allocation · target 34.5 FTES · $99,271"
           'kickLead': 'Priority 1 · Access · average allocation', 'kickSize': 1.9}
# Sample College (Chaffey College's figures) stays in Scenario 1's narrated draft
# until its script changes: the voice speaks its maximum and its Access target.
SAMPLE = {'name': 'Sample College', 'max': 345220, 'cr': 340861, 'nc': 4358, 'pos': 78.1,
          'ticks': [[0, '$150,000', 'base'], [8.9, '$172,314', 'typical'], [100, '$400,000', 'cap']],
          'maxText': 'Sample College’s maximum allocation is 345,220 dollars.',
          'splitHead': 'Every allocation splits in two', 'splitText': '',
          'targetLead': 'Sample College’s Access target is', 'qualifier': 'it',
          'kickLead': 'Sample College · Access'}
# THE CLOSING SCENE (Sam, 2026-10-01, and sweep card 25): a plain label linked to
# the real address in the web player, no github.io address and no scenario name
# in the film (an MP4 cannot carry a link). Scenario 1's narrated draft keeps the
# heading and the address its voice names until it is re-voiced.
CLOSE = {'head': 'Find your college on the <span class="blue">CPL funding page</span>',
         'label': 'How CPL Funding Works', 'size': 3.2,
         'text': 'Find your college’s maximum allocation, targets, and progress on the CPL funding page.'}
# THE RECORDING'S CREDIT (CC BY 3.0 asks for it): every variant's closing scene names the piano under the lockup
# (Sam, 2026-10-27, on the recorded piano: "new soundtrack sounds good").
MUSIC_CREDIT = 'Piano: the Salamander Grand Piano, sampled by Alexander Holm (CC BY 3.0).'
def close_voiced(short, suffix):
    return {'head': 'Find your college on the <span class="blue">funding model page</span>',
            'label': 'Read the full explainer: ' + short,
            'text': 'Find your college’s maximum allocation, targets, and progress on the CPL funding model page' + suffix + '.'}
# THE TIMING SCENE's nodes, [position, date, label], dated from each scenario's
# stored Timeline (config md5 e21658f9): Oct 2026 for the procedure and the
# guidance memo. The confirmation node and the minimum-conditions date follow
# participationDeadline (Scenario 2: 2026-12-30; Scenario 1: 2026-12-01). Sam
# ruled Scenario 2's date Dec 30, 2026, the Timeline's (open-asks sheet 16 card 4,
# 2026-10-02); the node prints the month, as Scenario 1's does.
def timing(conf):
    return [[0, 'Oct 2026', 'Procedure and guidance memo'], [18, conf, 'Confirmation deadline'],
            [40, 'Feb 2027', 'Release 1'], [58, 'Jul 2027', 'Release 2'], [80, 'Dec 2027', 'Release 3'], [100, 'Jun 2028', 'Release 4']]
TIMING_VOICED = [[0, 'Sep 2026', 'Model released'], [18, 'Nov 2026', 'Confirmation deadline'],
                 [40, 'Feb 2027', 'Release 1'], [58, 'Jul 2027', 'Release 2'], [80, 'Dec 2027', 'Release 3'], [100, 'Jun 2028', 'Release 4']]
# HOW A TARGET IS SET (Sam, 2026-10-01): a slide after the priorities, statewide.
# A priority's statewide funding divided by its FTES reimbursement rate, the base
# rate times the priority's factor. Each figure read from the engine under config md5
# e21658f9 (the Public view's priority cards): base rate $5,649.63, factor 0.5,
# $2,824.82 per CPL FTES in both scenarios. A row is [title, statewide funding,
# the division, the published target]; the fourth figure, when present, is the
# institutions' targets added up (Sam, sheet 19 card 2, 2026-10-02: "sum"), and
# `capped` counts the institutions at the maximum award, whose targets it lowers.
# The slide then subtracts the difference. "FTES reimbursement rate", never price
# (Sam, 2026-10-02).
# THE FIRST MINIMUM CONDITION under the noncredit outcomes lane (Scenario 4's coordLabel, 2026-10-25: "CPL
# Coordinator and Noncredit CPL Lead assigned (on MAP and the configured college CPL Landing Page) and meeting
# regularly"), in the film's words: the row on screen, and the scene's spoken-text summary.
COORD_LINE_NC = 'A CPL coordinator and a Noncredit CPL Lead assigned, listed in MAP and on your college’s CPL landing page, and meeting regularly'
COORD_WORDS_NC = 'a CPL coordinator and a Noncredit CPL Lead assigned, listed in MAP and on the college CPL landing page, and meeting regularly'
# THE VETERANS' CONDITION (Sam, 2026-10-21: "add a gold star to the vet sprint
# qualifying condition and highlight that 63 colleges already meet this
# condition, which was also a commitment for the previous $50k funding"). The
# Minimum conditions scene marks the third condition with the Veteran Star and
# says how many colleges meet it. The count is the model's (figures.json `vet`,
# T._videoFigures: the ESS 25-82 recipients whose outcome 1 reads met, the way
# the $15M Distributions view counts it); the typed value is the 2026-10-27 read (63 on 2026-10-21).
def vet_line(met):
    return '%d colleges already meet this condition, a commitment they also made for the 2025–26 $50,000 funding.' % met
VET_TYPED = {'met': 64, 'asOf': '2026-10-27', 'text': vet_line(64)}
SAMPLE_TARGET_S1 = {'ftes': 44.3, 'usd': 112484, 'ftesWords': '44.3', 'usdWords': '112,484', 'halfFtesWords': '22.2', 'halfUsdWords': '56,242'}

CONFIG = {
    # Scenario 1 (config read 2026-10-01, Scenario 2 is published): Access 33 /
    # Completion 34 / Career attainment 33. The average Access target from the
    # engine: 22.76 FTES behind $65,518.72 (33% of the average credit share);
    # half is 11.4 FTES for $32,759.
    's1': {
        'pageTitle': 'CPL Funding in Motion: An Introduction',
        'eyebrow': 'CPL Initiative',
        'dek': 'A 100-second introduction to CPL funding for colleges, with music. Play opens it full screen, and Exit full screen or Esc leaves it. Detailed guidance will follow.',
        'linkLabel': 'How CPL funding works',
        'kick': 'An introduction for colleges',
        'titleText': '2026 to 2028 CPL Initiative funding, how it works: an introduction for colleges.',
        'mp4': '20260926_CPL_Funding_in_Motion_v4.mp4',
        # Scenario 2 is the published one, so the bare address shows Scenario 2.
        'explainer': BASE + '?scenario=Scenario%201',
        'prioName': 'Three priorities',
        'prioHead': 'Three priorities carry the funding',
        'prioText': 'Three priorities carry the funding. Access, 33 percent, 8.3 million dollars statewide, counts applied CPL units from every CPL request. Completion, 34 percent, 8.6 million dollars statewide, counts transcribed CPL units with the counselor step checked. Career attainment, 33 percent, 8.3 million dollars statewide, counts CPL units for students who reach a career outcome in EDD wage records, measured by the Chancellor’s Office.',
        # [share, title, what counts, statewide funding]: the Public view's Total Possible
        'prios': [[33, 'Access', ACCESS, 8329302], [34, 'Completion', COMPLETION, 8581705],
                  [33, 'Career attainment', 'CPL units for students who reach a career outcome in EDD wage records, measured by the Chancellor’s Office.', 8329302]],
        'timing': timing('Dec 2026'), 'deadline': 'December 1, 2026', 'close': CLOSE,
        'how': {'rows': [['Access', 8329302, 2948.6], ['Completion', 8581705, 3038.0], ['Career attainment', 8329302, 2948.6]],
                'rate': 5649.63, 'factor': 0.5, 'price': 2824.82},
        'split': SPLIT_TWO, 'ex': AVERAGE,
        'target': {'ftes': 22.76, 'usd': 65518.72, 'ftesWords': '22.8', 'usdWords': '65,519', 'halfFtesWords': '11.4', 'halfUsdWords': '32,759'},
    },
    # Scenario 2, the published scenario (config read 2026-10-01): Access 50 /
    # Completion 50; the Chancellor's Office reports career attainment with the
    # innovation projects (Sam, 2026-09-29), one reported card here. The average
    # Access target from the engine: 34.49 FTES behind $99,270.78 (half the
    # average credit share); `usd` keeps the cents so the half-target hold prints
    # the engine's half, $49,635.
    's2': {
        # Scenario 2 is the published scenario, so neither the film nor its page
        # names it (Sam, 2026-10-01); the file names keep it.
        'pageTitle': 'CPL Funding in Motion: An Introduction',
        'eyebrow': 'CPL Initiative',
        'dek': 'A 100-second introduction to CPL funding for colleges, with music. Play opens it full screen, and Exit full screen or Esc leaves it. Detailed guidance will follow.',
        'linkLabel': 'How CPL funding works',
        'kick': 'An introduction for colleges',
        'titleText': '2026 to 2028 CPL Initiative funding, how it works: an introduction for colleges.',
        'mp4': '20260926_CPL_Funding_in_Motion_Scenario_2_v13.mp4',
        'explainer': BASE,
        'prioName': 'Two priorities',
        'prioHead': 'Two priorities carry the funding',
        'prioText': 'Two priorities carry the funding. Access, 50 percent, 12.6 million dollars statewide, counts applied CPL units from every CPL request. Completion, 50 percent, 12.6 million dollars statewide, counts transcribed CPL units with the counselor step checked. The Chancellor’s Office reports career attainment together with the innovation projects, in qualitative terms, beside 9.8 million dollars statewide for CPL projects and technology and two Chancellor’s Office positions; the institutions’ allocations follow Access and Completion.',
        # The reported box shows the statewide projects, technology and the two
        # positions together, $9,759,692 (S312's proposal; $8,959,692 is the
        # projects and technology alone).
        'prios': [[50, 'Access', ACCESS, 12620154], [50, 'Completion', COMPLETION, 12620154],
                  [None, 'Career attainment and innovation projects', 'Reported by the Chancellor’s Office in qualitative terms. The institutions’ allocations follow Access and Completion.', 9759692]],
        'timing': timing('Dec 2026'), 'deadline': 'December 30, 2026', 'close': CLOSE,
        # The published target is the sum (sheet 19 card 2): the engine's
        # _publicProgress over the live config, md5 764fd264 (2026-10-02),
        # 4,366.66 for each priority; the seven institutions at the $400,000
        # maximum account for the 100.9 FTES.
        'how': {'rows': [['Access', 12620154, 4467.6, 4366.7], ['Completion', 12620154, 4467.6, 4366.7]],
                'rate': 5649.63, 'factor': 0.5, 'price': 2824.82, 'capped': 7},
        'split': SPLIT_TWO, 'ex': AVERAGE, 'vet': VET_TYPED,
        'target': {'ftes': 34.49, 'usd': 99270.78, 'ftesWords': '34.5', 'usdWords': '99,271', 'halfFtesWords': '17.2', 'halfUsdWords': '49,635'},
    },
}

# The narrated draft of Scenario 1 (Sam, 2026-09-26: "a natural feminine
# voice-over that follows a script your write... tone down the music to just
# background level... slow down and lengthen the timing"). The narration drives
# the clock: narrate.py writes the track and its layout, each scene stretches to
# its lead-in, clip and air, and the score plays as a bed under the voice.
def narration(name):
    # the literal filename at each call, so kb/_build_dependency_map.py sees the read
    layout = HERE / name
    return json.loads(layout.read_text(encoding='utf8')) if layout.exists() else None


CONFIG['n1'] = dict(
    CONFIG['s1'],
    pageTitle='CPL Funding in Motion: Narrated Draft',
    eyebrow='CPL Initiative · draft',
    dek='A narrated draft of the introduction to CPL funding for colleges, about three minutes. Play opens it full screen, and Exit full screen or Esc leaves it. Captions are on.',
    mp4='20260926_CPL_Funding_in_Motion_Narrated_Draft_4.mp4',
    split=SPLIT_THREE, ex=SAMPLE, target=SAMPLE_TARGET_S1,
    # The frames the voice was laid out on (narration_s1_layout.json): no targets
    # slide, the boxes and dates it reads, the explainer address it names.
    explainer=BASE, how=None, timing=TIMING_VOICED, deadline='November 1, 2026',
    prioText='Three priorities carry the funding. Access, 33 percent, counts applied CPL units from students who start at the CPL Portal, a college CPL landing page, or a batch upload. Completion, 34 percent, counts transcribed CPL units with the counselor step checked. Career attainment, 33 percent, counts CPL units for students who reach a career outcome in EDD wage records, measured by the Chancellor’s Office.',
    prios=[[33, 'Access', ACCESS_VOICED], [34, 'Completion', COMPLETION],
           [33, 'Career attainment', 'CPL units for students who reach a career outcome in EDD wage records, measured by the Chancellor’s Office.']],
    close=close_voiced('cpl-initiative.github.io/cpl-project-tracker/funding-model', ''),
    audio='narration_s1.mp3',
    credit='Narrated with a synthetic voice (Kokoro-82M, Heart).',
    narr=narration('narration_s1_layout.json'),
)
# The narrated cut of Scenario 2, draft 2 (Sam, 2026-10-02: "write a script for
# the scenario 2 video for an ElevenLabs narrator. Keep it very simple and
# focused... select a female voice model to narrate and give her the name Sierra
# on the video as a sample"; "The music can drop to background level"). The
# published film's picture (v11 since S495, LIVE['n2'] below) under
# narration_s2.json's voice, Sierra, read in ElevenLabs. Only the page, the
# title's name line and the closing credit differ from s2. Sam ruled on the sample (2026-10-02: "Narration sounds good to
# start with"), and the ElevenLabs account moved to a paid plan the same day, so
# all eleven scenes are read and the explainer's Scenario 2 view links the cut.
CONFIG['n2'] = dict(
    CONFIG['s2'],
    # Linked from the explainer's Scenario 2 view since Sam's verdict (2026-10-02:
    # "Narration sounds good to start with"); the published scenario's page names
    # no scenario (Sam, 2026-10-01), and the file names keep it.
    pageTitle='CPL Funding in Motion: The Narrated Introduction',
    eyebrow='CPL Initiative',
    dek='The introduction to CPL funding for colleges, narrated by Sierra, about two and a half minutes. Play opens it full screen, and Exit full screen or Esc leaves it. Captions are on.',
    mp4='20260930_CPL_Funding_in_Motion_Scenario_2_Narrated_Draft_7.mp4',
    narrator='Narrated by Sierra',
    audio='narration_s2.mp3',
    credit='Sierra is a synthetic voice made with ElevenLabs.',
    narr=narration('narration_s2_layout.json'),
    # What Sierra says since the reads of 2026-10-27: scene 8 (Sam, Sheet 133 card 1:
    # "adjust for the small NC condition change and leave the rest of the narration") and
    # scenes 5 to 7 (Sheet 136 card 1, "reread"). Voiced: December 31 and the outcomes
    # lane's first condition; the credit funding, Completion's transcribed CPL units and
    # the two noncredit outcomes; about 3,600 FTES for each priority (3,598.2); about 31
    # FTES for the average Access target (31.3). The figures she does not say (the credit
    # and noncredit split, each priority's statewide funding and its division, the
    # target's dollars, the reported box's sentence) are the v11 picture's (config
    # 439488ec), so --check names a figure only where her read and the picture differ.
    deadline='December 31, 2026', coordLine=COORD_LINE_NC, coordWords=COORD_WORDS_NC,
    ex=dict(AVERAGE, cr=181816, nc=32085, splitText=' On average, 181,816 dollars is credit and 32,085 dollars noncredit.'),
    prioHead='Two priorities carry the credit funding',
    ncLine='Two noncredit outcomes count toward the noncredit share: exhibits built or adopted and a CPL portfolio course.',
    prios=[[50, 'Access', ACCESS, 10727131], [50, 'Completion', 'Transcribed CPL units.', 10727131],
           [None, 'Career Attainment and Innovation Projects', 'Reported by the Chancellor’s Office in qualitative terms. The credit allocations follow Access and Completion.', 9759692]],
    how={'rows': [['Access', 10727131, 3797.5, 3598.2], ['Completion', 10727131, 3797.5, 3598.2]],
         'rate': 5649.63, 'factor': 0.5, 'price': 2824.82, 'capped': 7},
    target={'ftes': 31.29, 'usd': 90907.89, 'ftesWords': '31.3', 'usdWords': '90,908', 'halfFtesWords': '15.6', 'halfUsdWords': '45,454'},
)

# THE VOLLEYS (Sam, 2026-10-21, on Draft 5: "There is one spot that has a bit of
# a white screen lag and another that has the pointer moving slowly--probably
# timing issues with the adjusted narration. Would be nice to use those moments
# for the pointer to shoot down some more barriers"). Measured on Draft 5's
# frames: Minimum conditions opened on a blank stage from 104.1 s to 109.3 s
# (the heading waits for "meet three conditions", so the scene's first 0.1 s of
# picture held for 5.1 s), and the arrow crept from the targets slide to the
# Targets bar from 80.1 s to 89.5 s (2.8 s of flight stretched to ten, under a
# heading and a line that type in with the voice). Each volley is one of those
# windows: from the scene's start to the anchor whose word ends it, with its
# barriers at seconds after the scene's start, [at, x, y, label] in stage units.
VOLLEYS_S2 = [
    {'scene': 'Targets', 'until': 'For the average allocation',
     'hits': [[1.9, 72, 24, 'Units that never count'], [3.7, 46, 33, 'A fee to prove it'],
              [5.5, 82, 36, 'Forms with no guide'], [7.3, 58, 27, 'Waiting a term to hear']]},
    # Draft 7 (S504): the re-read reaches "meet three conditions" 4.9 s into the scene, so the
    # three barriers sit 0.2 s earlier than Draft 6's and keep their 1.3 s spacing
    {'scene': 'Minimum conditions', 'until': 'meet three conditions',
     'hits': [[1.5, 68, 22, 'Military training unread'], [2.8, 40, 30, 'No one knows it exists'],
              [4.1, 80, 34, 'Courses that don’t match']]},
]
BAR_NARR = 1.8   # the narrated barrier's pace (BAR in the source): it shows from 0.95 BAR before its hit to 0.8 BAR after
def volleys(narr, spec):
    out = []
    for v in spec:
        sc = next(x for x in narr['scenes'] if x['scene'] == v['scene'])
        end = next(a['t'] for a in sc['anchors'] if a['word'] == v['until'])
        hits = [{'t': round(sc['start'] + at, 3), 'x': x, 'y': y, 'label': lab} for at, x, y, lab in v['hits']]
        # every barrier drops in after the scene opens and is gone before the word that ends the window
        assert hits[0]['t'] - 0.95 * BAR_NARR > sc['start'] - 0.3 and hits[-1]['t'] + 0.8 * BAR_NARR < end + 0.7, (v['scene'], hits, end)
        out.append({'scene': v['scene'], 'from': sc['start'], 'to': end, 'hits': hits})
    return out
if CONFIG['n2'].get('narr'):
    CONFIG['n2']['volleys'] = volleys(CONFIG['n2']['narr'], VOLLEYS_S2)

# ── THE INTRODUCTIONS READ THE MODEL (Sam, 2026-10-19: "revise the video and
# other text based on live info rather than hard coded data"). figures.json,
# written by scripts/funding_video_figures.js from a dump of the live config,
# carries every figure the films show, per scenario, stamped with the config's
# md5. The two introductions take their figures from it: s1 from Scenario 1,
# s2 from the published scenario, whatever its name (the film names none).
# The narrated cuts keep the figures their voice speaks: n1 and n2 were made
# from the typed values above before this block runs, so they rebuild to the
# frames the voice was laid out on until a new read. `--check` says what the
# model moved; `--typed` builds from the typed values on purpose.
FIGURES = HERE / 'figures.json'
NUM_WORDS = {1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five'}
# What each measure counts, in the film's words (the measure key is the
# model's; the sentence is the film's, so a re-pointed priority reads right).
COUNTS = {'pa_u': 'applied CPL units from every CPL request',
          'ppa_u': 'applied CPL units from students who start at the CPL Portal, a college CPL landing page, or a batch upload',
          'ptc_u': 'transcribed CPL units with the counselor step checked',
          'pac_u': 'accepted CPL units with the counselor step checked',
          'p3_u': 'transcribed CPL units',
          'ca_u': 'CPL units for students who reach a career outcome in EDD wage records, measured by the Chancellor’s Office'}
BOXES = {'pa_u': ACCESS, 'ppa_u': ACCESS_VOICED, 'ptc_u': COMPLETION,
         'pac_u': 'Accepted CPL units, with the MAP counselor step checked.', 'p3_u': 'Transcribed CPL units.',
         'ca_u': 'CPL units for students who reach a career outcome in EDD wage records, measured by the Chancellor’s Office.'}
# Each noncredit outcome under the outcomes lane (Scenario 4), in the film's
# words, keyed to the outcome's measure as COUNTS is.
NC_COUNTS = {'nc_exh': 'exhibits built or adopted', 'nc_transition': 'a transition-support commitment',
             'nc_course': 'a CPL portfolio course'}  # nc_course: retired (#4510 PR 3), kept for an older figures.json

def money_words(v):
    return '{:,}'.format(int(round(v)))

def millions(v):
    w = '%.1f' % (v / 1e6)
    return w[:-2] if w.endswith('.0') else w

def long_date(iso):
    import datetime
    try:
        d = datetime.date.fromisoformat(str(iso)[:10])
    except ValueError:
        return str(iso)
    return '%s %d, %d' % (d.strftime('%B'), d.day, d.year)

def month_words(iso):
    import datetime
    try:
        d = datetime.date.fromisoformat(str(iso)[:10])
    except ValueError:
        return str(iso)
    return d.strftime('%b %Y')

def load_figures():
    if not FIGURES.exists():
        return None
    return json.loads(FIGURES.read_text(encoding='utf8'))

def live_config(typed, fig, scenario):
    """The introduction's config with the model's figures laid over the typed ones."""
    f = fig['scenarios'].get(scenario)
    if not f:
        return None
    c = dict(typed)
    gross, inst, state, n = f['appropriation'], f['toInstitutions'], f['statewide'], f['institutions']
    pct = round(inst / gross * 100, 1) if gross else 0
    c['split'] = {
        'text': ('The state set aside %s million dollars in one-time funding for 2026–27. %s million goes directly to %d '
                 'institutions, and %s million funds statewide CPL projects and technology and two Chancellor’s Office '
                 'positions that support colleges.') % (millions(gross), millions(inst), n, millions(state)),
        'segs': [[0, pct, 'var(--stage-blue)'], [pct, round(100 - pct, 1), 'var(--stage-navy)']],
        'labs': [[4.5, '$' + money_words(inst), 'directly to %d institutions' % n, 'var(--stage-blue)', 40],
                 [52, '$' + money_words(state), 'statewide CPL projects and technology, and two Chancellor’s Office positions supporting colleges', 'var(--stage-navy)', 43.5]],
    }
    a = f['average']
    c['ex'] = dict(AVERAGE, max=int(round(a['max'])), cr=int(round(a['cr'])), nc=int(round(a['nc'])), pos=round(a['pos'], 1),
                   ticks=[[0, '$' + money_words(f['base']), 'base'], [100, '$' + money_words(f['cap']), 'cap']],
                   maxText='The average maximum allocation is %s dollars.' % money_words(a['max']),
                   splitText=' On average, %s dollars is credit and %s dollars noncredit.' % (money_words(a['cr']), money_words(a['nc'])))
    funded = f['priorities']
    # Under the outcomes lane the priorities carry the credit funding alone, and
    # the noncredit share counts its own outcomes (the scene before says which).
    nco = f.get('ncOutcomes') or [] if f.get('ncLane') == 'outcomes' else []
    credit = ' credit' if nco else ''
    if nco:
        named = [NC_COUNTS.get(o.get('measure') or '', (o.get('title') or '').lower()) for o in nco]
        joined_nc = ', '.join(named[:-1]) + ' and ' + named[-1] if len(named) > 1 else named[0]
        c['ncLine'] = '%s noncredit outcome%s count%s toward the noncredit share: %s.' % (
            NUM_WORDS.get(len(nco), str(len(nco))), 's' if len(nco) > 1 else '', '' if len(nco) > 1 else 's', joined_nc)
        # The outcomes lane's first minimum condition names the Noncredit CPL Lead (Sam struck the strike team,
        # 2026-10-25; the film carries it from v11, his go of 2026-10-26, S482). The narrated drafts never read
        # figures, so they keep the line their voices were laid out on.
        c['coordLine'] = COORD_LINE_NC
        c['coordWords'] = COORD_WORDS_NC
    rows, said = [], []
    for p in funded:
        key = p.get('measure') or ''
        rows.append([int(round(p['share'] * 100)), p['title'], BOXES.get(key, (p.get('metric') or '').rstrip('.') + '.'), int(round(p['funding']))])
        said.append('%s, %d percent, %s million dollars statewide, counts %s.' % (
            p['title'], int(round(p['share'] * 100)), millions(p['funding']), COUNTS.get(key, (p.get('metric') or '').lower().rstrip('.'))))
    # The reported cards are ONE box in the picture where the tab shows two
    # (S312's proposal, kept): the Chancellor's Office reports them together,
    # beside the statewide figure, in the film's own sentence.
    if f.get('reported'):
        names = [r['title'] for r in f['reported']]   # Sam's titles, verbatim
        joined = ' and '.join(names)
        follow = ' and '.join(p['title'] for p in funded)
        rows.append([None, joined,
                     ('Reported by the Chancellor’s Office in qualitative terms. The credit allocations follow %s.' if nco else
                      'Reported by the Chancellor’s Office in qualitative terms. The institutions’ allocations follow %s.') % follow,
                     int(round(state))])
        said.append('The Chancellor’s Office reports %s, in qualitative terms, beside %s million dollars statewide for CPL '
                    'projects and technology and two Chancellor’s Office positions; the institutions’%s allocations follow %s.' % (
                        ' together with the '.join(names), millions(state), credit, follow))
    c['prios'] = rows
    c['prioName'] = '%s priorities' % NUM_WORDS.get(len(funded), str(len(funded)))
    c['prioHead'] = c['prioName'] + ' carry the%s funding' % credit
    c['prioText'] = c['prioHead'] + '. ' + ' '.join(said)
    if typed.get('how') is not None and funded:
        c['how'] = {'rows': [[p['title'], int(round(p['funding'])), round(p['division'], 1), round(p['target'], 1)] for p in funded],
                    'rate': round(f['rate'], 2), 'factor': funded[0]['factor'], 'price': round(funded[0]['price'], 2), 'capped': f['capped']}
    if funded:
        tf, tu = funded[0]['avgTargetFtes'], funded[0]['avgTargetUsd']
        c['target'] = {'ftes': round(tf, 2), 'usd': round(tu, 2), 'ftesWords': '%.1f' % tf, 'usdWords': money_words(tu),
                       'halfFtesWords': '%.1f' % (tf / 2), 'halfUsdWords': money_words(tu / 2)}
    if typed.get('vet') and f.get('vet'):
        c['vet'] = {'met': f['vet']['met'], 'asOf': f['vet'].get('asOf'), 'text': vet_line(f['vet']['met'])}
    c['deadline'] = long_date(f['deadline'])
    c['timing'] = timing(month_words(f['deadline']))
    c['figures'] = {'config_md5': fig['config_md5'], 'read_at': fig['read_at'], 'scenario': scenario, 'published': scenario == fig.get('published')}
    return c

def flat(o, pre=''):
    out = {}
    for k, v in (o.items() if isinstance(o, dict) else enumerate(o)):
        key = '%s.%s' % (pre, k) if pre else str(k)
        if isinstance(v, (dict, list)):
            out.update(flat(v, key))
        else:
            out[key] = v
    return out

def figure_diffs(typed, live):
    """Which figures the model moved, against the typed (voiced) values."""
    keys = ['split.labs', 'ex.max', 'ex.cr', 'ex.nc', 'prios', 'prioHead', 'ncLine', 'how', 'target.ftesWords', 'target.usdWords', 'deadline', 'timing', 'vet.met']
    ft, fl = flat(typed), flat(live)
    diffs = []
    for k in sorted(set(ft) | set(fl)):
        if any(k == root or k.startswith(root + '.') for root in keys) and str(ft.get(k)) != str(fl.get(k)):
            diffs.append('%s: %s -> %s' % (k, ft.get(k), fl.get(k)))
    return diffs

FIG = load_figures()
LIVE = {}
if FIG:
    LIVE['s1'] = live_config(CONFIG['s1'], FIG, 'Scenario 1')
    LIVE['s2'] = live_config(CONFIG['s2'], FIG, FIG.get('published') or 'Scenario 2')
    # The narrated cut plays the published film's picture, its voice over it (Sam, Sheet 133
    # card 1, 2026-10-26; S495), in Sam's edited script (S443, 2026-10-21; S504). n1 keeps its voiced frames.
    LIVE['n2'] = live_config(CONFIG['n2'], FIG, FIG.get('published') or 'Scenario 2')

if '--check' in sys.argv:
    if not FIG:
        print('NO figures.json: the films show the typed figures of 2026-10-01. Write it: node scripts/funding_video_figures.js --config live.json --write')
        sys.exit(1)
    moved = 0
    print('figures.json: config %s, read %s, published %s' % (FIG['config_md5'], FIG['read_at'][:16].replace('T', ' '), FIG.get('published')))
    for v, scn in (('s1', 'Scenario 1'), ('s2', FIG.get('published') or 'Scenario 2'), ('n1', 'Scenario 1'), ('n2', FIG.get('published') or 'Scenario 2')):
        live = live_config(CONFIG[v], FIG, scn)
        if not live:
            print('%s: %s is not in figures.json' % (v, scn)); moved += 1; continue
        d = figure_diffs(CONFIG[v], live)
        voiced = v.startswith('n')
        if d:
            moved += 1
            print('%s (%s): %d figure%s differ from the %s values%s' % (v, scn, len(d), '' if len(d) == 1 else 's',
                  'voiced' if voiced else 'typed', ' -- the narration needs a new read' if voiced else ' -- rebuild and re-render'))
            for line in d[:12]:
                print('   ' + line)
        else:
            print('%s (%s): matches the model' % (v, scn))
    sys.exit(1 if moved else 0)

args = [a for a in sys.argv[1:] if not a.startswith('--')]
variant = args[0] if args else 's1'
cfg = CONFIG[variant]
if variant in LIVE and LIVE[variant] and '--typed' not in sys.argv:
    cfg = LIVE[variant]
    print('%s: figures from figures.json (config %s, %s)' % (variant, FIG['config_md5'], cfg['figures']['scenario']))
elif variant in ('s1', 's2'):
    print('%s: typed figures (no figures.json%s)' % (variant, ', --typed' if '--typed' in sys.argv else ''))
cfg = dict(cfg, music=MUSIC_CREDIT)
suffix = '' if variant == 's1' else '_' + variant
src = (HERE / 'funding_in_motion.src.html').read_text(encoding='utf8')

def uri(p):
    return 'data:image/png;base64,' + base64.b64encode(pathlib.Path(p).read_bytes()).decode()

page = (src.replace('__PAGETITLE__', cfg['pageTitle']).replace('__EYEBROW__', cfg['eyebrow'])
        .replace('__DEK__', cfg['dek']).replace('__EXPLAINER__', cfg['explainer']).replace('__PUBLICVIEW__', PUBLIC_VIEW).replace('__LINKLABEL__', cfg['linkLabel']).replace('__MP4__', cfg['mp4'])
        .replace('__CFG__', json.dumps(cfg, ensure_ascii=False))
        .replace('__LOGO__', uri(LOGO)).replace('__MAP__', uri(ASSETS / 'map_wordmark.png')).replace('__ARROW__', uri(ASSETS / 'map_arrow.png')))
(HERE / ('funding_in_motion%s.html' % suffix)).write_text(page, encoding='utf8')
if '--render' in sys.argv:
    F = '.fonts/'
    faces = [('Playfair Display', 'normal', 700, 'playfair-display', 'latin-700-normal'),
             ('Playfair Display', 'normal', 900, 'playfair-display', 'latin-900-normal'),
             ('Playfair Display', 'italic', 700, 'playfair-display', 'latin-700-italic'),
             ('Source Sans 3', 'normal', 400, 'source-sans-3', 'latin-400-normal'),
             ('Source Sans 3', 'normal', 600, 'source-sans-3', 'latin-600-normal'),
             ('Source Sans 3', 'italic', 600, 'source-sans-3', 'latin-600-italic'),
             ('Source Sans 3', 'normal', 700, 'source-sans-3', 'latin-700-normal')]
    css = ''.join("@font-face{font-family:'%s';font-style:%s;font-weight:%d;src:url(%s%s/files/%s-%s.woff2)}" % (f, s, w, F, pkg, pkg, file) for f, s, w, pkg, file in faces)
    css += ('body{background:#FBFAF6}.player{width:1920px!important;padding:0!important;margin:0}.wrap,.controls,.bigplay{display:none!important}'
            '.stage{margin:0;border:0;border-radius:0;box-shadow:none;width:1920px}'
            # the MP4 carries the captions as a subtitle track a viewer can switch off
            '.cc{display:none!important}')
    (HERE / ('render%s.html' % suffix)).write_text(page.replace('</style>', '</style><style>' + css + '</style>', 1), encoding='utf8')
    if cfg.get('narr'):
        def stamp(x):
            ms = int(round(x * 1000))
            return '%02d:%02d:%02d,%03d' % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)
        srt = ''.join('%d\n%s --> %s\n%s\n\n' % (i, stamp(c['start']), stamp(c['end']), c['text'])
                      for i, c in enumerate(cfg['narr']['cues'], 1))
        (HERE / ('.captions%s.srt' % suffix)).write_text(srt, encoding='utf8')
print('built', variant)
