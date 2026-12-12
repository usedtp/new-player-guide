/*
 * Live self-test, run by usedtp Logger in the GM's browser once per module version. Nothing to do by hand.
 * "about-me" (story 1) drives the real About me window as the GM's own user: the GM's saved answers are kept and
 * put back afterwards, and no other user's data is touched. Players are never asked anything during the run.
 * "scene" (story 2) drives the real scene button and choice window, then starts a combat on a hidden test scene with
 * a test character the GM owns, and checks the button switches to Fighting and back. Its picks are put back too.
 * "ideas" (story 3) opens the real ideas panel from the dock and shows it for a test character (a 2024 Sage Elf
 * Wizard, high Intelligence, low Strength) in each scene, then edits that test character's backstory. Its story 4
 * steps pick an idea and check the how-to steps for three sets of About me answers (passed in, not saved).
 * "story-card" (story 5) checks who gets the "It's a story, not a win" card and when, then posts the real card to
 * the GM alone, checks it in the chat log and deletes it. The GM's own session and note are not touched.
 * "build-on" (story 9) makes real dnd5e messages for a test character (an in-character line, an ability check, a
 * skill check and a 2024 spell, whispered to the GM and deleted after) and checks each counts as an act, then shows a
 * Build on it idea in the real panel, the 3-in-a-row stop and the Yes, and / No, but card.
 * "switch-off" (story 7) turns the guide off with the dock's real Turn off button and back on in the real About me
 * window, and raises the GM's own answers with the ideas panel open. The GM's own answers and switch are put back.
 * "habits" (story 10) opens the real Good table habits page from the dock and checks the tip rules and settings.
 */
import { MODULE_ID } from "./id.mjs";
import { ABOUT_ME_CLASS, askAboutMe } from "./about-me.mjs";
import { answerRows, answersHTML } from "./answers.mjs";
import { PROFILE_FLAG, getProfile, hintStyle, shouldAsk } from "./profile.mjs";
import { DOCK_ID, removeDock, renderDock } from "./dock.mjs";
import { PLAY_KINDS, SCENES } from "./rules-data.mjs";
import { IDEAS_ID, openIdeas, pickIdea } from "./ideas.mjs";
import { AI_SETTINGS } from "./my-ai.mjs";
import { OFF_FLAG, guideOn, setGuide } from "./switch.mjs";
import { HABITS_CLASS, NUDGES, attackOnFriend, droppedToZero, habitIn, idleRun, nearestFeet, searchRun, tipAllowed } from "./habits.mjs";
import { HABITS, SPOTLIGHT_RUN } from "./rules-data.mjs";
import { actionKind, actorInCombat, buildOnIdea, nextStreak, receiveAction, setBuildOn, showYesAndCard, yesAndDue } from "./build-on.mjs";
import { STORY_FLAG, cardDue, showStoryCard, storyCardDue, storyCardHTML } from "./story-card.mjs";
import { PICK_CLASS, POINTER_FLAG, SCENE_FLAG, countOnlyCombats, currentScene, getPick, handOffText } from "./scene.mjs";

