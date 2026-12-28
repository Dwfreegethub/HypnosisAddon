import bcModSdk from "bondage-club-mod-sdk";
import { displayNameOf, roomCharacter } from "./names";
import { log, warn, info } from "./log";
import { handleIncomingHidden, sendHiddenMessage } from "./messaging";
import { takePendingFor } from "./popup-items";
import { installCommands, consumeSuppressFlag } from "./commands";
import { installEffectAllowList, installEffectHooks, isSpeechBlocked, isForcedSpeech, heldByUs } from "./effects";
import { installPoseHold } from "./poses";
import { drawTranceVeil, drawCommandPulse, SPIRAL_ALPHAS } from "./screen-effects";
import { announce, announceOthersFade } from "./flavor";
import { installMenu } from "./menu";
import { installIllusion } from "./illusion";
import { installFeelRealHooks } from "./feel-real";
import { installTriggerSets } from "./trigger-sets";
import { installOutfitWatch } from "./outfit-watch";
import { installSessionItems } from "./session-items";
import { installGroup, noteOwnGroupLine } from "./group";
import { installPoseWatch } from "./pose-watch";
import { installStruggleWatch } from "./struggle-watch";
import { installTheirWatch } from "./their-watch";
import { installWithoutEchs, onSettingChanged } from "./without-echs";
import { onChoiceChange, accessLevelOf, type ReportWithout } from "./storage";
import { noteEndLine } from "./end-watch";
import { noteRealOrgasm, isOwnOrgasmLine } from "./orgasm-seen";
import { installPrompt } from "./prompt";
import { installRemote } from "./remote";
import { installSession, noteInductionLine, noticeTrustLine, forgetTestAllows } from "./session";
import { installAwayWatch } from "./away";
import { installSuppression, installHearingFilter, hearsLine, markUnheard, veiledBy, markVeiled, installVeilFilter, passSetupLine, installSetupFilter } from "./suppression";
import { installConcealment } from "./conceal";
import { installFollow } from "./follow";
import { installStay } from "./stay";
import { installAnonymous } from "./anonymous";
import { installForget } from "./forget";
import { installPetSpeech } from "./pet-speech";
import { installSpeechRules } from "./speech-rules";
import { installMustSay } from "./must-say";
import { installBadge } from "./badge";
import { installPopup } from "./popup";
import { installTriggers } from "./trigger-notes";
import { installDrugs } from "./drugs";
import { installSelfTouch } from "./selftouch";
import { installDenial } from "./denial";
import {
	handleSpokenLine,
	noteOwnStruggle,
	groupAddressedLine,
	mentionsAnyName,
	playerOwnNames,
	isTriggerSetupLine,
	stripOOC,
	unstutter,
	noteArrival,
	noteLeave,
	noteLogin,
	noteInRoomAfterLogin,
	noteOwnEntry,
	noteOwnWords,
	noteEmote,
	installCompulsions,
	installNoRemove,
	asAddressed,
} from "./voice";
import { noteConversation } from "./trust";
import { getFeatures, getPulseRgb, getSpiralStrength } from "./storage";
import { setRoomVoice, installRoomLineGuard, tellPlayer } from "./notify";
import { startStartupBanner, showLoadedToast } from "./welcome";
import { installRelog } from "./relog";

function safely(label: string, fn: () => void): void {
	try {
		fn();
	} catch (err) {
		warn(`FAILED to set up ${label}:`, err);
	}
}

// These run first and unconditionally — if anything below throws, this is still what
// confirms the script itself executed at all, instead of everything going silent.
info(`script loaded (v${__VERSION__})`);
// No load-time "TESTING MODE is ON" line any more: testing mode is now a runtime check on the
// chat room (isTestingMode in log.ts), off by default and on only in the Hypno Testing room, so
// there is nothing that could quietly ship switched on for it to warn about.
// A brief "loaded" note in the corner that fades out on its own — see showLoadedToast.
safely("loaded toast", showLoadedToast);
// The lasting record of the build is the chat line, once a chat log exists: it can be quoted
// back, which is how you find out which build somebody is actually running. Local to this
// player only.
safely("startup banner", startStartupBanner);

