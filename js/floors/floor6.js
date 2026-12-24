// floor6.js — "The Last Page": The Last Carnival · The Unmade. Uses the toolbox at the end of floor4.js (G.kit4).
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
    say,
    drawTalk,
    camStep,
    P,
    pat,
    phase,
    SET,
    put,
    unput,
    dots,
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
  const enemy = (id, o) => K.enemy(id, { floor: 6, ...o });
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

  // ====================================================================== THE LAST CARNIVAL
  {
    const N = {
      k: '#1a0d22',
      a: '#3a1a34',
      b: '#5a2a42',
      c: '#7a3c50',
      wd: '#8a5a3a',
      wl: '#c08a56',
      rd: '#d8303a',
      cr: '#ffecc8',
      go: '#ffc83a',
      bl: '#3a8ae0',
      pk: '#ff6ab0',
    };
    const CONF = ['#ff4a5a', '#ffc83a', '#4ac8ff', '#ff8ad0', '#8ae05a'];
    ['#e8303a', '#2a7ae0', '#e0a01a'].forEach((c, i) =>
      kind(
        'carnival_ball' + i,
        9,
        9,
        2,
        (px, f) => {
          px.disc(4.5, 4.5, 4, c);
          if (f) {
            px(1, 4, 7, 2, '#fff');
          } else {
            px(4, 1, 2, 7, '#fff');
          }
          px(2, 2, 2, 2, '#fff');
        },
        { r: 3.1, fps: 8 },
      ),
    );
    kind(
      'carnival_knife',
      15,
      7,
      1,
      px => {
        px(0, 2, 5, 3, '#a02a3a');
        px(5, 1, 2, 5, N.go);
        px(7, 2, 6, 3, '#dfe8f4');
        px(7, 2, 7, 1, '#fff');
        px(13, 3, 2, 1, '#fff');
      },
      { r: 2.5, orient: true },
    );
    kind(
      'carnival_corn',
      8,
      8,
      2,
      (px, f) => {
        px.disc(4, 4, 3, '#e8b83a');
        px.disc(3 + f, 3, 2, '#fffbe8');
        px.disc(5 - f, 5, 1.6, '#fffbe8');
      },
      { r: 2.6, spin: 4 },
    );

    // what the juggler has in the air is the same ball, worn; the bright ones are the ones that can hurt
    paint('carnival_jball', 7, 7, 3, (px, f) => {
      const C = [
        ['#3a1418', '#7a2a2a', '#a8483a'],
        ['#161e30', '#2e4464', '#52708e'],
        ['#3e2a12', '#86602a', '#b88e48'],
      ][f];
      px(2, 0, 3, 7, C[0]);
      px(0, 2, 7, 3, C[0]);
      px(1, 1, 5, 5, C[1]);
      px(1, 2, 2, 2, C[2]);
      px(2, 1, 2, 1, C[2]);
      px(3, 5, 3, 1, C[0]);
      px(5, 3, 1, 2, C[0]);
    });
    const BALLS = ['carnival_ball0', 'carnival_ball1', 'carnival_ball2'];
    // ---------- tiles: a sawdust-and-boards midway
    const boards = (px, o = 0) => {
      for (let i = 0; i < 4; i++) {
        px(0, i * 4, 16, 4, (i + o) % 2 ? '#6e4236' : '#7a4a3a');
        px(0, i * 4, 16, 1, '#8e5a44');
        px(0, i * 4 + 3, 16, 1, '#4e2c2c');
      }
      px(4 + o * 5, 0, 1, 4, '#4e2c2c');
      px(11 - o * 4, 8, 1, 4, '#4e2c2c');
    };
    paint(
      'carnival_floor',
      16,
      16,
      10,
      (px, f) => {
        boards(px, f % 3);
        if (f === 1) {
          px(4, 6, 1, 1, '#ff4a5a');
          px(10, 11, 1, 1, N.go);
          px(12, 3, 1, 1, '#4ac8ff');
        }
        if (f === 3) {
          px.ell(8, 9, 5, 3, '#a8784e');
          px.ell(7, 8, 3, 1.6, '#c0925e');
        }
        if (f === 5) {
          px(2, 2, 1, 1, '#ffd0a0');
          px(13, 14, 1, 1, '#ffd0a0');
        }
        if (f === 7) {
          px(6, 5, 5, 3, '#ff8ab0');
          px(6, 5, 1, 3, '#c84a7a');
          px(8, 6, 2, 1, '#fff');
        }
        if (f === 8) {
          px(3, 12, 2, 1, '#8ae05a');
          px(9, 3, 1, 2, '#ff8ad0');
        }
      },
      TILE,
    );
    paint(
      'carnival_top',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, N.k);
        for (let i = 0; i < 16; i += 8) px(i, 0, 4, 16, '#24122e');
        if (f === 2) px(6, 7, 2, 2, '#5a3a1a');
        if (f === 4) {
          px(9, 9, 2, 2, N.go);
          px(9, 9, 1, 1, '#fff');
        }
      },
      TILE,
    );
    paint(
      'carnival_face',
      16,
      16,
      8,
      (px, f) => {
        for (let i = 0; i < 4; i++) {
          px(i * 4, 0, 4, 16, i % 2 ? N.cr : N.rd);
          px(i * 4 + 3, 0, 1, 16, i % 2 ? '#d8b890' : '#8a1a2a');
        }
        px(0, 0, 16, 2, N.go);
        px(0, 2, 16, 1, '#8a4a1a');
        for (let i = 0; i < 4; i++) {
          px(i * 4, 3, 4, 2, i % 2 ? N.rd : N.cr);
          px(i * 4 + 1, 5, 2, 1, i % 2 ? N.rd : N.cr);
        }
        px(0, 13, 16, 3, '#4e2c2c');
        px(0, 13, 16, 1, N.wl);
        if (f === 2 || f === 5) {
          px(3, 6, 10, 6, '#2a1020');
          px(4, 7, 8, 4, '#ffe0a0');
          px(6, 8, 1, 2, '#a02a3a');
          px(9, 8, 1, 2, '#a02a3a');
          px(7, 10, 2, 1, '#a02a3a');
        }
        if (f === 4) {
          px(7, 6, 2, 3, '#fff0b0');
          px(6, 7, 4, 1, '#ffc83a');
        }
      },
      TILE,
    );
    paint(
      'carnival_low',
      16,
      16,
      2,
      (px, f) => {
        boards(px);
        if (f) {
          px(1, 5, 14, 10, N.k);
          px(1, 4, 14, 9, '#a02a3a');
          px(1, 4, 14, 2, N.go);
          px(1, 11, 14, 2, N.go);
          for (let i = 0; i < 3; i++) px(3 + i * 4, 7, 2, 3, N.cr);
        } else {
          px(2, 3, 12, 12, N.k);
          px.ell(8, 12, 6, 3, '#a87a3a');
          px(2, 6, 12, 6, '#c8963e');
          px.ell(8, 6, 6, 3, '#e8c06a');
          px.ell(8, 6, 3, 1.4, '#a87a3a');
          px(2, 9, 12, 1, '#7a4a2a');
        }
      },
      TILE,
    );
    paint(
      'carnival_crack',
      16,
      16,
      1,
      px => {
        for (const [a, b, c, d] of [
          [8, 1, 6, 6],
          [6, 6, 10, 9],
          [10, 9, 7, 15],
        ]) {
          px.line(a, b, c, d, '#1a0d22', 2);
          px.line(a + 2, b, c + 2, d, '#fff');
        }
      },
      TILE,
    );
    paint(
      'carnival_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, N.k);
        for (let i = 0; i < 4; i++) px(i * 4, 1, 4, 14, i % 2 ? N.cr : N.rd);
        poly(
          px.x,
          [
            [8, 3],
            [13, 15],
            [3, 15],
          ],
          N.k,
        );
        px(0, 0, 16, 1, N.go);
        px(7, 1, 2, 2, N.go);
      },
      TILE,
    );
    paint(
      'carnival_haz',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#2a1020');
        for (let i = 0; i < 4; i++) {
          const h = f === 2 ? 9 : f ? 4 : 1;
          px(1 + i * 4, 13 - h, 2, h, '#dfe8f4');
          px(1 + i * 4, 13 - h, 1, h, '#fff');
          px(1 + i * 4, 13, 2, 2, '#8a4a1a');
        }
        px(0, 15, 16, 1, N.go);
        px(0, 0, 16, 1, N.go);
      },
      TILE,
    );
    paint(
      'carnival_spec',
      16,
      16,
      2,
      (px, f) => {
        px(0, 0, 16, 16, '#2a4a8a');
        px(1, 1, 14, 14, '#3a6ac0');
        px(2, 2, 12, 12, '#4a86e0');
        poly(
          px.x,
          [
            [4 + f, 4],
            [9 + f, 8],
            [4 + f, 12],
          ],
          '#fff',
        );
        poly(
          px.x,
          [
            [8 + f, 4],
            [13 + f, 8],
            [8 + f, 12],
          ],
          '#ffe0f0',
        );
      },
      TILE,
    );
    paint('carnival_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0c0616'), TILE);
    const dec = deco4('carnival_dec', [
      px => {
        for (let i = 0; i < 9; i++) px(((i * 5) % 14) + 1, ((i * 7) % 13) + 2, (i % 2) + 1, 1, CONF[i % 5]);
      },
      px => {
        px(4, 8, 7, 4, '#ffecc8');
        px(4, 8, 7, 1, '#d8303a');
        px(6, 5, 1, 3, '#fff');
        px(9, 6, 1, 2, '#fff');
        px(5, 6, 2, 1, '#e8b83a');
      },
      px => {
        px(5, 7, 6, 4, '#ff8ab0');
        px(5, 7, 1, 4, '#c84a7a');
        px(7, 8, 3, 1, '#fff');
        px(7, 10, 2, 1, '#fff');
      },
      px => {
        px.ell(8, 9, 6, 3, '#a8784e');
        px(5, 8, 2, 1, '#d8a870');
        px(9, 10, 3, 1, '#7a5236');
      },
      px => {
        px.line(3, 12, 11, 5, '#fff');
        px(11, 4, 3, 2, '#8ae05a');
        px(10, 3, 2, 2, '#8ae05a');
      },
    ]);
    const night = wrapCanvas(256, (x, n) => {
      const R = G.rng('midway');
      const px = G.pen(x);
      x.fillStyle = '#0c0616';
      x.fillRect(0, 0, n, n);
      for (let i = 0; i < 110; i++) {
        px(R.i(0, n - 1), R.i(0, n - 1), 1, 1, R.pick(['#5a3a7a', '#a87ac0', '#ffe0a0']));
      }
      for (const [a, b, r] of [
        [70, 70, 34],
        [180, 170, 46],
      ]) {
        oval(px, a, b, r, r, '#3a1a4a', 0, 2);
        for (let i = 0; i < 12; i++) {
          const q = (i / 12) * TAU;
          px.line(a, b, a + cos(q) * r, b + sin(q) * r, '#2a1238');
          px(a + cos(q) * r - 1, b + sin(q) * r - 1, 3, 3, CONF[i % 5]);
        }
      }
    });
    const lip = G.canvas(16, 24);
    {
      const px = G.pen(lip.getContext('2d'));
      px(0, 0, 16, 5, '#4e2c2c');
      px(0, 0, 16, 1, N.go);
      for (let i = 0; i < 16; i += 4) px(i, 1, 2, 2, N.rd);
      px(0, 5, 16, 2, 'rgba(6,2,12,.6)');
      px(0, 8, 16, 16, '#4e2c2c');
    }
    // ---------- props
    paint(
      'carnival_lamp',
      14,
      28,
      3,
      (px, f) => {
        px(6, 8, 2, 18, '#3a1a34');
        px(6, 8, 1, 18, N.go);
        px(3, 25, 8, 2, '#3a1a34');
        px(2, 8, 10, 1, '#3a1a34');
        for (const [x, y, i] of [
          [2, 6, 0],
          [11, 6, 1],
          [7, 3, 2],
        ]) {
          px.disc(x, y, 2.6, i === f ? '#fff6c8' : '#ffb03a');
          px(x - 1, y - 1, 1, 1, '#fff');
        }
      },
      { oy: 23 },
    );
    paint(
      'carnival_cart',
      22,
      22,
      1,
      px => {
        px(2, 9, 18, 8, '#a02a3a');
        px(2, 9, 18, 1, '#ff6a6a');
        px(4, 11, 14, 4, N.cr);
        px(6, 12, 10, 1, N.rd);
        px(3, 1, 16, 4, N.rd);
        for (let i = 0; i < 4; i++) px(3 + i * 4, 1, 2, 5, N.cr);
        px(4, 5, 1, 4, N.go);
        px(17, 5, 1, 4, N.go);
        px.ell(11, 8, 5, 2, '#fffbe8');
        for (const x of [6, 16]) {
          px.disc(x, 18, 3, '#3a1a34');
          px.disc(x, 18, 1.4, N.go);
        }
      },
      { oy: 17 },
    );
    paint(
      'carnival_prize',
      14,
      16,
      3,
      (px, f) => {
        const c = [
          ['#8a5a3a', '#c89060'],
          ['#c84a8a', '#ff9ad0'],
          ['#3a7a5a', '#8ae0a0'],
        ][f];
        px.disc(4, 4, 2, c[0]);
        px.disc(10, 4, 2, c[0]);
        px.disc(7, 6, 4, c[1]);
        px.ell(7, 12, 4.4, 4, c[1]);
        px.ell(7, 13, 2.4, 2.4, '#ffecc8');
        px(5, 5, 1, 1, '#1a0a20');
        px(9, 5, 1, 1, '#1a0a20');
        px(6, 7, 2, 1, '#1a0a20');
        px(5, 9, 4, 1, N.rd);
      },
      { oy: 12 },
    );
    prop('carnival_lamp', {
      sprite: 'carnival_lamp',
      hp: 2,
      fps: 4,
      light: 58,
      cols: ['#fff6c8', '#ffb03a', '#3a1a34'],
      sfx: 'shatter',
      over: (c, q) => G.glow(c, q.dx, q.dy - 17, 28, '#ffb84a', 0.22),
    });
    prop('carnival_cart', {
      sprite: 'carnival_cart',
      hp: 3,
      cols: ['#fffbe8', '#e8b83a', N.rd],
      pop: q => G.castFx('f4_burst', q.x, q.y, { n: 26, cols: ['#fffbe8', '#e8b83a'], sp: 120, size: 2 }),
    });
    prop('carnival_prize', { sprite: 'carnival_prize', hp: 1, cols: ['#c89060', '#ff9ad0', '#fff'], chance: 0.5 });
    // ---------- foes

    enemy('carnival_hound', {
      name: 'Flayed Hound',
      hp: 14,
      speed: 84,
      r: 7,
      cost: 1,
      color: '#ff5aa0',
      draw(c, e, o) {
        G.draw(c, 'carnival_hound', e.t * 9, e.x, e.y - abs(sin(e.t * 8)) * 4 + (e.anim ? 2 : 0), {
          ...o,
          sx: e.anim ? 1 + e.at * 0.5 : 1,
          sy: e.anim ? 1 + e.at * 0.4 : 1,
        });
      },
      *brain(e) {
        yield* during(e, G.R.range(0.8, 1.4), (e, d) => G.ai.strafe(e, d, 50, 90));
        const a = G.ai.aim(e, 0.2);
        G.setAnim(e, 1);
        lane(e, a, 110, 12, 0.5);
        yield 0.5;
        G.setAnim(e, 0);
        yield* rush(e, a, 110, 250);
        yield 0.7;
      },
      onDeath(e) {
        G.pat('ring', {
          n: 7,
          k: 'carnival_ball0',
          x: e.x,
          y: e.y,
          a: G.R.range(0, 1),
          s: 62,
          delay: 0.35,
          sfx: 'eshoot2',
          src: 'a bursting hound',
        });
      },
    });

    enemy('carnival_juggler', {
      name: 'Cutthroat',
      hp: 27,
      speed: 44,
      r: 7,
      cost: 2,
      color: N.go,
      draw(c, e, o) {
        G.draw(c, 'carnival_juggler', (e.t * 6) % 2, e.x, e.y, o);
        if (e.anim !== 2) {
          for (let i = 0; i < 3; i++) {
            const u = (e.t * (e.anim ? 2 : 1.1) + i / 3) % 1;
            G.draw(c, 'carnival_jball', i, e.x + cos(u * PI) * 9, e.y - 12 - sin(u * PI) * 17);
          }
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.strafe(e, d, 90, 145));
        G.setAnim(e, 1);
        yield 0.55;
        G.setAnim(e, 2);
        for (let i = 0; i < 3; i++) {
          G.pat('fan', {
            n: 3,
            arc: 0.7,
            k: BALLS[i],
            x: e.x,
            y: e.y - 8,
            a: G.ai.aim(e, 0.15),
            s: 78 + i * 18,
            bounce: 2,
            life: 4,
            sfx: 'eshoot',
            src: 'a Cutthroat',
          });
          yield 0.2;
        }
        G.setAnim(e, 0);
        yield 0.6;
      },
    });

    enemy('carnival_jack', {
      name: 'The Box',
      hp: 36,
      speed: 0,
      r: 9,
      cost: 3,
      heavy: true,
      color: '#4a8ae8',
      draw(c, e, o) {
        const z = e.anim === 3 ? sin(min(1, e.at / 0.5) * PI) * 26 : 0;
        if (z) G.pen(c).ell(e.x, e.y + 5, 10, 4, 'rgba(0,0,0,.35)');
        G.draw(c, 'carnival_jack', e.anim === 2 ? 2 : 0, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y - z, o);
      },
      *brain(e) {
        yield G.R.range(0.4, 0.8);
        for (let i = 0; i < 2; i++) {
          const t = G.ai.target(e);
          if (!t) break;
          const a = G.ang(e.x, e.y, t.x, t.y);
          const L = min(80, G.dist(e.x, e.y, t.x, t.y));
          G.setAnim(e, 3);
          yield* rush(e, a, L, L / 0.5 + 1);
          G.castSfx('stomp', e.x, e.y);
          G.setAnim(e, 0);
          yield 0.22;
        }
        G.setAnim(e, 1);
        G.castSfx('gear', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 40,
          delay: 0.7,
          active: 0.14,
          dmg: 1,
          style: 'slash',
          color: N.pk,
          src: 'the Box',
          sfx: 'heavySlash',
        });
        yield 0.72;
        G.setAnim(e, 2);
        G.pat('ring', {
          n: 14,
          k: 'carnival_corn',
          x: e.x,
          y: e.y - 8,
          a: G.ai.aim(e) + 0.22,
          s: 86,
          sfx: 'eshoot2',
          src: 'the Box',
        });
        yield 1;
        G.setAnim(e, 0);
      },
    });

    enemy('carnival_mime', {
      name: 'Hollow Mime',
      hp: 28,
      speed: 50,
      r: 7,
      cost: 2,
      color: '#e8e0f8',
      draw(c, e, o) {
        G.draw(c, 'carnival_mime', e.anim ? 2 : (e.t * 6) % 2, e.x, e.y, o);
        if (e.anim === 1) {
          const a = e.aux;
          c.save();
          c.translate(e.x, e.y - 4);
          c.rotate(a);
          c.globalAlpha = 0.3 + e.at * 0.6;
          c.fillStyle = '#d8f0ff';
          c.fillRect(13, -34, 4, 68);
          c.fillStyle = '#fff';
          c.fillRect(13, -34, 1, 68);
          c.restore();
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 80, 130));
        const a = G.ai.aim(e, 0.1);
        e.aux = G.r2(a);
        G.setAnim(e, 1);
        G.castSfx('clink', e.x, e.y);
        yield 0.65;
        const g = G.R.i(1, 6);
        G.pat('wall', {
          n: 9,
          sp: 14,
          k: 'carnival_corn',
          x: e.x + cos(a) * 16,
          y: e.y - 4 + sin(a) * 16,
          a,
          s: 98,
          gapI: [g, g],
          sfx: 'eshoot2',
          src: 'a wall that was not there',
        });
        G.setAnim(e, 2);
        yield 0.35;
        G.pat('fan', {
          n: 3,
          arc: 0.3,
          k: 'carnival_knife',
          x: e.x,
          y: e.y - 4,
          a: G.ai.aim(e, 0.2),
          s: 135,
          src: 'a Hollow Mime',
        });
        yield 0.5;
        G.setAnim(e, 0);
      },
    });

    enemy('carnival_eleph', {
      name: 'Chained Behemoth',
      hp: 66,
      speed: 32,
      r: 14,
      cost: 4,
      heavy: true,
      color: '#6e6890',
      draw(c, e, o) {
        G.draw(c, 'carnival_eleph', e.anim ? 2 : (e.t * 4) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.6), (e, d) => G.ai.chase(e, d));
        const a = G.ai.aim(e, 0.15);
        G.setAnim(e, 1);
        if (G.R.chance(0.5)) {
          G.castSfx('laserCharge', e.x, e.y);
          G.strike({
            team: 'e',
            shape: 'cone',
            x: e.x,
            y: e.y,
            ang: a,
            len: 96,
            arc: 1.1,
            delay: 0.72,
            active: 0.3,
            dmg: 1,
            style: 'holy',
            color: N.go,
            src: 'a Chained Behemoth',
            sfx: 'bossRoar',
          });
          yield 0.75;
          for (let i = 0; i < 3; i++) {
            G.pat('fan', {
              n: 7,
              arc: 1.6,
              k: BALLS[i],
              x: e.x,
              y: e.y - 6,
              a,
              s: 78 + i * 12,
              src: 'a Chained Behemoth',
            });
            yield 0.16;
          }
        } else {
          for (let i = 1; i < 4; i++) {
            G.strike({
              team: 'e',
              shape: 'ring',
              x: e.x,
              y: e.y,
              r: 20 + i * 26,
              r2: i * 26 - 4,
              delay: 0.4 + i * 0.3,
              active: 0.14,
              dmg: 1,
              style: 'blast',
              color: '#c89a6a',
              src: 'a crushing weight',
              quiet: 1,
            });
          }
          for (let i = 0; i < 3; i++) {
            yield i ? 0.3 : 0.7;
            stomp(e, 4);
          }
        }
        G.setAnim(e, 0);
        yield 0.8;
      },
    });
    // ---------- miniboss: Gallopade, the horse that left the carousel

    enemy('carnival_horse', {
      name: 'The Carousel',
      hp: 430,
      speed: 96,
      r: 13,
      cost: 8,
      fly: true,
      heavy: true,
      color: '#ff6ab0',
      light: 64,
      barY: 26,
      sayY: 40,
      draw(c, e, o) {
        G.draw(c, 'carnival_horse', e.anim === 1 ? 2 : (e.t * 8) % 2, e.x, e.y - 3 + sin(e.t * 6) * 4, o);
        if (G.frame % 4 === 0) {
          G.part({ x: e.x + rf(-14, 14), y: e.y + 10, vy: -14, life: 0.7, col: G.R.pick(CONF), size: 2 });
        }
      },
      *brain(e) {
        yield* during(e, 0.8, (e, d) => G.ai.strafe(e, d, 80, 120));
        const A = area(e);
        const k = G.R.i(0, 2);
        if (k === 0) {
          // round and round, tighter each lap
          const t = someone(e);
          const cx0 = G.clamp(t.x, A.x0 + 110, A.x1 - 110);
          const cy0 = G.clamp(t.y, A.y0 + 84, A.y1 - 84);
          const w = G.R.pick([1, -1]);
          const a0 = G.ang(cx0, cy0, e.x, e.y);
          yield* glide(e, ...inA(A, cx0 + cos(a0) * 118, cy0 + sin(a0) * 86, 16), 0.5);
          let c = 0;
          yield* during(e, 4.4, (e, d, u) => {
            const a = a0 + w * u * 2.7;
            const r = 1 - u * 0.14;
            const x = cx0 + cos(a) * 118 * r;
            const y = cy0 + sin(a) * 86 * r;
            e.face = x > e.x ? 1 : -1;
            [e.x, e.y] = inA(A, x, y, 14);
            if ((c -= d) < 0) {
              c = 0.17;
              G.shoot({
                k: BALLS[floor(u * 6) % 3],
                x: e.x,
                y: e.y,
                a: a + PI,
                s: 8,
                acc: 46,
                max: 82,
                delay: 0.45,
                life: 4.5,
                sfx: 'eshoot',
                src: 'a carousel',
              });
            }
          });
        } else if (k === 1) {
          for (let i = 0; i < 4; i++) {
            const t = someone(e);
            const a = G.ang(e.x, e.y, t.x, t.y);
            e.face = cos(a) > 0 ? 1 : -1;
            G.setAnim(e, 1);
            lane(e, a, 270, 24, 0.56);
            yield 0.58;
            G.castSfx('heavySlash', e.x, e.y);
            yield* rush(e, a, 270, 390);
            stomp(e, 4);
            G.pat('ring', { n: 9, k: 'carnival_corn', x: e.x, y: e.y, a, s: 80, src: 'The Carousel' });
            G.setAnim(e, 0);
            yield 0.22;
          }
        } else {
          G.setAnim(e, 1);
          yield 0.5;
          const w = G.R.pick([1, -1]);
          for (let i = 0; i < 20; i++) {
            G.pat('ring', {
              n: 5,
              k: BALLS[i % 3],
              x: e.x,
              y: e.y,
              a: i * 0.17 * w,
              s: 92,
              w: 0.3 * w,
              sfx: i % 3 ? undefined : 'eshoot',
              src: 'The Carousel',
            });
            yield 0.13;
          }
          G.setAnim(e, 0);
        }
        yield 0.3;
      },
    });
    // ---------- BOSS: Barnaby Last, master of the final ring

    /** a cup of the shell game. Untouchable while they move; when they stop, hit the one he is under */
    enemy('carnival_cup', {
      name: 'Cup',
      hp: 9999,
      speed: 0,
      r: 14,
      cost: 99,
      fly: true,
      heavy: true,
      anchored: true,
      noElite: true,
      touch: 0,
      barY: 9000,
      light: 46,
      color: N.rd,
      immune: ['burn', 'poison', 'stun', 'slow'],
      draw(c, e, o) {
        const z = e.anim === 1 ? min(20, e.at * 90) : e.anim === 2 ? max(0, 20 - e.at * 120) : 0;
        G.pen(c).ell(e.x, e.y + 6, 14, 5, 'rgba(0,0,0,.35)');
        G.draw(c, 'carnival_cup', 0, e.x + (e.anim === 3 ? sin(e.t * 9 + e.id) : 0), e.y - z, { flash: o.flash });
        if (e.anim === 3) ringLine(c, e.x, e.y, 20 + sin(e.t * 6) * 1.5, '#7dffe0', 0.8, 2);
      },
      onHurt(e) {
        const b = find('carnival_ringmaster');
        if (b && e.anim === 3 && !b.data.pick) b.data.pick = e.id;
        return 0;
      },
    });
    /** the floor is a wheel. It slows, it stops, and only the gold wedges are kind */
    const wheelA = q => q.a + q.v * (q.t < q.T ? q.t - (q.t * q.t) / 2 / q.T : q.T / 2);
    const wedge = (q, x, y) => floor((((((G.ang(q.x, q.y, x, y) - wheelA(q)) % TAU) + TAU) % TAU) / TAU) * 8);
    SET.wheel = {
      hit: (q, p) => {
        const u = q.t - q.T - 0.4;
        if (u < 0 || u > 0.26) return 0;
        return hypot(p.x - q.x, p.y - 3 - q.y) < 30 || !q.ok.includes(wedge(q, p.x, p.y - 3)) ? 1 : 0;
      },
      light: q => [q.x, q.y, 170],
      draw(c, q) {
        const a = wheelA(q);
        const u = q.t - q.T - 0.4;
        const hot = u > 0 && u < 0.26;
        const k = min(1, q.t * 4, max(0, (q.life - q.t) * 5));
        c.beginPath();
        c.rect(q.x0, q.y0, q.w, q.h);
        c.clip();
        for (let i = 0; i < 8; i++) {
          const ok = q.ok.includes(i);
          const a0 = a + (i * PI) / 4;
          c.beginPath();
          c.moveTo(q.x, q.y);
          c.arc(q.x, q.y, 330, a0, a0 + PI / 4);
          c.closePath();
          c.fillStyle = ok ? '#ffc83a' : hot ? (i % 2 ? '#fff' : '#ff4a5a') : i % 2 ? '#e8203a' : '#8a1a5a';
          c.globalAlpha = k * (ok ? 0.5 : hot ? 0.85 : 0.3 + 0.16 * min(1, q.t / q.T));
          c.fill();
          c.globalAlpha = k * 0.8;
          c.fillStyle = ok ? '#fff6c0' : '#3a0a1a';
          dots(c, q.x + cos(a0) * 30, q.y + sin(a0) * 30, q.x + cos(a0) * 320, q.y + sin(a0) * 320, 6, 2);
          if (ok) {
            const m = a0 + PI / 8;
            for (const r of [70, 125, 180]) {
              G.draw(c, 'bk_void_star', 1, q.x + cos(m) * r, q.y + sin(m) * r, { sx: 2, rot: q.t * 2, alpha: k });
            }
          }
        }
        c.globalAlpha = k;
        G.pen(c).disc(q.x, q.y, 30, hot ? '#fff' : '#8a1a2a');
        G.pen(c).disc(q.x, q.y, 27, hot ? '#ff4a5a' : '#c8202e');
        for (let i = 0; i < 12; i++) {
          const m = a + (i * TAU) / 12;
          c.fillStyle = (i + ((q.t * 8) | 0)) % 2 ? '#fff6c8' : '#ffb03a';
          G.dot(c, round(q.x + cos(m) * 24) - 1, round(q.y + sin(m) * 24) - 1, 3);
        }
        c.globalAlpha = 1;
      },
    };
    /** pendulums over the ring: the shadow shows the whole swing before the weight comes */
    const swingAt = (q, t) => {
      const a = q.m * sin(q.w * t + q.p);
      return [q.x + sin(a) * q.L, q.y + cos(a) * q.L];
    };
    SET.swing = {
      hit: (q, p) => {
        if (q.t < q.wait) return 0;
        const [x, y] = swingAt(q, q.t);
        return hypot(p.x - x, p.y - 3 - y) < 19 ? 1 : 0;
      },
      draw(c, q) {
        c.fillStyle = '#ff4a6a';
        for (let i = -14; i <= 14; i++) {
          const a = (q.m * i) / 14;
          c.globalAlpha = q.t < q.wait ? 0.3 + (0.5 * q.t) / q.wait : 0.3;
          G.dot(c, round(q.x + sin(a) * q.L) - 1, round(q.y + cos(a) * q.L) - 1, 3);
        }
        const [x, y] = swingAt(q, q.t);
        c.globalAlpha = q.t < q.wait ? 0.3 : 0.5;
        G.pen(c).ell(x, y + 8, 17, 7, '#0a0410');
        c.globalAlpha = 1;
      },
      over(c, q) {
        const [x, y] = swingAt(q, q.t);
        const z = q.t < q.wait ? (1 - q.t / q.wait) * 120 : 0;
        c.fillStyle = '#c8b08a';
        dots(c, q.x, q.y - 30, x, y - 12 - z, 5, 2);
        G.draw(c, 'carnival_weight', 0, x, y - 4 - z, { rot: -q.m * sin(q.w * q.t + q.p) });
      },
    };
    /** SIGNATURE. Spin the wheel */
    const cWheel = function* (e) {
      const D = e.data;
      const A = area(e);
      yield* glide(e, A.cx, A.cy, 0.6);
      G.setAnim(e, 2);
      for (let i = 0; i < 2 + D.ph; i++) {
        const T0 = [2.15, 1.85, 1.6][D.ph];
        const k = G.R.i(0, 7);
        const ok = D.ph === 2 ? [k, (k + 3) % 8] : [k, (k + 4) % 8];
        put('wheel', {
          x: A.cx,
          y: A.cy,
          x0: A.x0,
          y0: A.y0,
          w: A.w,
          h: A.h,
          a: G.R.range(0, TAU),
          v: G.R.pick([1, -1]) * G.R.range(1, 1.7),
          T: T0,
          ok,
          life: T0 + 0.9,
          src: 'the knife wheel',
        });
        G.castSfx('gear', e.x, e.y);
        for (let u = 0, j = 0; u < T0; j++) {
          G.castSfx('tick', e.x, e.y);
          const w = 0.1 + (0.22 * u) / T0;
          if (j % 3 === 2) {
            G.pat('ring', { n: 7 + D.ph, k: BALLS[j % 3], x: e.x, y: e.y, a: j * 0.37, s: 72, src: 'Mordane' });
          }
          yield w;
          u += w;
        }
        yield max(0.05, 0.4);
        G.castSfx('explode', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 8 });
        yield 0.5;
      }
      G.setAnim(e, 0);
      yield 0.25;
    };
    /** knives that outline whoever stands still, then knives that do not */
    const cKnives = function* (e) {
      const D = e.data;
      for (let i = 0; i < 3 + D.ph; i++) {
        G.setAnim(e, 2);
        if (!i || (D.ph && i % 2 === 0)) {
          for (const p of live()) {
            const a0 = G.R.range(0, PI);
            const n = 5 + D.ph;
            for (let j = 0; j < n; j++) {
              const a = a0 + (j * TAU) / n;
              const x = p.x - sin(a) * 20 - cos(a) * 90;
              const y = p.y - 3 + cos(a) * 20 - sin(a) * 90;
              G.strike({
                team: 'e',
                shape: 'line',
                x: round(x),
                y: round(y),
                ang: G.r2(a),
                len: 180,
                w: 8,
                delay: 0.66,
                active: 0.16,
                dmg: 1,
                style: 'slash',
                color: '#dfe8f4',
                src: 'a thrown knife',
                sfx: j ? undefined : 'heavySlash',
              });
            }
          }
        }
        yield 0.68;
        const a = G.ai.aim(e, 0.1);
        G.pat('fan', {
          n: 7 + 2 * D.ph,
          arc: 1.05,
          k: 'carnival_knife',
          x: e.x,
          y: e.y - 6,
          a,
          s: 172,
          sfx: 'eshoot2',
          src: 'Mordane',
        });
        G.setAnim(e, 0);
        yield* stroll(e, 0.24, 90);
      }
    };
    const cCannon = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + D.ph;
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const [x, y] = inA(A, t.x + (t.vx || 0) * 0.3, t.y + (t.vy || 0) * 0.3, 22).map(round);
        const T0 = i ? 0.52 : 0.7;
        e.face = x > e.x ? 1 : -1;
        G.castSfx(i ? 'heavySlash' : 'explode', e.x, e.y);
        burst(e, ['#fff', '#ffc83a', '#8a8296'], 14);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 40,
          delay: T0,
          active: 0.15,
          dmg: 1,
          style: 'blast',
          color: N.go,
          src: 'a cannon',
          sfx: 'explode',
        });
        G.setAnim(e, 5);
        e.aux = T0;
        yield* glide(e, x, y, T0);
        G.setAnim(e, 1);
        stomp(e, 8);
        G.pat('ring', {
          n: 15 + 3 * D.ph,
          k: BALLS[i % 3],
          x: e.x,
          y: e.y,
          a: G.R.range(0, 1),
          s: 100,
          bounce: D.ph > 0 ? 1 : 0,
          life: 4,
          src: 'Mordane',
        });
        yield 0.14;
      }
      G.setAnim(e, 0);
      yield 0.25;
    };
    /** COUNTER: keep your eye on the cup */
    const cShells = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + (D.ph > 1);
      const xs = i => A.cx + (i - (n - 1) / 2) * 84;
      const y = A.cy - 12;
      const cups = [];
      yield* glide(e, A.cx, y, 0.5);
      for (let i = 0; i < n; i++) {
        const m = G.spawnEnemy('carnival_cup', xs(i), y, { room: e.room });
        if (m) {
          m.spawnT = 0;
          G.setAnim(m, 1);
          cups.push(m);
        }
      }
      const it = G.R.pick(cups);
      if (!it) return;
      D.pick = 0;
      e.flags |= INV;
      yield* glide(e, it.x, y + 1, 0.35);
      G.castSfx('chime', e.x, e.y);
      yield 0.75;
      cups.forEach(m => G.setAnim(m, 2));
      yield 0.2;
      e.flags |= HID;
      const T0 = [0.44, 0.36, 0.3][D.ph];
      for (let s = 0; s < 6 + 2 * D.ph; s++) {
        const [a, b] = G.R.shuffle(cups.slice());
        const ax = a.x;
        const bx = b.x;
        G.castSfx('push', a.x, a.y);
        yield* during(e, T0, (e, d, u) => {
          const k = min(1, u / T0);
          const q = k * k * (3 - 2 * k);
          const o = sin(k * PI) * 30;
          a.x = ax + (bx - ax) * q;
          b.x = bx + (ax - bx) * q;
          a.y = y + o;
          b.y = y - o;
        });
        a.x = bx;
        b.x = ax;
        a.y = b.y = y;
        if (s % 3 === 2) {
          G.pat('ring', { n: 9, k: 'carnival_corn', x: A.cx, y: A.y0 + 20, a: 0.3, s: 70, src: 'burning coals' });
        }
      }
      e.x = it.x;
      e.y = y;
      cups.forEach(m => G.setAnim(m, 3));
      G.castSfx('bell', e.x, e.y);
      let left = cups.slice();
      let won = false;
      for (let u = 0; u < 3.4 && !won; u += (yield 0) || DT) {
        if (D.pick) {
          const m = left.find(q => q.id === D.pick);
          D.pick = 0;
          if (m === it) {
            won = true;
          } else if (m) {
            left = left.filter(q => q !== m);
            G.castSfx('wrong', m.x, m.y);
            G.pat('ring', { n: 18, k: 'carnival_corn', x: m.x, y: m.y, a: 0, s: 104, src: 'the wrong cup' });
            G.killEnemy(m, 0, true);
            D.pick = 0;
          }
        }
      }
      for (const m of cups) {
        if (!m.dead) {
          burst(m, [N.rd, N.go, '#fff'], 12);
          G.killEnemy(m, 0, true);
        }
      }
      e.flags &= ~(HID | INV);
      if (won) {
        stagger.carnival_ringmaster(e, 3.6);
        yield 0;
        return;
      }
      G.setAnim(e, 1);
      roar(e, N.go, 120);
      for (let i = 0; i < 3; i++) {
        G.pat('ring', { n: 18, k: BALLS[i], x: e.x, y: e.y, a: i * 0.12, s: 74 + i * 22, src: 'Mordane' });
        yield 0.2;
      }
      G.setAnim(e, 0);
      yield 0.6;
    };
    const cSwing = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 2 + (D.ph > 0) + (D.ph > 1);
      G.setAnim(e, 2);
      G.castSfx('gear', e.x, e.y);
      for (let i = 0; i < n; i++) {
        const L = A.h * (0.62 + 0.24 * (i % 3));
        put('swing', {
          x: A.cx + (i - (n - 1) / 2) * 64,
          y: A.y0 - 50,
          L,
          m: G.r2(min(1.1, Math.asin(min(0.98, (A.w * 0.4) / L)))),
          w: 1.7 + i * 0.22 + D.ph * 0.12,
          p: i * 1.9,
          wait: 1,
          life: 7,
          src: 'a swinging blade',
        });
      }
      yield 1;
      G.setAnim(e, 0);
      for (let i = 0; i < 7; i++) {
        yield* stroll(e, 0.56, 70, 80, 140);
        G.pat('fan', {
          n: 6 + D.ph,
          arc: 1.1,
          k: BALLS[i % 3],
          x: e.x,
          y: e.y - 6,
          a: G.ai.aim(e, 0.15),
          s: 114,
          sfx: 'eshoot',
          src: 'Mordane',
        });
      }
      yield 0.3;
    };
    const cJuggle = function* (e) {
      const D = e.data;
      G.setAnim(e, 2);
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.45;
      const w = G.R.pick([1, -1]);
      for (let i = 0; i < 18 + 5 * D.ph; i++) {
        G.pat('ring', {
          n: 4 + (D.ph > 0),
          k: BALLS[i % 3],
          x: e.x,
          y: e.y - 6,
          a: i * 0.29 * w,
          s: 112,
          bounce: 1,
          life: 4.2,
          sfx: i % 3 ? undefined : 'eshoot',
          src: 'Mordane',
        });
        G.ai.strafe(e, 0.13, 80, 140, 60);
        yield 0.13;
      }
      G.setAnim(e, 0);
      yield 0.35;
    };
    /** pressure that never stops while he is up: the crowd throws knives from the ringside. Quiet while he is staggered or under the cups */
    const heckle = (e, dt) => {
      const D = e.data;
      if (D.on !== 2 || D.stag || e.dead || e.flags & INV) {
        D.hk = 1.5;
        return;
      }
      if ((D.hk = (D.hk ?? 2.5) - dt) > 0) return;
      D.hk = [2.3, 1.9, 1.4][D.ph];
      const A = area(e);
      const t = someone(e);
      const side = G.R.i(0, 1);
      const u = G.R.range(0.15, 0.85);
      for (let i = 0; i < (D.ph ? 2 : 1); i++) {
        const x = side ? A.x0 + A.w * (i ? 1 - u : u) : i ? A.x1 - 6 : A.x0 + 6;
        const y = side ? (i ? A.y1 - 6 : A.y0 + 6) : A.y0 + A.h * (i ? 1 - u : u);
        G.castFx('blast', round(x), round(y), { r: 12, color: '#ff4a5a' });
        // one leads you, the other does not
        const k = i ? 0 : 0.45;
        G.pat('fan', {
          n: 5,
          arc: 0.62,
          k: 'carnival_knife',
          x: round(x),
          y: round(y),
          a: G.r2(G.ang(x, y, t.x + (t.vx || 0) * k, t.y + (t.vy || 0) * k)),
          s: 160 + 12 * D.ph,
          delay: 0.5,
          sfx: 'eshoot2',
          src: 'the crowd',
        });
      }
    };
    boss('carnival_ringmaster', {
      floor: 6,
      name: 'Mordane',
      title: 'The Last Ringmaster',
      hp: 2300,
      speed: 56,
      r: 16,
      color: '#ffc83a',
      sh: 17,
      sayY: 52,
      light: 90,
      tick: heckle,
      gaps: [0.5, 0.38, 0.26],
      kids: ['carnival_cup'],
      reset() {
        for (const m of G.enemyList.slice()) {
          if (m.type === 'carnival_cup' && !m.dead) G.killEnemy(m, 0, true);
        }
      },
      *prowl(e, t) {
        yield* stroll(e, t, 84);
      },
      intro: e => arrive(e, ['#ffc83a', '#ff4a5a', '#4ac8ff']),
      shift: e => turn(e, ['#ffc83a', '#ff4a5a', '#4ac8ff']),
      draw(c, e, o) {
        const ph = phase(e);
        const z = e.anim === 5 ? sin(min(1, e.at / (e.aux || 0.6)) * PI) * 58 : 0;
        if (z) G.pen(c).ell(e.x, e.y + 14, 13, 5, 'rgba(0,0,0,.4)');
        G.glow(c, e.x, e.y - 8 - z, 54, ph === 2 ? '#ff4a5a' : '#ffc83a', 0.24);
        G.draw(
          c,
          'carnival_ring',
          ph * 3 + (e.anim === 2 ? 2 : floor(e.t * 5) % 2),
          e.x,
          e.y - z + (e.anim === 9 ? 4 : 0),
          { ...o, rot: e.anim === 5 ? e.at * 14 * e.face : e.anim === 9 ? 0.12 * sin(e.at * 3) : 0 },
        );
        dizzy(c, e, 60);
        if (e.anim === 2 && G.frame % 3 === 0) {
          G.part({
            x: e.x + e.face * 13,
            y: e.y - 28,
            vx: rf(-40, 40),
            vy: rf(-60, -20),
            life: 0.8,
            col: G.R.pick(CONF),
            size: 2,
          });
        }
      },
      phases: [
        [cWheel, cKnives, cCannon, cShells],
        [cWheel, cSwing, cJuggle, cShells, cKnives],
        [
          function* (e) {
            yield* cCannon(e);
            yield* cJuggle(e);
          },
          cWheel,
          function* (e) {
            yield* cSwing(e);
            yield* cKnives(e);
          },
          cShells,
        ],
      ],
    });
    // ---------- theme. HAZ = knife slots that go up and down in turn; SPEC = moving walkway
    const slot = (x, y) => (G.time + ((x + y) % 2) * 1.5) % 3;
    const way = (x, y) => (((x >> 3) + (y >> 3)) % 2 ? 1 : -1);
    G.themes.carnival = {
      id: 'carnival',
      name: 'The Last Carnival',
      subtitle: 'No one leaves.',
      floor: 6,
      void: '#120818',
      edge: '#c8963e',
      dark: 0.4,
      darkCol: '#0a0314',
      sight: 122,
      tiles: {
        floor: 'carnival_floor',
        wallTop: 'carnival_top',
        wallFace: 'carnival_face',
        pit: 'carnival_pit',
        haz: 'carnival_haz',
        spec: 'carnival_spec',
        low: 'carnival_low',
        crack: 'carnival_crack',
        door: 'carnival_door',
      },
      decor: dec,
      decorDensity: 8,
      props: [
        { type: 'carnival_lamp', weight: 5 },
        { type: 'carnival_cart', weight: 2 },
        { type: 'carnival_prize', weight: 4 },
      ],
      enemies: ['carnival_hound', 'carnival_juggler', 'carnival_mime', 'carnival_jack', 'carnival_eleph'],
      miniboss: 'carnival_horse',
      boss: 'carnival_ringmaster',
      bosses: ['carnival_ringmaster'],
      hazardStyle: { haz: 0.5, spec: 0.5, pit: 0.7, low: 0.7 },
      music: { root: 48, scale: 'minor', bpm: 140, mood: 'circus' },
      onTile(p, t) {
        const x = floor(p.x / 16);
        const y = floor(p.y / 16);
        if (t === T.HAZ) {
          if (slot(x, y) > 2.2) G.damagePlayer(p, 1, 'a knife slot');
        } else if (t === T.SPEC) return { x: way(x, y) * 34, y: 0 };
      },
      drawTile(c, x, y, t) {
        if (t === T.HAZ) {
          const h = slot(x, y);
          c.drawImage(G.sprites.carnival_haz.frames[h > 2.2 ? 2 : h > 1.6 ? 1 : 0], x * 16, y * 16);
          return true;
        }
        if (t === T.SPEC) {
          const im = G.sprites.carnival_spec.frames[floor(G.time * 6) % 2];
          c.save();
          if (way(x, y) < 0) {
            c.translate(x * 16 + 16, y * 16);
            c.scale(-1, 1);
            c.drawImage(im, 0, 0);
          } else {
            c.drawImage(im, x * 16, y * 16);
          }
          c.restore();
          return true;
        }
        return false;
      },
      drawUnder(c) {
        emblem(c, 'carnival_emblem', 0.8);
        blitPit(c, [[night, 0.6, 2, 0]], lip);
      },
      update(dt) {
        camStep(dt);
        ambient(7, dt, (x, y) =>
          G.part({
            x,
            y: y - 30,
            vx: rf(-12, 12),
            vy: rf(14, 26),
            life: rf(1, 2),
            col: G.R.pick(CONF),
            size: Math.random() < 0.5 ? 2 : 1,
          }),
        );
      },
      drawOver(c) {
        drawTalk(c);
      },
      lights: () => [],
    };
    paint(
      'carnival_emblem',
      200,
      200,
      1,
      px => {
        const O = 100;
        px.disc(O, O, 99, '#a8784e');
        px.disc(O, O, 96, '#8e5a44');
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          poly(
            px.x,
            [
              [O, O],
              [O + cos(a) * 92, O + sin(a) * 92],
              [O + cos(a + PI / 16) * 95, O + sin(a + PI / 16) * 95],
              [O + cos(a + PI / 8) * 92, O + sin(a + PI / 8) * 92],
            ],
            i % 2 ? '#8a2a3a' : '#c0a070',
          );
        }
        oval(px, O, O, 96, 96, N.go, 0, 3);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU;
          px.disc(O + cos(a) * 92, O + sin(a) * 92, 2, i % 2 ? '#fff6c8' : '#ffb03a');
        }
        px.disc(O, O, 28, N.go);
        px.disc(O, O, 25, '#8a2a3a');
      },
      { outline: false },
    );
    hook('carnival');
  }

  // ====================================================================== THE UNMADE — the part nobody finished drawing
  {
    const N = {
      pp: '#cfc2a2',
      pl: '#ddd2b6',
      pd: '#b8a987',
      gr: '#b4b49c',
      ink: '#1c1a2a',
      i2: '#3a3850',
      i3: '#6a6880',
      red: '#d8303a',
      blu: '#2a5ad8',
      wh: '#fffcf0',
      yl: '#f0b83a',
      pk: '#f08aa0',
    };
    kind(
      'unmade_ink',
      9,
      9,
      2,
      (px, f) => {
        px.disc(4.5, 4.5, 4, '#12102a');
        px.disc(4.3, 4.3, 3, '#2a3ae0');
        px(2 + f, 2, 2, 2, '#fff');
      },
      { r: 3, fps: 6 },
    );
    kind(
      'unmade_red',
      9,
      9,
      2,
      (px, f) => {
        px.disc(4.5, 4.5, 4, '#7a0a1a');
        px.disc(4.3, 4.3, 3, '#ff3a4a');
        px.line(1 + f, 6, 6, 1 + f, '#ffb0b0');
      },
      { r: 3, fps: 6 },
    );
    kind(
      'unmade_dart',
      15,
      5,
      1,
      px => {
        px(0, 1, 3, 3, N.pk);
        px(3, 1, 2, 3, '#a8a8b8');
        px(5, 1, 6, 3, N.yl);
        px(11, 1, 2, 3, '#f8e0b8');
        px(13, 2, 2, 1, N.ink);
      },
      { r: 2.4, orient: true },
    );
    // ---------- tiles: squared paper on a dark desk
    const sheet = (px, o) => {
      px(0, 0, 16, 16, o % 4 === 3 ? '#cabd9c' : N.pp);
      px(0, 0, 16, 1, N.gr);
      px(0, 0, 1, 16, N.gr);
      px(0, 8, 16, 1, '#c4baa0');
      px(8, 0, 1, 16, '#c4baa0');
    };
    paint(
      'unmade_floor',
      16,
      16,
      10,
      (px, f) => {
        sheet(px, f);
        if (f === 1) {
          px.line(3, 12, 11, 5, N.i3);
          px(11, 4, 1, 1, N.i3);
        }
        if (f === 2) {
          px(4, 5, 1, 1, N.i3);
          px(6, 5, 1, 1, N.i3);
          px.line(3, 8, 5, 9, N.i3);
          px.line(5, 9, 8, 8, N.i3);
        }
        if (f === 5) {
          px.ell(9, 9, 4, 2.4, N.pd);
        }
        if (f === 6) {
          oval(px, 8, 8, 5, 5, '#a89c86');
          oval(px, 8, 8, 4.4, 5.2, '#a89c86');
        }
        if (f === 8) {
          px(3, 4, 8, 1, '#a8a08c');
          px(3, 7, 6, 1, '#a8a08c');
          px(3, 10, 9, 1, '#a8a08c');
        }
      },
      TILE,
    );
    paint(
      'unmade_top',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, '#232130');
        if (f === 1) px.line(3, 10, 9, 6, '#4a485e');
        if (f === 2) {
          oval(px, 8, 8, 4, 4, '#4a485e');
        }
        if (f === 3) {
          px(4, 5, 7, 1, '#3a384c');
          px(4, 8, 5, 1, '#3a384c');
        }
        if (f === 5) {
          px.line(5, 4, 10, 11, '#4a485e');
          px.line(10, 4, 5, 11, '#4a485e');
        }
      },
      TILE,
    );
    paint(
      'unmade_face',
      16,
      16,
      8,
      (px, f) => {
        px(0, 0, 16, 16, '#e8dfc6');
        px(0, 0, 16, 1, N.ink);
        px(0, 1, 16, 1, N.wh);
        for (let i = 0; i < 5; i++) px.line(i * 4 - 2 + (f % 2), 13, i * 4 + 2 + (f % 2), 9, '#a8a294');
        px(0, 13, 16, 1, N.ink);
        px(0, 14, 16, 2, '#8a8270');
        if (f === 1) {
          px(4, 4, 8, 6, N.wh);
          oval(px, 8, 7, 3, 2.4, N.i2);
        }
        if (f === 3) {
          px.line(2, 3, 13, 11, N.red);
          px.line(13, 3, 2, 11, N.red);
        }
        if (f === 4) {
          px(3, 3, 1, 9, N.i2);
          px(3, 3, 9, 1, N.i2);
          px(11, 3, 1, 9, N.i2);
          px(9, 7, 1, 1, N.i2);
        }
        if (f === 6) {
          px(5, 4, 1, 4, N.blu);
          px(7, 4, 1, 4, N.blu);
          px(9, 6, 2, 1, N.blu);
        }
      },
      TILE,
    );
    paint(
      'unmade_low',
      16,
      16,
      2,
      (px, f) => {
        sheet(px, 0);
        if (f) {
          px(1, 4, 14, 11, N.ink);
          px(1, 11, 14, 3, '#a03a3a');
          px(1, 7, 13, 3, '#3a5a9a');
          px(2, 4, 12, 3, '#4a8a5a');
          px(2, 4, 12, 1, '#8ac89a');
          px(12, 8, 2, 1, N.wh);
          px(12, 12, 2, 1, N.wh);
        } else {
          px(2, 3, 12, 11, N.ink);
          px(3, 3, 10, 10, '#e8dfc6');
          px(3, 3, 10, 2, N.wh);
          for (let i = 0; i < 3; i++) px(5, 6 + i * 2, 6, 1, '#a8a294');
          px(11, 11, 2, 2, N.pd);
        }
      },
      TILE,
    );
    paint(
      'unmade_crack',
      16,
      16,
      1,
      px => {
        for (const [a, b, c, d] of [
          [7, 0, 9, 5],
          [9, 5, 6, 9],
          [6, 9, 9, 15],
        ]) {
          px.line(a, b, c, d, N.ink);
          px.line(a + 1, b, c + 1, d, N.wh);
        }
      },
      TILE,
    );
    paint(
      'unmade_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, N.ink);
        px(2, 1, 12, 15, '#e8dfc6');
        px(2, 1, 12, 1, N.wh);
        oval(px, 11, 9, 1.4, 1.4, N.ink);
        px(4, 3, 3, 4, N.pd);
        px(9, 3, 3, 4, N.pd);
        px(4, 10, 3, 4, N.pd);
      },
      TILE,
    );
    paint(
      'unmade_haz',
      16,
      16,
      2,
      (px, f) => {
        sheet(px, 0);
        for (let i = 0; i < 14; i++) {
          const a = i * 2.1 + f * 0.4;
          const r = 6.5 - i * 0.1;
          px.line(
            8 + cos(a) * r,
            8 + sin(a) * r,
            8 + cos(a + 2.3) * r,
            8 + sin(a + 2.3) * r,
            i % 3 ? N.red : '#8a1420',
          );
        }
      },
      TILE,
    );
    paint(
      'unmade_spec',
      16,
      16,
      2,
      (px, f) => {
        px(0, 0, 16, 16, '#26284a');
        px(1, 1, 14, 14, '#1c1e3c');
        px(3 + f * 4, 4, 4, 1, '#4a50a0');
        px(8 - f * 3, 10, 4, 1, '#4a50a0');
        px(5, 7, 1, 1, '#8a94e0');
      },
      TILE,
    );
    paint('unmade_pit', 16, 16, 1, px => px(0, 0, 16, 16, N.wh), TILE);
    const dec = deco4('unmade_dec', [
      px => {
        oval(px, 8, 8, 5, 5, N.i3);
        px(6, 6, 1, 1, N.i3);
        px(10, 6, 1, 1, N.i3);
        px.line(6, 10, 10, 10, N.i3);
      },
      px => {
        for (let i = 0; i < 4; i++) px(4 + i * 2, 7 + (i % 2) * 2, 3, 1, N.pk);
        px(6, 11, 2, 1, '#c86a80');
      },
      px => {
        px.line(3, 8, 12, 8, N.red);
        px.line(9, 5, 12, 8, N.red);
        px.line(9, 11, 12, 8, N.red);
      },
      px => {
        px.ell(8, 8, 4, 3, '#2a2c4c');
        px(12, 5, 1, 1, '#2a2c4c');
        px(4, 12, 2, 1, '#2a2c4c');
      },
      px => {
        px(4, 11, 8, 1, N.i3);
        px.line(4, 11, 8, 4, N.i3);
        px.line(8, 4, 12, 11, N.i3);
      },
    ]);
    const blankPg = wrapCanvas(256, (x, n) => {
      const R = G.rng('blank');
      const px = G.pen(x);
      x.fillStyle = '#fffcf0';
      x.fillRect(0, 0, n, n);
      for (let i = 0; i < 16; i++) {
        const a = R.i(20, n - 40);
        const b = R.i(20, n - 30);
        for (let k = 0; k < 5; k++) px.line(a + k * 4, b + 10, a + k * 4 + 6, b, '#ece4cc');
      }
      for (let i = 0; i < 9; i++) {
        oval(px, R.i(30, n - 30), R.i(30, n - 30), R.i(8, 20), R.i(6, 16), '#e4dac0');
      }
    });
    const lip = G.canvas(16, 24);
    {
      const px = G.pen(lip.getContext('2d'));
      px(0, 0, 16, 4, '#a89a7a');
      px(0, 0, 16, 1, N.ink);
      for (let i = 0; i < 16; i += 3) px(i, 4 + (i % 2), 2, 1, '#a89a7a');
      px(0, 5, 16, 1, 'rgba(60,50,30,.25)');
      px(0, 8, 16, 16, N.ink);
    }
    // ---------- props
    paint(
      'unmade_well',
      14,
      16,
      1,
      px => {
        px(2, 6, 10, 9, N.ink);
        px(3, 6, 8, 8, '#4a5a8a');
        px(3, 6, 2, 8, '#a8c0f0');
        px(4, 3, 6, 3, N.ink);
        px(5, 3, 4, 2, '#1a2ac0');
        px(4, 9, 6, 3, N.wh);
      },
      { oy: 11 },
    );
    paint(
      'unmade_ball',
      14,
      13,
      2,
      (px, f) => {
        px.disc(7, 7, 6, N.ink);
        px.disc(6.8, 6.6, 5, '#e8dfc6');
        px.line(3, 6, 7, 4, '#a8a294');
        px.line(7, 4, 10, 8, '#a8a294');
        px.line(5, 10, 9, 8 + f, '#a8a294');
        px(5, 3, 2, 1, N.wh);
      },
      { oy: 9 },
    );
    paint(
      'unmade_lamp',
      18,
      26,
      1,
      px => {
        px(4, 23, 10, 2, N.ink);
        px.line(9, 23, 5, 13, N.ink, 2);
        px.line(5, 13, 11, 6, N.ink, 2);
        poly(
          px.x,
          [
            [9, 2],
            [15, 7],
            [14, 12],
            [6, 5],
          ],
          N.red,
        );
        px(11, 9, 3, 2, '#fff6b0');
      },
      { oy: 21 },
    );
    prop('unmade_well', { sprite: 'unmade_well', hp: 2, cols: ['#1a2ac0', '#2a3ae0', N.ink], sfx: 'shatter' });
    prop('unmade_ball', { sprite: 'unmade_ball', hp: 1, cols: ['#e8dfc6', N.wh], sfx: 'page' });
    prop('unmade_lamp', {
      sprite: 'unmade_lamp',
      hp: 2,
      light: 60,
      cols: [N.red, '#fff6b0', N.ink],
      over: (c, q) => G.glow(c, q.dx + 4, q.dy - 10, 18, '#fff0a0', 0.3),
    });
    // ---------- foes: drawings, some better than others

    enemy('unmade_scrib', {
      name: 'Scrawl',
      hp: 14,
      speed: 86,
      r: 7,
      cost: 1,
      fly: true,
      color: N.ink,
      sh: 7,
      draw(c, e, o) {
        G.draw(c, 'unmade_scrib', e.t * 10, e.x + (e.anim ? sin(e.at * 60) : 0), e.y - 2, o);
      },
      *brain(e) {
        for (let i = 0; i < 3; i++) {
          const a = G.ai.aim(e) + G.R.pick([-0.8, 0.8, 0]);
          yield* rush(e, a, 46, 150);
          yield 0.12;
        }
        G.setAnim(e, 1);
        yield 0.48;
        G.pat('fan', {
          n: 4,
          arc: 0.9,
          k: 'unmade_ink',
          x: e.x,
          y: e.y,
          a: G.ai.aim(e, 0.15),
          s: 96,
          sfx: 'eshoot',
          src: 'a Scrawl',
        });
        G.setAnim(e, 0);
        yield 0.5;
      },
    });

    enemy('unmade_stick', {
      name: 'Hanged Man',
      hp: 26,
      speed: 48,
      r: 7,
      cost: 2,
      color: N.i2,
      draw(c, e, o) {
        G.draw(c, 'unmade_stick', (e.anim ? 2 : 0) + (floor(e.t * 7) % 2), e.x, e.y, o);
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 90, 145));
        G.setAnim(e, 1);
        for (let i = 0; i < 3; i++) {
          yield i ? 0.24 : 0.55;
          G.pat('fan', {
            n: i === 2 ? 5 : 2,
            arc: i === 2 ? 1 : 0.22,
            k: 'unmade_dart',
            x: e.x,
            y: e.y - 5,
            a: G.ai.aim(e, 0.25),
            s: 142,
            sfx: 'eshoot',
            src: 'a Hanged Man',
          });
        }
        G.setAnim(e, 0);
        yield 0.6;
      },
    });

    enemy('unmade_dot', {
      name: 'Blot',
      hp: 40,
      speed: 60,
      r: 10,
      cost: 3,
      heavy: true,
      color: N.ink,
      draw(c, e, o) {
        const z = e.anim === 2 ? sin(min(1, e.at / 0.7) * PI) * 40 : 0;
        if (z) G.pen(c).ell(e.x, e.y + 7, 10, 4, 'rgba(20,16,40,.4)');
        G.draw(c, 'unmade_dot', e.anim === 1 || e.anim === 3 ? 1 : 0, e.x, e.y - z, o);
      },
      *brain(e) {
        yield G.R.range(0.4, 0.9);
        for (let i = 0; i < 2; i++) {
          const t = G.ai.target(e);
          if (!t) break;
          const a = G.ang(e.x, e.y, t.x, t.y);
          const L = min(130, G.dist(e.x, e.y, t.x, t.y));
          G.setAnim(e, 1);
          yield 0.25;
          G.setAnim(e, 2);
          const x = e.x + cos(a) * L;
          const y = e.y + sin(a) * L;
          G.strike({
            team: 'e',
            shape: 'circle',
            x: round(x),
            y: round(y),
            r: 32,
            delay: 0.7,
            active: 0.14,
            dmg: 1,
            style: 'blast',
            color: N.i2,
            src: 'a Blot',
            sfx: 'stomp',
          });
          yield* rush(e, a, L, L / 0.7 + 1);
          if (e.at < 0.7) yield max(0.02, 0.7 - e.at);
          G.setAnim(e, 3);
          G.pat('ring', { n: 10, k: 'unmade_ink', x: e.x, y: e.y, a, s: 76, src: 'a Blot' });
          yield 0.4;
        }
        G.setAnim(e, 0);
        yield 0.6;
      },
    });

    enemy('unmade_rub', {
      name: 'Effacer',
      hp: 44,
      speed: 52,
      r: 11,
      cost: 3,
      heavy: true,
      color: '#8ad86a',
      draw(c, e, o) {
        G.draw(c, 'unmade_rub', e.anim ? 2 : (e.t * 6) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
        if (e.anim === 2) {
          G.part({ x: e.x + rf(-8, 8), y: e.y + 6, vx: rf(-30, 30), vy: -20, life: 0.6, col: '#8ad86a', size: 2 });
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(0.9, 1.5), (e, d) => G.ai.chase(e, d));
        let a = G.ai.aim(e, 0.1);
        for (let i = 0; i < 3; i++) {
          G.setAnim(e, 1);
          e.face = cos(a) > 0 ? 1 : -1;
          lane(e, a, 120, 20, 0.52);
          yield 0.54;
          G.setAnim(e, 2);
          G.castSfx('wind', e.x, e.y);
          yield* rush(e, a, 120, 300);
          G.pat('fan', { n: 5, arc: 1.6, k: 'unmade_red', x: e.x, y: e.y, a: a + PI, s: 72, src: 'an Effacer' });
          a = G.ai.aim(e, 0.1);
        }
        G.setAnim(e, 0);
        yield 0.7;
      },
    });

    enemy('unmade_square', {
      name: 'Angle',
      hp: 64,
      speed: 34,
      r: 13,
      cost: 4,
      heavy: true,
      color: '#8ad0f0',
      light: 20,
      draw(c, e, o) {
        G.draw(c, 'unmade_square', e.anim ? 2 : 0, e.x, e.y - 3 + sin(e.t * 2) * 2, {
          ...o,
          rot: e.anim === 1 ? min(PI / 2, e.at * 4) * e.face : 0,
        });
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 80, 130));
        const A = area(e);
        const t = G.ai.target(e) || e;
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        for (let i = 0; i < 2; i++) {
          const x = round(t.x);
          const y = round(t.y);
          G.strike({
            team: 'e',
            shape: 'rect',
            x: A.cx,
            y,
            ang: 0,
            len: A.w,
            w: 13,
            delay: 0.85,
            active: 0.2,
            dmg: 1,
            style: 'beam',
            color: '#4a9ae0',
            src: 'a ruled line',
            sfx: 'laser',
          });
          G.strike({
            team: 'e',
            shape: 'rect',
            x,
            y: A.cy,
            ang: PI / 2,
            len: A.h,
            w: 13,
            delay: 1,
            active: 0.2,
            dmg: 1,
            style: 'beam',
            color: '#4a9ae0',
            src: 'a ruled line',
            sfx: 'laser',
          });
          yield 0.6;
        }
        G.pat('ring', {
          n: 12,
          k: 'unmade_red',
          x: e.x,
          y: e.y,
          a: G.ai.aim(e) + 0.26,
          s: 80,
          sfx: 'eshoot2',
          src: 'an Angle',
        });
        yield 0.8;
        G.setAnim(e, 0);
        yield 0.5;
      },
    });
    // ---------- miniboss: the First Draft, a hero somebody gave up on

    enemy('unmade_draft', {
      name: 'The Discarded',
      hp: 420,
      speed: 66,
      r: 11,
      cost: 8,
      heavy: true,
      color: N.i3,
      light: 50,
      barY: 18,
      sayY: 38,
      draw(c, e, o) {
        if (e.anim === 2) {
          for (let i = 1; i < 4; i++) {
            G.draw(c, 'unmade_draft', 2, e.x - cos(e.aux) * i * 12, e.y - sin(e.aux) * i * 12, {
              alpha: 0.4 - i * 0.1,
              flip: e.face < 0,
            });
          }
        }
        G.draw(c, 'unmade_draft', (e.anim ? 2 : 0) + (floor(e.t * 7) % 2), e.x, e.y, o);
      },
      *brain(e) {
        yield* during(e, 0.85, (e, d) => G.ai.strafe(e, d, 70, 120));
        const A = area(e);
        const k = G.R.i(0, 2);
        if (k === 0) {
          for (let i = 0; i < 5; i++) {
            const a = G.ai.aim(e, 0.15);
            G.setAnim(e, 1);
            lane(e, a, 130, 16, 0.44);
            yield 0.46;
            e.aux = G.r2(a);
            G.setAnim(e, 2);
            G.castSfx('heavySlash', e.x, e.y);
            yield* rush(e, a, 130, 420);
            const b = G.ai.aim(e);
            G.strike({
              team: 'e',
              shape: 'cone',
              x: e.x,
              y: e.y,
              ang: G.r2(b),
              len: 52,
              arc: 2,
              delay: 0.46,
              active: 0.12,
              dmg: 1,
              style: 'slash',
              src: 'a rough sword',
              sfx: 'heavySlash',
            });
            G.setAnim(e, 1);
            yield 0.48;
          }
        } else if (k === 1) {
          G.setAnim(e, 1);
          yield 0.5;
          for (let i = 0; i < 4; i++) {
            const a = G.ai.aim(e);
            for (const w of [0.5, -0.5]) {
              G.pat('fan', {
                n: 7,
                arc: 1.8,
                k: i % 2 ? 'unmade_red' : 'unmade_ink',
                x: e.x,
                y: e.y - 5,
                a,
                s: 90,
                w,
                life: 5,
                sfx: 'eshoot2',
                src: 'the Discarded',
              });
            }
            yield 0.5;
          }
        } else {
          G.setAnim(e, 1);
          G.castSfx('laserCharge', e.x, e.y);
          for (let j = 0; j < 2; j++) {
            const t = someone(e);
            const x0 = t.x - 90;
            const y0 = t.y - 40;
            const pts = [];
            for (let i = 0; i < 8; i++) pts.push(inA(A, x0 + i * 26, y0 + (i % 2) * 80, 6).map(round));
            pat('path', { pts, w: 10, delay: 0.72, dt: 0.06, active: 0.2, cols: [N.i2, N.red], src: 'crossing-out' });
            yield 0.75;
          }
          yield 0.5;
        }
        G.setAnim(e, 0);
        yield 0.35;
      },
    });
    // ---------- BOSS: the Draughtsman. A hand, a pencil, a rubber

    /** SIGNATURE. A piece of the page rubbed out: blank white, and there is nothing there to stand on */
    SET.blank = {
      hit: (q, p) =>
        q.t > q.wait &&
        q.t < q.life - 0.25 &&
        p.x > q.x + 3 &&
        p.x < q.x + q.w - 3 &&
        p.y > q.y + 2 &&
        p.y < q.y + q.h - 2
          ? 1
          : 0,
      draw(c, q) {
        const k = min(1, q.t / q.wait);
        const off = q.t > q.life - 0.25 ? max(0, (q.life - q.t) * 4) : 1;
        if (q.t < q.wait) {
          c.globalAlpha = 0.1 + 0.2 * k;
          c.fillStyle = '#ff2a4a';
          c.fillRect(q.x, q.y, q.w, q.h);
          c.globalAlpha = 1;
        }
        const rows = ceil(q.h / 12);
        c.fillStyle = '#fffcf0';
        for (let j = 0; j < rows; j++) {
          const u = G.clamp(k * rows - j, 0, 1);
          const w = round((q.w * u * off) / 2) * 2;
          if (w <= 0) continue;
          const h = min(12, q.h - j * 12);
          c.fillRect(j % 2 ? q.x + q.w - w : q.x, q.y + j * 12, w, h);
        }
        c.fillStyle = q.t < q.wait ? '#ff3a4a' : '#1c1a2a';
        for (const [a, b, u, v] of [
          [q.x, q.y, q.x + q.w, q.y],
          [q.x + q.w, q.y, q.x + q.w, q.y + q.h],
          [q.x, q.y + q.h, q.x + q.w, q.y + q.h],
          [q.x, q.y, q.x, q.y + q.h],
        ]) {
          dots(c, a, b, u, v, 7, 2);
        }
      },
      over(c, q) {
        if (q.t > q.wait + 0.1) return;
        const rows = ceil(q.h / 12);
        const k = min(0.999, q.t / q.wait) * rows;
        const j = floor(k);
        const u = k - j;
        const x = q.x + (j % 2 ? 1 - u : u) * q.w;
        const y = q.y + j * 12 + 4;
        G.draw(c, 'unmade_eraser', 0, x, y - 6);
        if (G.frame % 2) {
          G.part({ x: x + rf(-10, 10), y: y + 6, vx: rf(-50, 50), vy: rf(-40, 0), life: 0.5, col: N.pk, size: 2 });
        }
      },
    };
    /** the pencil traces whoever is moving: your own path goes live behind you */
    SET.trace = {
      init(q) {
        q.tr = {};
        q.now = 0;
      },
      step(q) {
        q.now = q.t;
        if (q.t > q.life - 2.7) return;
        for (const p of G.players) {
          if (p.downed || p.dead) continue;
          const L = (q.tr[p.id] = q.tr[p.id] || []);
          const z = L[L.length - 1];
          if (!z || hypot(z[0] - p.x, z[1] - p.y) > 4 || q.t - z[2] > 0.14) L.push([p.x, p.y, q.t]);
          while (L.length && q.t - L[0][2] > 2.7) L.shift();
        }
      },
      hit: (q, p) =>
        (q.tr[p.id] || []).some(z => {
          const a = q.t - z[2];
          return a > 0.82 && a < 2.5 && hypot(z[0] - p.x, z[1] - p.y) < 8;
        })
          ? 1
          : 0,
      draw(c, q) {
        const me = G.locals().map(p => String(p.id));
        for (const id in q.tr) {
          const own = me.includes(id);
          const L = q.tr[id];
          for (let i = 1; i < L.length; i++) {
            const a = q.t - L[i][2];
            const hot = a > 0.82;
            if (a > 2.5 || hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) > 60) continue;
            c.globalAlpha = own ? (a > 2.2 ? (2.5 - a) * 3 : 1) : 0.3;
            c.fillStyle = hot ? '#ff2a3a' : '#5a5870';
            dots(c, L[i - 1][0], L[i - 1][1] + 3, L[i][0], L[i][1] + 3, 2, hot ? 6 : 2);
            if (hot) {
              c.fillStyle = '#ffd0c8';
              dots(c, L[i - 1][0], L[i - 1][1] + 3, L[i][0], L[i][1] + 3, 3, 2);
            }
          }
        }
        c.globalAlpha = 1;
      },
    };
    SET.blot = {
      hit: (q, p) => (q.t > q.wait && q.t < q.life - 0.3 && hypot(p.x - q.x, p.y - q.y) < q.r - 1 ? 1 : 0),
      draw(c, q) {
        const px = G.pen(c);
        if (q.t < q.wait) {
          const k = q.t / q.wait;
          ringLine(c, q.x, q.y, q.r, '#ff2a4a', 0.9, 2);
          c.globalAlpha = 0.2 + 0.3 * k;
          px.disc(q.x, q.y, q.r * k, '#ff2a4a');
          c.globalAlpha = 1;
          return;
        }
        const a = min(1, (q.life - q.t) * 3);
        const g = min(1, (q.t - q.wait) * 9);
        c.globalAlpha = a;
        px.disc(q.x, q.y, q.r * g, '#12102a');
        for (let i = 0; i < 7; i++) {
          const b = i * 0.9 + q.x;
          px.disc(q.x + cos(b) * q.r * 0.92 * g, q.y + sin(b) * q.r * 0.92 * g, 3 + (i % 3), '#12102a');
        }
        px.ell(q.x - q.r * 0.3, q.y - q.r * 0.35, q.r * 0.3, q.r * 0.14, '#4a52c8');
        c.globalAlpha = 1;
      },
    };
    const uHatch = function* (e) {
      const D = e.data;
      const A = area(e);
      const a0 = G.R.pick([PI / 4, -PI / 4, 0]);
      const sp = 27;
      const L = 540;
      G.castSfx('laserCharge', e.x, e.y);
      for (let r = 0; r < 2 + (D.ph > 0); r++) {
        G.setAnim(e, 2);
        const a = a0 + ((r % 2) * PI) / 2;
        const n = 18;
        const odd = r > 1 ? 1 : G.R.i(0, 1);
        const order = Array.from({ length: n }, (_, i) => (i % 2 === odd ? i >> 1 : -1));
        pat('lanes', {
          x: A.cx - (cos(a) * L) / 2,
          y: A.cy - (sin(a) * L) / 2,
          a,
          order,
          sp,
          len: L,
          w: 15,
          delay: 0.68,
          dt: 0.05,
          active: 0.2,
          cols: [N.i2, '#2a5ad8'],
          src: 'cross-hatching',
        });
        yield 0.86;
        G.castSfx('heavySlash', e.x, e.y);
        G.pat('fan', {
          n: 5 + 2 * D.ph,
          arc: 1,
          k: 'unmade_red',
          x: e.x,
          y: e.y,
          a: G.ai.aim(e),
          s: 112,
          sfx: 'eshoot',
          src: 'the Unmaker',
        });
        yield 0.2;
      }

      // COUNTER: the point sticks. Hit hard enough while it is stuck and it snaps
      G.setAnim(e, 3);
      D.wound = 0;
      G.castFx('f4_say', e.x, e.y, { id: e.id, txt: 'The point is stuck. Snap it!', life: 2.2 });
      for (let u = 0; u < 2.4; u += (yield 0) || DT) {
        if (D.wound > e.maxHp * 0.021) {
          G.castSfx('shatter', e.x, e.y);
          stagger.unmade_draughtsman(e, 3.4);
          yield 0;
          return;
        }
      }
      G.castSfx('stomp', e.x, e.y);
      G.setAnim(e, 0);
      G.pat('ring', {
        n: 16 + 2 * D.ph,
        k: 'unmade_dart',
        x: e.x,
        y: e.y,
        a: 0,
        s: 140,
        sfx: 'eshoot2',
        src: 'the Unmaker',
      });
      yield 0.3;
    };
    const joined = L => {
      if (!L.length) return true;
      const S = new Set(L);
      const Q = [L[0]];
      S.delete(L[0]);
      for (const k of Q) {
        for (const n of [k % 4 ? k - 1 : -1, k % 4 < 3 ? k + 1 : -1, k - 4, k + 4]) {
          if (S.has(n)) {
            S.delete(n);
            Q.push(n);
          }
        }
      }
      return !S.size;
    };
    const uRub = function* (e) {
      const D = e.data;
      const A = area(e);
      const w = A.w / 4;
      const h = A.h / 2;
      const n = 4 + D.ph;
      const gap = [0.86, 0.76, 0.68][D.ph];
      const T0 = n * gap + 2.4;
      let left = [0, 1, 2, 3, 4, 5, 6, 7];
      G.setAnim(e, 1);
      yield 0.4;
      for (let i = 0; i < n; i++) {
        const c = left.filter(k => joined(left.filter(q => q !== k)));
        const p = someone(e);
        const here = floor((p.x - A.x0) / w) + 4 * floor((p.y - A.y0) / h);
        const k = c.includes(here) && G.R.chance(0.6) ? here : G.R.pick(c);
        left = left.filter(q => q !== k);
        put('blank', {
          x: A.x0 + (k % 4) * w,
          y: A.y0 + (k >> 2) * h,
          w,
          h,
          wait: 0.92,
          life: T0 - i * gap,
          src: 'nothing at all',
        });
        G.castSfx('wind', e.x, e.y);
        yield* stroll(e, gap * 0.5, 60, 70, 130);
        G.pat('fan', {
          n: 3 + D.ph,
          arc: 0.7,
          k: i % 2 ? 'unmade_red' : 'unmade_ink',
          x: e.x,
          y: e.y,
          a: G.ai.aim(e),
          s: 102,
          sfx: 'eshoot',
          src: 'the Unmaker',
        });
        yield* stroll(e, gap * 0.5, 60, 70, 130);
      }
      for (let i = 0; i < 3; i++) {
        yield 0.42;
        const t = someone(e);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: round(t.x),
          y: round(t.y),
          r: 27,
          delay: 0.6,
          active: 0.14,
          dmg: 1,
          style: 'blast',
          color: N.i2,
          src: 'an iron nib',
          sfx: 'stomp',
        });
      }
      yield 0.65;
      G.castSfx('solve', e.x, e.y);
      G.setAnim(e, 0);
      yield 0.2;
    };
    const uTrace = function* (e) {
      const D = e.data;
      const T0 = 7.2 + D.ph * 0.6;
      G.setAnim(e, 1);
      G.castSfx('chime', e.x, e.y);
      yield 0.5;
      put('trace', { life: T0, src: 'your own outline' });
      for (let u = 0, i = 0; u < T0 - 1.4; i++) {
        yield* stroll(e, 0.75, 70, 90, 150);
        G.pat('ring', {
          n: 9 + 2 * D.ph,
          k: i % 2 ? 'unmade_ink' : 'unmade_red',
          x: e.x,
          y: e.y,
          a: G.ai.aim(e) + 0.3,
          s: 82 + 6 * D.ph,
          sfx: 'eshoot',
          src: 'the Unmaker',
        });
        u += 0.75;
      }
      G.setAnim(e, 0);
      yield 0.25;
    };
    const uBlots = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 8 + 3 * D.ph;
      G.setAnim(e, 2);
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const k = i % 3 ? 74 : 0;
        const a = G.R.range(0, TAU);
        const [x, y] = inA(A, t.x + (t.vx || 0) * 0.25 + cos(a) * k, t.y + (t.vy || 0) * 0.25 + sin(a) * k, 20);
        put('blot', { x, y, r: G.R.i(22, 30), wait: 0.74, life: 4.4, src: 'spilt ink' });
        if (i % 3 === 2) {
          G.castSfx('stomp', x, y);
          G.pat('ring', { n: 8, k: 'unmade_ink', x, y, a: G.R.range(0, 1), s: 80, delay: 0.74, src: 'spilt ink' });
        }
        yield 0.24;
      }
      G.setAnim(e, 0);
      yield* stroll(e, 0.6);
    };
    const uScrawl = function* (e) {
      const D = e.data;
      const A = area(e);
      for (let j = 0; j < 3 + D.ph; j++) {
        const t = someone(e);
        const a = G.R.range(0, PI);
        const n = 9;
        const pts = [];
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * 21;
          const v = i % 2 ? 40 : -40;
          pts.push(inA(A, t.x + cos(a) * u - sin(a) * v, t.y + sin(a) * u + cos(a) * v, 5).map(round));
        }
        G.setAnim(e, 2);
        G.castSfx('laserCharge', e.x, e.y);
        pat('path', { pts, w: 11, delay: 0.62, dt: 0.035, active: 0.2, cols: [N.red, '#8a1420'], src: 'crossing-out' });
        yield* glide(e, ...inA(A, t.x + 60 * (e.x > t.x ? 1 : -1), t.y - 40, 40), 0.5);
        yield 0.28;
        G.castSfx('heavySlash', e.x, e.y);
        G.pat('ring', { n: 9 + 2 * D.ph, k: 'unmade_red', x: e.x, y: e.y, a: G.ai.aim(e), s: 90, src: 'the Unmaker' });
      }
      G.setAnim(e, 0);
      yield 0.25;
    };
    const uSign = function* (e) {
      const A = area(e);
      const pts = [];
      for (let i = 0; i <= 42; i++) {
        const u = i / 42;
        const a = u * TAU * 3.5;
        pts.push(inA(A, A.x0 + 30 + u * (A.w - 60) + cos(a) * 34, A.cy + sin(a) * A.h * 0.33, 6).map(round));
      }
      G.setAnim(e, 2);
      G.castSfx('laserCharge', e.x, e.y);
      pat('path', { pts, w: 14, delay: 0.78, dt: 0.04, active: 0.34, cols: ['#2a3ae0', N.ink], src: 'a signature' });
      for (let i = 0; i < 4; i++) {
        yield 0.6;
        G.pat('ring', { n: 12, k: 'unmade_red', x: e.x, y: e.y, a: i * 0.2, s: 88, sfx: 'eshoot', src: 'the Unmaker' });
      }
      G.setAnim(e, 0);
      yield 0.5;
    };
    /** the nib keeps stabbing at whoever is there, whatever the hand is doing. Quiet while he is staggered or his point is stuck */
    const stab = (e, dt) => {
      const D = e.data;
      if (D.on !== 2 || D.stag || e.dead || e.flags & INV || e.anim === 3) {
        D.nb = 0.9;
        return;
      }
      if ((D.nb = (D.nb ?? 2) - dt) > 0) return;
      D.nb = [1.9, 1.4, 1][D.ph];
      const A = area(e);
      const t = someone(e);
      const first = G.R.i(0, 1);
      // later on two at a time: where you stand, and where you are going
      for (let i = 0; i < (D.ph ? 2 : 1); i++) {
        const lead = (i + first) % 2 ? 0.55 : 0;
        const [x, y] = inA(A, t.x + (t.vx || 0) * lead, t.y + (t.vy || 0) * lead, 10).map(round);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 28,
          delay: 0.62 + i * 0.16,
          active: 0.14,
          dmg: 1,
          style: 'blast',
          color: N.i2,
          src: 'an iron nib',
          sfx: 'stomp',
        });
        if (D.ph && !i) {
          G.pat('ring', {
            n: 7 + 2 * D.ph,
            k: 'unmade_dart',
            x,
            y,
            a: G.R.range(0, 1),
            s: 98,
            delay: 0.7,
            src: 'an iron nib',
          });
        }
      }
    };
    boss('unmade_draughtsman', {
      floor: 6,
      name: 'The Unmaker',
      title: 'Who Takes It Back',
      hp: 2300,
      speed: 56,
      r: 18,
      color: '#ffc83a',
      sh: 20,
      sayY: 50,
      light: 70,
      tick: stab,
      gaps: [0.5, 0.38, 0.26],
      *prowl(e, t) {
        yield* stroll(e, t, 86);
      },
      intro: e => arrive(e, ['#2a3ae0', '#ffc83a', '#1c1a2a']),
      shift: e => turn(e, ['#ff3a4a', '#2a3ae0', '#1c1a2a']),
      draw(c, e, o) {
        const st = e.anim === 3;
        const w = st ? 0 : e.anim === 2 ? sin(e.t * 26) * 3 : sin(e.t * 2) * 3;
        G.draw(
          c,
          'unmade_hand',
          st ? 2 + (floor(e.t * 8) % 2) : phase(e) ? 1 : 0,
          e.x + w + (st ? sin(e.at * 40) : 0),
          e.y + (st ? 4 : e.anim === 9 ? 6 : cos(e.t * 2.6) * 3 - 3),
          { flash: o.flash, rot: e.anim === 9 ? 0.3 : e.anim === 2 ? sin(e.t * 13) * 0.12 : 0 },
        );
        if (st) {
          ringLine(c, e.x - 24, e.y + 26, 10 + sin(e.t * 9) * 2, '#0ab8a0', 1, 2);
          G.glow(c, e.x - 24, e.y + 24, 14, '#ff6a3a', 0.7);
        }
        dizzy(c, e, 54);
        if (!K.all().some(q => q.k === 'blank' && q.t < q.wait)) {
          G.draw(c, 'unmade_eraser', 0, e.x + 46, e.y - 14 + sin(e.t * 1.6) * 5, { flash: o.flash });
        }
        if (e.anim === 2 && G.frame % 3 === 0) {
          G.part({ x: e.x - 24, y: e.y + 22, vx: rf(-30, 30), vy: rf(-10, 20), life: 0.5, col: N.ink, size: 2 });
        }
      },
      phases: [
        [uHatch, uBlots, uTrace, uRub],
        [uRub, uScrawl, uHatch, uTrace, uBlots],
        [
          function* (e) {
            yield* uScrawl(e);
            yield* uBlots(e);
          },
          uRub,
          function* (e) {
            yield* uSign(e);
            yield* uHatch(e);
          },
          uTrace,
        ],
      ],
    });
    // ---------- theme. HAZ = angry red scribble; SPEC = wet ink
    G.themes.unmade = {
      id: 'unmade',
      name: 'The Unmade',
      subtitle: 'The world stops here.',
      floor: 6,
      void: '#232130',
      edge: '#1c1a2a',
      dark: 0.16,
      darkCol: '#1a1626',
      sight: 150,
      tiles: {
        floor: 'unmade_floor',
        wallTop: 'unmade_top',
        wallFace: 'unmade_face',
        pit: 'unmade_pit',
        haz: 'unmade_haz',
        spec: 'unmade_spec',
        low: 'unmade_low',
        crack: 'unmade_crack',
        door: 'unmade_door',
      },
      decor: dec,
      decorDensity: 9,
      props: [
        { type: 'unmade_well', weight: 4 },
        { type: 'unmade_ball', weight: 5 },
        { type: 'unmade_lamp', weight: 2 },
      ],
      enemies: ['unmade_scrib', 'unmade_stick', 'unmade_dot', 'unmade_rub', 'unmade_square'],
      miniboss: 'unmade_draft',
      boss: 'unmade_draughtsman',
      bosses: ['unmade_draughtsman'],
      hazardStyle: { haz: 0.4, spec: 0.5, pit: 0.9, low: 0.6 },
      music: { root: 45, scale: 'dorian', bpm: 112, mood: 'blank' },
      onTile(p, t) {
        if (t === T.HAZ) {
          G.damagePlayer(p, 1, 'black scrawl');
        } else if (t === T.SPEC) p.slowMul = 0.7;
      },
      drawUnder(c) {
        emblem(c, 'unmade_emblem', 0.8);
        blitPit(c, [[blankPg, 0.8, 0, 0]], lip);
      },
      update(dt) {
        camStep(dt);
        ambient(5, dt, (x, y) =>
          G.part({ x, y, vx: rf(-6, 6), vy: rf(-8, -2), life: rf(1, 2.4), col: G.R.pick([N.i3, N.pk, '#8a8270']) }),
        );
      },
      drawOver(c) {
        drawTalk(c);
      },
      lights: () => [],
    };
    paint(
      'unmade_emblem',
      200,
      200,
      1,
      px => {
        const O = 100;
        for (const r of [96, 94, 60, 58]) {
          oval(px, O + (r % 3) - 1, O, r, r, r % 4 ? '#8a866e' : '#a29c84');
        }
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          px.line(O + cos(a) * 58, O + sin(a) * 58, O + cos(a) * 96, O + sin(a) * 96, '#a29c84');
        }
        px.line(4, O, 196, O, '#b8a987');
        px.line(O, 4, O, 196, '#b8a987');
        for (const [r, c] of [
          [40, '#c86a5a'],
          [22, '#5a7ac8'],
        ]) {
          oval(px, O, O, r, r * 0.6, c, 0, 2);
          oval(px, O + 1, O - 1, r + 2, r * 0.6 - 1, c);
        }
        px.disc(O, O, 7, '#3a3850');
        px(O - 3, O - 3, 2, 2, '#fff');
      },
      { outline: false },
    );
    hook('unmade');
  }
}
