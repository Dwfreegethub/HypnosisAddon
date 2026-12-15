// Items that are not something put on her (v1.56.4; a player's report, DW 2026-12-15: "make a list of
// the things we should ignore", so that a cat on her shoulder still counts).
//
// Add-ons and BC's own mini-game use the Misc slot (top left, ItemMisc) and the hand-held slot to keep
// track of things: who is cuddled, whose leash is held, what is being pushed. They would set off
// "whenever anyone puts something on you" and read as a change in the "played without ECHS" report.
//
// Names read from Echo's clothing add-on (SugarChain-Studio/echo-clothing-ext, 互动辅助/*.js,
// 2026-12-15), where every one is Visible: false, and from BC's Female3DCG.js. Seidr's cuddles use no item.

const IGNORED_NAMES = new Set([
	"贴贴", // Echo: Cuddle
	"扛起来的麻袋", // Echo: Carried sack
	"拉紧的牵绳", // Echo: Pulled Leash
	"拉紧的链子", // Echo: Pulled Chain
	"抓住推车", // Echo: Grabbed Trolley
	"抓住行李箱", // Echo: Grabbed Luggage
	"抓住硬壳行李箱", // Echo: Grabbed Hard-Shell Luggage
	"抓住宠物箱", // Echo: Grabbed Pet Carrier
	"BountySuitcase", // BC's bounty mini-game
	"BountySuitcaseEmpty",
]);
const MARKER_SLOTS = new Set(["ItemMisc", "ItemHandheld"]);

/** By slot and name alone, for a saved record. */
export function isIgnoredItemName(group: string, name: string): boolean {
	return MARKER_SLOTS.has(group) && IGNORED_NAMES.has(name);
}

/** On the list, or drawn as nothing in those two slots, as any add-on's marker is. Only there: eggs
 * and plugs elsewhere are invisible too, and real. */
export function isIgnoredItem(group: string, asset: any): boolean {
	return MARKER_SLOTS.has(group) && (asset?.Visible === false || IGNORED_NAMES.has(String(asset?.Name ?? "")));
}
