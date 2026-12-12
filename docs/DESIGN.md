# New player guide module: epic and stories

Design by Mick Kitor, 2026-12-12. Same framework as the other usedtp modules (usedtp Logger, self-tests, 2024 rules only).

## Status
| Story | Status |
|---|---|
| 1. Tell the module about me | Built, 0.1.0 |
| 2. Pick my scene | Built, 0.2.0 |
| 3. What could my character do? | Built, 0.3.0 |
| 4. How do I do it? | Built, 0.4.0 |
| 5. It's a story, not a win | Built, 0.5.0 |
| 6. Copy for my AI | Built, 0.12.0 |
| 7. Fade and switch off | Built, 0.7.0 |
| 8. Use my own AI (optional) | Built, 0.13.0: Anthropic, OpenAI, Google and any OpenAI-format service. Browser calls checked for Anthropic and Google; OpenAI not checked (unreachable from the build) |
| 9. Yes, and | Built, 0.6.0 |
| 10. Coach away from bad habits | Built, 0.8.0 to 0.11.0: page, first-session card line, private tips for all 7 habits the module can see (hidden dice, spotlight, 0 Hit Points, attacks while a friendly token is targeted, 3 Perception or Investigation checks in a row, idle while others act 8 times, over 60 feet from the group for 2 minutes) |

All 10 stories are built.

## Epic brief
- **Problem at the table:** new players freeze at the moment the PHB calls "the players describe what their characters do". They don't know what their character would do, which rule covers it, or which Foundry button does it. Many also think the goal is to win.
- **Who it is for:** players new to D&D, new to Foundry, or both. Not the GM: the GM sets nothing and does nothing.
- **What success looks like:** a new player can answer "what does my character do now?" on their own, in any scene, and then do it in Foundry without asking. Hints fade as they learn.
- **Core message:** D&D is about telling a story together, not winning. Prompts always start from who the character is.
- **Rules sources:** PHB 2024, Rhythm of Play (the three-step play loop and the three kinds of scene: talking, exploring, fighting), Social Interaction, Exploration, the Influence, Search, Study, Utilize and Help actions, and Describe Appearance and Personality (personality from ability scores, alignment and backstory; the 2024 PHB has no ideals, bonds or flaws). DMG 2024, Know Your Players (8 kinds of player), Running Social Interaction (a talking scene usually has a goal) and Running Exploration.
- **Out of scope for the first release:** anything the GM has to run; moving the roll-lessons combat tips into this module.

## Design decisions (Mick, Dec 12)
- Players pick the scene themselves. The choice must be very obvious on screen. Combat switches on by itself from the combat tracker.
- Skill level questions at first login: fine as proposed.
- Prompts come from a built-in library filled in from the character sheet. Players can also copy a ready prompt into their own AI app, or, if they choose, connect their own AI from one of several providers. Optional, never required.
- Collaborative storytelling: the module teaches "Yes, and" (take what another player gives and build on it) and steers players away from "well actually" (blocking or correcting what others add). The DMG 2024 names "Yes, and" as a cornerstone of improvising, with "No, but" (offer an alternative) as its partner.
- Bad player habits: the module coaches players away from the common problem-player habits in the table below. Coaching is private to that player, worded as "try this" and never as blame.
- Layout like flight-plan: the big picture first, then narrow down to the how.

## Stories

### 1. Tell the module about me (size S)
As a new player, when I first join a world with the module on, I want to answer a few quick questions, so that hints fit what I already know and what I enjoy.
- Given a player who has never answered, when they join, then a short window asks: D&D experience (new, some, lots), Foundry experience (new, some, lots), and which kinds of play they enjoy, picking up to 2 of the DMG's 8 (acting, exploring, fighting, making things happen, optimizing, problem-solving, socializing, storytelling).
- Given answers saved, when the player reopens the window from the module's button, then they can change any answer.
- Given a player who picked socializing, then hints stay light and never push them to act (DMG advice).
- Given a GM, when they open the module's settings, then they can see each player's answers.

### 2. Pick my scene (size S)
As a new player, when I'm not sure what's happening, I want one obvious choice of talking, exploring or fighting, so that I get the right ideas.
- Given a player not in combat, then a large, always-visible button on their screen shows the current scene type and opens three big choices: Talking, Exploring, Fighting.
- Given a combat starts with the player's token in it, then the module sees it by itself, sets the scene to Fighting and hands the player over to flight-plan. When combat ends, the scene goes back to what it was before.
- Given a player picks Talking, then they can type an optional one-line goal, like "get past the guard".
- Given a player new to Foundry, then the first time, the button is pointed out with a short arrow and one sentence.

