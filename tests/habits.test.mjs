// Story 10, "Coach away from bad habits": private tips for the habits the module can see, once per habit per session,
// each switchable; socializers get fewer; the rest taught on the Good table habits page and the first-session card.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const h = await import("../scripts/habits.mjs");
const { HABITS } = await import("../scripts/rules-data.mjs");
const { storyCardHTML } = await import("../scripts/story-card.mjs");
await env.fire("init");

const scout = env.actor({ name: "Test Scout", owners: ["p2"] });
const sage = env.actor({ name: "Test Sage", owners: ["p1"] });
const tips = () => env.notes.map(n => n.message).filter(m => /^(Rolls are more fun|Your character has had|Failing can make)/.test(m));
const said = (actor, author) => ChatMessage.create({ content: "Onward.", style: 2, author, speaker: { actor: actor.id } });

beforeEach(async () => {
  for (const u of game.users.contents) u.flags = {};
  env.notes.length = 0;
  h.resetTips();
  env.setUser("p1");
  for (const k of h.NUDGES) await game.settings.set(MODULE, `tip-${k}`, true);
});

test("the Good table habits page lists all 14 habits, each with what to try", () => {
  const html = h.habitsHTML();
  assert.equal(HABITS.length, 14);
  assert.equal((html.match(/<li data-habit=/g) ?? []).length, 14);
  for (const { key } of HABITS) assert.doesNotMatch(html, new RegExp(`NPG\\.habit\\.${key}`), `${key} has its words`);
});

test("the first-session card points to Table habits", () => {
  assert.match(storyCardHTML(), /Table habits/);
});

test("hidden dice: a player's own private roll gets one private tip, worded as what to try, once a session", async () => {
  await ChatMessage.create({ content: "", author: "p1", rolls: [{}], whisper: ["gm1"], speaker: { actor: sage.id } });
  await ChatMessage.create({ content: "", author: "p1", rolls: [{}], blind: true, speaker: { actor: sage.id } });
  await env.settle();
  assert.deepEqual(tips(), ["Rolls are more fun in the open. Try the public roll mode in the chat box."]);
  assert.equal(env.notes.length, 1, "a notification in this player's own browser only, nothing in chat");
});

test("the spotlight: 5 acts in a row by this player with no other player acting gets the tip; another player's act starts the count again", async () => {
  for (let i = 0; i < 4; i++) await said(sage, "p1");
  await said(scout, "p2");
  for (let i = 0; i < 4; i++) await said(sage, "p1");
  await env.settle();
  assert.deepEqual(tips(), [], "never 5 in a row");
  await said(sage, "p1"); await env.settle();
  assert.deepEqual(tips(), ["Your character has had a lot of the scene. Ask another character what they do."]);
});

test("failing well: this player's own character drops to 0 Hit Points", async () => {
  assert.equal(h.watchFall(sage, { system: { attributes: { hp: { value: 0 } } } }), "soreLoser");
  assert.equal(h.watchFall(scout, { system: { attributes: { hp: { value: 0 } } } }), null, "someone else's character");
  assert.equal(h.watchFall(sage, { system: { attributes: { hp: { value: 3 } } } }), null);
});

test("each tip has its own switch in the settings; a switched-off tip never shows", async () => {
  for (const k of h.NUDGES) assert.equal(game.settings.settings?.get?.(`${MODULE}.tip-${k}`)?.config ?? true, true, k);
  await game.settings.set(MODULE, "tip-hiddenDice", false);
  await ChatMessage.create({ content: "", author: "p1", rolls: [{}], blind: true, speaker: { actor: sage.id } });
  await env.settle();
  assert.deepEqual(tips(), []);
});

test("socializers get at most one tip a session; a GM or a player with the guide off gets none", () => {
  assert.equal(h.tipAllowed("spotlight", { shown: ["hiddenDice"], light: true }), false);
  assert.equal(h.tipAllowed("spotlight", { shown: ["hiddenDice"], light: false }), true);
  assert.equal(h.tipAllowed("hiddenDice", { shown: ["hiddenDice"] }), false, "once per habit");
  env.setUser("gm1");
  assert.equal(h.watchHabits({ author: game.user, rolls: [{}], blind: true }, null), null);
});

test("talking before fighting: this player's attack while a friendly token is targeted gets the tip", async () => {
  assert.equal(h.attackOnFriend({ mine: true, attack: true, targets: [1] }), true);
  assert.equal(h.attackOnFriend({ mine: true, attack: true, targets: [-1, 0] }), false, "hostile or neutral");
  assert.equal(h.attackOnFriend({ mine: false, attack: true, targets: [1] }), false, "someone else's attack");
  game.user.targets = new Set([{ document: { disposition: 1 } }]);
  await ChatMessage.create({ content: "", author: "p1", rolls: [{}], flags: { dnd5e: { roll: { type: "attack" } } }, speaker: { actor: sage.id } });
  await env.settle();
  game.user.targets = new Set();
  assert.deepEqual(env.notes.map(n => n.message), ["You're targeting a friendly character. Could your character talk to them first?"]);
});

test("taking a chance: 3 Perception or Investigation checks in a row by this player get the tip; another act starts again", async () => {
  const check = skillId => ChatMessage.create({ content: "", author: "p1", rolls: [{}], flags: { dnd5e: { roll: { type: "skill", skillId } } }, speaker: { actor: sage.id } });
  await check("prc"); await check("inv"); await said(scout, "p2"); await check("prc"); await check("ath");
  await env.settle();
  assert.equal(env.notes.length, 0);
  await check("prc"); await check("prc"); await check("inv"); await env.settle();
  assert.deepEqual(env.notes.map(n => n.message), ["Checking again and again slows the story. What bold thing could your character try now?"]);
});

test("staying with the scene: 8 acts by other players while this player's character does nothing get the tip", async () => {
  for (let i = 0; i < 7; i++) await said(scout, "p2");
  await said(sage, "p1");
  for (let i = 0; i < 7; i++) await said(scout, "p2");
  await env.settle();
  assert.equal(env.notes.length, 0, "own act starts the count again");
  await said(scout, "p2"); await env.settle();
  assert.deepEqual(env.notes.map(n => n.message), ["The scene is moving. What is your character doing right now?"]);
});

test("staying with the group: this player's token over 60 feet from every other player character for 2 minutes gets the tip", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const scene = env.scene();
  const mine = env.token(scene, sage, { x: 0, y: 0 });
  env.token(scene, scout, { x: 1200, y: 0 });
  assert.equal(h.nearestFeet({ x: 0, y: 0 }, [{ x: 1200, y: 600 }]), 60, "diagonals count 5 feet a square");
  assert.equal(h.watchGroup(scene), false, "60 feet is still with the group");
  await mine.update({ x: -100 }); await env.settle();
  assert.equal(h.farFromGroup(scene), true);
  t.mock.timers.tick(60 * 1000);
  assert.equal(env.notes.length, 0, "not yet");
  await mine.update({ x: 0 }); await env.settle();
  t.mock.timers.tick(2 * 60 * 1000);
  assert.equal(env.notes.length, 0, "came back in time");
  await mine.update({ x: -200 }); await env.settle();
  t.mock.timers.tick(2 * 60 * 1000);
  assert.deepEqual(env.notes.map(n => n.message), ["Your character is far from the group. What brings them back to the others?"]);
  h.resetTips();
});
