// Every tick box in ECHS, described once: what others may do to her (the permissions), what she can be kept from
// noticing, what a trance is like, and how ECHS behaves.
//
// TO ADD ONE: an entry in TOGGLES below. From it come its type, its row on the settings screen (and a keyholder's), its
// standard, the depth it needs, whether the popup greys what needs it, where the popup lists it, whether
// "Lasting effects are for" guards it, and what the setup wizard does with it. Then:
//   - held.ts: name it on the entry of what it allows, which unticking lets go of AT ONCE (revoking consent
//     ends the effect). Anything that is not a state on her: menu-toggle.ts onToggle;
//   - the thing itself, which asks getFeatures().yourKey;
//   - an answer in the setup questions (wizard.ts QUESTIONS); test/wizard.mjs fails for a permission on none;
//   - the wiki's Settings-Reference.
//
// Pure data, importing nothing, so storage.ts can read it. Dropdowns and numbers are in settings.ts.

export interface Toggle {
	/** Its name in the save and to a keyholder's ECHS. NEVER rename one. */
	key: string;
	/** The settings tab it is on. Within a tab, the order here is the order on the screen. Absent: it has no
	 * box of its own. */
	tab?: "Permissions" | "Trance Defaults" | "Awareness" | "Triggers" | "General";
	/** Its group on the Permissions tab: the things others may do to her. */
	heading?: "Body" | "Voice & senses" | "Touch & arousal";
	/** Kept above the list, always in view. */
	held?: true;
	label?: string;
	/** What it allows, shown when the pointer rests on the row. From the wiki's Settings-Reference. */
	tip?: string;
	/** Does nothing unless this other one is on too: indented under it, and greyed while it is off. */
	needs?: string;
	/** Belongs with the row above it: indented under it, never greyed by it. */
	under?: true;
	/** Ticked until she says otherwise. NEVER for something others may do to her. */
	on?: true;
	/** How deep she must be, 0-99, until she sets her own. Written as a tier's floor. Retuning one moves
	 * everyone who has not chosen. Absent: it asks for no depth. */
	depth?: number;
	/** Its name on the Depth tab, where the label is not it. */
	depthLabel?: string;
	/** Outlives the trance, or lies to her about her own state: only from people she chose (lasting.ts). */
	lasting?: true;
	/** Suggestions need it, so her hypnotist's popup is told whether it would land now: the popup's group
	 * for them (popup-suggest.ts CATEGORY_TITLES). */
	popup?: string;
	/** In the starter set offered on first launch (proposal §9): the mildest, most obviously reversible,
	 * nothing that persists past the session or deceives her. */
	starter?: true;
	/** A setup (a template, or the wizard) puts it back to its standard unless it names it. "leave": her own
	 * preference, which no setup touches. */
	setup: "standard" | "leave";
}

const toggle = <K extends string>(t: Toggle & { key: K }) => t;

