# Emberdeep

A pixel-art, top-down co-op roguelite with bullet-hell bosses. 1–4 players, nine heroes, four floors drawn from twelve biomes, 24 bosses. Plain JavaScript: no build step, and all art and sound are made in code.

## Play
- **Solo or couch co-op:** open `index.html`.
- **Online:** run `node server.cjs` (Node 20+), open the printed address and choose Online co-op, then Host. It updates itself from `main` at every start (`NO_UPDATE=1` to skip). See [HOSTING.txt](HOSTING.txt).

Between runs everybody is in the tavern: walk about, talk to Nan at the bar and to whoever is at the tables, take over a hero, then use the stairs to descend.

## Layout
| Path | What it holds |
|---|---|
| `js/grain.js` | keeps everything drawn in play at one pixel size |
| `js/core.js`, `world.js`, `render.js`, `main.js` | engine: simulation, drawing, main loop |
| `js/heroes.js`, `newcomers.js`, `relics.js`, `perks.js` | hero kits and variants, relics, the upgrade tree |
| `js/build.js` | relic stars, fusions and the forge, ability infusions |
| `js/biomes.js` | per-biome rules, usable objects and events |
| `js/dungeon.js`, `rooms.js`, `puzzles.js` | floor generation, room logic, puzzles |
| `js/floors/` | biomes, enemies and bosses |
| `js/lore.js`, `talk.js`, `story.js`, `finale.js` | story (spoilers) |
| `js/tavern.js` | the tavern between runs: the room, who is in it, walking and talking |
| `js/net.js`, `join-code.js`, `server.cjs`, `server/` | online play |
| `js/scores.js`, `music.js` | the soundtrack: written tunes, and the live band that times them to the attacks |
| `js/dev.js` | developer mode (Settings → Developer): damage keys, whole map, travel anywhere |
| `js/ui.js`, `input.js`, `font.js`, `audio.js`, `css/` | interface, controls, sound effects |
| `tools/` | headless test tools (need Playwright and Chrome) |

`DESIGN.md`, `BOSSES.md` and `V2.md` describe the engine contract and design rules.
