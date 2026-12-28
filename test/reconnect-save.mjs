// Reconnecting in a page left open, after playing somewhere else (v1.66.5). BC does not read the account again on a
// reconnect, so this page's old settings went over the newer ones with its next save.
// LoginResponse is BC's, cut down to what matters here: on a reconnect Player keeps what it had.
import { createRequire } from "node:module";
const LZ = createRequire(import.meta.url)("lz-string");
const enc = (o) => LZ.compressToBase64(JSON.stringify(o));
const dec = (b) => JSON.parse(LZ.decompressFromBase64(b));

let pass = 0, fail = 0;
const check = (name, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else {
		fail++;
		console.log(`MISMATCH ${name}: got ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
	}
};
const KEY = "HypnosisAddon", BACKUP = "HypnosisAddon_Backup_1", HYP = 246108;
const person = (memberId) => ({ memberId, memberName: `P${memberId}`, interactions: 100, lastUpdated: Date.now() });

let timers = [], local = [], account, online = true, n = 0;
globalThis.setTimeout = (fn) => timers.push(fn);
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
console.warn = () => {};
globalThis.CurrentTime = 1_000_000;
globalThis.Asset = [];
for (const f of ["CharacterLoadEffect", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose", "ServerSend", "ChatRoomSendEmote"]) globalThis[f] = () => {};
globalThis.ChatRoomData = null;
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
// The server: it keeps what reaches it, and nothing does while the connection is down.
globalThis.ServerPlayerExtensionSettingsSync = (key) => { if (online) account = Player.ExtensionSettings[key]; };
const frame = () => { const t = timers; timers = []; t.forEach((fn) => fn()); };

/** A page open on her account, and the hook on BC's LoginResponse. */
async function page(save) {
	account = save;
	online = true;
	timers = [];
	local = [];
	const d = {};
	globalThis.localStorage = { _d: d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => delete d[k] };
	globalThis.RelogData = null;
	globalThis.Player = {
		MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: save ? { [KEY]: save } : {}, Appearance: [], Effect: [],
		ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0 }, IsPlayer: () => true, HasEffect: () => false, GetPronouns: () => "SheHer",
	};
	globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
	const m = await import(`./harness-bundle.mjs?reconnect=${n++}`);
	let hook;
	m.relogin.installRelog({ hookFunction: (name, _p, fn) => { if (name === "LoginResponse") hook = fn; } });
	m.storage.getFeatures();
	const login = (C) => hook([C], () => "BC's own");
	return {
		...m, login,
		drop() { online = false; globalThis.RelogData = { Screen: "ChatSearch" }; },
		back() { online = true; return login({ MemberNumber: 1, Name: "Missy", ExtensionSettings: account ? { [KEY]: account } : {} }); },
	};
}
const ids = (s) => s.listTrust().map((t) => t.memberId).sort();
const base = { version: "0.4.0", experience: 40, trust: [person(7)], features: { hypnoEnabled: true, undressControl: true } };

// --- played somewhere else in between ------------------------------------------------------------------
let p = await page(enc(base));
p.drop();
account = enc({ ...base, experience: 60, trust: [person(7), person(8)] });
check("BC's own LoginResponse still answers", p.back(), "BC's own");
// Failure: [7], and the next save loses person 8 for good.
check("the other device's person is here", ids(p.storage), [7, 8]);
p.storage.setFeature("postureControl", true);
frame();
check("  and the next save keeps them, on the account", dec(account).trust.length, 2);
check("  with her experience from there", dec(account).experience, 60);
check("  and in this device's backup", dec(localStorage._d[BACKUP]).trust.length, 2);

// --- nobody played anywhere else ---------------------------------------------------------------------------
p = await page(enc(base));
p.storage.addInteractions(9, "Nine", 5);
frame();
p.drop();
p.back();
check("nothing new on the account: nothing changes", [ids(p.storage), timers.length], [[7, 9], 0]);

// A save lost with the connection: the account has this page's own older copy. Failure: person 9 is gone.
for (const [how, first] of [["what it loaded", false], ["what it sent before", true]]) {
	p = await page(enc(base));
	if (first) { p.storage.addInteractions(10, "Ten", 5); frame(); }
	p.drop();
	p.storage.addInteractions(9, "Nine", 5);
	frame();
	p.back();
	check(`the account has ${how}: this page's copy stands`, ids(p.storage).includes(9), true);
	frame();
	check("  and is sent again", dec(account).trust.some((t) => t.memberId === 9), true);
}

// --- nothing usable on the account --------------------------------------------------------------------------
for (const [how, raw] of [["nothing", undefined], ["a damaged save", "@@@"]]) {
	p = await page(enc(base));
	p.storage.setFeature("postureControl", true);
	frame();
	p.drop();
	account = raw;
	p.back();
	frame();
	check(`${how} on the account: this page's copy stands and is sent`, [ids(p.storage), dec(account).trust.length], [[7], 1]);
}

// --- a trance still running here -------------------------------------------------------------------------------
p = await page(enc(base));
p.session.installSession();
p.session.forceTrance(HYP, 80);
p.storage.setEyesSaved({ at: 2, eyes: { Eyes: { color: "#000000", expression: null } } });
p.drop();
account = enc({ ...base, trust: [person(7), person(8)] });
p.back();
check("the trance goes on, and her real eyes are still known", [p.session.isSessionLive(), p.storage.getEyesSaved()?.at], [true, 2]);
p.drop();
account = enc({ ...base, features: { hypnoEnabled: false } });
p.back();
// Failure: she stays under with hypnosis off.
check("hypnosis switched off there: it ends here", [p.storage.getFeatures().hypnoEnabled, p.session.isSessionLive()], [false, false]);

// --- not a reconnect, or not her -----------------------------------------------------------------------------------
p = await page(enc(base));
const other = enc({ ...base, trust: [] });
p.login({ MemberNumber: 1, Name: "Missy", ExtensionSettings: { [KEY]: other } });
check("a first login is left to BC", ids(p.storage), [7]);
p.drop();
p.login("InvalidNamePassword");
check("a wrong password changes nothing", ids(p.storage), [7]);
p.login({ MemberNumber: 2, Name: "Ann", ExtensionSettings: { [KEY]: other } });
check("another account's settings are never taken", ids(p.storage), [7]);

// --- nearly too big to save (v1.107.0) ---------------------------------------------------------------------
// Failure: never told, told at every save, told when there is no chat to see it, or a save held back.
let seed = 1;
const noise = (n) => Array.from({ length: n }, () => String.fromCharCode(33 + ((seed = (seed * 48271) % 2147483647) % 90))).join("");
const full = () => local.filter((l) => /nearly too big/.test(l)).length;
const change = (on) => { p.storage.setFeature("postureControl", on); frame(); };
p = await page(enc(base));
change(true);
check("ordinary settings: nothing said", full(), 0);
p = await page(enc({ ...base, trust: [{ ...person(7), memberName: noise(130_000) }] }));
globalThis.ServerPlayerIsInChatRoom = () => false;
change(true);
check("outside a room: not said yet", [account.length > 120_000, full()], [true, 0]);
globalThis.ServerPlayerIsInChatRoom = () => true;
change(false);
check("in a room: told once, with what to do", [full(), local.some((l) => /forget triggers/.test(l))], [1, true]);
change(true);
check("  not again this login, and it still saves", [full(), dec(account).features.postureControl, dec(account).trust[0].memberName.length], [1, true, 130_000]);

console.log(`reconnect-save: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
