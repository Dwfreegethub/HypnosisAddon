import { suggestionHelp } from "./voice";
import { commandHelp } from "./commands";
import { isLasting } from "./lasting";
import { getTriggerDuration, getTriggerScope, getMaxAttempts } from "./storage";
import { TRIGGER_SCOPES } from "./storage";
import { DEPTH_GATES, DEPTH_TIERS, tierOf } from "./depth";
import { isTestingMode } from "./log";
import {
	TITLE_Y,
	BLURB_Y,
	CONTENT_LEFT,
	PANEL_LEFT,
	PANEL_TOP,
	PANEL_WIDTH,
	PANEL_HEIGHT,
	BACK_LEFT,
	BACK_TOP,
	BACK_SIZE,
	tabHitIndex,
	drawLeftText,
	drawTabsAndPanel,
	drawHelpLines,
	HelpLine,
} from "./panel";

// The help screen, reachable from both the settings screen and the remote panel.
//
// GENERATED, not written out. The vocabulary tab is built from voice.ts's own suggestion
// table and the command tab from commands.ts's own list, because the one thing this file
// must never do is describe a version of the add-on that no longer exists. That has already
// happened once to the `/echs` summary, which is why it is generated now too.
//
// What IS hand-written here is the connective prose — how the loop fits together, what the
// gates mean. None of it repeats a value that lives in code: thresholds, durations and the
// current scope are all read live.

let open = false;
let activeTab = 0;
let page = 0;

export function isHelpOpen(): boolean {
	return open;
}

export function openHelp(): void {
	open = true;
	activeTab = 0;
	page = 0;
}

export function closeHelp(): void {
	open = false;
}

// --- Tab content ---------------------------------------------------------------------

const head = (text: string): HelpLine => ({ text, style: "head" });
const body = (text: string): HelpLine => ({ text });
const dim = (text: string): HelpLine => ({ text, style: "dim" });
const gap = (): HelpLine => ({ text: "", style: "gap" });
/** A generated line: always a line of its own (panel.ts joinHelpParagraphs). */
const item = (text: string, style?: "dim"): HelpLine => ({ text, style, keep: true });

function startedLines(): HelpLine[] {
	return [
		head("The short version"),
		body("Almost nothing here is a command. You SPEAK to someone, and their"),
		body("own client decides whether anything lands. Nobody is ever made to"),
		body("do anything — their settings answer for them."),
		gap(),
		head("The ECHS popup"),
		body("In a chat room, the round spiral button on the left opens a window"),
		body("that TYPES for you: who you can hypnotize, what to say to someone"),
		body("under you, your own answers, triggers, and every command. Nothing"),
		body("is sent until you press Enter. Drag it anywhere; switch it off on the General tab (ECHS popup in rooms)."),
		gap(),
		head("As the subject"),
		body("1. Tick the permissions you want to allow. Everything is off until"),
		body("   you say so — a fresh install does nothing on purpose."),
		body("2. Someone attempts hypnosis; you privately choose Agree, Ignore or"),
		body("   Fight. They are never told which."),
		body("3. If it lands, they can suggest things simply by talking to you."),
		body("4. /echs safeword ends everything, from any state, always (unless you"),
		body("   chose to turn it off with /echs safewordoff)."),
		gap(),
		head("As the hypnotist"),
		body("1. Open their profile, click the spiral icon, Attempt Hypnosis"),
		body("   (or type /echs induce <name>)."),
		dim("   Not while gagged: nothing is sent, and the room sees you try."),
		dim("   /echs group reaches for everyone in the room at once; then"),
		dim("   \"everyone, kneel\" reaches the whole group (/echs group for more)."),
		dim("   The icon shows on everyone — it cannot know who has the add-on"),
		dim("   until it asks. The panel says within 3 seconds whether they do."),
		body("2. Wait out the induction window — that time is for roleplay, and"),
		body("   roleplaying it well improves the roll."),
		body("3. Then just talk. Use their NAME, or whisper to them, or nothing lands."),
		dim("   Each suggestion takes hold 2 to 5 seconds after you say it."),
		gap(),
		head("Why nothing happened"),
		body("Every suggestion is gated, and the checks run in this order:"),
		body("  1. their permission for that feature is on"),
		body("  2. a live trance with YOU specifically"),
		body("  3. their name is in the line, or you whispered it to them"),
		body("  4. they are deep enough — the deeper the effect, the deeper the"),
		body("     trance it needs (see Depth & Trust)"),
		dim("/echs match <phrase> reports whether the words matched; a refused"),
		dim("suggestion tells the hypnotist which gate stopped it."),
		gap(),
		head("Who sees what"),
		body("[Text in square brackets] reached only you — nobody else saw it and"),
		body("nothing in the room reacted. Anything the room could really have"),
		body("seen is emoted instead, so everyone present reads it: reaching for"),
		body("yourself and stopping, going still, opening your mouth and failing."),
		dim("Perception effects are never emoted — nobody can watch you fail to"),
		dim("notice something. Trance Defaults > Others See Your Reactions turns"),
		dim("the emotes off entirely."),
		gap(),
		head("Getting out"),
		body("The Wake Up button · a spoken wake word · /echs wake while the trance is still shallow · the check-in about every half hour (every hour under an Extreme lock), which asks whether you are still OK: stay under (/echs stay), wake gently (/echs gentle) or wake now · and /echs safeword, which nobody else can take away: it works from any state unless you agreed to turn it off."),
		dim("A hypnotist who has to go can use the safeword for you from their popup: your trance and effects end, and the restraints they (or you, while under) put on you come off."),
		dim("A boop on the nose (anyone you haven't blocked) wakes you and lets go of what holds you; your triggers stay. General tab: Off, Ask me, or Wake me and let go. If a change leaves you only one way out (safeword, boop, triggers ending on their own), you confirm it first."),
	];
}

