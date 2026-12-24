// Drowned Sewers — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const kit = G.kits.floor1;
  const { sewersDecor, fixLights, M, tiles } = kit;

  G.themes.sewers = {
    id: 'sewers',
    coverMin: 0.56,
    name: 'Drowned Sewers',
    subtitle: 'Something large moves under the water.',
    floor: 1,
    f1: true,
    fixEvery: 6,
    void: '#030e0d',
    edge: 'rgba(110,220,190,.2)',
    dark: 0.38,
    darkCol: '#01100f',
    sight: 116,
    tiles: tiles('sewers', 'sewers_toxic', 'sewers_current'),
    specDir: true,
    decor: sewersDecor,
    decorDensity: 11,
    props: [
      { type: 'sewers_barrel', weight: 5 },
      { type: 'sewers_jar', weight: 3 },
      { type: 'sewers_valve', weight: 1 },
    ],
    enemies: ['sewers_ratling', 'sewers_gulper', 'sewers_slurry', 'sewers_brolly', 'sewers_manhole'],
    boss: 'sewers_toadking',
    bosses: ['sewers_toadking', 'sewers_sluice'],
    miniboss: 'sewers_siphon',
    hazardStyle: { haz: 0.55, spec: 0.9, pit: 0.3, low: 0.45 },
    music: { root: 43, scale: 'dorian', bpm: 104, mood: 'drip' },
    lights: fixLights(44),
    ...M.sewers,
  };
}
