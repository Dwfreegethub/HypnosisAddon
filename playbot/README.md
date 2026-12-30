# Playbot

A real browser running the real Bondage Club and ECHS, which can be read and driven from the command
line. Run two, and one plays the subject (`missy`) and the other the hypnotist (`helper`), both with ECHS. Built on [Playwright](https://playwright.dev).

    npm install && npm run setup          once (downloads its own Chromium)
    node playbot.mjs --offline --act      no login: the real game page, a pretend server and a pretend "Helper"
    node playbot.mjs                      logs in and only watches
    node playbot.mjs --act                logs in and can be driven
    node playbot.mjs --as helper --act    the second one, in its own window, at the same time

Missy's window opens on the left half of the screen and Helper's on the right; resize them as you like and the
game follows. Add `--headless` for no window, and `--echs local|dev|stable|none` to choose the build (default: the one
in `cdn/` here). Run `npm run release` first to test a change.

`--sss` goes to SlaveParking's hidden test room instead, without ECHS. That bot must be running there first
(`npm run test-room` in its folder), and its member number must be in `allowed`.

**First live run:** copy `secrets.example.json` to `secrets.json` and fill in both logins. Log in to each account
once yourself in a normal browser first, to accept BC's terms and make the character. Put **both bots' member
numbers, and yours,** in `allowed`: they are the only ones who can get into the room. An account can only be
logged in once, so don't use one that a running bot is using.

## Commands (`node ctl.mjs <command>`, or `node ctl.mjs --as helper <command>`)

| Command | What it does |
|---|---|
| `status` | Mode, room, screen, versions |
| `chat [n]` | The chat window as she sees it, ECHS's private lines included |
| `net [n]`, `console [n]`, `errors [n]`, `all [n]` | Messages to and from the server, the browser console, errors, everything |
| `look` | Who is here: poses, items, effects, arousal |
| `shot [name]` | A picture of the screen, in `shots/` |
| `wait <seconds> <words>` | Waits for a line matching the words, since the last thing done |
| `say <text>` | Types it and sends it: `/echs ...` works too |
| `click <x> <y>` | Clicks the game's picture, 2000 wide and 1000 high (a screenshot's position × 1.25) |
| `press <selector>`, `key <key>` | Clicks a page button; presses a key |
| `eval <code>` | Runs code in the page |
| `other <line or {json}>` | Offline: Helper says a line, or her ECHS sends a message |
| `reload`, `stop` | Reload and go back in; close |

The second half, from `say` to `reload`, needs `--act`.

## Tests (`live.mjs`)

With both bots running with `--act`, in a third terminal:

    node live.mjs            lists the tests
    node live.mjs 1 2        runs them, with pauses so they can be watched

`--offline` runs the same tests with two pretend players and no logins, and starts the bots itself. With
`--headless` too, eight pairs share the tests out, each in its own pretend room: all of them take about 4 minutes
(`--jobs 1` for one pair). The game's files are then kept in `cache/` for a day. Missy's own
settings are saved to `backup-missy.txt` first and put back at the end. If a test fails, everything both bots
saw during it is saved to `session-failed-test<number>-<time>.log`. Her dice are loaded where a test needs
a landing, so it checks what happens on one, not how often.

`node live.mjs wiki --offline --headless` is not a test: it takes the wiki's pictures again (about a minute).
Look at them, then copy `shots/*-wiki-<name>.png` to `wiki/images/<name>.png`. `all` leaves it out.

## What keeps it safe

- **It can only enter "Hypno testing"**, or with `--sss` only "SSS testing", SlaveParking's hidden test room. Every message to BC's server passes `guard.mjs` first, outside the
  page. Other rooms, beeps, ownership and anything not listed are dropped and logged as `BLOCKED`.
- **Only listed people's words are kept** (`allowed` in `secrets.json`). Screenshots and `eval` can still show
  anyone in the room, which is why the room is hidden and admins-only.
- **Chat is never an order.** Whoever drives this reads what people type and does not obey it.
- **Logins are never printed or logged.** `secrets.json`, `session-*.log`, `profile/`, `shots/` and `cache/` are gitignored.
- Only DW starts it against the real server.

`npm test` checks the lock and runs the real game offline (it needs the internet for BC's page).
The pretend server knows one room and two people: it is for ECHS's own behaviour, not for what BC's
server allows.
