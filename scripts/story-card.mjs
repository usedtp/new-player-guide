// "It's a story, not a win" (story 5): one short chat card, seen only by that player, that explains the play loop of
// the 2024 Player's Handbook (Rhythm of Play: the DM describes a scene, the players describe what their characters
// do, the DM narrates the results) and that failing a roll can make a better story. First session with the module:
// every player sees it once. Later sessions: at most once per session, and only players whose D&D experience is new.
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { getProfile } from "./profile.mjs";
import { PLAY_LOOP } from "./rules-data.mjs";
import { guideOn } from "./switch.mjs";

export const STORY_FLAG = "storyCardSeen";
const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** A browser load is one session: once shown, not again until the player reloads or comes back. */
let shownThisSession = false;

/**
 * The rule, pure: a GM never; at most once per session; the first session for every player; later sessions only for
 * a player whose D&D experience is new.
 */
export function cardDue({ gm = false, shown = false, seen = false, dnd = null } = {}) {
  if (gm || shown) return false;
  return !seen || dnd === "new";
}

/** Whether this user gets the card now. */
export function storyCardDue(user = game.user) {
  if (!user || !guideOn(user)) return false;
  return cardDue({ gm: user.isGM, shown: shownThisSession, seen: !!user.getFlag?.(MODULE_ID, STORY_FLAG), dnd: getProfile(user)?.dnd });
}

/** The card's HTML: the three-step loop and the line about failing. */
export function storyCardHTML() {
  const steps = PLAY_LOOP.map(k => `<li>${esc(L(`story.${k}`))}</li>`).join("");
  return `<div class="npg-story-card"><h3>${esc(L("story.title"))}</h3><ol>${steps}</ol><p>${esc(L("story.fail"))}</p><p>${esc(L("habits.cardLine"))}</p></div>`;
}

/**
 * Post the card to this user only, if it is due. Notes the first time on the user, so later sessions follow the
 * experience rule. force (the self-test, as GM) posts it without touching the session or the user's note.
 * Returns the chat message, or null.
 */
export async function showStoryCard(user = game.user, { force = false } = {}) {
  if (force) return postCard(user);
  if (!storyCardDue(user)) return null;
  shownThisSession = true;
  const msg = await postCard(user);
  if (!user.getFlag?.(MODULE_ID, STORY_FLAG)) await user.setFlag(MODULE_ID, STORY_FLAG, true);
  log().info("story card shown", { user: user.id });
  return msg;
}

function postCard(user) {
  return ChatMessage.create({
    content: storyCardHTML(),
    whisper: [user.id],
    speaker: { alias: L("story.from") },
    flags: { [MODULE_ID]: { storyCard: true } }
  });
}

/** A new session (tests only; Foundry starts one on every load). */
export function newSession() { shownThisSession = false; }
