import { liveActions } from "./trigger-choices";
import { getHardLimits, HARD_LIMITS } from "./hard-limits";
import { callGroup, nameGroup, disbandGroup, addToGroup, removeFromGroup, groupMembers, currentGroupName } from "./group";
import { openHardLimits } from "./hard-limits-window";
import { log, isTestingMode, isDebugFlagOn, setDebugFlag, isDebugLogging } from "./log";
import { displayNameOf, nameOrNumber, roomCharacter } from "./names";
import { tellPlayer } from "./notify";
import { applyEffect, removeEffect } from "./effects";
import { setSuggestedPose } from "./poses";
import { describeMatch, isTriggerInEffect, describeTriggerList, describeTriggerDetail, clearAllRefusal } from "./voice";
import { freezeAppearance, clearIllusion, describeIllusion } from "./illusion";
import { AROUSAL_LEVELS, ArousalLevel, arousalAvailable, setArousalLevel, forceOrgasm, setOrgasmDenied } from "./arousal";
import { describeDrugs } from "./drugs";
import {
	addInteractions,
	setTrustValue,
	setExperienceValue,
	trustWith,
	describeStorage,
	listTriggers,
	getTriggerView,
	forgetAllTriggers,
	forgetTrust,
	listTrustRaw,
	exportSettings,
	resetSettings,
	getFeatures,
	getLastingFor,
	LASTING_SCOPES,
	setRelationshipOverride,
	listRelationshipOverrides,
	getDecayRate,
	getTriggerDecayRate,
	setTriggerDecayRate,
	setDecayRate,
	DECAY_RATES,
	DecayRate,
	RelationKind,
	getOwnerKeyMode,
	setOwnerKeyMode,
	listKeyholders,
	setKeyholder,
	removeKeyholder,
	listRemoteChanges,
	KeyMode,
	toKeyMode, toAccessLevel
} from "./storage";
import { announceKeysTo, KEY_LEVEL_WORDS, requestKeys } from "./keyholder";
import { offerSafewordOff } from "./safeword-off";
import { tryForgetTrigger } from "./removal";
import { changeAccess, describeAccess, accessList } from "./access";
import { isLasting } from "./lasting";
import { describeTrust, describeRelationship, accessFor, trustEntryLabel } from "./trust";
import { skillValue, skillCount, getSkillHonour, SKILL_HONOUR_RUNGS } from "./storage";
import { describeDecayPace, ageTriggers } from "./trigger-strength";
import { describeCarry, releaseCarried } from "./carry";
import { sendHiddenMessage } from "./messaging";
import {
	answerPrompt,
	answerExtend,
	giveTrust,
	selfWake,
	safeword,
	describeSession,
	forceTrance,
	currentHypnotistId,
	isHypnotized,
	keysGivenTo,
} from "./session";
import { describeChances } from "./session-odds";
import { requestInduction, getSessionView, lastInducedPerson } from "./session-view";
import { describeCurrentState, describeSavedState } from "./recovery";
import { extremeLocked, extremeRefusal, exitExtreme } from "./extreme";
import { describeIcons, peerFor } from "./badge";
import { askPlanted, describePlanted, findPlantedSubject, forgetAsked, plantedSubjects, PLANTED_ASK_MS } from "./planted";
import { openHelpScreen, EXTENSION_BUTTON_TEXT } from "./menu";
import { settingsLockRefusal, ownLocked } from "./menu-parts";
import { importBackup, importRefusal } from "./menu-general";
import { keyLockHolder, keysLocked, keysLockRefusal } from "./keylock";
import {
	DEPTH_GATES,
	tierOf,
	tierLabel,
	depthLabel,
	requiredDepth,
	depthAllows,
	setCurrentDepth,
	currentDepth,
	arousalCounts,
} from "./depth";

let suppressNextAction = false;

export function consumeSuppressFlag(): boolean {
	if (!suppressNextAction) return false;
	suppressNextAction = false;
	return true;
}

// --- Target resolution ---------------------------------------------------------------
// Commands take a name OR a member number, and ask when they get neither. Typing
// "/echs chance Missy" beats looking up a six-digit number, and the number stays valid
// for anyone not currently in the room.

interface Target {
	id: number;
	name: string;
}

/** Everyone in the room except us. */
function others(): any[] {
	return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).filter(
		(c: any) => c?.MemberNumber && c.MemberNumber !== Player?.MemberNumber,
	);
}

/** Resolve a name or member number. Names match Name or Nickname, case-insensitively,
 * exact first and then unique prefix — so "Mis" works but an ambiguous prefix doesn't
 * silently pick one. Returns null for anything unresolvable; the caller reports why. */
function resolveTarget(token: string): Target | null {
	const t = (token ?? "").trim();
	if (!t) return null;
	if (/^\d+$/.test(t)) {
		const id = Number(t);
		return { id, name: nameOrNumber(roomCharacter(id), id) };
	}
	const matches = matchesFor(t);
	if (matches.length !== 1) return null;
	return { id: matches[0].MemberNumber, name: displayNameOf(matches[0]) };
}

/** Everyone here a typed name could mean: exact first, then by its start. */
function matchesFor(token: string): any[] {
	const lower = token.trim().toLowerCase();
	if (!lower) return [];
	const names = (c: any) => [c?.Name, c?.Nickname].filter(Boolean).map((n: string) => n.toLowerCase());
	const pool = others();
	const exact = pool.filter((c) => names(c).includes(lower));
	return exact.length ? exact : pool.filter((c) => names(c).some((n: string) => n.startsWith(lower)));
}

/** Why a typed name found nobody. Two people it fits is not the same as no one. */
function noMatch(token: string): string {
	const fits = matchesFor(token);
	if (fits.length < 2) return `No one here matches "${token.trim()}".`;
	return `More than one person here matches "${token.trim()}": ${fits.map((c) => `${displayNameOf(c)} (${c.MemberNumber})`).join(", ")}. Use more of the name, or the member number.`;
}

/** Send an induction and say that one went out.
 *
 * `requestInduction` picks attempt-or-continue from our known view of them, so the command
 * and the remote's button cannot disagree about which message this is.
 *
 * The confirmation is not decoration. A request is one-way — the subject's client decides
 * privately and may refuse without telling us why — so without a line here, typing the
 * command and typing it wrong look identical. Rule 5. What comes back, if anything, arrives
 * later through the usual session-update path. */
function startInduction(target: Target): void {
	// A member number reaches here without a look round the room. Sent to someone who isn't in it,
	// the request goes nowhere, and "Attempting…" would be the last they ever heard of it.
	if (target.id === Player?.MemberNumber) {
		reply("That's you. Give someone else's name or member number.");
		return;
	}
	if (!others().some((c: any) => c.MemberNumber === target.id)) {
		reply(`${target.name} isn't in this room.`);
		return;
	}
	const view = getSessionView(target.id);
	if (!requestInduction(target.id)) return;
	// One line (v1.19.1, DW: "only give a second message if something goes wrong. To me the message
	// showing that the subject is listening is enough"). The old "Sent. Watch for what happens next."
	// is gone; when we already know their hypnosis is off, that goes on the same line. Still sent
	// then, since what we know can be a minute old; their client's answer follows.
	const opening = view?.phase === "AttemptFailed" ? `Trying ${target.name} again.` : `Attempting an induction on ${target.name}.`;
	reply(peerFor(target.id)?.open === false ? `${opening} They have hypnosis switched off in ECHS, so it will most likely be refused.` : opening);
}

/** Work out who a command means, asking when it can't tell.
 *
 * With no argument and exactly one other person present, that's who you meant — which is
 * the normal case while testing with two accounts, and saves typing a number to state the
 * obvious. Otherwise it lists who's here rather than just repeating the usage line, since
 * "who?" is more useful when it also answers "who's available?". */
function targetOrAsk(token: string, usage: string): Target | null {
	const resolved = resolveTarget(token);
	if (resolved) return resolved;

	const pool = others();
	if (!token.trim() && pool.length === 1) {
		return { id: pool[0].MemberNumber, name: displayNameOf(pool[0]) };
	}
	reply(token.trim() ? noMatch(token) : "Who? Give a name or member number.");
	reply(usage);
	if (!pool.length) reply("Nobody else is in the room — you'll need a member number.");
	else reply(`In the room: ${pool.map((c) => `${displayNameOf(c)} (${c.MemberNumber})`).join(", ")}`);
	return null;
}

