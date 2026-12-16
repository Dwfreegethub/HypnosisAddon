// Our own effects on her (Freeze, BlockWardrobe, DenialMode and the ones imagined items bring), her
// sight, and the two switches on her speech and her walking trance. What she sees on screen is in
// screen-effects.ts, and her poses and the hold are in poses.ts (both split out in v1.63.1).
import { log, warn } from "./log";
import { REAL_EFFECT_NAMES } from "./real-effects";
// Same technique LSCG uses (verified in their src/utils.ts): piggyback the always-worn,
// invisible "Emoticon" appearance item's Property.Effect array rather than depending on
// a real physical restraint. Works for a suggestion-driven effect with no item involved.
const EMOTICON_ASSET_NAME = "Emoticon";

// Every effect we inject onto the Emoticon item must be listed here. BC's own validation
// (ValidationSanitizeEffects in Validation.js) filters an item's Property.Effect down to
// what the *asset* permits, dropping anything not in Asset.Effect or Asset.AllowEffect.
// "Leash" is no longer put on (v1.1.0): follow.ts now answers BC's leash checks itself, since
// a client without ECHS strips an injected Leash. It stays listed so a Leash left on the item by
// v1.0.1 or earlier is still recognised as ours and can be taken off.
// v1.22.0: and the ones "the ropes feel real" takes from imagined items (real-effects.ts).
const MANAGED_EFFECTS = ["Freeze", "BlockWardrobe", "DenialMode", "Leash", ...REAL_EFFECT_NAMES];

function findEmoticonItem(character: any): any {
	return character?.Appearance?.find((a: any) => a?.Asset?.Name === EMOTICON_ASSET_NAME);
}

/** Add our effects to the shared Emoticon asset definition. Returns false if BC's assets
 * aren't loaded yet (so the caller can retry).
 *
 * This has to happen on EVERY client, not just one applying an effect. Traced through the
 * live client source: an incoming appearance sync runs ChatRoomSyncCharacter ->
 * CharacterLoadOnline -> CharacterOnlineRefresh -> ServerAppearanceLoadFromBundle ->
 * ValidationResolveAppearanceDiff -> ValidationSanitizeProperties -> ValidationSanitizeEffects,
 * which strips any Property.Effect entry missing from that client's own copy of the
 * asset's AllowEffect. Asset.AllowEffect is a client-local definition and is NOT part of
 * the synced appearance bundle, so a sender patching it locally (as applyEffect used to do
 * on its own) only ever fixed their own view: the subject felt the effect, but every
 * *viewer* silently dropped it, leaving HasEffect() false for them forever. That's what
 * made the remote panel's buttons never flip to "Release" (back then; the panel now asks her
 * client over ECHS messages, see below).
 *
 * Checked 2026-12-13 (v1.42.1 side finding): under live R134 other clients don't receive the
 * Emoticon's effects at all. ItemPropertiesCompress bundles Effect only for assets whose
 * AllowEffect has IsLeashed, and the Emoticon's doesn't. Nothing in ECHS needs them to: the leash
 * is answered on her side (follow.ts hooks ChatRoomCanBeLeashedBy), "no one else can move you" is
 * enforced by her own client, and the popup, panel and test bot learn her state from ECHS's own
 * state messages. The allow-list still matters for her OWN client's validation of her appearance.
 *
 * Patching the asset is safe for the room at large — the sanitize-and-correct path in
 * ServerAppearanceLoadFromBundle only rebroadcasts for `C.IsPlayer()`, so players without
 * this add-on drop the effect from their local copy without correcting it back for anyone. */
export function ensureEffectsAllowed(): boolean {
	if (typeof Asset === "undefined" || !Array.isArray(Asset) || Asset.length === 0) return false;
	// Item.Asset points into this shared global array, so patching the definition here
	// covers the Emoticon item on every character at once, including remote ones.
	const assets = Asset.filter((a: any) => a?.Name === EMOTICON_ASSET_NAME);
	if (assets.length === 0) return false;
	for (const asset of assets) {
		asset.AllowEffect ??= [];
		for (const effect of MANAGED_EFFECTS) {
			if (!asset.AllowEffect.includes(effect)) asset.AllowEffect.push(effect);
		}
	}
	return true;
}

