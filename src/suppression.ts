import { log, warn } from "./log";
import { illusionHides } from "./illusion";

// Hiding messages about things done TO the subject, without touching what those things
// actually do. "You notice nothing that happens to you" — but arousal still moves.
//
// This uses BC's own message-handler API (ChatRoomRegisterMessageHandler) rather than our
// ChatRoomMessage hook, because WHERE in the pipeline we intervene is the whole feature.
// Verified handler order in ChatRoom.js:
//
//   210  Arousal processing        — calls ActivityEffect(), the thing DW wants kept
//   300  Hide per sensory deprivation ) BC's own hiding handlers, both of which
//   310  Hide sexual activity msgs    ) simply return true to make a message vanish
//   500  Push message to the chat   — ChatRoomMessageDisplay(), the actual render
//
// Registering at 320 means arousal (210) has already been applied and the render (500)
// never happens. Returning `true` stops processing, exactly as BC's own hiders do.
// Suppressing inside our ChatRoomMessage hook instead would have killed arousal too,
// because that hook runs before any of this.

export type SuppressionCategory = "clothing" | "bondage" | "activity";

/** What's currently being hidden. Runtime only — a trance shouldn't outlive a reload. */
const active = new Set<SuppressionCategory>();

export function setSuppressed(category: SuppressionCategory, on: boolean): void {
	if (on) active.add(category);
	else active.delete(category);
}

export function isSuppressed(category: SuppressionCategory): boolean {
	return active.has(category);
}

// --- Numbness -------------------------------------------------------------------------
//
// "You cannot feel my touch" is a claim about SENSATION, where "you will ignore my touches"
// above is a claim about ATTENTION. They were one suggestion until v0.39.0, and the bundling
// made the first of them untrue: the message was hidden and the arousal still landed, so a
// subject told she could not feel anything watched her own meter climb.
//
// Kept in this module because it is the same pipeline.
//
// The two compose rather than overlap, which is the point of splitting them:
//   ignore  → you are touched, you are aroused, you are not told
//   numb    → you are touched, you are told, nothing happens to you
//   both    → you are touched, and it may as well not have occurred
let numb = false;

export function setNumb(on: boolean): void {
	numb = on;
}

export function isNumb(): boolean {
	return numb;
}

// --- Words that slip past her (v1.24.0, DW 2026-11-26: "give suggestions with out the subject being
// able to read them on the screen"; DW chose "a vague line"). "Missy, my words slip past you": from
// then on, what that hypnotist says TO her (her name, or a whisper) still reaches her ECHS and lands,
// but her own screen shows "Rei murmurs something you can't quite catch." in its place. The room sees
// the real words. Her reaction lines still show, so she feels it land without knowing why. OOC text
// stays readable. Ends on its release, the wake, the safeword. Under Hearing.
let veiledFrom: number | null = null;

export function setVeiled(member: number | null): void {
	veiledFrom = member;
}

export function veiledBy(): number | null {
	return veiledFrom;
}

const veiled = new WeakSet<object>();
/** Marked by the ChatRoomMessage hook (main.ts), which knows whether the line was to her. */
export function markVeiled(data: object): void {
	veiled.add(data);
}

/** Hide a marked line from her, for either reason below: only its OOC text is kept, as typed. BC's
 * return shapes: false passes, true hides, {msg} rewrites. */
function hideLine(marked: WeakSet<object>, data: any, msg: string, metadata: any, onHidden: () => void): boolean | { msg: string } {
	try {
		if (!data || !marked.has(data)) return false;
		if (data.Type !== "Chat" && data.Type !== "Whisper") return false;
		const ooc = oocOnly(msg);
		if (!ooc) {
			onHidden();
			return true;
		}
		// With "show ungarbled messages" on, BC prints a gagged sender's whole line beside this one
		// (ChatRoom.js metadata.OriginalMsg). OOC text is never garbled, so nothing is lost with it.
		if (metadata) delete metadata.OriginalMsg;
		return { msg: ooc };
	} catch (err) {
		// Never let a bug in here eat someone's chat.
		warn("hiding a line failed:", err);
		return false;
	}
}

