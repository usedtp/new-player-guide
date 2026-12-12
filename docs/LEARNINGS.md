# Learnings for agents working on new-player-guide

One line each: what happens, what to do, date, how checked. Shared usedtp facts (CI, test kit, logger API) are in usedtp-logger docs/LEARNINGS.md.

## CI and tests
- tests/helpers/env.mjs is kit v2 (`installWorld`) plus two KIT-GAPs: users get flags (getFlag, setFlag, unsetFlag, update firing updateUser; `env.failUserUpdate`) and `env.page()`, a bare document for the dock. (2026-12-12)
- The kit's DialogV2.wait never runs button callbacks; it answers from `env.dialogAnswers`. The About me window's Save callback returns `readForm(button.form)`, so a test pushes `env.form({ dnd, foundry, likes })` as the answer. readForm itself is tested on a plain `{ elements }` list. (2026-12-12)
- `Hooks.once("ready")` runs once per test file: a second `env.fire("ready")` does nothing. Test later opens through the menu (`new AboutMeMenu().render()`) or `askAboutMe`. (2026-12-12, failed until fixed)

## Foundry and dnd5e
- Answers live on the player's own User as a flag. Inferred, not yet checked live with a player account: Foundry v14 lets a non-GM update flags on their own User. The self-test runs as GM, so it cannot prove this; watch the logger for "update" errors from players. (2026-12-12)
- DialogV2 `render` option takes (event, dialog); the change listener limiting kinds of play is added on `dialog.element`. Checked only by the live self-test step "a third kind of play is unticked". (2026-12-12)

## Rules
- DMG 2024 chapter 2 "Know Your Players" lists 8 kinds of play: acting, exploring, fighting, instigating, optimizing, problem-solving, socializing, storytelling. Socializing: "don't try to force these players to be more involved than they want to be". (2026-12-12, rulebooks/dmg-2024.txt read)