/** Patch the allow-list as early as possible, retrying until BC's assets exist. Must win
 * this race before the first appearance sync arrives, or that sync's effects get stripped
 * on the way in (a later sync re-delivers them, so a slow patch self-corrects). */
export function installEffectAllowList(): void {
	if (ensureEffectsAllowed()) {
		log("Emoticon effect allow-list patched");
		return;
	}
	let tries = 0;
	const timer = setInterval(() => {
		tries += 1;
		if (ensureEffectsAllowed()) {
			clearInterval(timer);
			log(`Emoticon effect allow-list patched after ${tries} retries`);
		} else if (tries >= 60) {
			clearInterval(timer);
			warn("gave up patching Emoticon effect allow-list — BC assets never appeared");
		}
	}, 500);
}

// --- Trance states -------------------------------------------------------------------
// Unlike Freeze/BlockWardrobe these are NOT BC effects — they're purely local to this
// client, enforced by hooks in main.ts. Nothing about them syncs, and nothing about them
// is visible to anyone else. Kept here so session.ts and voice.ts can both reach them
// without importing each other.

let speechBlocked = false;

/** Whether the subject is in walking trance right now. Local-only, like the fade — nobody
 * else can see it, which is the point: to the room the subject looks awake. */
let walkingTrance = false;
export function setWalkingTrance(on: boolean): void {
	walkingTrance = on;
}
export function isWalkingTrance(): boolean {
	return walkingTrance;
}

export function setSpeechBlocked(blocked: boolean): void {
	speechBlocked = blocked;
}

export function isSpeechBlocked(): boolean {
	return speechBlocked;
}

/** True only while a trigger is speaking FOR the subject (v0.90.0). The speech-block hook lets
 * that one line through: being silenced stops the subject speaking of their own accord, and a
 * forced line is the hypnotist speaking through them. BC's own BlockTalk rule and gag still apply. */
let forcedSpeaking = false;
export function withForcedSpeech<T>(send: () => T): T {
	forcedSpeaking = true;
	try {
		return send();
	} finally {
		forcedSpeaking = false;
	}
}
export function isForcedSpeech(): boolean {
	return forcedSpeaking;
}

// --- Sight (v0.93.0, DW 2026-09-26) -------------------------------------------------------------
//
// "You cannot see", in BC's own three levels: 1 dim (screen at 30%), 2 very dark (15%), 3 black.
// DW: link into BC's blindness and never override its limits. Player.GetBlindLevel() counts
// BlindLight/BlindNormal/BlindHeavy from CharacterGetEffects and then clamps to 2 when her Sensory
// Deprivation setting is Light, else to 3. It once asked only about ItemHead, ItemHood, ItemNeck and
// ItemDevices; it now asks with an empty list, meaning every group (v1.11.1 fix). So our
// CharacterGetEffects hook adds the level's effect whenever the question covers those groups,
// named or by an empty/missing list: BC's own clamp still applies, and everything BC does with blindness (the dark screen,
// Blind Adjacent, Blind Disable Examine, name hiding under her SensDep setting, map sight range,
// harder struggling) follows her own settings. Nothing is written to the item, so the room sees no
// change: blindness is hers alone, as BC's is.
export type SightLevel = 0 | 1 | 2 | 3;
const BLIND_EFFECTS: Record<Exclude<SightLevel, 0>, string> = { 1: "BlindLight", 2: "BlindNormal", 3: "BlindHeavy" };
/** The item groups BC reads blindness from (R132 GetBlindLevel). */
const BLIND_GROUPS = ["ItemHead", "ItemHood", "ItemNeck", "ItemDevices"];
let sightLevel: SightLevel = 0;

/** Set how much she can see; 0 is normal. BC's blindness cache is rebuilt at once. Returns the level
 * BC actually reports afterwards, which her own settings may have capped lower. */
export function setSight(level: SightLevel): number {
	sightLevel = level;
	refreshOwnEffects();
	return typeof Player?.GetBlindLevel === "function" ? Player.GetBlindLevel() : level;
}

export function getSight(): SightLevel {
	return sightLevel;
}

