# New Player Guide: guide for agents

Foundry VTT v14 module for dnd5e 6.x: helps new players decide what their character does and how to do it in Foundry. Players choose everything; the GM sets nothing. Entry point: scripts/main.mjs. Design: Claude Doc "New player guide module: epic and stories". Read the test lines of docs/LEARNINGS.md before changing anything (`grep -n -i -A1 "test\|mock\|kit" docs/LEARNINGS.md`); add a line there for every bug you find or rule you learn.

## Files
- `rules-data.mjs` every rule list the module uses, with its 2024 rulebook source. `profile.mjs` a player's answers (pure rules plus the user flag).
- `about-me.mjs` the About me window; `answers.mjs` the GM's read-only answers window; `scene.mjs` the scene pick and combat switch; `ideas.mjs` the What could I do? panel (story 3); `ai-prompt.mjs` the Copy for my AI prompt (story 6); `my-ai.mjs` Use my own AI (story 8: client settings, requests, answers); `dock.mjs` the player's on-screen buttons.
- `main.mjs` hooks and wiring only; `selftest.mjs` the live self-test; `diag.mjs` the logger template (change only MODULE_ID and TITLE); `id.mjs` the module id.

## Tests
- How to write and run tests: the usedtp testing guide, foundry-testing/TESTING-GUIDE.md in the project's shared folder (/mnt/project-files). Follow it.
- `npm install` once. `npm test` runs tests/*.test.mjs on node:test and prints only failures. One file: `node --test --test-reporter=spec tests/about-me.test.mjs`.
- Before each commit: `npm run check` runs what CI runs (syntax, lint, rules2024, tests, module.json and CHANGELOG, coverage floor).
- Setup: tests/helpers/env.mjs on the shared kit v2 (`installWorld` from `usedtp-logger/test-kit`). Never mock `game`, `ui`, `Hooks`, `foundry` or `CONFIG` in a test file; add what the kit lacks to the helper with a `KIT-GAP:` comment.
- Coverage floor: coverage-baseline.json. After adding tests, raise it with `node node_modules/usedtp-logger/ci/coverage.mjs --write`; never lower it to get green.

## Rules for changes
- Branch and PR; merge only after the "check / check" CI job passes.
- Test-only changes merge without a release. A change under scripts/, lang/ or styles/ bumps module.json version and adds a CHANGELOG `## x.y.z` entry in the same PR. Never delete, overwrite or re-tag a release.
- The usedtp-logger pin is the same SHA in package.json and .github/workflows/check.yml (`uses` and `ci-ref`).
- 2024 rules only (PHB, DMG, MM 2024). No player character names anywhere. No em-dashes.
