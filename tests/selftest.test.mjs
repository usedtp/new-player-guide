// The live self-test's shape on the mock: its features and step names, and that it puts the GM's own answers and
// picks back afterwards. The steps themselves need a real page and real Foundry; they run in the GM's browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup({ me: "gm1" });
env.page();
await import("../scripts/main.mjs");
const { suite } = await import("../scripts/selftest.mjs");

function fakeKit() {
  const steps = [];
  let feature = null;
  return {
    steps, restore: [],
    async feature(id, fn) { feature = id; try { await fn(); } finally { feature = null; } },
    async step(name, fn) {
      try { await fn(); steps.push({ feature, name, pass: true }); } catch (err) { steps.push({ feature, name, pass: false, error: err.message }); }
    },
    ok(v, m) { if (!v) throw new Error(m); },
    equal(a, b, m) { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); },
    async until(fn, m) { const v = await fn(); if (!v) throw new Error(`timed out: ${typeof m === "function" ? m() : m}`); return v; },
    async press(sel) { throw new Error(`no page to press ${sel}`); },
    async scene() { throw new Error("no canvas"); },
    notRun(reason) { const err = new Error(`not run: ${reason}`); err.notRun = true; throw err; }
  };
}

test("the self-test covers every acceptance criterion of stories 1 and 2 and puts the GM's own flags back", async () => {
  const gm = game.users.get("gm1");
  await gm.setFlag(MODULE, "profile", { dnd: "lots", foundry: "lots", likes: ["fighting"] });
  await gm.setFlag(MODULE, "scene", { type: "exploring", goal: "" });
  const t = fakeKit();
  await suite(t);
  for (const fn of t.restore.reverse()) await fn();
  assert.deepEqual([...new Set(t.steps.map(s => s.feature))], ["about-me", "scene"]);
  assert.equal(t.steps.filter(s => s.feature === "about-me").length, 6);
  assert.equal(t.steps.filter(s => s.feature === "scene").length, 4);
  assert.ok(t.steps.find(s => /socializing/.test(s.name)).pass, "the pure hint rule passes on the mock");
  assert.deepEqual(gm.getFlag(MODULE, "profile"), { dnd: "lots", foundry: "lots", likes: ["fighting"] });
  assert.deepEqual(gm.getFlag(MODULE, "scene"), { type: "exploring", goal: "" });
  assert.equal(gm.getFlag(MODULE, "pointerShown"), undefined);
});

test("a combat already running in the world: the scene part is reported as not run, never as a fail of the module", async () => {
  const s = env.scene({ view: false });
  const actor = env.actor({ name: "Test Fighter", owners: [] });
  const token = env.token(s, actor);
  const combat = await Combat.create({ scene: s.id, active: true });
  await combat.createEmbeddedDocuments("Combatant", [{ tokenId: token.id, sceneId: s.id, actorId: actor.id }]);
  await combat.startCombat();
  const t = fakeKit();
  await suite(t);
  for (const fn of t.restore.reverse()) await fn();
  const sceneSteps = t.steps.filter(x => x.feature === "scene");
  assert.equal(sceneSteps.length, 1);
  assert.match(sceneSteps[0].error, /not run: a combat is running/);
  await combat.delete();
});
