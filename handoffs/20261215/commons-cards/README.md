# COBIx handoff: Commons cards audit and bot unblock reports (Dec 15, 2026)

For Sky. Start with **FOR_SKY.md**, the one ordered spec. The other files are the evidence behind it.
Branch: `cobix/handoff-20261215-commons-cards`, cut from origin/main `dcfc7d193f`.

| Box path (COBIx's box; Sky cannot read it) | Copy in this folder | What it is |
|---|---|---|
| `/workspace/cobix/notes/20261215-commons-cards-audit.md` | `20261215-commons-cards-audit.md` | COBIx audit of all 10 Commons cards: code path behind "Nothing waits on you", per-card table, root-fix spec, ranked hidden blockers |
| `/workspace/commons-bots/courses/courses-mids-card-unblock-2026-12-15.md` | `courses-mids-card-unblock-2026-12-15.md` | Courses bot: Courses and M-IDs card, plus a follow-up section on the Courses data card |
| `/workspace/commons-bots/courses/evidence/courses_mids_card_2026-12-15/` (120 KB) | `courses-evidence/` | Scripts and outputs behind the Courses report. The scripts hold box paths, so edit those paths before re-running them |
| `/workspace/connect-notes/20261215-connect-stuck-lines.md` | `20261215-connect-stuck-lines.md` | Connect bot: Interconnectivity card, stale lines, 8 owner decisions |
| `/workspace/commons-bots/common-crs/cr-card-unblock-2026-12-15.md` | `cr-card-unblock-2026-12-15.md` | Common CRs bot: Credit Recommendations card, live pair-match measure, 9 owner decisions |
| `/workspace/commons-bots/common-crs/ask-sky-cr-inventory.md` | `ask-sky-cr-inventory.md` | Common CRs bot: draft ask for the `cr_inventory` table, with a Dec 15 addendum. The draft's "wait for Sam" line is replaced by the Dec 1 "load with a flag" rule (see the addendum) |
| `/workspace/credentials-audit/12_card_cleanup.md` | `12_card_cleanup.md` | Credentials bot: Credentials card measures, the #4232 nightly sync failure, 4 owner decisions |
| `/workspace/commons-bots/exhibits/card-unblock-2026-12-15.md` | `card-unblock-2026-12-15.md` | Exhibits bot: Exhibit titles card. Covers the 16 no-subject credentials, the stale hunt rows, the unloaded CIP/TOP v4 (1,699 rows), measured lines, and 4 owner decisions |
| `/workspace/commons-bots/exhibits/card-unblock-2026-12-15-rulings-entries.json` | `card-unblock-2026-12-15-rulings-entries.json` | Exhibits bot: draft `job_ruling` entries for `kb/reference/rulings_waiting.json` (Dec 13 to 15), for the card's "Acted on" line |
| (written by COBIx for this handoff) | `count-labels-audit.md` | Count labels audit: "Active" program and course counts, the four buckets, replacement labels, metric before and after, shared definition and CI test. Spec in FOR_SKY.md (f) |
| Subjects bot reply (sent to COBIx in chat; no report file found on the box) | none | Its findings are in `20261215-commons-cards-audit.md` (Subjects row, section 1, ranked list) and in FOR_SKY.md (c) and (e) |

Wording in these reports may quote people's names. Public page wording must stay neutral: no names in internal notes or attributions, and "the MAP team" in place of a person's name.
