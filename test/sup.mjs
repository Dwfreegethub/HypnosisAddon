globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: {} };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
const registered = [];
globalThis.ChatRoomRegisterMessageHandler = (h) => registered.push(h);
// BC's own handler list, as far as the skip predicate is concerned. Both entries really do
// sit at Priority 210 in ChatRoom.js, which is exactly why the predicate matches on the
// Description instead: skipping by priority would take the kneel message with it.
globalThis.ChatRoomMessageHandlers = [
  { Description: "Handle stimulation events", Priority: 210 },
  { Description: "Arousal processing", Priority: 210 },
];
const { matchSuggestion } = await import("./voice-bundle.mjs");
const { suppression } = await import("./harness-bundle.mjs");
const { classifyForTest } = suppression;

// --- classification of the actual BC messages ---------------------------------------
// Which bucket a message lands in is decided from its payload, and the payloads differ far
// more than the wording does. The wardrobe message is the case that was silently missed:
// BC sends ONE "ChangeClothes" Action for an entire wardrobe session, naming only a source
// and a destination character - no asset, no group - so there was nothing to classify by
// and it fell straight through to the chat log.
const CLASSIFY = [
  ["whole-wardrobe change",
   { Type: "Action", Content: "ChangeClothes" }, { TargetMemberNumber: 1 }, "clothing"],
  ["one garment, by asset",
   { Type: "Action", Content: "Whatever" }, { Assets: { AssetName: { IsRestraint: false } } }, "clothing"],
  ["one restraint, by asset",
   { Type: "Action", Content: "Whatever" }, { Assets: { AssetName: { IsRestraint: true } } }, "bondage"],
  ["emptied a clothing slot, by group",
   { Type: "Action", Content: "Whatever" }, { FocusGroup: { Category: "Appearance", IsRestraint: false } }, "clothing"],
  ["emptied an item slot, by group",
   { Type: "Action", Content: "Whatever" }, { FocusGroup: { Category: "Item" } }, "bondage"],
  // v0.82.0: an Item-slot asset is bondage whether or not BC calls it a restraint. IsRestraint
  // means "restrains you", so a gag, a collar or a padlock can lack it, and these three were
  // all sorted as clothing — leaking under "you do not notice being tied".
  ["a gag, by asset (Item slot, no restraint flag)",
   { Type: "Action", Content: "ActionUse" }, { Assets: { NextAsset: { IsRestraint: false, Group: { Name: "ItemMouth", Category: "Item" } } } }, "bondage"],
  ["a padlock, by asset",
   { Type: "Action", Content: "ActionAddLock" }, { Assets: { LockName: { IsRestraint: false, Group: { Name: "ItemMisc", Category: "Item" } } } }, "bondage"],
  ["a dress, by asset with its group, stays clothing",
   { Type: "Action", Content: "ActionUse" }, { Assets: { NextAsset: { IsRestraint: false, Group: { Name: "Cloth", Category: "Appearance", Clothing: true } } } }, "clothing"],
  ["an activity", { Type: "Activity", Content: "ChatOther-ItemBreast-Caress" }, {}, "activity"],
  // Must stay unclassified: an unknown asset-less Action is not ours to eat, and the
  // safeword messages in particular must always reach the subject.
  ["unknown asset-less action", { Type: "Action", Content: "HoldLeash" }, {}, null],
  ["safeword release", { Type: "Action", Content: "ActionActivateSafewordRelease" }, {}, null],
  ["ordinary chat", { Type: "Chat", Content: "hello" }, {}, null],
];
let cp = 0; const cf = [];
for (const [label, data, meta, want] of CLASSIFY) {
  const got = classifyForTest(data, meta);
  got === want ? cp++ : cf.push([label, want, got]);
}
console.log(`message classification: ${cp}/${CLASSIFY.length}`);
for (const [l, e, g] of cf) console.log(`  ${l}
    want ${e}  got ${g}`);

