# Learnings for agents working on new-player-guide

One line each: what happens, what to do, date, how checked. Shared usedtp facts (CI, test kit, logger API) are in usedtp-logger docs/LEARNINGS.md.

## CI and tests
- tests/helpers/env.mjs is kit v2 (`installWorld`) plus two KIT-GAPs: users get flags (getFlag, setFlag, unsetFlag, update firing updateUser; `env.failUserUpdate`) and `env.page()`, a bare document for the dock. (2026-12-12)
- The kit's DialogV2.wait never runs button callbacks; it answers from `env.dialogAnswers`. The About me window's Save callback returns `readForm(button.form)`, so a test pushes `env.form({ dnd, foundry, likes })` as the answer. readForm itself is tested on a plain `{ elements }` list. (2026-12-12)
- `Hooks.once("ready")` runs once per test file: a second `env.fire("ready")` does nothing. Test later opens through the menu (`new AboutMeMenu().render()`) or `askAboutMe`. (2026-12-12, failed until fixed)

- The kit fires document hooks only in the browser that made the change. `env.onGM(fn)` runs fn as the GM on a separate page; the test then fires the hook the player's browser receives (`env.fire("updateCombat", ...)`). Without it, a GM-made combat redrew the player's dock as GM and removed it. (2026-12-12, failed until fixed)
- Coverage: selftest.mjs grew with live-only steps and fell below its floor. tests/selftest.test.mjs runs the suite on a fake kit and checks its features, step count and that the GM's own flags are put back. (2026-12-12, failed until fixed)

- The kit's ApplicationV2 draws nothing, so the self-test's ideas steps run on the mock with a render that keeps the panel's HTML (tests/selftest.test.mjs, KIT-GAP). The kit's game.modules is closed: a test turns another module on with setup({ moduleFallback }). (2026-12-12, failed until fixed)

- The kit's registerMenu took any type, so a plain class passed every test and failed in Foundry. The test helper now refuses a type that is not an ApplicationV2 subclass, as Foundry does (KIT-GAP). (2026-12-12, live self-test 0.3.0 failed the answers step)
- A DialogV2 stays on the page for a moment after Save while it closes. A self-test that reopens it at once must wait for the old one to go and take the newest match, or it edits the closing window. (2026-12-12, live self-test 0.3.0 failed the reopen step)
- The kit's `document.createElement` has no `querySelectorAll`, so a self-test step that parsed the story card in a detached div failed on the mock. Self-test steps that only check generated HTML read the string; the real chat log is checked only when it is on the page. (2026-12-12, failed until fixed)
- A self-test that posts a real card as the GM must not mark the GM's own session or note: `showStoryCard(user, { force: true })` posts without either, and the step deletes the message. (2026-12-12)
- Bug (self-test, 0.5.0): the story card step looked for the card only inside the first element matching "#chat-log, .chat-log" and timed out in Mick's live run, though the card was posted and whispered correctly. Source: the page can hold more than one chat log, and Foundry draws a new message where the chat shows it. Fix: listen for renderChatMessageHTML for that message (or find it anywhere on the page). Node tests: a page whose first chat log is empty, and a card never drawn must fail; both fail on 0.5.0. `env.drawChat()` is the KIT-GAP that draws messages. (2026-12-12, failed live, inferred cause)
- Tests that create combats run them through `env.onGM`: a player may not create a Combat in the kit, as in Foundry. Clearing other users' chat messages between tests also needs the GM. (2026-12-12, failed until fixed)
- Bug caught before release (0.7.0 work): an updateUser hook that redrew the dock on any change to the player's own flags undid the first-time arrow, because showing the arrow writes a flag and the redraw then finds it already shown. Source: the hook followed every flag. Fix: follow only the answers and the switch. Caught by the existing scene test "the first time only". (2026-12-12, failed until fixed)
- The kit keeps setting values but not their options. env.mjs records each registered setting in `game.settings.settings` (KIT-GAP), so tests and the self-test can check a setting is shown (config) and per player (scope "client"). selftest.test.mjs fires init for it. (2026-12-12, failed until fixed)

## Foundry and dnd5e
- Answers live on the player's own User as a flag. Inferred, not yet checked live with a player account: Foundry v14 lets a non-GM update flags on their own User. The self-test runs as GM, so it cannot prove this; watch the logger for "update" errors from players. (2026-12-12)
- DialogV2 `render` option takes (event, dialog); the change listener limiting kinds of play is added on `dialog.element`. Checked only by the live self-test step "a third kind of play is unticked". (2026-12-12)

