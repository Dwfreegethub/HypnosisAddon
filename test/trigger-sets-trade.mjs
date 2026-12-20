// Trigger sets, part 2 (v1.28.0; DW 2026-11-28): teaching and learning sets between players, "Both
// ways", and "You do not automaticly learn everything"; and the settings screen's Sets tab (a list:
// lines, rename, forget; DW: "I was not thinking of the settings to be a full editor").
//
// Failure looks like: a set kept without her choosing to learn it; a set nobody asked for kept; the
// box with no way to read the lines; who taught us sent on with a set; a set offered to an ECHS too old
// to understand it; a same-named set overwritten; a teacher or asker not told the answer; their list
// sent with more than names and sizes; forget in one click; a rename onto a taken name.
const ME = 1, KAY = 200, OLD = 300;
const makeEl = (tag) => ({
	tagName: tag.toUpperCase(), id: "", className: "", style: {}, children: [], parent: null, listeners: {}, type: "",
	_text: "",
	get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); },
	set textContent(v) { this.children = []; this._text = String(v); },
	appendChild(k) { k.parent = this; this.children.push(k); return k; },
	remove() { if (this.parent) { this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } },
	addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
	click() { for (const fn of this.listeners.click ?? []) fn({ type: "click" }); },
});
const body = makeEl("body");
const walk = (n, id) => { if (n.id === id) return n; for (const c of n.children) { const f = walk(c, id); if (f) return f; } return null; };
globalThis.document = { body, createElement: makeEl, getElementById: (id) => (id === "TextAreaChatLog" ? {} : walk(body, id)) };
globalThis.Player = { MemberNumber: ME, Name: "Rei", ExtensionSettings: {}, IsPlayer: () => true, Appearance: [] };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: KAY, Name: "Kay" }, { MemberNumber: OLD, Name: "Oldie" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const { triggerSets: T, storage, messaging, badge, ask, menu } = await import("./harness-bundle.mjs");
T.installTriggerSets({ hookFunction: () => {} });
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const deliver = async (from, message) => { messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] }); await settle(); };
const box = () => document.getElementById(ask.ASK_ID);
const title = () => (box() ? box().children[0].textContent : null);
const button = (label) => { const find = (n) => (n.tagName === "BUTTON" && n.textContent === label ? n : n.children.map(find).find(Boolean)); return box() ? find(box()) : null; };
const click = async (label) => { button(label).click(); await settle(); };
const lastTo = (who, type) => hidden.filter((h) => h.to === who && (!type || h.type === type)).at(-1) ?? null;

badge.notePeer(KAY, { type: "state-response", version: "1.28.0" });
badge.notePeer(OLD, { type: "state-response", version: "1.26.0" });
const mine = { name: "Pet Kit", madeAt: 5, triggers: [{ label: '"sleepy time"', lines: ["your trigger word is sleepy time", "you cannot move", "remember trigger"] }, { label: "whenever {me} speaks, kneel", lines: ["whenever {me} speaks, kneel", "remember trigger"] }] };
storage.saveTriggerSet(mine);

// --- teaching ours ---
check("Kay can be taught; an older ECHS cannot", [T.canTrade(KAY), T.canTrade(OLD)], [true, false]);
check("  teaching the older one is refused, saying why", T.teachSet("Pet Kit", OLD), "Oldie's ECHS is too old to learn sets (needs v1.28.0).");
check("  and nothing was sent", hidden.length, 0);
check("teaching Kay offers it", T.teachSet("pet kit", KAY), null);
const offer = lastTo(KAY, "set-offer");
check("  the whole set goes, its words", [offer.set.name, offer.set.triggers.length, offer.from], ["Pet Kit", 2, "Rei"]);
await deliver(KAY, { type: "set-offer-answer", name: "Pet Kit", answer: "learned" });
check("  the teacher is told", local.at(-1), '[Kay learned it: "Pet Kit".]');
await deliver(KAY, { type: "set-offer-answer", name: "Pet Kit", answer: "declined" });
check("  or that they said no", local.at(-1), '[Kay said no thanks: "Pet Kit".]');
await deliver(KAY, { type: "set-offer-answer", name: "Pet Kit", answer: "learned", review: true });
check("  a bot that keeps sets to be checked says so", local.at(-1), '[Kay kept "Pet Kit". Once it has been checked, anyone can learn it from them.]');

// --- being taught ---
const doll = { name: "Sleepy Doll", madeAt: 9, triggers: [{ label: '"doll"', lines: ["your trigger word is doll", "you cannot speak", "remember trigger"] }] };
hidden = [];
await deliver(KAY, { type: "set-offer", set: doll, from: "Kay" });
check("an offer asks her: Learn it / View lines / No thanks", [title(), !!button("Learn it"), !!button("View lines"), !!button("No thanks")], ["Kay offers to teach you a set of triggers", true, true, true]);
check("  nothing is kept yet", storage.findTriggerSet("Sleepy Doll"), undefined);
await click("View lines");
check("View lines shows its lines in the box", /your trigger word is doll/.test(box().textContent), true);
check("  and does not answer", [!!box(), hidden.length], [true, 0]);
await click("No thanks");
check("No thanks keeps nothing, and says so to Kay", [storage.findTriggerSet("Sleepy Doll"), lastTo(KAY)?.answer], [undefined, "declined"]);
await deliver(KAY, { type: "set-offer", set: doll, from: "Kay" });
await click("Learn it");
const learned = storage.findTriggerSet("Sleepy Doll");
check("Learn it keeps it, noting who taught it", [learned?.from, learned?.triggers[0].lines], ["Kay", doll.triggers[0].lines]);
check("  Kay is told", lastTo(KAY)?.answer, "learned");
check("  and she is told", local.at(-1), '[You learned "Sleepy Doll" from Kay.]');
await deliver(KAY, { type: "set-offer", set: { ...doll }, from: "Kay" });
await click("Learn it");
check("the same name again is kept beside it, not over it", storage.listTriggerSets().map((s) => s.name), ["Pet Kit", "Sleepy Doll", "Sleepy Doll (from Kay)"]);
await deliver(KAY, { type: "set-offer", set: { name: "", triggers: [] } });
check("a set that can't be read is turned down", lastTo(KAY)?.answer, "invalid");
// Teaching on what we learned never sends who taught us.
T.teachSet("Sleepy Doll", KAY);
check("teaching on a learned set leaves out who taught us", "from" in lastTo(KAY, "set-offer").set, false);

