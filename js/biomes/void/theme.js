// Void Observatory — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, round, min, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    paint,
    TILE,
    oval,
    ball,
    poly,

    find,
    drawTalk,
    camStep,
    phase,
    blitPit,
    emblem,
    wrapCanvas,
    rf,
    ambient,
    hook,
  } = kit;
  const shared = G.kits.void;
  const { N, findWells, planet } = shared;

  // ---------- parallax sky seen through pits
  const sky = wrapCanvas(256, (x, n) => {
    const R = G.rng('voidsky');
    const px = G.pen(x);
    x.fillStyle = '#080720';
    x.fillRect(0, 0, n, n);
    const blob = (cx, cy, r, col) => {
      for (const a of [-n, 0, n]) {
        for (const b of [-n, 0, n]) px.ell(cx + a, cy + b, r, r * 0.6, col);
      }
    };
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      blob(
        t * n + R.range(-16, 16),
        128 + sin(t * TAU) * 70 + R.range(-26, 26),
        R.range(12, 30),
        R.pick(['#150f3e', '#1d1450', '#241656']),
      );
    }
    for (let i = 0; i < 26; i++) {
      const t = R.f();
      blob(
        t * n,
        128 + sin(t * TAU) * 70 + R.range(-12, 12),
        R.range(5, 13),
        R.pick(['#38207a', '#4a2a94', '#2a3a8c']),
      );
    }
    for (let i = 0; i < 12; i++) {
      const t = R.f();
      blob(t * n, 128 + sin(t * TAU) * 70, R.range(2, 6), R.pick(['#7a48c8', '#4a6ad0']));
    }
    for (let i = 0; i < 260; i++) {
      px(R.i(0, n - 1), R.i(0, n - 1), 1, 1, R.pick(['#5a5aa8', '#8a90d8', '#c8d8ff']));
    }
  });
  const stars = wrapCanvas(192, (x, n) => {
    const R = G.rng('voidstars');
    const px = G.pen(x);
    for (let i = 0; i < 46; i++) {
      px(R.i(3, n - 4), R.i(3, n - 4), 1, 1, R.pick(['#fff', '#ffe9b0', '#aee8ff']));
    }
    for (let i = 0; i < 11; i++) {
      const a = R.i(6, n - 7);
      const b = R.i(6, n - 7);
      const c = R.pick(['#8fd8ff', '#ffcf8a', '#c8a0ff']);
      px(a - 2, b, 5, 1, c);
      px(a, b - 2, 1, 5, c);
      px(a, b, 1, 1, '#fff');
    }
    const a = 120;
    const b = 60;
    ball(px, a, b, 9, ['#4a2a70', '#a04a78', '#e8906a']);
    oval(px, a, b, 15, 4, '#ffd8a0', -0.35);
  });
  // ---------- theme
  const hazPhase = (x, y) => (G.time + (x + y) * 0.16) % 3.4; // sweeps diagonally: idle → warm → FLARE
  G.themes.void = {
    id: 'void',
    name: 'Void Observatory',
    subtitle: 'There is nothing under the floor.',
    floor: 4,
    void: '#05040f',
    dark: 0.44,
    darkCol: '#05031c',
    sight: 118,
    tiles: { pit: 'void_pit', haz: 'void_haz', spec: 'void_spec', crack: 'void_crack', door: 'void_door' },
    props: [
      { type: 'void_scope', weight: 3 },
      { type: 'void_globe', weight: 3 },
      { type: 'void_lamp', weight: 4 },
    ],
    enemies: ['void_mote', 'void_lens', 'void_toad', 'void_moth', 'void_arm'],
    miniboss: 'void_perihelia',
    boss: 'void_astronomer',
    bosses: ['void_astronomer', 'void_parallax'],
    hazardStyle: { haz: 0.45, spec: 0.7, pit: 1, low: 0.4 },
    music: { root: 50, scale: 'lydian', bpm: 104, mood: 'cosmic' },
    onTile(p, t) {
      const tx = floor(p.x / 16);
      const ty = floor(p.y / 16);
      if (t === T.HAZ) {
        if (hazPhase(tx, ty) > 2.85) G.damagePlayer(p, 1, 'a star-vent');
        return;
      }
      if (!shared.wellOf) findWells();
      const w = shared.wellOf.get(ty * G.floor.w + tx);
      if (!w) return;
      const d = hypot(w.x - p.x, w.y - p.y);
      if (d < 5) return;
      const k = 40 * min(1, d / 14);
      return { x: ((w.x - p.x) / d) * k, y: ((w.y - p.y) / d) * k };
    },
    drawTile(c, x, y, t) {
      if (t !== T.HAZ) return false;
      const h = hazPhase(x, y);
      c.drawImage(G.sprites.void_haz.frames[h > 2.85 ? 2 : h > 2.1 ? ((h * 10) % 2 < 1 ? 1 : 0) : 0], x * 16, y * 16);
      return true;
    },
    drawUnder(c) {
      emblem(c, 'void_emblem', 0.8);
      blitPit(c, [
        [sky, 0.75, 1.5, 0],
        [stars, 0.5, 3, 1],
      ]);
      if (!shared.wellOf) findWells();
      for (const w of shared.wells) {
        if (abs(w.x - G.cam.x) < 300 && abs(w.y - G.cam.y) < 200) {
          const s = w.r / 30;
          G.draw(c, 'void_swirl', 0, w.x, w.y, { rot: -G.time * 1.3, sx: s, sy: s });
        }
      }
    },
    update(dt) {
      camStep(dt);
      ambient(9, dt, (x, y) =>
        G.part({
          x,
          y,
          vx: rf(-3, 3),
          vy: rf(-9, -3),
          life: rf(1.5, 3),
          col: G.R.pick(['#8fe6ff', '#ffe09a', '#8a7ae8', '#fff']),
        }),
      );
      for (const w of shared.wells) {
        if (Math.random() < 5 * dt) {
          G.fx('f4_in', w.x, w.y, { n: 1, r: w.r + 8, cols: ['#b088ff', '#6a48d0'] });
        }
      }
      if (Math.random() < 0.25 * dt) {
        const V = G.view;
        const x = G.cam.x + rf(-0.5, 0.3) * V.w;
        const y = G.cam.y + rf(-0.5, 0.1) * V.h;
        G.part({
          x,
          y,
          vx: 230,
          vy: 120,
          life: 0.6,
          shape: 'fn',
          fn: (q, p) => {
            q.globalAlpha = 0.7 * (1 - p.t / p.life);
            q.fillStyle = '#dff6ff';
            for (let i = 0; i < 12; i++) {
              if (G.tileAt(p.x - i * 2, p.y - i) === T.PIT) q.fillRect(round(p.x - i * 2), round(p.y - i), 2, 1);
            }
          },
        });
      }
      const b = find('void_astronomer');
      shared.ecl += ((!b ? 0 : b.anim === 3 ? 1 : b.anim === 5 ? 0.55 : 0) - shared.ecl) * min(1, dt * 2.5);
      this.dark = 0.44 + 0.3 * shared.ecl;
      if (b && b.aux2 > 20 && !(b.flags & (INV | HID))) /* planets bump you off course, harmlessly */ {
        for (const p of G.locals()) {
          if (!p.downed && !(p.dashT > 0)) {
            for (let i = 0; i <= 2 + min(1, phase(b)); i++) {
              const q = planet(b, i);
              if (kit.sets.some(z => z.k === 'bowl' && z.i === i)) continue;
              const D0 = hypot(q.x - p.x, q.y - p.y + 3);
              if (b.anim === 7) {
                if (D0 < 14 && p.iframes <= 0) {
                  G.damagePlayer(p, G.dmgOf(1), 'a passing planet', G.ang(q.x, q.y, p.x, p.y));
                }
              } else if (D0 < 9) {
                const a = G.ang(q.x, q.y + 3, p.x, p.y);
                p.kbx = cos(a) * 150;
                p.kby = sin(a) * 150;
                if (!(p._bump > G.time)) {
                  p._bump = G.time + 0.3;
                  G.sfx('clink', p.x, p.y);
                  G.fx('spark', p.x, p.y, { color: '#ffe09a' });
                }
              }
            }
          }
        }
      }
    },
    drawOver(c, ox, oy) {
      if (shared.ecl > 0.02) {
        const b = find('void_astronomer');
        if (b) {
          G.glow(c, b.x, b.y - 26, 70, '#ff9a3a', 0.5 * shared.ecl);
          G.pen(c).disc(b.x, b.y - 26, round(17 * shared.ecl), '#ffe9a0');
          G.pen(c).disc(b.x, b.y - 26, round(15 * shared.ecl), '#050210');
        }
      }
      drawTalk(c);
    },
    lights: () => shared.wells.map(w => ({ x: w.x, y: w.y, r: w.r + 10 })),
  };
  paint(
    'void_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      px.disc(O, O, 99, '#161a40');
      for (const [r, t, col] of [
        [98, 2, N.B0],
        [94, 1, N.B1],
        [72, 1, N.B0],
        [70, 1, N.B1],
        [44, 2, N.B0],
        [20, 1, N.B1],
      ]) {
        oval(px, O, O, r, r, col, 0, t);
      }
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * TAU;
        const l = i % 6 ? 3 : 9;
        px.line(O + cos(a) * 93, O + sin(a) * 93, O + cos(a) * (93 - l), O + sin(a) * (93 - l), N.B0);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const r = i % 2 ? 40 : i % 4 ? 52 : 68;
        const q = (R, t) => [O + cos(a + t) * R, O + sin(a + t) * R];
        poly(px.x, [q(21, -0.16), q(r, 0), q(21, 0)], i % 2 ? '#2b3266' : N.B1);
        poly(px.x, [q(21, 0), q(r, 0), q(21, 0.16)], i % 2 ? '#1c2150' : N.B0);
      }
      const R = G.rng('zod');
      for (let i = 0; i < 12; i++) {
        let a = (i / 12) * TAU + 0.1;
        let x = O + cos(a) * 82;
        let y = O + sin(a) * 82;
        for (let k = 0; k < 4; k++) {
          const t = a + k * 0.1;
          const r = 82 + R.range(-6, 6);
          const X = O + cos(t) * r;
          const Y = O + sin(t) * r;
          if (k) px.line(x, y, X, Y, '#3a4688');
          px(X, Y, 1, 1, '#bfe8ff');
          x = X;
          y = Y;
        }
      }
      px.disc(O, O, 12, '#0b0c26');
      px.disc(O, O, 5, N.B2);
      px.disc(O - 1, O - 1, 3, N.B3);
    },
    { outline: false },
  );
  paint(
    'void_pit',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#080720');
    },
    TILE,
  );
  hook('void');
}