/** The display half: the line is replaced by `onVeiled(sender)`'s vague one. */
export function veilFilter(data: any, msg: string, onVeiled: (sender: number) => void, metadata?: any): boolean | { msg: string } {
	return hideLine(veiled, data, msg, metadata, () => onVeiled(data.Sender));
}

export function installVeilFilter(onVeiled: (sender: number) => void): void {
	if (typeof ChatRoomRegisterMessageHandler !== "function") return;
	ChatRoomRegisterMessageHandler({
		Description: "HypnosisAddon: words that slip past her (before the chat log)",
		Priority: 89,
		Callback: (data: any, _sender: any, msg: string, metadata: any) => veilFilter(data, msg, onVeiled, metadata),
	});
}

// --- Trigger setup she asked not to see (v1.108.0) -----------------------------------------------------
//
// Until then the ChatRoomMessage hook stopped these lines outright, so neither BC nor any other add-on ever got
// them. Now only the display is held back, like a line she cannot hear: before BC saves the line to her chat log
// (110), prints it or notifies her (500). OOC text stays, as everywhere. An add-on with a chat log of its own may
// keep the line; DW accepted that (2026-12-26).
const setupLines = new WeakSet<object>();
let setupSender: number | null = null;
let setupFilterOn = false;

/** Pass a setup line on, kept off her screen. False: this BC can't hide it that way, and nothing was passed on.
 * By its sender for as long as `pass` runs, not only by the object: another add-on may hand on a copy. */
export function passSetupLine(data: any, pass: () => void): boolean {
	if (!setupFilterOn) return false;
	setupLines.add(data);
	const before = setupSender;
	setupSender = data.Sender;
	try {
		pass();
	} finally {
		setupSender = before;
	}
	return true;
}

/** The handler body, exported for the suite. */
export function setupFilter(data: any, msg: string, metadata?: any): boolean | { msg: string } {
	if (data && setupSender !== null && data.Sender === setupSender) setupLines.add(data);
	return hideLine(setupLines, data, msg, metadata, () => log("hid trigger setup line from the subject"));
}

export function installSetupFilter(): void {
	if (typeof ChatRoomRegisterMessageHandler !== "function") return;
	ChatRoomRegisterMessageHandler({
		Description: "HypnosisAddon: trigger setup she asked not to see (before the chat log)",
		Priority: 88,
		Callback: (data: any, _sender: any, msg: string, metadata: any) => setupFilter(data, msg, metadata),
	});
	setupFilterOn = true;
}

// --- Hearing only one voice (v0.93.0, DW 2026-09-26) --------------------------------------
//
// Two modes. "Missy, you hear only my voice": everything that one person says reaches her, named
// or not (a trigger locks it to whoever FIRED it). "Missy, you only hear what is said to you":
// only lines that use her name, from anyone. Everyone else's chat and in-character whispers are
// hidden, now and then replaced by a line that other voices are there and do not matter.
//
// DW's answers, 2026-09-26: OOC text in (parentheses), in chat or whispers, always gets through —
// the safety line; emotes, activities and actions stay visible (she can still SEE the room); and
// what she cannot hear cannot act on her: other people's commands and trigger words do nothing.
// That last part is enforced where lines are READ (voice.ts handleSpokenLine, via hearsLine); this
// module only hides the display.
//
// BC's own deafness cannot do this (verified, R132 Speech.js SpeechTransformDeafenIntensity and the
// "Sensory-deprivation processing" handler at 100): at any level it only garbles, never hides, and
// it cannot let one voice through. So the display half is a message handler at 90 — before BC's
// garble at 100 (the OOC we keep is read as typed) and before "Save chats and whispers to the chat
// log" at 110, so a line she did not hear is not in her log either. ECHS's own lines are local
// (tellPlayer) and never enter this pipeline; BC's safeword actions are Actions, never touched.

export type HearingMode = { kind: "voice"; member: number } | { kind: "name" };

let hearing: HearingMode | null = null;

export function setHearing(mode: HearingMode | null): void {
	hearing = mode;
}

export function hearingMode(): HearingMode | null {
	return hearing;
}

/** Can she hear a spoken line from `sender`? `namesHer` is whether the line uses her name. Her own
 * lines always; with no mode on, everything. */
export function hearsLine(sender: number, namesHer: boolean): boolean {
	if (!hearing || sender === Player?.MemberNumber) return true;
	return hearing.kind === "voice" ? sender === hearing.member : namesHer;
}

