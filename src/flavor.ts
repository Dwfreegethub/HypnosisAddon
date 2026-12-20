import { tellPlayer, tellRoom, fillTokens } from "./notify";
import type { GarmentId } from "./undress";
// Flavor text for things that happen TO the subject.
//
// Lives in its own module, imported by both voice.ts (spoken suggestions) and remote.ts
// (panel buttons), so the same effect reads the same way regardless of how it was
// triggered — the subject shouldn't be able to tell from the wording whether the hypnotist
// clicked a button or said the words.
//
// Tone: everything here is written from inside the loss of control. The body acts, then the
// subject notices; intention arrives late or not at all. Releases keep the same register —
// control returning is still something that happens to them, not something they did.

export type FlavorKey =
	| "movement-block"
	| "movement-release"
	/** The full hold (v1.12.0): no one else can move her either. */
	| "movement-lock"
	| "follow-block"
	/** Since v1.36.0 also ends the stay-in-the-room hold, so its lines speak of either. */
	| "follow-release"
	/** Stay in the room (v1.36.0): she cannot walk out of it. */
	| "stay-block"
	| "stay-release"
	/** Anonymous (v1.37.0): everyone else is "Someone" to her. */
	| "anonymous-block"
	| "forget-this"
	| "forget-all"
	| "anonymous-release"
	| "clothing-block"
	/** Tried to open the wardrobe while blocked. */
	| "clothing-blocked-attempt"
	| "clothing-release"
	| "kneel"
	| "stand"
	// The rest of the pose catalogue (v0.85.0). Each is a suggestion id as well.
	| "kneel-spread"
	| "legs-spread"
	| "legs-closed"
	| "all-fours"
	| "lie-down"
	| "hands-behind"
	| "arms-behind"
	| "elbows-behind"
	| "arms-up"
	| "arms-out"
	| "arms-relax"
	/** A pose matched and was permitted, and BC did not take it — bondage, most likely. */
	| "pose-blocked"
	// Feelings (v1.89.0): a feeling with its face. Suggestion ids too.
	| "feel-happy"
	| "feel-giggly"
	| "feel-shy"
	| "feel-proud"
	| "feel-obedient"
	| "feel-release"
	// Sensations (v1.91.0): a sensation with a small face, in the feeling's place.
	| "sense-warm"
	| "sense-cold"
	| "sense-heavy"
	| "sense-tingly"
	// Her face (v1.11.0). Each is a suggestion id as well.
	| "tongue-hang"
	| "tongue-out"
	| "mouth-open"
	| "mouth-parted"
	| "lip-bite"
	| "smile"
	| "grin"
	| "smirk"
	| "pout"
	| "moan"
	| "mouth-close"
	| "eyes-closed"
	| "eyes-wide"
	| "eyes-dazed"
	| "eyes-hearts"
	| "eyes-open"
	| "blush"
	// v1.16.5: more of her face.
	| "frown"
	| "mouth-sad"
	| "wince"
	| "brows-raised"
	| "brow-raise"
	| "brows-furrow"
	| "drool"
	| "tears"
	| "face-dry"
	| "face-relax"
	/** A face matched and was permitted, and BC did not take it. */
	| "face-blocked"
	| "speech-block"
	| "speech-release"
	// Hearing only one voice (v0.93.0). Private only: nobody can watch someone stop hearing.
	| "hear-voice"
	| "words-veil"
	| "words-veil-release"
	| "hear-name"
	| "hear-release"
	// Sight (v0.93.0), BC's three blindness levels. Private only, like hearing.
	| "sight-dim"
	| "sight-dark"
	| "sight-blind"
	| "sight-release"
	/** Asked for more darkness than her own settings allow; BC stopped it short. */
	| "sight-capped"
	/** Shown each time a silenced player actually tries to say something. */
	| "speech-blocked-attempt"
	| "awareness-block"
	| "awareness-release"
	| "clothing-awareness-block"
	| "clothing-awareness-release"
	| "bondage-awareness-block"
	| "bondage-awareness-release"
	| "touch-block"
	| "touch-release"
	/** Numbness — the sensation itself, where touch-block above is only the knowing. */
	| "numb-block"
	| "numb-release"
	/** v1.44.0: "you cannot touch others" placed and lifted, and bumping into it (or into our Freeze). */
	| "touch-others-block"
	| "touch-others-release"
	| "touchothers-frozen"
	| "touchothers-blocked"
	/** Tried to touch themselves while frozen. */
	| "selftouch-frozen"
	/** Tried to touch themselves while blocked outright. */
	| "selftouch-blocked"
	/** The block being PLACED, which is a different moment from bumping into it. */
	| "selftouch-applied"
	/** A trigger placed a restriction the subject was never told about. Deliberately vague:
	 * they heard no instruction, so naming the part would tell them what the trigger did. */
	| "restriction-settles"
	| "selftouch-part-release"
	// Arousal. The four levels are suggestion ids as well as flavor keys, same as the rest.
	| "arousal-none"
	| "arousal-light"
	| "arousal-high"
	| "arousal-full"
	| "orgasm-force"
	| "orgasm-deny"
	| "orgasm-allow"
	/** A forced orgasm that ran into denial, edging, or a chastity item. */
	| "orgasm-refused"
	/** Our denial holding back an orgasm the game itself tried to start (a toy, a touch). */
	| "orgasm-held"
	/** The player's arousal meter is switched off entirely, so none of this can land. */
	| "arousal-unavailable"
	| "illusion-block"
	| "illusion-release"
	/** A garment comes off. The one effect here the whole room can genuinely watch. */
	| "undress"
	/** One named garment ("take your bra off"), said as "undress" is. */
	| GarmentId
	/** The garment named isn't on her. */
	| "undress-missing"
	/** Everything, in one go. */
	| "undress-all"
	/** Asked to undress with nothing left to take off. */
	| "undress-bare"
	/** A restriction (freeze, wardrobe block) that was said, permitted and deep enough, and still
	 * did not take hold in the game. Private only: the room must not be told of a freeze that is not there. */
	| "effect-failed"
	/** "Follow me" said, permitted and deep enough, but nothing could lead her anywhere: her own
	 * leashing setting is off, or the room blocks leashing. Private, like effect-failed. */
	| "follow-unavailable"
	/** Hands bound, or a lock that is not ours. */
	| "undress-blocked"
	/** Told to strip while OUR OWN freeze is holding her. Distinct from undress-blocked,
	 * which means someone else's lock. */
	| "undress-frozen"
	/** A trigger too faded to do anything, firing as a feeling and nothing more. */
	| "trigger-ghost"
	/** The installer re-established their triggers during a session. */
	| "trigger-reinforced"
	// "Sink deeper" (v0.95.0). The room sees a success; a failure is private.
	| "deepen"
	| "deepen-failed"
	// v0.96.0: fighting back up a tier or out (the room sees it).
	| "deepen-surface"
	| "deepen-woke"
	// v0.97.0: fighting back up a little, inside the same tier. Private.
	| "deepen-rise";

