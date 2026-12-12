# Learnings for agents working on new-player-guide

One line each: what happens, what to do, date, how checked. Shared usedtp facts (CI, test kit, logger API) are in usedtp-logger docs/LEARNINGS.md.

## CI and tests
- tests/helpers/env.mjs is kit v2 (`installWorld`) plus two KIT-GAPs: users get flags (getFlag, setFlag, unsetFlag, update firing updateUser; `env.failUserUpdate`) and `env.page()`, a bare document for the dock. (2026-12-12)
- The kit's DialogV2.wait never runs button callbacks; it answers from `env.dialogAnswers`. The About me window's Save callback returns `readForm(button.form)`, so a test pushes `env.form({ dnd, foundry, likes })` as the answer. readForm itself is tested on a plain `{ elements }` list. (2026-12-12)
- `Hooks.once("ready")` runs once per test file: a second `env.fire("ready")` does nothing. Test later opens through the menu (`new AboutMeMenu().render()`) or `askAboutMe`. (2026-12-12, failed until fixed)

- The kit fires document hooks only in the browser that made the change. `env.onGM(fn)` runs fn as the GM on a separate page; the test then fires the hook the player's browser receives (`env.fire("updateCombat", ...)`). Without it, a GM-made combat redrew the player's dock as GM and removed it. (2026-12-12, failed until fixed)
- Coverage: selftest.mjs grew with live-only steps and fell below its floor. tests/selftest.test.mjs runs the suite on a fake kit and checks its features, step count and that the GM's own flags are put back. (2026-12-12, failed until fixed)

## Foundry and dnd5e
- Answers live on the player's own User as a flag. Inferred, not yet checked live with a player account: Foundry v14 lets a non-GM update flags on their own User. The self-test runs as GM, so it cannot prove this; watch the logger for "update" errors from players. (2026-12-12)
- DialogV2 `render` option takes (event, dialog); the change listener limiting kinds of play is added on `dialog.element`. Checked only by the live self-test step "a third kind of play is unticked". (2026-12-12)

- Fighting is worked out, never stored: a started combat (round above 0) holding a combatant whose actor the user owns. The player's own pick stays untouched, so ending the combat shows it again. A GM owns every actor, so the self-test's scene part is not run while another combat is running in the world. (2026-12-12)
- Flight Plan's api has only `forcedMove`; there is no call to open its bar. The guide points players to the bar (element id flight-plan-panel) in words instead. (2026-12-12, flight-plan 0.50.3 source read)

## Rules
- DMG 2024 chapter 2 "Know Your Players" lists 8 kinds of play: acting, exploring, fighting, instigating, optimizing, problem-solving, socializing, storytelling. Socializing: "don't try to force these players to be more involved than they want to be". (2026-12-12, rulebooks/dmg-2024.txt read)
- PHB 2024 chapter 1 "Rhythm of Play": "The three main pillars of D&D play are social interaction, exploration, and combat." The scene choices are Talking, Exploring and Fighting. (2026-12-12, rulebooks/phb-2024.txt read)
