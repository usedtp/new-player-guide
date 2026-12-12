// "What could my character do?" (story 3): ideas for the current scene, written from the player's own character
// sheet (class, species, background, alignment, highest and lowest ability, backstory). The module never rolls and
// never acts; the player tells the GM what their character does. Fighting hands the turn to Flight Plan's bar.
// Picking an idea (story 4) narrows the panel to how: the 2024 action, the usual check, where to click, tell the GM.
import { log } from "./diag.mjs";
import { ABILITIES, BACKSTORY_QUOTE_MAX, IDEAS, PERSONALITY_WORDS, SKILL_ABILITY } from "./rules-data.mjs";
import { getProfile } from "./profile.mjs";
import { currentScene } from "./scene.mjs";
import { buildOnHTML, getBuildOn } from "./build-on.mjs";
import { aiPrompt, copyForAI, copyHTML } from "./ai-prompt.mjs";
import { aiOn, askHTML, askMyAI } from "./my-ai.mjs";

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

/**
 * How to do one idea (story 4), narrowing like Flight Plan: the 2024 action, the check it usually needs, where to
 * click on the sheet, then always "Tell the GM". profile: the player's About me answers. "lots" of D&D: the rules step
 * is one line. "lots" of Foundry: no where-to-click step. The guide never rolls for the player.
 * Returns [{ step, text }] with step "rule", "check", "click" or "tell".
 */
export function howSteps(idea, profile = null) {
  const steps = [];
  const check = idea.check ? F("how.checkName", { ability: ability(SKILL_ABILITY[idea.check]), skill: L(`skill.${idea.check}`) }) : null;
  if (!idea.action) {
    steps.push({ step: "rule", text: L("how.fight") });
  } else if (profile?.dnd === "lots") {
    steps.push({ step: "rule", text: check ? F("how.short", { action: L(`action.${idea.action}.name`), check }) : L(`action.${idea.action}.name`) });
  } else {
    steps.push({ step: "rule", text: L(`action.${idea.action}.rule`) });
    steps.push({ step: "check", text: check ? F("how.check", { check }) : L(`how.noCheck.${idea.action}`) });
  }
  if (idea.action && profile?.foundry !== "lots") {
    steps.push({ step: "click", text: idea.check ? F("how.click", { skill: L(`skill.${idea.check}`) }) : L("how.clickNone") });
  }
  steps.push({ step: "tell", text: L("how.tell") });
  return steps;
}

/** The panel's HTML for one picked idea. */
function howHTML(idea, profile) {
  const steps = howSteps(idea, profile).map(st => `<li data-step="${st.step}">${esc(st.text)}</li>`).join("");
  return `<p class="npg-picked"><strong>${esc(L("how.title"))}</strong> ${esc(idea.text)}</p>
    <ol class="npg-how">${steps}</ol>
    <button type="button" data-npg="back"><i class="fa-solid fa-arrow-left"></i> ${esc(L("how.back"))}</button>`;
}

/**
 * The panel's HTML for a scene (what currentScene returns) and a summary (null: no character). picked: the key of the
 * idea the player chose, to show how to do it; profile: the player's About me answers.
 */