export const TOGGLES = [
	// --- Permissions ---
	toggle({
		// Master switch — see menu.ts's onToggle for the "turning this off suspends the
		// others" behavior, matching the design doc's hard-floor philosophy.
		key: "hypnoEnabled", tab: "Permissions", held: true,
		label: "Hypnosis Enabled",
		tip: "The master switch. Off: nobody can hypnotize you, and a trance on you now ends, the same as the safeword.",
		starter: true, setup: "leave",
	}),
	toggle({
		// Freeze this settings screen for the duration of a session: every checkbox greys out
		// and clicks are ignored until it ends. Replaced a "Hidden Activities" toggle that ended
		// up gating nothing (see messaging.ts).
		//
		// THE WHOLE SESSION, not only the trance — widened in v0.65.1 on DW's call. It used to
		// bite only once the subject was actually under, which left the induction itself editable:
		// a hypnotist could be mid-attempt and the subject could still grant the permission they
		// were about to reach for, or move `maxAttempts` to hand them another try. The field keeps
		// its old name because renaming a stored key costs a migration for nothing.
		//
		// Deliberately locks ITSELF too — being able to switch the lock off mid-session would
		// make it decorative. `/echs safeword` is the way out, and it's a chat command rather
		// than a menu action, so this can never trap anyone.
		key: "lockedWhileHypnotized", tab: "Permissions", held: true,
		label: "Lock settings while a session is on you",
		tip: "While a session is on you, this screen is read-only until it ends. /echs safeword always works.",
		setup: "standard",
	}),

	// --- Permissions: Body ---
	toggle({
		// Freeze effect.
		key: "movementRestriction", tab: "Permissions", heading: "Body",
		label: "Movement Restriction",
		tip: "Lets you be held still: you cannot change your own pose, leave the room or walk on a map. Others can still adjust you.",
		depth: 20, popup: "moving", starter: true, setup: "standard",
	}),
	toggle({
		// Posture suggestions: every leg and arm pose (kneel, stand, sit, hands behind back...). Separate from movementRestriction because
		// being posed and being unable to move are quite different things to consent to.
		key: "postureControl", tab: "Permissions", heading: "Body",
		label: "Posture Control",
		tip: "Lets them pose you: kneel, stand, all fours, lie down, arm poses. Also your face: eyes closed, mouth open, a smile, a blush.",
		depth: 20, popup: "body", starter: true, setup: "standard",
	}),
	toggle({
		// Follow / leash: a compulsion to trail the hypnotist, including across room changes.
		// Its own permission rather than a corner of movementRestriction — being unable to move
		// and being unable to leave someone's side are opposite kinds of restriction (one roots
		// you, the other drags you), and are different things to consent to. Session-only: it
		// makes the subject leashable via BC's own leash while entranced and cuts the leash on
		// waking. See follow.ts.
		key: "followControl", tab: "Permissions", heading: "Body",
		label: "Follow / Leash",
		tip: "\"Follow me\": you stay at their side, across room changes, on Bondage Club's own leash. Needs your BC setting that lets others leash you.",
		depth: 40, popup: "moving", setup: "standard",
	}),
	toggle({
		// Stay in the room (v1.36.0): "you cannot leave this room" blocks BC's Leave button while she
		// is in that room, without freezing her. Its own permission beside followControl (DW). See stay.ts.
		key: "stayControl", tab: "Permissions", heading: "Body",
		label: "Stay in the Room",
		tip: "\"You cannot leave this room\": the Leave button stays blocked while you are in that room, but you can still move. It holds even after they leave.",
		depth: 40, popup: "moving", setup: "standard",
	}),
	toggle({
		// BlockWardrobe effect only. Message suppression used to ride on this flag too — the
		// design doc groups both under "Clothing Confusion" — but that made granting a
		// permission silently eat Action messages during ordinary play, outside any session,
		// with nothing in the settings admitting to it. Suppression is getting its own explicit
		// toggles; this is now just the wardrobe block.
		key: "clothingRestriction", tab: "Permissions", heading: "Body",
		label: "Clothing Restriction",
		tip: "Locks you out of the wardrobe while you are under.",
		depth: 20, popup: "clothes", starter: true, setup: "standard",
	}),
	toggle({
		// Taking the subject's own clothes off, one garment at a time.
		//
		// Its own permission rather than a corner of clothingRestriction, which is only the
		// wardrobe BLOCK. Being undressed by somebody and being unable to open your wardrobe are
		// quite different things to agree to, and this one is the only effect in the add-on that
		// changes what the whole room can see rather than only what the subject experiences.
		key: "undressControl", tab: "Permissions", heading: "Body",
		label: "Undressing",
		tip: "Lets them have you take clothes off (\"take something off\", \"strip\").",
		depth: 40, popup: "clothes", setup: "standard",
	}),

	// --- Permissions: Voice & senses ---
	toggle({
		// Silencing suggestions ("you cannot speak").
		key: "speechRestriction", tab: "Permissions", heading: "Voice & senses",
		label: "Speech Restriction",
		tip: "\"You cannot speak\": mutes your room chat. Slash commands always get through.",
		depth: 20, popup: "senses", starter: true, setup: "standard",
	}),
	toggle({
		// May a planted trigger make the subject SAY something aloud (v0.90.0, trigger overhaul Build 5).
		// Its own consent: words in the subject's mouth, in front of the room, are a different thing from
		// a restriction on them. Sent through BC's own chat path, so a gag still garbles it.
		key: "forcedSpeech", tab: "Permissions", heading: "Voice & senses",
		label: "Made to Speak (words said for you, or that you must say)",
		tip: "\"You will say 'I obey'\" says the words for you, now or from a trigger. \"Repeat after me: I obey\" makes you say them yourself: nothing else comes out until you do (emotes, OOC and commands still work). A gag still garbles them.",
		depth: 40, depthLabel: "Made to Speak", popup: "senses", setup: "standard",
	}),
	toggle({
		// May a hypnotist narrow what the subject HEARS to one voice, or to lines that use her name
		// (v0.93.0). Its own consent, as the design has it: being blinded is not being deafened, and
		// neither is being made to speak. Everything else said in the room is hidden from her.
		key: "hearingControl", tab: "Permissions", heading: "Voice & senses",
		label: "Hearing (hear only one voice, or only your name)",
		tip: "\"You hear only my voice\", or only lines with your name in them. Emotes and (out of character) text still get through.",
		depth: 40, depthLabel: "Hearing", popup: "senses", setup: "standard",
	}),
	toggle({
		// May a hypnotist take the subject's sight: dim, very dark, or blind (v0.93.0). BC's own
		// blindness levels, capped by her own Sensory Deprivation setting exactly as BC caps a blindfold.
		key: "sightControl", tab: "Permissions", heading: "Voice & senses",
		label: "Sight (dimmed, very dark, or blind)",
		tip: "Dimmed, very dark, or blind: Bondage Club's own blindness, capped by your BC sensory settings. Nobody else sees a change.",
		depth: 40, depthLabel: "Sight", popup: "senses", setup: "standard",
	}),
	toggle({
		// Anonymous (v1.37.0, DW): "you don't know who anyone is". Everyone else in the room is
		// "Someone" on her own screen; OOC keeps names. See anonymous.ts.
		key: "anonymousControl", tab: "Permissions", heading: "Voice & senses",
		label: "Anonymous (nobody has a name)",
		tip: "\"You don't know who anyone is\": on your screen everyone else gets a vague label instead of a name (Someone, A stranger, A figure...), one each and the same everywhere: in chat, actions and under their characters. Anything said OOC, in brackets, keeps its name. Nobody else sees a change.",
		depth: 40, depthLabel: "Anonymous", popup: "senses", setup: "standard",
	}),
	toggle({
		// "You will forget this" (v1.39.0, DW): when she wakes, that stretch of her chat folds into one
		// gap line on her own screen; OOC stays. See forget.ts.
		key: "forgetControl", tab: "Permissions", heading: "Voice & senses",
		label: "Forgetting (the trance is gone when you wake)",
		tip: "When you wake, that part of the trance folds away in your chat into one gap line. OOC lines stay. Your hypnotist can give it back; the safeword always does. Only your screen changes.",
		depth: 40, depthLabel: "Forgetting", popup: "awareness", setup: "standard",
	}),
	toggle({
		// The clothing illusion: the subject's own screen keeps showing how they looked when it was applied,
		// while everyone else sees the truth; and the seeing illusions (see.ts). Deceptive rather than
		// restricting, so it is one of the lasting effects.
		key: "illusionControl", tab: "Permissions", heading: "Voice & senses",
		label: "Illusions (you see yourself otherwise)",
		tip: "Your own screen shows you otherwise than you are: still in clothes you were stripped of, naked while dressed, or tied up while free. Nobody else sees it.",
		depth: 60, depthLabel: "Illusions", lasting: true, popup: "clothes", setup: "standard",
	}),

	// --- Permissions: Touch & arousal ---
	toggle({
		// Blocking the subject from touching themselves, or named body parts.
		key: "selfTouchControl", tab: "Permissions", heading: "Touch & arousal",
		label: "Self-Touch Control",
		tip: "\"You cannot touch yourself\" blocks your own touches on yourself; \"you cannot touch others\" your touches and items on anyone else.",
		depth: 20, popup: "touch", setup: "standard",
	}),
	toggle({
		// May a hypnotist make the subject PERFORM activities (touch themselves, on command).
		// The mirror of selfTouchControl, which only ever BLOCKS: this compels. Separate consent,
		// because being driven to act is a different thing from being stopped.
		key: "compelActivity", tab: "Permissions", heading: "Touch & arousal",
		label: "Made to Act (touch yourself on command)",
		tip: "Lets them have you act on yourself on command (\"touch your breasts\").",
		depth: 20, depthLabel: "Made to Act", popup: "touch", setup: "standard",
	}),
	toggle({
		// May a hypnotist make the subject act on SOMEONE ELSE in the room — "kiss Rei", "pinch
		// Rei's nipples" (v0.84.0). Needs compelActivity as well. Its own consent because being
		// made to act is not the same as being made to act on a stranger. Aiming at the hypnotist
		// ("kiss me") does NOT need this: they asked for it, and compelActivity already covers it
		// (DW, 2026-09-23). The TARGET's consent is BC's own — see handleTargetedActivityCommand.
		key: "compelTouchOthers", tab: "Permissions", heading: "Touch & arousal",
		label: "Made to Touch Others",
		tip: "Lets them aim those commands at someone else in the room (\"kiss Rei\"). Not needed for the hypnotist themselves.",
		needs: "compelActivity", setup: "standard",
	}),
	toggle({
		// Arousal level, forced orgasm and orgasm denial — one permission for all six, per
		// DW. They're deliberately NOT split the way kneel was split out of movement: kneeling
		// and being frozen are different things to consent to, whereas "someone may move my
		// arousal around" covers the whole set as one decision. Drives BC's own arousal system,
		// so it does nothing at all for a player whose meter is set to Inactive.
		key: "arousalControl", tab: "Permissions", heading: "Touch & arousal",
		label: "Arousal & Orgasm",
		tip: "Arousal raised or lowered, orgasm denied or forced, and numbness.",
		depth: 40, popup: "arousal", setup: "standard",
	}),

	// --- Trance Defaults ---
	// A different KIND of setting from the permissions above, and the standards are inverted for a reason.
	// The permissions answer "may someone else do this to me", so they start off. These answer "what is
	// being under actually like for me", the baseline of a trance she already consented to by accepting an
	// induction, so per the design doc they start ON. They gate on hypnoEnabled only, NOT on the matching
	// permission: a player who wants trance to feel like nothing can switch them off.
	toggle({
		// Freeze on entering trance.
		key: "tranceCannotMove", tab: "Trance Defaults",
		label: "Cannot Move",
		on: true, setup: "standard",
	}),
	toggle({
		// With tranceCannotMove: the trance's freeze is the full hold, so no one else can move her either
		// (v1.12.0, DW 2026-11-14). Off by default: under, others may still adjust her.
		key: "tranceNoOneMoves", tab: "Trance Defaults",
		label: "...and no one else can move you either",
		needs: "tranceCannotMove", setup: "leave",
	}),
	toggle({
		// Block outgoing room chat while under.
		key: "tranceCannotSpeak", tab: "Trance Defaults",
		label: "Cannot Speak",
		on: true, setup: "standard",
	}),
	toggle({
		// Whether being silenced ALSO gags out-of-character asides — text in parentheses,
		// BC's own OOC convention: "(brb, dog needs out)".
		//
		// OFF by default (DW, 2026-09-16): stepping out of a scene to say something practical is
		// not part of the fiction, and silencing it strands people mid-scene with no way to say
		// "back in five" short of the safeword. So while the subject cannot speak, a message that
		// is ENTIRELY OOC still goes through; a line with any in-character content left after the
		// asides are stripped is blocked as before, so this cannot be used to smuggle real speech
		// past the block. Someone who wants total silence — no lifeline — ticks this. Governs both
		// the speechRestriction permission and the tranceCannotSpeak default, since both silence
		// the same way.
		key: "blockOOC", tab: "Trance Defaults",
		label: "Silence OOC too (text in parentheses)", under: true,
		setup: "leave",
	}),
	toggle({
		// Freeze-frame the subject's own view of their clothes on entering trance.
		//
		// DELIBERATELY OFF by default, unlike the three above. Those three are things the
		// subject *feels* happening to them; this one makes their own screen tell them
		// something untrue, which is a larger step and should not arrive unannounced on an
		// upgrade. Opt in.
		key: "tranceClothingFreeze", tab: "Trance Defaults",
		label: "Clothes Look Unchanged",
		setup: "standard",
	}),
	toggle({
		// Whether the room sees your reactions, as emotes.
		//
		// On by default: without it the add-on narrates a great deal that nobody but you can
		// read, so a scene that is rich from the inside is silent from the outside. Only things
		// somebody standing there could actually observe are ever emoted — perception effects
		// stay private by construction, since nobody can watch you fail to notice something.
		//
		// Worth being able to switch off all the same: emoting in a public room tells everyone
		// present that you are running this, and describes fairly intimate behaviour while it
		// does so.
		key: "roomSeesReactions", tab: "Trance Defaults",
		label: "Others See Your Reactions",
		on: true, setup: "leave",
	}),

	// --- Awareness ---
	toggle({
		// Permission to hide messages about clothing changes done to you.
		key: "suppressClothing", tab: "Awareness",
		label: "Clothing Changes",
		depth: 0, depthLabel: "Not noticing clothing changes", popup: "awareness", setup: "standard",
	}),
	toggle({
		// Permission to hide messages about restraints applied to or removed from you.
		key: "suppressBondage", tab: "Awareness",
		label: "Bondage Changes",
		depth: 0, depthLabel: "Not noticing bondage changes", popup: "awareness", setup: "standard",
	}),
	toggle({
		// v1.29.5: while she does not notice bondage, her own screen leaves her restraints out too
		// (keeping the pose they force). Off by default. illusion.ts restraintsHidden.
		key: "hideBondageSight", tab: "Awareness",
		label: "...and hide the bondage on your own screen", under: true,
		setup: "leave",
	}),
	toggle({
		// Permission to hide messages about activities done to you (touching, kissing).
		// Hides the message only — arousal still applies.
		key: "suppressActivities", tab: "Awareness",
		label: "Touches / Activities",
		depth: 0, depthLabel: "Not noticing touches", popup: "awareness", setup: "standard",
	}),
	toggle({
		// Hide the hypnotist's trigger-setup lines while a trigger is being planted, so the
		// subject knows something is being given but not what, and never sees the phrase.
		// Lives with the other awareness settings because it is the same kind of thing:
		// choosing not to be shown something that is happening to you.
		key: "suppressTriggerSetup", tab: "Awareness",
		label: "Trigger setup (hide what is planted)",
		setup: "leave",
	}),

	// --- Triggers ---
	toggle({
		// Letting a hypnotist plant persistent triggers. Separate from everything else
		// because a trigger outlives the session that created it — the individual actions a
		// trigger fires still answer to their own permissions when it goes off.
		key: "triggerControl", tab: "Triggers",
		label: "Allow triggers to be planted in you",
		depth: 60, depthLabel: "Planting triggers", lasting: true, setup: "standard",
	}),
	toggle({
		// Letting a suggestion given under trance survive waking. Separate from triggerControl
		// because they are different bargains: a trigger lies dormant until someone says a word,
		// while a carried suggestion is simply still true when you wake up.
		key: "carryForward", tab: "Triggers",
		label: "Suggestions that outlive the trance",
		depth: 60, lasting: true, setup: "standard",
	}),
	toggle({
		// Whether YOU may fire triggers planted in you, by saying the phrase yourself.
		//
		// Its own setting rather than a rung on the scope ladder, because the ladder answers
		// "which OTHER people may fire this" and evaluating it against yourself gave answers
		// nobody chose: `everyone` and `notblack` trivially include you, and `dominants`
		// compared your own reputation against itself plus 25, which is always true. So three
		// scopes allowed self-firing and four did not, for no reason a player could predict.
		//
		// Off by default. A trigger's whole fiction is that someone else put it there and it
		// fires outside your control; someone who wants to reinforce their own conditioning can
		// tick this, while someone who does not would otherwise have to discover it happening.
		key: "selfTrigger", tab: "Triggers",
		label: "You can fire your own triggers",
		setup: "leave",
	}),
	toggle({
		// Whether `/echs triggers` shows you the phrases that fire your own triggers.
		//
		// OFF by default, which is the design doc's "trigger words hidden by default, with a
		// player setting to show them". Hiding is the interesting default — you cannot decide
		// not to react to a word you have not read — but it is a preference rather than a
		// protection, and it is the subject's own to set. Anyone determined to see their
		// triggers can tick this, which is the same "feels locked, isn't literally" layer the
		// doc describes everywhere else.
		key: "showTriggerWords", tab: "Triggers",
		label: "Show trigger words when you list them",
		setup: "leave",
	}),
	toggle({
		// Every trigger matches whole words only, whatever the installer chose — so a trigger
		// cannot go off in the middle of an ordinary word. Off by default: substring matching is
		// what every trigger did before v0.87.0.
		key: "strictTriggerMatch", tab: "Triggers",
		label: "Triggers fire only on whole words",
		setup: "leave",
	}),

	// --- General ---
	toggle({
		// Come back CLEAR after a disconnect instead of resuming where you left off.
		//
		// Off by default, because BC drops people constantly and losing a scene to a thirty-second
		// network blip is the worse outcome. On, nothing survives a reconnect — no trance, no
		// carried suggestion, and no remaining trigger time. The escape hatch for anyone who does
		// not want a technical failure to be a way of being held.
		key: "releaseOnDisconnect", tab: "General",
		label: "Release everything if you disconnect",
		setup: "leave",
	}),
	toggle({
		// A glow and a light wash of colour over the room view when a spoken command lands or a trigger
		// fires (JAX, 2026-11-02; DW 2026-11-05): something for the eyes to follow besides text. Hers alone.
		key: "commandPulse", tab: "General",
		label: "Pulse when a command lands or a trigger fires",
		on: true, setup: "leave",
	}),
	toggle({
		// Let other ECHS players see a spiral over you in a room (v1.7.0; Biker, Lianne; DW 2026-11-08:
		// on by default). Off, your client still answers their panel, but says not to draw the icon.
		key: "showEchsIcon", tab: "General",
		label: "Show others that I run ECHS (a spiral over you in rooms)",
		on: true, setup: "leave",
	}),

	// --- Not a tick box ---
	toggle({
		// Dreamlike veil over the screen while under.
		key: "tranceScreenFade",
		on: true, setup: "standard",
	}),
];

export type ToggleKey = (typeof TOGGLES)[number]["key"];
export type FeatureToggles = Record<ToggleKey, boolean>;

/** The entries that fit, by key. */
export function togglesWhere(fits: (t: Toggle) => boolean): ToggleKey[] {
	return TOGGLES.filter(fits).map((t) => t.key);
}

/** Every box at its standard. */
export function standardToggles(): FeatureToggles {
	return Object.fromEntries(TOGGLES.map((t: Toggle) => [t.key, !!t.on])) as FeatureToggles;
}

/** What lets someone else DO something to her: none of these ticked is as silent as a fresh install. */
export const PERMISSION_KEYS = togglesWhere((t) => !!t.heading || !!t.lasting);

export const STARTER_FEATURES = togglesWhere((t) => !!t.starter);
