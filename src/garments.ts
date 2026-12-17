// Clothes by name, once (v1.66.0): "take your bra off" (undress.ts, voice-suggestions.ts) and "you see
// yourself without your bra" (see.ts) read the same entry. A leaf. A new garment is one line here.

export type GarmentId = `undress:${string}`;

export interface Garment {
	id: GarmentId;
	say: string;
	/** In a regex, on normalised text. */
	words: string;
	/** BC groups taken off. A pair of socks at once. */
	slots: string[];
	/** What an illusion leaves off her view, where that is more than taking it off would be: what she is
	 * told is gone must not still be drawn. */
	unseen?: string[];
}

export const NAMED_GARMENTS: Garment[] = [
	{ id: "undress:jacket", say: "jacket", words: "jacket|coat|hoodie|cardigan", slots: ["ClothOuter"] },
	{ id: "undress:top", say: "top", words: "top|shirt|t ?shirt|blouse|sweater|jumper|dress", slots: ["Cloth"], unseen: ["ClothOuter", "Cloth", "ClothAccessory"] },
	{ id: "undress:skirt", say: "skirt", words: "skirt|pants|trousers|shorts|jeans|bottoms", slots: ["ClothLower"], unseen: ["ClothLower", "SuitLower"] },
	{ id: "undress:undershirt", say: "undershirt", words: "undershirt|bodysuit|leotard", slots: ["Suit"], unseen: ["Suit", "SuitLower"] },
	{ id: "undress:leggings", say: "leggings", words: "leggings", slots: ["SuitLower"] },
	{ id: "undress:corset", say: "corset", words: "corset", slots: ["Corset"] },
	{ id: "undress:bra", say: "bra", words: "bra", slots: ["Bra"] },
	{ id: "undress:panties", say: "panties", words: "panties|underwear|knickers|thong", slots: ["Panties"] },
	{ id: "undress:socks", say: "socks", words: "socks|stockings|tights", slots: ["Socks", "SocksLeft", "SocksRight"] },
	{ id: "undress:shoes", say: "shoes", words: "shoes|heels|boots", slots: ["Shoes"] },
	{ id: "undress:gloves", say: "gloves", words: "gloves", slots: ["Gloves"] },
];