const modApi = bcModSdk.registerMod(
	{
		name: "ECHS",
		fullName: "Erotic Chat Hypnosis Suite",
		version: __VERSION__,
		repository: "https://github.com/Dwfreegethub/HypnosisAddon",
	},
	// No other script may take ECHS's place under its name (v1.106.0). A second copy of ECHS itself never gets
	// this far: index.ts stops it.
	{ allowReplace: false },
);

/** What a room line says to her, worked out before BC shows it. */
type ChatLine = { inCharacter: string | null; commandLine: string | null; heard: boolean };

function readChatLine(data: any): ChatLine {
	// OOC asides are discarded before ANY of the add-on reads the line. Parentheses
	// are BC's own convention for stepping out of a scene, and a player saying
	// "(brb)" must never fire a suggestion, build trust, or set off a trigger.
	// Computed once here so every consumer below sees the same in-character text;
	// null means the whole line was an aside, with nothing in character to react to.
	// The sender's arousal stutter is undone first, so "M-Missy, k-kneel" is read as
	// the words that were typed; see unstutter() for why that is exact.
	const inCharacter = typeof data?.Content === "string" ? stripOOC(unstutter(data.Content)) : null;
	// A whisper to her needs no name (v0.100.3): read it as if it began with her name. Only for
	// matching commands; trust and the induction's roleplay count still see the line as said.
	const whisperedToMe =
		data?.Type === "Whisper" && typeof Player?.MemberNumber === "number" && data.Sender !== Player.MemberNumber;
	const addressed = inCharacter ? asAddressed(inCharacter, whisperedToMe) : null;
	// Said to her hypnotist's group (v1.53.0): read as if said to her by name, so the hearing
	// filter and every name gate below treat it the same. Planting stays one at a time.
	let groupLine: string | null = null;
	try {
		groupLine = addressed && data?.Type === "Chat" && typeof data?.Sender === "number" ? groupAddressedLine(data.Sender, addressed) : null;
	} catch (err) {
		warn("group line check failed:", err);
	}
	const commandLine = groupLine ?? addressed;

	// Hearing only one voice (v0.93.0): a line she cannot hear is marked for the display
	// filter (suppression.ts, which keeps only its OOC text) and is not read below at all.
	// handleSpokenLine asks the same question itself; this also keeps an unheard line out of
	// trust and the induction's roleplay count.
	const heard =
		(data?.Type !== "Chat" && data?.Type !== "Whisper") ||
		hearsLine(data.Sender, !!commandLine && mentionsAnyName(commandLine, playerOwnNames()));
	if (!heard) markUnheard(data);
	// Words that slip past her (v1.24.0): a line from that hypnotist to her lands as usual below,
	// and is shown to her as a murmur (suppression.ts veilFilter).
	else if (
		commandLine &&
		veiledBy() !== null &&
		data.Sender === veiledBy() &&
		(whisperedToMe || mentionsAnyName(commandLine, playerOwnNames()))
	)
		markVeiled(data);
	return { inCharacter, commandLine, heard };
}

/** Runs one reader of a room line; an error in it is logged and goes no further (v1.107.0), so the line is still
 * shown, other add-ons still get it, and the readers after it still run. */
function guarded<T>(label: string, fn: () => T, otherwise: T): T {
	try {
		return fn();
	} catch (err) {
		warn(`${label} failed:`, err);
		return otherwise;
	}
}

