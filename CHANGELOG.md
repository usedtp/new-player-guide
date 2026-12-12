# Changelog

## 0.1.0
- First release. When a player first joins a world with the module on, a short About me window asks how much D&D they have played, how much they have used Foundry (new, played a bit, played lots), and what they enjoy most: up to 2 of the 8 kinds of play in the 2024 Dungeon Master's Guide (acting, exploring, fighting, making things happen, optimizing, problem-solving, socializing, storytelling).
- Players can change their answers any time from the About me button on the left of their screen, or from the module's settings. Later saves nothing and asks again next time.
- The GM is never asked. The GM's module settings have a read-only Player answers window showing what each player answered.
- A player who picks socializing gets light hints that never push them to act, as the 2024 Dungeon Master's Guide advises. Hints themselves arrive in later releases.
- Errors go to usedtp Logger. Live self-test "about-me" drives the real window as the GM's own user and puts the GM's answers back afterwards.
