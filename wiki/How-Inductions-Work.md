# How an Induction Works

> **Looking for a step-by-step walkthrough?**  
> If you just want to see how an induction looks in chat during roleplay, start with [Your First Induction](Getting-Started#your-first-induction) or [A Sample Session](Sample-Session). This page breaks down the underlying math, roll modifiers, and depth calculations.

This page explains the whole thing in plain words, with the real numbers underneath for anyone who wants them. To see your own numbers with someone in the room, type:

```text
/echs chance <name>
```

---

## 1. Two Separate Questions

Every induction asks two things, one after the other:

1. **Does it take?** A roll against a chance from 5% to 95%.
2. **How deep?** Decided mostly by who they are to you. The roll plays no part here; only a small random spread of a few points is added.

A hypnotist you trust will land you at roughly the same depth every time. A stranger can put you under too, especially if you go along with it, but only lightly.

**A gagged hypnotist can't start one** (since v1.95.9). Any gag will do it, for one person or a group call. Nothing reaches the subject, and the room sees the try: *"Rei tries to talk Missy under, but only muffled sounds make it past the gag."* Someone already under them stays under.

---

## 2. Does It Take? (The Roll)

It starts from your answer: **65%** if you Agree, **35%** if you Ignore. **Fight** is always 30 below what Ignore would be. Then these are added:

| What | Effect |
|---|---|
| **Your trust in them** | **+15** from trust 25, **+35** from 50, **+55** from 75. |
| **Your BC relationship** | Counts as trust of at least **25** for a friend, **50** for a lover, **75** for an owner. |
| **Your arousal** | Adds up to **+25** at a full meter. Only if your BC arousal meter is on *Hybrid* or *Automatic*. Your Inductions tab sets how strongly: *Off*, *Low* (half), *Medium* or *High* (half again). |
| **Their words** | Up to **+15** for describing the induction in chat while the box is up (+5 per line, 15 characters or more, no repeats). |
| **Their skill** | Up to **+35**, but only as much as you allow in your Depth tab (*A hypnotist's skill*). A stranger's claimed skill counts for at most 30 by default. |
| **Your practice** | Up to **20**: the more inductions you have been through, the more it helps when you Agree and the better you resist when you Fight. |

Nothing is ever certain: it is never below 5% or above 95%. Fighting is never better for them than ignoring, and never above 65%.

*These odds are new in v1.56.0. Going under is easier with someone new, and stays close to what it was with people you have built trust with. A friend, lover or owner you have not built much trust with yet counts for more than before.*

### Saying "I trust you"

If you already know you want to go under for someone, say so in the room: *"I trust you, Eri"* (or *"Eri, I trust you"*, or whisper *"I trust you"* to them). You can also type `/echs trust Eri`.

* **A box asks if you mean it** (since v1.106.0): *Give Eri your trust?* Only **Yes** gives it. **No**, or no answer in 30 seconds, gives nothing, and Eri isn't told. `/echs trust Eri` doesn't ask.
* **Only a clear line counts.** *"I never said I trust you"*, *"if I trust you"*, *"I think I trust you"* and *"maybe I trust you"* do nothing.
* **Their name is needed.** A bare *"I trust you"* said to the room goes to no one, and you are told how to say it.
* **For the next 5 minutes,** if Eri starts an induction on you, the box does not appear. It goes ahead as **Agree**.
* **Your trust in them counts as at least 65** for that induction and the trance it leads to, so it is more likely to land. It reaches ordinary suggestions and arousal. It does **not** reach triggers, suggestions that outlive the trance, or the clothing illusion, which still need trust you have really built.
* **It is used up by that one induction**, however long the trance lasts. The next time, you are asked again. If Eri does not try within 5 minutes, it lapses.
* Said while Eri's induction box is already on your screen, your **Yes** answers it as Agree.
* Your safeword clears it. Nothing about it is saved: a reload forgets it.

---

## 3. How Deep?

Once it takes, your depth is:

* **half your trust in them** (trust 60 → 30),
* **plus half your relationship's depth**: a lover adds **20**, an owner **30**,
* **plus your answer**: **Agree +20**, Ignore 0, **Fight −20**,
* **plus**, for the moment only, a little for their skill (up to +20) and your arousal (up to +15),
* **plus or minus a few points** (2d10 − 11: −9 to +9, usually close to 0).

**Floors.** Unless you fight, you never land shallower than:

* **Entranced** (40) with a lover, **Deep** (60) with an owner,
* **half your trust** in them, whoever they are.

Fighting removes those floors. Whoever they are, one that takes always leaves you at least a little way down: **25** if you Agree, **15** if you Ignore, **5** if you Fight. Before v1.56.0 it could slip away at the last moment; it no longer does.

The deepest an induction ever lands is 95.

### Deep is not enough for everyone

Triggers, illusions and suggestions that outlive the trance need a Deep trance **and** [someone you let use them](Depth-and-Trust#lasting-effects-who-may-use-them). A skilled stranger can't plant anything in you by default, however deep you are.

---

## 4. Some Examples

With no skill, no practice, no arousal and nothing said during the box. Depth is rounded.

| Who | Trust | Agree | Ignore | Fight |
|---|---|---|---|---|
| **A stranger** | 0 | 65% · lands 25–29 (Yielding) | 35% · lands 15 (Drifting) | 5% · lands 5 (Drifting) |
| **A friend** | 10 | 80% · lands 25–34 (Yielding) | 50% · lands 15 (Drifting) | 20% · lands 5 (Drifting) |
| **A lover** | 20 | 95% · lands 41–59 (Entranced) | 70% · lands 40 (Entranced) | 40% · lands 5–19 (Drifting) |
| **An owner** | 20 | 95% · lands 60–69 (Deep) | 90% · lands 60 (Deep) | 60% · lands 11–29 |
| **Someone you trust a lot** | 80 | 95% · lands 51–69 | 90% · lands 40–49 | 60% · lands 11–29 |

The tiers are Drifting 0–19, Yielding 20–39, Entranced 40–59, Deep 60–79, Blank 80–100. How deep each feature needs you to be is a number you can set in your Depth tab.

---

## 5. Going Deeper Once Under

Once you are under, the hypnotist can take you deeper by saying *"Missy, sink deeper"* (or *go deeper*, *drop deeper*, *fall deeper*, *sleep deeper*, *relax deeper*, *let go deeper*, *deeper and deeper*, or *drift deeper into trance*).

**Pacing and prerequisites:**
* **Your name is needed** (or a whisper to you), and you must be under with them.
* **At most once a minute**, and only after one of their suggestions has actually landed in between. Too soon, and they are told it is still settling.
* **Your limit:** your Inductions tab's *"Sink deeper" stops at* (Entranced unless you change it; *Never deeper* turns it off). They are told when you are as deep as you let yourself go.

**The roll and how far it goes:**
* It starts at 40%. **Trust**, **skill**, **arousal**, **your answer** (Agree +20, Fight −25) and **time under** (+2 a minute, up to +20) all help or hurt. So does your **practice** when you Agree.
* **The deeper you already are, the harder it gets.** It is never below 10% or above 95%, and it always takes if you gave them your trust.
* **A success takes you 15–25 deeper** while you are below Entranced, 10–15 from Entranced, and 5–10 from Deep. It takes you 5 more if your trust in them is over 60, or they own you. A miss does nothing (unless you are fighting; see below).
* **They see bands, never your exact depth:** *"It takes. They are deeply under."* or *"It does not take hold this time."* The room may see you sag or breathe slower, if you let the room see your reactions.

**It counts for everything** (since v1.60.0), triggers and illusions included, for [someone you let use them](Depth-and-Trust#lasting-effects-who-may-use-them). A trigger cannot hold a deepening; the instant drop (*"...you will drop into trance"*) is a trigger's way under.

**Counting you down** (since v1.88.0): *"Missy, as I count down from five you will sink deeper"*, then *"five"*, *"four"*… *"one"*. The numbers build it, and *"one"* is a single deepening roll as above, **+15**, or **+30 while you are fighting**. It can be used **once every 10 minutes**. A miss while you fight still lets you push up.

See [What to Say](What-to-Say#going-deeper-mid-trance) for the phrases.

---

## 6. Fighting Your Way Up

If you answered Fight, or type `/echs fight` while under:

* Every deepening is harder, and **one that misses may bring you up instead**.
* Typing `/echs fight` while under is a push of its own, straight away.
* At most **one push a minute**, whatever sets it off.
* Your chance is best when you are shallow (55% at Drifting, down to 10% at Blank), and grows with your practice. Their skill, your trust in them and your arousal make it harder. It is never below 3% or above 75%.
* **A win brings you up 20–30** below Entranced, 10–15 from Entranced, and 5–10 from Deep. Up past the surface, and you wake.
* Only you are told when a push fails. The hypnotist is told when you come up, but never which answer you chose.

`/echs agree` or `/echs ignore` stops fighting. `/echs safeword` always ends everything at once.

### Going back under again (fractionation)

Since v1.42.0. When your hypnotist wakes you (*"wake up"*), or you come all the way up with **Wake gently**, and **the same hypnotist puts you back under within 5 minutes**, it takes hold harder. That works by an induction or by a drop trigger they planted. Each time:

* **The induction runs shorter:** 75% of your time to go under, then 60%, then 50%.
* **It takes more easily:** the roll gets +12, then +20, then +24 in all.
* **You land a little deeper:** +6, then +10, then +12. Never past your *"sink deeper"* limit, and never shallower than you would have landed anyway. With *Never deeper*, you don't land any deeper.
* **It is harder to fight your way up:** −10, then −17, then −20 for the rest of that trance.

After three times it stops growing. In **toy mode** you already go straight to your limit, so for you only the shorter time and the harder fight apply.

You are told *"It's easier to go back down this time."* The hypnotist is told *"They slip back under more easily than before."* Neither of you sees numbers, and the room sees nothing extra.

**The chain breaks** if more than 5 minutes pass, if someone else puts you under, if you wake yourself, fight your way out or the trance runs out, or on the safeword. Your Inductions tab's **Fractionation** setting turns it off (on by default).

---

## 7. Answering Ahead of Time, Being Away, and Toy Mode

All on the **Inductions** tab. See [Settings Reference](Settings-Reference#2-inductions-tab).

* **When someone tries to hypnotize me:** *Ask me* (the default), *Agree*, *Ignore* or *Fight*. Anything but *Ask me* answers every induction for you with no box. The hypnotist is never told which.
* **When I'm away:** after 10 minutes with no key, click or touch, you are *away*.
  * *Refuse* (default): automatic answers and toy mode turn them away. They are told you are away from the keyboard, and you are told who tried.
  * *Ignore*: you are treated as Ignore, and toy mode is off.
  * *Keep my answer*: being away changes nothing.
* **Time to go under (after you answer)** (60 seconds by default; 45, 30, 20 or 10): how long every induction runs before it lands or misses. It starts once you answer, or once the minute you have to answer runs out; the box's countdown is that minute, not this. The hypnotist's countdown shows your time, and their roleplay counts only within it.
* **Toy mode** (off by default): for the people you choose, an induction runs your time to go under and then puts you **under to your "sink deeper" limit**, with no box, no roll and no attempt limit. To the hypnotist and the room it looks like any other induction. Typing Agree, Ignore or Fight while it runs changes nothing; the safeword stops it. If your limit is Deep or Blank, that includes triggers. If your limit is *Never deeper*, it still takes without a roll, as if you had agreed.
* **Toy mode is for:** the same choices as trigger scope: *Owner only*, *Owner and Lovers* (default), adding your friends, adding your whitelist, adding Dominants, *Everyone except blacklist*, or *Everyone*.

The safeword always works, in every one of these.

---

## 8. Tries and Waiting

Each hypnotist gets **2 tries** in a row (you can make it 3 on the Inductions tab). When they run out, they must wait **10 minutes** before trying you again. Every refusal is told to the hypnotist in chat, with how long to wait. About every **half hour** (it varies a little) the subject is checked on and chooses **Stay under**, **Wake gently** or **Wake now**; no answer ends the trance. Under an [Extreme lock](Settings-Reference#the-extreme-lock) it is about every hour.

**If the hypnotist leaves the room:**
* **Before the induction lands:** it is given up if they are not back within about 30 seconds, or are gone when it would land. It does **not** use up one of their tries.
* **During a trance:** you are told *"[name] is not in the room. If they are not back within 5 minutes, this ends on its own."* If they return in time you are told they are back, and the trance carries on. If not, it ends exactly like any other ending. Triggers they planted and suggestions carried past waking stay.

**If someone hypnotizes the hypnotist** (since v1.16.6):
* **Before their induction on you lands:** the moment someone else's induction reaches them, theirs on you ends, as if they had let go. You are told, and it does **not** use up one of their tries. They are told too.
* **During a trance:** nothing changes. You stay under them, and a hypnotist who is in a trance themselves can still guide you, if they can still speak.

---

## 9. Everyone at Once (Group Hypnosis)

Since v1.52.0 a hypnotist can reach for **everyone in the room at once**: `/echs group`, or **Everyone in the room** at the top of the popup's People tab.

* **Who is reached:** everyone here whose ECHS is v1.52.0 or newer and has hypnosis on. Someone already in a trance with another hypnotist, someone who has the hypnotist **Blocked**, someone away (if their setting turns people away) or resting from that hypnotist's tries is skipped.
* **Each person answers for themselves,** on their own screen, the usual way: the **Agree / Ignore / Fight** box (it says *"is trying to hypnotize everyone here"*), or their answer-ahead setting. Toy mode works as usual: no box and no roll.
* **The odds are a little different.** Going along with it counts a little less (Agree +20 instead of +25), doing nothing counts against it (Ignore −10 instead of 0), and fighting a group is much stronger (Fight −50 instead of −25). Everything else in the roll is the same, and where it lands is decided the same way as one-on-one.
* **There is no second try.** If the group call misses you, nothing is used up: you are not in a cooldown, and the hypnotist still has all their one-on-one tries with you. A group call never interrupts a one-on-one induction already under way.
* **One group at a time.** The hypnotist can't call again while anyone from their last group is still under them.
* **What people see:** the hypnotist gets **one private summary**: who went under, who didn't, who was skipped and why, who didn't answer, and how many people here don't run ECHS. Each subject sees only their own result. The room sees each person's usual lines.
* **It can also start from the hypnotist's words** (since v1.53.0): a line that opens with *everyone* / *everybody* / *all of you* and is an induction line, such as *"Everyone, listen to my voice."*
* **Once they are under** (since v1.53.0), *"everyone, …"* reaches the whole group, the group can be given a name, people under the hypnotist one-on-one can be added, and the group can be dismissed without waking anyone. See [Speaking to a Group](What-to-Say#speaking-to-a-group).

## 10. How the Numbers Grow

* **Trust** in a person grows as you talk: one step at most every 5 minutes per person, double if they speak to you by name or whisper, and 5 steps for every induction of theirs that takes. It rises fast at first and slows near the top: about **50** after an hour or two of real conversation, **90** only after many sessions together. Your Stats tab can make it fade when you don't see someone (it never fades unless you set it to).
* **Your practice** grows with every induction you go through, a little more when it takes, and a little with every deepening.
* **A hypnotist's skill** grows on their own client with every induction they try, more when it takes. You decide how much of it to believe.

None of these ever reset on their own.
