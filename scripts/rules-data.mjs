// Every rule the guide leans on, with its 2024 rulebook source. Code reads these lists; it never names a rule from memory.

/** How much a player knows, asked twice: about D&D and about Foundry. */
export const EXPERIENCE = ["new", "some", "lots"];

/**
 * The 8 kinds of play a player can enjoy. DMG 2024, chapter 2, "Know Your Players" (rulebooks/dmg-2024.txt, the
 * headings Acting to Storytelling). "Instigating" is shown to players as "making things happen".
 */
export const PLAY_KINDS = ["acting", "exploring", "fighting", "instigating", "optimizing", "problem-solving", "socializing", "storytelling"];

/** A player picks at most this many kinds of play, so the answer says what they enjoy most. */
export const MAX_PLAY_KINDS = 2;

/**
 * DMG 2024, chapter 2, "Know Your Players", Socializing: "don't try to force these players to be more involved than
 * they want to be." A player who picks it gets light hints that never push them to act.
 */
export const LIGHT_HINTS_FOR = "socializing";

/**
 * The three kinds of scene a player picks from. PHB 2024, chapter 1, "Rhythm of Play": "The three main pillars of
 * D&D play are social interaction, exploration, and combat." Shown to players as Talking, Exploring and Fighting.
 */
export const SCENES = ["talking", "exploring", "fighting"];

/** A Talking scene's goal is one short line, like "get past the guard". */
export const GOAL_MAX = 100;