/** Split "<name> <value…>" from the END. BC names can contain spaces ("Missys Helper"), so the
 * name is never assumed to be one word: up to `max` trailing words that pass `isTail` are the
 * values, and everything before them is the name. Reading the first word as the name is what made
 * `/echs trance Missys Helper 80` read "Helper" as the depth — 0 (DW, 2026-09-25). */
function splitNameAndTail(args: string, max: number, isTail: (word: string) => boolean): { name: string; tail: string[] } {
	const parts = (args ?? "").trim().split(/\s+/).filter(Boolean);
	const tail: string[] = [];
	while (tail.length < max && parts.length && isTail(parts[parts.length - 1])) tail.unshift(parts.pop()!);
	return { name: parts.join(" "), tail };
}

/** A whole-line name: everything typed, spaces included. */
function wholeName(args: string): string {
	return (args ?? "").trim().replace(/\s+/g, " ");
}

const isNumber = (w: string) => w !== "" && Number.isFinite(Number(w));

function firstWord(args: string): string {
	return (args ?? "").trim().split(/\s+/)[0] ?? "";
}

// Visible in-game feedback, not just console.log — command/response testing is only
// useful if the response is actually visible without needing DevTools open. Same
// function BC's own command system uses for its "no such command" message.
function reply(message: string): void {
	log(message);
	// No timeout arg — ChatRoomSendLocal only auto-removes when Timeout is a positive
	// number (confirmed in ChatRoom.js), so omitting it keeps this in the log permanently.
	tellPlayer(message);
}

/** One subcommand. `group` is ours, for the generated summary; everything else is BC's
* own ICommand shape and gets passed through untouched. */
interface HypnoCommand {
	Tag: string;
	/** Shown both in BC's native command help and in our `/echs` summary. BC renders this
	* verbatim for externally-added commands (CommandsHelp._GetDescription checks
	* `command.Description` before its own translation cache), so it needs no CSV entry. */
	Description: string;
	group: "Session" | "Diagnostics" | "Data" | "Testing";
	/** Argument hint, e.g. "[name|number] <0-100>". Shown in the summary and prepended to
	 * the description, so a glance at `/echs` tells you which commands take something —
	 * a bare list of names doesn't, which is what made `chance` look like it took nothing. */
	args?: string;
	/** BC puts everything typed after a command in small letters unless this is set (R134 Commands.js
	 * CommandExecute). Needed wherever the words themselves are kept, not just compared. */
	PreserveCase?: boolean;
	Action: (args: string) => void;
}

// Registered via BC's own command registry (Screens/Online/ChatRoom/Commands.js),
// not by hooking CommandParse — that runs BEFORE registry lookup and would still hit
// BC's "no such command" path for anything we didn't recognize ourselves, fighting the
// game's own validation instead of using the extension point it already provides.
/** Every tag the main command answers to. `echs` is the name every help line and the guide use
 * (DW, 2026-10-28: "hypno" is being retired from what players see). `hypno` is the old name, kept
 * registered so habit and old notes still work; only the wiki mentions it. BC's own /help cannot
 * hide a registered command, so there it is listed as "Same as /echs". */
const COMMAND_TAGS = ["echs", "hypno"] as const;

// Where the full guide lives if the on-screen jump can't run — the manual path is the
// fallback for `/echs help`, and the tail of the bare `/echs` menu. Built from menu.ts's
// own label rather than repeating it, so the two cannot name different entries.
/** What each keyholder mode lets them do, in the words the replies use. */
const KEY_MODE_WORDS = KEY_LEVEL_WORDS;
/** The levels as typed, for usage lines. v1.14's take/grant still work (storage.ts toKeyMode). */
const KEY_LEVEL_ARGS = "minimal|moderate|full";

