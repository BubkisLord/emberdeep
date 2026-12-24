// Rootbound Ruins — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const kit = G.kits.floor1;
  const { rootruinDecor, fixLights, M, tiles } = kit;

  G.themes.rootruin = {
    id: 'rootruin',
    coverMin: 0.5,
    name: 'Rootbound Ruins',
    subtitle: 'What grew over the walls is still hungry.',
    floor: 1,
    f1: true,
    fixEvery: 7,
    void: '#0a1006',
    edge: 'rgba(200,220,110,.22)',
    dark: 0.2,
    darkCol: '#120c02',
    sight: 150,
    tiles: tiles('rootruin', 'rootruin_snare', 'rootruin_sun'),
    decor: rootruinDecor,
    decorDensity: 16,
    props: [
      { type: 'rootruin_pot', weight: 5 },
      { type: 'rootruin_pillar', weight: 2 },
      { type: 'rootruin_bloom', weight: 2 },
    ],
    enemies: ['rootruin_cadet', 'rootruin_snapdragon', 'rootruin_rootcaller', 'rootruin_moth', 'rootruin_idol'],
    boss: 'rootruin_oakenhart',
    bosses: ['rootruin_oakenhart', 'rootruin_quill'],
    miniboss: 'rootruin_thistle',
    hazardStyle: { haz: 0.6, spec: 0.7, pit: 0.4, low: 0.7 },
    music: { root: 50, scale: 'lydian', bpm: 100, mood: 'crypt' },
    lights: fixLights(48),
    ...M.rootruin,
  };
}