/** Public counterparts, for the things somebody standing there would actually see.
 *
 * Only a subset has one, and the split is the whole point: perception effects are
 * unobservable by definition. Nobody can watch you fail to notice your own clothes, so
 * awareness, touch-blocking, the illusion and the arousal levels stay private — while
 * reaching for yourself and stopping, or opening your mouth and producing nothing, are
 * plainly visible and should not be silent to the room.
 *
 * {name} is required: room lines are emitted verbatim (see notify.tellRoom), so nothing
 * else supplies the name. {their} / {them} /
 * {themselves} come from the player's chosen pronouns; the character's NAME is always the
 * subject of the sentence, which fixes the verb as third-person singular and saves writing
 * a they/them variant of every line. */
const PUBLIC_LINES: Partial<Record<FlavorKey, string[]>> = {
	"movement-block": [
		"{name} goes very still, mid-motion.",
		"{name} stops moving, as though the idea had gone.",
	],
	"movement-release": ["{name} moves again, a little unsteadily.", "Something lets go of {name}."],
	"movement-lock": [
		"{name} goes perfectly still, as if set in stone.",
		"{name} stops, and stays stopped, like a statue.",
	],
	// Follow is observable in the same way going still is: nobody sees the compulsion land,
	// but they see {name} close the distance and keep it closed. Naming {name} is required —
	// room lines carry no sender.
	"follow-block": [
		"{name} stays close, unwilling to let any distance open.",
		"{name} keeps near, as though on an invisible leash.",
	],
	"follow-release": ["{name} relaxes, free to come and go again."],
	// Nobody sees a door refuse her, only that she settles in and stays.
	"stay-block": [
		"{name} settles in, as though the room had closed gently around {them}.",
		"{name} glances at the way out, and then simply doesn't think of it again.",
	],
	"stay-release": ["{name} glances toward the way out, free to go again."],
	"anonymous-block": [
		"{name}'s gaze slides over the faces in the room without catching on any of them.",
		"{name} looks around the room as though at a crowd of strangers.",
	],
	"anonymous-release": ["{name} looks around, and the faces seem to come back into focus for {them}."],
	"forget-this": ["{name}'s eyes go soft and unfocused for a moment, as if something had been quietly set aside."],
	"forget-all": ["{name}'s eyes go soft and unfocused for a moment, as if something had been quietly set aside."],
	"deepen-surface": [
		"{name} stirs, surfacing a little.",
		"{name}'s eyes flicker, a little more awake than before.",
	],
	"deepen-woke": [
		"{name} blinks hard, and comes fully awake.",
		"{name} shakes {their} head and surfaces, awake.",
	],
	deepen: [
		"{name}'s head lolls forward as {their} breathing slows further.",
		"{name} sags a little, sinking further away.",
		"{name}'s eyelids grow heavier, {their} breathing slow and even.",
	],
	kneel: ["{name} melts down to {their} knees and looks quietly content to be there.", "{name} kneels, unhurried and unquestioning, as if it were the sweetest idea in the world."],
	stand: ["{name} rises, without seeming to decide to.", "{name} is on {their} feet again."],
	// Every pose is as visible as kneeling, so each gets a room line. The body moves first and
	// the face stays soft, the same register as kneel.
	"kneel-spread": ["{name} sinks to {their} knees and lets them drift apart, unhurried."],
	"legs-spread": ["{name}'s feet slide apart until {their} stance is wide and open."],
	"legs-closed": ["{name}'s feet draw together and stay there, neat and still."],
	"all-fours": ["{name} goes down onto {their} hands and knees and stays there, content."],
	"lie-down": ["{name} lowers {themselves} to the floor and lies there, face down and quiet."],
	"hands-behind": ["{name}'s hands find each other behind {their} back and stay clasped there."],
	"arms-behind": ["{name}'s arms fold behind {their} back, forearms laid neatly together."],
	"elbows-behind": ["{name}'s elbows draw back behind {them} until they almost touch."],
	"arms-up": ["{name}'s arms rise over {their} head and stay there."],
	"arms-out": ["{name}'s arms lift out to either side and hold there, level."],
	"arms-relax": ["{name}'s arms drift down to {their} sides."],
	"pose-blocked": ["{name} shifts, trying to obey, but {their} body will not go there."],
	// A face is as visible as a pose, so each gets a room line too.
	"tongue-hang": ["{name}'s tongue slips out and hangs there, {their} eyes rolling up and away."],
	"tongue-out": ["The tip of {name}'s tongue peeks out between {their} lips and stays there."],
	"mouth-open": ["{name}'s mouth falls open and stays that way."],
	"mouth-parted": ["{name}'s lips part softly."],
	"lip-bite": ["{name} catches {their} lower lip between {their} teeth."],
	smile: ["A slow, dreamy smile spreads across {name}'s face."],
	// Feelings (v1.89.0): what the room can see of each.
	"feel-happy": ["{name} lights up, a warm, easy smile spreading across {their} face.", "{name} glows, quietly and plainly happy."],
	"feel-giggly": ["{name} dissolves into helpless giggles, cheeks going pink.", "A giggle bubbles out of {name}, and then another."],
	"feel-shy": ["{name} blushes and looks away, suddenly bashful.", "{name} goes pink and shy, peeking up through {their} lashes."],
	"feel-proud": ["{name} straightens, a pleased little smirk on {their} lips.", "{name} looks very pleased with {themselves}."],
	"feel-obedient": ["{name}'s face goes soft and dreamy, waiting to be told.", "{name} looks up, eager and docile."],
	"feel-release": ["{name}'s face settles back to {their} own."],
	// Sensations (v1.91.0): what the room can see of each.
	"sense-warm": ["{name} relaxes into some private warmth, a soft flush rising in {their} cheeks.", "{name} sighs, warm and loose, a little pink."],
	"sense-cold": ["{name} shivers and hugs {themselves}, though the room is not cold.", "{name} shivers, goosebumps rising on {their} skin."],
	"sense-heavy": ["{name}'s eyelids droop and {their} limbs go slack, heavy and slow.", "{name} sags a little, as if {their} body weighs twice what it did."],
	"sense-tingly": ["{name} gives a small start, eyes widening, a little pink.", "{name} squirms faintly, as if something is tingling under {their} skin."],
	grin: ["{name} breaks into a wide, helpless grin."],
	smirk: ["One corner of {name}'s mouth curls up into a smirk."],
	pout: ["{name}'s lower lip pushes out into a pout."],
	moan: ["{name}'s lips shape a soft, silent moan."],
	"mouth-close": ["{name}'s mouth closes and {their} lips settle."],
	"eyes-closed": ["{name}'s eyes drift closed."],
	"eyes-wide": ["{name}'s eyes go wide."],
	"eyes-dazed": ["{name}'s eyes glaze over, empty and soft."],
	"eyes-hearts": ["{name}'s eyes go soft, little hearts shining in them."],
	"eyes-open": ["{name}'s eyes open again."],
	blush: ["A deep blush rises in {name}'s cheeks."],
	frown: ["{name}'s mouth turns down into a frown."],
	"mouth-sad": ["{name}'s face falls, sad and soft."],
	wince: ["{name} winces, {their} mouth pulling tight."],
	"brows-raised": ["{name}'s eyebrows lift."],
	"brow-raise": ["One of {name}'s eyebrows arches up."],
	"brows-furrow": ["{name}'s brow furrows."],
	drool: ["A thin line of drool slips from the corner of {name}'s mouth."],
	tears: ["Tears well up and spill down {name}'s cheeks."],
	"face-dry": ["{name}'s face is dry again."],
	"face-relax": ["{name}'s face smooths out and goes quiet."],
	"face-blocked": ["{name}'s face twitches, trying to obey, but will not quite do it."],
	// Placing a restriction is invisible — nothing happens for anyone to see. Only bumping
	// INTO one is observable, which is why the attempt keys carry the public lines and the
	// apply keys mostly do not. Movement and posture are the exceptions: going still and
	// kneeling are visible in themselves.
	// Undressing is the most observable thing in the add-on — it changes the character
	// everyone in the room is looking at, so unlike every other apply-time effect these get
	// a public line rather than staying silent.
	undress: [
		"{name} slips out of something slow and dreamy, and doesn't seem to mind being watched.",
		"{name}'s hands undo a fastening while {their} face stays somewhere soft and far away.",
		"Something of {name}'s comes off, set aside without a glance, unhurried and unbothered.",
	],
	"undress-all": [
		"{name} undresses steadily, piece after piece, dreamy and unhurried and glad to be seen.",
		"{name} bares everything with the soft, unbothered thoroughness of a habit.",
	],
	"undress-blocked": [
		"{name}'s hands move to undress and stop, held.",
		"{name} starts to undo something and cannot make {their} hands finish.",
	],
	"undress-frozen": [
		"{name} does not move to undress. {name} does not move at all.",
	],
	// A ghost is visible from outside as a hesitation and no more — which is exactly what it
	// is. The room should not be able to tell it apart from someone losing their thread.
	"trigger-ghost": [
		"{name} pauses, as though half-hearing {their} own name.",
		"Something goes across {name}'s face and does not stay.",
	],
	"clothing-blocked-attempt": [
		"{name} reaches for {their} clothes, and {their} hand drifts away again.",
		"{name} half-reaches for a fastening and seems to forget why.",
	],
	"selftouch-frozen": ["{name} twitches towards {themselves}, and nothing moves."],
	"touchothers-frozen": ["{name} starts to reach out, and nothing of {them} moves."],
	"touchothers-blocked": ["{name} reaches out, and {their} hand stops short of anyone."],
	"selftouch-blocked": [
		"{name} starts to reach for {themselves}, aches to, and doesn't.",
		"{name}'s hands stay exactly where they are, though {their} whole body plainly wishes otherwise.",
	],
	"speech-blocked-attempt": [
		"{name} opens {their} mouth, and nothing comes out.",
		"{name} tries to say something, and does not.",
	],
	"orgasm-refused": ["{name} strains for it, trembling, and something holds {them} back."],
	"orgasm-held": ["{name} shudders right at the brink, and does not go over."],
};

