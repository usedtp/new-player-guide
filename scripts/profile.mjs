// A player's answers about themselves (story 1): D&D experience, Foundry experience and up to 2 kinds of play.
// Kept as a flag on the player's own User, so the player can change it and every GM can read it.
import { MODULE_ID } from "./id.mjs";
import { EXPERIENCE, PLAY_KINDS, MAX_PLAY_KINDS, LIGHT_HINTS_FOR } from "./rules-data.mjs";

export const PROFILE_FLAG = "profile";

/**
 * Clean answers into the stored shape, or null when a required answer is missing.
 * Unknown values are dropped; play kinds keep the order given, without repeats, and at most 2.
 */
export function normalizeProfile(raw) {
  if (!raw || typeof raw !== "object") return null;
  const dnd = EXPERIENCE.includes(raw.dnd) ? raw.dnd : null;
  const foundry = EXPERIENCE.includes(raw.foundry) ? raw.foundry : null;
  if (!dnd || !foundry) return null;
  const likes = [...new Set((Array.isArray(raw.likes) ? raw.likes : []).filter(k => PLAY_KINDS.includes(k)))].slice(0, MAX_PLAY_KINDS);
  return { dnd, foundry, likes };
}

/**
 * The answers in a filled-in about-me form, as { name: value } (radios: the checked value; checkboxes: true or false).
 * Play kinds are the ticked "like-<kind>" boxes, in the order PLAY_KINDS lists them.
 */
export function answersFromForm(values = {}) {
  return normalizeProfile({
    dnd: values.dnd,
    foundry: values.foundry,
    likes: PLAY_KINDS.filter(k => values[`like-${k}`] === true)
  });
}

/** Read every named field of a form element into { name: value }, as answersFromForm takes it. */
export function readForm(form) {
  const out = {};
  for (const el of form?.elements ?? []) {
    if (!el.name) continue;
    if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
    else if (el.type === "checkbox") out[el.name] = el.checked;
    else out[el.name] = el.value;
  }
  return out;
}

/**
 * How hints behave for these answers. DMG 2024 "Know Your Players", Socializing: a player who picked it gets light
 * hints that never push them to act. New to Foundry: screen elements are pointed out the first time.
 */
export function hintStyle(profile) {
  const p = normalizeProfile(profile);
  const light = !!p?.likes.includes(LIGHT_HINTS_FOR);
  return {
    light,
    pushToAct: !light,
    pointOutButtons: !p || p.foundry === "new",
    showClicks: p?.foundry !== "lots",
    shortRules: p?.dnd === "lots"
  };
}

/** The user's saved answers, or null when they have not answered yet. */
export function getProfile(user) {
  return normalizeProfile(user?.getFlag?.(MODULE_ID, PROFILE_FLAG));
}

/** Save answers on the user. Throws when an answer is missing, so a half-filled form never overwrites good answers. */
export async function saveProfile(user, raw) {
  const profile = normalizeProfile(raw);
  if (!profile) throw new Error("both experience answers are needed");
  await user.setFlag(MODULE_ID, PROFILE_FLAG, { ...profile, at: Date.now() });
  return profile;
}

/** A player (not a GM) who has not answered yet is asked when they join. */
export function shouldAsk(user) {
  return !!user && !user.isGM && !getProfile(user);
}
