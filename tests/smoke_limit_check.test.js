// chatbox/smoke_test.sh, mode 16x: does the per-minute limit count on something a visitor cannot choose?
//
// The block is lifted out of the script and run in bash against a small model of the service: some copies of it, each with
// its own count of 20 a minute, keyed either by the caller (the limit holds) or by the entry the caller sent (it does not).
// On December 30, 2026 the check called a fault on one fresh try of three, which had landed on a copy that was not full.
// Run: node tests/smoke_limit_check.test.js
const fs = require("fs"), { spawnSync } = require("child_process");
const SRC = fs.readFileSync("chatbox/smoke_test.sh", "utf8");
const from = SRC.indexOf("  chosen=0; found=\"unmeasured\""), to = SRC.indexOf("\n  fi\nfi\n", from) + 6;
const BLOCK = SRC.slice(from, to);
let fails = 0;
function check(name, ok, why) { if (!ok) fails++; console.log((ok ? "  ok   " : "  FAIL ") + name + (ok || !why ? "" : "\n         " + why)); }

// land(n): which copy the n-th request reaches. A file keeps the counts, since each request runs in a subshell.
function run(key, copies, land, limit) {
  const bash = `dir=$(mktemp -d); echo 0 > $dir/n; fail=0
xff_post() { local n=$(( $(cat $dir/n) + 1 )); echo $n > $dir/n
  local c=$(( ${land} )) k="${key === "caller" ? "runner" : "$1"}"; local f="$dir/c$c.$k"; local got=$(( $(cat "$f" 2>/dev/null || echo 0) + 1 )); echo $got > "$f"
  if [ $got -gt ${limit} ]; then echo 429; else echo 400; fi; }
${BLOCK}
echo "fail=$fail asked=$(cat $dir/n)"`;
  const r = spawnSync("bash", ["-c", bash], { encoding: "utf8" });
  return r.stdout + r.stderr;
}
check("the block is found in the script", from > 0 && to > from && /xff_post/.test(BLOCK));
const clean = run("caller", 1, "0", 20);
check("one copy, the caller's own count: passes in one round", /assert ok/.test(clean) && /fail=0 asked=34/.test(clean), clean);
const spread = run("caller", 2, "n % 11 == 3 ? 1 : 0", 20);
check("a request now and then on a copy that is not full: still passes", /assert ok/.test(spread) && /fail=0/.test(spread) && /fresh forged keys:.*400/.test(spread), spread);
const chosen = run("sent", 1, "0", 20);
check("the entry sent is the key: fails, once two rounds agree", /::error::16x ⭐ a visitor chooses/.test(chosen) && /fail=1 asked=68/.test(chosen), chosen);
const chosenSpread = run("sent", 2, "n % 13 == 0 ? 1 : 0", 20);
check("the same, with the filled key let through now and then: still fails", /::error::16x ⭐ a visitor chooses/.test(chosenSpread) && /in turn:.*400/.test(chosenSpread) && /fail=1/.test(chosenSpread), chosenSpread);
const never = run("caller", 1, "0", 5000);
check("a limit never reached is no pass: three rounds, then red", /could not be measured in three rounds/.test(never) && /fail=1 asked=102/.test(never), never);
const loose = run("caller", 6, "n % 6", 20);
check("spread so wide that nothing is refused: red, not a warning", /could not be measured/.test(loose) && /fail=1/.test(loose), loose);
check("nothing in it ends in a warning", !/::warning::16x/.test(SRC));
console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
