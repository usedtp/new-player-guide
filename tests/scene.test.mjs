// Pick my scene (story 2): the player's own pick, the optional Talking goal, combat making it Fighting on its own,
// the hand-off to Flight Plan's bar, and the first-time pointer for players new to Foundry.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const scene = await import("../scripts/scene.mjs");
const dock = await import("../scripts/dock.mjs");
await env.fire("init");
env.dialogAnswers.push(null); // the About me window on joining: Later
await env.fire("ready");

beforeEach(async () => {
  for (const c of [...game.combats]) await env.onGM(() => c.delete());
  for (const u of game.users.contents) u.flags = { [MODULE]: { profile: { dnd: "some", foundry: "some", likes: [] } } };
  env.setUser("p1");
  env.dialogs.length = 0;
  env.dialogAnswers.length = 0;
  env.notes.length = 0;
  dock.removeDock();
  await env.settle();
});

/** The GM starts a combat on a new scene holding a token of an actor owned by `owners`; the player's browser hears of it. */
async function fight(owners = ["p1"], { start = true } = {}) {
  const combat = await env.onGM(async () => {
    const s = env.scene({ view: false });
    const actor = env.actor({ name: "Test Fighter", owners });
    const token = env.token(s, actor);
    const c = await Combat.create({ scene: s.id, active: true });
    await c.createEmbeddedDocuments("Combatant", [{ tokenId: token.id, sceneId: s.id, actorId: actor.id }]);
    if (start) await c.startCombat();
    return c;
  });
  await env.fire("updateCombat", combat, { round: combat.round }, {}, "gm1");
  return combat;
}

/** The GM ends the combat; the player's browser hears of it. */
async function endFight(combat) {
  await env.onGM(() => combat.delete());
  await env.fire("deleteCombat", combat, {}, "gm1");
}

const notes = () => env.notes.map(n => n.msg ?? n.message ?? n.text ?? String(n));

test("PHB Rhythm of Play: the three choices are Talking, Exploring and Fighting", async () => {
  env.dialogAnswers.push({ type: "exploring", goal: "" });
  await scene.pickScene(game.user);
  assert.deepEqual(env.dialogs[0].options.buttons.map(b => b.action), ["talking", "exploring", "fighting"]);
  assert.deepEqual(scene.getPick(game.user), { type: "exploring", goal: "" });
});

test("a player not in combat sees a large scene button, which says to pick before a pick", () => {
  const el = dock.renderDock();
  assert.match(el.innerHTML, /data-npg="scene"/);
  assert.match(el.innerHTML, /npg-scene-none/);
  assert.match(el.innerHTML, /Pick a scene/);
});

test("the scene button opens the choices and shows the pick", async () => {
  const el = dock.renderDock();
  env.dialogAnswers.push({ type: "exploring", goal: "ignored" });
  env.click(el, { closest: () => ({ dataset: { npg: "scene" } }) });
  await env.settle();
  assert.equal(env.dialogs.length, 1);
  assert.match(el.innerHTML, /<strong>Exploring<\/strong>/);
});

test("picking Talking keeps an optional one-line goal; other scenes keep none", async () => {
  env.dialogAnswers.push({ type: "talking", goal: "  get past\nthe guard  " });
  await scene.pickScene(game.user);
  assert.deepEqual(scene.getPick(game.user), { type: "talking", goal: "get past the guard" });
  assert.match(dock.renderDock().innerHTML, /get past the guard/);
  assert.equal(scene.normalizeScene({ type: "talking", goal: "x".repeat(300) }).goal.length, 100);
  assert.equal(scene.normalizeScene({ type: "exploring", goal: "x" }).goal, "");
  assert.equal(scene.normalizeScene({ type: "dancing" }), null);
  await assert.rejects(scene.setPick(game.user, "dancing"));
});

test("closing the choices changes nothing", async () => {
  await scene.setPick(game.user, "exploring");
  env.dialogAnswers.push(null);
  assert.equal(await scene.pickScene(game.user), null);
  assert.equal(scene.getPick(game.user).type, "exploring");
});

test("a started combat with the player's token makes it Fighting and hands them to Flight Plan once", async () => {
  game.modules.get = (orig => id => (id === "flight-plan" ? { id, active: true } : orig(id)))(game.modules.get);
  await scene.setPick(game.user, "talking", "learn the password");
  dock.renderDock();
  const combat = await fight(["p1"]);
  assert.deepEqual(scene.currentScene(game.user), { type: "fighting", goal: "", auto: true });
  const el = document.getElementById(dock.DOCK_ID);
  assert.match(el.innerHTML, /<strong>Fighting<\/strong>/);
  assert.match(el.innerHTML, /Use Flight Plan&#x27;s bar/);
  assert.equal(notes().filter(n => /Flight Plan's bar/.test(n)).length, 1, notes().join(" | "));
  await endFight(combat);
  assert.deepEqual(scene.currentScene(game.user), { type: "talking", goal: "learn the password", auto: false }, "back to what it was");
  assert.match(el.innerHTML, /learn the password/);
});

test("in combat the scene button points to Flight Plan instead of opening the choices", async () => {
  await fight(["p1"]);
  assert.equal(await scene.pickScene(game.user), null);
  assert.equal(env.dialogs.length, 0);
  assert.ok(notes().some(n => /Fighting:/.test(n)));
});

test("a combat without the player's token, or not started yet, leaves their pick alone", async () => {
  await scene.setPick(game.user, "exploring");
  await fight(["p2"]);
  assert.equal(scene.currentScene(game.user).type, "exploring");
  await fight(["p1"], { start: false });
  assert.equal(scene.inCombat(game.user), false, "a combat not started yet");
});

test("with Flight Plan off, Fighting tells the player to tell the GM", () => {
  game.modules.get = (orig => id => (id === "flight-plan" ? { id, active: false } : orig(id)))(game.modules.get);
  assert.match(scene.handOffText(), /tell the GM/);
});

test("a player new to Foundry gets an arrow and one sentence pointing at the scene button, the first time only", async () => {
  game.user.flags[MODULE].profile = { dnd: "new", foundry: "new", likes: [] };
  const first = dock.renderDock();
  assert.match(first.innerHTML, /npg-pointer/);
  await env.settle();
  assert.equal(game.user.getFlag(MODULE, "pointerShown"), true);
  assert.doesNotMatch(dock.renderDock().innerHTML, /npg-pointer/);
});

test("a player who has used Foundry gets no arrow", () => {
  assert.doesNotMatch(dock.renderDock().innerHTML, /npg-pointer/);
});

test("a GM's preview dock stays up when combat redraws it", async () => {
  env.setUser("gm1");
  dock.renderDock({ preview: true });
  await fight(["p1"]);
  assert.ok(document.getElementById(dock.DOCK_ID), "still there after the combat redraw");
  dock.removeDock();
  assert.equal(dock.renderDock(), null);
});