/** Messages the ChatRoomMessage hook (main.ts) found she cannot hear, for the handler below. Marked
 * there because that hook already knows the in-character text and her names; a WeakSet so nothing
 * is kept once BC lets go of the message. */
const unheard = new WeakSet<object>();

export function markUnheard(data: object): void {
	unheard.add(data);
}

/** The out-of-character parts of a line, as typed: every "(…)" span, an unclosed one running to the
 * end, joined by a space. "" when there are none. */
export function oocOnly(text: string): string {
	const spans: string[] = [];
	let depth = 0;
	let current = "";
	for (const ch of String(text ?? "")) {
		if (ch === "(") {
			if (depth === 0) current = "";
			depth++;
			current += ch;
		} else if (ch === ")" && depth > 0) {
			current += ch;
			depth--;
			if (depth === 0) spans.push(current);
		} else if (depth > 0) {
			current += ch;
		}
	}
	if (depth > 0 && current.length > 1) spans.push(current);
	return spans.join(" ").trim();
}

/** How often the "other voices" line may appear. The first hidden line after the mode starts gets
 * one; after that at most one a minute, so it reads as atmosphere and never as a counter. */
const OTHERS_FADE_GAP_MS = 60_000;
let lastOthersFade = 0;

/** The display half. `onHidden` is given the mode when a line is hidden and a fade line is due. */
export function installHearingFilter(onHidden: (mode: HearingMode) => void): void {
	if (typeof ChatRoomRegisterMessageHandler !== "function") {
		warn("ChatRoomRegisterMessageHandler missing — hearing only one voice will not hide chat");
		return;
	}
	ChatRoomRegisterMessageHandler({
		Description: "HypnosisAddon: hear only one voice (before BC's deafness garble and the chat log)",
		Priority: 90,
		Callback: (data: any, _sender: any, msg: string, metadata: any) => hearingFilter(data, msg, onHidden, metadata),
	});
	log("hearing filter registered at priority 90");
}

/** The handler body, exported for the suite. */
export function hearingFilter(data: any, msg: string, onHidden: (mode: HearingMode) => void, metadata?: any): boolean | { msg: string } {
	const mode = hearing;
	if (!mode) return false;
	return hideLine(unheard, data, msg, metadata, () => {
		const now = Date.now();
		if (now - lastOthersFade < OTHERS_FADE_GAP_MS) return;
		lastOthersFade = now;
		onHidden(mode);
	});
}

/** A new mode starts its own atmosphere: the first hidden line after it gets the fade line. */
export function resetOthersFade(): void {
	lastOthersFade = 0;
}

/** Did this message describe something happening TO us, rather than by us or to someone
 * else? Everything here is scoped to the subject — "you notice nothing that happens to
 * YOU" was never meant to blind them to the rest of the room. */
function targetsPlayer(data: any, metadata: any): boolean {
	if (metadata?.TargetMemberNumber != null) return metadata.TargetMemberNumber === Player.MemberNumber;
	// No explicit target: fall back to "we're involved but didn't send it".
	return data?.Sender !== Player.MemberNumber && !!ChatRoomMessageInvolvesPlayer?.(data);
}

/** Action messages that name no asset AND no group, so nothing in the payload says what
 * they are about — they have to be recognised by the message tag itself.
 *
 * `ChangeClothes` is the one that matters, and it was the hole in this: BC sends exactly
 * one of these for a whole WARDROBE session (ChatRoomAppearanceLoadCharacter in
 * ChatRoom.js), carrying only a source and a destination character, however many garments
 * actually changed. Item-by-item changes through the dialog carry their asset and were
 * being suppressed correctly all along — which is why this looked like it worked.
 *
 * Deliberately a short, verified list rather than a guess at every tag. Anything
 * safeword-, leash- or room-related stays off it: those are messages a subject must keep
 * seeing regardless of what they've agreed to not notice. */
const ACTION_TAGS: Record<string, SuppressionCategory> = {
	ChangeClothes: "clothing",
};

