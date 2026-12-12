// Story 7, "Fade and switch off": a player turns the guide off and nothing shows until they turn it back on; raised
// answers shrink the hints at once.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
env.page();
await import("../scripts/main.mjs");
const dock = await import("../scripts/dock.mjs");
const sw = await import("../scripts/switch.mjs");
const { storyCardDue, newSession } = await import("../scripts/story-card.mjs");
const { receiveAction, getBuildOn, setBuildOn } = await import("../scripts/build-on.mjs");
const { askAboutMe, askOnJoin, aboutMeHTML } = await import("../scripts/about-me.mjs");
const { hintStyle, getProfile } = await import("../scripts/profile.mjs");
await env.fire("init");

const scout = env.actor({ name: "Test Scout", owners: ["p2"] });
const dockOnPage = () => document.getElementById(dock.DOCK_ID);
const offButton = { closest: sel => (sel === "[data-npg]" ? { dataset: { npg: "off" } } : null) };

beforeEach(async () => {
  for (const u of game.users.contents) u.flags = {};
  env.setUser("p1");
  newSession();
  setBuildOn(null);
  dock.removeDock();
});

test("the dock has a Turn off button; pressing it hides the guide and says where to turn it back on", async () => {
  const el = dock.renderDock();
  assert.match(el.innerHTML, /data-npg="off"/);
  env.click(el, offButton);
  await env.settle();
  assert.equal(sw.guideOn(game.user), false);
  assert.equal(dockOnPage(), null, "the dock is gone");
  assert.equal(dock.renderDock(), null, "and stays gone when combat or a scene redraws it");
  assert.ok(env.notes.some(n => /Game Settings, Configure Settings, New Player Guide, About me/.test(n.message)), "told where to turn it back on");
});

test("while it is off nothing shows: no questions on joining, no story card, no Build on it idea", async () => {
  await sw.setGuide(game.user, false);
  assert.equal(await askOnJoin(game.user), null, "not asked on joining");
  assert.equal(storyCardDue(game.user), false, "no story card, even on the first session");
  await ChatMessage.create({ content: "Look out!", style: 2, author: "p2", speaker: { actor: scout.id } });
  await env.settle();
  assert.equal(getBuildOn(), null, "no Build on it idea");
  await sw.setGuide(game.user, true);
  assert.equal(storyCardDue(game.user), true, "back on: the story card is due again");
  assert.ok(dock.renderDock(), "back on: the dock shows");
});

test("About me has the switch; saving it ticked turns the guide off, saving it unticked turns it back on", async () => {
  assert.match(aboutMeHTML(null), /name="guideOff"(?! checked)/);
  assert.match(aboutMeHTML(null, { off: true }), /name="guideOff" checked/);
  env.dialogAnswers.push({ ...env.form({ dnd: "new", foundry: "new" }), guideOff: true });
  await askAboutMe(game.user);
  assert.equal(sw.guideOn(game.user), false, "off");
  env.dialogAnswers.push({ ...env.form({ dnd: "new", foundry: "new" }), guideOff: false });
  await askAboutMe(game.user);
  assert.equal(sw.guideOn(game.user), true, "on again");
});

test("turning it off from anywhere takes the dock away at once; the first-time arrow does not redraw the dock away", async () => {
  game.user.flags[MODULE] = { profile: { dnd: "new", foundry: "new", likes: [] } };
  const el = dock.renderDock();
  assert.match(el.innerHTML, /npg-pointer/, "the arrow shows the first time");
  await env.settle();
  assert.match(dockOnPage().innerHTML, /npg-pointer/, "noting the arrow as shown did not redraw it away");
  await sw.setGuide(game.user, false);
  await env.settle();
  assert.equal(dockOnPage(), null);
});

test("raising the answers shrinks the hints: Foundry lots hides where to click, D&D lots gives the rule in one line", async () => {
  const before = hintStyle({ dnd: "new", foundry: "new", likes: [] });
  await game.user.setFlag(MODULE, "profile", { dnd: "lots", foundry: "lots", likes: [] });
  const after = hintStyle(getProfile(game.user));
  assert.deepEqual([before.showClicks, before.shortRules, before.pointOutButtons], [true, false, true]);
  assert.deepEqual([after.showClicks, after.shortRules, after.pointOutButtons], [false, true, false]);
});
