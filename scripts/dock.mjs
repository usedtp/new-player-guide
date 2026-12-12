// The guide's buttons on a player's screen. Players only: the GM sets nothing and sees no dock.
// Release 0.1.0 has one button, About me; the scene button joins it in story 2.
import { log } from "./diag.mjs";
import { askAboutMe } from "./about-me.mjs";

export const DOCK_ID = "npg-dock";
const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The dock's inner HTML. */
export function dockHTML() {
  return `<button type="button" class="npg-about" data-npg="about" title="${esc(L("dock.aboutHint"))}">
      <i class="fa-solid fa-user-pen"></i><span>${esc(L("dock.about"))}</span></button>`;
}

/** Who gets the dock: players, never a GM. `preview` shows it to anyone (the self-test runs as GM). */
export function showsDock(user = game.user, { preview = false } = {}) {
  return preview || (!!user && !user.isGM);
}

/** Draw or redraw the dock. Returns the element, or null when this user gets none or there is no page. */
export function renderDock({ preview = false } = {}) {
  const doc = globalThis.document;
  if (!doc?.body) return null;
  let el = doc.getElementById(DOCK_ID);
  if (!showsDock(game.user, { preview })) { el?.remove(); return null; }
  if (!el) {
    el = doc.createElement("div");
    el.id = DOCK_ID;
    el.className = "npg-dock";
    el.addEventListener("click", ev => {
      const what = ev.target?.closest?.("[data-npg]")?.dataset?.npg;
      if (what === "about") log().guard("about me button", () => askAboutMe(game.user));
    });
    doc.body.appendChild(el);
  }
  el.innerHTML = dockHTML();
  return el;
}

/** Take the dock off the page. */
export function removeDock() {
  globalThis.document?.getElementById?.(DOCK_ID)?.remove();
}
