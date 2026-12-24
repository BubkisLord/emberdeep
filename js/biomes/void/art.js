// Void Observatory — tiles, props, bullets and scenery.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { sin, cos, floor, min, max } = Math;
  const kit = G.kits.floor4;
  const { paint, TILE, oval, ball, kind, prop } = kit;
  const shared = (G.kits.void = {});

  // ====================================================================== VOID OBSERVATORY

  const N = {
    d: '#0d0f28',
    a: '#171a3e',
    b: '#20254f',
    c: '#2b3266',
    e: '#3b4583',
    B0: '#5e3f22',
    B1: '#96682e',
    B2: '#d29a45',
    B3: '#ffe09a',
    cy: '#8fe6ff',
    vi: '#8a5ae0',
  };
  // ---------- bullets
  kind(
    'void_star',
    9,
    9,
    2,
    (px, f) => {
      px(4, 0, 1, 9, '#ffb52a');
      px(0, 4, 9, 1, '#ffb52a');
      px(2, 2, 5, 5, '#ffb52a');
      px(3, 1, 3, 7, '#ffd860');
      px(1, 3, 7, 3, '#ffd860');
      px(3, 3, 3, 3, f ? '#fff' : '#fff6c8');
    },
    { r: 2.7, spin: 3 },
  );
  kind(
    'void_moon',
    11,
    11,
    1,
    px => {
      px.disc(5.5, 5, 5, '#e0409a');
      px.disc(5, 4.6, 4, '#ff7ac0');
      px(3, 2, 3, 2, '#ffe0f0');
      px(6, 6, 2, 2, '#c02a80');
      px(3, 7, 1, 1, '#c02a80');
    },
    { r: 4 },
  );
  kind(
    'void_comet',
    13,
    7,
    2,
    (px, f) => {
      px(f, 3, 6, 1, '#b0402a');
      px(2, 2 - f, 5, 1, '#e8702a');
      px(3, 4 + f, 5, 1, '#e8702a');
      px(5, 1, 6, 5, '#ff9a3a');
      px(7, 0, 4, 7, '#ff9a3a');
      px(7, 2, 5, 3, '#fff0b8');
    },
    { r: 2.8, orient: true },
  );
  kind(
    'void_dust',
    5,
    5,
    2,
    (px, f) => {
      px(1, 0, 3, 5, '#c890ff');
      px(0, 1, 5, 3, '#c890ff');
      px(1 + f, 1, 2, 3, '#fff');
    },
    { r: 2 },
  );
  // ---------- tiles
  const slab = (px, o = {}) => {
    px(0, 0, 16, 16, N.b);
    px(0, 0, 16, 1, N.c);
    px(0, 0, 1, 16, N.c);
    px(0, 15, 16, 1, N.a);
    px(15, 0, 1, 16, N.a);
    px(3, 12, 5, 1, '#1d2149');
    px(9, 4, 4, 1, '#242a58');
  };
  paint(
    'void_floor',
    16,
    16,
    10,
    (px, f) => {
      slab(px);
      if (f === 1) {
        px(0, 0, 2, 2, N.B1);
        px(14, 14, 2, 2, N.B0);
      }
      if (f === 2) {
        px(4, 5, 1, 1, N.cy);
        px(10, 9, 1, 1, '#c8f4ff');
        px.line(5, 5, 9, 9, '#34407c');
      }
      if (f === 3) {
        px(0, 0, 16, 16, '#1c2148');
        px(0, 0, 16, 1, N.c);
        px(0, 0, 1, 16, N.c);
        px(15, 0, 1, 16, N.a);
        px(0, 15, 16, 1, N.a);
      }
      if (f === 4) {
        px(7, 0, 1, 16, N.a);
        px(8, 0, 1, 16, N.c);
      }
      if (f === 5) {
        px(3, 11, 1, 1, '#c8f4ff');
        px(8, 4, 1, 1, N.cy);
        px(12, 8, 1, 1, N.cy);
        px.line(3, 10, 8, 5, '#34407c');
        px.line(9, 5, 12, 7, '#34407c');
      }
      if (f === 6) {
        px(4, 4, 8, 8, N.a);
        px(5, 5, 6, 6, '#252b5c');
        px(7, 7, 2, 2, N.B1);
      }
      if (f === 7) {
        px(5, 3, 1, 5, N.a);
        px(6, 7, 3, 1, N.a);
        px(9, 7, 1, 4, N.a);
      }
      if (f === 8) {
        px(0, 0, 16, 16, '#232958');
        px(0, 0, 16, 1, N.e);
        px(0, 0, 1, 16, N.c);
        px(0, 15, 16, 1, N.a);
        px(15, 0, 1, 16, N.a);
      }
      if (f === 9) {
        px(0, 0, 16, 16, '#1e234d');
        px(0, 0, 16, 1, N.c);
        px(0, 0, 1, 16, N.c);
        px(0, 15, 16, 1, N.a);
        px(15, 0, 1, 16, N.a);
        px(4, 9, 6, 1, '#1a1e46');
      }
    },
    TILE,
  );
  paint(
    'void_top',
    16,
    16,
    6,
    (px, f) => {
      px(0, 0, 16, 16, '#0b0c22');
      if (f) {
        px(f * 3, 4 + f, 1, 1, '#4a5aa0');
        px(13 - f * 2, 12 - f, 1, 1, '#2b3266');
      }
      if (f === 4) {
        px(7, 7, 1, 3, '#6a7ac8');
        px(6, 8, 3, 1, '#6a7ac8');
      }
    },
    TILE,
  );
  paint(
    'void_face',
    16,
    16,
    8,
    (px, f) => {
      px(0, 0, 16, 16, '#262c5e');
      px(0, 0, 16, 2, N.B1);
      px(0, 0, 16, 1, N.B2);
      px(0, 2, 16, 1, '#141738');
      px(0, 13, 16, 3, N.B0);
      px(0, 13, 16, 1, N.B1);
      px(0, 3, 1, 10, '#343c78');
      px(15, 3, 1, 10, '#1a1e48');
      if (f === 0 || f === 7) {
        px(3, 5, 10, 6, '#1f2450');
        px(3, 5, 10, 1, '#181c42');
        px(3, 10, 10, 1, '#343c78');
      }
      if (f === 1 || f === 4) {
        px.disc(8, 8, 5, N.B1);
        px.disc(8, 7.6, 5, N.B2);
        px.disc(8, 8, 4, '#070818');
        px(6, 6, 1, 1, '#fff');
        px(9, 9, 1, 1, N.cy);
        px(9, 5, 1, 1, '#8a7ae8');
        px.ell(8, 9, 2.5, 1, '#3a2a78');
      }
      if (f === 2) {
        px.disc(8, 8, 5, N.B0);
        px.disc(8, 8, 4, '#e8dcb8');
        px.line(8, 8, 8, 5, '#2a2030');
        px.line(8, 8, 10, 9, '#a03030');
        px(8, 4, 1, 1, N.B0);
        px(8, 11, 1, 1, N.B0);
      }
      if (f === 3) {
        for (const [a, b] of [
          [3, 9],
          [6, 5],
          [9, 7],
          [12, 4],
        ]) {
          px(a, b, 1, 1, '#fff');
        }
        px.line(4, 8, 6, 6, '#5a78c8');
        px.line(7, 5, 9, 7, '#5a78c8');
        px.line(10, 6, 12, 5, '#5a78c8');
      }
      if (f === 5) {
        for (let i = 0; i < 6; i++) {
          px(
            2 + i * 2,
            4 + (i % 3),
            2,
            9 - (i % 3),
            ['#7a3a5a', '#3a6a8a', '#8a6a3a', '#4a3a8a', '#3a7a6a', '#8a4a3a'][i],
          );
        }
        px(1, 12, 14, 1, N.B1);
      }
      if (f === 6) {
        px(5, 3, 6, 10, '#4a2a78');
        px(6, 3, 4, 9, '#6a3aa0');
        px(7, 6, 2, 3, N.B3);
        px(6, 7, 4, 1, N.B3);
        px(5, 12, 2, 1, '#262c5e');
        px(9, 12, 2, 1, '#262c5e');
      }
    },
    TILE,
  );
  paint(
    'void_low',
    16,
    16,
    2,
    (px, f) => {
      px(1, 4, 14, 11, N.B0);
      px(1, 2, 14, 9, N.B1);
      px(1, 2, 14, 1, N.B3);
      px(2, 3, 12, 7, f ? '#1a1e48' : '#2b3266');
      px(3, 13, 10, 1, '#3a2614');
      if (f) {
        oval(px, 8, 6.5, 4, 2.5, N.B2);
        px(8, 6, 1, 1, N.cy);
      } else {
        px(4, 5, 8, 1, '#e8dcb8');
        px(4, 7, 6, 1, '#c8b88a');
      }
    },
    TILE,
  );
  paint(
    'void_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [8, 1, 6, 5],
        [6, 5, 9, 8],
        [9, 8, 7, 14],
        [9, 8, 13, 10],
        [6, 5, 3, 7],
      ]) {
        px.line(a, b, c, d, '#05060f');
        px.line(a + 1, b, c + 1, d, '#6a4ad0');
      }
      px(8, 7, 1, 1, '#cfeaff');
    },
    TILE,
  );
  paint(
    'void_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, N.B0);
      px(1, 1, 14, 14, '#1a1e48');
      px.disc(8, 8, 6, N.B1);
      px.disc(8, 8, 5, '#0b0c22');
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        px.line(8 + cos(a) * 5, 8 + sin(a) * 5, 8 + cos(a + 1.1) * 2, 8 + sin(a + 1.1) * 2, N.B2);
      }
      px(7, 7, 2, 2, N.cy);
    },
    TILE,
  );
  paint(
    'void_haz',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#151838');
      px(0, 0, 16, 1, N.B1);
      px(0, 0, 1, 16, N.B1);
      px(0, 15, 16, 1, N.B0);
      px(15, 0, 1, 16, N.B0);
      const c = ['#3a3470', '#e88a3a', '#ffe9a0'][f];
      if (f === 2) px(1, 1, 14, 14, '#ff8a3a');
      px(7, 2, 2, 12, c);
      px(2, 7, 12, 2, c);
      px.line(4, 4, 11, 11, c);
      px.line(11, 4, 4, 11, c);
      if (f) {
        px(6, 6, 4, 4, f === 2 ? '#fff' : '#ffd080');
      } else {
        px(7, 7, 2, 2, '#6a5ab0');
      }
    },
    TILE,
  );
  paint(
    'void_spec',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#120f34');
      px(0, 0, 16, 1, '#1d1950');
      px(0, 0, 1, 16, '#1d1950');
      px(4, 6, 1, 1, '#6a48d0');
      px(11, 11, 1, 1, '#4a3a98');
      px(12, 3, 1, 1, '#4a3a98');
    },
    TILE,
  );
  const vLip = G.canvas(16, 24);
  {
    const px = G.pen(vLip.getContext('2d'));
    px(0, 0, 16, 5, '#1a1e46');
    px(0, 0, 16, 1, N.B2);
    px(0, 1, 16, 1, N.B0);
    px(3, 2, 1, 3, '#10122e');
    px(11, 2, 1, 3, '#10122e');
    px(0, 5, 16, 2, 'rgba(4,3,16,.55)');
    px(0, 8, 16, 16, N.B0);
  }
  // ---------- gravity wells: every connected patch of SPEC tiles is one well pulling to its centre
  shared.wells = [];
  shared.wellOf = null;
  const findWells = () => {
    const f = G.floor;
    shared.wells = [];
    shared.wellOf = new Map();
    if (f.theme.id !== 'void') return;
    for (let i = 0; i < f.tiles.length; i++) {
      if (f.tiles[i] === T.SPEC && !shared.wellOf.has(i)) {
        const q = [i];
        const w = { x: 0, y: 0, n: 0, r: 0, a: 1e9, b: 0, c: 1e9, d: 0 };
        shared.wellOf.set(i, w);
        for (let k = 0; k < q.length; k++) {
          const c = q[k];
          const X = c % f.w;
          const Y = floor(c / f.w);
          w.a = min(w.a, X);
          w.b = max(w.b, X);
          w.c = min(w.c, Y);
          w.d = max(w.d, Y);
          w.x += X + 0.5;
          w.y += floor(c / f.w) + 0.5;
          w.n++;
          for (const d of [1, -1, f.w, -f.w]) {
            if (f.tiles[c + d] === T.SPEC && !shared.wellOf.has(c + d)) {
              shared.wellOf.set(c + d, w);
              q.push(c + d);
            }
          }
        }
        w.x = (w.x / w.n) * 16;
        w.y = (w.y / w.n) * 16;
        w.r = G.clamp((min(w.b - w.a, w.d - w.c) + 1) * 10, 10, 44);
        shared.wells.push(w);
      }
    }
  };
  G.on('floor', findWells);
  G.on('tile', () => {
    shared.wellOf = null;
  });
  paint(
    'void_swirl',
    64,
    64,
    1,
    px => {
      for (let a = 0; a < 3; a++) {
        for (let i = 0; i < 90; i++) {
          const r = 2 + i * 0.32;
          const t = (a * TAU) / 3 + i * 0.055;
          px(
            32 + cos(t) * r,
            32 + sin(t) * r,
            i > 55 ? 1 : 2,
            i > 55 ? 1 : 2,
            i > 60 ? '#3a2a88' : i > 30 ? '#6a48d0' : '#b088ff',
          );
        }
      }
      px.disc(32, 32, 5, '#050310');
      oval(px, 32, 32, 5, 5, '#e8d0ff');
    },
    { outline: false },
  );
  // ---------- props
  paint(
    'void_scope',
    24,
    26,
    1,
    px => {
      px.line(10, 14, 5, 25, N.B0, 2);
      px.line(11, 14, 16, 25, N.B0, 2);
      px.line(10, 14, 10, 24, '#7a5226', 1);
      px.line(3, 15, 17, 5, N.B1, 5);
      px.line(4, 13, 16, 4, N.B2, 2);
      px.line(5, 12, 15, 4, N.B3, 1);
      px.line(15, 8, 20, 3, N.B0, 6);
      px.line(16, 6, 20, 2, N.B2, 3);
      px(20, 1, 3, 5, N.cy);
      px(21, 2, 1, 2, '#fff');
      px(9, 13, 4, 3, N.B3);
    },
    { oy: 19 },
  );
  paint(
    'void_globe',
    18,
    22,
    4,
    (px, f) => {
      px(5, 18, 8, 2, N.B0);
      px(8, 15, 2, 4, N.B1);
      ball(px, 9, 9, 6, ['#1d2a6a', '#3a5ac0', '#6aa0ff']);
      px(5 + f, 6, 3, 2, '#c8e8ff');
      px(9 + (f % 2), 11, 3, 1, '#c8e8ff');
      oval(px, 9, 9, 8, 8, N.B1, -0.5, 1);
      oval(px, 9, 9, 8, 2.5, N.B2, -0.4, 1, 0, PI);
    },
    { oy: 14 },
  );
  paint(
    'void_lamp',
    12,
    24,
    3,
    (px, f) => {
      px(3, 21, 6, 2, N.B0);
      px(5, 10, 2, 12, N.B1);
      px(5, 10, 1, 12, N.B2);
      px.disc(6, 6, 5, '#2a5a8a');
      px.disc(6, 6, 4, '#58c0f0');
      px.disc(5.6, 5.6, 2.5, '#d8fbff');
      px(5 + (f % 2), 5 + (f >> 1), 2, 2, '#fff');
      px(3, 0, 6, 1, N.B2);
      px(3, 11, 6, 1, N.B2);
    },
    { oy: 17 },
  );
  prop('void_scope', { sprite: 'void_scope', hp: 3, cols: [N.B2, N.B3, N.cy], sfx: 'clink' });
  prop('void_globe', { sprite: 'void_globe', hp: 2, fps: 3, cols: ['#6aa0ff', N.B2, '#c8e8ff'], sfx: 'shatter' });
  prop('void_lamp', {
    sprite: 'void_lamp',
    hp: 2,
    fps: 4,
    light: 52,
    cols: [N.cy, '#fff', '#58c0f0'],
    sfx: 'shatter',
    over: (c, q) => G.glow(c, q.dx, q.dy - 11, 26, '#4ab8ff', 0.22 + 0.04 * sin(q.t * 3)),
  });
  // ---------- tidal pull (owner side)
  G.buffs.void_pull = {
    name: 'Tidal Pull',
    debuff: true,
    color: '#b088ff',
    tick(p, dt) {
      let s = null;
      for (const e of G.enemyList) {
        if (
          (e.type === 'void_toad' && e.anim === 2 && G.dist(e.x, e.y, p.x, p.y) < 150) ||
          (e.type === 'void_astronomer' && e.anim === 5)
        ) {
          s = e;
          break;
        }
      }
      if (!s || p.dashT > 0) return;
      const a = G.ang(p.x, p.y, s.x, s.y);
      const k = s.type === 'void_toad' ? 44 : 34;
      if (G.dist(p.x, p.y, s.x, s.y) > 14) G.move(p, cos(a) * k * dt, sin(a) * k * dt, 4, false);
    },
  };

  // used by the other files of this group
  Object.assign(shared, { N, vLip, findWells });
}