// Hooking the real ChatRoomMessage function (not just observing the socket) is what
// lets us actually suppress a message, not just log it after BC already rendered it.
// `as any`: the SDK resolves each target's real signature via `typeof globalThis`, which
// doesn't know about BC's globals from our loose ambient declarations — cast rather than
// fight the generic, same as BCX/LSCG's own thin wrappers around this same SDK do.
safely("ChatRoomMessage hook", () => {
	modApi.hookFunction(
		"ChatRoomMessage",
		10,
		((args: [any], next: (args: [any]) => any) => {
			const data = args[0];
			if (guarded("reading a hidden message", () => handleIncomingHidden(data), true)) {
				return next(args);
			}
			// The /echs suppress test command: the next Action message is never shown. It has to
			// come BEFORE next(), since it works by never calling it. Suggested unawareness (not
			// noticing clothing, bondage or activities) is suppression.ts, in BC's own handler chain.
			if (data?.Type === "Action" && consumeSuppressFlag()) {
				log("suppressed Action message:", JSON.stringify(data));
				return undefined;
			}
			log("ChatRoomMessage", data);
			// Her real orgasm, by BC's own room line (v1.95.7): another add-on can keep our ActivityOrgasmStart hook from running.
			try {
				if (isOwnOrgasmLine(data, Player?.MemberNumber)) noteRealOrgasm("chat");
			} catch (err) {
				warn("orgasm line check failed:", err);
			}

			// A line that can't be read is shown as it is, and nothing in ECHS answers it.
			const { inCharacter, commandLine, heard } = guarded<ChatLine>("reading a chat line", () => readChatLine(data), { inCharacter: null, commandLine: null, heard: true });

			let setup = false;
			// Trigger setup, hidden from the subject when they've asked for that. The line
			// still has to be PROCESSED — it's how the trigger gets built — so react to it
			// here, and only keep it off her screen (suppression.ts, v1.108.0): BC and other add-ons
			// still get it. Where that can't be done, it goes no further.
			if ((data?.Type === "Chat" || data?.Type === "Whisper") && inCharacter && heard) {
				try {
					setup = isTriggerSetupLine(data.Sender, commandLine!);
				} catch (err) {
					warn("trigger-setup check failed:", err);
				}
			}

			if (setup) {
				let shown: any;
				if (!passSetupLine(data, () => (shown = next(args)))) log("hid trigger setup line from the subject, and from other add-ons");
				guarded("trigger setup line", () => handleSpokenLine(data.Sender, commandLine!, data.Type === "Whisper"), undefined);
				return shown;
			}

			// Render the line FIRST, then react to it. Order matters: handleSpokenLine emits
			// flavor text via ChatRoomSendLocal, so running it before next() put our reaction
			// above the line that caused it ("Your knees fold under you." printing before
			// "GameBot: Missy Kneel"). Cause should read before effect.
			const result = next(args);

			// An order said to end on a word or a snap (v1.68.0, end-watch.ts). Before the line is read as an
			// order below, so the line that sets a cue is never its own cue. Not from someone she blocked.
			if (
				(data?.Type === "Chat" || data?.Type === "Whisper" || data?.Type === "Emote") &&
				inCharacter &&
				heard &&
				typeof data?.Sender === "number" &&
				accessLevelOf(data.Sender) !== "blocked"
			) {
				try {
					noteEndLine(data.Sender, data.Type, inCharacter);
				} catch (err) {
					warn("order end check failed:", err);
				}
				// An emote a compulsion waits for (v1.79.0): "whenever I snap my fingers".
				guarded("emote check", () => noteEmote(data.Sender, data.Type, inCharacter), undefined);
			}

			// Someone came in. BC announces it as an Action message whose Content is exactly
			// "ServerEnter", sent by the arriving member (R132 ChatRoom.js). After next(), so
			// "Ivy entered." reads before whatever her arrival sets off.
			if (data?.Type === "Action" && data?.Content === "ServerEnter" && typeof data?.Sender === "number") {
				guarded("arrival check", () => noteArrival(data.Sender), undefined);
			}
			// Someone left (v1.93.0): "ServerLeave" or "ServerDisconnect", sent by the one leaving. Kicks and
			// bans are sent by whoever did it, so they are not read as anyone leaving.
			if (data?.Type === "Action" && (data?.Content === "ServerLeave" || data?.Content === "ServerDisconnect") && typeof data?.Sender === "number") {
				guarded("leave check", () => noteLeave(data.Sender), undefined);
			}

			// Spoken suggestions: ordinary chat we can hear from someone running a session
			// on us. Never consumes the message — the line is still said out loud, and the
			// effect (if any) lands alongside it.
			// Her own "I trust you, Pia" (v0.94.0). BC echoes her own lines back through here, a
			// whisper with Target set to whom she whispered it (R132 ChatRoom.js).
			if (
				(data?.Type === "Chat" || data?.Type === "Whisper") &&
				inCharacter &&
				typeof Player?.MemberNumber === "number" &&
				data.Sender === Player.MemberNumber
			) {
				try {
					const told = noticeTrustLine(inCharacter, data.Type === "Whisper" ? data.Target : undefined);
					if (told) tellPlayer(told);
				} catch (err) {
					warn("trust line failed:", err);
				}
				// "Whenever you say no, …" (v1.76.0): what she says may set off one of hers.
				guarded("own words check", () => noteOwnWords(data.Content, inCharacter), undefined);
				// Her own words to her group (v1.53.0): naming it, adding or removing someone, dismissing
				// it, or the spoken start. Out loud only, never a whisper.
				if (data.Type === "Chat") {
					try {
						noteOwnGroupLine(inCharacter);
					} catch (err) {
						warn("group line failed:", err);
					}
				}
			}

			if ((data?.Type === "Chat" || data?.Type === "Whisper") && inCharacter && heard) {
				try {
					handleSpokenLine(data.Sender, commandLine!, data.Type === "Whisper");
				} catch (err) {
					warn("suggestion parsing failed:", err);
				}
				// Roleplay during an induction window earns a bonus on the roll. Offered
				// every line; session.ts decides whether one counts. Kept out of
				// handleSpokenLine deliberately — this is not a suggestion and must not
				// inherit the name gate, since an induction is a monologue, not an order.
				try {
					noteInductionLine(data.Sender, inCharacter);
				} catch (err) {
					warn("induction RP counting failed:", err);
				}
				// Trust accrual, independent of any session — this is the slow path that
				// runs during ordinary conversation, long before anyone tries anything.
				try {
					const sender = roomCharacter(data.Sender);
					// A whisper is aimed at us by definition; otherwise it counts as directed
					// if they used our name. Same check the suggestion name-gate uses.
					const directed = data.Type === "Whisper" || mentionsAnyName(inCharacter, playerOwnNames());
					noteConversation(data.Sender, displayNameOf(sender), directed);
				} catch (err) {
					warn("trust accrual failed:", err);
				}
			}
			return result;
		}) as any,
	);
});

