# ECHS test script: v1.13.0 RC, the ECHS popup, all five stages (job4.md)

**Sections A–E need only Missy**, in any room. **Section F (People)** also needs Missys Helper in the
same room, on **any** ECHS (stable is fine). **Sections G–J (stages 3–5)** need **both on the test
build**: G is Missys Helper's window as hypnotist, H is Missy's window as subject.
Branch `feat/echs-popup`, not merged anywhere. The v1.12.7–1.12.9 script, still to be run, is now
`script_test_v1.12.9.md`.

Every step gives **Do**, **Expect** and **Fail if**. Tick each box (`[x]`) and **save the file** as you go.

**What stage 1 is:** a round spiral button in chat rooms opens a dark window you can drag. Its one
**Commands** tab lists the `/echs` commands in +/- groups. Clicking one **types it into the chat
box but does not send it**. The red **Safeword** button at the bottom runs the safeword straight
away. Stage 2 adds a **People** tab, which the window opens on: everyone in the room running ECHS,
and clicking one types `/echs induce <them>`. Stage 3 adds **Suggestions** (shown while someone is
under you: what you can say to them, in +/- groups, typed with their name) and **Me** (shown while
someone is attempting you or has you under: your own Agree/Fight/Wake buttons). Stage 4 greys out
what won't land: while someone is under you, their ECHS tells yours which kinds of suggestion they
allow and whether they are deep enough, and the Me tab shows your depth. Stage 5 adds **Triggers**: planting lines for whoever is under you, what
you planted in each person here (say it / release / remove), and your own triggers and fade speed.

---

## 0. Setup