// --- Our effects, held by US, not only by the item (v0.90.2) ----------------------------------
//
// Found live by DW, 2026-09-26: "you cannot move" printed its flavour and did nothing. The Emoticon
// item's whole Property had been replaced with {} within seconds of our write — not by BC (its
// validator would have filtered the Effect array, not emptied the Property; our allow-list patch
// was verified in place), but by one of the ~20 other add-ons DW runs, several of which rewrite
// appearance or expressions. So the item cannot be the only place our effects live.
//
// OWN_EFFECTS is the truth for THIS client. The CharacterGetEffects hook (installEffectHooks) adds
// it to the player's computed effects, so Player.HasEffect / CanWalk / leaving the room honour our
// freeze whatever happens to the item. The item is still written, and re-written before every
// appearance sync from us, so a reload brings the effects back (recovery reads the item) and other
// add-ons on her own client that read her item see them. Other players' clients do NOT see them under
// R134 (see ensureEffectsAllowed above); nothing of ECHS's relies on that.
const OWN_EFFECTS = new Set<string>();
let effectsHooked = false;

/** Put every effect we hold back onto our Emoticon item, if another add-on took them off. Returns
 * true if anything had to be restored. Cheap, and safe to call often. */
function reassertItemEffects(): boolean {
	if (!OWN_EFFECTS.size) return false;
	const item = findEmoticonItem(Player);
	if (!item) return false;
	item.Property ??= {};
	item.Property.Effect ??= [];
	let restored = false;
	for (const effect of OWN_EFFECTS) {
		if (!item.Property.Effect.includes(effect)) {
			item.Property.Effect.push(effect);
			restored = true;
		}
	}
	if (restored) log(`restored our effects on the Emoticon item (something else had removed them): ${[...OWN_EFFECTS].join(", ")}`);
	return restored;
}

// --- Lifting the Freeze for a moment, and telling the hold about it -------------------------------

/** How many pose changes let through the hold are under way: setSuggestedPose's own, or another
 * player's while she is only held. While any is, our Freeze is left out of her effects. */
let freezeLifted = 0;
export function isFreezeLifted(): boolean {
	return freezeLifted > 0;
}

/** Run a pose change with OUR Freeze out of her effects, BC's cache rebuilt before and after. Local
 * only; a real restraint's Freeze stays. See setSuggestedPose in poses.ts for why. */
export function withFreezeLifted<T>(run: () => T): T {
	const lift = freezeLifted === 0 && OWN_EFFECTS.has("Freeze");
	freezeLifted++;
	if (lift) refreshOwnEffects();
	try {
		return run();
	} finally {
		freezeLifted--;
		if (lift) refreshOwnEffects();
	}
}

/** What poses.ts does as our Freeze goes on and comes off. Registered, not imported: it imports this. */
interface FreezeHold {
	/** Before it is put on. */
	starting(): void;
	/** It has come off. */
	ended(): void;
	/** On or off, and BC's cache and the room are up to date. */
	settled(): void;
}
let freezeHold: FreezeHold = { starting() {}, ended() {}, settled() {} };
export function registerFreezeHold(hold: FreezeHold): void {
	freezeHold = hold;
}

/** Hook BC so our effects count on this client even if the item loses them, and are put back on
 * the item before our appearance goes to the room. Called once from main.ts. */