// No hook for wardrobe blocking — Player.CanChangeClothesOn is a method on the global
// Player object, and Player gets reassigned wholesale at login (CharacterCreatePlayer in
// Character.js replaces the pre-login placeholder with a fresh object). A hook applied at
// script-load time patches the placeholder and goes silently stale the moment you log in.
// wardrobeblock uses the native BlockWardrobe effect instead (see commands.ts) — same
// live-Player-reference technique Freeze already uses, so it can't go stale the same way.

// Before anything that could receive an appearance sync — BC strips our injected effects
// out of any incoming sync unless this client's own asset allow-list already permits them.
// Before anything can speak: whether the room hears our emotes at all is a setting, and
// notify.ts takes it as a callback so it can stay a leaf module.
setRoomVoice(() => getFeatures().roomSeesReactions);

safely("effect allow-list", installEffectAllowList);

// Our effects count on this client even when another add-on wipes the Emoticon item they ride on,
// and are put back on it before our appearance syncs — see effects.ts, "held by US".
safely("effect hooks", () => installEffectHooks(modApi));
// "You cannot move" holds her pose as well (poses.ts).
safely("pose hold", () => installPoseHold(modApi));

// Our room lines arrive with one star, even when another add-on skips BC's strip (notify.ts).
safely("room line guard", () => installRoomLineGuard(modApi));

