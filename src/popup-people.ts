// Who is in the room with us, for the popup's People and Access tabs, and how a command names them.
// Split from popup.ts (v1.57.0).
import { nameOrNumber } from "./names";
import { getSessionView, countdownRemaining } from "./session-view";
import { peerFor } from "./badge";

// THE PEOPLE TAB (stage 2). Everyone else in the room running ECHS, found by the room-wide ask
// every build already makes on joining (badge.ts), so opening this sends nothing. Anyone who unticked
// "Show others that I run ECHS" is left out: the same tick box hides them here (DW, 2026-11-21).
// DW chose to list ECHS players knowingly; it reverses the old rule that presence is never shown
// (job4.md §3). Their client still answers, because the profile remote needs that, so leaving them
// out is this client's courtesy, the same as the spiral over them.
//
// Clicking a name TYPES the induction (DW): `/echs induce Name`. The name as the room shows it, or
// the member number when that name would match more than one person, so it can never go to the
// wrong one. Each row shows only what is already known about a session with them; it asks nothing.

export type PopupPerson = { id: number; name: string; text: string; status: string; version: string };

/** Who sees each player's ECHS version on the People tab (v1.16.44, DW 2026-11-26): DW's own test
 * accounts only, to tell at a glance who is on an old build. Not a permission: the version already
 * reaches every client in the room (badge.ts presenceFields); this only decides who is shown it. */
export const VERSION_VIEWERS = [208543, 252905];

/** Does this client show versions on the People tab? */
function showsVersions(): boolean {
	return VERSION_VIEWERS.includes(Player?.MemberNumber);
}

export function roomOthers(): any[] {
	const me = typeof Player !== "undefined" ? Player?.MemberNumber : undefined;
	return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).filter((c: any) => c?.MemberNumber && c.MemberNumber !== me);
}

export const shownName = (c: any): string => nameOrNumber(c, c?.MemberNumber);

/** What `/echs induce` should be given so it means exactly this person (commands.ts resolveTarget:
 * Name or Nickname, case-insensitive, exact match first). */
export function induceTarget(c: any, pool: any[]): string {
	const name = shownName(c);
	const lower = name.toLowerCase();
	const hits = pool.filter((o) => [o?.Name, o?.Nickname].filter(Boolean).some((n: string) => n.toLowerCase() === lower));
	// The command squeezes spaces (commands.ts wholeName), so a name it would change cannot be typed
	// back; nor can one that is all digits, which it reads as a member number.
	const survives = name === name.trim().replace(/\s+/g, " ") && !/^\d+$/.test(name);
	return hits.length === 1 && survives ? name : String(c.MemberNumber);
}

/** "deeply under you": the band her ECHS reports (session.ts depthBand), never a number or a tier. */
function underTag(band: string | null): string {
	if (!band) return "under you";
	return / under$/.test(band) ? `${band} you` : `under you, ${band}`;
}

/** What is known of a session with them, from their last report to us. Empty when nothing is. */
export function personStatus(memberNumber: number): string {
	const v = getSessionView(memberNumber);
	if (!v) return "";
	switch (v.phase) {
		case "Hypnotized":
			return underTag(v.depthBand);
		case "AttemptMade":
		case "InductionInProgress":
			return "induction under way";
		case "AttemptFailed":
			return "missed: you can try again";
		case "CooldownRequired": {
			const mins = Math.ceil(countdownRemaining(v, "cooldownRemaining") / 60_000);
			return mins > 0 ? `resting: ${mins} min` : "";
		}
		default:
			return v.refusedReason ? "refused last time" : "";
	}
}

/** What the row says: a session first, else whether they are open to hypnosis (v1.16.34, review
 * F10). Someone who never set up, or chose Hypnotist only, used to look exactly like a subject; you
 * found out only by trying. Nothing is said for an older build, which does not tell us. */
export function personTag(memberNumber: number): string {
	const status = personStatus(memberNumber);
	if (status) return status;
	const open = peerFor(memberNumber)?.open;
	return open === false ? "not open to hypnosis" : open === true ? "open to hypnosis" : "";
}

/** The People list: everyone else here running ECHS who has not asked to be left out. */
export function popupPeople(): PopupPerson[] {
	const pool = roomOthers();
	return pool
		.filter((c) => {
			const p = peerFor(c.MemberNumber);
			return p !== undefined && p.show !== false;
		})
		.map((c) => ({
			id: c.MemberNumber,
			name: shownName(c),
			text: `/echs induce ${induceTarget(c, pool)}`,
			status: personTag(c.MemberNumber),
			version: showsVersions() ? peerFor(c.MemberNumber)?.version || "" : "",
		}));
}
