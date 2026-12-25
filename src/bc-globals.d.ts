// Bondage Club's client defines these as page-level globals (non-module scripts).
// Typed loosely on purpose — we don't own this surface and it changes across releases.
declare const ServerSocket: any;
declare const Player: any;
declare const ChatRoomCharacter: any[];
/** R133 ChatRoom.js:278. 0 = every icon shown. */
declare const ChatRoomHideIconState: number;
/** R133 Game.js:4. */
declare const GameVersion: string;
/** R134 Common.js:9 — the screen being shown, e.g. "ChatRoom". */
declare const CurrentScreen: string | undefined;
/** R134 Common.js:13 — the character whose item menu is open, or null. */
declare const CurrentCharacter: any;
// The current chat room's server data, or null when not in a room. `.Name` is the room name.
declare const ChatRoomData: { Name?: string } | null;
// BC's shared asset definitions. Item.Asset points into this array, so mutating an entry
// affects that asset on every character at once (see effects.ts's ensureEffectsAllowed).
declare const Asset: any[];
declare const TypedItemDataLookup: Record<string, any> | undefined;
declare const ModularItemDataLookup: Record<string, any> | undefined;
// v1.36.2 (suppression.ts): the other extended-item tables, read only for their chat labels.
declare const VariableHeightDataLookup: Record<string, any> | undefined;
declare const TextItemDataLookup: Record<string, any> | undefined;
declare const NoArchItemDataLookup: Record<string, any> | undefined;
declare function ServerSend(message: string, data: any): void;
declare function ChatRoomCharacterUpdate(character: any): void;
declare function ServerPlayerIsInChatRoom(): boolean;
/** BC R132 ChatRoom.js: garbles (gag, stutter) and sends one line of room chat as the player;
 * returns false when an owner BlockTalk rule or a forbidden word stops it. */
