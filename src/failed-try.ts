// A failed attempt (v1.101.0, DW job18 item 13): told to do what she can't, she tries, and the room sees it.
//
// DW: a different try for each order; frustration that builds when the order is said again; nothing counts from a
// try that failed (no arousal, no compulsion), because nothing happened. And a gagged kiss IS a kiss: with a gag in
// the way "kiss" becomes BC's own GaggedKiss, a real activity (voice-activities.ts), so it never gets here.
//
// Only a real obstacle plays one: something she wears, or a pose she is locked in. What she has not allowed, and what
// the one it is aimed at has not allowed, stays a private note to the hypnotist, as before.

import { fillTokens, tellPlayer, tellRoom } from "./notify";
import { onTotalStop, onWake } from "./teardown";
import { log, warn } from "./log";
import { undressBlockedReason } from "./undress";

export type Obstacle = "arms" | "mouth" | "legs" | "head" | "covered";
export type TryKind = "stand" | "pose" | "arms" | "self" | "covered" | "gag" | "gagself" | "reach" | "legs" | "nod" | "undress" | "frozen";
/** What the lines fill in: "kiss", "Rei", "breasts". */
export type TryWords = { verb?: string; who?: string; part?: string };

/** At most one attempt this often, whatever she is told. */
const GAP_MS = 10_000;
/** The same order said again within this: she tries harder. */
const AGAIN_MS = 3 * 60_000;
const FACE_SECONDS = 8;

/** What the room sees: the first try, a harder one, a desperate one. */
const ROOM: Record<TryKind, [string[], string[], string[]]> = {
	stand: [
		["{name} tries to stand, wobbles, and sinks back down.", "{name} starts to rise and is stopped short, swaying."],
		["{name} tries again to stand, legs shaking against what holds them.", "{name} pushes up harder this time and drops straight back."],
		["{name} throws {themselves} into standing, over and over, and never gets there."],
	],
	pose: [
		["{name} shifts, trying to obey, but {their} body will not go there.", "{name} bends as far as {their} bonds let {them}, and no further."],
		["{name} strains to get into place, pulling hard at what holds {them}.", "{name} tries it from the other side. It goes no better."],
		["{name} twists and pulls, desperate to obey, and can't."],
	],
	arms: [
		["{name}'s shoulders strain, but {their} arms stay where they are.", "{name}'s arms twitch, wanting to move, and don't."],
		["{name} pulls harder, {their} arms trembling with the effort.", "{name} rolls {their} shoulders and tugs again. Nothing gives."],
		["{name} wrenches at {their} arms again and again, and they will not come."],
	],
	self: [
		["{name}'s fingers twitch toward {their} {part} and stop short.", "{name} tries to reach {their} {part}, and {their} hands don't get there."],
		["{name} squirms, trying to bring {their} {part} closer to {their} hands.", "{name} pulls hard, fingers stretching for {their} {part}."],
		["{name} writhes, fingers grasping at nothing, {their} {part} just out of reach."],
	],
	covered: [
		["{name}'s hands go to {their} {part} and find something in the way.", "{name} tries to touch {their} {part}, and only gets as far as what covers it."],
		["{name}'s fingers work around the edges, looking for a way in.", "{name} presses harder, as if that would help."],
		["{name} paws at what covers {their} {part}, more and more frantic, and gets nowhere."],
	],
	gag: [
		["{name} leans in to {verb} {who}, but only the gag gets there.", "{name} tries to {verb} {who}, and {their} mouth is no use to {them}."],
		["{name} tries again, working {their} jaw around the gag.", "{name} pushes closer to {who}, muffled and no nearer to it."],
		["{name} drools and fights the gag, desperate to {verb} {who}, and can't."],
	],
	gagself: [
		["{name} tries to {verb}, and {their} mouth is no use to {them}."],
		["{name} works {their} jaw, trying again to {verb}."],
		["{name} fights what fills {their} mouth, trying and trying to {verb}."],
	],
	reach: [
		["{name} leans toward {who}, arms pulling uselessly.", "{name} tries to {verb} {who}, but {their} hands won't come along."],
		["{name} strains toward {who}, pulling hard at what holds {their} arms.", "{name} tries to {verb} {who} again, shoulders working. Nothing comes free."],
		["{name} throws {their} whole weight toward {who}, and {their} arms stay exactly where they are."],
	],
	legs: [
		["{name} tries to get to {who}, and {their} legs won't carry {them}."],
		["{name} tries again, legs kicking against what holds them."],
		["{name} struggles toward {who} with all {their} strength, and gets nowhere."],
	],
	nod: [
		["{name} tries to nod. {their_} head doesn't move."],
		["{name}'s neck strains against what holds it."],
		["{name} fights to move {their} head at all, and can't."],
	],
	undress: [
		["{name} fumbles at {their} clothes and gets nowhere.", "{name} starts to undo something and cannot make {their} hands finish."],
		["{name} tugs harder, and everything stays on.", "{name} tries to wriggle out of it instead. It doesn't work."],
		["{name} squirms and pulls, desperate to get undressed, and not a thing comes off."],
	],
	frozen: [
		["{name} strains to move, and nothing of {them} does."],
		["{name} trembles with the effort of trying to move."],
		["{name} shakes, trying with all {their} strength, and doesn't move an inch."],
	],
};
/** The fourth time and after: she has nothing left but this. */
const SPENT = [
	"{name} only whimpers.",
	"{name} barely tries any more. A small, helpless sound comes out.",
	"{name} gives one weak pull and whimpers, beaten by it.",
];
/** What she is told herself. */
const HERS: string[][] = [
	["You try. You really do. Something is in the way.", "Your body tries to obey and cannot."],
	["You try harder. It still won't go, and it frustrates you.", "You were told to, so you try again. It gives no more than before."],
	["You have to. You can't. You pull and pull, and it won't let you.", "You want so badly to do as you are told, and you can't."],
	["You can't do it, and you can't stop wanting to.", "There is nothing left to try. A whimper is all that comes."],
];
/** Her face for a few seconds, by how far gone she is. Only a part that has no expression on it now. */
const FACE: [string, string][][] = [
	[["Blush", "Low"]],
	[["Blush", "Medium"], ["Eyebrows", "Lowered"]],
	[["Blush", "High"], ["Eyebrows", "Lowered"]],
	[["Blush", "High"], ["Eyebrows", "Soft"]],
];

