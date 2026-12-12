// Story 6, "Copy for my AI": a ready prompt for the player's own AI app; the module sends nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const ai = await import("../scripts/ai-prompt.mjs");
const ideas = await import("../scripts/ideas.mjs");
await env.fire("init");

const s = { name: "Test Sage", cls: "Wizard", species: "Elf", background: "Sage", alignment: "Neutral Good", high: "int", low: "str", backstory: "Raised in a library." };

test("the prompt has the character, the scene, the goal, the experience, the likes and the ask", () => {
  const text = ai.aiPrompt(s, { type: "talking", goal: "learn the password" }, { dnd: "new", foundry: "lots", likes: ["storytelling", "acting"] });
  for (const part of ["Test Sage, Sage, Elf, Wizard", "Neutral Good", "Intelligence", "Strength", "Raised in a library.", "Talking", "learn the password", "New to it", "Played lots", "Storytelling, Acting", "Suggest 3 things my character might do, in character, using the 2024 rules"]) {
    assert.ok(text.includes(part), part);
  }
  assert.doesNotMatch(text, /NPG\./, "every line has its words");
});

test("no goal outside a talking scene, and no answers line before About me is answered", () => {
  const text = ai.aiPrompt(s, { type: "exploring", goal: "ignored" }, null);
  assert.doesNotMatch(text, /ignored|experience/);
});

test("the panel shows the button and its one line; pressing it copies the prompt and sends nothing", async () => {
  const html = ideas.ideasHTML({ type: "exploring", goal: "" }, s);
  assert.match(html, /data-npg="copy-ai"/);
  assert.match(html, /goes only to the app you paste it into/);
  let sent = 0;
  const was = globalThis.fetch;
  globalThis.fetch = async () => { sent += 1; };
  try {
    await ideas.onPanelClick({ closest: sel => (sel === "[data-npg]" ? { dataset: { npg: "copy-ai" } } : null) });
    await env.settle();
  } finally { globalThis.fetch = was; }
  assert.equal(sent, 0);
  assert.equal(env.copied.length, 1);
  assert.match(env.copied[0], /Suggest 3 things/);
});
