// The two saved copies, the account's and this device's backup, when one of them is missing or damaged (v1.66.4).
// Each case is a fresh copy of the bundle, as a page load is.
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
const KEY = "HypnosisAddon", BACKUP = "HypnosisAddon_Backup_1";
const DAY = 86_400_000;
const rei = (more = {}) => ({ memberId: 7, memberName: "Rei", interactions: 100, lastUpdated: Date.now(), ...more });
const save = (more = {}) => ({ version: "0.4.0", experience: 40, trust: [rei()], features: { hypnoEnabled: true }, ...more });
let full = false, syncs = 0, n = 0;
globalThis.setTimeout = () => 0;
globalThis.ServerPlayerExtensionSettingsSync = () => syncs++;
console.warn = () => {};
async function load({ account, backup, member = 1 }) {
	const d = backup === undefined ? {} : { [BACKUP]: backup };
	full = false;
	globalThis.localStorage = { _d: d, getItem: (k) => d[k] ?? null, setItem(k, v) { if (full) throw new Error("QuotaExceededError"); d[k] = v; }, removeItem: (k) => delete d[k] };
	globalThis.Player = { MemberNumber: member, Name: "Missy", ExtensionSettings: account === undefined ? {} : { [KEY]: account }, Appearance: [] };
	globalThis.ChatRoomCharacter = [Player];
	return (await import(`./harness-bundle.mjs?copy=${n++}`)).storage;
}
const people = (s) => s.listTrust().length;

// --- the account has nothing, the backup does ------------------------------------------------------------
// The popup reads settings on the login screen. Failure: 0 people, and the next save wipes the backup.
let s = await load({ backup: enc(save()), member: null });
s.getFeatures();
check("before login there is nothing to read", people(s), 0);
Player.MemberNumber = 1;
check("read too early: the backup is still found after login", people(s), 1);
s.setFeature("postureControl", true);
check("  and the next save keeps it", dec(localStorage._d[BACKUP]).trust.length, 1);
check("  with nothing to tell her", s.takeLoadProblem(), "");
s = await load({ member: null });
s.getFeatures();
Player.MemberNumber = 1;
check("a fresh install: defaults, nothing to tell her", [people(s), s.takeLoadProblem()], [0, ""]);

// --- the account's copy is damaged -----------------------------------------------------------------------
for (const [how, account] of [["cut short", enc(save()).slice(0, 60)], ["not a save", enc([1])], ["not ours at all", "@@@"]]) {
	s = await load({ account, backup: enc(save()) });
	check(`${how}: the backup is used`, people(s), 1);
	s.setFeature("postureControl", true);
	check("  it is what the account gets next", dec(Player.ExtensionSettings[KEY]).trust.length, 1);
	check("  and she is told, once", [/backup on this device was used/.test(s.takeLoadProblem()), s.takeLoadProblem()], [true, ""]);
}
s = await load({ account: "@@@" });
check("no backup either: defaults, and she is told", [people(s), /no backup/.test(s.takeLoadProblem())], [0, true]);
s = await load({ account: enc(save()), backup: enc(save({ trust: [] })) });
check("a good account copy wins over the backup", [people(s), s.takeLoadProblem()], [1, ""]);

// --- one bad entry -----------------------------------------------------------------------------------------
const messy = save({ trust: [null, 5, { memberName: "no number" }, rei()], triggers: [null] });
s = await load({ account: enc(messy) });
check("a bad entry goes, the rest stays", [s.getFeatures().hypnoEnabled, people(s), s.listTriggers().length], [true, 1, 0]);
check("  the same by import", [s.importSettings(enc(messy)).ok, people(s)], [true, 1]);

// --- a full browser ---------------------------------------------------------------------------------------
s = await load({ account: enc(save()) });
s.getFeatures();
full = true;
syncs = 0;
// Failure: it throws, and the account never hears of the change.
s.setFeature("postureControl", true);
s.flushAccountSync();
check("no room for the backup: the account still gets the change", [syncs, dec(Player.ExtensionSettings[KEY]).features.postureControl], [1, true]);

// --- trust fading after time away ---------------------------------------------------------------------------
const away = save({ decayRate: "typical", trust: [rei({ lastUpdated: Date.now() - 30 * DAY })] });
s = await load({ account: enc(away) });
s.addInteractions(7, "Rei", 1);
// Failure: 101, the month forgotten because they spoke before anything looked.
check("a month away is charged before their first line counts", Math.round(s.getTrust(7).interactions), 41);
s = await load({ account: enc({ ...away, decayRate: "never" }) });
s.addInteractions(7, "Rei", 1);
check("  and not at all when fading is off", s.getTrust(7).interactions, 101);

console.log(`saved-copies: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