let last: { key: string; at: number; level: number } | null = null;
const forget = () => {
	last = null;
};
onTotalStop(forget);
onWake(forget);

const pick = (list: string[]): string => list[Math.floor(Math.random() * list.length)];
const words = (line: string, w: TryWords): string =>
	fillTokens(
		line
			// The words come from names, so nothing in them is read as a pattern.
			.replace(/\{(verb|who|part)\}/g, (_m, k: keyof TryWords) => w[k] ?? "")
			.replace(/\{their_\}/g, "{Their}"),
	).replace(/\{Their\}/g, () => {
		const their = fillTokens("{their}");
		return their.charAt(0).toUpperCase() + their.slice(1);
	});

function frustratedFace(level: number): void {
	if (typeof CharacterSetFacialExpression !== "function" || Player?.OnlineSharedSettings?.ItemsAffectExpressions === false) return;
	for (const [group, expression] of FACE[level - 1]) {
		try {
			// BC's own timer takes it off again, so nothing of ours is left on her face whatever happens next.
			if (InventoryGet(Player, group)?.Property?.Expression == null) CharacterSetFacialExpression(Player, group, expression, FACE_SECONDS);
		} catch (err) {
			warn("failed try: the face did not take:", err);
		}
	}
}

/** She tries and can't. `key`: the order, so the same one again builds. Returns how far gone she was (1 to 4), or 0
 * when she tried a moment ago and this one goes by unseen. */
