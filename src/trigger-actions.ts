// The kinds of action a trigger can hold (v1.54.0, the action table).
//
// A trigger stores what it does as short ids: "say:2:I obey", "pet:cat:only", "see:naked",
// "touch:breasts", "act:Caress:thighs", or a suggestion's own id ("kneel"). Before this file, five
// functions in voice.ts (fireTrigger, applyActionById, undoActionById, undoHold, describeAction) each
// took an id apart with their own chain of prefix checks, and every new kind had to be added to all
// of them by hand. Each kind now says here, once, which ids it reads, how it reads in words, how it is
// put back after a reload or a carry, and how it lets go. An id no kind reads is a suggestion's, which
// voice.ts hands over (registerSuggestionActions): this file must not import voice.ts.
//
// Firing stays in voice.ts for now (it needs the trance, the pacing and the hypnotist); PR 2 moves
// fireTrigger onto this table too.
//
// Import rule: this module imports triggers.ts, so triggers.ts gets describeAction by registration
// (registerActionDescriber) rather than importing it. That also ends the old triggers.ts <-> voice.ts
// import cycle.

import { listTriggers } from "./storage";
import { DROP_ACTION, REACT_PREFIX, parseSayAction, describeConditionFor, registerActionDescriber, type TriggerCondition } from "./triggers";
import { parsePhantomId, describePhantom } from "./phantom";
import { parsePetId, describePet, applyPet, releasePet } from "./pet-speech";
import { parseMustSayAction, describeMustSay } from "./must-say";
import { REAL_ACTION, makeReal, unmakeReal, bindingsShown } from "./feel-real";
import { parseSeeId, describeSee, SEE_PREFIX } from "./see";
import { showSee, clearIllusion } from "./illusion";
import { parseActId, BARE_ACTS, activityWord } from "./voice-activities";
import { BODY_PARTS, setBodyPartBlocked, setAllSelfTouchBlocked } from "./selftouch";
import { registerCarryHandlers } from "./carry";
import { getFeatures } from "./storage";

/** One kind of trigger action. */
export interface ActionKind {
	/** For the log and the tests. */
	name: string;
	/** Is this id one of ours? The kinds are tried in table order; the first that says yes has it. */
	match: (id: string) => boolean;
	/** The id in words, for the trigger list and the hypnotist ("you say "I obey" 2 times"). */
	describe: (id: string) => string;
	/** Put a held one back (a carried suggestion after waking, a reload). Absent: nothing to put back. */
	reapply?: (id: string) => void;
	/** Let a held one go. Absent: it held nothing (a one-off, like saying the words). */
	undo?: (id: string) => void;
}

/** Self-touch "touch:<part>" or "touch:all": the body-part ids carry their parameter in the id,
 * since the pattern library can't hold a per-part entry for all 26 of them. */
function setTouch(id: string, on: boolean): void {
	const word = id.slice("touch:".length);
	if (word === "all") setAllSelfTouchBlocked(on);
	else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], on);
}

