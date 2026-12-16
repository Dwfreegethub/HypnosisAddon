// Spoken illusions: "you see yourself naked", "your wrists are bound in rope", "the ropes feel real", their
// releases, and the item from the hypnotist's bondage picker. What they mean is see.ts's and feel-real.ts's,
// what she sees illusion.ts's. Split out of voice-activities.ts (v1.65.1); imports nothing from voice.ts.

import { log } from "./log";
import { displayNameOf } from "./names";
import { getFeatures, type FeatureToggles } from "./storage";
import { canCommand } from "./others";
import { depthRefusal } from "./depth";
import { saidToHer, mayLand } from "./command-gate";
import { tellPlayer } from "./notify";
import { showSee, clearSee, clearGhosts, currentSee, alreadyWorn } from "./illusion";
import { matchSeeRelease, matchGone, matchSeeIllusion, seeActionId, parseSeeId, seeLine, describeSee, type SeeIllusion } from "./see";
import { matchFeelReal, namesRealBinding, makeReal, unmakeReal, isReal, bindingsShown, realReport, realTook, REAL_ACTION } from "./feel-real";
import { isCarrierOf, dropCarried, swapCarried, noteApplied, noteReleased, appliedSuggestions, carriedIds } from "./carry";
import { isRecording, recordAction } from "./trigger-record";
import { tellHypnotist } from "./trigger-notes";
import { noteLanded, normalize, mentionsAnyName, playerOwnNames } from "./voice-common";

/** What the hypnotist is told once a bondage illusion lands (DW: "remind the tist that the illusion
 * does not restrict movement"). */
export function bindReminder(name: string): string {
	return `[suggestion] Only they see it, and it doesn't hold them: they can still move and use their hands, and the room sees them free. To make it hold, say "${name}, the ropes feel real".`;
}

/** Her permissions and depth, for "the ropes feel real" said aloud: null, or why not. */
function realAllowedNow(key: keyof FeatureToggles): string | null {
	if (!getFeatures()[key]) return "not enabled";
	return depthRefusal(key);
}

/** "Missy, the ropes feel real" / "…are not real" (v1.22.0, feel-real.ts). Returns true when the
 * line was one. A bare "it feels real" is only taken while she sees bindings, or while planting. */
export function handleFeelReal(sender: number, content: string): boolean {
	const kind = matchFeelReal(content);
	if (!kind) return false;
	if (!namesRealBinding(content) && !bindingsShown() && !isRecording() && !isReal()) return false;
	if (!saidToHer(sender, "feel-real", content, '"feel real"')) return true;
	if (!getFeatures().hypnoEnabled) return true;
	if (kind === "unreal") {
		if (unmakeReal()) {
			tellPlayer("The bindings are only a picture again. Nothing holds you.");
			noteReleased(REAL_ACTION);
			dropCarried(REAL_ACTION);
			noteLanded(sender);
		} else tellHypnotist(sender, "[suggestion] Nothing to let go: the bindings weren't holding them.");
		return true;
	}
	const recorded = recordAction(REAL_ACTION);
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	if (!bindingsShown()) {
		tellHypnotist(sender, '[suggestion] Nothing to make real: they don\'t see any bindings right now. Show them first ("you see yourself tied up").');
		return true;
	}
	const r = makeReal(realAllowedNow);
	tellHypnotist(sender, realReport(r));
	if (realTook(r)) {
		tellPlayer("The bindings stop being a picture. They hold you.");
		noteApplied(REAL_ACTION);
		noteLanded(sender);
	}
	return true;
}

/** Which kind a see: action id is: a strip, a bind, or "the ropes feel real" (with the binds). */
function seeKindOf(id: string): "strip" | "bind" | null {
	if (id === REAL_ACTION) return "bind";
	return parseSeeId(id)?.kind ?? null;
}

/** After an illusion changes: what was said for that kind is now the one id that draws it all, so
 * "all of this stays with you" keeps one entry per kind, not every step that built it (v1.22.1). */
function trackSee(kind: "strip" | "bind"): void {
	for (const a of appliedSuggestions()) if (a !== REAL_ACTION && seeKindOf(a) === kind) noteReleased(a);
	const cur = currentSee(kind);
	if (cur) noteApplied(seeActionId(cur));
}

/** "Missy, the ropes are gone" / "you see yourself dressed" (v1.22.1): ends that kind only, the
 * other keeps running. Not taken when that kind isn't showing, so "you see you are dressed" still
 * reaches the frozen-outfit illusion's release in the table. */
