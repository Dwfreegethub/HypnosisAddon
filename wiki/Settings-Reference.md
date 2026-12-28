# Settings Reference

> 🛡️ **EMERGENCY EXIT — ANY TIME, ANY STATE**  
> If you need to stop or end the scene immediately: **Type `/echs safeword`**. It always works, even while silenced, and instantly breaks trances and releases all holding effects.

---

Open settings with the **gear** in [the ECHS popup](The-ECHS-Popup) (the round spiral button in a chat room), or go to **Preferences → Extensions → ECHS Hypnosis**. *(The spiral on a profile card is only on other players' profiles; it opens the hypnosis panel for them, not your settings.)* Setting categories run down the left edge.

Every choice on the screen is a dropdown, and every tab scrolls (use the wheel or the bar on its right). Rest the pointer on a permission's name for a line saying what it allows.

Everything in these menus represents a **permission** (*"Do I allow this to be done to me?"*) or a **depth threshold** (*"How deep must I be?"*). Ticking a toggle simply defines your boundaries — it never forces an effect on you on its own.

*Note on Mid-Trance Editing:* By default, settings can be configured to lock during an active session (including during the induction window) to preserve immersion. If you ever need out, use your emergency safeword: `/echs safeword`.

---

## Permission ↔ Depth Quick Matrix

Every feature needs both its permission ticked **and** your trance at least as deep as its threshold. These are the defaults; change any depth on the [Depth tab](#7-depth-tab).

| Feature | Setting | Tab | Default Depth (0–99) | Default Tier |
|---|---|---|:---:|:---:|
| Not noticing clothing changes | Clothing Changes | Awareness | 0 | Drifting |
| Not noticing bondage changes | Bondage Changes | Awareness | 0 | Drifting |
| Not noticing touches | Touches / Activities | Awareness | 0 | Drifting |
| Freezing | Movement Restriction | Permissions | 20 | Yielding |
| Muting | Speech Restriction | Permissions | 20 | Yielding |
| Poses and face | Posture Control | Permissions | 20 | Yielding |
| Wardrobe lock | Clothing Restriction | Permissions | 20 | Yielding |
| Blocking self-touch | Self-Touch Control | Permissions | 20 | Yielding |
| Commanded touch (self, or the hypnotist) | Made to Act | Permissions | 20 | Yielding |
| Commanded touch (someone else) | Made to Touch Others | Permissions | 20 (shares Made to Act's) | Yielding |
| Leash & follow | Follow / Leash | Permissions | 40 | Entranced |
| Stay in the room | Stay in the Room | Permissions | 40 | Entranced |
| Undressing | Undressing | Permissions | 40 | Entranced |
| Arousal, orgasm, denial | Arousal & Orgasm | Permissions | 40 | Entranced |
| Hearing only one voice | Hearing | Permissions | 40 | Entranced |
| Blindness | Sight | Permissions | 40 | Entranced |
| Anonymous | Anonymous | Permissions | 40 | Entranced |
| Forgetting | Forgetting | Permissions | 40 | Entranced |
| Words said aloud by a trigger | Made to Speak | Permissions | 40 (and the trigger itself needs 60\*) | Entranced |
| Illusions | Illusions | Permissions | 60\* | Deep |
| Planting triggers | Allow triggers to be planted in you | Triggers | 60\* | Deep |
| Carry-forward suggestions | Suggestions that outlive the trance | Triggers | 60\* | Deep |

\* And only from [someone you let use them](Depth-and-Trust#lasting-effects-who-may-use-them): *Lasting effects are for*, on the **Triggers** tab.

---

## 1. Permissions Tab

![The Permissions tab](images/settings-permissions.png)

What others may do to you. Everything here is off until you turn it on.

**At the top, always in view:**

| Setting | What It Allows |
|---|---|
| **Hypnosis Enabled** | The master toggle and absolute floor. Disabling this shuts down the add-on, immediately breaks active trances, and purges all effects (identical to the safeword). Re-enabling it later restores your toggles without reapplying old effects. |
| **Lock settings while a session is on you** | Toggles whether this settings menu is locked during an active session. Locked, the screen still opens so you can read every setting, with a yellow *Read-only* banner across the top; nothing on it can be changed until the session ends. |

**Below them, in three groups, folded when the screen opens (since v1.59.0):**

* Each group says how many are ticked, such as *Body: 2 of 6*. Click it to open or fold it.
* **The box on a group** unticks everything in it if anything is ticked; **Undo** then brings back what was. If nothing is ticked, it lists what you would be allowing and asks before ticking them all.
* **Find** opens the groups that match what you type, by name or by what a permission does (*leash*, *wardrobe*, *blind*). With more than one match, **Next** or Enter goes through them.
* **Hard limits** (since v1.50.0; on this tab since v1.66.1, on General before): the button beside Find says how many you have and opens the window to tick acts you never do. Yours alone: no lock holds it and no keyholder or owner can change it. See [Hard limits](Consent-and-Safety#hard-limits-acts-you-never-do).
* While your settings are locked you can still open groups and search, but not tick.

*Body*

| Setting | What It Allows |
|---|---|
| **Movement Restriction** | Allows being held still. *"You cannot move"*: you cannot change your own pose, leave the room or walk on a map, but others can still adjust you. *"No one can move you"*: nobody else can change your pose either. The hypnotist's spoken pose commands still move you, and items can still be put on you. See [Holding Still](What-to-Say#holding-still). |
| **Posture Control** | Allows pose suggestions: kneeling, standing, spreading or closing the legs, all fours, lying down, and arm poses such as hands behind the back or raised. Also the face: closing the eyes, opening the mouth, the tongue out, a smile, a blush and the like. |
| **Follow / Leash** | Allows following suggestions (*"follow me"* / *"stay close"*). Compels you to stay at the side of whoever said it, across room changes, using Bondage Club's own leash. No leash or collar is needed. Requires your own BC setting that lets others leash you, and the hypnotist must also run ECHS. |
| **Stay in the Room** | Allows *"you cannot leave this room"* and *"you will stay in this room"*. Bondage Club's Leave button stays blocked while you are in that room, but you can still move, pose and act. It holds even after the hypnotist leaves, until it ends: the trance ending, a trigger's time running out, a release (*"you can leave"*, *"you can leave the room"*) or the safeword. It does not stop a room admin kicking you, a disconnect, or a real leash leading you out. |
| **Clothing Restriction** | Locks out the wardrobe screen while in trance. |
| **Undressing** | Allows spoken undress commands (*"take something off"* / *"strip"*). |

*Voice & senses*

| Setting | What It Allows |
|---|---|
| **Speech Restriction** | Allows verbal muting (*"you cannot speak"*) pet speech (*"you can only meow"*, *"your words come out as meows"*, *"you can't speak without meowing"*) and speech rules (*"call me Mistress"*, *"never say no"*). Muting affects standard room chat only; pet speech covers whispers too. Slash commands, emotes and OOC always get through. |
| **Made to Speak (words said for you, or that you must say)** | Allows *"you will say 'I obey'"* (the words are said for you, now or from a trigger) and *"repeat after me: I obey"* (you have to say them yourself: nothing else you say aloud or whisper goes out until you do; emotes, OOC and commands still work). A gag still garbles them. Off by default; of the setup templates only Extreme turns it on, as does the strongest trigger answer in the setup questions. See [Triggers and Lasting Effects](Triggers-and-Lasting-Effects#words-to-say). |
| **Hearing (hear only one voice, or only your name)** | Allows *"you hear only my voice"* (you hear only that person) and *"you only hear what is said to you"* (only lines with your name). Everything else said in the room is hidden from you; emotes, activities and out-of-character text in (parentheses) still get through, and what you cannot hear cannot command you. Off by default; of the setup templates only Extreme turns it on, as does the strongest senses answer in the setup questions. See [What to Say](What-to-Say#hearing--hearing--entranced-40). |
| **Sight (dimmed, very dark, or blind)** | Allows *"your vision is dimming"*, *"you can barely see"* and *"you cannot see"*. This is Bondage Club's own blindness, so your own BC settings cap it: with *Sensory Deprivation* on Light it never goes past very dark. Nobody else sees a change. Off by default; of the setup templates only Extreme turns it on, as does the strongest senses answer in the setup questions. See [Sensory Modulation](Sensory-Modulation#sight). |
| **Anonymous (nobody has a name)** | Allows *"you don't know who anyone is"* and similar. On your own screen everyone else in the room loses their name and gets a vague label instead, one each for the whole trance: *Someone*, *A stranger*, *A figure*, *A voice*, *A shadow*, *A person*, *A visitor*, *A passerby* (with more people than that: *A stranger 2* and so on). The label is used everywhere: chat, whispers, emotes, actions, join and leave lines, under their characters, the whisper box, the map view and the window that opens when you click them. Their pronouns read *they*. Names can't be clicked and profiles won't open. Anything said out of character, in brackets, keeps its name, and you can answer an OOC whisper. Nobody else sees a change. Ends on waking, release words (*"you know who everyone is again"*), a trigger's time or the safeword. Off by default; Extreme and the strongest senses answer in the setup questions turn it on. |
| **Forgetting (the trance is gone when you wake)** | Allows *"you will forget this"* (from now until you wake) and *"you will forget all of this"* (the whole trance). When you wake, that part of your chat folds into one grey gap line, your own lines too. Out-of-character lines in brackets and ECHS's own notices stay. The hypnotist who said it can give it back with *"you remember everything now"*, even after you woke, and the safeword always does. Only your screen changes. Off by default; Extreme and the strongest senses answer in the setup questions turn it on. |
| **Illusions (you see yourself otherwise)** | Called *Clothing Illusion* before v1.21.0. Allows false reflections: your screen renders clothes you have been stripped of, you naked while dressed, or tied up while free ([what to say](What-to-Say#the-clothing-illusion--clothing-illusion--deep-60)). Nobody else sees it. |

*Touch & arousal*

| Setting | What It Allows |
|---|---|
| **Self-Touch Control** | Allows you to be blocked from touching yourself (*"you cannot touch yourself"*), or from touching others and using items on them (*"you cannot touch others"*, since v1.44.0). |
| **Made to Act (Touch Yourself on Command)** | Allows the hypnotist to command physical self-actions (*"touch your breasts"*). See [Commanded Activities](Commanded-Activities). |
| **Made to Touch Others** | Indented under Made to Act, and greyed until Made to Act is ticked. Allows the hypnotist to aim those commands at someone else in the room (*"kiss Ivy"*). Not needed for the hypnotist themselves (*"kiss me"*). Off by default. See [Commanded Activities](Commanded-Activities#touching-someone-else). |
| **Arousal & Orgasm** | Allows arousal manipulation, orgasm denial, forced climaxes, and sexual numbness. |

*(Note: How inductions reach you — attempts, answering ahead of time, toy mode and "sink deeper" — is on the **Inductions** tab. Planted triggers and carry-forward suggestions are managed on the **Triggers** tab, and the triggers already planted in you on the **Planted** tab.)*

---

## 2. Inductions Tab

![The Inductions tab](images/settings-inductions.png)

How someone gets you under: how many tries they get, whether you are asked, and how deep they can take you.

* **Attempts before they must wait:** 2 or 3 attempts before a 10-minute cooldown (default: 2). Giving that hypnotist your keys, at any level, ends their cooldown at once.
* **Time to go under (after you answer):** *60 · 45 · 30 · 20 · 10 seconds* (default: *60*). How long every induction runs before it lands or misses, toy mode's included. It starts once you answer, or once the minute to answer runs out. The hypnotist's countdown shows it. Shorter leaves less time for their roleplay to count.
* **When someone tries to hypnotize me:** *Ask me · Agree · Ignore · Fight* (default: *Ask me*). Anything but *Ask me* answers every induction for you with no box; the hypnotist is never told which.
* **When I'm away:** *Refuse · Ignore · Keep my answer* (default: *Refuse*). Away means 10 minutes with no key, click or touch. Applies to the answer above and to toy mode, never to *Ask me*.
* **Toy mode:** *Off · On* (default: *Off*). No roll: when your time to go under is up, you go under to your *"sink deeper"* limit, with no attempt limit or cooldown. Triggers included, if that limit is Deep or deeper.
* **Toy mode is for:** a dropdown with the same choices as trigger scope on the Triggers tab, less "Hypnotist only": *Owner only · Owner and Lovers · Owner, Lovers and friends · Owner, Lovers, friends and whitelist · Owner, Lovers, friends, whitelist & Dominants · Everyone, except blacklist · Everyone, no exceptions* (default: *Owner and Lovers*). Read from your BC relationships, friend list, whitelist, blacklist and Dominant reputation, exactly as for triggers.
* **"Sink deeper" stops at:** How deep a hypnotist can talk you mid-trance, a few points per success (*Never deeper · Yielding · Entranced · Deep · Blank*). Default **Entranced**; of the setup templates only Extreme sets Blank (Light sets Yielding). An ordinary induction lands where your trust puts it; toy mode puts you here. See [What to Say](What-to-Say#going-deeper-mid-trance).
* **Fractionation (each quick re-drop takes hold harder):** *On · Off* (default: *On*; since v1.42.0). Woken by your hypnotist (or with Wake gently) and put back under by them within 5 minutes, the next trance takes you faster, a little deeper and is harder to fight, up to three times, never past your *"sink deeper"* limit. Held on under an Extreme lock; your keyholders can change it. See [How Inductions Work](How-Inductions-Work#going-back-under-again-fractionation).
* **Arousal makes me easier to hypnotize:** *Off · Low · Medium · High* (default: *Medium*; since v1.56.0). How much being aroused helps an induction take and takes you deeper. *Low* is half of *Medium*, *High* is half again. It also counts when they deepen you, and when you fight your way up.
* **Drugs affect my trance:** *Off · Low · Medium · High* (default: *Off*; since v1.56.0). The same, for crafted drinks and cigarettes tagged `[echs:relax]` or `[echs:stimulate]`. See **[Drinks and Cigarettes](Drinks-and-Cigarettes)**. These two replace *Chemicals count* on the Depth tab; whatever you had there carries over. Neither reaches the three earned-only rows on the Depth tab unless you open them there.
* **Others can command me when my hypnotist allows:** What the hypnotist who has you under can open you to (since v1.32.0; *No · Suggestions only · Suggestions and hand-over*; default: *No*).
  * *Suggestions only:* they can let others in the room give you suggestions too, by name or everyone. Never planting, deepening or waking.
  * *Suggestions and hand-over* (since v1.33.1): that, and they can also **hand you over** to someone else. Once that person accepts, they are your only hypnotist, at your current depth, with everything a hypnotist can do: planting triggers that outlast the trance included.
  * Never anyone you blocked or blacklisted. The Extreme template sets *Suggestions and hand-over*; a keyholder with full keys can change it. See [What to Say](What-to-Say#letting-others-command-her).

---

## 3. Trance Defaults Tab

![The Trance Defaults tab](images/settings-trance.png)

Defines baseline states that engage automatically when an induction succeeds, before verbal suggestions are spoken.

| Setting | Default | Effect |
|---|---|---|
| **Cannot Move** | On | The trance itself holds you still upon going under, the same as *"you cannot move"*: your pose and place are held until you wake or walk. Others can still adjust your pose. |
| **...and no one else can move you either** | Off | With Cannot Move on: the trance holds you the way *"no one can move you"* does, so nobody else can change your pose while you are under. The hypnotist's spoken pose commands still move you. |
| **Cannot Speak** | On | The trance silences standard room speech automatically. |
| **Silence OOC too (text in parentheses)** | Off | By default, OOC text in parentheses, `(like this)` or `((like this))`, passes through muted speech. Enabling this suppresses OOC chat while silenced. |
| **Clothes Look Unchanged** | Off | Automatically engages the clothing illusion upon entering trance. |
| **Others See Your Reactions** | On | Broadcasts room-visible emotes (such as going still or failing to speak, or *"Missy does not budge"* when *"no one can move you"* stops someone). Turning this off silences automated emotes. |

The pulse, the spiral over you, and release on disconnect moved to the **[General](#9-general-tab)** tab in v1.16.37.

Under the list:

* **Screen effect:** what covers the room view while you are under. *None · Grey fade · Spiral, light · Spiral, medium · Spiral, heavy* (default: *Grey fade*). The grey fade is a soft veil. A spiral, in your **Pulse colour**, turns slowly instead of the grey (about one turn every 12 seconds), and when a command lands or a trigger fires it gives a quick flash in place of the glow at the edge. Either one thins in a walking trance and steps aside while your sight is dimmed or gone. Only you see it.
* **Eyes while under:** *Unchanged · Dazed · Spirals · Hearts* (default: *Unchanged*). BC's own eye expressions, put on when you go under and taken off when you wake. *Spirals* also hides your eye shadow while they show (one the game will not fade, such as Wings, is taken off), and puts it back exactly as it was after. **Everyone in the room sees it.**
* **Eye colour while under:** *Unchanged · Grey · Pink · Purple · Blue* (default: *Unchanged*). Your eyes turn this colour while you are under. Your real colour is saved first and put back when you wake, by any way out, and also the next time you load in if the game closed mid-trance. If you (or another add-on) change your eyes during the trance, that change is kept. **Everyone in the room sees it.**
* **Pulse colour:** *Pink · Purple · Blue · White · Custom* (default: *Pink*). Colours the pulse (switched on on the General tab) and the trance spiral. Custom gives you a box for a hex colour code like `#FF69B4`, the kind Bondage Club's colour picker uses; it saves when you click away or press Enter.

---

## 4. Awareness Tab

![The Awareness tab](images/settings-awareness.png)

Controls perceptual filtering — what your character can be hypnotically made not to notice. These hide **chat messages** only. Your own screen still shows your real body; making it show your old clothes is the separate **Clothing Illusion** permission.

* **Clothing Changes:** Suppresses chat notices when items of clothing are removed or replaced.
* **Bondage Changes:** Suppresses chat notices when anything in an item slot is applied, adjusted, locked, or removed: restraints, and also gags, collars, blindfolds, toys and locks.
* **...and hide the bondage on your own screen** (since v1.29.5, off by default): while you are not noticing bondage, your own screen leaves out everything in an item slot too. The pose it forces stays: a frogtie still shows you kneeling, an armbinder still shows your arms behind you. You are still held just as before, and everyone else sees the restraints.
* **Touches / Activities:** Suppresses chat feedback from physical interactions.
* **Trigger Setup (Hide Planted Phrases):** Hides the whole setup dialogue while a trigger is being installed. Only your screen and the game's chat log leave it out: another add-on that keeps its own chat log may still save it (since v1.108.0). Text in (parentheses) always shows. Even with this off, the trigger word itself shows as "..." unless you have ticked **Show trigger words**.

---

## 5. Triggers Tab

![The Triggers tab](images/settings-triggers.png)

Manages long-term suggestions and conditioned words. One scrolling page: the tick boxes, then the choices under them.

* **Allow triggers to be planted in you:** Master permission for storing trigger words in your client.
* **Suggestions that outlive the trance** (carry-forward): Allows post-hypnotic suggestions to remain active after waking.
* **You can fire your own triggers:** Permits you to set off your own planted words by saying them (off by default).
* **Show trigger words when you list them:** Shows your trigger words in the trigger list and in chat. Off by default: your words appear as "..." in chat and are left out of the list, for blind trigger play.
* **Triggers fire only on whole words:** A trigger no longer fires inside a longer word (*"sleepy"* stops firing on *"sleepyhead"*). Off by default.
* **Lasting effects are for:** Who can give you illusions, plant triggers in you, and make suggestions stay after you wake (since v1.60.0; *Owner only · Owner and Lovers · Owner, Lovers and friends · ...and whitelist · ...and Dominants · Everyone, except blacklist · Everyone, no exceptions*; default: *Owner, Lovers and friends*). Your owner, your keyholders, trust of 65 or more and whoever toy mode is for always count; anyone you blocked never does. Triggers you already have are not affected. A keyholder with full keys can change it, and Extreme sets *Everyone, except blacklist*. It replaces *earned depth* and the Depth tab's *Earned only / Arousal ok*.
* **Minutes a fired trigger lasts (0 = until released):** How long a fired trigger's effects hold before letting go by themselves (default: 5). 0 means they stay until released by name or by the safeword. Instant actions (an orgasm, undressing, arousal, made-to-act actions, words to say) have no timer: they are over when they land (since v1.16.11).
* **Triggers fade without reinforcement:** How quickly planted triggers fade when not kept up (*Never · Very slowly · Slowly · Typical · Fast · Very fast*; default: *Never*). The line under it says roughly how long that means.
* **Who else can fire your triggers:** A dropdown, from *Hypnotist only* through *Hypnotist, Owner and Lovers*, adding your BC friends, then your whitelist, then Dominants, to *Hypnotist and everyone, except blacklist* and *Hypnotist and everyone, no exceptions* (default: *Hypnotist only*). A hypnotist can ask for less for one trigger, never more.
* **Longest a New Trigger Lasts:** Gives every trigger planted from now on a time limit (*No limit · 15 minutes · 30 minutes · 1 hour · 2 hours · 6 hours · 1 day*; default: *No limit*). Triggers you already have are not shortened.
* **Drop Triggers:** Whether a trigger can drop you straight into trance (*Off · One time · Unlimited*; default: *Off*). See [An Instant Drop](Triggers-and-Lasting-Effects#an-instant-drop).
* **My triggers list:** How much your own lists show of the triggers planted in you (*Full · Who only · Hidden*; default: *Full*), under Drop Triggers. *Full* shows who planted each, what sets it off and what it does. *Who only* shows who and how strong; Details shows the rest. *Hidden* shows only how many, and turns the Planted tab off. Under the Extreme lock it is read-only like your other settings, and only a keyholder can change it.
* **The Sets tab** (since v1.28.0) lists the trigger sets you know: how many triggers each has, and whether you recorded it or who taught it to you. **Lines** shows what one says, with a box to **Rename** it; **Forget** takes two clicks. Recording, planting and teaching sets are in the popup. It is not held by any settings lock: sets are your own words for planting in others.
* **When I try to remove a trigger:** What removing one of your own triggers does (since v1.29.0; *It is removed · Struggle (it may not go) · I can't remove them*; default: *It is removed*). In *Struggle* a try may remove it, weaken it, set it off or make it stronger, one try every 30 minutes; *I can't remove them* leaves it to whoever planted it or a full keyholder. The Extreme template sets *I can't remove them*. See [When removing is a struggle](Triggers-and-Lasting-Effects#when-removing-is-a-struggle).
* **Hypnotists can find my triggers:** Whether a hypnotist who has you under can ask what others planted in you (since v1.30.0; *Yes · No*; default: *Yes*). The deeper you are, the more slips out, and only they hear it. The Extreme template sets *Yes*; a keyholder with full keys can change it. See [Finding what someone else planted](Triggers-and-Lasting-Effects#finding-what-someone-else-planted).
* **Other hypnotists can remove or take my triggers:** Whether a hypnotist who has you under can try to remove, or take over, a trigger someone else planted, by its word (since v1.31.0; *Yes · No*; default: *Yes*). It needs you deep enough and is never certain; a miss may set the trigger off. The Extreme template sets *Yes*; a keyholder with full keys can change it. See [Removing or taking someone else's trigger](Triggers-and-Lasting-Effects#removing-or-taking-someone-elses-trigger).
* **Later steps in a chain** and **Longest wait between steps:** Your own limits on delay chains, a trigger that does more later (since v1.47.0; steps *No limit of my own · 10 · 5 · 3 · 1 · None (no later steps)*; wait *No limit of my own · 4 hours · 1 hour · 30 minutes · 10 minutes*; default: *No limit of my own*). ECHS already allows at most 10 later steps and 4 hours between them, or 25 steps and any wait from your BC owner or a full keyholder; yours can only be tighter, and they hold for everyone, your owner included. They apply when a chain is planted: chains already in you keep going. A keyholder with full keys can change them. See [Later steps](Triggers-and-Lasting-Effects#later-steps-a-delay-chain).
* **Trigger sets:** What happens when a hypnotist plants a saved set of triggers in you (since v1.26.0; *Ask me each time · Accept them · Refuse them*; default: *Ask me each time*). *Ask* shows a box with **Let them** and **Not now** (no answer in 30 seconds is Not now). Each trigger in the set is still planted the usual way, so your other settings still decide each one; this only decides whether a set may be started. Triggers typed one at a time are not affected. The Extreme template sets *Accept them*; a keyholder with full keys can change it. With *Trigger setup* hidden, the box doesn't say the set's name.
* **Routines:** What happens when a hypnotist runs a saved routine on you while you are under them (since v1.78.0; *Ask me each time · Accept them · Refuse them*; default: *Ask me each time*). A routine is lines said in order, 10 seconds or more apart; each line is still read as if typed, so your other settings decide each one. The Extreme template sets *Accept them*; a keyholder with full keys can change it.

![The Sets tab](images/settings-sets.png)

---

## 6. Planted Tab

![The Planted tab](images/settings-planted.png)

Lists the triggers planted in you, six to a page (Prev and Next under them): who planted each one, what sets it off and what it does (or less, by your *My triggers list* setting on the Triggers tab; with *Hidden*, this tab is not shown).

* **Details:** Shows what that trigger does, its options, and, for a compulsion, what it is waiting for.
* **Forget:** Gets rid of that trigger for good. Refused while the trigger is holding you (the button reads *Holding*).
* **Forget All:** Gets rid of every trigger, including any you cannot see. Refused while a trigger is holding you or a session is running, with the reason shown beside it; otherwise it asks you to click twice.

Forget and Forget All are not affected by the session lock: removing something planted in you stays available during a scene. The one exception is the **Extreme lock** you can choose in setup, which blocks both until it ends (see [The Extreme lock](#the-extreme-lock)).

---

## 7. Depth Tab

![The Depth tab](images/settings-depth.png)

One scrolling page: a row for each feature, then *Reset to defaults*, then one choice.

* **Per-Feature Depth:** Each feature needs a depth from **0 to 99**. Type the number into its box (it saves when you click away or press Enter), or use **-5** and **+5**. The tier that number falls in is shown beside it, for example *45 [Entranced]*. A feature is reachable once you are at least that deep. These are personal comfort settings, not rigid game limits.
* **A hypnotist's skill:** How much of a hypnotist's own practice may help them put you under (*Ignore it · Only from people I trust · Honour, capped · Full from people I trust, capped otherwise*; default: *Full from people I trust, capped otherwise*). Their skill is shown to you as a feeling, never a number.
* **"Sink deeper" stops at:** is on the **[Inductions](#2-inductions-tab)** tab.
* **Reset to defaults:** Puts every feature back to its standard depth.

---

## 8. Stats Tab

![The Stats tab](images/settings-stats.png)

Always shown since v1.16.37 (it used to hide behind an **Advanced** button under the tabs). The trust list scrolls (since v1.16.38; it had pages), and the heading says how many people are on it.

* **Find:** A search box beside the trust list. Type any part of someone's nickname, account name or member number and the list narrows as you type. Someone who was last seen before this box existed can only be found by the one name that was stored for them, until you next see them.
* **Blocked · Normal · Toy** (since v1.17.0): that person's level, the one they have now coloured in. **Blocked** takes two clicks (it reads *Sure?* for 5 seconds), since it forgets everything they planted in you. See [Blocking someone](Consent-and-Safety#blocking-someone-or-giving-one-person-toy-access). Greyed out while your settings are locked.
* **Forget** (*[x]* before v1.103.0): Deletes that person's trust, the same as `/echs forgettrust`. It asks first: the button reads *Sure?* for 5 seconds, and a second click deletes. It cannot be undone. Greyed out while your settings are locked.
* **Trust & Experience Records:** A breakdown of per-person interaction counts and your personal subject experience pool. Each person is listed by the name they go by (their nickname if they have one) with their member number after it, e.g. *Ivy (#123456)*. After the interaction count comes **last**, the date they last interacted with you directly (a whisper, a line with your name, or an induction; just chatting in the same room doesn't count). It reads *today* for today and a dash for anyone you haven't interacted with since v1.16.14.
* **Using ECHS since** (since v1.16.8): on the Experience line, the date you started using ECHS, counted from your last reset (`/echs reset confirm` starts it again). Only you see it. If you had ECHS before v1.16.8, it counts from the first time you open the Stats tab on that version.
* **Trust fades when you don't see someone:** How fast trust fades without contact (*Never · Very slowly · Slowly · Typical · Fast · Very fast*; default: *Never*).

---

## 9. General Tab

![The General tab](images/settings-general.png)

How ECHS behaves for you: a safety net, what you see, and what others see of you. Last in the column (new in v1.16.37; these were on Trance Defaults). **Only a full keyholder can change these**, switching off included.

| Setting | Default | Effect |
|---|---|---|
| **Release everything if you disconnect** | Off | When enabled, drops all active effects immediately if you log out or disconnect, rather than restoring remaining timers on reconnect. |
| **Pulse when a command lands or a trigger fires** | On | A glow around the room view and a light wash of colour across it, swelling and fading over about two seconds, so your eyes have something to follow besides text. Only you see it, and nothing shows while your sight is gone. Its colour is **Pulse colour** on the Trance Defaults tab. |
| **Show others that I run ECHS (a spiral over you in rooms)** | On | Other ECHS players see a small spiral over your character in a room, with your ECHS version when they hover it, and you are listed on their **[popup](The-ECHS-Popup#people)**'s People tab. Untick it and neither happens; your client still answers when a hypnotist opens your spiral panel. |

Under the list:

* **A boop on the nose wakes me** (since v1.80.0): *Off · Ask me · Wake me and let go* (default: *Ask me*). Anyone you haven't blocked can use BC's **Boop Nose** on you: you wake, and whatever is holding you lets go; your triggers stay planted. *Ask me* shows a box with **Wake up** and **Stay**. It works with your safeword off. You, a full keyholder or your BC owner can change it; turning it *Off* when that leaves you one way out or none asks first ([Fewer ways out](Consent-and-Safety#fewer-ways-out-a-warning-first)).
* **ECHS icons over others:** where *you* see other players' spirals: *Top row* (in the gap between Bondage Club's own icons and other add-ons'), *Below, on the left*, or *Off*. If another add-on's icon covers it on your screen, move it there. Bondage Club's own hide-icons button hides it too, and so does BCT's setting to show icons only on hover: with that on, the spiral appears only while your mouse is over the top of a character. `/echs icons` says why it isn't showing.
* **Your safeword** (since v1.28.1): says whether your safeword is on. While it is, **Turn my safeword off…** gives the same two warnings as `/echs safewordoff`. While it is off, it says since when and who turned it off; only your BC owner or a full keyholder can turn it back on. See [Turning your safeword off](Consent-and-Safety#turning-your-safeword-off).
* **ECHS popup in rooms:** *On · Off* (default: *On*). On, a spiral button in chat rooms opens **[the ECHS popup](The-ECHS-Popup)**.

These two are your own display choices, so no lock stops you changing them.

* **Played without ECHS, tell:** *Nobody (off) · My BC owner · My full keyholders · Owner and full keyholders* (default: *Nobody*, since v1.20.0). Unlike the two above, the settings locks hold it, and a full keyholder can change it. See [Playing without ECHS](Consent-and-Safety#playing-without-echs).

**Your data** (since v1.16.38; on the Stats tab before), at the end of the tab:

* **Export · Import · Reset:** Back up your settings to the clipboard, restore them, or wipe everything (asks first). See [Data & Backup](#11-data--backup). Under the Extreme lock, Export and Reset still work; Import says it is locked.

---

## 10. Setup Wizard

![The setup wizard's first page](images/wizard-start.png)

On fresh installs or after running a reset, opening the settings menu launches the guided **Setup Wizard**. You can re-run it at any time from within the settings interface.

Every page of the wizard has a **Cancel** button that closes it without changing anything. **Skip** on the first page does the same. It cannot be opened while your settings are locked.

![A question in the setup wizard](images/wizard-question.png)

**The four templates** apply with one click (Extreme asks first). Anything a template does not turn on is turned off. Your own preferences — showing trigger words, firing your own, whole-word matching, release on disconnect, silencing OOC, the room seeing your reactions — are left alone.

| Template | What it turns on | Asked first? | "Sink deeper" stops at | Triggers |
|---|---|---|---|---|
| **Hypnotist Only** | Nothing — hypnosis is off, so nobody can hypnotize you | (auto-answer set to Fight, in case you turn hypnosis back on) | — | Off |
| **Light / Safe** | Movement, Posture. A trance never silences you (Cannot Speak off) | Yes | Yielding | Off |
| **Balanced** | Movement, Posture, Speech, Self-Touch, Arousal & Orgasm, Undressing, the wardrobe lock | Yes | Deep (what planting a trigger needs) | Set off by Owner, Lovers, friends and whitelist; planted by Owner, Lovers and friends |
| **Extreme** | Everything, including Made to Touch Others, Made to Speak, Sight, Hearing, the clothing illusion, the clothing freeze in trance, awareness, carry-forward and the settings lock. Every depth set to 20. Arousal and drugs both count, and lasting effects are for everyone except your blacklist. Toy mode for everyone except your blacklist, so a stranger can put you under with no roll; drops unlimited; triggers fade very slowly | No — agrees automatically | Blank | Everyone except your blacklist |

**The questions** (since v1.61.0) ask what you allow, one subject at a time. On the pages marked *Tick all that apply*, anything you leave unticked is off.

1. Your role. *Hypnotist only* ends the questions there.
2. What happens when someone tries to hypnotize you: always ask, toy mode for your owner and lovers, or go along with anyone.
3. Your body: held still and posed, undressed, made to follow, kept in the room.
4. Touch: stopped from touching, made to touch yourself or others, arousal and orgasms.
5. Your voice and senses: silenced, made to speak, sight and hearing, forgetting who people are, forgetting the trance, not noticing things.
6. Things that last or fool you: illusions, triggers, triggers that drop you into trance, suggestions that stay.
7. Who may do those lasting things. The same people can set off your triggers. Skipped if you ticked nothing on page 6.
8. What being in trance is like, and whether your settings are locked during a session.
9. Whether arousal and drugs make you easier to hypnotize.

"Sink deeper" is set to the deepest level that what you ticked needs (at least Yielding); the summary shows it before you apply. If you run setup again, the questions start from your current settings, and anything they don't ask about stays as it is. The questions never lock anything beyond a session.

### The Extreme lock

Choosing **Extreme** shows a warning first, with **Confirm 1-week lock** and **Cancel**. Once confirmed:
* For **7 days** your settings are **read-only**. You can still open every tab and read them, under a yellow banner showing the end date. You cannot change anything — including switching Hypnosis Enabled off, re-running setup, importing a backup, or forgetting planted triggers (Forget and Forget All).
* **Triggers can only be added.** New ones can still be planted, but nobody can remove one until the lock ends, not even the hypnotist who planted it. A hypnotist can still release one that is holding you, and it stays planted. Triggers still fade very slowly unless reinforced.
* **Carried suggestions stay.** `/echs carry drop` is refused.
* **Trances run longer.** You are checked on about every hour instead of every half hour, and each *Stay under* gives about another hour. If you don't answer, you still wake.
* **The numbers are hidden.** The Stats tab no longer shows trust and experience, `/echs chance`, `/echs skill` and `/echs gates` are refused, and `/echs session` says you are under without saying how deep. Export and Reset still work, on the General tab.
* **You can't pose yourself out of it.** `/echs kneel` and `/echs stand` are refused.
* When the 7 days end, opening the settings asks how it went: **Return to editable settings**, or **Commit to 30 days**. After that, every 30 days you are asked whether to **Renew** or **Unlock**. Until you answer, the settings stay read-only. Unlocking keeps every setting as it was.
* **Keyholders still can.** Anyone you have given your keys (`/echs keyholder`) can still change your Permissions, Trance Defaults, Awareness and Triggers tick boxes, your Inductions tab, and your screen effect, eyes and pulse colour (with full keys also your Triggers tab choices, trust fading, Depth tab and General tab), and can end the lock. See [Keyholders](Consent-and-Safety#keyholders-someone-who-can-change-your-settings-for-you).
* **What always works:** `/echs safeword` still ends any trance immediately. `/echs reset confirm` unlocks early, but it **erases all your trust, triggers and stats too**. You can also switch ECHS off wherever you load it from: FUSAM's Addon Manager, or your userscript manager. Export still works, so you can keep a backup.

---

## 11. Data & Backup

* `/echs export`: Generates an encoded text backup of all current settings, thresholds, and trust records.
* `/echs import <blob>`: Restores configuration from a saved backup string. Refused while a session is on you, and while a keyholder has locked your settings or who holds your keys; export and reset still work. Anything the backup has switched off ends at once.
* `/echs reset confirm`: Restores the add-on to factory defaults. If an active trance is running, it breaks the trance first before wiping storage.

Settings are saved in Bondage Club's account extension storage with a local fallback keyed to your member number.
