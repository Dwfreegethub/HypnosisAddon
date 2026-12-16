// Saved settings, as they come back (v1.58.0). What players have stored must keep meaning what it meant.
//
//   1. Every setting picked from a list survives a save and a load, each option of it. Failure: an
//      update quietly puts someone's choice back to the default.
//   2. One that is not on its list is dropped, so the default governs again. Failure: junk from a
//      hand-edited or newer save drives the trance.
//   3. Picking something that is not on the list never stores it.
//   4. The old names of renamed options are still read.
//   5. The settings screen's files keep to their roles: what the tabs share imports no tab.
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

const { storage } = await import("./harness-bundle.mjs");
const { default: LZ } = await import("lz-string");
const saved = () => JSON.parse(LZ.decompressFromBase64(storage.exportSettings()));
const load = (change) => storage.importSettings(LZ.compressToBase64(JSON.stringify({ ...saved(), ...change })));

// [field, its options, get, set, what nothing chosen reads as]
const CHOICES = [
	["tranceEyes", storage.TRANCE_EYES, storage.getTranceEyes, storage.setTranceEyes, ""],
	["tranceEyeColor", storage.TRANCE_EYE_COLORS, storage.getTranceEyeColor, storage.setTranceEyeColor, ""],
	["triggerView", storage.TRIGGER_VIEWS, storage.getTriggerView, storage.setTriggerView, "full"],
	["skillHonour", storage.SKILL_HONOUR_RUNGS, storage.getSkillHonour, storage.setSkillHonour, "floored"],
	["deepestTier", storage.DEEPEST_TIERS, storage.getDeepestTier, storage.setDeepestTier, "entranced"],
	["defaultStance", storage.DEFAULT_STANCES, storage.getDefaultStance, storage.setDefaultStance, "prompt"],
	["awayStance", storage.AWAY_STANCES, storage.getAwayStance, storage.setAwayStance, "refuse"],
	["toyScope", storage.TOY_SCOPES, storage.getToyScope, storage.setToyScope, "lovers"],
	["reportWithout", storage.REPORT_WITHOUT, storage.getReportWithout, storage.setReportWithout, "off"],
	["pulseColor", storage.PULSE_COLORS, storage.getPulseColor, storage.setPulseColor, "pink"],
	["triggerSetMode", storage.TRIGGER_SET_MODES, storage.getTriggerSetMode, storage.setTriggerSetMode, "ask"],
	["triggerRemoval", storage.TRIGGER_REMOVALS, storage.getTriggerRemoval, storage.setTriggerRemoval, "legacy"],
	["triggerProbe", storage.TRIGGER_PROBES, storage.getTriggerProbe, storage.setTriggerProbe, "yes"],
	["triggerClaim", storage.TRIGGER_PROBES, storage.getTriggerClaim, storage.setTriggerClaim, "yes"],
	["openToOthers", storage.OPEN_TO_OTHERS, storage.getOpenToOthers, storage.setOpenToOthers, "no"],
	["fractionation", storage.ON_OFF, storage.getFractionation, storage.setFractionation, "on"],
	["chainStepLimit", storage.CHAIN_STEP_LIMITS, storage.getChainStepLimit, storage.setChainStepLimit, "max"],
	["chainWaitLimitMinutes", storage.CHAIN_WAIT_LIMITS, storage.getChainWaitLimit, storage.setChainWaitLimit, "max"],
	["dropTriggers", storage.DROP_MODES, storage.getDropMode, storage.setDropMode, "off"],
	["decayRate", storage.DECAY_RATES, storage.getDecayRate, storage.setDecayRate, "never"],
	["triggerDecayRate", storage.DECAY_RATES, storage.getTriggerDecayRate, storage.setTriggerDecayRate, "never"],
];
for (const [field, list, get, set, standard] of CHOICES) {
	const keys = list.map((o) => o.key);
	check(`${field}: each option survives a save and a load`, keys.map((k) => (set(k), load({}), get())), keys);
	for (const junk of ["no such option", 7, null, {}]) {
		load({ [field]: junk });
		check(`${field}: ${JSON.stringify(junk)} in a save reads as the default`, get(), standard);
	}
	set(keys.at(-1));
	set("no such option");
	check(`${field}: what is not on the list is never stored`, keys.includes(get()), true);
}
load({ toyScope: "whitelist", triggerScope: "whitelist", friendsRung: undefined });
check("from before the Friends rung: whitelist meant friends", [storage.getToyScope(), storage.getTriggerScope()], ["friends", "friends"]);
load({ tranceEyes: "HeartPink" });
check("v1.10.0's pink hearts are Hearts", storage.getTranceEyes(), "Heart");

const imports = (f) => [...readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8").matchAll(/^(?:import|\}) .*from "\.\/([\w-]+)"/gm)].map((m) => m[1]);
check("what the tabs share imports no tab, nor the screen", imports("menu-parts").filter((m) => /^menu/.test(m)), []);
const parts = readdirSync(new URL("../src/", import.meta.url)).filter((f) => /^menu-.*\.ts$/.test(f)).map((f) => f.slice(0, -3));
check("no tab imports the screen", parts.filter((f) => imports(f).includes("menu")), []);

console.log(`settings-load: ${pass}/${pass + fail} passed`);
process.exitCode = fail ? 1 : 0;
