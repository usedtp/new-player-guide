// The GM's view of every player's answers (story 1), from the module's settings.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup({ me: "gm1" });
await import("../scripts/main.mjs");
const { answerRows, answersHTML, answersAppClass } = await import("../scripts/answers.mjs");
await env.fire("init");

beforeEach(() => {
  for (const u of game.users.contents) u.flags = {};
  env.setUser("gm1");
});

test("the GM's settings have a Player answers menu for GMs only, and players get About me", () => {
  const answers = game.settings.menus.get(`${MODULE}.playerAnswers`);
  assert.equal(answers.restricted, true);
  assert.equal(answers.type, answersAppClass());
  const about = game.settings.menus.get(`${MODULE}.aboutMe`);
  assert.equal(about.restricted, false);
  for (const m of [answers, about]) assert.ok(m.type.prototype instanceof foundry.applications.api.ApplicationV2, "Foundry takes only an ApplicationV2 subclass as a menu type");
});

test("one row per player, GMs left out, with what each answered", async () => {
  await game.users.get("p2").setFlag(MODULE, "profile", { dnd: "lots", foundry: "new", likes: ["socializing", "acting"] });
  const rows = answerRows();
  assert.deepEqual(rows.map(r => r.name), ["Player One", "Player Two"]);
  assert.equal(rows[0].answered, false);
  assert.deepEqual(rows[1], { id: "p2", name: "Player Two", answered: true, dnd: "lots", foundry: "new", likes: ["socializing", "acting"] });
  const html = answersHTML(rows);
  assert.match(html, /Not answered yet/);
  assert.match(html, /Played lots/);
  assert.match(html, /Socializing, Acting/);
});

test("a world with no players says so", () => {
  assert.match(answersHTML([]), /No player accounts/);
});

test("the window draws the table", async () => {
  const App = answersAppClass();
  const app = new App();
  const html = await app._renderHTML();
  assert.match(html, /<table class="npg-answers">/);
  const content = {};
  app._replaceHTML(html, content);
  assert.equal(content.innerHTML, html);
});

test("a player's save redraws the GM's open answers window", async () => {
  let renders = 0;
  foundry.applications.instances = new Map([["npg-player-answers", { rendered: true, render: () => { renders++; } }]]);
  await game.users.get("p1").setFlag(MODULE, "profile", { dnd: "new", foundry: "new", likes: [] });
  await env.settle();
  assert.equal(renders, 1);
  env.setUser("p1");
  await game.users.get("p1").setFlag(MODULE, "profile", { dnd: "some", foundry: "new", likes: [] });
  await env.settle();
  assert.equal(renders, 1, "a player's own browser has no answers window to redraw");
});
