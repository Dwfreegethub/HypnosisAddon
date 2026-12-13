import { log, warn } from "./log";
import { tellPlayer } from "./notify";

// Anonymous (v1.37.0, DW 2026-12-11): "you don't know who anyone is". She still sees that people
// talk to her and do things to her, but every other person in the room is "Someone". The effect a
// blindfold, deafness and BC's own "Hide names" sensory-deprivation setting give together, without
// the blindfold or the deafness. Her own client only: nobody else's screen changes.
//
// DW's choices: everyone (not just the hypnotist); names over heads and profiles hidden, avatars
// still seen; whispers anonymous unless OOC, and OOC whispers can be answered as usual; join/leave
// lines read "Someone"; anything OOC (in brackets) keeps the real name.
//
// How, verified in the BC R135 source:
//   ChatRoomHideIdentity(C)        decides "Someone" in action/activity text (source, target,
//                                  destination, pronouns -> they/them) and in browser notifications.
//   ChatRoomIsCharacterImpactedBySensoryDeprivation(C)
//                                  makes SpeechAnonymize take every hidden name out of emotes, and
//                                  stops join notifications. (Its Chat branch only garbles the name
//                                  when she is deaf, and is display-irrelevant: see below.)
//   ChatRoomGetSourceCharacterSubstitutions
//                                  join/leave/disconnect lines skip HideIdentity on purpose in BC
//                                  ("Mira [Mira] entered"), so the name is replaced here.
//   ChatRoomMessageDisplay         draws Chat and Whisper names straight from CharacterNickname, so
//                                  the finished line is rewritten: "Someone", no label colour, no
//                                  member number, no reply button, the name not clickable.
//   ChatRoomMessageGetReplyName    a reply quoting an anonymous whisper would show the sender.
//   DrawCharacterName              the name drawn under each avatar (R135 on).
//   InformationSheetLoadCharacter  someone's profile, which carries their name.
//
// v1.44.1, checked in the live R134 source (DW's two-player test, 2026-12-13): R134 has no
// DrawCharacterName. It draws the name with DrawText inside DrawCharacter, so that one DrawText is
// skipped for a hidden character. The SDK throws on a function it cannot find, and it threw before
// the profile hook was reached, so every hook now goes in on its own. Two more places showed names:
//   ChatRoomSetTarget              clicking under someone: "Whisper to <name>" in the chat box.
//   ChatRoomMapViewDrawGrid        the map view's name tags and the name of whoever is hovered.
//   CharacterDialogSubstitution, DialogSetStatus, DialogFindAutoReplace
//                                  the dialog that opens on clicking someone fills in their name.
// Inside those only, CharacterNickname answers "Someone" for a hidden character. It is not
// changed anywhere else: other add-ons read it to match names.
// PreferenceIsPlayerInSensDep is deliberately NOT touched: it also hides join/leave entirely,
// timestamps and colours, and it is BC's "is she deprived" for other mods.

let active = false;
let lastToldAt = 0;
const TELL_EVERY_MS = 4_000;
const SOMEONE = "Someone";
/** Marks a chat line we anonymised, so a later reply to it does not reveal the sender. */
const ANON_CLASS = "echs-anonymous";

export function isAnonymousActive(): boolean {
	return active;
}

export function applyAnonymous(): void {
	if (active) return;
	active = true;
	refreshWhisperPlaceholder();
	log("anonymous: on");
}

/** Unconditional and idempotent: release words, a trigger's end, waking, the safeword. */
export function releaseAnonymous(): void {
	if (!active) return;
	active = false;
	refreshWhisperPlaceholder();
	log("anonymous: off");
}

/** The chat box says "Whisper to <name>" for a target chosen before the change. Setting the same
 * target again redraws it, through the ChatRoomSetTarget hook below. */
function refreshWhisperPlaceholder(): void {
	try {
		if (typeof ChatRoomSetTarget !== "function" || typeof ChatRoomTargetMemberNumber !== "number") return;
		const target = ChatRoomTargetMemberNumber;
		if (target < 0) return;
		ChatRoomSetTarget(-1);
		ChatRoomSetTarget(target);
	} catch (err) {
		warn("anonymous: whisper placeholder refresh failed:", err);
	}
}

/** The name BC would draw for them, read outside the scoped "Someone" below. */
function realNickname(C: any): string {
	return typeof CharacterNickname === "function" ? CharacterNickname(C) : String(C?.Nickname || C?.Name || "");
}

function playerNumber(): number | null {
	return typeof Player !== "undefined" ? Player?.MemberNumber ?? null : null;
}

/** Is this someone other than her, to be made nameless? */
export function isHiddenFromHer(C: any): boolean {
	if (!active || !C) return false;
	const me = playerNumber();
	return C.MemberNumber != null && C.MemberNumber !== me;
}

/** Out of character: the text is in brackets. Matches how players write OOC and what BC's own
 * SpeechGetOOCRanges treats as OOC at the start of a line. */
export function isOOC(text: unknown): boolean {
	return typeof text === "string" && text.trim().startsWith("(");
}

