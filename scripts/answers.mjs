// The GM's view of every player's answers (story 1), opened from the module's settings. Read only: the GM sets nothing.
import { getProfile } from "./profile.mjs";

const L = key => game.i18n.localize(`NPG.${key}`);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** One row per player (GMs left out), in name order: { id, name, answered, dnd, foundry, likes }. */
export function answerRows(users = game.users) {
  return [...users].filter(u => !u.isGM)
    .map(u => {
      const p = getProfile(u);
      return { id: u.id, name: u.name, answered: !!p, dnd: p?.dnd ?? null, foundry: p?.foundry ?? null, likes: p?.likes ?? [] };
    })
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

/** The table the GM sees. */
export function answersHTML(rows = answerRows()) {
  if (!rows.length) return `<p class="npg-empty">${esc(L("answers.noPlayers"))}</p>`;
  const cell = (row, key) => (row.answered ? esc(L(`exp.${row[key]}`)) : "");
  const body = rows.map(r => `<tr data-user="${esc(r.id)}">
      <td>${esc(r.name)}</td>
      ${r.answered
        ? `<td>${cell(r, "dnd")}</td><td>${cell(r, "foundry")}</td><td>${esc(r.likes.map(k => L(`kind.${k}.name`)).join(", ") || L("answers.none"))}</td>`
        : `<td colspan="3" class="npg-not-yet">${esc(L("answers.notYet"))}</td>`}
    </tr>`).join("");
  return `<p class="npg-intro">${esc(L("answers.intro"))}</p>
    <table class="npg-answers"><thead><tr>
      <th>${esc(L("answers.player"))}</th><th>${esc(L("answers.dnd"))}</th><th>${esc(L("answers.foundry"))}</th><th>${esc(L("answers.likes"))}</th>
    </tr></thead><tbody>${body}</tbody></table>`;
}

/** Built on first use, because foundry.applications only exists once Foundry has loaded. */
let AnswersApp = null;

/** The window class for game.settings.registerMenu. */
export function answersAppClass() {
  if (AnswersApp) return AnswersApp;
  AnswersApp = class PlayerAnswers extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = {
      id: "npg-player-answers",
      classes: ["npg-player-answers"],
      window: { title: "NPG.answers.title", icon: "fa-solid fa-users" },
      position: { width: 560, height: "auto" }
    };
    async _renderHTML() { return answersHTML(answerRows()); }
    _replaceHTML(result, content) { content.innerHTML = result; }
  };
  return AnswersApp;
}
