#!/usr/bin/env python3
"""The 235 ready misfile moves: the apply (S862). The plan is kb/_misfile_ready_dryrun.py; the machinery is
kb/_misfile_remint_apply.py, pointed here at this plan, date and stamp.

THE GO. Sam, in session 2026-12-22: "Approved. Execute all 235 rows in the `ready` group ... using Rule 7's re-mint
playbook. Hold the remaining 130 rows ... until Sam rules on them."

    python3 kb/_misfile_ready_apply.py                          # the plan -> kb/misfile_remint_out/2026-12-22/apply/
    python3 kb/_misfile_ready_apply.py --apply --fresh-read <live.json>
    python3 kb/_misfile_ready_apply.py --rekey-skyview          # after the apply, SkyView's point ids
    python3 kb/_misfile_ready_apply.py --rollback               # the five files back from apply/rollback.json
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _misfile_ready_dryrun as ready  # noqa: E402
import _misfile_remint_apply as m  # noqa: E402

ready.load = ready.dry.load
m.dry = ready
m.DATE, m.SESSION, m.SCOPE, m.STAMP = "2026-12-22", "S862", "misfile-ready", "_misfile_ready_from"
m.GO = ("Sam, in session 2026-12-22 (S862): 'Execute all 235 rows in the `ready` group'; every member course read first, "
        "kb/remint_dryrun/s862_member_check.json")
m.MIGRATION_STEM = "2026-12-22_s862_misfile_ready_discipline"

if __name__ == "__main__":
    sys.exit(m.main())
