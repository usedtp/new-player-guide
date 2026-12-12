// The "About me" window (story 1): three quick questions, asked when a player first joins and reopened from the
// guide's button. Answers are saved on the player's own User.
import { log } from "./diag.mjs";
import { EXPERIENCE, PLAY_KINDS, MAX_PLAY_KINDS } from "./rules-data.mjs";
import { answersFromForm, getProfile, readForm, saveProfile, shouldAsk } from "./profile.mjs";
import { OFF_FLAG, guideOn, setGuide } from "./switch.mjs";

const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Class on the window, so the self-test and the CSS can find it. */
export const ABOUT_ME_CLASS = "npg-about-me";

/** The form, with the current answers ticked. */
export function aboutMeHTML(profile = null, { off = false } = {}) {
  const radios = name => EXPERIENCE.map(level => `
      <label class="npg-choice"><input type="radio" name="${name}" value="${level}"${profile?.[name] === level ? " checked" : ""}>
        <span>${esc(L(`exp.${level}`))}</span></label>`).join("");
  const likes = PLAY_KINDS.map(kind => `
      <label class="npg-choice" title="${esc(L(`kind.${kind}.hint`))}"><input type="checkbox" name="like-${kind}"${profile?.likes?.includes(kind) ? " checked" : ""}>
        <span>${esc(L(`kind.${kind}.name`))}</span></label>`).join("");
  return `<p class="npg-intro">${esc(L("about.intro"))}</p>
    <fieldset class="npg-group" data-npg="dnd"><legend>${esc(L("about.dnd"))}</legend>${radios("dnd")}</fieldset>
    <fieldset class="npg-group" data-npg="foundry"><legend>${esc(L("about.foundry"))}</legend>${radios("foundry")}</fieldset>
    <fieldset class="npg-group npg-likes" data-npg="likes"><legend>${esc(game.i18n.format("NPG.about.likes", { max: MAX_PLAY_KINDS }))}</legend>${likes}</fieldset>
    <fieldset class="npg-group npg-switch" data-npg="switch"><legend>${esc(L("off.legend"))}</legend>
      <label class="npg-choice"><input type="checkbox" name="${OFF_FLAG}"${off ? " checked" : ""}><span>${esc(L("off.box"))}</span></label></fieldset>`;
}

/** At most MAX_PLAY_KINDS boxes: ticking one more unticks the box ticked just now and says why. */
export function limitLikes(root, changed) {
  const boxes = [...(root?.querySelectorAll?.('input[type="checkbox"][name^="like-"]') ?? [])];
  if (boxes.filter(b => b.checked).length <= MAX_PLAY_KINDS || !changed?.checked) return false;
  changed.checked = false;
  ui.notifications.info(game.i18n.format("NPG.about.tooMany", { max: MAX_PLAY_KINDS }));
  return true;
}

let open = null;

/**
 * Show the window for this user and save what they answer. Resolves to the saved answers, or null when they chose
 * Later or closed the window. One window at a time: a second call while it is open gets the same promise.
 */
export function askAboutMe(user = game.user) {
  if (open) return open;
  const profile = getProfile(user);
  open = (async () => {
    const answer = await foundry.applications.api.DialogV2.wait({
      classes: [ABOUT_ME_CLASS],
      window: { title: L("about.title"), icon: "fa-solid fa-user-pen" },
      position: { width: 460 },
      content: aboutMeHTML(profile, { off: !guideOn(user) }),
      rejectClose: false,
      buttons: [
        { action: "save", label: L("about.save"), icon: "fa-solid fa-check", default: true, callback: (event, button, dialog) => readForm(button?.form ?? dialog?.element?.querySelector?.("form")) },
        { action: "later", label: L(profile ? "about.cancel" : "about.later"), icon: "fa-solid fa-clock" }
      ],
      // v14 passes (event, dialog); an HTMLElement second argument (older shape) is used as it is.
      render: (event, dialog) => {
        const root = dialog?.element ?? dialog;
        root?.addEventListener?.("change", ev => { if (ev.target?.name?.startsWith("like-")) limitLikes(root, ev.target); });
      }
    });
    if (!answer || typeof answer !== "object") return null;
    const answers = answersFromForm(answer);
    if (!answers) {
      ui.notifications.warn(L("about.missing"));
      return null;
    }
    const saved = await saveProfile(user, answers);
    if ((answer[OFF_FLAG] === true) === guideOn(user)) await setGuide(user, answer[OFF_FLAG] !== true);
    log().info("profile saved", { user: user.id, ...saved });
    ui.notifications.info(L("about.saved"));
    return saved;
  })();
  open.finally(() => { open = null; }).catch(() => {});
  return open;
}

/** On join: ask a player who has never answered. GMs are never asked. */
export async function askOnJoin(user = game.user) {
  if (!shouldAsk(user) || !guideOn(user)) return null;
  return askAboutMe(user);
}