function vocabularyLines(): HelpLine[] {
	const lines: HelpLine[] = [
		body("Generated from the pattern library, so it can never fall behind the"),
		body("code. Say these WITH the subject's name, or whisper them. Releases dim."),
		dim("Each gate shows the permission it needs and, where it matters, the"),
		dim("least depth — so a line can match perfectly and still wait for a"),
		dim("deeper trance. Contractions and punctuation are ignored."),
		gap(),
	];
	for (const sug of suggestionHelp()) {
		const gateBits: string[] = [];
		if (!sug.release) gateBits.push(sug.permission);
		if (sug.depthTier) gateBits.push(`${sug.depthTier}+`);
		if (sug.instant) gateBits.push("instant");
		const gate = gateBits.length ? `   (${gateBits.join(", ")})` : "";
		lines.push({
			text: `${sug.display.map((e) => `"${e}"`).join("  ·  ")}${gate}`,
			style: sug.release ? "dim" : "body",
			keep: true,
		});
	}
	lines.push(gap());
	lines.push(head("Not in the table"));
	lines.push(body(`"wake up" · "you are awake" · "come back to me" — ending a trance,`));
	lines.push(dim("   always allowed, gated by no permission."));
	lines.push(body(`"on the count of five you will wake up", then "one", "two"... — each`));
	lines.push(dim("   number lifts them a share; the last wakes them. No deepening meanwhile."));
	lines.push(body(`"as I count down from five you will sink deeper", then "five"... "one"`));
	lines.push(dim("   — one deepening roll on one, a better chance; once every 10 minutes."));
	lines.push(body(`"how deep are you?" — she answers aloud; you are told her band.`));
	lines.push(body(`"everything I said is gone" · "clean slate" — all she was told comes`));
	lines.push(dim("   off, as the safeword would; she stays under, triggers stay."));
	lines.push(body(`"call me Mistress" · "never say no" — speech rules (Speech Restriction):`));
	lines.push(dim("   a line breaking one stays in her chat box. (Parentheses) are free."));
	lines.push(dim(`   "you can say no again" lifts one; "you may speak freely" lifts them all.`));
	lines.push(body(`"every few minutes you will say: I obey" · "your mantra is: obey" — a mantra`));
	lines.push(dim(`   (Made to Speak): said now, then again on that clock, never under 2 minutes,`));
	lines.push(dim(`   until "you can stop saying it" or she wakes.`));
	lines.push(body(`"walk with me" · "be still" — walking trance: still under, but on`));
	lines.push(dim(`   your feet with the veil thinned; "be still" puts the stillness back.`));
	lines.push(body(`"you cannot touch your breasts" · "...touch yourself"`));
	lines.push(dim("   (Self-Touch Control) — around 40 body words are understood."));
	lines.push(dim(`"you can touch your breasts" · "...touch yourself" — releases it.`));
	lines.push(body(`"touch your breasts" · "pinch your nipples" · "lick your thighs"`));
	lines.push(dim("   (Made to Act) — one grammar: <verb> your <part>. touch · caress · rub ·"));
	lines.push(dim("   pinch · spank · slap · scratch · tickle · pull · lick · kiss · bite ·"));
	lines.push(dim("   massage · pet. Bare \"touch yourself\" wanders; name a part to steer it."));
	lines.push(dim(`   Add "three times" to repeat a touch, up to five.`));
	lines.push(dim("   Tied or gagged so they can't? They try and fail, more desperately each time you say it."));
	lines.push(body(`"take a sip" · "drink up"   (Made to Act) — she sips the drink in her hand.`));
	lines.push(body(`"wiggle your hips" · "shake your breasts" · "nod" · "struggle"   (Made to Act)`));
	lines.push(dim(`   wiggle, shake, sway, jiggle, bounce + your <part>. "struggle" only while tied.`));
	lines.push(dim(`   Gagged: "moan" · "whimper" · "groan" · "giggle" · "growl" · "mumble".`));
	lines.push(body(`"kiss Ivy" · "kiss Ivy's nipples" · "kiss me" · "pinch my nipples"`));
	lines.push(dim("   (Made to Act, + Made to Touch Others for anyone but you) — the same verbs"));
	lines.push(dim("   aimed at someone. Exact name or nickname. Kiss, spank, pet need no part."));
	lines.push(dim(`   Also "hug Ivy" · "nuzzle me" · "kick Ivy" · "grab Ivy by the collar" ·`));
	lines.push(dim(`   "cover my mouth" · "hand gag Ivy" · "peck my hand".`));
	lines.push(dim(`   On someone kneeling: "step on Ivy" · "sit on my lap" · "rest your head on my lap".`));
	lines.push(dim(`   "fuck me" · "fuck Ivy's ass" · "fuck me hard" (fast) — her strap-on, a dildo`));
	lines.push(dim(`   in hand or a dildo gag; pick with "with your dildo" / "strap-on" / "gag".`));
	lines.push(dim(`   On yours: "suck my strap-on" / "suck my cock".`));
	lines.push(body(`"you feel a hand on your thigh" · "you feel lips on your neck"`));
	lines.push(dim("   (Arousal & Orgasm) — a touch only she feels, with a real touch's arousal."));
	lines.push(dim(`   Also "hands all over you", "a hand squeeze your breasts". The room sees`));
	lines.push(dim("   a reaction now and then, never where. Numbness stops it too."));
	lines.push(body(`"you see yourself naked" · "your wrists are bound in rope"`));
	lines.push(dim("   (Illusions) — only her own screen changes. Also topless, without your bra,"));
	lines.push(dim("   in your underwear; tied up, cuffed, chained, taped, gagged, blindfolded."));
	lines.push(dim(`   Only a picture until "the ropes feel real": then the items' own restrictions`));
	lines.push(dim(`   hold (body, gag, sight, by her permissions). "the ropes are gone" ends it.`));
	return lines;
}