- Fighting is worked out, never stored: a started combat (round above 0) holding a combatant whose actor the user owns. The player's own pick stays untouched, so ending the combat shows it again. A GM owns every actor, so the self-test's scene part is not run while another combat is running in the world. (2026-12-12)
- Flight Plan's api has only `forcedMove`; there is no call to open its bar. The guide points players to the bar (element id flight-plan-panel) in words instead. (2026-12-12, flight-plan 0.50.3 source read)

- Flight Plan's bar has no api, but its key action "flight-plan.toggleBar" is in game.keybindings.actions. The guide calls its onDown only when #flight-plan-panel is not on the page, because the same key hides a shown bar. (2026-12-12, flight-plan 0.50.3 panel-wire.mjs read)
- dnd5e sheet reads for ideas: class, species ("race") and background are items; system.source.rules "2014" marks a 2014 item, which is skipped. Alignment is system.details.alignment, backstory system.details.biography.value (HTML). (2026-12-12, unverified live until the ideas self-test runs)

- game.settings.registerMenu throws unless the type is an ApplicationV2 or FormApplication subclass. Thrown in "init", it also skipped every menu registered after it in the same hook. Register each menu in its own try. (2026-12-12, live self-test 0.3.0)
- The self-test runs as GM, who owns every actor, so any running world combat made the GM's test dock Fighting. Self-test steps count only their own combat (countOnlyCombats in scene.mjs). (2026-12-12, live self-test 0.3.0 reported the scene steps not run)

- The ideas panel listens for clicks once, on its own element (ApplicationV2 _onFirstRender), so idea buttons drawn on every render need no listener of their own. (2026-12-12)
- dnd5e 6 may mark a roll message by its type ("skill", "attack", "usage") rather than flags.dnd5e.roll.type; table-check finds attack cards by `message.type`. actionKind reads both. Confirmed: Mick's live run of 0.6.0 passed the build-on step with a real ability check, skill check and the 2024 Light spell. (2026-12-12, live run 29/29)

## Rules
- DMG 2024 chapter 2 "Know Your Players" lists 8 kinds of play: acting, exploring, fighting, instigating, optimizing, problem-solving, socializing, storytelling. Socializing: "don't try to force these players to be more involved than they want to be". (2026-12-12, rulebooks/dmg-2024.txt read)
- PHB 2024 chapter 1 "Rhythm of Play": "The three main pillars of D&D play are social interaction, exploration, and combat." The scene choices are Talking, Exploring and Fighting. (2026-12-12, rulebooks/phb-2024.txt read)
- PHB 2024 chapter 2, Describe Appearance and Personality: personality comes from ability scores, with a table of words for a high and a low score in each ability. The ideas use one of each. (2026-12-12, rulebooks/phb-2024.txt read)
- PHB 2024 Rules Glossary: Influence needs no check when the creature is willing or unwilling, a check when it is hesitant (Influence Checks table, for example Charisma (Deception), (Persuasion)). Search is a Wisdom check (Insight for a state of mind, Perception for something concealed); Study an Intelligence check (Investigation among its skills); Utilize works something that takes an action; Help gives an ally Advantage on their next check with a skill you choose. (2026-12-12, rulebooks/phb-2024.txt read)
- PHB 2024 chapter 1 "Rhythm of Play": the DM describes a scene, the players describe what their characters do, the DM narrates the results. The story card's three lines follow that order. (2026-12-12, rulebooks/phb-2024.txt read)
- DMG 2024 chapter 2: "Yes, and...": take what the others give and build on it; "No, but...": when the answer is no, offer an alternative that keeps the game moving. The Build on it ideas and the card follow it. (2026-12-12, rulebooks/dmg-2024.txt read)
- 2026-12-12: The taking-a-chance tip reads the skill from flags.dnd5e.roll.skillId (prc, inv) on a skill check message. The field name is from dnd5e's roll config, not yet seen in a live message; if the tip never shows in play, check that field first. Checked by Node tests only.
- 2026-12-12: Self-test steps that open the same DialogV2 twice in a row: a saved window stays in the page while it closes, so the next lookup can find the old one. Press inside the window you found (t.press with root) and wait for the old one to be gone before reopening. Also start a step from the state it needs (guide on), so one failed step doesn't fail the steps after it. Found in Mick's live run on 0.10.0 (3 fails, 1 cause); fixed in 0.11.1, Node tests only so far.
