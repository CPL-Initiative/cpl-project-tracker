# Adds Sam's front page ask of 8:00 AM PT, Dec 30, and program outcomes round 6 to the closing checkpoint's two scripts.
# Run once. New blanks in cp21_args.json: front (what shipped), front_plan (the plan's new section), plo6.
import json


def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)


def once(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80])
    return s.replace(a, b)


p = 'cp21_handoff.py'
s = rd(p)
s = once(s, "Four asks Sam sent at 7:04 and 7:06 AM PT kept it open until they were done.",
         "Four asks Sam sent at 7:04 and 7:06 AM PT, and the front page changes of 8:00, kept it open until they were done.")
a = "- **Sam's four asks of 7:04 and 7:06 AM PT:** {A['asks']}\n"
s = once(s, a, "- **COBI's front page (Sam, 8:00 AM PT):** {A['front']}\n- **Program outcomes, round 6:** {A['plo6']}\n" + a)
wr(p, s)

p = 'cp21.py'
s = rd(p)
row = '''| 2026-12-30 | "can you add a toggle to show all the college names on the mountain range--should be small font and perhaps gray or feint white so as not to overcomplicate the view. can you also give me a way to adjust what I want to highlight on the view, thinking of taking skyview off until it's fully ready and adding CPL Fact Sheet and Credential Catalog. would like to have cpl pathways take the window skyview has now. maybe on the Admin tab would be the best place to control those features? [...] could you also have a toggle to show the mountains as simple bar chart with each college lined up by alpha district/college and the three metrics (students, applied, transcribed) all represented in the same 3 colors used on the mountain ranges--so the transition in view is smooth and familiar. You could even keep the hover over actions (white outline, detailed data) the same." | Typed in session, S880, about 8:00 AM PT, on the live front page | The range shows every college's name on request, and turns into bars by district and college in the same three colors, with the same outline and details. The wall leads with CPL Pathways and adds the Credential Catalog and the CPL Fact Sheet; SkyView leaves the wall until it is ready, and stays in the menu and in search. A card on the Admin tab sets the wall for everyone. `r-front-page-names-bars-and-highlights-sam-2026-12-30` | |
'''
a = '''s = s[:k] + """| 2026-12-30 | "on slos and plos,'''
s = once(s, a, '''s = s[:k] + """''' + row + '''| 2026-12-30 | "on slos and plos,''')
a = "# 3. the lessons and the note\n"
s = once(s, a, "# 2b. the front page's plan\np = 'docs/plans/cobi_front_end_live_build.md'; s = rd(p).rstrip('\\n')\n"
            "wr(p, s + '\\n\\n## After the switch: names, bars and the wall (Sam, December 30, 8:00 AM PT)\\n\\n' + A['front_plan'] + '\\n')\n\n" + a)
wr(p, s)

p = 'cp21_args.json'
d = json.load(open(p))
for k in ('front', 'front_plan', 'plo6'):
    d.setdefault(k, '@@' + k)
json.dump(d, open(p, 'w'), indent=1, ensure_ascii=False)
print('done', [k for k, v in d.items() if str(v).startswith('@@')])
