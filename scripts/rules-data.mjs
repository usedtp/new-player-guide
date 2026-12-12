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
    { key: "learn", ability: "wis", action: "search", check: "insight" },
    { key: "trust", ability: "cha", action: "influence", check: "persuasion" },
    { key: "persuade", ability: "cha", action: "influence", check: "persuasion" },
    { key: "mislead", ability: "cha", action: "influence", check: "deception" },
    { key: "watch", ability: "wis", action: "search", check: "insight" }
  ],
  exploring: [
    { key: "look", ability: "wis", action: "search", check: "perception" },
    { key: "study", ability: "int", action: "study", check: "investigation" },
    { key: "use", ability: "dex", action: "utilize", check: null },
    { key: "help", ability: null, action: "help", check: null }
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

/**
 * How an idea is done (story 4): the 2024 action, then the check it usually needs. PHB 2024 Rules Glossary:
 * Influence [Action] (no check if the creature is willing or unwilling; a check if hesitant, Influence Checks table:
 * Charisma (Deception), (Persuasion) and others), Search [Action] (a Wisdom check; Search table: Insight for a
 * creature's state of mind, Perception for a concealed creature or object), Study [Action] (an Intelligence check;
 * Investigation among the Areas of Knowledge), Utilize [Action] (an object that needs an action to work), Help [Action]
 * (an ally gets Advantage on their next check with a skill you choose). The check names are the skill keys of the
 * dnd5e sheet; the ability of each is in SKILL_ABILITY.
 */
export const ACTIONS = ["influence", "search", "study", "utilize", "help"];
export const SKILL_ABILITY = { insight: "wis", perception: "wis", persuasion: "cha", deception: "cha", investigation: "int" };
/** dnd5e's own skill keys, used to find the skill on the sheet. */
export const SKILL_KEY = { insight: "ins", perception: "prc", persuasion: "per", deception: "dec", investigation: "inv" };

/**
 * The play loop on the story card (story 5). PHB 2024, chapter 1, Rhythm of Play: "The Dungeon Master Describes a
 * Scene", "The Players Describe What Their Characters Do", "The DM Narrates the Results of the Adventurers' Actions",
 * where "the DM might ask the player to roll a die". The card's three lines follow these steps in order.
 */
export const PLAY_LOOP = ["describe", "you", "result"];

/**
 * "Yes, and" (story 9). DMG 2024 chapter 2: "Yes, and...": take what the others give and build on it; "No, but...":
 * offer an alternative instead of a flat no. A Build on it idea follows the other character's act: a chat line gets
 * an in-character reaction, a check gets the Help action (PHB 2024 Rules Glossary: Advantage on an ally's next check),
 * an item or spell gets a detail that fits. After BUILD_ON_MAX in a row from one player it stops until someone else acts.
 */
export const BUILD_ON_MAX = 3;
export const BUILD_ON_BY_KIND = { chat: "react", check: "help", item: "detail", spell: "detail" };

/**
 * "Coach away from bad habits" (story 10): the 14 habits of the design, in its order. nudge: the module can see it and
 * gives a private tip (hidden dice, the spotlight); the rest are taught only. Turn staller is handed to Flight Plan.
 * SPOTLIGHT_RUN: this many acts in a row out of combat by one player, with no other player acting, gets the tip.
 */
export const HABITS = [
  { key: "spotlight", nudge: true }, { key: "backseat" }, { key: "blocker" }, { key: "rulesLawyer" },
  { key: "murderhobo", nudge: true }, { key: "loneWolf", nudge: true }, { key: "exploiting" }, { key: "metagaming" }, { key: "staller" },
  { key: "cautious", nudge: true }, { key: "distracted", nudge: true }, { key: "soreLoser", nudge: true }, { key: "hiddenDice", nudge: true }, { key: "hook" }
];
export const SPOTLIGHT_RUN = 5;
/** SEARCH_RUN: this many Perception or Investigation checks in a row by one player, with no other act between, gets the "taking a chance" tip. */
export const SEARCH_RUN = 3;
/** IDLE_RUN: this many acts by other players while this player's character does nothing gets the "staying with the scene" tip. */
export const IDLE_RUN = 8;
/** LONE_FEET and LONE_MS: a player's character token more than this many feet from every other player character (2024 grid: each square 5 feet, diagonals too), out of combat, for this long, gets the "staying with the group" tip. */
export const LONE_FEET = 60;
export const LONE_MS = 2 * 60 * 1000;
/** Skills that look for danger or clues (2024 PHB Search and Study actions). */
export const SEARCH_SKILLS = ["prc", "inv"];
