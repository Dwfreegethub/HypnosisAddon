// A gagged hypnotist can't start an induction (v1.95.9, DW 2026-12-20). Failure looks like: a gagged
// hypnotist's request reaching the subject (one-on-one or a group call); the room not told she tried;
// the room told twice in a burst; an ungagged hypnotist stopped.
const ME = 1, KAY = 200, MOE = 300;
let canTalk = false;
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, CanTalk: () => canTalk, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: KAY, Name: "Kay" }, { MemberNumber: MOE, Name: "Moe" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m?.textContent ?? m));
let room = [];
globalThis.ChatRoomSendEmote = (m) => room.push(String(m));
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.InventoryGet = () => null;
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.CommandCombine = () => {};

const { session, group, badge, gagged } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const reset = () => { hidden = []; local = []; room = []; gagged.resetGagged(); };
badge.notePeer(KAY, { version: "1.95.9", hypnoEnabled: true });
badge.notePeer(MOE, { version: "1.95.9", hypnoEnabled: true });

reset();
check("gagged: the induction is not sent", [session.requestInduction(KAY), hidden.length], [false, 0]);
check("  the room sees her try, naming who", room.length === 1 && /^\*\*Missy tries to talk Kay under, but only muffled sounds make it past the gag\.$/.test(room[0]), true);
check("  and she is told", local.some((l) => /can't talk anyone under with a gag in/.test(l)), true);
session.requestInduction(KAY);
check("  trying again at once is not a second room line", room.length, 1);
check("  a later try is", gagged.announceGaggedTry("Kay", Date.now() + 11_000), true);

reset();
check("gagged: a group call is not sent", [/gag in/.test(group.callGroup()), hidden.length], [true, 0]);
check("  the room sees her try them all", /tries to talk the whole room under/.test(room[0] ?? ""), true);

reset();
canTalk = true;
check("ungagged: the induction goes out", [session.requestInduction(KAY), hidden.some((h) => h.to === KAY && h.type === "session-attempt")], [true, true]);
check("  and nothing is said to the room", room.length, 0);

console.log(`gagged: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
