// "Coach away from bad habits" (story 10). Seven habits (staying with the group: own token over 60 feet from every other player character, out of combat, for 2 minutes) (staying with the scene: 8 acts by other players while this player's character does nothing) the module can see get a private nudge: talking before fighting
// (an own attack while a friendly token is targeted), taking a chance (3 own Perception or Investigation checks in a row), hidden dice (a
// player's own roll made private or blind), failing well (their character drops to 0 Hit Points) and the spotlight (one player's character acting again and again out of combat while
// no other player's does). The other habits are taught in the "Good table habits" page and the first-session card.
// Rules for every tip: only that player sees it (a notification in their own browser), one per habit per session,
// worded as what to try; each tip has its own switch in the module settings; players who enjoy socializing get at most
// one tip a session (DMG 2024: don't push them).
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { getProfile } from "./profile.mjs";
import { actorInCombat } from "./build-on.mjs";
import { HABITS, IDLE_RUN, LIGHT_HINTS_FOR, LONE_FEET, LONE_MS, SEARCH_RUN, SEARCH_SKILLS, SPOTLIGHT_RUN } from "./rules-data.mjs";
import { guideOn } from "./switch.mjs";

const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
export const NUDGES = HABITS.filter(h => h.nudge).map(h => h.key);
export const HABITS_CLASS = "npg-habits";

/** Register one switch per nudge (client settings, so each player sets their own). */
export function registerTipSettings() {
  for (const key of NUDGES) {
    game.settings.register(MODULE_ID, `tip-${key}`, {
      name: `NPG.habit.${key}.setting`, hint: "NPG.habits.settingHint", scope: "client", config: true, type: Boolean, default: true
    });
  }
}
const tipOn = key => { try { return game.settings.get(MODULE_ID, `tip-${key}`) !== false; } catch { return true; } };

/** Which habit, if any, a chat message shows from this player, given the run of acts so far. Pure. */
export function habitIn({ mine, rolled, hidden, act }, run) {
  if (mine && rolled && hidden) return { habit: "hiddenDice", run };
  if (!act) return { habit: null, run };
  const next = mine ? (run ?? 0) + 1 : 0;
  return { habit: mine && next >= SPOTLIGHT_RUN ? "spotlight" : null, run: next };
}

/** Whether a tip may show now. Pure: once per habit per session, switches, and socializers get at most one. */
export function tipAllowed(key, { shown = [], on = true, light = false } = {}) {
  if (!on || shown.includes(key)) return false;
  return !(light && shown.length >= 1);
}

/** Whether a message is this player's attack while they target a friendly token (talking before fighting). Pure. */
export function attackOnFriend({ mine, attack, targets = [] }) {
  return !!(mine && attack && targets.some(d => d === 1));
}

/** The run of this player's Perception or Investigation checks with no other act between. Pure. */
export function searchRun({ mine, search, act }, n) {
  if (mine && search) return (n ?? 0) + 1;
  return act ? 0 : (n ?? 0);
}

/** The count of other players' acts since this player's own last act. Pure. */
export function idleRun({ mine, act }, n) {
  if (!act) return n ?? 0;
  return mine ? 0 : (n ?? 0) + 1;
}

let shown = [];
let idle = 0;
let run = 0;
let searches = 0;
/** A new session (tests only). */
export function resetTips() { shown = []; run = 0; searches = 0; idle = 0; clearTimeout(farTimer); farTimer = null; }

/** A chat message arrived in this player's browser: a private tip if it shows a habit. Returns the habit or null. */
export function watchHabits(message, act, me = game.user) {
  if (!me || me.isGM || !guideOn(me)) return null;
  const author = message?.author ?? null;
  const mine = (author?.id ?? message?.author) === me.id;
  const hidden = !!message?.blind || (message?.whisper?.length ?? 0) > 0;
  const roll = message?.flags?.dnd5e?.roll ?? {};
  idle = idleRun({ mine, act: !!act }, idle);
  if (idle >= IDLE_RUN) {
    idle = 0;
    const given = giveTip("distracted", me);
    if (given) return given;
  }
  if (attackOnFriend({ mine, attack: roll.type === "attack", targets: [...(me.targets ?? [])].map(t => t.document?.disposition ?? t.disposition) })) {
    const given = giveTip("murderhobo", me);
    if (given) return given;
  }
  searches = searchRun({ mine, search: roll.type === "skill" && SEARCH_SKILLS.includes(roll.skillId), act: !!act }, searches);
  if (searches >= SEARCH_RUN) {
    searches = 0;
    const given = giveTip("cautious", me);
    if (given) return given;
  }
  const found = habitIn({ mine, rolled: !!message?.rolls?.length, hidden, act: !!act }, run);
  run = found.run;
  if (!found.habit) return null;
  const given = giveTip(found.habit, me);
  if (given === "spotlight") run = 0;
  return given;
}