/** The depth ladder and the per-tier feature list, both GENERATED from depth.ts so they
 * cannot drift from the gates the code actually checks. */
function depthLadder(): HelpLine[] {
	const lines: HelpLine[] = [head("The five depths")];
	for (const t of DEPTH_TIERS) lines.push(item(`${t.label} (${t.min}+) — ${t.blurb}`));
	lines.push(gap());
	lines.push(head("What each depth reaches"));
	for (const t of DEPTH_TIERS) {
		const here = DEPTH_GATES.filter((g) => tierOf(g.depth) === t.key);
		if (!here.length) continue;
		const names = here.map((g) => (isLasting(g.key) ? `${g.label}*` : g.label)).join(" · ");
		lines.push(item(`${t.label}: ${names}`));
	}
	lines.push(dim("* lasting effects: also only from people you choose (below)."));
	lines.push(dim("These are the defaults. Deeper is a consent setting, not a difficulty:"));
	lines.push(dim("the Depth tab sets any of them to a number from 0 to 99 for yourself."));
	return lines;
}

function depthTrustLines(): HelpLine[] {
	return [
		head("Two questions, kept separate"),
		body("A permission asks may they EVER do this to me. Depth asks how far"),
		body("UNDER I have to be before it can. Both must be satisfied, always."),
		gap(),
		...depthLadder(),
		gap(),
		head("Trust sets how deep they can take you"),
		body("Trust is per-person and lives on YOUR client, counted from your"),
		body("interactions. A message in ordinary talk builds a little — at most"),
		body("one every 5 minutes, double when they use your name — and a"),
		body("successful induction is worth five of those."),
		dim("Minutes to be reachable, an evening to be usable, a long time to be"),
		dim("deeply trusted. The value is derived from the count, so retuning the"),
		dim("curve never corrupts what you built."),
		gap(),
		head("Arousal and drugs help, for the moment"),
		body("Being worked up makes you easier to put under and takes you a"),
		body("little deeper, for this trance only. So can a tagged drink."),
		body("Each has its own Off, Low, Medium or High on the Inductions tab."),
		gap(),
		head("Lasting effects: who, as well as how deep"),
		body("Illusions, planting triggers, and carrying a suggestion past waking"),
		body("outlive the session or lie to you about your own body. So they also"),
		body('need someone you chose: "Lasting effects are for", on the Triggers'),
		body("tab. Owner, lovers and friends unless you change it."),
		dim("Always: your owner, anyone holding your keys, trust of 65 or more,"),
		dim("and whoever toy mode is for. Never: anyone you blocked."),
		gap(),
		head("Relationships give a floor"),
		body("Friend 15 · Lover 30 · Owner 65, under whatever you have earned, so"),
		body("a relationship is never re-earned. A friend gets in the door; a"),
		body("lover also reaches arousal; an owner reaches everything."),
		dim("Read from BC's own friend list, lovership and ownership."),
		gap(),
		head("Trust fades without contact"),
		body("On the Stats tab: Never · Very slowly · Slowly · Typical · Fast · Very fast. Off unless you choose."),
		dim("A casual acquaintance fades far faster than a deep bond, and a"),
		dim("relationship floor is what decay can never take."),
		gap(),
		head("The roll, when they attempt"),
		body("With someone new: about 2 in 3 if you Agree, 1 in 3 if you Ignore,"),
		body("and rarely if you Fight. Trust, arousal, their skill and their"),
		body("roleplay raise it. Practice helps you go under, or resist."),
		body(`You get ${getMaxAttempts()} tries at a time, then a ten-minute wait. That count is`),
		body("your setting, on the Inductions tab."),
		dim("/echs chance <name> shows your real numbers with them, for each choice."),
		gap(),
		head("How deep it lands"),
		body("The roll only says whether it lands. How deep comes from your trust"),
		body("in them, your relationship, their skill, your arousal and your"),
		body("answer (Agree +20, Fight -20), give or take a few points. Trust and a"),
		body("relationship hold you at least that deep, unless you fight. Once it"),
		body("takes, it always takes you at least a little way down."),
		gap(),
		head("Answering without the box"),
		body("On the Inductions tab you can answer every induction ahead of time:"),
		body("Agree, Ignore or Fight. They are never told which. After 10 minutes"),
		body("with no key, click or touch you count as away, and your away"),
		body("setting decides: turn them away (the default), Ignore, or keep it."),
		body("Toy mode, for who you choose (Owner and Lovers by default), puts"),
		body('you under to your "sink deeper" limit when the time to go under is up:'),
		body("no roll, no tries. Time to go under (60 seconds, or as low as 10) is"),
		body("how long every induction runs once you answer, toy mode's too."),
		dim("Toy mode reaches triggers too. The safeword still works."),
		dim("One person Blocked, or Toy even with toy mode off: popup Access tab."),
		gap(),
		head("Their skill, and whether you believe it"),
		body("Practised hypnotists are better at it. Their client tells yours how"),
		body("practised; YOUR Depth-tab setting decides how much to believe —"),
		body("ignore it, believe it only from people you trust, cap it for everyone,"),
		body("or the default: full weight once you know someone, capped before that."),
		body("You feel it as a read on their manner at the prompt, never a number,"),
		body("and it never decides who lasting effects are for."),
		gap(),
		head("Going deeper, mid-trance"),
		body('"Missy, sink deeper" (go / drop / fall / sleep / relax deeper,'),
		body('"deeper and deeper") takes you deeper, if it takes: a long way'),
		body("when you are shallow, only a little when you are already deep."),
		body("Your trust, their skill, arousal, how long you have been under and"),
		body("your answer all count; the deeper you are, the harder."),
		body("A minute apart, with a suggestion that landed in between."),
		body('Counted down: "Missy, as I count down from five you will sink'),
		body('deeper", then "five"... "one". One roll on "one", +15 (+30 if you'),
		body("are fighting). Once every 10 minutes."),
		body('"Missy, how deep are you?": you answer aloud, in your own words.'),
		gap(),
		head("Finding what others planted"),
		body('"Missy, what has been planted in you?" while she is under with you:'),
		body("what others planted slips out, more the deeper she is, never for"),
		body("certain. Only you hear it. Once every 10 minutes; after a find each"),
		body("search is harder and brings her up a level. Her setting can refuse it."),
		body('Knowing a word, deep enough, you may try "forget the trigger velvet" or'),
		body('"the trigger velvet is mine now". Never certain; a miss may set it off.'),
		gap(),
		head("Letting others command her"),
		body('"Missy, you obey Ivy too", or "you obey everyone in the room": they can'),
		body("give her suggestions too, never plant, deepen or wake her. Their"),
		body("commands wait their turn, a few seconds apart; yours go first."),
		body('"Missy, Ivy no longer commands you" or "only I command you" ends it,'),
		body("and so does the trance ending. Her setting decides; No by default."),
		body('"Missy, I give you to Ella" offers her; "I take Missy" from Ella within'),
		body("2 minutes makes Ella her only hypnotist. \"I keep you\" takes it back."),
		body("Hand-over needs her setting at Suggestions and hand-over."),
		gap(),
		head("Fighting it, once under"),
		body("/echs fight while under means you resist from then on (/echs agree"),
		body("or ignore to stop), and you push back at once. A deepening that"),
		body("misses may bring you up too, and past the surface, awake. At most one"),
		body("push a minute. The shallower you are, and the more practised, the"),
		body("better; their skill, your trust and your arousal hold you down."),
		dim("/echs chance <name> shows both odds while you are under with them."),
		gap(),
		dim('Your Inductions tab says how far: "Sink deeper" stops at Entranced unless'),
		dim("you open it. Lasting effects need Deep by default."),
		gap(),
		head("Giving your trust"),
		body('Say "I trust you, Pia", or whisper "I trust you" to them, and click'),
		body("Yes. If Pia reaches for you within 5 minutes, it goes ahead"),
		body("as Agree, and your trust in them counts as at least 65 for that one"),
		body("induction and the trance it leads to. Then it is spent."),
		dim("It doesn't let them use lasting effects. /echs trust <name> does the"),
		dim("same without the box; the safeword clears it."),
	];
}

