import { tellPlayerWithLink } from "./notify";
import { log, warn, RELEASE_SUFFIX } from "./log";
import { getLastSeenVersion, setLastSeenVersion } from "./storage";

// The update notice (v1.15.0, DW 2026-11-21): the first time a player loads a NEW stable version,
// a BC beep pops up on their own screen with a short description of what changed, and one private
// chat line carries the same words with a link to the changelog, so it can still be read once the
// beep has faded.
//
// DW's decisions:
//   - ECHS shows it itself, through BC's own ServerShowBeep (R134 Server.js: message, duration,
//     options { onClick, silent, ... }, title). Nothing goes over the network; nobody else sees it.
//   - The text is written into the build (UPDATE_NOTE below), not fetched, so it cannot fail to load.
//   - A dev build records most versions silently: dev players would otherwise get a beep for every
//     small one. Since v1.56.0 (DW 2026-12-15) dev has its own note, DEV_NOTE, written only for big
//     changes. Each account sees it once, on the first dev build from that version on.
//   - The beep plus a chat line with the changelog link.
//
// When it fires: the version is newer than the one this account last saw. lastSeenVersion is in the
// synced settings, so it is once per account, not once per device. A brand-new install records the
// version without a notice: the first-run notice owns that moment. A player who had ECHS before this
// feature existed has no lastSeenVersion; they count as having seen the version before it, so they
// get this release's notice too. A downgrade (going back a version) says nothing.
//
// RELEASE STEP: when dev goes to main, set UPDATE_NOTE to that release's version and one or two
// short sentences from the CHANGELOG headlines. If it names a different version from the build, the
// notice still fires but says only "ECHS was updated", which is right if nobody wrote the note.

/** The note for the release this build belongs to. Plain words, shown as they are. `short` is for anyone who
 * already saw an earlier note of the same release (fixes sent right after it, v1.95.8 and v1.96.3): from `short.after` on,
 * they get its text instead of the whole note again. */
export const UPDATE_NOTE: { version: string; text: string; short?: { after: string; text: string } } = {
	version: "1.96.4",
	text: "A big update. New: compulsions for almost anything (a snap of the fingers, what you wear, your arousal, your owner coming in, every 20 minutes), orders that end on their own (kneel for 10 minutes, or until I snap my fingers), mantras, speech rules, feelings and sensations, triggers that change or grow each time, a release word and a boop on the nose to wake you, and trigger sets you can write and share. The window's Suggestions tab lists what is on them now, and a click types its release. A pose given a time now holds them in it. Also safety and other fixes. The wiki page What's Hot has lines to try. Something seem off? Type /bot feedback and your message in the room Erotic Chat Hypnosis.",
	short: {
		after: "1.95.5",
		text: "New: the window's Suggestions tab lists what is on them now (click one to type its release). A pose given a time (kneel for 10 minutes) now holds them in it. A gagged hypnotist can't start an induction. Also fixes: an orgasm is noticed again with some other add-ons, and a moan no longer leaves the mouth open.",
	},
};

/** The note for dev builds, shown once to anyone who last saw a version before `version`. Leave it alone
 * for small changes: those stay silent on dev. `beep` is the short pop-up, `text` the chat line. */
export const DEV_NOTE: { version: string; beep: string; text: string } = {
	version: "1.60.0",
	beep: "This dev build changes who can plant triggers in you. Please check one setting: the details are in your chat.",
	text:
		"This dev build changes who can give you illusions, triggers and suggestions that stay after you wake. " +
		"Please check one setting: Lasting effects are for, on the Triggers tab of your ECHS settings. It starts at your owner, lovers and friends. " +
		"Your keyholders, and anyone you trust a lot (65 or more), always count. " +
		"Those effects used to need a second kind of depth, earned depth. That is gone: there is one depth now, and sinking deeper counts. " +
		"Triggers you already have stay. " +
		"If something acts up, you can go back: switch ECHS to stable in FUSAM and reload the game. " +
		"Either way, please tell us how it went: go to the room Erotic Chat Hypnosis and type /bot feedback and your message.",
};