/** Is this an item-slot thing (bondage, in this module's words) rather than a garment?
 *
 * By the GROUP's category first, and IsRestraint only as a fallback. IsRestraint alone was
 * the rule until v0.82.0 and it is narrower than it sounds: it means "this restrains you",
 * so a gag, a collar, a blindfold, a vibrator or a padlock can be an Item-slot asset without
 * it. Those were sorted as CLOTHING — leaking under "you do not notice being tied" and hidden
 * under the clothing line instead. The asset-less branch below already asked the category;
 * the asset branch did not, so the same gag was bondage or clothing depending on which
 * message BC happened to send. This is the same split illusion.ts's isWornGroup draws. */
function isItemSlot(group: any, isRestraint?: boolean): boolean {
	return group?.Category === "Item" || !!isRestraint || !!group?.IsRestraint;
}

/** Which bucket does this message fall into, if any? */
function classify(data: any, metadata: any): SuppressionCategory | null {
	if (data?.Type === "Activity" || metadata?.ActivityName) return "activity";
	if (data?.Type !== "Action") return null;

	const assets: any[] = metadata?.Assets ? Object.values(metadata.Assets) : [];
	if (assets.some((a) => isItemSlot(a?.Group, a?.IsRestraint))) return "bondage";
	if (assets.length > 0) return "clothing";

	// Some Action messages carry only a group, no asset (e.g. stripping a slot empty).
	const group = metadata?.FocusGroup;
	if (group) return isItemSlot(group) ? "bondage" : "clothing";

	// Neither asset nor group: fall back to the message's own name.
	const tag = typeof data?.Content === "string" ? ACTION_TAGS[data.Content] : undefined;
	if (tag) return tag;

	// An item's SETTING being changed (cuffs from wrists to elbows, a gag's option, a harness
	// style). TypedItem and ModularItem publish these with only the two characters in the
	// dictionary, no asset and no group (TypedItemPublishAction / ModularItemPublishAction,
	// default chatTags SOURCE_CHAR + DEST_CHAR), so they slipped past everything above. The
	// one thing they carry is the label: the item's dialogPrefix.chat with the option name on
	// the end ("ItemArmsLeatherCuffsSetBoth", "MetalCuffsRestrainElbow"). Look that label up.
	return settingChangeCategory(data?.Content);
}

/** Chat label prefix -> category, built from BC's extended-item tables. Null until those
 * tables have something in them (they fill when the assets load, before login). */
let settingPrefixes: Array<[string, SuppressionCategory]> | null = null;

function buildSettingPrefixes(): Array<[string, SuppressionCategory]> | null {
	const tables: any[] = [];
	if (typeof TypedItemDataLookup !== "undefined") tables.push(TypedItemDataLookup);
	if (typeof ModularItemDataLookup !== "undefined") tables.push(ModularItemDataLookup);
	if (typeof VibratorModeDataLookup !== "undefined") tables.push(VibratorModeDataLookup);
	if (typeof VariableHeightDataLookup !== "undefined") tables.push(VariableHeightDataLookup);
	if (typeof TextItemDataLookup !== "undefined") tables.push(TextItemDataLookup);
	if (typeof NoArchItemDataLookup !== "undefined") tables.push(NoArchItemDataLookup);
	// One label can be shared by several assets ("SuspensionChange"); if they disagree about
	// bondage vs clothing, the label decides nothing and the message is left alone.
	const byLabel = new Map<string, SuppressionCategory | "mixed">();
	for (const table of tables) {
		for (const data of Object.values(table ?? {}) as any[]) {
			const label = data?.dialogPrefix?.chat;
			// A function label is computed per change; it can't be matched ahead of time.
			if (typeof label !== "string" || label.length < 4) continue;
			const cat: SuppressionCategory = isItemSlot(data?.asset?.Group) ? "bondage" : "clothing";
			const had = byLabel.get(label);
			byLabel.set(label, had && had !== cat ? "mixed" : cat);
		}
	}
	if (byLabel.size === 0) return null;
	const list: Array<[string, SuppressionCategory]> = [];
	for (const [label, cat] of byLabel) if (cat !== "mixed") list.push([label, cat]);
	// Longest first, so "ItemMouthBallGag2Set" wins over a shorter label it starts with.
	list.sort((a, b) => b[0].length - a[0].length);
	return list;
}