### 3. What could my character do? (size M)
As a new player, when I open the panel, I want ideas that come from who my character is, so that I play a story and not a game to win.
- Given the Talking scene, then the panel shows 3 to 5 big-picture ideas, such as learn something, win trust, persuade, mislead, or stay quiet and watch, each written for this character.
- Given the Exploring scene, then the ideas cover look around, study something, use or try something, and help a friend.
- Given the Fighting scene, then the panel opens flight-plan's combat planner for the player, which already shows goals first and then the how. This module adds only the story reminder and the character-based ideas on top, so there is one combat screen, not two.
- Each idea reads the sheet: class, species, background, alignment, the highest and lowest ability scores, and the backstory text. Example shape: "You're a Sage with high Intelligence. Your character might study the carving before anyone touches it."
- Given a sheet with no backstory, then ideas still work from class, background and abilities, and one line suggests adding a backstory.
- Every idea follows the 2024 rules and never names a 2014 option.

### 4. How do I do it? (size M)
As a new player, when I pick an idea, I want to see the rule and the button, so that I can actually do it in Foundry.
- Given an idea picked, then the panel narrows, flight-plan style: first the 2024 action (for example Influence or Search), then the check it usually needs (for example Charisma (Persuasion) or Wisdom (Insight)), then where to click on the character sheet.
- Given Foundry experience is lots, then the where-to-click step is hidden.
- Given D&D experience is lots, then the rules step shows one line only.
- It always ends with "Tell the GM what your character does". The module never rolls for the player.

### 5. It's a story, not a win (size S)
As a new player, I want a gentle reminder of what the game is about, so that I relax and play my character.
- Given the first session with the module, then one short card explains: the DM describes, you say what your character does, the DM tells you what happens. Failing a roll can make a better story.
- Given later sessions, then the reminder shows at most once per session, and only to players whose D&D experience is new.

### 6. Copy for my AI (size S)
As a player who uses an AI app, I want a ready-made prompt, so that my own AI can coach me.
- Given the panel open, then a "Copy for my AI" button copies a prompt with: the character summary, the scene type, the player's goal if any, their experience and preferences, and the ask "Suggest 3 things my character might do, in character, using the 2024 rules".
- The button shows one line telling the player that the text goes to whichever AI they paste it into.
- The module itself never sends anything anywhere.

### 7. Fade and switch off (size S)
- Given a player turns the guide off, then nothing shows until they turn it back on.
- Given a player raises their experience answers, then the hints shrink as stories 1 and 4 describe.

### 8. Use my own AI (optional, size M)
As a player who has an AI account, I want ideas from my own AI right in the panel, so that I don't have to copy and paste.
- Given the module installed, then this is off for every player until that player turns it on. Nothing else in the module needs it.
- Given a player turns it on, then they pick a provider: Anthropic (Claude), OpenAI (ChatGPT), Google (Gemini), or any service that speaks the OpenAI format at an address they type, which covers OpenRouter and AI running on their own computer such as Ollama or LM Studio.
- The player's key is saved only in their own browser. It is never a world setting, never sent to the GM or other players, and never written to logs.
- Given the panel open, when the player presses "Ask my AI", then the module sends the same prompt as story 6 and shows the answer in the panel, with a line saying which provider answered.
- Given the provider refuses, the key is wrong, or the network fails, then the player sees one plain sentence, the copy button still works, and the error goes to usedtp Logger without the key.
- One line in the setup says each request goes to that provider and is billed to the player's own account.
- Self-tests use a fake provider, never a real key.
- Open question for the build: whether each provider allows calls straight from a browser. Test each one; a provider that blocks it is left out of the list, and the copy button covers it.

### 9. Yes, and (size M)
As a new player, when another player's character does something, I want an idea for how my character can build on it, so that we tell one story together instead of competing.
- Given another player's character acts out of combat (a chat message in character, an ability check, or an item or spell used), then this player's panel shows one "Build on it" idea: react in character, help (the Help action), or add a detail that fits.
- Every Build on it idea accepts what the other player did. None of them questions, corrects or undoes it.
- Given a player is new to D&D, then the first time, one card explains "Yes, and": accept what others add and build on it. It also explains "No, but": if your character disagrees, offer another way forward instead of just saying no.
- Given the same player gets Build on it ideas for 3 actions in a row from the same other player, then it stops for that player until someone else acts, so it never turns into following one person.

