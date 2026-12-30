"""The bullets of the pull request's text, one list a college; every figure in them is asserted against the round file and the records."""
import importlib.util, json, re
W = '/tmp/claude-0/s/191517059510/scratchpad/missing23/'
REPO = '/tmp/claude-0/s/191517059510/scratchpad/elumen2/'
D = json.load(open(REPO + 'kb/reference/programs/catalog_check_round_s880w_2026-12-30.json'))
P = {r['cn']: r for r in D['programs']}
rec = lambda s, cn: json.load(open(REPO + 'kb/program_requirements_college/%s/records/%s.json' % (s, cn)))
inv = lambda s, cn: rec(s, cn)['score']['invented']['codes']
cov = lambda s, cn: (rec(s, cn)['score']['coverage']['placed'], rec(s, cn)['score']['coverage']['listed'])
assert cov('las_positas', '30354') == (3, 11) and cov('las_positas', '30408') == (5, 13) and cov('lemoore', '33017') == (7, 10) and cov('los_medanos', '45253')[0] == 149
_at = importlib.util.spec_from_file_location('award_range', W + 'work/award_range.py'); AR = importlib.util.module_from_spec(_at); _at.loader.exec_module(AR)
earlier = [r for r in AR.outside()[0] if r[2] != 'hand_filed_20261230_missing_21']      # the earlier hand-filed certificates whose printed total misses their award's range
assert len(earlier) == 26 and not [r for r in earlier if 'total_outside_award' in r[3]] and all(r[4] == 'unequal' for r in earlier if 'units_dont_add_up' in r[3])
h = rec('las_positas', '30354')['hand_filed']
assert (h['confidence'], h['flags']) == (60, ['total_outside_award', 'list_incomplete']) and [c['code'] for c in rec('las_positas', '30354')['record']['blocks'][0]['courses']] == [c['code'] for c in rec('las_positas', '39074')['record']['blocks'][0]['courses']]
assert '201 program entries' in P['45080']['evidence'] and '77 programs' in P['15291']['evidence'] and '191 programs' in P['17943']['evidence'] and '183 degrees' in P['17943']['evidence']
B = {
    'las_positas': [
        "**Las Positas prints 3 of its 7.** Its catalog lists 201 program entries under 81 subjects. *Biology: Allied Health* (30408) and *Occupational Safety and Health* (30354) each have an entry of their own, and *Cal-GETC* (45027) prints on the page of its University Transfer department.",
        "**Occupational Safety and Health (30354) prints 9 units, so its record is at 60.** The state's award and the catalog's own chart make it a certificate of 16 to fewer than 30 units, and the state lists 11 courses for it. The entry asks for 3 of them. The smaller certificate, *Occupational Safety* (39074), asks for the same three courses and 9 units, so this entry may be printing that one's list a second time. The record holds what the entry prints. It loads, and the page shows it with a low bar and says that it was filed by hand at 60 of 100. In the record and the batch it carries `total_outside_award`, a new flag: 26 earlier hand-filed certificates print a total outside their award's range, and no flag on them says so.",
        "**The catalog's chart of degrees and certificates still names three programs that have no entry:** *Automotive Chassis* (09219), *Vocational ESL: Retail* (42163) and *Career Exploration and Preparation* (43734). No page prints what they ask for, so they count as not in the catalog, at 85. "
        "The closest call is *Vocational ESL: Retail*: the two courses the state lists for it, NESL 201 and 202, each print as \"a noncredit, short-term certificate of completion\" in itself."],
    'lemoore': [
        "**Lemoore prints 1 of its 7.** Its list names 77 programs. *Studio Arts* (33017) prints as the transfer degree, with 7 of the 10 courses the state lists.",
        "**Three print under another state number, and each of those numbers holds its own record:** *Psychology* (15291) as the transfer degree 33656, *Business: Business Management* (20342) as the A.S. degree 15270, and *LVN to Nursing Program* (40164) as *LVN to ADN*, 17832, which prints all 9 of its courses.",
        "**Two noncredit certificates the state approved in September 2025 and March 2026 are not in the catalog:** *Agriculture Systems Basics* (45614) and *Hydraulic and Pneumatic Systems Technician 1* (46271). The catalog prints a page for each of their seven courses, and none names a certificate."],
    'los_angeles_valley': [
        "**Los Angeles Valley prints all 7,** each under its own title and award with the state's own number beside it. The records of the three ESL certificates and of *Workplace Success* count hours, since the catalog prints no units for noncredit courses.",
        "**Registered Nurse (02969) prints none of the 12 courses the state lists.** The state lists NRSCE 101 to 112, all inactive. The catalog prints NRSCE 001 to 012, and the record holds those, at 85.",
        "**Workplace Success (24247) prints no learning outcomes,** so it has a row in `kb/program_outcomes_leads.json` for the 2027-28 catalog."],
    'los_medanos': [
        "**Los Medanos prints 2 of its 7.** The Cal-GETC certificate (45253) has a page of its own. The noncredit certificate *Basic Vocabulary and Reading* (36387) has none: the catalog's table names it, and the pages of its two courses name it and say what it asks for. It prints no outcomes of its own, so it has a row for the next catalog too.",
        "**Three listings of the older general education patterns are retired for Cal-GETC** (32882, 32883 and 45141). Two noncredit certificates in mathematics (36669 and 38697) are gone from the catalog with their courses."],
    'merced': [
        "**Merced prints 1 of its 7,** the Cal-GETC certificate (45026). Its two lists name 191 programs and 183 degrees and certificates. The two older general education certificates (17878 and 17879) are retired for it.",
        "**Agriculture Systems - Agriculture Foundation (44160)** prints as a noncredit certificate alone, under its own number, 44165, which holds a record.",
        "**UCTP: Physics (40858) keeps its named gap and its committed file.** The college's gap file already says that the catalog does not print it, and the census counts it there, so it takes no letter here. Its file holds an engineering page that places none of its courses. It was never loaded, and the gap file explains why it stays. The tracked row that names it (`hunt-programs-filed-not-live-error-records`) now says so."],
    'porterville': [
        "**Porterville prints all 7,** with every course the state lists for them. The college's robots.txt keeps the page reader from its PDFs, so these were read from the copies of the catalog and its two addenda that Sam filed by hand on October 17, 2026 (`kb/hand_filed_catalogs/porterville.json`). A tracked row (`hunt-programs-porterville-catalog-pdfs-robots-s880`) asks whether a newer addendum is out.",
        "**Four of them are read from the addendum of September 10, 2026,** which prints them again, revised: *Computer Science & Software Engineering* (45470), *Philosophy* (32284), *Social Science* (37239) and *Entrepreneurship* (44014). The addendum of September 22 changes none of the seven.",
        "**The three ESL certificates (36021, 36022 and 36023)** print 90 hours for each course and no total, so they carry `units_dont_add_up` at 80."],
}
assert inv('lemoore', '33017') == ['ART16A', 'ART16B'] and len(inv('los_angeles_valley', '02969')) == 12 and inv('los_angeles_valley', '40989') == ['COUNSEL20', 'ESL4A', 'ESL4B', 'ESL6A', 'ESL6B'] and len(inv('los_medanos', '45253')) == 12
assert [x for x in inv('los_medanos', '45253') if not x.startswith(('POLS', 'PSYC'))] == ['SOCIO12', 'SPAN51', 'STATC1000']
B['mended'] = [
    "**Two older records at Las Positas are mended in place.** *Occupational Safety* (39074) and *AAG Automotive Technician* (45735) each cited the catalog entry of a program with nearly the same title: the same courses and units, and other learning outcomes. Each now holds its own entry, with its own outcome, at 90. "
    "The outcomes they leave stand in the record of the program they belong to. They are the batch `kb/program_requirements_college/reread_20261230_own_entry.json`, and one line brings both live:"]