// Speech blocking. ChatRoomSendChatMessage is the right hook rather than ChatRoomSendChat:
// it runs AFTER command parsing and after the emote and whisper branches, so being silenced
// leaves /echs safeword reachable, emotes usable, and whispers open as an OOC lifeline —
// it only takes away ordinary room speech. BC blocks the same function for its own
// BlockTalk owner rule, and a falsy return leaves the typed text in the input box.
safely("speech-block hook", () => {
	modApi.hookFunction(
		"ChatRoomSendChatMessage",
		10,
		((args: [string], next: (args: [string]) => any) => {
			if (!isSpeechBlocked()) return next(args);
			// A trigger speaking for the subject goes through our silence (effects.ts, withForcedSpeech).
			if (isForcedSpeech()) return next(args);
			// OOC asides pass by default even while silenced — see storage's blockOOC note.
			// A message that is ENTIRELY out of character (stripOOC returns null) goes
			// through as the subject's practical lifeline; anything with in-character content
			// left is still blocked, so real speech cannot be smuggled past behind parentheses.
			if (!getFeatures().blockOOC && stripOOC(args[0]) === null) return next(args);
			log("speech blocked:", args[0]);
			announce("speech-blocked-attempt");
			return false;
		}) as any,
	);
});

// The wardrobe's answer to speech-blocked-attempt. BlockWardrobe made BC refuse the
// wardrobe in total silence, so the one restriction with no attempt message at all was the
// one where the player is actively clicking a button and getting nothing back.
//
// Guarded on OUR effect rather than on CanChangeOwnClothes alone: a real locked outfit
// blocks the wardrobe too, and narrating somebody's actual chastity belt as hypnosis would
// be both wrong and confusing.
safely("wardrobe-block hook", () => {
	modApi.hookFunction(
		"ChatRoomOpenWardrobeScreen",
		10,
		((args: [], next: (args: []) => any) => {
			if (Player?.CanChangeOwnClothes?.() === false && heldByUs("BlockWardrobe")) {
				announce("clothing-blocked-attempt");
				return undefined;
			}
			return next(args);
		}) as any,
	);
});

// Trance veil. Painted after ChatRoomRun's next(), so it lies over the room the player is
// looking at and only there — see drawTranceVeil for the rect and why it no longer rides
// DrawProcess. Priority 9, one BELOW prompt.ts's ChatRoomRun hook: the SDK calls higher
// priorities first, so this one runs inside the prompt's and the Agree / Ignore / Fight box
// paints over the veil rather than under it.
safely("screen-fade hook", () => {
	modApi.hookFunction(
		"ChatRoomRun",
		9,
		((args: [number], next: (args: [number]) => any) => {
			const result = next(args);
			const now = Date.now();
			// The trance spiral (v1.9.0) is her choice; it takes the veil's place and carries the pulse.
			const spiral = drawTranceVeil({ spiral: SPIRAL_ALPHAS[getSpiralStrength()] ?? 0, rgb: getPulseRgb(), now });
			drawCommandPulse(now, spiral);
			return result;
		}) as any,
	);
});

// Before the command and remote registrations — both call into the session module, so its
// hidden-message handlers need to already be listening.
safely("session state machine", installSession);
safely("group hypnosis", installGroup);
safely("away watch", installAwayWatch);
safely("trigger status channel", installTriggers);

// Registers into BC's own message-handler chain at a priority chosen so arousal still
// applies — see suppression.ts for why 320 specifically.
safely("message suppression", installSuppression);
safely("trigger setup filter", installSetupFilter);
safely("hearing filter", () => installHearingFilter((mode) => announceOthersFade(mode.kind)));
// Words that slip past her (v1.24.0, DW chose "a vague line").
safely("words that slip past her", () =>
	installVeilFilter((sender) => {
		tellPlayer(`${displayNameOf(roomCharacter(sender)) || "Someone"} murmurs something you can't quite catch.`);
	}),
);

