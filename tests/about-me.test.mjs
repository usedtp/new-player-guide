// The About me window (story 1): asked on joining, saved on the player's own user, reopened to change answers.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup();
const { aboutMeMenuClass } = await import("../scripts/main.mjs");
const AboutMeMenu = aboutMeMenuClass();
const { aboutMeHTML, askAboutMe, askOnJoin, limitLikes } = await import("../scripts/about-me.mjs");
const { getProfile } = await import("../scripts/profile.mjs");

beforeEach(() => {
  for (const u of game.users.contents) u.flags = {};
  env.setUser("p1");
  env.dialogs.length = 0;
  env.dialogAnswers.length = 0;
  env.notes.length = 0;
  env.logged.length = 0;
});

test("a player who never answered is asked when they join, and the answers are saved on their own user", async () => {
  env.dialogAnswers.push(env.form({ dnd: "new", foundry: "some", likes: ["exploring", "acting"] }));
  await env.fire("ready");
  assert.equal(env.dialogs.length, 1, "one About me window");
  assert.deepEqual(getProfile(game.users.get("p1")), { dnd: "new", foundry: "some", likes: ["acting", "exploring"] });
  assert.equal(getProfile(game.users.get("p2")), null, "no other user changed");
  assert.ok(env.logged.some(e => e.level === "info" && e.msg === "profile saved"), "the save is logged");
});

test("a GM is never asked", async () => {
  env.setUser("gm1");
  assert.equal(await askOnJoin(game.user), null);
  assert.equal(env.dialogs.length, 0);
});

test("a player who already answered is not asked again on joining", async () => {
  await game.user.setFlag(MODULE, "profile", { dnd: "some", foundry: "some", likes: [] });
  assert.equal(await askOnJoin(game.user), null);
  assert.equal(env.dialogs.length, 0);
});

test("Later saves nothing, so the player is asked again next time", async () => {
  env.dialogAnswers.push(null);
  assert.equal(await askAboutMe(game.user), null);
  assert.equal(getProfile(game.user), null);
  env.dialogAnswers.push(env.form({ dnd: "lots", foundry: "lots" }));
  assert.ok(await askOnJoin(game.user), "asked again");
});

test("a form missing an experience answer saves nothing and says what is missing", async () => {
  env.dialogAnswers.push(env.form({ dnd: "new" }));
  assert.equal(await askAboutMe(game.user), null);
  assert.equal(getProfile(game.user), null);
  assert.ok(env.notes.some(n => /both experience questions/.test(n.msg ?? n.message ?? n.text ?? String(n))), JSON.stringify(env.notes));
});

test("reopening shows the saved answers ticked, and a change replaces them", async () => {
  await game.user.setFlag(MODULE, "profile", { dnd: "new", foundry: "new", likes: ["socializing"] });
  env.dialogAnswers.push(env.form({ dnd: "new", foundry: "lots", likes: ["storytelling"] }));
  await askAboutMe(game.user);
  const html = env.dialogs[0].options.content;
  assert.match(html, /name="dnd" value="new" checked/);
  assert.match(html, /name="foundry" value="new" checked/);
  assert.match(html, /name="like-socializing" checked/);
  assert.equal(env.dialogs[0].options.buttons[1].label, "Cancel", "an answered player cancels, not later");
  assert.deepEqual(getProfile(game.user), { dnd: "new", foundry: "lots", likes: ["storytelling"] });
});

test("a second open while the window is up gets the same window", async () => {
  env.dialogAnswers.push(env.form({ dnd: "some", foundry: "some" }));
  const a = askAboutMe(game.user);
  const b = askAboutMe(game.user);
  assert.equal(a, b);
  await a;
  assert.equal(env.dialogs.length, 1);
});

test("the window asks D&D and Foundry experience (new, some, lots) and the DMG's 8 kinds of play, up to 2", () => {
  const html = aboutMeHTML(null);
  assert.equal((html.match(/name="dnd"/g) ?? []).length, 3);
  assert.equal((html.match(/name="foundry"/g) ?? []).length, 3);
  assert.equal((html.match(/name="like-/g) ?? []).length, 8);
  assert.match(html, /Pick up to 2/);
  assert.match(html, /Making things happen/);
  assert.doesNotMatch(html, /checked/);
});

test("ticking a third kind of play unticks it and says why", () => {
  const box = (name, checked) => ({ name, checked });
  const boxes = [box("like-acting", true), box("like-exploring", true), box("like-fighting", true)];
  const root = { querySelectorAll: () => boxes };
  assert.equal(limitLikes(root, boxes[2]), true);
  assert.equal(boxes[2].checked, false);
  assert.equal(env.notes.length, 1);
  assert.equal(limitLikes(root, boxes[1]), false, "two ticked is fine");
});

test("a save that fails goes to usedtp Logger and the window can open again", async () => {
  env.failUserUpdate = true;
  env.dialogAnswers.push(env.form({ dnd: "some", foundry: "some" }));
  new AboutMeMenu().render(); // the settings menu entry, which opens the window under the logger's guard
  await env.settle();
  assert.ok(env.logged.some(e => e.level === "error"), JSON.stringify(env.logged.map(e => e.msg)));
  assert.equal(getProfile(game.user), null);
  env.dialogAnswers.push(env.form({ dnd: "some", foundry: "some" }));
  assert.ok(await askAboutMe(game.user), "a new window after the failure");
});
