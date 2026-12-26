# Commands

> 🛡️ **EMERGENCY EXIT:** Type `/echs safeword` at any time to break trances and drop all effects.

---

Most features are **spoken**, not typed — see [What to Say](What-to-Say). These slash commands are the utility exceptions for managing sessions, inspecting client states, and handling emergency exits.

* `/echs` on its own prints a short in-game command menu, starting with how to begin: `/echs induce <name>`.
* **Used to typing `/hypno`?** That's the old name, and it still works exactly like `/echs`.
* `/echs help` opens the built-in guide.
* `/echs commands` lists every registered command.
* **Rather not type them?** The **Commands** tab of **[the ECHS popup](The-ECHS-Popup)** lists them all and types the one you click.

**Every command starts with `/echs`.** Capitals don't matter: `/echs Safeword` works too.

---

## Starting a Hypnosis — for the Hypnotist

| Command | What It Does |
|---|---|
| **`/echs induce <name>`** | **Attempts an induction on that player** — exactly the same as clicking *Attempt Hypnosis* on their profile's spiral panel. The name can be their name, nickname, the start of either (*"/echs induce Mis"*), or their member number. |
| `/echs induce` | With only one other person in the room, attempts them. Otherwise it lists who is here, with member numbers. |
| **`/echs group`** | **Tries to hypnotize everyone in the room at once** (since v1.52.0). Each person answers on their own screen; a miss uses up none of their tries and there is no retry. You get one private summary. See [Everyone at once](How-Inductions-Work#9-everyone-at-once-group-hypnosis). |
| `/echs group name <word>` | Names your group (since v1.53.0): from then on only that word reaches them, not *"everyone"*. `/echs group name` with nothing after it takes the name away. |
| `/echs group add <name>` · `/echs group remove <name>` | Adds someone already under you to the group, or takes someone out (they stay under you). |
| `/echs group disband` | Dismisses the group. Nobody wakes. |
| `/echs group list` | Who is in your group, and its name. |
| **`/echs retry`** | Tries again on the last person you attempted, by command or with the button — for your second attempt after a miss. |

You are told the attempt went out; what happens next is the other player's choice, made privately on their own client. Nobody's client tells you their odds: `/echs chance` (under Diagnostics) is about your own.

| Command | What It Does |
|---|---|
| **`/echs planted <name>`** | **Lists the triggers you planted in that player:** the word or what it waits for, how it stands, and what it does. If they are in the room they are asked and answer with what is still there; if not, you see your own notes, marked *last known*. You never see anyone else's triggers. |
| `/echs planted` | The same for everyone you have notes on. |

The **Planted triggers** button on their profile's spiral panel shows the same list. It only shows them: to say, release or forget one, use the Triggers tab in the [ECHS popup](The-ECHS-Popup).

---

## Session — Usable From Any State

| Command | What It Does | When You Would Use It |
|---|---|---|
| `/echs agree` | Accept an attempt — cooperative, improves their induction roll. | Answering an induction prompt without clicking, e.g. while in the wardrobe. |
| `/echs ignore` | Neither help nor resist. | Passive response. Letting the prompt time out in silence counts as this. |
| `/echs trust <name>` | Give a hypnotist your trust: their next induction within 5 minutes skips the prompt and goes ahead as Agree, with your trust in them counting as at least 65 for that one induction. Saying *"I trust you, <name>"* in the room does the same, after a box asks if you mean it. | Letting someone you know take you under without the prompt. |
| `/echs fight` | Resist — significantly lowers their roll, and it lands shallower. Typed while under, you push back at once and fight going deeper for the rest of the trance; a deepening that misses may bring you back up (or awake). At most one push a minute. | Actively struggling against the induction without clicking. |
| `/echs wake` | Wake yourself, if the trance is shallow enough. | Attempting to shake off a light trance. A deep trance will refuse and inform you. |
| `/echs stay` | About every half hour (every hour under an Extreme lock) you are checked on: still OK? This stays under for another stretch, the same as **Stay under** on the box. | Answering from the wardrobe or another screen where the box doesn't show. No answer within a minute wakes you. |
| `/echs gentle` | The check-in's **Wake gently**: you drift up slowly over a few minutes, still in trance until you surface. Your hypnotist may try to draw you back down with a deepening line, but it is harder than usual. `/echs wake` or the safeword stops the drift at once. | When you want to come up softly rather than all at once. |
| **`/echs safeword`** | **Hard stop. Clears the active trance and every lingering effect. Always works, unless you turned it off.** | Any time, under any condition, from any state. |
| `/echs safewordoff` | Turns your safeword off, after two warnings (since v1.27.0). Only your BC owner or a full keyholder can turn it back on. See [Consent and Safety](Consent-and-Safety#turning-your-safeword-off). | Only if you truly want no way out but the ones listed there. |
| `/echs effects` | Lists everything currently affecting you, and what would survive a reconnect. | Checking *"Why can't I do that?"* or diagnosing persistent states. |
| `/echs session` | Displays your active session state and which permissions are granted. | Checking *"Why didn't that suggestion land?"* |
| `/echs drugs` | Shows how relaxed or stimulated a crafted drink or cigarette has left you, and whether it is counting. | Checking *"Did that drink do anything?"* See [Drinks and Cigarettes](Drinks-and-Cigarettes). |

**`effects` and `session` answer different questions:**
* `session` tells you what phase you are in and what permissions you have granted to the hypnotist.
* `effects` tells you what restrictions and states are actually active *on* your character right now. After reconnecting or reloading, `effects` is the command to check.

**`/echs safeword` is the baseline safety floor.** No feature, trigger, depth level, or lock can disable or override it. The one exception is your own choice: `/echs safewordoff`, or your owner or a full keyholder with your agreement (since v1.27.0). Because Bondage Club parses client slash commands before speech-restriction hooks ever see them, **the safeword works 100% of the time, even while your character is completely silenced.**

---

## Diagnostics — Inspect Without Changing Anything

| Command | What It Does | When You Would Use It |
|---|---|---|
| `/echs match <phrase>` | Reports what that phrase would trigger, or why it failed. | Quickly diagnosing whether phrasing was invalid or a permission/depth gate blocked it. Reports the name gate separately. |
| `/echs chance [name]` | Shows the odds if **that person tries to hypnotize you**, for each answer you could give. Refused during your own Extreme lock. | Deciding how to answer them, or seeing what your trust in them does. |
| `/echs gates` | Lists every depth gate, its threshold, and whether you are deep enough right now. Refused during your Extreme lock. | Checking *"How deep do I need to be for this to work?"* |
| `/echs triggers` | Lists the triggers planted in you: who planted each, what sets it off and what it does, and flags any holding you now. Your *My triggers list* setting can show less: only who and how strong, or only how many. | Telling your triggers apart. |
| `/echs triggers <number>` | Shows that one trigger in full: what it does, its options, and what a compulsion is waiting for. | Choosing to see what a trigger does. (The trigger word shows only if you ticked *Show trigger words*). |
| `/echs carry [drop]` | Shows suggestions configured to survive the trance, or drops them immediately. Dropping is refused during your Extreme lock. | Reviewing or clearing lingering suggestions before waking. |
| `/echs skill` | Displays your own hypnotist skill rating and how the client calculates it. Refused during your Extreme lock. | Reviewing your induction experience and progression. |
| `/echs icons` | Says why the spiral over ECHS players is or isn't showing on your screen: whether it is being drawn, your two icon settings, and who in the room it has heard from. | The spiral doesn't appear over someone you know runs ECHS. It names BCT's "icons only on hover" setting if that is the reason. |
| `/echs storage` | Reports where settings loaded from and what each data source holds. | Troubleshooting settings persistence or storage migration issues. |
| `/echs debug [on|off]` | Switches the add-on's routine browser-console lines on or off, for this browser only. Off by default; always on in the Hypno Testing room. With nothing after it, it flips the setting. | When you've been asked for console output with a bug report. The lines are filed under the console's *Verbose* (Chrome) or *Debug* (Firefox) level. |
| `/echs kneel` · `/echs stand` | Directly poses your character, bypassing matching, permissions, and sessions. `stand` resets the legs only, the same as the spoken command. Refused during your Extreme lock. | Verifying that BC's native posture API is responding correctly. |

---

## Data Management

| Command | What It Does |
|---|---|
| `/echs export` | Exports your saved settings as an encoded text blob to copy and backup. |
| `/echs import <blob>` | Restores your settings from a previously exported text blob. Refused while a session is on you, or while a lock on your settings or your keys holds. |
| `/echs reset` | Wipes all settings and progression back to defaults (requests confirmation, and clears any active trance first). |
| `/echs triggerdecay [rate]` | Views or adjusts how quickly planted trigger words fade over time *(separate from trust decay)*. |
| `/echs forgettrigger <number>` | Deletes a planted trigger by its number from `/echs triggers`. **Refuses if that trigger is actively holding you.** |
| `/echs forgettrigger all` | Warns you first; `/echs forgettrigger all confirm` then deletes every trigger, including any you cannot see. **Refuses while a trigger is holding you or a session is running.** The Planted tab's **Forget All** does the same. |
| `/echs access` | Lists who you have set to **Blocked** or **Toy** (since v1.17.0). |
| `/echs access <name\|number> blocked\|normal\|toy` | **Blocked**: they can never hypnotize you, command you, plant in you or set off anything planted in you; blocking them while they have you under wakes you and forgets what they planted. **Normal**: your usual settings. **Toy**: toy mode for them even when yours is off. A member number works for someone not in the room. See [Blocking someone](Consent-and-Safety#blocking-someone-or-giving-one-person-toy-access). |
| `/echs keyholder` | Lists who holds your keys (can change your settings for you) and the last changes they made. |
| `/echs keyholder add <name\|number> [minimal\|moderate\|full]` | Gives them your keys at a level: **minimal** (only switch things off, the default), **moderate** (also shape your trance) or **full** (everything, including your Triggers tab choices and Depth tab). Typed again with another level, it changes theirs. See [Keyholders](Consent-and-Safety#keyholders-someone-who-can-change-your-settings-for-you). |
| `/echs keyholder remove <name\|number>` | Takes their keys back. |
| `/echs keyholder owner <off\|minimal\|moderate\|full>` | Whether your BC owner holds your keys, and at what level. |
| `/echs keyholder request <name> [minimal\|moderate\|full]` | Asks someone here for their keys. They get a popup to accept or decline; no answer in 30 seconds is a no. One ask per person every 3 minutes. They need ECHS v1.16.1 or newer. |
| `/echs forgettrust <name\|number>` | Permanently deletes a saved player trust record from your history. The **Forget** button on the Stats tab does the same. Refused while your settings are locked. |

---

## Testing Commands

There is a dedicated **Testing** suite — containing state forcing, simulated trigger aging, and automated test hooks — that is active **only** while inside a chat room named *Hypno testing*. 

Outside of that specific room, testing commands do not appear in `/echs help`, cannot be listed, and will refuse execution if typed.

Being put under for testing by someone else asks you first, in a box (since v1.95.1): **Allow** lets them do it again until you leave the room or reload; **No** turns them down. Your safeword still works.