/** Feet from a token to the nearest other token, counting squares as the 2024 grid does (diagonals 5 feet). Pure. */
export function nearestFeet(me, others, { size = 100, distance = 5 } = {}) {
  if (!others.length) return null;
  return Math.min(...others.map(o => Math.max(Math.abs(o.x - me.x), Math.abs(o.y - me.y)) / size * distance));
}

/** Whether one of this player's character tokens is out of combat and more than LONE_FEET from every other player character. */
export function farFromGroup(scene = canvas?.scene, me = game.user) {
  const pcs = (scene?.tokens?.contents ?? [...(scene?.tokens ?? [])]).filter(t => t.actor?.type === "character" && t.actor.hasPlayerOwner);
  const mine = pcs.filter(t => t.actor.testUserPermission?.(me, "OWNER"));
  const others = pcs.filter(t => !mine.includes(t));
  const grid = { size: scene?.grid?.size ?? 100, distance: scene?.grid?.distance ?? 5 };
  return mine.some(t => !actorInCombat(t.actor.id) && (nearestFeet(t, others, grid) ?? 0) > LONE_FEET);
}

let farTimer = null;
/** A token moved: start the timer when this player's character is far from the group, stop it when back. Returns whether it is far. */
export function watchGroup(scene = canvas?.scene, me = game.user) {
  if (!me || me.isGM || !guideOn(me) || !farFromGroup(scene, me)) {
    clearTimeout(farTimer); farTimer = null;
    return false;
  }
  farTimer ??= setTimeout(() => { farTimer = null; if (guideOn(me) && farFromGroup(canvas?.scene, me)) giveTip("loneWolf", me); }, LONE_MS);
  return true;
}

/** Whether an actor update drops a character to 0 Hit Points. Pure. */
export function droppedToZero(changes) {
  return changes?.system?.attributes?.hp?.value === 0 || changes?.["system.attributes.hp.value"] === 0;
}

/** The player's own character fell to 0 Hit Points: a private tip about failing well. Returns the habit or null. */
export function watchFall(actor, changes, me = game.user) {
  if (!me || me.isGM || !guideOn(me) || actor?.type !== "character" || !droppedToZero(changes)) return null;
  if (!actor.testUserPermission?.(me, "OWNER")) return null;
  return giveTip("soreLoser", me);
}

function giveTip(key, me) {
  if (!tipAllowed(key, { shown, on: tipOn(key), light: !!getProfile(me)?.likes?.includes(LIGHT_HINTS_FOR) })) return null;
  shown.push(key);
  ui.notifications.info(L(`habit.${key}.tip`));
  log().info("habit tip", { habit: key });
  return key;
}

/** The Good table habits page: every habit, what it looks like, and what to try. */
export function habitsHTML() {
  const rows = HABITS.map(h => `<li data-habit="${h.key}"><strong>${esc(L(`habit.${h.key}.name`))}:</strong> ${esc(L(`habit.${h.key}.try`))}</li>`).join("");
  return `<p>${esc(L("habits.intro"))}</p><ol class="npg-habit-list">${rows}</ol>`;
}

/** Open the page. */
export function openHabits() {
  return foundry.applications.api.DialogV2.prompt({
    classes: [HABITS_CLASS],
    window: { title: L("habits.title"), icon: "fa-solid fa-handshake" },
    position: { width: 520 },
    content: habitsHTML(),
    ok: { label: L("habits.close") },
    rejectClose: false
  });
}
