// "What could my character do?" (story 3): ideas for the current scene, written from the player's own character
// sheet (class, species, background, alignment, highest and lowest ability, backstory). The module never rolls and
// never acts; the player tells the GM what their character does. Fighting hands the turn to Flight Plan's bar.
import { log } from "./diag.mjs";
import { ABILITIES, BACKSTORY_QUOTE_MAX, IDEAS, PERSONALITY_WORDS } from "./rules-data.mjs";
import { currentScene } from "./scene.mjs";

export const IDEAS_ID = "npg-ideas";
const L = key => game.i18n.localize(`NPG.${key}`);
const F = (key, data) => game.i18n.format(`NPG.${key}`, data);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The character a user plays: their assigned character, else the first character they own. */
export function pickCharacter(user = game.user, actors = game.actors) {
  if (user?.character) return user.character;
  return [...(actors ?? [])].find(a => a.type === "character" && (a.testUserPermission?.(user, "OWNER") ?? a.isOwner)) ?? null;
}

/** An item from 2014 rules never shapes an idea or is named (the 2024 rules are the only rule set). */
const is2024 = item => String(item?.system?.source?.rules ?? "") !== "2014";
const nameOf = (actor, type) => actor.items?.filter?.(i => i.type === type && is2024(i)) ?? [];
const plain = html => String(html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Plain facts from a dnd5e character sheet, for writing ideas. Pure apart from reading the actor. */
export function summarize(actor) {
  if (!actor) return null;
  const sys = actor.system ?? {};
  const classes = nameOf(actor, "class").sort((a, b) => (b.system?.levels ?? 0) - (a.system?.levels ?? 0));
  const scores = ABILITIES.map(k => ({ k, v: Number(sys.abilities?.[k]?.value) })).filter(s => Number.isFinite(s.v));
  const sorted = [...scores].sort((a, b) => b.v - a.v);
  const high = sorted.length && sorted[0].v > sorted.at(-1).v ? sorted[0].k : null;
  const low = high ? sorted.at(-1).k : null;
  return {
    name: actor.name ?? "",
    cls: classes[0]?.name ?? "",
    species: nameOf(actor, "race")[0]?.name ?? "",
    background: nameOf(actor, "background")[0]?.name ?? "",
    alignment: String(sys.details?.alignment ?? "").trim(),
    high, low,
    backstory: plain(sys.details?.biography?.value)
  };
}

const ability = k => L(`ability.${k}`);
const article = w => (/^[aeiou]/i.test(w) ? "an" : "a");

/** The sentence that ties one idea to this character. */
function opener(idea, s, first) {
  if (idea.key === "mislead" && /good/i.test(s.alignment)) return F("ideas.open.goodLie", { alignment: s.alignment });
  if (idea.ability && idea.ability === s.high) {
    const who = s.background || s.cls;
    return first && who
      ? F("ideas.open.highWho", { a: article(who), who, ability: ability(s.high), word: PERSONALITY_WORDS[s.high].high.toLowerCase() })
      : F("ideas.open.high", { ability: ability(s.high) });
  }
  if (idea.ability && idea.ability === s.low) return F("ideas.open.low", { ability: ability(s.low), word: PERSONALITY_WORDS[s.low].low.toLowerCase() });
  if (s.cls) return F("ideas.open.cls", { a: article(s.species || s.cls), who: [s.species, s.cls].filter(Boolean).join(" ") });
  return "";
}

/**
 * The ideas for a scene type and a summary, best fit first: ideas that use the character's highest ability lead,
 * ideas that use the lowest come last. Returns [{ key, ability, action, text }].
 */
export function ideaList(type, s) {
  const list = IDEAS[type];
  if (!list || !s) return [];
  const rank = i => (i.ability && i.ability === s.high ? 0 : i.ability && i.ability === s.low ? 2 : 1);
  let first = true;
  return [...list].sort((a, b) => rank(a) - rank(b)).map(i => {
    const open = opener(i, s, first);
    if (rank(i) === 0) first = false;
    return { ...i, text: [open, L(`idea.${i.key}`)].filter(Boolean).join(" ") };
  });
}

/** The backstory line: a quote to think from, or one line suggesting the player add a backstory. */
export function backstoryLine(s) {
  if (!s?.backstory) return L("ideas.noBackstory");
  const sentence = s.backstory.split(/(?<=[.!?])\s/)[0];
  const quote = sentence.length > BACKSTORY_QUOTE_MAX ? `${sentence.slice(0, BACKSTORY_QUOTE_MAX - 1).trimEnd()}…` : sentence;
  return F("ideas.backstory", { quote });
}

/** The panel's HTML for a scene (what currentScene returns) and a summary (null: no character). */
export function ideasHTML(scene, s) {
  if (!s) return `<p class="npg-empty">${esc(L("ideas.noCharacter"))}</p>`;
  const who = [s.background, s.species, s.cls, s.alignment].filter(Boolean).join(", ");
  const head = `<p class="npg-who"><strong>${esc(s.name)}</strong>${who ? `: ${esc(who)}` : ""}</p>`;
  if (!scene?.type) return `${head}<p class="npg-empty">${esc(L("ideas.noScene"))}</p>`;
  const parts = [head, `<p class="npg-scene-line">${esc(F("ideas.sceneIs", { scene: L(`scene.${scene.type}.name`) }))}</p>`];
  if (scene.type === "talking" && scene.goal) parts.push(`<p class="npg-goal">${esc(F("ideas.goal", { goal: scene.goal }))}</p>`);
  if (scene.type === "fighting") {
    parts.push(`<p class="npg-reminder">${esc(L("ideas.reminder"))}</p>`);
    if (game.modules.get("flight-plan")?.active) parts.push(`<button type="button" data-npg="flight-plan"><i class="fa-solid fa-route"></i> ${esc(L("ideas.showPlan"))}</button>`);
  }
  const items = ideaList(scene.type, s).map(i => `<li data-idea="${i.key}">${esc(i.text)}</li>`).join("");
  parts.push(`<ol class="npg-idea-list">${items}</ol>`, `<p class="npg-backstory">${esc(backstoryLine(s))}</p>`);
  return parts.join("");
}

/** Flight Plan's bar: shown if it was hidden, otherwise the player is told where it is. */
export function showFlightPlan() {
  const bar = globalThis.document?.getElementById?.("flight-plan-panel");
  if (!bar) game.keybindings?.actions?.get?.("flight-plan.toggleBar")?.onDown?.({});
  ui.notifications.info(L("ideas.planWhere"));
}

/** The self-test (run as GM) shows a chosen test character and scene; a player always sees their own. */
let shown = { actor: null, scene: null };

let IdeasApp = null;
/** The window. Built on first use, because foundry.applications only exists once Foundry has loaded. */
export function ideasAppClass() {
  if (IdeasApp) return IdeasApp;
  IdeasApp = class CharacterIdeas extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = {
      id: IDEAS_ID,
      classes: ["npg-ideas"],
      window: { title: "NPG.ideas.title", icon: "fa-solid fa-lightbulb", resizable: true },
      position: { width: 420, height: "auto" }
    };
    async _renderHTML() {
      const actor = shown.actor ?? pickCharacter(game.user);
      return ideasHTML(shown.scene ?? currentScene(game.user), summarize(actor));
    }
    _replaceHTML(result, content) { content.innerHTML = result; }
    _onRender() {
      this.element?.querySelector?.('[data-npg="flight-plan"]')?.addEventListener?.("click", () => log().guard("show flight plan", showFlightPlan));
    }
    _onClose() { shown = { actor: null, scene: null }; }
  };
  return IdeasApp;
}

const openApp = () => foundry.applications.instances?.get?.(IDEAS_ID);

/** Open the panel, or bring it up to date. actor and scene are for the self-test only. */
export async function openIdeas({ actor = null, scene = null } = {}) {
  shown = { actor, scene };
  const app = openApp() ?? new (ideasAppClass())();
  await app.render({ force: true });
  return app;
}

/** Redraw the panel if it is open (the scene, the combat or the sheet changed). */
export function refreshIdeas() {
  const app = openApp();
  if (app?.rendered) return app.render();
  return null;
}