declare function ChatRoomSendChatMessage(msg: string): boolean;
declare function ServerPlayerExtensionSettingsSync(name: string): void;
declare function CommandCombine(add: any): void;
declare function ChatRoomSendLocal(message: string, timeout?: number): void;
/** R134 Server.js: a beep-style toast on this player's own screen (and a desktop notification). */
declare function ServerShowBeep(message: string, duration: number, options?: { onClick?: () => void; silent?: boolean }, title?: string): void;
declare function PreferenceRegisterExtensionSetting(setting: any): void;
declare function DrawCheckbox(
	left: number,
	top: number,
	width: number,
	height: number,
	text: string,
	isChecked: boolean,
	disabled?: boolean,
	textColor?: string,
	checkImage?: string,
): void;
declare function DrawText(text: string, x: number, y: number, color: string, backColor?: string): void;
declare function DrawRect(left: number, top: number, width: number, height: number, color: string): void;
declare function DrawEmptyRect(left: number, top: number, width: number, height: number, color: string, thickness?: number): void;
declare function DrawTextFit(text: string, x: number, y: number, width: number, color: string, backColor?: string): void;
// Draws an image SCALED to width×height at (x,y) (Drawing.js: DrawImageResize → DrawImageEx
// { Width, Height }, verified R131). DrawButton's own Image argument does NOT scale — it draws
// at the image's natural size anchored at Left+2,Top+2 — so to size our icon into its button we
// draw the chrome with DrawButton and the icon with this.
declare function DrawImageResize(source: string, x: number, y: number, width: number, height: number): boolean;
declare function MouseIn(left: number, top: number, width: number, height: number): boolean;
/** R132 Drawing.js:1336. */
declare function DrawCircle(centerX: number, centerY: number, radius: number, lineWidth: number, lineColor: string, fillColor: string, canvas?: any): void;
declare const MouseX: number;
declare const MouseY: number;
declare const MainCanvas: CanvasRenderingContext2D;
declare const MainCanvasWidth: number;
declare const MainCanvasHeight: number;
declare function DrawButton(
	left: number,
	top: number,
	width: number,
	height: number,
	label: string,
	color: string,
	image?: string | null,
	hoveringText?: string | null,
	disabled?: boolean,
): void;
// The documented, intended way for an extension's own subscreen to exit itself back to
// the Extensions list (Screens/Character/Preference/Extensions.js) — BC suppresses its
// own back button entirely while PreferenceExtensionsCurrent is set, so without calling
// this from our own UI there is no way out of the screen at all.
declare function PreferenceSubscreenExtensionsClear(): Promise<void>;
// Opening our own settings screen straight from a chat command — the pieces BC's own
// Extensions list uses when you click an entry, verified against R131 (Preference.js and
// Screens/Character/Preference/Extensions.js):
//  - PreferenceOpenSubscreen is self-sufficient: from any screen it loads Preferences and
//    builds the named subscreen's DOM, awaiting that subscreen's own load().
//  - Registered extension settings live in PreferenceExtensionsSettings, keyed by Identifier.
//  - PreferenceExtensionsCurrent is the open one; the Extensions run() delegates to
//    PreferenceExtensionsCurrent.run() while it is set. Clicking an entry also hides BC's
//    own list DOM (ElementWrap(PreferenceIDs.subscreen)), which we mirror. Every one of
//    these is typeof-guarded at the call site, so a renamed global degrades gracefully.
declare function PreferenceOpenSubscreen(subscreen: string, page?: number): Promise<void>;
declare const PreferenceExtensionsSettings: Record<string, { load?: () => void; run?: () => void } | undefined>;
declare let PreferenceExtensionsCurrent: { load?: () => void; run?: () => void } | null;
declare const PreferenceIDs: { subscreen: string; [key: string]: string };
declare function ElementWrap(id: string): HTMLElement | null | undefined;
// The character currently shown on the Information Sheet screen (module-level global in
// Screens/Character/InformationSheet/InformationSheet.js, not a hook argument).
declare const InformationSheetSelection: any;
// R134 InformationSheet.js: builds one menubar button (ElementButton.Create underneath).
declare function InformationSheetMenuButton(id: string, onClick: () => void, image: string | null, tooltip: string, classList?: string[]): HTMLElement;
// Pose control (Scripts/Pose.js via Character.js). Passing null resets to the base pose.
// Only sets the pose locally — the room is told separately via
// ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose }).
declare function CharacterSetActivePose(character: any, poseName: string | null, forceChange?: boolean): void;
/** R132 Pose.js:155. Reads only C.AllowedActivePoseMapping (what the worn items allow). */
declare function PoseAvailable(character: any, category: string, poseName: string): boolean;
/** R132 Pose.js: every pose BC knows, by name. */
declare const PoseRecord: Record<string, { Name: string; Category: string }> | undefined;
// BC's own message-handler extension point (ChatRoom.js). Priority decides where in the
// pipeline the callback runs. Three return shapes, all three used here:
//   true       stop processing entirely — the message never renders
//   {msg}      rewrite the text and carry on
//   {skip}     carry on, but skip the later handlers the predicate matches
// See suppression.ts for the priorities that matter and which shape each feature needs.
declare function ChatRoomRegisterMessageHandler(handler: {
	Description?: string;
	Priority: number;
	Callback: (data: any, sender: any, msg: string, metadata: any) => boolean | object | undefined;
}): void;
/** The registered handlers themselves, so we can check one we depend on still exists. */
declare const ChatRoomMessageHandlers: { Description?: string; Priority: number }[] | undefined;
declare function ChatRoomMessageInvolvesPlayer(data: any): boolean;
// Activity.js — resolves a group to the one activities are actually mirrored from
// (ItemNipples mirrors to ItemBreast), so a per-part block can't be sidestepped.
declare function ActivityGetGroupOrMirror(family: string, groupName: string): any;
// Activity.js — the list of activities currently ALLOWED on a group, already filtered by
// distance, chastity, access, gag/bondage prerequisites and BC's own permissions. We ask this
// so "impossible while bound" costs us nothing. Returns ItemActivity[] ({ Activity, Group }).
declare function ActivityPossibleOnGroup(C: any, groupName: string): boolean;
declare function ActivityCheckPermissions(activity: any, C: any, onOther: boolean): boolean;
declare function ActivityCheckPrerequisite(prereq: string, acting: any, acted: any, group: any): boolean;
declare function AssetGetActivity(family: string, name: string): any;
declare function InventoryIsBlockedByDistance(C: any): boolean;
declare function ActivityAllowedForGroup(character: any, groupName: string): any[];
declare function ActivityEffect(source: any, target: any, activity: any, group: string, count?: number, asset?: any): void;
// Activity.js — PERFORM an activity: runs arousal + progress and sends the room's Type:"Activity"
// message, so a commanded touch renders exactly like the subject clicking it.
// R134 Character.js: the worn items whose AllowActivity includes `activity` (a strap-on for "PenetrateItem").
declare function CharacterItemsForActivity(C: any, activity: string): any[];
declare function ActivityRun(actor: any, acted: any, targetGroup: any, itemActivity: any, sendMessage?: boolean): void;
// Assets — resolve a group name to its group object (for ActivityRun's targetGroup arg).
declare function AssetGroupGet(family: string, groupName: string): any;
declare function AssetGetActivity(family: string, name: string): any;
// Server.js — may `source` use items on `target` (item permission, white/blacklists, owner and
// lover). UNVERIFIED against source; only ever read behind a typeof check. See voice.ts
// itemPermissionBlocks().
declare function ServerChatRoomGetAllowItem(source: any, target: any): boolean;
// Preference.js — a character's arousal zone entry ({ Name, Factor }); Factor 0 is "no".
// Named in design.md's R131 read of ActivityPossibleOnGroup. Read behind a typeof check.
declare function PreferenceGetArousalZone(character: any, groupName: string): any;

