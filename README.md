# Emberdeep

A pixel-art, top-down co-op roguelite with bullet-hell bosses. 1–4 players, nine heroes, six floors drawn from sixteen biomes, 28 bosses. Plain JavaScript: no build step. Enemies and bosses are pictures in `js/art/`; the rest of the art and all sound are made in code.

## Play
- **Solo or couch co-op:** open `index.html`.
- **Online:** run `node server.cjs` (Node 20+), open the printed address and choose Online co-op, then Host. Friends can enter an IP, IP:port or WebSocket URL. For a tunnel, run `ngrok http 5000` and share its HTTPS link. The server updates itself from `main` at every start (`NO_UPDATE=1` to skip). See [HOSTING.txt](HOSTING.txt).

Between runs everybody is in the tavern: walk about, talk to Nan at the bar and to whoever is at the tables, take over a hero, then use the stairs to descend.

## Layout
| Path | What it holds |
|---|---|
| `js/core.js`, `world.js`, `render.js`, `main.js` | engine: basics, simulation, drawing, main loop |
| `js/sprites.js`, `grain.js` | pixel art, and keeping everything at one pixel size |
| `js/biomes/<biome>/` | one folder per biome: `art`, `enemies`, `miniboss`, `boss-…`, `theme`, `rules` |
| `js/biomes/shared/` | what the biomes of a floor have in common |
| `js/art/*.png`, `js/art.js` | pictures of the enemies and bosses (one sheet per biome), the heroes and the people of the tavern, and where each one sits in its sheet. Edit a picture to change how something looks; the game adds the outline |
| `js/heroes/` | one file per hero, and what they share |
| `js/relics.js`, `morerelics.js`, `build.js`, `perks.js` | relics, their stars and fusions, ability infusions, the upgrade tree |
| `js/dungeon.js`, `js/rooms/`, `js/puzzles/` | floor generation, room logic, one file per puzzle |
| `js/tavern.js`, `people.js` | the tavern between runs, who is in it and what they say |
| `js/ui/`, `input.js`, `font.js`, `css/` | one file per screen, controls, letters |
| `js/scores.js`, `music.js`, `audio.js` | written tunes, the live band, sound effects |
| `js/net.js`, `relay.js`, `server.cjs`, `server/` | online play. The server sends all scripts as one file |
| `js/dev.js` | developer mode (Settings → Developer): damage keys, whole map, travel anywhere |
| `tools/` | tests and measuring tools (need Playwright and Chrome). `node tools/check.mjs` runs the checks |

`CLAUDE.md` says where to change what, and how to check it. `DESIGN.md`, `BOSSES.md` and `V2.md` describe the engine contract and design rules.
