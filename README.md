# New Player Guide

Foundry VTT v14 module for dnd5e 6.x. Helps players who are new to D&D, new to Foundry, or both, work out what their character does now and how to do it in Foundry. D&D is about telling a story together, not winning: every idea starts from who the character is.

The GM sets nothing and does nothing. Players make every choice themselves.

## What it does (0.13.0)
- **About me:** the first time a player joins, a short window asks how much D&D they have played, how much they have used Foundry, and what they enjoy most (up to 2 of the 2024 Dungeon Master's Guide's 8 kinds of play). The guide fits its tips to these answers.
- **About me button:** on the left of each player's screen, to change the answers any time. Also in the module's settings.
- **Player answers:** a read-only window in the GM's module settings listing each player's answers.
- **Scene button:** a large button on the left of each player's screen showing what's happening. It opens three big choices: Talking, Exploring, Fighting. Talking takes an optional one-line goal. A combat with the player's token makes it Fighting on its own and points the player to Flight Plan's bar; when the combat ends it goes back to their own pick. Players new to Foundry get a one-time arrow pointing at it.
- **What could I do?:** a button that opens ideas for the player's own character in the current scene, written from their sheet (background, species, class, alignment, highest and lowest ability, backstory). Fighting adds a story reminder and a button for Flight Plan's bar. Picking an idea shows how to do it: the 2024 action, the usual check, where to click on the sheet (hidden for players who know Foundry well), then "Tell the GM what your character does". The guide never rolls.
- **It's a story, not a win:** a short chat card, seen only by that player, on their first session with the module: the DM describes, you say what your character does, the DM tells you what happens, and failing a roll can make a better story. Later it shows at most once per session, only to players new to D&D.
- **Build on it:** when another player's character acts out of combat, the ideas panel shows one "Yes, and" idea for building on it (react in character, the Help action, or a detail that fits). It stops after 3 in a row from the same player. Players new to D&D get one card on "Yes, and" and "No, but".
- **Turn off:** each player can turn the guide off for themselves from its buttons, and back on in About me. Raised answers shrink the hints at once.
- **Table habits:** a page of 14 good table habits, and private once-a-session tips for talking before fighting, taking a chance, staying with the scene, staying with the group, rolling in the open, sharing the spotlight and failing well, each switchable in the settings.
- **Copy for my AI:** a button in the ideas panel copies a ready prompt about the player's character and scene for their own AI app. The module sends nothing.
- **Use my own AI (optional):** off until a player turns it on in the module settings. They pick Anthropic, OpenAI, Google or any OpenAI-format service, with their own key kept in their own browser; Ask my AI shows their AI's ideas in the panel, billed to their own account.

## Working on it in Claude Code

The design (epic, all 10 stories and which are built) is in [docs/DESIGN.md](docs/DESIGN.md); what earlier builds learned is in [docs/LEARNINGS.md](docs/LEARNINGS.md). Read both before building the next story.

## Settings
| Key | Label | Type | Default |
| --- | --- | --- | --- |
| aboutMe (menu) | About me | window, every user | |
| playerAnswers (menu) | Player answers | window, GM only | |

Kept on each player's own user: flag `new-player-guide.profile` (`dnd`, `foundry`, `likes`), `new-player-guide.scene` (`type`, `goal`) and `new-player-guide.pointerShown`.

## Requirements
- Foundry VTT v14, dnd5e 6.x
- usedtp Logger 1.16.0 or newer

## Errors and reports
Every error goes to usedtp Logger. The live self-test runs from usedtp Logger in the GM's browser.

## Install
Manifest URL: `https://github.com/usedtp/new-player-guide/releases/latest/download/module.json`

## Release
Bump `version` in module.json, add a `## x.y.z` entry to CHANGELOG.md, open a pull request. When "check / check" passes and it merges, the release workflow tags the version and attaches module.json and module.zip. Never delete or re-tag a release.