export function ideasHTML(scene, s, { picked = null, profile = null, buildOn = null, ai: askOn = aiOn() } = {}) {
  if (!s) return `<p class="npg-empty">${esc(L("ideas.noCharacter"))}</p>`;
  const who = [s.background, s.species, s.cls, s.alignment].filter(Boolean).join(", ");
  const head = `<p class="npg-who"><strong>${esc(s.name)}</strong>${who ? `: ${esc(who)}` : ""}</p>${buildOnHTML(buildOn)}`;
  if (!scene?.type) return `${head}<p class="npg-empty">${esc(L("ideas.noScene"))}</p>`;
  const parts = [head, `<p class="npg-scene-line">${esc(F("ideas.sceneIs", { scene: L(`scene.${scene.type}.name`) }))}</p>`];
  if (scene.type === "talking" && scene.goal) parts.push(`<p class="npg-goal">${esc(F("ideas.goal", { goal: scene.goal }))}</p>`);
  if (scene.type === "fighting") {
    parts.push(`<p class="npg-reminder">${esc(L("ideas.reminder"))}</p>`);
    if (game.modules.get("flight-plan")?.active) parts.push(`<button type="button" data-npg="flight-plan"><i class="fa-solid fa-route"></i> ${esc(L("ideas.showPlan"))}</button>`);
  }
  const list = ideaList(scene.type, s);
  const chosen = list.find(i => i.key === picked);
  if (chosen) return [...parts, howHTML(chosen, profile)].join("");
  const items = list.map(i => `<li data-idea="${i.key}"><button type="button" class="npg-idea" data-npg-idea="${i.key}">${esc(i.text)}</button></li>`).join("");
  parts.push(`<ol class="npg-idea-list">${items}</ol>`, `<p class="npg-backstory">${esc(backstoryLine(s))}</p>`, copyHTML());
  if (askOn) parts.push(askHTML(ai.result, ai.busy));
  return parts.join("");
}

/** Flight Plan's bar: shown if it was hidden, otherwise the player is told where it is. */
export function showFlightPlan() {
  const bar = globalThis.document?.getElementById?.("flight-plan-panel");
  if (!bar) game.keybindings?.actions?.get?.("flight-plan.toggleBar")?.onDown?.({});
  ui.notifications.info(L("ideas.planWhere"));
}

/** The self-test (run as GM) shows a chosen test character and scene; a player always sees their own. */
let shown = { actor: null, scene: null, profile: null, ai: null };
/** Story 8: the last answer from the player's own AI, and whether a question is on its way. */
const ai = { result: null, busy: false };

/** Ask the player's own AI the story 6 prompt and show the answer in the panel. */
export async function askNow() {
  if (ai.busy) return ai.result;
  ai.busy = true;
  await refreshIdeas();
  try { ai.result = await askMyAI(panelPrompt()); } finally { ai.busy = false; }
  await refreshIdeas();
  return ai.result;
}

/** The idea the player picked, until they go back, the panel closes or reopens. */
let picked = null;

/** Show how to do one idea (null: back to the list), and redraw. */
export function pickIdea(key) {
  picked = key ?? null;
  return refreshIdeas();
}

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
      return ideasHTML(shown.scene ?? currentScene(game.user), summarize(actor), { picked, profile: shown.profile ?? getProfile(game.user), buildOn: getBuildOn(), ai: shown.ai ?? aiOn() });
    }
    _replaceHTML(result, content) { content.innerHTML = result; }
    _onFirstRender() {
      this.element?.addEventListener?.("click", ev => onPanelClick(ev.target));
    }
    _onClose() { shown = { actor: null, scene: null, profile: null, ai: null }; picked = null; ai.result = null; }
  };
  return IdeasApp;
}

/** A click in the panel: an idea, Back, or Flight Plan's bar. */
export function onPanelClick(target) {
  const idea = target?.closest?.("[data-npg-idea]")?.dataset?.npgIdea;
  if (idea) return log().guard("idea picked", () => pickIdea(idea));
  const what = target?.closest?.("[data-npg]")?.dataset?.npg;
  if (what === "back") return log().guard("ideas back", () => pickIdea(null));
  if (what === "flight-plan") return log().guard("show flight plan", showFlightPlan);
  if (what === "copy-ai") return log().guard("copy for my AI", () => copyForAI(panelPrompt()));
  if (what === "ask-ai") return log().guard("ask my AI", askNow);
  return null;
}

/** The prompt for what the panel shows now. */
export function panelPrompt() {
  return aiPrompt(summarize(shown.actor ?? pickCharacter(game.user)), shown.scene ?? currentScene(game.user), shown.profile ?? getProfile(game.user));
}

const openApp = () => foundry.applications.instances?.get?.(IDEAS_ID);

/** Open the panel on the list of ideas. actor, scene, profile and ai are for the self-test only. */
export async function openIdeas({ actor = null, scene = null, profile = null, ai: askOn = null } = {}) {
  shown = { actor, scene, profile, ai: askOn };
  picked = null;
  ai.result = null;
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