// DOM controls layered over the canvas (Scripts/Element.js). They are real elements in
// document.body, positioned in CANVAS coordinates — X,Y is the element's CENTRE, and the
// scaling to screen pixels is handled for us. They must be removed explicitly when the
// screen goes away or they linger over whatever comes next.
declare function ElementCreateDropdown(
	id: string | null,
	optionsList: readonly string[],
	onChange: (this: HTMLSelectElement, event: Event) => any,
	options?: null | { required?: boolean; multiple?: boolean; disabled?: boolean; size?: number; name?: string },
	htmlOptions?: any,
): HTMLSelectElement;
/** Text size in canvas units (1000 high). ElementPosition sets its own, so call this after it. */
declare function ElementSetFontSize(elementOrId: any, size?: number | "auto"): void;
declare function ElementPosition(elementOrId: any, x: number, y: number, w: number, h?: number): void;
declare function ElementRemove(elementOrId: any): void;
/** Reputation lookup, e.g. ReputationCharacterGet(C, "Dominant"). Used by BC's own
 * permission ladder to decide who counts as dominant relative to whom. */
declare function ReputationCharacterGet(character: any, type: string): number;
declare function ElementCreateInput(
	id: string | null,
	type: string,
	value?: string,
	maxLength?: number,
	form?: Node,
): HTMLInputElement;
/** BC's own clamp-on-blur for number inputs — respects the element's min/max/inputMode. */
declare function ElementNumberInputBlur(this: HTMLInputElement, event: Event): void;
declare function ElementNumberInputWheel(this: HTMLInputElement, event: Event): void;

