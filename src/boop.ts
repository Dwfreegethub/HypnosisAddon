// The boop wake-up (v1.80.0; DW 2026-12-18): someone boops her nose (BC's "Pet" activity on ItemNose, labelled
// "Boop Nose"), and she wakes and what is holding her lets go. A second way out beside the safeword, which can be
// turned off. DW's calls: her setting is Off / Ask / Wake and let go, starting at Ask; anyone she hasn't blocked can
// boop her; it is "not quite as strong as safeword" (her triggers stay planted, her trust and stats stay); she, a
// full keyholder or her BC owner can change it, and taking it away goes through ways-out.ts's warning.
// Her own boop never counts. Snapping fingers is kept for the emote compulsions.

import { log } from "./log";
import { tellPlayer } from "./notify";
import { askOpen, askPlayer } from "./ask";
import { getChoice, getFeatures } from "./storage";
import { roomName } from "./names";
import { boopRelease, somethingHoldsHer } from "./session";

/** BC's boop: the Pet activity on the nose. */
export function isBoop(activity: string, group?: string): boolean {
	return activity === "Pet" && group === "ItemNose";
}

let asking = false;

/** Someone booped her nose (voice.ts noteActivity, after the blocked check). True when it was taken as the
 * wake-up, so the boop sets nothing else off (a "when anyone pets you" compulsion would hold her again). */
export function noteBoop(member: number): boolean {
	if (member === Player?.MemberNumber || !getFeatures().hypnoEnabled) return false;
	const mode = getChoice("boopWake");
	if (mode === "off" || !somethingHoldsHer()) return false;
	const who = roomName(member);
	if (mode === "wake") {
		boopRelease(who);
		log(`boop from ${member}: woke and let go`);
		return true;
	}
	if (asking) return true;
	if (askOpen()) {
		tellPlayer(`${who} booped your nose. Answer the question on screen, then ask them to boop you again if you want to wake.`);
		return true;
	}
	const asked = askPlayer({
		title: "Boop!",
		lines: [`${who} booped your nose.`, "Wake up, and let go of whatever is holding you? Your triggers stay planted."],
		accept: "Wake up",
		decline: "Stay",
		timeoutMs: 30_000,
	});
	if (!asked) return true;
	asking = true;
	asked.then((answer) => {
		asking = false;
		if (answer !== "accept") {
			log(`boop from ${member}: she stayed (${answer})`);
			return;
		}
		if (somethingHoldsHer()) boopRelease(who);
		log(`boop from ${member}: she chose to wake`);
	});
	return true;
}
