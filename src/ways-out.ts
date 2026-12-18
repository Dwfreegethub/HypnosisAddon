// Her ways out (v1.80.0; DW 2026-12-18). "Because there is an option to disable safeword, I think we should add
// an additional wake up option ... boop the nose." And: if a change leaves her with only one way out, or none,
// she confirms it first ("Maybe even pop it up if any 2 are disabled").
//
// The three: her safeword (safeword-off.ts can turn it off), the boop wake-up (boop.ts; Off / Ask / Wake and let
// go), and fired triggers ending on their own ("Minutes a fired trigger lasts" not 0, which is "until released").
// A change that takes one away and leaves one or none asks her first. Her own change waits for her "I understand";
// a full keyholder's needs her Accept, with the same words; her BC owner's goes through, and she is told.

import { askOpen, askPlayer } from "./ask";
import { getChoice, getSafewordOff, getTriggerDuration } from "./storage";

export type WayOut = "safeword" | "boop" | "triggerEnd";
/** A change to look at before it is made. */
export type WaysChange = { safewordOff?: boolean; boop?: string; duration?: number };

const WORDS: Record<WayOut, string> = {
	safeword: "your safeword",
	boop: "a boop on the nose",
	triggerEnd: "fired triggers ending on their own",
};

/** The ways out she has now, or would have after `change`. */
export function waysOut(change: WaysChange = {}): WayOut[] {
	const out: WayOut[] = [];
	if (!(change.safewordOff ?? getSafewordOff() !== null)) out.push("safeword");
	if ((change.boop ?? getChoice("boopWake")) !== "off") out.push("boop");
	if ((change.duration ?? getTriggerDuration()) !== 0) out.push("triggerEnd");
	return out;
}

/** Does this change take a way out away and leave one or none? */
export function leavesTooFew(change: WaysChange): boolean {
	const after = waysOut(change);
	return after.length <= 1 && after.length < waysOut().length;
}

/** What she reads before she agrees. */
export function waysOutLines(change: WaysChange): string[] {
	const after = waysOut(change);
	const gone = (["safeword", "boop", "triggerEnd"] as WayOut[]).filter((w) => !after.includes(w)).map((w) => WORDS[w]);
	return [
		`This leaves you without ${gone.join(" or ")}.`,
		after.length
			? `Your only way out of a trance, or of what holds you, would be ${WORDS[after[0]]}.`
			: "Nothing would get you out but the hypnotist, your keyholders, /echs reset confirm (which erases everything), or switching ECHS off in your userscript manager.",
	];
}

/** Ask her first when the change leaves too few. Resolves true when it may go ahead. */
export async function confirmWaysOut(change: WaysChange): Promise<boolean> {
	if (!leavesTooFew(change)) return true;
	if (askOpen()) return false;
	const asked = askPlayer({ title: "Fewer ways out", lines: waysOutLines(change), accept: "I understand", decline: "Cancel", timeoutMs: 60_000 });
	if (!asked) return false;
	return (await asked) === "accept";
}