export function installEffectHooks(modApi: any): void {
	// CharacterGetEffects (R132 Character.js) builds a character's effect list from their items;
	// CharacterLoadEffect caches it as C.Effect, which HasEffect and CanWalk read. With a group
	// filter it is answering about specific item slots, so ours are added only when the Emoticon
	// group is in scope (or no filter was given).
	modApi.hookFunction("CharacterGetEffects", 5, (args: any[], next: (a: any[]) => any) => {
		let result = next(args);
		const [C, groups] = args;
		// Sight: added when BC asks a group-list question that covers the groups it reads blindness
		// from (see setSight). An EMPTY list means every group (BC's own filter), and GetBlindLevel now
		// asks with [] (Character.js, clone of 2026-09-29): requiring a named blind group meant sight
		// never counted and every sight suggestion failed (v1.11.1, DW 2026-11-14). A missing list
		// (CharacterLoadEffect rebuilding C.Effect) still gets no sight, as before. No early return:
		// our other effects are still merged below when the same question covers the Emoticon.
		const allGroups = Array.isArray(groups) && groups.length === 0;
		if (sightLevel && C && (C === Player || C?.IsPlayer?.()) && Array.isArray(groups) && (allGroups || groups.some((g: string) => BLIND_GROUPS.includes(g)))) {
			result = Array.isArray(result) ? result.slice() : [];
			result.push(BLIND_EFFECTS[sightLevel as 1 | 2 | 3]);
		}
		if (!OWN_EFFECTS.size || !C || !(C === Player || C?.IsPlayer?.())) return result;
		if (Array.isArray(groups) && groups.length && !groups.includes("Emoticon")) return result;
		// During our own pose change (setSuggestedPose): our Freeze is lifted — ours only. A Freeze
		// from any other item is a real restraint and stays; so does every other effect we hold.
		if (freezeLifted > 0 && OWN_EFFECTS.has("Freeze")) {
			const realFreeze = (C.Appearance ?? []).some(
				(i: any) => i?.Asset?.Group?.Name !== EMOTICON_ASSET_NAME && (i?.Property?.Effect?.includes("Freeze") || i?.Asset?.Effect?.includes("Freeze")),
			);
			const merged = (Array.isArray(result) ? result : []).filter((e: string) => realFreeze || e !== "Freeze");
			for (const effect of OWN_EFFECTS) if (effect !== "Freeze" && !merged.includes(effect)) merged.push(effect);
			return merged;
		}
		const merged = Array.isArray(result) ? result.slice() : [];
		for (const effect of OWN_EFFECTS) if (!merged.includes(effect)) merged.push(effect);
		// Held still on a map: BC's own MapImmobile stops walking outright (R132
		// ChatRoomMapViewCanEnterTile returns 0), where Freeze alone only slows it.
		if (merged.includes("Freeze") && OWN_EFFECTS.has("Freeze") && !merged.includes("MapImmobile")) merged.push("MapImmobile");
		return merged;
	});
	// Before our appearance is sent (ours or another add-on's update), make sure the item carries
	// what we hold, so the room sees the same thing we do.
	modApi.hookFunction("ChatRoomCharacterUpdate", 5, (args: any[], next: (a: any[]) => any) => {
		const [C] = args;
		if (C === Player || C?.IsPlayer?.()) reassertItemEffects();
		return next(args);
	});
	effectsHooked = true;
}

/** Put one of our effects on her. Returns whether it landed (rule 5). */
export function applyEffect(effectName: string): boolean {
	const item = findEmoticonItem(Player);
	// First, so an add-on reacting to the update below is read as a side effect of ours (v1.12.2).
	if (effectName === "Freeze") freezeHold.starting();
	OWN_EFFECTS.add(effectName);
	// Defensive: normally already done at startup, but an effect applied before the
	// retry loop succeeded would otherwise be stripped from our own appearance too.
	ensureEffectsAllowed();
	if (item) {
		item.Property ??= {};
		item.Property.Effect ??= [];
		if (!item.Property.Effect.includes(effectName)) item.Property.Effect.push(effectName);
	} else {
		warn(`no Emoticon item found on ${Player?.Name ?? "player"} — ${effectName} holds on this client only`);
	}
	refreshOwnEffects();
	if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
	if (effectName === "Freeze") freezeHold.settled();
	// Rule 5: did it LAND? Asked of BC itself, the way every other part of the game will ask.
	// Where BC has no effect cache to ask (outside the game), trust our own record.
	const landed = typeof Player?.HasEffect === "function" && Array.isArray(Player?.Effect) ? Player.HasEffect(effectName) : true;
	if (!landed) {
		warn(`${effectName} applied but BC does not report it — ${effectsHooked ? "hook installed" : "hook NOT installed"}`);
		// Take it back off everywhere: a freeze the room can see but she does not have would be a
		// second, quieter lie on top of the first.
		OWN_EFFECTS.delete(effectName);
		const effects = findEmoticonItem(Player)?.Property?.Effect;
		const at = Array.isArray(effects) ? effects.indexOf(effectName) : -1;
		if (at !== -1) {
			effects.splice(at, 1);
			if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
		}
		return false;
	}
	return true;
}