function settingChangeCategory(content: unknown): SuppressionCategory | null {
	if (typeof content !== "string" || content.length === 0) return null;
	if (!settingPrefixes) settingPrefixes = buildSettingPrefixes();
	if (!settingPrefixes) return null;
	for (const [label, cat] of settingPrefixes) if (content.startsWith(label)) return cat;
	return null;
}

/** For the test suite: forget the label table so a test can give BC's tables new contents. */
export function resetSettingPrefixesForTest(): void {
	settingPrefixes = null;
}

/** Exposed for the test suite — classify is the part with all the branches, and it is pure
 * apart from reading two fields off its arguments. */
export function classifyForTest(data: any, metadata: any): SuppressionCategory | null {
	return classify(data, metadata);
}

export function installSuppression(): void {
	if (typeof ChatRoomRegisterMessageHandler !== "function") {
		warn("ChatRoomRegisterMessageHandler missing — suppression not installed");
		return;
	}
	ChatRoomRegisterMessageHandler({
		Description: "HypnosisAddon: hide suppressed categories (after arousal, before display)",
		Priority: 320,
		Callback: (data: any, _sender: any, _msg: string, metadata: any) => {
			try {
				const category = classify(data, metadata);
				if (!category || (!active.has(category) && !illusionHides(category))) return false;
				if (!targetsPlayer(data, metadata)) return false;
				log(`suppressed ${category} message:`, data?.Content);
				return true; // stop processing — never reaches the display handler at 500
			} catch (err) {
				// Never let a bug in here eat someone's whole chat log.
				warn("suppression handler failed:", err);
				return false;
			}
		},
	});
	log("suppression handler registered at priority 320");
	installNumbness();
}

/** The name of BC's own arousal handler, as it appears in ChatRoomMessageHandlers. Matched
 * by string because that is the only thing identifying it — two handlers share Priority 210
 * and skipping both would also lose the kneel stimulation message. */
const AROUSAL_HANDLER = "Arousal processing";

/** Stop another person's activity from arousing us, without hiding it and without touching
 * anything else in the pipeline.
 *
 * BC's dispatcher (ChatRoomMessageRunHandlers) supports THREE return shapes, and the third
 * is what makes this precise. Verified in the live R131 source:
 *
 *   true            stop the whole pipeline — kills the display too, and everything between
 *   {msg}           rewrite the text
 *   {skip: fn}      keep processing, but skip the specific later handlers fn matches
 *
 * So we register just ahead of arousal at 210 and skip that one handler by name. Returning
 * `true` here instead would have been the obvious move and the wrong one: it would take the
 * display with it, which is a different feature the subject consented to separately, plus
 * BC's own sensory-deprivation hiders and the Asylum GGTS activity tracking.
 *
 * Scope mirrors the arousal handler's own condition exactly — an ActivityName aimed at us
 * by somebody who is not us. Our own touches never reach here at all: those are stopped in
 * selftouch.ts at ActivityRun, on the actor's client, before a message is ever sent. */
function installNumbness(): void {
	ChatRoomRegisterMessageHandler({
		Description: "HypnosisAddon: numbness (skip arousal, leave the message alone)",
		Priority: 205,
		Callback: (_data: any, sender: any, _msg: string, metadata: any) => {
			try {
				if (!numb) return false;
				if (!metadata?.ActivityName) return false;
				if (metadata?.TargetMemberNumber !== Player?.MemberNumber) return false;
				// Someone else's doing. Our own is handled at the source, and skipping it
				// here as well would be a silent second implementation of the same rule.
				if (sender?.MemberNumber === Player?.MemberNumber) return false;
				log(`numb to ${metadata.ActivityName} — skipping arousal`);
				return { skip: (h: any) => h?.Description === AROUSAL_HANDLER };
			} catch (err) {
				warn("numbness handler failed:", err);
				return false;
			}
		},
	});
	// A rename upstream would leave the skip matching nothing, and numbness would quietly
	// stop working with no error anywhere. Say so at install time instead of in play.
	const handlers = typeof ChatRoomMessageHandlers !== "undefined" ? ChatRoomMessageHandlers : null;
	if (handlers && !handlers.some((h: any) => h?.Description === AROUSAL_HANDLER)) {
		warn(`WARNING: no handler named "${AROUSAL_HANDLER}" — numbness will not block arousal`);
	}
	log("numbness handler registered at priority 205");
}