const LINES: Record<FlavorKey, string[]> = {
	"movement-block": [
		"Your body simply stops listening to you.",
		"You tell your legs to move. Nothing happens.",
		"Somewhere far off you decide to move, and the message never arrives.",
	],
	"movement-lock": [
		"You go still, all the way through. Not even another's hands could move you now.",
		"You set like stone. Whoever tries to move you will find you exactly where you are.",
		"Your body locks in place, and stays locked, whoever reaches for it.",
	],
	"movement-release": [
		"Control seeps back into your limbs.",
		"Your body is yours again. You hadn't noticed it stopped being.",
		"Something lets go of you, and you can move.",
	],
	"follow-block": [
		"Being near them is where you belong. The thought of letting distance open is faintly unbearable.",
		"Wherever they go, you go. It does not feel like a decision.",
		"An invisible tether draws you to their side, and staying there is the only comfortable place to be.",
	],
	"follow-release": [
		"Whatever was holding you loosens. Where you go is your own choice again.",
		"The pull fades, and where you stand is your own choice once more.",
	],
	// The door fades from her sight (DW, v1.36.1): nowhere else to go.
	"stay-block": [
		"The door fades, and then it is simply gone. There is nowhere else to go.",
		"You glance toward the door, and it isn't there any more. This room is all there is.",
		"The door blurs at the edges and disappears. There is nowhere else to be but here.",
	],
	"stay-release": [
		"The door is there again, as if it had never gone. You could leave, if you wanted to.",
		"A door takes shape where there was only wall. The way out is yours again.",
	],
	// "You will forget this" (v1.39.0, DW): she keeps everything now; it slips when she wakes.
	"forget-this": [
		"The words settle somewhere deep. Whatever happens now will not stay with you.",
		"Something in you lets go of keeping track. This part is not yours to remember.",
	],
	"forget-all": [
		"The words settle somewhere deep. When you wake, this whole trance will be gone from you.",
		"Something in you lets go of all of it. None of this is yours to keep.",
	],
	// Anonymous (v1.37.0, DW): she sees people, hears them, feels them, but cannot say who.
	"anonymous-block": [
		"The faces around you blur at the edges. You can see them, but you cannot say who any of them are.",
		"Names slip away from you. Everyone here is simply someone now.",
		"You look around the room and nobody is anybody. Just shapes, and voices, and hands.",
	],
	"anonymous-release": [
		"The faces sharpen, and their names come back to you one by one.",
		"Like a fog lifting, you know who everyone is again.",
	],
	// Apply-time: a possibility closing, with nothing reached for yet.
	"clothing-block": [
		"The idea of changing your clothes quietly stops being available.",
		"Your clothes settle into being simply what you are wearing, not something you could alter.",
		"Somewhere between you and your own buttons, a decision gets made without you.",
	],
	// Attempt-time: the moment you actually walk into it.
	"clothing-blocked-attempt": [
		"You reach for a fastening and forget what you were reaching for.",
		"Your hands will not go near your clothes, and you stop wondering why.",
		"The thought of changing slips away before you can hold on to it.",
	],
	"clothing-release": [
		"You could change your clothes, if you wanted to. The idea is available again.",
		"Whatever was standing between you and your clothes quietly isn't.",
		"Your hands remember what they were for.",
	],
	kneel: [
		"Your knees fold sweetly under you before you decide anything.",
		"Down feels right, and something in you is quietly pleased to go there.",
		"You are kneeling. You don't remember choosing to, and you like it here.",
	],
	stand: [
		"You rise, without quite deciding to.",
		"Something lifts you back onto your feet.",
		"You are standing again. The floor lets you go.",
	],
	"kneel-spread": ["You sink to your knees, and they drift apart on their own. It feels right to be open like this."],
	"legs-spread": ["Your feet slide apart. You don't remember deciding to, and you stay that way."],
	"legs-closed": ["Your feet draw together, and they stay there without being asked twice."],
	"all-fours": ["Down onto your hands and knees, and it feels like where you belong."],
	"lie-down": ["You lower yourself to the floor, face down, and the floor holds you."],
	"hands-behind": ["Your hands find each other behind your back and stay clasped there."],
	"arms-behind": ["Your arms fold behind your back, forearms together, as if tied."],
	"elbows-behind": ["Your elbows draw back until they nearly touch. It pulls, and you let it."],
	"arms-up": ["Your arms rise over your head and stay there, light and obedient."],
	"arms-out": ["Your arms lift out to either side and hold, level and steady."],
	"arms-relax": ["Your arms drift back down to your sides. They are yours again."],
	"pose-blocked": ["Your body tries to obey and cannot. Something already holding you won't let it."],
	"tongue-hang": ["Your tongue slides out and hangs there, and your eyes roll up and away. You can't seem to mind."],
	"tongue-out": ["The tip of your tongue slips out between your lips and stays there, silly and obedient."],
	"mouth-open": ["Your mouth falls open. It stays open, waiting."],
	"mouth-parted": ["Your lips part on their own, just a little."],
	"lip-bite": ["Your teeth find your lower lip and hold it."],
	smile: ["A smile spreads across your face before you know why. It feels good to wear it."],
	// Feelings (v1.89.0, job17 item 16): hers, in the second person.
	"feel-happy": [
		"Happiness wells up in you, warm and simple. You can't help smiling.",
		"Everything feels good. You are happy, and it shows on your face.",
	],
	"feel-giggly": [
		"A giggle rises in you and won't stay down. Everything is a little bit funny.",
		"You feel bubbly and silly, and the giggles keep escaping.",
	],
	"feel-shy": [
		"Shyness washes over you. Your cheeks go warm and you can't quite meet anyone's eyes.",
		"You feel small and bashful, and very aware of being looked at.",
	],
	"feel-proud": [
		"Pride swells in your chest. You did well, and you know it.",
		"You feel proud of yourself, and you can't hide how pleased you are.",
	],
	"feel-obedient": [
		"A soft, eager wish to obey settles over you. You want to be told what to do.",
		"You feel docile and willing, waiting for the next word.",
	],
	"feel-release": ["The feeling ebbs away, and your face is your own again."],
	// Sensations (v1.91.0): hers, in the second person.
	"sense-warm": [
		"Warmth spreads through you, slow and golden, from your chest out to your fingertips.",
		"You feel warm all over, soft and safe, and your cheeks flush with it.",
	],
	"sense-cold": [
		"A chill runs through you. Goosebumps rise on your arms and you can't stop shivering.",
		"You feel cold, so cold, and you want to curl up small.",
	],
	"sense-heavy": [
		"Your body grows heavy, so heavy. Your arms, your legs, your eyelids: all too heavy to lift.",
		"A deep, sinking heaviness settles over you, and moving feels like far too much work.",
	],
	"sense-tingly": [
		"A tingle starts somewhere and spreads, dancing over your skin.",
		"Your skin tingles all over, bright and fizzing, and you can't ignore it.",
	],
	grin: ["You grin, wide and helpless, and can't stop."],
	smirk: ["One side of your mouth curls up, all on its own."],
	pout: ["Your lower lip pushes out into a pout."],
	moan: ["Your lips shape a moan, soft and silent."],
	"mouth-close": ["Your mouth closes. Your lips are yours again."],
	"eyes-closed": ["Your eyes close. They are so much happier closed."],
	"eyes-wide": ["Your eyes go wide."],
	"eyes-dazed": ["Your eyes glaze over. There's nothing behind them that needs looking out."],
	"eyes-hearts": ["Your eyes go soft and full of hearts."],
	"eyes-open": ["Your eyes open again."],
	blush: ["Warmth floods into your cheeks, and you blush and blush."],
	frown: ["Your mouth turns down into a frown."],
	"mouth-sad": ["Your face falls. You feel small and sad, and you let it show."],
	wince: ["You wince before you know why."],
	"brows-raised": ["Your eyebrows lift."],
	"brow-raise": ["One eyebrow arches up, all on its own."],
	"brows-furrow": ["Your brow furrows."],
	drool: ["Your mouth goes slack and you drool, and you can't seem to mind."],
	tears: ["Tears well up and spill over. You let them."],
	"face-dry": ["Your face is dry again."],
	"face-relax": ["Your face smooths out and softens. It's yours again."],
	"face-blocked": ["Your face tries to obey and can't quite do it."],
	"speech-block": [
		"You go to answer and find there is nothing to answer with.",
		"The words are there. The way out of your mouth is not.",
		"Speaking stops seeming like something you know how to do.",
	],
	"speech-release": [
		"Your voice is handed back to you.",
		"The way to your own words opens up again.",
		"You could speak now. The thought arrives whole this time.",
	],
	"words-veil": [
		"The words go soft at the edges. You stop catching them, and somehow it doesn't matter.",
		"Their voice turns to a warm murmur. You won't know what it says. You'll just find yourself doing it.",
		"You stop following the words. They go somewhere under your listening.",
	],
	"words-veil-release": [
		"The murmur sharpens back into words you can follow.",
		"Their words come clear again.",
	],
	"hear-voice": [
		"The room goes quiet around one voice. It's the only one that reaches you now.",
		"Every other voice slides out of focus. One stays sharp, and it's the one that matters.",
		"You stop listening to the room. There's only one voice worth hearing.",
	],
	"hear-name": [
		"The room softens into murmur. Only your name cuts through it.",
		"Voices blur together. If one says your name, you'll hear it.",
		"Talk that isn't meant for you stops reaching you.",
	],
	"sight-dim": [
		"The room dims, as if someone turned the lights down.",
		"Your vision softens and greys at the edges.",
		"Everything is a little harder to make out now.",
	],
	"sight-dark": [
		"The dark closes in. You can barely make anything out.",
		"Shapes blur into shadow. You can hardly see.",
		"Most of the light slips away from your eyes.",
	],
	"sight-blind": [
		"Everything goes black. Your eyes are open, and there is nothing to see.",
		"The last of the light fades, and the darkness is complete.",
		"You cannot see. The dark doesn't feel like something to fight.",
	],
	"sight-release": [
		"Light seeps back in, and the room takes shape again.",
		"Your vision clears.",
		"You can see again.",
	],
	"sight-capped": ["The dark deepens, but not all the way. Some light stays with you."],
	"hear-release": [
		"The room's voices come back, one after another.",
		"Sound fills back in around you. You can hear everyone again.",
		"The murmur sharpens into words again, all of them.",
	],
	// Suppression flavor leans on absence rather than sensation — the point isn't that it
	// feels different, it's that nothing arrives to be noticed in the first place.
	"awareness-block": [
		"Things are happening to you. None of them seem worth noticing.",
		"Whatever is being done, it stops reaching you somewhere on the way.",
		"You stop keeping track of what is being done to you. It was never important.",
	],
	"awareness-release": [
		"You start noticing what's being done to you again.",
		"The world reattaches itself to your body.",
		"Details you had stopped collecting begin arriving again.",
	],
	// The per-category lines. Clothing and bondage had no wording of their own because they
	// had no suggestion of their own — only touch did — and "you will not notice your
	// clothing" landed on the broad line, which took whatever else was permitted along with
	// it and said the broad thing. Same register as awareness-block: absence, not sensation.
	"clothing-awareness-block": [
		"What you are wearing stops being something you keep track of.",
		"Clothes come and go. It does not seem to be your concern.",
		"Whatever is on you is on you. You stop checking.",
	],
	"clothing-awareness-release": [
		"You notice what you are wearing again.",
		"Your clothes are yours to keep track of once more.",
	],
	"bondage-awareness-block": [
		"Whatever holds you holds you. You stop noticing it being put there.",
		"Rope and leather become part of the furniture.",
		"Restraint arrives without an announcement.",
	],
	"bondage-awareness-release": [
		"You notice what holds you again.",
		"Every knot and buckle reports back.",
	],
	"touch-block": [
		"Hands on you stop registering as anything at all.",
		"You are being touched. The information simply doesn't arrive.",
		"Touch happens somewhere far away from wherever you are.",
	],
	"touch-release": [
		"You can feel where you're being touched again.",
		"Your skin starts reporting back.",
		"Touch reaches you again, arriving where it should.",
	],
	// Numbness is the sensation, not the knowing — so these describe a body that has gone
	// quiet rather than attention that has wandered. The subject can still SEE they are
	// being touched, which is the difference from touch-block above and is deliberate:
	// watching it happen and feeling nothing is the better half of this.
	"numb-block": [
		"You can see it happening. Your body declines to have an opinion about it.",
		"Hands move over you and land on nothing at all.",
		"Somewhere between your skin and you, the message stops being delivered.",
		"You are being touched, and it is happening to somebody else's body.",
	],
	"numb-release": [
		"Your body comes back, all at once, and remembers what it was feeling.",
		"Sensation returns to your skin like warmth to a cold hand.",
		"You can feel again, and everything that was quiet is suddenly not.",
	],
	// Undressing is the most observable thing in the add-on — it changes the character
	// everyone in the room is looking at. These read as the hands acting first and the
	// intention arriving late, same register as the rest, but they are not secrets.
	undress: [
		"Your hands find the fastening before you've decided anything, and go willingly.",
		"It comes off easy, and some warm, unhurried part of you is glad to be seen.",
		"Taking it off feels like the obvious, pleasant thing to have been doing.",
	],
	"undress-all": [
		"Your hands work without consulting you, unhurried, until there is nothing left to bare.",
		"Piece by piece it goes, and none of it feels like a decision — only something easy and warm.",
		"You undress the way you would sink into a habit — thorough, dreamy, glad to.",
	],
	"effect-failed": [
		"The words reach you, but for once your body does not answer them.",
		"Something tries to settle over you and slides off.",
	],
	"follow-unavailable": [
		"The urge to follow rises, and finds nowhere to go.",
		"Something wants you at their side, and cannot take you there.",
	],
	"undress-bare": [
		"Your hands go looking for something to take off and find nothing there.",
		"There is nothing left to remove. Your hands settle again.",
	],
	"undress-missing": [
		"Your hands go to take it off, and find you aren't wearing one.",
	],
	"undress-blocked": [
		"Your hands try, and something holds them where they are.",
		"You go to undress and find you cannot — something else has that decision.",
	],
	// Deliberately worded like selftouch-frozen's third line, because it is the same fact:
	// you were told to do something with your hands and your hands are not yours right now.
	"undress-frozen": [
		"Undressing would require moving, and you cannot move at all.",
		"You are told to undress. Nothing of yours so much as shifts.",
	],
	// Deliberately says nothing about triggers, and never names one. The subject is not told
	// what almost happened — that is the whole of what a trigger keeps back — only that
	// something reached for them and did not arrive.
	"trigger-ghost": [
		"Something in you turns over, faintly, and settles again.",
		"A word goes past you and almost catches. Almost.",
		"For a moment you were about to do something. The moment goes.",
	],
	"trigger-reinforced": [
		"Something already inside you is gone over again, and set more firmly.",
		"You do not know what was just deepened. It was deepened all the same.",
	],
	deepen: [
		"Your mind clouds further as you sink down into a deeper trance.",
		"You slip further down. It is quieter here.",
		"The words pull you lower, and you let them.",
		"Another layer of you goes soft and still.",
	],
	"deepen-failed": [
		"You drift for a moment, and settle back where you were.",
		"The words wash over you without taking you any lower.",
	],
	"deepen-surface": [
		"You push against it, and for once the pull gives. You come up a little, clearer.",
		"You fight the words off and rise, a layer nearer the surface.",
		"Something in you refuses. You drift upward, a little more yourself.",
	],
	"deepen-rise": [
		"You push back, and rise a little. Not far, but it is yours.",
		"You fight the pull and gain a little ground toward the surface.",
		"Something in you digs in, and you come up a fraction.",
	],
	"deepen-woke": [
		"You fight it all the way up, and break the surface. You are awake.",
		"You refuse, and keep refusing, and suddenly you are clear-headed and awake.",
	],
	"touch-others-block": [
		"Your hands are for keeping to yourself now. Reaching for anyone else simply isn't something you do.",
		"Something settles between your hands and everyone else in the room.",
	],
	"touch-others-release": [
		"Your hands are free to reach for others again.",
		"Whatever kept your hands to yourself lets go.",
	],
	"touchothers-frozen": [
		"You go to reach for them, and nothing of yours moves.",
		"Reaching for anyone would mean moving, and you cannot move.",
	],
	"touchothers-blocked": [
		"Your hand stops short. You cannot touch anyone else right now.",
		"You reach out, and your hands keep to themselves.",
	],
	"selftouch-frozen": [
		"Your hand doesn't move. Nothing of yours does.",
		"You go to reach for yourself and find nothing answers.",
		"Reaching would require moving, and you cannot move at all.",
	],
	"selftouch-blocked": [
		"Your hands stay exactly where they are, however much you would like them not to.",
		"You want to touch yourself — and your hands stay put, and the wanting only sharpens.",
		"Touching yourself isn't among the things you're allowed right now, and the ache of that is its own reward.",
	],
	"selftouch-applied": [
		"Reaching for yourself quietly stops being one of your options, and part of you thrills at that.",
		"Something closes off between you and your own hands, and leaves the wanting nowhere to go.",
		"You will not be touching yourself. The decision is already made, it was not yours, and you find you don't mind.",
	],
	// DW's wording, near enough: a restriction lands and the subject finds the not-knowing
	// interesting rather than alarming. It has to stay vague — a trigger fires with no
	// spoken instruction, so naming the part would hand them what the trigger does.
	"restriction-settles": [
		"You feel something close off. You are not sure what yet, and the not-knowing is oddly interesting.",
		"A small door shuts somewhere in you. You will find out which one when you reach for it.",
		"Something has been put out of your reach. You will discover what when your hands get there.",
	],
	"selftouch-part-release": [
		"Your hands are your own again, all of you within reach.",
		"Whatever was keeping you from yourself lets go.",
	],
	// Arousal flavor keeps the same register as the rest: the body reacts first and the
	// subject finds out afterwards. Going DOWN is written as something being taken away
	// rather than as relief, so no direction of this reads as the subject's own doing.
	"arousal-none": [
		"Whatever was building in you is simply put down somewhere you cannot reach.",
		"The heat goes out of you. You don't remember wanting anything.",
		"Your body cools, and takes the wanting with it.",
	],
	"arousal-light": [
		"A slow warmth curls low in you and gets comfortable, like it means to stay.",
		"A small heat starts up somewhere, uninvited and not unwelcome.",
		"You catch yourself wanting, and you don't remember when that started.",
	],
	"arousal-high": [
		"The wanting floods in all at once, and suddenly nothing in the room exists but how much you want it.",
		"Your body goes suddenly, shamelessly desperate, and no part of that was your idea.",
		"Heat climbs through you faster than you can have an opinion about it, and you stop trying to.",
	],
	"arousal-full": [
		"You are right at the edge, trembling, and something is holding you there.",
		"Everything in you is gathered and waiting, aching, one word from going over.",
		"You are so close it hurts, and going the rest of the way is not up to you — and oh, you want it to be.",
	],
	"orgasm-force": [
		"You go over, because you were told to, and the relief of not choosing is its own sweetness.",
		"Your body obeys before you understand what it was asked, and it feels wonderful to.",
		"It takes you, and you let it, because letting it was never the question.",
	],
	"orgasm-deny": [
		"The way over closes quietly, and you accept that it is closed — even as you strain toward it.",
		"You can get close, deliciously close, and no further, and you find you don't argue.",
		"Finishing stops being one of the things available to you, and the wanting just pools and stays.",
	],
	"orgasm-allow": [
		"The way over is open again, warm and waiting, whenever you're offered it.",
		"Something unlocks low in you, eager, and you could finish now.",
		"Whatever was standing in the way steps aside, and your body knows it at once.",
	],
	"orgasm-held": [
		"You reach the very edge, and it will not let you over. You stay there, aching.",
		"Everything tips toward release, and the way over stays shut.",
		"You get right to the brink and hang there, as you were told you would.",
	],
	"orgasm-refused": [
		"You strain for it, right to the edge, and something holds you back. Nothing gives.",
		"You are told to go over, and you cannot — the wanting only builds with nowhere to go.",
		"Your body reaches for it, finds the way shut, and hangs there aching.",
	],
	// The illusion's flavor has one job the others don't: it must not describe a CHANGE,
	// because the subject is supposed to believe nothing has changed. So it reads as
	// attention sliding off the question rather than as anything being done.
	"illusion-block": [
		"You stop wondering what you have on. You know what you have on.",
		"Looking down settles nothing and you lose interest in looking again.",
		"However you are dressed is however you are dressed. The question closes.",
	],
	"illusion-release": [
		"You look down, properly this time, and see what is actually there.",
		"Your eyes finally land on yourself, and the answer is not the one you were carrying.",
		"Whatever was smoothing the question over lets go of it.",
	],
	// Deliberately plain rather than in-fiction: this one is a mismatch between the
	// hypnotist's expectation and the player's own settings, and dressing that up as
	// atmosphere would leave both of them confused about why nothing happened.
	"arousal-unavailable": [
		"Nothing reaches you there — your arousal meter is switched off in BC's preferences.",
	],
	// Short and repeatable — this one fires on every attempt, so it can't be a paragraph.
	"speech-blocked-attempt": [
		"The words don't come.",
		"Nothing comes out.",
		"Your mouth doesn't cooperate.",
		"The thought dissolves before it reaches your lips.",
	],
};

