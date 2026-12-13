# Classes

One class per `.txt` file, one command per line. The bot lists them in file-name order, so a number
in front (`02-first-induction.txt`) sets the order. `#` starts a comment.

Check every class without logging in: `npm run check:classes` (repo root). It reports mistakes with
line numbers, and fails when `classbot/CLASSES.md` is out of date (`npm run classes:page` rewrites
it) or the help and the bot's commands disagree.

## About the class

| Line | Meaning |
|---|---|
| `title <text>` | The class's name (defaults to the file name). |
| `about <text>` | One line, shown in `/bot classes`. |
| `level <Level>` | The skill level it teaches: Novice, Apprentice, Practiced, Skilled, Expert or Master. Required. |
| `points <n>` | What it is worth, when more than its level's default (Novice 1, Apprentice 2, Practiced 3, Skilled 5). |

## The lines

Each line is played, then the bot leaves time to read it (about 150 words a minute, 3 to 20
seconds) before the next. A pose or an item gets 3 seconds.

| Line | Meaning |
|---|---|
| `teacher say <text>` | The teacher says it in the room. |
| `teacher emote <text>` | The teacher emotes it. |
| `subject say <text>` | The subject bot says it. |
| `subject emote <text>` | The subject bot emotes it. |
| `subject pose <Pose> [Pose]` | The subject takes a BC pose, e.g. `subject pose Kneel`. `subject pose reset` stands her up again. |
| `subject item <Group> <Item>` | The subject puts an item on herself, e.g. `subject item ItemArms LeatherCuffs`. |
| `subject remove <Group>` | She takes it off again. |
| `explain <text>` | An out-of-character note from the teacher, in brackets. Use it for what the room cannot see ("she only kneels because her Movement permission is on and she is deep enough"). |
| `wait <seconds>` | A longer gap. |
| `pause [text]` | Waits for the person who started the class to say `/bot next` (at most 2 minutes). |

Write `{subject}` for the subject bot's name, `{teacher}` for the teacher's and `{student}` for the
person who started the class. Never a player's name: this repo is public.

At the end of every class the subject bot goes back to her default outfit: dressed, any bondage off
(whoever put it on, locks included), standing. The default is saved the first time she walks in; an
admin changes it with `/bot outfit save` (keep what she wears now) and puts it back with
`/bot outfit reset`. She is also put back in it each time she walks in between classes.

## Writing a class

- **The subject bot has no ECHS.** Everything she does is acted from the script. The class shows
  what ECHS would do; it proves nothing. Make her reactions match what ECHS really does (check the
  wiki and the wording in `src/voice.ts`).
- **Other players' ECHS hears the teacher.** Lines are spoken aloud in the room. ECHS only acts on
  its own hypnotist, but a player whose triggers anyone may fire would feel a trigger word said in
  a class. Use made-up trigger words that nobody is likely to have planted.
- **No `<` or `>`.** BC reads chat as HTML and swallows them with the words between.
- **The teacher speaks as "I".** It is the one talking, in the room: "I will play the hypnotist",
  not "{teacher} plays the hypnotist". The subject bot is named with `{subject}`.
- **Mix roleplay with the commands** (DW 2026-12-12). From class 2 on, put a few `teacher say` /
  `teacher emote` lines of plain roleplay around the commands, as a real scene would: praise, a
  touch, setting the mood. Roleplay lines do not start with `{subject}`, so ECHS ignores them; a
  command line can carry a little roleplay too ("{subject}, kneel for me, slowly").
- **Explicit is fine, and usually better** (DW 2026-12-12, again 2026-12-13). BC is an explicit game,
  and classes that stay tame are boring. Wherever it fits the lesson, make the roleplay suggestive or
  explicit, and use any ECHS feature, sexual ones included. Being in the room is the players' choice.
- **Keep lines short.** One idea a line reads better than a paragraph, and the pace follows length.