// Arousal and orgasms (Scripts/Activity.js). ActivitySetArousal clamps 0-100 and syncs to
// the room; ActivityExpression is what actually moves the face and is NOT called by it.
// ActivityOrgasmPrepare enforces DenialMode / edging and is where an orgasm can be refused,
// ActivityOrgasmStart is the orgasm itself. See arousal.ts for how they're sequenced.
declare function ActivitySetArousal(character: any, progress: number): void;
declare function ActivityExpression(character: any, progress: number): void;
declare function ActivityOrgasmPrepare(character: any, bypass?: boolean): void;
declare function ActivityOrgasmStart(character: any): void;
// The orgasm window's length, which the chat-room overlay's progress bar divides by, and the
// sync that tells the room a character's OrgasmTimer/Progress (both in Scripts/Activity.js,
// read 2026-09-23). denial.ts uses them to cancel a pending orgasm cleanly.
declare let ActivityOrgasmGameTimer: number;
declare function ActivityChatRoomArousalSync(character: any): void;
/** BC's frame clock (Scripts/Game.js), milliseconds. Every orgasm timer is measured
 * against this rather than Date.now(). */
declare const CurrentTime: number;

// Character construction and rendering (Scripts/Character.js, Scripts/Drawing.js).
// CharacterLoadSimple makes a local-only CharacterType.SIMPLE character - documented in
// Character.js as "generally used internally and not to represent an actual in-game
// character". CharacterRefresh's second argument is Push: pass false to keep it off the
// server. DrawCharacter is the single funnel every screen uses to draw a body; see
// illusion.ts for why that matters.
declare function CharacterLoadSimple(characterId: string): any;
declare function CharacterRefresh(character: any, push?: boolean, refreshDialog?: boolean): void;
/** BC R132 Pose.js: how a pose change may happen. NEVER = 0 draws the kneel button "Blocked". */
// Struggling (R134 Struggle.js, ChatRoom.js), for struggle-watch.ts.
declare const StruggleProgress: number;
declare const StruggleProgressAuto: number;
declare const StruggleProgressStruggleCount: number;
declare const StruggleProgressCurrentMinigame: string;
declare const StruggleLockPickProgressCurrentTries: number;
declare const StruggleLockPickSet: boolean[] | null | undefined;
declare const ChatRoomStruggleData: any;
declare function StruggleStrengthGetDifficulty(C: any, PrevItem: any, NextItem: any): { auto: number; timer: number; difficulty: number };
declare const PoseChangeStatus: { NEVER: 0; NEVER_WITHOUT_AID: 1; ALWAYS_WITH_STRUGGLE: 2; ALWAYS: 3 };
// Character.js — rebuilds the cached C.Effect array from the character's appearance (via
// CharacterGetEffects). HasEffect and ActivityOrgasmPrepare read that CACHE, so after we splice
// an effect off our Emoticon carrier we must call this or BC keeps seeing the stale effect.
declare function CharacterLoadEffect(character: any): void;
// Character.js (R132) — 1 normal, 0.3 / 0.15 / 0 as her blind level rises; 1 in photo mode.
declare function CharacterGetDarkFactor(character: any, eyesOnly?: boolean): number;
declare function CharacterLoadCanvas(character: any): void;
declare function DrawCharacter(
	character: any,
	x: number,
	y: number,
	zoom: number,
	isHeightResizeAllowed?: boolean,
	drawCanvas?: any,
): void;

/** Font string for a given size, respecting the player's font-stack preference
 * (Scripts/Common.js). BC sets MainCanvas.font from this everywhere it draws text. */
declare function CommonGetFont(size: number | string): string;

/** Sends an emote to the room (ChatRoom.js). The one message type that renders arbitrary
 * text — Action and Activity look their Content up as a translation key first. Honours the
 * owner rule that can block emotes, which is why we call it rather than build the packet. */
declare function ChatRoomSendEmote(message: string): void;