function pick(options: string[]): string {
	return options[Math.floor(Math.random() * options.length)];
}

/** A named garment reads as any garment coming off. */
const lineKey = (key: FlavorKey): FlavorKey => (key.startsWith("undress:") ? "undress" : key);

export function flavor(key: FlavorKey): string {
	return pick(LINES[lineKey(key)]);
}

/** The room-facing line for this effect, already name- and pronoun-filled, or null when
 * there is nothing anyone could have seen. */
export function publicFlavor(key: FlavorKey): string | null {
	const options = PUBLIC_LINES[lineKey(key)];
	return options ? fillTokens(pick(options)) : null;
}

/** Both halves at once. Every effect should go through this rather than reaching for
 * ChatRoomSendLocal, so the private line and the public one can never fall out of step —
 * and so adding a public variant to a key is the only edit needed to give it a voice. */
export function announce(key: FlavorKey): void {
	tellPlayer(flavor(key));
	const seen = publicFlavor(key);
	if (seen) tellRoom(seen);
}

/** A line she did not hear, now and then (suppression.ts paces it). Private: nobody sees this. */
export function announceOthersFade(kind: "voice" | "name"): void {
	tellPlayer(
		pick(
			kind === "voice"
				? [
						"Other voices murmur somewhere far away. They don't matter.",
						"Someone else is talking. The words slide past without landing.",
						"There's talk at the edge of the room, soft and meaningless.",
						"Voices drift by. None of them are the one you listen to.",
						"The room hums with words that aren't for you.",
					]
				: [
						"Voices wash past. None of them are saying your name.",
						"Words drift by, not meant for you, so they don't stay.",
						"The room murmurs on. Nothing in it is yours to hear.",
						"Someone speaks, but not to you, and it fades before it arrives.",
					],
		),
	);
}