// Trigger words shown as "..." on the subject's own screen, at priority 50 in the same chain —
// see conceal.ts for why there.
safely("trigger word concealment", installConcealment);

// Delayed compulsions due after a wake: checked on their own interval, which outlives every
// clearAllTimers() — see installCompulsions in voice.ts.
safely("delayed compulsions", installCompulsions);

// Crafted drinks and cigarettes tagged [hypno:relax] / [hypno:stimulate] — see drugs.ts.
safely("drinks and cigarettes", installDrugs);

// Blocks self-directed activities outright (no arousal, no message) rather than hiding
// them — see selftouch.ts for why ActivityRun and not the handler chain.
safely("self-touch hook", () => installSelfTouch(modApi));

// Holds an orgasm BC tries to start while OUR spoken denial is on, rather than trusting BC's
// DenialMode to — v0.83.1's live run showed it does not stop one. See denial.ts.
safely("orgasm denial hooks", () => installDenial(modApi));
// "Until you orgasm" (v1.68.0): BC counts only a real one (R135 Activity.js ActivityOrgasmStart adds to
// OrgasmCount only when it is not ruined; a resisted one never gets there).
safely("orgasm cue hook", () =>
	modApi.hookFunction("ActivityOrgasmStart", 5, ((args: [any], next: (a: [any]) => any) => {
		const C = args[0];
		const mine = C === Player || C?.IsPlayer?.();
		const before = mine ? Number(C?.ArousalSettings?.OrgasmCount ?? 0) : 0;
		const result = next(args);
		try {
			if (mine && Number(C?.ArousalSettings?.OrgasmCount ?? 0) > before) {
				// "Until you orgasm" and "whenever you orgasm, …" (v1.76.0); also seen by her room line (orgasm-seen.ts).
				noteRealOrgasm("hook");
			}
		} catch (err) {
			warn("orgasm cue failed:", err);
		}
		return result;
	}) as any),
);

// "Whenever you enter a room, …" (v1.76.0, DW job17 item 6). BC sends ChatRoomSync when she joins a room,
// and again when she reconnects to it; the last room is kept for the tab (sessionStorage), so neither a
// reconnect nor a reload counts (R135 ServerDisconnect clears ChatRoomData without ChatRoomLeave), and
// leaving (BC's ChatRoomLeave, also used when a leash pulls her out) forgets it, so coming back does. Fired a
// moment later, so the room is drawn and whatever it sets off reads after "… entered".
const LAST_ROOM_KEY = "echs-last-room";
function lastRoom(set?: string | null): string | null {
	try {
		if (set === null) sessionStorage.removeItem(LAST_ROOM_KEY);
		else if (set !== undefined) sessionStorage.setItem(LAST_ROOM_KEY, set);
		return sessionStorage.getItem(LAST_ROOM_KEY);
	} catch {
		return null;
	}
}
safely("room entry hook", () => {
	modApi.hookFunction("ChatRoomSync", 10, ((args: [any], next: (a: [any]) => any) => {
		const result = next(args);
		// "Whenever you log in" (v1.95.0) goes off in the first room after a login.
		setTimeout(() => {
			if (ServerPlayerIsInChatRoom?.()) noteInRoomAfterLogin();
		}, 2500);
		try {
			const name = typeof args[0]?.Name === "string" ? args[0].Name : "";
			// BC's ChatRoomSync is async and may still turn the room down, so it counts only once she is in.
			if (name && name !== lastRoom()) {
				setTimeout(() => {
					if (!ServerPlayerIsInChatRoom?.() || ChatRoomData?.Name !== name || lastRoom() === name) return;
					lastRoom(name);
					noteOwnEntry(name);
				}, 2000);
			}
		} catch (err) {
			warn("room entry check failed:", err);
		}
		return result;
	}) as any);
	// A login (v1.95.0): voice.ts decides whether it was one after time offline.
	modApi.hookFunction("LoginResponse", 10, ((args: any[], next: (a: any[]) => any) => {
		const result = next(args);
		try {
			if (typeof Player?.MemberNumber === "number") noteLogin();
		} catch (err) {
			warn("login check failed:", err);
		}
		return result;
	}) as any);
	modApi.hookFunction("ChatRoomLeave", 10, ((args: any[], next: (a: any[]) => any) => {
		lastRoom(null);
		forgetTestAllows();
		return next(args);
	}) as any);
});

