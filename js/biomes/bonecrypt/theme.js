// Bonecrypt — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const kit = G.kits.floor1;
  const { bonecryptDecor, fixLights, M, tiles } = kit;

  G.themes.bonecrypt = {
    id: 'bonecrypt',
    coverMin: 0.6,
    name: 'Bonecrypt',
    subtitle: 'The dead do not lie still here.',
    floor: 1,
    f1: true,
    fixEvery: 6,
    void: '#0a0710',
    edge: 'rgba(190,150,210,.2)',
    dark: 0.48,
    darkCol: '#0a0418',
    sight: 104,
    tiles: tiles('bonecrypt', 'bonecrypt_spikes', 'bonecrypt_grave'),
    decor: bonecryptDecor,
    decorDensity: 11,
    props: [
      { type: 'bonecrypt_urn', weight: 5 },
      { type: 'bonecrypt_brazier', weight: 2 },
      { type: 'bonecrypt_tomb', weight: 2 },
    ],
    enemies: [
      'bonecrypt_rattler',
      'bonecrypt_candlewick',
      'bonecrypt_thurifer',
      'bonecrypt_sexton',
      'bonecrypt_pallbearer',
    ],
    boss: 'bonecrypt_maestro',
    bosses: ['bonecrypt_maestro', 'bonecrypt_ottoline'],
    miniboss: 'bonecrypt_ribald',
    hazardStyle: { haz: 0.8, spec: 0.5, pit: 0.35, low: 0.6 },
    music: { root: 45, scale: 'harmonic', bpm: 96, mood: 'crypt' },
    lights: fixLights(56),
    ...M.bonecrypt,
  };
}
