# Changelog

## 0.13.0
- Use my own AI (story 8, optional). Off for every player until they turn it on in the module settings. Each player picks a provider: Anthropic (Claude), OpenAI (ChatGPT), Google (Gemini), or any service that speaks the OpenAI format at an address they type (OpenRouter, or AI on their own computer such as Ollama or LM Studio).
- Once on, the What could I do? panel has an "Ask my AI" button. It sends the same prompt as Copy for my AI and shows the answer in the panel, with a line saying which provider answered.
- The key and every other setting are kept in that player's own browser only: never a world setting, never sent to the GM or other players, never logged. The setup says each request goes to that provider and is billed to the player's own account.
- A wrong key, a refusal, a network failure or a missing setup shows one plain sentence; Copy for my AI still works, and the failure goes to usedtp Logger without the key.
- Browser calls checked from the build: Anthropic and Google allow them. OpenAI could not be reached from the build, so it is not yet checked.
- Live self-test: new "my-ai" part with 3 steps, using a fake provider and no real key (40 steps in all).
- All 10 stories of the design are now built.

## 0.12.0
- New "Copy for my AI" button in the What could I do? panel (story 6). It copies a ready prompt for the player's own AI app: their character (name, background, species, class, alignment, highest and lowest ability, backstory), the scene, their talking goal if any, their D&D and Foundry experience and what they enjoy, and the ask "Suggest 3 things my character might do, in character, using the 2024 rules".
- One line under the button says the text goes only to the AI app they paste it into. The module sends nothing anywhere.
- Live self-test: new "copy-ai" part with 2 steps (37 steps in all).

## 0.11.1
- Self-test fix, no change to what players see. In the live run on 0.10.0, the About me switch step could find the window that had just been saved (still on screen while it closed) instead of the new one, so it unticked the old box and saved the new window still ticked. The guide stayed off, which then failed the next two steps (hints shrinking in the ideas panel, and the Table habits button, which hides while the guide is off). The step now presses Save in the window it ticked and waits for each window to close; the two later steps turn the guide on first, so one failure can't knock them over.
- Live self-test: 35 steps.

## 0.11.0
- Last private tip for story 10, "Coach away from bad habits", same rules as the others: staying with the group. When a player's character token stays more than 60 feet from every other player character, out of combat, for 2 minutes, that player sees "Your character is far from the group. What brings them back to the others?" Moving back within 60 feet stops the clock.
- Story 10 is now built.
- Live self-test: the habits tips step checks the distance rule (35 steps in all).

## 0.10.0
- One more private tip (story 10), same rules as the others: staying with the scene. When other players' characters act 8 times while this player's character does nothing, that player sees "The scene is moving. What is your character doing right now?"
- Still not built (taught on the page only): the tip for staying with the group (a token far from the others).
- Live self-test: the habits tips step checks the new tip (35 steps in all).

## 0.9.0
- Two more private tips (story 10, "Coach away from bad habits"), same rules as the others: only that player sees it, once per session, each with its own switch.
  - Talking before fighting: the player's own attack while they target a friendly token.
  - Taking a chance: 3 Perception or Investigation checks in a row by that player, with no other act between.
- Still not built (taught on the page only): tips for staying with the group (far from the others) and staying with the scene (idle while others act).
- Live self-test: the habits tips step checks the two new tips (35 steps in all).

## 0.8.0
- New "Table habits" button on each player's guide buttons (story 10, "Coach away from bad habits"). It opens a "Good table habits" page with all 14 habits from the design, each as what to try (for example "Let the GM rule now and keep play moving. Note the question and look it up after the session.").
- Private tips for 3 habits the module can see, shown only to that player as a notification, never in chat, and at most once per habit per session:
  - Rolling in the open: the player makes their own roll private or blind.
  - Sharing the spotlight: 5 in-character lines, checks or uses in a row by that player out of combat, with no other player acting.
  - Failing well: the player's own character drops to 0 Hit Points.
- Each tip has its own switch in the module settings, set by each player for themselves. Players who enjoy socializing get at most one tip a session. A GM, or a player with the guide off, gets none.
- The first-session card now points to Table habits.
- Not built yet (taught on the page only): tips for talking before fighting, staying with the group, taking a chance and staying with the scene. Your turn in combat is left to Flight Plan.
- Live self-test: new "habits" part with 3 steps.

## 0.7.0
- New Turn off button on each player's guide buttons (story 7, "Fade and switch off"). It turns the New Player Guide off for that player only. While it is off nothing shows for them: no buttons, no ideas panel, no cards, no Build on it ideas, no questions on joining. They are told where to turn it back on.
- About me has a new box, "Turn the New Player Guide off". Players turn the guide back on there (Game Settings, Configure Settings, New Player Guide, About me). The choice is saved on the player's own account, so it follows them to any computer.
- When a player raises their answers in About me, the hints shrink at once, even with the ideas panel open: Foundry "lots" hides where to click, D&D "lots" gives the rule in one line, and the first-time arrow is not shown.
- Live self-test: new "switch-off" part with 3 steps.

## 0.6.0
- New "Build on it" idea (story 9, "Yes, and"). When another player's character does something out of combat (says something in character, makes an ability check or skill check, or uses an item or spell), the What could I do? panel shows one idea at the top for building on it: answer them in character for a chat line, the Help action (Advantage on their next try) for a check, or a detail that fits for an item or spell.
- Every Build on it idea starts "Yes, and" and accepts what the other player did. None questions, corrects or undoes it.
- After 3 in a row from the same player, the ideas stop until someone else acts, so a player is never just following one person. Acts in combat, the GM's own messages and monsters don't count. A GM never gets ideas.
- A player who said they are new to D&D gets one chat card, seen only by them, the first time: "Yes, and: accept what the other players add to the story, then build on it. No, but: if your character disagrees, offer another way forward instead of just saying no." (DMG 2024, chapter 2.)
- Live self-test: new "build-on" part with 5 steps, including real dnd5e checks and the 2024 Light spell on a test character, whispered to the GM and deleted after.

