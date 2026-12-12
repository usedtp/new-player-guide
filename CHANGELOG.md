# Changelog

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