export function failedTry(kind: TryKind, key: string, w: TryWords = {}): number {
	const now = Date.now();
	if (last && now - last.at < GAP_MS) return 0;
	const level = last && last.key === key && now - last.at < AGAIN_MS ? Math.min(last.level + 1, 4) : 1;
	last = { key, at: now, level };
	log(`failed try: ${kind} (${key}), ${level} of 4`);
	tellPlayer(pick(HERS[level - 1]));
	tellRoom(words(pick(level === 4 ? SPENT : ROOM[kind][level - 1]), w));
	frustratedFace(level);
	return level;
}

/** The outcomes that mean something she wears, or is held by, stopped it. */
export const couldNot = (outcome: string): boolean => outcome === "pose-blocked" || outcome === "undress-blocked";
/** What the hypnotist is told besides. */
export function triedWhy(outcome: string): string {
	if (outcome === "pose-blocked") return " They tried, but something they wear or a pose they are held in won't let them.";
	if (outcome === "undress-blocked") return undressBlockedReason() === "bound" ? " They tried, but their hands are bound." : " They tried, but their clothes are locked on.";
	return "";
}

/** Does this suggestion's outcome mean she could not, for what she wears? Then she tries. */
export function failedSuggestion(id: string, outcome: string): boolean {
	if (outcome === "undress-blocked") failedTry("undress", "undress");
	else if (outcome === "pose-blocked") failedTry(id === "stand" ? "stand" : /^(?:arms|hands|elbows)-/.test(id) ? "arms" : "pose", id);
	else return false;
	return true;
}

const OBSTACLES: Record<string, Obstacle> = {
	UseHands: "arms", UseArms: "arms", UseMouth: "mouth", UseTongue: "mouth", UseFeet: "legs", MoveHead: "head", ZoneAccessible: "covered", ZoneNaked: "covered",
};
export const OBSTACLE_WORDS: Record<Obstacle, string> = {
	arms: "their arms or hands are bound",
	mouth: "their mouth is blocked",
	legs: "their legs are bound",
	head: "their head is held still",
	covered: "something they wear is in the way",
};

/** What of hers stops this activity, by BC's own rules for it (R134 Activity.js), or null: nothing of hers does, or
 * it is not allowed there at all. Someone else's cover is theirs, so it is never named. */
export function obstacleTo(activity: string, target: any, groups: string[]): Obstacle | null {
	try {
		const act = AssetGetActivity(target?.AssetFamily ?? "Female3DCG", activity);
		if (!act || InventoryIsBlockedByDistance(target)) return null;
		const herself = target === Player || !!target?.IsPlayer?.();
		if (!ActivityCheckPermissions(act, Player, true) || !ActivityCheckPermissions(act, target, false)) return null;
		for (const name of groups) {
			if (!ActivityPossibleOnGroup(target, name)) continue;
			const group = AssetGroupGet(target?.AssetFamily ?? "Female3DCG", name);
			for (const pre of act.Prerequisite ?? []) {
				const what = OBSTACLES[pre];
				if (!what || (what === "covered" && !herself)) continue;
				if (!ActivityCheckPrerequisite(pre, Player, target, group)) return what;
			}
		}
	} catch (err) {
		warn("failed try: could not tell what is in the way:", err);
	}
	return null;
}

/** An activity that did not land: she tries, when something of hers is what stops it. Returns the obstacle. */
export function failedActivity(activity: string, target: any, groups: string[], w: TryWords): Obstacle | null {
	const what = obstacleTo(activity, target, groups);
	if (!what) return null;
	const herself = target === Player || !!target?.IsPlayer?.();
	const kind: TryKind =
		what === "head" ? "nod"
		: what === "covered" ? "covered"
		: what === "mouth" ? (herself ? "gagself" : "gag")
		: herself ? (w.part ? "self" : "frozen")
		: what === "legs" ? "legs" : "reach";
	failedTry(kind, `${activity}:${target?.MemberNumber ?? 0}:${w.part ?? ""}`, w);
	return what;
}
