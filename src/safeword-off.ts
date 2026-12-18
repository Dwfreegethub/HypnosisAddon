// Turning the safeword off (v1.27.0). A player's feedback (2026-11-26) asked for "an option to turn
// off safeword with a double warning"; DW chose to allow it (2026-11-28), which changes rule 2 (the
// safeword always works) for a player who chooses this. What DW decided:
//
//   - Who may turn it off: the player herself (after a double warning), her BC owner holding her full
//     keys (without asking), or a full keyholder (she must Accept, keyholder.ts).
//   - Back on: "Owner or keyholders only". She can never turn it back on herself.
//   - "Held too": while it is off she can't untick Hypnosis Enabled either (the same teardown as the
//     safeword), nor import settings or apply a setup that would switch hypnosis off.
import { displayNameOf } from "./names";
//   - The ways out that stay: /echs reset confirm (erases everything, so the safeword is back) and
//     switching ECHS off in the userscript manager. Her keyholders can still untick Hypnosis Enabled.
//
// Rule 5 still holds: a safeword that does nothing says so, and says how to get out.

import { log } from "./log";
import { tellPlayer } from "./notify";
import { askPlayer, askOpen } from "./ask";
import { getSafewordOff, setSafewordOff, listKeyholders } from "./storage";
import { leavesTooFew, waysOutLines } from "./ways-out";

export function safewordIsOff(): boolean {
	return getSafewordOff() !== null;
}

function dateText(ms: number): string {
	return new Date(ms).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

/** Who turned it off, in her words: "you", or their name. */
function byText(): string {
	const o = getSafewordOff();
	if (!o) return "";
	return o.by === Player?.MemberNumber ? "you" : o.byName || `#${o.by}`;
}

/** What she is told when the safeword, or unticking Hypnosis Enabled, is refused. */
export function safewordOffRefusal(): string {
	const o = getSafewordOff();
	if (!o) return "";
	return `Your safeword is off (${byText()} turned it off, ${dateText(o.at)}). Only your BC owner or a full keyholder can turn it back on. /echs reset confirm erases all your ECHS data and brings it back; switching ECHS off in your userscript manager also stops everything.`;
}

/** Its state in a line, for the settings screen's General tab (v1.28.1). */
export function safewordStatusLine(): string {
	const o = getSafewordOff();
	if (!o) return "On. /echs safeword ends a trance and every effect, at once.";
	return `Off since ${dateText(o.at)} (${byText()} turned it off). Only your BC owner or a full keyholder can turn it back on; /echs reset confirm also brings it back.`;
}

/** The same, short, for a hover or a button. */
export function safewordOffShort(): string {
	return "Your safeword is off. Only your BC owner or a full keyholder can turn it back on.";
}

/** The warning, for her own double warning and for a keyholder's ask. */
export function safewordOffWarning(): string[] {
	// Her other ways out (v1.80.0, ways-out.ts): said here too when this leaves one or none.
	const few = leavesTooFew({ safewordOff: true }) ? waysOutLines({ safewordOff: true }) : [];
	return [
		...few,
		"/echs safeword and the popup's Safeword button will stop working. A trance, and anything holding you, then ends only the ordinary way.",
		"You won't be able to untick Hypnosis Enabled either, or import settings.",
		"You can't turn it back on yourself. Only your BC owner (if they hold your full keys) or a full keyholder can.",
		"The only other ways out: /echs reset confirm, which erases all your ECHS trust, triggers and settings, or switching ECHS off in your userscript manager.",
	];
}

function hasSomeoneToUndoIt(): boolean {
	return listKeyholders().some((k) => k.mode === "full");
}

/** Her own switch: two warnings, then off. Resolves with what to tell her. */
export async function turnOwnSafewordOff(): Promise<string> {
	if (safewordIsOff()) return safewordOffShort();
	if (askOpen()) return "Answer the question on screen first.";
	const first = askPlayer({ title: "Turn your safeword off?", lines: safewordOffWarning(), accept: "I understand", decline: "Keep my safeword", timeoutMs: 60_000 });
	if (!first) return "Could not show the warning, so nothing changed.";
	if ((await first) !== "accept") return "Your safeword is still on.";
	const second = askPlayer({
		title: "Are you sure?",
		lines: [
			"Last chance. Once it is off, only your BC owner or a full keyholder can turn your safeword back on.",
			hasSomeoneToUndoIt()
				? "Make sure one of them is someone you trust to do it when you ask."
				: "Nobody holds your full keys right now, so only /echs reset confirm (which erases everything) would bring it back.",
		],
		accept: "Turn my safeword off",
		decline: "Keep it",
		timeoutMs: 60_000,
	});
	if (!second) return "Could not show the second warning, so nothing changed.";
	if ((await second) !== "accept") return "Your safeword is still on.";
	setSafewordOff(Player?.MemberNumber ?? 0, displayNameOf(Player) || "you");
	log("safeword turned off by the player");
	return "Your safeword is off. Only your BC owner or a full keyholder can turn it back on.";
}

/** /echs safewordoff and the popup's button. */
export function offerSafewordOff(): void {
	void turnOwnSafewordOff().then(tellPlayer);
}
