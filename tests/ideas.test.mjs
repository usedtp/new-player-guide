// Story 3, "What could my character do?": ideas for the scene, written from the player's own character sheet.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

let flightPlanOn = false;
const env = setup({ moduleFallback: id => (id === "flight-plan" && flightPlanOn ? { id, active: true } : undefined) });
env.page();
await import("../scripts/main.mjs");
const ideas = await import("../scripts/ideas.mjs");
const { dockHTML } = await import("../scripts/dock.mjs");
await env.fire("init");

/** A 2024 character: Sage background, Elf Wizard, high Intelligence, low Strength. */
function sage({ backstory = "", owners = ["p1"], extra = [] } = {}) {
  return env.actor({
    name: "Test Sage", owners,
    system: {
      abilities: { str: { value: 8 }, dex: { value: 14 }, con: { value: 12 }, int: { value: 16 }, wis: { value: 13 }, cha: { value: 10 } },
      details: { alignment: "Neutral Good", biography: { value: backstory } }
    },
    items: [
      { name: "Wizard", type: "class", system: { levels: 3, source: { rules: "2024" } } },
      { name: "Elf", type: "race", system: { source: { rules: "2024" } } },
      { name: "Sage", type: "background", system: { source: { rules: "2024" } } },
      ...extra
    ]
  });
}
const S = (type, goal = "") => ({ type, goal, auto: type === "fighting" });

beforeEach(() => {
  for (const u of game.users.contents) { u.flags = {}; u.character = null; }
  env.setUser("p1");
});

test("the sheet is read: class, species, background, alignment, highest and lowest ability, backstory", () => {
  const s = ideas.summarize(sage({ backstory: "<p>Raised in a library.</p>" }));
  assert.deepEqual(s, { name: "Test Sage", cls: "Wizard", species: "Elf", background: "Sage", alignment: "Neutral Good", high: "int", low: "str", backstory: "Raised in a library." });
});

