/*
 * Live self-test, run by usedtp Logger in the GM's browser once per module version. Nothing to do by hand.
 * "about-me" (story 1) drives the real About me window as the GM's own user: the GM's saved answers are kept and
 * put back afterwards, and no other user's data is touched. Players are never asked anything during the run.
 */
import { MODULE_ID } from "./id.mjs";
import { ABOUT_ME_CLASS, askAboutMe } from "./about-me.mjs";
import { answerRows, answersHTML } from "./answers.mjs";
import { PROFILE_FLAG, getProfile, hintStyle, shouldAsk } from "./profile.mjs";
import { DOCK_ID, removeDock, renderDock } from "./dock.mjs";
import { PLAY_KINDS } from "./rules-data.mjs";

const WINDOW = `.${ABOUT_ME_CLASS}`;
const field = (root, name, value) => root.querySelector(`input[name="${name}"]${value ? `[value="${value}"]` : ""}`);
const tick = (input, on = true) => {
  input.checked = on;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

/** The About me window once it is on the page. */
async function aboutWindow(t) {
  return t.until(() => globalThis.document.querySelector(WINDOW), "the About me window");
}

export async function suite(t) {
  const user = game.user;
  const before = user.getFlag(MODULE_ID, PROFILE_FLAG);
  t.restore.push(async () => {
    removeDock();
    for (const el of globalThis.document.querySelectorAll(WINDOW)) el.querySelector('[data-action="close"]')?.click();
    if (before === undefined) await user.unsetFlag(MODULE_ID, PROFILE_FLAG);
    else await user.setFlag(MODULE_ID, PROFILE_FLAG, before);
  });
  await user.unsetFlag(MODULE_ID, PROFILE_FLAG);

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
}

/** usedtp Logger dry run of a branch: this copy's suite. */
export function dryRunSetup() {
  return { suite, title: "New Player Guide" };
}
