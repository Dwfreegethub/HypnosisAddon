# Job 19: test review under DW's two rules (2026-12-21)

DW: "Go through all the tests with the new rules in mind. No assuming settings and assume that people are going to try
and break things or at least do the unexpected." Then: "Don't do any code fixes for now. Just log bugs found."

Rules (CLAUDE.md "Two rules for every test"): 1. try to escape / do the unexpected; 2. never assume Trance Defaults
(assume all off).

Only test files change in this job. Bugs found go in the log below, nothing in src/ is fixed.

## Step 1: Trance Defaults off in the harness

test/harness-entry.ts now starts every suite with can't move, can't speak and screen fade OFF (ECHS ships them on).
A suite that fails because of that was leaning on a default: the test gets the setting turned on explicitly (and, where
it matters, a run with it off), or it found a real bug, logged below.

## Bugs found

1. **Wrong word in a refusal (minor).** A word trigger given "this trigger holds while you are undressed" is refused, but
   the hypnotist is told "holding while worn is for compulsions", which says worn for an undressed hold. Also the
   clothing-compulsion suite had been failing on this message since its wording changed (it expected "item, clothing or
   pose compulsion"), so the suite was red before this review. Found by: clothing-compulsion.

## Suites changed

Step 1 (Trance Defaults off): 8 suites failed. 7 were leaning on a default, 1 was already failing.

- **activity:** the "our freeze doesn't stop a command" check wrote Freeze onto her item by hand, which ECHS doesn't
  count as its own; it passed only because Cannot Move had frozen her. Now freezes her two real ways (said "you cannot
  move"; the Cannot Move default, on for that check only). Both pass.
- **undress-command:** the same hand-written freeze; now "you cannot move". Passes.
- **departure:** "the wake / safeword lets go" checked a freeze that, with defaults off, was never there. Cannot Move on
  for that section only.
- **feel-real:** "a Freeze the trance needs by then stays" now runs with Cannot Move on, plus the reverse with it off
  (the shackles' freeze goes). Both pass.
- **wizard, trance-spiral, settings-load:** these check what ECHS ships with (templates reset to it; the grey fade by
  default; an empty save), so they call restoreShippedDefaults() (new in the harness) and run with the shipped values.
- **clothing-compulsion:** see bug 1; the check now asks for what matters (refused, and says it is for compulsions).
