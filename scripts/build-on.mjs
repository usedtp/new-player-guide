// "Yes, and" (story 9). When another player's character acts out of combat (an in-character chat line, an ability
// check, or an item or spell used), this player's ideas panel shows one "Build on it" idea that accepts what they did:
// react in character, the Help action, or a detail that fits. After 3 in a row from the same other player it stops
// until someone else acts. A player new to D&D gets one card on "Yes, and" and "No, but" (DMG 2024 chapter 2) the first
// time. Nothing is written for other players; each browser watches its own chat.
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { getProfile } from "./profile.mjs";
import { BUILD_ON_MAX, BUILD_ON_BY_KIND } from "./rules-data.mjs";
import { guideOn } from "./switch.mjs";

export const YES_AND_FLAG = "yesAndSeen";
const L = key => game.i18n.localize(`NPG.${key}`);
const F = (key, data) => game.i18n.format(`NPG.${key}`, data);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

const CHECK_TYPES = new Set(["ability", "check", "skill", "tool"]);
const NOT_ACTS = new Set(["attack", "damage", "save", "concentration", "death", "initiative", "hitDie", "healing"]);
const IN_CHARACTER = () => [CONST?.CHAT_MESSAGE_STYLES?.IC ?? 2, CONST?.CHAT_MESSAGE_STYLES?.EMOTE ?? 3];

/**
 * What a chat message shows a character doing, from its data alone: "chat" (in character), "check", "spell" or
 * "item", or null. Attacks, damage and saves are not out-of-combat acts to build on.
 */
export function actionKind(message) {
  const d = message?.flags?.dnd5e ?? {};
  const type = message?.type;
  const rollType = d.roll?.type ?? (CHECK_TYPES.has(type) || NOT_ACTS.has(type) ? type : null);
  if (rollType) return CHECK_TYPES.has(rollType) ? "check" : null;
  const usage = d.messageType === "usage" || type === "usage" || d.activity || message?.system?.activity || d.use;
  if (usage || d.item) {
    const itemType = d.item?.type ?? message?.system?.item?.type ?? message?.getAssociatedItem?.()?.type;
    return itemType === "spell" ? "spell" : "item";
  }
  if (message?.rolls?.length) return null;
  return IN_CHARACTER().includes(message?.style) ? "chat" : null;
}

/** The author of a message: message.author (v12 on) or message.user. */
const authorOf = message => message?.author ?? (typeof message?.user === "object" ? message.user : game.users?.get?.(message?.user));

/** Whether an actor is in a started combat. */
export function actorInCombat(actorId, combats = game.combats) {
  if (!actorId) return false;
  for (const combat of combats ?? []) {
    if (!(combat.started || combat.round > 0)) continue;
    for (const c of combat.combatants ?? []) if ((c.actor?.id ?? c.actorId) === actorId) return true;
  }
  return false;
}

/**
 * What this browser's player sees in a message: { from, kind, name, actorId, other } or null. from: the player's user
 * id; other: someone else's character. GM messages are not player acts and are ignored.
 */
export function seenAction(message, me = game.user) {
  const author = authorOf(message);
  if (!author || author.isGM) return null;
  const kind = actionKind(message);
  if (!kind) return null;
  const actor = game.actors?.get?.(message.speaker?.actor);
  if (!actor || actor.type !== "character") return null;
  return { from: author.id, kind, name: actor.name, actorId: actor.id, other: author.id !== me?.id };
}

/**
 * The run of Build on it ideas, pure: the same other player again adds one; anyone else starts again. show: whether
 * this act gets an idea (the first BUILD_ON_MAX in a row only).
 */
export function nextStreak(streak, from) {
  const count = streak?.from === from ? streak.count + 1 : 1;
  return { streak: { from, count }, show: count <= BUILD_ON_MAX };
}

/** The one Build on it idea for an act: { key, text }. Every one accepts what the other player did. */
export function buildOnIdea(act) {
  const key = BUILD_ON_BY_KIND[act.kind] ?? "react";
  return { key, text: F(`build.${key}`, { name: act.name, did: L(`build.did.${act.kind}`) }) };
}

/** The panel's Build on it block for an act (null: none). */
export function buildOnHTML(act) {
  if (!act) return "";
  const idea = buildOnIdea(act);
  return `<div class="npg-build-on" data-build="${idea.key}"><p><strong>${esc(L("build.title"))}</strong></p><p class="npg-build-idea">${esc(idea.text)}</p></div>`;
}

/** The yes-and card: due once, for a player new to D&D. */
export function yesAndDue({ gm = false, seen = false, dnd = null } = {}) {
  return !gm && !seen && dnd === "new";
}

export function yesAndHTML() {
  return `<div class="npg-yes-and-card"><h3>${esc(L("build.card.title"))}</h3><p><strong>${esc(L("build.card.yesName"))}</strong> ${esc(L("build.card.yes"))}</p><p><strong>${esc(L("build.card.noName"))}</strong> ${esc(L("build.card.no"))}</p></div>`;
}

/** Post the yes-and card to this player only. force: the self-test, as GM (no note written). */
export async function showYesAndCard(user = game.user, { force = false } = {}) {
  if (!force && !yesAndDue({ gm: user?.isGM, seen: !!user?.getFlag?.(MODULE_ID, YES_AND_FLAG), dnd: getProfile(user)?.dnd })) return null;
  const msg = await ChatMessage.create({
    content: yesAndHTML(),
    whisper: [user.id],
    speaker: { alias: L("story.from") },
    flags: { [MODULE_ID]: { yesAndCard: true } }
  });
  if (!force) await user.setFlag(MODULE_ID, YES_AND_FLAG, true);
  return msg;
}

let streak = null;
let current = null;

/** The act the panel builds on now (null: none). */
export const getBuildOn = () => current;
/** Set it directly: the self-test, and a reset. */
export function setBuildOn(act, run = null) { current = act ?? null; streak = run; }

/**
 * A chat message arrived in this player's browser. Returns true when the panel should redraw. A GM never gets ideas.
 * Acts in combat neither show an idea nor count.
 */
export async function receiveAction(message, me = game.user) {
  if (!me || me.isGM || !guideOn(me)) return false;
  const act = seenAction(message, me);
  if (!act || actorInCombat(act.actorId)) return false;
  const next = nextStreak(streak, act.from);
  streak = next.streak;
  const show = act.other && next.show;
  const before = current;
  current = show ? act : null;
  if (show) {
    log().info("build on it", { kind: act.kind, run: streak.count });
    await showYesAndCard(me);
  }
  return before !== current;
}