function lastingLines(): HelpLine[] {
	const minutes = getTriggerDuration();
	const scope = getTriggerScope();
	const scopeLabel = TRIGGER_SCOPES.find((sc) => sc.key === scope)?.label ?? scope;
	return [
		head("Two ways to outlast a session"),
		body("A TRIGGER sleeps until someone says its word. A CARRIED suggestion"),
		body("is simply still true when you wake."),
		dim("Both need a Deep trance and someone you chose: see Depth & Trust. Firing"),
		dim("your OWN trigger is off unless you tick it on the Triggers tab."),
		gap(),
		head("Planting a trigger — while they are under"),
		body(`"Missy, your trigger word is sleepy time"`),
		body(`"Missy, you cannot move"      (and any others)`),
		body(`"Missy, remember trigger"`),
		dim("The subject never sees the phrase. With Awareness > Trigger setup"),
		dim("on, they see none of the exchange at all."),
		gap(),
		head("Shaping it — before \"remember trigger\""),
		body(`"Missy, this trigger works only once"`),
		body(`"Missy, it lasts 2 hours"     "Missy, anyone can use it"`),
		body(`"Missy, only I can use it"    "your owner / lovers / friends can use it"`),
		body(`"Missy, only when you hear it exactly"   ← whole words only`),
		body(`"Missy, this trigger works 3 times"   ← only you see how many are left`),
		body(`"Missy, it works at most once an hour"   "only when whispered"`),
		body(`"Missy, this trigger only works while you kneel"   "… at night"`),
		dim("Or while they wear a collar, are gagged, cannot see, are very aroused. At other times it"),
		dim("does nothing, and you are told why (a compulsion does nothing silently)."),
		dim("Their own settings still cap how long it lasts and who may fire it."),
		dim("Lines marked instant (cum, undress, arousal, made to act, say) are over"),
		dim("when they land: no timer. A trigger of only those is done once it fires."),
		body(`"Missy, you will drop into trance"   ← an instant drop`),
		dim("Drops need Drop triggers on (Triggers tab); each works once unless they allow more."),
		body(`"Missy, you will say 'I obey' three times"   ← words, aloud`),
		dim("Words need Made to Speak on; a gag still garbles them."),
		body(`"Missy, every 5 minutes you will say: I obey"   ← a mantra`),
		dim(`Said for them on that clock, never under 2 minutes ("every few": 3 to 5),`),
		dim(`one at a time, until "you can stop saying it" or the wake.`),
		body(`"Missy, kneel, 30 minutes later you will stand"   ← a later step`),
		dim(`Or a line of its own: "Missy, 30 minutes later, stand". Up to 10 steps,`),
		dim("4 hours apart (25, any wait: their owner or a full keyholder). Offline"),
		dim(`time doesn't count. "kneel for 10 minutes" sets how long a step holds.`),
		dim(`Their own settings may allow fewer. "That will stay with you", said`),
		dim("right after one fires in your trance, keeps it going past the wake."),
		body(`"Missy, kneel until you orgasm, then crawl"   ← a step after it ends`),
		dim(`"Then" waits for the step before to end: its cue, its time, or at once`),
		dim(`if it holds nothing. "Then 2 minutes later, stand" waits 2 minutes more.`),
		dim(`"Missy, then" on a line of its own starts the next step: the lines`),
		dim(`after it go into that step, until the next "then" or "remember trigger".`),
		body(`"Missy, either kneel and blush, or giggle"   ← one picked each time`),
		dim(`Or a choice a line: "Missy, or cry". "That is the list" closes it;`),
		dim("what you say after it happens every time. Up to 5 choices, never"),
		dim("the same one twice in a row."),
		body(`"Missy, it grows each time"   ← longer and deeper each firing`),
		dim("Half as long again each time (up to 3x), and deeper, never past her"),
		dim(`"deepest I go". "Missy, the third time you will also go quiet" joins in`),
		dim(`from then on. The count starts over after a quiet hour; "… until you wake"`),
		dim(`or "… forever" changes that ("Missy, the count never resets").`),
		gap(),
		head("Compulsions — waiting for something, not a word"),
		body(`"Missy, five minutes after you wake, you will kneel"`),
		body(`"Missy, at 9pm, you will kneel"   "Missy, every day at 9pm, ..."`),
		dim("Their own clock. Up to an hour late if they weren't in a room, else skipped."),
		body(`"Missy, after you wake up, ..."   "Missy, when you open your eyes, ..."`),
		body(`"Missy, every 20 minutes, you will kneel"   "every few minutes" · "every so often"`),
		dim("Again and again until removed; never under 2 minutes. It waits while she is"),
		dim("under, and time she was away is skipped, not made up."),
		body(`"Missy, when Ivy comes in, ..."   "Missy, when I speak, ..."`),
		body(`"Missy, when your owner comes in, ..."   "when anyone leaves, ..."`),
		dim(`"Your owner" / "your lover" work in place of a name anywhere, "until" too.`),
		dim("A dropped connection counts as leaving; a kick or ban doesn't."),
		body(`"Missy, when you are very aroused, ..."   "when your toy is on high, ..."`),
		dim(`Or aroused, close to the edge, "when your arousal reaches 50%", "drops below`),
		dim(`20"; the toy on max or slowing down. "Whenever you log in, ..." (after 5`),
		dim(`minutes offline) and "when you come back to the keyboard, ..." (10 away).`),
		body(`"Missy, whenever you enter a room, ..."   "when you enter the Dungeon, ..."`),
		body(`"Missy, whenever you orgasm, ..."   "Missy, whenever you say no, ..."`),
		dim("A real orgasm only. Their own words in chat or a whisper, never OOC."),
		body(`"Missy, whenever Ivy kneels, ..."   "... Ivy is gagged, ..."   "... anyone spanks Ivy, ..."`),
		dim("   Someone else's doing: it has to be about someone you name (or I, your owner)."),
		body(`"Missy, whenever you struggle, ..."   "... thrash, ..."   "... try to escape, ..."`),
		dim("Any way they struggle: the activities, the mini-game, lock picking, in the chat"),
		dim("room. About every 30 seconds while they keep at it."),
		body(`"Missy, whenever you kiss anyone, ..."   "... kiss Ivy's neck, ..."   "... hug me, ..."`),
		body(`"Missy, whenever you touch yourself, ..."   "... spank yourself, ..."`),
		dim("Something they do with an activity, to someone or to themselves; \"anyone\" is"),
		dim("never themselves. What ECHS makes them do never counts."),
		body(`"Missy, sometimes when you kiss anyone, ..."   ← about 1 time in 3`),
		dim("The same thing can have one that always goes off and two \"sometimes\";"),
		dim("at most one of those two joins in."),
		body(`"Missy, sometimes when anyone kisses you, ..."   "sometimes at 9pm, ..."`),
		body(`"Missy, every third time anyone kisses you, ..."   "the third time ..."`),
		dim("Both work on any of these. \"Sometimes\" is about 1 time in 3. \"Every third"),
		dim("time\" goes on and on; \"the third time\" does it once. Up to 99."),
		body(`"Missy, whenever I snap my fingers, ..."   "when anyone rings the bell, ..."`),
		dim("An emote with those words (*snaps her fingers*), or *stars* in a line."),
		body(`"Missy, whenever you can't see, ..."   "when your gag comes off, ..."`),
		dim("Or gagged, can't hear, hands bound, can't walk, leashed, caged, in chastity,"),
		dim("plugged, toy running, a collar. Whoever puts it on, her too."),
		body(`"Missy, whenever you wear anything tagged pet, ..."   "...the leather collar, ..."`),
		dim("Tagged: a crafted item with [echs:pet] in its name or description."),
		body(`"Missy, when anyone kisses you, ..."   "when Ivy spanks you, ..."`),
		dim("Or touches, hugs, pets, slaps, tickles, pinches, gropes, licks, bites,"),
		dim("kicks you, pulls your hair, fucks you, sucks you, sucks your strap-on or cock,"),
		dim("or does anything to you (any activity)."),
		body(`"Missy, whenever anyone gags you, ..."   "when Ivy ties your arms, ..."`),
		dim("Or blindfolds, collars, ties your legs, ties you up (any restraint), locks"),
		dim("you in chastity, plugs you, puts a vibrator in you, or locks something on you:"),
		dim(`items put on through the game's item menu. Add "this trigger holds while you`),
		dim(`wear it" and it holds until the item comes off; arousal repeats (2, 2, 2,`),
		dim("5, then every 10 minutes) and orgasm too (5, 10, then every 20)."),
		dim(`Anyone includes them binding themselves. Add "you cannot take it off" and they`),
		dim("can't remove, struggle out of or swap it while it holds; others still can."),
		body(`"Missy, whenever anyone undresses you, ..."   "whenever you take your bra off"`),
		dim("Or takes your top, skirt, panties, shoes or socks off; or dresses you, puts"),
		dim("a top, skirt, bra, panties, shoes or socks on you. Anyone includes them, unless"),
		dim(`a name is said. "this trigger holds while you are undressed" holds until it`),
		dim("goes back on; for one put on, \"while you wear it\" holds until it comes off."),
		body(`"Missy, whenever you kneel, ..."   "whenever you raise your arms, ..."`),
		dim("Or stand up, get on all fours, are hogtied, spread or close your legs, put"),
		dim("your arms behind your back, hold them out, lower them, or just move. Whoever"),
		dim("moves them counts, them too; ECHS's own posing never does. Add \"this trigger"),
		dim("holds while you stay like that\" and it holds until they move out of it."),
		dim("Then \"remember trigger\". Once, unless you say it works every time"),
		dim("(on its own line or the same one), or start with \"whenever\" / \"every time\";"),
		dim("never while they are under. Waking from anyone's trance sets off the"),
		dim("after-waking ones; their safeword clears them."),
		gap(),
		head("Reactions: a word that switches something on"),
		body(`"Missy, your trigger word is sensitive"`),
		body(`"Missy, whenever anyone gropes you, come for me"   "...remember trigger"`),
		dim("Said while planting a word, a \"whenever\" line becomes part of it: once"),
		dim("the word is said, every grope sets it off, in or out of trance, until"),
		dim("the word lets go (their trigger duration, a release, or the safeword)."),
		gap(),
		head("Trigger sets: plant several at once"),
		dim("Popup > Sets: name a set, press record, plant triggers"),
		dim("the usual way, then stop and save. Plant it in someone under you later:"),
		dim("their ECHS asks them first (their Trigger sets setting), then the lines go"),
		dim("one every 4 seconds. Their settings still decide each trigger."),
		dim("teach... offers a set to someone here; their sets asks what they know, to"),
		dim("ask for one. Both always agree. Settings > Sets: read, rename, forget."),
		gap(),
		head("Routines: the same start to every session"),
		dim("Suggestions, triggers and talk together. Popup > Sets: press \"routine\","),
		dim("then record: every line you say to them is kept, in order. Run it on someone"),
		dim("under you later: lines go 10 seconds apart; a \"wait 30 seconds\" line holds"),
		dim("the next one longer. Their ECHS asks first (their Routines setting)."),
		gap(),
		head("Firing, releasing and removing one"),
		body(`Say the phrase — it works with no session, which is the point.`),
		body(`"Missy, you are released from sleepy time" releases that one by name.`),
		dim("General release wording does nothing outside a trance."),
		body(`"Missy, forget the trigger sleepy time": she forgets it for good.`),
		body(`"Missy, forget every trigger I gave you": she forgets all of yours.`),
		body(`"Missy, you are released from the compulsion" lets yours go; they stay.`),
		dim("Whoever set one off (the kiss, the grope) can say it too, while it holds."),
		body(`"Missy, forget your compulsions": she forgets them; your words stay.`),
		body(`"Missy, forget the second compulsion": just that one (or release it).`),
		dim("Numbered as /echs planted and the popup list yours."),
		dim("Only the one who planted it; no trance needed. One holding them lets go first."),
		dim("Refused while they are under an Extreme lock: triggers can only be added then."),
		body(`"Missy, Ivy can use sleepy time too": Ivy can set it off and release it.`),
		body(`"Missy, sleepy time belongs to Ivy now": it is Ivy's (a compulsion too).`),
		dim("She says yes or no on her screen first. She must be under you, Ivy in the"),
		dim(`room; up to 3 share one. "Missy, Ivy can no longer use sleepy time" or`),
		dim(`"Missy, only I can use sleepy time" takes a share back, no yes needed.`),
		body(`"Missy, your release word is pineapple" (while she is under you):`),
		dim("anyone who says it later wakes her from your trance and lets go of what your"),
		dim("triggers hold; they stay planted. One each: a new one replaces it. \"Forget your release word\"."),
		body("/echs planted [name], or Planted triggers on the panel, lists what you planted."),
		gap(),
		head("Triggers fade unless kept up"),
		body("A planted trigger loses strength over time and eventually goes; the"),
		body("rate is on the Triggers tab (Never by default). A deep planting"),
		body("lasts longer than a shallow one, and neglect compounds."),
		body(`"Missy, that trigger holds" — said while under with the one who`),
		body("planted it — resets the clock. Firing it only slows the fade."),
		dim("A trigger opened to arousal (above) fades fast whatever the rate."),
		dim("/echs triggers lists each one's strength; add its number to see what it does."),
		gap(),
		head("Orders that end on their own"),
		body(`"Missy, kneel for 10 minutes"            ← lets go when the time is up`),
		body(`"Missy, kneel until I snap my fingers"   ← lets go on the cue`),
		body(`"..., for 10 minutes or until I say free" ← whichever comes first`),
		dim("Cues: I say <word>, I snap my fingers, I speak, anyone comes in, a touch"),
		dim(`("I kiss your neck": that part only), "you strip", "you orgasm". "I" can be`),
		dim("a name or anyone. Waking, the safeword and the release still end it."),
		gap(),
		head("Carrying a suggestion past waking"),
		body(`"Missy, you cannot tell what you are wearing"`),
		body(`"Missy, that will stay with you"     ← keeps that ONE`),
		body(`"Missy, all of this stays with you"  ← keeps everything`),
		body(`"Missy, forget what I said"          ← takes it back`),
		dim("Trance defaults can never be carried, so you always wake with your"),
		dim("movement and your voice back."),
		gap(),
		head("Keyholders"),
		body("/echs keyholder add <name> [minimal|moderate|full] gives someone your keys:"),
		body("they can change your settings while you share a room, even under Extreme,"),
		body("and end the lock. minimal = only switch off; moderate = also shape your trance; full = everything."),
		dim("Their General tab needs full keys. Your BC owner: /echs keyholder owner <level>."),
		dim("Ask someone for theirs: /echs keyholder request <name> <level>."),
		dim("Full keys can ask to lock your settings, or who holds your keys, or to start"),
		dim("Extreme; you must accept (your BC owner locks your keys without asking)."),
		dim("General tab, Played without ECHS, tell: (off unless you pick) beeps your BC owner"),
		dim("or full keyholders if BC shows something changed while ECHS was off."),
		gap(),
		head("If something is holding you"),
		body("Wait for it to wear off · have whoever set it release you · a boop on the nose (if you have it on) · /echs safeword, from any state (unless you turned it off)."),
		dim("/echs forgettrigger REFUSES while a trigger has hold of you —"),
		dim("deleting it would be too quiet an escape. Chat commands survive"),
		dim("being silenced, so the safeword stays reachable when speech does not."),
		gap(),
		head("Right now, on this character"),
		body(`A fired trigger lasts ${minutes > 0 ? `${minutes} min` : "until released"}, and triggers fire for: ${scopeLabel}.`),
		dim("Both are on the Triggers tab of the settings screen."),
	];
}

