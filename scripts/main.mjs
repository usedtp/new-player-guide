// New Player Guide: helps new players work out what their character does, and how to do it in Foundry.
// Hooks and wiring only; the parts live in their own files.
import { log } from "./diag.mjs";
import { MODULE_ID } from "./id.mjs";
import { askAboutMe, askOnJoin } from "./about-me.mjs";
import { answerRows, answersAppClass } from "./answers.mjs";
import { getProfile, hintStyle } from "./profile.mjs";
import { removeDock, renderDock } from "./dock.mjs";
import { suite } from "./selftest.mjs";

/** The settings menu entry for players: opens the About me window. Foundry calls render() on a new instance. */
export class AboutMeMenu {
  render() {
    log().guard("about me menu", () => askAboutMe(game.user));
    return this;
  }
}

Hooks.once("init", () => {
  game.settings.registerMenu(MODULE_ID, "aboutMe", {
    name: "NPG.menu.aboutMe.name",
    label: "NPG.menu.aboutMe.label",
    hint: "NPG.menu.aboutMe.hint",
    icon: "fa-solid fa-user-pen",
    type: AboutMeMenu,
    restricted: false
  });
  game.settings.registerMenu(MODULE_ID, "playerAnswers", {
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
    askAboutMe, getProfile, hintStyle, answerRows,
    showDock: options => renderDock(options), removeDock
  };
  try {
    (game.modules.get("usedtp-logger")?.api ?? globalThis.UsedtpLogger)?.selfTest?.register(MODULE_ID, suite, { title: "New Player Guide" });
  } catch (err) { log().error("self-test register", err); }
  renderDock();
  await askOnJoin(game.user);
}));

// A player saved answers: a GM with the answers window open sees them at once.
Hooks.on("updateUser", (user, changes) => {
  if (!game.user.isGM || !foundry.utils.hasProperty(changes ?? {}, `flags.${MODULE_ID}`)) return;
  const app = foundry.applications.instances?.get?.("npg-player-answers");
  if (app?.rendered) log().guard("answers refresh", () => app.render());
});
