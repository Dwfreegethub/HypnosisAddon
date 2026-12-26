# Triggers and Lasting Effects

> 🛡️ **EMERGENCY EXIT:** Type `/echs safeword` at any time to purge active triggers, lingering suggestions, and waking compulsions.

---

There are three ways for a suggestion to outlast an active session:

* **Planted Trigger:** Sleeps dormant in your client until someone speaks the trigger word.
* **Compulsion:** A trigger with no word. It waits for something to happen instead: a set time after you wake, someone coming into the room, or someone speaking.
* **Carry-Forward Suggestion:** A suggestion that remains active on your character after you wake up.

By default, all three need a **Deep (60)** trance, and [someone you let use them](Depth-and-Trust#lasting-effects-who-may-use-them) (*Lasting effects are for*, on your Triggers tab: owner, lovers and friends unless you change it). Depth thresholds can be customized in your Depth tab. See [Depth and Trust](Depth-and-Trust).

---

## 1. Planting a Trigger

Triggers are installed while the subject is deep in trance:

1. *"Missy, your trigger word is sleepy time"* (opens buffer, begins recording)
2. *"Missy, you cannot move"* (recorded to buffer, **not** executed immediately)
3. *"Missy, you cannot speak"* (recorded to buffer)
4. *"Missy, remember trigger"* (saves and arms the trigger)

### Buffer Safeguards
* **Actions are recorded, not performed:** When building a trigger that contains a freeze, the action is buffered without executing. This avoids freezing the subject mid-setup or forcing the hypnotist to undo states during installation.
* **Capacity:** Up to **8 actions** can be stored in a single trigger phrase.
* **Canceling:** Saying *"Missy, forget the trigger"* drops the recording buffer without saving.
* **An action on the same line:** after a pause — a comma, a dash, *"and"* or *"then"* — the rest of the start line is recorded too: *"Missy, when you hear ember glow, touch your breasts three times"* plants *"ember glow"* with the touch. Without a pause, the whole phrase is the word, as before.
* **Several actions on one line** *(since v1.83.1)*: *"Missy, kneel and blush"* or *"kneel, then blush"* records both. Before, a line kept only its first action. *"Missy, kneel and this trigger works once"* keeps the kneel and the option. Words in double quotes are never cut (*"you will say \"salt and pepper\" and kneel"*), and wording like *"on your hands and knees"* stays one action.
* **Renaming on the fly:** Saying a new *"Missy, your trigger word is [new phrase]"* while still recording renames the buffer while preserving the actions already queued.
* **Subject Privacy:** Feedback during setup is delivered to the hypnotist. The subject never sees their trigger word by default: not when it is planted, not when someone says it, and not in the trigger list (see [Your Trigger Words Stay Hidden](#4-your-trigger-words-stay-hidden)). If **Awareness → Trigger setup** is enabled, the subject's client also hides the entire planting dialogue from chat.
* **Phrase Length:** A trigger phrase must be **at least 5 characters** long to avoid triggering accidentally during regular room conversation.

### Shaping the Trigger While Planting

Between naming the trigger and saying *"remember trigger"*, the hypnotist can shape how it behaves. Each line is confirmed privately to the hypnotist.

| Say | What It Does |
|---|---|
| *"Missy, this trigger works only once"* | The trigger is used up the first time it fires. |
| *"Missy, it works every time"* | The trigger keeps working until it fades (the default for an ordinary trigger). |
| *"Missy, it lasts 2 hours"* · *"it fades in three days"* | Gives the trigger a hard time limit. It ends at that time, or when it fades, whichever comes first. |
| *"Missy, it lasts forever"* | Removes a time limit given earlier. Fading still applies. |
| *"Missy, anyone can use it"* · *"your owner can use it too"* · *"your lovers can use it"* · *"your friends can use it"* · *"only I can use it"* | Asks for who may fire it. The subject's own setting is the ceiling (see [Trigger Scope](#6-trigger-scope-who-can-fire-your-triggers)). |
| *"Missy, only when you hear it exactly"* | The trigger fires only on the whole words, never inside a longer word. |
| *"Missy, this trigger works 3 times"* · *"it will only work five times"* · *"it works twice"* | It works that many times (up to 20), then it is gone. The hypnotist's list shows how many are left; the subject's list doesn't. Works on compulsions too, in place of their usual once. |
| *"Missy, it works at most once an hour"* · *"once a day"* · *"once every 30 minutes"* · *"it rests 10 minutes between"* | After it fires it rests that long (1 minute to 7 days) before it can fire again. Only this trigger rests; the others still work. The rest lasts through a reload. |
| *"Missy, this trigger only works when whispered"* · *"only if I whisper it"* · *"the word has to be whispered"* | Said aloud it does nothing; whispered to the subject, it fires. It goes with who may use it: with *"only I can use it"*, only the hypnotist's whisper works. Word triggers only. |
| *"Missy, this trigger only works while you kneel"* · *"only while you are on all fours"* · *"it only works while your arms are behind your back"* | It works only while the subject is in that pose (kneeling, on all fours, standing, hogtied, arms behind the back or up, legs spread or closed). Since v1.87.0; on compulsions too since v1.109.0. *"This only works while …"* does the same. A compulsion can have it at the end of its own line: *"whenever anyone kisses you, you will blush, but only while you kneel"*. |
| *"Missy, this trigger only works at night"* · *"only in the morning"* · *"it works only during the day"* | It works only at that time on the subject's own clock: night 10pm to 6am, day 6am to 10pm, morning 6am to noon, afternoon noon to 6pm, evening 6pm to 10pm. |
| *"Missy, this trigger only works while you wear a collar"* · *"while you are gagged"* · *"when you cannot see"* · *"while you wear anything tagged pet"* · *"while you wear the leather collar"* | It works only while the subject has that on. These are the same words as the [compulsions for what she's wearing](#5-compulsions-waiting-for-something-not-a-word). |

The word *"only"* is what makes these a moment: *"this trigger works while you kneel"* (no *"only"*) is the compulsions' *holds while* instead. Said at any other moment, the trigger does nothing to the subject, as if it wasn't said, and doesn't count as a use or start a rest. The hypnotist who planted it is told why, at most once a minute. A **compulsion** does nothing silently, and *"every third time"* counts only what happens at the right moment. One that waits for a time (*"at 9pm"*) or for something she has on goes off when its moment comes, if that is still in time. A later step of a trigger (after *"then"* or *"… minutes later"*) runs whatever the moment.

One line can ask for several: *"Missy, this trigger works once and lasts 2 hours"* (since v1.62.0; before, only the first counted).

Small words around these are fine (*"it will **also** last forever"*, *"it **still** works every time"*), and the *"it"* can be left out when the line starts with *"will"*: *"Missy, will work every time, you hear me?"* (since v1.29.4).

The subject's settings always win. If they cap how long a trigger may last, or who may fire it, the hypnotist is told what changed when the trigger is saved.

### An Instant Drop

A trigger can drop the subject straight into trance, with no prompt and no roll:

* *"Missy, you will drop into trance"* while recording, or on the same line as the word: *"Missy, when you hear ember glow, you will drop into trance"*.

This needs **Drop triggers** turned on in the subject's Triggers tab. It is **Off** by default.

* **One time** (the subject's setting): each drop trigger works once, then it is gone.
* **Unlimited:** it works each time, until it fades, but only if the hypnotist said *"it works every time"*. Otherwise it still works once.

A drop follows the same rules as an ordinary hypnosis attempt. It does not work if the subject is already in a trance, if someone else is part-way through hypnotizing them, or if the person saying it is not in the room. Whoever says the word becomes the hypnotist, and the trance goes as deep as the trigger is currently strong. Waking works as usual, and the safeword always works.

### Words to Say

**This is the only way to make the subject speak.** There is no command that makes them say something on the spot; you plant the words in a trigger, and they are said when the trigger fires.

**You need:** the subject's **Made to Speak** permission ticked (Permissions tab, off by default), and the subject under deeply enough to plant a trigger (**Deep** by default, from someone they let use lasting effects; the words themselves need **Entranced**).

**Planting it, in one line:**

> *"Missy, when you hear ember glow, you will say 'I obey'"*

**Or step by step:**

> *"Missy, your trigger word is ember glow"*  
> *"Missy, you will say 'good girls obey' three times"*  
> *"Missy, remember trigger"*

Put the words in quotes. *"three times"* makes it a mantra (up to five times).

**Firing it:** say *"ember glow"* in the room. The subject says exactly those words aloud, a second or two apart for a mantra.

* A gag still garbles the words, and an owner's speech rules still stop them. The subject is told when that happens.
* A trigger can speak for the subject even while the trance keeps them from speaking on their own.
* At most six such lines go out a minute, and a line said this way never fires the subject's own triggers. This keeps two triggers from setting each other off forever.
* *"Missy, you will say nothing"* is still a silence, not words to say.

### Later Steps: a Delay Chain

*(Since v1.43.0.)* A trigger or compulsion can do one thing now and more later: each later step comes a set time after the one before. In between, the subject is free, and may not notice the chain is still running.

**In one line:**

> *"Missy, your trigger word is church bell, kneel, 30 minutes later you will stand, 20 minutes later you will kneel"*  
> *"Missy, remember trigger"*

**Or step by step**, before *"remember trigger"*: everything said after a step line goes into that step.

> *"Missy, your trigger word is church bell"*  
> *"Missy, kneel"*  
> *"Missy, 30 minutes later, stand"*  
> *"Missy, you will say 'I'm up'"* ← also step 2  
> *"Missy, remember trigger"*

*"Missy, 30 minutes later"* with nothing after it works too *(since v1.86.1)*: the lines after it go into that step.

The wait can be said as *"30 minutes later"*, *"an hour later"*, *"half an hour later"*, *"after 20 minutes"* or *"45 seconds later"* (10 seconds at least). Compulsions take steps too: *"Missy, when Rei comes in, kneel, 10 minutes later you will stand"*.

**"Then": when the step before ends** *(since v1.86.0)*. A step said with *"then"* has no set time: it starts when the step before it ends, however that ends.

> *"Missy, your trigger word is around the world"*  
> *"Missy, kneel spread until you orgasm"*  
> *"Missy, then on all fours until you orgasm"*  
> *"Missy, then lie down until you orgasm"*  
> *"Missy, remember trigger"*

Each orgasm moves the subject on to the next pose; the third lets them go.

**Or with "then" on a line of its own** *(since v1.86.1)*: everything said after it goes into that step, until the next *"then"* or *"remember trigger"*. ECHS tells you when each step starts.

> *"Missy, your trigger word is around the world"*  
> *"Missy, kneel spread until you orgasm"*  
> *"Missy, then"* ← step 2 starts when step 1 ends  
> *"Missy, on all fours until you orgasm"*  
> *"Missy, you will say 'yes'"* ← also step 2  
> *"Missy, then"* ← step 3  
> *"Missy, lie down"*  
> *"Missy, remember trigger"*

*"Missy, 30 minutes later"* on a line of its own works the same way, for a timed step. A step left empty is left out, and you are told. It works with every way a step can end:

| The step before ends by… | The *"then"* step starts… |
|---|---|
| A cue: *"until you orgasm"*, *"until I snap my fingers"*, *"until I say free"*, *"until you strip"*… | the moment the cue happens |
| A set hold: *"kneel for 10 minutes"* | when the 10 minutes are up |
| Nothing said: *"kneel"* | when their usual *Minutes a fired trigger lasts* runs out |
| Something over at once: *"say 'yes'"* | right after it |

*"Then 2 minutes later, stand"* waits 2 minutes **after** the step before ends. Without *"then"*, *"2 minutes later"* still counts from when the step before **began**, as it always has. A cue that never comes still has the hold's time limit, so a chain never gets stuck. It also works on one line: *"Missy, kneel until you orgasm, then crawl, then lie down"*. Words in quotes are never split (*"say 'and then I fell'"*), and outside a trigger being set up, *"then"* is just ordinary speech.

* **How long each step holds:** the subject's usual *Minutes a fired trigger lasts*, or what you say: *"kneel for 10 minutes"*. A pose in a step with its own time holds her in it for that time (since v1.96.3). A step can let go before the next one comes.
* **The clock stops while the subject is offline,** out of a room, or in another hypnotist's trance, and goes on when they are back. Every step still happens, spaced as planned; nothing piles up at login.
* **Fired again mid-chain:** it starts over from the beginning. Only one copy ever runs.
* **In a trance:** a chain set off during its planter's trance ends when that trance does. Add *"even after you wake"* to the planting line to keep it going: *"…, 20 minutes later you will kneel, even after you wake"*. Or keep one that is already running (since v1.47.0): *"Missy, that will stay with you"*, said right after you set it off, keeps that chain going past the wake; *"all of this stays with you"* keeps every chain you set off in this trance, along with everything else. *"Forget what I said"* takes it back. This keeps only that run: the next time it is set off in a trance, it ends with the trance again.
* **Limits:** up to 10 later steps and 4 hours between steps. The subject's BC owner and their full keyholders can plant up to 25 steps with any wait. A whole chain lasts at most 30 days. The subject can set tighter limits of their own on the Triggers tab (since v1.47.0: *Later steps in a chain* and *Longest wait between steps*), and those hold for everyone, their owner included.
* **In the popup** (since v1.47.0): the Triggers tab's *Later steps* list types *"Missy, 30 minutes later, "* with the wait you pick, then takes you to Suggestions to pick what they will do.
* **Seeing it:** the subject gets no notice or countdown. */echs triggers* shows the steps and when the next one is due, if their settings let them see their triggers.
* **Ending it:** *"I release you from church bell"* lets go and stops the later steps. Forgetting the trigger ends it, and the safeword ends every chain.

---

### Random Choices: Something Different Each Time

*(Since v1.83.0.)* A trigger or compulsion can pick one of several things each time it fires, as well as anything it does every time. Each choice has an equal chance, and the same one never comes twice in a row.

**In one line:**

> *"Missy, your trigger word is dolly"*  
> *"Missy, either kneel and blush, or giggle"*  
> *"Missy, remember trigger"*

**Or a choice a line**, each after the first starting with *"or"*:

> *"Missy, your trigger word is dolly"*  
> *"Missy, kneel and blush"* ← choice 1  
> *"Missy, or giggle"* ← choice 2  
> *"Missy, or you will say 'oops', that is the list"* ← choice 3, and the list ends  
> *"Missy, you will blush"* ← every time  
> *"Missy, remember trigger"*

* **Closing the list:** *"that is the list"*, alone or at the end of a line. Everything said after it happens every time. A list still open at *"remember trigger"* simply ends there.
* **A choice can do several things:** *"kneel and blush"* puts both in the same choice.
* **Say the list on its own line,** not on the planting line itself.
* **Limits:** up to 5 choices. The trigger's limit of 8 actions counts every choice. Choices are for the first step only, not for the later steps of a [delay chain](#later-steps-a-delay-chain).
* **The planter is told** which choice it picked each time it fires (if they are in the room).
* **Releasing it** lets go of what that firing picked. Fired again while it holds, the new choice replaces the old one.
* **Trigger sets** keep the list, since they keep the words.

### Building: Stronger Each Time

*(Since v1.85.0.)* A trigger or compulsion can keep count of how often it fires in a row, and grow with it.

> *"Missy, your trigger word is dolly"*  
> *"Missy, you cannot move"*  
> *"Missy, it grows each time"* ← longer and deeper each firing  
> *"Missy, the third time you will also go quiet"* ← joins in from the third firing on  
> *"Missy, remember trigger"*

* **Growing:** each firing in a row holds half as long again as the one before, up to 3 times its usual hold, and lands 10 points deeper (which can let deeper actions through, and a drop take her further). Never deeper than her *Deepest I go* setting; at *Never deeper* it does not get deeper at all.
* **A count:** *"the third time you will also …"* (or *"from the 5th time on …"*) adds actions that join in from that firing and stay. Counts from the second to the twentieth; up to 5 different counts on one trigger. They count toward its limit of 8 actions, and are for the first step only.
* To have a whole compulsion wait for a count (*"every third time anyone kisses you, …"*), see [Compulsions](#5-compulsions-waiting-for-something-not-a-word).
* **Starting over:** the count starts over after **an hour with no firing**. *"… until you wake"* (*"it grows each time until you wake"*, or *"the count resets when you wake"*) starts it over each time she comes out of a trance instead; *"… forever"* (*"the count never resets"*) never does.
* **The planter is told** when it grows and when an action joins in.
* Releasing it, her safeword and her release word work as always: they let go of what it is doing now.

## 2. Uniqueness, Overrides, and Clashes

Every trigger word is **unique per subject** — two different players cannot hold the identical trigger word on you at the same time. When a hypnotist attempts to plant a word that is already registered in your client, the parser handles it in one of three ways:

* **Their own word:** If the hypnotist re-records a phrase they previously installed, it simply **updates**. Refining or maintaining your own trigger does not require re-clearing the original depth check.
* **Someone else's word:** Another hypnotist can only override an existing trigger if they have taken you **deeper into trance than the depth at which the original trigger was planted**. Taking over another player's trigger requires a deeper trance state; otherwise, the attempt refuses.
* **Sub-phrase overlap:** If a new phrase is fully contained inside an existing trigger (for example, attempting to plant *"sleep"* when *"sleepy time"* is already stored), it is **always refused**. Because one word would inevitably fire the other, conflicting sub-phrases cannot coexist.

### Override Rules
* **No overrides while holding:** A trigger cannot be replaced or overwritten while that specific trigger is actively holding the subject.
* **Clean slate:** An override replaces the old trigger completely rather than inheriting its properties. The new trigger starts fresh at baseline strength. If an override occurs, the subject feels *something come loose and something new settle into place*, without revealing the words or players involved.
* **Private refusal reasons:** When a trigger is refused due to a conflict, the hypnotist is not told which existing trigger caused the clash or who planted it. Your stored triggers remain confidential.

---

## 3. Firing a Trigger

To fire a primed trigger, the speaker simply includes the phrase in room chat:

> *"I think it is sleepy time."*

* **No active session required:** A trigger functions whether an active trance session is running or not.
* **Universal matching:** The speaker does not need ECHS installed. Matching is evaluated entirely on the **subject's** local client.
* **Sequential execution:** If a trigger contains multiple queued actions, they arrive **one at a time** with a short, deliberate pause between each action.
* **Duration:** A fired trigger holds for the duration configured on the subject's Triggers tab, or until manually released.
* **Inside longer words:** By default a trigger also fires inside a longer word (*"sleepy"* fires on *"sleepyhead"*). A trigger planted with *"only when you hear it exactly"* fires on the whole words only, and ticking **Triggers fire only on whole words** on your Triggers tab makes every trigger work that way.
* **Once, or until a time:** A trigger set to work once is used up when it fires. If it is holding you, it stays listed as *used up* until it lets go, then disappears. A trigger with a time limit stops working when the time runs out, even if you were logged off.
* **Surviving a refresh or disconnect:** A trigger that is holding you when you refresh, drop or log off comes back when you return and finishes the time it had left. Time spent away counts, so one that would have ended meanwhile has ended. **Release everything if you disconnect** (Trance Defaults tab) makes you come back clear instead.

---

## 4. Your Trigger Words Stay Hidden

Unless you tick **Show trigger words** on your Triggers tab, you never see your own trigger words:

* **In chat:** when anyone says one of your trigger words, or plants a new one, your screen shows **"..."** in its place. The trigger still works. This happens only on your own screen: everyone else in the room sees the message as it was sent. It covers chat, whispers and emotes, and the ungarbled copy the game can show beside a gagged player's words. Your own messages are never changed.
* **In the list:** see [Checking and Removing Your Triggers](#9-checking-and-removing-your-triggers).

---

## 5. Compulsions: Waiting for Something, Not a Word

A compulsion is a trigger with no word. It waits for a condition instead. The hypnotist sets one up while you are under, starting the line with the condition, then says *"remember trigger"*:

| Say | When It Fires |
|---|---|
| *"Missy, five minutes after you wake, you will kneel"* | Five minutes after you next wake from a trance, whoever put you under. |
| *"Missy, at 9pm, you will kneel"* · *"at 9:30pm, …"* · *"at 21:00, …"* · *"at noon, …"* · *"tonight at 9, …"* | At that time on **your own** computer's clock (since v1.49.0), once. *"Every day at 9pm, …"* (or *"this trigger works every time"*) repeats it daily. If you aren't in a room then, or are in a trance, it still comes if you are free within the hour after; later than that it is skipped that day (a one-time one is then gone). |
| *"Missy, every 20 minutes, you will kneel"* · *"every hour, …"* · *"every few minutes, …"* · *"every so often, …"* | Again and again on that clock (since v1.94.0), every time without being told, until it is removed. Never faster than every 2 minutes. *"Every few minutes"* waits a fresh 3 to 5 minutes each time, *"every so often"* (or *"now and then"*, *"from time to time"*) 15 to 30. Not while you are in a trance: it waits until you wake. Time that went by while you were away is skipped, never made up in a burst. (*"Every 5 minutes, you will say …"* is a [mantra](What-to-Say#making-them-say-words--made-to-speak--entranced-40) instead.) |
| *"Missy, when you wake, you cannot move"* · *"after you wake up, …"* · *"once you are awake, …"* · *"upon waking, …"* · *"when you open your eyes, …"* | The moment you wake. |
| *"Missy, when Rei comes in, …"* | When Rei next enters the room. |
| *"Missy, when I come back, …"* | When the hypnotist returns to the room. |
| *"Missy, when your owner comes in, …"* · *"when your lover comes in, …"* | When **your owner** (or one of your lovers) enters the room (since v1.93.0). It goes by who that is when it happens, as the game knows it, so a new owner counts and an old one doesn't. *"Your owner"* and *"your lover"* work in place of a name in every line below too: *"when your owner speaks"*, *"whenever your lover kisses you"*, *"whenever your owner snaps her fingers"*, *"kneel until your owner comes in"*. |
| *"Missy, when Rei leaves, …"* · *"when anyone leaves, …"* · *"when your owner leaves, …"* · *"when Rei walks out, …"* · *"when Rei logs off, …"* | When that person leaves the room (since v1.93.0). A dropped connection counts as leaving; being kicked or banned doesn't. Your own leaving never counts. *"Kneel until your owner leaves"* lets go then, too. |
| *"Missy, when Rei speaks, …"* · *"when you hear Rei's voice, …"* | When Rei next says anything in chat. |
| *"Missy, when anyone kisses you, …"* · *"when Rei spanks you, …"* · *"when I tickle you, …"* | When someone does that to you with one of the game's activities (since v1.16.9). The list is below. |
| *"Missy, whenever you enter a room, …"* · *"when you walk into a room, …"* · *"when you join a room, …"* | When you come into any room. Coming back to the room you were in after a dropped connection or a page reload doesn't count; leaving and coming back does. |
| *"Missy, whenever you enter the Dungeon, …"* · *"when you join a room called Dungeon, …"* | When you come into a room with that name (capitals and a leading *the* don't matter). |
| *"Missy, whenever you orgasm, …"* · *"when you cum, …"* · *"when you climax, …"* | When you have a real orgasm. A resisted or ruined one doesn't count. After one goes off it rests a minute. |
| *"Missy, whenever you struggle, …"* · *"when you thrash, …"* · *"whenever you fight your bonds, …"* · *"whenever you try to escape, …"* | When you struggle, whichever way (since v1.100.0): the game's **Struggle** and **Thrash in Bondage** activities, the struggle mini-game on something you wear, picking its lock, or **Struggle in chat room**. It goes off once you really pull at it, then again about every 30 seconds while you keep at it. Opening and closing the window doesn't count, nor does taking off something you simply can, putting something on, or freeing someone else. What ECHS makes you do never counts. It only reacts: it doesn't stop you getting out. |
| *"Missy, whenever Rei kneels, …"* · *"when your owner orgasms, …"* · *"whenever Rei is gagged, …"* · *"whenever Rei undresses, …"* · *"whenever Rei kisses anyone, …"* · *"whenever anyone spanks Rei, …"* · *"whenever I kneel, …"* | When someone else does it, or it happens to them (since v1.102.0): a pose, undressing, an orgasm, being gagged, tied up, blindfolded, collared, leashed, caged, plugged or put in chastity, or a touch. It has to be about someone in particular: *"whenever anyone kneels"* is refused. At most once a minute. |
| *"Missy, whenever you say no, …"* · *"when you say thank you, …"* · *"when you say the word please, …"* | When you say that word (or up to three words) in chat or a whisper. It must be the whole word: *know* isn't *no*. Anything in (parentheses), emotes, and lines ECHS says for you never count. It rests 15 seconds after it goes off. |
| *"Missy, whenever you kiss anyone, …"* · *"… kiss Rei, …"* · *"… hug me, …"* · *"… kiss Rei's neck, …"* | When **you** do that to someone with one of the game's activities (since v1.97.0): the same activities as in the list below. *Anyone* never means yourself. Only what you do by your own choice counts, never what ECHS makes you do, and a kiss a suggestion blocked never happened. At most once every 15 seconds. |
| *"Missy, whenever you touch yourself, …"* · *"… spank yourself, …"* · *"… touch your breasts, …"* | When you do that to **yourself** (since v1.97.0). *Touch yourself* is any touch at all, but not a nod, a wiggle or a sip of your drink. |
| *"Missy, **sometimes** when you kiss anyone, …"* · *"whenever you kiss anyone, you will sometimes …"* | About 1 time in 3 (since v1.97.0), for the two rows above. One kiss can have **one** compulsion that always goes off and **two** that sometimes do, whoever planted them; at most one of those two joins in. One more is refused, and the hypnotist is told why. |
| *"Missy, **sometimes** when anyone kisses you, …"* · *"sometimes at 9pm, …"* · *"whenever you enter a room, you will sometimes …"* | Works in front of **any** row of this table (since v1.98.0): about 1 time in 3. *"Sometimes at 9pm"* is one chance a day. |
| *"Missy, **every third time** anyone kisses you, …"* · *"every other time …"* · *"every 5 times …"* · *"**the third time** anyone kisses you, …"* | It counts (since v1.98.0), for any row that starts with *when* or *whenever*, up to 99. *"Every third time"* goes off on the 3rd, the 6th, the 9th; *"the third time"* goes off once and is used up. Only what could have set it off counts, so not while you are in a trance, nor a second kiss within 15 seconds. The count never runs out on its own, and a reload keeps it. |
| *"Missy, whenever you can't see, …"* · *"when your gag comes off, …"* · *"when you wear a collar, …"* (since v1.82.0) | When she has it on, or when it comes off, whoever did it, her own hands too. Read from what the game says her items do, so a blindfold, a hood and a crafted mask all count as *can't see*, and a hood with its eyes open doesn't: *can't see* (or *blindfolded*, *wear a hood*), *gagged*, *can't hear*, *hands bound* (arms tied, mittens), *can't walk* (legs tied), *on a leash*, *in a cage or box*, *in chastity*, *plugged*, *toy running*, and *a collar* (anything in the collar slot). *"…comes off"*, *"…are free"*, *"can see again"* for the other way. Something she already has on when it's planted, or at login, waits for the next time. It rests 15 seconds after it goes off. |
| *"Missy, when your toy is on high, …"* · *"whenever your vibrator speeds up, …"* · *"when your toy is turned up to max, …"* · *"when your toy slows down, …"* | Your toy's speed (since v1.95.0), from the game's own setting on a running toy: *high* counts high or max. Like the rest of this row's kin, it goes off when the toy gets there, not while it stays there. |
| *"Missy, when you are aroused, …"* · *"when you are very aroused, …"* · *"when you are close to the edge, …"* · *"whenever you are about to cum, …"* · *"when your arousal reaches 50%, …"* · *"when your arousal drops below 20, …"* | Your arousal meter (since v1.95.0) rising past a level: *aroused* 40, *very aroused* 70, *close to the edge* 90, or the number you say. Nothing happens if your arousal meter is off in the game. |
| *"Missy, whenever you log in, …"* · *"when you log back on, …"* · *"when you come online, …"* | When you log in after 5 minutes or more offline (since v1.95.0), in the first room you are in. A page reload or a dropped connection isn't a login. |
| *"Missy, when you come back to the keyboard, …"* · *"when you return to your computer, …"* · *"when you are no longer afk, …"* | When you press a key, click or touch the screen after 10 minutes or more away (since v1.95.0), while you are in a room. |
| *"Missy, whenever you wear anything tagged pet, …"* · *"when you wear the leather collar, …"* | A **tagged** item: a crafted item with **[echs:pet]** in its name or description, so you can make exactly the item you mean. Or an item **by name**, as the game or its crafted name calls it (*Leather Collar*, *Ballet Heels*), whole words. *"when something tagged pet comes off"*, *"when you take off the ballet heels"* for the other way. |
| *"Missy, whenever I snap my fingers, …"* · *"when anyone rings the bell, …"* · *"when Rei whistles, …"* | When that person emotes that gesture: *\*snaps her fingers\** has *snap … fingers* in it, whatever the pronoun, with more words around it allowed. A gesture in \*stars\* inside a chat line counts too. Any gesture: a verb and what it's done to (*clap my hands*, *tap my foot*, *ring the bell*), or one of *snap, clap, whistle, wink, nod, giggle, laugh, smile, grin, sigh, purr, growl, hum, bow, curtsy, wave, point, shush, cough, click, chuckle, blow a kiss*. Your own emotes never count. It rests 15 seconds after it goes off. |

**Two people who set each other off (since v1.102.0).** If you react to Rei and Rei reacts to you, it does not go on for ever: each person reacts once, then that chain is over. The next thing someone does by hand starts a new one. A chain can still run through several people, once each. This needs everyone in it to be on v1.102.0 or later. Otherwise a compulsion that keeps going off goes quiet until its cue has stopped for ten minutes, and ECHS tells you.

**What "when anyone … you" can wait for** (since v1.16.9). *Anyone* can be a name or *I* instead:

| Say | Which of the game's activities count |
|---|---|
| *kisses you* (or *pecks you*) | Kiss, French kiss, polite kiss |
| *touches you* (or *caresses*, *strokes*, *rubs*, *massages you*) | Any touch by hand: caress, massage, grope, pinch, tickle, pet, scratch, pull, cuddle and the like |
| *hugs you* (or *cuddles*, *snuggles*, *nuzzles you*) | Cuddle |
| *pets you* (or *pats you*) | Pet |
| *spanks you* (or *smacks you*) | Spank |
| *slaps you* | Slap |
| *tickles you* | Tickle |
| *pinches you* | Pinch |
| *gropes you* (or *fondles*, *squeezes you*) | Grope |
| *licks you* | Lick |
| *bites you* (or *nibbles you*) | Bite, nibble |
| *pulls your hair* (or *tugs*) | Pull |
| *kicks you* | Kick |
| *fucks you* (or *penetrates*, *screws you*; since v1.16.16) | Slow or fast penetration, with a strap-on, a dildo or anything else the game allows; pussy, butt or mouth |
| *sucks your strap-on* (or *sucks on your strap-on*, *your dildo*; since v1.16.18; *your cock*, *dick*, *penis* since v1.16.31) | Someone sucking the strap-on you're wearing, or your penis |
| *sucks you* (or *sucks your nipples*, *fingers*, *toes*; since v1.16.32) | Suck, on your nipples, fingers or toes (the only places the game lets anyone suck) |
| *does anything to you* | Any activity at all |

**Items put on you** (since v1.16.15). The same kind of compulsion can wait for someone putting a restraint on you, or locking one, through the game's item menu. *Anyone* can be a name or *I* here too: *"Missy, whenever anyone gags you, you are very aroused"*. Since v1.19.4, *anyone* includes her: gagging or tying herself sets it off too. A name still means only that person.

| Say | Which slots count |
|---|---|
| *gags you* (or *puts a gag on you*, *puts a gag in your mouth*) | Any of the three mouth slots |
| *blindfolds you* (or *hoods you*) | Head (blindfolds and hoods) |
| *collars you* (or *puts a collar on you*) | Neck |
| *ties your arms* (or *cuffs*, *binds* *your wrists* / *your hands*) | Arms, hands |
| *ties your legs* (or *your ankles*, *your feet*, *your thighs*) | Legs, feet, boots |
| *ties you up* (or *binds*, *cuffs*, *restrains you*, *puts something on you*) | Any restraint slot |
| *locks you in chastity* (or *puts you in a chastity belt*; since v1.16.19) | Any item the game marks as chastity, in any slot: belts, cages, bras, shields, and also diapers and the vacbed |
| *plugs you* (or *puts a plug in your ass*; since v1.16.19) | Anything in the butt slot: plugs, tails, beads |
| *puts a vibrator in you* (or *a vibe*, *a dildo*, *an egg*, *in your pussy*; since v1.16.19) | A vibrator, egg, dildo or Ben Wa balls in the vulva slot, not a cage or cockring |
| *locks something on you* (or *locks your gag*, *locks you up*) | A lock added to any item |

**Holding while worn** (since v1.16.20). Add *"Missy, this trigger holds while you wear it"* (or *"it lasts until it comes off"*) before *remember trigger*, and an item compulsion holds for as long as the item stays on instead of for the usual number of minutes. It lets go when the item comes off, however it comes off (taken off, struggled out of, swapped for something else); for *locks something on you*, when the lock comes off. Meanwhile its arousal comes back, slowing down so it doesn't flood the chat: 2, 2 and 2 minutes apart, then 5, then every 10 minutes (since v1.16.21); an orgasm is slower still: after 5 minutes, then 10, then every 20. So *"whenever anyone gags you, you are very aroused"* keeps her aroused while gagged; undressing and the like happen once. The release words and the safeword still end it at any time. On a word trigger it means nothing, and the hypnotist is told so.

**She can't take it off** (since v1.19.4). Add *"Missy, you cannot take it off"* (or *"you can't remove it"*, *"you won't struggle out of it"*) to an item compulsion, and it also holds while worn, and while it holds she can't take that item off herself: removing it, struggling out of it, escaping it and swapping it for another are all refused, with a line saying so. Anyone else can still take it off her, which lets the compulsion go. The release words and the safeword end it, and then she can take it off as usual. On a word trigger or a clothing compulsion it means nothing, and the hypnotist is told so.

An item swapped for another counts; taking one off doesn't. Clothing has its own list (below), and an item only used on you (a feather, a remote) isn't an item put on. Items put on by other add-ons without the game's message (BCX rules, for example) aren't seen. "Does anything to you" stays activities only.

**Clothes taken off or put on** (since v1.18.0). A compulsion can also wait for her clothes changing: *"Missy, whenever anyone undresses you, you are very aroused"*. Here **anyone includes her**: it fires whoever takes the garment off, her too, unless a name or *I* is said (*"whenever Rei takes your bra off"* waits for Rei only). It can be said without anyone at all: *"whenever you take your top off"*, *"whenever your bra comes off"*, *"whenever you get dressed"*.

| Say | What counts |
|---|---|
| *undresses you* (or *strips you*, *takes your clothes off*; *you get undressed*, *you undress*) | Any garment coming off |
| *takes your top off* (or *your shirt*, *dress*, *jacket*, *coat*) | Top or jacket |
| *takes your skirt off* (or *pants*, *shorts*, *jeans*, *leggings*) | Skirt, pants, leggings |
| *takes your bra off* | Bra |
| *takes your panties off* (or *underwear*, *knickers*) | Panties |
| *takes your shoes off* (or *heels*, *boots*) | Shoes |
| *takes your socks off* (or *stockings*, *tights*) | Socks, either sock |
| *dresses you* (or *puts clothes on you*; *you get dressed*) | Any garment going on |
| *puts a top on you* (or *a skirt*, *a bra*, *panties*, *shoes*, *socks*; *dresses you in a skirt*; *you put your shoes on*) | That garment going on |

Changes made in the wardrobe count, by anyone: the game doesn't say what changed, so ECHS compares what she wore before and after. A garment swapped for another counts as one put on, not one taken off. ECHS's own *"take your top off"* counts as her taking it off, though like every compulsion these wait until she is awake. Hats, glasses, jewelry and the like don't count, nor does anything outside a chat room.

*Example (until her underwear is back on):* *"Missy, whenever anyone takes your panties off, you feel a hand between your legs"*, then *"Missy, this trigger holds while you are undressed"*, then *"Missy, remember trigger"*. The touch is felt when the panties come off, comes back now and then while they stay off, and stops when they go back on. Any lasting suggestion works the same way (*"you cannot speak"*, *"you cannot move"*), one per line.

**Holding while undressed.** Add *"Missy, this trigger holds while you are undressed"* (or *"until you are dressed again"*, *"while it stays off"*) and a compulsion for a garment taken off holds until something is back in that slot, with the same repeating arousal as holding while worn. For one put on, *"this trigger holds while you wear it"* holds until it comes off.

**Poses** (since v1.19.7). A compulsion can wait for you to move: *"Missy, whenever you kneel, …"*.

| Say | Goes off when |
| --- | --- |
| *whenever you kneel* (*get on your knees*, *drop to your knees*) | you go down on your knees |
| *whenever you stand up* (*get up*, *get to your feet*) | you stand up again |
| *whenever you get on all fours* (*crawl*) | you go on all fours |
| *whenever you are hogtied* | you end up hogtied |
| *whenever you spread your legs* / *close your legs* | your legs spread or close |
| *whenever you put your arms behind your back* | your arms go behind your back |
| *whenever you raise your arms* / *hold your arms out* / *lower your arms* | your arms go up, out, or down |
| *whenever you move* | any change of pose at all |

Whoever moves you counts, you yourself included: your own kneel button or pose menu, another player helping you kneel or stand, another add-on posing you, or an item that forces the pose. **ECHS moving you never counts**: a spoken *"kneel"*, a trigger that kneels you, a release or the safeword putting you back. With a doer, only they count: *"whenever Rei makes you kneel"*, *"whenever anyone puts your arms behind your back"*, *"when I put you on all fours"*. A pose change that *"you cannot move"* refuses never happened, so it sets nothing off. Like every compulsion, never while you are under.

**Holding while you stay that way** (since v1.19.8). Add *"Missy, this trigger holds while you kneel"* (or *"while you stay like that"*, *"until you stand up"*, *"as long as you stay on your knees"*) and a pose compulsion holds for as long as you stay in the pose that set it off, then lets go the moment you move out of it, whoever moves you, ECHS included. Kneeling spread still counts as kneeling; raised arms stay raised when you kneel. Arousal and orgasm repeat meanwhile as for holding while worn. *"Whenever you move"* has no pose to stay in, so the hypnotist is told it's ignored there.

A body part counts (since v1.68.2): *"when anyone kisses your hand"* waits for a kiss on the hand, and *"when anyone kisses you"* for a kiss anywhere. One planted before v1.68.2 still waits for any kiss. Your own activities on yourself never count. After it goes off, one that works every time rests for 15 seconds, so a run of clicks sets it off once.

Whatever follows the condition on the same line is recorded, just as on its own line: a suggestion, words to say, or a drop. The hypnotist can also end the line at the condition and give the suggestions on the lines that follow.

* **Never while you are under:** a compulsion only goes off after the trance is over.
* **Once by default:** it is used up when it fires, unless the hypnotist says *"this trigger works every time"*, either on its own line before *"remember trigger"* or at the end of the same line (*"Missy, when anyone gropes you, come for me, this trigger works every time"*). Starting with **whenever** or **every time** means every time by itself: *"Missy, whenever anyone gropes you, …"*, *"Missy, every time Rei comes in, …"* (since v1.16.12).
* **Her lifespan limit still applies:** if the subject's **Longest a new trigger lasts** setting is, say, 15 minutes, an every-time compulsion works every time for 15 minutes and is then gone. The hypnotist is told when they save it.
* **If you are bound and can't take the pose:** the room is told nothing, however often it goes off. You are told privately, once, and how to remove it.
* **The clock keeps running:** a compulsion timed from waking keeps counting while you are logged off, and goes off soon after you are back in a room if its time has passed.
* **Any trance starts the clock:** waking from anyone's trance sets it off, not only the trance of whoever planted it (since v1.13.1). It still goes off as theirs.
* **Your safeword clears them:** any compulsion waiting for you to wake is discarded by `/echs safeword`. Compulsions waiting for a person (coming in, speaking, or doing something to you) are kept, as ordinary triggers are.
* A line such as *"Missy, when you wake up you will feel refreshed"*, with nothing that can be kept after the condition, is not stored. You stay in trance and the hypnotist is told. If the same line also says *"wake up"*, it wakes you as usual.

Compulsions otherwise work like any trigger: the same permissions, strength, fading and options, and they show in your trigger list with the condition in place of a word.

### Reactions: A Word That Switches Something On

Since v1.16.13, a trigger word can carry **reactions**: things that happen every time someone does something to you, but only while that word is holding you. The hypnotist plants it like any trigger, with a *whenever* line in the middle:

1. *"Missy, your trigger word is sensitive"*
2. *"Missy, whenever anyone gropes you, come for me"* (as many of these as they like: *"whenever anyone kisses you, moan"*, *"whenever Rei speaks, kneel"*; normal suggestions such as *"you are very aroused"* can go in too)
3. *"Missy, remember trigger"*

Then:

* **Before the word is said,** groping does nothing.
* **Once someone says "sensitive",** it holds you like *you cannot move* does, and every grope sets the reaction off, from anyone, in or out of trance (with a 15-second rest between).
* **It switches off** when the word lets go: after your trigger duration (*Minutes a fired trigger lasts*; 0 = until released), when the hypnotist says *"Missy, you are released from sensitive"*, or with your safeword. Anything a reaction is holding you in lets go with it.
* **Saying the word again** starts the time over.
* **Removing the word** (*"forget the trigger sensitive"*) removes its reactions too, and planting the same word again replaces them.

Each reaction is said on one line: the *whenever* part and what you will do. What anyone can do to set one off is the same list as for compulsions (above). In your trigger list, a reaction shows as a compulsion *"…, while one of your triggers is on"*.

---

## 6. Trigger Scope: Who Can Fire Your Triggers?

Configured on your **Triggers** tab. ECHS uses an 8-rung scope ladder (defaulting to **Hypnotist only**):

1. **Hypnotist only** (the player who planted it)
2. **Hypnotist and Owner**
3. **Hypnotist, Owner, and Lovers**
4. …plus **Friends** (your BC friend list)
5. …plus **Whitelist**
6. …plus **Dominants**
7. **Everyone except Blacklist**
8. **Everyone** (public trigger, no restrictions)

Each rung includes everyone on the rungs above it, so the Whitelist rung lets your friends in too. A friend you have also blacklisted is still refused.

The player who planted the trigger can always fire it regardless of the selected rung. Whether **you** can fire your own triggers is an independent setting (*"You can fire your own triggers"* on the Triggers tab).

A hypnotist can ask for a narrower or wider scope for one trigger while planting it. Your setting is always the ceiling: they can narrow it, but never widen it past what you allow.

---

## 7. Releasing a Trigger

* **Specific Release by Name:** Saying *"Missy, you are released from sleepy time"* releases that specific trigger immediately, working inside or outside of trance. The hypnotist is told whether it let go, whether it was not holding them, or that nothing by that name is planted, which usually means a typo. A compulsion ("when someone comes in", "after you wake", "when anyone kisses you") has no word, so it is released as *"Missy, you are released from the compulsion"* (or *"I release you from your compulsions"*) instead (since v1.16.10). Every compulsion the speaker planted that is holding you lets go. One that works every time stays planted; a one-time one that has already gone off is used up, as a word trigger is. The one who planted it can say this, and so can **the person who set it off**, while it is holding you because of them: if Zed gropes you and a "when anyone gropes you" compulsion freezes you, Zed can release you even if the planter isn't there. Zed can't release any other compulsion, and only the planter can remove one. Whoever releases it is told what happened. **You can't release yourself** by saying the line (since v1.35.1): your own *"you are released from …"* is refused, and you are told so. Your ways out are the hypnotist, the trigger's own time limit and your safeword.
* **Removing a Trigger for Good:** The hypnotist who planted a trigger can delete it, so it never fires again: *"Missy, forget the trigger sleepy time"* (or *"the trigger sleepy time is gone"*, or *"I take back sleepy time"*). *"Missy, forget every trigger I gave you"* removes all of theirs at once, compulsions included. *"Missy, forget your compulsions"* removes only their compulsions and keeps their trigger words (since v1.16.10). *"Missy, forget the second compulsion"* (or *"forget compulsion 2"*) removes just that one, and *"Missy, you are released from the second compulsion"* lets just that one go (since v1.19.6). The number is the compulsion's place among the hypnotist's own compulsions, as */echs planted*, the profile's planted list and the popup show it; after one is forgotten the ones after it move up a number. Only the person who planted it can do this, and no trance is needed. If the trigger is holding you at the time, it lets go first. The subject is told something set in them is gone, never the word. While the subject's [Extreme lock](Settings-Reference#the-extreme-lock) is on, this is refused and the hypnotist is told why: triggers can be added then, but not removed.
* **Your List of What You Planted:** `/echs planted <name>`, or **Planted triggers** on their spiral panel, lists the triggers you planted in someone, how they stand and what they do. See [Commands](Commands).
* **A Trance Doesn't End It:** A trigger holding you when you go under carries on through the trance. When you wake, it still holds and finishes the time it had left. One fired during the trance ends when you wake. The safeword clears both.
* **Trance-Only General Releases:** Broad release phrasing (*"you are awake"*, *"wake up"*) applies only to active trance sessions and does not release dormant or fired triggers outside of a session.

---

### A release word

Since v1.81.0, while she is under you: *"Missy, **your release word is pineapple**"* (or *release phrase*, up to three words). Later, **anyone** who says it, in any line, wakes her from your trance and lets go of whatever your triggers are holding. Your triggers stay planted. She can't use it on herself, and someone she blocked or can't hear can't either. One per hypnotist: a new one replaces it, and *"Missy, forget your release word"* takes it away. It doesn't touch another hypnotist's trance or triggers. The safeword stays separate. Her `/echs triggers` lists her release words, and the popup's Triggers tab has the lines.

## 8. Trigger Decay & Strength Loss

Planted triggers naturally lose potency over time unless maintained. The decay rate is configured on your Triggers tab (defaults to **Never** for a "plant-and-forget" style).

* **Deeper planting lasts longer:** Triggers planted in deep trance states persist significantly longer than shallow ones.
* **Compounding fade:** Neglected triggers shed strength faster the longer they sit unused.
* **Firing vs. Reinforcing:** Firing a trigger slows its rate of fade but does not reset the clock.
* **Reinforcing:** When the original hypnotist is in an active session with the subject, saying *"Missy, that trigger holds"* **completely resets the decay timer** across every trigger they have planted in you.
* **A lifespan cap:** **Longest a new trigger lasts** on your Triggers tab (15 minutes to a day, or no limit) gives every trigger planted from then on a time limit, whatever the hypnotist asks for. Triggers you already have are not shortened.

### Graceful Degradation
A faded trigger does not switch off abruptly: **its current remaining strength determines the depth tier it can fire at.** 
* A Deep-tier trigger that has decayed down to a Yielding level will still successfully fire its Yielding-tier actions (like freezing), but its deeper actions (like undressing) will fail to take hold.
* If a trigger decays completely, hearing the phrase produces a slight internal pull without executing actions.

*(Triggers planted with arousal's help before v1.60.0 still fade fast, whatever your settings. New ones all fade at the speed you chose.)*

---

## 9. Checking and Removing Your Triggers

* `/echs triggers` lists your triggers, one line each: who planted it, what sets it off and what it does, with *used up*, *works once*, *holds while worn* or *holding you now* where they apply.
* `/echs triggers <number>` shows that one trigger in full: how strong it still is, what it does, in plain words, any options such as *works once* or *ends in 2 hours*, the condition for a compulsion, and whether it is holding you now.

If you would rather not know, *My triggers list* on your Triggers tab decides how much your own lists show:
  * **Full** (the default): who planted each trigger, what sets it off and what it does, for example *Mira: when anyone kisses you → kneel · works once*.
  * **Who only:** who planted each and how strong it still is. What a trigger does is one more step, `/echs triggers <number>`.
  * **Hidden:** only how many. No Planted tab, no details, and the popup shows the count alone. `/echs forgettrigger all` and the safeword still work.

The trigger word stays hidden in both unless you have ticked **Show trigger words**.

The **Planted** tab in your settings shows the same list, with two buttons on each trigger:

* **Details** shows the same full view as `/echs triggers <number>`.
* **Forget** gets rid of that trigger for good. A trigger that is holding you shows **Holding** instead and cannot be forgotten until it lets go.

**Forget All**, at the bottom of the Planted tab, gets rid of every trigger at once, including any you cannot see. It will not run while a trigger is holding you or a hypnosis session is running: clear that first. When it may run, it asks you to click twice. `/echs forgettrigger all` follows the same rules, and removes everything only when you type `/echs forgettrigger all confirm`.

### When removing is a struggle

Since v1.29.0, **When I try to remove a trigger** on your Triggers tab decides what removing one of your own triggers does (with `/echs forgettrigger`, the Planted tab or the popup):

* **It is removed** (the default): as above.
* **Struggle (it may not go):** each try does one of four things. It **comes out**, it **weakens** a step (Blank → Deep → Entranced → Yielding → Drifting; weakened past Drifting, it is gone), it **goes off** as if whoever planted it had said it, or it **digs in** a step stronger (never past Blank). A weak trigger mostly gives way and a strong one mostly fights back:

  | Its strength | Comes out | Weakens | Goes off | Digs in |
  |---|---|---|---|---|
  | Drifting | 40% | 35% | 15% | 10% |
  | Yielding | 33% | 33% | 20% | 15% |
  | Entranced | 25% | 30% | 25% | 20% |
  | Deep | 18% | 28% | 30% | 25% |
  | Blank | 10% | 25% | 35% | 30% |

  You get **one try every 30 minutes**, whichever trigger you try. Forget All isn't offered: they come out one at a time. If whoever planted it is in the room, they are told privately what your try did.
* **I can't remove them:** you can't remove them yourself. Whoever planted one can, by saying so, and so can a full keyholder.

The **Extreme** template sets *I can't remove them*. Your keyholders with full keys can change this setting. In every mode, a trigger holding you can't be removed, and the Extreme lock still refuses removal.

### Finding what someone else planted

Since v1.30.0, a hypnotist who has you under can ask what others have planted in you: **"Missy, what has been planted in you?"** (also *what triggers do you have*, *tell me your triggers*). The popup's Triggers tab has an **Ask what is planted** button under *What you found in …*. Their own triggers are left out: they already know those.

Only the hypnotist who asked hears the answer. The room sees you murmur something only they can hear. How much slips out depends on how deep you are, and nothing is certain: each trigger is rolled on its own.

| Your depth | What can slip out |
|---|---|
| Drifting | Nothing |
| Yielding | That something is there (50%) |
| Entranced | How many (always), and what each one does (60%) |
| Deep | What it does (80%), and a hint at the word (65%): its first letter and size, like *a short word starting with S* |
| Blank | What it does (always), and the word itself (85%, otherwise the hint) |

A compulsion has no word: at Blank what sets it off can slip out instead. A hint is always the same for the same word, so asking again later can't narrow it down.

* **One search every 10 minutes.**
* Once a search has found something, **every chance is halved** for the rest of that trance.
* Every search after that one also **brings you up a level** (Blank → Deep → … → awake), even in toy mode.
* A new trance starts fresh.

You are told that something slipped out, but not what, if your *My triggers list* is *Hidden* or *Show trigger words* is off. **Hypnotists can find my triggers** on your Triggers tab turns it off (default *Yes*; the Extreme template sets *Yes*; keyholders with full keys can change it).

### Sharing or giving away your own trigger

*(Since v1.84.0.)* You can let someone else use a trigger you planted, or give it to them outright. Either way she is asked first: a box on her screen says what it does (by her *My triggers list* setting, so never its word) and asks Yes or No. No answer within 2 minutes is a No.

| Say | Effect |
|---|---|
| *"Missy, Rei can use dolly too"* · *"Missy, I let Rei use dolly"* | **Share:** Rei can set it off and release it by name, as you can. It stays yours. |
| *"Missy, dolly belongs to Rei now"* · *"Missy, I give dolly to Rei"* · *"Missy, the second compulsion belongs to Rei now"* | **Give:** Rei becomes its planter. You can no longer use it or remove it. |
| *"Missy, Rei can no longer use dolly"* | Takes Rei's share back. No yes needed, no trance needed. |
| *"Missy, only I can use dolly"* | Takes every share of it back. |

* Only whoever planted it can share or give it, and only while she is under them. Rei must be in the room.
* Never to someone she has **Blocked** or put on her BC blacklist. A share needs nothing else from her settings: her yes covers it.
* Up to **3 people** share one trigger. Only word triggers can be shared; words and compulsions can both be given.
* A given trigger starts with no shares: whom the old planter shared it with was theirs to choose.
* Her safeword and release word work as before. Her trigger list shows who shares one.
* Said about something that is not one of your triggers (*"Missy, Rei can use the bathroom too"*), the line is read as it always was.

### Removing or taking someone else's trigger

Since v1.31.0, a hypnotist who has you under can try to **remove** a trigger someone else planted, or **take it over** so it answers only to them. They need its word: from a search, a hint they worked out, or having seen it used. Compulsions have no word, so they can't be reached this way.

* Remove: *"Missy, forget the trigger velvet"*
* Take over: *"Missy, the trigger velvet is mine now"* (also *velvet is my trigger now*, *I take over the trigger velvet*)

It depends on how deep you are compared with how deep you were when it was planted, and it is never certain:

| | At its level | One level deeper | Two or more deeper |
|---|---|---|---|
| Remove | 60% | 80% | 90% |
| Take over | can't | 50% | 70% |

Shallower than it was planted, neither works. One planted at Blank can be taken over only at Blank, 30%. If a search did not give them that word during this trance, take 15 off.

* A miss **sets the trigger off** one time in three, as if whoever planted it had said it.
* **One try every 10 minutes**, whatever the word. A miss, a word you don't have, and being too shallow all get the same answer, so guessing at words tells them nothing.
* Whoever planted it is **not told**. A taken trigger is theirs no longer: it fires for its new owner, and only they can remove it.

**Other hypnotists can remove or take my triggers** on your Triggers tab turns it off (default *Yes*; the Extreme template sets *Yes*; keyholders with full keys can change it). Your Extreme lock refuses both while it holds.

---

## 9b. Trigger Sets: Several at Once

Since v1.26.0 a hypnotist can save the triggers they plant as a **set** with a name, and later plant the whole set in someone under them in one go. Both sides need ECHS v1.26.0 or newer. The buttons are on the [popup](The-ECHS-Popup#sets)'s **Sets** tab.

* **Recording:** name the set, press record, and plant triggers in the person under you the usual way. Every line ECHS reads as planting is kept, whether or not it took on them (it may take on someone else). Their name is taken out, and your own name in a line (*"when Rei speaks"*) is kept as *you*, whoever later plants the set. Up to 10 triggers.
* **Writing one yourself** (since v1.70.0): **write a set** on the Sets tab, with no one under you. Type the lines you would say, one a line, no name, each trigger ending with *remember trigger*. Every line is checked as you type. **edit** changes a set you have; **copy** and **import** pass one on as text. See [the popup's Sets tab](The-ECHS-Popup#sets).
* **From what you already planted** (since v1.72.0): your ECHS keeps the lines of your last 30 finished triggers, listed on the Sets tab as **Triggers you planted**, each with **add to set** and **forget**.
* **Planting:** their ECHS asks first, by their own **Trigger sets** setting (*Ask me each time · Accept them · Refuse them*, on their Triggers tab). Then the lines are said one every 4 seconds, exactly as if you typed them, so their trust, depth and permissions decide each trigger as always. A set can't do anything typing the lines couldn't. It stops if they wake or leave, or if you type something yourself.
* **Afterwards** you are told how many triggers took, from their own list of what you planted.

* **Passing sets on** (since v1.28.0), both ways, and both people always agree. Nothing is ever learned without choosing to:
  * **Teach:** press **teach…** on one of your sets and pick someone here. They get **Learn it**, **View lines** (read every line first) or **No thanks**.
  * **Learn:** press **Kay's sets** to see the names of the sets Kay knows, then click one to ask for it. Kay gets **Teach** or **No**.
  * **The room's greeter** in the *Erotic Chat Hypnosis* room learns and teaches sets too, the same way. Teach her one and she keeps it; once it has been checked, anyone can learn it from her, with no box to answer. A set learned from her says who made it.
  * A set you learn keeps who taught it to you. If you already have a set by that name, the new one is kept beside it as *"Name (from Kay)"*. Learning a set plants nothing in you: it is only words, for you to plant in someone later.
  * Both ECHS must be v1.28.0 or newer.
* **Your sets on the settings screen** (since v1.28.0): the **Sets** tab lists them with how many triggers each has and where it came from (*recorded by you* or *learned from …*). **Lines** shows what one says, with a box to **Rename** it; **Forget** takes two clicks.

## 9c. Routines: the Same Start to Every Session

Since v1.78.0 a set can be a **routine** instead: a stretch of a session said again in order, with **suggestions, triggers you
plant and talk together**. A set of triggers keeps only the triggers. Useful for the
things you do at the start of most sessions. Both sides need ECHS v1.78.0 or newer.

* **Recording:** on the popup's Sets tab, press **routine** beside **Make a new**, name it and press **record from …**.
  Every line you say to the one under you (by name, or whispered) is kept in order, talk included. OOC, emotes and lines to
  others are not. Each line is marked *order* or *said*. The **wait 30 s / 1 min / 2 min** buttons put a pause in. Up to 40 lines.
* **Writing one:** **write a routine** (with **routine** picked), one line each, no name. A line like *wait 30 seconds* or
  *pause for 2 minutes* holds the next line that long (up to 10 minutes). **copy** gives *ECHS routine: Name* on the first line, and
  **import** reads it back as a routine.
* **Running it:** only on someone already under you. Their ECHS asks first, by their own **Routines** setting (*Ask me each time ·
  Accept them · Refuse them*, on their Triggers tab). Then the lines are said 10 seconds apart, or as the waits say, with their
  name in front, exactly as if you typed them, so their own settings decide each line. It stops if they wake or leave, or if you
  type something yourself.
* **Teaching:** routines are taught and learned like sets.

## 10. Carrying Suggestions Past Waking

Carry-forward suggestions allow active trance commands to persist after waking:

1. *"Missy, you cannot touch your breasts"*
2. *"Missy, that will stay with you"* (marks the single most recent suggestion to persist)
3. *"Missy, all of this stays with you"* (marks all active suggestions to persist)
4. *"Missy, forget what I said"* (reverses the carry command)

### Constraints
* **Natural speech ordering:** The carry command applies to the most recently delivered suggestion, allowing natural roleplay phrasing.
* **Trance defaults never carry:** Automatic session defaults (*Cannot Move*, *Cannot Speak*, the *Screen effect*) **can never be carried past waking**. You will always wake with movement and speech restored. Making a physical restriction persistent requires delivering it deliberately as a spoken command first.
* **Releasing carried suggestions:** The hypnotist who applied a carried suggestion can release it at any time using standard release phrasing.

---

## 10b. Instant Actions and Lasting Ones

Since v1.16.11, what a trigger does is one of two kinds:

* **Instant:** over the moment it lands. Making you cum, taking clothes off, setting your arousal, anything you are made to do (*touch yourself*, *kiss me*, *take a sip*, *wiggle*), words you are made to say, a drop into trance, and any release. The popup and the help screen mark these **instant**.
* **Lasting:** holds you until it is released or wears off. *You cannot move*, *you cannot see*, *you cannot speak*, *kneel*, faces, *you cannot touch yourself*, and the like.

A trigger made only of instant actions starts no timer: it fires, and it is done. A one-time one is gone at once, and it never counts as holding you, so `/echs forgettrigger` works on it straight away. A trigger with anything lasting in it holds you for your trigger duration, as before, and lets go of the lasting part when that runs out.

---

## 11. Commanded Activities in Triggers

Physical self-actions can be stored in triggers (e.g., *"Missy, touch your breasts"* recorded under *"good girl"*). See [Commanded Activities](Commanded-Activities). When triggered, game activities execute one by one with a short delay between each action.

---

## 12. What to Do If You Are Held

If a trigger or lasting suggestion is holding your character (an instant one never does; see [Instant Actions](#10b-instant-actions-and-lasting-ones)):
* Wait for the trigger duration timer to expire.
* Have the hypnotist release you by name (*"Missy, you are released from sleepy time"*).
* **Use your safeword:** Type `/echs safeword` to immediately purge all active holds, trances, and lingering effects. It also discards any compulsion waiting for you to wake.

`/echs forgettrigger`, and **Forget** on the Planted tab, **refuse while that trigger is actively holding you.** Deleting a trigger while under its direct influence is blocked to preserve scene tension; the safeword remains the universal exit. Because Bondage Club parses client slash commands before speech-restriction hooks evaluate text, your safeword remains fully accessible even while muted.