/** The keyholder list, as chat lines. */
function describeKeyholders(): string[] {
	const owner = getOwnerKeyMode();
	const named = listKeyholders();
	const lines = [
		owner ? `Your BC owner holds your keys (${owner}).` : `Your BC owner does not hold your keys. /echs keyholder owner ${KEY_LEVEL_ARGS} to allow it.`,
		named.length ? `Named: ${named.map((k) => `${k.name} (#${k.id}, ${k.mode})`).join(", ")}.` : `Nobody else holds your keys. /echs keyholder add <name> [${KEY_LEVEL_ARGS}].`,
	];
	const recent = listRemoteChanges().slice(-3);
	if (recent.length) lines.push(`Last changes: ${recent.map((c) => `${c.byName} ${c.what}`).join("; ")}.`);
	lines.push("minimal = only switch off; moderate = also shape your trance; full = everything. Keyholders can also end your Extreme lock.");
	return lines;
}

const GUIDE_LOCATION = `Preferences > Extensions > ${EXTENSION_BUTTON_TEXT} — the ? button (or the Help button in the remote panel).`;

/** The bare `/echs` menu: a short, friendly signpost rather than a wall of commands.
 * Points at the two ways to go deeper — the on-screen guide and the full typed list —
 * so the dense command dump moved to `/echs commands` for anyone who wants it. */
function menuLines(): string[] {
	return [
		"Erotic Chat Hypnosis Suite (ECHS) — most of this works by SPEAKING to someone in a session, not by typing.",
		"  /echs induce <name> — start hypnotizing someone (the same as the Attempt Hypnosis button); /echs retry tries them again",
		"  /echs help — open the full on-screen guide: what to say, trust, depth, triggers",
		"  /echs commands — list every typed command",
		"  /echs match <phrase> — check what a phrase would do, and why nothing happened",
		"  /echs safeword — hard stop; clears everything, always works unless you chose /echs safewordoff",
	];
}

/** `/echs commands`: the typed commands, one readable line per group instead of the old
 * single pipe-delimited dump. GENERATED from COMMANDS so it can't drift, and the Testing
 * group is listed only inside the Hypno Testing room — the same gate the commands obey. */
function commandListLines(): string[] {
	const ORDER: HypnoCommand["group"][] = ["Session", "Diagnostics", "Data", "Testing"];
	const NOTE: Record<HypnoCommand["group"], string> = {
		Session: "usable in any state",
		Diagnostics: "look, change nothing",
		Data: "your settings & stats",
		Testing: "Hypno Testing room only",
	};
	const lines: string[] = ["Typed commands — most features are SPOKEN, not typed:"];
	for (const group of ORDER) {
		// Same room gate the commands themselves use: don't even name the Testing group elsewhere.
		if (group === "Testing" && !isTestingMode()) continue;
		const inGroup = COMMANDS.filter((c) => c.group === group);
		if (!inGroup.length) continue;
		const tags = inGroup.map((c) => (c.args ? `${c.Tag} ${c.args}` : c.Tag)).join(", ");
		lines.push(`${group} (${NOTE[group]}): ${tags}`);
	}
	lines.push("Full illustrated guide: /echs help · what a phrase does and why not: /echs match <phrase>");
	return lines;
}

export function installCommands(): void {
	// Two meta-commands sit ahead of the feature list: `help` jumps into the on-screen guide,
	// `commands` prints the full typed list. They are NOT in COMMANDS — the guide and the
	// command list document the features, and would only point back at themselves.
	const metaCommands = [
		{
			Tag: "help",
			Description: "Open the full on-screen guide",
			Action: () => {
				openHelpScreen()
					.then((ok) => {
						// A silent success is fine here — the screen visibly changes. Only a failure
						// needs words, and it gets the manual path rather than nothing (design rule 5).
						if (!ok) reply(`Couldn't open the guide from here. It's under ${GUIDE_LOCATION}`);
					})
					.catch(() => reply(`Couldn't open the guide from here. It's under ${GUIDE_LOCATION}`));
			},
		},
		{
			Tag: "commands",
			Description: "List every typed command",
			Action: () => {
				for (const line of commandListLines()) reply(line);
			},
		},
	];

	// Fold the argument hint into the Description BC renders, so its own help screen
	// shows it too rather than only our summary line.
	//
	// Every Testing-group command is gated to the testing room HERE, at the one place they
	// are all registered — so the gate covers the whole group at once, including the ones
	// (settrust, relate, …) that never carried their own runtime check and any added later,
	// rather than depending on each Action to remember to check. The help screen already
	// hides the group outside the room; this is what actually stops them running.
	const buildSubcommands = (): { Tag: string; Action: (args: string) => void }[] => [
		...metaCommands.map((c) => ({ ...c })),
		...COMMANDS.map(({ group, args, Description, ...cmd }) => ({
			...cmd,
			Description: args ? `${args} — ${Description}` : Description,
			Action:
				group === "Testing"
					? (a: string) => {
							if (!isTestingMode()) {
								reply("Not available — join the Hypno Testing room to use this test command.");
								return;
							}
							cmd.Action(a);
						}
					: cmd.Action,
		})),
	];

	// ONE definition, registered under two tags: `/echs`, which everything names, and the old
	// `/hypno`, which keeps working untouched for anyone in the habit.
	//
	// A factory rather than one object registered twice: BC keeps whatever it is handed in
	// its own Commands array, so two entries sharing one object would let anything BC ever
	// sets on one of them show up on the other. metaCommands is shallow-copied per call for
	// the same reason — spreading the array reuses the objects inside it.
	const hypnoCommand = (Tag: string) => {
		const subcommands = buildSubcommands();
		return {
			Tag,
			Description:
				Tag === "echs" ? "Erotic Chat Hypnosis Suite — session control, diagnostics and test commands" : "Same as /echs",
			// An unknown subcommand reaches here with its words as `args` (R132 CommandExecute stops the
			// chain at the first unmatched word). That is where the undocumented `exit_extreme` lives,
			// on purpose: a registered subcommand would be listed by BC's own /help (DW: keep it hidden).
			//
			// BC compares subcommands letter for letter, so "/echs Safeword" (a phone's capital) lands here
			// too: run the command it names. Its words come in small letters, as BC's own would.
			Action: (args: string) => {
				const typed = firstWord(args).toLowerCase();
				if (typed === "exit_extreme" && wholeName(args).toLowerCase() === typed) {
					reply(exitExtreme());
					return;
				}
				const meant = subcommands.find((c) => c.Tag === typed);
				if (meant) {
					meant.Action((args ?? "").trim().slice(typed.length).trim());
					return;
				}
				if (typed) reply(`There is no /echs ${typed}. /echs commands lists them all.`);
				for (const line of menuLines()) reply(line);
			},
			Subcommands: subcommands,
		};
	};

	// Our two tags and NOTHING else. CommandCombine REPLACES any command with the same tag
	// (R132 Commands.js filters the old one out), so a top-level tag we register is taken from
	// BC or from another add-on, for every player who has ECHS installed. See the note on
	// sendToBot below for the one time that happened.
	for (const tag of COMMAND_TAGS) CommandCombine(hypnoCommand(tag));
}

/** Drive the test bot from a slash command, because chat is not always available.
 *
 * The whole point: a silenced subject cannot type `!next`. ChatRoomSendChatMessage — where
 * the speech block lives — runs AFTER command parsing, so a slash command still gets through
 * when ordinary speech does not. That asymmetry is deliberate (it is what keeps
 * `/echs safeword` reachable) and this rides on it.
 *
 * ONLY as `/echs bot` (and the old `/hypno bot`) since v0.86.1. ECHS used to register a top-level
 * `/bot` too, on the belief that BC had none. It does — CommandsDefault.js, R132: it sends
 * "ChatRoomBot <text>" as a hidden message to everyone else in the room, which is how players
 * talk to room bots — and CommandCombine replaces a command with the same tag. So every player
 * with ECHS installed lost BC's `/bot`, and outside the testing room ours answered "join the
 * Hypno Testing room" (Bella, #223446 and #254192, on 0.84.1). An add-on must not take a name
 * it does not own.
 *
 * `/bot next` still works for testing, through BC's own command: testbot/bot.mjs reads the
 * "ChatRoomBot" hidden message as well as ours.
 *
 * `!` in chat keeps working. Two ways in, and the one that survives a gag is the point.
 *
 * Hand one line to the test bot, for `/echs bot`.
 *
 * IT SAYS WHAT IT DID, and that is the point of this version. The first one sent the message
 * and returned in silence, so "the command never ran" and "the command ran and the bot did not
 * hear it" looked exactly alike from DW's chair — and an evening went on `/bot run 1` being
 * ignored with no way to tell which. That is the same defect as the console-only suggestion
 * refusals and the dropped emotes: a silent success is indistinguishable from a silent
 * failure, so it is not a success worth having. */
function sendToBot(args: string): void {
	if (!isTestingMode()) {
		reply("Not available — join the Hypno Testing room to use the test bot.");
		return;
	}
	const text = (args ?? "").trim();
	if (!text) {
		reply("Usage: /echs bot <command> — e.g. /echs bot next, /echs bot run 2, /echs bot ok.");
		reply("Goes over the hidden channel, so it works while you cannot speak. BC's own /bot reaches the test bot too.");
		return;
	}
	// The hypnotist first: mid-trance they are by definition the bot, and being unable to say
	// who you meant is the exact situation this command exists for.
	const hypnotist = currentHypnotistId();
	const target = hypnotist ?? (others().length === 1 ? others()[0].MemberNumber : null);
	if (target == null) {
		reply(
			others().length
				? `Not in a session, and more than one person is here: ${others().map((c: any) => `${displayNameOf(c)} (${c.MemberNumber})`).join(", ")}.`
				: "Nobody else is in the room to send it to.",
		);
		return;
	}
	sendHiddenMessage({ type: "test-command", text }, target);
	const name = nameOrNumber(roomCharacter(target), target);
	// Naming the target matters as much as confirming the send: if it went to the wrong person
	// — a second bot instance, someone else in the room — that is invisible otherwise.
	reply(`Sent "${text}" to ${name} (${target})${hypnotist ? " — your hypnotist" : ""}.`);
	log(`/echs bot -> ${target}: ${text}`);
}

/** The command list as the help screen sees it. Same list BC's own help and the bare
 * `/echs` summary are built from, so none of the three can fall behind the others. */
export function commandHelp(): { group: string; tag: string; args: string; description: string }[] {
	return COMMANDS.map((c) => ({
		group: c.group,
		tag: c.Tag,
		args: c.args ?? "",
		description: c.Description,
	}));
}

const COMMANDS: HypnoCommand[] = [
	// --- Session flow. These stay usable in any state; safeword especially must
	// never be conditional on anything (design doc's hard floor). ---
	{
		Tag: "agree",
		group: "Session",
		Description: "Accept a hypnosis attempt — cooperative, improves their roll. Under: stop resisting",
		Action: () => answerPrompt("agree"),
	},
	{
		Tag: "ignore",
		group: "Session",
		Description: "Neither help nor resist a hypnosis attempt (or, under, going deeper)",
		Action: () => answerPrompt("ignore"),
	},
	{
		Tag: "fight",
		group: "Session",
		Description: "Resist a hypnosis attempt — lowers their roll. Under: push back up, and fight going deeper",
		Action: () => answerPrompt("fight"),
	},
	{
		Tag: "trust",
		group: "Session",
		args: "<name|number>",
		Description: "Give a hypnotist your trust: their next induction in 5 minutes skips the question and goes easier",
		Action: (args: string) => {
			// The name is required, never assumed from who happens to be in the room (DW): trust
			// is given to someone.
			const target = wholeName(args) ? targetOrAsk(wholeName(args), "usage: /echs trust <name or member number>") : null;
			if (!wholeName(args)) reply("Who? usage: /echs trust <name or member number>");
			if (target) reply(giveTrust(target.id, target.name));
		},
	},
	{
		Tag: "wake",
		group: "Session",
		Description: "Wake yourself, if the trance is shallow enough",
		Action: () => selfWake(),
	},
	{
		Tag: "stay",
		group: "Session",
		Description: "When you are checked on during a trance, stay under for another stretch",
		Action: () => answerExtend("stay"),
	},
	{
		Tag: "gentle",
		group: "Session",
		Description: "When you are checked on during a trance, drift up slowly over a few minutes",
		Action: () => answerExtend("gentle"),
	},
	{
		Tag: "safeword",
		group: "Session",
		Description: "Hard stop: clears the trance and every effect. Always works, unless it was turned off.",
		Action: () => safeword(),
	},
	{
		// v1.50.0 (DW): her hard limits, in their own window. Hers alone; no lock holds it.
		Tag: "limits",
		group: "Session",
		Description: "Your hard limits: acts nobody can make you do. Opens the window",
		Action: () => {
			if (!openHardLimits()) reply(`Your hard limits: ${getHardLimits().length ? getHardLimits().map((k) => HARD_LIMITS.find((l) => l.key === k)?.label ?? k).join("; ") : "none"}.`);
		},
	},
	{
		// v1.27.0 (DW): two warnings, then off. Only her owner or a full keyholder turns it back on.
		Tag: "safewordoff",
		group: "Session",
		Description: "Turn your safeword off (two warnings). Only your BC owner or a full keyholder can turn it back on",
		Action: () => offerSafewordOff(),
	},
	{
		// The one to reach for after a reconnect, or any time the question is "why can I not
		// do that". `session` answers what PHASE you are in and what you have permitted;
		// this answers what is actually on you, which is a different question and was the
		// one with no command behind it.
		Tag: "effects",
		group: "Session",
		Description: "Show everything currently affecting you, and what would survive a reconnect",
		Action: () => {
			for (const line of describeCurrentState()) reply(line);
			const held = listTriggers().filter(isTriggerInEffect);
			reply(
				held.length
					? `triggers holding you: ${held.map((t) => `"${liveActions(t).join(", ")}" (by ${t.installedByName})`).join("; ")}`
					: "no trigger is holding you",
			);
			reply(describeCarry());
			reply(describeSavedState());
			reply("Out of any of it: /echs safeword.");
		},
	},
	{
		Tag: "session",
		group: "Session",
		Description: "Show your session state and which permissions are granted",
		Action: () => reply(describeSession()),
	},
	{
		// Crafted drinks and cigarettes (drugs.ts). The level fades on its own and is never saved,
		// so this is the only way to see it, and to see why a drink did nothing.
		Tag: "drugs",
		group: "Session",
		Description: "Show how much a crafted drink or cigarette is affecting you",
		Action: () => reply(describeDrugs()),
	},
	{
		// Bypasses matching, permissions and the session entirely — calls BC's pose
		// API directly. If this works but saying "kneel" doesn't, the problem is in
		// our gating; if this fails too, it's the pose API itself.
		Tag: "kneel",
		group: "Diagnostics",
		Description: "Kneel directly, bypassing matching, permissions and session",
		Action: () => {
			// This and /echs stand bypass everything, so under the Extreme lock they would undo a
			// pose a hypnotist set (DW, 2026-11-05). The safeword still clears one.
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			setSuggestedPose("Kneel");
			reply(
				`pose set directly. ActivePose=${JSON.stringify(Player?.ActivePose)} ` +
					`PoseMapping.BodyLower=${Player?.PoseMapping?.BodyLower} IsKneeling=${Player?.IsKneeling?.()}`,
			);
		},
	},
	{
		Tag: "stand",
		group: "Diagnostics",
		Description: "Stand directly, bypassing matching, permissions and session",
		Action: () => {
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			setSuggestedPose(null);
			reply(
				`pose reset directly. ActivePose=${JSON.stringify(Player?.ActivePose)} ` +
					`PoseMapping.BodyLower=${Player?.PoseMapping?.BodyLower} IsKneeling=${Player?.IsKneeling?.()}`,
			);
		},
	},
	{
		// Reports what the parser makes of a phrase without needing a live session,
		// so a line that "does nothing" can be pinned on matching vs. permissions.
		Tag: "match",
		group: "Diagnostics",
		args: "<phrase>",
		Description: "Report what a spoken phrase would trigger, and why not",
		Action: (args: string) => {
			if (!args.trim()) {
				reply("usage: /echs match <phrase to test>");
				return;
			}
			reply(`"${args.trim()}" → ${describeMatch(args)}`);
		},
	},
	{
		// Jumps straight to a trust level without playing to it. Back-solves the
		// interaction count that produces the value, since counts are what's stored.
		Tag: "settrust",
		group: "Testing",
		args: "[name|number] <0-100>",
		Description: "Jump trust to a value without playing to it",
		Action: (args: string) => {
			const usage = "usage: /echs settrust [name or member number] <0-100>";
			// One argument means the value, with the target inferred — the common case
			// when there's only one other person around. Two means target then value.
			const { name: token, tail } = splitNameAndTail(args, 1, isNumber);
			const value = tail.length ? Number(tail[0]) : NaN;
			if (!Number.isFinite(value)) {
				reply(usage);
				return;
			}
			const target = targetOrAsk(token, usage);
			if (!target) return;
			const entry = setTrustValue(target.id, target.name, value);
			reply(
				`trust with ${trustEntryLabel(entry)} → ${trustWith(target.id).toFixed(1)} ` +
					`(${entry.interactions.toFixed(1)} interactions)`,
			);
		},
	},
	{
		// BC relationships need an actual owner or lover to test against, which is not
		// something you can arrange on demand. This pretends, per member number, so the
		// floors and the category rules can be exercised with one alt.
		Tag: "relate",
		group: "Testing",
		args: "[name|number] <none|friend|lover|owner|clear>",
		Description: "Pretend a BC relationship with someone, to test the trust floors",
		Action: (args: string) => {
			const usage = "usage: /echs relate [name or member number] <none|friend|lover|owner|clear>";
			const parts = args.trim().split(/\s+/).filter(Boolean);
			if (!parts.length) {
				const all = listRelationshipOverrides();
				reply(all.length ? "test overrides:" : "no relationship overrides set");
				all.forEach((o) => reply(`  ${nameOrNumber(roomCharacter(o.memberId), o.memberId)} → ${o.kind}`));
				reply(usage);
				return;
			}
			const KINDS = ["none", "friend", "lover", "owner", "clear"];
			const split = splitNameAndTail(args, 1, (w) => KINDS.includes(w.toLowerCase()));
			const token = split.name;
			const kind = (split.tail[0] ?? parts[parts.length - 1]).toLowerCase();
			if (!["none", "friend", "lover", "owner", "clear"].includes(kind)) {
				reply(usage);
				return;
			}
			const target = targetOrAsk(token, usage);
			if (!target) return;
			// "clear" drops the pretence so BC's real answer shows through again; "none"
			// actively pretends there is no relationship, which is different and is how you
			// test that a real owner can be masked.
			setRelationshipOverride(target.id, kind === "clear" ? null : (kind as RelationKind));
			reply(`${target.name}: ${describeRelationship(target.id)}`);
			reply(
				`  access — session ${accessFor(target.id, "session").toFixed(1)}, ` +
					`arousal ${accessFor(target.id, "arousal").toFixed(1)}, ` +
					`deceptive ${accessFor(target.id, "deceptive").toFixed(1)}, ` +
					`persistent ${accessFor(target.id, "persistent").toFixed(1)}`,
			);
		},
	},
	{
		Tag: "decay",
		group: "Testing",
		args: "[never|veryslow|slow|typical|fast|veryfast]",
		Description: "Read or set how fast trust fades without contact",
		Action: (args: string) => {
			const token = firstWord(args).toLowerCase();
			if (!token) {
				reply(`trust decay: ${getDecayRate()} — ${DECAY_RATES.map((r) => r.key).join(", ")}`);
				return;
			}
			if (!DECAY_RATES.some((r) => r.key === token)) {
				reply(`usage: /echs decay <${DECAY_RATES.map((r) => r.key).join("|")}>`);
				return;
			}
			const refusal = settingsLockRefusal();
			if (refusal) {
				reply(refusal);
				return;
			}
			setDecayRate(token as DecayRate);
			reply(`trust decay set to ${token}`);
		},
	},
	{
		Tag: "setexp",
		group: "Testing",
		args: "<0-100>",
		Description: "Jump subject experience to a value",
		Action: (args: string) => {
			const value = Number(firstWord(args));
			if (!isNumber(firstWord(args))) {
				reply("usage: /echs setexp <0-100>");
				return;
			}
			reply(`experience → ${setExperienceValue(value).toFixed(1)}`);
		},
	},
	{
		Tag: "export",
		group: "Data",
		Description: "Print your settings as a blob you can copy and keep",
		Action: () => {
			reply("Copy the line below. /echs import <blob> restores it.");
			reply(exportSettings());
		},
	},
	{
		Tag: "import",
		group: "Data",
		args: "<blob>",
		// The blob is base64: in small letters it is a different, broken one. Without this, typed
		// imports never worked (found by the playbot, v1.56.1).
		PreserveCase: true,
		Description: "Replace all settings with a previously exported blob",
		Action: (args: string) => {
			// The same lock as the Data tab's Import button. Without it this is the way round the
			// lock, and the button's own clipboard-failure line points straight at it.
			const refusal = importRefusal();
			if (refusal) {
				reply(refusal);
				return;
			}
			const result = importBackup(args);
			reply(result.ok ? `Imported: ${result.message}` : `Import failed: ${result.message}. Nothing was changed. Copy the whole export line, or copy it and use the Import button in the ECHS settings (a very long one doesn't fit in the chat box).`);
		},
	},
	{
		// Two-step on purpose: this throws away every stat and toggle, and a single
		// mistyped command shouldn't be able to do that.
		Tag: "reset",
		group: "Data",
		Description: "Wipe all settings and stats back to defaults (asks first)",
		Action: (args: string) => {
			if (firstWord(args).toLowerCase() !== "confirm") {
				// Told before anything happens, never blocked. The existing two-step IS the
				// accidental-use protection, so reset does not additionally refuse while under
				// — see design.md, Known Bug #4, for why refuse-and-instruct was rejected.
				if (isHypnotized()) {
					reply(
						"This erases all trust, experience and settings. You are also in a trance right now — " +
							"resetting will end it and release everything first. Run: /echs reset confirm",
					);
					reply("(If you only want out of the trance, /echs safeword does that and keeps your settings.)");
					return;
				}
				reply("This erases all trust, experience and settings. Run: /echs reset confirm");
				return;
			}
			reply(resetSettings());
		},
	},
	{
		// The dropdown on the Triggers tab does the same thing. This exists because a setting
		// you can only reach by opening a screen is a setting that cannot be scripted, and the
		// test bot drives everything else by command.
		Tag: "triggerdecay",
		group: "Data",
		args: "[rate]",
		Description: "How fast planted triggers fade without reinforcement (separate from trust decay)",
		Action: (args: string) => {
			const token = firstWord(args).toLowerCase();
			if (!token) {
				reply(`Triggers fade: ${DECAY_RATES.find((r) => r.key === getTriggerDecayRate())?.label ?? "Never"} — ${describeDecayPace()}.`);
				reply(`Options: ${DECAY_RATES.map((r) => r.key).join(", ")}.`);
				return;
			}
			const rate = DECAY_RATES.find((r) => r.key === token);
			if (!rate) {
				reply(`No such rate "${token}". Options: ${DECAY_RATES.map((r) => r.key).join(", ")}.`);
				return;
			}
			const refusal = settingsLockRefusal();
			if (refusal) {
				reply(refusal);
				return;
			}
			setTriggerDecayRate(rate.key);
			reply(`Planted triggers now fade: ${rate.label} — ${describeDecayPace(rate.key)}.`);
			reply(
				"Deeper plantings fade more slowly, and neglect compounds: the longer one goes " +
					"unused the faster it sheds. Firing it slows that; only a re-induction resets it.",
			);
		},
	},
	{
		// Per-person access (v1.17.0, DW 2026-11-26): Blocked / Normal / Toy, beside the Access tab and
		// the Stats tab. A member number works for someone not in the room.
		Tag: "access",
		group: "Data",
		args: "[<name|number> blocked|normal|toy]",
		Description: "Block someone from hypnotizing you, or give them toy access; with nothing after it, lists who has a level",
		Action: (args: string) => {
			const words = (args ?? "").trim().split(/\s+/).filter(Boolean);
			if (!words.length || (words.length === 1 && words[0].toLowerCase() === "list")) {
				for (const line of describeAccess()) reply(line);
				return;
			}
			const level = toAccessLevel((words[words.length - 1] ?? "").toLowerCase());
			const token = words.slice(0, -1).join(" ");
			if (!level || !token) {
				reply("Usage: /echs access <name or member number> blocked|normal|toy");
				return;
			}
			const listed = accessList().find((e) => e.name.toLowerCase() === token.toLowerCase());
			const target = resolveTarget(token) ?? (listed ? { id: listed.id, name: listed.name } : null);
			if (!target) {
				reply(matchesFor(token).length > 1 ? noMatch(token) : `No one here matches "${token}". Use their member number if they are not in the room.`);
				return;
			}
			reply(changeAccess(target.id, target.name, level));
		},
	},
	{
		// Keyholders (v1.14.0, job5.md): who may change your settings from their side, and how far.
		Tag: "keyholder",
		group: "Data",
		args: `[add <name|number> [${KEY_LEVEL_ARGS}] | remove <name|number> | owner <off|${KEY_LEVEL_ARGS}> | request <name> [${KEY_LEVEL_ARGS}]]`,
		Description: "Choose who may change your ECHS settings for you (minimal = only switch off; moderate = also shape your trance; full = everything)",
		Action: (args: string) => {
			const words = (args ?? "").trim().split(/\s+/).filter(Boolean);
			const sub = (words[0] ?? "").toLowerCase();
			if (!sub || sub === "list") {
				for (const line of describeKeyholders()) reply(line);
				return;
			}
			// Asking someone ELSE for their keys (v1.16.1, job6.md §3). Not one of her own settings, so
			// not held by her locks; their ECHS shows them a popup and they decide.
			if (sub === "request") {
				const typedLevel = words.length > 2 ? toKeyMode((words[words.length - 1] ?? "").toLowerCase()) : null;
				const token = words.slice(1, typedLevel ? -1 : undefined).join(" ");
				const target = token ? resolveTarget(token) : null;
				if (!target) {
					reply(token ? noMatch(token) : `Usage: /echs keyholder request <name> [${KEY_LEVEL_ARGS}]`);
					return;
				}
				if (target.id === Player?.MemberNumber) {
					reply("You can't ask yourself for your own keys.");
					return;
				}
				reply(requestKeys(target.id, typedLevel ?? "minimal"));
				return;
			}
			// The list is a setting like any other: read-only under her own locks (job5.md).
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			if (ownLocked()) {
				reply("Your settings are locked while a session is on you, and so is who holds your keys.");
				return;
			}
			// The keys lock (v1.16.3): who holds her keys is not hers to change until it is lifted.
			if (keysLocked()) {
				reply(keysLockRefusal());
				return;
			}
			// Under the keyholder lock (v1.16.2, job6.md §5) she still manages her list, but whoever
			// locked it keeps full keys until it is unlocked or runs out.
			const locker = keyLockHolder();
			const lockerNamedFull = !!locker && listKeyholders().some((k) => k.id === locker.id && k.mode === "full");
			const keepsLocker = (what: string) => reply(`${locker?.name} locked your settings, so ${what} while the lock holds. Any of your full keyholders can unlock it.`);
			if (sub === "owner") {
				const word = (words[1] ?? "").toLowerCase();
				const m = word === "off" ? "off" : toKeyMode(word);
				if (!m) {
					reply(`Usage: /echs keyholder owner <off|${KEY_LEVEL_ARGS}>`);
					return;
				}
				// The locker may hold full keys only as her owner; then her owner's keys stay full.
				if (locker && !lockerNamedFull && m !== "full") {
					keepsLocker("your BC owner's keys stay full");
					return;
				}
				setOwnerKeyMode(m === "off" ? null : m);
				for (const c of others()) announceKeysTo(c.MemberNumber);
				reply(
					m === "off"
						? "Your BC owner is not your keyholder now (unless you named them too)."
						: `Your BC owner is your keyholder: ${KEY_MODE_WORDS[m]}, while you are in a room together, even under Extreme, and they can end your Extreme lock.`,
				);
				return;
			}
			if (sub === "add" || sub === "remove") {
				// The level is the last word when it names one; no level is minimal, the least.
				const typedLevel = sub === "add" && words.length > 2 ? toKeyMode((words[words.length - 1] ?? "").toLowerCase()) : null;
				const token = words.slice(1, typedLevel ? -1 : undefined).join(" ");
				if (!token) {
					reply(`Usage: /echs keyholder ${sub} <name or member number>${sub === "add" ? ` [${KEY_LEVEL_ARGS}]` : ""}`);
					return;
				}
				if (sub === "remove") {
					const id = /^\d+$/.test(token) ? Number(token) : listKeyholders().find((k) => k.name.toLowerCase() === token.toLowerCase())?.id ?? resolveTarget(token)?.id;
					if (locker && id === locker.id) {
						keepsLocker("you can't take their keys back");
						return;
					}
					if (!id || !removeKeyholder(id)) {
						reply(`"${token}" is not one of your keyholders. /echs keyholder lists them.`);
						return;
					}
					announceKeysTo(id);
					reply(`Removed. They can no longer change your settings${getOwnerKeyMode() ? " (unless they are your BC owner, which you allow)" : ""}.`);
					return;
				}
				const target = resolveTarget(token);
				if (!target) {
					reply(matchesFor(token).length > 1 ? noMatch(token) : `No one here matches "${token}". Use their member number if they are not in the room.`);
					return;
				}
				if (target.id === Player?.MemberNumber) {
					reply("You can't be your own keyholder.");
					return;
				}
				const mode: KeyMode = typedLevel ?? "minimal";
				if (locker && target.id === locker.id && mode !== "full") {
					keepsLocker("their keys stay full");
					return;
				}
				if (!setKeyholder(target.id, target.name, mode)) {
					reply("You already have the most keyholders allowed (10). Remove one first.");
					return;
				}
				announceKeysTo(target.id);
				keysGivenTo(target.id, target.name);
				reply(`${target.name} is your keyholder: ${KEY_MODE_WORDS[mode]}, while you are in a room together, even under Extreme, and they can end your Extreme lock. Remove them any time with /echs keyholder remove ${target.name}.`);
				return;
			}
			reply(`Usage: /echs keyholder [add <name|number> [${KEY_LEVEL_ARGS}] | remove <name|number> | owner <off|${KEY_LEVEL_ARGS}> | request <name> [${KEY_LEVEL_ARGS}]]`);
		},
	},
	{
		Tag: "triggers",
		group: "Diagnostics",
		// `full` is advertised only where it works. A getter, not a fixed value, because testing
		// mode is now a runtime room check: read afresh each time the help is drawn, the hint
		// appears in the testing room and is gone outside it, so the screen never documents an
		// argument that would ignore you.
		get args() {
			return isTestingMode() ? "[number] [full]" : "[number]";
		},
		Description: "List the triggers planted in you; add a number to see what one does",
		Action: (args: string) => {
			// Two levels (v0.88.0): the list says how many, who and how strong; a number shows
			// what that one does. Whether the WORD shows is decided in voice.ts — the player's
			// "Show trigger words" setting, or `full` in the testing room. You can always see
			// that a trigger exists and, one step further, what it does; nothing happens to you
			// unseen. Only the word itself is optional.
			const words = args.trim().toLowerCase().split(/\s+/).filter(Boolean);
			const full = isTestingMode() && words.includes("full");
			const number = words.find((w) => w !== "full");
			if (number !== undefined) {
				describeTriggerDetail(Number(number), full).forEach(reply);
				return;
			}
			const lines = describeTriggerList(full);
			lines.forEach(reply);
			if (lines.length > 1 && getTriggerView() !== "hidden") {
				reply(
					"See what one does with /echs triggers <number>. Forget one with /echs forgettrigger <number> " +
						"(not while it is holding you; /echs safeword is the way out of that).",
				);
			}
		},
	},
	{
		Tag: "forgettrigger",
		group: "Data",
		args: "<number|all>",
		Description: "Forget a planted trigger by its number from /echs triggers, or all (asks first)",
		Action: (args: string) => {
			const token = args.trim().toLowerCase();
			if (!token) {
				reply("usage: /echs forgettrigger <number|all>  (see /echs triggers)");
				return;
			}
			// The one exception to "always available": the Extreme lock covers removing triggers too
			// (DW, job2.md §5.4). The safeword still ends anything holding you.
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			// Always available, never gated: the subject can always take back something
			// planted in them, the same principle as the safeword. By INDEX rather than
			// phrase, since the phrase is hidden from them — hiding it must not also take
			// away the ability to remove it.
			//
			// EXCEPT while it has hold of you. Deleting the thing that is currently gripping
			// you would be too quiet an escape — it undermines the trigger being something
			// that happens to you, and it lets a subject no-op their way out of a scene
			// rather than saying so. The safeword exists for that and is meant to be said
			// out loud, so this refuses and points at it.
			const all = listTriggers();
			// ALL: refused while a trigger or a session has hold of you, and asks first (DW,
			// 2026-09-25). It used to quietly keep the held ones and delete the rest; now you
			// clear what is holding you, then clear the list, and say so twice.
			if (token === "all" || token === "all confirm") {
				if (!all.length) {
					reply("no triggers planted");
					return;
				}
				const refusal = clearAllRefusal();
				if (refusal) {
					reply(refusal);
					return;
				}
				if (token === "all") {
					reply(
						`This forgets ${all.length === 1 ? "the 1 trigger" : `all ${all.length} triggers`} planted in you, including any you cannot see, and cannot be undone. ` +
							"Type /echs forgettrigger all confirm to do it.",
					);
					return;
				}
				reply(`forgot ${forgetAllTriggers()} trigger(s)`);
				return;
			}
			const index = Number(token);
			if (!Number.isInteger(index) || index < 1 || index > all.length) {
				reply(`no trigger ${token} — you have ${all.length}. See /echs triggers.`);
				return;
			}
			// v1.29.0: her setting decides what a try does (removal.ts): removed, a struggle, or not at all.
			const said = tryForgetTrigger(index);
			if (said) reply(said);
		},
	},
	{
		// A hypnotist's own list (planted.ts). Whoever is in the room is asked first, which takes a
		// moment, so the answer is printed once they have had time to reply.
		Tag: "planted",
		group: "Session",
		args: "[name|number]",
		Description: "List the triggers you planted in someone, or in everyone you have notes on",
		Action: (args: string) => {
			const token = wholeName(args);
			const here = new Set(others().map((c: any) => c.MemberNumber as number));
			let subjects: number[];
			if (token) {
				const id = findPlantedSubject(token) ?? resolveTarget(token)?.id ?? null;
				if (id == null) {
					reply(`No one here, and nobody in your notes, matches "${token}".`);
					return;
				}
				subjects = [id];
			} else {
				subjects = plantedSubjects();
				if (!subjects.length) {
					reply("You have no notes on any planted triggers yet. A trigger is noted when it is saved.");
					return;
				}
			}
			const nameOf = (id: number) => resolveTarget(String(id))?.name ?? `#${id}`;
			const print = () => subjects.forEach((id) => describePlanted(id, nameOf(id)).forEach(reply));
			const asking = subjects.filter((id) => here.has(id));
			subjects.filter((id) => !here.has(id)).forEach(forgetAsked);
			if (!asking.length) {
				print();
				return;
			}
			asking.forEach((id) => askPlanted(id));
			setTimeout(print, PLANTED_ASK_MS);
		},
	},
	{
		Tag: "icons",
		group: "Diagnostics",
		Description: "Why the spiral over ECHS players is or isn't showing on your screen",
		Action: () => describeIcons().forEach(reply),
	},
	{
		Tag: "storage",
		group: "Diagnostics",
		Description: "Where settings loaded from, and what each source holds",
		Action: () => describeStorage().forEach(reply),
	},
	{
		// Browser-console diagnostics, off by default so other mod developers' devtools stay
		// clear. Not a Testing command: a player may be asked to turn it on to send a report.
		Tag: "debug",
		group: "Diagnostics",
		args: "[on|off]",
		Description: "Switch the add-on's routine console lines on or off (this browser only)",
		Action: (args: string) => {
			const word = firstWord(args).toLowerCase();
			if (word && word !== "on" && word !== "off") {
				reply("usage: /echs debug [on|off] — with nothing, it switches to the other setting.");
				return;
			}
			const on = word ? word === "on" : !isDebugFlagOn();
			const saved = setDebugFlag(on);
			reply(`Console debug lines are now ${on ? "ON" : "OFF"} for this browser.${saved ? "" : " (Couldn't save that — it lasts until you reload.)"}`);
			if (on) reply("They are filed under the console's Verbose (Chrome) or Debug (Firefox) level — switch that on to see them.");
			else if (isDebugLogging()) reply("They stay on while you're in the Hypno Testing room.");
		},
	},
	{
		// YOUR OWN number, never anyone else's — the only skill value a command will print, by
		// the same rule that keeps trust and experience to a sought-out screen (§5a). What the
		// far side then honours is their setting and is deliberately invisible to you.
		Tag: "skill",
		group: "Diagnostics",
		Description: "Show your own hypnotist skill, and how it is read",
		Action: () => {
			// The Extreme lock hides the numbers (DW, 2026-11-05; declared-skill-proposal §8).
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			const v = skillValue();
			reply(`Your skill reads ${v.toFixed(1)}/100, from ${skillCount().toFixed(2)} of practice (every attempt counts, a success counts more).`);
			reply("It travels with each induction you attempt. How much of it lands is the other person's setting — you are never told.");
			reply(`Your own honour of others' skill is set to: ${SKILL_HONOUR_RUNGS.find((r) => r.key === getSkillHonour())?.label ?? "Only from people I trust"}.`);
		},
	},
	{
		Tag: "induce",
		group: "Session",
		args: "[name|number]",
		Description: "Attempt an induction on someone, the same as the remote's button",
		Action: (args: string) => {
			const target = targetOrAsk(wholeName(args), "usage: /echs induce [name or member number]");
			if (!target) return;
			startInduction(target);
		},
	},
	{
		// v1.52.0 (job9.md): reach for everyone in the room at once.
		Tag: "group",
		group: "Session",
		args: "[name <word> | add <name> | remove <name> | disband | list]",
		Description: "Try to hypnotize everyone in the room at once (each decides on their own screen; you get one summary). Then: name the group, add or remove someone under you, or dismiss it",
		Action: (args: string) => {
			const sub = firstWord(args).toLowerCase();
			const rest = wholeName((args ?? "").trim().slice(sub.length));
			if (!sub) return reply(callGroup());
			if (sub === "name") return reply(nameGroup(rest));
			if (sub === "disband" || sub === "dismiss") return reply(disbandGroup());
			if (sub === "list") {
				const list = groupMembers();
				const name = currentGroupName();
				return reply(list.length ? `Your group${name ? ` ("${name}")` : ""}: ${list.map((m) => nameOrNumber(others().find((c: any) => c.MemberNumber === m), m)).join(", ")}.` : "You have no group right now.");
			}
			if (sub === "add" || sub === "remove") {
				const target = targetOrAsk(rest, `usage: /echs group ${sub} <name or member number>`);
				if (target) reply(sub === "add" ? addToGroup(target.id) : removeFromGroup(target.id));
				return;
			}
			reply("usage: /echs group [name <word> | add <name> | remove <name> | disband | list]");
		},
	},
	{
		Tag: "retry",
		group: "Session",
		Description: "Try again on the last person you attempted",
		Action: () => {
			const last = lastInducedPerson();
			if (!last) {
				reply("You haven't attempted anyone yet this session — use /echs induce [name].");
				return;
			}
			// Resolved fresh rather than trusting the stored name: they may have left, and
			// "retrying" at someone who is gone should say so rather than sending into the void.
			const still = others().some((c: any) => c?.MemberNumber === last.id);
			if (!still) {
				reply(`${last.name} isn't in the room any more.`);
				return;
			}
			startInduction({ id: last.id, name: nameOrNumber(roomCharacter(last.id), last.id) });
		},
	},
	{
		Tag: "chance",
		group: "Diagnostics",
		args: "[name|number]",
		Description: "Show the odds if that person tries to hypnotize you, for each answer you could give",
		Action: (args: string) => {
			// The Extreme lock hides the numbers, as /echs skill above.
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			const target = targetOrAsk(wholeName(args), "usage: /echs chance [name or member number]");
			if (target) describeChances(target.id).forEach(reply);
		},
	},
	{
		Tag: "freeze",
		group: "Testing",
		Description: "Apply the Freeze effect to yourself",
		Action: () =>
			reply(
				applyEffect("Freeze")
					? "Freeze applied"
					: "Freeze failed — no Emoticon item found",
			),
	},
	{
		Tag: "unfreeze",
		group: "Testing",
		Description: "Remove the Freeze effect from yourself",
		Action: () =>
			reply(
				removeEffect("Freeze") ? "Freeze removed" : "Freeze wasn't applied",
			),
	},
	{
		// Same job as /echs kneel: exercise the arousal API with no matching, permission
		// or session in the way, so "saying it did nothing" can be pinned on the gates
		// rather than on BC's arousal system.
		Tag: "arousal",
		group: "Testing",
		args: "<none|light|high|full|orgasm|deny|allow>",
		Description: "Drive arousal directly, bypassing matching, permissions and session",
		Action: (args: string) => {
			const what = firstWord(args).toLowerCase();
			if (!arousalAvailable()) {
				reply(
					"arousal is switched off for this character — set Preferences > Arousal to " +
						"something other than Inactive",
				);
				return;
			}
			if (what === "orgasm") {
				reply(`forced orgasm: ${forceOrgasm()}`);
				return;
			}
			if (what === "deny" || what === "allow") {
				setOrgasmDenied(what === "deny");
				reply(`orgasm denial ${what === "deny" ? "applied" : "released"} (DenialMode effect)`);
				return;
			}
			if (!(what in AROUSAL_LEVELS)) {
				reply(`usage: /echs arousal ${Object.keys(AROUSAL_LEVELS).join("|")}|orgasm|deny|allow`);
				return;
			}
			setArousalLevel(what as ArousalLevel);
			reply(
				`arousal set to ${what} (${AROUSAL_LEVELS[what as ArousalLevel]}). ` +
					`Progress=${Player?.ArousalSettings?.Progress} Active=${Player?.ArousalSettings?.Active}`,
			);
		},
	},
	{
		Tag: "carry",
		group: "Diagnostics",
		args: "[drop]",
		Description: "Show what is set to outlive the trance, or drop it",
		Action: (args: string) => {
			if (firstWord(args).toLowerCase() === "drop") {
				// Refused under the Extreme lock (DW, 2026-11-05). The safeword still clears it.
				if (extremeLocked()) {
					reply(extremeRefusal());
					return;
				}
				reply(releaseCarried("dropped by command") ? "carried suggestions released" : "nothing was carried");
				return;
			}
			reply(describeCarry());
		},
	},
	{
		// Bypasses matching, permissions, trust and session, like /echs kneel. Also the
		// quickest way to confirm the draw hook is alive at all.
		Tag: "illusion",
		group: "Testing",
		args: "<on|off>",
		Description: "Freeze/release your own view of your clothes, bypassing all gates",
		Action: (args: string) => {
			// Bare form REPORTS rather than toggling. A toggle you have to run to inspect is
			// useless for checking state mid-test — you can never tell whether what you're
			// reading is what was there or what you just did.
			const word = firstWord(args).toLowerCase();
			if (word === "on") freezeAppearance();
			else if (word === "off") clearIllusion();
			reply(describeIllusion());
		},
	},
	{
		Tag: "suppress",
		group: "Testing",
		Description: "Arm a one-shot swallow of the next incoming Action message",
		Action: () => {
			suppressNextAction = true;
			reply(
				"armed: next incoming Action-type message will be logged and suppressed",
			);
		},
	},
	{
		Tag: "wardrobeblock",
		group: "Testing",
		args: "<on|off>",
		Description: "Toggle the BlockWardrobe effect on yourself",
		Action: (args: string) => {
			const on = firstWord(args).toLowerCase() !== "off";
			const ok = on
				? applyEffect("BlockWardrobe")
				: removeEffect("BlockWardrobe");
			reply(
				ok
					? `wardrobe block ${on ? "ON" : "OFF"}`
					: "wardrobe block failed — no Emoticon item found",
			);
		},
	},
	{
		Tag: "ping",
		group: "Testing",
		args: "[name|number]",
		Description: "Send a hidden-message round trip to test the channel",
		Action: (args: string) => {
			const target = targetOrAsk(wholeName(args), "usage: /echs ping [name or member number]");
			if (!target) return;
			sendHiddenMessage({ type: "ping", at: Date.now() }, target.id);
			reply(`sent ping to ${target.name} (${target.id})`);
		},
	},
	{
		Tag: "bumptrust",
		group: "Testing",
		args: "[name|number] <n>",
		Description: "Add n interactions (conversation is 1, an induction is 5)",
		Action: (args: string) => {
			const usage = "usage: /echs bumptrust [name or member number] <interactions>";
			// This split was /s+/ rather than /\s+/ — it split on the letter "s", so
			// "bumptrust Missy 5" parsed as target "Mi" and never worked with a name.
			const { name: token, tail } = splitNameAndTail(args, 1, isNumber);
			const delta = tail.length ? Number(tail[0]) : wholeName(args) ? NaN : 1;
			if (!Number.isFinite(delta)) {
				reply(usage);
				return;
			}
			const target = targetOrAsk(token, usage);
			if (!target) return;
			const entry = addInteractions(target.id, target.name, delta);
			reply(
				`trust with ${trustEntryLabel(entry)} → ${trustWith(target.id).toFixed(1)} ` +
					`(${entry.interactions.toFixed(1)} interactions)`,
			);
		},
	},
	{
		// The escape hatch that was missing. A junk entry could previously only be removed by
		// resetting everything, which also throws away every real relationship — so the cost
		// of one bad row was the whole dataset.
		//
		// Takes a raw member number as well as a name, deliberately: the row you most want to
		// delete is the one that should not exist, and such a row is often for somebody who is
		// not in the room to be named.
		Tag: "forgettrust",
		group: "Data",
		args: "<name|number>",
		Description: "Delete a stored trust entry outright (the Forget button on the Stats tab does the same)",
		Action: (args: string) => {
			const token = wholeName(args);
			if (!token) {
				reply("Usage: /echs forgettrust <name|number>. The Stats tab lists them.");
				return;
			}
			// Resolve by number first, so an entry for somebody absent is still reachable.
			const byNumber = /^\d+$/.test(token) ? Number(token) : null;
			const entry = byNumber
				? listTrustRaw().find((t) => t.memberId === byNumber)
				: listTrustRaw().find((t) => t.memberName?.toLowerCase() === token.toLowerCase());
			if (!entry) {
				reply(`No stored trust entry matches "${token}". The Stats tab lists them.`);
				return;
			}
			// The Stats tab's [x] is greyed out under her locks; this is the same thing typed.
			const refusal = settingsLockRefusal();
			if (refusal) {
				reply(refusal);
				return;
			}
			forgetTrust(entry.memberId);
			reply(`Forgot ${trustEntryLabel(entry)} — ${entry.interactions.toFixed(1)} interactions gone.`);
		},
	},
	{
		// TESTING ONLY. Depth normally comes from the induction roll, which means every check
		// of a depth gate is at the mercy of chance — you cannot ask "does Deep unlock the
		// illusion" without rolling until you get a Deep. This sets it directly.
		Tag: "depth",
		group: "Testing",
		args: "<0-100>",
		Description: "TESTING: force the current trance depth",
		Action: (args: string) => {
			if (!isTestingMode()) {
				reply("Not available — join the Hypno Testing room to use this.");
				return;
			}
			const parts = (args ?? "").trim().split(/\s+/).filter(Boolean);
			if (!parts.length || !isNumber(parts[0])) {
				reply(`Depth now: ${currentDepth()} (${tierLabel(tierOf(currentDepth()))}).`);
				reply("Usage: /echs depth <0-100>.");
				return;
			}
			setCurrentDepth(Math.max(0, Math.min(100, Number(parts[0]))));
			reply(
				`Depth forced to ${currentDepth()} — ` +
					`${tierLabel(tierOf(currentDepth()))}. This does NOT start a session; it only sets the number gates read. ` +
					`For suggestions to land you also need a live session — see /echs trance.`,
			);
		},
	},
	{
		// Under our own tag, never a top-level /bot: that name is BC's. See sendToBot.
		Tag: "bot",
		group: "Testing",
		args: "<command>",
		Description: "TESTING: send a command to the test bot (works while silenced)",
		Action: sendToBot,
	},
	{
		// TESTING ONLY, and the missing half of /echs depth.
		//
		// Depth alone was never enough: handleSpokenLine() checks isSessionActiveWith(sender)
		// BEFORE it consults any depth gate, so a forced depth with no session refused every
		// suggestion and looked exactly like a broken feature. This starts a real session at
		// a chosen depth in one step, which is what the depth scenarios actually need.
		Tag: "trance",
		group: "Testing",
		args: "[who] [depth]",
		Description: "TESTING: go straight under with someone, at a chosen depth, skipping the roll",
		Action: (args: string) => {
			if (!isTestingMode()) {
				reply("Not available — join the Hypno Testing room to use this.");
				return;
			}
			// Depths are read from the END, so a name with spaces in it stays whole. A number is a
			// depth only if it is 0-100; member numbers are far larger, so `/echs trance 12345 80`
			// still reads 12345 as who. `/echs trance 80` alone lets the usual one-other-person
			// rule pick who.
			const isDepth = (w: string) => /^\d{1,3}$/.test(w) && Number(w) <= 100;
			const { name: token, tail: depths } = splitNameAndTail(args, 2, isDepth);
			const target = targetOrAsk(token, "Usage: /echs trance [who] [depth]");
			if (!target) return;
			// A second number was the earned depth, until v1.60.0: older test lines still send one.
			const depth = depths.length ? Number(depths[0]) : 80;
			const refused = forceTrance(target.id, depth);
			if (refused) {
				reply(`Can't: ${refused}.`);
				return;
			}
			reply(
				`Under with ${target.name} (${target.id}) at depth ${depth} — ` +
					`${tierLabel(tierOf(currentDepth()))}. No roll, no trust awarded. /echs wake to come out.`,
			);
		},
	},
	{
		// TESTING ONLY, and the piece the decay scenario is blocked on.
		//
		// Trigger strength is derived from a clock, and every reading after the first one is
		// days away: even at *very fast* a Deep planting takes twelve hours to die. So the
		// scenario could watch a trigger start to fade and could not reach the compounding, the
		// firing credit, the ghost threshold or the sweep — four of its five expected results.
		// Turning the rate up further does not help, because a rate fast enough to sit through
		// is a rate too coarse to see the tier discount in.
		//
		// By NUMBER, not phrase — the same reasoning as /echs forgettrigger. The phrase is
		// hidden from the subject unless they asked to see it, and a testing command must not
		// be the way round that.
		Tag: "agetrigger",
		group: "Testing",
		args: "[days] [number]",
		Description: "TESTING: wind a planted trigger's decay clock back, so fading can be watched",
		Action: (args: string) => {
			if (!isTestingMode()) {
				reply("Not available — join the Hypno Testing room to use this.");
				return;
			}
			const parts = (args ?? "").trim().split(/\s+/).filter(Boolean);
			// BOTH ARGUMENTS OPTIONAL, DW's call: a bare `/echs agetrigger` means one day
			// across every planted trigger. The commonest thing to want mid-scenario is "move
			// it on a bit and look again", and that is the form with nothing to mistype — which
			// matters when the subject driving it may be frozen, silenced, or both.
			//
			// Safe to make the bare form DO something rather than print usage, because it is
			// exactly reversible: `/echs agetrigger -1` puts the clock back. The usage text is
			// still one wrong word away, below.
			const days = parts.length ? Number(parts[0]) : 1;
			if (!Number.isFinite(days)) {
				reply("Usage: /echs agetrigger [days] [number] — see /echs triggers for the numbering.");
				reply("Bare, it ages every planted trigger by one day. A number picks just that one.");
				reply("Relative, so `1` twice is two days. A negative number winds the clock forward again.");
				reply(`Triggers currently fade: ${describeDecayPace()}. /echs triggerdecay changes that.`);
				return;
			}
			// Validated here as well as inside ageTriggers, so a mistyped number reads as a
			// typo rather than as "no trigger NaN".
			const index = parts.length > 1 ? Number(parts[1]) : undefined;
			if (index !== undefined && !Number.isInteger(index)) {
				reply(`"${parts[1]}" is not a trigger number. /echs triggers lists them by number.`);
				return;
			}
			const result = ageTriggers(days, index);
			if (result.refusal) {
				reply(`Can't: ${result.refusal}.`);
				return;
			}
			reply(`Aged ${result.aged} trigger(s) by ${days} day(s) — strength before and after:`);
			result.lines.forEach(reply);
			// Says what it did NOT do, because both would otherwise look like bugs from the
			// outside: a firing count that survived, and a trigger reading "faded away" that is
			// still in the list until something reads the list.
			reply(
				"The firing credit is untouched — only the clock moved. One aged to nothing is " +
					"swept on the next /echs triggers, unless it is holding you.",
			);
			// Named explicitly because the bare form writes without being asked twice. Nothing
			// here is recoverable from the stored data alone — the old timestamp is gone — so
			// the way back has to be a thing you were told, not a thing you work out.
			reply(`Undo this exact move with /echs agetrigger ${-days}${index !== undefined ? ` ${index}` : ""}.`);
		},
	},
	{
		// The companion to the above, and the one to read when something will not fire: it
		// answers "what would work right now" in one screen rather than by trying things.
		Tag: "gates",
		group: "Diagnostics",
		Description: "Show every depth gate, what it needs, and whether you are deep enough now",
		Action: () => {
			// The Extreme lock hides the numbers, as /echs skill.
			if (extremeLocked()) {
				reply(extremeRefusal());
				return;
			}
			const now = currentDepth();
			reply(
				`Depth ${now} — ${tierLabel(tierOf(now))}. ` +
					`Chemicals: ${arousalCounts() ? "arousal counts" : "arousal does NOT count"}. ${describeDrugs()}`,
			);
			const features = getFeatures();
			const lastingFor = LASTING_SCOPES.find((s) => s.key === getLastingFor())?.label ?? "";
			for (const gate of DEPTH_GATES) {
				const granted = !!features[gate.key];
				const deep = depthAllows(gate.key, now);
				// Both halves reported, because "off" and "not deep enough" are different
				// problems with different fixes and look identical from outside.
				const verdict = !granted ? "OFF (permission)" : deep ? "ready" : "too shallow";
				reply(
					`  ${verdict.padEnd(16)} ${gate.label} — needs ${depthLabel(requiredDepth(gate.key))}` +
						`${isLasting(gate.key) ? `, and only for: ${lastingFor}` : ""}`,
				);
			}
		},
	},
	{
		Tag: "logtrust",
		group: "Testing",
		Description: "List stored trust and experience, with the counts behind them",
		Action: () => describeTrust().forEach(reply),
	},
];
