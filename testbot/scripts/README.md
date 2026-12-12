# Test scripts

One test per `.txt` file, one command per line. The bot lists them in file-name order, so a
number in front (`03-depth-deep.txt`) sets the order. `#` starts a comment. Write `{name}` where
the subject's name goes; the bot fills in her first name (no player names in this public repo). `{bot}` is the bot's own name, for commands like `/echs chance {bot}`.

Check a script without logging in: `npm run check:scripts` (from the repo root). It reads every
script, reports mistakes with line numbers, and runs every `say` line through ECHS's real speech
parser to flag a line that no longer does anything.

## About the test

| Line | Meaning |
|---|---|
| `title <text>` | The test's name (defaults to the file name). |
| `about <text>` | One line, shown in `list`. |
| `needs 1.42.0` | The ECHS version it needs. On an older build the bot asks before running. |
| `setup <text>` | Told to her before the first step (what to tick, what to wear). |

## Writing a test: house rules

Each rule comes from a live run that went wrong. `npm run check:scripts` (repo root) enforces the
ones marked ✓ and names the rule when a script breaks it. Run it before every live run.

- ✓ **Setup: one short instruction per `setup` line** (140 characters at most). The bot numbers them
  under "Before we start, N things:", so do not write that heading yourself.
- ✓ **No `<` or `>` in anything she reads.** BC reads chat as HTML and swallows them with the words
  between. Write "run and a number", not "run <number>".
- ✓ **No `pause` as the first line.** The bot already waits for `next` after the setup.
- ✓ **Depth settings are hers.** A refusal check names what was refused ("planting a trigger",
  "illusion-block"), never a depth ("needs deep", "60"). A test that checks a refusal has a setup step
  saying "Reset to defaults" (Depth tab), with keeping her own depths as a separate step. Reset does
  not change "Earned only" / "Arousal ok": say that as its own step where it matters.
- ✓ **No question during an induction window.** Toy mode lands 10 seconds in; ask after
  `expect phase Hypnotized`.
- ✓ **A planted trigger outlives the test.** End with a `note` saying to remove it, by its word.
  Each test plants its own word: two tests planting the same one collide.
- ✓ **Effect checks need `needs 1.42.1` or newer.** BC never shows ECHS's effects to other players;
  ECHS tells the bot from 1.42.1.
- **Leave her free at the end.** If the test freezes her with a trigger or anything outside the
  trance, release it before the end (`I release you from <word>`, then `expect not effect Freeze`).
  check:scripts' effect checks catch a test whose own release does not work.
- **A test that has her change a setting mid-trance names every lock that could stop her**: "Lock
  settings while a session is on you" (Permissions tab), a safeword turned off (General tab), the
  Extreme lock, a keyholder's lock. Live, the hard-floor test failed on the first one.
- **A line that acts only on something the offline check cannot have** (her own chat window, for
  Forgetting) gets `# not checked offline: why` on the line straight above it. It is still run
  there, just not judged. Checks after an `induce` are not judged offline either: it fakes the
  landing with a forced trance, so the real induction (the roll, fractionation) never happens.
- **Write `{name}` and `{bot}`, never a player's name.** This repo is public.
- **Toy mode and auto-answers change inductions.** Say in the setup what they change, and ask at the
  end which path it took, rather than assuming the box or the roll.
- **Answers that ECHS sends to the hypnotist** are checked with `expect refused` / `expect hidden`;
  check:scripts runs them against ECHS's real wording, so copy the words from there, not from memory.

## Doing things

| Line | Meaning |
|---|---|
| `say <text>` | The bot says it in the room. This is the line under test. |
| `whisper <text>` | The bot whispers it to her. |
| `emote <text>` | The bot emotes it. |
| `trance [depth] [earned]` | Forces her under (testing room only), then checks she is under. Default 80. |
| `induce` | Starts a real induction: she gets the box. |
| `wake` | Wakes her, then checks she is awake. |
| `hidden <type> [json]` | Sends a raw ECHS message, e.g. `hidden session-continue`. |
| `wait <seconds>` | Waits. |

## Checking

Every test shows its title and `setup` lines, then waits for `next` before it sends anything, so
there is time to set things up. No need for a `pause` as the first line.

Every `expect` looks only at what happened since the last line that did something, and waits up
to 20 seconds for it (`within <seconds>` at the end changes that). `expect not ...` watches for 6
seconds instead and fails if it ever appears (`settle <seconds>` changes the 6). ECHS waits 2 to 5
seconds before acting on a spoken command, so a shorter settle would pass before it had acted.

`npm run check:scripts` (repo root) runs every script against ECHS's real code with no login: each
`say` must get a reaction, and each `expect effect`, `expect refused` and `expect hidden` must match
what ECHS really does, at its default depths. Checks after a `pause` are not judged there, since the
subject changed something by hand.

| Line | Passes when |
|---|---|
| `expect phase <Phase>` | Her ECHS reports that phase: `Idle`, `AttemptMade`, `InductionInProgress`, `AttemptFailed`, `CooldownRequired`, `Hypnotized`. |
| `expect pose <Pose>` | She is in that BC pose, e.g. `Kneel`. |
| `expect item <Group> [Asset]` | She wears something in that group (and that asset, if named). |
| `expect effect <Effect>` | ECHS's effects on her include it, e.g. `Freeze`, `BlockWardrobe`. The bot asks her ECHS (1.42.1+), since BC never shows these to others. With `not`, it waits the settle time first, then checks the effect is gone. |
| `expect said <text>` | She said, emoted or did something containing the text (case does not matter). |
| `expect whisper <text>` | She whispered the bot something containing it. |
| `expect hidden <type> [text]` | An ECHS message of that type came from her, containing the text if given. E.g. `expect hidden trigger-status saved`. |
| `expect refused [text]` | Her ECHS refused something (with that text in the refusal, if given). |

## Asking her

A question straight after a line waits the settle time (6 seconds) first, plus 5 seconds for each
line before it in a row (ECHS works through them one at a time), so what it asks about has
happened: ECHS waits 2 to 5 seconds before acting on what it hears.

| Line | Meaning |
|---|---|
| `ask <question>` | She answers by whisper. Put `(yes/no)` in the question and a "no" counts as a failed check; otherwise the answer is only recorded. |
| `note <text>` | A private line to her; no waiting. |
| `pause [text]` | Waits until she whispers `next`. |
| `allow wake` | The next time she comes out of trance is expected (otherwise the bot stops the test, as for the safeword). Lines the bot says containing "wake" or "awake" allow it by themselves. |

## When a check fails

The bot tells her privately "Line N FAILED: expected X, saw Y" and waits:
`next` carries on, `retry` goes back to the last line that did something and runs it again,
`stop` ends the test. If she safewords, or comes out of trance when the script did not wake her,
the test stops at once and nothing more is sent.

Each run writes a report to `testbot/reports/` (not committed), and `session.log` keeps the full
transcript.
