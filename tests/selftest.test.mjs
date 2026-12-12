// The live self-test's shape on the mock: its features and step names, and that it puts the GM's own answers and
// picks back afterwards. The steps themselves need a real page and real Foundry; they run in the GM's browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setup, MODULE } from "./helpers/env.mjs";

const env = setup({ me: "gm1" });
env.page();
await import("../scripts/main.mjs");
const { suite } = await import("../scripts/selftest.mjs");
await env.fire("init");
let drawing = env.drawChat();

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
    async actor(data) { return env.actor({ ...data, owners: [] }); },
    async items() { return []; },
    notRun(reason) { const err = new Error(`not run: ${reason}`); err.notRun = true; throw err; }
  };
}

test("the self-test covers every acceptance criterion of stories 1, 2 and 3 and puts the GM's own flags back", async () => {
  const gm = game.users.get("gm1");
  await gm.setFlag(MODULE, "profile", { dnd: "lots", foundry: "lots", likes: ["fighting"] });
  await gm.setFlag(MODULE, "scene", { type: "exploring", goal: "" });
  const t = fakeKit();
  await suite(t);
  for (const fn of t.restore.reverse()) await fn();
  assert.deepEqual([...new Set(t.steps.map(s => s.feature))], ["about-me", "scene", "ideas", "story-card", "build-on", "switch-off", "habits", "copy-ai", "my-ai"]);
  assert.equal(t.steps.filter(s => s.feature === "about-me").length, 6);
  assert.equal(t.steps.filter(s => s.feature === "scene").length, 4);
  assert.equal(t.steps.filter(s => s.feature === "ideas").length, 10);
  assert.equal(t.steps.filter(s => s.feature === "story-card").length, 4);
  assert.equal(t.steps.filter(s => s.feature === "build-on").length, 5);
  assert.equal(t.steps.filter(s => s.feature === "switch-off").length, 3);
  assert.equal(t.steps.filter(s => s.feature === "habits").length, 3);
  assert.equal(t.steps.filter(s => s.feature === "copy-ai").length, 2);
  assert.equal(t.steps.filter(s => s.feature === "my-ai").length, 3);
  assert.deepEqual(t.steps.filter(s => s.feature === "habits" && !/Table habits button/.test(s.name) && !s.pass).map(s => `${s.name}: ${s.error}`), [], "habit rules pass on the mock");
  assert.deepEqual(t.steps.filter(s => s.feature === "story-card" && !s.pass).map(s => `${s.name}: ${s.error}`), [], "story card steps pass on the mock");
  assert.equal(game.messages.contents.filter(m => m.flags?.[MODULE]?.storyCard).length, 0, "the test card is deleted");
  assert.ok(t.steps.find(s => /socializing/.test(s.name)).pass, "the pure hint rule passes on the mock");
  assert.deepEqual(gm.getFlag(MODULE, "profile"), { dnd: "lots", foundry: "lots", likes: ["fighting"] });
  assert.deepEqual(gm.getFlag(MODULE, "scene"), { type: "exploring", goal: "" });
  assert.equal(gm.getFlag(MODULE, "pointerShown"), undefined);
});

test("a combat already running in the world: the scene part still runs, on its own test combat, and leaves the world's combat alone", async () => {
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
  assert.equal(sceneSteps.length, 4, "all four scene steps ran");
  assert.ok(!sceneSteps.some(x => /not run/.test(x.error ?? "")), "none reported as not run");
  assert.ok(combat.started || combat.round > 0, "the world's combat is still running");
  const { currentScene } = await import("../scripts/scene.mjs");
  assert.equal(currentScene(game.user).type, "fighting", "after the run, real combats count again");
  await combat.delete();
});

