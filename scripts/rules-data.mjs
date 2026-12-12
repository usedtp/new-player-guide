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

/** The six abilities, in sheet order. */
export const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];

/**
 * One word each for a high and a low score. PHB 2024, chapter 2, Step 3 "Describe Appearance and Personality": the
 * tables of descriptive words for a high or low score in each ability (rulebooks/phb-2024.txt).
 */
export const PERSONALITY_WORDS = {
  str: { high: "Direct", low: "Indirect" },
  dex: { high: "Poised", low: "Hesitant" },
  con: { high: "Hearty", low: "Squeamish" },
  int: { high: "Curious", low: "Uninformed" },
  wis: { high: "Attentive", low: "Rash" },
  cha: { high: "Charming", low: "Reserved" }
};

/**
 * Big-picture ideas per scene, each with the ability it leans on (null: any) and the 2024 action it usually is.
 * Talking: PHB 2024, chapter 1, Social Interaction and the Influence and Search actions ("you can try to Influence a
 * creature or use the Search action to read the creature's body language"). Exploring: the Search, Study, Utilize
 * and Help actions. Fighting: flight-plan runs the turn; these are only what the character wants from the fight.
 */
export const IDEAS = {
  talking: [
    { key: "learn", ability: "wis", action: "search" },
    { key: "trust", ability: "cha", action: "influence" },
    { key: "persuade", ability: "cha", action: "influence" },
    { key: "mislead", ability: "cha", action: "influence" },
    { key: "watch", ability: "wis", action: "search" }
  ],
  exploring: [
    { key: "look", ability: "wis", action: "search" },
    { key: "study", ability: "int", action: "study" },
    { key: "use", ability: "dex", action: "utilize" },
    { key: "help", ability: null, action: "help" }
  ],
  fighting: [
    { key: "protect", ability: "con", action: null },
    { key: "clever", ability: "int", action: null },
    { key: "parley", ability: "cha", action: null },
    { key: "finish", ability: "str", action: null }
  ]
};

/** The backstory line quotes at most this many characters of the sheet's backstory. */
export const BACKSTORY_QUOTE_MAX = 140;
