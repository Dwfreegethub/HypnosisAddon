// ECHS tells the test bot its effects (v1.42.1). BC leaves item effects out of what other players
// get, so the bot asks with a state-query carrying `effects: true`. Each check says what failure
// looks like.
//   1. In the testing room, asked: the answer lists ECHS's effects (Freeze), and only ECHS's own.
//   2. Not asked: no effects field (every other state-query stays as it was).
// Outside the testing room it is never sent: gated on isTestingMode(), the same gate as every other
// test-only feature. Not checked here, because the harness pins testing mode on for every suite.
const BOT = 252905;
const emoticon = { Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", Nickname: "", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, Appearance: [emoticon] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: BOT, Name: "Bot" }];
globalThis.ChatRoomData = { Name: "Hypno Testing" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let sent = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m) sent.push({ to: data.Target, ...m });
};
globalThis.ChatRoomSendLocal = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { messaging, remote } = await import("./harness-bundle.mjs");
remote.installRemote({ hookFunction: () => {} });
const deliver = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const answer = (q) => { sent = []; deliver(BOT, { type: "state-query", version: "test-bot", ...q }); return sent.find((m) => m.type === "state-response" && m.to === BOT); };

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

console.log("1. testing room, asked");
check("  nothing held: an empty list, not a missing one (missing = an old ECHS)", answer({ effects: true })?.effects, []);
emoticon.Property.Effect = ["Freeze", "SomeoneElsesEffect"];
check("  frozen: Freeze is reported, another add-on's effect is not", answer({ effects: true })?.effects, ["Freeze"]);

console.log("2. not asked");
const plain = answer({});
check("  still answered", plain?.type, "state-response");
check("  no effects field", plain?.effects, undefined);

console.log(`\ntest-bot-effects: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
