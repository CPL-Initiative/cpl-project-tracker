// Which public page a revision starts from (#4456; Sam hit it on Dec 9, 2026 with the ELL healthcare piece).
//
// A record's slug and its Pages folder can differ: the ELL record's slug is
// ell-healthcare-pathways-cpl-starting-points-mw9tepdk, and its page lives at library/ell-healthcare-pathways-cpl-starting-points/.
// The record's url names the folder the page actually lives in, so it wins when it is a Library Pages address; the slug
// is the fallback for a record whose url is something else (a claude.ai original, or none yet).
//
// Pure, so tests/library_make_draft.test.js runs it. library.js mirrors pagesFolder() for the card's Make the draft
// (canDraftHere, boxDraftsHere), and scripts/library_publish.py mirrors it as folder(); the test holds all three to
// the same cases.

export const PAGES = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// The folder a Library Pages address names, or "" when the address is not one. Accepted forms: the absolute address
// under PAGES, "/library/<folder>/..." and "library/<folder>/...". The folder must have a slug's shape.
export function pagesFolder(url) {
  const u = String(url == null ? "" : url).trim();
  let rest = null;
  if (u.indexOf(PAGES) === 0) rest = u.slice(PAGES.length);
  else {
    const m = /^\/?library\/(.*)$/.exec(u);
    if (m) rest = m[1];
  }
  if (rest == null) return "";
  const folder = rest.split(/[/?#]/)[0];
  return SLUG.test(folder) ? folder : "";
}

// The folder a record's public copy lives in: its url's when that is a Library Pages address, else its slug when the
// slug has a slug's shape, else "".
export function pageFolderFor(r) {
  const fromUrl = pagesFolder(r && r.url);
  if (fromUrl) return fromUrl;
  const slug = String((r && r.slug) || "");
  return SLUG.test(slug) ? slug : "";
}

// The address of a record's public copy, or "" when it has none to read.
export function pageUrlFor(r) {
  const f = pageFolderFor(r);
  return f ? PAGES + f + "/" : "";
}