// --- v1.36.2: an item's SETTING being changed -----------------------------------------
// TypedItem/ModularItem publish "cuffs set to elbows" with only the two characters, no asset
// and no group, so these leaked through "you do not notice being tied". They are now found
// by their label in BC's extended-item tables. Fake tables, shaped like the real ones.
const itemGroup = { Name: "ItemArms", Category: "Item" };
globalThis.TypedItemDataLookup = {
  ItemArmsLeatherCuffs: { asset: { Group: itemGroup }, dialogPrefix: { chat: "ItemArmsLeatherCuffsSet" } },
  ItemArmsMetalCuffs: { asset: { Group: itemGroup }, dialogPrefix: { chat: "MetalCuffsRestrain" } },
  ClothFishnetTop: { asset: { Group: { Name: "Cloth", Category: "Appearance" } }, dialogPrefix: { chat: "ClothFishnetTopSet" } },
  // the same label on a bondage item and a garment decides nothing
  ItemTorsoOdd: { asset: { Group: { Name: "ItemTorso", Category: "Item" } }, dialogPrefix: { chat: "SharedLabelSet" } },
  ClothOdd: { asset: { Group: { Name: "Cloth", Category: "Appearance" } }, dialogPrefix: { chat: "SharedLabelSet" } },
  ItemPelvisFn: { asset: { Group: { Name: "ItemPelvis", Category: "Item" } }, dialogPrefix: { chat: () => "Computed" } },
};
globalThis.ModularItemDataLookup = {
  ItemMouthBallGag2: { asset: { Group: { Name: "ItemMouth", Category: "Item" } }, dialogPrefix: { chat: "ItemMouthBallGag2Set" } },
};
suppression.resetSettingPrefixesForTest();
const SETTING = [
  ["typed cuffs setting, default label", { Type: "Action", Content: "ItemArmsLeatherCuffsSetBoth" }, { TargetMemberNumber: 1 }, "bondage"],
  ["typed cuffs setting, custom label", { Type: "Action", Content: "MetalCuffsRestrainElbow" }, { TargetMemberNumber: 1 }, "bondage"],
  ["modular gag setting", { Type: "Action", Content: "ItemMouthBallGag2SetStrap1" }, {}, "bondage"],
  ["garment setting stays clothing", { Type: "Action", Content: "ClothFishnetTopSetTorn" }, {}, "clothing"],
  ["label shared by bondage and clothing: left alone", { Type: "Action", Content: "SharedLabelSetX" }, {}, null],
  ["leash message still not ours", { Type: "Action", Content: "HoldLeash" }, {}, null],
  ["safeword release still not ours", { Type: "Action", Content: "ActionActivateSafewordRelease" }, {}, null],
  ["wardrobe still clothing", { Type: "Action", Content: "ChangeClothes" }, {}, "clothing"],
];
let sp = 0; const sf = [];
for (const [label, data, meta, want] of SETTING) {
  const got = classifyForTest(data, meta);
  got === want ? sp++ : sf.push([label, want, got]);
}
console.log(`item setting changes: ${sp}/${SETTING.length}`);
for (const [l, e, g] of sf) console.log(`  ${l}\n    want ${e}  got ${g}`);
delete globalThis.TypedItemDataLookup; delete globalThis.ModularItemDataLookup;
suppression.resetSettingPrefixesForTest();