// Inventory.js — the appearance-editing API. InventoryRemove cascades an asset's
// RemoveItemOnRemove list, so removing a dress takes its sub-items with it rather than
// leaving orphans; pass Refresh=false while looping and refresh once at the end.
declare function InventoryRemove(character: any, assetGroup: string, refresh?: boolean): void;
declare function InventoryGet(character: any, assetGroup: string): any;
// R134 Inventory.js: does the item (with its current option) carry this effect.
declare function DialogCanUnlock(C: any, item: any): boolean;
declare function InventoryItemHasEffect(item: any, effect?: string, checkProperties?: boolean): boolean;
// R133 Character.js: "Eyes" sets both eyes (it recurses into Eyes2); refuses an expression the group
// does not allow. See eyes.ts.
// R133 Inventory.js / Appearance.js, for taking an eye shadow off and putting it back (eyes.ts).
declare function CharacterAppearanceSetItem(character: any, group: string, asset: any, color?: any, difficulty?: number | null, memberNumber?: number | null): any;
declare function CharacterSetFacialExpression(character: any, group: string, expression: string | null, timer?: number, color?: string): void;
// Crafting.js — crafted descriptions may be stored UTF16-packed; Decode returns plain text.
declare const CraftingDescription: { Decode(description: string): string };

// Asset.js — turns a group/name pair back into the shared Asset definition (a lookup in
// AssetMap keyed `Group/Name`). Needed to rebuild an appearance item from stored identity,
// since the live Asset reference itself cannot be serialised. See illusion.ts.
declare function AssetGet(family: string, group: string, name: string): any;
declare function ExtendedItemInit(C: any, item: any, push?: boolean, refresh?: boolean): boolean;
declare function ExtendedItemSetOptionByRecord(C: any, item: any, record: Record<string, number> | null, options?: { push?: boolean; refresh?: boolean }): void;

// Leashing (ChatRoom.js, R133). ChatRoomLeashPlayer is the MemberNumber of whoever currently
// holds OUR leash, or null — a mutable page global BC sets from the HoldLeash handshake and
// clears when the holder leaves or disconnects. While it is non-null, ChatRoomCanLeave() is
// false, and ServerHandleLeashBeep follows only that member's beep. ChatRoomLeashList is the
// other end: the members WE hold, beeped by ChatRoomPingLeashedPlayers on every room join.
// CharacterRefreshLeash rebuilds the leash line after the state changes. See follow.ts.
declare let ChatRoomLeashPlayer: number | null;
declare let ChatRoomLeashList: number[];
declare function CharacterRefreshLeash(character: any): void;

// Vibrators (v1.25.0, feel-real.ts): BC's own vibrator tables and arousal steps, read behind typeof
// checks. Live R134 VibratorMode.js / Activity.js / Preference.js.
declare const VibratorModeDataLookup: Record<string, any> | undefined;
declare const VibratorModeUpdate: Record<string, (data: any, C: any, item: any, persistentData: any) => void> | undefined;
declare function ActivityFetishFactor(C: any): number;
declare function ActivityApplyEggFactor(C: any, factor: number): void;
declare function PreferenceGetZoneFactor(C: any, zone: string): number;
declare function PreferenceGetZoneOrgasm(C: any, zone: string): boolean;
declare function PreferenceArousalAtLeast(C: any, level: string): boolean;
declare const AssetGroup: any[] | undefined;
declare function ActivityEggFactor(C: any): number;

// Anonymous (v1.37.0, anonymous.ts): the chat line a reply quotes. ChatRoom.js.
declare function ChatRoomMessageGetById(id: string): HTMLElement | null;
// Anonymous on R134 (v1.44.1, anonymous.ts): a character's display name (Character.js), and the whisper
// target behind the chat box's "Whisper to ..." placeholder (ChatRoom.js).
declare function CharacterNickname(C: any): string;
declare function ChatRoomSetTarget(memberNumber: number): void;
declare let ChatRoomTargetMemberNumber: number;
// Anonymous labels (v1.45.0): BC's own placeholder word, "Someone" in English. Interface.js.
declare function InterfaceTextGet(key: string): string;