test("Talking: 3 to 5 big-picture ideas (learn, win trust, persuade, mislead, stay quiet and watch), each written for this character", () => {
  const list = ideas.ideaList("talking", ideas.summarize(sage()));
  assert.ok(list.length >= 3 && list.length <= 5);
  assert.deepEqual(new Set(list.map(i => i.key)), new Set(["learn", "trust", "persuade", "mislead", "watch"]));
  for (const i of list) assert.match(i.text, /^(You're|Your|As a)/, `"${i.text}" starts from the character`);
  assert.match(list.find(i => i.key === "mislead").text, /As a Neutral Good character, a lie may not come easily/);
});

test("Exploring: look around, study something, use or try something, help a friend; the Sage with high Intelligence studies first", () => {
  const list = ideas.ideaList("exploring", ideas.summarize(sage()));
  assert.deepEqual(list.map(i => i.key), ["study", "look", "use", "help"]);
  assert.equal(list[0].text, "You're a Sage with high Intelligence (curious). Your character might study something here before anyone touches it: a carving, a book, a strange mark.");
});

test("an idea that leans on the lowest ability comes last and says so kindly", () => {
  const list = ideas.ideaList("fighting", ideas.summarize(sage()));
  assert.equal(list.at(-1).key, "finish");
  assert.match(list.at(-1).text, /^Your Strength is low, so your character may feel indirect here/);
});

test("Fighting: the panel reminds it's a story, offers Flight Plan's bar, and adds character ideas on top", () => {
  flightPlanOn = true;
  try {
    const html = ideas.ideasHTML(S("fighting"), ideas.summarize(sage()));
    assert.match(html, /It&#x27;s a story, not a win/);
    assert.match(html, /data-npg="flight-plan"/);
    assert.equal((html.match(/<li /g) ?? []).length, 4);
  } finally { flightPlanOn = false; }
  assert.doesNotMatch(ideas.ideasHTML(S("fighting"), ideas.summarize(sage())), /data-npg="flight-plan"/, "no Flight Plan button without Flight Plan");
});

test("Show Flight Plan's bar: a hidden bar is shown with Flight Plan's own key action, and the player is told where it is", () => {
  let pressed = 0;
  game.keybindings.actions.set("flight-plan.toggleBar", { onDown: () => { pressed++; return true; } });
  ideas.showFlightPlan();
  assert.equal(pressed, 1);
  assert.match(env.notes.at(-1).msg ?? env.notes.at(-1).message ?? String(env.notes.at(-1)), /bottom of your screen/);
  game.keybindings.actions.delete("flight-plan.toggleBar");
});

test("a backstory is quoted (first sentence) for the player to think from", () => {
  const s = ideas.summarize(sage({ backstory: "<p>Raised among old books after a fire took my home. Later I left.</p>" }));
  assert.equal(ideas.backstoryLine(s), "From your backstory: \"Raised among old books after a fire took my home.\" What would that person do here?");
  const long = ideas.summarize(sage({ backstory: "x".repeat(300) }));
  assert.ok(ideas.backstoryLine(long).length < 220);
});

test("no backstory: ideas still work from class, background and abilities, and one line suggests adding one", () => {
  const s = ideas.summarize(sage());
  assert.equal(ideas.ideaList("talking", s).length, 5);
  const html = ideas.ideasHTML(S("talking", "get past the guard"), s);
  assert.match(html, /Add a backstory on your character sheet/);
  assert.match(html, /Your goal: get past the guard/);
});

test("a 2014 item on the sheet is never named and never shapes an idea", () => {
  const s = ideas.summarize(sage({ extra: [{ name: "Test Old Class", type: "class", system: { levels: 9, source: { rules: "2014" } } }] }));
  assert.equal(s.cls, "Wizard");
  assert.doesNotMatch(ideas.ideasHTML(S("exploring"), s), /Test Old Class/);
});

test("a sheet with nothing on it still gets ideas, with no empty openers", () => {
  const s = ideas.summarize(env.actor({ name: "Blank", owners: ["p1"] }));
  const list = ideas.ideaList("exploring", s);
  assert.equal(list.length, 4);
  assert.match(list[0].text, /^Your character might/);
});

test("the player's character: the assigned one, else the first character they own; none gives one plain line", () => {
  sage();
  const first = ideas.pickCharacter(game.user);
  assert.equal(first.type, "character");
  assert.ok(first.testUserPermission(game.user, "OWNER"), "a character the player owns");
  const other = env.actor({ name: "Assigned", owners: ["p1"] });
  game.user.character = other;
  assert.equal(ideas.pickCharacter(game.user), other);
  assert.equal(ideas.pickCharacter(game.users.get("p2")), null);
  assert.match(ideas.ideasHTML(S("talking"), null), /No character is linked to you yet/);
});

test("no scene picked yet: the panel points to the scene button", () => {
  assert.match(ideas.ideasHTML({ type: null, goal: "", auto: false }, ideas.summarize(sage())), /Pick what&#x27;s happening first/);
});

test("the dock has a What could I do? button that opens the panel for the player's own character and current scene", async () => {
  assert.match(dockHTML(), /data-npg="ideas"/);
  sage();
  await game.user.setFlag(MODULE, "scene", { type: "exploring", goal: "" });
  const app = await ideas.openIdeas();
  assert.equal(app.rendered, true);
  const html = await app._renderHTML();
  assert.match(html, /Scene: Exploring/);
  assert.match(html, /Test Sage/);
});

test("an open panel is redrawn when the sheet changes, and the self-test's chosen character is forgotten on close", async () => {
  let renders = 0;
  const fake = { rendered: true, render: () => { renders++; } };
  foundry.applications.instances = new Map([[ideas.IDEAS_ID, fake]]);
  await env.fire("updateActor", {}, {});
  assert.equal(renders, 1);
  foundry.applications.instances = new Map();
  assert.equal(ideas.refreshIdeas(), null);

  const App = ideas.ideasAppClass();
  const test = env.actor({ name: "Chosen", owners: [] });
  await ideas.openIdeas({ actor: test, scene: S("talking") });
  const app = new App();
  assert.match(await app._renderHTML(), /Chosen/);
  app._onClose();
  assert.doesNotMatch(await app._renderHTML(), /Chosen/);
});