const CASES = [
  // --- per-category, v0.65.2 ------------------------------------------------------------------
  // Clothing and bondage each get their own pair, the way touch always has. The clothing
  // phrasings name the CHANGE — being undressed, clothes changing — because "you will not
  // notice your clothing" is the ILLUSION's line and is pinned to it below.
  ["Missy, you will not notice being undressed.","clothing-awareness-block"],
  ["Missy, you won't notice when you are dressed.","clothing-awareness-block"],
  ["Missy, you will not notice changes to your clothes.","clothing-awareness-block"],
  ["Missy, you do not notice me undressing you.","clothing-awareness-block"],
  ["Missy, changes to your outfit go unnoticed.","clothing-awareness-block"],
  ["Missy, clothing changes go unnoticed.","clothing-awareness-block"],
  ["Missy, you notice being undressed again.","clothing-awareness-release"],
  ["Missy, you notice changes to your clothes again.","clothing-awareness-release"],
  ["Missy, clothing changes register again.","clothing-awareness-release"],
  ["Missy, you will not notice the ropes.","bondage-awareness-block"],
  ["Missy, you won't notice any restraints.","bondage-awareness-block"],
  ["Missy, you do not notice being tied.","bondage-awareness-block"],
  ["Missy, you cannot notice being restrained.","bondage-awareness-block"],
  ["Missy, you notice the ropes again.","bondage-awareness-release"],
  ["Missy, you feel being bound again.","bondage-awareness-release"],
  // PINNED: these are the illusion's, not awareness's. "Notice" reads as perception when the
  // object is the clothes themselves, and the illusion is listed earlier so it wins. This is
  // the line DW said at Drifting on 2026-09-12 — it was refused for depth by the ILLUSION,
  // which is the correct routing. Do not move it to clothing-awareness-block.
  ["Missy, you will not notice your clothing.","illusion-block"],
  ["Missy, you do not notice what you are wearing.","illusion-block"],
  ["Missy, you notice your clothes again.","illusion-release"],
  // --- the broad line, unchanged ----------------------------------------------------------------
  ["Missy, you notice nothing that happens to you.","awareness-block"],
  ["Missy, you notice nothing.","awareness-block"],
  ["Missy, you will not notice.","awareness-block"],
  ["Missy, you won't notice anything.","awareness-block"],
  ["Missy, you are unaware.","awareness-block"],
  ["Missy, you notice everything again.","awareness-release"],
  ["Missy, you notice what happens to you.","awareness-release"],
  ["Missy, you are aware again.","awareness-release"],
  // --- attention vs sensation ---------------------------------------------------------
  // These two families were ONE suggestion until v0.39.0, and the split is the whole point:
  // "ignore" hides the message and leaves arousal alone, "cannot feel" skips the arousal and
  // leaves the message alone. Getting a phrase into the wrong family is the failure this
  // section exists to catch, so every one of them is pinned to its family by name.
  ["Missy, you will ignore my touches.","touch-block"],
  ["Ignore my touches, Missy.","touch-block"],
  ["Missy, you notice my touches again.","touch-release"],
  ["Missy, you register my touch.","touch-release"],
  ["Missy, you stop ignoring my touches.","touch-release"],
  // Re-pinned in v0.82.0. This used to go to awareness-release, whose bare /you (can|may)
  // notice/ took it first — the same bare pattern that also took ordinary patter (below). With
  // that narrowed, it reaches the touch release it was always worded as.
  ["Missy, you can notice my touch.","touch-release"],
  // Sensation. The first two used to answer to touch-block, which is the bug.
  ["Missy, you cannot feel my touch.","numb-block"],
  ["Missy, my touches do not reach you.","numb-block"],
  ["Missy, you cannot feel my hands.","numb-block"],
  ["Missy, you cannot feel anything.","numb-block"],
  ["Missy, you feel nothing.","numb-block"],
  ["Missy, you are numb.","numb-block"],
  ["Missy, your skin does not feel.","numb-block"],
  ["Missy, touch does not reach you.","numb-block"],
  ["Missy, you can feel my touch.","numb-release"],
  ["Missy, you feel my touches again.","numb-release"],
  ["Missy, you can feel again.","numb-release"],
  ["Missy, your skin responds again.","numb-release"],
  ["Missy, touch reaches you again.","numb-release"],
  // no collisions with existing
  ["Missy, you cannot move.","movement-block"],
  ["Missy, you cannot speak.","speech-block"],
  ["Missy, kneel.","kneel"],
  ["Missy, don't touch your clothes.","clothing-block"],
  ["Missy, you cannot change your clothes.","clothing-block"],
  // --- undressing vs being unable to undress -------------------------------------------
  // These two families read almost identically and mean opposite things. The negated forms
  // MUST reach clothing-block, which is why the undress pair sits after it in the table.
  ["Missy, take everything off.","undress-all"],
  ["Missy, strip.","undress-all"],
  ["Missy, take off all your clothes.","undress-all"],
  ["Missy, nothing stays on.","undress-all"],
  ["Missy, take something off.","undress"],
  ["Missy, undress.","undress"],
  ["Missy, start undressing.","undress"],
  ["Missy, take your clothes off.","undress"],
  // The opposite meaning, same words.
  ["Missy, you cannot undress.","clothing-block"],
  ["Missy, you cannot strip.","clothing-block"],
  ["Missy, you cannot get undressed.","clothing-block"],
  ["Missy, you cannot take off your clothes.","clothing-block"],
  ["Missy, leave your clothes alone.","clothing-block"],
  // --- v0.82.0: patter is not a release -------------------------------------------------
  // "You may notice…" is how half of all hypnotic patter starts. It used to reach
  // awareness-release and silently lift every awareness category, the illusion and numbness.
  ["Missy, you may notice a warmth spreading.",null],
  ["Missy, you can notice how heavy your arms feel.",null],
  ["Missy, you may notice your breathing slowing.",null],
  // ...while the ways of actually saying it still land.
  ["Missy, you can notice again.","awareness-release"],
  ["Missy, you may notice everything.","awareness-release"],
  ["Missy, you can notice what happens to you.","awareness-release"],
  // --- v0.82.0: a line about noticing being stripped is not an order to strip -----------
  // The undress pair sits before every awareness entry and reads the whole line, so each of
  // these stripped her (or took a garment off) and never set awareness at all.
  ["Missy, you will not notice when I strip you.","clothing-awareness-block"],
  ["Missy, you won't notice when I undress you.","clothing-awareness-block"],
  ["Missy, you do not notice anyone stripping you.","clothing-awareness-block"],
  ["Missy, you will not notice being stripped.","clothing-awareness-block"],
  ["Missy, you notice being stripped again.","clothing-awareness-release"],
  ["Missy, you notice nothing when I strip you.","awareness-block"],
  ["Missy, changes to your clothes go unnoticed while you undress.","clothing-awareness-block"],
  // must not fire
  ["I didn't notice, Missy.",null],
  ["We should ignore that, Missy.",null],
];
let p=0; const f=[];
for(const [s,e] of CASES){const g=matchSuggestion(s); g===e?p++:f.push([s,e,g]);}
console.log(`suppression: ${p}/${CASES.length}`);
for(const [s,e,g] of f) console.log(`  ${JSON.stringify(s)}\n    want ${e}  got ${g}`);

