// What every tab of the popup is built from: its elements, the status line, typing into the chat box,
// and fold-open groups. Split from popup.ts (v1.57.0) so a tab can live in its own file.

/** Draws the window again. popup.ts sets it; a tab's file cannot import popup.ts back. */
export let redraw = (): void => {};
export function onRedraw(fn: () => void): void {
	redraw = fn;
}

export function el(tag: string, cls: string, text?: string): any {
	const e: any = document.createElement(tag);
	if (cls) e.className = cls;
	if (text !== undefined) e.textContent = text;
	return e;
}

export function chip(label: string, tip: string, onClick: () => void, faded = false): any {
	const c = el("button", `echs-pop-chip${faded ? " echs-pop-off" : ""}`, label);
	c.type = "button";
	c.title = tip;
	c.addEventListener("click", onClick);
	return c;
}

// --- The status line ------------------------------------------------------------------------

const STATUS_START = "Click anything to type it into the chat box. Nothing is sent until you press Enter.";
let statusText = STATUS_START;
/** What a click last typed, until the chat box is sent or cleared (v1.16.29, UI lab review F4):
 * then its "Typed. Press Enter…" is out of date and the status goes back to the start. */
let lastTyped: string | null = null;

export function setStatus(node: any, text: string): void {
	statusText = text;
	node.textContent = text;
}

/** What the status line says, for a window being built. */
export const currentStatus = (): string => statusText;

/** The line a click typed has been sent, or cleared: its "Press Enter" is done with. */
export function clearTypedStatus(node: any): void {
	if (lastTyped === null || chatValue() !== "") return;
	lastTyped = null;
	if (node) setStatus(node, STATUS_START);
}

// --- Chat box -------------------------------------------------------------------------------

/** Puts `text` in BC's chat box, cursor at the end, focused. Fires BC's own input handler so its
 * length counter keeps up (R134 ChatRoom.js: InputChat's `input` listener). Never sends.
 * Returns false when there is no chat box to type into — said out loud by the caller (rule 5). */
export function fillChat(text: string): boolean {
	const input: any = typeof document !== "undefined" ? document.getElementById("InputChat") : null;
	if (!input) return false;
	input.value = text;
	lastTyped = text;
	try {
		input.dispatchEvent(new Event("input", { bubbles: true }));
	} catch {
		/* older engines without Event: the counter is cosmetic */
	}
	input.focus?.();
	try {
		input.setSelectionRange?.(text.length, text.length);
	} catch {
		/* not a text field after all; the text is still in it */
	}
	return true;
}

/** The chat box as it stands, or null with no chat box. */
export function chatValue(): string | null {
	const input: any = typeof document !== "undefined" ? document.getElementById("InputChat") : null;
	return input ? String(input.value ?? "") : null;
}

/** While a set is being built from the lists (v1.71.0), a line goes to it instead of the chat box.
 * Returns what to tell you, or null to type it as usual. Registered by popup.ts. */
let collector: ((text: string) => string | null) | null = null;
export function setLineCollector(fn: ((text: string) => string | null) | null): void {
	collector = fn;
}

export function typeIt(status: any, text: string, done: string): void {
	const kept = collector?.(text);
	if (kept != null) return setStatus(status, kept);
	if (fillChat(text)) setStatus(status, done);
	else setStatus(status, "No chat box to type into. This works in a chat room.");
}

// --- Groups that fold -----------------------------------------------------------------------

/** A fold-open group heading ("+  title" / "−  title"): toggles `key` in `open` and redraws. Returns
 * whether it is open. One heading for every tab (v1.55.1: written out by hand nine times). */
export function foldHead(parent: any, open: Set<string>, key: string, title: string, opts: { cls?: string; redraw?: () => void } = {}): boolean {
	const isOpen = open.has(key);
	const head = el("button", `echs-pop-group${opts.cls ?? ""}`, `${isOpen ? "−" : "+"}  ${title}`);
	head.type = "button";
	head.setAttribute?.("aria-expanded", String(isOpen));
	head.addEventListener("click", () => {
		if (open.has(key)) open.delete(key);
		else open.add(key);
		(opts.redraw ?? redraw)();
	});
	parent.appendChild(head);
	return isOpen;
}

/** A heading and, when open, its list, filled by `fill`. */
export function foldGroup(body: any, open: Set<string>, key: string, title: string, fill: (list: any) => void): void {
	if (!foldHead(body, open, key, title)) return;
	const list = el("div", "echs-pop-list");
	fill(list);
	body.appendChild(list);
}