- [ ] **0.1 Load the test build on Missy.** Switch off the normal ECHS script (or FUSAM's ECHS), install
  `file:///D:/Games/BC-Bot/HypnosisAddon/dist/HypnosisAddon.user.js`, then F5.
  **Expect:** `Erotic Chat Hypnosis Suite (ECHS) · v1.13.0 RC · /echs help`
  **Fail if:** any other version.

- [ ] **0.2 Back up.** Missy types `/echs export` and saves the line. Z.1 restores it.

## A. The button

- [ ] **A.1 Not outside rooms.** Look at the Main Hall.
  **Expect:** no round spiral button.
  **Fail if:** a spiral button anywhere on the Main Hall.

- [ ] **A.2 In a room.** Join any room.
  **Expect:** a round light-purple button with the ECHS spiral on the **left edge, a little below
  the middle**. Hovering it shows *ECHS — commands and help (drag to move)*.
  **Fail if:** no button, two buttons, or it sits on top of another add-on's icon (note which one).

- [ ] **A.3 Hides over an item menu.** Click any character to open their item menu.
  **Expect:** the spiral button disappears; close the menu and it comes back.
  **Fail if:** it stays over BC's menu buttons.

- [ ] **A.4 Drag it.** Press on the button, drag it somewhere else, let go.
  **Expect:** it follows the mouse and stays where you drop it. The window does **not** open.
  **Fail if:** it jumps back, or the window opens on letting go.

- [ ] **A.5 Remembered.** F5, log back in, rejoin the room.
  **Expect:** the button is where you left it in A.4.
  **Fail if:** back at the left edge.

## B. The window

- [ ] **B.1 Open.** Click (don't drag) the spiral button.
  **Expect:** a dark window titled **ECHS v1.13.0 RC** with a **×**, two tabs **People** (chosen) and
  **Commands**, a status line *Click anything to type it into the chat box. Nothing is sent until you
  press Enter.* and a red **Safeword — stop everything** button at the bottom.
  **Fail if:** nothing opens, or the page behind stops responding.

- [ ] **B.2 Groups.** Click the **Commands** tab and look at the list.
  **Expect:** **− Hypnosis** open (agree, ignore, fight, trust, wake…), and **+ Your data** and
  **+ Checking things** closed. In a room that is *not* Hypno Testing, **no "Testing room only"**.
  **Fail if:** groups missing, all open, or the Testing group shown outside Hypno Testing.

- [ ] **B.3 +/−.** Click **+ Your data**, then **− Hypnosis**.
  **Expect:** Your data opens (export, import, reset…) and Hypnosis closes. The signs flip.
  **Fail if:** nothing changes, or the window jumps.

- [ ] **B.4 Drag the window** by its title bar (the ECHS line), drop it elsewhere, then close it with ×
  and open it again with the spiral.
  **Expect:** it reopens where you dropped it.
  **Fail if:** it can't be dragged, or reopens at the start position.

- [ ] **B.5 Can't be lost.** Drag the window as far off the right or bottom edge as you can.
  **Expect:** a strip of it always stays on screen to grab again.
  **Fail if:** it disappears completely.

- [ ] **B.6 Testing group.** Go to **Hypno Testing** and open the window.
  **Expect:** a **+ Testing room only** group at the end.
  **Fail if:** missing there.

## C. Typing, not sending

- [ ] **C.1 A command with nothing after it.** Open **Hypnosis**, click **/echs effects**.
  **Expect:** the chat box reads `/echs effects`, with the cursor at the end, and nothing is sent.
  Status: *Typed. Press Enter to send it.* Pressing Enter runs it as if you had typed it.
  **Fail if:** it sends by itself, the box stays empty, or the text goes somewhere else.

- [ ] **C.2 A command that needs a name.** Click **/echs trust <name|number>**.
  **Expect:** the chat box reads `/echs trust ` (with a space), the cursor at the end, and the
  status *Typed. Finish it (<name|number>), then press Enter.*
  **Fail if:** it sends, or the space is missing.

- [ ] **C.3 Replaces, doesn't add.** Type some words in the chat box, then click **/echs session**.
  **Expect:** the box holds only `/echs session`.
  **Fail if:** the old words are still in front of it.

- [ ] **C.4 While under.** (Optional, needs Missys Helper.) While Missy is tranced with *Cannot Speak*
  on, click **/echs wake** and press Enter.
  **Expect:** the command runs normally (typed commands aren't speech).
  **Fail if:** refused as speech.

## D. Safeword and the setting

- [ ] **D.1 Safeword button.** Click **Safeword — stop everything**.
  **Expect:** ECHS's own line *Safeword. Trance cleared, all effects released, everything back under
  your control.* in the chat, and status *Safeword used: everything stopped.* Nothing is typed into
  the chat box and nothing is sent to the room.
  **Fail if:** it only types `/echs safeword`, or sends anything public.

- [ ] **D.2 Switch it off.** ECHS settings → **Trance Defaults** → scroll to the bottom → click
  **ECHS popup in rooms: On**.
  **Expect:** it reads **Off**, with *No spiral button in rooms. The /echs commands still work as
  typed.* Back in the room: no spiral button and no window.
  **Fail if:** the button is still there, or the control is greyed out.

- [ ] **D.3 And on.** Click it again → **On**, back to the room.
  **Expect:** the button is back, where you last left it.
  **Fail if:** still missing.

## F. People (stage 2) — Missy and Missys Helper in the same room

- [ ] **F.1 Alone.** Missy alone in a room (or with nobody running ECHS), open the window.
  **Expect:** People tab: *Nobody else here is running ECHS, or those who are have chosen not to be shown.*
  **Fail if:** anyone listed, or an empty box with no line.

- [ ] **F.2 Someone arrives.** Missys Helper joins, with the window still open on Missy.
  **Expect:** within a few seconds, a row **Missys Helper** (her name as the room shows it, nothing
  under it; hovering shows `/echs induce Missys Helper`), and the hint line above.
  **Fail if:** no row after 10 seconds, Missy herself listed, or someone without ECHS listed.

- [ ] **F.3 Click types the induction.** Missy clicks the row.
  **Expect:** chat box `/echs induce Missys Helper`, status *Typed. Press Enter to start the
  induction on Missys Helper.* Nothing sent yet. Press Enter: the usual *Attempting an induction on…*
  **Fail if:** it sends by itself, or Enter says nobody matches.

- [ ] **F.4 State shows.** After F.3, let the attempt finish (Missys Helper answers, or it misses).
  **Expect:** a small tag on her row: *induction under way*, then *under you* / *missed: you can try
  again* / *resting: N min*, matching what happened.
  **Fail if:** no tag, or the wrong one.

- [ ] **F.5 Hiding.** Missys Helper: settings → Trance Defaults → untick **Show others that I run ECHS**.
  Missy leaves and rejoins the room (or Missys Helper does), opens People.
  **Expect:** Missys Helper is **not** listed (and no spiral over her). Ticking it again brings her back
  after a rejoin.
  **Fail if:** still listed while unticked.

- [ ] **F.6 She leaves.** Missys Helper leaves the room.
  **Expect:** her row disappears within a few seconds.
  **Fail if:** it stays.

## G. Suggestions (stage 3) — Missys Helper's window, both on the test build

Missy grants posture first: her settings → Permissions → tick the posture box, and hypnosis is on.

- [ ] **G.1 Appears when she goes under.** Missys Helper opens the popup, and inducts Missy (People →
  click Missy → Enter; Missy agrees, see H.1) until she is under.
  **Expect:** a **Suggestions** tab appears and the window **switches to it by itself**, with
  *Speaking to Missy. Click a line to type it with their name. ↺ gives something back.* and
  **− Trance** open (sink deeper, walk with me, be still, ↺ wake up); the rest closed.
  **Fail if:** no Suggestions tab, it does not switch, or another name is shown.

- [ ] **G.2 A suggestion lands.** Open **+ Body & pose**, click **kneel**, press Enter.
  **Expect:** the chat box read `Missy, kneel` before Enter; Missy kneels 2–5 seconds later.
  **Fail if:** sent without Enter, the name missing, or Missy does not kneel (note what ECHS said).

- [ ] **G.3 A release.** Click **↺ stand** (green, with ↺), Enter.
  **Expect:** `Missy, stand`, and she stands.
  **Fail if:** not marked as a release, or nothing happens.

- [ ] **G.4 Other wordings.** In Body & pose, **kneel** is first and has **+1** beside it. Click the **+1**.
  **Expect:** *on your knees* appears indented under it and the + turns to **−**. Clicking *on your knees*
  types `Missy, on your knees`; clicking **kneel** itself still types `Missy, kneel`. **−** hides it.
  Lines with only one wording (e.g. *elbows behind your back*) have no +.
  **Fail if:** no +, the wording types without the name, or the main line stops working.

- [ ] **G.4b Give-backs come last.** Open **Speech, sight & hearing**.
  **Expect:** *you cannot see · you can barely see · your vision is dimming*, then **↺ you can see again**
  under them; *you cannot speak* then **↺ you can speak again**. In Body & pose, **↺ stand** comes after
  the leg poses (after *lie down*), and **↺ relax your arms** after the arm poses.
  **Fail if:** a ↺ line sits above what it gives back.

- [ ] **G.5 Not allowed yet.** Click something Missy has not permitted (e.g. Arousal → **you are very
  aroused**), Enter.
  **Expect:** listed (no greying until stage 4); ECHS tells Missys Helper it did not land and why.
  **Fail if:** it lands without the permission, or fails silently.

- [ ] **G.6 She wakes.** Click **↺ wake up**, Enter.
  **Expect:** Missy wakes; the Suggestions tab disappears and the window goes back to **People**.
  **Fail if:** the tab stays.

- [ ] **G.7 (optional) Two subjects.** With a third account under Missys Helper as well.
  **Expect:** a row of two name buttons at the top; the chosen one is highlighted and its name is what
  gets typed.
  **Fail if:** one list for both, or the wrong name typed.

## H. Me (stage 3) — Missy's window

- [ ] **H.1 Being attempted.** Missy has the popup open while Missys Helper starts an induction.
  **Expect:** a **Me** tab appears first and is chosen by itself: *Missys Helper is trying to hypnotize
  you.* *Choose how you respond. They are never told which.* with **Agree / Ignore / Fight**.
  Clicking **Agree** types `/echs agree` (Enter to send). BC's own Agree/Ignore/Fight box still works too.
  **Fail if:** no Me tab, or a click sends by itself.

- [ ] **H.2 Under.** Once she is under.
  **Expect:** *You are under Missys Helper.* with **Wake / Fight / Agree / Ignore / What is on me**.
  **What is on me** types `/echs effects`.
  **Fail if:** wrong name, or buttons missing.

- [ ] **H.3 Safeword from here.** Click the red Safeword button.
  **Expect:** the safeword line, and the Me tab disappears (back to People). On Missys Helper's side,
  Suggestions disappears too.
  **Fail if:** the Me tab stays.

## I. Greying (stage 4) — both on the test build

Before inducting: Missy unticks **Lock settings while a session is on you** (Permissions), ticks
**posture** only (not speech, sight, hearing or arousal), and stays awake. Missys Helper opens the popup.

- [ ] **I.1 What is allowed stays lit.** Missys Helper inducts Missy until she is under; Suggestions opens.
  **Expect:** **Body & pose** and **Face** normal. **Speech, sight & hearing**, **Moving & following**,
  **Clothes**, **Awareness**, **Arousal**, **Touch** read *(not allowed)* and are faded. **Trance** is
  never faded. No *older version* line.
  **Fail if:** posture faded, Trance marked not allowed, or nothing faded at all.

- [ ] **I.2 Inside a faded group.** Open **Speech, sight & hearing**.
  **Expect:** *you cannot speak*, *you cannot see*… faded; the green **↺** lines (*you can speak
  again*, *you can see again*) **not** faded, since giving back is always allowed. Hovering a faded
  line starts *Missy hasn't allowed this.*
  **Fail if:** a ↺ line faded.

- [ ] **I.3 Clicking a faded line.** Click *you cannot speak*.
  **Expect:** it still types `Missy, you cannot speak`; status *Typed, but Missy hasn't allowed this.
  It won't land.* Press Enter: ECHS's usual refusal, and Missy is not silenced.
  **Fail if:** nothing typed, or she is silenced.

- [ ] **I.4 Allowed mid-trance.** Missy ticks **sight** in her settings while under.
  **Expect:** within about 5 seconds the sight lines on Missys Helper's popup light up (speech and
  hearing stay faded) and the group loses *(not allowed)*.
  **Fail if:** nothing changes after 15 seconds.

- [ ] **I.5 Needs deeper.** Missy ticks **arousal**, and on the **Depth** tab sets arousal to a deep
  tier (deeper than she is now).
  **Expect:** within about 5 seconds the arousal lines show an amber **deeper** tag (not faded).
  Clicking one says *Typed, but Missy isn't deep enough for this yet. Take them deeper first.*
  Then **sink deeper** (Trance) until she is deep enough: the tag goes.
  **Fail if:** no tag, or it never goes once she is deep enough.

- [ ] **I.6 Her depth.** On Missy's popup, Me tab.
  **Expect:** *You are under Missys Helper.* and a line *Depth: <tier>* using the Depth tab's names,
  moving as she goes deeper.
  **Fail if:** no depth line (unless she has the Extreme lock on, which hides it on purpose).

- [ ] **I.7 Older subject.** Missy switches to the stable ECHS (1.12.x), and is put under again.
  **Expect:** Missys Helper's Suggestions shows *Missy's ECHS doesn't say what they allow (an older
  version), so nothing is greyed.* and nothing faded. Missy sees no odd text in her chat.
  **Fail if:** anything faded, or raw `{"type":…}` text on Missy's screen.

## K. Resizing (v1.13.2) — Missy alone is enough

- [ ] **K.1 Resize.** Drag the window's bottom-right corner bigger, then smaller.
  **Expect:** it follows; the list scrolls inside it; it will not go smaller than the tabs and the
  Safeword button need.
  **Fail if:** no corner grip, or content spills outside the window.
- [ ] **K.2 Remembered.** Close it with ×, open it again; then F5 and rejoin.
  **Expect:** the same size both times.
  **Fail if:** back to the normal size.
- [ ] **K.4 Gear (v1.13.4).** Click the ⚙ in the title bar.
  **Expect:** the ECHS settings open on their first tab (not the help guide). Exit the game's usual
  way back to the room: the popup is open again where it was.
  **Fail if:** nothing happens, the guide opens instead, or the popup stays over the settings.
- [ ] **K.3 Reset.** Double-click the title bar (the ECHS line).
  **Expect:** back to the normal size; status *Back to the normal size.* Double-clicking × just closes it.
  **Fail if:** nothing happens.

## J. Triggers (stage 5) — both on the test build

Before inducting: Missy ticks **posture** and the trigger permission on her **Triggers** tab, unticks
**Lock settings while a session is on you**, and sets nothing special on Awareness. Missys Helper
opens the popup. Missys Helper needs to get Missy to a **Deep** trance (earned) to plant.

- [ ] **J.1 Nobody under.** Missys Helper, before inducting: click **Triggers**.
  **Expect:** *To plant a trigger, put someone under first. The planting lines appear here.* and
  **Triggers in you (0)**, *Nothing is planted in you.*, and the six fade speeds with the current one
  highlighted.
  **Fail if:** no Triggers tab, or planting lines shown with nobody under.

- [ ] **J.2 Planting lines.** Induct Missy, take her Deep, then Triggers.
  **Expect:** *Planting in Missy. Needs a Deep trance, on earned depth.* and **− Plant a trigger** open:
  *your trigger word is …*, *remember trigger*, *↺ cancel the trigger (start again)*. **Shape it**,
  **Compulsions** and **Keep one strong** are closed.
  **Fail if:** someone else's name, or the groups missing.

- [ ] **J.3 Plant one.** Click *your trigger word is …*, type `sleepy time`, Enter. Then Suggestions →
  Body & pose → **kneel**, Enter. Then Triggers → *remember trigger*, Enter.
  **Expect:** after the first click the chat box reads `Missy, your trigger word is ` and the status
  *Typed. Finish it (the word or phrase), then press Enter.* ECHS confirms the trigger to Missys Helper
  as it always has.
  **Fail if:** anything sent before Enter, or ECHS does not take the trigger.

- [ ] **J.4 Shaping.** Open **Shape it** and click *this trigger works only once*, *only I can use it*;
  open **Compulsions** and click *when you open your eyes, …* (type `you will kneel`).
  **Expect:** each types `Missy, …` exactly as listed; the compulsion's status asks you to finish it.
  (Planting them is optional; if you do, ECHS confirms as usual.)
  **Fail if:** wording differs from the list.

- [ ] **J.5 What you planted.** Still on Triggers, open **+ What you planted in Missy**.
  **Expect:** *They answered just now.* and a row **"sleepy time"** with its strength and *kneel*, and
  three buttons **say it · release · remove**. A compulsion (if planted) has no buttons and says
  *No word: only “remove everything I planted” below takes it away.* Under the list,
  **↺ remove everything I planted**.
  **Fail if:** no row, or *They did not answer* while Missy is right there.

- [ ] **J.6 Its buttons.** Wake Missy. Click **say it**, Enter.
  **Expect:** `Missy, sleepy time` typed; she kneels (the trigger fires). Then **release**:
  `Missy, you are released from sleepy time`, Enter, she is let go. Then **remove**:
  `Missy, forget the trigger sleepy time`, Enter: ECHS says *Removed "sleepy time"*, and the row goes
  within a few seconds.
  **Fail if:** any line is worded differently, or the row stays after removing.

- [ ] **J.7 Triggers in Missy (her side).** Plant another trigger in Missy (as J.3). On **Missy's** popup:
  Triggers.
  **Expect:** **− Triggers in you (1)**, a row **1. word hidden** (unless she shows trigger words)
  with who planted it and its strength, and **details · forget**. *details* types `/echs triggers 1`;
  *forget* types `/echs forgettrigger 1` (Enter removes it).
  **Fail if:** the number does not match what `/echs triggers` lists.

- [ ] **J.8 Fade speed.** Missy clicks **Fast**, Enter.
  **Expect:** `/echs triggerdecay fast`, ECHS confirms, and **Fast** is now highlighted.
  **Fail if:** the highlight stays on the old speed.

- [ ] **J.9 (only if Missy uses Extreme) Locked.** With Missy's Extreme lock on.
  **Expect:** *forget*, *forget all* and the fade speeds are faded; clicking still types the command
  and says *Typed, but it will be refused…* naming the Extreme lock. Enter: ECHS refuses as usual.
  **Fail if:** not faded, or a trigger is removed.

- [ ] **J.10 No flood.** Leave the Triggers tab open for a minute with Missy in the room.
  **Expect:** nothing odd in Missy's chat, no lag; Missys Helper's popup asks Missy at most twice a minute.
  **Fail if:** BC's rate-limit message, or chat stalls.

## L. Keyholders (v1.14.0) — both on the test build

- [ ] **L.1 Nobody by default.** Missys Helper opens the popup, **Keys** tab.
  **Expect:** only *Your keyholders*; no *Settings you hold keys to*.
  **Fail if:** Missy's settings appear without her choosing.
- [ ] **L.2 Missy gives take.** Missy: `/echs keyholder add Missys Helper`.
  **Expect:** Missy is told *Missys Helper is your keyholder: they can switch your settings OFF, … even
  under Extreme, and they can end your Extreme lock.* Within a few seconds Missys Helper's Keys tab
  shows *Settings you hold keys to* with Missy's boxes grouped by tab; boxes that are off are faded.
  **Fail if:** nothing appears on Missys Helper's side after 10 seconds.
- [ ] **L.3 Switch one off.** Missy ticks Posture first. Missys Helper clicks **☑ Posture Control**.
  **Expect:** it is not typed into chat; Missys Helper's status says *Asked Missy's ECHS…*, then the box
  shows ☐. Missy is told *Missys Helper (your keyholder) turned off Posture Control.* Her settings show
  it off.
  **Fail if:** typed into chat, or the box flips without Missy's settings changing.
- [ ] **L.4 Take can't switch on.** Missys Helper clicks a faded ☐ box.
  **Expect:** a refusal: *You can only switch their settings off…*; nothing changes for Missy.
  **Fail if:** it switches on.
- [ ] **L.5 Grant.** Missy: `/echs keyholder add Missys Helper grant`. Missys Helper clicks **refresh**, then
  ☐ Posture Control.
  **Expect:** it switches on; Missy is told.
  **Fail if:** refused.
- [ ] **L.6 Under Extreme.** Missy sets up Extreme (wizard, confirm). Missys Helper switches a box off, then
  clicks **end their Extreme lock** twice.
  **Expect:** the box change goes through under the lock. Then Missy is told *Missys Helper (your
  keyholder) ended your Extreme lock…* and her settings are editable again. Meanwhile Missy's own
  `/echs keyholder remove Missys Helper` was refused with the Extreme message.
  **Fail if:** the change is refused, or the lock stays.
- [ ] **L.7 Remove.** Missy: `/echs keyholder remove Missys Helper`.
  **Expect:** Missys Helper's *Settings you hold keys to* disappears within a few seconds; a click from
  an old view is refused.
  **Fail if:** they can still change anything.
- [ ] **L.8 Owner.** (If Missy has a BC owner present.) Missy: `/echs keyholder owner take`.
  **Expect:** the owner's popup shows Missy's settings; `owner off` removes it.

## E. Looks (tell me what you think)

- [ ] **E.1** Is the window size, text size and colour right next to the other add-ons' windows?
- [ ] **E.2** Does the default button spot clash with any add-on you run? Where would you rather it went?

## Z. Clean up

- [ ] **Z.1** Missy: `/echs import` with the line from 0.2.
- [ ] **Z.2** Switch back to the normal ECHS script (or FUSAM stable), then F5.

---

## M. Keyholder levels (v1.16.0, job6.md stage 1)

Two accounts in one room on the same build: Missy (subject) and Helper (keyholder).

1. Missy: popup → Keys. Every person (and "Your BC owner") has ONE **Give keys (minimal)** button;
   no "add (take)", "make take" or "grant" anywhere.
2. Click Helper's **Give keys (minimal)**: chat box reads `/echs keyholder add Helper minimal`.
   Click the same button again: `… moderate`; again: `… full`; again: `… minimal`. Nothing is sent.
3. Set it to **moderate** and press Enter. Reply names "moderate keys". Helper's row now reads
   `Helper · moderate` with **Give keys (full)** and **Take keys back**.
4. Helper: popup → Keys → Missy's settings. Hint says "You hold moderate keys".
   - A Trance Defaults box that is off (e.g. Cannot Speak): live, click it → turns on. Missy is told.
   - A Permissions box that is off (e.g. Posture Control): faded; clicking it is refused with
     "needs full keys".
   - Screen effect: any option works. Toy mode "On": faded / refused.
5. Missy: give Helper **full**. Helper: the Permissions box now works.
6. Missy: **Take keys back** → Enter. Helper's Keys tab no longer lists Missy.
7. Upgrade check (if you had v1.14/1.15 keyholders): a former *take* keyholder shows as minimal,
   a former *grant* one as moderate.
8. `/echs keyholder` lists levels by name; `/echs keyholder add Helper grant` still works (gives moderate).

---

## N. Requesting keys (v1.16.1, job6.md stage 2)

Two accounts on v1.16.1 in one room: Missy (subject) and Helper. Missy has NOT given Helper keys.

1. Helper: popup → Keys → **Ask for keys** lists Missy with **Request keys (minimal)**. Click it
   twice → chat box reads `/echs keyholder request Missy moderate`. Press Enter.
   Helper sees "Asked Missy for moderate keys. They have 30 seconds to answer."
2. Missy: a popup appears: "Helper asks for your keys", the moderate wording, a countdown, and
   **Decline** / **Give moderate keys**. Click **Give moderate keys**.
   - Missy: "You gave Helper moderate keys…". Helper: "Missy: Missy gave you moderate keys."
   - Helper's Keys tab now shows Missy's settings (moderate).
3. Helper asks again at once → "You asked Missy recently".
4. After 3 minutes, Helper asks for **full**; Missy clicks **Decline** → Helper: "Missy declined."
5. After 3 more minutes, Helper asks again; Missy does nothing for 30 s → the box closes by itself;
   Helper: "didn't answer in time"; Missy: "…timed out, so nothing changed."
6. Missy under Extreme (if you can test it): a request is refused; Missy is told it came.

## O. Full keys: Triggers choices and Depth (v1.16.2, job6.md stage 3)

Both on v1.16.2. Missy gives Helper **full** keys; Helper opens the popup Keys tab on Missy.

1. Under Missy: **Triggers** shows "Who else can fire triggers…", lifespan, duration, fade, drop
   triggers. **Stats** and **Depth** are folded (`+ Depth`); click to open.
2. Helper sets *Who else can fire* to friends → Missy: "Helper (your keyholder) set Who else can
   fire triggers planted in you to …". Missy's Triggers tab shows it (open her settings).
3. Depth: Sight `+20` → Missy's Depth tab shows the new number. "Reset to defaults" → all back,
   Missy told "reset your Depth requirements to their defaults".
4. Duration `-5` at 0 is faded; `+60` → "60 min".
5. Missy changes Helper to **moderate** → the Triggers/Depth chips go faded; clicking one says
   "needs full keys" and nothing changes.

## P. Full keys: planted triggers (v1.16.2, job6.md stage 4)

Missy has a trigger planted by a third account (Hyp) and one she planted herself; Helper has full keys.

1. Helper, Keys tab on Missy: **+ Planted in them (2)** → open. Hyp's shows "A trigger word you
   can't see · planted by Hyp" (unless Missy ticks *Show trigger words*); hers says "themselves".
2. Her own: **remove** is faded; clicking it says "They planted this in themselves…".
3. Hyp's: if Missy trusts Hyp at least as much as Helper (Stats tab), remove is faded with "don't
   trust you more than Hyp". Otherwise: click → "click again to remove it" → click → gone; Missy:
   "Helper (your keyholder) removed a trigger Hyp planted in you."
4. Under Missy's Extreme lock every remove is faded ("Extreme lock is on").
5. Helper with **moderate** keys: no Planted list at all.
6. Watch that the settings still arrive with several triggers planted (biggest message ECHS sends).

## Q. Keyholder lock (v1.16.2, job6.md stage 5)

Helper and a third account (Olive) hold Missy's **full** keys.

1. Helper, Keys tab on Missy: **lock their settings** → Missy gets "Helper asks to lock your settings".
   Decline → Helper: "Missy declined." Wait 3 min; ask again, let it time out (30 s).
2. Ask again (after 3 min), Missy clicks **Lock my settings**. Missy: "Helper locked your settings…".
   Missy's settings screen: banner "Read-only: Helper locked your settings…", boxes greyed.
3. Missy: `/echs keyholder remove Helper` → refused; `/echs decay fast` → refused. Unticking
   **Hypnosis Enabled** works (tick it back on via a keyholder or after unlocking).
4. Helper still flips one of Missy's boxes from the popup → works.
5. Olive (not the locker): **unlock their settings** → click twice → Missy: "Olive (your keyholder)
   unlocked your settings (Helper had locked them)."
6. `/echs safeword` during the lock still ends a trance.

## R. Keyholder Extreme and the keys lock (v1.16.3)

Helper holds Missy's **full** keys. For the owner steps, Missy's BC owner holds her full keys
(`/echs keyholder owner full`).

1. Helper: **start Extreme for them** → Missy sees "Helper asks to put you under Extreme" with the
   whole warning. Decline → nothing. (3 min later) Accept → Missy under Extreme, told the end date.
2. (3 min later) Helper: **extend their Extreme lock** → popup "extend … by 30 days"; Accept → the
   settings banner date moves 30 days later. Helper can still **end their Extreme lock**.
3. Helper: **lock who holds their keys** → Missy gets a popup; Accept. Missy: `/echs keyholder add
   <someone>` → refused "Helper locked who holds your keys". Someone asks for her keys → refused.
4. Helper: **unlock who holds their keys** (two clicks) → Missy can give keys again.
5. Missy's BC owner (full keys): **lock who holds their keys** → locked at once, no popup;
   Missy: "… (your owner) locked who holds your keys".
6. Missy's BC owner (full keys), Keys tab on Missy: "Their other keyholders" lists Helper; **take
   their keys back** (two clicks) → Helper loses the keys; Missy: "… (your owner) took Helper's keys back".
7. Helper (full keys, not her owner): "Their other keyholders" → **take their keys back** on someone →
   Missy gets a popup; Accept → their keys are gone; Missy: "Helper took …'s keys back (you agreed)".

## S. More movements, gagged sounds, faces (v1.16.5)

Missy under Helper, Made to Act ticked (and Made to Touch Others for step 6).
1. "Missy, wiggle your hips" / "shake your breasts" / "nod": the room shows BC's own wiggle / nod line.
2. "Missy, feel your body shake as your hips relax": no wiggle.
3. "Missy, struggle" untied: Helper is told there is nothing to struggle against. Tie her arms, say it again: she struggles.
4. Gag her: "Missy, whimper", "moan", "giggle": BC's gagged sounds. Ungag: "Missy, moan for me" is the moan face again.
5. "Missy, hug me", "kick me", "grab my collar" (Helper collared), "cover my mouth", "peck my hand": each lands on Helper.
6. With a third person: "Missy, hug <name>" (the name is kept, not cut off).
7. Faces: "frown", "raise an eyebrow", "drool", "cry for me", then "dry your eyes" (fluids gone), "relax your face".
8. Plant one: "Missy, your trigger word is wigglebug" / "Missy, wiggle" / "Missy, remember trigger"; wake; say wigglebug: she wiggles.

## T. Hypnotist hypnotized mid-induction (v1.16.6)

Three accounts: Helper, Missy, a third (Cass). All on 1.16.6.
1. Helper starts an induction on Missy; Missy answers (window running).
2. Before it lands, Cass starts an induction on Helper. Helper is told "Cass is reaching for you, so your induction on Missy ends." Missy is told Helper "is being hypnotized themselves, and lets go of you". Missy's tries are not used up.
3. Repeat with Missy's prompt still unanswered: same result.
4. Let Helper put Missy under first, then Cass inducts Helper: Missy stays under Helper.
5. Helper turns hypnosis off, Helper inducts Missy, Cass tries Helper: Cass is refused and Missy's induction carries on.

## U. "When anyone X you" compulsions, planting lines always shown (v1.16.9)

Two accounts: A (hypnotist), B (subject, Made to Speak on). Dev channel.

1. On A with nobody under: open the popup, Triggers tab. Expect the planting groups listed, greyed. Open Compulsions: the hint lists "kisses you, touches you, …". Click a line: nothing typed, the status says to put someone under first.
1b. With B under: click "+ when anyone … you, … (pick what they do)". Expect a row of choices; click "spanks you": the chat box gets "B, when anyone spanks you, ".
2. Put B under (Deep). Click "when anyone kisses you, …", finish with "you will say 'Mmm'", Enter, then "remember trigger". A is told "It fires when anyone kisses them."
3. While B is still under, A kisses B (BC activity). Expect nothing. Wake B.
4. A spanks B: nothing. A kisses B: B says "Mmm". Kiss again: nothing (one-time).
5. Plant "B, when Rei spanks you, you will say 'Ow'" plus "this trigger works every time" (Rei = a third account, or use "when I spank you"). Spank twice fast: says "Ow" once; again after 15 s: says it again.
6. B: /echs triggers shows "when anyone kisses you" / "when Rei spanks you" in B's words.

## V. Releasing and removing compulsions (v1.16.10)

A (hypnotist), B (subject), optional C. Dev channel.

1. A plants in B: "B, when anyone kisses you, you cannot move", "B, this trigger works every time", "remember trigger". Also a word trigger ("B, your trigger word is ember glow", "B, you cannot move", "remember trigger"). Wake B.
2. Kiss B: B can't move. C says "B, you are released from the compulsion": still held. A says it: B lets go; A told "still planted".
3. A's popup, Triggers tab, "What you planted in B": the compulsion row has release / remove. Click release: chat gets "B, you are released from the compulsion".
4. Click remove, Enter: the compulsion goes, "ember glow" stays; A told "Your trigger word stays".
5. A one-time one: plant "when anyone licks you, you cannot move", lick, release: A told it was one-time and is used up.
6. Set off by someone else: plant the every-time kiss one again; C kisses B (B held). C says "B, you are released from the compulsion": B lets go. C says "B, forget your compulsions": nothing removed.

## W. Instant actions (v1.16.11)

A (hypnotist), B (subject, arousal meter on, Arousal allowed, trigger duration 5 min).

1. A's popup, Suggestions, Arousal: "you are very aroused" and the orgasm line show an "instant" tag; Body & pose "kneel" doesn't.
2. Plant "hot flush" = "you are very aroused" + "this trigger works only once". Wake B. Say "hot flush": arousal jumps. B: /echs triggers: it's gone at once. No "loosens on its own" 5 minutes later.
3. Plant "stuck" = "you are very aroused" + "you cannot move". Fire it: B can't move; /echs forgettrigger refused (holding); after 5 min B can move again.

## X. "Whenever" and same-line options (v1.16.12)

A (hypnotist), B (subject; Longest a new trigger lasts = No limit).

1. B under. "B, whenever anyone gropes you, you will say 'Oh'" then "B, remember trigger". Nothing said at planting; A told it works every time. Wake B. Grope twice (15 s apart): "Oh" both times.
2. Again with "B, when anyone kisses you, you will say 'Mm', this trigger works every time" + remember. A sees "it will work every time"; the saved action is say "Mm" (not the option words).

## Y. Reactions: "sensitive" (v1.16.13)

A (hypnotist), B (subject: Made to Speak on, trigger duration 5 min, Longest a new trigger lasts = No limit), C (anyone).

1. B under (Deep). "B, your trigger word is sensitive", "B, whenever anyone gropes you, you will say 'Oh'", "B, remember trigger". A told "Added a reaction…" and SAVED.
2. Wake B. C gropes B: nothing.
3. A says "sensitive". B told something switches on. C gropes: B says "Oh". Again after 15 s: "Oh" again.
4. A: "B, you are released from sensitive". C gropes: nothing.
5. "sensitive" again; wait 5 minutes; grope: nothing (it wore off).
6. B: /echs triggers shows "sensitive" (if words shown) and a compulsion "…, while one of your triggers is on". A: "B, forget the trigger sensitive": both gone.

## Z. Item compulsions: "whenever anyone gags you" (v1.16.15)

A = Missys Helper (hypnotist), B = Missy (subject: Arousal allowed, meter not Inactive, Triggers on), C = anyone else if handy (A can stand in). Both on the dev build; startup line shows v1.16.15 D.

- [ ] 1. **Do:** B under (Deep). A says "Missy, whenever anyone gags you, you are very aroused", then "Missy, remember trigger", then "Missy, wake up". **Expect:** A told "…It fires when anyone gags them." **Fail if:** it's stored as a word trigger called "gags you", or nothing is planted.
- [ ] 2. **Do:** A (or C) puts a ball gag on B through B's item menu. **Expect:** B's arousal jumps. **Fail if:** nothing happens.
- [ ] 3. **Do:** Take the gag off, wait 15 s, put a different gag on (any mouth slot, e.g. the second mouth layer). **Expect:** fires again. **Fail if:** only the first mouth slot counts.
- [ ] 4. **Do:** Put rope on B's arms. Use a feather/tickle item on B. Take the gag off. **Expect:** none of these fire it. **Fail if:** any does.
- [ ] 5. **Do:** B puts a gag on herself. **Expect:** nothing. **Fail if:** it fires.
- [ ] 6. **Do:** A plants "Missy, when I tie your arms, you will say 'Oh'" (under, remember trigger, wake). A ties B's arms; then C ties B's legs. **Expect:** "Oh" for A's arms only, once. **Fail if:** legs fire it, or C fires an "I" one.
- [ ] 7. **Do:** Plant "Missy, whenever anyone locks something on you, you will say 'Click'". Add a padlock to B's gag. **Expect:** "Click". **Fail if:** nothing, or it also fired when the gag went on.
- [ ] 8. **Do:** Open the popup's Triggers tab, click "whenever anyone … you". **Expect:** the list shows gags you, blindfolds you, collars you, ties your arms, ties your legs, ties you up, locks something on you. **Fail if:** they're missing.
- [ ] 9. **Do:** "Missy, forget your compulsions" (A). **Expect:** all gone; gagging does nothing. `/echs safeword` also clears them.

## Z2. "Fucks you" / "rides you" (v1.16.16)

A = Missys Helper wearing a strap-on, B = Missy (Arousal allowed, meter not Inactive). Startup line v1.16.16 D.

- [ ] 1. **Do:** B under. A: "Missy, whenever anyone fucks you, you are very aroused", "Missy, remember trigger", "Missy, wake up". **Expect:** A told "…It fires when anyone fucks them." **Fail if:** stored as a word trigger.
- [ ] 2. **Do:** A uses Slow Penetration on B's vulva with the strap-on. **Expect:** B's arousal jumps. Wait 15 s, Fast Penetration on her butt: fires again. **Fail if:** nothing.
- [ ] 3. **Do:** A kisses B; B uses Penetrate on A. **Expect:** neither fires it. **Fail if:** either does.
- [ ] 4. ~~rides you~~: removed in v1.16.17 (the game has no such activity). Skip.

## Z3. "Missy, fuck me" (v1.16.17)

A = Missys Helper (hypnotist, bare from the waist down, BC arousal settings allow penetration), B = Missy (Made to Act on; wearing a strap-on for steps 2-6). Startup line v1.16.17 D.

- [ ] 1. **Do:** B NOT wearing a strap-on, under A. A: "Missy, fuck me". **Expect:** A told "[command] Refused — they aren't wearing a strap-on, or anything else to do that with." **Fail if:** anything else, or nothing.
- [ ] 2. **Do:** B puts on a strap-on. A: "Missy, fuck me". **Expect:** chat shows B *slowly* penetrating A's vagina. **Fail if:** fast, another spot, or nothing.
- [ ] 3. **Do:** A: "Missy, fuck me hard with your strap-on". **Expect:** B *roughly* penetrates A's vagina.
- [ ] 4. **Do:** A: "Missy, fuck my ass". Then "Missy, fuck my mouth". **Expect:** slow, butt; then slow, mouth (A's mouth must be open/ungagged). **Fail if:** wrong spot.
- [ ] 5. **Do:** Tie B's arms (rope). A: "Missy, fuck me". **Expect:** still lands. **Fail if:** refused for being bound.
- [ ] 6. **Do:** A puts on a skirt or panties. "Missy, fuck me". **Expect:** "…didn't land on you — your pussy has to be bare and empty…". **Fail if:** it lands through clothes, or no reason.
- [ ] 7. **Do:** With C in the room and B's "Made to Touch Others" OFF: "Missy, fuck C" (C's exact name). **Expect:** refused, names "Made to touch others". ON: it lands on C if C's settings allow; if not, only "didn't land".

## Z4. "Suck my strap-on" (v1.16.18)

A = Missys Helper wearing a strap-on with nothing over it, B = Missy (Made to Act; not gagged). Startup line v1.16.18 D.

- [ ] 1. **Do:** B under A. A: "Missy, suck my strap-on". **Expect:** chat: B sucks on A's strap-on. **Fail if:** nothing, or a plain suck somewhere else.
- [ ] 2. **Do:** Gag B. Same line. **Expect:** A told "…didn't land on you — you need a strap-on on, nothing over it, and their mouth free…". **Fail if:** it lands.
- [ ] 3. **Do:** Ungag B, wake her. Swap roles: B wears the strap-on. A plants (B under): "Missy, whenever anyone sucks your strap-on, you are very aroused", "Missy, remember trigger", wake. A uses Suck On B's strap-on. **Expect:** B's arousal jumps. **Fail if:** nothing.
- [ ] 4. **Do:** A sucks B's nipples (plain Suck). **Expect:** that compulsion does NOT fire.

## Z5. Chastity, plugs, vibes (v1.16.19)

A = Missys Helper, B = Missy (Made to Speak on). Startup line v1.16.19 D. For each, plant with B under, "Missy, remember trigger", then wake.

- [ ] 1. **Do:** "Missy, whenever anyone locks you in chastity, you will say 'Locked'". A puts a chastity belt on B. Then (15 s later) a chastity bra. **Expect:** "Locked" each time. **Fail if:** either is missed.
- [ ] 2. **Do:** A puts ordinary panties-type restraint or a harness on B's pelvis that is NOT chastity. **Expect:** no "Locked". **Fail if:** it fires.
- [ ] 3. **Do:** "Missy, whenever anyone plugs you, you will say 'Plugged'". A puts a butt plug (or a tail plug) on B. **Expect:** "Plugged". A puts a vibrating egg in her vulva: no "Plugged".
- [ ] 4. **Do:** "Missy, whenever anyone puts a vibrator in you, you will say 'Buzz'". A puts a vibrating egg in B's vulva; 15 s later a dildo. **Expect:** "Buzz" each time. **Fail if:** missed.
- [ ] 5. **Do:** A puts a chastity cage in B's vulva slot (if B's body allows) or a cockring. **Expect:** no "Buzz" (a cage does say "Locked" if step 1's compulsion is still planted).
- [ ] 6. **Do:** /echs safeword. **Expect:** all three cleared.

## Z6. Holding while worn (v1.16.20)

A = Missys Helper, B = Missy (Arousal allowed, meter not Inactive, Triggers on, "Minutes a fired trigger lasts" = 5). Startup line v1.16.20 D.

- [ ] 1. **Do:** B under. A: "Missy, whenever anyone gags you, you are very aroused and you cannot move", then "Missy, this trigger holds while you wear it", then "Missy, remember trigger", "Missy, wake up". **Expect:** A told "…it holds for as long as they wear the item…". **Fail if:** told it's ignored.
- [ ] 2. **Do:** A gags B. **Expect:** B aroused and frozen. Wait 7 minutes with the gag on. **Expect:** still frozen (no "loosens on its own"); arousal topped up at about 2, 4, 6 minutes, then not again until about 11. **Fail if:** it lets go at 5 minutes, or arousal never comes back.
- [ ] 3. **Do:** Swap the gag for a different gag. **Expect:** still held; no second fire. Then take the gag off. **Expect:** within ~5 s B sees "As it comes off, whatever it was holding in you lets go." and can move. **Fail if:** still frozen.
- [ ] 4. **Do:** Gag again (held), then A: "Missy, you are released from the compulsion". **Expect:** lets go with the gag still on; no more arousal top-ups.
- [ ] 5. **Do:** Gag again, refresh B's browser tab. **Expect:** after reload still held; take the gag off: lets go.
- [ ] 6. **Do:** Gag again, B: /echs safeword. **Expect:** everything off.
- [ ] 7. **Do:** Plant a word trigger and say "this trigger holds while you wear it" while recording. **Expect:** A told it only works on an item compulsion.

## Z7. Choosing the dildo; "fuck me" in the popup (v1.16.23)

A = Missys Helper (bare), B = Missy (Made to Act; hands free). Startup line v1.16.23 D.

- [ ] 1. **Do:** A opens the popup Suggestions tab with B under. **Expect:** "fuck me (her strap-on, a dildo in hand, or a dildo gag)" and "suck my strap-on" are listed. **Fail if:** missing.
- [ ] 2. **Do:** B holds a Large Dildo (hands) and wears a strap-on. A: "Missy, fuck me with your dildo". **Expect:** chat shows B using the dildo. Then "Missy, fuck me with your strap-on": the strap-on. **Fail if:** the wrong one.
- [ ] 3. **Do:** "Missy, fuck me with your dildo gag" (B has none). **Expect:** A told "Refused — they don't have a dildo gag to do that with."
- [ ] 4. **Do:** Tie B's arms; "Missy, fuck me with your dildo". **Expect:** refused or "didn't land" (BC needs free hands for a held dildo). "with your strap-on" still lands.
- [ ] 5. **Do:** B wears a dildo gag, nothing else. "Missy, fuck my mouth with your gag" (A's mouth open). **Expect:** lands on A's mouth.
- [ ] 6. (v1.16.24) **Do:** a subject with a penis wears a dildo gag. "fuck me" (nothing named). **Expect:** chat says "…with her Dildo Gag". Then "fuck me with your cock": "…with her Penis".

## Z8. Who can hypnotize you: Blocked / Normal / Toy, and the Access tab (v1.17.0)

A = Missys Helper (WinnersDice), B = Missy. Both on the dev build; startup line v1.17.0 D. Back up first: B `/echs export`.

- [ ] 1. **Do:** B opens the popup. **Expect:** the old Keys tab is now **Access**, with *Your keyholders*, **Who can hypnotize you** and *Ask for keys*. Under Who can hypnotize you, A has **Blocked · Normal · Toy** with Normal lit. **Fail if:** still called Keys, or A missing.
- [ ] 2. **Do:** B clicks A's **Toy**, presses Enter. **Expect:** B's chat: "[Missys Helper is now Toy: toy mode for them, even when your toy mode is off or doesn't include them.]" (name as BC shows it). Toy lit. **Do:** with B's toy mode Off (Inductions tab), A: `/echs induce Missy`. **Expect:** no Agree/Ignore/Fight box on B; B goes under after the induction time, no roll. **Fail if:** the box appears.
- [ ] 3. **Do:** B: `/echs safeword`. B clicks A's **Normal**, Enter. A induces again. **Expect:** the box appears as usual.
- [ ] 4. **Do:** A plants a trigger while B is under ("Missy, the trigger word is bluebell", "Missy, kneel", "Missy, remember trigger"). Leave B under. B clicks A's **Blocked**, Enter. **Expect:** B wakes ("You come out of trance. (you blocked them)"); B's chat: "…is now Blocked: … Your trance with them ended, and 1 trigger they planted is forgotten." `/echs triggers` on B no longer lists it. **Fail if:** still under, or the trigger is kept.
- [ ] 5. **Do:** A: `/echs induce Missy`. **Expect:** A is told only that B isn't open to hypnosis; B is told "Missys Helper tried to hypnotize you. You have them blocked, so nothing happened." **Do:** A says "Missy, kneel" and kisses B (activity). **Expect:** nothing happens on B.
- [ ] 6. **Do:** B gives A keys (Access tab, Give keys: minimal, Enter). Then B sets A Normal, then Blocked again. **Expect:** a popup "Take Missys Helper's keys back too?" with **Take their keys back** / **Keep their keys**. Click Keep. **Expect:** "…keeps your keys." Repeat (Normal, Blocked) and click Take. **Expect:** "…no longer holds your keys.", and A's chat says they took their keys back.
- [ ] 7. **Do:** B opens Preferences › Extensions › ECHS › **Stats**. **Expect:** A's row has **Blocked · Normal · Toy** before the [x], the current one coloured; the "detail" text is not cut off. Click **Normal**: B told "…is now Normal…". Click **Blocked** once: it reads *Sure?*; click again within 5 s: blocked. **Fail if:** the buttons overlap the detail text or the [x].
- [ ] 8. **Do:** A leaves the room. B opens the Access tab. **Expect:** a folded **Not here (1)**; opened, A with the three buttons. `/echs access` lists "Blocked: Missys Helper (#…)".
- [ ] 9. **Do:** B tick "Lock settings while a session is on you", get hypnotized by someone else (or skip), then try `/echs access <name> toy`. **Expect:** refused, "Your settings are locked while a session is on you…". Untick after.
- [ ] 10. Clean up: B `/echs access <A's number> normal`, then `/echs import` the backup.

## Z9. Clothing compulsions (v1.18.0)

A = Missys Helper (WinnersDice), B = Missy. Both on the dev build; startup line v1.18.0 D. B dressed (top, skirt, bra, panties, shoes). B: Triggers and Made to Act on; `/echs export` first. A must be allowed to change B's clothes (BC permissions).

- [ ] 1. **Do:** A puts B under, opens popup › Triggers › Compulsions. **Expect:** a line "whenever anyone undresses you, … (pick the garment, off or on)"; opened: *undresses you*, *takes your top off* … *takes your socks off*, then *dresses you*, *puts a top on you* … *puts socks on you*. **Fail if:** missing, or the clothing ones also in the "when anyone … you" list.
- [ ] 2. **Do:** A: "Missy, whenever anyone takes your top off, you will kneel", then "Missy, remember trigger", then "Missy, wake up". **Expect:** A told "…It fires when anyone takes their top off." B stands.
- [ ] 3. **Do:** A opens B's wardrobe (click B › Change clothes), removes only the shoes, accepts. **Expect:** nothing. **Do:** wardrobe again, removes the top, accepts. **Expect:** B kneels. **Fail if:** shoes set it off, or the top doesn't.
- [ ] 4. **Do:** B stands, puts the top back on in her own wardrobe (no kneel: that's putting on). Wait 20 s. B takes the top off herself in her wardrobe. **Expect:** B kneels (anyone includes her). **Fail if:** nothing.
- [ ] 5. **Do:** B dresses again, stands. A puts B under: "Missy, whenever Missys Helper puts a bra on you, you will kneel" (use A's name as BC shows it), "remember trigger", wake. B takes her bra off and puts it back on herself. **Expect:** no kneel (named someone else). A puts a bra on B in the wardrobe. **Expect:** B kneels.
- [ ] 6. **Do:** A puts B under: "Missy, whenever you take your panties off, you are very aroused", "Missy, this trigger holds while you are undressed", "remember trigger", wake. **Expect:** A told "…it holds until that garment goes back on…". B removes her panties. **Expect:** arousal goes up; after about 2 minutes it comes up again. B puts panties back on. **Expect:** within a few seconds B's chat: "As you're dressed again, whatever it was holding in you lets go." **Fail if:** never lets go.
- [ ] 7. **Do:** While B is under, A: "Missy, take your top off". **Expect:** the top comes off and step 2's trigger does NOT fire (compulsions wait until she is awake). Wake B. **Expect:** still nothing (the change was already seen).
- [ ] 8. **Do:** B leaves the room, changes clothes in the main hall wardrobe, comes back. **Expect:** nothing fires on the way back in.
- [ ] 9. **Do:** B blocks A (Access tab, Blocked), A removes B's top in the wardrobe. **Expect:** nothing. B sets A back to Normal.
- [ ] 10. Clean up: B `/echs triggers` and forget the test ones, then `/echs import` the backup.

## Z10. Phantom touch (v1.19.0)

A = Missys Helper, B = Missy. Startup line v1.19.0 D. B: Arousal & Orgasm on, BC arousal meter on (Hybrid or Automatic), Others see your reactions on.

- [ ] 1. **Do:** A puts B under. A: "Missy, you feel a hand on your thigh". **Expect:** B's chat only: a bracketed line about a hand on her thigh. B's arousal meter rises as a real caress on the thigh would. A sees no line of it (only, now and then, a room reaction). **Fail if:** A sees where, or the meter doesn't move.
- [ ] 2. **Do:** A says it four or five more times over a few minutes, with other phantom lines ("you feel lips on your neck", "you feel hands all over you", "you feel a hand spank your butt"). **Expect:** the room sometimes sees "Missy shivers, though nobody is touching her." or similar, never naming a body part, never twice within 3 minutes. **Fail if:** every time, or a body part named.
- [ ] 3. **Do:** "Missy, you feel fingers stroke your thighs". **Expect:** a phantom touch, NOT B caressing her own thighs in the room. **Fail if:** a room activity line "Missy caresses her thigh".
- [ ] 4. **Do:** "Missy, you feel nothing when I touch you", then "Missy, you feel a hand on your thigh". **Expect:** B: "Something reaches for you and lands on nothing at all."; A: "[suggestion] It lands on nothing: they're numb to touch right now."; no arousal. Then "Missy, you can feel my touch again".
- [ ] 5. **Do:** B sets BC arousal to Inactive. A: "Missy, you feel a hand on your thigh". **Expect:** B still sees the line; A told "They feel it, but their arousal meter is off in BC…". B sets arousal back.
- [ ] 6. **Do:** A: "Missy, your trigger word is velvet", "Missy, you feel lips on your neck", "Missy, remember trigger", wake. Later A says "velvet". **Expect:** B feels the kiss (line + arousal). `/echs triggers` on B lists it as "you feel lips on your neck".
- [ ] 7. **Do:** A opens the popup Suggestions tab, Touch. **Expect:** "you feel a hand on your thigh (a touch only they feel)".
- [ ] 8. **Do:** B turns off Arousal & Orgasm. A: the line again. **Expect:** A told "Refused — they have not enabled "Arousal & Orgasm"."; B sees nothing.

## Z11. Self-bondage and "you cannot take it off" (v1.19.4)

A = Missys Helper, B = Missy. Startup line v1.19.4 D. B: Arousal & Orgasm on.

- [ ] 1. **Do:** A puts B under: "Missy, whenever anyone gags you, you are very aroused", "Missy, you cannot take it off", "Missy, remember trigger", wake. **Expect:** A told "…they can't take the item off themselves while it holds…". `/echs triggers` on B shows "holds while worn, can't take it off".
- [ ] 2. **Do:** B gags herself (item menu on herself). **Expect:** arousal goes up (it fired on her own gag).
- [ ] 3. **Do:** B tries Remove on the gag, then Struggle. **Expect:** each time "Your hands go to it and stop. It stays on…"; the gag stays. **Fail if:** it comes off, or the struggle minigame starts.
- [ ] 4. **Do:** B tries to remove a different item (rope on her arms). **Expect:** works normally.
- [ ] 5. **Do:** A removes B's gag. **Expect:** it comes off; B: "As it comes off, whatever it was holding in you lets go."
- [ ] 6. **Do:** Gag B again (either of you), then B: /echs safeword. Then B removes the gag. **Expect:** it comes off.
- [ ] 7. **Do:** Gag again, A: "Missy, you are released from the compulsion". **Expect:** B can remove it.

## Z12. Played without ECHS (v1.20.0)

A = Missys Helper, B = Missy. Startup line v1.20.0 D. A and B are friends with each other in BC. B gives A full keys: `/echs keyholder add Missys Helper full`. B: BC Preferences, "return to last chat room" on.

- [ ] 1. **Do:** B checks Settings → General. **Expect:** "Played without ECHS, tell:" shows Nobody (off). **Fail if:** anything else.
- [ ] 2. **Do:** B picks "My full keyholders". In the Hypno Testing room, B logs out (closes the tab) and logs back in with ECHS on. **Expect:** no notice of any kind (nothing changed).
- [ ] 3. **Do:** B turns ECHS off in the userscript manager, reloads, logs in (BC puts her back in Hypno Testing), presses Leave, closes the tab. Turns ECHS back on, logs in. **Expect:** B gets a beep and a chat line "ECHS noticed you were on Bondage Club without it (between … : left the room "Hypno Testing")… will beep Missys Helper…". A gets a BC beep "ECHS: Missy (208543) was on Bondage Club without ECHS some time between … What shows it: left the room "Hypno Testing"." B is told "ECHS beeped Missys Helper…". **Fail if:** no beep, or A beeped while not a friend of B.
- [ ] 4. **Do:** B joins A's room. **Expect:** A gets a second beep; B: "…now they are in a room with you."
- [ ] 5. **Do:** ECHS off again; B logs in, puts a gag on herself, closes the tab. ECHS on, logs in. **Expect:** report says "restraints changed: … put on (Mouth)".
- [ ] 6. **Do:** ECHS off; B logs in, sits in the room, closes the tab without changing anything. ECHS on, logs in. **Expect:** nothing reported (a known limit).
- [ ] 7. **Do:** A: popup Access → B's settings, General: set "Played without ECHS, tell" to Nobody. **Expect:** B's setting reads Nobody; the steps above report nothing any more.


## Z13. Seeing illusions (v1.21.0)

A = Missys Helper, B = Missy. Startup line v1.21.0 D. B: Permissions → Illusions (you see yourself otherwise) ticked. B dressed, wearing nothing on her arms or ankles. A puts B under deeply (earned depth 60+).

- [ ] 1. **Do:** A: "Missy, you see yourself naked". **Expect:** B's own view of herself shows no clothes (body, makeup, any restraints stay); B: "You glance down at yourself, and there is nothing on you at all." A's view of B: still dressed. **Fail if:** A sees her undressed, or B's real outfit changes.
- [ ] 2. **Do:** A changes B's shirt in the wardrobe. **Expect:** B still sees herself naked and sees no clothing message about it.
- [ ] 3. **Do:** A: "Missy, your wrists are bound in rope". **Expect:** B sees rope on her wrists (arms tied), dressed again; A told "It replaces the illusion they had…" and "Only they see it: it doesn't hold them… add "you cannot move" or "you cannot touch yourself"." A sees B free. B can still use the item menu and her hands.
- [ ] 4. **Do:** A: "Missy, you see yourself gagged". **Expect:** B now sees rope and a ball gag. B speaks normally (no garbling).
- [ ] 5. **Do:** A puts a real blindfold on B, then removes it. **Expect:** no bondage message on B's screen while the rope illusion runs.
- [ ] 6. **Do:** A: "Missy, the ropes are gone". **Expect:** B sees herself as she is.
- [ ] 7. **Do:** A: "Missy, you see yourself topless", then "Missy, you see yourself without your shoes". **Expect:** top, bra and shoes gone in B's view; skirt stays.
- [ ] 8. **Do:** B: /echs safeword. **Expect:** B sees herself as she is.
- [ ] 9. **Do:** Plant: "Missy, your trigger word is ribbon", "Missy, you see yourself tied up", "Missy, remember trigger", wake. A says "ribbon". **Expect:** B sees rope on arms, legs and ankles; `/echs triggers` lists "you see rope on your arms and legs and ankles". It lets go when the trigger does.
- [ ] 10. **Do:** B reloads the page while seeing rope. **Expect:** after reconnect B still sees the rope.


## Z14. The ropes feel real (v1.22.0)

A = Missys Helper, B = Missy. Startup line v1.22.0 D. B: Illusions and Movement Restriction ticked; Speech Restriction and Sight NOT ticked yet. A puts B under deeply.

- [ ] 1. **Do:** A: "Missy, you see yourself tied up". **Expect:** A told "Only they see it, and it doesn't hold them… To make it hold, say "Missy, the ropes feel real"." B can still use her hands.
- [ ] 2. **Do:** A: "Missy, you see yourself gagged", then "Missy, the ropes feel real". **Expect:** A told "It feels real to them now: it holds their body. Not the rest (Speech Restriction: not enabled)…". B: "The bindings stop being a picture. They hold you." B can't use the item menu on anyone or touch herself (hands blocked); B's speech is NOT garbled. **Fail if:** speech garbled without Speech Restriction.
- [ ] 3. **Do:** B ticks Speech Restriction and Sight. A: "Missy, they feel real", then "Missy, you see yourself blindfolded". **Expect:** B's chat now comes out garbled for everyone; B's screen goes dark like a blindfold.
- [ ] 4. **Do:** A: "Missy, the ropes are not real". **Expect:** B can use her hands, speaks clearly, sees again, but still sees the rope, gag and blindfold.
- [ ] 5. **Do:** A: "Missy, the ropes feel real", then B: /echs safeword. **Expect:** everything off, B sees herself as she is.
- [ ] 6. **Do:** Again tied + real, then B reloads the page and comes back within 5 minutes with A in the room. **Expect:** the rope picture and the hold come back.
- [ ] 7. **Do:** Again tied + real, then A: "Missy, the ropes are gone". **Expect:** picture and hold both gone.


## Z15. The bondage picker (v1.23.0)

A = Missys Helper, B = Missy. Both on v1.23.0 D. B: Illusions + Movement Restriction ticked. A puts B under deeply.

- [ ] 1. **Do:** A opens the popup, Suggestions, chooses B, opens **Clothes**. **Expect:** a "Bondage picker" box with Slot, Item (search box + list).
- [ ] 2. **Do:** Slot: Arms. Type "armbinder" in the search. **Expect:** the item list narrows to armbinders. Pick one. **Expect:** option lists appear (e.g. strap, lacing) if the item has them.
- [ ] 3. **Do:** Pick options, click **type it**, press Enter. **Expect:** chat shows "Missy, you see a … on you"; B sees herself in that armbinder with those options; A gets the "doesn't hold them… the ropes feel real" reminder. A sees B free.
- [ ] 4. **Do:** A: "Missy, the ropes feel real". **Expect:** B can't use her hands.
- [ ] 5. **Do:** Slot: Feet (ankles), pick an ankle-cuff item, type it, Enter. **Expect:** B sees it on her ankles too, and it holds (already real). **Note** whether "your ankles are cuffed" (spoken) showed anything earlier.
- [ ] 6. **Do:** A: "Missy, the ropes are gone". **Expect:** all of it gone.
- [ ] 7. **Do:** A types the picker line but does NOT press Enter; deletes it. **Expect:** nothing happens to B.
- [ ] 8. **Do:** Plant: "Missy, your trigger word is ribbon", picker item + Enter, "Missy, remember trigger", wake, say "ribbon". **Expect:** B sees the item. `/echs triggers` lists it by its BC name.


## Z16. Words that slip past her (v1.24.0)

A = Missys Helper, B = Missy. Both v1.24.0 D. B: Hearing + Movement Restriction ticked. A puts B under.

- [ ] 1. **Do:** A: "Missy, my words slip past you". **Expect:** B sees that line and a flavor line ("The words go soft at the edges…").
- [ ] 2. **Do:** A: "Missy, you cannot move". **Expect:** B's screen shows "[Missys Helper murmurs something you can't quite catch.]" instead of the line, then her freeze reaction line; B is frozen. A (and the room) see the real line. **Fail if:** B sees the words, or nothing happens.
- [ ] 3. **Do:** A whispers to B: "kneel". **Expect:** B sees only the murmur, and kneels.
- [ ] 4. **Do:** A says something not to B ("hello everyone"). **Expect:** B sees it normally.
- [ ] 5. **Do:** A: "Missy, kneel (ooc: ok?)". **Expect:** B sees "(ooc: ok?)" and kneels.
- [ ] 6. **Do:** A: "Missy, you can understand my words again", then "Missy, stand". **Expect:** B reads the lines again.
- [ ] 7. **Do:** Turn it on again, then A: "Missy, wake up". **Expect:** B wakes; afterwards A's lines read normally.


## Z17. Feel real poses her; imagined vibrators (v1.25.0)

A = hypnotist, B = Missy. Both v1.25.0 D. B: Illusions, Movement Restriction, Posture Control, Arousal & Orgasm ticked; BC arousal Hybrid or Automatic. A puts B under.

- [ ] 1. **Do:** A, popup bondage picker: Feet, Floor Shackles, type it, Enter. Then "Missy, they feel real". **Expect:** A is told "…poses them (spread)…"; B is in the spread pose and everyone sees it; B's own kneel button is greyed/blocked.
- [ ] 2. **Do:** A: "Missy, kneel". **Expect:** B kneels (a spoken command still moves her).
- [ ] 3. **Do:** A: "Missy, the ropes are gone". **Expect:** B stays kneeling (the kneel was said after); her buttons work again.
- [ ] 4. **Do:** Picker: Vulva, a vibrating egg, Mode High, type it, Enter. **Expect:** B sees it; arousal does NOT climb.
- [ ] 5. **Do:** A: "Missy, it feels real". **Expect:** A told "makes them feel the vibrator"; B's arousal meter climbs steadily. **Fail if:** nothing climbs, or the room gets a "vibrator" line.
- [ ] 6. **Do:** Same with Mode Random or Escalate, wait 2-3 min. **Expect:** the pace changes on its own; still no room line about the vibrator.
- [ ] 7. **Do:** Same with Mode Edge, let arousal reach the top. **Expect:** held at the edge, no orgasm.
- [ ] 8. **Do:** "Missy, the ropes are gone". **Expect:** arousal stops being driven and falls back.
