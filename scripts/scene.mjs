// Pick my scene (story 2): each player picks Talking, Exploring or Fighting themselves, with an optional goal for
// Talking. A started combat that holds a token the player owns makes it Fighting on its own and hands the player to
// Flight Plan's bar; when that combat ends, the player's own pick shows again (it was never changed).
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { GOAL_MAX, SCENES } from "./rules-data.mjs";
import { getProfile, hintStyle, readForm } from "./profile.mjs";

export const SCENE_FLAG = "scene";
export const POINTER_FLAG = "pointerShown";
export const PICK_CLASS = "npg-scene-pick";
export const SCENE_ICONS = { talking: "fa-solid fa-comments", exploring: "fa-solid fa-compass", fighting: "fa-solid fa-hand-fist" };
const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** A clean pick: { type, goal }, goal only for Talking, one line of at most GOAL_MAX characters. Null if unknown. */
export function normalizeScene(raw) {
  if (!SCENES.includes(raw?.type)) return null;
  const goal = raw.type === "talking" ? String(raw.goal ?? "").replace(/\s+/g, " ").trim().slice(0, GOAL_MAX) : "";
  return { type: raw.type, goal };
}

/** The player's own pick, or null. */
export function getPick(user) {
  return normalizeScene(user?.getFlag?.(MODULE_ID, SCENE_FLAG));
}

/** Save the player's pick on their own user. */
export async function setPick(user, type, goal = "") {
  const pick = normalizeScene({ type, goal });
  if (!pick) throw new Error(`unknown scene ${type}`);
  await user.setFlag(MODULE_ID, SCENE_FLAG, pick);
  return pick;
}

/** True when a started combat holds a token whose actor this user owns. */
export function inCombat(user, combats = game.combats) {
  for (const combat of combats ?? []) {
    if (onlyCombats && !onlyCombats.has(combat.id)) continue;
    if (!(combat.started || combat.round > 0)) continue;
    for (const c of combat.combatants ?? []) {
      if (c.actor?.testUserPermission?.(user, "OWNER")) return true;
    }
  }
  return false;
}

/**
 * Self-test only: count only these combat ids (a Set), or every combat (null). The GM owns every actor, so a combat
 * already running in the GM's world would otherwise make the GM's test dock Fighting from the start.
 */
let onlyCombats = null;
export function countOnlyCombats(ids = null) { onlyCombats = ids; }

/** What the scene button shows: { type, goal, auto } where auto means combat set it. type is null before a pick. */
export function currentScene(user = game.user, combats = game.combats) {
  if (inCombat(user, combats)) return { type: "fighting", goal: "", auto: true };
  const pick = getPick(user);
  return { type: pick?.type ?? null, goal: pick?.goal ?? "", auto: false };
}

/** The sentence that hands a player in combat to Flight Plan's bar, or to the GM when Flight Plan is off. */
export function handOffText({ short = false } = {}) {
  const plan = !!game.modules.get("flight-plan")?.active;
  return L(short ? (plan ? "scene.short" : "scene.shortNoPlan") : (plan ? "scene.handOff" : "scene.handOffNoPlan"));
}

/** The first time only, a player new to Foundry gets an arrow and one sentence pointing at the scene button. */
export function pointerDue(user = game.user) {
  return hintStyle(getProfile(user)).pointOutButtons && !user?.getFlag?.(MODULE_ID, POINTER_FLAG);
}

/** The pick window's content: the optional goal for Talking. */
export function pickHTML(pick = null) {
  return `<p class="npg-intro">${esc(L("scene.intro"))}</p>
    <label class="npg-goal">${esc(L("scene.goal"))}
      <input type="text" name="goal" maxlength="${GOAL_MAX}" value="${esc(pick?.type === "talking" ? pick.goal : "")}" placeholder="${esc(L("scene.goalExample"))}">
    </label>`;
}

let open = null;

/**
 * Show the three big choices and save the one picked. Resolves to the pick, or null when closed. In combat the
 * window is not shown: the player is pointed to Flight Plan's bar instead.
 */
export function pickScene(user = game.user) {
  if (inCombat(user)) {
    ui.notifications.info(handOffText());
    return Promise.resolve(null);
  }
  if (open) return open;
  const pick = getPick(user);
  const choice = type => ({
    action: type, label: L(`scene.${type}.name`), icon: SCENE_ICONS[type], default: pick?.type === type,
    callback: (event, button, dialog) => ({ type, goal: readForm(button?.form ?? dialog?.element?.querySelector?.("form")).goal })
  });
  open = (async () => {
    const answer = await foundry.applications.api.DialogV2.wait({
      classes: [PICK_CLASS],
      window: { title: L("scene.title"), icon: "fa-solid fa-signs-post" },
      position: { width: 520 },
      content: pickHTML(pick),
      rejectClose: false,
      buttons: SCENES.map(choice)
    });
    if (!answer?.type) return null;
    const saved = await setPick(user, answer.type, answer.goal);
    log().info("scene picked", { user: user.id, ...saved });
    return saved;
  })();
  open.finally(() => { open = null; }).catch(() => {});
  return open;
}
