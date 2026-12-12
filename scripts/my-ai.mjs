// "Use my own AI" (story 8, optional): the player's own AI answers the story 6 prompt right in the ideas panel.
// Off for every player until they turn it on. All settings are client settings, kept only in that player's browser;
// the key is never a world setting, never sent to the GM or other players, and never logged.
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { guideOn } from "./switch.mjs";

const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Providers that allow calls straight from a browser. model: the default the player can change. */
export const PROVIDERS = {
  anthropic: { model: "claude-haiku-5-5" },
  openai: { model: "gpt-4o-mini" },
  google: { model: "gemini-2.5-flash" },
  compatible: { model: "" }
};
export const AI_SETTINGS = ["ai-on", "ai-provider", "ai-key", "ai-model", "ai-url"];

/** The setup, in the module settings: client scope, so each player sets their own, in their own browser. */
export function registerAISettings() {
  const reg = (key, data) => game.settings.register(MODULE_ID, key, { scope: "client", config: true, name: `NPG.myai.${key}.name`, hint: `NPG.myai.${key}.hint`, ...data });
  reg("ai-on", { type: Boolean, default: false });
  reg("ai-provider", { type: String, default: "anthropic", choices: Object.fromEntries(Object.keys(PROVIDERS).map(k => [k, `NPG.myai.provider.${k}`])) });
  reg("ai-key", { type: String, default: "" });
  reg("ai-model", { type: String, default: "" });
  reg("ai-url", { type: String, default: "" });
}
const get = key => { try { return game.settings.get(MODULE_ID, key); } catch { return undefined; } };

/** The player's setup as one object. */
export function aiSetup() {
  const provider = PROVIDERS[get("ai-provider")] ? get("ai-provider") : "anthropic";
  return { on: get("ai-on") === true, provider, key: String(get("ai-key") ?? "").trim(), model: String(get("ai-model") ?? "").trim() || PROVIDERS[provider].model, url: String(get("ai-url") ?? "").trim() };
}

/** Whether this player sees Ask my AI. */
export function aiOn(user = game.user) { return !!user && !user.isGM && guideOn(user) && aiSetup().on; }

/** The request for a provider. Pure. */
export function buildRequest({ provider, key, model, url }, prompt) {
  const json = { "content-type": "application/json" };
  if (provider === "anthropic") {
    return { url: "https://api.anthropic.com/v1/messages", init: { method: "POST", headers: { ...json, "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model, max_tokens: 700, messages: [{ role: "user", content: prompt }] }) } };
  }
  if (provider === "google") {
    return { url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, init: { method: "POST", headers: { ...json, "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) } };
  }
  const base = provider === "openai" ? "https://api.openai.com/v1" : url.replace(/\/+$/, "");
  return { url: `${base}/chat/completions`, init: { method: "POST", headers: { ...json, ...(key ? { authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }] }) } };
}

/** The answer's text from a provider's reply. Pure. */
export function readAnswer(provider, data) {
  if (provider === "anthropic") return (data?.content ?? []).filter(p => p.type === "text").map(p => p.text).join("\n").trim();
  if (provider === "google") return (data?.candidates?.[0]?.content?.parts ?? []).map(p => p.text ?? "").join("\n").trim();
  return String(data?.choices?.[0]?.message?.content ?? "").trim();
}

/** Which plain sentence a failure gets. Pure. */
export function failureKind(status) {
  if (status === 401 || status === 403) return "key";
  if (status === "setup") return "setup";
  if (status === "network") return "network";
  return "refused";
}

/** Ask the player's AI. Resolves to { provider, text } or { provider, error } (error: a lang key). Never throws. */
export async function askMyAI(prompt, setup = aiSetup()) {
  const { provider } = setup;
  if ((provider !== "compatible" && !setup.key) || (provider === "compatible" && !setup.url) || !setup.model) return { provider, error: failureKind("setup") };
  const { url, init } = buildRequest(setup, prompt);
  let res;
  try { res = await fetch(url, init); } catch (err) {
    log().warn("my AI: network", { provider, message: String(err?.message ?? err).replaceAll(setup.key || "\u0000", "[key]") });
    return { provider, error: failureKind("network") };
  }
  if (!res?.ok) {
    log().warn("my AI: refused", { provider, status: res?.status });
    return { provider, error: failureKind(res?.status) };
  }
  const text = readAnswer(provider, await res.json().catch(() => null));
  if (!text) return { provider, error: "refused" };
  log().info("my AI answered", { provider, length: text.length });
  return { provider, text };
}

/** The panel's part: the button, and the last answer or failure. */
export function askHTML(result = null, busy = false) {
  const button = `<button type="button" data-npg="ask-ai"${busy ? " disabled" : ""}><i class="fa-solid fa-comment-dots"></i> ${esc(L(busy ? "myai.asking" : "myai.button"))}</button>`;
  if (!result) return button;
  if (result.error) return `${button}<p class="npg-ai-error">${esc(L(`myai.error.${result.error}`))}</p>`;
  const answer = esc(result.text).replace(/\n/g, "<br>");
  return `${button}<div class="npg-ai-answer"><p class="npg-ai-from">${esc(game.i18n.format("NPG.myai.from", { provider: L(`myai.provider.${result.provider}`) }))}</p><p>${answer}</p></div>`;
}