test("the About me steps use the newest About me window, not one still closing after Save", async () => {
  const { aboutWindow } = await import("../scripts/selftest.mjs");
  const closing = { id: "old" }, fresh = { id: "new" };
  const qsa = document.querySelectorAll;
  document.querySelectorAll = sel => (sel === ".npg-about-me" ? [closing, fresh] : []);
  try {
    assert.equal(await aboutWindow(fakeKit()), fresh);
  } finally { document.querySelectorAll = qsa; }
});

test("the ideas part passes end to end on the mock: panel per scene, the test character's sheet, backstory and 2014 item", async () => {
  const { ideasAppClass, IDEAS_ID, openIdeas } = await import("../scripts/ideas.mjs");
  const App = ideasAppClass();
  let html = "";
  const plain = s => s.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, "\"");
  const items = () => [...html.matchAll(/<li data-(idea|step)="(\w+)">(.*?)<\/li>/gs)].map(m => ({ dataset: { [m[1]]: m[2] }, textContent: plain(m[3]), kind: m[1] }));
  const panel = {
    get textContent() { return plain(html); },
    querySelectorAll: sel => (sel.includes("li") ? items().filter(i => i.kind === (sel.includes("npg-how") || sel.includes("data-step") ? "step" : "idea"))
        .filter(i => !/data-step="(\w+)"/.test(sel) || i.dataset.step === /data-step="(\w+)"/.exec(sel)[1])
      : sel === ".npg-build-on" ? [...html.matchAll(/class="npg-build-on"/g)] : []),
    querySelector: sel => (sel.includes("li") ? panel.querySelectorAll(sel)[0] : sel.includes("flight-plan") ? (/data-npg="flight-plan"/.test(html) ? {} : null)
      : sel.includes("copy-ai") ? (/data-npg="copy-ai"/.test(html) ? {} : null)
      : sel === ".npg-ai-error" ? (/class="npg-ai-error"/.test(html) ? {} : null)
      : sel === ".npg-ai-note" ? { textContent: plain(/class="npg-ai-note">(.*?)<\/p>/.exec(html)?.[1] ?? "") } : null)
  };
  // KIT-GAP: the kit's ApplicationV2 draws nothing; here a render keeps the panel's HTML and registers the window.
  const render = App.prototype.render;
  foundry.applications.instances = new Map();
  App.prototype.render = async function (o) { html = await this._renderHTML(); foundry.applications.instances.set(IDEAS_ID, this); return render.call(this, o); };
  const getById = document.getElementById;
  document.getElementById = id => (id === IDEAS_ID ? (html ? panel : null) : getById(id));
  const t = fakeKit();
  const { pickIdea, onPanelClick } = await import("../scripts/ideas.mjs");
  t.press = async sel => {
    const idea = /data-npg-idea="(\w+)"/.exec(sel)?.[1];
    if (idea) return pickIdea(idea);
    if (/data-npg="back"/.test(sel)) return pickIdea(null);
    if (/data-npg="ideas"/.test(sel)) return openIdeas();
    if (/data-npg="ask-ai"/.test(sel)) return onPanelClick({ closest: c => (c === "[data-npg]" ? { dataset: { npg: "ask-ai" } } : null) });
    if (/data-npg="copy-ai"/.test(sel)) return onPanelClick({ closest: c => (c === "[data-npg]" ? { dataset: { npg: "copy-ai" } } : null) });
    throw new Error(`no page to press ${sel}`);
  };
  // dnd5e's rolls, as the messages they post (type "skill" for a skill check, as dnd5e 6 does for its roll types).
  t.actor = async data => Object.assign(env.actor(data), {
    async rollAbilityCheck() { return ChatMessage.create({ type: "check", speaker: { actor: this.id } }); },
    async rollSkill() { return ChatMessage.create({ type: "skill", speaker: { actor: this.id } }); }
  });
  try {
    await suite(t);
    for (const fn of t.restore.reverse()) await fn();
  } finally {
    App.prototype.render = render;
    document.getElementById = getById;
  }
  const ideas = t.steps.filter(s => s.feature === "ideas");
  assert.deepEqual(t.steps.filter(s => s.feature === "build-on" && !s.pass).map(s => `${s.name}: ${s.error}`), [], "build-on passes with a panel and dnd5e's rolls");
  assert.deepEqual(t.steps.filter(s => s.feature === "switch-off" && !/About me has the switch|Turn off button/.test(s.name) && !s.pass).map(s => s.error), [], "the open panel follows raised answers");
  assert.deepEqual(t.steps.filter(s => s.feature === "copy-ai" && !s.pass).map(s => `${s.name}: ${s.error}`), [], "Copy for my AI passes with a panel");
  assert.deepEqual(t.steps.filter(s => s.feature === "my-ai" && !s.pass).map(s => `${s.name}: ${s.error}`), [], "Use my own AI passes with a fake provider");
  assert.equal(ideas.length, 10);
  assert.deepEqual(ideas.filter(s => !s.pass).map(s => `${s.name}: ${s.error}`), []);
});

