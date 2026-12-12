# last-lantern-line

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ngadukun/last-lantern-line/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ngadukun/last-lantern-line/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**THE LAST LANTERN LINE** — an original roguelike deckbuilder. You keep the sky-tram that ferries bottled starlight across a drowned, fog-choked archipelago; at every stop, fog-wraiths board to snuff your lanterns. Ride a branching 15-stop route (battles, elites, rest stops, shops, mystery events, treasure, and the Fog Mother terminus), fight turn-based card battles against enemies whose intents are telegraphed above their heads, draft 1 of 3 cards after each fight, earn relics and potions, upgrade at rest stops, and build a deck that can survive the terminus.

- 28 original cards (attacks, skills, powers) with rarities, upgraded "+" versions, and Exhaust / Fading / Innate keywords
- Statuses that combine: Burn, Dazzle, Exposed, Might, Ward; Block that expires, 3 Energy a turn, a fanned hand of 5
- 10 enemy types with distinct intent patterns, 2 elites, and a two-phase boss — all art drawn as layered SVG, all sound synthesized with WebAudio (M to mute)
- Seeded runs (`?seed=12345`), keyboard + mouse (keys 1–5 select a card, Space ends the turn), zero network, zero external assets

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a desktop browser
```

Hand-in program (Node 22): `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
