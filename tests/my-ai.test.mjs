// Story 8, "Use my own AI": off until the player turns it on; their key stays in their browser and out of logs;
// Ask my AI sends the story 6 prompt and shows the answer with which provider gave it; failures get one plain sentence.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const my = await import("../scripts/my-ai.mjs");
const ideas = await import("../scripts/ideas.mjs");
await env.fire("init");

const KEY = "test-key-not-real";
const s = { name: "Test Sage", cls: "Wizard", species: "Elf", background: "Sage", alignment: "", high: "int", low: "str", backstory: "" };
let calls = [];
let reply = null;
const fetchWas = globalThis.fetch;
const set = async (data) => { for (const [k, v] of Object.entries(data)) await game.settings.set(MODULE, k, v); };

beforeEach(async () => {
  env.setUser("p1");
  for (const u of game.users.contents) u.flags = {};
  env.logged.length = 0;
  calls = [];
  reply = { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "1. Study the runes." } }] }) };
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); if (reply === "down") throw new Error(`failed ${KEY}`); return reply; };
  await set({ "ai-on": false, "ai-provider": "anthropic", "ai-key": "", "ai-model": "", "ai-url": "" });
});
afterEach(() => { globalThis.fetch = fetchWas; });

test("every setting is a client setting, kept in the player's own browser, and Use my own AI starts off", () => {
  for (const key of my.AI_SETTINGS) assert.equal(game.settings.settings.get(`${MODULE}.${key}`)?.scope, "client", key);
  assert.equal(my.aiSetup().on, false);
  assert.equal(my.aiOn(), false);
  assert.doesNotMatch(ideas.ideasHTML({ type: "exploring" }, s), /data-npg="ask-ai"/, "no Ask my AI button while off");
});

test("the setup line says each request goes to that provider and is billed to the player's own account", () => {
  assert.match(game.i18n.localize("NPG.myai.ai-on.hint"), /goes to the provider you pick and is billed to your own account/);
});

test("each provider gets its own request with the same prompt; the default model fills in", () => {
  const p = "PROMPT";
  const a = my.buildRequest({ provider: "anthropic", key: KEY, model: "m" }, p);
  assert.equal(a.url, "https://api.anthropic.com/v1/messages");
  assert.equal(a.init.headers["x-api-key"], KEY);
  assert.equal(a.init.headers["anthropic-dangerous-direct-browser-access"], "true");
  assert.equal(JSON.parse(a.init.body).messages[0].content, p);
  const g = my.buildRequest({ provider: "google", key: KEY, model: "gm" }, p);
  assert.match(g.url, /generativelanguage\.googleapis\.com\/v1beta\/models\/gm:generateContent$/);
  assert.equal(JSON.parse(g.init.body).contents[0].parts[0].text, p);
  const o = my.buildRequest({ provider: "openai", key: KEY, model: "om" }, p);
  assert.equal(o.url, "https://api.openai.com/v1/chat/completions");
  assert.equal(o.init.headers.authorization, `Bearer ${KEY}`);
  const c = my.buildRequest({ provider: "compatible", key: "", model: "llama", url: "http://localhost:11434/v1/" }, p);
  assert.equal(c.url, "http://localhost:11434/v1/chat/completions");
  assert.equal(c.init.headers.authorization, undefined, "no key: no header");
  assert.equal(my.readAnswer("anthropic", { content: [{ type: "text", text: "A" }] }), "A");
  assert.equal(my.readAnswer("google", { candidates: [{ content: { parts: [{ text: "G" }] } }] }), "G");
  assert.equal(my.readAnswer("openai", { choices: [{ message: { content: "O" } }] }), "O");
});

test("turned on, Ask my AI sends the Copy for my AI prompt and shows the answer with which provider gave it", async () => {
  await set({ "ai-on": true, "ai-provider": "compatible", "ai-url": "http://localhost:1234/v1", "ai-model": "test-model" });
  assert.equal(my.aiSetup().model, "test-model");
  await ideas.openIdeas({ actor: env.actor({ name: "Test Sage", owners: ["p1"] }), scene: { type: "exploring", goal: "" } });
  const result = await ideas.askNow();
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(calls[0].init.body).messages[0].content, ideas.panelPrompt());
  assert.deepEqual(result, { provider: "compatible", text: "1. Study the runes." });
  const html = ideas.ideasHTML({ type: "exploring" }, s);
  assert.match(html, /Study the runes/);
  assert.match(html, /Answer from Any OpenAI-format service/);
  await foundry.applications.instances?.get?.(ideas.IDEAS_ID)?.close?.();
});

test("a wrong key, a refusal, a network failure or no setup: one plain sentence, Copy still there, nothing logged with the key", async () => {
  await set({ "ai-on": true, "ai-provider": "anthropic", "ai-key": KEY });
  reply = { ok: false, status: 401, json: async () => ({}) };
  assert.equal((await my.askMyAI("p")).error, "key");
  reply = { ok: false, status: 500, json: async () => ({}) };
  assert.equal((await my.askMyAI("p")).error, "refused");
  reply = "down";
  assert.equal((await my.askMyAI("p")).error, "network");
  await set({ "ai-key": "" });
  assert.equal((await my.askMyAI("p")).error, "setup");
  assert.equal(calls.length, 3, "no request without a key");
  const html = my.askHTML({ provider: "anthropic", error: "key" });
  assert.equal((html.match(/<p class="npg-ai-error">/g) ?? []).length, 1);
  assert.match(html, /Copy for my AI still works/);
  assert.doesNotMatch(JSON.stringify(env.logged), new RegExp(KEY), "the key is never logged");
  assert.ok(env.logged.some(e => e.msg === "my AI: network"), "the failure goes to the logger");
});

test("a GM or a player with the guide off never sees Ask my AI", async () => {
  await set({ "ai-on": true });
  assert.equal(my.aiOn({ isGM: true }), false);
  assert.equal(my.aiOn(game.user), true);
});
