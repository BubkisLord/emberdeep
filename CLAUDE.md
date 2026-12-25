# Working on Emberdeep

Pixel-art co-op roguelite. Plain JavaScript: classic scripts, no build step, everything hangs off the global `G`.
`DESIGN.md` is the engine contract (what runs on the host, what on every machine, how fights must read). Read its hard rules before touching play.

## Where things are
`index.html` lists every script in load order. A new file must be added there, after the files it uses.

| To change… | Go to |
|---|---|
| a boss | `js/biomes/<biome>/boss-<name>.js`: helpers and art first, the boss definition with its phases and moves last |
| an enemy or miniboss | `js/biomes/<biome>/enemies.js`, `miniboss.js` (floor 1 has both in `enemies.js`) |
| a biome's floor, walls, barriers, big floor pieces | the picture `js/art/ground_<biome>.png`; where each sits in it: `js/ground-art.js`; how they are laid: `js/ground.js` |
| a biome's pits, hazards, props, scenery | `art.js`; which enemies, props and bosses it uses: `theme.js`; its special rule and usable objects: `rules.js` |
| what the biomes of a floor share | `js/biomes/shared/floor1.js` … `floor4.js`, `floors5-6.js`; the rule engine: `shared/rules.js` |
| how an enemy or boss looks | the picture `js/art/<biome>.png`; where each sits in it: `js/art.js` |
| a hero (attack, second attack `alt`, abilities, variants) | `js/heroes/<hero>.js`; shared: `toolkit.js`, `art.js`, `newcomers.js` |
| how a hero, a weapon or somebody in the tavern looks | the pictures `js/art/heroes.png` (portraits too), `js/art/people.png`; where each sits in them: the end of `js/art.js` |
| an ability's icon | the picture `js/art/icons.png`, 18×18 each; where each sits in it: `icons` in `js/art.js` |
| relics, stars and fusions, upgrades | `js/relics.js`, `morerelics.js`; `build.js`; `perks.js` |
| rooms, elites, shop, shrines, waves | `js/rooms/` |
| a puzzle | `js/puzzles/<puzzle>.js`, helpers in `common.js` |
| menus and the display in play | `js/ui/<screen>.js`, `css/ui.css`; the frame around all menus: `menus.js`, `materials.js` |
| your health | the picture `js/art/vial.png`; how it moves: `js/ui/vial.js`; friends' and small screens' bars: `js/ui/plate.js` |
| full screen; the home screen icon and name | `js/ui/fullscreen.js`; `js/art/app.webmanifest`, `js/art/app*.png` |
| the tavern | `js/tavern.js`, what people say: `js/people.js` |
| players, enemies, bullets, strikes, damage | `js/world.js` |
| drawing a frame; sprites; whole-pixel drawing | `js/render.js`; `js/sprites.js`; `js/grain.js` |
| music and sounds | `js/scores.js` (written tunes), `music.js` (the player), `audio.js` |
| online play | `js/net.js`; the server: `server.cjs`, `server/` |

To find anything by name, search for its id: `grep -rn "'sewers_slurry'" js`. Ids start with the biome (`sewers_`), or `h_` heroes, `r_` relics, `d_` rooms, `z_` puzzles, `bm_` biome rules.

## How files share code
Each file is one `{ … }` block, so its names are its own. What a group of files shares goes through `G.kits.<group>`:
the file that defines a helper lists it in `Object.assign(kit, { … })` at its end; a file that needs it takes it from `kit` at the top.
Something defined in a later file, or that changes, is written `kit.name` where it is used.

## Style
- Prettier lays the code out (`.prettierrc.json`): `prettier --write <files>`. One statement per line; no comma chains, no `a && b()` as a statement.
- New code gets names that say what they hold. Older code uses short ones; the usual meanings: `e` enemy, `p` player, `o` object or options, `c`/`ctx` canvas, `px` pixel pen, `D` = `e.data`, `A` the arena, `G.R` the random generator, `T` tile types. Rename when you work on a function, not across the game.
- A comment says why, on its own line above the code.
- `G.paint` functions run later, when the sprite is first drawn: they must not depend on anything that changes.

## Checking
```bash
node tools/check.mjs quick   # layout, mistakes, developer mode: after every change
node tools/check.mjs         # everything: before a push (about 80 s)
```
- See it: `node tools/shot.mjs out.png "<js>"` (see Testing in `DESIGN.md`), then look at the picture.
- Balance: `node tools/playtest.mjs --boss <id> --cls warden,shade --seeds 2 --skill good`.
- A clean-up that should change nothing: `node tools/fingerprint.mjs before.json`, change, `… after.json`, then `node tools/fingerprint.mjs before.json after.json`. `--part 1/4` … `4/4` at the same time is quicker.
- A player's error says `game.js:12345`? `node server/bundle.cjs 12345` gives the file and line.

`main` is live: every server updates itself from it at its next start.