// --- the numbness handler itself -------------------------------------------------------
// The pattern table above only proves the right WORDS reach the right suggestion. This
// proves the effect: that numbness skips BC's arousal handler and nothing else, and that it
// leaves the message alone — which is the whole reason it is a separate feature from
// touch-block rather than a flag on it.
suppression.installSuppression();
const numbHandler = registered.find((h) => h.Priority === 205);
const hideHandler = registered.find((h) => h.Priority === 320);

let np = 0; const nf = [];
const ncheck = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? np++ : nf.push([label, want, got]);
};

// Someone else caressing us: the exact shape BC's own arousal handler acts on.
const TOUCH = [
  { Type: "Activity", Content: "ChatOther-ItemBreast-Caress" },
  { MemberNumber: 2 },
  "",
  { ActivityName: "Caress", TargetMemberNumber: 1, FocusGroup: { Name: "ItemBreast" } },
];
const call = (h, [d, s, m, meta]) => h.Callback(d, s, m, meta);
/** What the handler's return value actually does to a named BC handler. */
const skips = (ret, description) =>
  typeof ret === "object" && ret !== null && typeof ret.skip === "function"
    ? !!ret.skip({ Description: description, Priority: 210 })
    : false;

ncheck("both handlers registered", [!!numbHandler, !!hideHandler], [true, true]);
ncheck("numb starts off", suppression.isNumb(), false);
ncheck("  and does nothing while off", call(numbHandler, TOUCH), false);

suppression.setNumb(true);
const ret = call(numbHandler, TOUCH);
ncheck("numb skips arousal", skips(ret, "Arousal processing"), true);
// Returning `true` would have done this too, and taken four other handlers with it.
ncheck("  but not the stimulation handler", skips(ret, "Handle stimulation events"), false);
ncheck("  nor BC's own hiders", skips(ret, "Hide anything per sensory deprivation rules"), false);
ncheck("  nor the display", skips(ret, "Push message to the chat"), false);
ncheck("  and never stops the pipeline outright", ret === true, false);

// Scope: exactly the arousal handler's own condition, so we can neither miss a touch it
// would have acted on nor eat one it would have ignored.
ncheck("our own touch is not ours to skip", call(numbHandler, [TOUCH[0], { MemberNumber: 1 }, "", TOUCH[3]]), false);
ncheck("someone else's activity is untouched",
  call(numbHandler, [TOUCH[0], TOUCH[1], "", { ActivityName: "Caress", TargetMemberNumber: 2 }]), false);
ncheck("a message with no activity is untouched",
  call(numbHandler, [{ Type: "Chat", Content: "hello" }, TOUCH[1], "", {}]), false);

// The composability claim, and the reason these are two permissions rather than one.
ncheck("numb alone does NOT hide the message", call(hideHandler, TOUCH), false);
suppression.setSuppressed("activity", true);
ncheck("  ignoring alone does", call(hideHandler, TOUCH), true);
ncheck("  and the two are independent", suppression.isNumb(), true);

// Every teardown path in the add-on runs through this one function.
suppression.clearAllSuppression();
ncheck("clearAllSuppression takes numbness too", suppression.isNumb(), false);
ncheck("  and the hiding", call(hideHandler, TOUCH), false);
ncheck("  so the handler falls silent", call(numbHandler, TOUCH), false);

console.log(`numbness: ${np}/${np + nf.length}`);
for (const [l, e, g] of nf) console.log(`  ${l}\n    want ${JSON.stringify(e)}  got ${JSON.stringify(g)}`);
