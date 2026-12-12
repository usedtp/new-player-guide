// New Player Guide: helps new players work out what their character does, and how to do it in Foundry.
// Hooks and wiring only; the parts live in their own files.
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { askAboutMe, askOnJoin } from "./about-me.mjs";
import { answerRows, answersAppClass } from "./answers.mjs";
import { PROFILE_FLAG, getProfile, hintStyle } from "./profile.mjs";
import { removeDock, renderDock } from "./dock.mjs";
import { currentScene, getPick, pickScene } from "./scene.mjs";
import { ideaList, openIdeas, refreshIdeas, summarize } from "./ideas.mjs";
import { showStoryCard } from "./story-card.mjs";
import { suite } from "./selftest.mjs";
import { receiveAction, seenAction } from "./build-on.mjs";
import { openHabits, registerTipSettings, watchFall, watchGroup, watchHabits } from "./habits.mjs";
import { OFF_FLAG, guideOn, setGuide } from "./switch.mjs";
import { registerAISettings } from "./my-ai.mjs";

let AboutMeMenu = null;
/**
 * The settings menu entry for players: opens the About me window. Foundry only takes an ApplicationV2 (or
 * FormApplication) subclass as a menu type and calls render() on a new instance; this one draws nothing itself.
 */
export function aboutMeMenuClass() {
  if (AboutMeMenu) return AboutMeMenu;
  AboutMeMenu = class AboutMeMenu extends foundry.applications.api.ApplicationV2 {
    render() {
      log().guard("about me menu", () => askAboutMe(game.user));
      return this;
    }
  };
  return AboutMeMenu;
}

Hooks.once("init", () => {
  try { registerTipSettings(); } catch (err) { log().error("tip settings", err); }
  try { registerAISettings(); } catch (err) { log().error("my AI settings", err); }
  // Each menu on its own, so one refused registration never takes the other with it.
  const menu = (key, data) => {
    try { game.settings.registerMenu(MODULE_ID, key, data); } catch (err) { log().error(`settings menu ${key}`, err); }
  };
  menu("aboutMe", {
    name: "NPG.menu.aboutMe.name",
    label: "NPG.menu.aboutMe.label",
    hint: "NPG.menu.aboutMe.hint",
    icon: "fa-solid fa-user-pen",
    type: aboutMeMenuClass(),
    restricted: false
  });
  menu("playerAnswers", {
    name: "NPG.menu.answers.name",
    label: "NPG.menu.answers.label",
    hint: "NPG.menu.answers.hint",
    icon: "fa-solid fa-users",
    type: answersAppClass(),
    restricted: true
  });
});

Hooks.once("ready", () => log().guard("ready", async () => {
  log().info("ready", { gm: game.user.isGM });
  game.modules.get(MODULE_ID).api = {
    askAboutMe, getProfile, guideOn, setGuide, openHabits, hintStyle, answerRows, pickScene, getPick, currentScene, openIdeas, ideaList, summarize,
    showDock: options => renderDock(options), removeDock
  };
  try {
    (game.modules.get("usedtp-logger")?.api ?? globalThis.UsedtpLogger)?.selfTest?.register(MODULE_ID, suite, { title: "New Player Guide" });
  } catch (err) { log().error("self-test register", err); }
  renderDock();
  await askOnJoin(game.user);
  // After the About me answers, so a player's first answer already counts.
  await showStoryCard(game.user);
}));

// This player's own answers or switch changed: the dock and an open ideas panel follow at once (the hints shrink as
// the answers rise; turned off, both go away).
// Only the answers and the switch: the dock writes its own flags (the first-time arrow) and must not redraw itself away.
const FOLLOWED = [PROFILE_FLAG, OFF_FLAG];
const followedChange = changes => {
  const mine = foundry.utils.getProperty(changes ?? {}, `flags.${MODULE_ID}`) ?? {};
  const keys = Object.keys(foundry.utils.flattenObject?.(mine) ?? mine).map(k => k.replace(/^-=/, "").split(".")[0]);
  return keys.some(k => FOLLOWED.includes(k));
};
Hooks.on("updateUser", (user, changes) => {
  if (user?.id !== game.user?.id || !followedChange(changes)) return;
  log().guard("own answers changed", async () => {
    if (!guideOn(user)) await foundry.applications.instances?.get?.("npg-ideas")?.close?.();
    if (globalThis.document?.getElementById?.("npg-dock") || !user.isGM) renderDock();
    else refreshIdeas();
  });
});

// A player saved answers: a GM with the answers window open sees them at once.
Hooks.on("updateUser", (user, changes) => {
  if (!game.user.isGM || !foundry.utils.hasProperty(changes ?? {}, `flags.${MODULE_ID}`)) return;
  const app = foundry.applications.instances?.get?.("npg-player-answers");
  if (app?.rendered) log().guard("answers refresh", () => app.render());
});

// Combat starts, ends or changes who is in it: the scene button follows (Fighting while the player's token is in a
// started combat, their own pick otherwise). Every client redraws its own dock; nothing is written.
const redraw = () => log().guard("dock redraw", () => { if (globalThis.document?.getElementById?.("npg-dock")) renderDock(); });
for (const hook of ["createCombat", "updateCombat", "deleteCombat", "createCombatant", "deleteCombatant"]) Hooks.on(hook, redraw);

// Another player's character acted out of combat: this player's panel shows one Build on it idea (story 9).
Hooks.on("createChatMessage", message => log().guard("build on it", async () => {
  watchHabits(message, seenAction(message));
  if (await receiveAction(message)) refreshIdeas();
}));

// The player's own character fell to 0 Hit Points: a private tip about failing well (story 10).
Hooks.on("updateActor", (actor, changes) => log().guard("habit fall", () => watchFall(actor, changes)));
Hooks.on("updateToken", (token, changes) => { if ("x" in changes || "y" in changes) log().guard("habit group", () => watchGroup(token.parent)); });

// The sheet changed (a backstory added, a score raised): an open ideas panel follows.
for (const hook of ["updateActor", "createItem", "deleteItem", "updateItem"]) Hooks.on(hook, () => log().guard("ideas refresh", refreshIdeas));
