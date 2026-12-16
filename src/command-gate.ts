// What every spoken command has to pass before it lands, in the one order (v1.65.1). Each handler in
// voice-activities.ts and voice-illusions.ts had these checks written out; a new one calls saidToHer, then
// mayLand. Each false has already been dealt with: the hypnotist told why (rule 5), or the line recorded.
//
// The suggestion table's own path (landCommand in voice.ts) has releases, carrying and several permissions
// to a line besides, and keeps its own.

import { log } from "./log";
import { canCommand, type CommandKind } from "./others";
import { getFeatures, type FeatureToggles } from "./storage";
import { depthRefusal } from "./depth";
import { lastingRefusal } from "./lasting";
import { recordAction } from "./trigger-record";
import { tellHypnotist } from "./trigger-notes";
import { tellPlayer } from "./notify";
import { isHardLimited, HARD_LIMIT_WORDS } from "./hard-limits";
import { mentionsAnyName, playerOwnNames } from "./voice-common";

export interface Gate {
	/** How the hypnotist's note starts: "[command] …". */
	tag: "command" | "suggestion";
	permission: keyof FeatureToggles;
	/** The permission as the hypnotist is told it. */
	called: string;
	/** What is refused, in "Refused — an illusion needs …". Absent: the reason alone. */
	what?: string;
}

/** From someone who may command her now, and said to her by name? Both are only logged: telling would
 * answer people who have no session with her. `what` is for the log: "an illusion". */
export function saidToHer(sender: number, kind: CommandKind, content: string, what: string): boolean {
	if (!canCommand(sender, kind)) {
		log(`heard ${what} from ${sender} but no active session with them`);
		return false;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard ${what} from ${sender} but they didn't say your name — ignoring`);
		return false;
	}
	return true;
}

/** Her tick box, and ECHS on at all. */
export function granted(sender: number, gate: Gate): boolean {
	const f = getFeatures();
	if (f.hypnoEnabled && f[gate.permission]) return true;
	tellHypnotist(sender, `[${gate.tag}] Refused — they have not enabled "${gate.called}".`);
	return false;
}

export function deepEnough(sender: number, gate: Gate): boolean {
	const refusal = depthRefusal(gate.permission);
	if (!refusal) return true;
	tellHypnotist(sender, `[${gate.tag}] Refused — ${gate.what ? `${gate.what} ` : ""}${refusal}.`);
	return false;
}

/** May this land now? `id` is its action id. Her tick box; then, while a trigger is being built, it is
 * recorded and not done (so recording needs the permission, as firing does); her hard limits; whether
 * this person may use lasting effects, for one that lasts (`lasting`: "they don't let you …"); depth. */
export function mayLand(sender: number, gate: Gate & { id: string; lasting?: string }): boolean {
	if (!granted(sender, gate)) return false;
	const recorded = recordAction(gate.id);
	if (recorded) {
		tellPlayer(recorded);
		return false;
	}
	if (isHardLimited(gate.id)) {
		tellHypnotist(sender, `[${gate.tag}] ${HARD_LIMIT_WORDS}`);
		return false;
	}
	const notTheirs = gate.lasting ? lastingRefusal(gate.permission, sender) : null;
	if (notTheirs) {
		tellHypnotist(sender, `[${gate.tag}] Refused — ${gate.lasting}: ${notTheirs}.`);
		return false;
	}
	return deepEnough(sender, gate);
}
