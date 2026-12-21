// What is on her now, as chips in her hypnotist's popup (v1.96.0, DW 2026-12-20). Failure looks like: a
// chip whose click types a line that doesn't release what it names; an effect with a release getting no
// chip; a moment (no release) getting one; a rule's chip naming the wrong word; an older ECHS's update
// (no onNow) or a bad one drawing a row.
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const { onNow, popupSuggest, rules } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const items = popupSuggest.suggestCategories().flatMap((c) => c.items);
const byId = new Map(items.map((i) => [i.id, i]));

// Every effect a popup release lifts gets a chip, and the chip types a line of that release.
const lifted = [...new Set(items.filter((i) => i.release).flatMap((i) => i.releaseOf ?? []))].filter((id) => byId.has(id) && !id.startsWith("x-rule") && id !== "x-mantra");
let missing = [], wrong = [];
for (const id of lifted) {
	const [chip] = onNow.onNowChips([id], items);
	if (!chip) { missing.push(id); continue; }
	if (!chip.release.releaseOf.includes(id) || chip.phrase !== chip.release.phrase) wrong.push(id);
}
check(`every lifted effect (${lifted.length}) gets a chip`, missing, []);
check("  each chip types a release of what it names", wrong, []);

// A moment: something no release lists.
const moment = items.find((i) => !i.release && !items.some((r) => r.releaseOf?.includes(i.id)));
check(`a moment (${moment?.id}) gets no chip`, onNow.onNowChips([moment.id], items).length, 0);
check("an unknown id gets no chip", onNow.onNowChips(["nope"], items).length, 0);

// Speech rules: the word, in a wording her ECHS reads as that rule's release.
const [must] = onNow.onNowChips([rules.ruleActionId("must", "Mistress")], items);
check("must rule: chip names the word", must?.label, 'must say "Mistress"');
check("  its line releases that rule", rules.parseRuleRelease(`Missy, ${must?.phrase}`), { kind: "must", text: "Mistress" });
const [ban] = onNow.onNowChips([rules.ruleActionId("ban", "no")], items);
check("ban rule: chip names the word", ban?.label, `can't say "no"`);
check("  its line releases that rule", rules.parseRuleRelease(`Missy, ${ban?.phrase}`), { kind: "ban", text: "no" });
const [mantra] = onNow.onNowChips(["mantra"], items);
check("the mantra gets a chip", mantra?.label, "the mantra");

// Two things one release lifts share one chip; order is hers.
const pair = lifted.map((id) => onNow.onNowChips([id], items)[0]).filter(Boolean);
const shared = pair.find((c, i) => pair.findIndex((d) => d.phrase === c.phrase) !== i);
if (shared) {
	const ids = lifted.filter((id) => onNow.onNowChips([id], items)[0]?.phrase === shared.phrase).slice(0, 2);
	check("two things one release lifts: one chip", onNow.onNowChips(ids, items).length, 1);
}

// The trance's own holds (v1.96.1).
const tr = onNow.onNowChips(["trance", "trance-still+full"], items).map((c) => [c.label, c.phrase]);
check("the trance: in trance types wake up; its freeze types walk with me", tr, [["in trance", "wake up"], ["can't move, no one else can move them", "walk with me"]]);
check("a freeze from a suggestion types you can move again", onNow.onNowChips(["held:freeze"], items).map((c) => c.phrase), ["you can move again"]);

// Every hold read live (v1.96.2): each named, each release line real, the ones nothing lifts shown plain.
const held = ["wardrobe", "denial", "follow", "stay", "anonymous", "forget", "pet", "must-say", "pose", "self-touch", "silence", "sight", "fade", "numb", "hearing", "veiled", "illusion", "untold-clothing", "untold-bondage", "untold-activity"];
const plain = new Set(["forget", "pet", "fade"]);
const bad = held.filter((h) => { const [c] = onNow.onNowChips([`held:${h}`], items); return !c || (plain.has(h) ? !!c.release : !c.release || !c.release.release); });
check("every live hold gets a chip: a release where one exists, plain where none", bad, []);
const four = onNow.onNowChips(["trance-still", "held:silence", "held:illusion", "held:wardrobe"], items).map((c) => [c.label, c.phrase]);
check("DW's four: can't move, can't speak, clothes look unchanged, can't change clothes", four, [["can't move", "walk with me"], ["can't speak", "you can speak again"], ["clothes look unchanged", "look at yourself"], ["can't change clothes", "you can change your clothes"]]);
check("said and held the same thing: one chip", onNow.onNowChips(["speech-block", "held:silence"], items).length, 1);

// The wire.
check("no onNow (older ECHS): null", onNow.readOnNow(undefined), null);
check("a bad list: null", onNow.readOnNow([1, 2]), null);
check("too long a list: null", onNow.readOnNow(Array(41).fill("a")), null);
check("a good list comes through", onNow.readOnNow(["pose-kneel"]), ["pose-kneel"]);
onNow.registerOnNow(() => ["a", "x".repeat(70), "b"]);
check("her side drops an over-long id", onNow.onNowList(), ["a", "b"]);

console.log(`on-now: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
