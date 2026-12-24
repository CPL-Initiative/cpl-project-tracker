---
title: "Public/private repo split — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, repo-split]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Public/private repo split

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** keep the public views (Sierra, the Fact Sheet, the Library, the public funding pages)
in a public repository, and move COBI and the methodology to a private one, so the approach is harder to clone.

**Kept elsewhere:** the size of the tree and the history rewrite are the [repo size lane](repo-size.md)'s. **The authority on scope**
is [`public_private_repo_split_scope`](../../public_private_repo_split_scope.md), measured 2026-08-19. **History, closed:** this lane
as it stood before the sweep, in [`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- 🔨 **Scoped in August, not started.** On 2026-12-24 the tracker and `cpl-knowledge-base` were both public.
- ✅ **A private repository already holds part of the work:** `cpl-program-records`, beside this one in the same organization.
- ✅ **Pages serves only what `.github/pages_allowlist.txt` publishes.** Each file is under a publish line or a withhold line, so the
  list of what the public site needs, which the August scope had to measure by hand, is now kept by a test.
- ⚠️ **The public side has grown since the scope.** The Library alone has 23 pages at public addresses, and more pages are built by
  scheduled jobs. Measure again before starting.
- ⏳ **The plan is in motion.** Sam asked the business office for GitHub's Team plan on 2026-12-11, for faster test runs. The split
  needs the same plan: on the free one, Pages does not publish from a private repository.

## Decided

- **The concern is copies of the approach, not privacy** (Sam, 2026-08-19): *"I just don't want to sow confusion in the field by having
  other players emerge and offer alternatives."* The published college staff emails are public data and are fine.
- **Move COBI, not the public pages.** A page's address contains the repository's name, so what moves gets a new address. Moving COBI
  changes about ten team bookmarks; moving the public pages would break links colleges already have.
- **`LICENSE` already says All Rights Reserved.** Public never meant permission to copy.

## What we learned

- **A private repository does not make its site private.** Pages stays public on every plan but Enterprise Cloud.
- **Cloudflare needs no change.** It checks which site a request came from, never which page.
- **A scan of tags cannot see what a page fetches as it runs.** The Fact Sheet looked self-contained and reads two files from the root
  ([note](../../kb-notes/methodology-a-tag-scan-cannot-see-a-fetch.md)).
- **Secrecy is the weakest protection.** A full copy still cannot write to MAP, and has none of the college relationships.

## Next

1. **Two answers are Sam's, and nothing starts without them.**
   - Should `cpl-knowledge-base` stay CC BY 4.0? That license lets anyone reuse the methodology, commercially too. It matters more
     than the split.
   - Does the split still go ahead once the Team plan is in place?
2. **Then measure the public side again** from `.github/pages_allowlist.txt` and what each page fetches.
3. **Then the scope's phases,** with these choices the session's to make at the time: a scheduled push from the private repository to
   the public one first, public pages reading Supabase directly later; a name for the private repository; and whether the public pages
   keep the Alpha notice.
