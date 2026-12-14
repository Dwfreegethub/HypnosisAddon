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
//
// v1.45.0 (DW 2026-12-13): a label each instead of one "Someone". Every other person gets their own
// vague label for the trance (Someone, A stranger, A figure, ...), the same one everywhere, so she can
// tell people apart without knowing who they are. BC's hide switch stays on, so pronouns stay
// they/them; BC's single "Someone" is swapped for the person's label wherever BC says whose it is:
//   ChatRoomGetSourceCharacterSubstitutions / ChatRoomGetTargetCharacterSubstitutions
//                                  action and activity text, by value (BC's "Someone"/"someone").
//   SpeechAnonymize(msg, characters)
//                                  names inside an emote: replaced with labels before BC looks.
//   ChatRoomMessageDisplay         an emote opens with BC's "Someone" (the sensory-dep extractor sets
//                                  senderName with no character); swapped for the sender's label.
//   DrawCharacter / DrawCharacterName
//                                  the label is drawn under the character, in place of the name.
// The labels are saved with the reload state, so a reload keeps them.
// PreferenceIsPlayerInSensDep is deliberately NOT touched: it also hides join/leave entirely,
// timestamps and colours, and it is BC's "is she deprived" for other mods.

let active = false;
let lastToldAt = 0;
const TELL_EVERY_MS = 4_000;
const SOMEONE = "Someone";
/** Marks a chat line we anonymised, so a later reply to it does not reveal the sender. */
const ANON_CLASS = "echs-anonymous";
/** The vague labels (DW: "someone, a person, different"). Handed out at random, one per person. */
export const ANON_LABELS = ["Someone", "A stranger", "A figure", "A voice", "A shadow", "A person", "A visitor", "A passerby"];
/** Member number -> label, for this trance. */
let labels: Record<string, string> = {};

/** Their label for this trance, given on first need. Past the list: "A stranger 2" and so on. */
export function labelFor(memberNumber: number): string {
	const key = String(memberNumber);
	const have = labels[key];
	if (have) return have;
	const used = new Set(Object.values(labels));
	const free = ANON_LABELS.filter((l) => !used.has(l));
	let label = free.length ? free[Math.floor(Math.random() * free.length)] : "";
	for (let n = 2; !label; n++) {
		const more = ANON_LABELS.map((l) => `${l} ${n}`).filter((l) => !used.has(l));
		if (more.length) label = more[Math.floor(Math.random() * more.length)];
	}
	labels[key] = label;
	return label;
}

/** The labels given so far, for the reload state. */
export function anonymousLabels(): Record<string, string> {
	return { ...labels };
}

/** Mid-sentence: "a stranger", "someone". */
function lowerFirst(text: string): string {
	return text ? text[0].toLowerCase() + text.slice(1) : text;
}

/** BC's own placeholder, in her language. */
function bcSomeone(): string {
	try {
		if (typeof InterfaceTextGet === "function") return InterfaceTextGet("Someone") || SOMEONE;
	} catch {
		/* fall through */
	}
	return SOMEONE;
}

