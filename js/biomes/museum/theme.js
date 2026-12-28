// The Specimen Hall — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const { sin, floor } = Math;
  const kit = G.kits.floor5;
  const { drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook, find } = kit;
  const shared = G.kits.museum;
  const { N } = shared;

  // the pits: a cellar of crates and jars going down into the dark
  const cellar = wrapCanvas(256, (x, n) => {
    const R = G.rng('cellar');
    const px = G.pen(x);
    x.fillStyle = '#080506';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 70; i++) {
      const a = R.i(10, n - 30);
      const b = R.i(10, n - 30);
      const w = R.i(10, 22);
      px(a, b, w, w - 4, R.pick(['#140c0a', '#1a100c', '#120a0a']));
      px(a, b, w, 1, '#241610');
    }
    for (let i = 0; i < 30; i++) {
      const a = R.i(10, n - 10);
      const b = R.i(10, n - 10);
      px(a, b, 4, 6, '#1a2008');
      px(a + 1, b + 1, 1, 4, '#2e3a10');
    }
  });
  // ---------- theme. HAZ = glass floor panels over the pinned collection: stand on one too long and it gives. SPEC = spilt preserving fluid
  G.themes.museum = {
    id: 'museum',
    name: 'The Specimen Hall',
    subtitle: 'It never stopped collecting.',
    floor: 5,
    void: '#0c0808',
    dark: 0.34,
    darkCol: '#0c0608',
    sight: 132,
    tiles: { pit: 'museum_pit', haz: 'museum_haz', spec: 'museum_spec', crack: 'museum_crack', door: 'museum_door' },
    props: [
      { type: 'museum_jarp', weight: 5 },
      { type: 'museum_dome', weight: 3 },
      { type: 'museum_crate', weight: 3 },
    ],
    enemies: ['museum_moth', 'museum_jar', 'museum_hound', 'museum_ghost', 'museum_beetle'],
    miniboss: 'museum_bear',
    boss: 'museum_fell',
    bosses: ['museum_fell', 'museum_lace'],
    hazardStyle: { haz: 0.5, spec: 0.55, pit: 0.5, low: 0.8 },
    music: { root: 43, scale: 'harmonic', bpm: 92, mood: 'museum' },
    onTile(p, t, m, dt) {
      if (t === T.HAZ) {
        // the glass takes your weight for a moment, then cracks under you
        p._glass = G.time - (p._glassAt || 0) > 0.15 ? 0 : (p._glass || 0) + (dt || 1 / 60);
        p._glassAt = G.time;
        if (p._glass > 0.5) {
          p._glass = -0.6;
          G.damagePlayer(p, 1, 'a glass floor, giving way');
          G.sfx('shatter', p.x, p.y);
        }
      } else if (t === T.SPEC) p.slowMul = 0.72;
    },
    drawTile(c, x, y, t) {
      if (t !== T.HAZ) return false;
      // a panel somebody is standing on shows its crack
      const lp = G.players.find(p => !p.dead && floor(p.x / 16) === x && floor(p.y / 16) === y);
      c.drawImage(G.sprites.museum_haz.frames[lp ? 1 : 0], x * 16, y * 16);
      return true;
    },
    drawUnder(c) {
      emblem(c, 'museum_emblem', 0.75);
      blitPit(c, [[cellar, 0.75, 0, 0]]);
    },
    update(dt) {
      camStep(dt);
      // dust in the lamplight
      ambient(9, dt, (x, y) =>
        G.part({ x, y, vx: rf(-4, 4), vy: rf(2, 6), life: rf(1.5, 3), col: G.R.pick(['#8a7a60', '#5a4a3a', N.bone]) }),
      );
    },
    drawOver(c) {
      drawTalk(c);
    },
    lights: () => {
      const b = find('museum_lace');
      return b ? [{ x: b.x, y: b.y - 16, r: 60 + sin(G.time * 3) * 6 }] : [];
    },
  };
  hook('museum');
}
