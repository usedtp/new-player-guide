// Pure rules for a player's answers (story 1). No Foundry objects.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers/env.mjs";

setup();
const { answersFromForm, hintStyle, normalizeProfile, readForm, shouldAsk } = await import("../scripts/profile.mjs");
const { PLAY_KINDS } = await import("../scripts/rules-data.mjs");

test("the 8 kinds of play are the DMG 2024 Know Your Players list", () => {
  assert.deepEqual(PLAY_KINDS, ["acting", "exploring", "fighting", "instigating", "optimizing", "problem-solving", "socializing", "storytelling"]);
});

test("answers need both experience levels", () => {
  assert.equal(normalizeProfile({ dnd: "new" }), null);
  assert.equal(normalizeProfile({ foundry: "lots" }), null);
  assert.equal(normalizeProfile({ dnd: "expert", foundry: "new" }), null);
  assert.equal(normalizeProfile(null), null);
  assert.deepEqual(normalizeProfile({ dnd: "new", foundry: "lots" }), { dnd: "new", foundry: "lots", likes: [] });
});

test("at most 2 kinds of play are kept, without repeats or unknown kinds", () => {
  const p = normalizeProfile({ dnd: "some", foundry: "some", likes: ["acting", "acting", "dancing", "exploring", "fighting"] });
  assert.deepEqual(p.likes, ["acting", "exploring"]);
});

test("a filled-in form becomes answers", () => {
  const form = { dnd: "lots", foundry: "new", "like-socializing": true, "like-storytelling": true, "like-acting": false };
  assert.deepEqual(answersFromForm(form), { dnd: "lots", foundry: "new", likes: ["socializing", "storytelling"] });
  assert.equal(answersFromForm({ "like-acting": true }), null);
});

test("readForm takes the checked radio, every checkbox and other fields", () => {
  const form = { elements: [
    { name: "dnd", type: "radio", value: "new", checked: false },
    { name: "dnd", type: "radio", value: "some", checked: true },
    { name: "like-acting", type: "checkbox", checked: true },
    { name: "like-fighting", type: "checkbox", checked: false },
    { name: "goal", type: "text", value: "hello" },
    { type: "button" }
  ] };
  assert.deepEqual(readForm(form), { dnd: "some", "like-acting": true, "like-fighting": false, goal: "hello" });
  assert.deepEqual(readForm(null), {});
});

test("DMG Know Your Players, Socializing: a player who picked it gets light hints that never push them to act", () => {
  const s = hintStyle({ dnd: "new", foundry: "new", likes: ["socializing"] });
  assert.equal(s.light, true);
  assert.equal(s.pushToAct, false);
  const o = hintStyle({ dnd: "new", foundry: "new", likes: ["fighting"] });
  assert.equal(o.light, false);
  assert.equal(o.pushToAct, true);
});

test("experience shapes the hints: new to Foundry points out buttons, lots hides clicks, lots of D&D shortens rules", () => {
  assert.equal(hintStyle({ dnd: "new", foundry: "new" }).pointOutButtons, true);
  assert.equal(hintStyle({ dnd: "new", foundry: "some" }).pointOutButtons, false);
  assert.equal(hintStyle({ dnd: "new", foundry: "lots" }).showClicks, false);
  assert.equal(hintStyle({ dnd: "lots", foundry: "new" }).shortRules, true);
  assert.equal(hintStyle(null).pointOutButtons, true, "no answers yet: treat as new");
});

test("a player with no answers is asked; a player with answers and a GM are not", () => {
  assert.equal(shouldAsk(game.users.get("p1")), true);
  assert.equal(shouldAsk(game.users.get("gm1")), false);
  game.users.get("p2").flags = { "new-player-guide": { profile: { dnd: "new", foundry: "new", likes: [] } } };
  assert.equal(shouldAsk(game.users.get("p2")), false);
  assert.equal(shouldAsk(null), false);
});
