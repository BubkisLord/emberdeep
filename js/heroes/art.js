// Heroes — palettes, bodies, weapons and bullets.
'use strict';
{
  const kit = (G.kits.heroes = {});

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

  // used by the other files of this group
  Object.assign(kit, { PAL, COL, BODY, EXTRA, build, wp, bk });
}