const WINDOW = `.${ABOUT_ME_CLASS}`;
const field = (root, name, value) => root.querySelector(`input[name="${name}"]${value ? `[value="${value}"]` : ""}`);
const tick = (input, on = true) => {
  input.checked = on;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

/**
 * The About me window once it is on the page: the newest one. A saved window stays on the page for a moment while it
 * closes, so a window reopened at once is not the first match.
 */
export async function aboutWindow(t) {
  return t.until(() => [...globalThis.document.querySelectorAll(WINDOW)].filter(el => el.isConnected !== false).at(-1), "the About me window");
}

export async function suite(t) {
  const user = game.user;
  const flags = [PROFILE_FLAG, SCENE_FLAG, POINTER_FLAG, OFF_FLAG];
  const before = Object.fromEntries(flags.map(f => [f, user.getFlag(MODULE_ID, f)]));
  t.restore.push(async () => {
    removeDock();
    await foundry.applications.instances?.get?.(IDEAS_ID)?.close?.();
    for (const el of globalThis.document.querySelectorAll(`${WINDOW}, .${PICK_CLASS}`)) el.querySelector('[data-action="close"]')?.click();
    for (const f of flags) {
      if (before[f] === undefined) await user.unsetFlag(MODULE_ID, f);
      else await user.setFlag(MODULE_ID, f, before[f]);
    }
  });
  for (const f of flags) await user.unsetFlag(MODULE_ID, f);

  await t.feature("about-me", async () => {
    let pending = null;

    await t.step("a player who never answered is asked on joining, a GM is not, and the window has all three questions", async () => {
      const player = { isGM: false, getFlag: () => undefined };
      t.ok(shouldAsk(player), "a player with no answers should be asked");
      t.ok(!shouldAsk(user), "a GM must never be asked");
      pending = askAboutMe(user);
      const root = await aboutWindow(t);
      t.equal(root.querySelectorAll('input[name="dnd"]').length, 3, "D&D experience choices (new, some, lots)");
      t.equal(root.querySelectorAll('input[name="foundry"]').length, 3, "Foundry experience choices (new, some, lots)");
      t.equal(root.querySelectorAll('input[name^="like-"]').length, PLAY_KINDS.length, "kinds of play (the DMG's 8)");
      t.equal(root.querySelectorAll("input:checked").length, 0, "nothing ticked for a player who never answered");
    });

    await t.step("a third kind of play is unticked, so at most 2 stay picked", async () => {
      const root = await aboutWindow(t);
      for (const kind of ["acting", "exploring", "fighting"]) tick(field(root, `like-${kind}`));
      t.ok(!field(root, "like-fighting").checked, "the third box ticked should be unticked again");
      t.equal(root.querySelectorAll('input[name^="like-"]:checked').length, 2, "kinds of play still ticked");
    });

    await t.step("Save stores the answers on the player's own user", async () => {
      const root = await aboutWindow(t);
      tick(field(root, "dnd", "new"));
      tick(field(root, "foundry", "some"));
      await t.press(`${WINDOW} button[data-action="save"]`, { label: "Save" });
      const saved = await pending;
      const stored = getProfile(user);
      t.equal(JSON.stringify(saved), JSON.stringify(stored), "the window's answer and the stored answers");
      t.equal(JSON.stringify(stored), JSON.stringify({ dnd: "new", foundry: "some", likes: ["acting", "exploring"] }), "stored answers");
      await t.until(() => !globalThis.document.querySelector(WINDOW), "the saved window closed");
    });

    await t.step("the About me button reopens the window with the answers ticked, and a change is saved", async () => {
      const dock = renderDock({ preview: true });
      t.ok(dock && globalThis.document.getElementById(DOCK_ID), "the guide's buttons are on the page");
      await t.press(`#${DOCK_ID} [data-npg="about"]`, { label: "About me" });
      const root = await aboutWindow(t);
      t.ok(field(root, "dnd", "new").checked, "D&D answer ticked from last time");
      t.ok(field(root, "foundry", "some").checked, "Foundry answer ticked from last time");
      t.ok(field(root, "like-acting").checked && field(root, "like-exploring").checked, "kinds of play ticked from last time");
      tick(field(root, "foundry", "lots"));
      await t.press(`${WINDOW} button[data-action="save"]`, { label: "Save" });
      await t.until(() => getProfile(user)?.foundry === "lots", () => `Foundry answer changed to lots (now ${getProfile(user)?.foundry})`);
      removeDock();
    });

    await t.step("a player who picked socializing gets light hints that never push them to act", async () => {
      const social = hintStyle({ dnd: "new", foundry: "new", likes: ["socializing"] });
      const other = hintStyle({ dnd: "new", foundry: "new", likes: ["exploring"] });
      t.ok(social.light && !social.pushToAct, `socializing: light ${social.light}, push ${social.pushToAct}`);
      t.ok(!other.light && other.pushToAct, `exploring: light ${other.light}, push ${other.pushToAct}`);
    });

    await t.step("the GM opens the module's settings and sees each player's answers", async () => {
      const menu = game.settings.menus.get(`${MODULE_ID}.playerAnswers`);
      t.ok(menu?.restricted === true, "the answers menu is for GMs only");
      const app = new menu.type();
      await app.render({ force: true });
      try {
        const rows = answerRows();
        const shown = app.element?.querySelectorAll("tbody tr").length ?? 0;
        t.equal(shown, rows.length, "one row per player in the window");
        const html = answersHTML([{ id: "x", name: "Test Player", answered: true, dnd: "some", foundry: "new", likes: ["socializing"] }]);
        t.ok(html.includes(game.i18n.localize("NPG.kind.socializing.name")), "an answered row names the kinds of play");
      } finally {
        await app.close();
      }
    });
  });

  await t.feature("scene", () => sceneFeature(t, user));
  await t.feature("ideas", () => ideasFeature(t));
  await t.feature("story-card", () => storyCardFeature(t, user));
  await t.feature("build-on", () => buildOnFeature(t, user));
  await t.feature("switch-off", () => switchFeature(t, user));
  await t.feature("habits", () => habitsFeature(t));
  await t.feature("copy-ai", () => copyFeature(t, user));
  await t.feature("my-ai", () => myAIFeature(t, user));
}

/** Story 3: the ideas panel, written from a test character's sheet, for each scene. */
async function ideasFeature(t) {
  const panel = () => globalThis.document.getElementById(IDEAS_ID);
  const keys = () => [...(panel()?.querySelectorAll(".npg-idea-list li") ?? [])].map(li => li.dataset.idea);
  const text = () => panel()?.textContent ?? "";
  const scene = (type, goal = "") => ({ type, goal, auto: type === "fighting" });
  let actor = null;
  const show = async (type, goal) => {
    await openIdeas({ actor, scene: scene(type, goal) });
    return t.until(() => keys().length > 0 && text().includes(game.i18n.localize(`NPG.scene.${type}.name`)), `the panel shows ${type}`);
  };

  await t.step("the dock's What could I do? button opens the ideas panel", async () => {
    renderDock({ preview: true });
    await t.press(`#${DOCK_ID} [data-npg="ideas"]`, { label: "What could I do?" });
    await t.until(() => panel(), "the ideas panel");
    actor = await t.actor({
      name: "Test Sage", type: "character",
      system: {
        abilities: { str: { value: 8 }, dex: { value: 14 }, con: { value: 12 }, int: { value: 16 }, wis: { value: 13 }, cha: { value: 10 } },
        details: { alignment: "Neutral Good" }
      },
      items: [
        { name: "Wizard", type: "class", system: { levels: 3, source: { rules: "2024" } } },
        { name: "Elf", type: "race", system: { source: { rules: "2024" } } },
        { name: "Sage", type: "background", system: { source: { rules: "2024" } } },
        { name: "Test Old Class", type: "class", system: { levels: 1, source: { rules: "2014" } } }
      ]
    });
  });

  await t.step("Exploring: look around, study, use or try, help; the Sage with high Intelligence studies first", async () => {
    await show("exploring");
    t.equal(keys().join(","), "study,look,use,help", "ideas in order");
    const first = panel().querySelector(".npg-idea-list li").textContent;
    t.ok(first.includes("Sage") && first.includes("Intelligence"), `the first idea reads the sheet: "${first}"`);
  });

  await t.step("Talking: 3 to 5 ideas (learn, win trust, persuade, mislead, watch) and the player's goal", async () => {
    await show("talking", "get past the guard");
    t.equal([...keys()].sort().join(","), "learn,mislead,persuade,trust,watch", "the five talking ideas");
    t.ok(text().includes("get past the guard"), "the goal is shown");
    t.ok(text().includes("a lie may not come easily"), "the Neutral Good alignment shapes the mislead idea");
  });

  await t.step("Fighting: the story reminder, Flight Plan's bar and character ideas on top", async () => {
    await show("fighting");
    t.ok(text().includes("It's a story, not a win"), "story reminder");
    if (game.modules.get("flight-plan")?.active) t.ok(panel().querySelector('[data-npg="flight-plan"]'), "Show Flight Plan's bar button");
    t.equal(keys().length, 4, "four character ideas");
  });

  await t.step("no backstory: one line suggests adding one; once added, the panel quotes it", async () => {
    t.ok(text().includes("Add a backstory"), "the add-a-backstory line");
    await actor.update({ "system.details.biography.value": "<p>Raised among old books after a fire. Later left.</p>" });
    await t.until(() => text().includes("Raised among old books after a fire."), () => `the backstory quoted (now "${panel()?.querySelector(".npg-backstory")?.textContent}")`);
  });

  await t.step("a 2014 item on the sheet is never named", async () => {
    await show("exploring");
    t.ok(!text().includes("Test Old Class"), "the 2014 test class is not in the panel");
    t.ok(text().includes("Wizard"), "the 2024 class is");
  });

  // Story 4: how do I do it? The player's About me answers are passed in, so the GM's own stay untouched.
  const steps = () => [...(panel()?.querySelectorAll(".npg-how li") ?? [])];
  const how = async profile => {
    await openIdeas({ actor, scene: scene("exploring"), profile });
    await t.until(() => keys().includes("study"), "the ideas list");
    await t.press(`#${IDEAS_ID} [data-npg-idea="study"]`, { label: "the study idea" });
    return t.until(() => steps().length > 0 && steps(), "the how-to steps");
  };
  const kinds = () => steps().map(li => li.dataset.step).join(",");

  await t.step("picking an idea narrows to the 2024 action, the usual check, where to click, then Tell the GM", async () => {
    await how({ dnd: "new", foundry: "new", likes: [] });
    t.equal(kinds(), "rule,check,click,tell", "steps in order");
    t.ok(steps()[0].textContent.includes("Study action"), `the 2024 action: "${steps()[0].textContent}"`);
    t.ok(steps()[1].textContent.includes("Intelligence (Investigation)"), `the usual check: "${steps()[1].textContent}"`);
    t.ok(steps()[2].textContent.includes("Investigation"), "where to click names the skill on the sheet");
    t.equal(steps().at(-1).textContent.trim(), game.i18n.localize("NPG.how.tell"), "it ends with Tell the GM");
  });

  await t.step("Foundry experience lots: the where-to-click step is hidden", async () => {
    await how({ dnd: "new", foundry: "lots", likes: [] });
    t.equal(kinds(), "rule,check,tell", "no where-to-click step");
  });

  await t.step("D&D experience lots: the rules step is one line", async () => {
    await how({ dnd: "lots", foundry: "lots", likes: [] });
    t.equal(kinds(), "rule,tell", "one rules line, then Tell the GM");
    t.equal(steps()[0].textContent.trim(), "Study: Intelligence (Investigation).", "the one line");
  });

  await t.step("the guide never rolls for the player, and Back returns to the ideas", async () => {
    const before = game.messages?.size ?? 0;
    await how({ dnd: "new", foundry: "new", likes: [] });
    t.equal(game.messages?.size ?? 0, before, "no chat message (no roll) from picking an idea");
    await t.press(`#${IDEAS_ID} [data-npg="back"]`, { label: "Back to ideas" });
    await t.until(() => keys().length === 4 && steps().length === 0, "the ideas list again");
  });
  removeDock();
}

/** Story 2: the scene button, the choices, combat switching to Fighting and back, and the first-time pointer. */
async function sceneFeature(t, user) {
  const dockEl = () => globalThis.document.getElementById(DOCK_ID);
  const sceneButton = () => dockEl()?.querySelector('[data-npg="scene"]');
  // The GM owns every token, so a combat already running in the world would make the GM "in combat" from the start.
  // These steps count only the test's own combat; the world's combats are left alone.
  const mine = new Set();
  countOnlyCombats(mine);
  t.restore.push(() => countOnlyCombats(null));

  await t.step("a player new to Foundry sees a large scene button with an arrow and one sentence, the first time only", async () => {
    await user.setFlag(MODULE_ID, PROFILE_FLAG, { dnd: "new", foundry: "new", likes: [] });
    await user.unsetFlag(MODULE_ID, POINTER_FLAG);
    renderDock({ preview: true });
    t.ok(sceneButton(), "the scene button is on the page");
    t.ok(sceneButton().getBoundingClientRect().width >= 150, `the scene button is large (width ${sceneButton().getBoundingClientRect().width}px)`);
    t.ok(dockEl().querySelector(".npg-pointer"), "the arrow and sentence show the first time");
    await t.until(() => user.getFlag(MODULE_ID, POINTER_FLAG) === true, "the arrow noted as shown");
    renderDock({ preview: true });
    t.ok(!dockEl().querySelector(".npg-pointer"), "no arrow the second time");
  });

  await t.step("the scene button opens three big choices: Talking, Exploring and Fighting", async () => {
    await t.press(`#${DOCK_ID} [data-npg="scene"]`, { label: "scene button" });
    const root = await t.until(() => globalThis.document.querySelector(`.${PICK_CLASS}`), "the scene choices window");
    const actions = SCENES.map(a => root.querySelector(`button[data-action="${a}"]`));
    t.ok(actions.every(Boolean), `choices found: ${SCENES.filter((a, i) => actions[i]).join(", ")}`);
  });

  await t.step("picking Talking keeps the optional one-line goal and the button shows it", async () => {
    const root = globalThis.document.querySelector(`.${PICK_CLASS}`);
    const goal = root.querySelector('input[name="goal"]');
    t.ok(goal, "the goal box is in the window");
    goal.value = "get past the guard";
    await t.press(`.${PICK_CLASS} button[data-action="talking"]`, { label: "Talking" });
    await t.until(() => getPick(user)?.type === "talking", () => `pick saved (now ${JSON.stringify(getPick(user))})`);
    t.equal(getPick(user).goal, "get past the guard", "goal saved");
    await t.until(() => sceneButton()?.textContent.includes("get past the guard"), () => `button shows the goal (now "${sceneButton()?.textContent.trim()}")`);
  });

  await t.step("a combat with the player's token switches to Fighting and hands over to Flight Plan; ending it goes back", async () => {
    await t.scene();
    const actor = await t.actor({ name: "Test Fighter", type: "character", prototypeToken: { actorLink: true } });
    const token = await t.token(actor, { x: 200, y: 200 });
    const combat = await t.combat([token]);
    mine.add(combat.id);
    await t.until(() => currentScene(user).type === "fighting", () => `scene is Fighting (now ${JSON.stringify(currentScene(user))})`);
    await t.until(() => sceneButton()?.textContent.includes(handOffText({ short: true })), () => `button hands over (now "${sceneButton()?.textContent.trim()}")`);
    if (game.modules.get("flight-plan")?.active) t.ok(handOffText().includes("Flight Plan"), "the hand-off names Flight Plan's bar");
    await combat.delete();
    await t.until(() => currentScene(user).type === "talking", () => `back to Talking (now ${JSON.stringify(currentScene(user))})`);
    await t.until(() => sceneButton()?.textContent.includes("get past the guard"), "the button shows the goal again");
  });
  removeDock();
}

/** Story 5: "It's a story, not a win". */
async function storyCardFeature(t, user) {
  await t.step("first session with the module: every player gets the card once, whatever their D&D experience", async () => {
    for (const dnd of ["new", "some", "lots", null]) t.ok(cardDue({ seen: false, dnd }), `first session, D&D experience ${dnd ?? "not answered"}`);
  });

  await t.step("later sessions: at most once per session, and only for players new to D&D; a GM never", async () => {
    t.ok(cardDue({ seen: true, dnd: "new" }), "new to D&D: again this session");
    for (const dnd of ["some", "lots", null]) t.ok(!cardDue({ seen: true, dnd }), `not again for D&D experience ${dnd ?? "not answered"}`);
    t.ok(!cardDue({ seen: false, dnd: "new", shown: true }), "not twice in one session");
    t.ok(!cardDue({ gm: true, seen: false, dnd: "new" }), "a GM never gets it");
    t.ok(!storyCardDue(user), "this GM is not due the card");
  });

  await t.step("the card explains the play loop in order and says failing a roll can make a better story", async () => {
    const html = storyCardHTML();
    const lines = [...html.matchAll(/<li>(.*?)<\/li>/g)].map(m => m[1]);
    const text = html.replace(/<[^>]+>/g, " ");
    t.equal(lines.length, 3, "three steps");
    t.ok(/DM describes/.test(lines[0]) && /You say what your character does/.test(lines[1]) && /DM tells you what happens/.test(lines[2]), `steps in order: ${lines.join(" | ")}`);
    t.ok(/[Ff]ailing a roll can make a better story/.test(text), "the line about failing");
    t.ok(text.trim().split(/\s+/).length <= 70, "short: 70 words at most");
  });

  await t.step("the real chat card goes to that one player only and shows in their chat", async () => {
    const seen = user.getFlag(MODULE_ID, STORY_FLAG);
    // Foundry draws a new message wherever this user's chat shows it (the sidebar log, or the pop-up beside it when
    // the chat tab is not open) and fires renderChatMessageHTML each time. The page can hold more than one chat log,
    // so the step listens for that draw instead of looking inside one log.
    const drawn = [];
    const hook = Hooks.on("renderChatMessageHTML", (message, html) => {
      if (message?.flags?.[MODULE_ID]?.storyCard) drawn.push({ id: message.id, html });
    });
    let msg;
    try {
      msg = await showStoryCard(user, { force: true });
      t.restore.push(() => msg && game.messages.get(msg.id)?.delete());
      t.ok(msg, "card posted");
      t.equal(JSON.stringify([...(msg.whisper ?? [])]), JSON.stringify([user.id]), "whispered to that player alone");
      t.equal(user.getFlag(MODULE_ID, STORY_FLAG), seen, "the GM's own note is unchanged");
      const onPage = () => globalThis.document.querySelector?.(`[data-message-id="${msg.id}"] .npg-story-card`);
      await t.until(() => drawn.some(d => d.id === msg.id && d.html?.querySelector?.(".npg-story-card")) || onPage(),
        () => `the card drawn in the chat (draws seen: ${drawn.length})`);
    } finally {
      Hooks.off("renderChatMessageHTML", hook);
    }
    await msg.delete();
  });
}

/** Story 9: "Yes, and". */
async function buildOnFeature(t, user) {
  let actor = null;
  t.restore.push(() => setBuildOn(null));

  await t.step("real dnd5e messages count as acts: an in-character line, an ability check, a skill check and a spell", async () => {
    actor = await t.actor({ name: "Test Scout", type: "character", prototypeToken: { actorLink: true } });
    const made = [];
    const hook = Hooks.on("createChatMessage", m => { if (m.speaker?.actor === actor.id) made.push(m); });
    const self = { rollMode: CONST.DICE_ROLL_MODES?.SELF ?? "selfroll" };
    const seen = () => made.map(m => `${m.type ?? "?"}:${actionKind(m) ?? "none"}`).join(", ");
    try {
      await ChatMessage.create({
        content: "We should find the old library.", style: CONST.CHAT_MESSAGE_STYLES?.IC ?? 2,
        speaker: ChatMessage.getSpeaker({ actor }), whisper: [user.id]
      });
      await actor.rollAbilityCheck({ ability: "int" }, { configure: false }, self);
      await actor.rollSkill({ skill: "prc" }, { configure: false }, self);
      const spells = game.packs.get("dnd5e.spells24") ? await t.items(actor, "dnd5e.spells24", ["Light"]) : [];
      if (spells[0]) await spells[0].system.activities?.contents?.[0]?.use?.({ consume: false }, { configure: false }, self);
      await t.until(() => made.length >= (spells[0] ? 4 : 3), () => `the messages (seen: ${seen()})`);
      const kinds = made.map(m => actionKind(m));
      t.ok(kinds.includes("chat"), `an in-character line (seen: ${seen()})`);
      t.ok(kinds.filter(k => k === "check").length >= 2, `an ability check and a skill check (seen: ${seen()})`);
      if (spells[0]) t.ok(kinds.includes("spell"), `the Light spell (seen: ${seen()})`);
    } finally {
      Hooks.off("createChatMessage", hook);
      for (const m of made) await game.messages.get(m.id)?.delete();
    }
  });

  await t.step("every Build on it idea accepts the act: Yes, and, never a no, a correction or an undo", async () => {
    for (const kind of ["chat", "check", "item", "spell"]) {
      const { text } = buildOnIdea({ kind, name: "Test Scout" });
      t.ok(/Yes, and:/.test(text), `${kind}: says Yes, and`);
      t.ok(!/\b(no|not|don't|instead|stop|wrong|undo|cancel|correct|question|but|why)\b/i.test(text), `${kind}: accepts it (${text})`);
    }
  });

  await t.step("another player's act out of combat shows one Build on it idea in the panel; an act in combat does not", async () => {
    const panel = () => globalThis.document.getElementById(IDEAS_ID);
    setBuildOn({ from: "test-player", kind: "check", name: "Test Scout", actorId: actor?.id, other: true });
    await openIdeas({ actor, scene: { type: "exploring", goal: "" } });
    await t.until(() => panel()?.querySelectorAll(".npg-build-on").length === 1, "one Build on it idea in the panel");
    t.ok(panel().textContent.includes("Help action"), "a check gets the Help action");
    setBuildOn(null);
    await foundry.applications.instances?.get?.(IDEAS_ID)?.close?.();
    t.ok(actorInCombat("a1", [{ started: true, combatants: [{ actorId: "a1" }] }]), "a character in a started combat");
    t.ok(!actorInCombat("a1", [{ started: false, round: 0, combatants: [{ actorId: "a1" }] }]), "a combat not started yet does not count");
  });

  await t.step("3 Build on it ideas in a row from the same player, then none until someone else acts", async () => {
    let run = null;
    const shown = ["p2", "p2", "p2", "p2", "p3", "p2"].map(from => { const n = nextStreak(run, from); run = n.streak; return n.show; });
    t.equal(JSON.stringify(shown), JSON.stringify([true, true, true, false, true, true]), "shown per act");
  });

  await t.step("a player new to D&D gets one Yes, and / No, but card, seen only by them; others and a GM never", async () => {
    t.ok(yesAndDue({ dnd: "new" }), "new to D&D: due");
    t.ok(!yesAndDue({ dnd: "new", seen: true }), "only once");
    for (const dnd of ["some", "lots", null]) t.ok(!yesAndDue({ dnd }), `not for D&D experience ${dnd ?? "not answered"}`);
    t.ok(!yesAndDue({ dnd: "new", gm: true }), "never a GM");
    const msg = await showYesAndCard(user, { force: true });
    t.restore.push(() => msg && game.messages.get(msg.id)?.delete());
    t.equal(JSON.stringify([...(msg.whisper ?? [])]), JSON.stringify([user.id]), "whispered to that player alone");
    t.ok(/accept what the other players add/.test(msg.content) && /another way forward instead of just saying no/.test(msg.content), "explains Yes, and and No, but");
    await msg.delete();
  });
}

/** Story 7: "Fade and switch off". */
async function switchFeature(t, user) {
  const dockEl = () => globalThis.document.getElementById(DOCK_ID);
  const panel = () => globalThis.document.getElementById(IDEAS_ID);

  await t.step("the dock's Turn off button hides the guide; while it is off no dock, card or Build on it idea shows", async () => {
    await setGuide(user, true);
    renderDock({ preview: true });
    await t.press(`#${DOCK_ID} [data-npg="off"]`, { label: "Turn off" });
    await t.until(() => !guideOn(user) && !dockEl(), "the guide off and the dock gone");
    t.ok(!renderDock({ preview: true }), "the dock stays gone when something redraws it");
    // A player with the guide off, everything else due: first session, new to D&D.
    const player = { id: "test-player", isGM: false, getFlag: (m, f) => (f === OFF_FLAG ? true : f === PROFILE_FLAG ? { dnd: "new", foundry: "new", likes: [] } : undefined) };
    t.ok(!storyCardDue(player), "no story card");
    const said = { style: 2, author: { id: "test-other", isGM: false }, speaker: {} };
    t.ok(!(await receiveAction(said, player)), "no Build on it idea");
    await setGuide(user, true);
    t.ok(renderDock({ preview: true }), "back on: the dock shows again");
    removeDock();
  });

  await t.step("About me has the switch: saved ticked, the guide goes off; saved unticked, it comes back on", async () => {
    await user.setFlag(MODULE_ID, PROFILE_FLAG, { dnd: "new", foundry: "new", likes: [] });
    for (const off of [true, false]) {
      const pending = askAboutMe(user);
      const root = await aboutWindow(t);
      const box = field(root, OFF_FLAG);
      t.ok(box, "the Turn the guide off box");
      t.equal(box.checked, !off, `the box shows the switch as it is (${off ? "on" : "off"} now)`);
      tick(box, off);
      await t.press(`button[data-action="save"]`, { root, label: "Save" });
      await pending;
      await t.until(() => guideOn(user) === !off, `the guide ${off ? "off" : "on"} after Save`);
      // The saved window stays on the page while it closes; wait it out, or the next round finds and ticks the old one.
      await t.until(() => !globalThis.document.querySelector(WINDOW), "the About me window closed");
    }
  });

  await t.step("raising the answers shrinks the hints in the open ideas panel at once", async () => {
    await setGuide(user, true);
    const actor = await t.actor({ name: "Test Sage", type: "character" });
    await user.setFlag(MODULE_ID, PROFILE_FLAG, { dnd: "new", foundry: "new", likes: [] });
    await openIdeas({ actor, scene: { type: "exploring", goal: "" } });
    await pickIdea("study");
    const step = k => panel()?.querySelector(`li[data-step="${k}"]`);
    await t.until(() => step("click"), "where to click, for a player new to Foundry");
    const count = () => panel()?.querySelectorAll("li[data-step]").length ?? 0;
    const before = count();
    await user.setFlag(MODULE_ID, PROFILE_FLAG, { dnd: "lots", foundry: "lots", likes: [] });
    await t.until(() => panel() && !step("click"), "where to click gone after Foundry: lots");
    t.ok(count() < before, `fewer how-to steps (${before} before, ${count()} now)`);
    await foundry.applications.instances?.get?.(IDEAS_ID)?.close?.();
  });
}

/** Story 10: "Coach away from bad habits". */
async function habitsFeature(t) {
  await t.step("the dock's Table habits button opens a page of all 14 habits, each with what to try", async () => {
    await setGuide(game.user, true);
    renderDock({ preview: true });
    await t.press(`#${DOCK_ID} [data-npg="habits"]`, { label: "Table habits" });
    const page = await t.until(() => globalThis.document.querySelector(`.${HABITS_CLASS}`), "the Good table habits page");
    const rows = [...page.querySelectorAll("[data-habit]")];
    t.equal(rows.length, HABITS.length, "every habit listed");
    t.ok(rows.every(r => !/NPG\.habit/.test(r.textContent)), "each has its words");
    await t.press(`.${HABITS_CLASS} button[data-action="ok"]`, { label: "Close" });
    removeDock();
  });

  await t.step("tips for friendly targets, repeated searching, idling, wandering off, hidden dice, the spotlight and failing well: once a session, each with a switch, fewer for socializers", async () => {
    t.equal(habitIn({ mine: true, rolled: true, hidden: true }, 0).habit, "hiddenDice", "own private roll");
    t.equal(habitIn({ mine: false, rolled: true, hidden: true }, 0).habit, null, "someone else's private roll");
    t.equal(habitIn({ mine: true, act: true }, SPOTLIGHT_RUN - 1).habit, "spotlight", `the ${SPOTLIGHT_RUN}th act in a row`);
    t.equal(habitIn({ mine: false, act: true }, SPOTLIGHT_RUN - 1).run, 0, "another player's act starts the count again");
    t.ok(droppedToZero({ system: { attributes: { hp: { value: 0 } } } }), "a fall to 0 Hit Points");
    t.ok(attackOnFriend({ mine: true, attack: true, targets: [CONST.TOKEN_DISPOSITIONS.FRIENDLY] }), "own attack on a friendly token");
    t.ok(!attackOnFriend({ mine: true, attack: true, targets: [CONST.TOKEN_DISPOSITIONS.HOSTILE] }), "an attack on a hostile token");
    t.equal(searchRun({ mine: true, search: true, act: true }, 2), 3, "a third Perception or Investigation check in a row");
    t.equal(searchRun({ mine: false, act: true }, 2), 0, "another act starts the count again");
    t.equal(idleRun({ mine: false, act: true }, 7), 8, "an 8th act by others while this character does nothing");
    t.equal(idleRun({ mine: true, act: true }, 7), 0, "this character acting starts the count again");
    t.equal(nearestFeet({ x: 0, y: 0 }, [{ x: 1300, y: 500 }], { size: 100, distance: 5 }), 65, "13 squares away, diagonals count 5 feet");
    t.ok(!tipAllowed("hiddenDice", { shown: ["hiddenDice"] }), "once per habit per session");
    t.ok(!tipAllowed("spotlight", { on: false }), "a switched-off tip");
    t.ok(!tipAllowed("spotlight", { shown: ["soreLoser"], light: true }), "a socializer gets at most one");
    for (const key of NUDGES) {
      const s = game.settings.settings.get(`${MODULE_ID}.tip-${key}`);
      t.ok(s?.config && s.scope === "client", `the ${key} tip has its own switch, set by each player`);
    }
  });

  await t.step("the first-session card points to Table habits for the habits the module cannot see", async () => {
    t.ok(/Table habits/.test(storyCardHTML()), "the card line");
  });
}

/** Story 6: "Copy for my AI". The clipboard and fetch are watched for the press only, then put back. */
async function copyFeature(t, user) {
  const panel = () => globalThis.document.getElementById(IDEAS_ID);
  const press = async () => {
    const copied = [];
    let sent = 0;
    const clip = game.clipboard.copyPlainText;
    const fetchWas = globalThis.fetch;
    game.clipboard.copyPlainText = async text => { copied.push(String(text)); };
    globalThis.fetch = async (...a) => { sent += 1; return fetchWas(...a); };
    try {
      await t.press(`#${IDEAS_ID} [data-npg="copy-ai"]`, { label: "Copy for my AI" });
      await t.until(() => copied.length, "the prompt on the clipboard");
    } finally { game.clipboard.copyPlainText = clip; globalThis.fetch = fetchWas; }
    return { text: copied[0], sent };
  };

  await t.step("Copy for my AI copies a prompt with the character, the scene, the goal, the answers and the ask", async () => {
    await setGuide(user, true);
    const actor = await t.actor({ name: "Test Sage", type: "character", system: { details: { alignment: "Neutral Good" } } });
    const profile = { dnd: "new", foundry: "some", likes: ["storytelling"] };
    await openIdeas({ actor, scene: { type: "talking", goal: "Test goal: learn the password" }, profile });
    await t.until(() => panel()?.querySelector('[data-npg="copy-ai"]'), "the Copy for my AI button");
    const { text } = await press();
    const L = k => game.i18n.localize(`NPG.${k}`);
    for (const part of ["Test Sage", "Neutral Good", L("scene.talking.name"), "Test goal: learn the password", L("exp.new"), L("exp.some"), L("kind.storytelling.name"), "Suggest 3 things my character might do, in character, using the 2024 rules"]) {
      t.ok(text.includes(part), `the prompt has "${part}"`);
    }
  });

  await t.step("one line says the text goes only to the AI app it is pasted into; pressing the button sends nothing", async () => {
    t.ok(/goes only to the app you paste it into/.test(panel()?.querySelector(".npg-ai-note")?.textContent ?? ""), "the one line");
    const { sent } = await press();
    t.equal(sent, 0, "no network request");
    await foundry.applications.instances?.get?.(IDEAS_ID)?.close?.();
  });
}

/** Story 8: "Use my own AI", with a fake provider: no real key, no real request. Settings and fetch are put back. */
async function myAIFeature(t, user) {
  const panel = () => globalThis.document.getElementById(IDEAS_ID);
  const KEY = "selftest-fake-key";

  await t.step("Use my own AI is off until the player turns it on, and every setting stays in that player's browser", async () => {
    for (const key of AI_SETTINGS) {
      const s = game.settings.settings.get(`${MODULE_ID}.${key}`);
      t.ok(s?.scope === "client", `${key} is kept in the player's own browser, never a world setting`);
    }
    t.equal(game.settings.settings.get(`${MODULE_ID}.ai-on`)?.default, false, "off by default");
    t.ok(/billed to your own account/.test(game.i18n.localize("NPG.myai.ai-on.hint")), "the setup says who pays");
  });

  const withFake = async (reply, fn) => {
    const before = Object.fromEntries(AI_SETTINGS.map(k => [k, game.settings.get(MODULE_ID, k)]));
    const fetchWas = globalThis.fetch;
    const sent = [];
    globalThis.fetch = async (url, init) => { sent.push({ url, init }); return reply; };
    try {
      for (const [k, v] of Object.entries({ "ai-on": true, "ai-provider": "compatible", "ai-key": KEY, "ai-model": "selftest-model", "ai-url": "http://selftest.invalid/v1" })) await game.settings.set(MODULE_ID, k, v);
      return await fn(sent);
    } finally {
      globalThis.fetch = fetchWas;
      for (const [k, v] of Object.entries(before)) await game.settings.set(MODULE_ID, k, v);
      await foundry.applications.instances?.get?.(IDEAS_ID)?.close?.();
    }
  };
  const open = async () => {
    await setGuide(user, true);
    const actor = await t.actor({ name: "Test Sage", type: "character" });
    await openIdeas({ actor, scene: { type: "exploring", goal: "" }, ai: true });
    await t.press(`#${IDEAS_ID} [data-npg="ask-ai"]`, { label: "Ask my AI" });
  };

  await t.step("Ask my AI sends the Copy for my AI prompt and shows the answer with which provider gave it", async () => {
    const reply = { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "Selftest answer: study the runes." } }] }) };
    await withFake(reply, async sent => {
      await open();
      await t.until(() => /Selftest answer/.test(panel()?.textContent ?? ""), "the answer in the panel");
      t.ok(/Answer from/.test(panel().textContent), "a line says which provider answered");
      t.equal(sent.length, 1, "one request");
      t.ok(JSON.parse(sent[0].init.body).messages[0].content.includes("Suggest 3 things my character might do"), "the same prompt as Copy for my AI");
    });
  });

  await t.step("a refused key: one plain sentence, and Copy for my AI still works", async () => {
    await withFake({ ok: false, status: 401, json: async () => ({}) }, async () => {
      await open();
      await t.until(() => panel()?.querySelector(".npg-ai-error"), "one plain sentence");
      t.ok(panel().querySelector('[data-npg="copy-ai"]'), "Copy for my AI is still there");
    });
  });
}

/** usedtp Logger dry run of a branch: this copy's suite. */
export function dryRunSetup() {
  return { suite, title: "New Player Guide" };
}