/** A per-part block being PLACED, when the subject heard the instruction and so already
 * knows which part. Names it; nothing is revealed that they did not just hear.
 *
 * No public half: placing a restriction is invisible. */
export function announceBodyPartApplied(part: string): void {
	tellPlayer(
		pick([
			`Touching your ${part} stops being one of the things you are going to do.`,
			`Your ${part} quietly moves out of your own reach.`,
			`You will be leaving your ${part} alone now, and you do not mind.`,
		]),
	);
}

/** Body-part refusals name the part, so they are built rather than looked up — same
 * reasoning as bodyPartFlavor below, applied to the public half. Attempt-time: the subject
 * has actually reached for themselves, which is why this one the room can see. */
export function announceBodyPart(part: string): void {
	tellPlayer(bodyPartFlavor(part));
	tellRoom(
		fillTokens(
			pick([
				`{name} reaches for {their} ${part}, then seems to change {their} mind.`,
				`{name} half-reaches for {their} ${part} and loses interest partway.`,
				`{name}'s hands get as far as {their} ${part} before drifting away.`,
			]),
		),
	);
}

/** Body-part refusals name the part, so they can't come from the static table. Uses the
 * subject's hypnotist's own wording rather than a group name — being told "your breasts"
 * and refused about "ItemBreast" would break the spell rather badly. */
