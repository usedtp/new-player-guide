// Story 9, "Yes, and": one Build on it idea when another player's character acts out of combat, never one that
// questions or undoes the act, a once-only card on "Yes, and" and "No, but" for players new to D&D, and a stop after
// 3 in a row from the same player.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const b = await import("../scripts/build-on.mjs");
const { ideasHTML } = await import("../scripts/ideas.mjs");
await env.fire("init");

const scout = env.actor({ name: "Test Scout", owners: ["p2"] });
const mine = env.actor({ name: "Test Sage", owners: ["p1"] });
const monster = env.actor({ name: "Test Goblin", type: "npc", owners: [] });
const said = (actor, author = "p2", extra = {}) => ChatMessage.create({ content: "We should find the old library.", style: 2, author, speaker: { actor: actor.id, alias: actor.name }, ...extra });
const check = (actor, author = "p2") => ChatMessage.create({ content: "", author, speaker: { actor: actor.id }, rolls: [{}], flags: { dnd5e: { roll: { type: "skill", skillId: "prc" } } } });
const used = (actor, type, author = "p2") => ChatMessage.create({ content: "", author, speaker: { actor: actor.id }, flags: { dnd5e: { messageType: "usage", item: { type } } } });
const yesAndCards = () => game.messages.contents.filter(m => m.flags?.[MODULE]?.yesAndCard);

beforeEach(async () => {
  for (const u of game.users.contents) u.flags = {};
  env.setUser("gm1");
  for (const m of [...game.messages.contents]) await m.delete();
  for (const c of [...game.combats.contents]) await c.delete();
  b.setBuildOn(null);
  env.setUser("p1");
  await env.settle();
});

test("what counts as an act: an in-character line, an ability check, an item or a spell; not out-of-character talk, attacks or damage", () => {
  assert.equal(b.actionKind({ style: 2, content: "hi" }), "chat");
  assert.equal(b.actionKind({ style: 3 }), "chat", "an emote is in character too");
  assert.equal(b.actionKind({ style: 1 }), null, "out of character");
  assert.equal(b.actionKind({ style: 0 }), null);
  for (const type of ["ability", "check", "skill", "tool"]) assert.equal(b.actionKind({ flags: { dnd5e: { roll: { type } } } }), "check", type);
  for (const type of ["attack", "damage", "save"]) assert.equal(b.actionKind({ flags: { dnd5e: { roll: { type } } } }), null, type);
  assert.equal(b.actionKind({ flags: { dnd5e: { messageType: "usage", item: { type: "spell" } } } }), "spell");
  assert.equal(b.actionKind({ type: "usage", system: { activity: {} } }), "item");
  assert.equal(b.actionKind({ flags: { dnd5e: { item: { type: "consumable" } } } }), "item");
});

test("another player's character speaks in character out of combat: the panel shows one Build on it idea", async () => {
  await said(scout);
  await env.settle();
  const act = b.getBuildOn();
  assert.equal(act?.kind, "chat");
  assert.equal(act?.name, "Test Scout");
  const html = ideasHTML({ type: "talking" }, { name: "Test Sage" }, { buildOn: act });
  assert.equal((html.match(/npg-build-on/g) ?? []).length, 1, "one Build on it block");
  assert.match(html, /Test Scout just spoke up\. Yes, and: answer them in character/);
});

test("a check gets the Help action, an item or a spell gets a detail that fits", async () => {
  await check(scout); await env.settle();
  assert.equal(b.buildOnIdea(b.getBuildOn()).key, "help");
  assert.match(b.buildOnIdea(b.getBuildOn()).text, /Help action, so they have Advantage on their next try/);
  await used(scout, "spell"); await env.settle();
  assert.equal(b.buildOnIdea(b.getBuildOn()).key, "detail");
  assert.match(b.buildOnIdea(b.getBuildOn()).text, /just cast a spell\. Yes, and: add a detail that fits/);
});

test("every Build on it idea accepts the act: it says Yes, and, and never questions, corrects or undoes it", () => {
  for (const kind of ["chat", "check", "item", "spell"]) {
    const { text } = b.buildOnIdea({ kind, name: "Test Scout" });
    assert.match(text, /Yes, and:/, kind);
    assert.doesNotMatch(text, /\b(no|not|don't|instead|stop|wrong|undo|cancel|correct|question|but|why)\b/i, `${kind}: ${text}`);
  }
});

test("no idea for this player's own acts, a GM's messages, monsters, out-of-character talk, or acts in combat", async () => {
  await said(mine, "p1"); await env.settle();
  assert.equal(b.getBuildOn(), null, "own act");
  await said(scout, "gm1"); await env.settle();
  assert.equal(b.getBuildOn(), null, "the GM wrote it");
  await said(monster); await env.settle();
  assert.equal(b.getBuildOn(), null, "not a player character");
  await said(scout, "p2", { style: 1 }); await env.settle();
  assert.equal(b.getBuildOn(), null, "out of character");
  const s = env.scene({ view: false });
  const token = env.token(s, scout);
  await env.onGM(async () => {
    const combat = await Combat.create({ scene: s.id, active: true });
    await combat.createEmbeddedDocuments("Combatant", [{ tokenId: token.id, sceneId: s.id, actorId: scout.id }]);
    await combat.startCombat();
  });
  await said(scout); await env.settle();
  assert.equal(b.getBuildOn(), null, "in combat");
});

test("a GM never gets ideas", async () => {
  env.setUser("gm1");
  assert.equal(await b.receiveAction({ style: 2, author: game.users.get("p2"), speaker: { actor: scout.id } }), false);
  assert.equal(b.getBuildOn(), null);
});

test("3 in a row from the same player, then nothing until someone else acts", async () => {
  for (let i = 1; i <= 3; i++) { await said(scout); await env.settle(); assert.ok(b.getBuildOn(), `act ${i}`); }
  await said(scout); await env.settle();
  assert.equal(b.getBuildOn(), null, "the 4th from the same player: none");
  await said(mine, "p1"); await env.settle();
  await said(scout); await env.settle();
  assert.ok(b.getBuildOn(), "someone else acted, so it starts again");
  assert.deepEqual(b.nextStreak({ from: "p2", count: 3 }, "p2"), { streak: { from: "p2", count: 4 }, show: false });
  assert.deepEqual(b.nextStreak({ from: "p2", count: 9 }, "p3"), { streak: { from: "p3", count: 1 }, show: true });
});

test("a player new to D&D gets one Yes, and / No, but card, the first time only, seen only by them", async () => {
  await game.user.setFlag(MODULE, "profile", { dnd: "new", foundry: "new", likes: [] });
  await said(scout); await env.settle();
  await check(scout); await env.settle();
  assert.equal(yesAndCards().length, 1, "once");
  const card = yesAndCards()[0];
  assert.deepEqual(card.whisper, ["p1"]);
  assert.match(card.content, /Yes, and:.*accept what the other players add to the story, then build on it/);
  assert.match(card.content, /No, but:.*offer another way forward instead of just saying no/);
  assert.equal(game.user.getFlag(MODULE, b.YES_AND_FLAG), true);
});

test("players with some or lots of D&D get the idea but no card", async () => {
  await game.user.setFlag(MODULE, "profile", { dnd: "some", foundry: "new", likes: [] });
  await said(scout); await env.settle();
  assert.ok(b.getBuildOn());
  assert.equal(yesAndCards().length, 0);
  assert.equal(b.yesAndDue({ dnd: "new", gm: true }), false);
});