function commandLines(): HelpLine[] {
	// Bucketed by group in a fixed order, each group printed once — the commands are NOT
	// contiguous by group in the table, so the old print-a-header-when-it-changes approach
	// repeated headers as it flipped back and forth. Ordered simple to complex: what you use
	// in a scene, then what you read, then your data, then the dev-only ones.
	const ORDER = ["Session", "Diagnostics", "Data", "Testing"];
	const NOTE: Record<string, string> = {
		Session: "In a scene. Usable from any state.",
		Diagnostics: "Look without changing anything.",
		Data: "Your stored settings and stats.",
		Testing: "Development only — these work only in the Hypno Testing room.",
	};
	const cmds = commandHelp();
	const lines: HelpLine[] = [
		dim("Most features are SPOKEN, not typed — these are the exceptions."),
		gap(),
	];
	for (const group of ORDER) {
		// The Testing group is live only in the testing room; do not document it elsewhere. This
		// is re-evaluated every render, so the group appears and vanishes as you enter and leave.
		if (group === "Testing" && !isTestingMode()) continue;
		const inGroup = cmds.filter((c) => c.group === group);
		if (!inGroup.length) continue;
		lines.push(head(group));
		if (NOTE[group]) lines.push(dim(NOTE[group]));
		for (const c of inGroup) {
			lines.push(item(`/echs ${c.tag}${c.args ? ` ${c.args}` : ""} — ${c.description}`));
		}
		lines.push(gap());
	}
	return lines;
}

