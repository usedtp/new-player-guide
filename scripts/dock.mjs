// The guide's buttons on a player's screen. Players only: the GM sets nothing and sees no dock.
// A large scene button (story 2) that shows the current scene and opens the three choices, About me (story 1), and
// What could I do? (story 3), the ideas panel.
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { askAboutMe } from "./about-me.mjs";
import { guideOn, setGuide } from "./switch.mjs";
import { openHabits } from "./habits.mjs";
import { openIdeas, refreshIdeas } from "./ideas.mjs";
import { POINTER_FLAG, SCENE_ICONS, currentScene, handOffText, pickScene, pointerDue } from "./scene.mjs";

export const DOCK_ID = "npg-dock";
const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The dock's inner HTML. scene: what currentScene returns; pointer: show the first-time arrow and sentence. */
export function dockHTML({ scene = { type: null, goal: "", auto: false }, pointer = false } = {}) {
  const type = scene?.type;
  const label = type ? L(`scene.${type}.name`) : L("scene.none");
  const sub = scene?.auto ? handOffText({ short: true }) : (type === "talking" && scene.goal ? scene.goal : L("dock.sceneHint"));
  const arrow = pointer ? `<div class="npg-pointer" data-npg="pointer"><i class="fa-solid fa-arrow-up"></i><span>${esc(L("dock.pointer"))}</span></div>` : "";
  return `<button type="button" class="npg-scene${type ? ` npg-scene-${type}` : " npg-scene-none"}" data-npg="scene" title="${esc(L("dock.sceneTitle"))}">
      <i class="${type ? SCENE_ICONS[type] : "fa-solid fa-signs-post"}"></i>
      <span class="npg-scene-text"><strong>${esc(label)}</strong><small>${esc(sub)}</small></span></button>${arrow}
    <button type="button" class="npg-about" data-npg="about" title="${esc(L("dock.aboutHint"))}">
      <i class="fa-solid fa-user-pen"></i><span>${esc(L("dock.about"))}</span></button>
    <button type="button" class="npg-ideas-button" data-npg="ideas" title="${esc(L("dock.ideasHint"))}">
      <i class="fa-solid fa-lightbulb"></i><span>${esc(L("dock.ideas"))}</span></button>
    <button type="button" class="npg-habits-button" data-npg="habits" title="${esc(L("habits.buttonHint"))}">
      <i class="fa-solid fa-handshake"></i><span>${esc(L("habits.button"))}</span></button>
    <button type="button" class="npg-off" data-npg="off" title="${esc(L("off.hint"))}">
      <i class="fa-solid fa-power-off"></i><span>${esc(L("off.button"))}</span></button>`;
}

/** Who gets the dock: players with the guide on, never a GM. `preview` shows it to a GM (the self-test). */
export function showsDock(user = game.user, { preview = false } = {}) {
  if (!user || !guideOn(user)) return false;
  return preview || !user.isGM;
}

let wasFighting = null;
/** A preview dock (the self-test, as GM) stays a preview when combat redraws it, until removeDock. */
let previewing = false;

/**
 * Draw or redraw the dock. Returns the element, or null when this user gets none or there is no page.
 * When combat just made the scene Fighting, the player is told once that Flight Plan's bar takes over.
 */
export function renderDock({ preview = previewing } = {}) {
  previewing = preview;
  const user = game.user;
  const doc = globalThis.document;
  if (!doc?.body) return null;
  let el = doc.getElementById(DOCK_ID);
  if (!showsDock(user, { preview })) { el?.remove(); return null; }
  if (!el) {
    el = doc.createElement("div");
    el.id = DOCK_ID;
    el.className = "npg-dock";
    el.addEventListener("click", ev => {
      const what = ev.target?.closest?.("[data-npg]")?.dataset?.npg;
      if (what === "about") log().guard("about me button", () => askAboutMe(game.user));
      if (what === "scene") log().guard("scene button", async () => { await pickScene(game.user); renderDock(); });
      if (what === "ideas") log().guard("ideas button", () => openIdeas());
      if (what === "habits") log().guard("habits button", () => openHabits());
      if (what === "off") log().guard("guide off", () => turnOff(game.user));
    });
    doc.body.appendChild(el);
  }
  const scene = currentScene(user);
  const pointer = !scene.auto && pointerDue(user);
  el.innerHTML = dockHTML({ scene, pointer });
  if (pointer) log().guard("pointer shown", () => user.setFlag(MODULE_ID, POINTER_FLAG, true));
  if (scene.auto && wasFighting !== true) ui.notifications.info(handOffText());
  wasFighting = scene.auto;
  log().guard("ideas refresh", refreshIdeas);
  return el;
}

/** Take the dock off the page. */
export function removeDock() {
  globalThis.document?.getElementById?.(DOCK_ID)?.remove();
  wasFighting = null;
  previewing = false;
}

/** The dock's Turn off button: the guide goes away and the player is told where to turn it back on. */
export async function turnOff(user = game.user) {
  await setGuide(user, false);
  renderDock();
  await foundry.applications.instances?.get?.("npg-ideas")?.close?.();
  ui.notifications.info(L("off.done"));
}
