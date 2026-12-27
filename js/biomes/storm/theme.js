// The Thunderhead — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { sin, cos, floor } = Math;
  const kit = G.kits.floor5;
  const {
    paint,
    oval,
    poly,
    area,
    find,
    phase,
    drawTalk,
    camStep,
    ringLine,
    blitPit,
    emblem,
    wrapCanvas,
    ambient,
    hook,
  } = kit;
  const shared = G.kits.storm;
  const { N, big, rodsOf, loomShade, loom, flash } = shared;

  const murk = wrapCanvas(256, (x, n) => {
    const R = G.rng('murk');
    const px = G.pen(x);
    x.fillStyle = '#0a0818';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) {
      const a = R.i(34, n - 34);
      const b = R.i(20, n - 20);
      const r = R.i(10, 28);
      px.ell(a, b, r, r * 0.5, R.pick(['#141028', '#1c1838', '#262048']));
      px.ell(a - 3, b - 3, r * 0.7, r * 0.3, R.pick(['#1c1838', '#262048', '#342c5c']));
    }
  });
  // ---------- theme. HAZ = copper gratings that go live a patch at a time
  const live0 = (x, y) => (G.time * 0.9 + (((x >> 2) * 7 + (y >> 2) * 13) % 10) * 0.32) % 3.2;
  G.themes.storm = {
    id: 'storm',
    name: 'The Thunderhead',
    subtitle: 'The storm was buried alive.',
    floor: 5,
    void: '#0c0a16',
    dark: 0.42,
    darkCol: '#07041a',
    sight: 122,
    tiles: { pit: 'storm_pit', haz: 'storm_haz', spec: 'storm_spec', crack: 'storm_crack', door: 'storm_door' },
    props: [
      { type: 'storm_jar', weight: 5 },
      { type: 'storm_crate', weight: 3 },
      { type: 'storm_vase', weight: 3 },
    ],
    enemies: ['storm_spark', 'storm_vane', 'storm_cloud', 'storm_rod', 'storm_ram', 'storm_shepherd'],
    miniboss: 'storm_kite',
    boss: 'storm_giant',
    bosses: ['storm_giant', 'storm_bird'],
    hazardStyle: { haz: 0.5, spec: 0.6, pit: 0.7, low: 0.6 },
    music: { root: 45, scale: 'minor', bpm: 126, mood: 'storm' },
    onTile(p, t) {
      if (t === T.HAZ) {
        if (live0(floor(p.x / 16), floor(p.y / 16)) > 2.5) G.damagePlayer(p, 1, 'a live grating');
      } else if (t === T.SPEC) p.slowMul = 0.82;
    },
    drawTile(c, x, y, t) {
      if (t !== T.HAZ) return false;
      const h = live0(x, y);
      c.drawImage(G.sprites.storm_haz.frames[h > 2.5 ? 2 : h > 1.8 ? 1 : 0], x * 16, y * 16);
      return true;
    },
    drawUnder(c) {
      emblem(c, 'storm_emblem', 0.7);
      blitPit(c, [[murk, 0.7, 9, 2]]);
      const b = big() || find('storm_bird');
      loomShade(c);
      if (b) {
        // the giant lights the rods when it calls on them; the Thunderbird's nest is live from its second phase
        const hot = b.type === 'storm_bird' ? phase(b) > 0 : b.aux2;
        for (const [x, y] of rodsOf(area(b))) {
          if (hot) ringLine(c, x, y, 13 + sin(G.time * 5) * 1.5, '#7dffe0', 0.7);
          G.pen(c).ell(x, y + 3, 7, 3, 'rgba(0,0,0,.35)');
          G.draw(c, 'storm_pole', 0, x, y);
        }
      }
    },
    update(dt) {
      camStep(dt);
      if (flash.t > 0) {
        flash.t -= dt;
      } else if (Math.random() < dt * 0.09) flash.t = 0.3;
      this.dark = 0.42 - (flash.t > 0 && ((flash.t * 20) | 0) % 3 ? 0.26 : 0);
      ambient(26, dt, (x, y) => G.part({ x, y: y - 20, vx: -26, vy: 170, life: 0.22, col: '#6a80b8' }));
    },
    drawOver(c) {
      loom(c);
      drawTalk(c);
    },
    lights: () => {
      const b = big() || find('storm_bird');
      const hot = b && (b.type === 'storm_bird' ? phase(b) > 0 : b.aux2);
      return b ? rodsOf(area(b)).map(([x, y]) => ({ x, y: y - 30, r: hot ? 34 : 14 })) : [];
    },
  };
  paint(
    'storm_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      px.disc(O, O, 98, '#262240');
      oval(px, O, O, 97, 97, N.cu, 0, 2);
      oval(px, O, O, 90, 90, N.c, 0, 1);
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < 160; i++) {
          const a = (k * PI) / 2 + i * 0.028;
          const r = 14 + i * 0.45;
          px(O + cos(a) * r, O + sin(a) * r, 3, 3, i > 110 ? N.c : '#544c78');
        }
      }
      poly(
        px.x,
        [
          [106, 62],
          [84, 106],
          [98, 106],
          [90, 142],
          [118, 92],
          [103, 92],
          [112, 62],
        ],
        N.cu,
      );
      poly(
        px.x,
        [
          [105, 66],
          [87, 104],
          [101, 104],
          [95, 130],
          [114, 94],
          [100, 94],
          [109, 66],
        ],
        '#e0a04a',
      );
    },
    { outline: false },
  );
  hook('storm');
}
