// Sunless Library — boss: library_boss.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const {
    HALF,

    ball,
    box,
    during,
    room,
    inside,
    glide,
    face,
    summon,
    bs,
    arena,
    bossOver,
    bag,
    inv,
    soft,
    pat,
    shoot,
    ACT,
    act,
    lst,
    tellBox,
    ease,
    tally,
    leap,
    lead,
    phase,
  } = kit;
  const shared = G.kits.library;
  const { PG, WD, RD, GD } = shared;

  // ---- boss: Madame Hush ----

  G.paint(
    'library_carpet',
    300,
    200,
    1,
    px => {
      px(0, 0, 300, 200, '#3a1430');
      px(4, 4, 292, 192, '#7a5a28');
      px(6, 6, 288, 188, '#4a1a38');
      px(16, 16, 268, 168, '#7a5a28');
      px(17, 17, 266, 166, '#2e1034');
      for (let i = 0; i < 24; i++) {
        for (const y of [11, 189]) {
          px(10 + i * 12, y - 1, 5, 2, '#a87c34');
          px(12 + i * 12, y - 2, 1, 4, '#a87c34');
        }
      }
      for (let i = 0; i < 15; i++) {
        for (const x of [11, 289]) {
          px(x - 1, 18 + i * 12, 2, 5, '#a87c34');
        }
      }
      for (let y = -60; y <= 60; y++) {
        const w = Math.round((60 - Math.abs(y)) * 1.8);
        if (w > 0) {
          px(150 - w, 100 + y, w * 2, 1, Math.abs(y) % 14 < 2 ? '#7a5a28' : '#421638');
          px(150 - w, 100 + y, 2, 1, '#a87c34');
          px(148 + w, 100 + y, 2, 1, '#a87c34');
        }
      }
      px.ell(150, 100, 34, 22, '#a87c34');
      px.ell(150, 100, 32, 20, '#2e1034');
      px(126, 92, 23, 15, '#8a6a34');
      px(151, 92, 23, 15, '#8a6a34');
      for (let i = 0; i < 4; i++) {
        px(129, 95 + i * 3, 17, 1, '#4a1a38');
        px(154, 95 + i * 3, 17, 1, '#4a1a38');
      }
      for (let y = 0; y < 200; y += 3) {
        px(-1, y, 3, 1, '#a87c34');
        px(298, y, 3, 1, '#a87c34');
      }
    },
    { outline: false },
  );
  const STACKS = [
    [
      [-10, -5, 4],
      [6, -5, 4],
      [-10, 3, 4],
      [6, 3, 4],
      [-2, 4, 4],
    ],
    [
      [-11, -1, 3],
      [8, -1, 3],
      [-6, -5, 3],
      [3, -5, 3],
      [-6, 4, 3],
      [3, 4, 3],
    ],
    [
      [-8, -4, 5],
      [3, 3, 5],
      [-11, 3, 4],
      [7, -4, 4],
    ],
    [
      [-4, 2, 3],
      [1, 2, 3],
      [-10, -2, 3],
      [7, -2, 3],
      [-8, 6, 3],
      [5, 6, 3],
    ],
  ];
  /** the arena is a book: a page lifts off one half and slams down on the other. Go where it came from, or stand where the words are missing. */
  ACT.fold = {
    init(a) {
      a.dur = a.W + 0.75;
    },
    phi: a =>
      a.t < a.W - 0.22
        ? ease(a.t / (a.W - 0.22)) * 1.45
        : a.t < a.W
          ? 1.45 + (PI - 1.45) * ((a.t - a.W + 0.22) / 0.22) ** 2
          : PI,
    step(a) {
      if (!a.q && a.t > a.W - 0.5) {
        a.q = 1;
        const X = a.side < 0 ? a.cx - a.w : a.cx;
        const R = (x, y, w, h) => {
          if (w > 3 && h > 3) {
            lst(a, {
              shape: 'rect',
              x: x + w / 2,
              y: y + h / 2,
              ang: 0,
              len: w,
              w: h,
              delay: a.W - a.t,
              active: 0.13,
              dmg: 1,
              src: 'a turning page',
            });
          }
        };
        let y = a.y0;
        for (const [gx, gy, gw, gh] of a.gaps) {
          R(X, y, a.w, gy - y);
          R(X, gy, gx - X, gh);
          R(gx + gw, gy, X + a.w - gx - gw, gh);
          y = gy + gh;
        }
        R(X, y, a.w, a.y0 + a.h - y);
      }
      if (!a.z && a.t > a.W) {
        a.z = 1;
        G.shake(9);
        G.sfx('slam', a.cx, a.y0 + a.h / 2);
        G.sfx('page', a.cx, a.y0);
        for (let i = 0; i < 5; i++) {
          G.fx('library_pages', a.cx + a.side * (20 + Math.random() * a.w * 0.8), a.y0 + Math.random() * a.h, { n: 2 });
        }
      }
    },
    under(c, a, px) {
      if (a.t > a.W) return;
      const k = a.t / a.W;
      const X = a.side < 0 ? a.cx - a.w : a.cx;
      c.globalAlpha = 0.1 + 0.2 * k + 0.04 * Math.sin(G.time * 20);
      c.fillStyle = '#ff2a4a';
      let y = a.y0;
      const F = (x, y, w, h) => {
        if (w > 0 && h > 0) c.fillRect(x, y, w, h);
      };
      for (const [gx, gy, gw, gh] of a.gaps) {
        F(X, y, a.w, gy - y);
        F(X, gy, gx - X, gh);
        F(gx + gw, gy, X + a.w - gx - gw, gh);
        y = gy + gh;
      }
      F(X, y, a.w, a.y0 + a.h - y);
      c.globalAlpha = 1;
      for (const [gx, gy, gw, gh] of a.gaps) {
        c.globalAlpha = 0.22;
        c.fillStyle = '#fff4c8';
        c.fillRect(gx, gy, gw, gh);
        c.globalAlpha = 0.7 + 0.3 * Math.sin(G.time * 10);
        for (let i = 0; i < gw; i += 6) {
          px(gx + i, gy, 4, 2, '#fff4c8');
          px(gx + i, gy + gh - 2, 4, 2, '#fff4c8');
        }
        for (let i = 0; i < gh; i += 6) {
          px(gx, gy + i, 2, 4, '#fff4c8');
          px(gx + gw - 2, gy + i, 2, 4, '#fff4c8');
        }
      }
    },
    over(c, a, px) {
      const f = ACT.fold.phi(a);
      const C = Math.cos(f);
      const S = Math.sin(f);
      const org = -a.side;
      const out = a.t > a.W + 0.3 ? 1 - (a.t - a.W - 0.3) / 0.45 : 1;
      const st = 8;
      const base = a.t > a.W ? 0.85 * out : 0.2 + 0.62 * Math.min(1, S * 1.4);
      for (let u = 0; u < a.w; u += st) {
        const x0 = a.cx + org * C * u;
        const x1 = a.cx + org * C * (u + st);
        const lift = S * 54 * (u / a.w);
        const x = Math.min(x0, x1);
        const w = Math.max(2, Math.abs(x1 - x0) + 1);
        const lu = a.cx + a.side * (u + st / 2);
        let y = a.y0;
        const sh = f > HALF;
        const seg = (ya, yb) => {
          if (yb <= ya) return;
          c.globalAlpha = base;
          c.fillStyle = u > a.w - 14 ? PG[3] : sh ? PG[1] : PG[2];
          c.fillRect(Math.round(x), Math.round(ya - lift), Math.ceil(w), Math.round(yb - ya));
          c.fillStyle = '#8a7450';
          for (let r = Math.ceil((ya - a.y0 + 6) / 13); a.y0 + r * 13 < yb - 5; r++) {
            if ((u * 3 + r * 7) % 40 > 9) {
              c.fillRect(Math.round(x), Math.round(a.y0 + r * 13 - lift), Math.ceil(w), 3);
            }
          }
        };
        for (const [gx, gy, gw, gh] of a.gaps) {
          if (lu > gx && lu < gx + gw) {
            seg(y, gy);
            y = gy + gh;
          }
        }
        seg(y, a.y0 + a.h);
      }
      c.globalAlpha = base;
      const ex = a.cx + org * C * a.w;
      if (a.t < a.W) px(ex - 1, a.y0 - S * 54, 3, a.h, '#ffffff');
      c.globalAlpha = 0.5 * out;
      px(a.cx - 2, a.y0, 4, a.h, '#2a1410');
    },
  };
  /** OVERDUE, at scale. The shadow follows you, then commits. */
  ACT.stamp = {
    init(a) {
      a.dur = a.W + 3.6;
      const p = G.player(a.pid);
      a.x = p ? p.x : a.x;
      a.y = p ? p.y : a.y;
    },
    step(a, dt) {
      const p = G.player(a.pid);
      const L = a.W - 0.5;
      if (a.t < L) {
        if (p && !p.downed) {
          const k = 1 - Math.exp(-7 * dt);
          a.x += (G.clamp(p.x, a.x0 + 60, a.x1 - 60) - a.x) * k;
          a.y += (G.clamp(p.y, a.y0 + 32, a.y1 - 32) - a.y) * k;
        }
      } else if (!a.q) {
        a.q = 1;
        lst(a, {
          shape: 'rect',
          x: a.x,
          y: a.y,
          ang: 0,
          len: 118,
          w: 60,
          delay: 0.5,
          active: 0.13,
          dmg: 2,
          src: 'an iron stamp',
        });
      }
      if (a.t > a.W && !a.z) {
        a.z = 1;
        G.shake(10);
        G.sfx('slam', a.x, a.y);
        G.sfx('stomp', a.x, a.y);
        lst(a, {
          shape: 'rect',
          x: a.x,
          y: a.y,
          ang: 0,
          len: 112,
          w: 54,
          delay: 0.1,
          active: 3.3,
          dmg: 0,
          slowMul: 0.55,
        });
        for (let i = 0; i < 26; i++) {
          const g = Math.random() * TAU;
          G.part({
            x: a.x + Math.cos(g) * 56,
            y: a.y + Math.sin(g) * 28,
            vx: Math.cos(g) * 130,
            vy: Math.sin(g) * 80,
            life: 0.5,
            col: '#d0384a',
            size: 3,
            drag: 3,
          });
        }
      }
    },
    under(c, a, px) {
      const X = Math.round(a.x);
      const Y = Math.round(a.y);
      if (a.t < a.W) {
        const k = a.t / a.W;
        const w = 60 + 58 * k;
        const h = 30 + 30 * k;
        const L = a.t > a.W - 0.5;
        c.globalAlpha = 0.25 + 0.35 * k;
        px(X - w / 2, Y - h / 2, w, h, '#05040c');
        if (L) {
          c.globalAlpha = 1;
          tellBox(c, X - 59, Y, 0, 118, 60, (a.t - a.W + 0.5) / 0.5);
        }
        return;
      }
      c.globalAlpha = Math.min(0.9, a.dur - a.t);
      for (const k of [0, 4]) {
        px(X - 57 + k, Y - 28 + k, 114 - k * 2, 2, '#d0384a');
        px(X - 57 + k, Y + 26 - k, 114 - k * 2, 2, '#d0384a');
        px(X - 57 + k, Y - 28 + k, 2, 56 - k * 2, '#d0384a');
        px(X + 55 - k, Y - 28 + k, 2, 56 - k * 2, '#d0384a');
      }
      G.text(c, 'OVERDUE', X, Y - 7, '#ff5a6a', 'c', 2);
    },
    over(c, a, px) {
      const X = Math.round(a.x);
      const t = a.t - a.W;
      if (t > 0.75 || t < -0.16) return;
      const Y = Math.round(a.y - (t < 0 ? (-t / 0.16) * 230 : t < 0.3 ? 0 : ((t - 0.3) / 0.45) * 260));
      c.globalAlpha = 1;
      box(px, X - 61, Y - 34, 122, 62, RD);
      px(X - 61, Y + 14, 122, 14, '#2a1410');
      px(X - 57, Y + 18, 114, 8, '#d0384a');
      box(px, X - 48, Y - 48, 96, 16, WD);
      box(px, X - 12, Y - 96, 24, 50, WD);
      ball(px, X, Y - 102, 21, 17, WD);
      px(X - 44, Y - 26, 88, 4, RD[2]);
      for (const s of [-1, 1]) px(X + s * 50 - 2, Y - 28, 4, 38, '#9b7b49');
    },
  };
  /** bookcases that shut like a lift. Be in the aisle. */
  {
    G.paint(
      'library_case',
      256,
      336,
      1,
      px => {
        px(0, 0, 256, 336, '#150f16');
      },
      { outline: false },
    );
    G.artReady.then(() => {
      const pen = G.sprites.library_case.frames[0].getContext('2d');
      const shelves = G.sprites.ground_library_face.frames;
      for (let y = 0; y < 21; y++) {
        // every row starts somewhere else, so the books do not stand in columns
        const from = -((y * 48) % 240);
        for (let x = from; x < 256; x += 240) pen.drawImage(shelves[y % 2], x, y * 16);
      }
    });
  }
  ACT.doors = {
    init(a) {
      a.dur = a.W + a.T + 0.3 + 0.9;
      a.half = (a.x1 - a.x0) / 2;
      a.seg = [];
      let y = a.y0;
      for (const [gy, gh] of a.gaps) {
        a.seg.push([y, gy - y]);
        y = gy + gh;
      }
      a.seg.push([y, a.y1 - y]);
      a.L = [];
      for (const s of [-1, 1]) {
        for (const [y, h] of a.seg) {
          if (h > 4) {
            a.L.push([
              s,
              y,
              h,
              lst(a, {
                shape: 'rect',
                x: 0,
                y: y + h / 2,
                ang: 0,
                len: 1,
                w: h - 2,
                delay: a.W,
                active: 99,
                tick: 0.9,
                dmg: 1,
                src: 'a closing bookcase',
              }),
            ]);
          }
        }
      }
    },
    d: a =>
      a.t < a.W
        ? 10 * ease(a.t / a.W) + (a.t > 0.3 ? Math.sin(a.t * 60) : 0)
        : a.t < a.W + a.T
          ? 10 + (a.half - 10) * Math.pow((a.t - a.W) / a.T, 1.25)
          : a.t < a.W + a.T + 0.3
            ? a.half
            : a.half * (1 - ease((a.t - a.W - a.T - 0.3) / 0.9)),
    step(a) {
      const d = ACT.doors.d(a);
      for (const [s, , , l] of a.L) {
        l.len = Math.max(1, d - 2);
        l.x = s < 0 ? a.x0 + d / 2 : a.x1 - d / 2;
        if (a.t > a.W + a.T + 0.25) l.dmg = 0;
      }
      if (!a.z && a.t > a.W + a.T) {
        a.z = 1;
        G.shake(9);
        G.sfx('slam', (a.x0 + a.x1) / 2, a.y0);
      }
      if (G.frame % 8 === 0 && a.t < a.W + a.T) G.sfx('push', a.x0 + d, a.y0);
    },
    under(c, a, px) {
      // the floor they will cross is red, with arrows running in ahead of them; the aisle is left plain, between two quiet lines
      if (a.t > a.W + a.T) return;
      const d = ACT.doors.d(a);
      const k = Math.min(1, a.t / a.W);
      const X0 = a.x0 + d;
      const X1 = a.x1 - d;
      const cx = (a.x0 + a.x1) / 2;
      for (const [y, h] of a.seg) {
        if (h < 5 || X1 <= X0) continue;
        c.globalAlpha = 0.16 + 0.2 * k + 0.05 * Math.sin(G.time * 16);
        c.fillStyle = '#ff2a4a';
        c.fillRect(X0, y, X1 - X0, h);
        c.globalAlpha = 0.75 * k;
        px(X0, y, X1 - X0, 2, '#ff5a6a');
        px(X0, y + h - 2, X1 - X0, 2, '#ff5a6a');
        for (let Y = y + 14; Y < y + h - 8; Y += 26) {
          for (let q = (G.time * 46) % 34; q < cx - a.x0 - 12; q += 34) {
            if (q > d) {
              for (const s of [-1, 1]) {
                for (let n = 0; n < 5; n++) {
                  const X = s < 0 ? a.x0 + q + n * 2 : a.x1 - q - n * 2 - 3;
                  px(X, Y - 5 + n, 3, 1, '#ff8a8a');
                  px(X, Y + 4 - n, 3, 1, '#ff8a8a');
                }
              }
            }
          }
        }
      }
    },
    over(c, a, px) {
      const d = Math.max(1, Math.round(ACT.doors.d(a)));
      const im = G.sprites.library_case.frames[0];
      for (const [s, y, h] of a.L) {
        const X = s < 0 ? a.x0 : a.x1 - d;
        const oy = y - a.y0;
        c.drawImage(im, s < 0 ? 256 - d : 0, oy, d, h, X, y, d, h);
        px(X, y, d, 2, WD[3]);
        px(X, y + h - 3, d, 3, WD[0]);
        px(s < 0 ? X + d - 3 : X, y, 3, h, WD[3]);
        px(s < 0 ? X + d - 1 : X, y, 1, h, '#ffe0a0');
      }
    },
  };
  G.enemies.library_boss = {
    name: 'The Silent Archivist',
    title: 'Keeper of the Last Page',
    floor: 2,
    boss: true,
    hp: 1150,
    touch: 0,
    speed: 70,
    r: 18,
    cost: 99,
    heavy: true,
    fly: true,
    color: '#f2e6c0',
    noShadow: true,
    zoff: 10,
    // anim 0 arriving 1 gliding 2 casting 3 shush 4 flustered 5 cross 6 (dark, unused) 7 on the ladder 8 leaping (.6s) 9 ruler
    draw(c, e, o) {
      const a = e.anim;
      const lad = a === 7;
      const up = a === 8 ? Math.sin(Math.min(1, e.at / 0.6) * PI) * 74 : 0;
      const y0 = e.y - up + (lad ? -16 : Math.sin(e.t * 1.8) * 3);
      const k = a === 0 ? G.clamp((e.at - 0.9) / 0.5, 0, 1) : 1;
      const x = e.x + (a === 5 ? Math.sin(G.time * 70) * 1.5 : 0);
      const px = G.pen(c);
      px.ell(e.x, e.y + 9, (24 - up * 0.1) * k, 7 * k, 'rgba(0,0,0,.45)');
      if (a === 0 && e.at < 1.4) {
        for (let i = 0; i < 16; i++) {
          const q = Math.max(0, 1 - e.at / 1.3);
          const A = (i / 16) * TAU + e.at * 5;
          const R = 8 + q * 110;
          G.draw(c, 'library_leaf', e.at * 9 + i, e.x + Math.cos(A) * R, e.y - 24 + Math.sin(A) * R * 0.6);
        }
        if (k <= 0) return;
      }
      if (lad) {
        for (const s of [-1, 1]) {
          px(x + s * 15 - 2, y0 - 74, 4, 104, DARK);
          px(x + s * 15 - 1, y0 - 74, 2, 104, WD[2]);
          px(x + s * 15 - 1, y0 - 74, 1, 104, WD[3]);
          const g = e.at * 14;
          px.disc(x + s * 15, y0 + 31, 4, DARK);
          px.disc(x + s * 15, y0 + 31, 3, GD[1]);
          px(x + s * 15 + Math.cos(g) * 2, y0 + 31 + Math.sin(g) * 2, 1, 1, '#fff');
        }
        for (let i = 0; i < 10; i++) px(x - 15, y0 - 70 + i * 10, 30, 3, i % 2 ? WD[1] : WD[2]);
        for (let i = 0; i < 4; i++) {
          px.line(
            x - e.face * (24 + i * 9),
            y0 - 50 + i * 16,
            x - e.face * (40 + i * 9),
            y0 - 50 + i * 16,
            'rgba(255,244,200,.4)',
            1,
          );
        }
      }
      const lean = lad
        ? -e.face * 0.16
        : a === 1
          ? e.face * 0.07
          : a === 9
            ? e.face * 0.15 * Math.sin(e.at * 12)
            : a === 8
              ? e.face * 0.1
              : 0;
      soft(
        c,
        [
          'library_hush',
          'library_hush',
          'library_hush_cast',
          'library_hush_shush',
          'library_hush_flop',
          'library_hush_mad',
          'library_hush_mad',
          'library_hush_cast',
          'library_hush_mad',
          'library_hush_mad',
        ][a],
        e.at * (a === 4 ? 3 : 5),
        x,
        y0 + 4,
        o,
        { flip: false, rot: lean, ...(k < 1 ? { alpha: k } : {}) },
      );
      if (a === 9) {
        const g = e.aux - 0.9 + Math.min(1, (e.at % 0.5) / 0.16) * 1.8;
        const X = x + Math.cos(e.aux) * 14;
        const Y = y0 - 22;
        px.line(X, Y, X + Math.cos(g) * 46, Y + Math.sin(g) * 46, DARK, 6);
        px.line(X, Y, X + Math.cos(g) * 45, Y + Math.sin(g) * 45, '#9b7b49', 4);
        for (let i = 1; i < 9; i++) px(X + Math.cos(g) * i * 5, Y + Math.sin(g) * i * 5, 1, 2, '#7a4a12');
      }
      const n = Math.ceil((e.hp / e.maxHp) * 6);
      if (k >= 1 && !lad) {
        for (let i = 0; i < n; i++) {
          const A = e.t * 1.3 + (i / n) * TAU;
          if (Math.sin(A) > -0.2) {
            G.draw(c, 'library_leaf', e.t * 6 + i, x + Math.cos(A) * 34, y0 - 10 + Math.sin(A) * 11);
          }
        }
      }
      if (a === 4) {
        for (let i = 0; i < 3; i++) {
          const A = e.at * 4 + i * 2.1;
          px(x + Math.cos(A) * 16, y0 - 62 + Math.sin(A) * 4, 3, 3, '#ffe07a');
        }
      }
    },
    onHurt(e, d, pid) {
      tally(e, d, pid);
      return e.anim === 4 ? d * 1.5 : undefined;
    },
    onDeath: bossOver,
    *brain(e) {
      const A = room(e);
      const d = e.data;
      const hw = Math.min(224, A.w / 2);
      if (!d.intro) {
        d.intro = 1;
        d.was = 1;
        e.x = A.cx;
        e.y = A.cy - 40;
        inv(e, true);
        G.setAnim(e, 0);
        G.castSfx('page', e.x, e.y);
        yield 1.5;
        G.setAnim(e, 3);
        G.castFx('library_say', e.x, e.y - 78, { s: 'SHHH.', big: 1 });
        G.castSfx('whisper', e.x, e.y);
        yield 1;
        inv(e, false);
      }
      const crumble = () => {
        if (d.arena) {
          for (const q of d.arena.tiles()) {
            if (Math.abs(q.x * 16 + 8 - e.x) < 32 && Math.abs(q.y * 16 + 8 - e.y) < 26) d.arena.undo(q);
          }
        }
      };
      const stalk = function* (T, near = 50, sp = e.speed) {
        G.setAnim(e, 1);
        let c = 0;
        yield* during(T, dt => {
          const t = lead(e, 0);
          face(e);
          if (G.dist(e.x, e.y, t.x, t.y) > near) {
            const q = inside(e, t.x, t.y, 34);
            glide(e, q.x, q.y, sp, dt);
          }
          if ((c += dt) > 0.15) {
            c = 0;
            crumble();
          }
        });
      };
      const stacks = function* () {
        const R = arena(e);
        const L = G.R.pick(STACKS);
        const cx = Math.floor(A.cx / 16);
        const cy = Math.floor(A.cy / 16);
        G.setAnim(e, 5);
        R.clear();
        G.castSfx('crumble', e.x, e.y);
        const seg = L.filter(
          ([x, y, n]) =>
            cx + x > A.r.x + 1 &&
            cx + x + n < A.r.x + A.r.w - 1 &&
            cy + y > A.r.y + 1 &&
            cy + y + 2 < A.r.y + A.r.h - 1,
        );
        for (const [x, y, n] of seg) {
          bs(e, {
            shape: 'rect',
            x: (cx + x + n / 2) * 16,
            y: (cy + y + 1) * 16,
            len: n * 16,
            w: 32,
            ang: 0,
            delay: 1.1,
            active: 0.1,
            dmg: 1,
            style: 'blast',
            quiet: 1,
            color: '#c89858',
            src: 'a bookshelf',
          });
        }
        yield 1.15;
        for (const [x, y, n] of seg) {
          let i = 0;
          for (let X = 0; X < n; X++) {
            const a = R.set(cx + x + X, cy + y, T.WALL);
            const b = R.set(cx + x + X, cy + y + 1, T.WALL);
            i += a + b;
          }
          if (i) {
            G.castFx('library_pages', (cx + x + n / 2) * 16, (cy + y + 2) * 16, { n: 3 });
            G.castSfx('stomp', (cx + x) * 16, (cy + y) * 16);
          }
        }
        yield 0.2;
      };
      const clearStacks = () => {
        if (d.arena && d.arena.tiles().length) {
          for (const q of d.arena.tiles().slice(0, 6)) {
            G.castFx('library_pages', q.x * 16 + 8, q.y * 16 + 8, { n: 1 });
          }
          d.arena.clear();
        }
      };
      const page = (side, W) => {
        const X = side < 0 ? A.cx - hw : A.cx;
        const P = G.alive().filter(p => p.x < A.cx === side < 0);
        const gaps = [];
        for (let i = 0; i < 3; i++) {
          const b = A.h / 3;
          const y0 = A.y0 + b * i;
          const p = P.find(q => q.y >= y0 && q.y < y0 + b);
          const gw = 56;
          const gh = 46;
          const gx = p ? p.x + G.R.pick([-1, 1]) * G.R.range(40, 80) - gw / 2 : X + G.R.range(24, hw - 80);
          gaps.push([
            Math.round(G.clamp(gx, X + 14, X + hw - gw - 14)),
            Math.round(G.R.range(y0 + 8, y0 + b - gh - 8)),
            gw,
            gh,
          ]);
        }
        act(e, 'fold', { cx: A.cx, y0: A.y0, w: hw, h: A.h, side, W, gaps });
      };
      const ATK = {
        *fold(p) {
          clearStacks();
          yield* stalk(0.3);
          G.setAnim(e, 2);
          G.castSfx('page', e.x, e.y);
          const t = lead(e, 0);
          let side = t.x < A.cx ? -1 : 1;
          for (let i = 0; i < 2 + p; i++) {
            const W = i ? 1.35 - p * 0.08 : 1.6;
            page(side, W);
            G.setAnim(e, 5);
            yield* during(0.5, dt => {
              const q = { x: A.cx - side * 70, y: A.cy - 50 };
              glide(e, q.x, q.y, 260, dt);
            });
            G.setAnim(e, 2);
            yield W - 0.5 + 0.1;
            if (p > 1) {
              for (let k = 0; k < 2; k++) {
                const n = G.R.i(3, 5);
                pat('wall', {
                  k: 'library_let' + G.R.i(0, 3),
                  x: A.cx + side * G.R.range(50, hw - 40),
                  y: A.y0 + A.h * (0.25 + 0.5 * k),
                  a: side < 0 ? 0 : PI,
                  n,
                  sp: 13,
                  s: 52,
                  life: 4,
                });
              }
            }
            yield 0.3;
            side = -side;
          }
          G.setAnim(e, 5);
          yield 0.7;
        },
        *stamp(p) {
          for (let i = 0; i < 2 + p; i++) {
            const t = G.R.pick(G.alive());
            if (!t) return;
            act(e, 'stamp', { pid: t.id, x: t.x, y: t.y, W: 1.5 - p * 0.1, x0: A.x0, x1: A.x1, y0: A.y0, y1: A.y1 });
            G.setAnim(e, 2);
            yield 0.35;
            yield* stalk(p === 3 ? 0.7 : 0.95, 90);
          }
          G.setAnim(e, 5);
          yield 0.9;
        },
        *ruler(p) {
          for (let i = 0; i < 2 + p; i++) {
            yield* stalk(i ? 0.32 : 0.8, 34, 175);
            const a = (e.aux = G.r2(G.ai.aim(e, 0.1)));
            face(e);
            G.setAnim(e, 5);
            bs(e, {
              shape: 'cone',
              x: e.x,
              y: e.y - 6,
              ang: a,
              arc: 1.9,
              len: 62,
              delay: 0.5,
              dmg: 1,
              style: 'slash',
              src: 'the long ruler',
              sfx: 'heavySlash',
            });
            yield 0.47;
            G.setAnim(e, 9);
            yield 0.3;
          }
          G.setAnim(e, 5);
          yield 0.8;
        },
        *ladder(p) {
          // rides the shelves, sweeping books onto the floor, then jumps
          clearStacks();
          const Y = A.y0 + 38;
          const L = A.x0 + 70;
          const R = A.x1 - 70;
          let dir = e.x < A.cx ? -1 : 1;
          yield* leap(e, dir < 0 ? L : R, Y, 0.6, 8);
          G.castSfx('push', e.x, e.y);
          const n = 2 + p;
          for (let i = 0; i < n; i++) {
            dir = -dir;
            G.setAnim(e, 7);
            let v = 40;
            let q = 0.1;
            let k = 0;
            const end = dir > 0 ? R : L;
            while ((end - e.x) * dir > 4) {
              const dt = (yield 0) || 0;
              v = Math.min(250 + p * 25, v + 420 * dt);
              e.x += dir * v * dt;
              e.y = Y;
              e.face = dir;
              q -= dt;
              if (q <= 0) {
                q = p === 3 ? 0.15 : 0.19;
                k++;
                if (k % 5 !== 3) {
                  shoot({
                    k: 'library_tomeb',
                    x: e.x,
                    y: e.y + 12,
                    a: HALF + dir * 0.1,
                    s: 60,
                    acc: 110,
                    max: 175,
                    delay: 0.12,
                    life: 4,
                    sfx: k % 2 ? 'page' : null,
                  });
                }
              }
            }
            G.castSfx('clink', e.x, e.y);
            G.castFx('library_pages', e.x, e.y, { n: 4 });
            yield 0.16;
          }
          const q = lead(e, 0.4);
          const w = inside(e, q.x, q.y, 34);
          bs(e, {
            shape: 'circle',
            x: w.x,
            y: w.y,
            r: 32,
            delay: 0.85,
            dmg: 1,
            style: 'blast',
            color: '#f2e6c0',
            src: 'The Silent Archivist',
          });
          yield 0.25;
          yield* leap(e, w.x, w.y, 0.6, 8);
          G.castSfx('stomp', e.x, e.y);
          act(e, 'shock', { x: e.x, y: e.y + 6, max: 130, v: 150, c0: '#f2e6c0', c1: '#5a3820' });
          G.setAnim(e, 5);
          yield 1;
        },
        *doors(p) {
          clearStacks();
          G.setAnim(e, 5);
          for (let i = 0; i < p; i++) {
            const t = lead(e, 0);
            const gh = 46;
            const ys = [G.clamp(t.y + G.R.pick([-1, 1]) * G.R.range(50, 85), A.y0 + 8, A.y1 - gh - 8)];
            ys.push(ys[0] > A.cy ? ys[0] - G.R.range(120, 150) : ys[0] + G.R.range(120, 150));
            act(e, 'doors', {
              x0: A.x0,
              x1: A.x1,
              y0: A.y0,
              y1: A.y1,
              gaps: ys
                .filter(y => y > A.y0 + 4 && y < A.y1 - gh - 4)
                .sort((a, b) => a - b)
                .map(y => [Math.round(y), gh]),
              W: 0.9,
              T: 1.9 - p * 0.15,
            });
            G.setAnim(e, 2);
            const T0 = 2.8 - p * 0.15;
            yield* during(T0, dt => glide(e, A.cx, A.y0 + 40, 120, dt));
            yield 1.3;
          }
          yield 0.4;
        },
        *silence(p) {
          // SHHH: anyone who attacks during the hush is corrected. If nobody does, she is lost for words.
          yield* stalk(0.6, 90, 130);
          G.setAnim(e, 3);
          G.castSfx('whisper', e.x, e.y);
          G.cast('f2hush', e.id, 3.5);
          yield 1.1;
          let noisy = 0;
          const cd = {};
          yield* during(2.4, dt => {
            const t = lead(e, 0);
            if (G.dist(e.x, e.y, t.x, t.y) > 70) glide(e, t.x, t.y, 34, dt);
            for (const k in cd) cd[k] -= dt;
            const heard = new Set();
            for (const b of G.bullets) {
              if (b.team === 'p' && b.t < 0.04) heard.add(b.pid);
            }
            for (const s of G.strikes) {
              if (s.team === 'p' && s.t < 0.04) heard.add(s.pid);
            }
            for (const id of heard) {
              if (cd[id] > 0) continue;
              cd[id] = 0.8;
              const q = G.player(id);
              if (!q || q.downed || q.dead) continue;
              noisy++;
              G.castFx('library_say', q.x, q.y - 24, { s: 'NOISE!', col: '#ff6a5a' });
              act(e, 'stamp', { pid: id, x: q.x, y: q.y, W: 1.05, x0: A.x0, x1: A.x1, y0: A.y0, y1: A.y1 });
            }
          });
          G.cast('f2hush', 0, 0);
          if (!noisy) {
            G.stagger(e);
            G.setAnim(e, 4);
            G.castSfx('chime', e.x, e.y);
            yield 3.2;
          } else {
            G.setAnim(e, 5);
            yield 0.5;
            yield* ATK.ruler(1);
          }
        },
      };
      while (true) {
        const p = phase(e);
        if (p !== d.was) {
          d.was = p;
          G.cast('f2end', 0);
          inv(e, true);
          G.setAnim(e, 5);
          G.clearBullets(e.x, e.y, 500);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('library_pages', e.x, e.y - 24, { n: 24 });
          yield 0.9;
          inv(e, false);
          if (p === 3) yield* ATK.fold(3);
          yield* stacks();
          summon(e, 'library_flutter', p - 1, 3, 60);
        }
        yield* stalk(p === 3 ? 0.4 : 0.7);
        yield* ATK[
          bag(
            e,
            p === 1
              ? ['fold', 'stamp', 'ladder', 'silence', 'ruler']
              : ['fold', 'stamp', 'ladder', 'silence', 'doors', 'ruler'],
          )
        ](p);
      }
    },
  };
}
