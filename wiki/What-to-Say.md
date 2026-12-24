# What to Say

> 🛡️ **EMERGENCY EXIT — ANY TIME, ANY STATE**  
> If you need to stop or end the scene immediately: **Type `/echs safeword`**.  
> Works 100% of the time, even while completely silenced. It instantly breaks active trances and releases all holding effects.

**This is the page to keep open while you play.** Almost nothing here is a slash command — you **speak** in ordinary chat, and the subject's local client decides whether anything takes hold. A command lands after a beat of 2 to 5 seconds, in the order you said them. Say several together and each gets its own beat after the one before lands, so they take hold one at a time. Waking and releasing never wait.

For a worked example of these phrases used in a live scene, see [A Sample Session](Sample-Session).

---

## Quick Jump

* **[The Three Rules](#the-three-rules)**
* **[Induction and Deepening](#induction-and-deepening--say-anything-you-like)**
* **[Going Deeper Mid-Trance](#going-deeper-mid-trance)**
* **[Letting Others Command Her](#letting-others-command-her)**
* **[Speaking to a Group](#speaking-to-a-group)**
* **[Ending a Trance](#ending-a-trance--never-gated)**
* **[Movement and Posture](#movement-and-posture)**
* **[Face](#face--posture-control--yielding-20)**
* **[Speech](#speech)**
* **[Hearing](#hearing--hearing--entranced-40)**
* **[Sight](#sight--sight--entranced-40)**
* **[Clothing](#clothing)**
* **[Arousal and Orgasm](#arousal-and-orgasm--all-require-arousal--orgasm--entranced-40)**
* **[Suppressed Awareness](#suppressed-awareness)**
* **[The Clothing Illusion](#the-clothing-illusion--clothing-illusion--deep-60)**
* **[Blocking Self-Touch](#blocking-self-touch--self-touch-control--yielding-20)**
* **[Making Them Act](#making-them-act)**
* **[Making It Last](#making-it-last)**

---

## The Three Rules

**1. Say their name, or whisper.** Every suggestion said out loud needs the subject's name (or recognized nickname) somewhere in the sentence. Without it, the client ignores the line completely — this keeps ordinary conversation completely inert. **A whisper to them needs no name** (since v0.100.3): a whisper is already addressed to them, so *"kneel"* whispered works like *"Missy, kneel"*. Text in (parentheses) is still out of character and never a command.

**2. Contractions and punctuation do not matter.** *"You can't move"*, *"you cannot move"*, and *"Missy — you CAN'T move!"* are evaluated identically by the parser. A stutter from high arousal doesn't break a line either: *"M-Missy, y-you c-cannot move"* works like the plain version.

**3. Talking about yourself is ignored.** Any line starting with "I" or "we" without a "you" never fires an effect. For example, *"I kneel beside you"* will never force anyone to kneel.

**Several people in one line.** *"Missy, kneel. Ella, stand."* gives each of them only their own part. A comma, full stop, *"and"*, *"then"* or a new line separates the parts, so *"Missy kneel and Ella stand"* works too. Each subject's client works out which part names them, from the room's own list of who is there.

**Not sure whether a phrase matches?** Running `/echs match <phrase>` will test the sentence and report whether the wording and the name gate pass.

---

## Induction and Deepening — Say Anything You Like

**Nothing you say during the induction window has to match a rigid pattern.** The window following an induction attempt (60 seconds, unless the subject has set it shorter; your countdown shows it) is dedicated to roleplay, and *every line you speak improves the roll outcome*, regardless of the exact words used. Set the scene, describe a swinging pendulum, count backwards — it all counts toward depth.

The pattern library below is strictly for triggering **effects**, not for building atmosphere. You do not need specific phrasing just to speak hypnotically.

> Deepening lines like *"Missy, feel your arms getting heavy"* are safe since v1.65.0. Before that they could make her caress her arms if *Made to Act* was granted.

---

## Going Deeper Mid-Trance

Once she is under with you, you can take her deeper:

| Say | Effect | Limits |
|---|---|---|
| *"Missy, sink deeper"* · *"go deeper"* · *"drop deeper"* · *"fall deeper"* · *"sleep deeper"* · *"relax deeper"* · *"let go deeper"* · *"deeper and deeper"* · *"drift deeper into trance"* | Takes her deeper, if the roll succeeds. | • Name required (or whisper to her).<br>• At least 1 minute between tries.<br>• Needs another suggestion to land in between.<br>• Capped by her *"Sink deeper" stops at* setting. |
| *"Missy, as I count down from five you will sink deeper"* · *"I will count you down from ten"*, then *"five"*, *"four"*… *"one"* | **Counting her down** (since v1.88.0): one deepening roll on *"one"*, with a better chance: +15, or +30 while she is fighting. | • The numbers need no name; each is said lower than the last. Counts from 2 to 10.<br>• *"Deeper and deeper"* between the numbers is part of the count.<br>• **One countdown every 10 minutes**; plain *"sink deeper"* still works meanwhile.<br>• Same limits as above: a suggestion that landed first, and her setting.<br>• A count left without a number for 2 minutes lapses. |
| *"Missy, how deep are you?"* · *"how far under are you?"* · *"tell me how deep you are"* | **She answers** (since v1.88.0): aloud in the room, in her own dreamy words for how deep she is. You are told her band: lightly under, deeply under or very deep. | • Only the one she is under with can ask.<br>• At most one answer in the room every 30 seconds; you are told every time. |

* **Quick Rules:** Each success takes her a noticeable step down when shallow, but only nudges her once she is deep. A miss does nothing unless she is actively fighting, which can bring her back up.
* *For the full math, formulas, and fighting chances, see **[How an Induction Works](How-Inductions-Work#5-going-deeper-once-under)**.*

**Finding what others planted** (since v1.30.0): *"Missy, what has been planted in you?"* (or *what triggers do you have*, *tell me your triggers*). Only you hear the answer, and the deeper she is the more slips out. Once every 10 minutes; after something is found, each search is harder and brings her up a level. See [Finding what someone else planted](Triggers-and-Lasting-Effects#finding-what-someone-else-planted).

---

## Letting Others Command Her

Since v1.32.0. While she is under with you, you can let other people in the room give her suggestions too. Only if her setting **Others can command me when my hypnotist allows** (Inductions tab) is *Suggestions only* or *Suggestions and hand-over*; it is *No* unless she changes it.

| Say | Effect |
|---|---|
| *"Missy, you obey Ella too"* · *"you listen to Ella as well"* · *"Ella can command you too"* | Ella can give her suggestions. |
| *"Missy, you obey everyone in the room"* · *"anyone here can command you"* | Everyone in the room can. |
| *"Missy, Ella no longer commands you"* · *"you no longer obey Ella"* · *"stop listening to Ella"* | Ella is shut out again, even while everyone else stays in. |
| *"Missy, only I command you"* · *"you obey only me again"* | Nobody but you, again. |

* **Suggestions only.** The others can give any suggestion or command you could, as deep as she is now. They cannot plant triggers, take her deeper, carry anything past waking, wake her, or let anyone else in.
* **Never someone she blocked**, on her own list or her Bondage Club blacklist, even with *everyone*.
* **One at a time.** Their commands wait their turn and land at least 8 seconds apart. Each person has one waiting at most (a newer one replaces it), and at most five wait. Yours go to the front, and still keep a short pause.
* **It ends** with the trance, when you shut them out, when they leave the room, or when she turns her setting off.
* The room sees who said what.

### Handing her over

Since v1.33.0. Only if her setting is *Suggestions and hand-over* (since v1.33.1; at *Suggestions only* you can let others in but not hand her over).

| Say | Who | Effect |
|---|---|---|
| *"Missy, I give you to Ella"* · *"I'm handing you over to Ella"* · *"you belong to Ella now"* | You | Ella is offered her. Nothing changes until Ella takes her. |
| *"I take Missy"* · *"I'll take Missy"* · *"Missy is mine now"* | Ella, within 2 minutes | Ella is her only hypnotist from now on. You have no control left at all. |
| *"Missy, I keep you"* | You | The offer is taken back. |

### Sharing or giving one of your triggers

Since v1.84.0. She says Yes or No on her screen first; she must be under you. [More](Triggers-and-Lasting-Effects#sharing-or-giving-away-your-own-trigger).

| Say | Who | Effect |
|---|---|---|
| *"Missy, Rei can use dolly too"* | You | Rei can set off and release *dolly*. It stays yours. Up to 3 people. |
| *"Missy, dolly belongs to Rei now"* · *"Missy, the second compulsion belongs to Rei now"* | You | Rei becomes its planter. |
| *"Missy, Rei can no longer use dolly"* · *"Missy, only I can use dolly"* | You | Takes a share back. No yes needed. |

* Her depth and the trance carry over. Whom you had opened her to does not: that was yours to give.
* If she hears only your voice, she hears only Ella's from then on. If she was following you, she stops.
* Never to someone she blocked or blacklisted.

---

## Speaking to a Group

Since v1.53.0, for people you put under together with `/echs group` (see [Everyone at once](How-Inductions-Work#9-everyone-at-once-group-hypnosis)).

| Say | Effect |
|---|---|
| *"Everyone, listen to my voice"* · *"All of you, look into my eyes"* · *"Everyone, watch the spiral"* | With no group yet: starts a group induction, the same as `/echs group`. Only when the line **opens** with everyone / everybody / all of you **and** is an induction line, so ordinary chat never starts one. |
| *"Everyone, kneel"* · *"Kneel, all of you"* | Reaches every member of your group, as if you had said each name. Each person's own settings and depth decide, as usual. |
| *"Everyone, you are my dolls"* · *"You will answer to dolls"* | Names the group. From then on **only** the name reaches them (*"Dolls, kneel"*, *"kneel, dolls"*); *"everyone"* no longer does. |
| *"Rei, you are one of my dolls now"* · *"Rei, you are part of the group"* | Adds Rei, who is already under you one-on-one. |
| *"Rei, you are no longer one of my dolls"* | Takes Rei out of the group. She stays under you, one-on-one. |
| *"The group is dismissed"* | Ends the group. **Nobody wakes**: everyone stays under you, one-on-one. |
| *"Dolls, wake up"* · *"Rei, wake up"* | Wakes whoever it reaches, which also takes them out of the group. |

* **Each name still works on its own.** *"Rei, kneel"* reaches only Rei, in the group or not.
* **Triggers, compulsions and delay chains are one person at a time.** Said to the group, they plant nothing; say them to each person by name.
* **Replies come as one line.** Whatever the group's members answer just after a line to the group (*"not deep enough for that"*, *"they won't do that"*) is gathered into one line: *Your group: Kay: … · Moe: …*.
* The group's name only matters at the start of a line, or at the end after a comma.

---

## Ending a Trance — Never Gated

These phrases require no permissions and no minimum depth. They always succeed.

| Say | Effect | Notes |
|---|---|---|
| *"wake up"* · *"you are awake"* · *"come back to me"* | Ends the trance completely | Wakes the subject instantly; all session restrictions drop. |
| *"on the count of five you will wake up"*, then *"one"*, *"two"*… | Wakes them on a count (since v1.48.0) | Each number (no name needed) lifts them an even share of the way up, and the last one wakes them. Counts of 2 to 10. Deepening does nothing until the count ends; *"wake up"* still wakes them at once. A count left unfinished leaves them where it got to, and lapses after 2 minutes without a number. |
| *"everything I said is gone"* · *"let go of everything I told you"* · *"all my suggestions are gone"* · *"clean slate"* | **A clean slate** (since v1.69.0) | Takes off everything she was told, as the safeword would: what is on her, what was set to stay after she wakes, orders waiting for a time or a cue, and orders for after she wakes. She **stays under**, just as deep; her planted triggers stay. Her hypnotist or anyone she obeys can say it. |
| *"walk with me"* | **Walking trance** | Subject can move; visual screen veil thins. |
| *"be still"* | Returns to stillness | Restores hypnotic immobility. |

---

## The Suggestions

Each suggestion requires its specific **permission** enabled on the subject's client, and most require a minimum **depth**. *Releases are shown in italics* — releases skip permission checks, because clearing an effect should never be harder than applying one.

### Movement and Posture

#### Holding Still

**"You cannot move" holds her still.** She stays in the pose and the place she is in: her own pose changes are refused (arms too), she cannot leave the room, and on a map room she cannot walk. If she tries, she sees *"You try to shift, and your body does not answer."* Your spoken pose commands (*"Missy, kneel"*) still move her, and so can anyone else who adjusts her pose. Items can still be put on her. Her safeword always ends it.

**"No one can move you" holds her harder.** The same stillness, and now nobody else can change her pose either: anyone who tries finds her back where she was, and she sees *"Someone tries to move you, and your body will not be moved."* The room is told *"Missy does not budge: her body stays exactly where it was."*, since the mover's own add-on may already have announced the move. Your spoken pose commands still move her. Her own message shows at most once every 30 seconds, and the same pose tried again within a minute is stopped without another room line (*Others See Your Reactions*, on her Trance Defaults tab, silences the room line). Saying *"you cannot move"* afterwards eases it back to the ordinary hold, and *"you can move again"* ends either one.

The trance can hold her either way on its own: **Cannot Move** and **...and no one else can move you either** on her Trance Defaults tab.

#### Poses

> ⚠️ **Caution (Patter Collision):** *"Surrender"* and *"relax your arms"* are active pose commands. With Posture Control ticked, *"Missy, surrender to my voice"* raises her arms over her head, and *"Missy, relax your arms and legs"* drops any arm pose she is holding.

| Say | Needs (Default Depth) |
|---|---|
| *"you cannot move"* · *"stay still"* · *"you are frozen"* · *"you will be frozen"* · *"you'll be stuck"* | Movement Restriction · **Yielding (20)** — holds her in her pose and place; others may still adjust her. Since v1.44.0 she also cannot touch anyone, herself or others, nor use items on others |
| *"no one can move you"* · *"nobody can move you"* · *"you cannot be moved"* · *"you are frozen solid"* · *"you are a statue"* | Movement Restriction · **Yielding (20)** — the same, and no one else can change her pose either |
| *"kneel"* · *"on your knees"* | Posture Control · **Yielding (20)** |
| *"kneel spread"* · *"spread your knees"* | Posture Control · **Yielding (20)** |
| *"spread your legs"* · *"stand with your legs apart"* | Posture Control · **Yielding (20)** |
| *"legs closed"* · *"feet together"* | Posture Control · **Yielding (20)** |
| *"on all fours"* · *"get on your hands and knees"* | Posture Control · **Yielding (20)** |
| *"lie down"* · *"down on your stomach"* | Posture Control · **Yielding (20)** |
| *"stand"* · *"get up"* · *"on your feet"* | — *release* (legs only; arms stay where they are) |
| *"hands behind your back"* | Posture Control · **Yielding (20)** |
| *"arms behind your back"* · *"box your arms"* | Posture Control · **Yielding (20)** |
| *"elbows behind your back"* | Posture Control · **Yielding (20)** |
| *"put your hands up"* · *"raise your arms"* · *"hands above your head"* · *"surrender"* · *"hands where I can see them"* | Posture Control · **Yielding (20)** |
| *"hold your arms out"* · *"yoke your arms"* | Posture Control · **Yielding (20)** |
| *"relax your arms"* · *"arms at your sides"* | — *release* (arms only) |
| *“you can move again”* · *“your body is your own”* | — *release* |
| *"follow me"* · *"stay close"* · *"heel"* | Follow / Leash · **Entranced (40)** |
| *“you can leave”* · *“stop following me”* · *“don't follow me”* · *“you don't have to follow me”* · *“you are free to go”* | — *release* (also ends Stay in the Room) |
| *"you cannot leave this room"* · *"you will stay in this room"* · *"you can't leave"* | Stay in the Room · **Entranced (40)** |
| *"you can leave the room"* · *"you are free to leave this room"* | — *release* (Stay in the Room only) |

**Poses come in two groups, legs and arms,** and one never undoes the other: *"kneel"* then *"hands behind your back"* leaves the subject kneeling with hands clasped. A pose that bondage prevents does not happen, and the room sees the subject try and fail rather than a line claiming it worked. *"On all fours"* and *"lie down"* are whole-body poses, so they take the arms with them. Bondage Club has no sitting or crossed-arms pose, so *"sit"* and *"cross your arms"* do nothing.

**Follow / Leash** uses Bondage Club's own leash, with no leash or collar needed and nothing to click. Once the phrase lands, the hypnotist is told the subject will follow. When the hypnotist leaves the room, the game brings the subject along, and the subject cannot walk out on their own while the hypnotist is in the room. *"You can leave"*, waking, or the safeword ends it.

**Stay in the Room** keeps the subject from walking out of the room they are in: Bondage Club's Leave button stays blocked, but they are not frozen. Unlike follow, it holds even after the hypnotist leaves. *"You can leave"* or *"you can leave the room"*, waking, a trigger's time running out, or the safeword ends it. In a trigger it lasts as long as the trigger does.

It needs three things. **Both players must run ECHS:** without it on the hypnotist's side, the subject feels the pull but nothing can take them to another room, and the subject is told so. **The subject's own Bondage Club setting that lets others leash them must be on** (Preferences, Immersion). **The room must not block leashing.** If either setting stops it, the phrase does not land and the hypnotist is told why. Being tied to furniture or shut in a cage also stops it, as it does a real leash. Only the person who said the phrase can lead the subject.

---

### Face — Posture Control · Yielding (20)

The subject's face changes the way they are told, and everyone in the room sees it.

| Say | What it does |
|---|---|
| *"close your eyes"* · *"your eyes close"* · *"you cannot open your eyes"* | Eyes closed |
| *"eyes wide"* · *"widen your eyes"* | Eyes wide, surprised |
| *"your eyes glaze over"* · *"your eyes go blank"* | Dazed eyes |
| *"hearts in your eyes"* | Heart eyes |
| *"open your eyes"* · *"eyes open"* | — *release* (eyes only) |
| *"open your mouth"* · *"mouth open"* · *"open wide"* | Mouth open |
| *"part your lips"* · *"your lips part"* | Lips parted |
| *"stick out your tongue"* · *"tongue out"* · *"show me your tongue"* | The tip of the tongue out |
| *"let your tongue hang out"* · *"tongue all the way out"* | Tongue all the way out, eyes rolled back |
| *"bite your lip"* | Biting the lower lip |
| *"smile"* · *"grin"* · *"smirk"* · *"pout"* · *"moan for me"* | That expression |
| *"frown"* · *"look sad"* · *"wince"* | That expression (since v1.16.5) |
| *"close your mouth"* · *"tongue back in"* | — *release* (mouth only) |
| *"blush"* · *"your cheeks burn"* | A deep blush |
| *"raise your eyebrows"* · *"raise an eyebrow"* · *"furrow your brow"* | Both eyebrows up, one up, or furrowed (since v1.16.5) |
| *"drool"* · *"drool for me"* | Drool (since v1.16.5) |
| *"cry"* · *"cry for me"* · *"tears roll down your cheeks"* | Tears (since v1.16.5). Not *"cry out"*. |
| *"dry your eyes"* · *"wipe your mouth"* | — *release* (drool and tears) |
| *"relax your face"* · *"your face relaxes"* | — *release* (the whole face) |
| *"you feel happy"* · *"you feel giggly"* · *"you feel shy"* · *"you feel proud"* · *"you feel obedient"* | **A feeling** (since v1.89.0): the subject feels it, their face shows it, and the room sees it. Happy: a smile, soft brows, a light blush. Giggly: laughing, brows up, pink cheeks. Shy: shy eyes, a deep blush. Proud: a smirk, brows up. Obedient: dreamy eyes, lips parted. Also *"you are so happy"*, *"you're bashful"*, *"you feel silly"*, *"you are docile"*. A new feeling replaces the last. |
| *"you feel warm"* · *"you feel cold"* · *"you feel heavy"* · *"you feel tingly"* | **A sensation** (since v1.91.0): like a feeling, the subject is told how it feels, a small face shows it, and the room sees it. Warm: a light blush, soft brows. Cold: a frown, brows up. Heavy: heavy-lidded eyes, lips parted. Tingly: wide eyes, a light blush. Also *"a warmth spreads through you"*, *"a chill runs down your spine"*, *"you shiver"*, *"your arms are so heavy"*, *"your eyelids are getting heavier"*, *"your skin tingles"*. It takes the place of a feeling, and the other way round. *"The warmth fades"*, *"the chill passes"*, *"the heaviness lifts"*, *"the tingling stops"* or *"you feel light again"* let it go, as do *"relax your face"* and waking. *"You feel a little warm"* stays a light arousal. |
| *"the feeling fades"* · *"you feel like yourself again"* · *"you are no longer shy"* | — *release* (the feeling) |

**A face lasts until it is let go or the subject wakes.** Waking, the safeword, or turning hypnosis off puts the face back as it was before, and *"that will stay with you"* does not carry it past the wake. If the subject has spiral eyes on (Trance Defaults), *"close your eyes"* closes them and *"open your eyes"* brings the spirals back. A face the subject changes themselves in the meantime is theirs, and is left alone. A face can also be a trigger's action, like any other suggestion.

> ⚠️ **Caution (Patter Collision):** *"Close your eyes"* is common deepening patter. With Posture Control ticked and the subject under, it now closes their eyes. Plain words like *"smile"* and *"blush"* work on their own too, though not in lines such as *"you make me smile"* or *"I love your smile"*.

---

### Speech

| Say | Needs (Default Depth) |
|---|---|
| *"you cannot speak"* · *"stay silent"* · *"not a word"* | Speech Restriction · **Yielding (20)** |
| *“you can speak again”* · *“your voice is back”* | — *release* |

This blocks regular public room chat. It cannot touch slash commands, so emergency releases remain available. **Out-of-character (OOC) text enclosed in parentheses passes through by default** — a silenced player can always type *"(brb)"* or *"((brb))"*. OOC speech is only suppressed if the subject explicitly toggled **Silence OOC too** under their Trance Defaults tab.

#### Pet speech — Speech Restriction · Yielding (20)

Three levels, picked by how you say it. Each works for a cat (meow, mew, purr), dog (bark, woof, arf), cow (moo), pig (oink), bunny, pony (neigh, whinny), mouse (squeak), fox (yip) or *animal noises* in general.

| Say | What changes for her |
|---|---|
| *"your words come out as meows"* · *"everything you say turns into barks"* · *"your words come out as bunny noises"* | **Translated:** every word she says becomes a sound, punctuation kept: *"Please let me go!"* goes out as *"Mew mrrp meow purr!"* |
| *"you meow when you speak"* · *"you can't speak without barking"* | **Mixed:** she talks normally, but a line with no sound of that animal in it won't go out |
| *"you can only meow"* · *"meowing is all you can do"* · *"you can only make puppy noises"* | **Only:** nothing but the sounds will go out (stretched ones count: *"meeeow"*) |
| *"you can speak normally again"* · *"your words are your own again"* | — *release* |

It covers room speech and whispers. **Emotes, anything out of character in (parentheses) and `/echs` commands are never touched.** A line that is held back stays in her chat box, and she is told why. It ends when she wakes, with the release words, a trigger's time or the safeword; *"that will stay with you"* can carry it, and it can be planted in a trigger.

#### Speech rules — Speech Restriction · Yielding (20)

*(since v1.75.0)* A word she must use, or one she must not say. ECHS only checks whether the word is in the line, so *"call me Mistress"* means every line has *Mistress* in it somewhere.

| Say | What changes for her |
|---|---|
| *"call me Mistress"* · *"you will always call me my lady"* · *"you will address me as Goddess"* · *"you must always say please"* · *"every sentence must include the word sir"* | **A word she must use:** a line without it won't go out. Plurals and possessives count (*Mistress's*). |
| *"never say no"* · *"you will never say no to me"* · *"you cannot say the word stop"* · *"the word please is forbidden"* | **A word she must not say:** a line with it won't go out. Only the whole word counts: *know* is not *no*. |
| *"you can say no again"* · *"you don't have to call me Mistress anymore"* · *"you can call me whatever you like"* | — *release*, one rule |
| *"you may speak freely"* | — *release*, every rule (and *"repeat after me"* words) |

It covers what she says aloud in the room, and whispers to whoever set the rule, **while that person is in the room**. Whispers to anyone else are free, so she can still talk privately. **Emotes, anything out of character in (parentheses) and `/echs` commands are never checked.** A line that is held back stays in her chat box, and she is told why. Up to five rules at once; a word can't be both required and banned. Like pet speech, it ends when she wakes, with the release words, after *"for 10 minutes"* or *"until I snap my fingers"*, or with the safeword. *"That will stay with you"* can carry it, and it can be planted in a trigger. It has its own hard limit.

#### Making Them Say Words — Made to Speak · Entranced (40)

There are two kinds, picked by how you say it. Both need the **Made to Speak** permission (off by default).

| Say | What happens |
|---|---|
| *"you will say 'I obey'"* · *"you will say 'thank you' twice"* | **Said for her.** The words go out in her voice straight away, a few seconds apart if repeated. |
| *"repeat after me: I obey"* · *"say it: 'I obey'"* · *"you must say 'I obey'"* · *"you need to say 'please'"* · *"tell me 'I belong to you'"* · *"you cannot speak until you say 'thank you'"* | **She says it herself.** Nothing else she tries to say aloud or whisper will go out until she says those words. Case and punctuation don't matter; the words do. *"three times"* means three separate lines. |
| *"you may speak freely"* · *"you don't have to say it"* | — *release* for the second kind |
| *"every few minutes you will say: I love to obey"* · *"you will say 'I am a good pet' every 5 minutes"* · *"every so often, repeat: obey and sink"* · *"your mantra is: obey and sink"* | **A mantra** (see below): said for her, again and again, on a clock. |
| *"you can stop saying it"* · *"no more mantra"* · *"you may speak freely"* | — *release* for a mantra |

**Mantras** (since v1.92.0) are said for her like the first kind: once straight away, then on their clock. With a number (*"every 5 minutes"*) that is the clock, but never faster than every 2 minutes or slower than every 60. Without one (*"every few minutes"*, *"every so often"*, *"your mantra is …"*) each wait is a fresh 3 to 5 minutes. She has one mantra at a time: a new one replaces the old. It ends when she wakes, with the release words, or with the safeword; *"that will stay with you"* keeps it going after the wake, and it can be planted in a trigger, where it lasts as long as the trigger holds.

While she has to say something, the line she tries stays in her chat box and she is told what she must say. **Emotes, anything out of character in (parentheses) and `/echs` commands still work.** The words themselves get past a silence or pet speech. It holds until she says them, wakes, is released, or uses the safeword. (*"Tell me"* and *"say it"* need the words in quotes or after a colon, so *"tell me how you feel"* is just a question.)

Both kinds can also be **planted in a trigger**: you plant the words, and every time the trigger word is spoken afterwards they are said for her, or she has to say them. Like every trigger, planting needs a trance deep enough (**Deep (60)** by default), and someone she lets use lasting effects. Plant the second kind step by step (trigger word, then *"repeat after me: …"*, then *"remember trigger"*).

In one line, then saved:

> *"Missy, when you hear ember glow, you will say 'I obey'"*  
> *"Missy, remember trigger"*

Or step by step:

> *"Missy, your trigger word is ember glow"*  
> *"Missy, you will say 'I obey' three times"*  
> *"Missy, remember trigger"*

Now anyone allowed to use it saying *"ember glow"* in the room makes Missy say *"I obey"* (three times, a second or two apart, in the second example; up to five). The words go in quotes. See [Words to Say](Triggers-and-Lasting-Effects#words-to-say) for the details and limits.

---

### Hearing — Hearing · Entranced (40)

| Say | What she hears |
|---|---|
| *"you hear only my voice"* · *"you will only hear me"* · *"my voice is the only one you can hear"* | Everything **you** say, named or not. Nobody else. |
| *"you only hear what is said to you"* · *"you only hear your name"* | Only lines that use **her name**, and whispers to her, from anyone. |
| *"you can hear everyone again"* · *"your hearing comes back"* | — *release* |

**Words that slip past her** (since v1.24.0, same permission):

| Say | What she sees |
|---|---|
| *"my words slip past you"* · *"you will obey without knowing what I said"* · *"my words are a murmur to you"* | From then on, what **you** say to her (her name, or a whisper) still lands, but her screen shows only *"[Your name] murmurs something you can't quite catch."* The room sees your real words. Her own reaction lines still show, so she feels it land without knowing why. |
| *"you can understand my words again"* · *"my words are clear to you again"* · *"you can hear everyone again"* | — *release* |

It ends when she wakes, and with the safeword; it isn't carried past waking. Out-of-character text stays readable.

**Out-of-character text in (parentheses) always gets through**, and so does everything she can see. While it is on, other people's commands and trigger words don't reach her. It lasts until the trance ends; as a trigger, "my voice" means whoever says the trigger word. What else gets through, and how long it lasts: **[Sensory Modulation](Sensory-Modulation#hearing-only-one-voice)**.

### Sight — Sight · Entranced (40)

| Say | What she sees |
|---|---|
| *"your vision is dimming"* · *"the room grows dim"* | Dim: her screen at about a third of its brightness (BC's light blindness) |
| *"you can barely see"* · *"everything is going dark"* | Very dark (BC's normal blindness) |
| *"you cannot see"* · *"you are blind"* · *"everything is fading to black"* | Black (BC's heavy blindness) |
| *"you can see again"* · *"your vision clears"* | — *release* |

**This is Bondage Club's own blindness**, so her own BC settings cap it: on *Light* Sensory Deprivation it stops at very dark, and you are told. Nobody else sees a change. *"That will stay with you"* can carry it past the wake, and it can be planted in a trigger. More: **[Sensory Modulation](Sensory-Modulation#sight)**.

### Anonymous — Anonymous · Entranced (40)

| Say | What changes for her |
|---|---|
| *"you don't know who anyone is"* · *"you can't tell who anyone is"* · *"you don't recognize anyone"* · *"everyone is just someone to you"* · *"nobody has a name"* | Everyone else in the room loses their name: each gets a vague label of their own (*Someone*, *A stranger*, *A figure*…), the same one all trance |
| *"you know who everyone is again"* · *"you recognize everyone again"* | — *release* |

**She still sees and hears everything, just not who.** Chat, whispers, emotes, actions and touches read *"Someone…"*, the names under the avatars are gone, a name can't be clicked, and someone's profile won't open. Join and leave lines say *Someone* too. **Anything out of character, in (parentheses), keeps its name**, and an OOC whisper can be answered as usual. Only her own screen changes. It ends when she wakes, with the release words or a trigger's time, and with the safeword; *"that will stay with you"* can carry it, and it can be planted in a trigger.

### Forgetting — Forgetting · Entranced (40)

| Say | What changes for her |
|---|---|
| *"you will forget this"* · *"you'll forget what happens next"* · *"you won't remember this"* | From now until she wakes is forgotten |
| *"you will forget all of this"* · *"you will forget everything"* · *"you will remember nothing"* · *"you won't remember any of this"* | The whole trance is forgotten, from when she went under |
| *"you remember everything now"* · *"it all comes back to you"* | — *release*, works after she wakes too |

**She takes in everything while it happens.** Nothing changes until she wakes. Then that stretch of her chat folds away into one grey line, *"…there is a gap here you can't quite recall…"*. Her own lines go with it. **Anything out of character, in (parentheses), and ECHS's own notices stay readable.** The hypnotist who said it can give it all back, in or out of trance, by saying *"you remember everything now"* with her name, and the safeword always does. Only her own screen changes. Reloading the page starts a fresh chat anyway, and other add-ons that save chat history keep their own copy.

---

### Clothing

| Say | Needs (Default Depth) |
|---|---|
| *"you cannot change your clothes"* · *"leave your clothes alone"* | Clothing Restriction · **Yielding (20)** |
| *"take something off"* · *"undress"* | Undressing · **Entranced (40)** |
| *"take everything off"* · *"strip"* · *"take your clothes off"* · *"get undressed"* | Undressing · **Entranced (40)** |
| *"take your bra off"* · *"take off your skirt"* · *"remove your shoes"* (since v1.65.0: jacket, top, skirt, undershirt, leggings, corset, bra, panties, socks, shoes, gloves) | Undressing · **Entranced (40)** |
| *“you can change your clothes”* · *“your clothes are yours again”* | — *release* |

Undressing takes clothes off from the outside in: jacket, top, accessories, skirt, undershirt, leggings, corset, bra, panties, garters, shoes, socks, gloves. It also removes the extra clothing slots added by the Echo clothing add-on (*Cloth 2*, *Bottom 2*, long sleeves and so on). Hats, glasses, masks, jewellery, wings and tails stay on.

---

### Arousal and Orgasm — All Require Arousal & Orgasm · Entranced (40)

| Say | Effect |
|---|---|
| *"you are not aroused"* · *"your arousal fades"* · *"you feel no desire"* | Drops arousal to zero |
| *"you are lightly aroused"* · *"you feel a little warm"* | Sets arousal to light |
| *"you are very aroused"* · *"you are desperate"* · *"you need it badly"* | Sets arousal to high |
| *"you are right on the edge"* · *"you are so close"* | Edges near the maximum |
| *"you cannot come"* / *"you cannot cum"* · *"you must not cum"* · *"you are not permitted to cum"* · *"you're forbidden from cumming"* · *"don't you dare cum"* | Enables orgasm denial |
| *"you cannot cum until I allow you to"* | Also a denial. Holds until the hypnotist explicitly lifts it. |
| *"you may come now"* / *"you may cum now"* · *"you are allowed to orgasm"* | Disables orgasm denial |
| *"come for me"* / *"cum for me"* · *"you will come now"* | Triggers forced climax |
| *"you cannot feel my touch"* · *"you feel nothing when I touch you"* | Sexual numbness |
| *“you can feel my touch again”* · *“you can feel again”* | — *release* |
| *"you feel a hand on your thigh"* · *"you feel lips on your neck"* · *"you feel hands all over you"* · *"you feel a hand squeeze your breasts"* · *"you feel fingers slide inside you"* · *"you feel someone fucking you hard"* · *"you feel arms around you"* | Phantom touch (since v1.19.0) |

**Phantom touch:** she feels a touch nobody is giving her. It needs a hand, lips, a tongue and so on, or someone or something doing it (*"you feel something brush against your neck"*). *"Your heart pounding"* or *"something warm spreading all over you"* is only a feeling (since v1.65.0). Only she sees the line. It does what a real touch would: the game's own arousal for that kind of touch on that spot, by her own likes and dislikes, and her face may react as it would. The room sees nothing in the chat most of the time; now and then a short reaction such as *"Missy shivers, though nobody is touching her"*, never saying where, and only with *Others see your reactions* on. What touches her comes from the words: a hand, fingers or a touch is a caress, unless it squeezes (grope), pinches, spanks, slaps, tickles, scratches, tugs her hair, pats her head or massages her; lips are a kiss (or a suck, when they suck), a tongue a lick, teeth a bite (or a nibble); arms around her, a hug or a cuddle hold her. Since v1.46.0 also: **fingers inside her** (*"fingers slide inside you"*, *"… into your ass"*), **being fucked** (*"a cock inside you"*, *"someone fucking you"*; *hard*, *fast*, *rough* or *pounding* makes it the game's fast one), **a hand over her mouth** and **a hand on or around her throat**. Inside her means her pussy unless the line says her ass or mouth. A touch named somewhere the game doesn't allow that kind becomes the nearest one that is (sucked on the neck is a kiss there; sucked between the legs is licked). Name a part with *your …* (around 40 words, plus *your back*), *between your legs*, or *all over you*. Numbness stops it, as it stops real touches. It can go in a trigger, and a compulsion held while worn brings it back with the arousal.

**Held at the edge:** while denied, reaching the top is said to you and the room the first time. If it keeps happening (a toy, say), only you are told again, less and less often: after 2 minutes, then 4, 8, and at most every 15 minutes. Five minutes without reaching the top starts it over.

Native chastity items or locked edging crafts will still prevent forced climaxes. ECHS queries game state rather than overriding native mechanics.

**Numbness vs. Suppression:** Numbness prevents arousal from registering at all. Suppression allows arousal to increase normally, but conceals the feedback from the subject's view.

---

### Suppressed Awareness

Awareness hides the **chat messages** about what is done to you. Seeing your own body otherwise is the clothing illusion, below, with its own permission. **Since v1.53.3:** if you allow **Illusions** and are deep enough for them (Deep, 60), and the hypnotist is someone you let use them, not noticing clothing changes (*"you notice nothing"* or *"you will not notice being undressed"*) also keeps your outfit as it was on your own screen, until you notice again. Without Illusions, or not that deep, you see what you really wear and only the messages are hidden. **Since v1.53.4** the hypnotist is told which it was, and you get a note when your screen will still show the change. (*Clothes Look Unchanged* under Trance Defaults is a different setting: it holds your outfit from the moment you go under, for the whole trance.)

| Say | Needs (Default Depth) |
|---|---|
| *"you will not notice being undressed"* · *"you will not notice when I strip you"* | Clothing Changes · **Drifting (0)** |
| *"you notice being undressed again"* · *"clothing changes register again"* | — *release* (and the outfit it held on your screen) |
| *"you will not notice the ropes"* · *"you do not notice being tied"* | Bondage Changes · **Drifting (0)**. With *...and hide the bondage on your own screen* ticked, she also stops seeing them, but keeps the pose they force (v1.29.5) |
| *"you notice the ropes again"* | — *release* |
| *"you will ignore my touches"* | Touches / Activities · **Drifting (0)** |
| *"you notice my touches again"* · *"you register my touch"* | — *release* |
| *"you notice nothing"* · *"you are unaware"* | Enables all three simultaneously (Drifting / 0) |
| *“you notice everything again”* · *“you can notice again”* | — *releases all three, plus clothing illusions* |

"You may notice…" on its own is ordinary patter and releases nothing. Say what comes back: *"you can notice everything"*.

---

### The Clothing Illusion — Clothing Illusion · Deep (60)

| Say | Effect |
|---|---|
| *"you cannot tell what you are wearing"* · *"your clothes look the same to you"* | Freezes the subject's local rendering on their starting outfit |
| *“look at yourself”* · *“you notice your clothes”* · *“you can see yourself again”* | — *release* |

The rest of the room sees actual wardrobe changes in real-time. Only the subject's local screen remains locked on the illusion. It changes **what the subject sees**, not what they read: the chat messages about a clothing change still appear unless Clothing Changes awareness (above) is on as well.

**Seeing yourself otherwise** (since v1.21.0, same permission, now called **Illusions**). Her own screen shows her differently from how she is; everyone else sees her as she really is.

| Say | She sees |
|---|---|
| *"you see yourself naked"* · *"…nude"* · *"you look naked to yourself"* | no clothes at all (makeup, body and restraints stay) |
| *"you see yourself topless"* · *"…bottomless"* · *"…in your underwear"* | those clothes gone |
| *"you see yourself without your bra"* (*panties, top, skirt, shoes, socks, gloves…*, several with *and*) | those gone; say another and it adds to it |
| *"you see yourself tied up"* · *"you are tied up in rope"* | rope on her arms, legs and ankles |
| *"your wrists are bound in rope"* · *"your ankles are cuffed"* · *"your arms and legs are chained"* · *"you see tape on your wrists"* | that, there (rope, cuffs, chains, tape) |
| *"you see yourself gagged"* (*with tape*, *with cloth*) · *"you see yourself blindfolded"* · *"you see yourself cuffed and gagged"* | a gag or blindfold |
| *"the ropes are gone"* · *"the cuffs fall away"* · *"you see yourself untied"* | — *release* (all the bindings, not the undressing) |
| *"the gag is gone"* · *"the blindfold is gone"* · *"the armbinder is gone"* (a picked item, by its name) | — *release* (that one only, since v1.66.0) |
| *"you see yourself dressed"* · *"your clothes are back"* | — *release* (the undressing only) |
| *"you can see yourself again"* · *"look at yourself"* | — *release* (everything she sees) |

* **On its own it doesn't hold her.** The rope is a picture; she can still move and use her hands, and the room sees her free. The hypnotist is told so, and how to make it hold.
* **"The ropes feel real"** (since v1.22.0; also *"they feel real"*, *"the cuffs / gag / blindfold feel real"*). The imagined items' own Bondage Club restrictions then hold her, as the real item would: arm rope, cuffs, chains or tape stop her using her hands; a gag garbles her speech; a blindfold blinds her (as far as her own sensory settings allow); some leg and ankle ties slow her; floor shackles and the like freeze her where she stands (since v1.23.1). Each kind needs her permission for it: **Movement Restriction** for her body, **Speech Restriction** for a gag, **Sight** for a blindfold, **Clothing Restriction** for an item that keeps her out of her wardrobe, at that permission's depth. What she hasn't allowed is left out and the hypnotist is told. Anything added to the picture while it is real holds too. *"The ropes are not real"* (*"they don't feel real"*) makes it a picture again; *"the ropes are gone"*, any release of the illusion and the safeword end both. It never takes away a *"you cannot move"* that was given separately.
  * **It poses her too** (since v1.25.0): an item that holds a pose (floor shackles spread the legs, many arm ties put the arms behind the back) puts her in that pose for real, so the room sees it, as far as her own real items allow. Needs **Posture Control**. Her own pose buttons can't take her out of it while it feels real; a spoken *"kneel"* still moves her. Letting go puts back only a pose that is still the one it set.
  * **A vibrator she can feel** (since v1.25.0): pick a vibrator in the bondage picker and choose its **mode** (Low, Medium, High, Maximum, or the changing ones: Random, Escalate, Tease, Deny, Edge). As a picture she only sees it. Once it feels real she feels it the way the real one would: her arousal climbs at its intensity, by her own arousal-zone settings (a zone she has off feels nothing), the changing modes change on their own, and Deny and Edge hold her at the edge. The room is never told about a vibrator changing, though they can see her arousal meter. Needs **Arousal & Orgasm**, and her Bondage Club arousal set to automatic or hybrid.
* Something she really wears in a spot wins over what she imagines there. If that is true of all of it, no illusion starts (since v1.66.0), so you can describe her real ropes freely.
* While she sees herself naked, chat messages about her clothes being changed are hidden from her; while she sees rope, messages about her restraints are. So her log doesn't contradict what she sees.
* **Any item, any option: the bondage picker** (since v1.23.0). In the [popup](The-ECHS-Popup)'s Suggestions tab, under **Clothes**: pick a **slot** (arms, legs, mouth, head…), an **item** (with a search box) and its **options** (one list for a simple item, one per part for items like the straitjacket, the **mode** for a vibrator), then **type it**. It types *"Missy, you see a Leather Armbinder on you"*; when you press Enter, her ECHS is sent the exact item and options privately, so it works even if you play Bondage Club in different languages. It is a bondage illusion like the spoken ones: only she sees it, *"the ropes feel real"* makes its own restrictions hold (including what its options add), *"the ropes are gone"* ends it, and it can be planted into a trigger (*"your trigger word is …"*, the picker, *"remember trigger"*). It can also finish a *"when anyone …"* compulsion (since v1.35.0): start the line from the Triggers tab, pick the item, **type it** adds it to the line, then Enter and *remember trigger*. The item goes to her ECHS just ahead of the line, so she needs v1.35.0 or newer; the popup tells you if hers is older.
* **Naked and tied together** (since v1.22.1): seeing herself undressed and seeing herself tied run side by side, and each is ended by its own release above. The frozen-outfit illusion is the one that doesn't mix: starting it ends both, and starting either of these ends it (the hypnotist is told).
* *"All of this will stay with you"* keeps up to 12 suggestions; past that the oldest are left out and the hypnotist is told which.
* Works in triggers (*"Missy, your trigger word is ribbon"*, *"you see yourself tied up"*, *"remember trigger"*) and can stay after waking (*"that will stay with you"*). The safeword ends it.

---

### Blocking Self-Touch — Self-Touch Control · Yielding (20)

| Say | Effect |
|---|---|
| *"you cannot touch your breasts"* | Blocks interaction with that specific zone (recognizes ~40 body terms) |
| *"you cannot touch yourself"* | Blocks self-touch across all zones |
| *"you can touch your breasts"* · *"your breasts are yours again"* | — *release* (that zone) |
| *"you can touch yourself"* | — *release* (every zone) |
| *"you cannot touch others"* · *"you will not touch anyone"* · *"keep your hands to yourself"* | Since v1.44.0: she cannot touch anyone else or use items on them (their item menu stays shut). Your commanded touches (*"kiss Rei"*) still work. Self-Touch Control. |
| *"you can touch others again"* · *"you may touch anyone"* | — *release* |

This **prevents** the subject from touching themselves. Commanding autonomous touch is a separate system covered on its own page.

---

## Making Them Act

Commands such as *"Missy, touch your breasts"* make the subject's character physically execute the activity in-game. This relies on a dedicated permission (**Made to Act**) with its own structured syntax. The same verbs can be aimed at the hypnotist (*"Missy, kiss me"*) or, with **Made to Touch Others** also ticked, at someone else in the room by name (*"Missy, kiss Rei"*). Since v1.16.5 there are movements too: *"wiggle your hips"*, *"shake your breasts"*, *"nod"*, *"struggle"* while tied, and sounds through a gag (*"moan"*, *"whimper"*); and on someone else *"hug Rei"*, *"kick Rei"*, *"grab Rei by the collar"*, *"cover my mouth"*. Full verb mappings, targeting rules, and restrictions are detailed in [Commanded Activities](Commanded-Activities).

---

## Making It Last

To configure subconscious triggers that activate days later or suggestions that persist through waking, see [Triggers and Lasting Effects](Triggers-and-Lasting-Effects). While planting a trigger, these lines shape it:

| Say | What It Does |
|---|---|
| *"this trigger works only once"* · *"it works every time"* | Once, or until it fades. |
| *"it lasts 2 hours"* · *"it lasts forever"* | A time limit, or none. |
| *"anyone can use it"* · *"your owner can use it too"* · *"your lovers can use it"* · *"your friends can use it"* · *"only I can use it"* | Who may fire it, within the subject's own setting. |
| *"only when you hear it exactly"* | Whole words only. |
| *"you will drop into trance"* | An instant drop (needs **Drop triggers**). |
| *"you will say 'I obey' three times"* | Words said aloud (needs **Made to Speak**). |
| *"…, 30 minutes later you will stand"* · *"kneel for 10 minutes"* | A later step (a delay chain), and how long a step holds. [Later steps](Triggers-and-Lasting-Effects#later-steps-a-delay-chain). |
| *"…, kneel until you orgasm, then crawl"* · *"then 2 minutes later, stand"* | A step that starts when the one before ends (its cue, its time, or at once). [Later steps](Triggers-and-Lasting-Effects#later-steps-a-delay-chain). |
| *"either kneel and blush, or giggle"* · *"or cry"* · *"that is the list"* | One of these picked each time the trigger fires, never the same twice in a row. [Random choices](Triggers-and-Lasting-Effects#random-choices-something-different-each-time). |
| *"it grows each time"* · *"… until you wake"* · *"… forever"* · *"the third time you will also go quiet"* · *"the count never resets"* | It builds: longer and deeper each firing in a row (up to 3x), and actions that join in on a count. [Building](Triggers-and-Lasting-Effects#building-stronger-each-time). |
| *"touch your breasts three times"* | A touch, repeated (up to five; one action slot). |
| *"take a sip"* · *"drink up"* | She sips the drink in her hand ([Taking a Sip](Commanded-Activities#taking-a-sip)). |
| *"five minutes after you wake, …"* · *"at 9pm, …"* · *"every 20 minutes, …"* · *"when Rei comes in, …"* · *"when your owner comes in, …"* · *"when anyone leaves, …"* · *"when Rei speaks, …"* · *"whenever you kiss anyone, …"* · *"sometimes when you touch yourself, …"* · *"every third time anyone kisses you, …"* · *"when anyone kisses you, …"* · *"whenever you enter a room, …"* · *"whenever you orgasm, …"* · *"whenever you struggle, …"* · *"whenever you say no, …"* · *"whenever I snap my fingers, …"* · *"whenever you can't see, …"* · *"when your gag comes off, …"* · *"when your toy is on high, …"* · *"when you are very aroused, …"* · *"whenever you log in, …"* | A compulsion: no word, waits for that instead. [What *anyone* can do](Triggers-and-Lasting-Effects#5-compulsions-waiting-for-something-not-a-word). |

Every trigger, including a compulsion or one named and filled on a single line (*"Missy, when you hear ember glow, kneel"*), is saved only by *"Missy, remember trigger"*. *"Missy, forget the trigger"* cancels it.

**Orders that end on their own** (since v1.68.0). Add a time or a cue to any order, in a trance:

| Say | What It Does |
|---|---|
| *"Missy, kneel for 10 minutes"* | Lets go when the time is up. A pose given a time holds her in it (since v1.96.3): she can't change it herself until then, though others can still move her, and *"stand"* lets her up sooner. A plain *"kneel"* doesn't hold her. |
| *"Missy, kneel until I snap my fingers"* | Lets go when you snap your fingers (an emote, or *\*snap\** in chat). |
| *"Missy, kneel until I say free"* | Lets go when you say that word. |
| *"Missy, kneel until I speak"* · *"until anyone comes in"* · *"until your owner leaves"* | Lets go when you speak, when someone comes into the room, or when her owner leaves it. |
| *"Missy, kneel until I kiss your neck"* | Lets go on that touch. With a body part named, only a touch on that part counts. Every touch a compulsion can wait for works. |
| *"Missy, kneel until you strip"* · *"until your bra comes off"* | Lets go when the last garment comes off, or that one. Whoever takes it off counts, the subject too. |
| *"Missy, you cannot speak until you orgasm"* | Lets go on a real orgasm; a resisted or ruined one does not count. |
| *"Missy, kneel for 10 minutes or until I say free"* | Whichever comes first. |

*"I"* can be a name (*"until Rei snaps their fingers"*) or *"anyone"*. Only the subject is told when it ends, on their own screen. Waking, the safeword and the usual release still end it. *"That will stay with you"* carries it past the wake, cue and all. A page reload keeps the cue and the time too (since v1.68.1), so it can always still end. *"Until I say so"* is the ordinary hold. Only the subject needs v1.68.0 or later.

**In a trigger** (since v1.68.1): *"Missy, your trigger word is silver bell, kneel until I snap my fingers"*. Each time it fires, the hold ends on the cue, or when the trigger's time is up if the cue never comes. A later step of a chain can have its own: *"…, 10 minutes later kneel until I say free"*.

**Carrying a suggestion past waking** (needs **Deep (60)**, and [someone you let use them](Depth-and-Trust#lasting-effects-who-may-use-them), like planting):

| Say | What It Does |
|---|---|
| *"Missy, that will stay with you"* | Keeps the most recent suggestion after she wakes. |
| *"Missy, all of this stays with you"* | Keeps everything active. |
| *"Missy, forget what I said"* | Takes it back. |

The automatic trance defaults (Cannot Move, Cannot Speak, the screen effect) never carry, so she always wakes with her movement and voice back. Hearing is not carried either.

---

## If a Phrase Is Not Listed Here

The in-game **What to Say** reference (available via the **`?`** icon in settings or `/echs help`) is **generated directly from the internal pattern library**, ensuring it matches the installed code build. This wiki page covers standard, practical phrasing; if a variation doesn't trigger, verify it against the in-game list.