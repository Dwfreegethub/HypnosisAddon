# Erotic Chat Hypnosis Suite (ECHS)

A conversational hypnosis add-on for [Bondage Club](https://www.bondageprojects.com/club_game/), built around a simple principle: **how far someone can take you depends on how well you actually know them.**

*Formerly "BC Hypnosis Add-on". The repository, install link, and your saved settings are completely unchanged — only the display name in-game. ECHS is an independent project and is not affiliated with HSC (Hypnotic Slave Club).*

One player acts as hypnotist. They try an induction — the spiral icon on your profile, or **`/echs induce <your name>`** in chat — and you privately choose to agree, ignore, or resist; and if the trance lands, you slip under to a depth decided by your shared dynamic and your answer. 

From there, suggestions work through ordinary chat and whispers — *"Missy, you cannot move"*, *"Missy, touch your breasts"* — and your own client checks every single line against your saved permissions in real-time. Suggestions can be set to outlive the trance, or planted as trigger words that fire whenever spoken.

**Nothing is turned on until you enable it. `/echs safeword` always works.**

---

## Where to Start

| If you're the subject | If you're the hypnotist |
|---|---|
| 1. **[Getting Started](Getting-Started)** — install, and pick a starting setup. | 1. **[Getting Started](Getting-Started)** — install. For a full session you both need ECHS. |
| 2. **[Consent and Safety](Consent-and-Safety)** — what you can allow, and every way out. | 2. **[Your First Induction](Getting-Started#your-first-induction)** — how to start one, and what you'll see. |
| 3. **[Settings Reference](Settings-Reference)** — what each setting does. | 3. **[What to Say](What-to-Say)** — the phrases. Or open **[the popup](The-ECHS-Popup)** in a room, which types them for you. |
| 4. **[How an Induction Works](How-Inductions-Work)** — why it lands, and how deep you go. | 4. **[Troubleshooting](Troubleshooting)** — when a line does nothing. |

Want to see a whole scene first? **[A Sample Session](Sample-Session)** follows two players line by line.

---

## What's New

* **Keyholders:** give someone your keys (`/echs keyholder add <name>`, or your BC owner) and they can change your settings for you, even under Extreme, and end the lock. Three levels: *minimal* only switches things off, *moderate* can also shape your trance, *full* can do everything. See **[Keyholders](Consent-and-Safety#keyholders-someone-who-can-change-your-settings-for-you)**.
* **The ECHS popup:** a spiral button in chat rooms opens a window that types for you: who you can hypnotize, every suggestion for whoever is under you (faded when it won't land), your own answers and ways out while you are under, trigger planting, and every command. Nothing is sent until you press Enter. See **[The ECHS Popup](The-ECHS-Popup)**.
* **Two levels of holding still:** *"you cannot move"* stops only you, so others can still adjust your pose; *"no one can move you"* stops everyone, and the room is told you didn't budge. See **[Holding Still](What-to-Say#holding-still)**.
* **Her face on command:** with Posture Control, *"close your eyes"*, *"open your mouth"*, *"smile"*, *"blush"*, feelings like *"you feel shy"*, sensations like *"you feel warm"* and more, until *"relax your face"* or waking. See **[What to Say](What-to-Say#face--posture-control--yielding-20)**.
* **Eyes while under:** Dazed, Spirals or Hearts, and an eye colour, both optional on the Trance Defaults tab. Everyone in the room sees them. See **[Settings Reference](Settings-Reference#3-trance-defaults-tab)**.
* **A spiral screen effect:** *Screen effect* on the Trance Defaults tab picks a grey fade or a turning spiral (light, medium or heavy) while you are under.
* **Friends:** *Owner, Lovers and friends* is a new choice for who can fire your triggers and who toy mode is for. If you had picked whitelist, check it again.

Every update, newest first, is in **[What's New](https://github.com/Dwfreegethub/HypnosisAddon/blob/main/CHANGELOG.md)**.

---

## All Pages

**Playing**

| Page | Description |
|---|---|
| **[Getting Started](Getting-Started)** | Install, first run, your first induction, and what to switch on. |
| **[The ECHS Popup](The-ECHS-Popup)** | The on-screen window that types commands and suggestions for you. |
| **[What to Say](What-to-Say)** | **What you actually type.** Every phrase ECHS recognizes. |
| **[A Sample Session](Sample-Session)** | A worked walkthrough: real dialogue lines, roll checks, and what each player sees. |
| **[Consent and Safety](Consent-and-Safety)** | How client-side checks protect you, and every way out. |

**The features**

| Page | Description |
|---|---|
| **[Commanded Activities](Commanded-Activities)** | Being made to act rather than just freeze — autonomous movement and touch. |
| **[Sensory Modulation](Sensory-Modulation)** | Hearing only one voice, or only your name; sight dimmed, darkened, or taken via native blindness. |
| **[Triggers and Lasting Effects](Triggers-and-Lasting-Effects)** | Words that fire later, compulsions that wait for a moment, and suggestions that survive waking. |
| **[Drinks and Cigarettes](Drinks-and-Cigarettes)** | Crafted items tagged `[echs:relax]` or `[echs:stimulate]` that make you easier or harder to put under for a while. |
| **[Depth and Trust](Depth-and-Trust)** | Why a stranger cannot reach far, and how familiarity opens deeper trance. |
| **[How an Induction Works](How-Inductions-Work)** | What decides whether it takes and how deep, going deeper, fighting up, answering ahead of time, and toy mode. |

**Reference**

| Page | Description |
|---|---|
| **[Settings Reference](Settings-Reference)** | Every preference tab and what each toggle actually does. |
| **[Commands](Commands)** | Slash command reference (`/echs`). |
| **[Troubleshooting](Troubleshooting)** | "Nothing happened" and how to sort out common snags. |
| **[What's New](https://github.com/Dwfreegethub/HypnosisAddon/blob/main/CHANGELOG.md)** | Every update in plain words, newest first, and how to check which version you have. |

---

## A Note on This Wiki

Your chat line shows the exact version, such as *v1.13.6*. A **D** after it (*v1.13.6 D*) means a dev build, from FUSAM's dev channel. Balance may still be tweaked. If something behaves differently from what is written here, drop an issue on GitHub and say which version your chat line shows.

This wiki and the in-game help (the **`?`** button in your settings, or `/echs help`) cover the same ground. The wiki is for browsing out of game; the in-game help is built to check quickly mid-scene. Whenever the two disagree, **the in-game help is bundled into the running code and is more likely to be current.**
