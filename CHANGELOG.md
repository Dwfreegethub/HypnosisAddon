# What's New in Erotic Chat Hypnosis Suite (ECHS)

What changed in each update, in plain language, newest first.

Your userscript manager installs updates on its own, so you are usually on the newest version
already. To check which one you have, look at the first line ECHS prints in your chat when the
game loads, or at the title of the ECHS settings screen.

Your version is the number on that line, such as *v1.13.6*. A **D** after it means a dev build
(FUSAM's dev channel). Up to v1.13.5 every version carried "RC" (release candidate) instead. Every
change below passes the automated checks, but not every one has been tried in a live room yet. If something behaves differently from what is written
here, please report it and say which version your chat line shows.

---

## v1.109.3 · 27 December 2026

- The update message for this release. Nothing else changed.

## v1.109.2 · 27 December 2026

- **New example names** in the help, the wiki and this list: Ivy and Pia. Nothing works differently.

## v1.109.1 · 26 December 2026

- **Fixed: still kneeling after the safeword.** If you were kneeling and unable to move, the safeword or waking up could leave you on your knees on your own screen. You weren't held, but you had to stand up yourself.
- **Fixed: *"whenever you kneel"* could miss you.** If you knelt by yourself within about 10 seconds of a trigger, nothing happened. The same went for the other poses.

## v1.109.0 · 26 December 2026

- **Compulsions can be for certain moments only.** While setting one up, add a line: *"Missy, this only works while you kneel"*, *"… at night"*, *"… while you wear a collar"*. Or say it all at once: *"whenever anyone kisses you, you will blush, but only while you kneel"*. The words are the same as for trigger words. At any other time nothing happens, nobody is told, and *"every third time"* doesn't count it.
- *"This only works …"* is understood as well as *"this trigger only works …"*, and *"when you can't see"* as well as *"cannot see"*.

## v1.108.0 · 26 December 2026

- **Hidden trigger setup no longer hides the lines from your other add-ons.** With **Awareness → Trigger setup** ticked, the setup lines stay off your screen and out of the game's chat log as before, but the game and other add-ons still get them. An add-on that keeps its own chat log may therefore save them. Anything your hypnotist says in (parentheses) in such a line now shows.

## v1.107.0 · 26 December 2026

- **Reconnecting keeps your trance's real start time.** Before, it counted as a new trance: *sink deeper* got a little harder again, and a trigger that held you from before the trance let go when you woke instead of finishing its time.
- **A warning when your ECHS settings get nearly too big for the game to save.** One private message per login, saying what to clear out. Nothing is blocked or deleted.
- An error in ECHS while it reads a chat line can no longer stop that line from showing.

## v1.106.0 · 26 December 2026

- **"I trust you, Pia" asks you first.** Because it lets Pia's next induction go ahead without asking you, a box now checks you mean it. Only **Yes** gives your trust; Pia isn't told if you say no. `/echs trust` works as before.
- **Only a clear line counts.** *"I never said I trust you"*, *"if I trust you"*, *"I think I trust you"* and *"maybe I trust you"* no longer give anyone your trust.
- Fixed: a trust entry imported without a date could break that person's trust.
- Fixed: a hypnotist's skill sent as something other than a number now counts as no skill.
- Another script can no longer take ECHS's place by using its name.

## v1.105.0 · 25 December 2026

- **Find a command:** the popup's Commands tab has a **Find** box. Type *trust* and only the commands with that word in their name or description show, whichever group they are in.
- The help for `/echs forgettrust` names the **Forget** button on the Stats tab, as it is called since v1.103.0.

## v1.104.0 · 25 December 2026

- **The popup's People tab does more for someone under you:** it shows how deep they are (*deeply under you*), with a **suggest** button that opens Suggestions for them and a **safeword** button that releases only them. It asks *Sure?* first. The red button at the bottom still releases everyone under you.
- Clicking the name of someone already under you opens their suggestions, not an induction that can't work.

## v1.103.0 · 25 December 2026

- **Stats:** *Blocked*, *Normal* and *Toy* are all one size, and **[x]** now says **Forget**.
- **Hard limits:** a solid background, and no group is split across two columns.
- **Permissions:** *Lock settings while a session is on you* is as large as the box beside it.
- **Awareness and Trance Defaults:** options that belong to the one above are indented, and Awareness explains itself in plainer words. Nothing works differently.
- **Depth:** a grey row says which tab it is switched off on.
- **Popup:** *Access* has a line for each key level, and the line at the bottom no longer says every click types into the chat on tabs where that isn't so.

## v1.102.6 · 25 December 2026

- **Setup's first page:** *Extreme*'s description is easier to read, about as large as the others, and the *Skip* button is no longer cramped.

## v1.102.5 · 25 December 2026

- **Suggestions:** the button for a line's other wordings is now an arrow, **▾**, not *+2*, which looked like a depth step. Its tip says how many there are.

## v1.102.4 · 25 December 2026

- **The popup's tabs stay on one row.** *Commands* no longer drops to a second row when *Suggestions* shows.

## v1.102.3 · 25 December 2026

- **"Turn my safeword off…" is no longer on the popup's Me tab,** next to Wake, where a quick click could find it. It is still on the **Access** tab under *Your safeword*, and in the settings.

## v1.102.2 · 25 December 2026

- **Settings are easier to read:** the text in the dropdowns is no longer cut off at the bottom, and the help line under each choice is larger and darker.

## v1.102.1 · 24 December 2026

- **A question is no longer an order.** *"Would you like to strip?"*, *"do you want to kneel?"*, *"did you touch yourself?"* and *"what if you strip?"* do nothing now. Polite orders still work: *"can you kneel for me?"*, *"will you strip for me?"*.
- **Someone else's hands** are not yours: *"Ivy's hands stroke your hair"* no longer makes you stroke your own.
- **Names of two words:** *"Rose Marie, kneel"* no longer makes Rose kneel, and Rose Marie gets her order when Rose is in the room too.

## v1.102.0 · 24 December 2026

- **What someone else does can set off a compulsion:** *"Missy, whenever Ivy kneels, you will kneel"*. Poses, undressing, an orgasm, being gagged, tied up, blindfolded or collared, and touches: *"whenever Ivy kisses anyone"*, *"whenever anyone spanks Ivy"*, *"whenever Ivy touches herself"*. *"I"* and *"your owner"* work too.
- One of the people has to be someone in particular, so a busy room can't set it off all day. It rests a minute after each time.
- **No endless loops:** if Missy reacts to Ivy and Ivy reacts to Missy, each of you reacts once and then it stops. This covers every kind of compulsion, and trigger words ECHS says for you. A chain through several people still runs, once each. Everyone needs this version for that; with anyone on an older one, a compulsion that keeps going off goes quiet for a while and says so.

## v1.101.0 · 24 December 2026

- **She tries, and can't:** told to do something that what she is wearing makes impossible, she now makes a failed attempt that the room can see, different for each kind of order: standing up, a pose, touching herself, reaching for someone, undressing. Before, touch orders did nothing visible.
- **It builds:** give the same order again within a few minutes and she tries harder, then desperately, and by the fourth time she only whimpers. She blushes and looks frustrated for a few seconds each time. At most one attempt every 10 seconds.
- **A gagged kiss is a kiss:** told to kiss someone while gagged, she gives them the game's own gagged kiss, and it counts as a kiss for *"when anyone kisses you"*.
- The hypnotist is told in plain words what stopped it, and a pose she couldn't get into is no longer listed under *On them now*.
- A failed attempt counts for nothing else. If she hasn't allowed something, or the other person hasn't, no attempt is shown. With your reactions hidden from the room, only you see it.

## v1.100.0 · 24 December 2026

- **Whenever you struggle:** a new compulsion. *"Missy, whenever you struggle, you will moan"* (or *thrash*, *fight your bonds*, *try to escape*). It goes off however she struggles: the Struggle and Thrash activities, the struggle mini-game, picking a lock, or *Struggle in chat room*. Once when she really starts, then about every 30 seconds while she keeps at it.
- Taking off something she simply can, putting something on, and freeing someone else don't count.

## v1.99.0 · 24 December 2026

- **Whisper switch:** on the popup's Suggestions and Triggers tabs. Turn it on and the lines you click are typed as whispers, so only the person you are hypnotizing sees them. As always, nothing is sent until you press Enter.

## v1.98.2 · 24 December 2026

- **On you now:** while you are under, the popup's Me tab lists what is on you, kept up to date.
- Secret effects are left off, and so is anything said while you couldn't catch the words. A note says there are hidden effects. *What is on me* still lists everything.

## v1.98.1 · 24 December 2026

- **Routines are easier to find:** the popup's Sets tab now has a button each for *set of triggers* and *routine*, and says what each keeps. A routine holds suggestions, triggers and talk together.
- When a set of triggers leaves out a line a routine would keep, it says so.

## v1.98.0 · 24 December 2026

- **Sometimes, on every compulsion:** *"Missy, sometimes when anyone kisses you, …"*, *"sometimes at 9pm, …"*, *"whenever you enter a room, you will sometimes …"*. About 1 time in 3.
- **Compulsions that count:** *"every third time anyone kisses you, …"*, *"every other time …"*, up to 99. *"The third time …"* does it once.
- Both can also be used for reactions inside a trigger word.

## v1.97.0 · 24 December 2026

- **Compulsions for what you do to someone:** *"Missy, whenever you kiss anyone, …"*, *"whenever you hug me, …"*, *"whenever you kiss Ivy's neck, …"*. Any of the activities from *"when anyone kisses you"*. *Anyone* never means yourself, and what ECHS makes you do never counts.
- **And to yourself:** *"whenever you touch yourself, …"*, *"whenever you spank yourself, …"*.
- **Sometimes:** *"sometimes when you kiss anyone, …"* goes off about 1 time in 3.
- **How many at once:** the same kiss can have one that always goes off and two that sometimes do. One more is refused, and the hypnotist is told why.

## v1.96.5 · 21 December 2026

- **"You cannot touch others" now shows in `/echs effects`.** It always worked, but the list said nothing was holding you.
- **A clearer refusal:** adding "this trigger holds while you are undressed" to a word trigger no longer calls it "worn".

## v1.96.4 · 20 December 2026

- **The stable update:** v1.95.9 to v1.96.3 below are now on stable. If you saw an earlier note today, you get a short one about them.

## v1.96.3 · 20 December 2026

- **Fixed: "kneel for 10 minutes" now holds her there.** A pose given a time (said, or in a trigger step) keeps her in it until
  the time is up: her own tries to change it, the kneel button included, are refused with a line, and the room sees nothing.
  Others can still move her; *"stand"* lets her up sooner. A plain *"kneel"* still doesn't hold her.

## v1.96.2 · 20 December 2026

- **On them now** reads what is really holding them, whatever put it on, their own Trance Defaults included: *↺ can't move,
  no one else can move them*, *↺ can't speak*, *↺ clothes look unchanged*, *↺ can't change clothes*, and every other hold.
  Each types its release (*"you can speak again"*, *"look at yourself"*). One nothing said lifts (*screen faded*) is shown grey.

## v1.96.1 · 20 December 2026

- **On them now** also lists the trance's own holds first: *↺ in trance* (types *wake up*) and *↺ held still* (types *walk with me*).
- **Fixed:** On them now showed a change only after your next line. It now updates as their ECHS reports it (within about 5 seconds).
- **Recent** keeps your last 9 lines, not 5.

## v1.96.0 · 20 December 2026

- **New: what's on them, at the top of Suggestions.** Under *"Bea is deeply under."* the popup lists what holds them now, one
  button each: *↺ kneel*, *↺ must say "Mistress"*, *↺ can't say "no"*, *↺ the mantra*. Click one and its release is typed
  (*"Bea, stand"*, *"Bea, you can say no again"*), ready for Enter. Both of you need v1.96.0 or later.

## v1.95.9 · 20 December 2026

- **Changed:** a gagged hypnotist can't start an induction or a group call. Nothing reaches the other person, and the room sees
  the try: *"Ivy tries to talk Missy under, but only muffled sounds make it past the gag."* Someone already under them stays under.

## v1.95.8 · 20 December 2026

- **The stable update, again:** v1.95.6 and v1.95.7 below (the orgasm, moan and *call me Mistress* fixes) are now on stable too.
  If you already saw the last update's note, you get a short one about these fixes instead of the whole note again.

## v1.95.7 · 20 December 2026

- **Fixed:** with some other add-ons, ECHS could miss your orgasm, so *"kneel until you orgasm"* and *"whenever you orgasm, …"*
  didn't let go or go off, and a trigger's next step (*"then lie down until you orgasm"*) never came. ECHS now also sees it by
  the game's own orgasm line in the room.

## v1.95.6 · 20 December 2026

- **Fixed:** *"moan for me"* left her mouth open in the moan. A moan is a moment now: her mouth goes back after a few seconds,
  unless she was given another face since.
- **Better:** the popup's Suggestions tab has a line to lift each speech rule: *"you don't have to call me Mistress anymore"* under
  *call me Mistress*, *"you can say no again"* under *never say no*, and *"you may speak freely"* for all of them. The Mistress
  one used to be hidden behind ↺. Only the hypnotist needs the update for this one.

## v1.95.5 · 20 December 2026

- **The stable update.** Everything from v1.66.4 to v1.95.4 below is now on stable. The newest things to try, with lines to
  say, are on [What's Hot](https://github.com/Dwfreegethub/HypnosisAddon/wiki/Whats-Hot).

## v1.95.4 · 20 December 2026

- **Help:** the help screen now covers speech rules, mantras, and the newest compulsions (every so often, your owner coming in,
  someone leaving, arousal, your toy, logging in and coming back to the keyboard).

## v1.95.3 · 20 December 2026

- **Safer:** someone already trying to hypnotize you can't start over while you are still being asked, so your chat
  can't be filled with the same request and the box can't be kept up. And starting over after a miss no longer gives
  them fresh tries: the cooldown comes as it should.

## v1.95.2 · 20 December 2026

- **Fairer:** a hypnotist's practice only grows from people they really tried to put under, one try at a time, so
  nobody's practice can be padded with made-up reports.

## v1.95.1 · 20 December 2026

- **Safer:** in ECHS's testing room, someone who wants to put you under for testing now asks first, in a box. **Allow**
  lasts until you leave the room or reload.

## v1.95.0 · 20 December 2026

- **New:** compulsions for her own state.
  - Her arousal: *"Missy, when you are aroused, …"* (the meter at 40), *"very aroused"* (70), *"close to the edge"* / *"about to
    cum"* (90), or *"when your arousal reaches 50%"*; and *"when your arousal drops below 20"*.
  - Her toy's speed: *"when your toy is on high"* (or *"speeds up"*), *"when your toy is turned up to max"*, *"when your toy slows
    down"*.
  - *"Whenever you log in, …"*: after 5 minutes or more offline, in the first room she is in (a reload is not a login), and *"when
    you come back to the keyboard, …"*: after 10 minutes away.
  - Arousal and toy speed also work in *"this trigger only works while …"*.

## v1.94.0 · 20 December 2026

- **New:** compulsions on a clock. *"Missy, every 20 minutes, you will kneel"* (then *"remember trigger"*) goes off again and
  again until it is removed. *"Every hour"*, *"every 2 hours"*; *"every few minutes"* is a fresh 3 to 5 each time, *"every so
  often"* 15 to 30. Never faster than every 2 minutes. It waits while she is in a trance, and time she was away is skipped,
  not made up in a burst. *"Every 5 minutes, you will say …"* stays a mantra.

## v1.93.0 · 20 December 2026

- **New:** compulsions for her owner and lovers. *"Missy, when your owner comes in, kneel"* goes off for whoever owns her when it
  happens, so a new owner counts. *"Your owner"* and *"your lover"* work in place of a name in every compulsion and "until":
  *"when your owner speaks"*, *"whenever your lover kisses you"*, *"kneel until your owner comes in"*.
- **New:** someone leaving. *"Missy, when anyone leaves, …"*, *"when Ivy leaves, …"*, *"when your owner walks out, …"*, and *"kneel
  until your owner leaves"*. A dropped connection counts as leaving; a kick or ban doesn't, and her own leaving never does.

## v1.92.0 · 20 December 2026

- **New:** mantras. *"Missy, every few minutes you will say: I love to obey"* (or *"every 5 minutes"*, *"every so often"*, *"your
  mantra is: obey and sink"*). The words are said for her straight away, then again on that clock: never faster than every 2
  minutes, and *"every few minutes"* is a fresh 3 to 5 each time. One mantra at a time; a new one replaces the old. It ends with
  *"you can stop saying it"*, *"you may speak freely"*, waking or the safeword; *"that will stay with you"* keeps it after the wake,
  and a trigger can hold one. Needs Made to Speak, and a gag still garbles it.

## v1.91.0 · 20 December 2026

- **New:** sensations. *"Missy, you feel warm"*, or *cold*, *heavy*, *tingly* (also *"a warmth spreads through you"*, *"a chill runs
  down your spine"*, *"your arms are so heavy"*, *"your skin tingles"*…). Like the feelings, she is told how it feels, a small face
  shows it (heavy: heavy-lidded eyes and parted lips), and the room sees it. It lasts until *"the warmth fades"* (*"the chill
  passes"*, *"the heaviness lifts"*, *"the tingling stops"*), *"relax your face"*, another feeling or sensation, or waking. Needs
  Posture Control, as faces do, and a trigger can hold one.

## v1.90.0 · 20 December 2026

- **New:** the popup's Suggestions tab is quicker to use. **Body & pose** and **Face** are now small buttons in a few rows instead of
  a long list (hover one for what it types and its other wordings). At the top, **Recent** shows the last 5 lines you clicked there,
  and **☆** beside any line **pins** it to the top for good (**★** unpins it). Only the hypnotist needs the update.
- **Fixed:** the feelings (*"you feel happy"* and the rest) are listed under Face, not Body & pose.

## v1.89.0 · 20 December 2026

- **New:** feelings. *"Missy, you feel happy"*, or *giggly*, *shy*, *proud*, *obedient* (also *"you are so happy"*, *"you're
  bashful"*, *"you are docile"*…). She is told how it feels, her face shows it (shy: shy eyes and a deep blush; proud: a smirk and
  raised brows…), and the room sees it. It lasts like a face: until *"the feeling fades"*, *"relax your face"*, another feeling, or
  waking. Needs Posture Control, as faces do, and a trigger can hold one.

## v1.88.0 · 20 December 2026

- **New:** counting her down. *"Missy, as I count down from five you will sink deeper"* (or *"I will count you down from ten"*),
  then *"five"*, *"four"*… *"one"*, no name needed for the numbers. On *one* it is one try at taking her deeper, with a better
  chance than a plain *"sink deeper"*, and a much better one if she is fighting it. It works once every 10 minutes.
- **New:** *"Missy, how deep are you?"* (or *how far under are you*). She answers aloud in the room, in her own words for how deep
  she is, and her hypnotist is told: lightly under, deeply under or very deep. Only the one she is under with can ask.

## v1.87.0 · 19 December 2026

- **New:** a trigger can work only in certain moments. *"Missy, this trigger only works while you kneel"* (or on all fours, arms
  behind your back…), *"… only works at night"* (10pm to 6am on her own clock; or in the morning, during the day…), *"… only works
  while you wear a collar"* (or while gagged, can't see, anything tagged pet, an item by name). At any other moment the word does
  nothing to her and isn't counted as a use; the hypnotist who planted it is told why. Word triggers only.
- **Changed:** *"this trigger holds while you wear it"* on a word trigger (it only means something on a compulsion) now tells the
  hypnotist about *"only works while…"*.

## v1.86.2 · 19 December 2026

- **Fixed:** after joining a room, people running ECHS often didn't show as running it (no spiral icon, not on the popup's People
  list, not offered under the Sets tab's *teach…*) until they spoke to you or you opened them directly. ECHS now asks the room once
  the game has finished letting you in. Following your hypnotist into a room had the same problem and is fixed too.

## v1.86.1 · 19 December 2026

- **New:** *"Missy, then"* on a line of its own starts the next step of a trigger; everything said after it goes into that step,
  until the next *"then"* or *"remember trigger"*. ECHS tells the planter when each step starts. *"Missy, 30 minutes later"* on its
  own line works the same way. An empty step is left out, and the planter is told.

## v1.86.0 · 19 December 2026

- **New:** *"then"* in a trigger waits for the step before to end. *"Missy, kneel spread until you orgasm, then on all fours until
  you orgasm, then lie down"*: each orgasm moves her to the next pose. Works with every way a step ends: a cue (*"until I snap my
  fingers"*…), *"for 10 minutes"*, her usual trigger time, or at once for something like *"say 'yes'"*. *"Then 2 minutes later, …"*
  waits 2 minutes after the step before ends.
- **Changed:** while setting up a trigger, *"kneel, then blush"* used to do both at once; now the blush waits for the kneel to end.
  To have both at once, say *"kneel and blush"*. Outside a trigger, *"then"* is read as before.

## v1.85.0 · 18 December 2026

- **New:** triggers that build. *"Missy, it grows each time"* makes each firing in a row hold longer (up to 3 times) and land deeper,
  never past her *Deepest I go*. *"Missy, the third time you will also go quiet"* adds something from the third firing on. The count
  starts over after a quiet hour, or when she wakes (*"… until you wake"*), or never (*"… forever"*). Works on compulsions too.
  [More](https://github.com/Dwfreegethub/HypnosisAddon/wiki/Triggers-and-Lasting-Effects#building-stronger-each-time)

## v1.84.0 · 18 December 2026

- **New:** share or give away a trigger you planted. *"Missy, Ivy can use dolly too"* lets Ivy set it off and release it while it stays
  yours; *"Missy, dolly belongs to Ivy now"* makes it Ivy's (compulsions too: *"the second compulsion belongs to Ivy now"*). She is asked
  Yes or No on her screen first, and must be under you. *"Missy, Ivy can no longer use dolly"* takes a share back.
  [More](https://github.com/Dwfreegethub/HypnosisAddon/wiki/Triggers-and-Lasting-Effects#sharing-or-giving-away-your-own-trigger)

## v1.83.1 · 18 December 2026

- **Better:** while planting a trigger, a line with several actions keeps them all. *"Missy, kneel and blush"* used to keep only
  the blush, and *"Missy, kneel and this trigger works once"* lost the kneel. Words in double quotes are never cut.

## v1.83.0 · 18 December 2026

- **New:** a trigger can do something different each time. While planting, *"Missy, either kneel and blush, or giggle"*, or a
  choice a line starting with *"or"*. *"That is the list"* ends it; what you say after happens every time. One choice is picked
  each time it fires, never the same one twice in a row, and the planter is told which. Up to 5 choices.

## v1.82.0 · 18 December 2026

- **New:** compulsions for what she has on. *"Missy, whenever you can't see, …"*, *"when your gag comes off, …"*, and
  gagged, can't hear, hands bound, can't walk, leashed, caged, in chastity, plugged, toy running, a collar. A blindfold, a hood
  or a crafted mask all count as "can't see".
- **New:** *"whenever you wear anything tagged pet, …"* for a crafted item with **[echs:pet]** in its name or description,
  and *"when you wear the leather collar, …"* for an item by name.

## v1.81.0 · 18 December 2026

- **New:** a **release word**. *"Missy, your release word is pineapple"* while she's under you; later anyone who says it wakes her
  from your trance and lets go of what your triggers hold (they stay planted). One per hypnotist; *"forget your release word"*
  removes it. Also on the popup's Triggers tab.

## v1.80.0 · 18 December 2026

- **New:** a **boop on the nose** wakes you and lets go of whatever is holding you (your triggers stay planted). General tab:
  *Off · Ask me · Wake me and let go*, starting at *Ask me*. Anyone you haven't blocked can boop you, and it works with your
  safeword off.
- **New:** if a change leaves you only one way out, or none (your safeword, the boop, fired triggers wearing off), you confirm it
  first. A keyholder's change needs your Accept; your BC owner's goes through, and you're told.

## v1.79.0 · 18 December 2026

- **New:** compulsions set off by an **emote**: *"Missy, whenever I snap my fingers, you will kneel"* goes off when you emote
  *\*snaps her fingers\** (or put it in \*stars\* in a chat line). Any gesture: *"when anyone rings the bell"*, *"when Ivy whistles"*.
  Also on the popup's Triggers tab.

## v1.78.0 · 18 December 2026

- **New:** **routines**. On the popup's Sets tab, switch **kind: triggers** to **kind: routine** and record: every line you say to
  the one under you is kept, in order, talk included. Later, **run on …** says it all again to whoever is under you, 10 seconds
  apart, and a *"wait 30 seconds"* line holds the next one longer. Write, edit, copy, import and teach routines like sets. Their ECHS
  asks first, by their own new **Routines** setting (Triggers tab).

## v1.77.0 · 18 December 2026

- **New:** three more ways to shape a trigger: *"this trigger works 3 times"* (then it's gone; the hypnotist sees how many are left,
  the subject doesn't), *"it works at most once an hour"* (it rests after each time), and *"this trigger only works when
  whispered"*. Also on the popup's Triggers tab.

## v1.76.0 · 18 December 2026

- **New:** compulsions that go off from **her own doing**: *"Missy, whenever you enter a room, kneel"* (or name the room: *"whenever
  you enter the Dungeon, …"*), *"whenever you orgasm, …"* (a real one), and *"whenever you say no, …"* (her own words in chat or a
  whisper, never OOC). Coming back after a dropped connection or a reload is not entering a room. Also on the popup's Triggers tab.

## v1.75.0 · 18 December 2026

- **New:** **speech rules**. *"Missy, call me Mistress"*: a line without the word stays in her chat box. *"Missy, never say no"*: a line
  with it does. They cover the room, and whispers to whoever set them while that person is there; anything in (parentheses) is free.
  *"you can say no again"* lifts one, *"you may speak freely"* all. Under Speech Restriction, with its own hard limit. Also on the
  popup's Suggestions tab.

## v1.74.0 · 18 December 2026

- **New:** the popup's **Suggestions** tab says how deep they are at the top (*"Bea is deeply under."*), and **only what lands now**
  beside Find hides the lines that won't land on them right now instead of greying them.

## v1.73.0 · 18 December 2026

- **New:** the greeter in the *Erotic Chat Hypnosis* room now learns and teaches trigger sets, from the same **Sets** tab you use with
  anyone. Teach her one, and once it has been checked anyone can learn it from her. A set you learn from her says who made it.

## v1.72.0 · 18 December 2026

- **New:** **Triggers you planted** on the popup's Sets tab. Your ECHS keeps the lines of your last 30 finished triggers, so you can
  **add** one **to a set** later without planting it again, or **forget** it. Only triggers planted from now on are listed.

## v1.71.0 · 18 December 2026

- **New:** build a trigger set by clicking. In the set's box, **add from Suggestions** or **add from Triggers**, then click lines:
  each one is added to the set instead of typed in chat. No one needs to be under you.

## v1.70.0 · 18 December 2026

- **New:** write a trigger set yourself, with no one under you. On the popup's **Sets** tab, **write a set** opens a box: type the
  lines as you'd say them (*"your trigger word is sleepy"*, *"you cannot move"*, *"remember trigger"*), and each is checked as you
  type. **edit** changes a set you already have.
- **New:** **copy** a set as text and **import** it back: paste it, and every line is checked before you save.
- **Fixed:** *"everything I said is gone"* is greyed on the popup while you plant a trigger, since a trigger can't hold it.

## v1.69.0 · 18 December 2026

- **New:** a clean slate. *"Missy, everything I said is gone"* (or *"let go of everything I told you"*, *"all my suggestions are
  gone"*, *"clean slate"*) takes off everything she was told, as the safeword would: what is on her now, what was set to stay after
  she wakes, orders waiting for a time or a cue, and orders for after she wakes. She stays under, just as deep, and her planted
  triggers stay. Her hypnotist or anyone she obeys can say it.

## v1.68.2 · 18 December 2026

- **Changed:** a touch compulsion now checks the body part: *"when anyone kisses your neck, kneel"* goes off only on a kiss to the
  neck. *"when anyone kisses you"* still means anywhere, and ones planted before this version still go off on any part.

## v1.68.1 · 18 December 2026

- **New:** "until …" works in a planted trigger too: *"your trigger word is silver bell, kneel until I snap my fingers"*. The hold
  ends on the cue, or when the trigger's time runs out if the cue never comes.
- **Safer:** an order waiting for its time or its cue now survives a page reload, so it can still end.

## v1.68.0 · 18 December 2026

- **New:** orders that end on their own. Add a time or a cue to any order: *"Missy, kneel for 10 minutes"*, *"kneel until I snap
  my fingers"*, *"kneel until I say free"*, *"you can't speak until you orgasm"*, *"kneel until anyone comes in"*, *"kneel until
  I kiss your neck"*, *"kneel until you strip"*, or *"kneel for 10 minutes or until I say free"* (whichever comes first). The cue
  can come from you, someone named, or anyone. Only the subject needs this version. In the popup: Suggestions → Trance.

## v1.67.0 · 17 December 2026

- **New:** a Find box on the popup's Suggestions tab. Type a word ("kneel", "see", "moan") and only the lines with it show,
  their groups opened, other wordings included. Empty the box, or click ×, to get the whole list back.

## v1.66.10 · 17 December 2026

- **Fixed:** with your ECHS settings open, a keyholder changing "My triggers list" could move you to a different tab. You now stay
  on the tab you chose.

## v1.66.9 · 17 December 2026

- **Fixed:** someone you have blocked could still ask for your keys, and you got the box every few minutes. Their request is now declined
  without asking you, and to them it looks like you said no.

## v1.66.8 · 17 December 2026

- **Fixed:** a hypnotist saying *"wake up"* after a missed induction gave them their tries back, and during the 10-minute wait it ended the wait.
  Both now stand: waking you when you are not under only stops an induction that is running.
- **Fixed:** *"I trust you"* while someone's wait was running was used up on nothing. It now waits for their next try.
- **Fixed:** after a hand-over, if your new hypnotist left the room, ECHS named the old one.

## v1.66.7 · 17 December 2026

- **Fixed:** when ECHS had no name for your hypnotist, it said *"They is not in the room"*. It says *"Your hypnotist is not in the room"* now.

## v1.66.6 · 17 December 2026

- **Fixed:** with some other add-ons, the spiral on the round ECHS button was small and sat at the bottom edge. It fills the button again.

## v1.66.5 · 17 December 2026

- **Fixed: playing on two devices.** If you played on another device and then reconnected on a page you had left open, that page still had your old
  settings and saved them over the newer ones. It now picks up what you did on the other device. Anything you switched off there ends here too.
- **Fixed:** if your connection dropped just as ECHS was saving, that save is sent again when you reconnect.

## v1.66.4 · 17 December 2026

- **Fixed: your settings are safer.** If what your account has saved is damaged or missing, ECHS now uses the backup on your device. If the saved copy
  was damaged, it tells you.
- **Fixed:** when your browser's storage is full, your changes still reach your account.
- **Fixed:** one bad entry in a save or a backup no longer stops the rest from loading.
- **Import waits:** you can't import while a session is on you, or while a keyholder has locked who holds your keys. Importing a backup that switches
  something off also ends it at once, as unticking it does.
- **Fixed:** if trust fades when you don't see someone, the time away now always counts. It was forgotten if they spoke to you first.

## v1.66.3 · 16 December 2026

- **The stable update.** Everything from v1.56.7 to v1.66.2 below is now on stable.
- **Please check one setting:** *Lasting effects are for*, on the **Triggers** tab. It says who can give you illusions, triggers and
  suggestions that stay after you wake. It starts at your owner, lovers and friends; see v1.60.0.
- The classes teach the new rules: one depth, and who may use lasting effects.

## v1.66.2 · 16 December 2026

- **Security fix for a reported exploit (XSS): please update.** Text from other players could be treated as part of the page when ECHS showed it in your chat. Everything
  ECHS prints is now plain text. Reload the game (F5) to get it.
- **Security fix, same report:** the question *"… is trying to hypnotize you"* always shows the name of the person really asking. It used to show the name their
  ECHS sent, which could be someone else's.
- **Fixed:** help lines show the part in angle brackets again, such as `/echs induce <name>`.

## v1.66.1 · 16 December 2026

- **Hard limits are easier to find.** The button is now at the top of the **Permissions** tab, beside *Find*, and says how many you have set.
  It was at the bottom of the General tab. Your limits are unchanged.

## v1.66.0 · 16 December 2026

Illusions, *"the ropes feel real"* and hearing, gone over.

- **Fixed:** a trigger wearing off ended every illusion. It now ends only its own.
- **Fixed:** with bindings that feel real, changing one item for another kept the old one's hold too. Imagined floor shackles could also
  leave you frozen after they were gone.
- **Fixed:** if *"the ropes feel real"* was refused by your permissions, the next rope you saw held you anyway.
- **Fixed:** *"does it feel real?"* is a question now, and *"the ropes don't feel real"* works.
- **Fixed:** *"your wrists are bound tight"* about ropes you are really wearing no longer starts an illusion.
- **Fixed:** your own view follows when someone changes the settings of an item you really wear.
- **Fixed:** an outfit kept by *"you notice nothing"* can be let go after a reload, and an illusion that stayed with you isn't hidden by your
  next trance.
- **Fixed:** with Bondage Club's "show ungarbled messages" on, a gagged person's line you shouldn't hear could show beside its (OOC) part.
- **Changed:** *"the gag is gone"* and *"the blindfold is gone"* end just that. *"The ropes are gone"* still ends every binding you imagine.
- **New words:** handcuffs, shackles, straps and a picked item's own name (*"the armbinder is gone"*); *"fall away"* and *"vanish"*;
  *"you see yourself without your leggings"* or *cardigan*; *"take your jumper off"*.

## v1.65.2 · 16 December 2026

- **Fixed:** commands typed with a capital letter, such as `/echs Safeword`, only showed the menu. They work now.
- **Fixed:** `/echs retry` works after you started with the **Attempt Hypnosis** button, not only after `/echs induce`.
- **Fixed:** `/echs induce` with the number of someone who isn't in the room says so, instead of "Attempting" and then nothing.
- **Fixed:** `/echs forgettrust` and `/echs triggerdecay` no longer get round your locked settings.
- **Changed:** a name that fits two people lists both, and a mistyped command says there is no such command.
- **Changed:** the help says that `/echs chance` shows the odds of someone hypnotizing *you*.

## v1.65.1 · 16 December 2026

- Behind the scenes: every touch is now described in one place, so new ones are easier to add. Nothing changes in play.

## v1.65.0 · 16 December 2026

Lines that only describe something no longer make your character do it.

- **Fixed:** *"do not strip"* and *"I strip you slowly"* no longer undress you.
- **Fixed:** *"I kiss your neck"*, *"let me stroke your hair"* or *"feel your arms getting heavy"* no longer make you touch yourself.
- **Fixed:** *"you feel your heart pounding"* and *"you feel so fucking good"* are no longer read as sex. *"Something warm spreading all
  over you"* is no longer hands all over you, and *"a hand on your left breast"* is felt there.
- **New:** clothes by name: *"take your bra off"*, *"remove your shoes"*. *"Take your clothes off"* now takes all of them.
- **New:** *"kiss me three times"* works, as it did for touching yourself.
- **New:** *"stop touching yourself"* works, and ends touches still to come.
- *"Touch your breasts and don't stop"*, *"your own breasts"*, *"your left breast"*, *"tits"*, *"boobs"*, *"grab your ass"* and *"suck your fingers"*
  are understood.
- *"When anyone kisses you"* counts a kiss through a gag, and *"licks you"* counts every use of the tongue.

## v1.64.0 · 16 December 2026

- **Fixed:** if two compulsions were due at the same moment and the first dropped you into trance, the second went off while you were
  under. It now waits until you are awake.
- **Fixed:** when saving a trigger set, *"at 9pm, …"* said in the middle of a trigger was kept as part of it, and then refused when the set
  was taught. It is now left out, and you are told why.
- In the popup, *"when you open your eyes, …"* now sits next to *"five minutes after you wake, …"*.
- What can set off a compulsion was rebuilt behind the scenes, so new kinds are easier to add.

## v1.63.1 · 16 December 2026

- Nothing new to see: the code for triggers, poses and screen effects was sorted into smaller files, so new features are easier to add.

## v1.63.0 · 16 December 2026

- Nothing new to see: how the add-on keeps track of what is holding you was rebuilt, so that nothing can be left on you by mistake or
  lost when you reconnect.
- `/echs effects` no longer says "off" on the line about restraints hidden from your view.

## v1.62.1 · 16 December 2026

- **Fixed:** after a disconnect in a trance, these quietly stopped, and now come back with it: *you cannot see*, walking trance, *no one
  can move you*, words you must say, and *you will forget this*.
- **Fixed:** if someone else hypnotized you while the add-on was waiting for your hypnotist to return, the old trance could take over the
  new one or strip it. The new one now stands, and the old one is over.
- **Fixed:** pet speech stayed on when your hypnotist did not come back after a disconnect.
- **Fixed:** a trigger or a kept suggestion whose time ran out while you were away came back with no end. One with time left no longer
  stops because the trance itself ran out.
- **Fixed:** a second disconnect while waiting for your hypnotist could lose the trance.
- **Fixed:** seeing yourself naked or tied now hides the chat messages that would give it away, with nothing else needed.
- **Fixed:** turning off *Movement*, *Speech* or *Sight* also lets go of imagined ropes that feel real.
- `/echs effects` now also lists *cannot see* and *no one else can move you*.

## v1.62.0 · 16 December 2026

- **Several trigger options in one line.** *"This trigger works once and lasts 2 hours"* now sets both. Before, only the first
  counted, and nobody was told.
- The popup's trigger options are in a slightly different order.

## v1.61.2 · 16 December 2026

- **Fixed:** setting a trigger word again with later steps could lose the old trigger, if the new one was too big to save. The old one
  now stays.
- **Fixed:** taking over someone's trigger left its reactions ("whenever anyone gropes you…") behind, not working and impossible to
  remove. They now go with the word, and ones already left behind are put right.
- **Fixed:** a reaction said after a later step was reported as not kept, but its action still ran with that step.
- **Fixed:** turning off *Triggers* while one was being set up didn't stop it from being saved. It does now.
- The "Saved" message to the hypnotist now includes *holds while worn* and *can't take it off*.

## v1.61.1 · 16 December 2026

- Clearer wording in the setup questions: letting triggers drop you into trance *requires triggers*.

## v1.61.0 · 16 December 2026

- **New setup questions.** You now tick exactly what you allow, instead of picking a bundle: your body, touch, your voice
  and senses, and things that last. You also choose who may do the lasting things, what being in trance is like, and whether arousal
  and drugs make you easier to hypnotize.
- **Running setup again** starts from your current settings, and leaves anything it doesn't ask about alone. The four
  templates still reset everything.
- **Fixed:** you could allow triggers in the questions, or with the *Balanced* template, and still never be talked deep
  enough for anyone to plant one. "Sink deeper" now goes as deep as what you allowed needs (*Balanced*: Deep).
- **Fixed:** "triggers from almost anyone" only let them set triggers off, not plant them. Now it is one answer for both.
- Turning something off through setup while it is holding you lets you go at once.

## v1.60.2 · 16 December 2026

- **Fixed:** unticking *Follow / Leash* or *Stay in the Room* while one was holding you did not let you go until the
  trance ended. Now it does at once, like every other permission.
- The Depth tab lists things in the same order as the Permissions tab: *Speech Restriction* and *Undressing* moved. Your
  numbers are unchanged.
- Behind the scenes: every permission is now described in one place too, so new ones are quicker to add.

## v1.60.1 · 16 December 2026

- Behind the scenes: every setting is now described in one place, so new ones are quicker to add and can't be left out
  somewhere. Nothing you see or have chosen changes.

## v1.60.0 · 16 December 2026

- **One depth.** Illusions, triggers and suggestions that outlive the trance used to need *earned depth*, a second number
  that arousal and *"sink deeper"* did not move. It is gone. How deep you are is how deep you are.
- **You choose who instead.** *Lasting effects are for*, a new choice on the **Triggers** tab, says who can use those
  three on you. It starts at *Owner, Lovers and friends*. Your owner, your keyholders, trust of 65 or more and whoever
  toy mode is for always count. Anyone you blocked never does.
- **What to check:** if someone else plants triggers in you, add them as a friend or pick a wider choice. If you would
  rather your friends could not, pick a narrower one. Triggers you already have stay and work as before.
- **Hypnotists** who are not on someone's list are told so, instead of being sent to take them deeper. The popup greys
  those lines for the same reason.
- *Earned only / Arousal ok* is gone from the Depth tab. New triggers all fade at the speed you chose; ones planted with
  arousal's help before this still fade fast.

## v1.59.1 · 16 December 2026

- **Next match.** When *Find* on the Permissions tab finds more than one, it says how many, and **Next** (or Enter)
  goes through them one by one.

## v1.59.0 · 16 December 2026

- **The Permissions tab is shorter.** Its boxes are in three groups that start folded: Body, Voice & senses, and
  Touch & arousal. Each says how many you have ticked, such as *Body: 2 of 6*. Click a group to open it.
- **Tick or untick a whole group.** Click the box on the group. If anything in it is ticked, that unticks it all, and
  **Undo** brings it back. If nothing is, ECHS shows you the list and asks before it ticks them.
- **Find a permission.** Type in the new box, such as *leash* or *blind*, and the right group opens.
- **Keyholders** see the same groups on the popup's Access tab, and can switch a whole group on or off, as far as their
  keys allow. You are told in one line. The person whose settings they are needs this version too.
- **Illusions** moved to Voice & senses. Nothing you have ticked changes.

## v1.58.0 · 16 December 2026

- **More tidying behind the scenes.** The settings screen and the way your choices are saved were made simpler.
  Everything you have set stays as it is, and the screen should look the same. If something is different, please report it.

## v1.57.0 · 16 December 2026

- **More tidying behind the scenes.** The two biggest parts of ECHS, the one that runs a trance and the popup, were
  split into smaller pieces. Nothing should look or play differently. If something does, please report it.

## v1.56.9 · 16 December 2026

- **Security fix for a reported exploit (XSS): please update.** Text from other players could be treated as part of the page when ECHS showed it in your chat. Everything
  ECHS prints is now plain text. Reload the game (F5) to get it.
- **Security fix, same report:** the question *"… is trying to hypnotize you"* always shows the name of the person really asking. It used to show the name their
  ECHS sent, which could be someone else's.
- **Fixed:** help lines show the part in angle brackets again, such as `/echs induce <name>`.

## v1.56.8 · 16 December 2026

- **Fixed:** `/echs Safeword`, typed with a capital letter as phones often do, only showed the menu. It frees you now, and
  every other `/echs` command works with a capital too. A small update to stable; dev has had this since v1.65.2.

## v1.56.7 · 16 December 2026

- **Tidying behind the scenes.** The part that runs a trance (going under, waking, the safeword) was made simpler.
  Nothing should look or play differently. If something does, please report it.

## v1.56.6 · 16 December 2026

- **The stable update.** Everything from v1.53.6 to v1.56.5 below is now on stable. The biggest change is that
  going under is easier; see v1.56.0. Your trust, skill, experience and settings are kept.

## v1.56.5 · 15 December 2026

- **Fixed: ECHS's first lines could go missing when you log in.** If ECHS spoke in the moment before the chat window
  was ready, the line never appeared and did not come back. That could lose the version line, the "ECHS updated"
  message, the first set-up hint, the "played without ECHS" line and the lines about a trance you came back to.
  They now wait for the chat window.

## v1.56.4 · 15 December 2026

- **Fixed: cuddles no longer count as something put on you.** Echo's add-on keeps track of a cuddle with an unseen
  item in the top left slot. ECHS could take it for a change in the "Played without ECHS" report, and it could
  set off "whenever anyone puts something on you". Held leashes, pushed luggage and the bounty game's suitcases
  are left out too. Real things in that slot, like a plushie or a cat, still count.

## v1.56.3 · 15 December 2026

- **Fixed: imagined rope on your arms now shows.** *"Your wrists are bound in rope"* and *"you see yourself tied
  up"* put your arms behind you but drew no rope on them. You now see a box tie. The same for chains. Triggers
  you already have show it too.
- **Fixed: imagined items have their proper colours.** Ropes were grey; now they are rope-coloured.

## v1.56.2 · 15 December 2026

- **Fixed: *"Missy, choke yourself"* now works**, the same as *"choke your neck"*. It used to do nothing.
- **Fixed: *"spank yourself"*, *"tickle yourself"* and the like no longer fail in silence.** They need a body
  part, so the hypnotist is now told to name one, with an example.
- **Fixed: a wording slip** in an imagined touch: "Your nipples is drawn into a hot mouth" now says "are".

## v1.56.1 · 15 December 2026

- **Fixed: `/echs import` now works.** Typing it to restore a backup always failed, because Bondage Club changed
  the backup's capital letters on the way. Backups you made with `/echs export` were never the problem: they
  are good, and you can use them now. It also no longer matters if you copy the square brackets around it.

## v1.56.0 · 15 December 2026

A big one. If something doesn't feel right, tell us with `/bot feedback` in the room *Erotic Chat Hypnosis*.

- **Changed: going under is easier, above all with someone new.** About 2 times in 3 if you Agree, 1 in 3
  if you Ignore, and rarely if you Fight. With people you have built trust with, it stays close to what
  it was. A BC friend, lover or owner now counts for more, even before you have built trust together.
  `/echs chance <name>` shows your own numbers.
- **Changed: an induction that takes no longer slips away at the last moment.** It always leaves you at least a
  little way under.
- **Changed: fighting is simpler.** It is always well below what ignoring would be, and never above about 2
  in 3, however much you trust them.
- **New: Arousal makes me easier to hypnotize** and **Drugs affect my trance**, each *Off · Low · Medium ·
  High*, on the Inductions tab. They replace *Chemicals count* on the Depth tab. What you had carries over,
  at the same strength.
- **Kept:** your trust, skill, experience and other settings. What needs *earned* depth (triggers, the clothing
  illusion, suggestions that outlive the trance) needs just as much as before.
- **New on dev builds:** a message when a dev build has big changes, shown once. Small dev updates stay quiet.

## v1.55.2 · 15 December 2026

- **Fixed:** reopening someone's ECHS panel while they were under you counted as another success and
  raised your hypnotist skill each time. It also repeated the "that one missed" message. Skill you
  already have is left as it is.
- **Fixed:** when a request of yours was refused (trying again too early, or trying someone already
  under you), your countdown, how deep they are and the greyed-out suggestions went wrong until the
  next update. They now stay right.

## v1.55.1 · 14 December 2026

- **Changed:** in the ECHS popup's Access tab, a button you have to click twice (unlock their
  settings, end their Extreme lock, take keys back, and the like) is now armed for that one person
  and that one button. Before, arming one and then clicking the same button for someone else within
  5 seconds acted at once.
- The Access tab's fold-open headings now tell screen readers whether they are open, as the other
  tabs' do.

## v1.55.0 · 14 December 2026

- Behind the scenes: the list of suggestions moved into its own file. Nothing changes for players.

## v1.54.1 · 14 December 2026

- Behind the scenes: firing a trigger now uses the same table. Nothing changes for players.

## v1.54.0 · 14 December 2026

- Behind the scenes: the kinds of things a trigger can do (say words, pet speech, illusions,
  touch blocks, actions) now live in one table instead of five separate lists. Nothing changes for
  players; adding a new kind later is one entry instead of five edits.

## v1.53.7 · 14 December 2026

- **Fixed:** *"you cannot touch yourself"* and *"don't touch your breasts"* now need the depth Self
  Touch is set to, like every other suggestion. Before, they landed at any depth. Letting go (*"you
  can touch yourself"*) still works at any depth.

## v1.53.6 · 14 December 2026

- **Fixed:** *"repeat after me: 'thank you'."* made her say the quote marks and the full stop as
  well. The same fix as *"you will say"* in v1.53.1, which had missed this one.

## v1.53.5 · 13 December 2026

- **This week's stable release now includes v1.53.4**, so you are told whether *"you notice
  nothing"* keeps your outfit on your own screen. Nothing else changed.

## v1.53.4 · 13 December 2026

- **Fixed: "you notice nothing" now says whether your own screen keeps your outfit.** The
  hypnotist is told *"Their own screen keeps the outfit they had"*, or that it still shows changes
  and why (Illusions not allowed, or not deep enough for it). You get a note too when your screen
  will still show the change. Before, neither of you was told, so it looked like it had failed.

## v1.53.3 · 13 December 2026

- **Changed: not noticing clothes now keeps your old outfit on your own screen.** Under *"you
  notice nothing"* or *"you will not notice being undressed"*, if you allow **Illusions** and are
  deep enough for them, you go on seeing yourself in what you wore until you notice again. Before,
  a change of clothes stayed hidden only by accident and then appeared all at once when you moved
  (raising your arms, say). Without Illusions you see what you really wear, as soon as it changes;
  only the messages are hidden.

## v1.53.2 · 13 December 2026

- **This week's stable release.** Everything from v1.36.0 to v1.53.3 is now on the stable
  version: group hypnosis (everyone in the room at once, then speaking to them all), a safeword
  button for the hypnotist, hard limits, waking on a count, compulsions at a time of day, later
  steps for triggers, Anonymous, Stay in the Room, forgetting, pet speech, *"repeat after me"*,
  Wake gently, fractionation and more kinds of phantom touch. Each one is described below, and
  your settings decide which of them are allowed. Please report anything that seems wrong and say
  which version your chat line shows.

## v1.53.1 · 13 December 2026

- **Fixed:** *"you will say 'thank you'."* made her say the quote marks and the full stop as well.
  Punctuation after the closing quote is now left out, out loud and in triggers.
- **Fixed:** *"on your feet"* started a walking trance instead of standing her up, although the
  popup and the wiki offer it for *stand*. It stands her now. *"Walk with me"* still starts walking.
- **Fixed:** during a count to wake, a number line with wake words in it (*"Three, wake up now,
  Missy"*) only took the step. It wakes her now, if it says her name.

## v1.53.0 · 13 December 2026

- **New: speaking to your group.** Once people are under you from `/echs group`, *"Everyone,
  kneel"* (or *"kneel, all of you"*) reaches them all, as if you'd said each name; each person's
  own settings decide as usual, and their own names still reach just them. Name the group with
  *"Everyone, you are my dolls"*, and from then on only *"Dolls, …"* reaches them. Add someone
  already under you with *"Ivy, you are one of my dolls now"*, take them out with *"…no longer one
  of my dolls"*, and end the group with *"The group is dismissed"*: nobody wakes. *"Dolls, wake
  up"* wakes them. Triggers and compulsions are still planted one person at a time. Their replies
  come to you as one line. The same from the popup's People tab and `/echs group name / add /
  remove / disband / list`.
- **New: starting a group induction by speaking.** A line that opens with *everyone* or *all of
  you* and is an induction line (*"Everyone, listen to my voice"*, *"All of you, look into my
  eyes"*) starts one, the same as `/echs group`.

## v1.52.0 · 13 December 2026

- **New: hypnotizing everyone in the room at once.** Type `/echs group`, or click **Everyone in the
  room** at the top of the popup's People tab. Everyone here with a new enough ECHS and hypnosis on
  gets the usual Agree / Ignore / Fight box, or their settings answer for them (toy mode as usual).
  The odds differ a little from one-on-one: Agree helps a bit less, Ignore counts against it, and
  Fight resists twice as strongly. If it misses you, nothing is used up and there is no retry.
  The hypnotist gets one private summary of who went under, who didn't, and who was skipped and why.
  One group at a time. (Commanding the group together, naming it and adding people to it come next.)

## v1.51.0 · 13 December 2026

- **New: the hypnotist's safeword.** When you have someone under, the red button at the bottom of
  your ECHS popup becomes **Safeword for *name* — release them**. One click ends their trance and
  every effect at once, the same as their own safeword, and takes off the restraints you put on
  them during the trance and any they put on themselves while under. Anything their owner or anyone
  else put on stays on, and so does anything they were wearing before the trance. It's for when you
  have to leave suddenly. It works even if their own safeword is turned off. When you aren't
  hypnotizing anyone, or someone has you under, the button is your own safeword as before.

## v1.50.0 · 13 December 2026

- **New: hard limits.** A list of single acts you never want done, whatever else you allow: for
  example choking, spanking, being fucked, being made to cum, being stripped, your panties coming
  off, forgetting, or words put in your mouth. Tick them in the new **Hard limits** window (General
  tab, `/echs limits`, and offered at the end of the first-time setup). They are refused at any
  depth, in toy mode and under Extreme, and only you can change them: not your keyholders, your BC
  owner or a setup. A hypnotist is only told *"They won't do that."* A trigger planted before you
  set a limit still works, and just skips that part.

## v1.49.0 · 13 December 2026

- **New: compulsions at a time of day.** *"Missy, at 9pm, you will kneel"* (also *"at 9:30pm"*,
  *"at 21:00"*, *"at noon"*, *"tonight at 9"*) goes off at that time on **your own** clock. It
  happens once, unless the hypnotist says *"every day at 9pm"*. If you aren't in a room at that
  time, or are in a trance, it still comes if you're free within the hour after; later than that
  it's skipped for that day, and a one-time one is gone. Your hypnotist is told it is your time.
  It is on the popup's Triggers tab too.

## v1.48.0 · 13 December 2026

- **New: waking on a count.** A hypnotist can say *"Missy, on the count of five you will wake up"*
  (or *"as I count to three…"*, any count from 2 to 10), then *"one"*, *"two"*… Each number lifts
  you an even share of the way up, and the last one wakes you. The numbers need no name. While
  the count runs, deepening does nothing; *"wake up"*, `/echs wake` and the safeword still work at
  once. If the count stops partway, you stay in trance where it left you, and after 2 minutes
  without a number it lapses. It is in the popup's Trance list too.

## v1.47.0 · 13 December 2026

- **Your own limits on later steps.** Two new choices on your Triggers tab: *Later steps in a
  chain* (no limit of your own, 10, 5, 3, 1 or none) and *Longest wait between steps* (no limit of
  your own, 4 hours, 1 hour, 30 minutes or 10 minutes). They can only be tighter than ECHS's own,
  and they hold for everyone, your BC owner included. A keyholder with full keys can change them.
- **Keep a running chain past the wake.** A chain set off in your hypnotist's trance ends when you
  wake. Now *"that will stay with you"*, said right after it is set off, keeps it going; *"all of
  this stays with you"* keeps every chain from the trance along with everything else, and *"forget
  what I said"* takes it back.
- **Later steps in the popup.** The Triggers tab has a *Later steps* list: pick the wait, then what
  they will do.

## v1.46.0 · 13 December 2026

- **More kinds of phantom touch.** *"You feel …"* now understands fingers inside you, being fucked
  (slow, or hard and fast when the line says so), lips that suck, arms around you or a hug, a hand
  over your mouth, a hand on your throat, a pat on the head, a massage and a nibble. Each one feels
  like the game's own touch of that kind, with its own lines. The touch picker's *finger*, *suck*
  and *pet* now have phantom versions too.

## v1.45.1 · 13 December 2026

- **Giving someone your keys ends their cooldown.** If a hypnotist used up their attempts and is
  waiting out the 10 minutes, and you give them your keys (any level, typed or from the popup, or
  by accepting their request), the wait ends and they can try again straight away. You are told
  when it happens.

## v1.45.0 · 13 December 2026

- **New: under "you don't know who anyone is", everyone gets a label of their own.** Instead of
  everyone being *Someone*, each person in the room gets a vague label for the whole trance:
  *Someone*, *A stranger*, *A figure*, *A voice*, *A shadow*, *A person*, *A visitor* or *A
  passerby*. You can tell people apart, but still not who they are. The label is the same in chat,
  emotes, actions, under their character, in the whisper box and on the map, and it stays the same
  if you reload. The setting is now called **Anonymous (nobody has a name)**.

## v1.44.1 · 13 December 2026

- **Fixed: "you don't know who anyone is" now hides every name.** Before, the chat said *Someone*,
  but the names under everyone's characters still showed, and so did their profiles. Now the names
  under characters are gone, a profile still won't open, and clicking under someone to whisper says
  *Whisper to Someone*. The map view's name tags and the window that opens when you click someone
  say *Someone* too.

## v1.44.0 · 11 December 2026

- **Fixed: "you cannot move" now stops you touching other people too.** Before, it stopped you
  touching yourself, but you could still touch your hypnotist or anyone else. While it holds you,
  you also cannot put items on others or change theirs: their item menu stays shut. Touches your
  hypnotist commands (*"kiss Ivy"*) still happen, and a real restraint is left to the game.
- **New: "you cannot touch others".** *"Missy, you cannot touch others"* (or *"you will not touch
  anyone"*, *"keep your hands to yourself"*) does the same without freezing you: no touching anyone
  else and no items on them, while you can still move and touch yourself. *"You can touch others
  again"* ends it. It uses your **Self-Touch Control** permission.

## v1.43.1 · 11 December 2026

- **Fixed: later steps now come on time.** When your ECHS tab was not the one on screen, your
  browser slowed ECHS's clock checks, and each step of a delay chain could come a minute or more
  late. Waits now count in full, and a step that comes a few seconds late no longer pushes the next
  one later too.

## v1.43.0 · 11 December 2026

- **New: later steps (delay chains).** A trigger or compulsion can do one thing now and more later,
  each step a set time after the one before: *"Missy, your trigger word is church bell, kneel,
  30 minutes later you will stand, 20 minutes later you will kneel"*, then *"Missy, remember
  trigger"*. Steps can also go on lines of their own (*"Missy, 30 minutes later, stand"*) before
  *"remember trigger"*. *"kneel for 10 minutes"* sets how long a step holds.
- The wait pauses while you are offline, out of a room or in another hypnotist's trance, so every
  step still comes, spaced as planned. Firing the trigger again starts the chain over. A chain set
  off in its planter's trance ends with that trance unless they said *"even after you wake"*.
- Up to 10 later steps, at most 4 hours apart; your BC owner and full keyholders can plant up to 25,
  with any wait. Releasing the trigger stops its chain, and your safeword ends every chain.
  */echs triggers* shows the steps and when the next one is due, if your settings show your triggers.

## v1.42.2 · 11 December 2026

- **Fixed: "you will forget this" now starts from when it was said.** ECHS waits a few seconds
  before acting on what your hypnotist says, and the forgetting used to start only then, so a line
  they said straight after it (such as *"kneel"*) stayed readable above the gap. Now everything after
  *"you will forget this"* folds away, and that line itself stays, just above the gap.

## v1.42.1 · 11 December 2026

- Nothing changes for players. In the testing room only, ECHS can now tell the ECHS test bot which
  of its effects (such as *you cannot move*) are on you, so the bot can check them by itself.

## v1.42.0 · 11 December 2026

- **New: fractionation.** If your hypnotist wakes you (or you come up with *Wake gently*) and puts
  you back under within 5 minutes, by an induction or a drop trigger, it takes hold harder each
  time, up to three times. It takes you faster and more easily, a little deeper, and it is harder
  to fight your way back up. It never takes you past your *"sink deeper"* limit. In toy mode, where
  you already go straight to that limit, you get the faster time and the harder fight. You and the
  hypnotist feel it in words, never numbers. Waking yourself, someone else hypnotizing you, waiting
  more than 5 minutes or the safeword breaks the chain. A new **Fractionation** setting on the
  Inductions tab turns it off (on by default).

## v1.41.0 · 11 December 2026

- **New: "repeat after me".** A hypnotist can make you say words yourself: *"repeat after me: I
  obey"*, *"you must say 'I obey'"*, *"tell me 'I belong to you'"*, *"you cannot speak until you
  say 'thank you'"*. Until you say them, nothing else you try to say aloud or whisper goes out. The
  line stays in your chat box and you're reminded what to say. Emotes, anything out of character in
  brackets and `/echs` commands still work. *"You may speak freely"*, waking or the safeword lets you
  off. It can be planted in a trigger too.
- **Changed: "you will say 'I obey'" now works in a trance**, not only inside a trigger: the words
  are said for you straight away. Both come under the *Made to Speak* tick box, now named "Made to
  Speak (words said for you, or that you must say)".

## v1.40.0 · 11 December 2026

- **New: pet speech.** A hypnotist can make you talk like an animal: a cat, dog, cow, pig, bunny,
  pony, mouse, fox, or just *animal noises*. There are three levels, chosen by how they say it:
  - *"your words come out as meows"*: whatever you say turns into meows.
  - *"you can't speak without meowing"*: you talk normally, but a line without a meow won't go out.
  - *"you can only meow"*: nothing but meows will go out.

  It covers room speech and whispers. Emotes, anything out of character in brackets and `/echs`
  commands are never touched. A line that's held back stays in your chat box, and you're told why.
  *"You can speak normally again"*, waking or the safeword ends it. It comes under the Speech
  Restriction tick box.

## v1.39.0 · 11 December 2026

- **New: Forgetting.** A hypnotist can say *"you will forget this"* (from now until you wake) or
  *"you will forget all of this"* (the whole trance). You see and hear everything as it happens, but
  when you wake, that part of your chat folds away into one grey line, *"…there is a gap here you
  can't quite recall…"*. Anything out of character, in brackets, and ECHS's own notices stay
  readable. The hypnotist who said it can give it back with *"you remember everything now"*, even
  after you woke, and the safeword always does. Only your screen changes. It is a new tick box on
  the Permissions tab, off until you turn it on.

## v1.38.0 · 11 December 2026

- **Changed: the "stay under?" box is now a check-in.** Instead of telling you your 30 minutes are
  up, ECHS now asks *"You've been under a while. Still OK?"*, about every half hour but not on the
  dot (about every hour under an Extreme lock). You choose **Stay under**, **Wake gently** or
  **Wake now**, and no answer still wakes you. Your hypnotist is told you are being checked on, not
  how long it has been.
- **New: Wake gently.** You drift up slowly over a few minutes, one level at a time, still in trance
  until you surface. Your hypnotist can try to draw you back down with a deepening line, but it is
  harder than usual, and if it works the trance simply goes on. `/echs wake` or the safeword ends it
  at once. You can also answer with `/echs gentle`.

## v1.37.0 · 11 December 2026

- **New: Anonymous.** A hypnotist can say *"you don't know who anyone is"* (or *"nobody has a
  name"*, *"everyone is just someone to you"*), and on your screen everyone else in the room becomes
  *Someone*: in chat, whispers, emotes, actions and touches, join and leave lines, and under their
  avatars. You can still see and hear everything, just not who. Anything out of character, in
  brackets, keeps its name, and you can answer an OOC whisper as usual. Nobody else's screen
  changes. *"You know who everyone is again"*, waking, a trigger's time or the safeword ends it. It
  is a new tick box on the Permissions tab, off until you turn it on, and it works in triggers too.

## v1.36.2 · 11 December 2026

- **Fixed: changing an item's setting showed through "you do not notice being tied".** While you
  weren't noticing bondage, you still saw the line when someone changed how an item on you was
  set, such as cuffs moved from your wrists to your elbows or a gag's option changed. Those lines
  are now hidden too, the same as putting the item on.

## v1.36.1 · 11 December 2026

- **Stay in the Room reads differently.** When it takes hold, the door fades from your sight and
  there is nowhere else to go; when it lets go, the door is there again.

## v1.36.0 · 11 December 2026

- **New: Stay in the Room.** A hypnotist can say *"you cannot leave this room"* or *"you will stay
  in this room"*, and Bondage Club's Leave button stays blocked while you are in that room. You are
  not frozen: you can still move, pose and act. It works like a held leash, without anyone having
  to tie you up. It keeps holding even after the hypnotist leaves. It ends when you wake, when a
  trigger's time runs out, when someone says *"you can leave"* or *"you can leave the room"*, or
  with the safeword. It is a new tick box on the Permissions tab, off until you turn it on, and it
  works in triggers too.
- **Fixed: "can't" in a compulsion.** Typing a compulsion with a short form, like *"when anyone
  kisses you, you can't move"*, used to be refused. It now works the same as *"you cannot move"*.

## v1.35.2 · 7 December 2026

- **This week's stable release.** Everything from v1.30.0 to v1.35.1 below is now on the stable
  version: searching for triggers someone else planted, removing or taking them over, letting
  others command you, handing you over, step on / sit on / rest your head on, a picked item
  finishing a compulsion, numbers in trigger words, and no more releasing yourself. Each one is
  described below, and your settings decide which of them are allowed. Please report anything that
  seems wrong and say which version your chat line shows.

## v1.35.1 · 1 December 2026

- **You can't release yourself any more.** Saying *"you are released from …"* about your own
  trigger used to let it go. Now only the hypnotist who planted it (or someone the trigger lets use
  it) can. You are told when you try. The safeword and the trigger's own time limit still work.

## v1.35.0 · 1 December 2026

- **A picked item can finish a compulsion.** In the popup, start a *"whenever anyone …"* line from
  the Triggers tab, then pick any item and its options in the bondage picker: **type it** now adds it
  to the line (*"whenever anyone gags you, you see a Leather Armbinder on you"*). Press Enter and say
  *remember trigger*. From then on she sees that exact item whenever it happens. Her ECHS needs to be
  this version or newer; the popup tells the hypnotist if it isn't.

## v1.34.0 · 1 December 2026

- **Step on, sit on, rest your head on.** A hypnotist can now have her *"step on Ivy"* (on the
  back, or a part you name), *"sit on my lap"* and *"rest your head on Ivy's chest"*. These only work
  on someone who is kneeling, as in the game itself, and stepping or sitting needs her legs free. If
  the person isn't kneeling, the hypnotist is told so. Like the other commands aimed at someone,
  it needs *Made to Act*, plus *Made to Touch Others* for anyone but the hypnotist.

## v1.33.2 · 1 December 2026

- **Numbers count in trigger words.** A word like *test1* used to lose its number, so it was refused
  as too short, and a longer one with a number was saved without it and went off on the word alone.
  Numbers are now part of the word: *test1* works, and it does not go off on *test* or *test2*.

## v1.33.1 · 1 December 2026

- **Hand-over is its own choice.** **Others can command me when my hypnotist allows** now has three
  answers: *No*, *Suggestions only*, and *Suggestions and hand-over*. Being handed over gives the new
  hypnotist everything, planting triggers included, so it is no longer allowed by the same answer as
  letting others give suggestions. If you had it at *Yes*, you are on *Suggestions only*. The
  Extreme template sets *Suggestions and hand-over*.

## v1.33.0 · 1 December 2026

- **Handing her over.** A hypnotist can give the person they have under to someone else
  (*"Missy, I give you to Ella"*). Ella has 2 minutes to take her (*"I take Missy"*); then Ella is her
  only hypnotist and the first one has no control left. Nothing changes until Ella accepts, and
  *"Missy, I keep you"* takes the offer back. Uses the same setting as letting others command her.
  See [What to Say](https://github.com/Dwfreegethub/HypnosisAddon/wiki/What-to-Say#handing-her-over).
- Someone she was opened to can no longer say *"you hear only my voice"*: it would have shut out her
  own hypnotist.

## v1.32.0 · 1 December 2026

- **Letting others command her.** A hypnotist who has you under can let someone else in the room
  give you suggestions too (*"Missy, you obey Ella too"*), or everyone (*"Missy, you obey everyone
  in the room"*). Suggestions only: they cannot plant triggers, take you deeper or wake you. Their
  commands wait their turn, a few seconds apart, and the hypnotist's go first. Nobody you blocked or
  blacklisted is ever let in. *"Missy, only I command you"* ends it, and so does the trance ending.
  It needs your new setting **Others can command me when my hypnotist allows** on the Inductions
  tab, which is **No** unless you change it. See [What to Say](https://github.com/Dwfreegethub/HypnosisAddon/wiki/What-to-Say#letting-others-command-her).

## v1.31.1 · 1 December 2026

- **One line when an item lets go.** When an item held more than one compulsion, taking it off
  printed *"As it comes off, whatever it was holding in you lets go."* once for each. It now says it once.

## v1.31.0 · 30 November 2026

- **Removing or taking someone else's trigger.** A hypnotist who has you under can try to remove a
  trigger someone else planted (*"Missy, forget the trigger velvet"*) or make it theirs alone
  (*"Missy, the trigger velvet is mine now"*). They need its word, and you need to be deep enough:
  removing needs you at least as deep as it was planted, taking it over a level deeper. Even then
  it is a chance, a little better if a search gave them the word this trance, and a miss may set the
  trigger off. One try every 10 minutes. Whoever planted it is not told. Turn it off on your
  Triggers tab with **Other hypnotists can remove or take my triggers** (on by default).

## v1.30.0 · 30 November 2026

- **Finding what someone else planted.** A hypnotist who has you under can ask *"Missy, what has been
  planted in you?"* (or use **Ask what is planted** on the popup's Triggers tab). Only they hear the
  answer, and the room sees you murmur. How much slips out depends on how deep you are, and nothing
  is certain: from a vague sense that something is there, to how many and what they do, to a hint
  at the word (its first letter and size), to the word itself at Blank. One search every 10
  minutes. Once one has found something, the rest of that trance's searches are half as likely to
  find anything, and each one after that brings you up a level, until you wake. Turn it off on
  your Triggers tab with **Hypnotists can find my triggers** (on by default).

## v1.29.8 · 28 November 2026

- **This week's stable release.** Everything from v1.16.27 to v1.29.7 below is now on the stable
  version. "Stable" means ECHS is no longer changing every day, not that it is free of bugs: there
  may still be some, so please report anything that seems wrong and say which version your chat
  line shows. From here, stable gets an update about once a week.

## v1.29.7 · 28 November 2026

- **Behind the scenes only.** The part of ECHS that reads the hypnotist's chat was split into three
  smaller pieces. Nothing should look or behave differently; if something does, please report it.

## v1.29.6 · 28 November 2026

- **Tidier code, nothing new to learn.** A code review cleaned up how ECHS works inside. Two small
  things you might notice: a nickname that is only spaces no longer shows as a blank name in a few
  messages (the account name is used instead), and the walking-trance line no longer assumes your
  hypnotist is a man ("still theirs").

## v1.29.5 · 28 November 2026

- **Not noticing bondage can hide it from your own screen.** A new tick box on the Awareness tab,
  *...and hide the bondage on your own screen* (off by default). While you don't notice bondage, your
  view leaves the restraints out but keeps the pose they force: in a frogtie you see yourself kneeling,
  without the ropes. You are held just the same, and everyone else sees them.

## v1.29.4 · 28 November 2026

- **Trigger options understand more ways of saying them.** "It will *also* last forever", "it *still*
  works every time" and "it will *always* work every time" now count, and so does leaving out the "it":
  "Missy, will work every time, you hear me?"

## v1.29.3 · 28 November 2026

- **"You don't have to stand" no longer stands her up.** A line like "kneel for me. You don't have to
  stand for a while" now kneels her. Stand, rise, get up and kneel are skipped when said with *don't*,
  *don't have to*, *not allowed to*, *never* or *no need to* in front.

## v1.29.2 · 28 November 2026

- **All ten settings tabs fit again.** The new Sets tab had pushed General below the box; the tabs are a
  little shorter now.

## v1.29.1 · 28 November 2026

- **Trigger sets have their own tab** in the popup, **Sets**, next to Triggers.

## v1.29.0 · 28 November 2026

- **Removing a trigger can be a struggle.** A new setting on the Triggers tab, *When I try to remove a
  trigger*: *It is removed* (as before, the default), *Struggle*, or *I can't remove them*. In Struggle
  each try either removes it, weakens it, sets it off, or makes it stronger; strong triggers fight
  back. One try every 30 minutes, and whoever planted it is told. Extreme sets *I can't remove them*.

## v1.28.2 · 28 November 2026

- **The safeword switch is on the popup's Access tab too.** The Me tab only shows while you are being
  hypnotized, so the button was hard to find. Access always shows it, under *Your safeword*.

## v1.28.1 · 28 November 2026

- **Your safeword on the General tab.** The settings screen now says whether your safeword is on, and
  has a button to turn it off (the same two warnings). When it is off, it says since when and who
  turned it off.

## v1.28.0 · 28 November 2026

- **Pass trigger sets on.** In the popup's Triggers tab, **teach…** offers one of your sets to someone
  in the room, and they choose to learn it, read its lines first, or say no. Or see which sets someone
  knows and ask them for one; they choose to teach it or not. Nobody learns a set without choosing to.
- **A Sets tab in settings** lists your sets, where each came from, and lets you read, rename or forget
  them.

## v1.27.0 · 28 November 2026

- **You can turn your safeword off** (asked for by a player). Type `/echs safewordoff`, or use the
  button on the popup's Me tab, and answer yes to two warnings. Your BC owner (holding your full keys)
  can also turn it off, and a full keyholder can ask you to. Once it is off, only your owner or a full
  keyholder can turn it back on, and you can't switch hypnosis off either. `/echs reset confirm` and
  switching ECHS off in your userscript manager still get you out.

## v1.26.0 · 28 November 2026

- **Trigger sets.** A hypnotist can now record the triggers they plant into a named set (popup,
  Triggers tab), and later plant the whole set in someone under them in one go, a line every 4 seconds.
  Afterwards you are told how many took. Each trigger is still planted the usual way, so the subject's
  settings decide each one.
- **New setting: Trigger sets** (Triggers tab): *Ask me each time*, *Accept them* or *Refuse them*,
  for when someone plants a set in you. Extreme sets it to Accept.

## v1.25.0 · 28 November 2026

- **"It feels real" now poses you.** Imagined bondage that would hold a pose (floor shackles spread
  your legs, an arm tie puts your arms behind you) puts you in that pose for real while it feels real.
  Needs Posture Control.
- **Imagined vibrators.** The bondage picker now offers a vibrator's modes. As a picture you only see
  it; once it feels real you feel it like the real one, changing modes, edging and all. Needs Arousal
  & Orgasm.

## v1.24.1 · 28 November 2026

- **Hearing now survives a reload or relog.** *"You hear only my voice"*, *"you hear only your name"*
  and *"my words slip past you"* used to be forgotten when the page reloaded, so you came back hearing
  everyone while everything else still held. They come back with the rest now (unless you turned
  Hearing off while away).

## v1.24.0 · 26 November 2026

- **"My words slip past you."** Said to someone under, it makes the hypnotist's lines to them land
  without being readable: their own screen shows only that something was murmured, while the room
  sees the real words. They still feel each suggestion take hold. *"You can understand my words
  again"* ends it, and so do waking and the safeword. Needs the Hearing permission.

## v1.23.1 · 26 November 2026

- **Floor shackles and other freezing items feel real now.** *"They feel real"* used to find nothing
  to hold with items whose restriction is freezing you in place (such as Floor Shackles). Now they
  hold you still, and keep you out of your wardrobe, the way the real item does. Letting go never
  takes away a *"you cannot move"* or a trance that is holding you for its own reasons.

## v1.23.0 · 26 November 2026

- **Any bondage item, with its options, as an illusion.** The popup's Suggestions tab has a bondage
  picker under Clothes: pick a body slot, any item in it (there's a search box), and its options,
  then click *type it* and press Enter. They see themselves in exactly that, and *"the ropes feel
  real"* makes it hold the way that item would. Only they see it. Works in triggers too.

## v1.22.1 · 26 November 2026

- **Naked and tied at the same time.** Seeing yourself tied no longer brings your clothes back: the
  two illusions now run together. *"The ropes are gone"* ends only the rope, *"you see yourself
  dressed"* only the undressing, and *"you can see yourself again"* both.
- **"All of this will stay with you" keeps the newest.** It holds up to 12 suggestions (was 8). When
  there are more, the oldest are left out instead of the newest, and the hypnotist is told which.

## v1.22.0 · 26 November 2026

- **"The ropes feel real."** The rope, cuffs, gag or blindfold you see yourself in are only a
  picture at first. Once the hypnotist says *"Missy, the ropes feel real"*, they hold you the way the
  real item would: no using your hands, gagged speech, a blindfold's darkness. Each needs your own
  permission for it (movement, speech, sight). *"The ropes are not real"* makes them a picture again,
  and *"the ropes are gone"* or your safeword ends it. The hypnotist is reminded of this every time.

## v1.21.0 · 26 November 2026

- **See yourself otherwise.** *"Missy, you see yourself naked"* (or topless, in your underwear,
  without your bra…) and only your own screen shows you undressed. *"Your wrists are bound in
  rope"*, *"you see yourself tied up"*, *"…cuffed"*, *"…gagged"*, *"…blindfolded"* show you rope,
  cuffs, chains, tape, a gag or a blindfold that aren't there. Everyone else sees you as you are, and
  the imagined rope doesn't hold you. *"The ropes are gone"* or *"you can see yourself again"* ends it.
  The permission *Clothing Illusion* is now called *Illusions* and covers these too.

## v1.20.0 · 26 November 2026

- **Played without ECHS? Tell your owner.** A new setting on the General tab, off unless you pick
  someone: your BC owner, your full keyholders, or both. If you log in without ECHS and something
  changes (you leave a room, a restraint or lock goes on or off, your clothes change), ECHS beeps
  them about it the next time you play with it: once when they're online, again when they're in a
  room with you. Just being offline is never reported. They need you on their friend list.

## v1.19.8 · 26 November 2026

- **"This trigger holds while you kneel."** Added to a pose compulsion, it holds for as long as you
  stay in the pose that set it off and lets go the moment you move out of it. *"While you stay like
  that"* and *"until you stand up"* work too, for any pose (arms up, all fours, legs spread…).
  Arousal repeats meanwhile, as for an item you wear.

## v1.19.7 · 26 November 2026

- **Pose compulsions.** A compulsion can now wait for you to move: *"Missy, whenever you kneel, …"*,
  or stand up, get on all fours, are hogtied, spread or close your legs, put your arms behind your
  back, raise them, hold them out, lower them, or just move. Whoever moves you counts, you
  included. ECHS moving you never does. A name (*"whenever Ivy makes you kneel"*) means only them.
  The popup's Triggers tab lists them under *whenever you kneel*.

## v1.19.6 · 26 November 2026

- **One compulsion at a time.** Release and forget used to act on every compulsion you planted at
  once. Now each one has a number, shown in the popup, on the profile's planted list and in
  */echs planted*: *"Missy, forget the second compulsion"* or *"Missy, you are released from the
  second compulsion"* acts on that one only (*"compulsion 2"* works too). The popup's chips type it
  for you. *"Forget your compulsions"* still takes all of them.

## v1.19.5 · 26 November 2026

- **"You feel a hand between your legs"** now lands between the legs, not on them.
- **A phantom touch with more after it on the same line** (*"…between your legs and you cannot
  speak"*) is no longer lost.
- For example: *"Missy, whenever anyone takes your panties off, you feel a hand between your legs"*,
  then *"Missy, this trigger holds while you are undressed"*, then *"Missy, remember trigger"*. The
  touch comes back now and then until the panties are back on.

## v1.19.4 · 26 November 2026

- **Item compulsions now work when you bind yourself.** *"Whenever anyone gags you, …"* goes off
  when you gag yourself too. A name instead of *anyone* still means only that person.
- **"You cannot take it off."** Added to an item compulsion, it holds while you wear the item, and
  meanwhile you can't remove it, struggle out of it or swap it yourself. Anyone else can still take
  it off you. The release words and your safeword end it.

## v1.19.3 · 26 November 2026

- **ECHS now uses people's nicknames everywhere,** the way the game does. *"Attempting an induction
  on bea_acct"* now says *Bunny* when that is her nickname, and so do the remote, the room list in
  commands, the trust list, and the name you're shown as when you hypnotize someone. You can still
  type either name in a command.

## v1.19.2 · 26 November 2026

- **A touch picker in the popup.** Suggestions › Touch now starts with a picker: choose who
  (them, you, or anyone else in the room), the touch, then click any body area to type the line.
  Switch it to **phantom** for a touch only they feel. Areas the game won't allow are faded.
- **"That will stay with you"** and its friends are now in the popup's Trance group.

## v1.19.1 · 26 November 2026

- **Starting an induction says one line, not two.** The extra *"Sent. Watch for what happens
  next."* is gone. If ECHS already knows they have hypnosis switched off, that's said on the same
  line.

## v1.19.0 · 26 November 2026

- **Phantom touch.** *"Missy, you feel a hand on your thigh"*, *"you feel lips on your neck"*,
  *"you feel hands all over you"*: you feel a touch nobody is giving you. Only you see it, and it
  does what a real touch would, by your own likes and dislikes in the game's settings.
- **The room only sometimes notices,** with a short reaction like *"Missy shivers, though nobody
  is touching her"*, never saying where. Off if *Others see your reactions* is off.
- Needs Arousal & Orgasm. Numbness stops it. It works in triggers too, and the popup's
  Suggestions tab lists it under Touch.

## v1.18.0 · 26 November 2026

- **Compulsions can wait for clothes coming off or going on.** *"Missy, whenever anyone undresses
  you, you are very aroused"*, *"whenever you take your bra off, …"*, *"whenever anyone puts
  panties on you, …"*: any garment, or the top, skirt, bra, panties, shoes or socks.
- **It doesn't matter who does it,** you included, unless the hypnotist names someone
  (*"whenever Ivy takes your top off"*). Wardrobe changes count.
- **"This trigger holds while you are undressed"** keeps it going until that garment goes back
  on, with the arousal coming back meanwhile, like holding while an item is worn.
- The popup's Triggers tab has a line for it under Compulsions.

## v1.17.0 · 26 November 2026

- **Choose who can hypnotize you, one person at a time.** Anyone can now be **Blocked**,
  **Normal** or **Toy**. Blocked: they can never hypnotize you, command you, plant in you, or set
  off anything planted in you, whatever your other settings say. They're only told you aren't open
  to hypnosis. Toy: toy mode for them, even when your toy mode is off. Everyone starts on Normal.
- **Blocking someone who has you under wakes you,** and every trigger they planted in you is
  forgotten. If they hold your keys, you're asked whether to take those back too.
- **The popup's Keys tab is now called Access,** and has the three buttons for everyone in the
  room, plus a folded list of people who aren't here. The settings Stats tab has them on each row,
  and `/echs access` does it by typing. Your keyholders can see the list but can't change it.

## v1.16.44 · 26 November 2026

- **Nothing changes for you.** The developer's own test accounts now see which ECHS version each
  player runs, in small text on the popup's People tab, to spot old builds when helping someone.

## v1.16.43 · 26 November 2026

- **Giving and asking for keys: one button per level.** The popup's Keys tab shows *Give keys:
  minimal · moderate · full* (and *Request keys:* the same) instead of one button that changed
  level each time you clicked it, so a second click no longer types a different level. The level
  someone holds now is highlighted. As before, nothing happens until you press Enter.

## v1.16.42 · 26 November 2026

- **"Induction time" is now "Time to go under (after you answer)"**, on the Inductions tab. It
  starts once you answer, or once the minute to answer runs out. The box says so too: *58s to
  answer. No answer counts as Ignore.* A short setting used to look as if it wasn't working,
  because the box still counted down from 60.
- **The popup's Triggers tab** puts **Triggers in you** first when anything is planted in you, and
  doesn't show it when nothing is. With nobody under you, the planting lines are folded under one
  heading, *Planting triggers (put someone under first)*: click it to read them.
- **While you are under**, the Me tab's buttons say what they do then: **Fight it**, **Let it** and
  **Drift** (they were Fight, Agree and Ignore). They type the same commands as before.

## v1.16.41 · 26 November 2026

Small fixes from a look through ECHS as a newcomer would see it:

- **The induction box** draws every line at the same size. The line about how the hypnotist's
  voice feels to you used to shrink to a third of the others; now it wraps onto two lines.
- **The ECHS popup is bigger by default** (440 × 540), so its tabs fit on one row and the long
  Suggestions and Triggers lists have more room. A size you set yourself by dragging is kept.
- **The popup's Commands tab starts with `/echs induce`**, unless someone is hypnotizing you; then
  it starts with your answers to them, as before.
- **The Planted triggers page on someone's profile** says where to act on them: the Triggers tab in
  the ECHS popup.
- **The Stats tab** no longer shows its *value* and *detail* column headings over an empty list.

## v1.16.40 · 25 November 2026

- **One word for getting rid of a trigger: forget.** It is what you say (*"forget the trigger
  sleepy time"*) and what you type (`/echs forgettrigger`), and now it is on the buttons too. On the
  Planted tab, **Purge** is now **Forget** and **Clear All** is now **Forget All**. In the ECHS popup,
  **remove** is now **forget**, and the hypnotist is told *They forgot "sleepy time"*.
- **The Depth tab uses the Permissions tab's names.** *Cannot reach the wardrobe* is now **Clothing
  Restriction**, *Cannot move* is **Movement Restriction**, *Hears only one voice* is **Hearing**, and
  so on, so you can see they are the same settings.

## v1.16.39 · 25 November 2026

- **Calmer notices for the hypnotist.** They used to read like *[[trigger] RECORDING "sleepy doll"…]*
  and *SAVED … 1 action(s): movement-block. Planted at 80 (Blank)*. Now: *[Recording "sleepy doll": say
  what it does, then "remember trigger"…]* and *[Saved "sleepy doll": you cannot move. Planted at
  Blank depth…]*, with what each part does in words. The doubled bracket is gone from every notice,
  even ones sent by an older ECHS.
- **"can't be hypnotized right now: they aren't open to hypnosis."** No capital in the middle of
  the sentence any more.

## v1.16.38 · 25 November 2026

- **The Stats tab's trust list scrolls**, with a scroll bar and the mouse wheel, instead of Prev and
  Next pages. The heading says how many people are on it.
- **Export, Import and Reset moved to the General tab**, under *Your data*. Under the Extreme lock,
  Export and Reset still work there.

## v1.16.37 · 25 November 2026

The settings screen, spread out and tidied:

- **A new General tab**, last in the column: *Release everything if you disconnect*, *Pulse when a
  command lands*, *Show others that I run ECHS*, where you see other players' spirals, and the
  popup button. They used to sit on Trance Defaults, which is now only about the trance. Only a
  **full** keyholder can change the General tab.
- **Stats is always shown.** The *Advanced* button that hid it is gone.
- **Every choice is a dropdown.** The buttons you clicked to cycle through options (attempts,
  induction time, toy mode, drop triggers, pulse colour and the rest) only went forward. Now you
  pick the one you want.
- **The Triggers tab scrolls as one page.** Its tick boxes used to sit in a small box with the
  fifth one cut off.
- **The Depth tab scrolls** instead of having Prev and Next pages.
- **Tab descriptions are shown in full**, on two lines, instead of being cut off with "…".
- **Rest the pointer on a permission's name** to see what it allows.
- **The help pages read better:** the text uses the whole width, and a page no longer breaks in
  the middle of a sentence.

## v1.16.36 · 25 November 2026

- **Keyholders see what happened.** In the popup's Keys tab, after you click one of their settings,
  the line at the bottom used to say "Asked…" and stay that way. Now it changes to their answer:
  *Done: …*, *Refused: …*, or that their ECHS didn't answer.
- **A faded box says why.** Clicking a setting your keys can't switch on now says which keys it
  needs, instead of sending a request that went unanswered.
- **You're told when you get keys.** When someone gives you keys, changes your level or takes them
  back, a line in chat says so. (They need this version too.)
- **The settings you hold keys to come first** on the Keys tab.

## v1.16.35 · 25 November 2026

- **The popup's People tab shows who can be hypnotized.** Each name now says *open to hypnosis* or
  *not open to hypnosis* (someone who hasn't set ECHS up for it, or chose Hypnotist only). Before,
  everyone looked the same until you tried. Both players need this version for the tag to show.
- **Clearer line after `/echs induce`.** It used to say "They decide how to respond, on their own
  client", even when they refused at once. Now it says "Sent. Watch for what happens next.", or, for
  someone not open to hypnosis, that it will most likely be refused.

## v1.16.34 · 25 November 2026

- **The setup summary shows everything you allow.** On "Ready to apply", the *Allowed* list was one
  line in tiny text, cut off with "…". Now each group has its own line, at the same size as the rest
  of the page, and nothing is cut off.
- **Setup says it worked.** After Apply, or after clicking one of the ready-made setups, a line in
  chat says it was applied.

## v1.16.33 · 25 November 2026

- **A compulsion that can't be set up says so once.** If what comes after *"when anyone ... you,"*
  isn't something ECHS knows, the hypnotist used to get "RECORDING", "Noted" and "Nothing after
  that could be kept", all twice. Now it's one line naming the words and saying what to do instead.
- **"remember trigger" always gets an answer.** Said with nothing being recorded, it and the trigger
  options (*"this trigger works once"*, *"this trigger holds while you wear it"*) now say
  *"Nothing is being recorded right now"* instead of nothing at all.

## v1.16.32 · 25 November 2026

- **New compulsion: "whenever anyone sucks you".** It waits for someone sucking your nipples,
  fingers or toes, the places the game lets anyone suck. *"Sucks your strap-on"* and *"sucks your
  cock"* stay their own compulsion.

## v1.16.31 · 25 November 2026

- **"Suck my cock" works.** *"Missy, suck my cock"* (or *dick*, *penis*) used the game's plain suck,
  which can't reach a penis, so nothing happened. It now uses the same act as *"suck my strap-on"*.
  The compulsion works the same way: *"whenever anyone sucks your cock"*.

## v1.16.30 · 24 November 2026

- **You can tell your triggers apart.** `/echs triggers`, Settings > Planted and the popup now show
  each trigger as one line: who planted it, what sets it off and what it does, for example
  *"Mira: when anyone kisses you → kneel · works once"*. The trigger word stays hidden unless you
  show trigger words. How strong it is moved to the details.
- **New setting: My triggers list** (Triggers tab): *Full*, *Who only* (who planted each and how
  strong, as before) or *Hidden* (only how many, and no Planted tab), if you would rather not know.

## v1.16.29 · 24 November 2026

- **The remote no longer sits on "Checking…".** If someone runs ECHS but their session status never
  arrives, the remote says so after a few seconds and offers **Check again**.
- **The popup steps aside for the induction box.** While the Agree / Ignore / Fight box is up, the
  ECHS window folds to its top bar and Safeword button and moves up out of the way. It opens again
  once you answer.
- **The Me tab during an induction** shows what you chose, with the other two answers to change it,
  instead of a *Wake* button that did nothing there. After a miss it says *missed (1 of 2)*.
- **You can change your answer between attempts.** *"/echs fight"* after a miss used to say nobody
  was attempting; now it counts for their next try.
- **"Typed. Press Enter…" goes away** once you send the line.

## v1.16.28 · 24 November 2026

- **"You feel nothing when I touch you" numbs her again.** That line started setting up a *"when I
  touch you"* trigger instead, and the hypnotist's next suggestions went into it rather than
  happening. A *"when …"* that comes after a suggestion now belongs to that suggestion. To set up a
  trigger, say the *"when …"* part first: *"Sena, when I touch you, kneel"*.

## v1.16.27 · 24 November 2026

- **Finishing a compulsion from the popup.** Clicking *when anyone kisses you* (or *whenever anyone
  gags you*) on the Triggers tab now takes you to Suggestions, and a click there **adds** what they
  will do to that line (*"Sena, when anyone kisses you, kneel"*) instead of replacing it. What a
  trigger can't hold is greyed and says why: the trance moves (sink deeper, wake up) and the commands
  aimed at you (kiss me, fuck me). Press Enter, then *remember trigger* keeps it.

## v1.16.26 · 24 November 2026

- **The Extreme warning says how long again.** Setup's Extreme warning (and a keyholder's request to
  start Extreme for you) said the lock lasts *"undefined days"*. It now says 7 days, then 30 days at
  a time, as it should. This is a fix on its own: the new features on the dev build (v1.16.8 and up)
  come to stable with the next full release.

## v1.16.25 · 24 November 2026

- **The Extreme warning says how long again.** Setup's Extreme warning (and a keyholder's request to
  start Extreme for you) said the lock lasts *"undefined days"*. It now says 7 days, then 30 days at
  a time, as it should.

## v1.16.24 · 23 November 2026

- **"Fuck me" uses the toy she has on.** With nothing named, a dildo gag goes first, then a strap-on,
  then a dildo in hand; a penis only when you say *"with your cock"* (or it's all there is).

## v1.16.23 · 23 November 2026

- **"Fuck me" in the popup, and with a dildo.** The *Suggestions* tab now has *"fuck me"* (and *hard*,
  *my ass*, *my mouth*) and *"suck my strap-on"*. She can use a strap-on, a dildo in her hand (hands
  free) or a dildo gag; say which with *"fuck me with your dildo"*, *"with your strap-on"* or *"with
  your gag"*. If she hasn't got the one you name, you're told.

## v1.16.22 · 23 November 2026

- **The item compulsions are easier to find in the popup.** They have their own line in *Triggers*
  → *Compulsions*: *"whenever anyone puts an item on you, …"*, which opens the list (gags you,
  ties your arms, locks you in chastity and the rest). And the lists open to read even when
  nobody is under you.

## v1.16.21 · 23 November 2026

- **Held item compulsions slow down.** While the item stays on, arousal comes back after 2, 2 and 2
  minutes, then 5, then every 10; an orgasm after 5, then 10, then every 20. Before, both came every
  2 minutes, which got spammy.

## v1.16.20 · 23 November 2026

- **Item compulsions can hold while the item is on.** Add *"Missy, this trigger holds while you
  wear it"* when planting one: *"whenever anyone gags you, you are very aroused"* then holds for as
  long as the gag stays on, keeps her aroused (arousal and orgasm repeat every 2 minutes), and lets
  go when it comes off. The release words and the safeword still end it any time. It's in the popup.

## v1.16.19 · 23 November 2026

- **Chastity, plugs and vibes.** Three more things a compulsion can wait for: *"whenever anyone
  locks you in chastity, …"* (any chastity item: belt, cage, bra, shield), *"whenever anyone plugs
  you, …"* (a butt plug or tail) and *"whenever anyone puts a vibrator in you, …"* (a vibe, egg or
  dildo). All three are in the popup's list.

## v1.16.18 · 23 November 2026

- **"Suck my strap-on."** *"Missy, suck my strap-on"* (or *"suck on Ivy's strap-on"*) has her suck
  the strap-on you're wearing; she needs her mouth free. And a compulsion can wait for it: *"Missy,
  whenever anyone sucks your strap-on, …"*, also in the popup's list.

## v1.16.17 · 23 November 2026

- **"Missy, fuck me."** With *Made to Act* she uses her strap-on on you: slowly, in the pussy, unless
  you say *hard* (or *rough*, *fast*) or name her ass or mouth. *"Fuck Ivy"* works too with *Made to
  Touch Others*. Without a strap-on on, it's refused and you're told why. Being tied up doesn't stop
  a worn strap-on.
- **"rides you" is gone again.** The game has no activity for it, so it could never go off.

## v1.16.16 · 23 November 2026

- **"When anyone fucks you" and "rides you".** *"Missy, whenever anyone fucks you, you are very
  aroused"* waits for someone penetrating her with a strap-on or anything else the game allows
  (pussy, butt or mouth). It's in the popup's list.

## v1.16.15 · 23 November 2026

- **Compulsions that wait for an item.** *"Missy, whenever anyone gags you, you are very aroused"*
  now works, as do *blindfolds you*, *collars you*, *ties your arms*, *ties your legs*, *ties you up*
  (any restraint) and *locks something on you*. They're in the popup's list too. It counts items
  put on through the game's item menu; clothing doesn't count yet.

## v1.16.14 · 23 November 2026

- **The Stats tab's "last" date is right now.** Each person shows the date they last interacted with
  you directly: a whisper, a line with your name in it, or an induction. Someone only chatting in the
  same room no longer counts, and trust fading no longer resets everyone to "just now". People you
  haven't interacted with since this update show a dash until next time.

## v1.16.13 · 22 November 2026

- **Reactions: a trigger word that switches something on.** Plant *"sensitive"* with a
  *whenever* line in it: *"Missy, your trigger word is sensitive"*, *"Missy, whenever anyone gropes
  you, come for me"*, *"Missy, remember trigger"*. Groping does nothing until someone says
  "sensitive"; then every grope makes her come, until the word lets go (her trigger duration, a
  release, or the safeword). One word can carry several reactions. On the popup it's in *Shape it*.

## v1.16.12 · 22 November 2026

- **"Whenever…"** *"Missy, whenever anyone gropes you, come for me"* now plants a compulsion that
  works every time. So does *"every time Ivy comes in, …"*. Before, ECHS didn't know "whenever",
  so she came on the spot and nothing was planted.
- **All on one line.** *"Missy, when anyone gropes you, come for me, this trigger works every
  time"* now works, the same as saying the last part on its own line.

## v1.16.11 · 22 November 2026

- **Instant actions.** Making someone cum, undressing them or setting their arousal is over the
  moment it lands, so a trigger that only does those no longer "holds" them for minutes after.
  A one-time one is gone at once, `/echs forgettrigger` works on it straight away, and there is no
  "loosens on its own" message long after the fact. A trigger that also does something lasting
  (*you cannot move*) still holds for its time. The popup and help mark the instant lines.
  Thanks to the player who suggested it.

## v1.16.10 · 22 November 2026

- **Releasing a compulsion.** *"Missy, you are released from the compulsion"* lets go of a
  compulsion holding her, as *"you are released from sleepy time"* does for a word. *"Missy,
  forget your compulsions"* removes your compulsions but keeps your trigger words. The one who
  planted it can release it, and so can whoever set it off (the one who groped you, say) while
  it holds you. Only the one who planted it can remove it.
- On the popup, a compulsion you planted now has **release** and **remove** buttons, which type
  those lines for you.

## v1.16.9 · 22 November 2026

- **"When anyone kisses you…"** A compulsion can now wait for something done to you: *"Missy,
  when anyone kisses you, you will blush"*, or *"when Ivy spanks you, …"*, or *"when I tickle
  you, …"*. It can wait for a kiss, touch, hug, pet, spank, slap, tickle, pinch, grope, lick, bite
  or kick, your hair being pulled, or anything at all. The full list is on the wiki's Triggers page.
- **The popup's Triggers tab** now shows the planting lines, compulsions included, even when
  nobody is under you (greyed, so you can read them first). It also has a *works every time* line,
  and *when anyone … you* opens the list of what they can do: click one and it types the start.

## v1.16.8 · 22 November 2026

- **"Using ECHS since".** Your Stats tab now shows the date you started using ECHS, next to your
  experience. It counts from your last reset, and only you see it. If you had ECHS already, it
  starts from the first time you look.

## v1.16.7 · 22 November 2026

- The note ECHS shows when this update reaches you, summing up v1.15.0 to v1.16.6 below.

## v1.16.6 · 22 November 2026

- **A hypnotist can't keep inducing while being hypnotized.** If someone starts hypnotizing a
  person who is still in the middle of hypnotizing you, their induction on you ends, and you're
  told. It doesn't use up one of their tries. A trance that has already taken hold carries on as
  before. Both of you need this version or newer.

## v1.16.5 · 22 November 2026

- **More ways to move.** Under *Made to Act*, a hypnotist can now say *"wiggle your hips"*,
  *"shake your breasts"*, *"sway your hips"*, *"nod"*, or *"struggle"* (only while tied up). Each is
  the game's own action, done by the one under, and can be repeated or put in a trigger.
- **Sounds through a gag.** While gagged: *"moan"*, *"whimper"*, *"groan"*, *"giggle"*, *"growl"*
  and *"mumble"*.
- **More to do to someone else:** *"hug Ivy"*, *"nuzzle me"*, *"kick Ivy"*, *"grab Ivy by the
  collar"*, *"cover my mouth"* (or *"hand gag Ivy"*) and *"peck my hand"*. The same rules as
  *"kiss Ivy"*: anyone but the hypnotist also needs *Made to Touch Others*, and their own game
  settings decide.
- **More faces:** *"frown"*, *"look sad"*, *"wince"*, *"raise your eyebrows"*, *"raise an
  eyebrow"*, *"furrow your brow"*, *"drool"* and *"cry"*. *"Dry your eyes"* takes the tears and
  drool away, and *"relax your face"* everything.
- All of these are on the ECHS popup's suggestion lists too.

## v1.16.4 · 22 November 2026

- **Anyone with your full keys can ask to take back another keyholder's keys.** You get a popup and
  nothing changes unless you accept. Your BC owner (with your full keys) still doesn't need to ask.

## v1.16.3 · 22 November 2026

- **Extreme from a keyholder.** Someone with your full keys can ask to put you under Extreme, or to
  extend it by 30 days. You see the whole Extreme warning in a popup, and nothing happens unless you
  accept.
- **The keys lock.** Locks who holds your keys: you can't give or take back keys while it holds. Your
  BC owner, if they hold your full keys, can set it without asking; anyone else with your full keys
  has to ask. Any full keyholder can lift it, and it ends on its own after 7 days without whoever set
  it in a room with you.
- **Your owner manages your keyholders.** Your BC owner, if they hold your full keys, can take
  anyone else's keys back without asking. You're told each time.

## v1.16.2 · 22 November 2026

- **Full keys reach further.** Someone holding your **full** keys can now also set your Triggers tab
  choices (who else can fire your triggers, how long they last, how fast they fade, drop triggers),
  how fast trust fades, and your Depth tab (how deep each thing needs you, and the choices under
  it). Minimal and moderate keys can't. You're told every change, as before.
- On their side, the Keys tab shows these under **Triggers**, **Stats** and **Depth**; Depth and
  Stats start folded. Numbers change with step buttons.
- **Full keys see what is planted in you**, and can remove a trigger only if you trust them more
  than whoever planted it. Never one you planted yourself, never one holding you, never under your
  Extreme lock. The word is shown only to whoever planted it, unless you show yourself your words.
- **The keyholder lock.** Someone with your full keys can ask to lock your settings; you get a popup
  and nothing locks unless you accept. While it holds, only your keyholders can change your settings,
  and any of your full keyholders can unlock them. It ends on its own if the one who locked it hasn't
  been in a room with you for 7 days. The safeword, switching ECHS off and `/echs reset confirm`
  always work.

## v1.16.1 · 22 November 2026

- **Ask for someone's keys.** On the Keys tab, **Request keys** (or `/echs keyholder request <name>
  <level>`) asks them for their keys. They get a popup to accept or decline; no answer in 30 seconds
  is a no. Nothing changes unless they accept, and the same person can ask again only after a few
  minutes. Both of you need this version or newer.

## v1.16.0 · 22 November 2026

- **Three levels of keys.** *take* and *grant* are now **minimal**, **moderate** and **full**:
  - **minimal**: they can only switch things off.
  - **moderate**: they can also shape your trance: your Trance Defaults and Awareness, the screen
    effect and eyes, induction time and how deep "sink deeper" goes. They still can't open new
    permissions, triggers, toy mode or auto-answer.
  - **full**: everything they can reach.
- **Your keyholders moved over:** *take* became **minimal** and *grant* became **moderate**. If you
  want someone to have full keys, give them again.
- **New buttons on the Keys tab.** One **Give keys** button per person; click it again for the next
  level. **Take keys back** removes someone. `/echs keyholder add <name> full` (or `minimal`,
  `moderate`) does the same by typing.

## v1.15.3 · 22 November 2026

- **Trigger words in OOC show as typed.** A trigger never fires from something said in brackets,
  and now it isn't hidden as "..." there either. Said in character, it is still hidden as before.

## v1.15.2 · 22 November 2026

- **"Days ago" on your trust list is back to how it was.** The v1.15.1 change didn't work as
  intended, so it has been taken out. The clearer directions to your settings stay.

## v1.15.1 · 22 November 2026

- **"Days ago" on your trust list is right now.** On the Stats tab, each person's "3d ago" is when
  you last did something together. It used to jump back to "just now" whenever trust slowly faded.
- **Clearer directions to your settings.** The first-time notice and the wiki now say to click the
  round spiral button in the room and then the gear (or Preferences > Extensions > ECHS Hypnosis).
  They used to point at a spiral on your own profile, which isn't there.

## v1.15.0 · 21 November 2026

- **ECHS tells you when it updates.** The first time you load a new version, a beep pops up with a
  short note on what changed; click it to open the full list. The same note stays in your chat with
  a *What's new* link, so you can read it later. Only you see it, and only once per version.

## v1.14.1 · 21 November 2026

- **Keyholders can change your spiral and your induction settings too.** On the **Keys** tab, a
  keyholder now also sees everything on your **Inductions** tab (attempts, induction time, your
  automatic answer, when you're away, toy mode and who it's for, how deep "sink deeper" goes) and
  your Trance Defaults choices: the screen effect (none, grey fade or the spiral), your eyes and eye
  colour while under, and the pulse colour. *take* can only switch them off (None, Unchanged, Ask
  me, Refuse, toy mode Off, Never deeper); *grant* can pick any of them. You're told every change,
  as before.

## v1.14.0 · 21 November 2026

- **Keyholders.** You can now let someone change your ECHS settings for you: anyone you name with
  `/echs keyholder add <name>`, and your BC owner if you allow it. *take* lets them only switch
  things off; *grant* lets them switch things on too. They reach the Permissions, Trance Defaults,
  Awareness and Triggers tick boxes, from the popup's new **Keys** tab, while you're in a room
  together. It works even under your Extreme lock, and a keyholder can end the lock for you. You are
  told every change, and nobody holds your keys until you choose.

## v1.13.6 · 21 November 2026

- **No more "RC".** Your version now shows as just the number, such as *v1.13.6*. If you use FUSAM's
  dev channel, it shows a **D** after it, so you can tell a dev build apart at a glance.

## v1.13.5 RC · 21 November 2026

- **"Take a sip."** A hypnotist can now say *"Missy, take a sip"* (or *"have a drink"*, *"sip your
  drink"*, *"drink up"*) and she sips the drink in her hand. It needs **Made to Act**, and a glass or
  mug in her hand with her hands and mouth free. A crafted ECHS drink works as usual. It's also on
  the popup's Touch list.

## v1.13.4 RC · 21 November 2026

- **A gear on the ECHS popup** takes you straight to the ECHS settings.

## v1.13.3 RC · 21 November 2026

- **Less spam while denied.** Held at the edge by *"you cannot cum"* while wearing something that
  keeps arousal up, you and the room were told every minute. Now the room is told once, and you are
  told again less and less often: after 2 minutes, then 4, 8, and at most every 15 minutes. Five
  quiet minutes and it starts over.

## v1.13.2 RC · 21 November 2026

- **The ECHS popup can be resized.** Drag its bottom-right corner; it remembers the size, as it does
  where you put it. Double-click its title bar to put it back to the normal size.

## v1.13.1 RC · 21 November 2026

- **"When you wake" triggers go off after any trance.** A trigger such as *"when you open your
  eyes, take something off"* only went off after a trance with whoever planted it, so it seemed
  not to work when someone else had you under. It now goes off whenever you wake from a trance,
  whoever put you under. Your safeword still clears it.

## v1.13.0 RC · 21 November 2026

- **The ECHS popup.** In a chat room, a round spiral button on the left opens a small window you can
  drag anywhere. It types into your chat box for you, so you don't have to remember the wording;
  nothing is sent until you press Enter.
  - **People:** everyone in the room running ECHS. Click a name to start an induction.
  - **Suggestions,** while someone is under you: everything you can say, in groups, typed with their
    name. What they haven't allowed is faded, and what needs them deeper is marked.
  - **Me,** while someone is hypnotizing you: Agree, Ignore or Fight, and Wake, Stay or Fight while
    you are under, with your depth.
  - **Triggers:** how to plant and shape one, the ones you planted (say it, release, remove), and
    the ones in you.
  - **Commands:** every `/echs` command.
  - The red **Safeword** button at the bottom always works, at once.
  - It's on for everyone; turn it off under Trance Defaults, **ECHS popup in rooms**. Unticking
    **Show others that I run ECHS** keeps you off other players' People list.

## v1.12.9 RC · 19 November 2026

- **Less traffic to the game server.** When ECHS saved your settings several times in a row (a
  trigger going off, a face command, old triggers being cleared out), it sent each save to the
  server separately. They now go as one, so your chat isn't held up behind them. Nothing about
  what is saved has changed.

## v1.12.8 RC · 19 November 2026

- **A long trust list no longer jams the game.** With trust set to fade and many people on your
  list, opening the Stats tab sent the game one save for every person at once. The game sends only
  a few messages a second, so your chat and clicks were stuck behind them, sometimes for minutes.
  It is now one save, and the [x] to forget someone works straight away again.

## v1.12.7 RC · 19 November 2026

- **The spiral is back on other players' profiles.** The game's latest update redrew the profile
  screen, which hid the ECHS spiral and made its panel open behind the profile. The spiral now sits
  with the game's own buttons on the profile, and the panel opens in front.

## v1.12.6 RC · 15 November 2026

- **The in-game help is up to date.** It told hypnotists to click an "H" icon; the icon is a spiral.
  It also now says a suggestion takes hold 2 to 5 seconds after it is said, how to let someone touch
  themselves again, who a trigger can be opened to (owner, lovers, friends), and that the
  hypnotist's roleplay during the induction counts toward the roll.

## v1.12.5 RC · 14 November 2026

- **Belly and all fours are really held now.** With *"no one can move you"*, another player could
  still put you on all fours or on your belly. The game delivers those moves in a way ECHS wasn't
  watching. It is now.
- **No more repeating messages.** After someone stopped trying to move you, *"does not budge"*
  could keep appearing every few seconds. The same move is now announced once; trying it again is
  still stopped, just without the message.

## v1.12.4 RC · 14 November 2026

- **Belly and all fours are held too.** Some ways of moving you send your pose along with your
  whole outfit instead of on its own, and those slipped past *"no one can move you"* (and your own
  hold, for moves of your own). They're caught now.

## v1.12.3 RC · 14 November 2026

- **Undoes 1.12.2.** With *"no one can move you"*, some moves were being stopped without a word,
  and the person moving you could see you in the new pose on their screen. Back to how 1.12.1
  behaved: every attempt is stopped, the room is told you didn't budge, and their screen is put
  right.

## v1.12.2 RC · 14 November 2026

- **"Does not budge" only when someone really tried.** While you were held with *"no one can move
  you"*, the room could be told you didn't budge when nobody had touched you, because another
  add-on on your own game was nudging your pose. Those nudges are still stopped, just quietly now.

## v1.12.1 RC · 14 November 2026

- **When "no one can move you" stops someone, the room is told.** Another player's add-on can
  announce the move (*"Biker raises Missy's hands"*) before it reaches you, so the room thought it
  worked. Now your character answers with *"Missy does not budge: her body stays exactly where it
  was."*, and everyone's screen is put back to your real pose. Turn off *Others See Your
  Reactions* if you'd rather the room heard nothing.

## v1.12.0 RC · 14 November 2026

- **"You cannot move" no longer stops other people adjusting you.** While you're held, you still
  can't change your own pose, leave or walk, but anyone else can now move you as usual. Before,
  their change was undone and you were told *you* had tried to move.
- **New: "no one can move you."** The hypnotist can hold you harder with *"no one can move you"*,
  *"you cannot be moved"*, *"you are frozen solid"* or *"you are a statue"*. Then nobody else can
  change your pose either, and you're told *"Someone tries to move you…"* when they try. The
  hypnotist's own pose commands still move you, and *"you can move again"* ends either hold.
- **New trance setting: "…and no one else can move you either."** On the Trance Defaults tab, under
  Cannot Move. Tick it if you want the trance itself to hold you the harder way. It starts off.

## v1.11.1 RC · 14 November 2026

- **Sight commands work again.** *"Your vision is dimming"*, *"you can barely see"* and
  *"you cannot see"* were heard but did nothing, and the hypnotist was told they did not land.
  They now darken your screen as they should, still within your own Sensory Deprivation setting.

## v1.11.0 RC · 11 November 2026

- **The hypnotist can now change your face.** With Posture Control ticked, while you are under:
  *"close your eyes"*, *"open your mouth"*, *"stick out your tongue"*, *"let your tongue hang out"*,
  *"bite your lip"*, *"smile"*, *"grin"*, *"smirk"*, *"pout"*, *"moan for me"*, *"blush"*,
  *"eyes wide"*, *"your eyes glaze over"* and *"hearts in your eyes"*. Everyone in the room sees it.
- **It lasts until it is let go or you wake.** *"Relax your face"* puts all of it back,
  *"open your eyes"* and *"close your mouth"* put back just that part, and waking or your safeword
  puts everything back. If you have spiral eyes on, opening your eyes brings the spirals back.
- **A trigger can change your face too,** like any other suggestion.

## v1.10.2 RC · 11 November 2026

- **Spirals now hide every eye shadow, Wings included.** Some eye shadows, like Wings, have a line
  the game will not fade out, so they stayed on. Those are now taken off while you are under and put
  back exactly as they were when you wake, crafted name and all.

## v1.10.1 RC · 11 November 2026

- **Fewer eye choices, and spirals look cleaner.** *Eyes while under* is now Dazed, Spirals or
  Hearts (Daydream and the second hearts are gone; if you had Pink hearts you now have Hearts).
  With Spirals, your eye shadow is hidden while you are under and comes back when you wake.

## v1.10.0 RC · 8 November 2026

- **Your eyes can change when you go under.** Two new choices on the Trance Defaults tab, both off
  unless you pick them: **Eyes while under** (Dazed, Spirals, Daydream, Hearts or Pink hearts) and
  **Eye colour while under** (Grey, Pink, Purple or Blue). Everyone in the room sees it, and your
  eyes go back to how they were when you wake, even if the game closed while you were under.

## v1.9.1 RC · 8 November 2026

- **Screen effect is now one choice.** On the Trance Defaults tab, *Screen Fade* and the spiral tick
  box are replaced by a **Screen effect** dropdown: *None*, *Grey fade*, or the spiral at *light*,
  *medium* or *heavy*. If you had ticked the spiral, you now have the medium one.
- **The spiral is lighter to start with, and flashes.** Light and medium are paler than before
  (heavy is the old strength). A command now gives the spiral a quick flash instead of a slow swell.

## v1.9.0 RC · 8 November 2026

- **A spiral instead of the grey fade.** Tick *Screen Fade as a turning spiral* on the Trance
  Defaults tab and, while you are under, a spiral in your pulse colour turns slowly over the room
  instead of the grey wash. When a command lands it swells brighter for a moment, in place of the
  glow at the edge of the screen. It is off unless you turn it on, and only you see it.

## v1.8.0 RC · 8 November 2026

- **Friends can fire your triggers.** A new choice, *Owner, Lovers and friends*, sits between Lovers
  and whitelist in who can fire your triggers, and in who toy mode is for. It reads your BC friend
  list. The whitelist choice and the ones above it now include your friends too.
- **If you had chosen whitelist, check it.** So that nobody's choice quietly grows, anyone set to
  whitelist (for triggers or for toy mode) has been moved to the new friends choice. Pick whitelist
  again on the Triggers or Inductions tab if you want it back.
- A hypnotist planting a trigger can now say *"your friends can use it"*.

## v1.7.3 RC · 8 November 2026

- **A smaller label on the ECHS spiral.** Hovering it now shows just the ECHS version, in small
  text, without the person's name, since the spiral is already over them.

## v1.7.2 RC · 8 November 2026

- **BCT users: the ECHS spiral follows BCT's "icons only on hover" setting.** With it on, the spiral
  shows only while your mouse is over the top of a character, like every other icon there.
  `/echs icons` now says so when that is why you can't see it.

## v1.7.1 RC · 8 November 2026

- **If the ECHS spiral doesn't show, `/echs icons` says why.** It reports whether the spiral is being
  drawn on your screen, your two icon settings, and which players in the room ECHS has heard from.

## v1.7.0 RC · 8 November 2026

- **See who else runs ECHS.** In a room, a small spiral now shows over each player who runs ECHS.
  Hover it to see their name and ECHS version. It sits in a gap between Bondage Club's own icons
  and other add-ons' icons; Bondage Club's hide-icons button hides it too.
- **Your choice, both ways.** On the Trance Defaults tab, **Show others that I run ECHS** (on unless
  you untick it) decides whether others see yours, and **ECHS icons over others** decides where you
  see theirs: in the top row, below it on the left if another add-on's icon covers it, or not at all.

## v1.6.0 RC · 8 November 2026

- **Choose how long an induction takes.** The Inductions tab has a new **Induction time** setting:
  60 seconds (the usual), 45, 30, 20 or 10. It is how long anyone gets to put you under before it
  lands or misses, and the hypnotist's countdown shows your time.
- **Toy mode now takes an induction too.** Instead of dropping you at once, it runs your induction
  time first, so to the hypnotist and the room it looks like any other induction. Then you go under
  with no roll, as before. The safeword stops it at any point.

## v1.5.2 RC · 8 November 2026

- **Commands said together take hold one at a time.** Say two or three commands in a row and each
  now waits its own 2 to 5 seconds after the one before it lands, instead of landing almost on top
  of it.
- **The planted list no longer says someone "answered just now" when they have left.** Ask about
  someone who isn't in the room and the list is marked as the last one you were given, with its date.

## v1.5.1 RC · 8 November 2026

- **A pose your bondage blocks no longer happens behind your back.** If you were told to kneel (or
  to take any other pose) while tied in something that stops it, the room could be told you knelt
  when you hadn't, and then you would drop to your knees the moment the restraint came off. Now the
  command simply doesn't land. A trigger that goes off by itself tells only you, once; a command
  someone says aloud shows the room you trying and failing.

## v1.5.0 RC · 5 November 2026

- **Search your trust list.** The Stats tab now has a **Find** box. Type part of someone's nickname,
  account name or member number and the list narrows as you type. Someone you last saw before this
  update can only be found by the one name saved for them, until you next see them.
- **Remove someone from the list with a click.** Each person on the Stats tab now has an **[x]**. It
  asks first, and a second click deletes their trust for good.

## v1.4.4 RC · 5 November 2026

- **Refusals only tell you to go deeper when that would help.** "Take them deeper first" now shows
  only if the subject has opened that feature to arousal, where going deeper counts. For anything
  that goes by earned depth, it no longer sends you off to try "sink deeper".

## v1.4.3 RC · 5 November 2026

- **Clearer refusal for triggers, carried suggestions and the clothing illusion.** These go by how
  deep someone's trust has earned, not how deep they are now. When the two differ, the refusal now
  shows both, for example *"at 90 [Blank] but only 44 [Entranced] earned"*.

## v1.4.2 RC · 5 November 2026

- **The command pulse is slower**, about two seconds from start to finish.
- **Pick your own pulse colour.** On the Trance Defaults tab, **Pulse colour** now has a **Custom**
  choice, with a box for a hex colour code like `#FF69B4`, the kind the game's colour picker uses.

## v1.4.1 RC · 5 November 2026

- **The command pulse is easy to see now.** It was too faint to notice. It's now a wide glow around
  the room view with a light wash of colour across it, and it lasts a little longer. You can still
  change its colour or turn it off on the Trance Defaults tab.

## v1.4.0 RC · 5 November 2026

The Extreme setup and lock are stronger. Your safeword works as always, and anyone already on an
Extreme lock keeps the settings they chose; only the lock's own rules below change for them.

- **Under the Extreme lock, triggers can only be added.** New ones can still be planted, but the
  hypnotist who planted one can no longer remove it until the lock ends, and they are told why when
  they try. They can still release one that is holding you.
- **Trances last longer under the lock.** You are asked whether to stay under after 60 minutes
  instead of 30, and staying gives another 60. If you don't answer, you still wake.
- **Carried suggestions stay under the lock.** `/echs carry drop` is refused.
- **The numbers are hidden under the lock.** Trust and experience leave the Stats tab,
  `/echs chance`, `/echs skill` and `/echs gates` are refused, and `/echs session` says you are under
  without saying how deep.
- **You can't pose yourself out of it.** `/echs kneel` and `/echs stand` are refused under the lock.
- **Choosing the Extreme setup now also** lets anyone not on your blacklist put you straight under,
  counts drinks and cigarettes as well as arousal, and freezes your view of your clothes in trance.

For everyone:

- **Commands take a moment to land.** A spoken command now takes hold 2 to 5 seconds after it is
  said, like words sinking in, always in the order they were said. Waking, releasing and the
  safeword never wait.
- **A pulse when a command lands.** A soft glow around the room view when a command takes hold or a
  trigger fires, so your eyes have something to follow. It's on by default; you can turn it off or
  change its colour on the Trance Defaults tab.
- **Hypnotists can list what they planted.** `/echs planted <name>`, or the new **Planted triggers**
  button on someone's spiral panel, shows the triggers you put in them, how they stand and what
  they do. Someone not in the room shows your last notes on them.
- **The spiral panel is simpler.** It now has the hypnotize or wake button and the new list. The old
  Movement, Clothing and Kneel buttons were left over from testing and are gone; say it instead.
- **A trance no longer cuts a trigger short.** If a trigger was holding you when you went under, it
  now keeps holding after you wake and finishes its time. Your safeword still clears everything.
- **A "when someone comes in" trigger no longer announces you when you're tied up.** If bondage
  stops the pose it asks for, the room used to see you try every single time. Now the room sees
  nothing, and you are told once, privately, along with how to remove it.

## v1.3.0 RC · 2 November 2026

- **Hypnotists can take a trigger back.** Say *"Missy, forget the trigger sleepy time"* to remove
  one you planted for good, or *"Missy, forget every trigger I gave you"* to remove all of yours,
  including "when someone comes in" and "after you wake" ones. Only the person who planted a
  trigger can remove it, and the subject doesn't need to be in trance. If it is holding them, it
  lets go first. The subject is told something set in them is gone, but not the word.

## v1.2.2 RC · 2 November 2026

- **"You are released from <trigger>" works every time.** If you had a "when someone comes in"
  or "after you wake" trigger, naming another trigger could let go of the wrong one, so the one
  you named kept holding. Releasing a trigger in the first few seconds after it fired also let
  the rest of it land anyway, or let a repeated phrase keep being said. Both are fixed.
- **A release line never sets the trigger off.** Some release lines that mentioned more than one
  person fired the trigger they named instead of releasing it.
- **The hypnotist is told what happened.** After a release you hear whether it let go, whether it
  wasn't holding them, or that nothing by that name is planted (for example, a typo).
- **New trigger words can be planted next to a "when" trigger.** Having one planted made every new
  trigger word get refused.

## v1.2.1 RC · 2 November 2026

- **"Strip" takes off everything it should.** Undershirts and bodysuits were never removed
  before, and now they are. Jackets and hoodies, clothing accessories, corsets, garters and
  single socks come off too. So do the extra clothing slots from the Echo clothing add-on
  (*Cloth 2*, *Bottom 2*, *Bra 2*, long sleeves and the rest). Shoes now come off before socks.
  Hats, glasses, masks and jewellery still stay on.

## v1.2.0 RC · 2 November 2026

- **Stay under longer if you want to.** When a trance's 30 minutes are up, a box asks whether you
  want to stay under for another 30. Click **Stay under** (or type `/echs stay`) to keep going, or
  **Wake up** to end it. If you don't answer within a minute, you wake, just as before. The
  hypnotist is told that you're being asked, and told if you choose to stay.

## v1.1.1 RC · 1 November 2026

- **More ways to end a follow.** As well as *"you can leave"*, the hypnotist can now say
  *"stop following me"*, *"quit following me"*, *"don't follow me"*, *"no more following"* or
  *"you don't need to follow me"*. *"Stop following me"* also works during a walking trance, where
  a plain *"stop"* still brings the subject back to full trance.

## v1.1.0 RC · 1 November 2026

- **Follow works now, with no leash needed.** When a hypnotist says *"follow me"* and it lands,
  they are told so, and when they leave the room the game brings the subject along. There is no
  leash or collar to put on and no **Hold Leash** button to click any more. Before, the subject
  only became leashable and nothing said what to do next, so most of the time nobody followed.
  While the hypnotist is in the room, the subject cannot walk out on their own. *"You can leave"*,
  waking, or the safeword ends it.
- **Both of you need ECHS for follow.** If the hypnotist doesn't run it, the subject is told the
  pull cannot take them anywhere.
- **Follow tells you when it can't work.** If the subject has switched off the game's own setting
  that lets others leash them, or the room blocks leashing, the phrase does not land and the
  hypnotist is told why.

## v1.0.1 RC · 28 October 2026

- **ECHS only ever runs once.** This gets ECHS ready for FUSAM, the add-on manager. If you load
  ECHS two ways at once, for example the Tampermonkey script *and* FUSAM, only the first one starts.
  Before, both copies would run, and things could happen twice (a drink counted double, for one).
  You only need one way of loading ECHS.

## v1.0.0 RC · 28 October 2026

- **ECHS 1.0, release candidate.** This is the build we intend to call 1.0. Your chat line and the
  settings title now read **v1.0.0 RC**. If nothing serious turns up, the "RC" comes off. If
  something needs fixing first, the fixes arrive as 1.0.1, 1.0.2 and so on. Updates keep arriving
  on their own, as before.
- **Everything now says `/echs`.** The in-game help, the command menu, the welcome line and every
  message ECHS prints name `/echs` instead of the old name. Nothing else changed, and the commands
  you're used to still work exactly the same.

## v0.101.0 · 28 October 2026

- **Drinks and cigarettes.** A crafted drink or cigarette can now make you easier or harder to
  hypnotize for a while. Put `[echs:relax]` or `[echs:stimulate]` in the item's name or
  description when you craft it.
  - **A drink** (Filled Glass or Mug) takes effect each time someone sips it to you. Your own sips
    count too.
  - **A cigarette** works while it's in your mouth. It is gentler than a drink.
  - It adds to arousal, wears off on its own, and never changes your trust in anyone.
- **It is off until you turn it on.** On the Depth tab, set **Chemicals count** to *Arousal +
  drugs* or *Drugs only*. Until then, a tagged drink tells you it did nothing and why.
- Type `/echs drugs` to see how relaxed or stimulated you are. The safeword clears it at once.
- The wiki has a new **Drinks and Cigarettes** page.

## v0.100.6 · 3 October 2026

- **The wiki is brought up to date.** Nothing in the game changed. Newly written up:
  - what happens when the hypnotist leaves the room;
  - that a trigger holding you survives a refresh;
  - giving several people commands in one line;
  - that an arousal stutter doesn't break a command;
  - the extra freeze and denial wordings;
  - that ((double parentheses)) count as out of character too.
- The wiki now shows only `/echs` commands.

## v0.100.5 · 3 October 2026

- **The backup download works again.** ECHS loads from GitHub, and if GitHub can't be reached it
  falls back to a second site (jsDelivr). That backup had been stuck handing out v0.98.4 since
  v0.99.0. It now asks for the exact version your loader is, so it can't fall behind like that.
  Nothing changes if GitHub works for you, which is almost everyone.

## v0.100.4 · 2 October 2026

- **Being bound by something else no longer reads as hypnosis.** If another add-on or item froze
  you, ECHS could block touching yourself and say *"Your hand doesn't move"*, even with no
  hypnosis going on. Now only a freeze ECHS put on you itself does that. The same goes for poses
  being held, the undress refusal, and the wardrobe message.
- A trance resumed after a reconnect keeps holding you exactly as before.

## v0.100.3 · 2 October 2026

- **Whispers don't need the subject's name any more.** Whisper *"kneel"* to someone you have under
  and it works like *"Missy, kneel"*. Lines said out loud still need the name, so ordinary room
  chat stays harmless, and anything in (parentheses) is still out of character and never a command.

## v0.100.2 · 2 October 2026

- While your settings are locked, you can now turn the pages of the Depth tab to read every
  feature's depth. Before, only the first page could be seen.

## v0.100.1 · 2 October 2026

- In setup, the **Next** and **Apply** buttons now turn white once you have picked an answer, like
  the other buttons, so it is obvious they are ready. Before an answer is picked, Next is a darker
  grey.

## v0.100.0 · 2 October 2026

- **A new Inductions tab.** How someone gets you under now has its own tab, right after
  Permissions. It holds:
  - how many tries they get;
  - your automatic answer;
  - what happens while you're away;
  - toy mode, and who it's for;
  - how far "sink deeper" can take you, which moved here from the Depth tab.
- **Permissions is easier to scan.**
  - Hypnosis Enabled and the settings lock stay at the top, always in view.
  - The rest are grouped under Body, Voice & senses, Touch & arousal, and Mind.
  - Made to Touch Others sits under Made to Act, and is greyed until Made to Act is ticked.
- Nothing you had set has changed; only where it's shown.

## v0.99.0 · 2 October 2026

- **A new setup.** The four templates have been redone and each applies with one click:
  - **Hypnotist only:** nobody can hypnotize you.
  - **Light / safe:** poses and being held still, and a trance never silences you.
  - **Balanced:** adds speech, touch, undressing, arousal, the wardrobe lock, and triggers from
    people close to you.
  - **Extreme:** everything on, every depth set to 20, and it locks your settings (below).
- **Five new setup questions** instead of the old ones: your role, how attempts are handled, what
  physical commands you allow, your senses, and triggers.
- **Every page of setup has a Cancel button** that changes nothing.
- **Extreme now asks first, and locks your settings.** After you confirm, your settings are
  read-only for a week, then 30 days at a time if you choose. `/echs safeword` always ends a trance,
  and `/echs reset confirm` unlocks early but erases your trust, triggers and stats too.
- Choosing Extreme before this update does not lock anything; only choosing it in the new setup
  does.

## v0.98.4 · 2 October 2026

- **How deep each feature needs you to be is now a number from 0 to 99**, set on the Depth tab.
  Type it in, or use the -5 and +5 buttons; the tier it falls in is shown beside it, like
  *45 [Entranced]*. Any depths you had already chosen carry over exactly: Drifting becomes 0,
  Yielding 20, Entranced 40, Deep 60, Blank 80. (The setup's "easy" answer and the Extreme preset
  set everything to Drifting, so those show as 0.)
- When a hypnotist is told something is too deep for you, they now see both numbers, like
  *needs 60 [Deep], at 45 [Entranced]*.
- **Locked settings are easier to read.** While a session locks your settings, the screen shows a
  yellow *Read-only* banner across the top. You can still look through every tab; nothing changes.
- **The trust list shows people by the name they go by**, their nickname if they have one, with
  their member number after it: *Ivy (#123456)*. Someone briefly out of view no longer turns into a
  bare number.
- Scrolling the mouse wheel over a number box on the settings screen now moves it by one, not two.
- Clearing a number box and clicking away puts back the number you last saved, not an older one.
- Pop-up help on the settings screen is no longer hidden behind the number boxes and dropdowns.

## v0.97.4 · 27 September 2026

- **The yellow pop-up help on the settings screen is readable again.** Longer ones used to shrink to
  fit on one line; they now wrap onto several lines at a normal size.

## v0.97.3 · 27 September 2026

- **"Toy mode is for" now uses the same choices as trigger scope on the Triggers tab**, from a
  dropdown: owner only, owner and lovers (the default), and wider through your whitelist, Dominants,
  everyone except your blacklist, or everyone. If you had chosen "Friends and up", it becomes the
  whitelist choice.

## v0.97.2 · 27 September 2026

- Includes v0.96.3's fix: you are told when an induction is turned away.

## v0.97.1 · 27 September 2026

- **Depth shows as a whole number again.** A trance held up by your trust could show a depth like
  31.34328358208955. It now rounds.

## v0.97.0 · 27 September 2026

- **How deep you go no longer depends on luck.** The roll now only decides whether an induction
  lands. How deep comes from your trust in the hypnotist, your relationship, their skill, your
  arousal and your answer: Agree takes you deeper, Fight keeps you shallow. Long trust and going
  along with it can now reach Deep without an owner. `/echs chance <name>` shows where each answer
  would land. If an induction would land at nothing, it slips away and counts as a miss.
- **"Sink deeper" goes a long way when you are shallow, and only a little when you are deep.** No
  more half steps.
- **Fighting back up is fairer at every depth.** Typing `/echs fight` while under now pushes back at
  once. You get one push a minute.
- **New: answer ahead of time.** At the bottom of the Permissions tab you can answer every induction
  as Agree, Ignore or Fight without the box. If you are away from the keyboard for 10 minutes, it
  turns them away unless you choose otherwise.
- **New: toy mode.** Off unless you turn it on. For the people you choose (lovers and up unless you
  change it), an induction puts you straight under to your *"sink deeper"* limit with no roll, and
  that includes triggers if your limit is Deep or deeper. The safeword always works.

## v0.96.3 · 27 September 2026

- **You are told when an induction is turned away.** If you try to hypnotize someone who is already
  under, still in their wait after your last tries, or not open to hypnosis, your chat now says so
  and why, with how long is left on a wait. Before, only their Information Sheet showed it, so
  `/echs induce` looked as if it had worked.

## v0.96.2 · 26 September 2026

- **A fighting subject stands more of a chance.** When a *"sink deeper"* misses and you are
  fighting, even a push back that falls just short now brings you up a little. Two of those make a
  full step up, and near the surface one can wake you. `/echs chance` shows it.

## v0.96.1 · 26 September 2026

- Whether you are fighting, going along or neither now survives a page reload mid-trance. Before,
  a reload quietly turned a Fight into "neither".

## v0.96.0 · 26 September 2026

- **Fighting it once you are under.** Type `/echs fight` while in a trance and you resist going
  deeper for the rest of it (`/echs agree` or `/echs ignore` to stop). When a *"sink deeper"* misses
  outright while you are fighting, you may come back **up** a depth instead, and from Drifting you
  wake up. The shallower you are, the better your chance; your hypnotist's skill, and a little your
  trust in them, make it harder. Choosing Fight at the prompt counts too.
- **Half steps.** A *"sink deeper"* that only just misses still takes you a little deeper, not yet
  enough to change anything; two of those make a full step.
- `/echs chance <name>` shows your odds of going deeper, and of fighting back up, while you are
  under with them.

## v0.95.0 · 26 September 2026

- **New: going deeper mid-trance.** Once you are under, your hypnotist can say *"Missy, sink
  deeper"* (or go, drop, fall, sleep, relax deeper, or *"deeper and deeper"*) to take you one depth
  further. It is a roll: your trust in them, their skill, how long you have been under and your
  answer at the prompt all count, and each step down is harder. At most once a minute, and only
  after one of their suggestions has landed. If you have told them *"I trust you"*, it always takes.
- **Your limit:** the Depth tab's new *"Sink deeper" stops at* setting. It is **Entranced** unless
  you change it, and it can be turned off. Going deeper this way never unlocks triggers,
  suggestions that outlive the trance, or the clothing illusion.
- Your hypnotist is told whether it took, but never your exact depth.

## v0.94.0 · 26 September 2026

- **New: giving your trust.** Say *"I trust you, Pia"* (or whisper *"I trust you"* to Pia, or type
  `/echs trust Pia`). If Pia tries to hypnotize you in the next 5 minutes, you are not asked: it goes
  ahead as Agree, and your trust in Pia counts as at least 65 for that induction and the trance it
  leads to. It is used up by that one induction; next time you are asked again. It never unlocks
  triggers, suggestions that outlive the trance, or the clothing illusion. Your safeword clears it.

## v0.93.1 · 26 September 2026

- While your sight is taken, the trance's soft white veil steps aside, so the dark stays dark
  instead of turning grey. It comes back as soon as you can see again. The same goes for a real
  blindfold worn in a trance.

## v0.93.0 · 26 September 2026

- **New: hearing only one voice.** A hypnotist can say *"Missy, you hear only my voice"*, and Missy
  hears only them, or *"Missy, you only hear what is said to you"*, and she hears only lines that use
  her name. Everything else said in the room is hidden, with the odd line that other voices are
  there and don't matter. She still sees emotes and activities, and text in (parentheses) always
  gets through. What she can't hear can't command her. It works in a trigger too, where "my voice"
  means whoever says the trigger word. It needs the new **Hearing** permission, off by default.
- **New: sight.** *"Missy, your vision is dimming"*, *"Missy, you can barely see"* and *"Missy, you
  cannot see"* use Bondage Club's own three levels of blindness, so your own game settings still
  decide how dark it can get: with Sensory Deprivation on Light, it stops at very dark. *"Missy, you
  can see again"* ends it. Nobody else sees a change. It needs the new **Sight** permission, off by
  default.
- The wiki's Sensory Modulation page is written, and the phrases it listed that were never built
  are gone.

## v0.92.7 · 26 September 2026

- **No more stray stars on ECHS lines in the room.** Some players' lines, such as
  "**Valerie rises, without seeming to decide to.*", showed extra asterisks, because another add-on
  on their side sometimes skipped a step. ECHS now checks its own lines before they are sent. The
  player whose lines showed the stars needs this version.

## v0.92.6 · 26 September 2026

- **"You will be frozen" now works** as a way of saying "you cannot move", on its own, in a trigger,
  or after "when you wake". So do *"you'll be frozen"* and *"you will be stuck"*. *"You will not be
  frozen"* is not read as a freeze.

## v0.92.5 · 26 September 2026

- **The hypnotist's pose commands work while you are held still, with WCE's animation engine on.**
  With that WCE setting on, "arms behind your back" and similar commands were refused while you were
  held, and you saw "You try to shift…" over and over. They now go through, and the repeated line is
  gone.
- While held still, you also can no longer change your pose through one route WCE opened up.

## v0.92.4 · 26 September 2026

- **"After you wake" suggestions no longer wake you up on the spot.** Wordings such as *"after you
  wake up, …"*, *"when you awaken, …"*, *"once you are awake, …"* and *"upon waking, …"* were not
  recognised, and because they contain "wake" they woke you instead. They now plant the suggestion
  for after the trance, as intended.
- If the hypnotist says something after "when you wake" that ECHS cannot keep, you now stay in
  trance and the hypnotist is told, instead of being woken. A line that also says "wake up" still
  wakes you.

## v0.92.3 · 26 September 2026

- **The hypnotist can pose you again while you are held still.** Once "you cannot move" really held,
  other add-ons such as WCE and LSCG also saw you as frozen, and refused the hypnotist's spoken pose
  commands. The hypnotist's commands now go through, as intended. A real restraint that stops you
  moving still stops them.

## v0.92.2 · 26 September 2026

- **You can load ECHS from a bookmark,** with no userscript manager needed, which also works on
  phones and tablets. Getting Started on the wiki shows how to set it up. Click the bookmark each
  time you open Bondage Club; it always loads the newest version, and clicking it twice does no
  harm.

## v0.92.1 · 26 September 2026

- **Updates reach you within minutes.** ECHS now loads straight from GitHub, and only uses its
  other source (jsDelivr) if GitHub can't be reached. On 26 September jsDelivr got stuck serving
  an older version for hours after new ones were out. This needs the small ECHS script in your
  userscript manager to update, which it does on its own, or you can update it by hand.

## v0.92.0 · 26 September 2026

- **A hypnotist can make you touch yourself more than once.** *"Missy, touch your breasts three
  times"* (or *"3 times"*, *"twice"*, up to five) repeats it, a second or two apart. It works in a
  trance and inside a trigger. In a trigger the whole repeat uses one of its eight action slots.
- **An action said on the same line as the trigger word is recorded.** *"When you hear ember glow,
  touch your breasts three times"* now plants the word "ember glow" with the touch. Before, the
  whole line became the trigger word. This needs a pause, such as a comma, a dash, "and" or
  "then". Without one, the line is read as before.

## v0.91.3 · 26 September 2026

- **While you are held still, the kneel/stand button is greyed out,** the same as when an item
  such as frog-tie cuffs keeps you from standing. Before, it let you play the struggle game and
  then told the room you had stood up, when you had not.
- **The "your body does not answer" line no longer repeats over and over.** You see it when you
  actually try to move, at most every 30 seconds.

## v0.91.2 · 26 September 2026

- **"You cannot move" now really stops you changing pose,** even with other add-ons such as WCE or
  LSCG running. In v0.91.0 those add-ons could handle the pose change first, so the pose menu and
  the kneel button still worked while you were held.

## v0.91.1 · 26 September 2026

- **Refreshing the game now always loads the newest ECHS.** Before, your browser could keep using
  an older copy for up to a week, even after an update was out, unless you did a hard refresh. This
  needs the small ECHS script your userscript manager installed to update itself. It does that on
  its own, or you can update it by hand from your userscript manager.

## v0.91.0 · 26 September 2026

- **"You cannot move" now holds you still.** You stay in the pose and the place you are in:
  - You can't change your own pose, arms included.
  - You can't leave the room.
  - In a map room, you can't walk.

  Before, it only stopped you leaving the room.
- **The hypnotist can still pose you.** Their spoken commands, such as *"Missy, kneel"*, still move
  you. Nobody else can change your pose while you are held; if someone tries, it is undone and you
  are told.
- **The trance's own *Cannot Move* works the same way.** It holds you until you wake, or until the
  hypnotist lets you walk.
- **Items can still be put on you** while you are held.
- **Your safeword always ends it.**

## v0.90.2 · 25 September 2026

- **A trigger that works once now disappears however it lets go.** After it had fired, releasing
  it by name removed it, but using your safeword or waking up left it behind. It stayed in your
  trigger list, and its word stayed hidden in chat.
- **Only words that are still triggers are hidden.** Once a trigger is used up, has run out of
  time, or has faded away, its word shows in chat again as normal text.
- **"You cannot move" works again, and no longer claims to when it doesn't.** Another add-on could
  quietly wipe the freeze a moment after ECHS put it on, so you were told you had frozen while you
  could still walk and leave the room. ECHS now keeps hold of its own effects: being frozen, the
  wardrobe block, orgasm denial and being leashed. It puts them back if another add-on removes them.
  If one still fails to take hold, the hypnotist is told, and you see a line saying it did not
  settle. Your safeword clears all of them, as always.
- **Commands work with names that have spaces in them.** A command like `/echs induce Missys
  Helper` or `/echs chance Missys Helper` read only the first word of the name. That picked the
  wrong person, or nobody, when two players' names started the same way.

## v0.90.1 · 25 September 2026

- **Typing `/echs` now tells you how to start.** The short menu lists `/echs induce <name>`, which
  starts hypnotizing someone just like the *Attempt Hypnosis* button, and `/echs retry`, which
  tries the same person again.

## v0.90.0 · 25 September 2026

- **Drop triggers.** A hypnotist can plant a trigger that drops you straight into trance when
  it is said, with no prompt and no roll. While planting, they say *"you will drop into
  trance"*, or put it on the same line: *"when you hear ember glow, you will drop into trance"*.
- **They are off unless you turn them on.** New on the Triggers tab (scroll down):
  - **Drop triggers: Off** (the default): no drop can be planted in you or work on you.
  - **One time:** each drop trigger works once, then it is gone.
  - **Unlimited:** it works each time, until it fades, if the hypnotist asked for that. If they
    did not, it still works only once.
- **A drop follows the same rules as an ordinary hypnosis attempt.** It does not work if you are
  already in a trance, if someone else is part-way through hypnotizing you, or if the person
  saying it is not in the room. Whoever says it becomes your hypnotist, and you go as deep as the
  trigger is strong.
- **Waking works as usual**, and the safeword always works.
- If a drop does not work, the person who said it is told why.
- **Triggers can make you speak.** While planting, a hypnotist can say *"you will say 'I obey'"*,
  or *"… three times"* for a mantra. When the trigger fires, you say those exact words aloud in
  the room.
  - This needs the new **Made to Speak** setting on the Permissions tab. It is off unless you turn
    it on.
  - A gag still garbles the words, and your owner's speech rules still apply.
  - A trigger can speak for you even while a trance keeps you from speaking on your own.
  - To stop runaway loops, at most six such lines go out a minute, and a line said this way never
    sets off your own triggers.
- **Compulsions: triggers that wait for something instead of a word.** While you are under, a
  hypnotist can set one up and finish with "remember trigger":
  - *"five minutes after you wake, you will kneel"*
  - *"when Ivy comes in, …"*
  - *"when I speak, …"*

  How they work:
  - They never go off while you are in a trance.
  - They work once, unless the hypnotist says they work every time.
  - The time after waking keeps counting while you are logged off.
  - Your safeword clears any that are waiting for you to wake.
  - They show in `/echs triggers` and on the Planted tab like any other trigger, and you can purge
    them the same way.

## v0.89.0 · 25 September 2026

- **You no longer see your trigger words in chat.** When someone says one of your trigger words,
  or plants a new one in you, you see "..." in its place. The trigger still works. This happens
  only on your own screen: everyone else in the room sees the message as it was sent.
- It covers normal chat, whispers and emotes, and the ungarbled copy the game can show beside a
  gagged player's words.
- Your own messages are never changed.
- **Want to see them?** Tick *Show trigger words* on the Triggers tab, and your words show in
  chat, just as they do in the list.

## v0.88.0 · 25 September 2026

- **`/echs triggers` is a short summary now.** It says how many triggers you have, who planted
  each one and how strong it still is. It no longer says what they do.
- **To see what a trigger does, add its number:** `/echs triggers 2`. You have to go out of your
  way to look. The trigger word stays hidden unless you have ticked *Show trigger words*.
- **New settings tab: Planted.** It lists your triggers. **Details** shows what one does, and
  **Purge** removes it. A trigger that is holding you cannot be purged. Use the safeword, or wait
  for it to let go.
- **Clear All, on the Planted tab, removes every trigger at once,** including any you cannot see.
  It asks you to click twice. It will not run while a trigger is holding you or a hypnosis session
  is running, so clear that first.
- **`/echs forgettrigger all` follows the same rules.** It warns you first, and only removes
  everything when you type `/echs forgettrigger all confirm`.

## v0.87.0 · 25 September 2026

- **Hypnotists can shape a trigger while planting it.** Between naming the trigger word and saying
  "remember trigger", the hypnotist can now say things like *"this trigger works only once"*,
  *"it lasts 2 hours"*, *"anyone can use it"*, or *"only when you hear it exactly"*. The hypnotist
  is told each one was noted.
- **Triggers can work once.** A trigger set to work once is used up the moment it goes off, and
  disappears as soon as whatever it did to you lets go.
- **Triggers can have a time limit.** A trigger with a time limit ends when the limit runs out,
  even while you are logged off. Fading over time works just as before, and whichever comes first
  ends it.
- **New on the Triggers tab: "Longest a new trigger lasts".** Choose anything from 15 minutes to a
  day, or no limit (the default). Every trigger planted after that ends within your limit, whatever
  the hypnotist asks for, and they are told. Triggers you already have are not shortened.
- **New on the Triggers tab: "Triggers fire only on whole words".** With it ticked, a trigger such
  as "sleepy" no longer goes off inside "sleepyhead".
- **A hypnotist can ask for who may fire a trigger, but never beyond your own setting.** If they ask
  for more than you allow, your setting wins and they are told.

## v0.86.1 · 25 September 2026

- **`/bot` works again for room bots.** ECHS had taken over the game's `/bot` command, so
  talking to a room's bot answered "join the Hypno Testing room" instead. ECHS now leaves `/bot`
  alone and only uses its own `/echs` command. Thanks to Bella for reporting it.

## v0.86.0 · 24 September 2026

- **Settings lists now scroll.** The Permissions tab is a single list you can scroll with the mouse
  wheel or the arrows on its right-hand side, instead of two squeezed columns. Every setting has
  room for its full name, and there is space for the settings still to come. The other tabs look
  the same, just in one column.

## v0.85.4 · 24 September 2026

- **The Self-Touch Control setting is back on the Permissions tab.** It was hidden under the
  "Attempts before they must wait" button, so you could not see it or click it. That button now
  sits at the bottom of the right-hand column, with its explanation underneath, and nothing on the
  tab overlaps any more.

## v0.85.3 · 24 September 2026

- **ECHS is quiet in the browser console.** It no longer writes a line for every chat message,
  even with the console set to show everything, which was getting in the way of other add-on
  makers. If you are asked for console output with a bug report, type `/echs debug` to switch it
  on (and again to switch it off). It is always on in the Hypno Testing room. Real errors still
  show either way.

## v0.85.2 · 24 September 2026

- **A stuttering hypnotist is understood again.** When the hypnotist is aroused, the game makes
  them stutter ("M-Missy, y-you c-cannot move"), and most commands of more than one word stopped
  working. They now land exactly as if they had been said plainly. A gag still works as a gag: a
  gagged hypnotist's muffled words are not understood.

## v0.85.1 · 23 September 2026

- **You can now cancel the setup questions.** Every question in the setup, and the summary at
  the end, has a **Cancel** button. It closes the setup without changing any of your settings, and
  forgets whatever you had ticked. Before, once you started the questions the only way out was to
  finish them. You can run the setup again at any time with the **Setup** button in the settings.

## v0.85.0 · 23 September 2026

- **Many more poses.** With Posture Control ticked, a hypnotist can now have you kneel with your
  knees spread, spread or close your legs, go on all fours or lie down, and put your hands or arms
  behind your back, over your head, or held out to the sides. *"Relax your arms"* puts them back.
  The What to Say tab lists every phrase.
- **Legs and arms are separate.** Kneeling no longer drops your arms, and *"stand"* now only
  stands you up. If your hands were behind your back, they stay there.
- **Poses that can't happen say so.** If your bondage stops you kneeling, the room sees you try and
  fail instead of reading that you knelt.
- **Careful with "surrender" and "relax your arms".** They are pose commands now, so ordinary
  patter like *"surrender to my voice"* will raise your hands.
- All fours and lying down take your arms with them, the same as in the game's own pose menu.

## v0.84.3 · 23 September 2026

- **Locking your settings now locks Import too.** If you ticked "Lock settings while a session is
  on you", pasting a saved backup could still replace every permission in the middle of a session.
  The Import button is now greyed out while the lock holds, and the typed import command refuses
  and says why. Export and Reset still work, and the safeword is untouched.

---

## v0.84.2 · 23 September 2026

- **New players now get the welcome note.** When ECHS has nothing switched on yet, it is meant to
  tell you so the first time you join a room, and point you at the spiral to set it up. If you
  spent more than about twenty seconds on the room list after logging in, which is most people,
  that note never appeared. It now shows the first time you join a room, however long you took.

## v0.84.1 · 23 September 2026

- **"You cannot cum" holds more reliably.** If you were already about to climax when the denial
  landed, the orgasm used to wait and then happen the moment the denial lifted, for example when
  you woke. Now it is cancelled and you are kept right on the edge instead.
- **Denial no longer quietly switches itself off.** Changing your outfit, or another add-on
  resetting your appearance, could remove the denial without anyone being told. It now stays on
  until it is actually lifted.
- **Denial still ends when the trance ends**, unless the hypnotist makes it last past waking.

## v0.84.0 · 23 September 2026

- **A hypnotist can now aim a commanded touch at someone else.** "Missy, kiss Ivy" kisses Ivy on
  the lips. "Missy, kiss Ivy's nipples" or "Missy, lick Ivy on the neck" picks the spot. "Missy, kiss
  me" means whoever said it. Every verb that already worked on yourself works this way too.
- **It uses the person's full name or nickname, exactly.** A partial or misspelled name does nothing,
  and if two people share the name, nothing happens and the hypnotist is told why.
- **Kiss, spank and pet have a spot they go to if you don't name one** (lips, bottom, head). Other
  verbs ask you to name a part.
- **Touching anyone other than your hypnotist needs a new setting, "Made to Touch Others".** It is
  off until you turn it on. Being made to touch the hypnotist only needs "Made to Act", as before.
- **The other person's own game settings always decide.** If the game would not let you do it to them
  by clicking, it does not happen. If it doesn't land on the hypnotist, they are told which of their
  own settings stopped it. If it doesn't land on anyone else, the hypnotist is only told it didn't
  land, never why.
- These cannot be put into a trigger yet.

---

## v0.83.2 · 23 September 2026

- **"You cannot cum" really holds now.** In the first test of the last update, a toy was held back
  but touching yourself still got you there. ECHS now stops it itself, whatever tries to finish you,
  and keeps you right at the edge. You and the room are told when it holds you back.
- A direct order to cum still works while you are denied, the same as before.
- **Update, same day:** in testing, being told you cannot cum still did not always stop an orgasm.
  This is not fixed yet and is on the list to come back to.

---

## v0.83.1 · 23 September 2026

- **"You cannot cum" works now.** Being told you could not cum was accepted, but the game did not
  hear it, so a vibrator or a touch could still finish you. It now holds from the moment it is said
  until you are given permission, the trance ends, or you use the safeword.
- **More ways to say it.** "You must not cum", "you are not permitted to cum", "you're forbidden
  from cumming" and "don't you dare cum" all work now.
- **"You cannot cum until I allow you to" denies.** A line like that used to be read as permission,
  because it contains the words "allow you to cum". It now reads as the denial it is.

---

## v0.83.0 · 23 September 2026

- **Updates reach you faster.** ECHS now loads its newest version each time you open the game,
  instead of waiting for your userscript manager to check for updates. You don't need to do anything:
  your manager moves you over on its own, and your settings stay as they are.
- **If ECHS can't load, it tells you.** A red note appears in the bottom-right corner. Refreshing the
  page usually fixes it.

---

## v0.82.3 · 22 September 2026

- **Double brackets count as out of character now.** Typing `((brb))` while you were silenced got
  refused as if you had spoken. It now goes through, the same as `(brb)` always did.
- **The trance fog stays on the room.** The white haze used to cover everything on screen,
  including the menus, the settings and the item dialogs. It now covers only the characters on the
  left side of the room.
- **Preset descriptions show in full.** In the setup screen, the Balanced and Extreme descriptions
  were cut off partway, and with some fonts all four were. They now wrap onto a second line instead.
- **The "loaded" note in the corner fades away.** It used to stay for the whole session. It now
  shows for a few seconds after the game loads and then disappears. Your version is still on the
  first line of your chat and in the settings title.
- **Less clutter in the browser console.** Only real problems show at the normal level now.

---

## v0.82.2 · 22 September 2026

- **A trance that runs out on its own now says so, to everyone who should know.** A trance ends by
  itself after thirty minutes. Before, the subject got one short line in brackets and nobody else
  was told anything, so the hypnotist had no way to tell the trance had ended. Now the subject is
  told the trance has worn off and that it was the thirty-minute limit, the room sees them come back
  up (only if *Others see your reactions* is on), and the hypnotist gets a line in their own chat
  saying the trance reached its limit. None of it says anything about how the subject chose to
  respond to the induction.
- **Coming back after your trance ran out while you were away no longer tells you that you are
  still under.** You are told it ran out, and that is all.

---

## v0.82.1 · 22 September 2026

- **Triggers now survive a disconnect or a refresh.** If a trigger was holding you and you dropped,
  refreshed the page or logged back in, it used to let go the moment you returned. Now it comes
  back and finishes the time it had left. Time you spend logged out still counts, so a trigger that
  would have ended while you were gone has ended when you return.
- **Coming back after something wore off no longer leaves you stuck.** If a trigger or something
  carried out of a trance ran out while you were away, it no longer holds you when you log back in,
  and you are told it ran its course.
- As always, the safeword clears everything, and *Release everything if you disconnect* in the
  settings still sends you back clear.

---

## v0.82.0 · 22 September 2026

Fixes to awareness hiding and the clothing illusion.

- **"You may notice…" no longer switches awareness back on by accident.** Ordinary patter like
  *"you may notice a warmth spreading"* used to lift every kind of awareness hiding and end the
  clothing illusion, in the middle of a scene, without telling anyone. To give awareness back now,
  say what comes back: *"you can notice everything again"*.
- **"You won't notice when I strip you" now does what it says.** It used to strip the subject
  instead of hiding the stripping. The same goes for *"…when I undress you"*.
- **Gags, collars, toys and locks now count as bondage** when chat messages are hidden. Before,
  some of them were treated as clothing, so they leaked through when bondage was hidden, and were
  hidden when only clothing should have been. Lock messages now count as bondage as well.
- **The clothing illusion no longer hides your name** above your character.
- **Clearer wording in the settings:** hiding awareness hides the *chat messages* about what is
  done to you; the clothing illusion changes *what you see of your own body*. If a subject should
  neither read about a change nor see it, they need both.

Worth knowing: one line still carries one suggestion. *"Strip, and you won't notice a thing"*
now hides the awareness, where it used to strip. It does not do both.

## v0.81.1 · 22 September 2026

- **Bondage gear no longer keeps self-touch locked.** Wearing gear that freezes you made ECHS
  refuse self-touch as if you were hypnotised, even after a safeword, and even for players who had
  never switched ECHS on. Now only ECHS's own restrictions block self-touch, and only while
  *Hypnosis Enabled* is ticked. If the gear itself stops you, that is the game's own rule, not
  ours.
- **The Europe site works under both spellings**, `bondage-europe.com` and `bondageeurope.com`.
  Before, ECHS never started on the second one.

## v0.81.0 · 22 September 2026

- **ECHS says which version you are on.** When the game loads, a line in your own chat shows the
  name, the version and `/echs help`. Only you see it. The settings screen title shows the
  version too.

## v0.80.0 · 21 September 2026

- **A hypnotist has to still be in the room.** Before, a hypnotist could start an induction, walk
  out, and the subject would still go under with nobody there. Now:
  - If the hypnotist leaves before the induction lands, it does not happen, and it does not use
    up one of your attempts.
  - If the hypnotist leaves while you are in a trance, you are told, and the trance ends after
    five minutes unless they come back. Triggers and carried suggestions are kept.
  - Waking up always works, whether or not the hypnotist is there.

## v0.79.1 · 21 September 2026

- **Orders to two people on separate lines now work.** A message like *"Missy, kneel"* with
  *"Natalia, stand"* on the next line used to send one order to both of them. Each now gets their
  own, and it works even with no punctuation between the two.

## v0.79.0 · 21 September 2026

- **Two people, two orders, one line.** *"Missy, kneel. Ella, stand."* used to make both of them
  do the same thing. Each now follows only the part addressed to them.
- On purpose, trigger words still listen to the whole line, so if two subjects share a trigger
  phrase, saying it sets off both.

## v0.78.1 · 19 September 2026

- **ECHS now works on the Asia server.** Before, it never started there at all.

## v0.78.0 · 18 September 2026

- **Renamed to Erotic Chat Hypnosis Suite (ECHS)**, so it is not confused with an unrelated
  project called HSC. `/echs` is now its command. Your settings and the install
  link did not change.

## v0.77.0 · 17 September 2026

- **New: follow.** With the new *Follow / Leash* permission switched on (it is off by default), a
  hypnotist can tell an entranced subject *"follow me"*, and the subject is led from room to room
  on the game's own leash. Only that hypnotist can take the leash. *"You can leave"* lets them go.
  The subject needs the game's own leashing allowed, and a room that blocks leashing stops it.

## v0.76.0 · 17 September 2026

- **A missed induction now says so.** The subject, the hypnotist and, if the subject shows their
  reactions, the room all see that it did not take, without saying why.
- **New commands:** `/echs induce <name>` starts an induction, and `/echs retry` tries again
  after a miss.

## v0.75.0 · 17 September 2026

- **A practised hypnotist's skill now counts with someone new.** Before, it only helped once the
  pair already trusted each other. Beginners are no worse off than they were.

## v0.74.5 to v0.74.7 · 16 to 17 September 2026

- **ECHS updates itself** if you installed it from the install link.
- **Out-of-character asides still get through while you are silenced.** Text in (parentheses)
  goes through; anything in character is still blocked. To silence asides too, tick *Silence OOC
  too* under Trance Defaults.
- **Trigger phrases can be five letters long**, down from six.

---

The full technical history, with the reasoning behind each change, is in
[`docs/CHANGELOG.md`](docs/CHANGELOG.md).