/** In this order. The ids do not overlap, but this keeps describeAction's old order exactly. */
export const ACTION_KINDS: ActionKind[] = [
	{
		name: "touch",
		match: (id) => id.startsWith("touch:"),
		describe: (id) => {
			const word = id.slice("touch:".length);
			return word === "all" ? "you cannot touch yourself" : `you cannot touch your ${word}`;
		},
		reapply: (id) => setTouch(id, true),
		undo: (id) => setTouch(id, false),
	},
	{
		name: "drop",
		match: (id) => id === DROP_ACTION,
		describe: () => "you drop straight into trance",
	},
	{
		// The reactions a word switches on (v1.16.13). Letting go of them is undoHold's (voice.ts):
		// it ends the reaction trigger itself, which needs the trigger timers that live there.
		name: "react",
		match: (id) => id.startsWith(REACT_PREFIX),
		describe: (id) => {
			const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
			if (!r) return "a reaction that is gone";
			const what = describeConditionFor({ ...(r as TriggerCondition), gate: undefined }, r.installedBy, "you");
			return `while it holds you, ${what}: ${r.actions.map(describeAction).join("; ")}`;
		},
	},
	{
		name: "say",
		match: (id) => parseSayAction(id) !== null,
		describe: (id) => {
			const say = parseSayAction(id)!;
			return `you say "${say.text}"${say.times > 1 ? ` ${say.times} times` : ""}`;
		},
	},
	{
		name: "phantom",
		match: (id) => parsePhantomId(id) !== null,
		describe: (id) => describePhantom(parsePhantomId(id)!),
	},
	{
		name: "pet",
		match: (id) => parsePetId(id) !== null,
		describe: (id) => describePet(parsePetId(id)!),
		reapply: (id) => {
			const pet = parsePetId(id)!;
			if (getFeatures().speechRestriction) applyPet(pet.animal, pet.level);
		},
		undo: () => releasePet(),
	},
	{
		name: "must-say",
		match: (id) => parseMustSayAction(id) !== null,
		describe: (id) => describeMustSay(parseMustSayAction(id)!),
	},
	{
		name: "real",
		match: (id) => id === REAL_ACTION,
		describe: () => "the bindings feel real",
		reapply: () => {
			// Put back as carried: permission only. Its depth was asked when it was said.
			const f = getFeatures();
			if (bindingsShown()) makeReal((k) => (f[k] ? null : "not enabled"));
		},
		undo: () => unmakeReal(),
	},
	{
		// Any "see:" id lets go of the illusion, even one this version cannot read.
		name: "see",
		match: (id) => id.startsWith(SEE_PREFIX),
		describe: (id) => {
			const seen = parseSeeId(id);
			return seen ? describeSee(seen) : id;
		},
		reapply: (id) => {
			const see = parseSeeId(id);
			if (see && getFeatures().illusionControl) showSee(see);
		},
		undo: () => clearIllusion(),
	},
	{
		name: "act",
		match: (id) => id.startsWith("act:"),
		describe: (id) => {
			const { base, times } = parseActId(id);
			const suffix = times > 1 ? ` ${times} times` : "";
			if (base === "act:vague") return `you touch yourself somewhere${suffix}`;
			if (base === "act:genital") return `you touch yourself between your legs${suffix}`;
			if (base === "act:sip") return `you take a sip of your drink${suffix}`;
			if (base.startsWith("act:bare:")) {
				const key = base.slice("act:bare:".length);
				return `${BARE_ACTS.find((a) => a.key === key)?.say ?? `you ${key}`}${suffix}`;
			}
			const [, activity, word] = base.split(":");
			return `you ${activityWord(activity)} your ${word ?? "body"}${suffix}`;
		},
	},
];

/** The suggestion table's part, handed over by voice.ts (which owns SUGGESTIONS). */
export interface SuggestionActions {
	describe: (id: string) => string | undefined;
	reapply: (id: string) => void;
	undo: (id: string) => void;
}
let suggestions: SuggestionActions | null = null;
export function registerSuggestionActions(actions: SuggestionActions): void {
	suggestions = actions;
}

/** The kind that reads this id, or null for a suggestion's id (or one nothing knows). */
export function kindOf(id: string): ActionKind | null {
	return ACTION_KINDS.find((k) => k.match(id)) ?? null;
}

/** A stored action id in words, for the detail view. A suggestion reads as its first help
 * example ("you cannot move"), which is by construction a phrase that means it. */
export function describeAction(id: string): string {
	const kind = kindOf(id);
	if (kind) return kind.describe(id);
	return suggestions?.describe(id) ?? id;
}

/** Put one held action back: carry's re-apply after waking, and a reload. */
export function reapplyAction(id: string): void {
	const kind = kindOf(id);
	if (kind) kind.reapply?.(id);
	else suggestions?.reapply(id);
}

/** Let one held action go: carry's undo, and a trigger letting go. */
export function undoAction(id: string): void {
	const kind = kindOf(id);
	if (kind) kind.undo?.(id);
	else suggestions?.undo(id);
}

// Registered at module load, so neither carry.ts nor triggers.ts imports this file (or voice.ts).
registerCarryHandlers(reapplyAction, undoAction);
registerActionDescriber(describeAction);
