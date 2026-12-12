// Foundry globals for new-player-guide Node tests: the shared usedtp test kit v2 (installWorld) plus what the kit
// does not model yet and the real English strings. Call setup() once per test file, before importing scripts: the
// module registers its hooks on the globals that exist at import time.
import { readFileSync } from "node:fs";
import { installWorld } from "usedtp-logger/test-kit";

const LANG = JSON.parse(readFileSync(new URL("../../lang/en.json", import.meta.url), "utf8"));

export const MODULE = "new-player-guide";

export function setup(o = {}) {
  const env = installWorld({
    // gm1 is the GM; p1 and p2 are players.
    users: [{ id: "gm1", name: "GM", isGM: true }, { id: "p1", name: "Player One" }, { id: "p2", name: "Player Two" }],
    me: "p1",
    modules: { [MODULE]: { id: MODULE, active: true } },
    ...o
  });
  // Real English strings, so tests compare the text players see. A missing key comes back as the key.
  game.i18n.localize = k => { const v = foundry.utils.getProperty(LANG, k); return typeof v === "string" ? v : k; };
  game.i18n.format = (k, data = {}) => game.i18n.localize(k).replace(/{(\w+)}/g, (m, n) => n in data ? String(data[n]) : m);

  // KIT-GAP: kit users are plain objects with no flags. Foundry's User has getFlag, setFlag, unsetFlag and update,
  // and an update fires updateUser on every client. env.failUserUpdate = true makes the next update throw.
  env.failUserUpdate = false;
  for (const u of game.users.contents) {
    u.flags = {};
    u.getFlag = (scope, key) => foundry.utils.getProperty(u.flags, `${scope}.${key}`);
    u.update = async changes => {
      if (env.failUserUpdate) { env.failUserUpdate = false; throw new Error("user update refused"); }
      const expanded = foundry.utils.expandObject(changes);
      u.flags = foundry.utils.mergeObject(u.flags, expanded.flags ?? {}, { inplace: false });
      Hooks.callAll("updateUser", u, expanded, {}, game.user.id);
      return u;
    };
    u.setFlag = (scope, key, value) => u.update({ [`flags.${scope}.${key}`]: value });
    u.unsetFlag = async (scope, key) => {
      if (u.flags[scope]) delete u.flags[scope][key];
      Hooks.callAll("updateUser", u, { flags: { [scope]: { [`-=${key}`]: null } } }, {}, game.user.id);
      return u;
    };
  }

  // KIT-GAP: Foundry's registerMenu refuses a type that is not an ApplicationV2 (or FormApplication) subclass,
  // throwing in the "init" hook. The kit takes anything, which hid exactly that bug (0.3.0).
  const registerMenu = game.settings.registerMenu;
  game.settings.registerMenu = (m, k, data = {}) => {
    if (!(data.type?.prototype instanceof foundry.applications.api.ApplicationV2)) {
      throw new Error("You must provide a menu type that is a FormApplication or ApplicationV2 instance or subclass");
    }
    return registerMenu(m, k, data);
  };

  /** Run every hook registered under name, as Foundry does, and wait for async handlers. */
  env.fire = async (name, ...a) => { Hooks.callAll(name, ...a); await env.settle(); };
  /** A form's values as readForm returns them, for a DialogV2 answer. */
  env.form = ({ dnd, foundry: fy, likes = [] } = {}) => {
    const out = {};
    if (dnd) out.dnd = dnd;
    if (fy) out.foundry = fy;
    for (const k of ["acting", "exploring", "fighting", "instigating", "optimizing", "problem-solving", "socializing", "storytelling"]) out[`like-${k}`] = likes.includes(k);
    return out;
  };
  /**
   * KIT-GAP: the kit has no page. A bare document for code that adds its own elements to document.body:
   * getElementById, createElement (id, className, innerHTML, dataset, remove, click listeners) and body.appendChild.
   * env.page() installs it; env.click(el, target) runs el's click listeners with ev.target = target.
   */
  env.page = () => {
    const byId = new Map();
    const make = tag => {
      const el = { tagName: tag.toUpperCase(), id: "", className: "", innerHTML: "", dataset: {}, listeners: [] };
      el.addEventListener = (type, fn) => { if (type === "click") el.listeners.push(fn); };
      el.remove = () => { if (byId.get(el.id) === el) byId.delete(el.id); };
      // A child found by [data-npg="x"] (or the pointer) in the element's own HTML. CSS is not applied in Node, so
      // a found child reports the dock's minimum width; its size is checked only by the live self-test.
      el.querySelector = sel => {
        const key = /\[data-npg="([\w-]+)"\]/.exec(sel)?.[1] ?? (sel === ".npg-pointer" ? "pointer" : null);
        if (!key || !el.innerHTML.includes(`data-npg="${key}"`)) return null;
        return { dataset: { npg: key }, textContent: el.innerHTML.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'"), getBoundingClientRect: () => ({ width: 210 }) };
      };
      return el;
    };
    globalThis.document = {
      body: { appendChild: el => { byId.set(el.id, el); return el; } },
      getElementById: id => byId.get(id) ?? null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: make
    };
    return globalThis.document;
  };
  /**
   * Run fn in the GM's own browser: game.user is gm1 and the page is a separate one, so hooks that fire while fn runs
   * act on the GM's page, not the player's. The kit fires hooks only where the change was made, so a test then
   * fires the same hook as the player's browser receives it (env.fire("updateCombat", ...)).
   */
  /**
   * KIT-GAP: Foundry draws each new chat message and fires renderChatMessageHTML with its element; the kit draws none.
   * env.drawChat() does that for every message created from then on, with an element holding the message's content
   * (querySelector finds a ".class" in it). Returns the hook id.
   */
  env.drawChat = () => Hooks.on("createChatMessage", message => {
    const html = {
      innerHTML: message.content ?? "",
      dataset: { messageId: message.id },
      querySelector: sel => {
        const cls = /^\.([\w-]+)$/.exec(sel)?.[1];
        return cls && new RegExp(`class="[^"]*\\b${cls}\\b`).test(html.innerHTML) ? {} : null;
      }
    };
    Hooks.callAll("renderChatMessageHTML", message, html, {});
  });
  // KIT-GAP: Foundry keeps every registered setting's options in game.settings.settings; the kit keeps values only.
  if (!game.settings.settings) {
    const register = game.settings.register;
    game.settings.settings = new Map();
    game.settings.register = (m, k, opt = {}) => { game.settings.settings.set(`${m}.${k}`, { ...opt, namespace: m, key: k }); return register(m, k, opt); };
  }
  env.onGM = async fn => {
    const page = globalThis.document;
    const me = globalThis.game.user.id;
    env.page();
    env.setUser("gm1");
    try { return await fn(); } finally { await env.settle(); env.setUser(me); globalThis.document = page; }
  };
  env.click = (el, target) => { for (const fn of el.listeners) fn({ target }); };
  return env;
}