interface HelpTab {
	name: string;
	blurb: string;
	lines: () => HelpLine[];
}

// Ordered simple to complex: the loop, then the words, then the model those words obey,
// then the things that outlast a session, then the typed reference.
const TABS: HelpTab[] = [
	{ name: "Start Here", blurb: "The loop, both sides of it, and every way out.", lines: startedLines },
	{
		name: "What to Say",
		blurb: "Everything you can say to a subject, generated from the patterns themselves.",
		lines: vocabularyLines,
	},
	{ name: "Depth & Trust", blurb: "How deep someone can take you, how that is earned, and what each depth reaches.", lines: depthTrustLines },
	{ name: "Lasting", blurb: "Triggers and carried suggestions — the things that outlive a session.", lines: lastingLines },
	{ name: "Commands", blurb: "The typed commands. The features themselves are spoken, not typed.", lines: commandLines },
];

// --- Page control ---------------------------------------------------------------------
const PAGE_BUTTON_WIDTH = 120;
const PAGE_BUTTON_HEIGHT = 52;
const PAGE_BUTTON_TOP = PANEL_TOP + PANEL_HEIGHT - 72;
const PAGE_PREV_LEFT = PANEL_LEFT + PANEL_WIDTH - 300;
const PAGE_NEXT_LEFT = PANEL_LEFT + PANEL_WIDTH - 160;

