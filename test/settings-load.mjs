// Saved settings, as they come back (v1.58.0). What players have stored must keep meaning what it meant.
//
//   1. Every setting picked from a list survives a save and a load, each option of it. Failure: an
//      update quietly puts someone's choice back to the default.
//   2. One that is not on its list is dropped, so the default governs again. Failure: junk from a
//      hand-edited or newer save drives the trance.
//   3. Picking something that is not on the list never stores it.
//   4. The old names of renamed options are still read.
//   5. settings.ts describes every one of them, whole: a new entry that forgets something fails here.
//   6. The settings screen's files keep to their roles: what the tabs share imports no tab.
import { readFileSync, readdirSync } from "node:fs";

let pass = 0, fail = 0;
const check = (name, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else {
		fail++;
		console.log(`MISMATCH ${name}: got ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
	}
};
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", Nickname: "", ExtensionSettings: {}, Appearance: [] };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.setTimeout = () => 0;
globalThis.document = { getElementById: () => null };

const { storage, menu, restoreShippedDefaults } = await import("./harness-bundle.mjs");
// This suite checks an empty save loads as what ECHS SHIPS with, so it runs with the shipped Trance Defaults (job19).
restoreShippedDefaults();
const { default: LZ } = await import("lz-string");
const saved = () => JSON.parse(LZ.decompressFromBase64(storage.exportSettings()));
const load = (change) => storage.importSettings(LZ.compressToBase64(JSON.stringify({ ...saved(), ...change })));

const { SETTINGS, getChoice, setChoice } = storage;
for (const x of SETTINGS.filter((s) => s.field)) {
	const keys = [...x.options.map((o) => o.key), ...(x.alsoValid ?? [])];
	check(`${x.key}: each option survives a save and a load`, keys.map((k) => (setChoice(x.key, k), load({}), getChoice(x.key))), keys);
	for (const junk of ["no such option", -7, null, {}]) {
		load({ [x.field]: junk });
		check(`${x.key}: ${JSON.stringify(junk)} in a save reads as the standard`, getChoice(x.key), x.standard);
	}
	setChoice(x.key, keys.at(-1));
	setChoice(x.key, "no such option");
	check(`${x.key}: what is not on the list is never stored`, getChoice(x.key), keys.at(-1));
}
// The ones saved some other way go through the same two functions.
for (const x of SETTINGS.filter((s) => !s.field)) {
	const keys = x.range ? [String(x.range.min), String(x.range.max)] : x.options.map((o) => o.key);
	check(`${x.key}: each option survives a save and a load`, keys.map((k) => (setChoice(x.key, k), load({}), getChoice(x.key))), keys);
}
const empty = LZ.compressToBase64(JSON.stringify({ version: "0.4.0", trust: [], features: {} }));
storage.importSettings(empty);
check("an empty save reads as every standard", SETTINGS.filter((x) => getChoice(x.key) !== x.standard).map((x) => x.key), []);

// --- 5. The entries themselves -------------------------------------------------------------------------
const twice = (list) => list.filter((v, i) => list.indexOf(v) !== i);
check("no two share a key, a control, or a place in the save", [twice(SETTINGS.map((x) => x.key)), twice(SETTINGS.map((x) => x.id)), twice(SETTINGS.map((x) => x.field).filter(Boolean))], [[], [], []]);
check("every standard is one of its options", SETTINGS.filter((x) => !x.range && !x.options.some((o) => o.key === x.standard)).map((x) => x.key), []);
// What a keyholder's v1.16.2 list had. Anything newer names its version, or an older ECHS's list changes.
const FIRST = ["maxAttempts", "inductionSeconds", "defaultStance", "awayStance", "toyMode", "toyScope", "deepestTier", "screenEffect", "tranceEyes", "tranceEyeColor", "pulseColor", "triggerScope", "triggerLifespan", "triggerDuration", "triggerDecay", "dropTriggers", "triggerView", "reportWithout", "trustDecay", "skillHonour"];
check("the first keyholder choices, in their order", SETTINGS.filter((x) => x.keyholder && !x.keyholder.since).map((x) => x.key), FIRST);
check("  a newer one says which version", SETTINGS.filter((x) => x.keyholder && x.keyholder.since && !/^\d+\.\d+\.\d+$/.test(x.keyholder.since)).map((x) => x.key), []);
const remote = menu.remoteChoices().map((c) => c.key);
check("  and they come last, oldest first", remote.slice(remote.indexOf("depthDefaults") + 1, remote.indexOf("depthDefaults") + 12), ["triggerSetMode", "triggerRemoval", "triggerProbe", "triggerClaim", "openToOthers", "fractionation", "chainSteps", "chainWait", "arousalStrength", "drugStrength", "lastingFor"]);
check("  a lesser key's off is one of the options", SETTINGS.filter((x) => x.keyholder && x.keyholder.off !== undefined && !x.options.some((o) => o.key === x.keyholder.off)).map((x) => x.key), []);
const drawn = [...menu.INDUCTION_DROPDOWNS, ...menu.TRANCE_DROPDOWNS, ...menu.TRIGGER_DROPDOWNS, ...menu.GENERAL_DROPDOWNS];
check("every dropdown says what each choice means", drawn.flatMap((r) => r.options.filter((o) => (r.set(o.key), !r.caption())).map((o) => `${r.id} ${o.key}`)), []);
storage.importSettings(empty);

load({ toyScope: "whitelist", triggerScope: "whitelist", friendsRung: undefined });
check("from before the Friends rung: whitelist meant friends", [storage.getToyScope(), storage.getTriggerScope()], ["friends", "friends"]);
// A take-over before v1.61.2 left a word's reactions with its old planter.
const kept = { actions: [], installedAt: 1, plantedDepth: 60, plantedChemical: false, reinforcedAt: 1, firings: 0 };
load({ triggers: [
	{ ...kept, key: "velvet", phrase: "velvet", installedBy: 7, installedByName: "Rei" },
	{ ...kept, key: "react-8-1-0", phrase: "", fireOn: "act", act: "grope", gate: "velvet", installedBy: 8, installedByName: "Ella" },
	{ ...kept, key: "react-8-1-1", phrase: "", fireOn: "act", act: "grope", gate: "gone", installedBy: 8, installedByName: "Ella" },
] });
check("a reaction follows its word's planter, and goes when the word has gone", storage.listTriggers().map((t) => [t.key, t.installedBy, t.installedByName]), [["velvet", 7, "Rei"], ["react-8-1-0", 7, "Rei"]]);

load({ tranceEyes: "HeartPink" });
check("v1.10.0's pink hearts are Hearts", storage.getTranceEyes(), "Heart");

const imports = (f) => [...readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8").matchAll(/^(?:import|\}) .*from "\.\/([\w-]+)"/gm)].map((m) => m[1]);
check("what the tabs share imports no tab, nor the screen", imports("menu-parts").filter((m) => /^menu/.test(m)), []);
const parts = readdirSync(new URL("../src/", import.meta.url)).filter((f) => /^menu-.*\.ts$/.test(f)).map((f) => f.slice(0, -3));
check("no tab imports the screen", parts.filter((f) => imports(f).includes("menu")), []);

console.log(`settings-load: ${pass}/${pass + fail} passed`);
process.exitCode = fail ? 1 : 0;
