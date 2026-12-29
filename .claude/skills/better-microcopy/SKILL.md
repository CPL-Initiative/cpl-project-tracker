---
name: better-microcopy
description: Write, implement, or review product UI text in desktop and mobile interfaces. Use for buttons, dialogs, forms, settings, commands, empty states, errors, permissions, and feedback. Exclude marketing and general prose.
---

# Better Microcopy

Help someone predict what happens next. A shorter version that changes the answer fails.

## Read the screen

Start with the user’s task, the surrounding controls, and the actual behavior. When code is available, check the handler, state changes, and existing strings. A screenshot alone cannot establish behavior. If a missing fact would change the decision, ask one focused question or flag the gap outside the UI. Never guess a policy, deadline, or guarantee.

## Write the controls first

Name the immediate action and its target. Replace a vague confirmation with the verb that distinguishes the choices. Separate requesting from joining, opening a picker from executing a command, and closing from declining. Follow the product’s terms, capitalization, shortcuts, and platform conventions.

Cover the body. Read the title, current values, and controls. What could someone still misunderstand? Restore only those facts. Cut instructions that narrate the controls, repeated questions, and generic reassurance. Omit a whole text slot when it adds nothing. Leave good copy unchanged.

## Keep the facts that change the decision

Use only the checks relevant to this screen.

- **Scope.** Name the affected object, account, or count. In a table distinguish selected rows, the page, all matches, and the workspace. If the action includes more than the selection, state the actual scope. For exports, keep the file format, unexpected fields, recipient, delivery method, and expiry.
- **Access.** Separate role, seat cost, and sign-in status. State who gains which rights, what stays restricted, and when sharing starts. Split rules by trigger when powers change. Combine time periods when the rule stays the same. Keep the qualifying noun when shortening would broaden access.
- **Commitment.** For cancellations, check when access ends, whether renewal stops, what is refunded, and what is still due. State each known outcome explicitly, with applicable dates and amounts. Distinguish removing, moving to trash, and permanent loss. Say who can recover what and until when. Keep surprises visible before commitment.
- **State.** Distinguish first use, no matches, loading, and failure. Offer the available next step. For errors, name what failed, what survived if known, and how to recover. Match feedback to pending, sent, or delivered. Keep a real undo window explicit. Never invent a retry, timer, or control.

## Return the work

For a build, edit in place. Preserve behavior, accessible names, required wording, confirmations, localization keys, placeholders, and plurals. Check long values, empty fields, and singular and plural counts.

For copy alone, return one version in screen order, in the requested format, without commentary or empty slots. For review, explain which text can go and what the retained words prevent someone from misunderstanding. Keep optional redesign separate.

Before returning, silently compare the result with the source facts. Check every actor, restriction, amount, time, and recovery path. Restore any missing consequence at the point of choice. Then remove duplicate statements of the same fact.

---

## COBI's own rules (added here, not part of the original)

Everything above this line is Riley Hennigh's better-microcopy, word for word:
<https://github.com/rileycx/better-microcopy>, commit `f9b2acd00367`, 0BSD (`LICENSE` beside this file).
Sam asked for it on 2026-12-29, for every change to a COBI page.

- **The standard is [`reference-ui-design-system`](../../../docs/kb-notes/reference-ui-design-system.md), "Microcopy".**
  A button is 1 to 3 words. A label or a column header is a noun. A method note sits behind a hover or in the
  sidebar.
- **Ruled words stay:** *Adopt*, *Request*, *Get credit*, *common subject* and *local subject*, and the ones in
  `CLAUDE.md` under Naming & terminology. A title never opens on How, What, Where, When, Why, Who or Which.
- **A spoken name may say more than the page shows.** When a button gets shorter, its `aria-label` starts with the
  words on it and adds the object: *Request*, spoken as *Request, CJ 4 at Chaffey College*.
- **Read the tests that pin the words before cutting them:** `grep -rlE "<the words>" tests`. Change the pin with
  the page, never the other way round.
- **Page text only.** Receipts, pull request bodies, lane files and commits are not page text.