function escapeRegExp(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isAnonymousActive(): boolean {
	return active;
}

/** `saved`: the labels from before a reload, so they stay the same. */
export function applyAnonymous(saved?: Record<string, string>): void {
	if (active) return;
	active = true;
	labels = saved && typeof saved === "object" ? { ...saved } : {};
	refreshWhisperPlaceholder();
	log("anonymous: on");
}

/** Unconditional and idempotent: release words, a trigger's end, waking, the safeword. */
export function releaseAnonymous(): void {
	if (!active) return;
	active = false;
	labels = {};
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

	// Her own whisper is named for whoever she sent it to.
	const label = labelFor(data.Sender === me ? data.Target : data.Sender);
	div.classList?.add(ANON_CLASS);
	div.echsLabel = label;
	div.style?.removeProperty?.("--label-color");
	for (const el of Array.from(div.querySelectorAll?.(".ChatMessageName") ?? []) as any[]) {
		// A plain span in place of the button: clicking a name starts a whisper to their number.
		const span = div.ownerDocument?.createElement?.("span");
		if (span) {
			span.className = "ChatMessageName";
			span.textContent = label;
			el.replaceWith(span);
		} else {
			el.textContent = label;
		}
	}
	for (const el of Array.from(div.querySelectorAll?.(".ReplyButton, .chat-room-sender") ?? []) as any[]) el.remove();
}

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

/** Swap BC's "Someone" / "someone" in a list of substitutions for this person's label. */
function relabel(subs: unknown, memberNumber: number): void {
	if (!Array.isArray(subs)) return;
	const upper = bcSomeone();
	const lower = upper.toLowerCase();
	const label = labelFor(memberNumber);
	for (const s of subs) {
		if (!Array.isArray(s) || typeof s[1] !== "string") continue;
		if (s[1] === upper) s[1] = label;
		else if (s[1] === lower) s[1] = lowerFirst(label);
	}
}

/** Inside these, CharacterNickname answers with the label for a hidden character. */
let labelScope = 0;
/** While DrawCharacter draws a hidden character on R134: the name DrawText writes the label for. */
let drawing: { name: string; label: string } | null = null;

function asLabel(args: any[], next: (args: any[]) => any): any {
	labelScope++;
	try {
		return next(args);
	} finally {
		labelScope--;
	}
}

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
				const label = labelFor(args[1].MemberNumber);
				// Join/leave lines carry the real name (BC skips HideIdentity there); the rest BC's "Someone".
				for (const s of subs) if (Array.isArray(s) && s[0] === "SourceCharacter") s[1] = label;
				relabel(subs, args[1].MemberNumber);
			}
		} catch (err) {
			warn("anonymous: source substitution failed:", err);
		}
		return subs;
	});
	hook("ChatRoomGetTargetCharacterSubstitutions", (args, next) => {
		const subs = next(args);
		try {
			if (isHiddenFromHer(args[0])) relabel(subs, args[0].MemberNumber);
		} catch (err) {
			warn("anonymous: target substitution failed:", err);
		}
		return subs;
	});
	// Names inside an emote: each hidden person's name becomes their label before BC's own pass, which
	// would make them all "someone".
	hook("SpeechAnonymize", (args, next) => {
		try {
			if (active && typeof args[0] === "string" && Array.isArray(args[1])) {
				let msg: string = args[0];
				for (const C of args[1]) {
					if (!isHiddenFromHer(C)) continue;
					const names = [...new Set([C.Name, realNickname(C)].filter((n) => typeof n === "string" && n))].sort((a, b) => b.length - a.length);
					if (!names.length) continue;
					const label = labelFor(C.MemberNumber);
					const reg = new RegExp(`\\b(?:${names.map(escapeRegExp).join("|")})\\b`, "g");
					msg = msg.replace(reg, (_m: string, offset: number) => (offset === 0 ? label : lowerFirst(label)));
				}
				args = [msg, ...args.slice(1)];
			}
		} catch (err) {
			warn("anonymous: emote names failed:", err);
		}
		return next(args);
	});
	hook("ChatRoomMessageDisplay", (args, next) => {
		try {
			// An emote opens with BC's "Someone" for its sender (ChatRoom.js's sensory-dep extractor).
			const data = args[0];
			const someone = bcSomeone();
			if (active && data?.Type === "Emote" && data.Sender !== playerNumber() && typeof args[1] === "string" && args[1].startsWith(someone)) {
				args = [data, labelFor(data.Sender) + args[1].slice(someone.length), ...args.slice(2)];
			}
		} catch (err) {
			warn("anonymous: emote sender failed:", err);
		}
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
			if (quoted?.classList?.contains(ANON_CLASS)) return (quoted as any).echsLabel ?? SOMEONE;
		} catch (err) {
			warn("anonymous: reply name failed:", err);
		}
		return name;
	});
	// R135: the name under each character has its own function. Drawn with the label.
	hook("DrawCharacterName", (args, next) => asLabel(args, next));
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
	// R134: the name under each character is a DrawText inside DrawCharacter. The label goes there.
	hook("DrawCharacter", (args, next) => {
		if (!isHiddenFromHer(args[0])) return next(args);
		const prev = drawing;
		drawing = { name: realNickname(args[0]), label: labelFor(args[0].MemberNumber) };
		try {
			return next(args);
		} finally {
			drawing = prev;
		}
	});
	hook("DrawText", (args, next) => {
		if (drawing !== null && args[0] === drawing.name) return next([drawing.label, ...args.slice(1)]);
		return next(args);
	});
	hook("CharacterNickname", (args, next) => {
		if (labelScope > 0 && isHiddenFromHer(args[0])) return labelFor(args[0].MemberNumber);
		return next(args);
	});
	hook("ChatRoomSetTarget", asLabel);
	hook("ChatRoomMapViewDrawGrid", asLabel);
	// Clicking someone opens BC's dialog with them, which writes their name into its lines.
	hook("CharacterDialogSubstitution", asLabel);
	hook("DialogSetStatus", asLabel);
	hook("DialogFindAutoReplace", asLabel);
	log("anonymous hooks installed");
}