B['all'] = [
    "**Every course a score counts as added is one the catalog prints.** The words test reads each one again from the printed lines. Four records carry `course_added`: 33017 prints ART 016A and 016B where the state lists ARTH C1100 and C1200; 02969 prints the renumbered nursing courses; "
    "40989 prints COUNSEL 020 and the courses ESL 004A, 004B, 006A and 006B, which its state list lacks; and 45253 prints nine courses under the letters POLS and PSYC, which the state writes POLSC and PSYCH, with SOCIO 012, SPAN 051 and STAT C1000. The state lists no course for the three other Cal-GETC certificates, and the flag `no_state_course_list` says so.",
    "**A finding, not built here: the letters POLS and PSYC at Los Medanos.** The catalog now writes political science and psychology that way, and `kb/program_requirements_reconcile.json` holds one alias for the college, CNT for COMSC. Nine records there, 45253 among them, place fewer of their courses than they print for that reason. An alias for each, as CNT has, is the likely answer. It was not tried.",
    "**Addenda.** Las Positas's Fall 2026 addendum (last updated November 17, 2026), Los Angeles Valley's (December 2026, in force from Spring 2027) and Porterville's two were read. Only Porterville's of September 10 changes any of the 42: the four named above.",
    "**The 21 programs with no record stay Active,** with a low bar and their flag. None had a held file.",
    "**Do the catalogs print outcomes for programs whose record holds none?** Lemoore's, Los Angeles Valley's and Porterville's do: *Mathematics* (30832) at Lemoore, *Liberal Studies: Multiple Subject Teacher Prep* (18168) and *Respiratory Therapy* (21899) at Los Angeles Valley, and *History* (31127) and *Public Safety* (35388) at Porterville. "
    "Las Positas's (12882 and 37520), Los Medanos's (43225) and Lemoore's *Retail Business Management* (20343) do not. Merced's are answered already in the leads file. Nothing is built for this here.",
    "**Two tracked rows close here,** because their programs are live since December 30: Hartnell's 31590 (load 52735204515) and MiraCosta's 15183 and 22006 (load 52735364741).",
    "**Las Positas prints its own credit for prior learning standing beside many of its courses.** Nothing is built for this here either."]
json.dump(B, open(W + 'work/pr_bullets.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in B.items()})