export function bodyPartFlavor(part: string): string {
	const options = [
		`Your hands move towards your ${part}, then you change your mind. You do not need to touch them.`,
		`You reach for your ${part} and lose interest halfway there.`,
		`Touching your ${part} stops seeming like something you were going to do.`,
		`Your hands get as far as your ${part} before forgetting why.`,
	];
	return options[Math.floor(Math.random() * options.length)];
}

/** The room-visible half of an induction beginning — what onlookers see while the hypnotist
 * works, before anything has landed. Choice-agnostic on purpose: the subject's private
 * agree / ignore / fight must never leak into what the room sees. Room-only (the subject gets
 * their own prompt), and gated by their "Others see your reactions" setting through tellRoom,
 * like every other public line. */
export function announceInductionBegin(): void {
	tellRoom(
		fillTokens(
			pick([
				"{name}'s eyes soften and go distant as a low voice draws {their} attention in.",
				"{name} goes quiet and still, {their} whole focus narrowing to a single voice.",
				"{name}'s gaze drifts, catches, and settles on something the rest of the room cannot hear.",
			]),
		),
	);
}

/** The subject's own line when an attempt misses and the hypnotist still has tries left.
 *
 * Deliberately says nothing about WHY. The subject already knows what they chose, so there
 * is nothing to tell them — and a pool that narrated the choice back would be wrong the
 * moment the roll, rather than the choice, is what decided it. Agreeing and missing reads
 * exactly like resisting and holding, which is also what keeps the room and hypnotist lines
 * below honest: all three describe the same visible non-event. */
