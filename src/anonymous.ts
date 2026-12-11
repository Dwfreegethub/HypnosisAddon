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
//   DrawCharacterName              the name drawn under each avatar.
//   InformationSheetLoadCharacter  someone's profile, which carries their name.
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
	log("anonymous: on");
}

/** Unconditional and idempotent: release words, a trigger's end, waking, the safeword. */
export function releaseAnonymous(): void {
	if (!active) return;
	active = false;
	log("anonymous: off");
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

export function installAnonymous(modApi: ModApi): void {
	modApi.hookFunction("ChatRoomHideIdentity", 10, (args, next) => {
		if (isHiddenFromHer(args[0])) return true;
		return next(args);
	});
	modApi.hookFunction("ChatRoomIsCharacterImpactedBySensoryDeprivation", 10, (args, next) => {
		if (isHiddenFromHer(args[0])) return true;
		return next(args);
	});
	modApi.hookFunction("ChatRoomGetSourceCharacterSubstitutions", 10, (args, next) => {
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
	modApi.hookFunction("ChatRoomMessageDisplay", 10, (args, next) => {
		const div = next(args);
		try {
			anonymiseLine(div, args[0]);
		} catch (err) {
			// Never lose a chat line over this.
			warn("anonymous: line rewrite failed:", err);
		}
		return div;
	});
	modApi.hookFunction("ChatRoomMessageGetReplyName", 10, (args, next) => {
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
	modApi.hookFunction("DrawCharacterName", 10, (args, next) => {
		if (isHiddenFromHer(args[0])) return;
		return next(args);
	});
	modApi.hookFunction("InformationSheetLoadCharacter", 10, (args, next) => {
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
	log("anonymous hooks installed");
}
