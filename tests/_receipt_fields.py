"""The fields a pile receipt pins, stated once (S753, COBIx's procedure note relayed by Sam, 2026-11-29).

The pile tests compare the college load's image of a record with a receipt's before- or after-image. They compare
only RECEIPT_CHECK_FIELDS, the fields every committed receipt holds (measured over the 120 receipts under kb/receipts/
that carry images, 2026-11-29). A field the load writes that is in neither list fails ONE test,
tests/no_hard_gates_guard_test.py, which names it and says the fix: regenerate the receipts with it, or state it here.

PENDING_LOAD_FIELDS are written by the load and not yet in the receipts: the confidence bar and its flags (S752).
COBIx's second note: once the bar settles, regenerate the receipts once with them, move them into
RECEIPT_CHECK_FIELDS, and empty this list, so the tests guard the bar too.
"""

RECEIPT_CHECK_FIELDS = ("arithmetic", "confidence", "confidence_notes", "coverage", "gaps", "invented", "listed",
                        "placed")
PENDING_LOAD_FIELDS = ("confidence_bar", "flags")
# A hand-over's own block (S819, S880). The load posts it with the program outcomes a batch added to a record that held
# none; no pile wrote either, and C.before_plo_handover() takes both off a row before a receipt is compared with it: only
# what the round's own receipt says it added. A test that pins a record file reads it through the same reader, before_round()
# in kb/_program_outcomes_add.py.
# A record a later read filed (S880, kb/_program_records_read_again.py) carries hand_filed: its batch and its reader's
# confidence. No pile wrote it either. Glendale's 12502 is the first among the colleges the guard loads.
HANDOVER_LOAD_FIELDS = ("plo_handover", "hand_filed")


def receipt_view(checks):
    """A row's checks as a receipt pins them: RECEIPT_CHECK_FIELDS only."""
    return {k: v for k, v in (checks or {}).items() if k in RECEIPT_CHECK_FIELDS}
