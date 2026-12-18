// stories-sync-now — start the Stories sync now, after a save in the stories manager.
//
// Sam, in session (2026-12-15): "I updated the mini story for Corey but it did not make it to the rotating stories on
// the public funding page. make sure that's all wired up so when a change is made on the cpl story manager, it's shown
// on the pages that use it." The public story pages read their own copy of cpl_stories, which
// .github/workflows/stories-sync.yml carries over on an hourly schedule (Sam, 2026-12-14: "yes, schedule the stories
// sync hourly"), and GitHub fires that schedule late or not at all. The manager (cpl_stories.js) posts here a minute
// after the last save, or when its panel closes, and this function dispatches that workflow on main. The hourly
// schedule stays as the backstop. The worked pattern is library-publish-now (the Library's Publish now).
//
// It READS NO TABLE AND WRITES NOTHING in the database. Its one action is the dispatch. It takes nothing from the
// caller: the workflow file, the ref and the input (mode=on) are fixed below, and the request body is never read. The
// sync publishes only what its own rules allow (scripts/stories_sync.py: a story already on the pages takes its saved
// words unless Hidden or consent Declined or Withdrawn; a new story needs Published), so a dispatch moves when the
// pages update, never what goes up.
//
// Auth: the two ways the manager's own writes use. The team phrase (x-team-pass, checked by rpc/team_pass_ok, as
// alt-text-draft does) or a reviewer's session (Authorization: Bearer <user JWT>, rpc/is_allowed_reviewer, as
// library-publish-now does). Anything else gets 401 and no dispatch; the public anon key alone never starts one.
//
// The GitHub key: STORIES_DISPATCH_TOKEN if set, else LIBRARY_DISPATCH_TOKEN, else WORKPLAN_DISPATCH_TOKEN (each a
// fine-grained token limited to CPL-Initiative/cpl-project-tracker with Actions read and write). LIBRARY_DISPATCH_TOKEN
// joined the chain in S838 (2026-12-18): every press from Dec 15 to Dec 18 answered 503 while library-publish-now,
// which reads it, dispatched with 200 (edge logs). The browser never holds a GitHub token. Without any of them the
// function answers 503 "not_configured".
//
// Rate: GitHub's own run list is the clock, so the function keeps no state of its own. A stories-sync.yml run on main
// already queued, pending or waiting reads the table when it starts, so no second dispatch is made (the answer says
// already). A run in progress may have read the table before this save, so it does not count: the dispatch queues one
// more behind it. Beyond that, at most one dispatch every two minutes across callers: a dispatched run younger than
// two minutes answers 429 "too_soon" with the seconds left.
//
// The shared queue: stories-sync.yml runs in concurrency group stories-sync, which no other workflow names
// (tests/stories_sync_now.test.js holds that). A run this function queues can only replace another stories-sync run
// waiting in that group, which the waiting check above already reuses, so the daily-dashboard group's busy_behind
// check (../_shared/group_queue.mjs) does not apply here, and this function imports nothing.
//
// Deploy: cpl-chat-deploy.yml with function=stories-sync-now, from main (verify_jwt off; the caller check above
// authenticates).

const REPO = "CPL-Initiative/cpl-project-tracker";
// The one workflow this function may dispatch, the one ref and the one input. tests/stories_sync_now.test.js holds all
// three.
const WORKFLOW = "stories-sync.yml";
const REF = "main";
const MODE = "on";
const WAITING = ["queued", "pending", "waiting"];
const HOLD_MS = 2 * 60 * 1000;
const ORIGINS = ["https://cpl-initiative.github.io", "http://localhost", "http://127.0.0.1"];

function cors(origin: string | null): Record<string, string> {
  const ok = origin && ORIGINS.some((o) => origin === o || origin.startsWith(o + ":"));
  return {
    "Access-Control-Allow-Origin": ok && origin ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-team-pass",
    "Vary": "Origin",
  };
}

function reply(origin: string | null, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json" },
  });
}

// Ask PostgREST, as the caller would, whether the caller holds the team phrase or is a reviewer on the list.
async function callerMayEdit(req: Request): Promise<string | null> {
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anon) return null;
  async function rpc(name: string, headers: Record<string, string>): Promise<boolean> {
    try {
      const r = await fetch(url + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: { apikey: anon || "", "Content-Type": "application/json", ...headers },
        body: "{}",
      });
      return r.ok && (await r.json()) === true;
    } catch (_e) {
      return false;
    }
  }
  const pass = (req.headers.get("x-team-pass") || "").trim();
  if (pass && pass.length <= 200 && await rpc("team_pass_ok", { Authorization: "Bearer " + anon, "x-team-pass": pass })) {
    return "team";
  }
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || "");
  const bearer = m ? m[1] : "";
  if (bearer && bearer !== anon && bearer.split(".").length === 3
    && await rpc("is_allowed_reviewer", { Authorization: "Bearer " + bearer })) {
    return "reviewer";
  }
  return null;
}

async function gh(path: string, token: string, init: any = {}): Promise<Response> {
  return await fetch("https://api.github.com/repos/" + REPO + path, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "cpl-stories-sync-now",
      ...(init.headers || {}),
    },
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply(origin, 405, { ok: false, reason: "post_only" });

  const who = await callerMayEdit(req);
  if (!who) return reply(origin, 401, { ok: false, reason: "not_allowed" });

  const token = Deno.env.get("STORIES_DISPATCH_TOKEN") || Deno.env.get("LIBRARY_DISPATCH_TOKEN") ||
    Deno.env.get("WORKPLAN_DISPATCH_TOKEN");
  if (!token) return reply(origin, 503, { ok: false, reason: "not_configured" });

  // A sync already waiting reads the table when it starts, so it carries this save too. A queue the function cannot
  // read is not dispatched into.
  for (const status of WAITING) {
    const r = await gh("/actions/workflows/" + WORKFLOW + "/runs?branch=" + REF + "&per_page=1&status=" + status, token);
    if (r.status === 401 || r.status === 403) return reply(origin, 503, { ok: false, reason: "token_refused" });
    if (!r.ok) return reply(origin, 502, { ok: false, reason: "queue_unread", status: r.status });
    const j = await r.json();
    const run = j.workflow_runs && j.workflow_runs[0];
    if ((j.total_count || 0) > 0 || run) {
      return reply(origin, 200, { ok: true, queued: true, already: true, run_url: run ? run.html_url || null : null, by: who });
    }
  }

  // At most one dispatch every two minutes, whoever saved.
  const last = await gh("/actions/workflows/" + WORKFLOW + "/runs?branch=" + REF + "&per_page=1&event=workflow_dispatch", token);
  if (last.ok) {
    const j = await last.json();
    const run = j.workflow_runs && j.workflow_runs[0];
    const age = run && run.created_at ? Date.now() - Date.parse(run.created_at) : Infinity;
    if (age < HOLD_MS) {
      return reply(origin, 429, { ok: false, reason: "too_soon", retry_after_s: Math.ceil((HOLD_MS - age) / 1000), run_url: run.html_url || null, by: who });
    }
  }

  const d = await gh("/actions/workflows/" + WORKFLOW + "/dispatches", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref: REF, inputs: { mode: MODE } }),
  });
  if (d.status === 204) return reply(origin, 200, { ok: true, queued: true, already: false, by: who });
  return reply(origin, 502, { ok: false, reason: "dispatch_failed", status: d.status });
});
