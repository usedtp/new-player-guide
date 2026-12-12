// Story 5, "It's a story, not a win": one short card, for that player only, on the first session and then once per
// session for players new to D&D.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
await import("../scripts/main.mjs");
const card = await import("../scripts/story-card.mjs");
await env.fire("init");

const cards = () => game.messages.contents.filter(m => m.flags?.[MODULE]?.storyCard);
const answer = (u, dnd) => u.setFlag(MODULE, "profile", { dnd, foundry: "new", likes: [] });

beforeEach(async () => {
  for (const u of game.users.contents) u.flags = {};
  for (const m of cards()) await m.delete();
  card.newSession();
  env.setUser("p1");
});

test("first session: one short card explains the play loop and that failing can make a better story", async () => {
  await answer(game.user, "lots");
  const msg = await card.showStoryCard(game.user);
  assert.ok(msg, "even a player with lots of D&D sees it the first time");
  assert.deepEqual(msg.whisper, ["p1"], "only that player sees it");
  const text = msg.content;
  const order = ["The DM describes the scene", "You say what your character does", "The DM tells you what happens"].map(s => text.indexOf(s));
  assert.ok(order.every(i => i >= 0) && order[0] < order[1] && order[1] < order[2], "the three steps of the PHB's Rhythm of Play, in order");
  assert.match(text, /Failing a roll can make a better story/);
  assert.equal(game.user.getFlag(MODULE, card.STORY_FLAG), true, "noted on the player's own user");
});

test("at most once per session", async () => {
  await answer(game.user, "new");
  assert.ok(await card.showStoryCard(game.user));
  assert.equal(await card.showStoryCard(game.user), null);
  assert.equal(cards().length, 1);
});

test("later sessions: only players whose D&D experience is new get it again", async () => {
  await game.user.setFlag(MODULE, card.STORY_FLAG, true);
  await answer(game.user, "some");
  assert.equal(await card.showStoryCard(game.user), null, "some experience: not again");
  await answer(game.user, "new");
  card.newSession();
  assert.ok(await card.showStoryCard(game.user), "new to D&D: once this session");
  await game.user.unsetFlag(MODULE, "profile");
  card.newSession();
  assert.equal(card.storyCardDue(game.user), false, "no answers yet after the first session: not again");
});

test("a GM never gets the card", async () => {
  env.setUser("gm1");
  assert.equal(card.storyCardDue(game.user), false);
  assert.equal(await card.showStoryCard(game.user), null);
});

test("on joining, the card comes after the About me questions, so the first answer counts", async () => {
  env.dialogAnswers.push(env.form({ dnd: "new", foundry: "new", likes: [] }));
  await env.fire("ready");
  assert.equal(cards().length, 1);
  assert.ok(game.user.getFlag(MODULE, "profile"), "answers were saved before the card");
});
