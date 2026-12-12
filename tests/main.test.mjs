// Wiring: what joining a world does for a player and for the GM, the api, the self-test and the guide's buttons.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const dock = await import("../scripts/dock.mjs");
const { getProfile } = await import("../scripts/profile.mjs");
await env.fire("init");
env.dialogAnswers.push(env.form({ dnd: "new", foundry: "new" }));
await env.fire("ready");

beforeEach(() => {
  env.setUser("p1");
  env.dialogs.length = 0;
  env.dialogAnswers.length = 0;
});

test("on joining, the module tells usedtp Logger it is ready and registers its self-test", () => {
  assert.ok(env.logged.some(e => e.module === MODULE && e.msg === "ready"));
  const reg = env.selfTests.find(s => s.moduleId === MODULE);
  assert.equal(reg?.options?.title, "New Player Guide");
});

test("the api offers the About me window, the answers and the hint style", () => {
  const api = game.modules.get(MODULE).api;
  for (const k of ["askAboutMe", "getProfile", "hintStyle", "answerRows", "showDock", "removeDock"]) assert.equal(typeof api[k], "function", k);
});

test("a player gets the guide's About me button on their screen", () => {
  const el = document.getElementById(dock.DOCK_ID);
  assert.ok(el, "dock drawn on ready");
  assert.match(el.innerHTML, /data-npg="about"/);
  assert.match(el.innerHTML, /About me/);
});

test("the About me button opens the window and saves the change", async () => {
  const el = dock.renderDock();
  env.dialogAnswers.push(env.form({ dnd: "some", foundry: "lots", likes: ["acting"] }));
  env.click(el, { closest: () => ({ dataset: { npg: "about" } }) });
  await env.settle();
  assert.equal(env.dialogs.length, 1);
  assert.deepEqual(getProfile(game.user), { dnd: "some", foundry: "lots", likes: ["acting"] });
  env.click(el, { closest: () => null });
  await env.settle();
  assert.equal(env.dialogs.length, 1, "a click beside the buttons does nothing");
});

test("a GM gets no dock, unless the self-test asks for a preview", () => {
  env.setUser("gm1");
  assert.equal(dock.renderDock(), null);
  assert.equal(document.getElementById(dock.DOCK_ID), null, "a GM's page has no dock");
  assert.ok(dock.renderDock({ preview: true }));
  dock.removeDock();
  assert.equal(document.getElementById(dock.DOCK_ID), null);
});

test("with no page there is no dock and nothing breaks", () => {
  const page = globalThis.document;
  delete globalThis.document;
  try {
    assert.equal(dock.renderDock(), null);
    assert.doesNotThrow(() => dock.removeDock());
  } finally { globalThis.document = page; }
});

test("selftest offers this copy's suite to a logger dry run", async () => {
  const st = await import("../scripts/selftest.mjs");
  assert.equal(st.dryRunSetup().suite, st.suite);
  assert.equal(st.dryRunSetup().title, "New Player Guide");
});
