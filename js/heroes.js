// heroes.js — the six playable heroes: art, kits, player buffs.
// Extra hooks beyond the engine contract, available to relics (owner machine only):
//   onFire(p,info)      after every primary attack      rateMod(p,mul)->mul   attack-speed multiplier
// Helpers exported for relics.js: G.later(p,sec,fn), G.aimPoint(p,max,def), G.heroVolley(p,opts), G.nova(p,x,y,r,dmg,o)
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const sg = v => (v < 0 ? -1 : 1);
  // ═════════ palettes ═════════
  const PAL = {
    warden: {
      s: '#c6d4e0',
      m: '#8599b0',
      d: '#55678a',
      k: '#2c3654',
      g: '#f0c255',
      G: '#a8762a',
      e: '#ffb04a',
      y: '#ffe9a0',
      c: '#c23f46',
      C: '#7a2538',
    },
    cinderwitch: {
      l: '#9a55a4',
      h: '#66357a',
      H: '#40204f',
      b: '#ffae45',
      B: '#c8602c',
      o: '#ee6a2c',
      O: '#a83a28',
      f: '#f6cfa6',
      F: '#cf946f',
      e: '#2a1420',
      d: '#94395a',
      D: '#5c2140',
      r: '#ffc45e',
      k: '#2b1830',
    },
    falconer: {
      l: '#93c95f',
      g: '#569447',
      G: '#326039',
      f: '#eab98c',
      F: '#b98058',
      e: '#1e1a18',
      c: '#f0e4ba',
      C: '#bfa678',
      b: '#8a5c36',
      B: '#543622',
      r: '#ea5140',
      R: '#9c2c38',
      h: '#5a3322',
    },
    shade: {
      l: '#7166b8',
      p: '#463d78',
      P: '#2a234e',
      k: '#151026',
      e: '#ffe45a',
      s: '#ee4ca4',
      S: '#9e2874',
      g: '#a5abcc',
    },
    tinker: {
      y: '#f2c044',
      Y: '#ad7822',
      w: '#f8f0de',
      W: '#c6b292',
      f: '#df9f6e',
      F: '#a96b48',
      k: '#74e6f0',
      K: '#2c7f9e',
      b: '#7a5136',
      B: '#4a2f26',
      r: '#d0523e',
      R: '#8c3036',
      m: '#a4adba',
      M: '#5e6778',
      n: '#fff',
    },
    chorister: {
      w: '#f8f6ff',
      W: '#bfc0e6',
      v: '#8088c8',
      c: '#62dfe4',
      C: '#2c9ab4',
      h: '#ff9fc4',
      H: '#cb5f96',
      f: '#b0713f',
      F: '#7e4a2a',
      g: '#ffd860',
      G: '#bf8a32',
      e: '#241420',
    },
  };
  const COL = {
    warden: '#8fb4d8',
    cinderwitch: '#ff8a3c',
    falconer: '#8ccf5a',
    shade: '#ee4ca4',
    tinker: '#f2c044',
    chorister: '#62dfe4',
  };
  const blit = (px, rows, pal, X, Y, lean = 0) => {
    const H = rows.length;
    for (let j = 0; j < H; j++) {
      const o = Math.round((H - j) * lean);
      for (let i = 0; i < rows[j].length; i++) {
        const c = pal[rows[j][i]];
        if (c) px(X + i + o, Y + j, 1, 1, c);
      }
    }
  };
  const BODY = {
    warden: `
....ssssm.....
...sssmmmd....
..sssmmmmmd...
..smmmmmmmd...
..gkeekkeeG...
..smkkkkkdd...
..smmgggmdd...
.gggsssmdGGG..
ssmdgmmdGdmmd.
smmdsmggmdmdd.
smddsmyGmdmdd.
.kk.smGGdd.kk.
....gGGGGk....
....mmddkk....`,
    cinderwitch: `
......lhH.....
.....llhhH....
.....lhhhH....
....llhhhHH...
....bbbbbBB...
..llhhhhhhhHH.
.lhhhhhhhhhhHH
...offfffffo..
..oofefffefo..
..oofefffefO..
..Oo.ffffFoO..
..O.rrdddr.O..
...ddddddDD...
..fdddrddDDF..
....ddddDD....
...ddddddDDD..
...ddddddDDD..
..rrrrrrrBBBB.`,
    falconer: `
.....llgg.....
....lgggggG...
...lggggggGG..
...lghhhhhgG..
...lgfffffFG..
...ggfefffeG..
...gGffffFFG..
....ccccccC...
..lgcccccCCG..
.lgg.bbbbB.GG.
.lggbggggGBGG.
.lg.bggggGB.G.
....bbbbbBB...
....ggggGG....`,
    shade: `
..l.......P...
..ll.....pP...
..lppppppPP...
..lppppppPP...
..pkkkkkkkP...
..pkeekkeeP...
..pkkkkkkkP...
...sssssSS....
..ssssssSSS...
...lpppPP.....
..glpppPPg....
..k.lppP.k....
....sssS......
....pppP......`,
    tinker: `
.....yyyyY.....
....yyyyyYY....
...yynyyyyYY...
..YYYYYYYYYYY..
..wbkkkbkkkBW..
..wwkKKfkKKWW..
..wfffFFfffFW..
..wwwwwwwwwWW..
...wwwwwwwWW...
..rrwwwwwWRR...
.rrrbwwwWbrRR..
.ff.byyybB.FF..
....bbbbBB.....`,
    chorister: `
....g....g....
....g....g....
....gg..gG....
.....hggh.....
...hhhhhhhh...
..hhhhhhhhHH..
..hhfffffFHH..
..hhfefffeHH..
..hhfefffeHH..
..hh.fffFFHH..
...gcccccCG...
..wwwwccWWWv..
.wwwwwccWWWWv.
.www.wccWv.WW.
.ff.wwccWWv.FF
....wwccWWv...
...wwwccWWWv..
...wwwccWWWv..
..gggggggGGGG.`,
  };
  for (const k in BODY) {
    BODY[k] = BODY[k].trim().length ? BODY[k].replace(/^\n/, '').split('\n') : [];
  }
  // legs: f = run frame 0..3, or -1 standing
  const legs = (px, f, y, a, b, foot, w = 2, gap = 3, h = 3, X = 12) => {
    const L = [
      [-gap, 0],
      [gap - w, 0],
    ];
    let ha = h;
    let hb = h;
    if (f === 0) {
      L[0] = [-gap - 2, -1];
      L[1] = [gap - w + 2, 0];
      ha = h;
    } else if (f === 1) {
      L[0] = [-gap + 1, 0];
      hb = h - 1;
      L[1] = [gap - w - 1, 0];
    } else if (f === 2) {
      L[0] = [-gap + 3, 0];
      L[1] = [gap - w - 3 - 0, -1];
    } else if (f === 3) {
      ha = h - 1;
      L[0] = [-gap + 1, 0];
      L[1] = [gap - w - 1, 0];
    }
    px(X + L[1][0], y + L[1][1], w, hb, b);
    px(X + L[1][0], y + L[1][1] + hb - 1, w + 1, 1, foot);
    px(X + L[0][0], y + L[0][1], w, ha, a);
    px(X + L[0][0], y + L[0][1] + ha - 1, w + 1, 1, foot);
  };
  // secondary motion drawn behind / before the body. s:'idle'|'run'|'dash', f frame, y body top
  const EXTRA = {
    warden: {
      leg: ['m', 'd', 'k', 3, 4],
      back(px, P, s, f, y) {
        const w = s === 'run' ? [0, 1, 2, 1][f] : s === 'dash' ? 4 : f;
        px(5 - w, y + 8, 4 + w, 5, P.C);
        px(6 - w, y + 9, 3, 6 - (s === 'dash' ? 3 : 0), P.c);
        px(5 - w, y + 13, 3, 2, P.C);
      },
      front(px, P, s, f, y) {
        const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? 2 : f;
        px(9 - w, y - 2, 5, 2, P.c);
        px(7 - w, y - 1, 3, 3, P.c);
        px(6 - w, y + 1, 2, 3, P.C);
        px(12 - w, y - 2, 2, 1, '#f0787a');
      },
    },
    cinderwitch: {
      leg: ['k', 'k', 'k', 2, 3, 2],
      front(px, P, s, f, y) {
        const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? -1 : f;
        if (s === 'dash') {
          px(3 - f, y, 2, 1, '#ff9a3c');
          px(1 - f * 0, y + 2, 1, 1, P.B);
        }
        px(9 - w, y - 1, 3, 2, P.h);
        px(7 - w, y, 3, 2, P.H);
        px(6 - w, y - 1 + (f & 1), 2, 2, P.b);
        px(6 - w, y - 1 + (f & 1), 1, 1, '#fff2b0');
      },
    },
    falconer: {
      leg: ['b', 'B', 'B', 2, 3],
      back(px, P, s, f, y) {
        const w = s === 'run' ? [1, 2, 3, 2][f] : s === 'dash' ? 4 : f;
        for (let i = 0; i < 4; i++) {
          px(4 - w + i * 2, y + 9 + (i % 2), 3, 5 - (i ? 0 : 1), i % 2 ? P.G : P.g);
          px(5 - w + i * 2, y + 14 + (i % 2) - (i ? 0 : 1), 1, 1, P.c);
        }
      },
      front(px, P, s, f, y) {
        const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? 2 : f;
        px(7, y + 1, 2, 2, P.r);
        px(5 - w, y - 1, 3, 3, P.r);
        px(3 - w, y - 3, 3, 3, P.r);
        px(2 - w, y - 4, 2, 2, P.R);
        px(4 - w, y - 2, 1, 1, '#ffb090');
      },
    },
    shade: {
      leg: ['p', 'P', 'k', 2, 3],
      back(px, P, s, f, y) {
        const A =
          s === 'run'
            ? [
                [0, 1, 0, -1],
                [1, 0, -1, 0],
                [0, -1, 0, 1],
                [-1, 0, 1, 0],
              ][f]
            : s === 'dash'
              ? [0, 0, 1, 0]
              : f
                ? [0, 1, 1, 2]
                : [0, 0, 1, 1];
        const ln = s === 'idle' ? 1 : 2;
        const dr = s === 'idle' ? 2 : 0;
        for (let i = 0; i < 4; i++) {
          px(8 - ln * (i + 1) - (s === 'idle' ? 1 : 0), y + 8 + i * dr + A[i], ln + 1, 2, i > 2 ? P.S : P.s);
          px(8 - ln * (i + 1) - 1, y + 10 + i * dr + A[(i + 1) & 3], ln + 1, 1, P.S);
        }
      },
    },
    tinker: {
      leg: ['b', 'B', 'B', 3, 4, 3],
      back(px, P, s, f, y) {
        const w = s === 'run' && f & 1 ? 1 : 0;
        px(3, y + 5 + w, 6, 8, P.M);
        px(3, y + 5 + w, 5, 7, P.m);
        px(3, y + 7 + w, 6, 1, P.Y);
        px(3, y + 10 + w, 6, 1, P.Y);
        px(3, y + 1 + w, 2, 4, P.M);
        px(2, y + w, 4, 1, P.m);
        px(4, y + 8 + w, 2, 2, f & 1 ? '#ff8a4a' : '#ffd84a');
      },
      front(px, P, s, f, y) {
        px(11, y - 1, 2, 1, P.n);
      },
    },
    chorister: {
      leg: ['G', 'G', 'G', 2, 3, 1],
      back(px, P, s, f, y) {
        const w = s === 'run' ? [1, 2, 2, 1][f] : s === 'dash' ? 5 : f;
        px(5 - w, y + 11, 4 + w, 2, P.c);
        px(3 - w, y + 12, 4 + (w > 3 ? 3 : 0), 3, P.C);
        px(2 - w, y + 14, 2, 2, P.c);
      },
    },
  };
  const build = id => {
    const P = PAL[id];
    const B = BODY[id];
    const X = EXTRA[id];
    const [la, lb, lf, lw, lg, lh = 3] = X.leg;
    const W = Math.max(...B.map(r => r.length));
    const x0 = 12 - (W >> 1);
    const base = 23 - lh - B.length;
    const fr = (nm, n, fn) => G.paint('h_' + id + '_' + nm, 26, 24, n, fn, { ox: 13, oy: 23 });
    const one = (px, s, f, dy, lean, lf2) => {
      if (X.back) X.back(px, P, s, f, base + dy);
      legs(px, lf2, 23 - lh, P[la], P[lb], P[lf], lw, lg, lh);
      blit(px, B, P, x0, base + dy, lean);
      if (X.front) X.front(px, P, s, f, base + dy);
    };
    fr('idle', 2, (px, f) => one(px, 'idle', f, f, 0, -1));
    fr('run', 4, (px, f) => one(px, 'run', f, f & 1 ? -1 : 0, 0.06, f));
    fr('dash', 2, (px, f) => one(px, 'dash', f, 1, 0.22, 0));
  };
  for (const id in BODY) build(id);
  // falconer rolls: a tucked feathery ball
  G.paint(
    'h_falconer_roll',
    16,
    16,
    4,
    (px, f, c) => {
      const P = PAL.falconer;
      c.translate(8, 8);
      c.rotate((f * Math.PI) / 2);
      c.translate(-8, -8);
      px.disc(8, 8, 6.4, P.G);
      px.disc(7, 7, 5.2, P.g);
      px(3, 4, 4, 2, P.l);
      px(8, 5, 4, 4, P.f);
      px(10, 6, 1, 2, P.e);
      px(5, 10, 7, 2, P.c);
      px(3, 8, 2, 4, P.b);
      px(11, 11, 2, 2, P.B);
      px(1, 2, 3, 3, P.r);
    },
    { oy: 13 },
  );
  G.paint(
    'h_mech',
    30,
    28,
    4,
    (px, f) => {
      const P = PAL.tinker;
      const b = f & 1 ? 0 : 1;
      const l = [2, 0, -2, 0][f];
      for (const [x, d, c, e] of [
        [17, l, P.M, '#3c4454'],
        [8, -l, P.m, P.M],
      ]) {
        px(x + d, 20, 5, 6, c);
        px(x + d - 1, 25, 8, 3, e);
        px(x + d, 22, 5, 1, P.Y);
      }
      px(4, 9 + b, 21, 12, P.Y);
      px(4, 8 + b, 20, 11, P.y);
      px(6, 7 + b, 17, 1, '#ffe08a');
      px(4, 18 + b, 21, 2, '#7a4f1c');
      px(8, 9 + b, 13, 8, '#23405a');
      px(9, 9 + b, 11, 7, P.K);
      px(10, 9 + b, 4, 1, P.k);
      px(11, 11 + b, 7, 5, P.f);
      px(11, 10 + b, 7, 2, P.w);
      px(12, 12 + b, 2, 2, P.k);
      px(15, 12 + b, 2, 2, P.k);
      px(11, 14 + b, 7, 2, P.w);
      px(9, 3 + b, 11, 4, P.y);
      px(8, 6 + b, 13, 1, P.Y);
      px(11, 4 + b, 2, 1, '#fff');
      px(1, 10 + b, 5, 7, P.m);
      px(1, 15 + b, 5, 2, P.M);
      px(23, 10 + b, 5, 7, P.M);
      for (const x of [5, 22]) px(x, 19 + b, 1, 1, '#ffe08a');
      px(2, 4 + b, 2, 6, P.M);
      px(1, 3 + b, 4, 1, f & 1 ? '#ff8a4a' : '#889');
    },
    { ox: 16, oy: 28 },
  );
  // ═════════ weapons (drawn pointing right; origin = grip) ═════════
  const wp = (n, w, h, k, fn, ox, oy) => G.paint('h_w_' + n, w, h, k, fn, { ox: ox + 1, oy: oy + 1 });
  wp(
    'maul',
    23,
    11,
    1,
    px => {
      px(0, 5, 17, 2, '#8a5c36');
      px(0, 6, 17, 1, '#543622');
      px(1, 5, 2, 2, '#f0c255');
      px(15, 0, 7, 11, '#55678a');
      px(15, 0, 6, 10, '#8599b0');
      px(16, 0, 2, 9, '#c6d4e0');
      px(14, 4, 9, 3, '#f0c255');
      px(14, 6, 9, 1, '#a8762a');
      px(21, 1, 1, 9, '#2c3654');
    },
    4,
    5,
  );
  G.paint(
    'h_w_door',
    12,
    18,
    1,
    px => {
      px(2, 0, 8, 1, '#a87444');
      px(1, 1, 10, 17, '#6e4528');
      px(0, 3, 12, 15, '#6e4528');
      px(1, 3, 10, 14, '#a87444');
      px(2, 1, 8, 2, '#a87444');
      px(2, 3, 1, 14, '#c99158');
      for (const x of [4, 8]) px(x, 2, 1, 15, '#7e5232');
      px(0, 5, 12, 2, '#8599b0');
      px(0, 13, 12, 2, '#8599b0');
      px(0, 6, 12, 1, '#55678a');
      px(0, 14, 12, 1, '#55678a');
      px(8, 9, 2, 2, '#ffd860');
      px(4, 8, 3, 1, '#2c1a14');
      px(3, 0, 6, 1, '#c99158');
    },
    {},
  );
  wp(
    'match',
    23,
    9,
    3,
    (px, f) => {
      px(0, 4, 17, 1, '#e8c890');
      px(0, 5, 17, 1, '#a87e4c');
      px(16, 3, 4, 4, '#3a2020');
      px(16, 3, 3, 2, '#c23f36');
      const h = [
        [18, 1, 3],
        [19, 0, 3],
        [18, 0, 4],
      ][f];
      px(17, 1, 5, 6, '#c8602c');
      px(h[0], h[1], h[2], 6, '#ff9a3c');
      px(18, 3, 3, 3, '#ffe08a');
      px(19, 4, 1, 1, '#fff');
    },
    5,
    4,
  );
  wp(
    'bow',
    16,
    21,
    3,
    (px, f) => {
      const b = f;
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const x = 9 - u * u * (6 + b);
        px(x, 10 - i, 2, 1, i > 8 ? '#f0c255' : '#c08048');
        px(x, 10 + i, 2, 1, i > 8 ? '#f0c255' : '#8a5c36');
      }
      px(9, 8, 3, 5, '#543622');
      px(9, 8, 3, 1, '#f0e4ba');
      const sx = [4, 2, 0][f];
      const tx = 9 - 6 - b + 1;
      px.line(tx, 0, sx, 10, '#f0e4ba');
      px.line(sx, 10, tx, 20, '#f0e4ba');
      if (f) {
        px(sx, 10, 14 - sx, 1, '#f8f0de');
        px(sx, 9, 2, 3, '#ea5140');
        px(13, 9, 2, 3, '#dfe8f0');
      }
    },
    3,
    10,
  );
  wp(
    'dagger',
    11,
    5,
    1,
    px => {
      px(0, 2, 3, 1, '#9e2874');
      px(3, 0, 1, 5, '#f0c255');
      px(4, 1, 5, 2, '#dfe4ff');
      px(4, 3, 5, 1, '#7a80a8');
      px(9, 2, 2, 1, '#fff');
    },
    1,
    2,
  );
  wp(
    'nailgun',
    17,
    10,
    2,
    (px, f) => {
      px(3, 5, 3, 5, '#7a5136');
      px(3, 9, 3, 1, '#4a2f26');
      px(1, 1, 11, 5, f ? '#a8402c' : '#ad7822');
      px(1, 1, 10, 3, f ? '#ff8a4a' : '#f2c044');
      px(2, 1, 5, 1, '#ffe9a0');
      px(11, 2, 5, 3, '#5e6778');
      px(11, 2, 5, 1, '#a4adba');
      px(8, 5, 3, 4, '#5e6778');
      px(4, 3, 2, 1, '#2c7f9e');
    },
    4,
    5,
  );
  wp(
    'fork',
    21,
    9,
    1,
    px => {
      px(0, 4, 11, 1, '#ffd860');
      px(0, 5, 11, 1, '#bf8a32');
      px(3, 3, 2, 3, '#62dfe4');
      px(10, 1, 2, 7, '#bf8a32');
      px(10, 1, 2, 5, '#ffd860');
      px(12, 1, 9, 2, '#ffd860');
      px(12, 2, 9, 1, '#bf8a32');
      px(12, 6, 9, 2, '#ffd860');
      px(12, 7, 9, 1, '#bf8a32');
      px(19, 1, 2, 1, '#fff');
      px(19, 6, 2, 1, '#fff');
    },
    5,
    4,
  );
  // ═════════ bullets, pets, gadgets ═════════
  const bk = (id, w, h, n, fn, o) => {
    G.paint('h_b_' + id, w, h, n, fn, { outline: false, ...(o.so || {}) });
    delete o.so;
    G.bulletKinds['h_' + id] = { sprite: 'h_b_' + id, ...o };
  };
  bk(
    'bolt',
    11,
    7,
    3,
    (px, f) => {
      px(0, 3, 4, 1, '#66357a');
      px(1 + (f % 2), 2, 5, 3, '#8c3a44');
      px(4, 1, 5, 5, '#b4522c');
      px(5, 2, 4, 3, '#e08a44');
      px(6, 3, 3, 1, '#f6cf90');
      px(2, f === 1 ? 1 : 5, 2, 1, '#8c3a44');
    },
    { r: 3.5, orient: true, trail: '#8c3a44', fps: 14 },
  );
  bk(
    'arrow',
    13,
    5,
    1,
    px => {
      px(1, 2, 9, 1, '#c9b083');
      px(0, 1, 3, 1, '#569447');
      px(0, 3, 3, 1, '#326039');
      px(9, 1, 2, 3, '#a5b6c4');
      px(11, 2, 2, 1, '#dfe8f0');
    },
    { r: 3, orient: true },
  );
  bk(
    'arrow2',
    17,
    7,
    2,
    (px, f) => {
      px(0, 3, 5, 1, '#4f9a7a');
      px(3, 3, 10, 1, '#d8f0b0');
      px(2 - f, 2, 4, 1, '#93c95f');
      px(2 - f, 4, 4, 1, '#569447');
      px(11, 1, 3, 5, '#6ac08a');
      px(12, 2, 3, 3, '#e6ffd0');
      px(15, 3, 2, 1, '#fff');
    },
    { r: 4, orient: true, trail: '#6ac08a' },
  );
  bk(
    'dagger',
    10,
    5,
    1,
    px => {
      px(0, 2, 3, 1, '#9e2874');
      px(3, 1, 1, 3, '#ee4ca4');
      px(4, 1, 4, 3, '#7f86b8');
      px(4, 2, 6, 1, '#dfe4ff');
    },
    { r: 3, orient: true },
  );
  bk(
    'nail',
    8,
    3,
    1,
    px => {
      px(0, 0, 1, 3, '#8a93a4');
      px(1, 1, 5, 1, '#c2cad6');
      px(6, 1, 2, 1, '#eef2f6');
    },
    { r: 2.5, orient: true },
  );
  bk(
    'nailhot',
    9,
    3,
    1,
    px => {
      px(0, 1, 3, 1, '#8c3a34');
      px(2, 0, 1, 3, '#b45034');
      px(3, 1, 4, 1, '#e08a54');
      px(7, 1, 2, 1, '#f6d8a0');
    },
    { r: 2.5, orient: true, trail: '#8c3a34' },
  );
  bk(
    'rocket',
    12,
    7,
    2,
    (px, f) => {
      px(0, 2 + f, 3, 2, '#c8602c');
      px(2, 1, 2, 5, '#5e6778');
      px(4, 2, 5, 3, '#a4adba');
      px(4, 4, 5, 1, '#5e6778');
      px(9, 2, 2, 3, '#d0523e');
      px(11, 3, 1, 1, '#ff9a8a');
    },
    { r: 4, orient: true, trail: '#889' },
  );
  const NOTE = (px, c, d, two) => {
    if (two) {
      px(2, 1, 7, 2, c);
      px(2, 1, 1, 7, c);
      px(8, 1, 1, 6, c);
      px(0, 6, 3, 3, d);
      px(1, 6, 2, 2, c);
      px(6, 5, 3, 3, d);
      px(7, 5, 2, 2, c);
    } else {
      px(5, 0, 1, 7, c);
      px(6, 1, 2, 2, c);
      px(7, 3, 1, 1, d);
      px(2, 6, 4, 3, d);
      px(3, 6, 3, 2, c);
    }
  };
  bk(
    'note',
    10,
    10,
    2,
    (px, f) => {
      NOTE(px, '#62dfe4', '#2c7f9e', f);
    },
    { r: 4, trail: '#2c7f9e', fps: 3 },
  );
  bk(
    'chord',
    14,
    14,
    2,
    (px, f) => {
      px.disc(7, 7, 6.4, '#3a4a90');
      px.disc(7, 7, 5.2 + f * 0.3, '#6a78c8');
      px(4, 3, 7, 2, '#f8f6ff');
      px(4, 3, 1, 6, '#f8f6ff');
      px(10, 3, 1, 5, '#f8f6ff');
      px(2, 8, 3, 3, '#f8f6ff');
      px(8, 7, 3, 3, '#f8f6ff');
    },
    { r: 6, trail: '#8088c8', fps: 6 },
  );
  bk(
    'wave',
    9,
    21,
    2,
    (px, f) => {
      for (let i = -10; i <= 10; i++) {
        const u = 1 - (i * i) / 100;
        const x = 7 * Math.sqrt(Math.max(0, u));
        const t = 1 + u * 3;
        px(x - t + 1, 10 + i, t, 1, '#5f7fa8');
        px(x, 10 + i, 1, 1, f ? '#dff0ff' : '#a8cbe8');
      }
    },
    { r: 8, orient: true },
  );
  G.paint(
    'h_falcon',
    18,
    13,
    4,
    (px, f) => {
      const w = [0, 2, 5, 2][f];
      const wy = [0, 2, 6, 3][f];
      px(4, 6, 9, 3, '#8a5c36');
      px(5, 7, 8, 2, '#f0e4ba');
      px(0, 6, 5, 2, '#543622');
      px(1, 7, 4, 1, '#8a5c36');
      px(12, 4, 4, 4, '#a87444');
      px(13, 6, 3, 2, '#f0e4ba');
      px(14, 5, 1, 1, '#1e1a18');
      px(16, 6, 2, 1, '#f2c044');
      px(16, 7, 1, 1, '#ad7822');
      for (let i = 0; i < 5; i++) {
        const y = f === 2 ? 7 + i : 6 - (5 - i) * (f ? 0.5 : 1.1) + (f ? 1 : 0);
        px(
          5 + (i > 2 ? i - 2 : 0),
          f === 2 ? 7 + i : 1 + i + (f ? 2 : 0),
          6 - (i >> 1),
          1,
          i & 1 ? '#a87444' : '#6e4528',
        );
      }
    },
    {},
  );
  G.paint(
    'h_turret',
    13,
    13,
    2,
    (px, f) => {
      px(1, 10, 3, 3, '#5e6778');
      px(9, 10, 3, 3, '#5e6778');
      px(5, 9, 3, 4, '#3c4454');
      px(2, 8, 9, 2, '#a4adba');
      px(3, 3, 7, 6, '#ad7822');
      px(3, 3, 6, 5, '#f2c044');
      px(4, 3, 3, 1, '#ffe9a0');
      px(6, 0, 1, 3, '#5e6778');
      px(5, 0, 3, 1, f ? '#7dff9a' : '#2c7f5e');
    },
    { oy: 12 },
  );
  wp(
    'barrel',
    9,
    5,
    1,
    px => {
      px(0, 1, 8, 3, '#5e6778');
      px(0, 1, 8, 1, '#a4adba');
      px(7, 0, 2, 5, '#3c4454');
    },
    1,
    2,
  );
  G.paint(
    'h_mine',
    13,
    9,
    2,
    (px, f) => {
      px.ell(6, 6, 6, 3, '#3c4454');
      px.ell(6, 5, 5, 3, '#5e6778');
      px(3, 3, 5, 1, '#a4adba');
      px(5, 1, 3, 3, f ? '#74e6f0' : '#2c7f9e');
      px(6, 0, 1, 2, f ? '#fff' : '#74e6f0');
    },
    {},
  );
  G.paint(
    'h_caltrop',
    7,
    6,
    1,
    px => {
      px(3, 0, 1, 5, '#cfd8e2');
      px(1, 3, 5, 1, '#8a93a4');
      px(0, 5, 2, 1, '#8a93a4');
      px(5, 5, 2, 1, '#5e6778');
      px(2, 4, 3, 1, '#a4adba');
    },
    {},
  );
  G.paint(
    'h_meteor',
    18,
    18,
    2,
    (px, f) => {
      px.line(17, 0, 9, 9, '#c8602c', 6 - f);
      px.line(16, 2, 9, 9, '#ff9a3c', 4);
      px.disc(7, 11, 6, '#40204f');
      px.disc(6, 10, 4.5, '#8c3a44');
      px(4, 8, 3, 2, '#ffae45');
      px(7, 12, 3, 2, '#ff9a3c');
      px(3, 12, 2, 1, '#ffe08a');
    },
    { ox: 7, oy: 12 },
  );

  // ═════════ shared helpers ═════════
  const atk = {}; // playerId -> {t: G.time of last attack, n: count, heavy}
  const mark = (pid, h) => {
    const a = atk[pid] || (atk[pid] = { t: -9, n: 0 });
    if (G.time - a.t > 0.02) a.n++;
    a.t = G.time;
    a.h = h || 0;
  };
  const VIS = {}; // local visuals attached to strikes via spec field `vis` (no extra network messages)
  {
    const os = G.rpc.strike;
    const ob = G.rpc.shot;
    G.rpc.strike = s => {
      os(s);
      if (s.vis && VIS[s.vis]) {
        if (s.team === 'p' && /slash/.test(s.vis)) mark(s.pid, s.big);
        VIS[s.vis](s);
      }
    };
    G.rpc.shot = (t, b) => {
      G.songQuiet = t === 'p';
      ob(t, b);
      G.songQuiet = false;
      if (t === 'p') mark(b.pid);
    };
  }
  /** run fn after sec on the owner's machine (dropped on floor change) */
  G.later = (p, sec, fn) => {
    (p.data.q = p.data.q || []).push({ t: G.time + sec, fn });
  };
  G.on('floor', () => {
    for (const p of G.players) {
      p.data.q = [];
      p.data.chain = null;
      p.data.charge = 0;
      p.data.dome = null;
      if (p.stealth && p.local) p.stealth = false;
    }
  });
  const rate = p => {
    const r = p.stats.rate * G.hook(p, 'rateMod', 1);
    return r > 1.6 ? 1.6 + (r - 1.6) * 0.5 : r;
  }; // attack speed: diminishing returns past +60%
  /** extra projectiles thin the volley: each adds 55% of a shot's damage, not 100% */
  const thin = (n, x) => (x > 0 ? (n + 0.55 * x) / (n + x) : 1);
  const reach = p => 1 + (p.stats.range - 1) * 0.5 + (p.stats.size - 1) * 0.5;
  const fired = (p, info = {}) => {
    G.hook(p, 'onFire', info);
  };
  /** best aimed-at enemy: {x,y,e}. Without one: a point `def` px along the aim that is not inside a wall */
  G.aimPoint = (p, max = 140, def = 80, arc = 0.5) => {
    if (p.aimPt) return p.aimPt; // the player confirmed a target
    let b = null;
    let bs = 1e9;
    for (const e of G.enemyList) {
      if (e.dead || e.flags & 32 || e.spawnT > 0) continue;
      const d = G.dist(p.x, p.y, e.x, e.y);
      if (d > max + e.r) continue;
      const q = abs(G.angDiff(p.aim, G.ang(p.x, p.y, e.x, e.y)));
      if (q > arc + e.r / Math.max(d, 10)) continue;
      const s = d * (1 + q * 2);
      if (s < bs && G.los(p.x, p.y, e.x, e.y)) {
        bs = s;
        b = e;
      }
    }
    if (b) return { x: b.x, y: b.y, e: b };
    let d = 8;
    for (; d < def; d += 6) {
      if (!G.shootable(G.tileAt(p.x + cos(p.aim) * (d + 6), p.y + sin(p.aim) * (d + 6)))) break;
    }
    return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d, e: null };
  };
  /** hook-free area damage + ring visual. o:{style colour, status, kb, ult} */
  G.nova = (p, x, y, r, dmg, o = {}) => {
    G.castFx(o.fx || 'blast', x, y, { r, color: o.color });
    if (o.sfx) G.castSfx(o.sfx, x, y);
    for (const e of G.enemiesIn(x, y, r)) {
      if (e !== o.skip) {
        G.damageEnemy(e, dmg, {
          p,
          noHook: true,
          kb: o.kb || 0,
          ang: G.ang(x, y, e.x, e.y),
          status: o.status,
          ult: o.ult,
        });
      }
    }
  };
  /** primary volley of n (+extraShots) bullets */
  const volley = (p, b, o = {}, cb = o.cb) => {
    const xs = Math.min(6, Math.round(p.stats.extraShots || 0));
    const n = (o.n || 1) + xs;
    const tm = thin(o.n || 1, xs);
    const sp = o.spread || 0.15;
    const a0 = p.aim + (o.off || 0);
    const ox = o.x == null ? p.x : o.x;
    const oy = o.y == null ? p.y - 5 : o.y;
    const m = o.m == null ? 9 : o.m;
    let first = null;
    for (let i = 0; i < n; i++) {
      const a = a0 + (n > 1 ? (i - (n - 1) / 2) * sp : 0);
      const q = G.fire(
        {
          ...b,
          p,
          x: ox + cos(a0) * m,
          y: oy + sin(a0) * m,
          a,
          dmg: b.dmg * (o.mul || 1) * tm,
          home: (b.home || 0) + (p.stats.home || 0),
          sfx: i ? undefined : b.sfx,
        },
        cb,
      );
      if (q && o.mul && o.mul !== 1) q.echo = true;
      first = first || q;
    }
    return first;
  };
  /** repeat the hero's basic attack without costing anything. o:{mul,x,y} (used by echo-style relics) */
  G.heroVolley = (p, o = {}) => {
    const d = G.classes[p.cls];
    const K = d && G.kit(p, 'fire');
    if (!d || p.downed || p.dead) return;
    if (K.volley) {
      K.volley(p, { mul: 1, ...o });
    } else if (d.volley) d.volley(p, { mul: 1, ...o });
  };
  const R_ = (p, id) => G.rank(p, id);
  const has = (p, r) => p.relics.includes(r);
  const mine = (p, t) => G.minions.filter(m => m.type === t && m.pid === p.id);
  /** the last safe spot on the way to (x,y): somewhere you can actually stand */
  const landing = (p, x, y) => {
    const d = G.dist(p.x, p.y, x, y);
    const a = G.ang(p.x, p.y, x, y);
    for (let q = d; q > 0; q -= 4) {
      const X = p.x + cos(a) * q;
      const Y = p.y + sin(a) * q;
      if (!G.blocked(X, Y, 4, false)) return { x: X, y: Y };
    }
    return { x: p.x, y: p.y };
  };
  /** hop through the air to a point, untouchable, then run fn */
  const leap = (p, x, y, t, fn) => {
    const q = landing(p, x, y);
    p.iframes = Math.max(p.iframes, t + 0.2);
    p.slide = { x: q.x, y: q.y, t };
    G.later(p, t, fn);
    return q;
  };
  /** where a movement ability goes: the confirmed point, else the mouse (quick cast), else ahead (d>0) or away (d<0) */
  const dest = (p, R, d) => {
    if (p.aimPt) return p.aimPt;
    const I = p.input;
    if (I.tx != null && !G.bot) {
      const q = Math.min(R, G.dist(p.x, p.y, I.tx, I.ty));
      const a = G.ang(p.x, p.y, I.tx, I.ty);
      return { x: p.x + cos(a) * q, y: p.y + sin(a) * q };
    }
    return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d };
  };
  /** how far a blink along the aim really goes */
  const blinkLen = (p, max) => {
    let b = 0;
    for (let d = 4; d <= max; d += 4) {
      const x = p.x + cos(p.aim) * d;
      const y = p.y + sin(p.aim) * d;
      if (!G.shootable(G.tileAt(x, y))) break;
      if (!G.blocked(x, y, 4, false)) b = d;
    }
    return b;
  };
  const self = r => p => ({ shape: 'circle', r: r * reach(p), range: 0 });
  const spot = (r, range, o) => p => ({ shape: 'circle', r: r * reach(p), range, ...o });
  const ps = (p, s) => G.strike({ team: 'p', pid: p.id, style: 'none', ...s });
  /** seconds between this hero's primary attacks before attack speed: relics that count attacks use it to stay fair */
  G.pace = p => G.kit(p, 'fire').pace || { tinker: 0.1, falconer: 0.65, chorister: 0.4 }[p.cls] || 0.36;
  const ultLock = (p, sec) => {
    p.data.ultLock = sec;
  };
  const slotOf = p => p.data;
  const common = (p, dt) => {
    const D = p.data;
    if (D.q && D.q.length) {
      const now = D.q.filter(q => q.t <= G.time);
      if (now.length) {
        D.q = D.q.filter(q => q.t > G.time);
        for (const q of now) {
          try {
            q.fn();
          } catch (e) {
            G.err('later.' + p.cls, e);
          }
        }
      }
    }
    if (D.ultLock > 0) {
      D.ultLock -= dt;
      p.ult = 0;
    }
    // co-op synergy: any hero's shots catch fire when they cross a hero's fire zone
    if (G.frame % 3 === 0) {
      let Z = null;
      for (const s of G.strikes) {
        if (s.team === 'p' && s.style === 'fire' && s.active > 0.5 && s.shape === 'circle' && s.t > s.delay) {
          (Z = Z || []).push(s);
        }
      }
      if (Z) {
        for (const b of G.bullets) {
          if (b.p === p && b.mine && !b.lit && !(b.status && b.status.burn)) {
            for (const s of Z) {
              if (G.dist(b.x, b.y, s.x, s.y) < s.r) {
                b.lit = true;
                b.status = { ...(b.status || {}), burn: 3 };
                b.dmg *= 1.2;
                break;
              }
            }
          }
        }
      }
    }
  };
  const FX = G.fxTypes;
  const fnPart = (life, fn, o = {}) => G.part({ x: 0, y: 0, life, shape: 'fn', fn, ...o });
  const plot = G.dot;
  /** a ring of whole pixels: th thick, squashed by sq, optionally dashed */
  const hoop = (c, x, y, r, col, th = 1, sq = 1, dash, off = 0) => {
    if (r < 1) return;
    c.strokeStyle = col;
    c.lineWidth = th;
    if (dash) {
      c.setLineDash(dash);
      c.lineDashOffset = off;
    }
    c.beginPath();
    c.ellipse(x, y, r, r * sq, 0, 0, TAU);
    c.stroke();
    if (dash) c.setLineDash([]);
    c.lineWidth = 1;
  };
  /** something long drawn straight in a strip, then laid down at an angle: every pixel in it stays a pixel */
  let strip = null;
  const along = (c, x, y, a, len, h, fn) => {
    len = Math.ceil(len);
    h = Math.ceil(h);
    if (len < 1 || h < 1) return;
    if (!strip) strip = G.canvas(8, 8);
    if (strip.width < len || strip.height < h) {
      strip.width = Math.max(strip.width, len);
      strip.height = Math.max(strip.height, h);
    }
    const z = strip.getContext('2d');
    z.clearRect(0, 0, len, h);
    fn(z, G.pen(z), h / 2);
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(Math.round(x), Math.round(y));
    c.rotate(a);
    c.drawImage(strip, 0, 0, len, h, 0, -h / 2, len, h);
    c.restore();
  };
  // ═════════ visuals ═════════
  VIS.slash = s => {
    const { x, y, len, ang, arc, big } = s;
    const dir = s.dir || 1;
    const cols = big ? ['#fff', '#ffe9a0', '#f0a83c'] : ['#fff', '#d6e8f8', '#7f9cc0'];
    fnPart(big ? 0.26 : 0.19, (c, q) => {
      const k = q.t / q.life;
      const head = Math.min(1, k * 2.4);
      const tail = Math.max(0, k * 1.7 - 0.7);
      const N = Math.ceil(arc * len * 1.3);
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        if (u > head || u < tail) continue;
        const a = ang + (u - 0.5) * arc * dir;
        const th = (big ? 13 : 9) * sin(u * Math.PI * 0.92 + 0.1) * (1 - k * 0.5);
        for (let r = 0; r < th; r++) {
          plot(
            c,
            x + cos(a) * (len - r),
            y + sin(a) * (len - r),
            1,
            r < 2 ? cols[0] : r < th * 0.55 ? cols[1] : cols[2],
          );
        }
      }
    });
  };
  VIS.cut = s => {
    const { x, y, len, ang } = s;
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      along(c, x, y, ang, len, 14, (z, p, m) => {
        for (let d = 0; d < len; d++) {
          const w = sin((d / len) * Math.PI) * 5 * (1 - k);
          const g = Math.max(1, Math.round(w));
          p(d, m - g / 2, 1, g, k < 0.35 ? '#fff' : '#ee4ca4');
          if (w > 2) p(d, m - g / 2 - 2, 1, 1, '#9e2874');
        }
      });
    });
    for (let i = 0; i < 6; i++) {
      G.part({
        x: x + (cos(ang) * len * i) / 6,
        y: y + (sin(ang) * len * i) / 6,
        vy: -10,
        life: 0.5,
        col: '#463d78',
        size: 3,
      });
    }
  };
  VIS.flameSlash = s => {
    const { x, y, len, ang, arc } = s;
    for (let i = 0; i < 46; i++) {
      const a = ang + (Math.random() - 0.5) * arc;
      const v = len * (1.6 + Math.random() * 1.6);
      G.part({
        x: x + cos(a) * 8,
        y: y + sin(a) * 8,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 2.2,
        life: 0.3 + Math.random() * 0.3,
        size: 2 + ((Math.random() * 2) | 0),
        col: ['#ffe08a', '#ff9a3c', '#c8602c', '#8c3a44'][i & 3],
      });
    }
  };
  VIS.meteor = s => {
    fnPart(s.delay, (c, q) => {
      const k = 1 - q.t / q.life;
      const h = k * 170;
      G.draw(c, 'h_meteor', q.t * 12, s.x + h * 0.55, s.y - h, null);
      if (Math.random() < 0.6) {
        G.part({
          x: s.x + h * 0.55 + 4,
          y: s.y - h - 4,
          vy: -20,
          life: 0.4,
          col: Math.random() < 0.5 ? '#ff9a3c' : '#8c3a44',
          size: 2,
        });
      }
    });
  };
  G.paint(
    'h_flame',
    9,
    14,
    4,
    (px, f) => {
      const h = [11, 13, 10, 12][f];
      const l = [0, 1, 0, -1][f];
      for (let i = 0; i < h; i++) {
        const u = i / h;
        const w = Math.round(8 * Math.pow(1 - u, 0.7) * (i < 2 ? 0.75 : 1));
        const x = 4.5 - w / 2 + l * u * 3;
        px(x, 13 - i, Math.max(1, w), 1, '#b4482c');
        if (w > 3 && u < 0.7) px(x + 1.5, 13 - i, w - 3, 1, '#ff9a3c');
        if (w > 5 && u < 0.4) px(x + 2.5, 13 - i, w - 5, 1, '#ffe08a');
      }
      px(f & 1 ? 1 : 7, 2 + f, 1, 2, '#ff9a3c');
    },
    { outline: false, oy: 13 },
  );
  VIS.inferno = s => {
    fnPart(s.active, (c, q) => {
      const k = q.t;
      const R = s.r * Math.min(1, k * 4);
      const out = Math.min(1, (q.life - q.t) * 3);
      const L = [];
      for (let j = 0; j < 2; j++) {
        const n = j ? 7 : 15;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + k * (j ? -2.2 : 1.6);
          const r = R * (j ? 0.55 : 0.95) + sin(k * 9 + i * 2) * 3;
          L.push([s.x + cos(a) * r, s.y + sin(a) * r * 0.94, i + j]);
        }
      }
      L.sort((a, b) => a[1] - b[1]);
      for (const [x, y, i] of L) {
        G.draw(c, 'h_flame', k * 12 + i * 1.7, x, y, { sx: 1, sy: (0.75 + (i % 3) * 0.2) * out || 0.01 });
      }
    });
  };
  VIS.dome = s => {
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 6);
      const R = s.r * k;
      c.globalAlpha = 0.1;
      G.pen(c).disc(s.x, s.y, R, '#ffe9a0');
      c.globalAlpha = 1;
      const end = q.life - q.t < 1 && (q.t * 10) & 1;
      if (end) return;
      hoop(c, s.x, s.y, R, '#8fb4d8');
      hoop(c, s.x, s.y, R, '#ffe9a0', 2, 1, [22, 14], -q.t * 60);
      c.globalAlpha = 0.5;
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(s.x, s.y, Math.max(1, R - 7), -2.4, -1.2);
      c.stroke();
      c.lineWidth = 1;
      c.globalAlpha = 1;
    });
  };
  VIS.caltrops = s => {
    const R = G.rng(Math.round(s.x * 7 + s.y));
    const P = [];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const r = s.r * 0.92 * Math.sqrt((i + 0.5) / 13);
      P.push([cos(a) * r + R.range(-2, 2), sin(a) * r + R.range(-2, 2)]);
    }
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5);
      if (q.life - q.t < 0.8 && (q.t * 12) & 1) return;
      for (const [a, b] of P) {
        G.draw(c, 'h_caltrop', 0, s.x + a * k, s.y + b * k - sin(k * Math.PI) * 12, null);
      }
    });
  };
  G.paint(
    'h_smoke',
    104,
    92,
    2,
    (px, f) => {
      const D = [];
      for (let i = 0; i < 26; i++) {
        const q = Math.sqrt((i + 0.5) / 26) * 36;
        const a = i * 2.4 + f * 0.5;
        D.push([52 + cos(a) * q, 48 + sin(a) * q * 0.82, 9 + ((i * 5 + f * 2) % 6)]);
      }
      for (const [x, y, r] of D) px.disc(x, y, r, '#241d46');
      for (const [x, y, r] of D) px.disc(x - 1, y - 2, r - 3, '#3a3168');
      D.forEach(([x, y, r], i) => {
        if (i % 2) px.disc(x - 2, y - 4, r - 7, '#584c92');
      });
      for (let i = 0; i < 5; i++) px(30 + i * 11, 30 + ((i * 17 + f * 5) % 34), 2, 1, '#8f86d0');
    },
    { outline: false },
  );
  VIS.smoke = s => {
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5, (q.life - q.t) * 2.5);
      G.draw(c, 'h_smoke', q.t * 2.5, s.x, s.y + sin(q.t * 2) * 1.5, {
        alpha: 0.62 * k,
        sx: ((0.5 + 0.5 * k) * s.r) / 44,
      });
      if (G.frame % 6 === 0) {
        const a = Math.random() * TAU;
        G.part({
          x: s.x + cos(a) * s.r,
          y: s.y + sin(a) * s.r * 0.85,
          vx: cos(a) * 8,
          vy: -8,
          life: 0.7,
          size: 3,
          col: '#3a3168',
        });
      }
    });
  };
  VIS.rain = s => {
    fnPart(s.active, (c, q) => {
      for (let i = 0; i < 26; i++) {
        const T = 0.34;
        const u = (q.t / T + i * 0.618) % 1;
        const seed = Math.floor(q.t / T + i * 0.618) * 37 + i * 91;
        const a = (seed % 628) / 100;
        const r = s.r * Math.sqrt(((seed * 13) % 100) / 100);
        const X = s.x + cos(a) * r;
        const Y = s.y + sin(a) * r;
        if (u < 0.75) {
          const h = (1 - u / 0.75) * 120;
          const ax = Math.round(X + h * 0.2);
          const ay = Math.round(Y - h);
          c.fillStyle = '#c9b083';
          c.fillRect(ax, ay - 11, 1, 10);
          c.fillStyle = '#ea5140';
          c.fillRect(ax - 1, ay - 12, 3, 3);
          c.fillStyle = '#e8f0f4';
          c.fillRect(ax - 1, ay - 2, 3, 2);
          c.fillRect(ax, ay, 1, 1);
        } else {
          c.fillStyle = '#c9b083';
          c.fillRect(Math.round(X), Math.round(Y - 5), 1, 5);
          c.fillStyle = '#ea5140';
          c.fillRect(Math.round(X) - 1, Math.round(Y - 6), 3, 1);
        }
      }
    });
  };
  VIS.field = s => {
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5);
      const beat = (q.t / 0.4) % 1;
      for (let j = 0; j < 5; j++) {
        const y = s.y - 16 + j * 8;
        const w = Math.sqrt(Math.max(0, s.r * s.r - (y - s.y) * (y - s.y))) * k;
        c.globalAlpha = 0.4;
        c.fillStyle = '#62dfe4';
        for (let x = -w; x < w; x += 3) {
          c.fillRect(Math.round(s.x + x), Math.round(y + sin(x * 0.09 + q.t * 4) * 2), 2, 1);
        }
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 7; i++) {
        const u = (i / 7 + q.t * 0.14) % 1;
        const x = (u - 0.5) * 1.7 * s.r;
        G.draw(
          c,
          'h_b_note',
          i,
          s.x + x,
          s.y - 14 + ((i * 3) % 5) * 7 + sin(x * 0.09 + q.t * 4) * 2 - (beat < 0.25 ? 2 : 0),
          { alpha: Math.min(1, sin(u * Math.PI) * 2) },
        );
      }
    });
  };
  FX.h_bolt = (x, y, o) => {
    const P = [[x, y]];
    const n = Math.max(2, Math.ceil(G.dist(x, y, o.x, o.y) / 9));
    for (let i = 1; i < n; i++) {
      P.push([G.lerp(x, o.x, i / n) + (Math.random() - 0.5) * 9, G.lerp(y, o.y, i / n) + (Math.random() - 0.5) * 9]);
    }
    P.push([o.x, o.y]);
    fnPart(0.16, (c, q) => {
      const pen = G.pen(c);
      for (let i = 1; i < P.length; i++) {
        pen.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], o.color || '#5ab8e8', 3);
      }
      for (let i = 1; i < P.length; i++) pen.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], '#fff', 1);
    });
  };
  FX.h_erupt = (x, y, o) => {
    const r = o.r || 26;
    G.part({ x, y, shape: 'ring', r0: 4, r1: r, life: 0.25, col: '#ff9a3c', size: 3 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      G.part({
        x,
        y,
        vx: cos(a) * r * 4,
        vy: sin(a) * r * 4 - 20,
        drag: 4,
        life: 0.4,
        size: 3,
        col: ['#ffe08a', '#ff9a3c', '#c8602c'][i % 3],
      });
    }
  };
  FX.h_steam = (x, y, o) => {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU;
      G.part({
        x: x + cos(a) * 5,
        y: y + sin(a) * 4,
        vx: cos(a) * 70,
        vy: sin(a) * 50 - 14,
        drag: 3,
        life: 0.6,
        size: 3,
        col: ['#e8eef4', '#b8c4d0', '#8a93a4'][i % 3],
      });
    }
  };
  FX.h_notes = (x, y, o) => {
    for (let i = 0; i < (o.n || 8); i++) {
      const a = (i / (o.n || 8)) * TAU;
      G.part({ x, y, vx: cos(a) * 80, vy: sin(a) * 80, drag: 2, life: 0.8, shape: 'spr', spr: 'h_b_note', f: i });
    }
    G.part({ x, y, shape: 'ring', r0: 6, r1: o.r || 50, life: 0.45, col: o.color || '#62dfe4', size: 2 });
  };
  FX.h_discord = (x, y, o) => {
    fnPart(0.4, (c, q) => {
      const k = q.t / q.life;
      for (let j = 0; j < 3; j++) {
        const R = o.r * Math.min(1, k * 1.5) * (1 - j * 0.22);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU;
          const z = R + (i % 4 < 2 ? 4 : -4);
          plot(c, x + cos(a) * z, y + sin(a) * z, 2, ['#fff', '#ff9fc4', '#cb5f96'][j]);
        }
      }
    });
  };
  FX.h_thud = (x, y) => {
    G.part({ x, y, shape: 'ring', r0: 4, r1: 24, life: 0.22, col: '#c6d4e0', size: 2 });
    G.burst(x, y + 2, 8, ['#aab', '#887'], 60, 0.4);
  };
  FX.h_puff = (x, y, o) => G.burst(x, y - 6, 12, o.cols || ['#463d78', '#7166b8', '#ee4ca4'], 60, 0.45, { size: 3 });
  FX.h_perfect = (x, y) => {
    G.part({ x, y, shape: 'ring', r0: 12, r1: 4, life: 0.16, col: '#e6ffd0', size: 1 });
  };
  // ═════════ drawing heroes ═════════
  const wpn = (c, n, f, x, y, a, o) =>
    G.draw(c, 'h_w_' + n, f, x, y, { rot: a || 0.0001, sy: cos(a) < 0 ? -1 : 1, sx: 1, ...o });
  const heroDraw =
    (id, weapon) =>
    (c, p, x, y, o = {}) => {
      const b = p.buffs || {};
      const face = p.face || 1;
      const age = G.time - ((atk[p.id] || 0).t || -9);
      const at = p.at || 0;
      const aim = p.aim || 0;
      const op = { flip: face < 0, flash: o.flash };
      if (o.alpha != null) op.alpha = o.alpha;
      if (o.rot) {
        G.draw(c, 'h_' + id + '_idle', 0, x, y - 4, { ...op, rot: o.rot });
        return;
      }
      if (o.dash) {
        const da = p.dashAng;
        op.flip = p.local && da != null ? cos(da) < 0 : face < 0;
      }
      const back = sin(aim) < -0.35;
      const w = s => {
        if (weapon) {
          const oa = c.globalAlpha;
          if (o.alpha != null) c.globalAlpha *= o.alpha;
          weapon(c, p, x, y - 6, aim, s, age, o, at);
          c.globalAlpha = oa;
        }
      };
      w(back ? 'behind' : 'under');
      if (b.mech) {
        G.draw(c, 'h_mech', p.moving ? at * 8 : 1, x, y + 2, op);
        if (G.frame % 9 === 0 && !o.alpha) {
          G.part({ x: x - face * 13, y: y - 24, vy: -22, life: 0.5, size: 2, col: '#889' });
        }
      } else if (o.dash) {
        if (id === 'falconer') {
          G.draw(c, 'h_falconer_roll', G.time * 22, x, y, op);
        } else if (id === 'shade') {
          for (let i = 3; i > 0; i--) {
            G.draw(c, 'h_shade_dash', 0, x - (op.flip ? -1 : 1) * i * 5, y, { ...op, alpha: (0.25 / i) * 2 });
          }
          G.draw(c, 'h_shade_dash', G.time * 20, x, y, op);
        } else {
          G.draw(c, 'h_' + id + '_dash', G.time * 14, x, y - (id === 'chorister' ? 2 + sin(G.time * 20) : 0), op);
        }
      } else {
        G.draw(c, 'h_' + id + (p.moving ? '_run' : '_idle'), p.moving ? at * 9 : at * 2, x, y, op);
      }
      if (!back) w('front');
    };
  const W = {
    warden(c, p, x, y, a, s, age, o) {
      const b = p.buffs || {};
      const up = b.bulwark;
      const A = atk[p.id] || { n: 0 };
      const dir = A.n & 1 ? 1 : -1;
      const dur = A.h ? 0.24 : 0.17;
      const k = Math.min(1, age / dur);
      const ease = 1 - (1 - k) * (1 - k);
      const f = o.flash;
      const door = () => {
        if (G.minions.some(m => m.pid === p.id && (m.type === 'h_doorfly' || m.type === 'h_doorstop'))) {
          return;
        }
        const sy = Math.abs(sin(a));
        if (up) {
          G.draw(c, 'h_w_door', 0, x + cos(a) * 12, y + 1 + sin(a) * 9, { sx: 0.6 + 0.5 * sy, sy: 1.1, flash: f });
        } else {
          G.draw(c, 'h_w_door', 0, x - (p.face || 1) * 7, y + 2, { sx: 0.62, sy: 0.8, flash: f });
        }
      };
      if (s === 'under' && !up) {
        door();
        return;
      }
      if (s === 'behind' && up) door();
      if (!(s === 'under')) {
        const sw = age < dur + 0.12 ? (A.h ? 1.7 : 1.15) * dir * (ease * 2 - 1) : (p.face || 1) * -0.55;
        const ra = a + sw;
        wpn(
          c,
          ((p.meta && p.meta.load) || {}).fire === 'bell' ? 'bell' : 'maul',
          0,
          x + cos(ra) * 5,
          y + 1 + sin(ra) * 4,
          ra,
          { flash: f },
        );
      }
      if (s === 'behind' && !up) door();
      if (s === 'front' && up) door();
    },
    cinderwitch(c, p, x, y, a, s, age, o) {
      if (s === 'under') return;
      const k = Math.max(0, 1 - age / 0.16);
      const up = p.casting > 0 ? -1.2 * sg(cos(a)) : 0;
      const ra = a + up - k * 0.5 * sg(cos(a));
      wpn(c, 'match', G.time * 9, x + cos(a) * (6 + k * 3), y + 1 + sin(a) * 4, ra, { flash: o.flash });
      if (G.frame % 10 === 0 && !o.alpha) {
        G.part({ x: x + cos(ra) * 20, y: y + sin(ra) * 18, vy: -18, life: 0.4, col: '#ff9a3c' });
      }
    },
    falconer(c, p, x, y, a, s, age, o) {
      if (s === 'under' || o.dash) return;
      if (((p.meta && p.meta.load) || {}).fire === 'crossbow') {
        const k = Math.max(0, 1 - age / 0.1) * 2;
        wpn(c, 'xbow', 0, x + cos(a) * (6 - k), y + 1 + sin(a) * (5 - k), a, { flash: o.flash });
        return;
      }
      const D = p.data || {};
      const dr = p.local ? (D.draw || 0) / FULL : age < 0.75 ? age / 0.7 : 0;
      const X = x + cos(a) * 6;
      const Y = y + 1 + sin(a) * 5;
      wpn(c, 'bow', dr > 0.55 ? 2 : dr > 0.12 ? 1 : 0, X, Y, a, { flash: o.flash });
      if (p.local && D.draw >= (G.rank(p, 'f_steady') ? 0.34 : PERF)) {
        const q = 12;
        c.fillStyle = '#fff';
        const tx = Math.round(X + cos(a) * q);
        const ty = Math.round(Y + sin(a) * q);
        c.fillRect(tx - 3, ty, 7, 1);
        c.fillRect(tx, ty - 3, 1, 7);
      }
    },
    shade(c, p, x, y, a, s, age, o) {
      if (o.dash) return;
      const k = Math.max(0, 1 - age / 0.16);
      const A = atk[p.id] || { n: 0 };
      const l = A.n & 1;
      const one = (q, z) =>
        wpn(
          c,
          'dagger',
          0,
          x + cos(a) * (5 + z * 6) - sin(a) * q,
          y + 2 + sin(a) * (4 + z * 5) + cos(a) * q * 0.7,
          a + (z ? 0 : q * 0.06),
          { flash: o.flash },
        );
      if (s === 'under') {
        one(-5, l ? k : 0);
      } else {
        one(5, l ? 0 : k);
        if (s === 'behind') one(-5, l ? k : 0);
      }
    },
    tinker(c, p, x, y, a, s, age, o) {
      const m = p.buffs && p.buffs.mech;
      const k = Math.max(0, 1 - age / 0.08) * 2;
      if (m) {
        const q = 9;
        if (s === 'under') {
          wpn(c, 'nailgun', 0, x + sin(a) * q + cos(a) * 9, y - 5 - cos(a) * q * 0.4 + sin(a) * 6, a, {
            flash: o.flash,
          });
        } else {
          wpn(c, 'nailgun', 0, x - sin(a) * q + cos(a) * 9, y - 2 + cos(a) * q * 0.4 + sin(a) * 6, a, {
            flash: o.flash,
          });
        }
        if (s !== 'under' && age < 0.05) {
          c.fillStyle = '#ffe9a0';
          G.dot(c, Math.round(x + cos(a) * 24) - 2, Math.round(y - 3 + sin(a) * 20) - 2, 4);
        }
        return;
      }
      if (s === 'under') return;
      const h = (p.data && p.data.heat) || 0;
      const hot = (p.data && p.data.over > 0) || h > 0.62;
      wpn(c, 'nailgun', hot ? 1 : 0, x + cos(a) * (6 - k), y + 2 + sin(a) * (5 - k), a, { flash: o.flash });
      if (age < 0.05) {
        c.fillStyle = '#ffe9a0';
        G.dot(c, Math.round(x + cos(a) * 20) - 1, Math.round(y + 1 + sin(a) * 19) - 1, 3);
      }
      if (p.local && h > 0.02 && !o.alpha) {
        c.fillStyle = '#0b0910';
        c.fillRect(x - 9, y - 21, 18, 4);
        c.fillStyle = p.data.over > 0 ? (G.frame & 4 ? '#fff' : '#ff5a4a') : h > 0.62 ? '#ff8a4a' : '#74e6f0';
        c.fillRect(x - 8, y - 20, Math.round(16 * h), 2);
        c.fillStyle = '#fff';
        c.fillRect(x + 2, y - 20, 1, 2);
      }
    },
    chorister(c, p, x, y, a, s, age, o) {
      if (s === 'under') return;
      const k = Math.max(0, 1 - age / 0.22);
      const z = k > 0 ? sin(G.time * 90) * k * 1.5 : 0;
      wpn(c, 'fork', 0, x + cos(a) * (6 + k * 2) + z, y + 2 + sin(a) * 5, a - 0.25 * sg(cos(a)) * (1 - k), {
        flash: o.flash,
      });
      const D = p.data;
      if (p.local && D && D.harm != null && !o.alpha && !o.dash) {
        for (let i = 0; i < (G.rank(p, 'o_fourth') ? 4 : 3); i++) {
          c.fillStyle = '#0b0910';
          c.fillRect(x - 7 + i * 5, y - 23, 4, 4);
          c.fillStyle = D.harm >= i + 1 ? '#7dff9a' : '#3c4454';
          c.fillRect(x - 6 + i * 5, y - 22, 2, 2);
        }
      }
    },
  };
  // ═════════ player buffs (generic ones usable by every module) ═════════
  Object.assign(G.buffs, {
    chill: { name: 'Chilled', mul: { speed: 0.6 }, color: '#8ae6ff', debuff: true },
    weak: { name: 'Weakened', mul: { dmg: 0.7 }, color: '#a07aa8', debuff: true },
    haste: { name: 'Haste', mul: { speed: 1.22, rate: 1.15 }, color: '#8dff7a' },
    might: { name: 'Might', mul: { dmg: 1.3 }, color: '#ff8a5a' },
    guard: { name: 'Guard', stats: { armor: 0.6 }, color: '#8fb4d8' },
    veil: {
      name: 'Veiled',
      color: '#7166b8',
      tick(p) {
        p.stealth = true;
      },
      end(p) {
        p.stealth = false;
      },
    },
    overtime: { name: 'Overtime', stats: { armor: 0.4 }, mul: { rate: 1.3 }, color: '#ffe9a0' },
    lightsout: {
      name: 'Lights Out',
      mul: { speed: 1.15 },
      color: '#463d78',
      tick(p) {
        p.stealth = true;
      },
      end(p) {
        p.stealth = false;
      },
    },
    encore: {
      name: 'Encore',
      color: '#ffd860',
      mul: { cdr: 0.6, dmg: 1.2 },
      tick(p) {
        if (!p.data.enc) {
          p.data.enc = true;
          for (const k in p.cd) p.cd[k] = 0;
          p.dashCdT = 0;
        }
      },
      end(p) {
        p.data.enc = false;
      },
    },
    harmony: { name: 'Harmony', mul: { rate: 1.2 }, color: '#62dfe4' },
    bulwark: { name: 'Bulwark', mul: { speed: 0.72 }, color: '#8fb4d8' },
    mech: {
      name: 'Overdrive',
      stats: { armor: 0.6, knock: 0.5 },
      mul: { speed: 0.95 },
      color: '#f2c044',
      end(p) {
        G.castFx('h_steam', p.x, p.y - 6);
        p.shield = Math.min(p.shield, 2);
      },
    },
  });
  // ═════════ minions ═════════
  const M = G.minionTypes;
  M.h_falcon = {
    update(m, p, dt) {
      if (!p) return;
      const i = m.data.i || 0;
      if (p.dead) return;
      m.life = 99;
      let tx, ty;
      let sp = 150;
      const T = m.tgt && G.enemy(m.tgt);
      const hb = R_(p, 'f_hungry');
      m.cd = (m.cd || 0) - dt;
      const J = p.data.bis;
      if (J && G.time > J.t) {
        p.data.bis = null;
      } else if (J && !i) {
        const a = G.time * 5;
        const R = J.r ? J.r * 0.8 : 13;
        m.x += ((J.p ? p.x : J.x) + cos(a) * R - m.x) * Math.min(1, 9 * dt);
        m.y += ((J.p ? p.y - 6 : J.y) + sin(a) * R * 0.8 - m.y) * Math.min(1, 9 * dt);
        m.aim = a + 1.57;
        m.tgt = 0;
        return;
      }
      if (T && !T.dead && !(T.flags & 32)) {
        tx = T.x;
        ty = T.y;
        sp = 380;
        if (G.dist(m.x, m.y, tx, ty) < T.r + 8) {
          m.tgt = 0;
          m.cd = 0.5;
          if (m.dive) {
            G.damageEnemy(T, 18 * (hb ? 2 : 1), { p, status: { mark: 5, stun: 0.35 }, kb: 60, ang: m.aim });
            G.castFx('blast', T.x, T.y, { r: 12, color: '#f0e4ba' });
            G.castSfx('slash', T.x, T.y);
          } else {
            G.damageEnemy(T, 8 * (hb ? 2 : 1), { p, noHook: true, kb: 10, ang: m.aim });
            m.cd = 1.1;
          }
          m.dive = false;
        }
      } else {
        m.tgt = 0;
        const a = G.time * 1.7 + i * Math.PI;
        tx = p.x + cos(a) * 24;
        ty = p.y - 4 + sin(a) * 13;
        if (m.cd <= 0) {
          let b = null;
          let bd = 150;
          for (const e of G.enemyList) {
            if ((hb || e.flags & 64) && !e.dead && !(e.spawnT > 0)) {
              const d = G.dist(p.x, p.y, e.x, e.y);
              if (d < bd) {
                bd = d;
                b = e;
              }
            }
          }
          if (b) {
            m.tgt = b.id;
          } else {
            m.cd = 0.2;
          }
        }
      }
      const d = G.dist(m.x, m.y, tx, ty);
      if (d > 300) {
        m.x = p.x;
        m.y = p.y;
        return;
      }
      const v = Math.min(sp, d * 7);
      const a = G.ang(m.x, m.y, tx, ty);
      if (d > 2) {
        m.x += cos(a) * v * dt;
        m.y += sin(a) * v * dt;
        m.aim = a;
      }
    },
    draw(c, m) {
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.fillRect(Math.round(m.x) - 4, Math.round(m.y) + 1, 8, 2);
      G.draw(c, 'h_falcon', m.t * 10, m.x, m.y - 15 + sin(m.t * 3) * 2, { flip: cos(m.aim) < 0 });
    },
  };
  M.h_turret = {
    r: 7,
    update(m, p, dt) {
      if (!p) return;
      const e = G.nearEnemy(m.x, m.y, 135);
      m.cd = (m.cd == null ? 0.5 : m.cd) - dt;
      if (!e) return;
      const a = G.ang(m.x, m.y - 6, e.x, e.y);
      m.aim = G.turn(m.aim, a, 9 * dt);
      if (m.cd > 0 || abs(G.angDiff(m.aim, a)) > 0.3 || !G.los(m.x, m.y, e.x, e.y)) return;
      const od = p.buffs.mech ? 0.5 : 1;
      m.cd = (0.5 * od) / p.stats.rate;
      const q = G.fire({
        p,
        k: 'h_nail',
        x: m.x + cos(m.aim) * 9,
        y: m.y - 6 + sin(m.aim) * 9,
        a: m.aim,
        s: 260,
        dmg: 5,
        life: 0.7,
        status: m.data.shock && (m.n = (m.n || 0) + 1) % 5 === 0 ? { stun: 0.6 } : null,
        sfx: 'click',
      });
      if (q) q.noProc = true;
    },
    draw(c, m) {
      const pop = Math.min(1, m.t * 6);
      const low = m.life < 2 && (m.t * 8) & 1;
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(Math.round(m.x) - 6, Math.round(m.y) + 1, 12, 2);
      if (low) c.globalAlpha = 0.5;
      const y = m.y - (1 - pop) * 18;
      G.draw(c, 'h_turret', m.t * 2, m.x, y, null);
      G.draw(c, 'h_w_barrel', 0, m.x, y - 6, { rot: m.aim || 0.001 });
    },
    end(m, p) {
      G.castFx('smoke', m.x, m.y - 4, { n: 5 });
      if (p && R_(p, 't_bearing')) {
        G.nova(p, m.x, m.y, 36, 14, { color: '#f2c044', sfx: 'explode', kb: 100 });
      }
    },
  };
  const zapFrom = (p, m) => {
    const r = 46;
    const L = G.enemiesIn(m.x, m.y, r);
    G.castFx('blast', m.x, m.y, { r, color: '#5ab8e8' });
    G.castSfx('zap', m.x, m.y);
    L.slice(0, 5).forEach(e => G.castFx('h_bolt', m.x, m.y - 3, { x: Math.round(e.x), y: Math.round(e.y) }));
    for (const e of L) {
      G.damageEnemy(e, m.data.twin ? 10 : 32, { p, kb: 30, ang: G.ang(m.x, m.y, e.x, e.y), status: { stun: 1.4 } });
    }
  };
  M.h_mine = {
    r: 6,
    update(m, p) {
      if (p && m.t > 0.45 && G.enemiesIn(m.x, m.y, 20).length) {
        zapFrom(p, m);
        m.life = 0;
      }
    },
    draw(c, m) {
      const k = Math.min(1, m.t / 0.3);
      if (m.t > 0.45 && G.frame % 30 < 2) {
        G.part({ x: m.x, y: m.y, shape: 'ring', r0: 4, r1: 20, life: 0.4, col: '#2c7f9e' });
      }
      G.draw(c, 'h_mine', m.t * (m.t > 0.45 ? 4 : 0), m.x, m.y - 2 - sin(k * Math.PI) * 14, null);
    },
  };
  // ═════════ classes ═════════
  const C = G.classes;
  const FULL = 0.62;
  const PERF = 0.44;
  const def = (id, d) => {
    const up = d.update;
    C[id] = {
      id,
      color: COL[id],
      portrait: 'h_' + id + '_portrait',
      draw: heroDraw(id, W[id]),
      ...d,
      update(p, dt) {
        common(p, dt);
        if (up) up.call(C[id], p, dt);
      },
    };
    for (const k of ['primary', 'a1', 'a2', 'ult']) C[id][k].icon = 'h_' + id + '_' + k;
  };

  def('warden', {
    name: 'Warden',
    title: 'Keeper of the Last Gate',
    botRange: 22,
    stats: { maxHp: 14, speed: 73, ultGain: 0.5, armor: 0.22 },
    blurb:
      'Guarded a gate for thirty years. When the gate was abandoned, the Warden unscrewed the door and took it along.',
    primary: {
      name: 'Gate Maul',
      desc: 'Sweeping arcs. Every third swing is a heavy blow that throws a shockwave and bats bullets back.',
    },
    passive: {
      name: 'No Entry',
      desc: 'Heavy swings reflect bullets. The door swallows one blow outright each time it is raised.',
    },
    dashDur: 0.17,
    dashMul: 0.9,
    dashDesc: 'Shoulder barge: thuds down, shoving foes away.',
    volley(p, o) {
      const h = o.heavy != null ? o.heavy : p.data.sw === 2;
      const len = (h ? 42 : 36) * reach(p);
      const arc = h ? (R_(p, 'w_wide') ? 6.28 : 3.3) : 2.3;
      const x = o.x == null ? p.x : o.x;
      const y = o.y == null ? p.y - 4 : o.y;
      G.strike({
        team: 'p',
        pid: p.id,
        shape: 'cone',
        x,
        y,
        len,
        arc,
        ang: p.aim,
        dmg: (h ? 24 : 14) * o.mul,
        kb: h ? 170 : 75,
        style: 'none',
        vis: 'slash',
        big: h ? 1 : 0,
        dir: (atk[p.id] || { n: 0 }).n & 1 ? -1 : 1,
        sfx: h ? 'heavySlash' : 'slash',
      });
      if (h) {
        G.reflect(p, x, y, len + 6, p.aim, arc, reflDmg(p));
        volley(
          p,
          { k: 'h_wave', s: 210, life: 0.42, dmg: 9, pierce: 2, kb: 60 },
          { spread: 0.4, m: 16, mul: o.mul, x: o.x, y: o.y },
        );
      }
    },
    fire(p) {
      const n = (p.data.sw = p.buffs.overtime ? 2 : ((p.data.sw == null ? 2 : p.data.sw) + 1) % 3);
      p.cd.fire = (n === 2 ? 0.5 : 0.36) / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    a1: {
      name: 'Bulwark',
      desc: 'Raise the door: bullets from the front are hurled back at their owners.',
      cd: 7,
      use(p) {
        p.data.absorb = 1;
        G.buffPlayer(p, 'bulwark', 1.9 + (p.relics.includes('hinges') ? 0.9 : 0));
        G.castSfx('shield', p.x, p.y);
      },
    },
    a2: {
      name: 'Door to Door',
      desc: 'Charge behind the shield, bowling foes over and stunning them. Ends in a slam.',
      cd: 6,
      aim: { shape: 'line', len: 124, w: 26, range: 0 },
      use(p) {
        p.data.charge = 0.34;
        p.data.chA = p.aim;
        p.data.chHit = new Set();
        p.iframes = Math.max(p.iframes, 0.42);
        G.buffPlayer(p, 'bulwark', 0.4);
        G.castSfx('dash', p.x, p.y);
      },
    },
    ult: {
      name: 'Safe Threshold',
      desc: 'A dome that eats every bullet, guards allies inside and shoves foes out. Lasts 6s.',
      aim: { shape: 'circle', r: 58, range: 0 },
      use(p) {
        G.strike({
          team: 'a',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 58,
          active: 6,
          tick: 0.4,
          buff: ['guard', 0.6],
          style: 'none',
          vis: 'dome',
          sfx: 'shield',
        });
        p.data.dome = { x: p.x, y: p.y, t: 6, c: 0, k: 0 };
        for (const q of G.alive()) {
          if (G.dist(q.x, q.y, p.x, p.y) < 70) G.shieldPlayer(q, 2);
        }
        G.nova(p, p.x, p.y, 58, 30, { kb: 260, color: '#ffe9a0', ult: false });
        G.castSfx('bell', p.x, p.y);
        ultLock(p, 6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (p.buffs.bulwark && G.frame % 2 === 0) {
        const n = G.reflect(p, p.x, p.y - 4, 25, p.aim, 2.5, reflDmg(p));
        if (n) {
          G.castSfx('clink', p.x, p.y);
          if (R_(p, 'w_latch')) p.cd.a1 -= 0.15 * n;
        }
      }
      if (D.charge > 0) {
        D.charge -= dt;
        const a = D.chA;
        const hit = G.move(p, cos(a) * 330 * dt, sin(a) * 330 * dt, 4, false);
        if (G.frame % 3 === 0) G.fx('ghost', p.x, p.y, { p });
        for (const e of G.enemiesIn(p.x + cos(a) * 9, p.y + sin(a) * 9, 13)) {
          if (!D.chHit.has(e.id)) {
            D.chHit.add(e.id);
            G.damageEnemy(e, 22, { p, kb: 280, ang: a, status: { stun: 1 } });
          }
        }
        if ((hit && D.charge < 0.28) || D.charge <= 0) {
          D.charge = 0;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: p.x + cos(a) * 12,
            y: p.y + sin(a) * 12,
            r: 32,
            dmg: 16,
            kb: 160,
            style: 'blast',
            color: '#c6d4e0',
            status: { stun: 0.5 },
            sfx: 'stomp',
          });
          G.shake(3);
        }
      }
      if (D.dome) {
        const d = D.dome;
        d.t -= dt;
        d.c -= dt;
        d.k -= dt;
        if (d.c <= 0 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, d.x, d.y) < 60)) {
          G.clearBullets(d.x, d.y, 60);
          d.c = 0.07;
        }
        if (d.k <= 0) {
          d.k = 0.5;
          for (const e of G.enemiesIn(d.x, d.y, 50)) {
            G.damageEnemy(e, 5, { p, noHook: true, kb: 150, ang: G.ang(d.x, d.y, e.x, e.y), ult: false, silent: true });
          }
        }
        if (d.t <= 0) D.dome = null;
      }
    },
    onHurt(p, d) {
      if (p.buffs.bulwark && p.data.absorb > 0 && !R_(p, 'w_unhinged')) {
        p.data.absorb = 0;
        if (R_(p, 'w_later')) {
          G.nova(p, p.x, p.y, 54, 20, { kb: 220, status: { stun: 1 }, color: '#8fb4d8' });
        }
        p.iframes = 0.5;
        G.float(p.x, p.y - 16, 'KNOCK KNOCK', '#8fb4d8');
        G.castSfx('clink', p.x, p.y);
        return 0;
      }
    },
    onDashEnd(p) {
      G.castFx('h_thud', p.x, p.y);
      G.castSfx('stomp', p.x, p.y);
      for (const e of G.enemiesIn(p.x, p.y, 24)) {
        G.damageEnemy(e, 8, {
          p,
          noHook: true,
          kb: 170,
          ang: G.ang(p.x, p.y, e.x, e.y),
          status: R_(p, 'w_barge') ? { stun: 0.6 } : null,
        });
      }
    },
  });
  const reflDmg = p => (p.relics.includes('hinges') ? 20 : 9);

  const kindle = (p, e, n) => {
    const D = p.data;
    const K = (D.kin = D.kin || {});
    const k = (K[e.id] = K[e.id] || { n: 0, t: 0, cd: 0 });
    if (G.time - k.t > 4) k.n = 0;
    k.t = G.time;
    k.n += n;
    const need = p.relics.includes('blueflame') ? 4 : 6;
    if (k.n >= need && G.time > k.cd) {
      k.n = 0;
      k.cd = G.time + 0.7;
      const big = (need === 4 ? 1.36 : 1) * (R_(p, 'c_overfed') ? 1.35 : 1);
      const q = 28 * big;
      const x = e.x;
      const y = e.y;
      G.later(p, 0.02, () => {
        G.nova(p, x, y, q, 22 * (R_(p, 'c_overfed') ? 1.5 : 1), {
          fx: 'h_erupt',
          sfx: 'fire',
          status: { burn: 3 },
          kb: 40,
        });
        if (R_(p, 'c_screen')) G.clearBullets(x, y, q + 6);
        if (R_(p, 'c_catch')) {
          const o = G.nearEnemy(x, y, q + 10, e);
          if (o) kindle(p, o, 1);
        }
      });
    } else {
      const tok = (k.tok = {});
      fnPart(1.4, (c, q) => {
        if (k.tok !== tok || e.dead) {
          q.t = q.life;
          return;
        }
        for (let i = 0; i < Math.min(need, k.n); i++) {
          const x = Math.round(e.x - need * 1.5 + i * 3);
          const y = Math.round(e.y - e.r - 12);
          c.fillStyle = '#0b0910';
          c.fillRect(x - 1, y - 1, 4, 4);
          c.fillStyle = i >= need - 2 ? '#ffe08a' : '#ff9a3c';
          c.fillRect(x, y, 2, 2);
        }
      });
    }
  };
  def('cinderwitch', {
    name: 'Cinderwitch',
    title: 'Struck Off the Coven Register',
    botRange: 85,
    stats: { maxHp: 8, ultGain: 0.5 },
    blurb:
      'Expelled for burning down the coven kitchen. Twice. Carries the last good match in the kingdom and is not saving it.',
    primary: { name: 'Struck Match', desc: 'Ember bolts that set foes alight and stack Kindling.' },
    passive: {
      name: 'Kindling',
      desc: 'Each burning hit adds Kindling. At 6 the target erupts. Any ally shot that crosses your flames catches fire.',
    },
    dashDur: 0.2,
    dashMul: 1,
    dashDesc: 'Cinder step: leaves burning footprints.',
    volley(p, o) {
      volley(
        p,
        { k: 'h_bolt', s: 215, life: 0.85, dmg: 9.8, status: { burn: 2 }, kb: 25, sfx: 'fire' },
        { ...o, spread: 0.17, m: 14 },
      );
    },
    fire(p) {
      p.cd.fire = 0.36 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    a1: {
      name: 'Backdraft',
      desc: 'A roaring wave of flame. Burns, shoves, and adds 3 Kindling.',
      cd: 5,
      aim: p => ({ shape: 'cone', len: 84 * reach(p), arc: 1.25, range: 0 }),
      use(p) {
        p.data.waveF = G.frame;
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'cone',
          x: p.x,
          y: p.y - 4,
          len: 84 * reach(p),
          arc: 1.25,
          ang: p.aim,
          dmg: 20,
          kb: 170,
          status: { burn: 4 },
          style: 'none',
          vis: 'flameSlash',
          sfx: 'fireball',
        });
      },
    },
    a2: {
      name: 'Falling Star',
      desc: 'Call a meteor onto your target. Lands after a beat and leaves the ground burning.',
      cd: 8,
      aim: spot(34, 170, { snap: true }),
      use(p) {
        const t = G.aimPoint(p, 170, 90);
        const r = 34 * reach(p);
        const e = t.e;
        const x = t.x;
        const y = t.y;
        if (R_(p, 'c_twin')) {
          const a = G.R.range(0, TAU);
          const X = x + cos(a) * r * 0.9;
          const Y = y + sin(a) * r * 0.9;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: X,
            y: Y,
            r: r * 0.7,
            delay: 1.05,
            dmg: 14,
            status: { burn: 3 },
            style: 'blast',
            color: '#ff9a3c',
            vis: 'meteor',
            sfx: 'explode',
          });
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: X,
            y: Y,
            r: r * 0.6,
            delay: 1.1,
            active: 3,
            tick: 0.5,
            dmg: 3,
            status: { burn: 1 },
            style: 'fire',
          });
        }
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x,
          y,
          r,
          delay: 0.75,
          dmg: 48,
          kb: 120,
          status: { burn: 4 },
          style: 'blast',
          color: '#ff9a3c',
          vis: 'meteor',
          sfx: 'explode',
        });
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x,
          y,
          r: r * 0.85,
          delay: 0.8,
          active: 3.2,
          tick: 0.5,
          dmg: 5,
          status: { burn: 1 },
          style: 'fire',
        });
        p.casting = 0.15;
      },
    },
    ult: {
      name: 'Inferno',
      desc: 'Become the middle of a bonfire for 4s. Burns everything near, bullets included.',
      aim: self(66),
      use(p) {
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 66 * reach(p),
          active: 4,
          tick: 0.25,
          dmg: 11,
          status: { burn: 3 },
          style: 'fire',
          follow: 'p' + p.id,
          vis: 'inferno',
          isUlt: 1,
          sfx: 'fireball',
        });
        p.data.inf = 4;
        ultLock(p, 4);
        G.shake(6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (D.inf > 0) {
        D.inf -= dt;
        D.infc = (D.infc || 0) - dt;
        if (D.infc <= 0 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < 38)) {
          G.clearBullets(p.x, p.y, 38);
          D.infc = 0.1;
        }
      }
      if (p.dashT > 0) {
        D.trail = (D.trail || 0) - dt;
        if (D.trail <= 0) {
          D.trail = 0.075;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: R_(p, 'c_hem') ? 15 : 11,
            active: R_(p, 'c_hem') ? 3.6 : 1.8,
            tick: 0.45,
            dmg: 5,
            status: { burn: 1.5 },
            style: 'fire',
          });
        }
      }
    },
    onHit(p, d, e, o) {
      if (o.status && o.status.burn) {
        kindle(
          p,
          e,
          o.strike && G.frame - (p.data.waveF || -9) <= 1
            ? 3
            : o.strike && p.data.kf > G.time
              ? 0.34
              : o.bullet && o.bullet.k === 'h_coal'
                ? 2
                : 1,
        );
      }
    },
    onDash(p) {
      p.data.trail = 0;
    },
  });

  def('falconer', {
    name: 'Falconer',
    title: 'And Biscuit',
    botRange: 130,
    stats: { maxHp: 9, ultGain: 0.5, range: 1.15 },
    blurb: 'Came down to find a lost falcon. Found the falcon. Stayed, because the falcon insisted.',
    primary: {
      name: 'Longbow',
      desc: 'Hold to draw; looses by itself at full draw. Let go on the white glint for a piercing True Shot.',
    },
    passive: {
      name: 'Long View',
      desc: 'Arrows hit up to 40% harder at range. Biscuit worries anything that is Marked.',
    },
    dashDur: 0.22,
    dashMul: 1.05,
    dashDesc: 'Tumble: comes up with an arrow fully drawn.',
    volley(p, o) {
      const perf = o.perf;
      const q = volley(
        p,
        {
          k: perf ? 'h_arrow2' : 'h_arrow',
          s: perf ? 430 : 340,
          life: 0.75,
          dmg: 21 * (o.pow || 1) * (perf ? 1.4 : 1),
          pierce: perf ? 2 : 0,
          kb: perf ? 90 : 50,
          sfx: 'arrow',
        },
        { ...o, spread: 0.11, m: 10 },
        perf && !(o.mul < 1) && R_(p, 'f_split')
          ? {
              hit(e, b) {
                if (b.spl) return;
                b.spl = true;
                for (const s of [-0.5, 0.5]) {
                  const z = G.fire({
                    p,
                    k: 'h_arrow',
                    x: e.x,
                    y: e.y,
                    a: b.a + s,
                    s: 300,
                    life: 0.4,
                    dmg: b.dmg * 0.25,
                  });
                  if (z) {
                    z.noProc = true;
                    z.hit = new Set([e.id]);
                  }
                }
              },
            }
          : undefined,
      );
      return q;
    },
    fire(p) {
      const D = p.data;
      if (!(D.draw > 0)) {
        D.draw = D.quick ? PERF + 0.02 : 0.001;
        D.quick = false;
      }
      p.cd.fire = 0.02;
    },
    loose(p, perf, pow) {
      p.data.draw = 0;
      p.cd.fire = 0.08 / rate(p);
      this.volley(p, { mul: 1, perf, pow });
      if (perf) {
        G.hook(p, 'onTrueShot');
        G.sfx('chime', p.x, p.y);
        G.fx('h_perfect', p.x + cos(p.aim) * 14, p.y - 5 + sin(p.aim) * 14);
      }
      fired(p, { perf });
    },
    a1: {
      name: 'Biscuit, Fetch!',
      desc: 'Biscuit dives on your target: damage, a brief stun, and a 5s Mark (+25% damage from everyone).',
      cd: 5,
      aim: { shape: 'circle', r: 12, range: 230, need: true },
      use(p) {
        const t = G.aimPoint(p, 230, 80, 0.7).e || G.nearEnemy(p.x, p.y, 230);
        if (!t) return false;
        let L = G.minions.filter(m => m.type === 'h_falcon' && m.pid === p.id);
        if (!L.length) return false;
        const seen = new Set();
        let e = t;
        for (const m of L) {
          m.tgt = e.id;
          m.dive = true;
          seen.add(e.id);
          e = G.nearEnemy(p.x, p.y, 230, seen) || t;
        }
        G.castSfx('arrow', p.x, p.y);
      },
    },
    a2: {
      name: 'Caltrops',
      desc: 'Scatter spikes: the first step roots, every step after slows and stings.',
      cd: 9,
      aim: spot(32, 130),
      use(p) {
        const t = G.aimPoint(p, 130, 60);
        const r = 32 * reach(p);
        const b = { team: 'p', pid: p.id, shape: 'circle', x: t.x, y: t.y, r, active: 5 };
        G.strike({
          ...b,
          tick: 0.5,
          dmg: 3.5,
          status: { slow: 1 },
          style: 'slash',
          color: '#c9b083',
          vis: 'caltrops',
          sfx: 'clink',
        });
        G.strike({ ...b, dmg: 5, status: { stun: 1 }, style: 'none' });
      },
    },
    ult: {
      name: 'Arrow Storm',
      desc: 'Every arrow you ever lost comes back down at once. 3.5s, marks everything under it.',
      aim: spot(60, 220, { snap: true }),
      use(p) {
        const t = G.aimPoint(p, 220, 90);
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 60 * reach(p),
          active: 3.5,
          tick: 0.22,
          dmg: 12,
          status: { mark: 2 },
          style: 'slash',
          color: '#93c95f',
          follow: t.e ? t.e.id : 0,
          vis: 'rain',
          isUlt: 1,
          sfx: 'arrow',
        });
        ultLock(p, 2);
      },
    },
    update(p, dt) {
      const D = p.data;
      const want = p.relics.includes('secondegg') ? 2 : 1;
      if (G.frame % 20 === 0) {
        const n = G.minions.filter(m => m.type === 'h_falcon' && m.pid === p.id).length;
        if (n < want) G.addMinion(p, 'h_falcon', p.x, p.y, 99, { i: n });
      }
      if (D.draw > 0 && !p.dashT) {
        if (p.input.fire) {
          D.draw += dt * rate(p);
          if (D.draw >= FULL) this.loose(p, false, 1);
        } else if (D.draw >= (R_(p, 'f_steady') ? 0.34 : PERF)) {
          this.loose(p, true, 1);
        } else if (D.draw > 0.16) {
          this.loose(p, false, 0.35 + (0.5 * D.draw) / PERF);
        } else {
          D.draw = 0;
        }
      }
    },
    onHit(p, d, e, o) {
      if (o.bullet && /arrow/.test(o.bullet.k)) {
        return d * (1 + 0.4 * G.clamp((G.dist(p.x, p.y, e.x, e.y) - 50) / 120, 0, 1));
      }
    },
    onDashEnd(p) {
      p.data.quick = true;
      p.data.draw = 0;
    },
  });

  def('shade', {
    name: 'Shade',
    title: 'Technically Not Here',
    botRange: 38,
    stats: { maxHp: 8, speed: 90, ultGain: 0.5, crit: 0.12, dashCd: 0.85 },
    blurb: 'Faked their own death to get out of a dinner party. Has not found a good moment to mention it.',
    primary: { name: 'Knife Fan', desc: 'A short-range fan of knives. Devastating up close.' },
    passive: {
      name: 'Bad Manners',
      desc: 'Backstab: +50% damage to foes hit from behind, stunned, or while you are veiled.',
    },
    dashDur: 0.11,
    dashMul: 2.1,
    dashDesc: 'Flicker: dash close past a bullet and your next fan is doubled and always backstabs.',
    volley(p, o) {
      const sh = p.data.shave && !(o.mul < 1);
      if (sh) {
        if (!(--p.data.shaveN > 0)) p.data.shave = false;
        p.data.shv = G.time + 0.5;
      }
      volley(
        p,
        { k: 'h_dagger', s: 270, life: 0.4, dmg: 4.7, kb: 18, sfx: 'slash' },
        { ...o, n: sh ? 6 : 3, spread: sh ? 0.13 : 0.17, m: 8 },
      );
    },
    fire(p) {
      p.cd.fire = 0.31 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    a1: {
      name: 'Cut Through',
      desc: 'Blink through your target and out the other side. A kill returns most of the cooldown.',
      cd: 4.5,
      aim: p => ({ shape: 'line', len: blinkLen(p, 80) + 12, w: 20, range: 0 }),
      use(p) {
        const t = p.aimPt ? { e: null } : G.aimPoint(p, 105, 78);
        const x = p.x;
        const y = p.y;
        const a = t.e ? G.ang(x, y, t.x, t.y) : p.aim;
        G.castFx('h_puff', x, y);
        G.blinkTo(p, a, t.e ? G.dist(x, y, t.x, t.y) + t.e.r + 14 : 80);
        const len = Math.max(14, G.dist(x, y, p.x, p.y)) + 12;
        p.iframes = Math.max(p.iframes, 0.3);
        p.data.cutT = G.time;
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'line',
          x,
          y: y - 4,
          len,
          w: 20,
          ang: a,
          dmg: 27,
          kb: 0,
          style: 'none',
          vis: 'cut',
          sfx: 'heavySlash',
        });
      },
    },
    a2: {
      name: 'Smoke Break',
      desc: 'A cloud that hides everyone inside. Foes in it stumble; you backstab freely.',
      cd: 11,
      aim: self(44),
      use(p) {
        const b = { pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 44 * reach(p), active: 3.8, style: 'none' };
        G.strike({ ...b, team: 'a', tick: 0.15, buff: ['veil', 0.35], vis: 'smoke', sfx: 'steam' });
        G.strike({ ...b, team: 'p', tick: 0.5, dmg: 1.5, status: { slow: 0.8 } });
      },
    },
    ult: {
      name: 'Guest List',
      desc: 'Step from foe to foe, seven cuts in a heartbeat, untouchable. The marks then burst.',
      aim: { shape: 'circle', r: 210, range: 0 },
      use(p) {
        if (!G.nearEnemy(p.x, p.y, 210)) return false;
        p.data.chain = { n: 7, t: 0, x: p.x, y: p.y, seen: new Set(), all: new Set() };
        p.iframes = Math.max(p.iframes, 1.5);
        G.castSfx('teleport', p.x, p.y);
        ultLock(p, 1.6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (p.dashT > 0 && !D.shave) {
        for (const b of G.bullets) {
          if (b.team === 'e' && G.dist(b.x, b.y, p.x, p.y - 3) < (R_(p, 's_closer') ? 26 : 17) + b.r) {
            D.shave = true;
            D.shaveN = R_(p, 's_closer') ? 2 : 1;
            G.float(p.x, p.y - 18, 'CLOSE SHAVE', '#ee4ca4');
            G.sfx('chime', p.x, p.y);
            break;
          }
        }
      }
      if (D.shave && G.frame % 6 === 0) {
        G.part({ x: p.x + G.R.range(-5, 5), y: p.y - 6, vy: -16, life: 0.4, col: '#ee4ca4', size: 2 });
      }
      const H = D.chain;
      if (H) {
        H.t -= dt;
        p.iframes = Math.max(p.iframes, 0.3);
        if (H.t <= 0) {
          H.t = 0.13;
          let e = H.n > 0 ? G.nearEnemy(p.x, p.y, 200, H.seen) : null;
          if (!e && H.n > 0) {
            H.seen.clear();
            e = G.nearEnemy(p.x, p.y, 200);
          }
          if (e) {
            H.n--;
            H.seen.add(e.id);
            H.all.add(e.id);
            const ox = p.x;
            const oy = p.y;
            const s = H.n & 1 ? 1 : -1;
            for (const [dx, dy] of [
              [s, 0],
              [-s, 0],
              [0, 1],
              [0, -1],
            ]) {
              const x = e.x + dx * (e.r + 9);
              const y = e.y + dy * (e.r + 9);
              if (!G.blocked(x, y, 4, false)) {
                p.x = x;
                p.y = y;
                break;
              }
            }
            const a = G.ang(ox, oy, p.x, p.y);
            G.damageEnemy(e, 30, { p, ang: a, ult: false, status: { mark: 3 } });
            G.castFx('h_cut', ox, oy - 4, { x: Math.round(p.x), y: Math.round(p.y - 4) });
            G.castSfx('slash', p.x, p.y);
          } else {
            p.x = H.x;
            p.y = H.y;
            const all = [...H.all];
            D.chain = null;
            G.castFx('h_puff', p.x, p.y);
            p.iframes = Math.max(p.iframes, 0.6);
            G.later(p, 0.35, () => {
              for (const id of all) {
                const q = G.enemy(id);
                if (q) {
                  G.damageEnemy(q, 26, { p, ult: false, noHook: true });
                  G.castFx('blast', q.x, q.y, { r: 14, color: '#ee4ca4' });
                }
              }
              G.castSfx('shatter', p.x, p.y);
            });
          }
        }
      }
    },
    onHit(p, d, e, o) {
      const only = R_(p, 's_only');
      if (
        p.stealth ||
        p.buffs.lightsout ||
        G.time < (p.data.bstab || 0) ||
        e.flags & 8 ||
        (o.bullet && G.time < (p.data.shv || 0)) ||
        (o.ang != null && abs(cos(o.ang)) > 0.3 && cos(o.ang) * e.face > 0)
      ) {
        if (G.R.chance(0.3)) G.castFx('spark', e.x, e.y, { color: '#ee4ca4' });
        p.data.stabT = G.time;
        if (R_(p, 's_gift') && !o.noHook && G.time > (p.data.giftT || 0)) {
          p.data.giftT = G.time + 3;
          G.toHost('r_status', e.id, { poison: 2 });
        }
        return d * (only ? 1.95 : 1.5);
      }
      return only ? d * 0.7 : undefined;
    },
    onKill(p) {
      if (G.time - (p.data.cutT || -9) < 0.6) p.cd.a1 = Math.min(p.cd.a1, 1);
    },
  });
  FX.h_cut = (x, y, o) => VIS.cut({ x, y, len: Math.max(6, G.dist(x, y, o.x, o.y)), ang: G.ang(x, y, o.x, o.y) });

  /** nail heat. at the top it vents: a scalding ring and a second of silence */
  const heatUp = (p, n) => {
    const D = p.data;
    D.cool = 0.25;
    D.heat = (D.heat || 0) + n * (R_(p, 't_cool') ? 0.85 : 1) * (R_(p, 't_catch') ? 1.6 : 1);
    if (D.heat < 1) return;
    D.heat = 1;
    D.over = 0.95;
    p.cd.fire = 0.95;
    const w = R_(p, 't_vent') ? 54 : 36;
    G.castFx('h_steam', p.x, p.y - 6);
    G.castSfx('steam', p.x, p.y);
    G.nova(p, p.x, p.y, w, 16, { fx: 'h_thud', kb: 180, status: { burn: 2 } });
    if (w > 36) G.clearBullets(p.x, p.y, w);
    G.hook(p, 'onOverheat');
  };
  def('tinker', {
    name: 'Tinker',
    title: 'Warranty Void',
    botRange: 80,
    stats: { maxHp: 10, ultGain: 0.5, speed: 76 },
    blurb:
      'Every invention works perfectly, once, in a direction. Has come to see the Ember for "a quick look at the wiring".',
    primary: {
      name: 'Nailgun',
      desc: 'Rapid nails that build heat. Red-hot nails hit harder and burn; overheating vents a scalding blast.',
    },
    passive: { name: 'Spare Parts', desc: 'Every kill shaves half a second off your gadget cooldowns.' },
    dashDur: 0.26,
    dashMul: 0.95,
    dashDesc: 'Rocket boots: a long skid that vents heat and scalds what you leave behind.',
    volley(p, o) {
      const D = p.data;
      const hot = (D.heat || 0) > 0.62;
      const hm = R_(p, 't_catch') ? 1.65 : 1;
      const w = (G.R.f() - 0.5) * 0.1;
      if (p.buffs.mech) {
        const s = (D.side = -(D.side || 1));
        volley(
          p,
          { k: 'h_nailhot', s: 330, life: 0.65, dmg: 5, kb: 20, sfx: 'shoot' },
          {
            ...o,
            off: w * 0.6,
            m: 20,
            x: (o.x == null ? p.x : o.x) - sin(p.aim) * 9 * s,
            y: (o.y == null ? p.y - 8 : o.y) + cos(p.aim) * 4 * s,
            spread: 0.1,
          },
        );
        return;
      }
      volley(
        p,
        {
          k: hot ? 'h_nailhot' : 'h_nail',
          s: 300,
          life: 0.62,
          dmg: hot ? 5.8 * hm : 4.4,
          kb: 16,
          status: hot && G.R.chance(0.3) ? { burn: 1.5 } : null,
          sfx: 'shoot',
        },
        { ...o, off: w, m: 15, spread: 0.1 },
      );
    },
    fire(p) {
      const r = rate(p);
      const m = p.buffs.mech;
      const D = p.data;
      p.cd.fire = 0.1 / r;
      this.volley(p, { mul: 1 });
      D.cool = 0.25;
      if (m) {
        if (G.time > (D.rk || 0)) {
          D.rk = G.time + 0.8;
          G.fire(
            {
              p,
              k: 'h_rocket',
              x: p.x,
              y: p.y - 22,
              a: p.aim + G.R.range(-0.5, 0.5),
              s: 170,
              acc: 160,
              max: 320,
              life: 1.2,
              dmg: 6,
              home: 5,
              sfx: 'arrow',
            },
            { end: b => G.nova(p, b.x, b.y, 24, 11, { color: '#ff9a3c', sfx: 'explode', kb: 60 }) },
          );
        }
      } else {
        heatUp(p, 0.034);
      }
      fired(p);
    },
    a1: {
      name: 'Nail Sentry',
      desc: 'Deploy a turret for 13s (two at a time). It has opinions and expresses them in nails.',
      cd: 7.5,
      aim: { shape: 'circle', r: 8, range: 60 },
      use(p) {
        const max = p.relics.includes('unioncard') ? 3 : 2;
        const L = G.minions.filter(m => m.type === 'h_turret' && m.pid === p.id);
        if (L.length >= max) G.delMinion(L.sort((a, b) => a.life - b.life)[0]);
        const q = p.aimPt || { x: p.x + cos(p.aim) * 16, y: p.y + sin(p.aim) * 16 };
        const { x, y } = landing(p, q.x, q.y);
        G.addMinion(p, 'h_turret', x, y, 13, { shock: p.relics.includes('unioncard') ? 1 : 0 });
        G.castSfx('gear', x, y);
      },
    },
    a2: {
      name: 'Tesla Mine',
      desc: 'Lob a mine. Whatever wanders close is shocked, stunned and mildly embarrassed.',
      cd: 6,
      aim: { shape: 'circle', r: 20, range: 100 },
      use(p) {
        const L = G.minions.filter(m => m.type === 'h_mine' && m.pid === p.id);
        if (L.length >= (R_(p, 't_two') ? 5 : 3)) G.delMinion(L[0]);
        const t = G.aimPoint(p, 100, 48);
        G.addMinion(p, 'h_mine', t.x, t.y, 20);
        if (R_(p, 't_two')) {
          const q = landing(p, t.x + G.R.pick([-26, 26]), t.y + G.R.range(-14, 14));
          G.addMinion(p, 'h_mine', q.x, q.y, 20, { twin: 1 });
        }
        G.castSfx('click', p.x, p.y);
      },
    },
    ult: {
      name: 'Overdrive',
      desc: 'Climb into the big suit for 7s: twin nailguns, homing rockets, plating, no heat. Sentries fire twice as fast.',
      use(p) {
        G.buffPlayer(p, 'mech', 7);
        G.shieldPlayer(p, 3);
        p.data.heat = 0;
        p.data.over = 0;
        ultLock(p, 7);
        G.castFx('h_steam', p.x, p.y - 6);
        G.castSfx('gear', p.x, p.y);
        G.nova(p, p.x, p.y, 44, 20, { kb: 220, color: '#f2c044', ult: false });
        G.shake(5);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (D.over > 0) {
        D.over -= dt;
        D.heat = Math.max(0, D.over / 0.95);
        if (G.frame % 5 === 0) {
          G.part({ x: p.x + G.R.range(-6, 6), y: p.y - 12, vy: -34, life: 0.5, size: 2, col: '#b8c4d0' });
        }
      } else {
        D.cool = (D.cool || 0) - dt;
        if (D.cool <= 0 && D.heat > 0) D.heat = Math.max(0, D.heat - dt * 0.55);
      }
      if (p.dashT > 0 && G.frame % 2 === 0) {
        G.part({
          x: p.x + G.R.range(-3, 3),
          y: p.y,
          vy: 10,
          life: 0.3,
          size: 3,
          col: G.R.pick(['#ff9a3c', '#ffe08a', '#8a93a4']),
        });
      }
    },
    onDash(p) {
      const D = p.data;
      D.heat = Math.max(0, (D.heat || 0) - 0.4);
      G.castFx('h_steam', p.x, p.y);
      G.castSfx('steam', p.x, p.y);
      for (const e of G.enemiesIn(p.x, p.y, 26)) {
        G.damageEnemy(e, 10, { p, noHook: true, kb: 120, ang: G.ang(p.x, p.y, e.x, e.y), status: { burn: 1 } });
      }
    },
    onKill(p) {
      const k = R_(p, 't_scrap') ? 0.8 : 0.5;
      p.cd.a1 -= k;
      p.cd.a2 -= k;
    },
  });

  const BEAT = 0.4;
  /** a sound only this player originates: full here, quiet everywhere else */
  const song = (p, n, x = p.x, y = p.y) => {
    G.sfx(n, x, y);
    if (G.online()) G.net.broadcast('sfx', [n, Math.round(x), Math.round(y)]);
  };
  const every = p => (p.relics.includes('metronome') ? 3 : 4);
  /** the shared singing engine: a steady note at the hero's own pace while fire is held, in key with whatever is playing; every fourth is a heavy chord. V(p,{mul,big,sfx}) makes the actual attack */
  const sing = (p, V) => {
    const D = p.data;
    const since = G.time - (D.noteT == null ? -9 : D.noteT);
    const sub = 2;
    const slot = (D.slot = (D.slot || 0) + 1);
    const N = G.tune(sub, slot, every(p));
    const big = (D.big = (D.song = (D.song || 0) + 1) % every(p) === 0);
    const sfx =
      big === N.heavy
        ? N.sfx(1)
        : big
          ? G.tune(sub, slot - (slot % every(p)), every(p)).sfx(1)
          : G.inKey('h', slot % 5);
    p.cd.fire = BEAT / rate(p);
    D.noteT = G.time;
    if (big) D.chords = (D.chords || 0) + 1;
    V(p, { mul: (R_(p, 'o_breath') && since > 2 ? 1.5 : 1) * (R_(p, 'o_strict') ? (big ? 1.6 : 0.75) : 1), big, sfx });
    fired(p, { big });
    if (big) G.hook(p, 'onChord');
  };
  const singNote = (p, o, hops, seen, b0, i = 0) => ({
    hit(e, b) {
      seen.add(e.id);
      if (hops <= 0) return;
      const t = G.nearEnemy(e.x, e.y, 95, seen);
      if (!t || !G.los(e.x, e.y, t.x, t.y)) return;
      const a = G.ang(e.x, e.y, t.x, t.y);
      const d = b0.dmg * 0.65;
      const q = G.fire(
        {
          p,
          k: b0.k,
          x: e.x + cos(a) * (e.r + 5),
          y: e.y + sin(a) * (e.r + 5),
          a,
          s: 250,
          life: 0.5,
          dmg: d,
          home: 6,
          sfx: i < 3 ? G.inKey('h', i) : undefined,
        },
        singNote(p, o, hops - 1, seen, { ...b0, dmg: d }, i + 1),
      );
      if (q) {
        q.hit = new Set(seen);
        q.pierce = 0;
        q.chained = true;
      }
    },
  });
  def('chorister', {
    name: 'Chorister',
    title: 'Last Voice of the Drowned Choir',
    botRange: 95,
    stats: { maxHp: 8, ultGain: 0.5 },
    blurb: 'The rest of the choir left at the interval. Still taking requests, provided the request is the one song.',
    primary: {
      name: 'Refrain',
      desc: 'Hold to sing. Notes leap to two more foes, softer each time; every fourth is a heavy chord that leaps to four.',
    },
    passive: { name: 'Harmony', desc: 'Dealing damage slowly stores up to 3 Harmony. Sanctuary spends it to heal.' },
    dashDur: 0.3,
    dashMul: 0.78,
    dashDesc: 'Glissando: a long weightless glide that hastens nearby allies and ends in a ring of notes.',
    volley(p, o) {
      const big = !!o.big;
      const met = (p.relics.includes('metronome') ? 2 : 0) + (big && R_(p, 'o_groove') ? 1 : 0);
      const b = {
        k: big ? 'h_chord' : 'h_note',
        dmg: (big ? 25 : 12.5) * o.mul * thin(1, Math.round(p.stats.extraShots || 0)),
      };
      const n = 1 + Math.round(p.stats.extraShots || 0);
      for (let i = 0; i < n; i++) {
        const a = p.aim + (i - (n - 1) / 2) * 0.22;
        G.fire(
          {
            p,
            ...b,
            x: (o.x == null ? p.x : o.x) + cos(a) * 13,
            y: (o.y == null ? p.y - 5 : o.y) + sin(a) * 13,
            a,
            s: big ? 200 : 230,
            life: 0.8,
            kb: big ? 90 : 30,
            home: 2.2 + (p.stats.home || 0),
            sine: [big ? 0 : 3, 12],
            sfx: i ? undefined : o.sfx || G.inKey('h', 1),
          },
          singNote(p, o, (big ? 4 : 2) + met, new Set(), b),
        );
      }
    },
    fire(p) {
      sing(p, (q, o) => this.volley(q, o));
    },
    a1: {
      name: 'Sanctuary',
      desc: 'A field of song for 5s: allies attack faster, and each stored Harmony heals everyone inside by 1.',
      cd: 13,
      aim: self(48),
      use(p) {
        const h = Math.floor(p.data.harm || 0);
        const r = 48 * reach(p);
        const b = { team: 'a', pid: p.id, shape: 'circle', x: p.x, y: p.y, r };
        p.data.harm = (p.data.harm || 0) - h;
        G.strike({ ...b, active: 5, tick: 0.4, buff: ['harmony', 0.7], style: 'holy', color: '#62dfe4', vis: 'field' });
        song(p, G.inKey('a'));
        for (let i = 0; i < h; i++) {
          G.strike({ ...b, delay: 0.1 + i * 1.3, active: 0.5, heal: 1, style: 'none' });
        }
      },
    },
    a2: {
      name: 'Wrong Note',
      desc: 'A dreadful discord: stuns foes, shoves them off, and shatters bullets around you.',
      cd: 9,
      aim: self(66),
      use(p) {
        const r = 66 * reach(p);
        G.castFx('h_discord', p.x, p.y, { r });
        song(p, G.inKey('x'));
        G.clearBullets(p.x, p.y, r);
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          dmg: 16,
          kb: 200,
          status: { stun: 1.5 },
          style: 'none',
        });
        G.shake(3);
      },
    },
    ult: {
      name: 'Encore!',
      desc: "Heals allies 2 and yourself 1, raises the fallen nearby, resets the party's cooldowns and quickens them for 6s.",
      use(p) {
        G.castFx('h_notes', p.x, p.y, { n: 16, r: 150, color: '#ffd860' });
        song(p, G.inKey('e'));
        G.clearBullets(p.x, p.y, 110);
        for (const q of G.players) {
          if (q.dead) continue;
          if (q.downed) {
            if (G.dist(q.x, q.y, p.x, p.y) < 170) G.cast('revive', q.id);
          } else {
            G.healPlayer(q, q === p ? 1 : 2);
            G.buffPlayer(q, 'encore', 6);
          }
        }
        G.nova(p, p.x, p.y, 110, 45, { fx: 'h_puff', kb: 140, ult: false, status: { stun: 0.8 } });
        ultLock(p, 6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (D.harm == null) D.harm = 1;
    },
    onHit(p, d, e) {
      const D = p.data;
      const was = Math.floor(D.harm || 0);
      D.harm = Math.min(
        R_(p, 'o_fourth') ? 4 : 3,
        (D.harm || 0) + (Math.min(d, e.hp) / (450 * G.scale().hp)) * (R_(p, 'o_ear') ? 1.25 : 1),
      );
      if (Math.floor(D.harm) > was) {
        G.sfx(G.inKey('h', 1), p.x, p.y);
        G.float(p.x, p.y - 22, 'HARMONY', '#7dff9a');
      }
    },
    onDash(p) {
      song(p, G.inKey('s'));
      for (const q of G.alive()) {
        if (G.dist(q.x, q.y, p.x, p.y) < 70) G.buffPlayer(q, 'haste', R_(p, 'o_slide') ? 3.2 : 1.6);
      }
    },
    onDashEnd(p) {
      for (let i = 0; i < 6; i++) {
        const q = G.fire({ p, k: 'h_note', x: p.x, y: p.y - 4, a: (i / 6) * TAU, s: 170, life: 0.35, dmg: 6 });
        if (q) q.noProc = true;
      }
    },
  });
  // ═════════ ability icons (14×14) ═════════
  const BACK = {
    warden: ['#28344e', '#4a6488'],
    cinderwitch: ['#3e1c30', '#8c3a44'],
    falconer: ['#1f3a28', '#3f7040'],
    shade: ['#231c42', '#5a2c6e'],
    tinker: ['#3e2a1c', '#80581f'],
    chorister: ['#1c3450', '#33708e'],
  };
  const icon = (id, k, fn) =>
    G.paint(
      'h_' + id + '_' + k,
      14,
      14,
      1,
      px => {
        const P = BACK[id];
        px(1, 0, 12, 14, P[1]);
        px(0, 1, 14, 12, P[1]);
        px(1, 1, 12, 12, P[0]);
        fn(px);
      },
      { outline: false },
    );
  icon('warden', 'primary', px => {
    px.line(3, 11, 8, 6, '#a87444', 2);
    px(6, 2, 6, 4, '#8599b0');
    px(8, 4, 4, 5, '#8599b0');
    px(6, 2, 5, 2, '#c6d4e0');
    px(9, 5, 2, 2, '#f0c255');
  });
  icon('warden', 'a1', px => {
    px(4, 2, 6, 10, '#a87444');
    px(3, 3, 8, 9, '#a87444');
    px(4, 3, 1, 9, '#c99158');
    px(7, 3, 1, 9, '#6e4528');
    px(3, 4, 8, 1, '#c6d4e0');
    px(3, 9, 8, 1, '#c6d4e0');
    px(9, 6, 1, 2, '#ffd860');
    px(12, 5, 1, 1, '#ff8a6a');
    px(11, 6, 1, 2, '#ff8a6a');
  });
  icon('warden', 'a2', px => {
    px(7, 3, 4, 8, '#a87444');
    px(7, 3, 1, 8, '#c99158');
    px(7, 4, 4, 1, '#c6d4e0');
    px(7, 9, 4, 1, '#c6d4e0');
    for (const [y, x] of [
      [4, 2],
      [7, 1],
      [10, 3],
    ])
      px(x, y, 5, 1, '#fff');
    px(12, 5, 1, 4, '#ffe9a0');
  });
  icon('warden', 'ult', px => {
    for (let i = 0; i < 11; i++) {
      const h = Math.round(Math.sqrt(30 - (i - 5) ** 2) * 1.5);
      px(2 + i, 11 - h, 1, 1, '#ffe9a0');
      px(2 + i, 12 - h, 1, 1, '#f0c255');
    }
    px(2, 11, 11, 1, '#f0c255');
    px(6, 7, 3, 4, '#c6d4e0');
    px(6, 5, 3, 2, '#8599b0');
    px(4, 5, 1, 2, '#fff');
  });
  icon('cinderwitch', 'primary', px => {
    px.line(2, 11, 7, 6, '#e8c890', 1);
    px(6, 4, 4, 4, '#c8602c');
    px(8, 2, 3, 6, '#ff9a3c');
    px(9, 1, 1, 3, '#ff9a3c');
    px(8, 5, 2, 2, '#ffe08a');
  });
  icon('cinderwitch', 'a1', px => {
    for (let i = 0; i < 3; i++) {
      const x = 3 + i * 3;
      const h = 3 + i * 2;
      px(x, 7 - h / 2, 2, h, '#ff9a3c');
      px(x + 1, 6 - h / 2, 1, h + 2, '#c8602c');
    }
    px(2, 6, 1, 2, '#ffe08a');
    px(9, 5, 1, 4, '#ffe08a');
    px(12, 3, 1, 8, '#c8602c');
  });
  icon('cinderwitch', 'a2', px => {
    px.line(12, 1, 6, 8, '#c8602c', 4);
    px.line(11, 2, 6, 8, '#ff9a3c', 2);
    px.disc(5, 9, 3.2, '#8c3a44');
    px(3, 8, 2, 1, '#ffae45');
    px(6, 10, 1, 1, '#ffe08a');
  });
  icon('cinderwitch', 'ult', px => {
    px.disc(7, 9, 4, '#c8602c');
    px(5, 3, 2, 5, '#c8602c');
    px(8, 2, 2, 6, '#ff9a3c');
    px(3, 6, 2, 3, '#ff9a3c');
    px(10, 6, 1, 3, '#c8602c');
    px.disc(7, 10, 2.5, '#ff9a3c');
    px(6, 9, 2, 3, '#ffe08a');
    px(7, 10, 1, 2, '#fff');
  });
  icon('falconer', 'primary', px => {
    px.line(4, 2, 9, 5, '#c08048', 2);
    px.line(9, 5, 11, 10, '#8a5c36', 2);
    px.line(4, 2, 11, 11, '#f0e4ba');
    px.line(3, 10, 9, 4, '#dfe8f0');
    px(2, 10, 2, 2, '#ea5140');
  });
  icon('falconer', 'a1', px => {
    px(2, 3, 4, 2, '#6e4528');
    px(4, 5, 5, 3, '#8a5c36');
    px(6, 7, 4, 3, '#f0e4ba');
    px(9, 8, 3, 3, '#a87444');
    px(11, 10, 1, 2, '#f2c044');
    px(10, 9, 1, 1, '#111');
    px(8, 2, 2, 4, '#6e4528');
  });
  icon('falconer', 'a2', px => {
    for (const [x, y] of [
      [4, 4],
      [9, 3],
      [7, 9],
    ]) {
      px(x, y - 2, 1, 4, '#dfe8f0');
      px(x - 2, y + 1, 5, 1, '#a4adba');
      px(x - 2, y + 2, 1, 1, '#dfe8f0');
      px(x + 2, y + 2, 1, 1, '#8a93a4');
    }
  });
  icon('falconer', 'ult', px => {
    for (const [x, y] of [
      [3, 2],
      [7, 4],
      [11, 1],
      [5, 7],
      [10, 7],
    ]) {
      px(x, y, 1, 4, '#c9b083');
      px(x - 1, y - 0, 3, 1, '#ea5140');
      px(x, y + 4, 1, 1, '#fff');
    }
    px(2, 12, 10, 1, '#93c95f');
  });
  icon('shade', 'primary', px => {
    for (const [x, y] of [
      [11, 3],
      [12, 7],
      [11, 11],
    ]) {
      px.line(4, 7, x, y, '#a5abcc');
      px(x - 1, y, 2, 1, '#fff');
    }
    px(2, 6, 3, 3, '#ee4ca4');
  });
  icon('shade', 'a1', px => {
    px.line(2, 11, 12, 2, '#ee4ca4', 2);
    px.line(3, 10, 11, 3, '#fff');
    px(3, 3, 2, 3, '#7166b8');
    px(9, 9, 2, 3, '#a5abcc');
  });
  icon('shade', 'a2', px => {
    px.disc(5, 8, 3, '#7166b8');
    px.disc(9, 8, 3, '#7166b8');
    px.disc(7, 5, 3, '#8f86d0');
    px(5, 7, 2, 1, '#ffe45a');
    px(8, 7, 2, 1, '#ffe45a');
  });
  icon('shade', 'ult', px => {
    px.disc(7, 7, 4.5, '#ee4ca4');
    px.disc(7, 7, 3, '#231c42');
    px(7, 1, 1, 12, '#fff');
    px(1, 7, 12, 1, '#fff');
    px(6, 6, 3, 3, '#ee4ca4');
  });
  icon('tinker', 'primary', px => {
    px(2, 4, 7, 4, '#f2c044');
    px(2, 7, 7, 1, '#ad7822');
    px(3, 8, 2, 4, '#7a5136');
    px(9, 5, 2, 2, '#a4adba');
    px(12, 5, 1, 1, '#ffe9a0');
    px(3, 4, 4, 1, '#ffe9a0');
  });
  icon('tinker', 'a1', px => {
    px(4, 4, 5, 4, '#f2c044');
    px(9, 5, 3, 2, '#a4adba');
    px(3, 8, 7, 1, '#a4adba');
    px(3, 9, 2, 3, '#5e6778');
    px(8, 9, 2, 3, '#5e6778');
    px(6, 2, 1, 2, '#7dff9a');
  });
  icon('tinker', 'a2', px => {
    px.ell(7, 10, 5, 2, '#a4adba');
    px.line(8, 1, 5, 5, '#74e6f0', 2);
    px.line(5, 5, 9, 5, '#fff');
    px.line(9, 5, 6, 9, '#74e6f0', 2);
  });
  icon('tinker', 'ult', px => {
    px(3, 3, 8, 6, '#f2c044');
    px(4, 4, 6, 3, '#2c7f9e');
    px(5, 4, 2, 1, '#74e6f0');
    px(1, 5, 2, 4, '#a4adba');
    px(11, 5, 2, 4, '#a4adba');
    px(4, 9, 2, 3, '#5e6778');
    px(8, 9, 2, 3, '#5e6778');
    px(3, 8, 8, 1, '#ad7822');
  });
  icon('chorister', 'primary', px => {
    px(5, 2, 6, 2, '#62dfe4');
    px(5, 2, 1, 8, '#62dfe4');
    px(10, 2, 1, 7, '#62dfe4');
    px(2, 9, 4, 3, '#f8f6ff');
    px(7, 8, 4, 3, '#f8f6ff');
  });
  icon('chorister', 'a1', px => {
    for (const y of [3, 6, 9]) px(2, y, 10, 1, '#33909e');
    px(6, 3, 3, 8, '#7dff9a');
    px(3, 5, 9, 3, '#7dff9a');
    px(6, 3, 1, 8, '#c8ffd4');
    px(3, 5, 4, 1, '#c8ffd4');
  });
  icon('chorister', 'a2', px => {
    px.line(2, 7, 4, 3, '#ff9fc4');
    px.line(4, 3, 6, 11, '#ff9fc4');
    px.line(6, 11, 8, 2, '#fff');
    px.line(8, 2, 10, 10, '#ff9fc4');
    px.line(10, 10, 12, 6, '#cb5f96');
  });
  icon('chorister', 'ult', px => {
    px(6, 1, 2, 2, '#ffd860');
    px(5, 3, 4, 2, '#ffd860');
    px(4, 5, 6, 4, '#ffd860');
    px(3, 9, 8, 2, '#ffd860');
    px(5, 4, 1, 5, '#fff2b0');
    px(3, 10, 8, 1, '#bf8a32');
    px(6, 11, 2, 1, '#fff');
    px(1, 4, 1, 3, '#fff');
    px(12, 4, 1, 3, '#fff');
  });
  // ═════════ ability variants (unlocked in the tree, equipped before a run) ═════════
  // class.variants[slot][id] = {name, desc, icon, cd, aim, use(p)} or for the primary {name, desc, icon, fire(p), volley(p,o)}. Overlay sizes in `aim` are the real hit areas.
  const VI = (id, slot, vid, o, paint) => {
    const v = (C[id].variants = C[id].variants || { fire: {}, a1: {}, a2: {}, ult: {} });
    icon(id, slot + '_' + vid, paint);
    v[slot][vid] = { ...o, id: vid, icon: 'h_' + id + '_' + slot + '_' + vid };
  };
  /** a primary with its own rhythm: cd seconds, volley(p,{mul,x,y}) */
  const prim = (cd, volley, after) => ({
    pace: cd,
    volley,
    fire(p) {
      p.cd.fire = cd / rate(p);
      volley(p, { mul: 1 });
      if (after) after(p);
      fired(p);
    },
  });
  const at = (p, o, up = 4) => ({ x: o.x == null ? p.x : o.x, y: o.y == null ? p.y - up : o.y });
  const beam = (s, cols, w) =>
    fnPart(Math.max(0.2, s.active), (c, q) => {
      const f = s.follow ? G.player(+String(s.follow).slice(1)) : null;
      const X = f ? f.x : s.x;
      const Y = (f ? f.y : s.y) - 4;
      const a = f && s.followAim ? f.aim : s.ang;
      const k = q.t / q.life;
      const W = (w || s.w) * (s.active > 0.3 ? Math.min(1, q.t * 8, (q.life - q.t) * 6) : 1 - k);
      along(c, X, Y, a, s.len, W + 4, (z, p, m) => {
        for (let d = 9; d < s.len; d++) {
          const h = W * 0.5 * (0.75 + 0.25 * sin(d * 0.22 - q.t * 26)) * Math.min(1, (d - 7) / 9, (s.len - d) / 7);
          for (let i = 0; i < 3; i++) {
            const g = Math.round(h * [1, 0.62, 0.26][i] + sin(d * (0.9 + i) + q.t * 40) * 0.6);
            if (g > 0) p(d, m - g, 1, g * 2, cols[i]);
          }
        }
      });
    });
  VIS.toll = s => {
    fnPart(0.32, (c, q) => {
      const k = q.t / q.life;
      for (let j = 0; j < 2; j++) {
        const R = s.r * Math.min(1, k * 1.7 - j * 0.25);
        if (R <= 2) continue;
        c.globalAlpha = 1 - k;
        hoop(c, s.x, s.y, R, j ? '#a8762a' : '#ffe9a0', j ? 1 : 3, 0.96);
        if (!j) hoop(c, s.x, s.y, R - 3, '#f0a83c', 1, 0.96, [5, 4]);
      }
      c.globalAlpha = 1;
    });
  };
  VIS.slashpoke = s =>
    fnPart(0.2, (c, q) => {
      const k = q.t / q.life;
      const L = s.len * Math.min(1, k * 3);
      const pen = G.pen(c);
      along(c, s.x, s.y, s.ang, L, 7, (z, p) => {
        for (let d = 8, i = 0; d < L; d += 5, i++) {
          if (i & 1) {
            p(d, 3, 6, 1, '#c6d4e0');
            p(d, 4, 6, 1, '#5e6778');
          } else {
            p(d + 1, 1, 4, 1, '#a4adba');
            p(d + 1, 5, 4, 1, '#5e6778');
            p(d, 2, 1, 3, '#a4adba');
            p(d + 5, 2, 1, 3, '#5e6778');
          }
        }
      });
      if (k < 0.8) {
        const X = s.x + cos(s.ang) * L;
        const Y = s.y + sin(s.ang) * L;
        pen.disc(X, Y, 6, '#2c3654');
        pen.disc(X - 1, Y - 1, 4, s.big ? '#ffe9a0' : '#c6d4e0');
      }
    });
  VIS.chains = s => {
    for (let i = -2; i <= 2; i++) VIS.slashpoke({ ...s, ang: s.ang + (i * s.arc) / 5 });
  };
  VIS.gates = s =>
    fnPart(s.delay + 0.5, (c, q) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const d = ((i + 0.6) / n) * s.len;
        const up = q.t - s.delay * (0.35 + (0.65 * i) / n);
        if (up < 0) continue;
        const h = Math.max(0, 1 - up * 7) * 60;
        const a = Math.min(1, (q.life - q.t) * 5);
        const X = s.x + cos(s.ang) * d;
        const Y = s.y + sin(s.ang) * d;
        for (const o of [-0.3, 0.3]) {
          G.draw(c, 'h_w_door', 0, X - sin(s.ang) * s.w * o, Y + cos(s.ang) * s.w * o - h, { sx: 1.5, alpha: a });
        }
      }
    });
  VIS.fuse = s =>
    fnPart(s.active, (c, q) => {
      const L = s.len * Math.min(1, q.t * 3.2);
      const out = Math.min(1, (q.life - q.t) * 3);
      for (let d = 8, i = 0; d < L; d += 9, i++) {
        G.draw(
          c,
          'h_flame',
          q.t * 11 + i * 1.7,
          s.x + cos(s.ang) * d + ((i % 3) - 1) * 2,
          s.y + sin(s.ang) * d + (i % 2) * 5,
          { sx: 0.9, sy: (0.7 + (i % 3) * 0.2) * out || 0.01 },
        );
      }
    });
  VIS.firebeam = s => beam(s, ['#c8602c', '#ff9a3c', '#ffe08a']);
  VIS.longshot = s => {
    const D = s.delay;
    if (G.later) {
      fnPart(D, (c, q) => {
        const k = q.t / q.life;
        c.globalAlpha = 0.3 + 0.5 * k;
        for (let d = 14; d < s.len; d += 8) {
          plot(c, s.x + cos(s.ang) * d, s.y + sin(s.ang) * d, 2, '#e6ffd0');
        }
        c.globalAlpha = 1;
      });
    }
    fnPart(D + 0.3, (c, q) => {
      if (q.t < D) return;
      const k = (q.t - D) / 0.3;
      for (let d = 0; d < s.len; d += 3) {
        const w = Math.max(1, s.w * 0.5 * (1 - k));
        c.fillStyle = k < 0.4 ? '#fff' : '#93c95f';
        c.save();
        c.translate(s.x + cos(s.ang) * d, s.y + sin(s.ang) * d);
        c.rotate(s.ang);
        c.fillRect(-2, -w / 2, 4, w);
        c.restore();
      }
    });
  };
  VIS.wire = s =>
    fnPart(s.active, (c, q) => {
      const pen = G.pen(c);
      const z = q.life - q.t < 1 && (q.t * 10) & 1;
      if (z) return;
      pen.line(s.x, s.y, s.x + cos(s.ang) * s.len, s.y + sin(s.ang) * s.len, '#6e4528', 1);
      for (let d = 6; d < s.len; d += 14) {
        const X = s.x + cos(s.ang) * d;
        const Y = s.y + sin(s.ang) * d + 2;
        pen(X, Y, 3, 3, '#c9b083');
        pen(X + 1, Y + 3, 1, 1, '#ea5140');
      }
    });
  VIS.birdring = s =>
    fnPart(s.active, (c, q) => {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + q.t * 1.2;
        if (i % 3) plot(c, s.x + cos(a) * s.r, s.y + sin(a) * s.r, 1, '#f0e4ba');
      }
    });
  VIS.puddle = s =>
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 6, (q.life - q.t) * 3);
      const pen = G.pen(c);
      c.globalAlpha = 0.55 * k;
      pen.ell(s.x, s.y, s.r * k, s.r * 0.8 * k, '#4a2a5c');
      pen.ell(s.x - 2, s.y - 2, s.r * 0.75 * k, s.r * 0.55 * k, '#7a3a7a');
      c.globalAlpha = k;
      for (let i = 0; i < 5; i++) {
        const u = (q.t * 0.9 + i * 0.37) % 1;
        plot(c, s.x + cos(i * 2.4) * s.r * 0.6, s.y + sin(i * 2.4) * s.r * 0.4 - u * 7, u > 0.7 ? 1 : 2, '#c8f08a');
      }
      c.globalAlpha = 1;
    });
  VIS.knives = s =>
    fnPart(s.active, (c, q) => {
      const n = 18;
      for (let i = 0; i < n; i++) {
        const u = (q.t * 1.7 + (i / n) * 3) % 1;
        const a = (i / n) * TAU + q.t * 2;
        const R = s.r * (1.15 - u * 1.05);
        G.draw(c, 'h_b_dagger', 0, s.x + cos(a) * R, s.y + sin(a) * R, { rot: a + Math.PI });
      }
    });
  VIS.magnet = s =>
    fnPart(s.active, (c, q) => {
      for (let j = 0; j < 3; j++) {
        const u = 1 - ((q.t * 1.4 + j / 3) % 1);
        const R = s.r * u;
        c.globalAlpha = (1 - u) * 0.8 + 0.1;
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * TAU;
          plot(c, s.x + cos(a) * R, s.y + sin(a) * R, 2, j & 1 ? '#d0523e' : '#74e6f0');
        }
      }
      c.globalAlpha = 1;
      G.pen(c)(s.x - 5, s.y - 6, 3, 9, '#d0404a');
      G.pen(c)(s.x + 2, s.y - 6, 3, 9, '#d0404a');
      G.pen(c)(s.x - 5, s.y + 1, 10, 4, '#9c2c38');
    });
  VIS.clock = s =>
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5);
      const pen = G.pen(c);
      const R = s.r * k;
      c.globalAlpha = 0.13;
      pen.disc(s.x, s.y, R, '#74e6f0');
      c.globalAlpha = 0.9;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        plot(c, s.x + cos(a) * (R - 5), s.y + sin(a) * (R - 5), i % 3 ? 2 : 4, '#f2c044');
      }
      c.globalAlpha = 0.6;
      pen.line(s.x, s.y, s.x + cos(-1.57) * R * 0.5, s.y + sin(-1.57) * R * 0.5, '#f8f0de', 2);
      const a = Math.floor(q.t * 2) * 0.52;
      pen.line(s.x, s.y, s.x + cos(a) * R * 0.75, s.y + sin(a) * R * 0.75, '#f8f0de', 1);
      c.globalAlpha = 1;
    });
  VIS.hum = s =>
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      c.globalAlpha = 1 - k;
      for (let j = 0; j < 3; j++) {
        const R = s.len * Math.min(1, k * 1.5 + 0.2) * (1 - j * 0.22);
        const n = Math.ceil((R * s.arc) / 3);
        for (let i = 0; i <= n; i++) {
          const a = s.ang + (i / n - 0.5) * s.arc;
          plot(c, s.x + cos(a) * R, s.y + sin(a) * R, j ? 1 : 2, s.big ? '#ffd860' : j ? '#2c9ab4' : '#c8fff4');
        }
      }
      c.globalAlpha = 1;
    });
  VIS.highc = s => beam({ ...s, active: 0.35 }, ['#cb5f96', '#ff9fc4', '#fff']);
  VIS.sleep = s =>
    fnPart(1.6, (c, q) => {
      const k = q.t / q.life;
      for (let i = 0; i < 6; i++) {
        const u = (k * 1.4 + i / 6) % 1;
        G.draw(c, 'h_b_note', i, s.x + cos(i * 1.1) * s.r * 0.6, s.y + sin(i * 1.9) * s.r * 0.5 - u * 16, {
          alpha: (1 - u) * (1 - k) || 0.01,
        });
      }
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        if (i % 4) plot(c, s.x + cos(a) * s.r, s.y + sin(a) * s.r, 1, '#8088c8');
      }
    });
  VIS.requiem = s =>
    fnPart(s.active, (c, q) => {
      const f = G.player(+String(s.follow).slice(1));
      if (!f) return;
      const out = Math.min(1, (q.life - q.t) * 3);
      for (let j = 0; j < 2; j++) {
        const u = (q.t / 0.8 + j * 0.5) % 1;
        const R = s.r * (0.25 + 0.75 * u);
        c.globalAlpha = (1 - u) * 0.8 * out;
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * TAU + j;
          plot(c, f.x + cos(a) * R, f.y + sin(a) * R, 2, j ? '#ffd860' : '#62dfe4');
        }
      }
      c.globalAlpha = 1;
    });
  bk(
    'coal',
    14,
    14,
    3,
    (px, f) => {
      px.disc(7, 7, 6, '#8c3a34');
      px.disc(7, 7, 4.8, '#c8602c');
      px.disc(6 + (f % 2), 6, 3, '#ff9a3c');
      px(5, 5, 2, 2, '#ffe08a');
      px(1 + f * 5, 2, 2, 2, '#ff9a3c');
    },
    { r: 6, trail: '#c8602c', fps: 12 },
  );
  bk(
    'quarrel',
    9,
    5,
    1,
    px => {
      px(0, 1, 2, 1, '#c9b083');
      px(0, 3, 2, 1, '#c9b083');
      px(0, 2, 6, 1, '#8a5c36');
      px(6, 1, 2, 3, '#a5b6c4');
      px(8, 2, 1, 1, '#fff');
    },
    { r: 3, orient: true },
  );
  bk(
    'bird',
    13,
    9,
    2,
    (px, f) => {
      px(3, 4, 7, 2, '#a87444');
      px(9, 3, 3, 3, '#f0e4ba');
      px(12, 4, 1, 1, '#f2c044');
      px(0, 4, 3, 1, '#6e4528');
      px(4, f ? 1 : 5, 4, 3, '#6e4528');
    },
    { r: 4, orient: true, fps: 10 },
  );
  bk(
    'card',
    8,
    6,
    2,
    (px, f) => {
      if (f) {
        px(0, 2, 8, 2, '#dfe4ff');
      } else {
        px(0, 0, 8, 6, '#dfe4ff');
        px(1, 1, 6, 4, '#463d78');
        px(3, 2, 2, 2, '#ee4ca4');
      }
    },
    { r: 4, fps: 16, trail: '#463d78' },
  );
  bk(
    'rivet',
    11,
    5,
    1,
    px => {
      px(0, 1, 7, 3, '#8a93a4');
      px(0, 1, 7, 1, '#c2cad6');
      px(7, 0, 3, 5, '#5e6778');
      px(7, 0, 2, 2, '#eef2f6');
    },
    { r: 4, orient: true, trail: '#5e6778' },
  );
  bk(
    'solo',
    13,
    13,
    2,
    (px, f) => {
      px.disc(6, 6, 5.4, '#2c5a80');
      px.disc(6, 6, 4 + f * 0.4, '#62dfe4');
      px(7, 2, 1, 6, '#f8f6ff');
      px(8, 3, 2, 2, '#f8f6ff');
      px(4, 7, 4, 3, '#f8f6ff');
    },
    { r: 6, trail: '#62dfe4', fps: 4 },
  );
  G.paint(
    'h_cat',
    16,
    12,
    4,
    (px, f) => {
      const l = [0, 2, 0, -2][f];
      px(3, 5, 8, 4, '#2a1420');
      px(10, 2, 5, 5, '#2a1420');
      px(10, 1, 1, 2, '#2a1420');
      px(14, 1, 1, 2, '#2a1420');
      px(12, 4, 1, 1, '#ffd860');
      px(14, 4, 1, 1, '#ffd860');
      px(4 + l, 9, 1, 3, '#40204f');
      px(9 - l, 9, 1, 3, '#40204f');
      px(1, 1 + (f & 1), 2, 5, '#c8602c');
      px(1, f & 1, 2, 2, '#ffe08a');
      px(4, 4, 5, 1, '#ff9a3c');
    },
    { oy: 11 },
  );
  G.paint(
    'h_walker',
    24,
    24,
    4,
    (px, f) => {
      const l = [2, 0, -2, 0][f];
      const b = f & 1;
      px(6 + l, 16, 3, 7, '#5e6778');
      px(14 - l, 16, 3, 7, '#3c4454');
      px(5 + l, 21, 6, 2, '#a4adba');
      px(13 - l, 21, 6, 2, '#5e6778');
      px(4, 5 + b, 15, 12, '#ad7822');
      px(4, 5 + b, 14, 10, '#f2c044');
      px(5, 5 + b, 8, 1, '#ffe9a0');
      px(7, 8 + b, 7, 4, '#2c7f9e');
      px(8, 9 + b, 2, 2, '#74e6f0');
      px(11, 1 + b, 1, 4, '#5e6778');
      px(10, b, 3, 2, f & 1 ? '#7dff9a' : '#2c7f5e');
    },
    { oy: 22 },
  );
  G.paint(
    'h_drone',
    14,
    12,
    2,
    (px, f) => {
      px(f ? 0 : 3, 0, f ? 14 : 8, 1, '#a4adba');
      px(6, 1, 2, 2, '#5e6778');
      px(2, 3, 10, 6, '#f8f0de');
      px(2, 7, 10, 2, '#c6b292');
      px(5, 4, 4, 1, '#d0523e');
      px(6, 3, 2, 4, '#d0523e');
      px(4, 9, 1, 2, '#5e6778');
      px(9, 9, 1, 2, '#5e6778');
    },
    { oy: 14 },
  );
  G.paint(
    'h_crate',
    20,
    18,
    1,
    px => {
      px(0, 2, 20, 16, '#6e4528');
      px(1, 3, 18, 14, '#a87444');
      px.line(2, 4, 17, 15, '#8a5c36', 2);
      px.line(17, 4, 2, 15, '#8a5c36', 2);
      px(0, 2, 20, 2, '#c99158');
      px(7, 7, 6, 5, '#f2c044');
    },
    { oy: 17 },
  );
  G.paint(
    'h_bigfork',
    11,
    22,
    1,
    px => {
      px(1, 0, 2, 12, '#ffd860');
      px(8, 0, 2, 12, '#bf8a32');
      px(1, 11, 9, 2, '#ffd860');
      px(5, 13, 2, 9, '#bf8a32');
      px(1, 0, 1, 5, '#fff');
    },
    { oy: 21 },
  );
  wp(
    'bell',
    17,
    13,
    1,
    px => {
      px(0, 6, 7, 2, '#8a5c36');
      px(7, 3, 3, 8, '#ffd860');
      px(10, 2, 4, 10, '#ffd860');
      px(10, 9, 4, 3, '#a8762a');
      px(14, 1, 2, 12, '#f0c255');
      px(8, 3, 6, 1, '#fff2b0');
      px(16, 6, 1, 2, '#5e6778');
    },
    3,
    6,
  );
  wp(
    'xbow',
    16,
    15,
    1,
    px => {
      px(0, 7, 13, 2, '#8a5c36');
      px(1, 9, 2, 3, '#543622');
      for (let i = 0; i < 7; i++) {
        px(11 - i * 0.6, 7 - i, 2, 1, '#c08048');
        px(11 - i * 0.6, 8 + i, 2, 1, '#8a5c36');
      }
      px.line(8, 1, 4, 7, '#f0e4ba');
      px.line(4, 7, 8, 14, '#f0e4ba');
      px(13, 7, 2, 1, '#dfe8f0');
    },
    4,
    8,
  );
  const shade = (c, m, w = 12) => {
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.fillRect(Math.round(m.x - w / 2), Math.round(m.y) + 1, w, 2);
  };
  const eat = (m, r) => {
    if (G.time < (m.eatT || 0)) return;
    if (G.bullets.some(b => b.team === 'e' && b.life > 0 && G.dist(b.x, b.y, m.x, m.y) < r)) {
      m.eatT = G.time + 0.06;
      G.clearBullets(m.x, m.y, r);
    }
  };

  // ───────── Warden ─────────
  M.h_doorfly = {
    update(m, p, dt) {
      if (!p) return;
      const T = 0.42;
      const L = m.data.len;
      const a = m.data.a;
      m.aim += 14 * dt;
      eat(m, 16);
      if (m.t < T && !m.back) {
        const d = L * sin((m.t / T) * 1.57);
        const x = m.data.x + cos(a) * d;
        const y = m.data.y + sin(a) * d;
        if (!G.shootable(G.tileAt(x, y))) {
          m.back = true;
        } else {
          m.x = x;
          m.y = y;
        }
      } else {
        if (!m.back || !m.turned) {
          m.back = m.turned = true;
          m.hits = null;
        }
        const q = G.ang(m.x, m.y, p.x, p.y);
        const v = 330 * dt;
        if (G.dist(m.x, m.y, p.x, p.y) < v + 8) {
          m.life = 0;
          p.cd.a1 = Math.min(p.cd.a1, p.cd.a1 * 0.75);
          return;
        }
        m.x += cos(q) * v;
        m.y += sin(q) * v;
      }
      m.hits = m.hits || new Set();
      for (const e of G.enemiesIn(m.x, m.y, 12)) {
        if (!m.hits.has(e.id)) {
          m.hits.add(e.id);
          G.damageEnemy(e, 20, { p, kb: 130, ang: m.turned ? G.ang(m.x, m.y, p.x, p.y) : a, status: { stun: 0.4 } });
        }
      }
    },
    draw(c, m) {
      shade(c, m);
      G.draw(c, 'h_w_door', 0, m.x, m.y - 8, { rot: m.t * 14, sx: 1.1 });
    },
  };
  M.h_doorstop = {
    taunt: true,
    r: 8,
    update(m) {
      eat(m, 22);
    },
    draw(c, m) {
      const k = Math.min(1, m.t * 7);
      if (m.life < 1.2 && (m.t * 10) & 1) c.globalAlpha = 0.5;
      shade(c, m, 26);
      G.draw(c, 'h_w_door', 0, m.x, m.y - 9 - (1 - k) * 24, { sx: 1.9, sy: 1.25 });
      c.globalAlpha = 0.25;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU + m.t;
        plot(c, m.x + cos(a) * 22, m.y + sin(a) * 22, 1, '#8fb4d8');
      }
      c.globalAlpha = 1;
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 4, { n: 6 });
    },
  };
  VI(
    'warden',
    'fire',
    'bell',
    {
      name: 'Curfew Bell',
      desc: 'Slow tolls that strike everything around you and swallow bullets close by. No aiming needed.',
      ...prim(0.78, (p, o) => {
        const q = at(p, o);
        const r = 42 * reach(p);
        ps(p, { shape: 'circle', ...q, r, dmg: 34 * o.mul, kb: 90, vis: 'toll', sfx: 'heavySlash' });
        if (o.mul >= 1 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, q.x, q.y) < 28)) {
          G.clearBullets(q.x, q.y, 28);
        }
      }),
    },
    px => {
      px.disc(7, 6, 3.6, '#ffd860');
      px(3, 7, 8, 3, '#ffd860');
      px(2, 10, 10, 1, '#a8762a');
      px(6, 11, 2, 2, '#c6d4e0');
      px(5, 3, 1, 6, '#fff2b0');
      px(6, 1, 2, 2, '#a8762a');
    },
  );
  VI(
    'warden',
    'fire',
    'knocker',
    {
      name: 'Door Knocker',
      desc: 'Jabs a weight on a long chain. Every third jab hooks foes and drags them to you.',
      ...prim(0.44, (p, o) => {
        const h = o.heavy != null ? o.heavy : p.data.kn === 2;
        ps(p, {
          shape: 'line',
          ...at(p, o),
          ang: p.aim,
          len: 82 * reach(p),
          w: 14,
          dmg: (h ? 26 : 18) * o.mul,
          kb: h ? -330 : 30,
          vis: 'slashpoke',
          big: h ? 1 : 0,
          sfx: h ? 'heavySlash' : 'clink',
        });
      }),
      fire(p) {
        p.data.kn = ((p.data.kn || 0) + 1) % 3;
        p.cd.fire = 0.44 / rate(p);
        this.volley(p, { mul: 1 });
        fired(p);
      },
    },
    px => {
      for (let i = 0; i < 4; i++) px(2 + i * 2, 11 - i * 2, 2, 2, i & 1 ? '#a4adba' : '#5e6778');
      px.disc(10, 4, 3, '#c6d4e0');
      px(9, 3, 2, 1, '#fff');
    },
  );
  VI(
    'warden',
    'a1',
    'throw',
    {
      name: 'Revolving Door',
      desc: 'Hurl the door. It cuts through foes and bullets on the way out, and again on the way home. Catching it saves a quarter of the cooldown.',
      cd: 6,
      aim: { shape: 'line', len: 130, w: 24, range: 0 },
      use(p) {
        G.addMinion(p, 'h_doorfly', p.x, p.y, 3, { a: G.r2(p.aim), len: 118, x: p.x, y: p.y });
        G.castSfx('heavySlash', p.x, p.y);
      },
    },
    px => {
      px.line(5, 9, 9, 4, '#a87444', 4);
      px.line(4, 8, 8, 3, '#c99158');
      px(2, 3, 3, 1, '#fff');
      px(1, 5, 2, 1, '#fff');
      px(9, 11, 3, 1, '#fff');
      px(11, 9, 2, 1, '#fff');
    },
  );
  VI(
    'warden',
    'a1',
    'stop',
    {
      name: 'Doorstop',
      desc: 'Stand the door upright for 6s. It eats every bullet that touches it, and foes attack it instead of you.',
      cd: 11,
      aim: { shape: 'circle', r: 22, range: 80 },
      use(p) {
        const t = G.aimPoint(p, 80, 34);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_doorstop', q.x, q.y, 6);
        G.castSfx('stomp', q.x, q.y);
      },
    },
    px => {
      px(4, 2, 6, 10, '#a87444');
      px(4, 2, 1, 10, '#c99158');
      px(4, 5, 6, 1, '#c6d4e0');
      px(4, 9, 6, 1, '#c6d4e0');
      px(1, 12, 12, 1, '#8599b0');
      px(2, 4, 1, 1, '#ff8a6a');
      px(1, 7, 2, 1, '#ff8a6a');
      px(12, 6, 1, 1, '#ff8a6a');
    },
  );
  VI(
    'warden',
    'a2',
    'leap',
    {
      name: 'Mind the Step',
      desc: 'Jump, untouchable, to a spot and land hard. Stuns everyone underneath.',
      cd: 7,
      aim: { shape: 'circle', r: 36, range: 115 },
      use(p) {
        const t = G.aimPoint(p, 115, 80);
        const q = leap(p, t.x, t.y, 0.34, () => {
          ps(p, {
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: 36,
            dmg: 34,
            kb: 150,
            status: { stun: 0.9 },
            style: 'blast',
            color: '#c6d4e0',
            sfx: 'stomp',
          });
          G.shake(4);
        });
        G.castSfx('dash', p.x, p.y);
      },
    },
    px => {
      px.line(2, 10, 5, 3, '#fff');
      px.line(5, 3, 9, 3, '#fff');
      px.line(9, 3, 11, 8, '#fff');
      px(9, 8, 4, 1, '#ffe9a0');
      px(10, 9, 2, 1, '#ffe9a0');
      px(7, 11, 6, 1, '#c6d4e0');
    },
  );
  VI(
    'warden',
    'a2',
    'hook',
    {
      name: 'Do Come In',
      desc: 'Throw five chains and haul everyone in front of you to the doorstep, dazed.',
      cd: 6,
      aim: { shape: 'cone', len: 105, arc: 1, range: 0 },
      use(p) {
        ps(p, {
          shape: 'cone',
          x: p.x,
          y: p.y,
          len: 105,
          arc: 1,
          ang: p.aim,
          dmg: 22,
          kb: -480,
          status: { stun: 0.7, slow: 2 },
          vis: 'chains',
          sfx: 'clink',
        });
      },
    },
    px => {
      for (const y of [3, 7, 11]) {
        for (let i = 0; i < 4; i++) px(4 + i * 2, y, 1, 1, '#a4adba');
        px(2, y - 1, 2, 3, '#c6d4e0');
      }
      px(12, 5, 1, 5, '#ffe9a0');
    },
  );
  VI(
    'warden',
    'ult',
    'gates',
    {
      name: 'Gatecrash',
      desc: 'Every gate you ever kept falls in a row down one long lane, stunning whatever is left.',
      aim: { shape: 'line', len: 200, w: 54, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: 200,
          w: 54,
          delay: 0.5,
          dmg: 135,
          kb: 120,
          status: { stun: 1.8 },
          vis: 'gates',
          isUlt: 1,
          sfx: 'explode',
        });
        G.reflect(p, p.x, p.y, 200, p.aim, 0.5, 12);
        G.shake(7);
        ultLock(p, 2);
      },
    },
    px => {
      for (let i = 0; i < 3; i++) {
        px(1 + i * 4, 3 + i, 3, 9 - i, '#a87444');
        px(1 + i * 4, 5 + i, 3, 1, '#c6d4e0');
      }
      px(1, 12, 12, 1, '#ffe9a0');
    },
  );
  VI(
    'warden',
    'ult',
    'overtime',
    {
      name: 'Thirty Years of Overtime',
      desc: 'For 8s every swing is the heavy one, 30% faster, and you may shrug off blows.',
      use(p) {
        G.buffPlayer(p, 'overtime', 8);
        G.shieldPlayer(p, 2);
        G.castSfx('bell', p.x, p.y);
        G.castFx('h_thud', p.x, p.y);
        ultLock(p, 8);
      },
    },
    px => {
      px.disc(7, 7, 5, '#c6d4e0');
      px.disc(7, 7, 4, '#28344e');
      px(7, 4, 1, 4, '#ffe9a0');
      px(7, 7, 3, 1, '#ffe9a0');
      px(1, 1, 2, 2, '#f0c255');
      px(11, 1, 2, 2, '#f0c255');
    },
  );

  // ───────── Cinderwitch ─────────
  VIS.puffcone = s => {
    for (let i = 0; i < 7; i++) {
      const a = s.ang + (Math.random() - 0.5) * s.arc;
      const v = s.len * (3 + Math.random());
      G.part({
        x: s.x + cos(a) * 9,
        y: s.y + sin(a) * 9,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 3,
        life: 0.3,
        size: 2 + (i & 1),
        col: ['#ffe08a', '#ff9a3c', '#c8602c'][i % 3],
      });
    }
  };
  M.h_cat = {
    update(m, p, dt) {
      if (!p) return;
      let e = m.tg && G.enemy(m.tg);
      m.cd = (m.cd || 0) - dt;
      if (!e || e.dead || e.flags & 32) {
        e = G.nearEnemy(m.x, m.y, 170, m.last ? new Set([m.last]) : null) || G.nearEnemy(m.x, m.y, 170);
        m.tg = e ? e.id : 0;
      }
      const x = e ? e.x : p.x - p.face * 16;
      const y = e ? e.y : p.y;
      const a = G.ang(m.x, m.y, x, y);
      const d = G.dist(m.x, m.y, x, y);
      if (d > 6) {
        G.move(m, cos(a) * Math.min(160, d * 8) * dt, sin(a) * Math.min(160, d * 8) * dt, 4, true);
        m.aim = a;
      }
      if (e && d < e.r + 9 && m.cd <= 0) {
        m.cd = 0.55;
        m.last = e.id;
        m.tg = 0;
        G.damageEnemy(e, 8, { p, ult: true, noHook: true, kb: 20, ang: a, status: { burn: 3 } });
        kindle(p, e, 1);
        G.castFx('spark', e.x, e.y, { color: '#ff9a3c' });
      }
    },
    draw(c, m) {
      shade(c, m, 10);
      G.draw(c, 'h_cat', m.t * 10, m.x, m.y, { flip: cos(m.aim) < 0, alpha: m.life < 1 ? 0.5 : 1 });
      if (G.frame % 8 === 0) G.part({ x: m.x, y: m.y - 4, vy: -14, life: 0.4, col: '#ff9a3c' });
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 4, { n: 5 });
    },
  };
  VI(
    'cinderwitch',
    'fire',
    'cough',
    {
      name: 'Dragon Cough',
      desc: 'A short, constant breath of flame. Hits everything in front of you; Kindling builds slowly.',
      ...prim(0.12, (p, o) => {
        p.data.kf = G.time + 0.03;
        ps(p, {
          shape: 'cone',
          ...at(p, o),
          ang: p.aim,
          len: 58 * reach(p),
          arc: 0.66,
          dmg: 3.2 * o.mul,
          kb: 8,
          status: { burn: 1.5 },
          vis: 'puffcone',
          sfx: 'fire',
        });
      }),
    },
    px => {
      px(1, 6, 3, 3, '#e8c890');
      for (let i = 0; i < 4; i++) {
        px(4 + i * 2, 7 - i - 1, 2, 3 + i * 2, ['#ffe08a', '#ffae45', '#ff9a3c', '#c8602c'][i]);
      }
    },
  );
  VI(
    'cinderwitch',
    'fire',
    'coal',
    {
      name: 'Coal Scuttle',
      desc: 'Lob a heavy, slow coal that bursts on whatever it meets. Two Kindling a hit.',
      ...prim(0.82, (p, o) =>
        volley(
          p,
          { k: 'h_coal', s: 165, life: 1.05, dmg: 14, status: { burn: 2.5 }, kb: 70, sfx: 'fireball' },
          { ...o, spread: 0.24, m: 14 },
          {
            end: b =>
              G.nova(p, b.x, b.y, 28 * reach(p), 11 * (b.dmg / 14), {
                color: '#ff9a3c',
                sfx: 'explode',
                status: { burn: 2 },
                kb: 50,
              }),
          },
        ),
      ),
    },
    px => {
      px.disc(8, 6, 4, '#c8602c');
      px.disc(7, 5, 2.6, '#ff9a3c');
      px(6, 4, 2, 1, '#ffe08a');
      px(2, 10, 2, 2, '#8c3a44');
      px(4, 9, 1, 1, '#ff9a3c');
      px(1, 8, 1, 1, '#ff9a3c');
    },
  );
  VI(
    'cinderwitch',
    'a1',
    'fuse',
    {
      name: 'Lit Fuse',
      desc: 'A line of fire runs along the floor, burns for 4s, and ends in a bang.',
      cd: 7,
      aim: p => ({ shape: 'line', len: 125 * reach(p), w: 18, range: 0 }),
      use(p) {
        const len = 125 * reach(p);
        const a = p.aim;
        const x = p.x;
        const y = p.y;
        ps(p, {
          shape: 'line',
          x,
          y,
          ang: a,
          len,
          w: 18,
          active: 4,
          tick: 0.4,
          dmg: 5,
          status: { burn: 1.5 },
          vis: 'fuse',
          sfx: 'fire',
        });
        ps(p, {
          shape: 'circle',
          x: x + cos(a) * (len - 18),
          y: y + sin(a) * (len - 18),
          r: 28,
          delay: 0.5,
          dmg: 28,
          kb: 120,
          status: { burn: 3 },
          style: 'blast',
          color: '#ff9a3c',
          sfx: 'explode',
        });
      },
    },
    px => {
      px.line(1, 11, 8, 6, '#e8c890');
      px.disc(10, 4, 2.6, '#ff9a3c');
      px(9, 3, 2, 2, '#ffe08a');
      px(10, 0, 1, 2, '#ffe08a');
      px(12, 6, 1, 1, '#ffe08a');
      px(3, 8, 1, 2, '#ff9a3c');
      px(6, 5, 1, 2, '#ff9a3c');
    },
  );
  VI(
    'cinderwitch',
    'a1',
    'snuff',
    {
      name: 'All at Once',
      desc: 'Snap your fingers: every burning foe around you erupts. Useless if nobody is on fire.',
      cd: 6,
      aim: { shape: 'circle', r: 96, range: 0 },
      use(p) {
        const L = G.enemiesIn(p.x, p.y, 96).filter(e => e.flags & 2);
        if (!L.length) return false;
        for (const e of L.slice(0, 12)) {
          G.nova(p, e.x, e.y, 26, 30, { fx: 'h_erupt', sfx: 'fireball', kb: 60, status: { burn: 3 } });
        }
        G.shake(4);
      },
    },
    px => {
      px.disc(4, 4, 2.4, '#ff9a3c');
      px.disc(10, 5, 2.4, '#ff9a3c');
      px.disc(6, 10, 2.4, '#ff9a3c');
      px(4, 3, 1, 2, '#fff');
      px(10, 4, 1, 2, '#fff');
      px(6, 9, 1, 2, '#fff');
      px(7, 6, 1, 1, '#ffe08a');
    },
  );
  VI(
    'cinderwitch',
    'a2',
    'cat',
    {
      name: 'Soot Cat',
      desc: 'Call something small and flammable. For 9s it trots from foe to foe, setting each alight.',
      cd: 13,
      aim: { shape: 'circle', r: 9, range: 100 },
      use(p) {
        const t = G.aimPoint(p, 100, 40);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_cat', q.x, q.y, 9);
        G.castFx('h_puff', q.x, q.y, { cols: ['#ff9a3c', '#40204f', '#c8602c'] });
        G.castSfx('fire', q.x, q.y);
      },
    },
    px => {
      px(3, 6, 6, 4, '#8a6a9a');
      px(8, 3, 4, 4, '#8a6a9a');
      px(8, 2, 1, 1, '#8a6a9a');
      px(11, 2, 1, 1, '#8a6a9a');
      px(9, 5, 1, 1, '#ffd860');
      px(11, 5, 1, 1, '#ffd860');
      px(3, 10, 1, 2, '#8a6a9a');
      px(8, 10, 1, 2, '#8a6a9a');
      px(1, 3, 2, 4, '#ff9a3c');
      px(1, 2, 1, 2, '#ffe08a');
    },
  );
  VI(
    'cinderwitch',
    'a2',
    'flue',
    {
      name: 'Up the Flue',
      desc: 'Leave in a burst of flame and arrive in another, somewhere better.',
      cd: 7,
      aim: { shape: 'circle', r: 32, range: 125 },
      use(p) {
        const t = dest(p, 125, -70);
        const q = landing(p, t.x, t.y);
        const b = (x, y) => G.nova(p, x, y, 32, 24, { fx: 'h_erupt', sfx: 'fireball', status: { burn: 3 }, kb: 110 });
        b(p.x, p.y);
        p.x = q.x;
        p.y = q.y;
        p.iframes = Math.max(p.iframes, 0.35);
        b(p.x, p.y);
      },
    },
    px => {
      px(2, 8, 4, 4, '#8c3a44');
      px(3, 6, 2, 3, '#ff9a3c');
      px(8, 2, 4, 4, '#8c3a44');
      px(9, 1, 2, 3, '#ffe08a');
      px(6, 7, 1, 1, '#fff');
      px(7, 6, 1, 1, '#fff');
      px(5, 9, 1, 1, '#fff');
    },
  );
  VI(
    'cinderwitch',
    'ult',
    'stars',
    {
      name: 'Every Star at Once',
      desc: 'Fourteen meteors come down across a wide circle in three seconds.',
      aim: { shape: 'circle', r: 78, range: 200, snap: true },
      use(p) {
        const t = G.aimPoint(p, 200, 90);
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4;
          const q = i ? 56 * Math.sqrt(i / 14) : 0;
          const d = 0.5 + i * 0.2;
          const X = t.x + cos(a) * q;
          const Y = t.y + sin(a) * q;
          ps(p, {
            shape: 'circle',
            x: X,
            y: Y,
            r: 26,
            delay: d,
            dmg: 40,
            kb: 50,
            status: { burn: 3 },
            style: 'blast',
            color: '#ff9a3c',
            vis: 'meteor',
            isUlt: 1,
            sfx: 'explode',
          });
        }
        ultLock(p, 3.5);
      },
    },
    px => {
      for (const [x, y] of [
        [4, 6],
        [9, 9],
        [11, 4],
      ]) {
        px.line(x + 2, y - 4, x, y, '#ff9a3c', 1);
        px.disc(x, y, 1.8, '#c8602c');
        px(x - 1, y - 1, 1, 1, '#ffe08a');
      }
      px(1, 12, 12, 1, '#ff9a3c');
    },
  );
  VI(
    'cinderwitch',
    'ult',
    'match',
    {
      name: 'The Long Match',
      desc: 'Strike the last good match. For 3s a beam of white fire goes wherever you look, and bullets in it boil away.',
      aim: { shape: 'line', len: 185, w: 26, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: 185,
          w: 26,
          active: 3,
          tick: 0.15,
          dmg: 11,
          kb: 20,
          status: { burn: 3 },
          follow: 'p' + p.id,
          followAim: 1,
          vis: 'firebeam',
          isUlt: 1,
          sfx: 'fireball',
        });
        p.data.lm = 3;
        ultLock(p, 3);
        G.shake(5);
      },
    },
    px => {
      px(1, 9, 3, 2, '#e8c890');
      px.line(4, 8, 13, 2, '#c8602c', 4);
      px.line(4, 8, 13, 2, '#ffae45', 2);
      px.line(5, 8, 13, 2, '#fff');
    },
  );

  // ───────── Falconer ─────────
  VI(
    'falconer',
    'fire',
    'crossbow',
    {
      name: 'Hand Crossbow',
      desc: 'No drawing, no patience: quick quarrels for as long as you hold. No True Shots, no bonus at range.',
      ...prim(0.23, (p, o) =>
        volley(
          p,
          { k: 'h_quarrel', s: 330, life: 0.6, dmg: 9.4, kb: 22, sfx: 'arrow' },
          { ...o, spread: 0.1, m: 12, off: (G.R.f() - 0.5) * 0.07 },
        ),
      ),
    },
    px => {
      px(2, 7, 9, 2, '#8a5c36');
      px.line(8, 2, 10, 7, '#c08048', 2);
      px.line(10, 8, 8, 13, '#c08048', 2);
      px(10, 7, 3, 1, '#dfe8f0');
      px(3, 9, 2, 3, '#543622');
    },
  );
  VI(
    'falconer',
    'fire',
    'fan',
    {
      name: 'Split Shaft',
      desc: 'Looses five short arrows at once. Best from two steps away.',
      ...prim(0.66, (p, o) =>
        volley(
          p,
          { k: 'h_arrow', s: 320, life: 0.42, dmg: 6.6, kb: 45, sfx: 'arrow' },
          { ...o, n: 5, spread: 0.13, m: 10 },
        ),
      ),
    },
    px => {
      for (const y of [1, 4, 7, 10, 12]) px.line(2, 7, 11, y, '#c9b083');
      for (const y of [1, 4, 7, 10, 12]) px(11, y, 2, 1, '#fff');
      px(1, 6, 2, 3, '#ea5140');
    },
  );
  VI(
    'falconer',
    'a1',
    'circle',
    {
      name: 'Biscuit, Circle!',
      desc: 'Biscuit wheels over a patch of floor for 5s, raking and slowing everything in it.',
      cd: 9,
      aim: { shape: 'circle', r: 42, range: 160 },
      use(p) {
        const t = G.aimPoint(p, 160, 80);
        p.data.bis = { x: t.x, y: t.y, r: 42, t: G.time + 5 };
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 42,
          delay: 0.25,
          active: 5,
          tick: 0.5,
          dmg: 8,
          status: { slow: 0.8 },
          style: 'slash',
          color: '#f0e4ba',
          vis: 'birdring',
          sfx: 'arrow',
        });
      },
    },
    px => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        if (i % 4) px(6.5 + cos(a) * 5, 7 + sin(a) * 5, 1, 1, '#f0e4ba');
      }
      px(5, 5, 5, 2, '#a87444');
      px(9, 6, 2, 1, '#f2c044');
      px(4, 4, 3, 1, '#8a5c36');
      px(6, 7, 3, 1, '#f0e4ba');
    },
  );
  VI(
    'falconer',
    'a1',
    'home',
    {
      name: 'Biscuit, Home!',
      desc: 'For 5s Biscuit circles you, snatching nearby bullets out of the air. Casts at once.',
      cd: 11,
      use(p) {
        p.data.bis = { p: 1, t: G.time + 5 };
        p.data.snatch = G.time + 5;
        G.buffPlayer(p, 'haste', 2);
        G.castSfx('arrow', p.x, p.y);
      },
    },
    px => {
      px(5, 6, 4, 6, '#569447');
      px(5, 5, 4, 2, '#eab98c');
      px(3, 2, 7, 2, '#a87444');
      px(9, 3, 2, 1, '#f2c044');
      px(2, 7, 1, 1, '#ff8a6a');
      px(11, 8, 1, 1, '#ff8a6a');
      px(1, 5, 1, 1, '#fff');
      px(12, 6, 1, 1, '#fff');
    },
  );
  VI(
    'falconer',
    'a2',
    'grapnel',
    {
      name: 'Grapnel Arrow',
      desc: 'Shoot a line across the room and go with it. You land with an arrow already drawn.',
      cd: 6,
      aim: { shape: 'circle', r: 8, range: 150 },
      use(p) {
        const t = dest(p, 150, -90);
        const x = p.x;
        const y = p.y;
        const q = leap(p, t.x, t.y, 0.3, () => {
          p.data.quick = true;
          p.data.draw = 0;
          G.castFx('h_thud', p.x, p.y);
        });
        G.castFx('h_bolt', x, y - 4, { x: Math.round(q.x), y: Math.round(q.y), color: '#8a5c36' });
        G.castSfx('arrow', x, y);
      },
    },
    px => {
      px.line(1, 12, 9, 4, '#c9b083');
      px.line(9, 4, 12, 4, '#dfe8f0');
      px.line(9, 4, 9, 1, '#dfe8f0');
      px(8, 5, 2, 2, '#dfe8f0');
      px(1, 9, 2, 1, '#fff');
      px(4, 12, 1, 1, '#fff');
    },
  );
  VI(
    'falconer',
    'a2',
    'wire',
    {
      name: 'Tripwire',
      desc: 'String a wire along the floor for 9s. Everyone who crosses it is tripped, stung and Marked, once.',
      cd: 9,
      aim: { shape: 'line', len: 120, w: 12, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: 120,
          w: 12,
          active: 9,
          dmg: 22,
          status: { stun: 1.2, mark: 5, slow: 2.5 },
          vis: 'wire',
          sfx: 'click',
        });
      },
    },
    px => {
      px(1, 4, 2, 8, '#8a5c36');
      px(11, 4, 2, 8, '#8a5c36');
      px.line(3, 8, 10, 8, '#f0e4ba');
      px(6, 9, 2, 2, '#c9b083');
      px(6, 11, 2, 1, '#ea5140');
    },
  );
  VI(
    'falconer',
    'ult',
    'long',
    {
      name: 'The Long Shot',
      desc: 'Hold your breath. One arrow down the length of the room, through everything.',
      aim: { shape: 'line', len: 320, w: 22, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y - 3,
          ang: p.aim,
          len: 320,
          w: 22,
          delay: 0.45,
          dmg: 205,
          kb: 200,
          status: { mark: 4, stun: 0.8 },
          vis: 'longshot',
          isUlt: 1,
          sfx: 'arrow',
        });
        p.casting = 0.45;
        G.castSfx('laserCharge', p.x, p.y);
        G.shake(4);
        ultLock(p, 2);
      },
    },
    px => {
      px.line(1, 12, 11, 2, '#e6ffd0', 2);
      px(9, 1, 4, 1, '#fff');
      px(12, 1, 1, 4, '#fff');
      px(1, 10, 2, 1, '#ea5140');
      px(3, 12, 1, 1, '#ea5140');
    },
  );
  VI(
    'falconer',
    'ult',
    'flock',
    {
      name: "Everyone's Birds",
      desc: 'Whistle. For 4s every lost falcon in the dark comes back and picks its own target.',
      use(p) {
        for (let i = 0; i < 28; i++) {
          G.later(p, i * 0.14, () => {
            if (p.downed) return;
            const a = i * 2.4;
            const q = G.fire({
              p,
              k: 'h_bird',
              x: p.x + cos(a) * 20,
              y: p.y - 6 + sin(a) * 16,
              a,
              s: 130,
              acc: 260,
              max: 330,
              life: 2.2,
              dmg: 15,
              home: 7,
              kb: 30,
              status: { mark: 1.5 },
              sfx: i % 4 ? undefined : 'arrow',
            });
            if (q) q.noProc = true;
          });
        }
        G.castSfx('whisper', p.x, p.y);
        ultLock(p, 4);
      },
    },
    px => {
      for (const [x, y] of [
        [2, 3],
        [8, 2],
        [5, 7],
        [10, 8],
        [2, 10],
      ]) {
        px(x, y, 3, 1, '#a87444');
        px(x - 1, y - 1, 2, 1, '#6e4528');
        px(x + 2, y - 1, 2, 1, '#6e4528');
        px(x + 1, y + 1, 1, 1, '#f0e4ba');
      }
    },
  );

  // ───────── Shade ─────────
  M.h_decoy = {
    taunt: true,
    r: 7,
    update() {},
    draw(c, m) {
      shade(c, m, 10);
      if (m.life < 1 && (m.t * 12) & 1) c.globalAlpha = 0.5;
      G.draw(c, 'h_' + (m.data.cls || 'shade') + '_idle', m.t * 2, m.x, m.y, {
        flip: m.data.f < 0,
        alpha: m.data.faint ? 0.5 : 0.85,
      });
    },
    end(m, p) {
      if (!p || m.data.faint) {
        G.castFx('h_puff', m.x, m.y);
        return;
      }
      G.nova(p, m.x, m.y, 38, 34, { color: '#ee4ca4', sfx: 'shatter', kb: 90, status: { slow: 2 } });
      G.castFx('h_puff', m.x, m.y);
    },
  };
  M.h_shadow = {
    r: 6,
    draw(c, m) {
      c.globalAlpha = 0.55 + 0.2 * sin(m.t * 6);
      G.pen(c).ell(m.x, m.y, 9, 4, '#1a1230');
      G.draw(c, 'h_shade_idle', m.t * 2, m.x, m.y, { alpha: 0.4 });
      c.globalAlpha = 1;
    },
  };
  G.rpc.h_swap = (id, x, y) => {
    if (!G.isHost()) return;
    const e = G.enemy(id);
    const d = e && G.enemies[e.type];
    if (!e || e.dead || d.boss || d.heavy || d.anchored) return;
    e.x = x;
    e.y = y;
    e.kbx = e.kby = 0;
    if (e.room) G.clampRoom(e);
  };
  G.rpc.h_swap.guest = (a, pid) => {
    const p = G.player(pid);
    const n = v => typeof v === 'number' && isFinite(v);
    return Number.isInteger(a[0]) && n(a[1]) && n(a[2]) && !!p && G.dist(p.x, p.y, a[1], a[2]) < 260;
  };
  VI(
    'shade',
    'fire',
    'stiletto',
    {
      name: 'Stiletto',
      desc: 'One long, precise thrust that passes through everyone in a line. Every third slows.',
      ...prim(0.27, (p, o) => {
        const n = (p.data.stl = ((p.data.stl || 0) + 1) % 3);
        ps(p, {
          shape: 'line',
          ...at(p, o),
          ang: p.aim,
          len: 50 * reach(p),
          w: 9,
          dmg: 11.5 * o.mul,
          kb: 12,
          status: n ? undefined : { slow: 1.5 },
          vis: 'cut',
          sfx: 'slash',
        });
      }),
    },
    px => {
      px.line(2, 12, 11, 3, '#dfe4ff', 1);
      px.line(3, 12, 12, 3, '#7a80a8');
      px(12, 1, 1, 2, '#fff');
      px(2, 9, 3, 1, '#f0c255');
      px(4, 11, 1, 2, '#f0c255');
      px(1, 12, 2, 1, '#ee4ca4');
    },
  );
  VI(
    'shade',
    'fire',
    'cards',
    {
      name: 'Calling Cards',
      desc: 'Flick two cards that cut through foes, turn round, and cut them again on the way back.',
      ...prim(0.44, (p, o) => {
        const L = [];
        for (const s of [-1, 1]) {
          const q = volley(
            p,
            {
              k: 'h_card',
              s: 270,
              acc: -560,
              min: -270,
              life: 0.92,
              dmg: 5.2,
              kb: 6,
              pierce: 9,
              sfx: s < 0 ? 'page' : undefined,
            },
            { ...o, off: s * 0.1, m: 8 },
          );
          if (q) L.push(q);
        }
        G.later(p, 0.46, () => {
          for (const q of L) {
            if (q.hit) q.hit.clear();
          }
        });
      }),
    },
    px => {
      px(2, 5, 5, 7, '#dfe4ff');
      px(3, 6, 3, 5, '#5a2c6e');
      px(7, 2, 5, 7, '#f8f6ff');
      px(9, 4, 1, 3, '#ee4ca4');
      px(8, 5, 3, 1, '#ee4ca4');
    },
  );
  VI(
    'shade',
    'a1',
    'swap',
    {
      name: 'Change Places',
      desc: 'Trade places with a foe, who arrives confused. For 2s everything you do counts as a backstab.',
      cd: 5.5,
      aim: { shape: 'circle', r: 12, range: 150, need: true },
      use(p) {
        const e = G.aimPoint(p, 150, 80, 0.8).e;
        if (!e) return false;
        const x = p.x;
        const y = p.y;
        const d = G.enemies[e.type];
        const big = d.boss || d.heavy || d.anchored;
        const a = G.ang(x, y, e.x, e.y);
        const q = big ? landing(p, e.x + cos(a) * (e.r + 14), e.y + sin(a) * (e.r + 14)) : landing(p, e.x, e.y);
        G.castFx('h_puff', x, y);
        if (!big) G.toHost('h_swap', e.id, G.r2(x), G.r2(y));
        p.x = q.x;
        p.y = q.y;
        p.iframes = Math.max(p.iframes, 0.35);
        p.data.bstab = G.time + 2;
        p.data.cutT = G.time;
        G.damageEnemy(e, 24, { p, ang: a, status: { stun: 1 } });
        G.castFx('h_puff', q.x, q.y);
        G.castSfx('teleport', p.x, p.y);
      },
    },
    px => {
      px(2, 3, 3, 4, '#7166b8');
      px(9, 7, 3, 4, '#ee4ca4');
      px(6, 3, 5, 1, '#fff');
      px(10, 4, 1, 2, '#fff');
      px(3, 10, 5, 1, '#fff');
      px(3, 8, 1, 2, '#fff');
    },
  );
  VI(
    'shade',
    'a1',
    'shadow',
    {
      name: 'Leave a Shadow',
      desc: 'Throw your shadow somewhere. Press again within 5s to be where it is, slashing everything between.',
      cd: 5,
      aim: p => (mine(p, 'h_shadow').length ? null : { shape: 'circle', r: 8, range: 150 }),
      use(p) {
        const m = mine(p, 'h_shadow')[0];
        if (!m) {
          const t = dest(p, 150, 100);
          const q = landing(p, t.x, t.y);
          G.addMinion(p, 'h_shadow', q.x, q.y, 5);
          G.castSfx('teleport', q.x, q.y);
          G.later(p, 0.01, () => {
            p.cd.a1 = 0.2;
          });
          return;
        }
        const x = p.x;
        const y = p.y;
        const a = G.ang(x, y, m.x, m.y);
        const len = G.dist(x, y, m.x, m.y);
        p.x = m.x;
        p.y = m.y;
        G.delMinion(m);
        p.iframes = Math.max(p.iframes, 0.35);
        p.data.cutT = G.time;
        ps(p, { shape: 'line', x, y: y - 4, len: len + 10, w: 22, ang: a, dmg: 38, vis: 'cut', sfx: 'heavySlash' });
      },
    },
    px => {
      px(2, 3, 3, 6, '#7166b8');
      px(2, 5, 3, 1, '#ffe45a');
      px(9, 6, 3, 6, '#2a234e');
      px(9, 8, 3, 1, '#ee4ca4');
      for (let i = 0; i < 3; i++) px(5 + i * 1.4, 4 + i, 1, 1, '#fff');
    },
  );
  VI(
    'shade',
    'a2',
    'standin',
    {
      name: 'Stand-In',
      desc: 'Leave a convincing double behind and slip away veiled. Foes attack it for 4s; then it goes off.',
      cd: 10,
      aim: { shape: 'circle', r: 38, range: 70 },
      use(p) {
        const t = p.aimPt || p;
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_decoy', q.x, q.y, 4, { f: p.face, cls: 'shade' });
        G.buffPlayer(p, 'veil', 1.6);
        G.castFx('h_puff', p.x, p.y);
        G.castSfx('steam', p.x, p.y);
      },
    },
    px => {
      px(3, 2, 1, 2, '#7166b8');
      px(9, 2, 1, 2, '#7166b8');
      px(3, 4, 7, 5, '#7166b8');
      px(4, 6, 1, 1, '#ffe45a');
      px(8, 6, 1, 1, '#ffe45a');
      px(5, 9, 3, 3, '#ee4ca4');
      px(1, 6, 1, 1, '#fff');
      px(11, 6, 1, 1, '#fff');
      px(6, 0, 1, 2, '#fff');
    },
  );
  VI(
    'shade',
    'a2',
    'wine',
    {
      name: 'House Red',
      desc: 'Throw a bottle. The puddle poisons and slows for 5s, and poisoned foes make easy targets.',
      cd: 9,
      aim: p => ({ shape: 'circle', r: 34 * reach(p), range: 140, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 140, 70);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 34 * reach(p),
          delay: 0.2,
          active: 5,
          tick: 0.5,
          dmg: 5,
          status: { poison: 4, slow: 0.8 },
          vis: 'puddle',
          sfx: 'splash',
        });
      },
    },
    px => {
      px(6, 1, 2, 4, '#5aa838');
      px(5, 5, 4, 6, '#3a7a28');
      px(5, 6, 4, 3, '#9e2874');
      px(5, 5, 1, 6, '#a8e04a');
      px.ell(7, 12, 6, 1, '#9e2874');
      px(11, 9, 1, 1, '#c8f08a');
    },
  );
  VI(
    'shade',
    'ult',
    'dark',
    {
      name: 'Lights Out',
      desc: 'Everyone loses track of you for 6s. You are quicker, and every hit is a backstab. Kills buy half a second more.',
      use(p) {
        G.buffPlayer(p, 'lightsout', 6);
        p.data.loCap = G.time + 10;
        G.castFx('h_puff', p.x, p.y);
        G.castSfx('whisper', p.x, p.y);
        G.clearBullets(p.x, p.y, 60);
        G.nova(p, p.x, p.y, 60, 60, { fx: 'h_puff', status: { stun: 1 }, ult: false });
        ultLock(p, 6);
      },
    },
    px => {
      px.disc(7, 7, 5, '#0e0a1c');
      px.disc(9, 5, 4, '#231c42');
      px(4, 6, 1, 1, '#ffe45a');
      px(4, 9, 2, 1, '#ee4ca4');
      px(10, 3, 1, 1, '#fff');
      px(11, 8, 1, 1, '#a5abcc');
    },
  );
  VI(
    'shade',
    'ult',
    'drawer',
    {
      name: 'The Cutlery Drawer',
      desc: 'Every knife you have ever left in someone gathers over one spot and closes in.',
      aim: p => ({ shape: 'circle', r: 54 * reach(p), range: 190, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 190, 80);
        const r = 54 * reach(p);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r,
          active: 2.6,
          tick: 0.2,
          dmg: 13,
          kb: -30,
          status: { slow: 1 },
          vis: 'knives',
          follow: t.e ? t.e.id : 0,
          isUlt: 1,
          sfx: 'slash',
        });
        G.later(p, 2.6, () => {
          const e = t.e && G.enemy(t.e.id);
          const q = e || t;
          G.nova(p, q.x, q.y, r * 0.8, 45, { color: '#ee4ca4', sfx: 'shatter', ult: false });
        });
        ultLock(p, 2.6);
      },
    },
    px => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px.line(6.5 + cos(a) * 6, 6.5 + sin(a) * 6, 6.5 + cos(a) * 3, 6.5 + sin(a) * 3, '#dfe4ff');
      }
      px(6, 6, 2, 2, '#ee4ca4');
    },
  );

  // ───────── Tinker ─────────
  M.h_walker = {
    r: 9,
    update(m, p, dt) {
      if (!p) return;
      const e = G.nearEnemy(m.x, m.y, 170);
      const far = G.dist(m.x, m.y, p.x, p.y) > 190;
      let a = null;
      if (far || !e) {
        if (G.dist(m.x, m.y, p.x, p.y) > 34) a = G.ang(m.x, m.y, p.x, p.y);
      } else {
        const d = G.dist(m.x, m.y, e.x, e.y);
        a = d > 80 ? G.ang(m.x, m.y, e.x, e.y) : d < 46 ? G.ang(e.x, e.y, m.x, m.y) : null;
      }
      if (a != null) G.move(m, cos(a) * 58 * dt, sin(a) * 58 * dt, 6, false);
      m.cd = (m.cd == null ? 0.6 : m.cd) - dt;
      if (!e) return;
      m.aim = G.turn(m.aim, G.ang(m.x, m.y - 10, e.x, e.y), 7 * dt);
      if (m.cd > 0 || !G.los(m.x, m.y, e.x, e.y)) return;
      const od = p.buffs.mech ? 0.6 : 1;
      m.cd = (0.62 * od) / p.stats.rate;
      for (const s of [-1, 1]) {
        const q = G.fire({
          p,
          k: 'h_rivet',
          x: m.x + cos(m.aim) * 11 - sin(m.aim) * 5 * s,
          y: m.y - 10 + sin(m.aim) * 11 + cos(m.aim) * 5 * s,
          a: m.aim + s * 0.03,
          s: 270,
          life: 0.8,
          dmg: 6.5,
          kb: 40,
          status: m.data.shock && (m.n = (m.n || 0) + 1) % 5 === 0 ? { stun: 0.6 } : null,
          sfx: s < 0 ? 'click' : undefined,
        });
        if (q) q.noProc = true;
      }
    },
    draw(c, m) {
      shade(c, m, 18);
      if (m.life < 2 && (m.t * 8) & 1) c.globalAlpha = 0.5;
      const mv = Math.abs(m.x - (m.lx || m.x)) + Math.abs(m.y - (m.ly || m.y)) > 0.05;
      m.lx = m.x;
      m.ly = m.y;
      G.draw(c, 'h_walker', mv ? m.t * 7 : 1, m.x, m.y, { flip: cos(m.aim) < 0 });
      G.draw(c, 'h_w_barrel', 0, m.x, m.y - 9, { rot: m.aim || 0.001, sx: 1.3 });
      c.globalAlpha = 1;
    },
    end(m, p) {
      M.h_turret.end(m, p);
    },
  };
  M.h_drone = {
    update(m, p, dt) {
      if (!p) return;
      let b = p;
      let bv = 1e9;
      for (const q of G.alive()) {
        const v = q.hp + q.shield * 2;
        if (v < bv && G.dist(q.x, q.y, p.x, p.y) < 220) {
          bv = v;
          b = q;
        }
      }
      const k = 1 - Math.exp(-4 * dt);
      m.x += (b.x + cos(m.t * 1.6) * 17 - m.x) * k;
      m.y += (b.y + sin(m.t * 1.6) * 9 - m.y) * k;
      m.sh = (m.sh == null ? 0.4 : m.sh) - dt;
      if (m.sh <= 0 && b.shield < 2) {
        m.sh = 4.5;
        G.shieldPlayer(b, 1, 2);
        G.castFx('spark', b.x, b.y - 8, { color: '#9cf' });
        G.castSfx('shield', b.x, b.y);
      }
      m.z = (m.z || 0) - dt;
      const e = m.z <= 0 && G.nearEnemy(m.x, m.y, 85);
      if (e) {
        m.z = 0.9;
        G.castFx('h_bolt', m.x, m.y - 14, { x: Math.round(e.x), y: Math.round(e.y) });
        G.damageEnemy(e, 12, { p, noHook: true, status: { slow: 1 } });
        G.castSfx('zap', m.x, m.y);
      }
    },
    draw(c, m) {
      shade(c, m, 8);
      G.draw(c, 'h_drone', m.t * 20, m.x, m.y - 14 + sin(m.t * 5) * 2, {
        alpha: m.life < 1.5 && (m.t * 8) & 1 ? 0.4 : 1,
      });
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 14, { n: 4 });
    },
  };
  M.h_cratefall = {
    draw(c, m) {
      const k = Math.max(0, 1 - m.t / 0.55);
      shade(c, m, 18);
      G.draw(c, 'h_crate', 0, m.x, m.y - k * 170, { rot: k * 0.4 || 0.001 });
    },
  };
  const weld = (p, o) => {
    const q = at(p, o, 2);
    let e = null;
    let bd = 88 * reach(p);
    for (const n of G.enemiesIn(q.x, q.y, bd)) {
      const d = G.dist(q.x, q.y, n.x, n.y) - n.r;
      if (
        d < bd &&
        abs(G.angDiff(p.aim, G.ang(q.x, q.y, n.x, n.y))) < 0.55 + n.r / Math.max(12, d) &&
        G.los(q.x, q.y, n.x, n.y)
      ) {
        bd = d;
        e = n;
      }
    }
    const hot = (p.data.heat || 0) > 0.62;
    const x = q.x + cos(p.aim) * 14;
    const y = q.y + sin(p.aim) * 13;
    const col = hot ? '#ff9a4a' : '#5ab8e8';
    if (!e) {
      G.castFx('h_bolt', x, y, { x: Math.round(x + cos(p.aim) * 34), y: Math.round(y + sin(p.aim) * 34), color: col });
      return;
    }
    const seen = new Set();
    let X = x;
    let Y = y;
    let dmg = (hot ? 9 * (R_(p, 't_catch') ? 1.65 : 1) : 6.8) * o.mul;
    for (let i = 0; i < 3 + Math.round(p.stats.extraShots || 0) && e; i++) {
      G.castFx('h_bolt', X, Y, { x: Math.round(e.x), y: Math.round(e.y), color: col });
      G.damageEnemy(e, dmg, { p, ang: G.ang(X, Y, e.x, e.y), kb: 8, noHook: i > 0 });
      seen.add(e.id);
      X = e.x;
      Y = e.y;
      dmg *= 0.7;
      e = G.nearEnemy(X, Y, 62, seen);
    }
  };
  const T0 = C.tinker;
  const mechOr = (cd, heat, V) => ({
    pace: cd,
    volley(p, o) {
      if (p.buffs.mech) {
        T0.volley(p, o);
      } else {
        V(p, o);
      }
    },
    fire(p) {
      if (p.buffs.mech) return T0.fire(p);
      p.cd.fire = cd / rate(p);
      V(p, { mul: 1 });
      heatUp(p, heat);
      mark(p.id);
      fired(p);
    },
  });
  VI(
    'tinker',
    'fire',
    'rivet',
    {
      name: 'Rivet Rifle',
      desc: 'One fat rivet at a time, straight through two foes. Red-hot rivets set them alight. Heat builds as usual.',
      ...mechOr(0.46, 0.13, (p, o) => {
        const hot = (p.data.heat || 0) > 0.62;
        volley(
          p,
          {
            k: 'h_rivet',
            s: 380,
            life: 0.8,
            dmg: hot ? 22 * (R_(p, 't_catch') ? 1.65 : 1) : 17.5,
            pierce: 2,
            kb: 80,
            status: hot ? { burn: 2.5 } : null,
            sfx: 'crack',
          },
          { ...o, m: 15, spread: 0.12 },
        );
      }),
    },
    px => {
      px(1, 6, 7, 3, '#ad7822');
      px(1, 6, 7, 1, '#f2c044');
      px(8, 6, 3, 2, '#5e6778');
      px(2, 9, 2, 3, '#7a5136');
      px(11, 6, 2, 2, '#fff');
      px(5, 3, 3, 2, '#a4adba');
    },
  );
  VI(
    'tinker',
    'fire',
    'weld',
    {
      name: 'Arc Welder',
      desc: 'A crackling arc that finds its own way to the nearest foe in front of you, then to two more. Short reach.',
      ...mechOr(0.15, 0.05, (p, o) => {
        weld(p, o);
        if (o.mul >= 1) G.castSfx('zap', p.x, p.y);
      }),
    },
    px => {
      px(1, 7, 4, 3, '#f2c044');
      px.line(5, 8, 8, 4, '#74e6f0', 2);
      px.line(8, 4, 9, 9, '#74e6f0', 2);
      px.line(9, 9, 12, 5, '#74e6f0', 2);
      px.line(5, 8, 8, 4, '#fff');
      px.line(9, 9, 12, 5, '#fff');
    },
  );
  VI(
    'tinker',
    'a1',
    'walker',
    {
      name: 'Walking Sentry',
      desc: 'One big sentry with legs instead of two without. It follows the fight for 15s and has never been told to stop.',
      cd: 13,
      aim: { shape: 'circle', r: 10, range: 60 },
      use(p) {
        for (const m of mine(p, 'h_walker')) {
          if (!has(p, 'unioncard') || mine(p, 'h_walker').length > 1) {
            G.delMinion(m);
            break;
          }
        }
        const t = p.aimPt || { x: p.x + cos(p.aim) * 18, y: p.y + sin(p.aim) * 18 };
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_walker', q.x, q.y, 15, { shock: has(p, 'unioncard') ? 1 : 0 });
        G.castFx('h_steam', q.x, q.y - 6);
        G.castSfx('gear', q.x, q.y);
      },
    },
    px => {
      px(3, 2, 7, 6, '#f2c044');
      px(4, 4, 4, 2, '#2c7f9e');
      px(10, 4, 3, 2, '#a4adba');
      px(4, 8, 2, 4, '#a4adba');
      px(8, 8, 2, 4, '#5e6778');
      px(3, 12, 4, 1, '#a4adba');
      px(8, 12, 4, 1, '#5e6778');
    },
  );
  VI(
    'tinker',
    'a1',
    'trolley',
    {
      name: 'Tea Trolley',
      desc: 'A hovering drone for 16s. It gives whoever needs it most a shield every few seconds, and zaps the rude.',
      cd: 15,
      use(p) {
        for (const m of mine(p, 'h_drone')) G.delMinion(m);
        G.addMinion(p, 'h_drone', p.x, p.y, 16);
        G.castSfx('gear', p.x, p.y);
      },
    },
    px => {
      px(2, 2, 10, 1, '#a4adba');
      px(6, 3, 2, 2, '#5e6778');
      px(3, 5, 8, 5, '#f8f0de');
      px(6, 6, 2, 3, '#d0523e');
      px(5, 7, 4, 1, '#d0523e');
      px(4, 10, 1, 2, '#5e6778');
      px(9, 10, 1, 2, '#5e6778');
    },
  );
  VI(
    'tinker',
    'a2',
    'magnet',
    {
      name: 'Junk Magnet',
      desc: 'Drop a magnet. For 2.5s it drags foes and bullets in, then shorts out with a bang.',
      cd: 9,
      aim: { shape: 'circle', r: 62, range: 120 },
      use(p) {
        const t = G.aimPoint(p, 120, 60);
        const x = t.x;
        const y = t.y;
        ps(p, {
          shape: 'circle',
          x,
          y,
          r: 62,
          active: 2.5,
          tick: 0.2,
          dmg: 1.5,
          kb: -75,
          status: { slow: 0.5 },
          vis: 'magnet',
          sfx: 'gear',
        });
        for (let i = 0; i < 6; i++) G.later(p, 0.3 + i * 0.4, () => G.clearBullets(x, y, 40));
        G.later(p, 2.5, () => G.nova(p, x, y, 40, 34, { color: '#5ab8e8', sfx: 'zap', status: { stun: 0.8 } }));
      },
    },
    px => {
      px(3, 2, 3, 7, '#d0404a');
      px(8, 2, 3, 7, '#d0404a');
      px(3, 8, 8, 3, '#d0404a');
      px(3, 2, 3, 2, '#dfe6f0');
      px(8, 2, 3, 2, '#dfe6f0');
      px(6, 1, 2, 1, '#74e6f0');
      px(6, 5, 2, 1, '#74e6f0');
    },
  );
  VI(
    'tinker',
    'a2',
    'spring',
    {
      name: 'Springboard',
      desc: 'A charge under your own boots. Blasts what is near and throws you to safety.',
      cd: 7,
      aim: { shape: 'circle', r: 8, range: 130 },
      use(p) {
        G.nova(p, p.x, p.y, 40, 30, { color: '#ff9a3c', sfx: 'explode', kb: 200, status: { stun: 0.5 } });
        const t = dest(p, 130, -90);
        p.data.heat = 0;
        leap(p, t.x, t.y, 0.36, () => {
          G.castFx('h_thud', p.x, p.y);
          G.castSfx('stomp', p.x, p.y);
        });
      },
    },
    px => {
      for (let i = 0; i < 3; i++) px.line(2, 12 - i * 2, 7, 11 - i * 2, i & 1 ? '#a4adba' : '#dfe6f0');
      px(2, 5, 6, 1, '#f2c044');
      px(10, 2, 1, 6, '#fff');
      px(9, 3, 3, 1, '#fff');
      px(8, 4, 5, 1, '#fff');
    },
  );
  VI(
    'tinker',
    'ult',
    'crate',
    {
      name: 'Special Delivery',
      desc: 'A crate from the workshop, landing on someone. It opens into four sentries for 9s.',
      aim: { shape: 'circle', r: 44, range: 160, snap: true },
      use(p) {
        const t = G.aimPoint(p, 160, 70);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_cratefall', q.x, q.y, 0.6);
        ps(p, {
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 44,
          delay: 0.55,
          dmg: 80,
          kb: 200,
          status: { stun: 1.2 },
          style: 'blast',
          color: '#f2c044',
          isUlt: 1,
          sfx: 'explode',
        });
        G.later(p, 0.6, () => {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU + 0.78;
            const z = landing({ x: q.x, y: q.y }, q.x + cos(a) * 18, q.y + sin(a) * 15);
            G.addMinion(p, 'h_turret', z.x, z.y, 9, { shock: 1 });
          }
          G.shake(6);
        });
        G.castSfx('fall', q.x, q.y);
        ultLock(p, 7);
      },
    },
    px => {
      px(2, 5, 9, 8, '#a87444');
      px.line(3, 6, 10, 12, '#6e4528');
      px.line(10, 6, 3, 12, '#6e4528');
      px(2, 5, 9, 1, '#c99158');
      px(3, 1, 1, 3, '#fff');
      px(6, 0, 1, 4, '#fff');
      px(9, 1, 1, 3, '#fff');
    },
  );
  VI(
    'tinker',
    'ult',
    'clock',
    {
      name: 'Stop the Clock',
      desc: 'Everyone and every bullet inside a great dial runs down. 5s of very slow company.',
      aim: { shape: 'circle', r: 88, range: 150 },
      use(p) {
        const t = G.aimPoint(p, 150, 60);
        const x = t.x;
        const y = t.y;
        ps(p, {
          shape: 'circle',
          x,
          y,
          r: 88,
          active: 5,
          tick: 0.4,
          dmg: 13,
          status: { slow: 1.2 },
          vis: 'clock',
          isUlt: 1,
          sfx: 'bell',
        });
        ps(p, { shape: 'circle', x, y, r: 88, dmg: 10, status: { stun: 2 } });
        for (let i = 0; i < 25; i++) {
          G.later(p, i * 0.2, () => {
            if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, x, y) < 88)) G.clearBullets(x, y, 88);
          });
        }
        ultLock(p, 5);
      },
    },
    px => {
      px.disc(7, 7, 5.6, '#f2c044');
      px.disc(7, 7, 4.4, '#f8f0de');
      px(6, 4, 1, 4, '#4a2f26');
      px(6, 7, 4, 1, '#d0523e');
      px(6, 2, 1, 1, '#4a2f26');
      px(6, 11, 1, 1, '#4a2f26');
      px(2, 7, 1, 1, '#4a2f26');
      px(11, 7, 1, 1, '#4a2f26');
    },
  );

  // ───────── Chorister ─────────
  M.h_choir = {
    update(m, p, dt) {
      if (!p) {
        m.life = 0;
        return;
      }
      const a = p.aim + Math.PI + (m.data.i - 1) * 0.95;
      const k = 1 - Math.exp(-8 * dt);
      m.x += (p.x + cos(a) * 26 - m.x) * k;
      m.y += (p.y + sin(a) * 20 - m.y) * k;
      m.aim = p.aim;
    },
    draw(c, m) {
      G.draw(c, 'h_chorister_idle', m.t * 3 + m.data.i, m.x, m.y - 2 + sin(m.t * 3 + m.data.i) * 2, {
        flip: cos(m.aim) < 0,
        alpha: 0.42 * Math.min(1, m.t * 3, m.life * 2),
      });
    },
    end(m) {
      G.castFx('h_puff', m.x, m.y, { cols: ['#62dfe4', '#f8f6ff'] });
    },
  };
  M.h_fork = {
    r: 6,
    update(m, p, dt) {
      if (!p) return;
      if ((m.next == null ? (m.next = 0.5) : m.next) <= m.t) {
        m.next += 0.5;
        const s = (m.s = (m.s || 0) + 1);
        const big = s % 4 === 0;
        G.nova(p, m.x, m.y, 44, 4.5 * (big ? 1.6 : 1), {
          fx: 'h_notes',
          color: '#ffd860',
          kb: big ? 80 : 20,
          status: big ? { stun: 0.4 } : { slow: 0.5 },
        });
        song(p, G.inKey('h', s & 3), m.x, m.y);
      }
    },
    draw(c, m) {
      shade(c, m, 10);
      G.draw(c, 'h_bigfork', 0, m.x + sin(G.time * 60) * 0.6, m.y, { alpha: m.life < 1 && (m.t * 10) & 1 ? 0.4 : 1 });
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 6, { n: 4 });
    },
  };
  const ghosts = (p, o) => {
    if (o.x != null || o.mul < 0.5) return;
    for (const m of mine(p, 'h_choir')) {
      G.later(p, 0.03 + m.data.i * 0.03, () =>
        G.heroVolley(p, { mul: 0.38, x: m.x, y: m.y - 5, big: o.big, ghost: 1 }),
      );
    }
  };
  {
    const v = C.chorister.volley;
    C.chorister.volley = function (p, o) {
      v.call(this, p, o);
      ghosts(p, o);
    };
  }
  const sung = V => {
    const volley = (p, o) => {
      V(p, { mul: 1, ...o, big: !!o.big, sfx: o.sfx || G.inKey('h', 1) });
      ghosts(p, o);
    };
    return {
      volley,
      fire(p) {
        sing(p, volley);
      },
    };
  };
  VI(
    'chorister',
    'fire',
    'hymn',
    {
      name: 'Low Hymn',
      desc: 'Sing from the chest: a wide wave of sound that passes through everyone close by. The fourth note rolls out in every direction.',
      ...sung((p, o) => {
        const q = at(p, o);
        song(p, o.sfx);
        ps(p, {
          shape: 'cone',
          ...q,
          ang: p.aim,
          len: (o.big ? 62 : 76) * reach(p),
          arc: o.big ? 6.28 : 1.15,
          dmg: (o.big ? 24 : 13) * o.mul,
          kb: o.big ? 110 : 40,
          vis: 'hum',
          big: o.big ? 1 : 0,
        });
        mark(p.id);
      }),
    },
    px => {
      px(2, 6, 2, 3, '#ff9fc4');
      for (let i = 0; i < 3; i++) {
        for (let a = -1; a <= 1; a += 0.25) {
          px(3 + cos(a) * (4 + i * 3), 7 + sin(a) * (4 + i * 3), 1, 1, i === 2 ? '#ffd860' : '#62dfe4');
        }
      }
    },
  );
  VI(
    'chorister',
    'fire',
    'solo',
    {
      name: 'Solo',
      desc: 'One held note that flies straight and passes through everyone. It does not leap, but it hits harder.',
      ...sung((p, o) =>
        volley(
          p,
          {
            k: 'h_solo',
            s: o.big ? 230 : 260,
            life: 0.9,
            dmg: o.big ? 26 : 13,
            pierce: 3,
            kb: o.big ? 90 : 30,
            sx: o.big ? 1.4 : 1,
            r: o.big ? 8 : 6,
            sfx: o.sfx,
          },
          { mul: o.mul, x: o.x, y: o.y, m: 13, spread: 0.2 },
        ),
      ),
    },
    px => {
      px.disc(8, 7, 4, '#2c7f9e');
      px(9, 2, 1, 7, '#fff');
      px(10, 3, 2, 2, '#fff');
      px(6, 8, 4, 3, '#fff');
      px(1, 5, 3, 1, '#62dfe4');
      px(1, 9, 3, 1, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'a1',
    'lullaby',
    {
      name: 'Lullaby',
      desc: 'Sing a patch of the room to sleep: a long stun, then sluggishness. Heals you 1 if you have Harmony to spend.',
      cd: 10,
      aim: p => ({ shape: 'circle', r: 46 * reach(p), range: 140, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 140, 70);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 46 * reach(p),
          delay: 0.25,
          dmg: 26,
          status: { stun: 2, slow: 5 },
          vis: 'sleep',
        });
        if (p.data.harm >= 1 && p.hp < p.maxHp) {
          p.data.harm -= 1;
          G.healPlayer(p, 1);
        }
        song(p, G.inKey('a'));
      },
    },
    px => {
      px.disc(6, 7, 4.4, '#ffe9a0');
      px.disc(8, 5, 4, '#1c3450');
      px(8, 3, 3, 1, '#fff');
      px(9, 4, 1, 1, '#fff');
      px(8, 5, 3, 1, '#fff');
      px(11, 8, 2, 1, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'a1',
    'march',
    {
      name: 'Marching Song',
      desc: 'Everyone near you gains +30% damage and Haste for 3s, plus 1.5s for each Harmony spent.',
      cd: 14,
      aim: { shape: 'circle', r: 120, range: 0 },
      use(p) {
        const h = Math.floor(p.data.harm || 0);
        const d = 3 + h * 1.5;
        p.data.harm = (p.data.harm || 0) - h;
        for (const q of G.alive()) {
          if (G.dist(q.x, q.y, p.x, p.y) < 125) {
            G.buffPlayer(q, 'might', d);
            G.buffPlayer(q, 'haste', d);
          }
        }
        G.castFx('h_notes', p.x, p.y, { n: 12, r: 120, color: '#ff8a5a' });
        song(p, G.inKey('e'));
      },
    },
    px => {
      px(3, 2, 1, 11, '#bf8a32');
      px(4, 2, 7, 5, '#ff8a5a');
      px(4, 2, 7, 1, '#ffd0b0');
      px(6, 3, 1, 3, '#fff');
      px(6, 3, 3, 1, '#fff');
      px(5, 5, 2, 1, '#fff');
    },
  );
  VI(
    'chorister',
    'a2',
    'highc',
    {
      name: 'High C',
      desc: 'One perfect note down a line. Bullets in its path shatter, and foes reel.',
      cd: 7,
      aim: { shape: 'line', len: 180, w: 20, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y - 3,
          ang: p.aim,
          len: 180,
          w: 20,
          dmg: 36,
          kb: 140,
          status: { stun: 1 },
          vis: 'highc',
        });
        for (let d = 15; d < 180; d += 28) G.clearBullets(p.x + cos(p.aim) * d, p.y + sin(p.aim) * d, 17);
        song(p, G.tune(2, 0).sfx(1));
        G.shake(2);
      },
    },
    px => {
      px.line(1, 12, 12, 1, '#cb5f96', 4);
      px.line(1, 12, 12, 1, '#ff9fc4', 2);
      px.line(2, 11, 12, 1, '#fff');
      px(3, 3, 2, 2, '#62dfe4');
      px(10, 9, 2, 2, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'a2',
    'fork',
    {
      name: 'Tuning Fork',
      desc: 'Plant a fork that rings twice a second for 9s, hurting and slowing whatever is near.',
      cd: 12,
      aim: { shape: 'circle', r: 44, range: 120 },
      use(p) {
        const t = G.aimPoint(p, 120, 50);
        const q = landing(p, t.x, t.y);
        for (const m of mine(p, 'h_fork')) G.delMinion(m);
        G.addMinion(p, 'h_fork', q.x, q.y, 9);
        song(p, G.inKey('h', 0), q.x, q.y);
      },
    },
    px => {
      px(4, 1, 2, 7, '#ffd860');
      px(8, 1, 2, 7, '#bf8a32');
      px(4, 7, 6, 2, '#ffd860');
      px(6, 9, 2, 4, '#bf8a32');
      px(1, 3, 1, 4, '#62dfe4');
      px(12, 3, 1, 4, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'ult',
    'requiem',
    {
      name: 'Requiem',
      desc: 'For 6s the song pours out of you: foes near you are worn down, and allies near you heal 1 every 2s.',
      aim: self(92),
      use(p) {
        const r = 92 * reach(p);
        const f = 'p' + p.id;
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          active: 6,
          tick: 0.4,
          dmg: 17,
          kb: 0,
          status: { slow: 0.6 },
          follow: f,
          vis: 'requiem',
          isUlt: 1,
        });
        G.strike({
          team: 'a',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          active: 5.9,
          tick: 2,
          heal: 1,
          follow: f,
          style: 'none',
        });
        song(p, G.inKey('e'));
        ultLock(p, 6);
      },
    },
    px => {
      px.disc(7, 7, 5.6, '#2c7f9e');
      px.disc(7, 7, 4.2, '#1c3450');
      px(6, 3, 2, 8, '#ffd860');
      px(4, 5, 6, 2, '#ffd860');
    },
  );
  VI(
    'chorister',
    'ult',
    'choir',
    {
      name: 'The Whole Choir',
      desc: 'Three drowned choristers stand behind you for 9s and repeat every note you sing.',
      use(p) {
        for (const m of mine(p, 'h_choir')) G.delMinion(m);
        for (let i = 0; i < 3; i++) G.addMinion(p, 'h_choir', p.x, p.y, 9, { i });
        G.castFx('h_notes', p.x, p.y, { n: 12, r: 60 });
        G.clearBullets(p.x, p.y, 70);
        song(p, G.inKey('e'));
        ultLock(p, 7);
      },
    },
    px => {
      for (const [x, y, h] of [
        [2, 4, '#8088c8'],
        [9, 4, '#8088c8'],
        [5, 2, '#f8f6ff'],
      ]) {
        px(x, y, 3, 3, '#ff9fc4');
        px(x, y + 3, 3, 6, h);
        px(x + 1, y + 1, 1, 1, '#4a1c20');
      }
    },
  );
  // per-frame bits the variants need
  for (const [id, fn] of Object.entries({
    cinderwitch(p, dt) {
      const D = p.data;
      if (D.lm > 0) {
        D.lm -= dt;
        if (G.frame % 6 === 0) {
          for (let d = 20; d < 185; d += 30) {
            const x = p.x + cos(p.aim) * d;
            const y = p.y + sin(p.aim) * d;
            if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, x, y) < 18)) G.clearBullets(x, y, 18);
          }
        }
      }
    },
    falconer(p) {
      const D = p.data;
      if (G.time < (D.snatch || 0) && G.time > (D.snT || 0)) {
        let b = null;
        let bd = 46;
        for (const q of G.bullets) {
          if (q.team === 'e' && q.life > 0) {
            const d = G.dist(q.x, q.y, p.x, p.y);
            if (d < bd) {
              bd = d;
              b = q;
            }
          }
        }
        if (b) {
          D.snT = G.time + 0.12;
          G.clearBullets(b.x, b.y, 12);
          G.castFx('spark', b.x, b.y, { color: '#f0e4ba' });
        }
      } else if (D.snatch > G.time + 60) D.snatch = 0;
    },
  })) {
    const u = C[id].update;
    C[id].update = (p, dt) => {
      u(p, dt);
      fn(p, dt);
    };
  }
  {
    const k = C.shade.onKill;
    C.shade.onKill = (p, i) => {
      k(p, i);
      if (p.buffs.lightsout > 0 && G.time < p.data.loCap) p.buffs.lightsout += 0.5;
    };
  }
  G.heroKit = { kindle, heatUp, song, landing, reach, mine };
  /** everything a later file needs to add a hero (newcomers.js) */
  G.forge = {
    hoop,
    along,
    PAL,
    COL,
    BODY,
    EXTRA,
    BACK,
    build,
    W,
    C,
    M,
    VIS,
    FX,
    def,
    icon,
    VI,
    prim,
    at,
    bk,
    wp,
    wpn,
    volley,
    rate,
    thin,
    reach,
    fired,
    mark,
    landing,
    self,
    ps,
    mine,
    has,
    R_,
    ultLock,
    fnPart,
    plot,
    shade,
    eat,
    dest,
  };
  // ═════════ portraits (32×32) ═════════
  const port = (id, bg, fn) =>
    G.paint(
      'h_' + id + '_portrait',
      32,
      32,
      1,
      (px, f, c) => {
        px(0, 0, 32, 32, bg[0]);
        px.disc(16, 15, 14, bg[1]);
        px.disc(16, 14, 10, bg[2]);
        fn(px, PAL[id]);
        c.globalCompositeOperation = 'destination-in';
        px(1, 0, 30, 32, '#000');
      },
      { outline: false },
    );
  port('warden', ['#1b2238', '#26314e', '#334268'], (px, P) => {
    px(18, 1, 0, 0, P.c);
    px.ell(13, 5, 7, 4, P.C);
    px.ell(14, 4, 6, 3, P.c);
    px(12, 1, 5, 1, '#f0787a');
    px(5, 5, 4, 8, P.c);
    px(4, 8, 2, 7, P.C);
    px.ell(15, 33, 15, 10, P.k);
    px.ell(5, 28, 6, 6, P.d);
    px.ell(5, 27, 5, 5, P.m);
    px(2, 24, 4, 1, P.s);
    px.ell(26, 28, 6, 6, P.k);
    px.ell(26, 27, 5, 5, P.d);
    px(1, 29, 9, 1, P.g);
    px(22, 29, 9, 1, P.G);
    px(9, 25, 14, 7, P.m);
    px(16, 25, 7, 7, P.d);
    px(14, 26, 4, 5, P.g);
    px(16, 27, 2, 4, P.G);
    px(8, 7, 16, 17, P.d);
    px(9, 5, 14, 20, P.m);
    px(11, 4, 10, 2, P.s);
    px(9, 6, 5, 16, P.s);
    px(20, 7, 4, 17, P.d);
    px(8, 11, 16, 1, P.g);
    px(8, 12, 16, 5, P.k);
    px(10, 13, 5, 2, P.e);
    px(18, 13, 5, 2, P.e);
    px(11, 13, 2, 1, P.y);
    px(19, 13, 2, 1, P.y);
    px(8, 17, 16, 1, P.G);
    px(16, 5, 2, 6, P.g);
    px(16, 18, 2, 7, P.d);
    for (const y of [19, 21, 23]) {
      px(12, y, 3, 1, P.k);
      px(19, y, 3, 1, P.k);
    }
  });
  port('cinderwitch', ['#2a1222', '#47203a', '#6e2f3e'], (px, P) => {
    px.ell(16, 34, 12, 10, P.D);
    px.ell(14, 34, 9, 9, P.d);
    px(13, 25, 7, 3, P.r);
    px(14, 24, 5, 3, P.F);
    px.ell(8, 21, 5, 8, P.O);
    px.ell(24, 21, 5, 8, P.O);
    px.ell(8, 20, 4, 7, P.o);
    px.ell(23, 20, 4, 6, P.o);
    px.ell(16, 18, 7, 7, P.F);
    px.ell(15, 18, 7, 7, P.f);
    px(8, 13, 16, 3, P.o);
    px(9, 15, 3, 3, P.o);
    px(20, 15, 3, 2, P.O);
    px(11, 18, 3, 3, '#fff');
    px(18, 18, 3, 3, '#fff');
    px(12, 18, 2, 3, '#7a2f1c');
    px(19, 18, 2, 3, '#7a2f1c');
    px(12, 18, 1, 1, '#ffd860');
    px(19, 18, 1, 1, '#ffd860');
    px(10, 17, 4, 1, P.e);
    px(18, 16, 4, 1, P.e);
    px(14, 23, 4, 1, '#a8423a');
    px(18, 22, 1, 1, '#a8423a');
    px(10, 21, 2, 1, '#f0a080');
    px(20, 21, 2, 1, '#f0a080');
    px(15, 20, 1, 2, P.F);
    px.ell(16, 13, 15, 3, P.H);
    px.ell(15, 12, 14, 2, P.h);
    px(4, 11, 10, 1, P.l);
    for (let i = 0; i < 9; i++) {
      px(10 + i * 0.4 - (i > 6 ? 2 : 0), 10 - i, 13 - i * 1.1, 1, P.H);
      px(10 + i * 0.4 - (i > 6 ? 2 : 0), 10 - i, 9 - i * 0.8, 1, P.h);
      px(10 + i * 0.4 - (i > 6 ? 2 : 0), 10 - i, 2, 1, P.l);
    }
    px(10, 9, 13, 2, P.B);
    px(10, 9, 9, 1, P.b);
    px(7, 1, 5, 2, P.h);
    px(4, 1, 3, 3, P.B);
    px(5, 0, 2, 3, P.b);
    px(5, 1, 1, 1, '#fff2b0');
  });
  port('falconer', ['#132218', '#20402a', '#35623a'], (px, P) => {
    px.ell(16, 34, 15, 9, P.G);
    px.ell(13, 34, 12, 8, P.g);
    px(6, 25, 19, 5, P.C);
    px(6, 24, 16, 4, P.c);
    px(8, 28, 12, 1, P.C);
    px.disc(16, 15, 11, P.G);
    px.disc(15, 15, 10.4, P.g);
    px.ell(12, 8, 6, 3, P.l);
    px.ell(16, 18, 7.5, 8, P.F);
    px.ell(15, 18, 7.4, 8, P.f);
    px(8, 11, 15, 4, P.h);
    px(8, 14, 3, 5, P.h);
    px(20, 14, 3, 3, P.h);
    px(12, 11, 6, 1, '#8a5c36');
    px(11, 18, 3, 3, '#fff');
    px(18, 18, 3, 3, '#fff');
    px(12, 18, 2, 3, '#326039');
    px(19, 18, 2, 3, '#326039');
    px(12, 18, 1, 1, '#d8f0b0');
    px(19, 18, 1, 1, '#d8f0b0');
    px(10, 16, 4, 1, P.h);
    px(18, 16, 4, 1, P.h);
    px(15, 20, 2, 2, P.F);
    px(13, 23, 5, 1, '#9a4a3a');
    for (const [x, y] of [
      [10, 21],
      [12, 22],
      [19, 21],
      [21, 22],
    ])
      px(x, y, 1, 1, P.F);
    px(3, 2, 3, 9, P.R);
    px(4, 1, 3, 10, P.r);
    px(5, 3, 1, 8, '#ffb090');
    px(5, 10, 4, 2, P.b);
    px.ell(26, 22, 5, 5, '#8a5c36');
    px.ell(26, 24, 3, 4, P.c);
    px.disc(25, 16, 3.4, '#a87444');
    px(23, 17, 4, 2, P.c);
    px(23, 15, 2, 2, '#111');
    px(23, 15, 1, 1, '#fff');
    px(20, 17, 3, 1, '#f2c044');
    px(20, 18, 2, 1, '#ad7822');
    px(29, 21, 2, 6, '#543622');
  });
  port('shade', ['#120d22', '#221a42', '#3a2a5e'], (px, P) => {
    px.ell(16, 35, 11, 10, P.P);
    px.ell(14, 35, 8, 9, P.p);
    px(5, 1, 3, 9, P.l);
    px(6, 3, 4, 8, P.p);
    px(24, 1, 3, 9, P.P);
    px(22, 3, 4, 8, P.p);
    px(7, 5, 2, 5, P.S);
    px(24, 5, 1, 5, P.S);
    px.ell(16, 15, 11, 10, P.P);
    px.ell(15, 14, 10.4, 9.6, P.p);
    px.ell(12, 8, 5, 2, P.l);
    px.ell(16, 17, 8.4, 7, P.k);
    px(10, 15, 5, 3, P.e);
    px(18, 15, 5, 3, P.e);
    px(10, 14, 2, 1, P.k);
    px(9, 15, 1, 1, P.k);
    px(14, 15, 1, 1, P.k);
    px(18, 15, 1, 1, P.k);
    px(12, 15, 1, 3, '#7a4a10');
    px(20, 15, 1, 3, '#7a4a10');
    px(10, 17, 1, 1, '#ffb03a');
    px(22, 17, 1, 1, '#ffb03a');
    px.ell(16, 24, 11, 4, P.S);
    px.ell(15, 23, 10.5, 3, P.s);
    px(8, 22, 9, 1, '#ff8ac6');
    px(0, 23, 7, 3, P.s);
    px(0, 25, 6, 1, P.S);
    px(0, 28, 5, 2, P.S);
    px(4, 26, 4, 3, P.S);
    px.line(21, 31, 28, 22, '#dfe4ff', 2);
    px(20, 29, 4, 1, '#f0c255');
  });
  port('tinker', ['#2a1c12', '#4a3018', '#6e4a22'], (px, P) => {
    px(1, 14, 8, 18, P.M);
    px(1, 14, 6, 17, P.m);
    px(1, 18, 8, 1, P.Y);
    px(1, 24, 8, 1, P.Y);
    px(3, 7, 3, 7, P.M);
    px(2, 6, 5, 2, P.m);
    px.disc(4, 3, 2.4, '#b8c4d0');
    px.disc(7, 2, 1.6, '#8a93a4');
    px.ell(17, 35, 13, 9, P.R);
    px.ell(15, 35, 11, 8, P.r);
    px(13, 27, 2, 5, P.b);
    px(21, 27, 2, 5, P.B);
    px.ell(17, 17, 10, 9, P.W);
    px.ell(16, 17, 9.6, 9, P.w);
    px(9, 12, 16, 10, P.f);
    px(20, 12, 5, 10, P.F);
    px.ell(17, 25, 9, 5, P.W);
    px.ell(16, 24, 8.6, 5, P.w);
    px(9, 22, 14, 2, P.w);
    px(15, 19, 4, 3, P.F);
    px(14, 19, 4, 2, '#f0b484');
    px(14, 25, 5, 1, '#8a4a3a');
    px(7, 13, 20, 4, P.B);
    px.disc(12, 15, 4.4, P.Y);
    px.disc(22, 15, 4.4, P.Y);
    px.disc(12, 15, 3.3, P.K);
    px.disc(22, 15, 3.3, P.K);
    px.disc(12, 14, 2.2, P.k);
    px.disc(22, 14, 2.2, P.k);
    px(10, 13, 2, 1, '#fff');
    px(20, 13, 2, 1, '#fff');
    px.ell(16, 8, 10, 6, P.Y);
    px.ell(15, 7, 9.4, 5.4, P.y);
    px(4, 9, 25, 2, P.Y);
    px(5, 9, 18, 1, P.y);
    px(9, 4, 5, 1, '#fff2b0');
    px(15, 1, 3, 8, '#ffe08a');
    px.disc(16, 7, 1.6, '#fff');
  });
  port('chorister', ['#12243a', '#1f4260', '#34708c'], (px, P) => {
    px.ell(16, 35, 14, 9, P.W);
    px.ell(14, 35, 12, 9, P.w);
    px(14, 26, 5, 6, P.c);
    px(17, 26, 2, 6, P.C);
    px(9, 25, 14, 2, P.g);
    px(16, 26, 7, 1, P.G);
    px(6, 29, 2, 3, P.v);
    px(24, 29, 2, 3, P.v);
    px.disc(16, 15, 10.6, P.H);
    px.disc(15, 14, 10, P.h);
    px(5, 14, 5, 11, P.h);
    px(22, 14, 5, 11, P.H);
    px.ell(16, 18, 7, 7, P.F);
    px.ell(15, 18, 7, 7, P.f);
    px(8, 9, 15, 5, P.h);
    px(8, 13, 4, 2, P.h);
    px(10, 6, 7, 1, '#ffd0e2');
    px(10, 18, 4, 1, P.e);
    px(18, 18, 4, 1, P.e);
    px(10, 19, 1, 1, P.e);
    px(21, 19, 1, 1, P.e);
    px(11, 17, 2, 1, P.e);
    px(19, 17, 2, 1, P.e);
    px(10, 21, 2, 1, '#e07a7a');
    px(20, 21, 2, 1, '#e07a7a');
    px(14, 21, 4, 3, '#4a1c20');
    px(15, 23, 2, 1, '#e07a7a');
    px(15, 19, 2, 1, P.F);
    px(9, 1, 2, 7, P.g);
    px(20, 1, 2, 7, P.G);
    px(9, 7, 13, 2, P.g);
    px(16, 8, 6, 1, P.G);
    px(14, 6, 3, 4, P.c);
    px(14, 6, 1, 2, '#fff');
    px(9, 1, 1, 2, '#fff');
    px(27, 8, 1, 6, '#fff');
    px(25, 13, 3, 2, '#fff');
    px(28, 9, 1, 2, '#fff');
    px(3, 5, 1, 5, P.c);
    px(1, 9, 3, 2, P.c);
  });
  G.forge.port = port;
}