### 10. Coach away from bad habits (size M)
As a new player, I want gentle tips when I slip into a habit that spoils the game for others, so that I learn good table manners without being told off in front of everyone.

Rules for every tip:
- Only that player sees it. The GM and other players never see it.
- One tip per habit per session at most, worded as what to try, never as what they did wrong.
- Players can turn tips off. Players who picked socializing as what they enjoy get fewer tips (DMG advice not to push them).
- Where the module can't see the habit, it teaches it once in the first-session card and in a "Good table habits" page, with no nudges.

| Habit | What it looks like | What the module can see | Tip it gives |
|---|---|---|---|
| Main character, spotlight hog | Takes most of the turns out of combat; others wait | Many checks and in-character messages from one player while others have none | "Your character has had a lot of the scene. Ask another character what they do." |
| Backseat player | Tells other players what their characters should do | Can't see speech | Taught only: suggest, then let them choose |
| Well actually, blocker | Corrects or shuts down what others add to the story | Can't see speech | Taught with Yes, and (story 9) |
| Rules lawyer | Stops play to argue rules | Can't see speech | Taught only: note it, check it after the session, let the GM rule now |
| Murderhobo, "that's what my character would do" | Attacks or robs anyone, ignores the story | Attacks on tokens marked friendly or neutral | "That person was friendly. What else could your character try first?" |
| Lone wolf | Splits from the party, works against them | Token far from every other player token for a long stretch out of combat | "Your character is on their own. How could they help the group?" |
| Exploiting the rules | Hunts loopholes that spoil others' fun | Can't judge intent | Taught only. Optimizing your character is fine; the DMG counts it as one of the 8 kinds of play |
| Metagaming | Uses player knowledge the character doesn't have | Can't see speech | Taught only: "What does your character know?" |
| Indecisive, turn staller | Takes ages on their turn | Turn time in combat | Handed to flight-plan, which already narrows the choices |
| Overly cautious | Checks every flagstone for traps | Many Search checks in a row with nothing found | "Bold choices make good stories. What would your character risk?" |
| Distracted, disengaged | Phone out, misses cues | Long idle time while others act | "Here's what just happened in the scene, and an idea for your character." |
| Sore loser | Sulks after a failed roll or a loss | Failed checks or a character dropped to 0 HP | "Failing can make the best stories. How does your character react?" |
| Hidden dice | Rolls privately so others can't see | Rolls set to private or blind by a player | "Rolls are more fun in the open. Try the public roll mode." |
| Ignoring the hook | Refuses the adventure the GM set up | Can't judge intent | Taught only: give your character a reason to go along |

All checks for this story use the 2024 rules and can each be switched off in the module settings.

## Edge cases for every story
No character assigned to the player; a character with an empty sheet; two characters owned by one player; player without permission on a token; unlinked token; 2014 item on the sheet; GM logged in as a player; scene change while the panel is open; module off.

## Testing
Every check above becomes a self-test step that creates its own test character and scene, plus Node tests. Nothing for Mick to check by hand. The new module joins his one Foundry run.

## Rough cost to build
About $65 to $110 for all 10 stories, as an estimate.

## Later, not in the first release
- Move the roll-lessons combat tips into this module.

## Sources
- PHB 2024, chapter 1: Rhythm of Play, Social Interaction, Exploration, Describe Appearance and Personality.
- DMG 2024, chapter 2: Know Your Players, Running Social Interaction, Running Exploration, Improvising Answers ("Yes, and" and "No, but"), Sharing the Spotlight, Overly Cautious Players, Rules Discussions, Character Knowledge, Antisocial Behavior, Players Exploiting the Rules, Player Die Rolling, The Social Contract of Adventures.
- How to deal with problem players (StartPlaying): https://startplaying.games/blog/posts/how-to-deal-with-problem-players-in-dungeons-dragons
- Problem players (Gnome Stew): https://gnomestew.com/problem-players/
- How to deal with problem players in D&D (Dice Dragons): https://www.dicedragons.co.uk/blogs/tabletop-tips/how-to-deal-with-problem-players-dnd