/** Rewrite one finished chat line from BC's ChatRoomMessageDisplay. Exported for the tests. */
export function anonymiseLine(div: any, data: any): void {
	if (!active || !div || !data) return;
	const me = playerNumber();
	const type = data.Type;
	if (type === "Chat" || type === "Emote" || type === "Action" || type === "Activity") {
		if (data.Sender === me) return;
	} else if (type === "Whisper") {
		// Her own whisper reads "Whisper to <them>": nameless too, unless it is OOC.
		if (data.Sender === me && data.Target == null) return;
	} else {
		return;
	}
	if ((type === "Chat" || type === "Whisper") && isOOC(data.Content)) return;

	div.classList?.add(ANON_CLASS);
	div.style?.removeProperty?.("--label-color");
	for (const el of Array.from(div.querySelectorAll?.(".ChatMessageName") ?? []) as any[]) {
		// A plain span in place of the button: clicking a name starts a whisper to their number.
		const span = div.ownerDocument?.createElement?.("span");
		if (span) {
			span.className = "ChatMessageName";
			span.textContent = SOMEONE;
			el.replaceWith(span);
		} else {
			el.textContent = SOMEONE;
		}
	}
	for (const el of Array.from(div.querySelectorAll?.(".ReplyButton, .chat-room-sender") ?? []) as any[]) el.remove();
}

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

/** Inside these, CharacterNickname answers "Someone" for a hidden character. */
let someoneScope = 0;
/** While DrawCharacter draws a hidden character on R134: the name DrawText must not write. */
let skipNameText: string | null = null;

export function installAnonymous(modApi: ModApi): void {
	// One at a time: a function missing from this BC version (DrawCharacterName before R135) must not
	// stop the rest from going in, as it stopped the profile hook on R134.
	const hook = (name: string, fn: (args: any[], next: (args: any[]) => any) => any): void => {
		try {
			modApi.hookFunction(name, 10, fn);
		} catch (err) {
			log(`anonymous: ${name} is not in this BC version, skipped (${err instanceof Error ? err.message : err})`);
		}
	};
	hook("ChatRoomHideIdentity", (args, next) => {
		if (isHiddenFromHer(args[0])) return true;
		return next(args);
	});
	hook("ChatRoomIsCharacterImpactedBySensoryDeprivation", (args, next) => {
		if (isHiddenFromHer(args[0])) return true;
		return next(args);
	});
	hook("ChatRoomGetSourceCharacterSubstitutions", (args, next) => {
		const subs = next(args);
		try {
			if (isHiddenFromHer(args[1]) && Array.isArray(subs)) {
				for (const s of subs) if (Array.isArray(s) && s[0] === "SourceCharacter") s[1] = SOMEONE;
			}
		} catch (err) {
			warn("anonymous: source substitution failed:", err);
		}
		return subs;
	});
	hook("ChatRoomMessageDisplay", (args, next) => {
		const div = next(args);
		try {
			anonymiseLine(div, args[0]);
		} catch (err) {
			// Never lose a chat line over this.
			warn("anonymous: line rewrite failed:", err);
		}
		return div;
	});
	hook("ChatRoomMessageGetReplyName", (args, next) => {
		const name = next(args);
		if (!active) return name;
		try {
			const quoted = typeof ChatRoomMessageGetById === "function" ? ChatRoomMessageGetById(args[0]) : null;
			if (quoted?.classList?.contains(ANON_CLASS)) return SOMEONE;
		} catch (err) {
			warn("anonymous: reply name failed:", err);
		}
		return name;
	});
	hook("DrawCharacterName", (args, next) => {
		if (isHiddenFromHer(args[0])) return;
		return next(args);
	});
	hook("InformationSheetLoadCharacter", (args, next) => {
		if (isHiddenFromHer(args[0])) {
			const now = Date.now();
			if (now - lastToldAt >= TELL_EVERY_MS) {
				lastToldAt = now;
				tellPlayer("You try to place them, but there is nothing there to know. They are just someone.");
			}
			return;
		}
		return next(args);
	});
	// R134: the name under each character is a DrawText inside DrawCharacter.
	hook("DrawCharacter", (args, next) => {
		if (!isHiddenFromHer(args[0])) return next(args);
		const prev = skipNameText;
		skipNameText = realNickname(args[0]);
		try {
			return next(args);
		} finally {
			skipNameText = prev;
		}
	});
	hook("DrawText", (args, next) => {
		if (skipNameText !== null && args[0] === skipNameText) return;
		return next(args);
	});
	hook("CharacterNickname", (args, next) => {
		if (someoneScope > 0 && isHiddenFromHer(args[0])) return SOMEONE;
		return next(args);
	});
	const asSomeone = (args: any[], next: (args: any[]) => any): any => {
		someoneScope++;
		try {
			return next(args);
		} finally {
			someoneScope--;
		}
	};
	hook("ChatRoomSetTarget", asSomeone);
	hook("ChatRoomMapViewDrawGrid", asSomeone);
	// Clicking someone opens BC's dialog with them, which writes their name into its lines.
	hook("CharacterDialogSubstitution", asSomeone);
	hook("DialogSetStatus", asSomeone);
	hook("DialogFindAutoReplace", asSomeone);
	log("anonymous hooks installed");
}