/** The changelog as it stands on dev: the one below is stable's, and does not have these changes yet. */
export const DEV_CHANGELOG_URL = "https://github.com/Dwfreegethub/HypnosisAddon/blob/dev/CHANGELOG.md";
export const CHANGELOG_URL = "https://github.com/Dwfreegethub/HypnosisAddon/blob/main/CHANGELOG.md";
/** How long the beep stays up, in ms. BC's own beeps use about 10 s; this one has more to read. */
export const UPDATE_BEEP_MS = 15_000;

/** -1, 0 or 1, comparing dotted version numbers ("1.14.1" < "1.15.0"). Non-numbers count as 0. */
export function compareVersions(a: string, b: string): number {
	const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
	const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
	for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
		const d = (pa[i] ?? 0) - (pb[i] ?? 0);
		if (d) return d > 0 ? 1 : -1;
	}
	return 0;
}

/** "1.26.0" >= "1.25.3"? For what another player's ECHS says it is: missing or unreadable is too old. */
export function versionAtLeast(version: string | undefined, min: string): boolean {
	return /^\D*\d+\D+\d+\D+\d/.test(version ?? "") && compareVersions(version!.replace(/^\D+/, ""), min) >= 0;
}

/** The words for this version: the note if it was written for it, otherwise just that it updated. */
export function updateNoteText(version: string, lastSeen?: string): string {
	if (UPDATE_NOTE.version !== version) return `ECHS was updated to v${version}.`;
	const short = UPDATE_NOTE.short;
	return short && lastSeen && compareVersions(lastSeen, short.after) >= 0 ? short.text : UPDATE_NOTE.text;
}

/** Is a notice due, and what should be recorded? Pure, for the suite. */
export function updateNoticeDue(current: string, lastSeen: string | undefined, freshInstall: boolean, dev: boolean): boolean {
	if (freshInstall) return false;
	// On dev only a written note counts, and only once this build has reached its version.
	if (dev && compareVersions(current, DEV_NOTE.version) < 0) return false;
	// Had ECHS before this feature: treat as having seen an older version.
	if (!lastSeen) return true;
	if (dev) return compareVersions(DEV_NOTE.version, lastSeen) > 0;
	return compareVersions(current, lastSeen) > 0;
}

/** Show the notice if due, and record this version either way. Called once per load from the
 * startup banner's poll (welcome.ts), when there is a chat log to print into and settings are safe
 * to read. `freshInstall` is whether the first-run notice was still unshown when this load began. */
export function maybeShowUpdateNotice(freshInstall: boolean, current: string = __VERSION__, dev: boolean = RELEASE_SUFFIX !== ""): boolean {
	// A build without a real number (the suites' "test") can neither be compared nor recorded.
	if (!/^\d+(\.\d+)*$/.test(current)) return false;
	const lastSeen = getLastSeenVersion();
	const due = updateNoticeDue(current, lastSeen, freshInstall, dev);
	if (lastSeen !== current) setLastSeenVersion(current);
	if (!due) return false;
	const text = dev ? DEV_NOTE.text : updateNoteText(current, lastSeen);
	const beep = dev ? DEV_NOTE.beep : text;
	const url = dev ? DEV_CHANGELOG_URL : CHANGELOG_URL;
	const name = dev ? `ECHS dev build updated to v${current}` : `ECHS updated to v${current}`;
	log(`update notice for v${current} (last seen ${lastSeen ? `v${lastSeen}` : "none"})`);
	try {
		if (typeof ServerShowBeep === "function")
			ServerShowBeep(`${beep} Click here for everything that changed.`, UPDATE_BEEP_MS, { onClick: () => window.open(url, "_blank", "noopener") }, name);
	} catch (err) {
		warn("could not show the update beep:", err);
	}
	tellPlayerWithLink(`${name}: ${text}`, url, "What's new");
	return true;
}
