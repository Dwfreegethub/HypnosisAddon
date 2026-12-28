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

Both fixed in v1.96.5 (DW 2026-12-21: "Fix the bugs and merge the PR").

1. **Wrong word in a refusal (minor).** A word trigger given "this trigger holds while you are undressed" is refused, but
   the hypnotist is told "holding while worn is for compulsions", which says worn for an undressed hold. Also the
   clothing-compulsion suite had been failing on this message since its wording changed (it expected "item, clothing or
   pose compulsion"), so the suite was red before this review. Found by: clothing-compulsion.
2. **"You cannot touch others" is missing from her own list of what holds her.** She is told "Something settles
   between your hands and everyone else in the room" and it works, but `/echs effects` answers "Nothing is holding you
   right now." Cause (read, not fixed): held.ts's self-touch readout is on only for `all` or `groups`, never for
   `others` (src/held.ts, the "self-touch blocked" line; selftouch.ts keeps it as `blockOthers`). Same gap in
   heldNow(), which the popup's "On them now" uses as its catch-all for holds put on some other way than a line said
   (v1.96.2); a said line still shows, via appliedSuggestions, so the popup chip appears in the normal case (live 60).
   Found by: live 59.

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

## Step 2: escape tests in the real game (playbot/live.mjs 49-54)

Each one: only the permission the hold needs (newSubject turns everything else off, Trance Defaults included), the
hold put on the normal way, then Missy tries the normal ways out in the real game, then it ends and she must be free.

- **49 timed kneel**, Cannot Move off and on: plain "kneel" doesn't lock her; "kneel for 1 minute" holds against her
  kneel button and her own pose change, room not told she stood; her hands stay free; "stand" and the minute both let
  go. With Cannot Move on, the trance holds her whole body throughout (button and arms do nothing), until the safeword.
- **50 "you cannot move"** with Cannot Move off: button, pose change, her own spoken release all refused; Helper's
  release and the safeword free her.
- **51 silence**, said and as the Trance Default: plain line held; emote and whole-OOC line go out (by design); words
  smuggled behind "(ooc)" held; her own release does nothing; Helper's release lifts it.
- **52 wardrobe** with "you cannot change your clothes": her button refused, her own release does nothing, Helper's
  release and the safeword open it.
- **53 "never say no"**: NO!, No., nO way, no-one held; I know, nothing, notice me, an emote with "no" go out; her own
  release does nothing.
- **54 "you cannot come"**: no orgasm at full arousal; her own release does nothing; Helper's release lets her.

All 6 pass. First run failed 4 of them, all test faults: feel() waits for words the Helper's own line already holds
("you cannot speak" has "speak"), so she tried to escape before the hold landed. The escape tests now use order().
Worth knowing for older tests: feel() with a word from the spoken line proves nothing.

DW rule (2026-12-21): being posed is not being locked. Only "can't move" or a timed pose locks; a timed pose,
said or as a timed trigger step, holds the position and leaves her hands free.

## Step 3: the rest of the holds (live 55-60), and two more traps in old tests

- **55 follow me:** Leave blocked while Helper is here, pressing it anyway keeps her in, her own release does
  nothing; "you are free to go" and the safeword free her.
- **56 you cannot see:** a wardrobe trip and another add-on wiping her Emoticon item both leave her blind; her own
  release does nothing; Helper's release and the safeword give her sight back.
- **57 only hear what is said to you:** lines without her name hidden; her name in small letters or mid-line heard;
  her own release does nothing; Helper's release and the safeword bring everyone back.
- **58 you cannot feel my touch**, against a REAL caress from Helper: her meter stays at 0; her own release does
  nothing; Helper's release lets it climb again.
- **59 her own release, for every other hold** (touch others, anonymous, clothing illusion, words slip past you,
  not told about clothes, ignore my touches, stay), each read from /echs effects: all hold against her own release,
  all end on Helper's release and on the safeword. Touch others fails at the first step: bug 2.
- **60 the popup's "On them now", left open:** holds appear as they are said, the trance has its own chip, a chip
  click types the release into Helper's box, sending it frees her and the chip goes, and her safeword empties the
  row with nobody touching the popup. All pass.

All pass except bug 2 in 59.

Two traps found while writing these, both checked across the older live tests:
1. feel() waiting for a word from the spoken line (above): no older test does it.
2. A "Missy sees it" check by bare words matches her network log, which holds a line before ECHS hides it, so a
   hidden line would still "pass". 57 now checks her screen ("Helper: ..."). The older Missy-side waits all look for
   ECHS's own replies, never Helper's words, so none of them can pass this way.

Permissions: ECHS ships every permission off (only Trance Defaults and display toggles are on), so a suite can't
lean on one it didn't turn on itself. The live tests start every subject from newSubject() with only the listed
permissions and every Trance Default off.