const storyStep = t => t.steps.find(s => s.feature === "story-card" && /real chat card/.test(s.name));

test("the story card step finds the card when the page has more than one chat log and the first one is not where it was drawn", async () => {
  // Foundry v14 can have a second chat log on the page (the pop-up beside the sidebar). 0.5.0 looked only inside the
  // first ".chat-log" and timed out in a live run. Here the first log is empty and Foundry draws the card elsewhere.
  const page = globalThis.document;
  const emptyLog = { querySelector: () => null };
  globalThis.document = { ...page, querySelector: sel => (/chat-log/.test(sel) ? emptyLog : null) };
  try {
    const t = fakeKit();
    await suite(t);
    for (const fn of t.restore.reverse()) await fn();
    assert.equal(storyStep(t)?.pass, true, storyStep(t)?.error);
  } finally {
    globalThis.document = page;
  }
});

test("the story card step fails when Foundry never draws the card, so a pass means the card was really shown", async () => {
  Hooks.off("createChatMessage", drawing);
  try {
    const t = fakeKit();
    await suite(t);
    for (const fn of t.restore.reverse()) await fn();
    assert.equal(storyStep(t)?.pass, false);
    assert.match(storyStep(t).error, /the card drawn in the chat/);
    assert.equal(game.messages.contents.filter(m => m.flags?.[MODULE]?.storyCard).length, 0, "the test card is still deleted");
  } finally {
    drawing = env.drawChat();
  }
});

test("the build-on part runs on the mock: the rules, the 3-in-a-row stop and the real Yes, and card pass; the GM gets no idea", async () => {
  const t = fakeKit();
  await suite(t);
  for (const fn of t.restore.reverse()) await fn();
  const steps = t.steps.filter(s => s.feature === "build-on");
  const failed = steps.filter(s => !s.pass).map(s => s.name);
  for (const name of failed) assert.match(name, /real dnd5e messages|in the panel/, `only the live-only steps may fail on the mock: ${name}`);
  assert.equal(game.messages.contents.filter(m => m.flags?.[MODULE]?.yesAndCard).length, 0, "the test card is deleted");
  assert.equal((await import("../scripts/build-on.mjs")).getBuildOn(), null, "nothing left to build on");
});

test("the switch-off part on the mock: the Turn off step needs the page, the rest of it runs and the GM's switch is put back", async () => {
  const gm = game.users.get("gm1");
  const t = fakeKit();
  t.press = async sel => {
    if (/data-npg="off"/.test(sel)) return (await import("../scripts/dock.mjs")).turnOff(game.user);
    throw new Error(`no page to press ${sel}`);
  };
  await suite(t);
  for (const fn of t.restore.reverse()) await fn();
  const off = t.steps.find(s => s.feature === "switch-off" && /Turn off button/.test(s.name));
  assert.equal(off.pass, true, off.error);
  assert.equal(gm.getFlag(MODULE, "guideOff"), undefined, "the GM's own switch is put back");
});