/** Drawn by whichever screen is hosting us. `title` names that host so the reader knows
 * what closing this returns them to. */
export function drawHelp(title: string): void {
	DrawText(title, MainCanvasWidth / 2, TITLE_Y, "Black");
	DrawButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Close help");
	drawTabsAndPanel(
		TABS.map((t) => t.name),
		activeTab,
	);
	drawLeftText(TABS[activeTab].blurb, CONTENT_LEFT, BLURB_Y, "Gray");

	const pages = drawHelpLines(TABS[activeTab].lines(), page);
	if (pages > 1) {
		DrawButton(PAGE_PREV_LEFT, PAGE_BUTTON_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT, "Prev", "White", "", "", page === 0);
		DrawButton(
			PAGE_NEXT_LEFT,
			PAGE_BUTTON_TOP,
			PAGE_BUTTON_WIDTH,
			PAGE_BUTTON_HEIGHT,
			"Next",
			"White",
			"",
			"",
			page >= pages - 1,
		);
		drawLeftText(`${page + 1} / ${pages}`, PAGE_PREV_LEFT - 90, PAGE_BUTTON_TOP + 26, "Gray");
	}
}

/** Returns true when the click was ours. The host closes its own screen on false only if
 * it wants to; the exit icon here closes help and nothing else. */
export function clickHelp(): boolean {
	if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
		closeHelp();
		return true;
	}
	const hit = tabHitIndex(TABS.length);
	if (hit !== null) {
		activeTab = hit;
		page = 0;
		return true;
	}
	if (MouseIn(PAGE_PREV_LEFT, PAGE_BUTTON_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT)) {
		page = Math.max(0, page - 1);
		return true;
	}
	if (MouseIn(PAGE_NEXT_LEFT, PAGE_BUTTON_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT)) {
		page += 1; // clamped on the next draw, which is the only place the count is known
		return true;
	}
	// Swallow everything else inside the panel: a stray click must not reach the screen
	// underneath while help is covering it.
	return MouseIn(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT);
}

/** Kept honest by a test: every suggestion must offer at least one example phrasing, and
 * each one must be a phrase the pattern library actually matches. */
export function helpTabNames(): string[] {
	return TABS.map((t) => t.name);
}

/** A help tab's authored lines, by name. For the suite. */
export function helpLinesFor(name: string): HelpLine[] {
	return TABS.find((t) => t.name === name)?.lines() ?? [];
}
