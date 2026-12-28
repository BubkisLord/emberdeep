// The Sleeping Court — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const TAU = Math.PI * 2;
  const { sin, cos, floor } = Math;
  const kit = G.kits.floor6;
  const { oval, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook, find } = kit;
  const { N } = G.kits.court;

  // the pits: the ballroom below, far down, where the candles of the last dance are still burning
  const below = wrapCanvas(256, (x, n) => {
    const R = G.rng('ballroom');
    const px = G.pen(x);
    x.fillStyle = '#0a0610';
    x.fillRect(0, 0, n, n);
    // the chequered floor down there, at a slant
    for (let y = 0; y < n; y += 8) {
      for (let i = 0; i < n; i += 16) {
        px((i + y) % n, y, 8, 8, (i / 16 + y / 8) % 2 ? '#140a14' : '#1c1018');
      }
    }
    for (const [a, b, r] of [
      [64, 72, 28],
      [190, 180, 36],
    ]) {
      oval(px, a, b, r, r * 0.5, '#2a1a14', 0, 1);
      for (let i = 0; i < 10; i++) {
        const q = (i / 10) * TAU;
        px(a + cos(q) * r - 1, b + sin(q) * r * 0.5 - 2, 2, 3, '#5a3a20');
        px(a + cos(q) * r - 1, b + sin(q) * r * 0.5 - 4, 2, 2, R.chance(0.5) ? '#ffb040' : '#c48030');
      }
    }
  });
  // HAZ: candles knocked over, their wax still molten: stand in it too long and it burns
  // SPEC: the polished ballroom floor, so smooth that you slide on it
  G.themes.court = {
    id: 'court',
    name: 'The Sleeping Court',
    subtitle: 'Hush. They are all still here.',
    floor: 6,
    void: '#0a0610',
    dark: 0.42,
    darkCol: '#08040c',
    sight: 124,
    tiles: { pit: 'court_pit', haz: 'court_haz', spec: 'court_spec', crack: 'court_crack', door: 'court_door' },
    props: [
      { type: 'court_cand', weight: 5 },
      { type: 'court_chair', weight: 3 },
      { type: 'court_vase', weight: 3 },
    ],
    enemies: ['court_courtier', 'court_page', 'court_dog', 'court_guard', 'court_sheet'],
    miniboss: 'court_butler',
    boss: 'court_king',
    bosses: ['court_king', 'court_nanny'],
    hazardStyle: { haz: 0.5, spec: 0.55, pit: 0.6, low: 0.75 },
    music: { root: 45, scale: 'harmonic', bpm: 76, mood: 'court' },
    onTile(p, t, m, dt) {
      if (t === T.HAZ) {
        p._wax = G.time - (p._waxAt || 0) > 0.15 ? 0 : (p._wax || 0) + (dt || 1 / 60);
        p._waxAt = G.time;
        if (p._wax > 0.45) {
          p._wax = -0.5;
          G.damagePlayer(p, 1, 'molten wax');
        }
      } else if (t === T.SPEC) p.slip = 0.93;
    },
    drawTile(c, x, y, t) {
      if (t !== T.HAZ) return false;
      c.drawImage(G.sprites.court_haz.frames[floor(G.time * 4 + x * 3 + y) % 2], x * 16, y * 16);
      return true;
    },
    drawUnder(c) {
      emblem(c, 'court_emblem', 0.75);
      blitPit(c, [[below, 0.7, 0, 0]]);
    },
    update(dt) {
      camStep(dt);
      // dust motes, very slow, and now and then a feather from the pillows
      ambient(8, dt, (x, y) =>
        G.part({
          x,
          y,
          vx: rf(-3, 3),
          vy: rf(1, 4),
          life: rf(2, 3.5),
          col: G.R.pick([N.du, N.dl, N.sh]),
        }),
      );
    },
    drawOver(c) {
      drawTalk(c);
    },
    lights: () => {
      const b = find('court_king');
      return b ? [{ x: b.x, y: b.y - 60, r: 40 + sin(G.time * 2) * 4 }] : [];
    },
  };
  hook('court');
}