export function handleSeeRelease(sender: number, content: string): boolean {
	const bound = currentSee("bind");
	const shown = bound?.kind === "bind" ? bound.ghosts : [];
	const gone = matchGone(content, shown);
	const kind = gone.length ? "bind" : matchSeeRelease(content);
	if (!kind || !currentSee(kind)) return false;
	const carriedKind = carriedIds().some((c) => seeKindOf(c) === kind);
	if (!canCommand(sender, "illusion") && !(isCarrierOf(sender) && carriedKind)) {
		log(`heard an illusion release from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) return true;
	if (gone.length && gone.length < shown.length) {
		// One item of several. What is left is what was said, and what stays with her if that did.
		clearGhosts(gone);
		trackSee("bind");
		const left = seeActionId(currentSee("bind")!);
		for (const c of carriedIds()) if (c !== REAL_ACTION && seeKindOf(c) === "bind") swapCarried(c, left);
		tellPlayer(`You look again: ${describeSee({ kind: "bind", ghosts: gone }).replace(/^you see /, "")}? There is nothing there.`);
		noteLanded(sender);
		return true;
	}
	clearSee(kind);
	for (const a of [...appliedSuggestions(), ...carriedIds()]) {
		if (seeKindOf(a) !== kind) continue;
		noteReleased(a);
		dropCarried(a);
	}
	tellPlayer(kind === "bind" ? "You look again, and there is nothing on you holding you at all." : "You look down, and your clothes are there after all.");
	noteLanded(sender);
	return true;
}

/** "Missy, you see yourself naked", "your wrists are bound in rope" (v1.21.0, see.ts): her own view
 * changes, nobody else's. Under "Illusions", at its depth, from someone she lets use lasting effects. */
export function handleSeeIllusion(sender: number, content: string): boolean {
	const see: SeeIllusion | null = matchSeeIllusion(content);
	if (!see) return false;
	if (!saidToHer(sender, "illusion", content, "an illusion")) return true;
	// Only described ("your wrists are bound tight"), and she really is: nothing to imagine, nothing to say.
	if (!/\bsee\b/.test(content.toLowerCase()) && !isRecording() && alreadyWorn(see)) {
		log("a line about what she really wears, not an illusion: left alone");
		return false;
	}
	landSee(sender, see);
	return true;
}

/** An illusion from the hypnotist's bondage picker (v1.23.0, popup-items.ts): the exact item and
 * options, sent privately when the line they typed went out. The same checks as a spoken one. One
 * item, an Item slot, an asset her own client knows. */
export function handlePickedItem(sender: number, message: any): void {
	const see = typeof message?.id === "string" ? parseSeeId(message.id) : null;
	if (!see || see.kind !== "bind" || see.ghosts.length !== 1) {
		log(`see-item from ${sender}: not one item`);
		return;
	}
	const g = see.ghosts[0];
	const asset = typeof AssetGet === "function" ? AssetGet(Player?.AssetFamily ?? "Female3DCG", g.group, g.asset) : null;
	if (!asset || asset?.Group?.Category !== "Item") {
		tellHypnotist(sender, `[suggestion] Their client doesn't know that item (${g.group}/${g.asset}).`);
		return;
	}
	if (!canCommand(sender, "picked-item")) {
		log(`see-item from ${sender} but no active session with them`);
		return;
	}
	// Ahead of a compulsion line (v1.35.0): kept for that line, not shown now.
	if (message?.compulsion === true) {
		heldPick = { sender, see, at: Date.now() };
		log(`see-item from ${sender} held for the compulsion line that follows`);
		return;
	}
	landSee(sender, see);
}

/** A picked item sent ahead of the compulsion line it finishes (v1.35.0), until that line is read. */
let heldPick: { sender: number; see: SeeIllusion; at: number } | null = null;
/** How long a held pick waits for its line. The two are sent back to back. */
export const HELD_PICK_MS = 30_000;
/** The words the picker types: "you see a Leather Armbinder on you" (popup-items.ts pickLine). */
const PICK_LINE = /\byou see (?:an? )?.+ on you\b/;

/** The rest of a compulsion line just read: if it carries the picker's words and this sender's item
 * is held, record that item into the open compulsion, with the checks an illusion always has.
 * Returns whether it was used. */
export function recordHeldPick(sender: number, rest: string, now: number = Date.now()): boolean {
	const held = heldPick;
	if (!held || held.sender !== sender) return false;
	if (now - held.at > HELD_PICK_MS) {
		heldPick = null;
		return false;
	}
	if (!PICK_LINE.test(normalize(rest))) return false;
	heldPick = null;
	landSee(sender, held.see);
	return true;
}

/** Lands an illusion: permission, recording, depth, then drawn, with what the hypnotist is told. */
function landSee(sender: number, see: SeeIllusion): void {
	const allowed = mayLand(sender, {
		tag: "suggestion",
		permission: "illusionControl",
		called: "Illusions",
		id: seeActionId(see),
		lasting: "they don't let you give them illusions",
		what: "an illusion",
	});
	if (!allowed) return;
	if (alreadyWorn(see)) {
		tellHypnotist(sender, "[suggestion] They really are wearing something there, and that is what they see.");
		return;
	}
	const result = showSee(see);
	if (!result) {
		tellHypnotist(sender, "[suggestion] It didn't take: their client couldn't draw it.");
		return;
	}
	tellPlayer(seeLine(see));
	trackSee(see.kind);
	if (result === "replaced") {
		noteReleased("illusion-block");
		dropCarried("illusion-block");
	}
	noteLanded(sender);
	if (result === "replaced") tellHypnotist(sender, "[suggestion] It replaces the frozen-outfit illusion they had.");
	if (see.kind === "bind") {
		// Already real (v1.22.0): what was just added holds too. Otherwise the reminder that it doesn't.
		if (isReal()) tellHypnotist(sender, realReport(makeReal(realAllowedNow)));
		else tellHypnotist(sender, bindReminder(displayNameOf(Player) || "Missy"));
	}
}
