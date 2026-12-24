// floor5.js — "The Depths": Sunken Trench · The Thunderhead. Uses the toolbox at the end of floor4.js (G.kit4).
'use strict';
{
  const T = G.T;
  const DT = G.DT;
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, ceil, round, min, max, hypot } = Math;
  const K = G.kit4;
  const {
    paint,
    TILE,
    oval,
    ball,
    poly,
    kind,
    deco4,
    area,
    live,
    someone,
    find,
    during,
    glide,
    drawTalk,
    camStep,
    P,
    pat,
    phase,
    SET,
    put,
    unput,
    anySet,
    segD,
    dots,
    beamLine,
    ringLine,
    upright,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    boss,
    blitPit,
    emblem,
    wrapCanvas,
    prop,
    rf,
    ambient,
    hook,
  } = K;
  const enemy = (id, o) => K.enemy(id, { floor: 5, ...o });
  /** slow circling at arm's length: how every boss here spends its breathing space */
  const stroll = function* (e, t, sp = 74, a = 90, b = 150) {
    yield* during(e, t, (e, d) => G.ai.strafe(e, d, a, b, sp));
  };
  const burst = (e, cols, n = 24, sp = 120) => G.castFx('f4_burst', e.x, e.y, { n, cols, sp, size: 2 });
  const roar = (e, col, b = 150) => {
    G.castSfx('bossRoar', e.x, e.y);
    G.castFx('f4_ring', e.x, e.y, { b, col, size: 3 });
    G.castFx('f4_shake', e.x, e.y, { n: 8 });
  };
  const arrive = function* (e, cols) {
    G.castFx('f4_cam', e.x, e.y, { t: 3 });
    yield 1.4;
    G.castFx('f4_in', e.x, e.y, { n: 40, r: 110, cols });
    yield 0.5;
    roar(e, cols[0]);
    G.setAnim(e, 1);
    yield 1;
    G.setAnim(e, 0);
  };
  const turn = function* (e, cols) {
    G.setAnim(e, 4);
    roar(e, cols[0], 220);
    yield 0.9;
    const A = area(e);
    yield* glide(e, A.cx, A.cy, 0.7);
    burst(e, cols, 40, 170);
    yield 0.35;
    G.setAnim(e, 0);
  };

  // ====================================================================== SUNKEN TRENCH
  {
    const N = {
      k: '#071821',
      a: '#0d2832',
      b: '#14384a',
      c: '#1c4a5c',
      d: '#2a6472',
      e: '#4a8c90',
      sand: '#4a5a4a',
      co: '#ff7a6a',
      cy: '#6af0e0',
      pk: '#ff9ad0',
      gl: '#d8fff4',
    };
    // ---------- bullets
    kind(
      'abyss_bub',
      9,
      9,
      2,
      (px, f) => {
        px.disc(4.5, 4.5, 4, '#1a8a9a');
        px.disc(4.5, 4.5, 3, '#6af0e0');
        px(2, 2, 2, 2, '#fff');
        px(5 + f, 6, 1, 1, '#d8fff4');
      },
      { r: 3, fps: 5 },
    );
    kind(
      'abyss_spine',
      11,
      5,
      1,
      px => {
        px(0, 2, 11, 1, '#ffd0b8');
        px(1, 1, 7, 3, '#ff7a6a');
        px(3, 2, 8, 1, '#fff');
      },
      { r: 2.4, orient: true },
    );
    kind(
      'abyss_pearl',
      9,
      9,
      1,
      px => {
        px.disc(4.5, 4.5, 4, '#c85a9a');
        px.disc(4.2, 4.2, 3.2, '#ffc0e0');
        px(3, 2, 2, 2, '#fff');
      },
      { r: 3 },
    );
    // ---------- tiles
    const flag = (px, a = N.b) => {
      px(0, 0, 16, 16, a);
      px(0, 0, 16, 1, N.c);
      px(0, 0, 1, 16, N.c);
      px(0, 15, 16, 1, N.a);
      px(15, 0, 1, 16, N.a);
    };
    paint(
      'abyss_floor',
      16,
      16,
      10,
      (px, f) => {
        flag(px, f % 3 === 1 ? '#123444' : N.b);
        if (f === 1) {
          px(3, 4, 5, 1, N.a);
          px(8, 4, 1, 5, N.a);
        }
        if (f === 2) {
          px(4, 10, 7, 3, '#23504f');
          px(5, 9, 5, 1, '#23504f');
          px(6, 10, 2, 1, '#34665e');
        }
        if (f === 3) {
          px(7, 0, 1, 16, N.a);
          px(8, 0, 1, 16, N.c);
          px(0, 7, 16, 1, N.a);
          px(0, 8, 16, 1, N.c);
        }
        if (f === 4) {
          px(4, 5, 2, 1, N.d);
          px(10, 11, 2, 1, N.d);
          px(11, 4, 1, 1, N.e);
        }
        if (f === 5) {
          px.disc(8, 8, 4, N.a);
          px.disc(8, 8, 3, '#184254');
          px(8, 5, 1, 6, N.a);
          px(5, 8, 6, 1, N.a);
        }
        if (f === 6) {
          px(2, 12, 9, 2, '#2a5450');
          px(3, 11, 5, 1, '#2a5450');
        }
        if (f === 7) {
          px.line(3, 2, 6, 8, N.a);
          px.line(6, 8, 5, 13, N.a);
        }
        if (f === 8) {
          px(11, 2, 3, 3, '#1f5264');
          px(3, 9, 2, 2, '#1f5264');
        }
      },
      TILE,
    );
    paint(
      'abyss_top',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, N.k);
        if (f % 2) px(3 + f, 5, 3, 1, '#0d2430');
        if (f === 2) {
          px(6, 9, 1, 3, '#1c5a5a');
          px(8, 7, 1, 5, '#1c5a5a');
        }
        if (f === 4) {
          px(10, 4, 1, 1, N.cy);
          px(4, 11, 1, 1, '#2a8a8a');
        }
      },
      TILE,
    );
    paint(
      'abyss_face',
      16,
      16,
      8,
      (px, f) => {
        px(0, 0, 16, 16, '#1a4456');
        px(0, 0, 16, 2, N.e);
        px(0, 0, 16, 1, '#7ab8b0');
        px(0, 2, 16, 1, N.k);
        px(0, 7, 16, 1, N.a);
        px(f % 2 ? 5 : 10, 3, 1, 4, N.a);
        px(f % 2 ? 11 : 4, 8, 1, 5, N.a);
        px(0, 13, 16, 3, N.a);
        px(0, 13, 16, 1, '#23566a');
        if (f === 1 || f === 5) {
          px(3, 2, 2, 7, '#2a7a5a');
          px(4, 6, 2, 6, '#3a9a6a');
          px(9, 2, 1, 5, '#2a7a5a');
        }
        if (f === 2) {
          px.disc(8, 8, 5, '#7a4a2a');
          px.disc(8, 7.6, 4, '#c08a4a');
          px.disc(8, 8, 3, '#04202c');
          px(6, 6, 1, 1, '#fff');
          px(9, 8, 1, 1, N.cy);
        }
        if (f === 3) {
          for (const [x, y, c] of [
            [3, 9, N.co],
            [5, 7, '#ffb09a'],
            [6, 10, N.co],
            [11, 5, N.pk],
            [12, 7, '#c85a9a'],
          ]) {
            px(x, y, 2, 2, c);
          }
        }
        if (f === 7) {
          px(5, 4, 6, 6, '#0a2430');
          px(6, 5, 4, 4, '#123c4a');
          px(8, 4, 1, 6, '#7a4a2a');
        }
      },
      TILE,
    );
    paint(
      'abyss_low',
      16,
      16,
      2,
      (px, f) => {
        px(0, 0, 16, 16, N.b);
        if (f) {
          px(1, 9, 13, 5, N.k);
          for (const [x, h, c] of [
            [2, 8, '#e0584a'],
            [5, 11, N.co],
            [8, 7, '#ffb09a'],
            [11, 10, N.co],
          ]) {
            px(x, 13 - h, 2, h, c);
            px(x, 13 - h, 1, h, '#ffc8b8');
            px(x + 2, 10 - (h >> 1), 1, 2, c);
          }
        } else {
          px(1, 5, 14, 9, N.k);
          px.ell(8, 8, 7, 4, '#5a7a70');
          px.ell(7.5, 7, 6, 3, '#8ab09a');
          px(4, 6, 3, 1, '#c8e0c8');
        }
      },
      TILE,
    );
    paint(
      'abyss_crack',
      16,
      16,
      1,
      px => {
        for (const [a, b, c, d] of [
          [8, 1, 6, 5],
          [6, 5, 9, 9],
          [9, 9, 7, 14],
          [9, 9, 13, 11],
          [6, 5, 3, 8],
        ]) {
          px.line(a, b, c, d, '#031016');
          px.line(a + 1, b, c + 1, d, N.e);
        }
      },
      TILE,
    );
    paint(
      'abyss_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, N.k);
        px.disc(8, 8, 7, '#7a4a2a');
        px.disc(8, 8, 6, '#c08a4a');
        px.disc(8, 8, 4, '#1c4a5c');
        px(8, 1, 1, 14, '#7a4a2a');
        px(1, 8, 14, 1, '#7a4a2a');
        px.disc(8, 8, 1.6, '#ffd890');
      },
      TILE,
    );
    paint(
      'abyss_haz',
      16,
      16,
      2,
      (px, f) => {
        px(0, 0, 16, 16, N.b);
        for (const [x, y, r] of [
          [5, 5, 3],
          [11, 10, 4],
          [4, 12, 2],
        ]) {
          px.disc(x, y, r, '#2a0a24');
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU + f * 0.2;
            px.line(x, y, x + cos(a) * (r + 2), y + sin(a) * (r + 2), i % 2 ? '#8a2a5a' : '#ff6a9a');
          }
          px(x - 1, y - 1, 1, 1, '#ffd0e0');
        }
      },
      TILE,
    );
    paint(
      'abyss_spec',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#0f3040');
        px(1, 1, 14, 14, '#123c4e');
        for (let i = 0; i < 4; i++) px(2, 2 + i * 4, 12, 1, N.k);
        px(3 + f * 4, 3 + f * 3, 2, 2, N.cy);
        px(11 - f * 3, 11 - f * 2, 1, 1, N.gl);
      },
      TILE,
    );
    paint('abyss_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#020a14'), TILE);
    const dec = deco4('abyss_dec', [
      px => {
        px.ell(8, 9, 5, 3, '#0d2832');
        poly(
          px.x,
          [
            [8, 4],
            [13, 11],
            [3, 11],
          ],
          '#d89a7a',
        );
        px(8, 5, 1, 6, '#a05a4a');
        px(6, 8, 1, 3, '#a05a4a');
        px(10, 8, 1, 3, '#a05a4a');
      },
      px => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - PI / 2;
          px.line(8, 8, 8 + cos(a) * 5, 8 + sin(a) * 5, '#e07a4a', 2);
        }
        px(7, 7, 2, 2, '#ffc890');
      },
      px => {
        px(3, 6, 1, 8, '#2a7a5a');
        px(5, 3, 1, 11, '#3a9a6a');
        px(7, 7, 1, 7, '#2a7a5a');
        px(6, 5, 1, 2, '#3a9a6a');
      },
      px => {
        px(3, 9, 9, 3, '#5a3a2a');
        px(3, 9, 9, 1, '#8a5a3a');
        px(5, 7, 1, 2, '#5a3a2a');
        px(12, 10, 2, 1, '#5a3a2a');
      },
      px => {
        px(5, 10, 2, 2, '#ffd86a');
        px(8, 11, 2, 1, '#c08a2a');
        px(9, 8, 2, 2, '#ffd86a');
        px(6, 7, 1, 1, '#fff');
      },
    ]);
    const deep = wrapCanvas(256, (x, n) => {
      const R = G.rng('trench');
      const px = G.pen(x);
      x.fillStyle = '#020a14';
      x.fillRect(0, 0, n, n);
      for (let i = 0; i < 40; i++) {
        px.ell(R.i(30, n - 30), R.i(20, n - 20), R.i(12, 30), R.i(5, 12), R.pick(['#04141f', '#061c2a', '#082636']));
      }
      for (let i = 0; i < 70; i++) {
        px(R.i(0, n - 1), R.i(0, n - 1), 1, 1, R.pick(['#2a8a9a', '#1a5a6a', '#6af0e0']));
      }
    });
    const glows = wrapCanvas(192, (x, n) => {
      const R = G.rng('trenchfish');
      const px = G.pen(x);
      for (let i = 0; i < 12; i++) {
        const a = R.i(10, n - 14);
        const b = R.i(8, n - 8);
        const c = R.pick(['#6af0e0', '#ff9ad0', '#8ac8ff']);
        px(a, b, 4, 2, c);
        px(a - 2, b - 1, 1, 1, c);
        px(a - 2, b + 2, 1, 1, c);
        px(a - 1, b, 1, 2, c);
        px(a + 3, b, 1, 1, '#fff');
      }
    });
    const lip = G.canvas(16, 24);
    {
      const px = G.pen(lip.getContext('2d'));
      px(0, 0, 16, 5, N.a);
      px(0, 0, 16, 1, N.e);
      px(0, 1, 16, 1, N.k);
      px(4, 2, 1, 3, N.k);
      px(12, 2, 1, 3, N.k);
      px(0, 5, 16, 2, 'rgba(1,6,14,.6)');
      px(0, 8, 16, 16, N.k);
    }
    // ---------- props
    paint(
      'abyss_chest',
      20,
      18,
      1,
      px => {
        px(2, 7, 16, 9, '#5a3a2a');
        px(2, 7, 16, 2, '#a86a3a');
        px(2, 11, 16, 1, '#c08a4a');
        px(9, 9, 3, 4, '#ffd86a');
        px(3, 3, 14, 4, '#7a4a2a');
        px(4, 5, 12, 2, '#ffd86a');
        px(6, 4, 2, 1, '#fff2b0');
        px(12, 4, 2, 1, '#fff2b0');
        px(1, 14, 3, 2, '#3a9a6a');
      },
      { oy: 13 },
    );
    paint(
      'abyss_amph',
      14,
      20,
      1,
      px => {
        px(5, 1, 4, 4, '#a85a3a');
        px(4, 1, 6, 1, '#e8a07a');
        px.ell(7, 11, 5, 7, '#7a3a2a');
        px.ell(6.6, 10.6, 4, 6, '#c8704a');
        px(4, 9, 6, 1, '#ffd8a0');
        px(4, 12, 6, 1, '#ffd8a0');
        px(1, 4, 1, 5, '#a85a3a');
        px(12, 4, 1, 5, '#a85a3a');
      },
      { oy: 15 },
    );
    paint(
      'abyss_glow',
      14,
      24,
      3,
      (px, f) => {
        px(6, 10, 2, 13, '#2a7a6a');
        px(3, 16, 3, 1, '#2a7a6a');
        px(8, 13, 3, 1, '#2a7a6a');
        px.disc(7, 6, 5, '#1a6a7a');
        px.disc(7, 6, 4, '#4ad0d0');
        px.disc(6.6, 5.6, 2.4 + (f % 2) * 0.4, '#e0fff8');
        px.disc(3, 15, 1.6, N.pk);
        px.disc(11, 12, 1.6, N.pk);
      },
      { oy: 19 },
    );
    prop('abyss_chest', { sprite: 'abyss_chest', hp: 3, cols: ['#ffd86a', '#7a4a2a', '#fff2b0'], chance: 0.7 });
    prop('abyss_amph', { sprite: 'abyss_amph', hp: 1, cols: ['#c8704a', '#7a3a2a', '#e8a07a'], sfx: 'shatter' });
    prop('abyss_glow', {
      sprite: 'abyss_glow',
      hp: 2,
      fps: 3,
      light: 56,
      cols: [N.cy, '#fff', '#4ad0d0'],
      sfx: 'shatter',
      over: (c, q) => G.glow(c, q.dx, q.dy - 13, 26, '#4af0e0', 0.2 + 0.05 * sin(q.t * 2)),
    });
    // ---------- foes

    enemy('abyss_lantern', {
      name: 'Drowned Lure',
      hp: 14,
      speed: 62,
      r: 7,
      cost: 1,
      fly: true,
      color: '#4a86a0',
      light: 40,
      sh: 8,
      draw(c, e, o) {
        const y = e.y - 4 + sin(e.t * 3 + e.id) * 2;
        G.draw(c, 'abyss_lantern', e.anim ? 2 : (e.t * 5) % 2, e.x, y, o);
        G.glow(c, e.x + e.face * 8, y - 6, e.anim ? 10 + e.at * 14 : 12, '#6af0e0', 0.4);
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.8), (e, d) => G.ai.strafe(e, d, 60, 105));
        G.setAnim(e, 1);
        yield 0.5;
        G.pat('fan', {
          n: 3,
          arc: 0.5,
          k: 'abyss_bub',
          x: e.x,
          y: e.y - 4,
          a: G.ai.aim(e, 0.2),
          s: 92,
          sfx: 'eshoot',
          src: 'a Drowned Lure',
        });
        G.setAnim(e, 0);
        yield 0.3;
      },
    });

    enemy('abyss_puffer', {
      name: 'Spinewretch',
      hp: 27,
      speed: 50,
      r: 8,
      cost: 2,
      fly: true,
      color: '#ff8a6a',
      sh: 8,
      draw(c, e, o) {
        G.draw(
          c,
          'abyss_puffer',
          e.anim === 1 ? (e.at > 0.3 ? 2 : 1) : (e.t * 3) % 2,
          e.x + (e.anim ? sin(e.at * 55) : 0),
          e.y - 3 + sin(e.t * 3) * 2,
          o,
        );
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.7), (e, d) =>
          G.ai.dist(e) > 56 ? G.ai.chase(e, d) : G.ai.strafe(e, d, 40, 70),
        );
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        yield 0.62;
        G.setAnim(e, 0);
        const a = G.ai.aim(e);
        G.pat('ring', { n: 12, k: 'abyss_spine', x: e.x, y: e.y - 3, a, s: 96, sfx: 'eshoot2', src: 'a Spinewretch' });
        yield 0.28;
        G.pat('ring', { n: 12, k: 'abyss_spine', x: e.x, y: e.y - 3, a: a + PI / 12, s: 74, src: 'a Spinewretch' });
        yield 0.6;
      },
    });

    enemy('abyss_jelly', {
      name: 'Drowned Veil',
      hp: 24,
      speed: 40,
      r: 8,
      cost: 2,
      fly: true,
      color: '#e07ac8',
      light: 34,
      sh: 12,
      draw(c, e, o) {
        const y = e.y - 6 + sin(e.t * 2.4 + e.id) * 3;
        G.glow(c, e.x, y, 20 + (e.anim ? e.at * 20 : 0), '#ff7ad0', e.anim ? 0.5 : 0.22);
        G.draw(c, 'abyss_jelly', e.t * 5, e.x, y, o);
      },
      *brain(e) {
        yield* during(e, G.R.range(1.1, 1.8), (e, d) => (G.ai.dist(e) > 70 ? G.ai.chase(e, d) : G.ai.wander(e, d)));
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 46,
          delay: 0.75,
          active: 0.3,
          dmg: 1,
          style: 'shock',
          color: '#ff9ad0',
          src: 'a Drowned Veil',
          sfx: 'zap',
        });
        yield 0.8;
        G.setAnim(e, 0);
        G.pat('ring', {
          n: 6,
          k: 'abyss_pearl',
          x: e.x,
          y: e.y - 4,
          a: G.ai.aim(e) + PI / 6,
          s: 46,
          acc: 26,
          max: 104,
          w: 0.5,
          src: 'a Drowned Veil',
        });
        yield 0.7;
      },
    });

    enemy('abyss_crab', {
      name: 'Carrion Crab',
      hp: 40,
      speed: 62,
      r: 10,
      cost: 3,
      color: '#d8443a',
      draw(c, e, o) {
        G.draw(c, 'abyss_crab', e.anim ? 2 : (e.t * 9) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
      },
      *brain(e) {
        const w = G.R.chance(0.5) ? 1 : -1;
        yield* during(e, G.R.range(1, 1.7), (e, d) => {
          const t = G.ai.target(e);
          if (t) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y) + (G.ai.dist(e) > 90 ? 0.7 : 1.6) * w, e.speed, d);
        });
        const a = G.ai.aim(e, 0.2);
        G.setAnim(e, 1);
        for (const q of [-0.38, 0.38]) {
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a + q,
            len: 130,
            w: 14,
            delay: 0.62,
            active: 0.14,
            dmg: 1,
            style: 'slash',
            src: 'a pincer',
            sfx: 'heavySlash',
          });
        }
        yield 0.66;
        G.setAnim(e, 2);
        G.pat('fan', { n: 5, arc: 0.5, k: 'abyss_bub', x: e.x, y: e.y - 3, a, s: 80, s2: 80, src: 'a Carrion Crab' });
        yield 0.6;
        G.setAnim(e, 0);
      },
    });

    enemy('abyss_eel', {
      name: 'Deep Maw',
      hp: 62,
      speed: 74,
      r: 12,
      cost: 4,
      heavy: true,
      anchored: false,
      drawHidden: true,
      touch: e => (e.anim === 1 ? 0 : 1),
      color: '#1f7a5a',
      draw(c, e, o) {
        if (e.anim === 1) {
          const k = 0.7 + 0.3 * sin(e.t * 12);
          G.pen(c).ell(e.x, e.y, 12 * k, 5 * k, '#04141c');
          ringLine(c, e.x, e.y, 13, '#3ab07a', 0.6);
          if (G.frame % 3 === 0) {
            G.part({ x: e.x + rf(-9, 9), y: e.y, vy: -26, life: 0.5, col: '#8ae8d0', size: 2 });
          }
          return;
        }
        const u = e.anim === 2 ? min(1, e.at * 9) : 1;
        G.draw(c, 'abyss_eel', e.anim === 2 && e.at < 0.5 ? 1 : e.anim === 3 ? 1 : 0, e.x + sin(e.t * 5), e.y + 6, {
          ...o,
          sy: 0.2 + 0.8 * u,
        });
      },
      *brain(e) {
        G.setAnim(e, 1);
        e.flags |= HID;
        yield* during(e, G.R.range(0.8, 1.4), (e, d) => {
          if (G.ai.dist(e) > 8) G.ai.chase(e, d, 96);
        });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 34,
          delay: 0.62,
          active: 0.15,
          dmg: 1,
          style: 'blast',
          color: '#3ab07a',
          src: 'a Deep Maw',
          sfx: 'stomp',
        });
        yield 0.62;
        e.flags &= ~HID;
        G.setAnim(e, 2);
        burst(e, ['#8ae8d0', '#fff', '#1f7a5a'], 18);
        yield 0.55;
        for (let i = 0; i < 2; i++) {
          G.setAnim(e, 3);
          const a = G.ai.aim(e, 0.15);
          yield 0.35;
          G.pat('fan', {
            n: 7,
            arc: 1.3,
            k: i ? 'abyss_spine' : 'abyss_bub',
            x: e.x,
            y: e.y - 8,
            a,
            s: 84 + i * 20,
            sfx: 'eshoot2',
            src: 'a Deep Maw',
          });
          G.setAnim(e, 0);
          yield 0.4;
        }
        yield 0.7;
      },
    });
    // ---------- miniboss: the Empty Suit

    enemy('abyss_diver', {
      name: 'The Drowned Diver',
      hp: 420,
      speed: 44,
      r: 12,
      cost: 8,
      heavy: true,
      color: '#d8903a',
      light: 60,
      barY: 18,
      sayY: 40,
      draw(c, e, o) {
        G.draw(c, 'abyss_diver', e.anim ? 2 : (e.t * 4) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
        if (e.anim === 2) {
          const a = e.aux;
          const L = e.aux2;
          c.fillStyle = '#c8b89a';
          dots(c, e.x, e.y - 6, e.x + cos(a) * L, e.y - 6 + sin(a) * L, 5, 2);
        }
        if (G.frame % 14 === 0) {
          G.part({ x: e.x + 8 * e.face, y: e.y - 30, vy: -24, life: 0.9, col: '#8ae8e0', size: 2 });
        }
      },
      *brain(e) {
        yield* during(e, 1, (e, d) => G.ai.strafe(e, d, 70, 120));
        const A = area(e);
        const k = G.R.i(0, 2);
        if (k === 0) {
          for (let i = 0; i < 3; i++) {
            // harpoon, then he hauls himself along the line
            const t = someone(e);
            const a = G.ang(e.x, e.y, t.x + (t.vx || 0) * 0.2, t.y + (t.vy || 0) * 0.2);
            const L = 210;
            G.setAnim(e, 1);
            G.strike({
              team: 'e',
              shape: 'line',
              x: e.x,
              y: e.y - 6,
              ang: a,
              len: L,
              w: 12,
              delay: 0.58,
              active: 0.16,
              dmg: 1,
              style: 'slash',
              src: 'a harpoon',
              sfx: 'heavySlash',
            });
            yield 0.62;
            e.aux = G.r2(a);
            e.aux2 = L;
            G.setAnim(e, 2);
            yield* rush(e, a, L * 0.75, 360);
            G.pat('ring', {
              n: 10,
              k: 'abyss_bub',
              x: e.x,
              y: e.y,
              a,
              s: 78,
              sfx: 'eshoot2',
              src: 'the Drowned Diver',
            });
            G.setAnim(e, 0);
            yield 0.3;
          }
        } else if (k === 1) {
          G.setAnim(e, 1);
          G.castSfx('laserCharge', e.x, e.y);
          yield 0.5;
          for (let i = 0; i < 9; i++) {
            const t = someone(e);
            const [x, y] = i % 3 ? inA(A, t.x + G.R.range(-70, 70), t.y + G.R.range(-56, 56), 18) : [t.x, t.y];
            G.strike({
              team: 'e',
              shape: 'circle',
              x: round(x),
              y: round(y),
              r: 30,
              delay: 0.85,
              active: 0.14,
              dmg: 1,
              style: 'blast',
              color: '#ffb45a',
              src: 'a depth charge',
              sfx: 'explode',
            });
            yield 0.2;
          }
          yield 0.8;
          G.setAnim(e, 0);
        } else {
          G.setAnim(e, 1);
          yield 0.5;
          const w = G.R.pick([1, -1]);
          for (let i = 0; i < 16; i++) {
            G.pat('ring', {
              n: 4,
              k: i % 2 ? 'abyss_pearl' : 'abyss_bub',
              x: e.x,
              y: e.y - 6,
              a: i * 0.23 * w,
              s: 88,
              sfx: i % 3 ? undefined : 'eshoot',
              src: 'escaping air',
            });
            yield 0.15;
          }
          G.setAnim(e, 0);
          yield 0.3;
        }
        yield 0.35;
      },
    });
    // ---------- BOSS: Mother Fathom, a sea serpent whose body follows the path her head took

    /** a mine Mother Fathom has breathed in: hits shove it instead of hurting it. Send it down her throat */
    enemy('abyss_mine', {
      name: 'Old Mine',
      hp: 9999,
      speed: 0,
      r: 10,
      cost: 99,
      fly: true,
      heavy: true,
      noElite: true,
      touch: 0,
      barY: 9000,
      light: 40,
      color: '#ff4a4a',
      immune: ['burn', 'poison', 'stun', 'slow'],
      draw(c, e, o) {
        G.draw(c, 'abyss_mine', (e.t * 5) % 2, e.x, e.y + sin(e.t * 3 + e.id) * 2, {
          rot: sin(e.t * 1.3 + e.id) * 0.3,
          flash: o.flash,
        });
        ringLine(c, e.x, e.y, 15 + sin(e.t * 6) * 1.5, '#7dffe0', 0.6);
      },
      onHurt(e, dmg, pid, ang) {
        const D = e.data;
        const v = min(26, 10 + dmg * 0.8);
        D.vx = (D.vx || 0) + cos(ang) * v;
        D.vy = (D.vy || 0) + sin(ang) * v;
        const s = hypot(D.vx, D.vy);
        if (s > 190) {
          D.vx *= 190 / s;
          D.vy *= 190 / s;
        }
        return 0;
      },
      think(e, dt) {
        const D = e.data;
        const b = find('abyss_leviathan');
        if (!b || b.anim !== 3 || D.stop) {
          burst(e, ['#8ae8e0', '#fff'], 8, 50);
          return G.killEnemy(e, 0, true);
        }
        if (D.vx || D.vy) {
          G.move(e, D.vx * dt, D.vy * dt, 7, true);
          D.vx *= 0.985;
          D.vy *= 0.985;
        }
        G.clampRoom(e);
        if (hypot(b.x + b.face * 14 - e.x, b.y - e.y) < 34) {
          D.stop = 1;
          G.castFx('blast', b.x, b.y, { r: 60, color: '#ffb45a' });
          G.castSfx('explode', b.x, b.y);
          return stagger.abyss_leviathan(b, 3.4);
        }
        for (const p of live()) {
          if (e.t > 1 && G.dist(p.x, p.y, e.x, e.y) < 15) {
            D.stop = 1;
            G.strike({
              team: 'e',
              shape: 'circle',
              x: e.x,
              y: e.y,
              r: 36,
              delay: 0.45,
              active: 0.14,
              dmg: 1,
              style: 'blast',
              color: '#ff7a4a',
              src: 'an old mine',
              sfx: 'explode',
            });
            return;
          }
        }
      },
    });
    /** the tail: a long body running down a sine path right across the arena */
    const wormAt = (q, d) => {
      const u = d / q.L;
      const x = q.x + cos(q.a) * d;
      const y = q.y + sin(q.a) * d;
      const o = sin(u * q.f + q.p) * q.amp;
      return [x - sin(q.a) * o, y + cos(q.a) * o];
    };
    SET.worm = {
      hit: (q, p) => {
        if (q.t < q.wait) return 0;
        const h = (q.t - q.wait) * q.s;
        for (let i = 0; i < 16; i++) {
          const d = h - i * 12;
          if (d < 0 || d > q.L) continue;
          const [x, y] = wormAt(q, d);
          if (hypot(x - p.x, y - p.y + 3) < 11 - i * 0.3) return 1;
        }
        return 0;
      },
      draw(c, q) {
        const h = max(0, q.t - q.wait) * q.s;
        c.fillStyle = '#ff5a7a';
        for (let d = h; d < q.L; d += 9) {
          const [x, y] = wormAt(q, d);
          c.globalAlpha = q.t < q.wait ? 0.35 + 0.45 * (q.t / q.wait) : 0.4;
          G.dot(c, round(x) - 1, round(y) - 1, 3);
        }
        c.globalAlpha = 1;
        if (q.t < q.wait) return;
        for (let i = 15; i >= 0; i--) {
          const d = h - i * 12;
          if (d < 0 || d > q.L) continue;
          const [x, y] = wormAt(q, d);
          G.draw(c, 'abyss_body', min(3, i >> 2), x, y);
        }
        if (G.frame % 3 === 0) {
          const [x, y] = wormAt(q, min(h, q.L));
          G.part({ x: x + rf(-8, 8), y, vy: -20, life: 0.5, col: '#8ae8e0', size: 2 });
        }
      },
    };
    /** tidal wall with one or two doorways */
    const waveX = q => (q.d > 0 ? q.x0 : q.x1) + q.d * max(0, q.t - q.wait) * q.s;
    SET.wave = {
      hit: (q, p) => {
        if (q.t < q.wait) return 0;
        const X = waveX(q);
        return X > q.x0 - 4 && X < q.x1 + 4 && abs(p.x - X) < 9 && !q.g.some(g => abs(p.y - g) < q.gw - 2) ? 1 : 0;
      },
      draw(c, q) {
        const X = waveX(q);
        const k = min(1, q.t / q.wait);
        const hot = q.t > q.wait;
        if (!hot) {
          c.fillStyle = '#7dffe0';
          for (const g of q.g) {
            for (let i = 0; i < 6; i++) {
              c.globalAlpha = 0.8 * (1 - i / 6);
              const x = X + q.d * (8 + i * 11 + ((q.t * 22) % 11));
              for (let j = 0; j < 4; j++) {
                c.fillRect(round(x - q.d * j), round(g - j), 2, 1);
                c.fillRect(round(x - q.d * j), round(g + j), 2, 1);
              }
            }
          }
          c.globalAlpha = 0.18 + 0.3 * k;
          c.fillStyle = '#ff3a5a';
          for (let y = q.y0; y < q.y1; y += 2) {
            if (!q.g.some(g => abs(y - g) < q.gw)) c.fillRect(X - (q.d > 0 ? 0 : 26 * k), y, 26 * k, 1);
          }
          return;
        }
        for (let y = floor(q.y0); y < q.y1; y += 2) {
          if (q.g.some(g => abs(y - g) < q.gw)) continue;
          const w = round(sin(y * 0.11 + q.t * 9) * 3);
          const x = round(X) + w;
          c.globalAlpha = 0.35;
          c.fillStyle = '#1a8aa0';
          c.fillRect(x - q.d * 22 - 11, y, 22, 2);
          c.globalAlpha = 0.9;
          c.fillStyle = '#2ab0c0';
          c.fillRect(x - 9, y, 17, 2);
          c.fillStyle = '#a8fff0';
          c.fillRect(x + (q.d > 0 ? 3 : -7), y, 5, 2);
          c.fillStyle = '#fff';
          c.fillRect(x + (q.d > 0 ? 7 : -9), y, 2, 2);
        }
        c.globalAlpha = 1;
        for (const g of q.g) {
          for (const s of [-1, 1]) {
            c.fillStyle = '#7dffe0';
            c.fillRect(round(X) - 9, round(g + s * q.gw), 18, 2);
          }
        }
      },
    };
    /** the great breath in: everything slides towards her mouth */
    SET.gulp = {
      step(q, dt) {
        if (q.t < q.wait) return;
        for (const p of G.players) {
          if (upright(p) && !(p.dashT > 0)) {
            const d = hypot(q.x - p.x, q.y - p.y);
            const k = 30 + 34 * max(0, 1 - d / 330);
            if (d > 8) G.move(p, ((q.x - p.x) / d) * k * dt, ((q.y - p.y) / d) * k * dt, 4, false);
          }
        }
      },
      hit: (q, p) => (q.t > q.wait && q.t < q.life && hypot(q.x - p.x, (q.y - p.y) * 1.1) < 25 ? 2 : 0),
      light: q => [q.x, q.y, 70],
      draw(c, q) {
        const hot = q.t > q.wait;
        const k = min(1, q.t / q.wait);
        ringLine(c, q.x, q.y, 25 + (1 - k) * 40, '#ff4a6a', 0.8, 2);
        for (let i = 0; i < 40; i++) {
          const a = PI * (q.d > 0 ? 0 : 1) + (((i * 37) % 100) / 100 - 0.5) * 2.3;
          const u = 1 - ((q.t * (hot ? 1.5 : 0.6) + i * 0.071) % 1);
          const r = 26 + u * 300;
          c.globalAlpha = (1 - u) * (hot ? 0.8 : 0.35);
          c.fillStyle = i % 4 ? '#8ae8e0' : '#fff';
          const x = q.x + cos(a) * r;
          const y = q.y + sin(a) * r * 0.75;
          for (let j = 0; j < 5; j++) G.dot(c, round(x + cos(a) * j * 3), round(y + sin(a) * j * 3), 2);
        }
        c.globalAlpha = 1;
      },
    };
    /** a light in the dark, then teeth */
    SET.bite = {
      hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.2 && hypot(p.x - q.x, p.y - 3 - q.y) < q.r ? 1 : 0),
      light: q => [q.x, q.y - 6, q.t < q.wait ? 26 : 44],
      draw(c, q) {
        const k = min(1, q.t / q.wait);
        if (q.t < q.wait) {
          c.globalAlpha = 0.1 + 0.28 * k;
          c.fillStyle = '#ff2a5a';
          c.beginPath();
          c.arc(q.x, q.y, q.r * k, 0, TAU);
          c.fill();
          ringLine(c, q.x, q.y, q.r, '#ff5a7a', 0.9, 2);
        }
      },
      over(c, q) {
        if (q.t < q.wait) {
          const b = sin(q.t * 6 + q.x) * 3;
          G.glow(c, q.x, q.y - 8 + b, 20, '#6af0e0', 0.5);
          G.draw(c, 'abyss_lure', 0, q.x, q.y - 8 + b);
          return;
        }
        const u = q.t - q.wait;
        const g = u < 0.1 ? (1 - u / 0.1) * 24 : 0;
        const a = max(0, min(1, (0.45 - u) * 5));
        c.globalAlpha = a;
        for (const s of [-1, 1]) {
          const y = q.y + s * (g + 9);
          G.pen(c).ell(q.x, y, q.r, 13, '#0a2a3a');
          G.pen(c).ell(q.x, y, q.r - 2, 11, '#1f8a8a');
          for (let i = -4; i <= 4; i++) {
            c.fillStyle = '#fffbe8';
            for (let j = 0; j < 8; j++) {
              c.fillRect(round(q.x + i * 6 - 2 + (j >> 2)), round(y - s * (6 + j)), 4 - (j >> 2) * 2, 1);
            }
          }
        }
        c.globalAlpha = 1;
      },
    };
    const lLunge = function* (e) {
      const n = 3 + e.data.ph;
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        const L = 200 + min(140, G.dist(e.x, e.y, t.x, t.y));
        G.setAnim(e, 2);
        e.face = cos(a) > 0 ? 1 : -1;
        lane(e, a, L, 26, i ? 0.5 : 0.68);
        yield i ? 0.52 : 0.7;
        G.setAnim(e, 5);
        G.castSfx('heavySlash', e.x, e.y);
        let g = 0;
        yield* rush(e, a, L, 400, d => {
          if ((g += 400 * d) > 46) {
            g = 0;
            for (const s of [-1, 1]) {
              G.shoot({
                k: 'abyss_bub',
                x: e.x,
                y: e.y,
                a: a + (s * PI) / 2,
                s: 8,
                acc: 60,
                max: 90,
                delay: 0.25,
                src: "a sea serpent's wake",
              });
            }
          }
        });
        stomp(e, 4);
        G.setAnim(e, 0);
        yield 0.16;
      }
    };
    const lSpit = function* (e) {
      const D = e.data;
      const A = area(e);
      yield* glide(e, A.cx, A.cy, 0.6);
      G.setAnim(e, 2);
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.55;
      const w = G.R.pick([1, -1]);
      pat('sunflower', {
        n: 150 + 40 * D.ph,
        dt: 0.026,
        lanes: 3,
        gw: 0.3,
        rot: 0.95 * w,
        a: G.ai.aim(e),
        x: e.x,
        y: e.y,
        k: 'abyss_pearl',
        s: 98,
        sfx: 'eshoot2',
        src: 'Vhorrax',
      });
      yield 1.7;
      for (let i = 0; i < 2 + D.ph; i++) {
        const t = someone(e);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: round(t.x),
          y: round(t.y),
          r: 32,
          delay: 0.75,
          active: 0.14,
          dmg: 1,
          style: 'blast',
          color: '#6af0e0',
          src: 'a spat boulder',
          sfx: 'stomp',
        });
        yield 0.7;
      }
      G.setAnim(e, 0);
      yield 1;
    };
    const lTail = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + D.ph;
      G.setAnim(e, 1);
      G.castSfx('crumble', e.x, e.y);
      for (let i = 0; i < n; i++) {
        const v = i % 2;
        const t = someone(e);
        const f = G.R.chance(0.5);
        const a = v ? (f ? PI / 2 : -PI / 2) : f ? 0 : PI;
        const x = v ? G.clamp(t.x, A.x0 + 50, A.x1 - 50) : f ? A.x0 - 10 : A.x1 + 10;
        const y = v ? (f ? A.y0 - 10 : A.y1 + 10) : G.clamp(t.y, A.y0 + 40, A.y1 - 40);
        const L = (v ? A.h : A.w) + 20;
        put('worm', {
          x,
          y,
          a,
          L,
          s: 250,
          amp: 34 + G.R.range(0, 16),
          f: L / 46,
          p: G.R.range(0, TAU),
          wait: 0.9,
          life: 0.9 + (L + 200) / 250,
          src: "the serpent's coils",
        });
        yield 0.62;
      }
      G.setAnim(e, 0);
      yield* stroll(e, 1.4, 60);
    };
    /** SIGNATURE. She breathes in. Swim against it, thread the flotsam, and feed her a mine */
    const lGulp = function* (e) {
      const D = e.data;
      const A = area(e);
      const L = live();
      const mx = L.reduce((s, p) => s + p.x, 0) / (L.length || 1);
      const d = mx > A.cx ? 1 : -1;
      yield* glide(e, d > 0 ? A.x0 + 40 : A.x1 - 40, A.cy, 0.8);
      e.face = d;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      const T0 = 5.4 + D.ph * 0.4;
      put('gulp', { x: e.x + d * 16, y: e.y, d, wait: 0.95, life: T0, src: "Vhorrax's throat" });
      for (let i = 0; i < 2 + (G.players.length > 2); i++) {
        const [x, y] = inA(A, A.cx - d * 10 + G.R.range(-46, 46), A.cy + (i - 0.5) * 84 + G.R.range(-14, 14), 30);
        const m = G.spawnEnemy('abyss_mine', x, y, { room: e.room });
        if (m) m.spawnT = 0.3;
      }
      yield 1;
      const n = 14;
      const sp = A.h / n;
      let g = G.R.i(2, n - 5);
      for (let u = 1, i = 0; u < T0 - 0.4; i++) {
        g = G.clamp(g + G.R.pick([-4, -3, 3, 4]), 0, n - 4);
        G.pat('wall', {
          n,
          sp,
          k: i % 2 ? 'abyss_pearl' : 'abyss_bub',
          x: d > 0 ? A.x1 - 6 : A.x0 + 6,
          y: A.cy,
          a: d > 0 ? PI : 0,
          s: 84 + D.ph * 8,
          gapI: [g, g + 3 - (D.ph > 1 ? 1 : 0)],
          life: 5,
          sfx: 'wind',
          src: 'flotsam',
        });
        const w = 0.95 - D.ph * 0.08;
        yield w;
        u += w;
      }
      G.setAnim(e, 5);
      G.castSfx('heavySlash', e.x, e.y);
      yield 0.2;
      G.setAnim(e, 0);
      yield 0.5;
    };
    const lWaves = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + D.ph;
      G.setAnim(e, 1);
      roar(e, '#6af0e0', 120);
      let g = G.R.range(A.y0 + 50, A.y1 - 50);
      for (let i = 0; i < n; i++) {
        const d = i % 2 ? -1 : 1;
        const gs = [round(g)];
        if (D.ph < 2) gs.push(round(g > A.cy ? g - A.h * 0.45 : g + A.h * 0.45));
        put('wave', {
          x0: A.x0,
          x1: A.x1,
          y0: A.y0,
          y1: A.y1,
          d,
          s: 150 + 12 * D.ph,
          wait: i ? 0.8 : 1.1,
          g: gs,
          gw: 24,
          life: 0.8 + A.w / 150 + 0.4,
          src: 'the tide',
        });
        G.castSfx('wind', e.x, e.y);
        g = G.clamp(g + G.R.pick([-1, 1]) * G.R.range(60, 120), A.y0 + 40, A.y1 - 40);
        yield* stroll(e, i ? 1.25 : 1.5, 50, 110, 180);
      }
      G.setAnim(e, 0);
      yield 1.2;
    };
    const lLures = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 6 + 2 * D.ph;
      G.setAnim(e, 6);
      G.castSfx('wind', e.x, e.y);
      yield 0.7;
      e.flags |= HID;
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const k = i % 3 === 2 ? 60 : 0;
        const a = G.R.range(0, TAU);
        const [x, y] = inA(A, t.x + (t.vx || 0) * 0.35 + cos(a) * k, t.y + (t.vy || 0) * 0.35 + sin(a) * k, 22);
        put('bite', { x, y, r: 31, wait: 0.85, life: 1.35, src: 'the wrong light' });
        G.castSfx('note' + (1 + (i % 7)), x, y);
        yield 0.5 - D.ph * 0.05;
      }
      yield 0.6;
      const t = nearest(e);
      const [x, y] = inA(A, t.x, t.y, 40);
      e.x = x;
      e.y = y;
      put('bite', { x, y, r: 48, wait: 0.95, life: 1.4, src: 'Vhorrax' });
      yield 0.97;
      e.flags &= ~HID;
      G.setAnim(e, 5);
      stomp(e, 9);
      G.pat('ring', { n: 22, k: 'abyss_spine', x: e.x, y: e.y, a: 0, s: 104, sfx: 'eshoot2', src: 'Vhorrax' });
      yield 0.5;
      G.setAnim(e, 0);
      yield 0.9;
    };
    const trail = new Map();
    G.on('floor', () => trail.clear());
    /** body segments lie along the path the head swam (drawn only) */
    const bodyOf = e => {
      let t = trail.get(e.id);
      if (!t) {
        t = [];
        for (let i = 0; i < 40; i++) t.push([e.x - e.face * i * 4, e.y + sin(i * 0.3) * 10]);
        trail.set(e.id, t);
      }
      const h = t[0];
      const d = hypot(e.x - h[0], e.y - h[1]);
      if (d > 90) {
        trail.delete(e.id);
        return bodyOf(e);
      }
      for (let k = 4; k <= d; k += 4) {
        t.unshift([h[0] + ((e.x - h[0]) * k) / d, h[1] + ((e.y - h[1]) * k) / d]);
      }
      if (t.length > 44) t.length = 44;
      return t;
    };
    boss('abyss_leviathan', {
      floor: 5,
      name: 'Vhorrax',
      title: 'The Drowning Deep',
      hp: 1600,
      speed: 60,
      r: 18,
      color: '#6ae0c8',
      sh: 16,
      sayY: 34,
      light: 90,
      kids: ['abyss_mine'],
      *prowl(e, t) {
        yield* during(e, t, (e, d) => {
          e.data.w = (e.data.w || 0) + d;
          const q = nearest(e);
          const a = G.ang(e.x, e.y, q.x, q.y) + 1.25 * (sin(e.data.w * 0.4) > 0 ? 1 : -1) + sin(e.data.w * 3) * 0.5;
          G.ai.go(e, a, 88, d);
          e.face = q.x > e.x ? 1 : -1;
        });
      },
      draw(c, e, o) {
        const t = bodyOf(e);
        const n = 12;
        const dive = e.anim === 6 ? max(0, 1 - e.at * 1.6) : 1;
        if (e.flags & HID) return;
        for (let i = n; i > 0; i--) {
          const q = t[min(t.length - 1, i * 3 + 1)];
          G.draw(c, 'abyss_body', i < 5 ? 0 : i < 8 ? 1 : i < 11 ? 2 : 3, q[0], q[1] + 3 + sin(e.t * 4 - i * 0.7) * 2, {
            flash: o.flash,
            alpha: dive,
          });
        }
        const f = e.anim === 9 ? 3 : [2, 3].includes(e.anim) ? 2 : e.anim === 5 ? 1 : floor(e.t * 3) % 2;
        G.glow(c, e.x, e.y, 50, '#2ad0c0', 0.2);
        G.draw(
          c,
          'abyss_levi',
          f,
          e.x + (e.anim === 2 ? sin(e.at * 60) : 0),
          e.y - 4 + (e.anim === 9 ? 5 : sin(e.t * 2) * 2),
          { ...o, alpha: dive, sx: e.anim === 3 ? 1.15 : 1, sy: e.anim === 3 ? 1.15 : 1 },
        );
        dizzy(c, e, 36);
      },
      intro: e => arrive(e, ['#6af0e0', '#ff9ad0', '#fff']),
      shift: e => turn(e, ['#6af0e0', '#ff9ad0', '#fff']),
      phases: [
        [lLunge, lGulp, lTail, lSpit],
        [lGulp, lWaves, lLunge, lLures, lTail],
        [
          function* (e) {
            yield* lLunge(e);
            yield* lSpit(e);
          },
          lGulp,
          function* (e) {
            yield* lTail(e);
            yield* lLunge(e);
          },
          lWaves,
          lLures,
        ],
      ],
    });
    // ---------- theme
    let dim = 0;
    G.themes.abyss = {
      id: 'abyss',
      name: 'Sunken Trench',
      subtitle: 'No light has reached this far.',
      floor: 5,
      void: '#020a12',
      edge: '#2a6472',
      dark: 0.5,
      darkCol: '#01060f',
      sight: 116,
      tiles: {
        floor: 'abyss_floor',
        wallTop: 'abyss_top',
        wallFace: 'abyss_face',
        pit: 'abyss_pit',
        haz: 'abyss_haz',
        spec: 'abyss_spec',
        low: 'abyss_low',
        crack: 'abyss_crack',
        door: 'abyss_door',
      },
      decor: dec,
      decorDensity: 9,
      props: [
        { type: 'abyss_glow', weight: 5 },
        { type: 'abyss_amph', weight: 4 },
        { type: 'abyss_chest', weight: 1 },
      ],
      enemies: ['abyss_lantern', 'abyss_puffer', 'abyss_jelly', 'abyss_crab', 'abyss_eel'],
      miniboss: 'abyss_diver',
      boss: 'abyss_leviathan',
      bosses: ['abyss_leviathan'],
      hazardStyle: { haz: 0.4, spec: 0.5, pit: 0.8, low: 0.6 },
      music: { root: 43, scale: 'dorian', bpm: 84, mood: 'deep' },
      onTile(p, t) {
        if (t === T.HAZ) {
          G.damagePlayer(p, 1, 'a sea urchin');
        } else if (t === T.SPEC) p.slowMul = 1.25;
      },
      drawUnder(c) {
        emblem(c, 'abyss_emblem', 0.75);
        blitPit(
          c,
          [
            [deep, 0.75, 2, -1],
            [glows, 0.5, 6, 0],
          ],
          lip,
        );
      },
      update(dt) {
        camStep(dt);
        const b = find('abyss_leviathan');
        dim += ((b && b.anim === 6 ? 1 : 0) - dim) * min(1, dt * 3);
        this.dark = 0.5 + 0.42 * dim;
        ambient(10, dt, (x, y) =>
          G.part({
            x,
            y,
            vx: rf(-4, 4),
            vy: rf(-22, -9),
            life: rf(1.4, 2.8),
            col: G.R.pick(['#8ae8e0', '#2a8a9a', '#d8fff4']),
            size: Math.random() < 0.25 ? 2 : 1,
          }),
        );
      },
      drawOver(c) {
        drawTalk(c);
      },
      lights: () => [],
    };
    paint(
      'abyss_emblem',
      200,
      200,
      1,
      px => {
        const O = 100;
        px.disc(O, O, 98, '#0f2e3c');
        oval(px, O, O, 97, 97, '#8a5a3a', 0, 2);
        oval(px, O, O, 92, 92, N.d, 0, 1);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          const r = i % 2 ? 60 : 86;
          poly(
            px.x,
            [
              [O + cos(a - 0.13) * 30, O + sin(a - 0.13) * 30],
              [O + cos(a) * r, O + sin(a) * r],
              [O + cos(a + 0.13) * 30, O + sin(a + 0.13) * 30],
            ],
            i % 2 ? '#174656' : '#1f5a66',
          );
        }
        for (let i = 0; i < 260; i++) {
          const a = i * 0.05;
          const r = 4 + i * 0.1;
          px(O + cos(a) * r, O + sin(a) * r, 2, 2, i % 9 < 5 ? '#c08a4a' : '#8a5a3a');
        }
      },
      { outline: false },
    );
    hook('abyss');
  }

  // ====================================================================== THE THUNDERHEAD — a storm somebody shut in a cellar
  {
    const N = {
      k: '#120f1e',
      a: '#231f36',
      b: '#322d4a',
      c: '#443e62',
      d: '#5e5782',
      e: '#8a82b0',
      cu: '#b8643a',
      cl: '#ffa86a',
      cv: '#5ab09a',
      yl: '#ffe45a',
      wh: '#fff8d0',
      bl: '#8ab8ff',
    };
    kind(
      'storm_bolt',
      13,
      7,
      2,
      (px, f) => {
        px(0, 3, 4, 1, '#ffb02a');
        px(3, 1 + f, 3, 3, '#ffe45a');
        px(5, 3 - f, 4, 3, '#ffe45a');
        px(8, 2, 5, 3, '#ffe45a');
        px(9, 3, 3, 1, '#fff');
      },
      { r: 2.7, orient: true, fps: 14 },
    );
    kind(
      'storm_hail',
      7,
      7,
      1,
      px => {
        px.disc(3.5, 3.5, 3, '#5a8ad8');
        px.disc(3.2, 3.2, 2.2, '#c8e4ff');
        px(2, 2, 1, 1, '#fff');
      },
      { r: 2.6 },
    );
    kind(
      'storm_orb',
      11,
      11,
      3,
      (px, f) => {
        px.disc(5.5, 5.5, 5, '#6a2ac8');
        px.disc(5.5, 5.5, 3.6, '#c890ff');
        px.disc(5.5, 5.5, 1.8, '#fff');
        px(1 + f * 3, 1, 1, 2, '#fff');
        px(9 - f * 3, 8, 1, 2, '#fff');
      },
      { r: 3.8, fps: 10 },
    );
    // ---------- tiles
    const slate = (px, a) => {
      px(0, 0, 16, 16, a);
      px(0, 0, 16, 1, N.c);
      px(0, 0, 1, 16, N.c);
      px(0, 15, 16, 1, N.a);
      px(15, 0, 1, 16, N.a);
    };
    paint(
      'storm_floor',
      16,
      16,
      10,
      (px, f) => {
        slate(px, f % 2 ? '#2e2a45' : N.b);
        if (f === 1) {
          px(3, 5, 8, 1, N.a);
          px(5, 10, 7, 1, N.c);
        }
        if (f === 2) {
          px(0, 7, 16, 1, N.a);
          px(0, 8, 16, 1, N.c);
        }
        if (f === 3) {
          px(2, 2, 12, 12, '#1c1a2c');
          for (let i = 0; i < 4; i++) {
            px(3, 3 + i * 3, 10, 1, N.cu);
            px(3, 4 + i * 3, 10, 1, '#5a3024');
          }
        }
        if (f === 4) {
          px.ell(8, 9, 5, 3, '#2a3a5a');
          px.ell(8, 8.6, 4, 2, '#3a5480');
          px(6, 8, 2, 1, '#9ac0f0');
        }
        if (f === 5) {
          px.line(4, 2, 7, 7, N.a);
          px.line(7, 7, 6, 13, N.a);
          px.line(7, 7, 12, 9, N.a);
        }
        if (f === 6) {
          px(0, 0, 3, 3, N.cu);
          px(13, 13, 3, 3, N.cu);
          px(1, 1, 1, 1, N.cl);
          px(14, 14, 1, 1, N.cl);
        }
        if (f === 8) {
          px(4, 11, 2, 1, N.d);
          px(11, 4, 2, 1, N.d);
        }
      },
      TILE,
    );
    paint(
      'storm_top',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, N.k);
        if (f % 2) {
          px.ell(8, 9, 5, 2.4, '#1c182c');
          px.ell(6, 7, 3, 2, '#1c182c');
        }
        if (f === 4) {
          px(7, 4, 1, 4, N.yl);
          px(6, 7, 2, 1, N.yl);
          px(6, 8, 1, 3, N.yl);
        }
      },
      TILE,
    );
    paint(
      'storm_face',
      16,
      16,
      8,
      (px, f) => {
        px(0, 0, 16, 16, '#3a3456');
        px(0, 0, 16, 2, N.d);
        px(0, 0, 16, 1, N.e);
        px(0, 2, 16, 1, N.k);
        for (const [y, o] of [
          [3, 0],
          [7, 5],
          [11, 2],
        ]) {
          px(0, y + 3, 16, 1, N.a);
          px((o + 3) % 16, y, 1, 3, N.a);
          px((o + 11) % 16, y, 1, 3, N.a);
        }
        px(0, 14, 16, 2, N.a);
        if (f === 1 || f === 6) {
          px(7, 2, 3, 13, '#6a3420');
          px(7, 2, 2, 13, N.cu);
          px(7, 2, 1, 13, N.cl);
          px(6, 6, 5, 2, N.cu);
        }
        if (f === 3) {
          px(4, 4, 8, 7, '#14121f');
          px(5, 5, 6, 5, '#26304a');
          px(8, 4, 1, 7, N.cu);
          px(6, 6, 1, 3, N.bl);
        }
        if (f === 5) {
          px(3, 9, 4, 4, N.cv);
          px(4, 11, 7, 3, '#3a7a6a');
        }
      },
      TILE,
    );
    paint(
      'storm_low',
      16,
      16,
      2,
      (px, f) => {
        px(0, 0, 16, 16, N.b);
        if (f) {
          px(2, 5, 12, 10, N.k);
          px(3, 3, 10, 10, '#6a3420');
          px(3, 3, 4, 10, N.cu);
          px(4, 3, 1, 10, N.cl);
          px(3, 5, 10, 1, '#3a1a14');
          px(3, 10, 10, 1, '#3a1a14');
        } else {
          px(1, 5, 14, 10, N.k);
          px(1, 3, 14, 9, N.c);
          px(1, 3, 14, 1, N.e);
          px(8, 3, 1, 9, N.a);
          px(1, 7, 14, 1, N.a);
        }
      },
      TILE,
    );
    paint(
      'storm_crack',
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
          px.line(a, b, c, d, '#07050f');
          px.line(a + 1, b, c + 1, d, '#c8b04a');
        }
      },
      TILE,
    );
    paint(
      'storm_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, N.k);
        px(1, 1, 14, 14, '#6a3420');
        px(1, 1, 14, 2, N.cu);
        px(1, 7, 14, 2, N.cu);
        px(1, 13, 14, 2, N.cu);
        poly(
          px.x,
          [
            [9, 2],
            [5, 9],
            [8, 9],
            [6, 14],
            [12, 6],
            [9, 6],
            [11, 2],
          ],
          N.yl,
        );
      },
      TILE,
    );
    paint(
      'storm_haz',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#14121f');
        for (let i = 0; i < 5; i++) {
          px(1 + i * 3, 0, 2, 16, f === 2 ? '#ffe45a' : f ? '#c87a3a' : '#7a4430');
          px(1 + i * 3, 0, 1, 16, f === 2 ? '#fff' : f ? '#ffc05a' : N.cu);
        }
        px(0, 0, 16, 1, N.a);
        px(0, 15, 16, 1, N.a);
        if (f === 2) {
          px.line(0, 5, 8, 9, '#fff');
          px.line(8, 9, 15, 4, '#fff');
        }
      },
      TILE,
    );
    paint(
      'storm_spec',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#26324f');
        px(2 + f, 3, 5, 1, '#3f5a8a');
        px(9 - f, 8, 5, 1, '#3f5a8a');
        px(4, 12 - f, 4, 1, '#5a80b8');
        px(11, 4 + f, 1, 1, '#c8e4ff');
      },
      TILE,
    );
    paint('storm_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0a0818'), TILE);
    const dec = deco4('storm_dec', [
      px => {
        px.ell(8, 9, 6, 3, '#26324f');
        px.ell(7, 8.6, 4, 2, '#3f5a8a');
        px(6, 8, 2, 1, '#c8e4ff');
      },
      px => {
        poly(
          px.x,
          [
            [4, 12],
            [10, 5],
            [13, 7],
            [8, 13],
          ],
          '#4a1a2a',
        );
        px.line(4, 12, 12, 5, '#c8b8a0');
        px(3, 12, 2, 2, '#c8b8a0');
        px.line(8, 7, 11, 10, '#8a2a3a');
      },
      px => {
        for (let i = 0; i < 6; i++) px(3 + i * 2, 8 + (i % 2), 2, 1, N.cu);
        px(3, 9, 1, 2, N.cl);
      },
      px => {
        px(4, 8, 7, 3, '#1c1a2c');
        px(5, 7, 5, 1, '#1c1a2c');
        px(9, 5, 1, 2, '#3a3a4a');
      },
      px => {
        px(5, 6, 1, 4, '#c8b04a');
        px(6, 9, 2, 1, '#c8b04a');
        px(8, 9, 1, 4, '#c8b04a');
      },
    ]);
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
    const lip = G.canvas(16, 24);
    {
      const px = G.pen(lip.getContext('2d'));
      px(0, 0, 16, 5, N.a);
      px(0, 0, 16, 1, N.cl);
      px(0, 1, 16, 1, '#6a3420');
      px(6, 2, 1, 3, N.k);
      px(0, 5, 16, 2, 'rgba(4,2,14,.6)');
      px(0, 8, 16, 16, '#6a3420');
    }
    // ---------- props
    paint(
      'storm_jar',
      14,
      20,
      3,
      (px, f) => {
        px(2, 17, 10, 2, '#3a1a14');
        px(3, 6, 8, 11, '#26304a');
        px(4, 7, 6, 9, '#4a6aa8');
        px(4, 7, 1, 9, '#c8e4ff');
        px(3, 13, 8, 3, N.cu);
        px(4, 3, 6, 3, N.cu);
        px(4, 3, 6, 1, N.cl);
        px(6, 0, 2, 3, N.cl);
        px.line(6 + (f % 2), 7, 8 - (f % 2), 12, N.yl);
        px(7, 9 + (f % 2), 1, 1, '#fff');
      },
      { oy: 15 },
    );
    paint(
      'storm_crate',
      18,
      18,
      1,
      px => {
        px(1, 4, 16, 13, '#4a3024');
        px(1, 4, 16, 1, '#a8703a');
        px(2, 5, 14, 3, '#7a4a30');
        px(2, 9, 14, 3, '#7a4a30');
        px(2, 13, 14, 3, '#7a4a30');
        px(4, 4, 2, 13, '#a8703a');
        px(12, 4, 2, 13, '#a8703a');
        px.line(6, 1, 9, 4, '#c8b8a0');
      },
      { oy: 13 },
    );
    paint(
      'storm_vase',
      12,
      18,
      1,
      px => {
        px.ell(6, 11, 5, 6, '#2a5a50');
        px.ell(5.6, 10.4, 4, 5, N.cv);
        px(4, 2, 4, 5, N.cv);
        px(3, 2, 6, 1, '#a8e8d0');
        px(4, 8, 1, 4, '#a8e8d0');
      },
      { oy: 13 },
    );
    prop('storm_jar', {
      sprite: 'storm_jar',
      hp: 2,
      fps: 8,
      light: 48,
      cols: [N.yl, '#fff', '#4a6aa8'],
      sfx: 'shatter',
      over: (c, q) => G.glow(c, q.dx, q.dy - 6, 20, '#ffe45a', 0.16 + 0.1 * (sin(q.t * 19) > 0.6)),
    });
    prop('storm_crate', { sprite: 'storm_crate', hp: 2, cols: ['#a8703a', '#4a3024'] });
    prop('storm_vase', { sprite: 'storm_vase', hp: 1, cols: [N.cv, '#a8e8d0'], sfx: 'shatter' });
    // ---------- foes

    enemy('storm_spark', {
      name: 'Static Wraith',
      hp: 13,
      speed: 60,
      r: 6,
      cost: 1,
      fly: true,
      color: N.yl,
      light: 34,
      sh: 8,
      draw(c, e, o) {
        G.draw(c, 'storm_spark', e.t * 12, e.x + (e.anim === 1 ? sin(e.at * 70) * 2 : 0), e.y - 3, {
          ...o,
          rot: e.anim === 2 ? e.at * 20 : 0,
        });
        G.glow(c, e.x, e.y - 3, 14, '#ffe45a', 0.3);
        if (e.anim === 2) G.part({ x: e.x, y: e.y - 3, life: 0.3, col: '#ffe45a', size: 2 });
      },
      *brain(e) {
        yield* during(e, G.R.range(0.8, 1.5), (e, d) => G.ai.strafe(e, d, 60, 110));
        let a = G.ai.aim(e, 0.2);
        for (let i = 0; i < 2; i++) {
          G.setAnim(e, 1);
          lane(e, a, 88, 8, 0.48);
          yield 0.48;
          G.setAnim(e, 2);
          G.castSfx('zap', e.x, e.y);
          yield* rush(e, a, 88, 340);
          a = G.ai.aim(e, 0.1);
        }
        G.setAnim(e, 0);
        G.pat('ring', { n: 4, k: 'storm_bolt', x: e.x, y: e.y - 3, a, s: 104, src: 'a Static Wraith' });
        yield 0.6;
      },
    });

    enemy('storm_vane', {
      name: 'Storm Rook',
      hp: 25,
      speed: 40,
      r: 7,
      cost: 2,
      color: N.cl,
      draw(c, e, o) {
        G.draw(
          c,
          'storm_vane',
          e.anim ? floor(e.at * 16) % 4 : (e.t * 2) % 2,
          e.x,
          e.y - (e.anim ? 0 : abs(sin(e.t * 7)) * 3),
          o,
        );
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 80, 140));
        G.setAnim(e, 1);
        G.castSfx('wind', e.x, e.y);
        yield 0.55;
        const w = G.R.pick([1, -1]);
        const a = G.ai.aim(e);
        for (let i = 0; i < 7; i++) {
          G.pat('ring', {
            n: 4,
            k: 'storm_bolt',
            x: e.x,
            y: e.y - 5,
            a: a + i * 0.2 * w,
            s: 112,
            sfx: i % 2 ? undefined : 'eshoot',
            src: 'a Storm Rook',
          });
          yield 0.15;
        }
        G.setAnim(e, 0);
        yield 0.6;
      },
    });

    enemy('storm_cloud', {
      name: 'Thunderhead',
      hp: 26,
      speed: 58,
      r: 9,
      cost: 2,
      fly: true,
      color: '#8a82b0',
      light: 24,
      sh: 22,
      draw(c, e, o) {
        const y = e.y - 18 + sin(e.t * 2 + e.id) * 2;
        G.draw(c, 'storm_cloud', e.anim ? 2 : (e.t * 2) % 2, e.x + (e.anim ? sin(e.at * 50) : 0), y, o);
        if (!e.anim && G.frame % 5 === 0) {
          G.part({ x: e.x + rf(-9, 9), y: y + 8, vy: 90, life: 0.16, col: '#8ab8ff' });
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(1.1, 1.9), (e, d) => {
          const t = G.ai.target(e);
          if (t && G.dist(e.x, e.y, t.x, t.y) > 6) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), e.speed, d);
        });
        for (let i = 0; i < 2; i++) {
          G.setAnim(e, 1);
          G.castSfx('laserCharge', e.x, e.y);
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 27,
            delay: 0.62,
            active: 0.16,
            dmg: 1,
            style: 'shock',
            color: N.yl,
            src: 'a Thunderhead',
            sfx: 'zap',
          });
          yield 0.66;
          G.pat('ring', {
            n: 7,
            k: 'storm_hail',
            x: e.x,
            y: e.y,
            a: G.ai.aim(e) + PI / 7,
            s: 78,
            src: 'a Thunderhead',
          });
          G.setAnim(e, 0);
          yield* during(e, 0.5, (e, d) => G.ai.chase(e, d, 80));
        }
        yield 0.5;
      },
    });

    enemy('storm_rod', {
      name: 'Galvanist',
      hp: 38,
      speed: 46,
      r: 8,
      cost: 3,
      color: N.yl,
      light: 26,
      draw(c, e, o) {
        G.draw(c, 'storm_rod', e.anim ? 2 : (e.t * 6) % 2, e.x, e.y, o);
        if (e.anim) G.glow(c, e.x + e.face * 7, e.y - 22, 8 + e.at * 14, '#ffe45a', 0.5);
      },
      *brain(e) {
        yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.strafe(e, d, 90, 140));
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        const t = G.ai.target(e) || e;
        const a = G.R.range(0, PI);
        const n = 3;
        for (let i = 0; i < n; i++) {
          const q = a + (i * PI) / n;
          const L = 74;
          G.strike({
            team: 'e',
            shape: 'line',
            x: t.x - cos(q) * L,
            y: t.y - sin(q) * L,
            ang: q,
            len: L * 2,
            w: 9,
            delay: 0.78 + i * 0.14,
            active: 0.16,
            dmg: 1,
            style: 'beam',
            color: N.yl,
            src: 'a Galvanist',
            sfx: 'zap',
          });
        }
        yield 1.25;
        G.setAnim(e, 0);
        yield 0.5;
      },
    });

    enemy('storm_ram', {
      name: 'Storm Ram',
      hp: 64,
      speed: 34,
      r: 13,
      cost: 4,
      heavy: true,
      color: '#6a6098',
      light: 24,
      draw(c, e, o) {
        G.draw(
          c,
          'storm_ram',
          e.anim === 1 ? 2 : (e.t * (e.anim === 2 ? 16 : 5)) % 2,
          e.x + (e.anim === 1 ? -e.face * min(5, e.at * 9) : 0),
          e.y,
          o,
        );
        if (e.anim === 2) G.fx('f4_burst', e.x, e.y + 6, { n: 1, cols: ['#ffe45a', '#fff'], sp: 40 });
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.6), (e, d) => G.ai.chase(e, d));
        for (let i = 0; i < 2; i++) {
          const a = G.ai.aim(e, 0.15);
          e.face = cos(a) > 0 ? 1 : -1;
          G.setAnim(e, 1);
          G.castSfx('laserCharge', e.x, e.y);
          lane(e, a, 240, 22, 0.66);
          yield 0.68;
          G.setAnim(e, 2);
          const w = yield* rush(e, a, 240, 270);
          stomp(e, 5);
          G.pat('ring', { n: w ? 14 : 9, k: 'storm_orb', x: e.x, y: e.y, a, s: 72, src: 'a Storm Ram' });
          G.setAnim(e, 3);
          yield w ? 0.8 : 0.25;
        }
        G.setAnim(e, 0);
        yield 0.5;
      },
    });
    // ---------- miniboss: The Kite That Got Away

    enemy('storm_kite', {
      name: 'The Torn Sail',
      hp: 410,
      speed: 74,
      r: 13,
      cost: 8,
      fly: true,
      heavy: true,
      color: '#ffb02a',
      light: 60,
      barY: 20,
      sh: 24,
      sayY: 36,
      draw(c, e, o) {
        const y = e.y - 10 + sin(e.t * 2.4) * 4;
        const r = sin(e.t * 1.7) * 0.22 + (e.anim === 2 ? cos(e.aux) * 0.5 : 0);
        c.fillStyle = '#8a7c68';
        let px0 = e.x;
        let py0 = y + 20;
        for (let i = 0; i < 11; i++) {
          const q = e.x - e.face * i * 3 + sin(e.t * 5 - i * 0.6) * (3 + i * 0.7);
          const z = y + 20 + i * 3.4;
          dots(c, px0, py0, q, z, 2, 1);
          if (i % 3 === 2) {
            c.fillStyle = i % 2 ? '#7a3226' : '#a8642e';
            c.fillRect(round(q) - 4, round(z) - 1, 3, 1);
            c.fillRect(round(q) - 3, round(z), 6, 1);
            c.fillRect(round(q) + 2, round(z) + 1, 3, 1);
            c.fillRect(round(q) + 1, round(z) + 2, 1, 3);
            c.fillStyle = '#8a7c68';
          }
          px0 = q;
          py0 = z;
        }
        G.draw(c, 'bk_storm_bolt', e.t * 14, px0, py0 + 3, { rot: PI / 2 });
        G.draw(c, 'storm_kite', e.anim ? 2 : (e.t * 2) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), y, {
          flash: o.flash,
          rot: r,
        });
      },
      *brain(e) {
        yield* during(e, 0.9, (e, d) => G.ai.strafe(e, d, 80, 130));
        const A = area(e);
        const k = G.R.i(0, 2);
        if (k === 0) {
          for (let i = 0; i < 4; i++) {
            const t = someone(e);
            const a = G.ang(e.x, e.y, t.x, t.y);
            const L = 230;
            G.setAnim(e, 1);
            lane(e, a, L, 24, 0.55);
            yield 0.57;
            e.aux = G.r2(a);
            G.setAnim(e, 2);
            G.castSfx('wind', e.x, e.y);
            let g = 0;
            yield* rush(e, a, L, 350, d => {
              if ((g += 350 * d) > 42) {
                g = 0;
                G.strike({
                  team: 'e',
                  shape: 'circle',
                  x: round(e.x),
                  y: round(e.y),
                  r: 18,
                  delay: 0.7,
                  active: 0.14,
                  dmg: 1,
                  style: 'shock',
                  color: N.yl,
                  src: 'an iron key',
                });
              }
            });
            G.setAnim(e, 0);
            yield 0.2;
          }
        } else if (k === 1) {
          G.setAnim(e, 1);
          yield 0.5;
          for (let i = 0; i < 5; i++) {
            const a = G.ai.aim(e, 0.15);
            G.pat('fan', {
              n: 9,
              arc: 1.9,
              k: i % 2 ? 'storm_hail' : 'storm_bolt',
              x: e.x,
              y: e.y,
              a,
              s: i % 2 ? 80 : 106,
              sfx: 'eshoot2',
              src: 'the Torn Sail',
            });
            yield 0.42;
          }
          G.setAnim(e, 0);
        } else {
          const [x, y] = [A.cx, A.cy];
          yield* glide(e, x, y, 0.6);
          G.setAnim(e, 1);
          G.castSfx('laserCharge', e.x, e.y);
          const w = G.R.pick([0.75, -0.75]);
          const a = G.ai.aim(e) + 0.7;
          for (let i = 0; i < 4; i++) {
            G.strike({
              team: 'e',
              shape: 'line',
              x: e.x,
              y: e.y,
              ang: a + (i * PI) / 2,
              len: 260,
              w: 11,
              delay: 0.9,
              active: 2.6,
              tick: 0.6,
              spin: w,
              dmg: 1,
              style: 'beam',
              color: N.yl,
              src: 'a live wire',
              sfx: 'laser',
            });
          }
          for (let i = 0; i < 5; i++) {
            yield 0.6;
            G.pat('ring', { n: 9, k: 'storm_hail', x: e.x, y: e.y, a: i * 0.3, s: 70, src: 'the Torn Sail' });
          }
          yield 0.6;
          G.setAnim(e, 0);
        }
        yield 0.35;
      },
    });
    // ---------- BOSS: Big Weather. He leans over the room and hits it. What comes down stays down a moment: that is when you hit back

    const ARM = Array(3).fill(['#0c1420', '#12263a', '#1a3c4c', '#24565e', '#357470']); // the sleeve

    const BIG = 'storm_giant';
    const FIST = 'storm_fist';
    const big = () => find(BIG);
    const fists = () => G.enemyList.filter(m => m.type === FIST && !m.dead).sort((a, b) => a.aux2 - b.aux2);
    const rodsOf = A =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [round(A.cx + a * A.w * 0.27), round(A.cy + b * A.h * 0.25)]);
    const zig = (c, x0, y0, x1, y1, col = N.yl, w = 3, seed = 0) => {
      const n = max(3, round(hypot(x1 - x0, y1 - y0) / 14));
      const a = Math.atan2(y1 - y0, x1 - x0);
      let [u, v] = [x0, y0];
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        const o = i === n ? 0 : ((G.hash(i + ':' + seed + ':' + floor(G.frame / 3)) % 100) / 100 - 0.5) * 14;
        const X = x0 + (x1 - x0) * k - sin(a) * o;
        const Y = y0 + (y1 - y0) * k + cos(a) * o;
        c.fillStyle = col;
        dots(c, u, v, X, Y, 2, w + 1);
        c.fillStyle = '#fff';
        dots(c, u, v, X, Y, 2, max(1, w - 1));
        u = X;
        v = Y;
      }
    };
    /** a ring of thunder rolling out from a blow, open on one side */
    SET.thunder = {
      hit: (q, p) => {
        const u = q.t - q.wait;
        if (u < 0) return 0;
        const d = hypot(p.x - q.x, p.y - 3 - q.y);
        const R = q.r0 + u * q.s;
        return R < q.R && abs(d - R) < 7 && abs(G.angDiff(q.a, G.ang(q.x, q.y, p.x, p.y - 3))) > q.gw ? 1 : 0;
      },
      light: q => [q.x, q.y, q.t > q.wait && q.t < q.wait + 0.3 ? 150 : 40],
      draw(c, q) {
        const u = q.t - q.wait;
        if (u < 0) {
          const k = q.t / q.wait;
          c.fillStyle = '#7dffe0';
          for (const s of [-1, 1]) {
            for (let r = q.r0; r < q.r0 + 90 * k; r += 7) {
              c.globalAlpha = 0.8 * (1 - (r - q.r0) / 100);
              G.dot(c, round(q.x + cos(q.a + s * q.gw) * r) - 1, round(q.y + sin(q.a + s * q.gw) * r) - 1, 2);
            }
          }
          c.globalAlpha = 1;
          return;
        }
        const R = q.r0 + u * q.s;
        if (R > q.R) return;
        const n = ceil(R * 1.5) + 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          if (abs(G.angDiff(q.a, a)) < q.gw) continue;
          const w = sin(a * 14 + q.t * 20) * 2;
          c.fillStyle = i % 3 ? N.yl : '#fff';
          G.dot(c, round(q.x + cos(a) * (R + w)) - 2, round(q.y + sin(a) * (R + w)) - 2, 4);
          c.globalAlpha = 0.4;
          c.fillStyle = '#a878ff';
          G.dot(c, round(q.x + cos(a) * (R - 6 + w)) - 1, round(q.y + sin(a) * (R - 6 + w)) - 1, 3);
          c.globalAlpha = 1;
        }
      },
    };
    /** forked lightning: a seeded tree of beams that fires from the trunk outward */
    P.fork = (b, add, st) => {
      const R = G.rng('fork' + b.seed);
      const go = (x, y, a, L, d) => {
        st({
          shape: 'line',
          x: round(x),
          y: round(y),
          ang: G.r2(a),
          len: L,
          w: 11 - d * 2,
          delay: b.delay + d * 0.13,
          active: 0.2,
          style: 'beam',
          color: N.yl,
        });
        if (d >= b.d) return;
        const X = x + cos(a) * L;
        const Y = y + sin(a) * L;
        const s = R.range(0.35, 0.6);
        go(X, Y, a + s, L * 0.8, d + 1);
        go(X, Y, a - s + R.range(-0.1, 0.1), L * 0.8, d + 1);
      };
      go(b.x, b.y, b.a, b.L, 0);
    };

    // Every part of him (head, two fists) is a foe with a place on the floor and a height. anim: 0 hanging · 1 drawn back · 2 DOWN, hit it · 3 lifting · 4 flat on the floor and moving · 5 blowing · 6 falling · 9 down and dizzy. Hidden = up in the air

    const zOf = e => {
      const a = e.at;
      const h = e.type === BIG ? 34 : 44;
      switch (e.anim) {
        case 1:
          return min(e.type === BIG ? 230 : 104, h + a * 420);
        case 2:
        case 9:
        case 4:
          return 0;
        case 3:
          return h * min(1, a / 0.35);
        case 5:
          return 14 + sin(a * 5) * 3;
        case 6:
          return max(0, (e.type === BIG ? 230 : 104) * (1 - a / 0.13));
        default:
          return h + sin(e.t * 1.8 + (e.aux2 || 0) * 2) * 4;
      }
    };
    const lift = m => {
      if (!m || m.dead) return;
      m.flags |= HID;
      G.setAnim(m, 3);
    };
    const land = m => {
      m.flags &= ~HID;
      G.setAnim(m, 2);
    };
    /** run something for one hand while the rest of him gets on with it; stops when he changes phase or is knocked silly */
    const hand = (e, gen) => {
      const k = e.data.tok;
      G.start(
        (function* () {
          while (!e.dead && e.data.tok === k) {
            const r = gen.next(DT);
            if (r.done) return;
            if (r.value > 0) {
              let t = r.value;
              while (t > 0 && !e.dead && e.data.tok === k) t -= (yield 0) || DT;
            } else {
              yield 0;
            }
          }
        })(),
      );
    };
    const rodHit = (e, x, y, r) => {
      const D = e.data;
      if (!e.aux2 || D.stag) return false;
      const rod = rodsOf(area(e)).find(p => hypot(p[0] - x, p[1] - y) < r);
      if (!rod) return false;
      D.rodT = 20;
      e.aux2 = 0;
      G.castFx('blast', rod[0], rod[1] - 20, { r: 46, color: N.yl });
      G.castSfx('zap', x, y);
      return true;
    };
    /** one blow: shadow, fall, floor, and then `down` seconds of lying there */
    const slam = function* (e, m, x, y, o = {}) {
      const r = o.r || 40;
      const w = o.wait || 0.78;
      const A = area(e);
      const ph = e.data.ph;
      [x, y] = inA(A, x, y, 24).map(round);
      m.data.busy = 1;
      m.flags |= HID;
      G.setAnim(m, 1);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r,
        delay: w,
        active: 0.15,
        dmg: 1,
        style: 'blast',
        color: '#b8d0f8',
        src: o.src || 'a very large fist',
        sfx: 'explode',
      });
      yield* glide(m, x, y, w - 0.22);
      yield 0.07;
      G.setAnim(m, 6);
      yield 0.15;
      land(m);
      stomp(m, o.big ? 12 : 6);
      if (rodHit(e, x, y, r)) {
        stagger[BIG](e, 3.4);
        return;
      }
      if (o.hit) o.hit(x, y);
      yield o.down || 1;
      m.data.busy = 0;
      lift(m);
      yield 0.3;
    };
    const thunderAt = (x, y, e, o = {}) => {
      const t = someone(e);
      put('thunder', {
        x,
        y,
        a: G.ang(x, y, t.x, t.y) + G.R.pick([-1, 1]) * G.R.range(0.45, 1),
        gw: 0.34,
        wait: 0.04,
        r0: 20,
        s: 150 + 14 * e.data.ph,
        R: 340,
        life: 2.4,
        src: 'thunder',
        ...o,
      });
    };
    /** left, right, left, right, then both at once */
    const gFists = function* (e) {
      const D = e.data;
      const F = fists();
      const n = 4 + D.ph;
      if (F.length < 2) return;
      const gap = [0.74, 0.64, 0.56][D.ph];
      for (let i = 0; i < n; i++) {
        const m = F[i % 2];
        const t = someone(e);
        const k = i % 2 ? 0.3 : 0.12;
        hand(
          e,
          slam(e, m, t.x + (t.vx || 0) * k, t.y + (t.vy || 0) * k, {
            down: gap * 2 - 1.12 > 0.2 ? gap * 2 - 1.12 : 0.2,
            wait: 0.7,
            hit: (x, y) => {
              if (D.ph) {
                pat('fork', {
                  x,
                  y,
                  a: G.R.range(0, TAU),
                  L: 62,
                  d: 1,
                  delay: 0.5,
                  seed: G.R.i(1, 9999),
                  src: 'forked lightning',
                });
              }
              G.pat('ring', { n: 8 + 2 * D.ph, k: 'storm_hail', x, y, a: G.R.range(0, 1), s: 74, src: 'Keraunos' });
            },
          }),
        );
        yield gap;
      }
      yield 1.1;
      G.castSfx('bossRoar', e.x, e.y);
      const t = someone(e);
      for (const [i, m] of F.entries()) {
        hand(
          e,
          slam(e, m, t.x + (i ? 40 : -40), t.y, {
            r: 52,
            wait: 0.95,
            down: 2.2,
            big: 1,
            hit: (x, y) => thunderAt(x, y, e),
          }),
        );
      }
      yield 3.5;
    };
    /** SIGNATURE. He takes his head out of the picture, and then he puts it back */
    const gHead = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 1 + (D.ph > 1);
      for (let i = 0; i < n; i++) {
        D.free = 1;
        e.flags |= HID;
        G.castSfx('wind', e.x, e.y);
        G.setAnim(e, 1);
        const t = someone(e);
        const T0 = 1.25 - 0.15 * D.ph;
        yield* during(e, T0, (e, d) => {
          const [x, y] = inA(A, t.x, t.y, 40);
          const k = min(1, d * 7);
          e.x += (x - e.x) * k;
          e.y += (y - e.y) * k;
        });
        const x = round(e.x);
        const y = round(e.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 70,
          delay: 0.84,
          active: 0.18,
          dmg: 2,
          style: 'blast',
          color: N.yl,
          src: 'a falling sky',
          sfx: 'explode',
        });
        yield 0.71;
        G.setAnim(e, 6);
        yield 0.13;
        land(e);
        stomp(e, 16);
        if (rodHit(e, x, y, 74)) {
          stagger[BIG](e, 3.8);
          yield 0;
          return;
        }
        for (let j = 0; j < 1 + D.ph; j++) {
          thunderAt(x, y, e, { wait: 0.06 + j * 0.62, r0: 44, life: 2.4 + j * 0.62 });
        }
        G.pat('ring', {
          n: 16 + 4 * D.ph,
          k: 'storm_bolt',
          x,
          y,
          a: G.R.range(0, 1),
          s: 104,
          delay: 0.1,
          src: 'Keraunos',
        });
        yield i < n - 1 ? 1.1 : 2.9;
        lift(e);
        yield 0.45;
      }
      D.free = 0;
    };
    /** both hands, one row, and you in the middle */
    const gClap = function* (e) {
      const D = e.data;
      const A = area(e);
      const F = fists();
      if (F.length < 2) return;
      for (let i = 0; i < 2 + (D.ph > 0); i++) {
        const t = someone(e);
        const y = round(G.clamp(t.y, A.y0 + 30, A.y1 - 30));
        const x = round(G.clamp(t.x, A.x0 + 70, A.x1 - 70));
        for (const m of F) {
          m.data.busy = 1;
          m.flags |= HID;
          G.setAnim(m, 0);
        }
        const f = [glide(F[0], A.x0 + 18, y, 0.4), glide(F[1], A.x1 - 18, y, 0.4)];
        hand(e, f[0]);
        hand(e, f[1]);
        G.strike({
          team: 'e',
          shape: 'rect',
          x: A.cx,
          y,
          ang: 0,
          len: A.w,
          w: 50,
          delay: 0.92,
          active: 0.2,
          dmg: 1,
          style: 'blast',
          color: '#b8d0f8',
          src: 'a thunderclap',
          sfx: 'explode',
        });
        yield 0.5;
        for (const m of F) G.setAnim(m, 4);
        yield 0.3;
        hand(e, glide(F[0], x - 22, y, 0.16));
        hand(e, glide(F[1], x + 22, y, 0.16));
        yield 0.18;
        for (const m of F) land(m);
        stomp(F[0], 9);
        G.pat('ring', { n: 14 + 2 * D.ph, k: 'storm_orb', x, y, a: G.R.range(0, 1), s: 84, src: 'Keraunos' });
        if (D.ph) {
          for (const s of [-1, 1]) {
            pat('fork', {
              x,
              y,
              a: (s * PI) / 2,
              L: 70,
              d: 2,
              delay: 0.6,
              seed: G.R.i(1, 9999),
              src: 'forked lightning',
            });
          }
        }
        yield i === 1 + (D.ph > 0) ? 1.9 : 0.85;
        for (const m of F) {
          m.data.busy = 0;
          lift(m);
        }
        yield 0.3;
      }
    };
    /** wipes half the room like a table */
    const gSweep = function* (e) {
      const D = e.data;
      const A = area(e);
      const F = fists();
      if (F.length < 2) return;
      for (let i = 0; i < 2 + (D.ph > 1); i++) {
        const t = someone(e);
        const s = i % 2;
        const m = F[s];
        const low = t.y > A.cy;
        const h = A.h * 0.5;
        const y = low ? A.y1 - h / 2 : A.y0 + h / 2;
        const n = 9;
        const w = A.w / n;
        const T0 = 0.95;
        const dt = 0.075;
        m.data.busy = 1;
        m.flags |= HID;
        G.setAnim(m, 0);
        hand(e, glide(m, s ? A.x1 - 10 : A.x0 + 10, y, 0.5));
        G.castSfx('laserCharge', e.x, e.y);
        for (let j = 0; j < n; j++) {
          const c = s ? n - 1 - j : j;
          G.strike({
            team: 'e',
            shape: 'rect',
            x: round(A.x0 + (c + 0.5) * w),
            y: round(y),
            ang: PI / 2,
            len: round(h),
            w: round(w),
            delay: T0 + j * dt,
            active: 0.13,
            dmg: 1,
            style: 'slash',
            color: '#b8d0f8',
            src: 'the back of a hand',
            sfx: j % 4 ? undefined : 'heavySlash',
            quiet: j % 4,
          });
        }
        yield T0 - 0.25;
        G.setAnim(m, 4);
        yield 0.25;
        yield* glide(m, s ? A.x0 + 40 : A.x1 - 40, y, n * dt);
        land(m);
        stomp(m, 6);
        G.pat('fan', {
          n: 9 + 2 * D.ph,
          arc: 2.2,
          k: 'storm_hail',
          x: m.x,
          y: m.y,
          a: s ? 0 : PI,
          s: 96,
          src: 'Keraunos',
        });
        hand(
          e,
          (function* () {
            yield 1.7;
            m.data.busy = 0;
            lift(m);
          })(),
        );
        yield 1.15 - 0.12 * D.ph;
      }
      yield 1.4;
    };
    /** a long breath of hail, and then he has to get his breath back */
    const gBlow = function* (e) {
      const D = e.data;
      const A = area(e);
      D.free = 1;
      G.setAnim(e, 5);
      hand(e, glide(e, A.cx, A.y0 + 34, 0.6));
      G.castSfx('wind', e.x, e.y);
      yield 0.7;
      const sp = 17;
      const w = A.w;
      let s = G.R.pick([1, -1]);
      for (let i = 0; i < 4 + D.ph; i++) {
        const sl = s * 0.55;
        const n = ceil((w + A.h * 0.55) / sp);
        pat('rain', {
          x0: A.x0,
          y0: A.y0,
          w,
          h: A.h,
          sp,
          slope: sl,
          g: G.R.i(4, n - 9),
          gw: 5,
          k: 'storm_hail',
          s: 118 + 8 * D.ph,
          src: 'hail',
          sfx: 'eshoot2',
        });
        if (i % 2) s *= -1;
        if (D.ph && i % 2) {
          const t = someone(e);
          const m = G.R.pick(fists());
          if (m && !m.data.busy) hand(e, slam(e, m, t.x, t.y, { down: 0.8 }));
        }
        yield 0.74;
      }
      yield 0.5;
      G.setAnim(e, 6);
      yield 0.13;
      land(e);
      G.castSfx('stomp', e.x, e.y);
      yield 2.7;
      lift(e);
      D.free = 0;
      yield 0.4;
    };
    enemy(FIST, {
      name: 'Fist',
      hp: 99999,
      speed: 0,
      r: 19,
      cost: 99,
      fly: true,
      heavy: true,
      anchored: true,
      noElite: true,
      touch: 0,
      barY: 9000,
      sh: 8,
      light: 40,
      color: '#6a82bc',
      immune: ['burn', 'poison', 'stun', 'slow'],
      draw(c, e, o) {
        const b = big();
        G.draw(c, 'storm_fistart', (b ? phase(b) : 0) * 2 + (e.anim === 4 ? 1 : 0), e.x, e.y, {
          flash: o.flash,
          flip: e.aux2 > 0,
        });
        if (e.anim === 2 || e.anim === 9) {
          ringLine(c, e.x, e.y - 4, 27 + sin(e.t * 9) * 1.5, '#7dffe0', 0.75);
        }
      },
      onHurt(e, dmg, pid, ang) {
        const b = big();
        if (b && !(b.flags & INV)) G.rpc.dmg(b.id, dmg, 0, ang, 0, pid);
        return 0;
      },
    });
    const loft = (e, dt) => {
      const D = e.data;
      const A = area(e);
      if (D.on && !e.dead && !fists().length) {
        for (const s of [-1, 1]) {
          const m = G.spawnEnemy(FIST, e.x + s * 70, e.y + 30, { room: e.room });
          if (m) {
            m.spawnT = 0;
            m.aux2 = s;
            m.flags |= HID;
          }
        }
      }
      if (D.rodT > 0 && (D.rodT -= dt) <= 0) {
        e.aux2 = 1;
        G.castSfx('chime', e.x, e.y);
      }
      if (e.anim === 3 && e.at > 0.36) G.setAnim(e, D.on === 2 ? 0 : 3);
      const t = nearest(e);
      const k = min(1, dt * 2.6);
      if (!D.free && !D.stag && e.flags & HID) {
        e.x += (G.clamp(t.x * 0.6 + A.cx * 0.4, A.x0 + 60, A.x1 - 60) - e.x) * k;
        e.y += (G.clamp(t.y - 104, A.y0 - 6, A.cy) - e.y) * k;
      }
      for (const m of fists()) {
        if (m.anim === 3 && m.at > 0.36) G.setAnim(m, 0);
        if (!m.data.busy && m.flags & HID && !D.stag) {
          m.x += (G.clamp(e.x + m.aux2 * 104, A.x0 - 10, A.x1 + 10) - m.x) * k * 1.6;
          m.y += (e.y + 34 - m.y) * k * 1.6;
        }
      }
    };
    const allUp = e => {
      e.data.tok = (e.data.tok || 0) + 1;
      e.data.free = 0;
      for (const m of fists()) {
        m.data.busy = 0;
        lift(m);
      }
      lift(e);
    };
    boss(BIG, {
      floor: 5,
      name: 'Keraunos',
      title: 'The Sky That Fell',
      hp: 520,
      speed: 0,
      r: 34,
      color: '#ffe45a',
      sh: 12,
      sayY: 74,
      light: 110,
      touch: 0,
      kids: [FIST],
      start(e) {
        e.flags |= HID;
        e.aux2 = 1;
        e.data.tok = 0;
      },
      tick: loft,
      *prowl(e, t) {
        yield t;
      },
      hurt: (e, d) => d * (e.anim === 2 && !(e.flags & HID) ? 1.25 : 1),
      /* knocked silly: everything he has falls on the floor */ reset(e) {
        const D = e.data;
        const A = area(e);
        D.tok++;
        D.free = 0;
        [e.x, e.y] = inA(A, e.x, e.y, 44);
        for (const m of fists()) {
          m.data.busy = 0;
          if (D.stag) {
            [m.x, m.y] = inA(A, m.x, m.y, 26);
            m.flags &= ~HID;
            G.setAnim(m, 9);
          } else {
            lift(m);
          }
        }
      },
      wake: allUp,
      intro: function* (e) {
        const A = area(e);
        e.flags |= HID;
        e.data.free = 1;
        e.x = A.cx;
        e.y = A.y0 + 30;
        G.setAnim(e, 1);
        G.castFx('f4_cam', A.cx, A.cy, { t: 3.4 });
        yield 0.9;
        for (const [i, m] of fists().entries()) {
          m.data.busy = 1;
          m.x = A.cx + (i ? 90 : -90);
          m.y = A.cy - 20;
          G.setAnim(m, 6);
          yield 0.14;
          G.setAnim(m, 2);
          stomp(m, 9);
          yield 0.45;
        }
        G.setAnim(e, 3);
        yield 0.5;
        roar(e, '#ffe45a', 200);
        G.setAnim(e, 5);
        yield 1;
        allUp(e);
        yield 0.3;
      },
      shift: function* (e) {
        const A = area(e);
        allUp(e);
        e.data.free = 1;
        yield 0.3;
        yield* glide(e, A.cx, A.y0 + 40, 0.5);
        G.setAnim(e, 5);
        roar(e, '#ffe45a', 260);
        burst(e, ['#ffe45a', '#c890ff', '#fff'], 40, 170);
        yield 1;
        allUp(e);
        yield 0.35;
      },
      draw(c, e, o) {
        giant(c, e, phase(e), e.y, e.anim === 9 ? 2 : e.anim === 2 ? (e.at < 0.5 ? 0 : 2) : 0, { flash: o.flash });
        ringLine(c, e.x, e.y - 12, 52 + sin(e.t * 9) * 1.5, '#7dffe0', 0.7);
        dizzy(c, e, 84);
      },
      phases: [
        [gFists, gHead, gSweep, gBlow],
        [gClap, gHead, gFists, gSweep, gBlow],
        [
          gFists,
          gHead,
          function* (e) {
            yield* gSweep(e);
            yield* gClap(e);
          },
          gBlow,
          gHead,
        ],
      ],
    });
    /** what is hanging in the air is drawn over everything; its shadow is on the floor */
    const loomShade = c => {
      const e = big();
      if (!e) return;
      for (const m of [e, ...fists()]) {
        if (m.flags & HID) {
          const z = zOf(m);
          const k = max(0.35, 1 - z / 260);
          const r = m.type === BIG ? 46 : 21;
          c.globalAlpha = 0.42;
          G.pen(c).ell(m.x, m.y + 4, r * k, r * k * 0.42, '#05030e');
          c.globalAlpha = 1;
        }
      }
    };
    // Between blows he leans in: whatever part of the room you are in, his face, shoulders and fists hang at the top of your screen. Only the picture moves; the shadows and the hits stay where they are.
    const giant = (c, e, ph, y, face, o) => {
      G.draw(c, 'storm_body', ph, e.x, y, o);
      G.draw(c, 'storm_head', ph * 3 + face, e.x, y + 4 + (face === 2 ? 5 + sin(e.t * 3) : sin(e.t * 1.6) * 1.4), {
        ...o,
        rot: face === 2 ? sin(e.t * 2.1) * 0.06 : 0,
      });
    };
    const lean = (y, z, top) => {
      const w = max(0, min(1, z / 34, 1 - (z - 56) / 70));
      return w ? max(y, y + (G.cam.y - G.view.h / 2 + top - y) * w) : y;
    };
    const loom = c => {
      const e = big();
      if (!e || e.dead || !e.data) return;
      const ph = phase(e);
      const hz = zOf(e);
      const up = e.flags & HID;
      const hy = lean(e.y - hz, hz, 88);
      const L = G.locals();
      const over = (x, y, w, h) => L.some(p => abs(p.x - x) < w && p.y < y + 14 && p.y > y - h);
      const al = over(e.x, hy, 62, 78) ? 0.5 : 1;
      const R = ARM[ph];
      const F = fists()
        .filter(m => m.flags & HID)
        .map(m => {
          const z = zOf(m);
          return [m, lean(m.y - z, z, 104)];
        });
      if (up && hz < 215) {
        G.glow(c, e.x, hy - 36, 70, ph === 2 ? '#ff8a3a' : '#8a6aff', 0.2 * al);
        c.globalAlpha = al;
        for (const [m, y] of F) {
          G.limb(c, e.x + m.aux2 * 66, hy - 6, m.x, y - 32, R, null, {
            w: 15,
            w1: 13,
            side: m.aux2,
            bend: 14,
            plain: 1,
          });
        }
        c.globalAlpha = 1;
        giant(c, e, ph, hy, e.anim === 5 ? 1 : 0, { alpha: al });
        if (G.hash(floor(e.t * 7) + 'q' + e.id) % 9 === 0) {
          zig(c, e.x + rf(-46, 46), hy - 60, e.x + rf(-50, 50), hy - 10, N.yl, 1, 3);
        }
      }
      for (const [m, y] of F) {
        G.draw(c, 'storm_fistart', ph * 2 + (m.anim === 4 ? 1 : 0), m.x, y, {
          flip: m.aux2 > 0,
          alpha: over(m.x, y, 24, 40) ? 0.6 : 1,
        });
      }
    };
    const flash = { t: 0 };
    // ---------- theme. HAZ = copper gratings that go live a patch at a time
    const live0 = (x, y) => (G.time * 0.9 + (((x >> 2) * 7 + (y >> 2) * 13) % 10) * 0.32) % 3.2;
    G.themes.storm = {
      id: 'storm',
      name: 'The Thunderhead',
      subtitle: 'The storm was buried alive.',
      floor: 5,
      void: '#0c0a16',
      edge: '#b8643a',
      dark: 0.42,
      darkCol: '#07041a',
      sight: 122,
      tiles: {
        floor: 'storm_floor',
        wallTop: 'storm_top',
        wallFace: 'storm_face',
        pit: 'storm_pit',
        haz: 'storm_haz',
        spec: 'storm_spec',
        low: 'storm_low',
        crack: 'storm_crack',
        door: 'storm_door',
      },
      decor: dec,
      decorDensity: 8,
      props: [
        { type: 'storm_jar', weight: 5 },
        { type: 'storm_crate', weight: 3 },
        { type: 'storm_vase', weight: 3 },
      ],
      enemies: ['storm_spark', 'storm_vane', 'storm_cloud', 'storm_rod', 'storm_ram'],
      miniboss: 'storm_kite',
      boss: 'storm_giant',
      bosses: ['storm_giant'],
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
        blitPit(c, [[murk, 0.7, 9, 2]], lip);
        const b = big();
        loomShade(c);
        if (b) {
          for (const [x, y] of rodsOf(area(b))) {
            if (b.aux2) ringLine(c, x, y, 13 + sin(G.time * 5) * 1.5, '#7dffe0', 0.7);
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
        const b = big();
        return b ? rodsOf(area(b)).map(([x, y]) => ({ x, y: y - 30, r: b.aux2 ? 34 : 14 })) : [];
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
}