export function inductionMissLine(): string {
	return pick([
		"The attempt doesn't quite land.",
		"Something in you almost gives, and then doesn't.",
		"The pull thins out before it reaches anything.",
		"For a moment it nearly catches. The moment passes.",
		"You feel the shape of it, and stay exactly where you are.",
	]);
}

/** The subject's line when the last attempt is spent and the cooldown starts. A separate
 * pool because this one is not "not yet" — it is "not again for a while", and the subject
 * is entitled to know the difference about their own state. */
export function inductionSpentLine(): string {
	return pick([
		"The attempt fades. You feel clear-headed, and harder to reach for a while.",
		"Whatever was reaching for you lets go. Your head is your own, and stays that way a while.",
		"It ebbs away and does not come back. You feel steadier, and less easy to move.",
	]);
}

/** The room-visible half of an attempt missing — the gap in the sequence, since onlookers
 * currently see an induction begin and see it land, and saw nothing at all in between.
 *
 * Choice-agnostic, for the same reason `announceInductionBegin` is: the subject's private
 * agree / ignore / fight must never leak. Every line here has to read the same whether they
 * cooperated and the roll missed or they fought it off outright, so nothing describes
 * effort, refusal or resolve — only that the moment passed. One pool for both the ordinary
 * miss and the spent last attempt, so the room cannot count the hypnotist's tries either.
 *
 * Tokens: only {name}, {their}, {them}, {themselves} are filled. Anything else ships as a
 * literal — see the v0.72.9 trigger-ghost bug and the guard test/notify.mjs now carries. */