/** Rebuild BC's cached effect list for the player from their appearance.
 *
 * BC does not read Property.Effect when it asks "is this player denied / frozen": it reads the
 * cached Player.Effect array (HasEffect, and ActivityOrgasmPrepare's DenialMode check), and only
 * CharacterLoadEffect rebuilds that. ChatRoomCharacterUpdate sends the appearance to the room
 * and does not touch the cache. So an effect written onto the Emoticon carrier did nothing on
 * the player's own client until something unrelated happened to refresh the character: "you
 * cannot cum" was stored, shown to the hypnotist as landed, and BC let the orgasm through. The
 * forced-orgasm path found this in v0.74.0 and rebuilt the cache itself; this makes every apply
 * and remove do it, so no caller can forget. */
function refreshOwnEffects(): void {
	if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
}

/** Does the Emoticon ITEM itself carry this effect right now — what the room sees? Separate from
 * hasOwnEffect, which also counts our own record: code that repairs the item after another add-on
 * wiped it has to ask about the item alone. */
export function itemCarriesEffect(effectName: string): boolean {
	return !!findEmoticonItem(Player)?.Property?.Effect?.includes(effectName);
}

/** Every effect ECHS holds on her now, for the test bot (v1.42.1). BC leaves item effects out of
 * what it sends other players (live R134 ItemPropertiesCompress bundles Effect only for assets that
 * allow IsLeashed, and the Emoticon does not), so the bot cannot see them in the room and asks. */
export function ownEffectNames(): string[] {
	const item: string[] = findEmoticonItem(Player)?.Property?.Effect ?? [];
	return [...new Set([...OWN_EFFECTS, ...item.filter((e) => MANAGED_EFFECTS.includes(e))])];
}

/** Is this effect one WE put on, as opposed to a real item doing the same thing? Reads our
 * own Emoticon carrier rather than Character.HasEffect, which cannot tell the difference —
 * and the difference matters whenever we are about to narrate something, since describing a
 * player's actual chastity belt as hypnosis would be both wrong and confusing.
 *
 * Our record OR the item: the item alone is not enough (other add-ons wipe it), and our record alone
 * is not enough either — after a reload the record starts empty while the server hands back an item
 * still carrying a Freeze we put on before, and recovery has to be able to see that. */
export function hasOwnEffect(effectName: string): boolean {
	return OWN_EFFECTS.has(effectName) || !!findEmoticonItem(Player)?.Property?.Effect?.includes(effectName);
}

/** Did THIS client put this effect on — our own record only, never the item (v0.100.4)?
 *
 * The Emoticon item is shared ground. We patch its allow-list on every client, so any add-on that
 * writes "Freeze" there keeps it, and hasOwnEffect above cannot tell that from ours. That is right
 * for recovery, which must find a freeze we left before a reload, and wrong everywhere we NARRATE
 * or ACT on "our" effect: Lexi (#259780, 2026-09-28) was bound with no session at all and got "Your
 * hand doesn't move" on every self-activity. Anything that tells the player "this is hypnosis", or
 * lifts or holds because of "our" freeze, asks this instead. Recovery re-adopts restored effects
 * into the record (recovery.ts restoreLocalState), so a resumed trance still counts. */
export function heldByUs(effectName: string): boolean {
	return OWN_EFFECTS.has(effectName);
}

/** Take one of our effects off her. Returns whether it was on. */
export function removeEffect(effectName: string): boolean {
	const wasOurs = OWN_EFFECTS.delete(effectName);
	if (wasOurs && effectName === "Freeze") freezeHold.ended();
	const effects = findEmoticonItem(Player)?.Property?.Effect;
	const idx = Array.isArray(effects) ? effects.indexOf(effectName) : -1;
	if (idx !== -1) effects.splice(idx, 1);
	if (!wasOurs && idx === -1) return false;
	refreshOwnEffects();
	if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
	if (effectName === "Freeze") freezeHold.settled();
	return true;
}
