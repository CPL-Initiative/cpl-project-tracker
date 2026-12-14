// The text Sierra reads from a Library page, and the most she reads whole (Sam, 2026-11-05:
// "build fixes 1-3"; fix 1 keeps a card's draft inside her budget). Mirrors cpl-chat's
// libraryPageText (chatbox/supabase/functions/cpl-chat/index.ts) without its cap, so a draft's
// length is measured, not cut; tests/library_revise_draft.test.js holds the two to the same
// answer on a real page. A page longer than SIERRA_MAX loses its middle in her reading.
export const SIERRA_MAX = 34000;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", middot: "·", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…" };

// Text with its character references read back (&#x27; to ', &amp; to &): the one decoder readingText and the
// contents list (contents.mjs) share, so a heading's words are escaped once, never twice.
// A reference past U+10FFFF reads as nothing: String.fromCodePoint throws on it, and one bad reference in a model's
// answer must not become an uncaught 500 (COBIx on #4747).
const codePoint = (n) => (n >= 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : "");
export function decodeText(s) {
  return String(s ?? "")
    .replace(/&#(\d+);/g, (_m, n) => codePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => codePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

export function readingText(html) {
  const body = String(html || "")
    .replace(/<!-- cpl-public-header:start[\s\S]*?<!-- cpl-public-header:end -->/g, " ")
    .replace(/<header\b[^>]*\bclass="cplh"[\s\S]*?<\/header>/gi, " ")
    .replace(/<!-- cpl-library-check:[\s\S]*?<!-- \/cpl-library-check -->/g, " ")
    .replace(/<(head|script|style|svg|nav|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|td|th)>/gi, "$& \n")
    .replace(/<[^>]+>/g, " ");
  return decodeText(body).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}