export function announceInductionMiss(): void {
	tellRoom(
		fillTokens(
			pick([
				"{name}'s eyes flutter, drift, and then find the room again.",
				"Something almost settles over {name}, and then lifts.",
				"{name} sways a little, blinks, and the distance goes out of {their} gaze.",
				"For a breath {name} is somewhere else. Then {name} isn't.",
			]),
		),
	);
}

/** The line the HYPNOTIST's own client prints when an attempt of theirs misses.
 *
 * Why this exists: the miss was visible to them only on the subject's Information Sheet
 * panel. With that panel closed — which is most of the time — an attempt simply produced
 * nothing anywhere, and a userscript that produces nothing is indistinguishable from a
 * userscript that is broken. Rule 5, one screen removed.
 *
 * NO TOKENS. `fillTokens` fills from `Player`, and on this client Player is the hypnotist,
 * so a {name} here would print the hypnotist's own name for the subject's. The caller passes
 * the subject's name in and it is interpolated directly.
 *
 * Says that it ran and that it did not land. Not why, not how close — the band stays on the
 * panel where it already lives, and nothing here reveals the subject's choice. */
export function hypnotistMissFlavor(subject: string): string {
	return pick([
		`${subject} almost goes, and doesn't.`,
		`Something in ${subject} nearly gives way, then settles.`,
		`It reaches ${subject} and slides off.`,
		`${subject} wavers for a moment, and stays put.`,
	]);
}

/** The room-visible half of the subject going under — the hypnotist's signal that it landed,
 * since the private "you slip under" line never reaches them. Room-only, fired once on a real
 * successful induction and NOT on reconnect: recovery reuses the trance-apply path, which is
 * why this is called from the success branch rather than from applyTranceState. */
export function announceTranceEnter(): void {
	tellRoom(
		fillTokens(
			pick([
				"{name}'s eyes slip half-closed, and {their} whole body lets go.",
				"Something in {name} gives way, and the tension goes out of {them}, soft and unhurried.",
				"{name} sinks, breath slowing, wearing the loose calm of someone gone well under.",
			]),
		),
	);
}

// --- A trance running out on its own ------------------------------------------------------
//
// Until v0.82.2 the thirty-minute timeout ended a trance with one bare bracketed line on the
// subject's screen, "You come out of trance. (session timed out)", and nothing anywhere else.
// The hypnotist's only sign was their panel quietly flipping back to idle, and the room, which
// had watched the subject sink, never saw them surface. DW's tracker: "neither the hypnotist
// nor the subject receives notification or feedback." Same three screens as a missed
// induction (v0.76.0), for the same reason: an ending nobody is told about reads as the
// add-on having broken.
//
// CHOICE-AGNOSTIC, like every pool in this section. The timeout is the same thirty minutes
// whichever way the subject chose, so the lines only have to avoid narrating one: nothing
// about having held out, given in, or let go willingly. test/expiry.mjs checks the words.

/** The subject's own line when the trance runs out. The structural half — that it was the
 * time limit, not a person — is added by the caller in plain words. */
export function tranceExpiryLine(): string {
	return pick([
		"The trance thins out on its own, and you surface slowly.",
		"Whatever was holding you under loosens by itself, and the room comes back.",
		"The calm drains away of its own accord, and your head is your own again.",
	]);
}

/** "Wake me gently" on the check-in (v1.38.0): the start of the slow count up, then one line per
 * tier she rises. Hers only; the room sees the expiry line when she is all the way up. */
export function gentleWakeStartLine(): string {
	return pick([
		"You let go of the calm a little at a time, and begin to drift slowly upward.",
		"Slowly, gently, you start to rise. There is no hurry.",
		"You start the long, soft climb back up, one breath at a time.",
	]);
}

/** One number of a countdown deeper (v1.88.0): hers only, the roll comes on "one". */
export function countSinkLine(): string {
	return pick([
		"Down... a little further with the number.",
		"Each number draws you lower, softer, quieter.",
		"Sinking with the count. Nothing to do but listen.",
		"Lower... and the next number will take you lower still.",
	]);
}

export function gentleRiseLine(): string {
	return pick([
		"Rising... a little lighter now.",
		"Lighter. The room is a little clearer than it was.",
		"Drifting up. Your thoughts are coming back to you, slowly.",
		"A little closer to the surface.",
	]);
}

/** The room-visible half: onlookers watched the subject go under (announceTranceEnter) and
 * should see them come back. Gated by "Others see your reactions" through tellRoom, like every
 * other public line. Tokens: only {name}, {their}, {them}, {themselves} are filled. */
export function announceTranceExpiry(): void {
	tellRoom(
		fillTokens(
			pick([
				"{name} blinks slowly, and the distance goes out of {their} eyes as the trance wears off.",
				"The looseness drains out of {name} by degrees, and {name} surfaces on {their} own.",
				"{name} stirs and draws a longer breath, the trance having quietly run its course.",
			]),
		),
	);
}

/** The line the HYPNOTIST's own client prints when a trance of theirs runs out.
 *
 * NO TOKENS, for the reason hypnotistMissFlavor gives: fillTokens fills from Player, and on
 * this client Player is the hypnotist. The caller passes the subject's name in. */
export function hypnotistExpiryFlavor(subject: string): string {
	return pick([
		`${subject} comes up out of the trance unprompted.`,
		`The trance lets go of ${subject} by itself.`,
		`${subject} drifts back up out of trance.`,
	]);
}
