// "Copy for my AI" (story 6): a ready-made prompt the player pastes into their own AI app. The module only puts text
// on the clipboard; it never sends anything anywhere.
import { log } from "./diag.mjs";

const L = key => game.i18n.localize(`NPG.${key}`);

/** The prompt for a character summary (summarize), the scene (currentScene) and the About me answers. Pure apart from words. */
export function aiPrompt(s, scene, profile = null) {
  const lines = [L("ai.intro")];
  if (s) {
    const who = [s.background, s.species, s.cls].filter(Boolean).join(", ");
    lines.push(`${L("ai.character")}: ${s.name}${who ? `, ${who}` : ""}.`);
    if (s.alignment) lines.push(`${L("ai.alignment")}: ${s.alignment}.`);
    if (s.high) lines.push(`${L("ai.high")}: ${L(`ability.${s.high}`)}. ${L("ai.low")}: ${L(`ability.${s.low}`)}.`);
    if (s.backstory) lines.push(`${L("ai.backstory")}: ${s.backstory.slice(0, 600)}`);
  }
  if (scene?.type) lines.push(`${L("ai.scene")}: ${L(`scene.${scene.type}.name`)}.`);
  if (scene?.type === "talking" && scene.goal) lines.push(`${L("ai.goal")}: ${scene.goal}`);
  if (profile?.dnd) lines.push(`${L("ai.dnd")}: ${L(`exp.${profile.dnd}`)}. ${L("ai.foundry")}: ${L(`exp.${profile.foundry}`)}.`);
  if (profile?.likes?.length) lines.push(`${L("ai.likes")}: ${profile.likes.map(k => L(`kind.${k}.name`)).join(", ")}.`);
  lines.push(L("ai.ask"));
  return lines.join("\n");
}

/** The panel's Copy for my AI button and its one line. */
export function copyHTML() {
  const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
  return `<button type="button" data-npg="copy-ai"><i class="fa-solid fa-copy"></i> ${esc(L("ai.button"))}</button><p class="npg-ai-note">${esc(L("ai.line"))}</p>`;
}

/** Put the prompt on the clipboard. Returns the text. */
export async function copyForAI(text) {
  await game.clipboard.copyPlainText(text);
  ui.notifications.info(L("ai.copied"));
  log().info("prompt copied", { length: text.length });
  return text;
}