// Follow / leash (v1.1.0): lets BC's own leash carry a compelled subject after the one who said
// "follow me", with no leash item, and has a hypnotist's ECHS call their followers on a room
// change. Both halves live in follow.ts.
safely("follow-leash hook", () => installFollow(modApi));
safely("stay-in-room hook", () => installStay(modApi));
safely("anonymous hooks", () => installAnonymous(modApi));
safely("forget hooks", () => installForget(modApi));
safely("pet speech hooks", () => installPetSpeech(modApi));
safely("speech rule hooks", () => installSpeechRules(modApi, (n) => !!roomCharacter(n)));
safely("must-say hooks", () => installMustSay(modApi));
safely("ECHS icon over players", () => installBadge(modApi));

safely("/echs command registration", installCommands);
safely("preference menu registration", installMenu);
safely("remote (Information Sheet) registration", () => installRemote(modApi));
// The floating ECHS window (job4.md). After the commands, whose list it shows.
safely("ECHS popup", installPopup);

// The in-room Agree / Ignore / Fight box. After installSession, whose state it reads.
safely("induction prompt box", () => installPrompt(modApi));

// Draws the subject's own body from a frozen snapshot. Hooks DrawCharacter, the single
// funnel every screen uses — see illusion.ts for why Player itself is never touched.
safely("clothing illusion", () => installIllusion(modApi));
safely("feel real hooks", () => installFeelRealHooks(modApi as any));
// Trigger sets (v1.26.0): records the planting lines this client sends, plants a set, and answers
// someone planting one in her.
safely("trigger sets", () => installTriggerSets(modApi));

// Clothing compulsions (v1.18.0): hears garments coming off or going on, read only.
safely("clothing compulsions", () => installOutfitWatch(modApi));
safely("restraints from a trance", () => installSessionItems(modApi));
// Pose compulsions (v1.19.7): hears her pose changing, read only; ECHS's own posing never counts.
safely("pose compulsions", () => installPoseWatch(modApi));
// "Whenever you struggle" (v1.100.0): the mini-game and the chat room struggle, read only.
safely("struggle compulsions", () => installStruggleWatch(modApi, noteOwnStruggle));
safely("their doings", () => installTheirWatch());
// Telling her owner or full keyholders she played without ECHS (v1.20.0), only if she turned it on.
// The bondage picker (v1.23.0): when the line it typed is said, her ECHS gets the exact item.
// After the line, so she hears the words first. Ahead of it when the line finishes a compulsion
// (v1.35.0): her client reads that line at once and keeps the item for it (voice-activities.ts).
safely("bondage picker send", () => {
	modApi.hookFunction("ServerSend", 0, ((args: any[], next: (a: any[]) => any) => {
		const [type, data] = args;
		const pick = type === "ChatRoomChat" && (data?.Type === "Chat" || data?.Type === "Whisper") ? takePendingFor(data?.Content) : null;
		if (pick?.compulsion) sendHiddenMessage({ type: "see-item", id: pick.id, compulsion: true }, pick.to);
		const out = next(args);
		if (pick && !pick.compulsion) sendHiddenMessage({ type: "see-item", id: pick.id }, pick.to);
		return out;
	}) as any);
});
// A reconnect in an old tab takes over what another device saved since (v1.66.5).
safely("settings on reconnect", () => installRelog(modApi));
safely("without-ECHS report", () => {
	onChoiceChange("reportWithout", (v) => onSettingChanged(v as ReportWithout));
	installWithoutEchs(modApi);
});
// "You cannot take it off" (v1.19.4): her own removal of a held item, refused on her client.
safely("held items stay on", () => installNoRemove(modApi));