// --- learning by asking ---
hidden = [];
check("ask Kay which sets they know", T.askSetList(KAY), null);
check("  asked", lastTo(KAY)?.type, "set-list-ask");
check("  while waiting it says so", T.theirSetList(KAY)?.sets, null);
await deliver(KAY, { type: "set-list", sets: [{ name: "Bimbo", count: 3 }, { name: "", count: 1 }, "junk"] });
check("their list: names and sizes", T.theirSetList(KAY)?.sets, [{ name: "Bimbo", count: 3 }]);
check("ask for one", T.requestSet(KAY, "Bimbo"), null);
check("  asked by name", [lastTo(KAY)?.type, lastTo(KAY)?.name], ["set-request", "Bimbo"]);
const bimbo = { name: "Bimbo", triggers: [{ label: '"giggle"', lines: ["your trigger word is giggle", "you giggle", "remember trigger"] }] };
await deliver(KAY, { type: "set-give", name: "Other", set: { ...bimbo, name: "Other" }, from: "Kay" });
check("a set nobody asked for is not kept", storage.findTriggerSet("Other"), undefined);
await deliver(KAY, { type: "set-give", name: "Bimbo", set: bimbo, from: "Kay" });
check("the one asked for is kept", storage.findTriggerSet("Bimbo")?.from, "Kay");
await deliver(KAY, { type: "set-give", name: "Bimbo", set: bimbo, from: "Kay" });
check("  once: sent again, it is not kept twice", storage.listTriggerSets().filter((s) => s.name.startsWith("Bimbo")).length, 1);
T.requestSet(KAY, "Nope");
await deliver(KAY, { type: "set-give", name: "Nope", refused: "they said no" });
check("a no is said", local.at(-1), '[Kay did not teach you "Nope": they said no.]');
T.requestSet(KAY, "Kitten");
await deliver(KAY, { type: "set-give", name: "Kitten", set: { ...bimbo, name: "Kitten" }, from: "Kay", madeBy: "  Jo   Ann " });
check("a set passed on by a bot credits who made it", [storage.findTriggerSet("Kitten")?.from, local.at(-1)], ["Kay, made by Jo Ann", '[You learned "Kitten" from Kay (made by Jo Ann).]']);
check("an older ECHS is not asked", T.askSetList(OLD), "Oldie's ECHS is too old to teach sets (needs v1.28.0).");

// --- being asked ---
hidden = [];
await deliver(KAY, { type: "set-list-ask" });
check("asked what we know: names and sizes only", lastTo(KAY, "set-list")?.sets?.[0], { name: "Pet Kit", count: 2 });
await deliver(KAY, { type: "set-request", name: "Pet Kit" });
check("asked for one: Teach / No, with its lines to read", [title(), !!button("Teach"), !!button("No"), !!button("View lines")], ['Kay asks to learn your set "Pet Kit"', true, true, true]);
await click("No");
check("  No sends no set", [lastTo(KAY)?.type, lastTo(KAY)?.refused, "set" in (lastTo(KAY) ?? {})], ["set-give", "they said no", false]);
await deliver(KAY, { type: "set-request", name: "Pet Kit" });
await click("Teach");
check("  Teach sends it", lastTo(KAY)?.set?.triggers?.length, 2);
await deliver(KAY, { type: "set-request", name: "Missing" });
check("asked for one we don't know: no, saying why", lastTo(KAY)?.refused, "they don't know a set by that name any more");

// --- the Sets tab ---
check("a row says where it came from", [menu.setRowText(storage.findTriggerSet("Pet Kit"), 1), menu.setRowText(storage.findTriggerSet("Bimbo"), 4)], ["1. Pet Kit · 2 triggers · recorded by you", "4. Bimbo · 1 trigger · learned from Kay"]);
check("its lines, {me} as the planter", menu.setDetailLines(mine), ['1. "sleepy time"', "      your trigger word is sleepy time", "      you cannot move", "      remember trigger", "2. whenever [planter] speaks, kneel", "      whenever [planter] speaks, kneel", "      remember trigger"]);
check("rename onto a taken name is refused", menu.renameSetAt(1, "bimbo"), 'You already have a set called "Bimbo".');
check("rename", [menu.renameSetAt(1, "  Good Pet "), storage.listTriggerSets()[0].name], ['Renamed to "Good Pet".', "Good Pet"]);
check("forget asks for a second click", [menu.clickForgetSet(1, 1000), storage.listTriggerSets().length], ['Click Forget again within 5 seconds to forget "Good Pet".', 5]);
check("  the second forgets it", [menu.clickForgetSet(1, 2000), storage.findTriggerSet("Good Pet")], ['Forgot the set "Good Pet".', undefined]);
check("  a second click too late only asks again", [menu.clickForgetSet(1, 3000), menu.clickForgetSet(1, 9000).startsWith("Click Forget again")], ['Click Forget again within 5 seconds to forget "Sleepy Doll".', true]);

console.log(`trigger-sets-trade: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