## 0.5.1
- Self-test fix, nothing changes for players: the step that checks the "It's a story, not a win" card shows in the player's chat timed out in a live run. It looked inside only the first chat log on the page, and Foundry can draw a new message somewhere else (the pop-up beside the sidebar). The step now waits for Foundry to draw the card wherever it shows it. The card itself was posted and whispered correctly in that run.

## 0.5.0
- New "It's a story, not a win" card. The first time a player joins with the module, they get one short chat card, seen only by them, that explains how play goes (from the 2024 Player's Handbook, Rhythm of Play): the DM describes the scene, you say what your character does, the DM tells you what happens. It ends: there is no winning, and failing a roll can make a better story.
- After that first session, the card comes back at most once per session, and only for players who said they are new to D&D in About me. A GM never gets it.
- On joining, the card comes after the About me questions, so a new player's first answer counts.
- Live self-test: new "story-card" part with 4 steps.

## 0.4.0
- Each idea in the What could I do? panel is now a button. Picking one narrows the panel, the way Flight Plan narrows a move: first the 2024 action (Influence, Search, Study, Utilize or Help, in plain words), then the check it usually needs (for example Charisma (Persuasion) or Wisdom (Insight)), then where to click on the character sheet when the DM asks for the roll.
- Every how-to ends with "Tell the GM what your character does." The guide never rolls for the player.
- Players who said they know Foundry well (lots) don't get the where-to-click step. Players who said they know D&D well (lots) get the rules as one line, like "Study: Intelligence (Investigation)."
- Ideas with no usual roll say so (Utilize: usually no roll; Help: your friend rolls with Advantage). A fighting idea points to Flight Plan's bar for the how.
- Back to ideas returns to the list.
- Live self-test: the "ideas" part has 4 more steps (10 in all).

## 0.3.1
- Fixed: the GM's "Player answers" entry and the players' "About me" entry were missing from the module's settings. Foundry refused the About me entry because it was not a Foundry window type, and that error stopped the GM's entry being added too. Both are added now, each on its own, so one can never take the other with it.
- Self-test: the About me reopen step now waits for the saved window to close and uses the new window. It had changed the answer in the old window while it was closing, so nothing was saved.
- Self-test: the scene steps now run even when a combat is going in the world. They count only their own test combat and leave the world's combat alone.

## 0.3.0
- New "What could I do?" button on each player's screen opens a panel of ideas for their own character in the current scene, best fit first.
- Talking: five ideas (learn what they want, win their trust, persuade, mislead, stay quiet and watch), with the player's goal shown if they typed one. Exploring: look around, study something, use or try something, help a friend (the Search, Study, Utilize and Help actions of the 2024 Player's Handbook).
- Each idea is written from the character sheet: background, species, class, alignment, and the highest and lowest ability, with the 2024 Player's Handbook's personality words for them (for example "You're a Sage with high Intelligence (curious). Your character might study something here before anyone touches it"). A good-aligned character is told a lie may not come easily.
- The backstory is quoted for the player to think from; with no backstory, ideas still work and one line suggests adding one. Items marked as 2014 rules on the sheet are never named.
- Fighting: the panel reminds the player it's a story, not a win, adds what their character might want from the fight, and has a Show Flight Plan's bar button. Flight Plan still runs the turn, so there is one combat screen.
- No character linked to the player: one line says how to pick theirs.
- Live self-test: new part "ideas" (6 steps) opens the panel from the dock and checks each scene against a test 2024 character.

## 0.2.0
- A large scene button on the left of each player's screen shows what's happening and opens three big choices: Talking, Exploring and Fighting (the three kinds of play in the 2024 Player's Handbook, Rhythm of Play). Players pick it themselves; the GM sets nothing. Before a first pick it glows and reads "Pick a scene".
- Picking Talking lets the player type an optional one-line goal, like "get past the guard". The button shows it.
- When a combat starts with one of the player's tokens in it, the button switches to Fighting on its own and the player is told once that Flight Plan's bar at the bottom of the screen shows what their character can do (or, without Flight Plan, to tell the GM on their turn). When the combat ends, the button goes back to the player's own pick.
- A player who said they are new to Foundry gets an arrow and one sentence pointing at the scene button, the first time only.
- Live self-test: new part "scene" drives the real button and choices, starts a combat on a hidden test scene with a test character, and checks Fighting and the way back.

## 0.1.0
- First release. When a player first joins a world with the module on, a short About me window asks how much D&D they have played, how much they have used Foundry (new, played a bit, played lots), and what they enjoy most: up to 2 of the 8 kinds of play in the 2024 Dungeon Master's Guide (acting, exploring, fighting, making things happen, optimizing, problem-solving, socializing, storytelling).
- Players can change their answers any time from the About me button on the left of their screen, or from the module's settings. Later saves nothing and asks again next time.
- The GM is never asked. The GM's module settings have a read-only Player answers window showing what each player answered.
- A player who picks socializing gets light hints that never push them to act, as the 2024 Dungeon Master's Guide advises. Hints themselves arrive in later releases.
- Errors go to usedtp Logger. Live self-test "about-me" drives the real window as the GM's own user and puts the GM's answers back afterwards.
