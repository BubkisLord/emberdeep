// heroes.js — the six playable heroes: art, kits, player buffs.
// Extra hooks beyond the engine contract, available to relics (owner machine only):
//   onFire(p,info)      after every primary attack      rateMod(p,mul)->mul   attack-speed multiplier
// Helpers exported for relics.js: G.later(p,sec,fn), G.aimPoint(p,max,def), G.heroVolley(p,opts), G.nova(p,x,y,r,dmg,o)
'use strict';
{
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, sg = v => v < 0 ? -1 : 1;
// ═════════ palettes ═════════
const PAL = {
  warden: { s: '#c6d4e0', m: '#8599b0', d: '#55678a', k: '#2c3654', g: '#f0c255', G: '#a8762a', e: '#ffb04a', y: '#ffe9a0', c: '#c23f46', C: '#7a2538' },
  cinderwitch: { l: '#9a55a4', h: '#66357a', H: '#40204f', b: '#ffae45', B: '#c8602c', o: '#ee6a2c', O: '#a83a28', f: '#f6cfa6', F: '#cf946f', e: '#2a1420', d: '#94395a', D: '#5c2140', r: '#ffc45e', k: '#2b1830' },
  falconer: { l: '#93c95f', g: '#569447', G: '#326039', f: '#eab98c', F: '#b98058', e: '#1e1a18', c: '#f0e4ba', C: '#bfa678', b: '#8a5c36', B: '#543622', r: '#ea5140', R: '#9c2c38', h: '#5a3322' },
  shade: { l: '#7166b8', p: '#463d78', P: '#2a234e', k: '#151026', e: '#ffe45a', s: '#ee4ca4', S: '#9e2874', g: '#a5abcc' },
  tinker: { y: '#f2c044', Y: '#ad7822', w: '#f8f0de', W: '#c6b292', f: '#df9f6e', F: '#a96b48', k: '#74e6f0', K: '#2c7f9e', b: '#7a5136', B: '#4a2f26', r: '#d0523e', R: '#8c3036', m: '#a4adba', M: '#5e6778', n: '#fff' },
  chorister: { w: '#f8f6ff', W: '#bfc0e6', v: '#8088c8', c: '#62dfe4', C: '#2c9ab4', h: '#ff9fc4', H: '#cb5f96', f: '#b0713f', F: '#7e4a2a', g: '#ffd860', G: '#bf8a32', e: '#241420' },
};
const COL = { warden: '#8fb4d8', cinderwitch: '#ff8a3c', falconer: '#8ccf5a', shade: '#ee4ca4', tinker: '#f2c044', chorister: '#62dfe4' };
const blit = (px, rows, pal, X, Y, lean = 0) => { const H = rows.length; for (let j = 0; j < H; j++) { const o = Math.round((H - j) * lean); for (let i = 0; i < rows[j].length; i++) { const c = pal[rows[j][i]]; if (c) px(X + i + o, Y + j, 1, 1, c); } } };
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
for (const k in BODY) BODY[k] = BODY[k].trim().length ? BODY[k].replace(/^\n/, '').split('\n') : [];
// legs: f = run frame 0..3, or -1 standing
const legs = (px, f, y, a, b, foot, w = 2, gap = 3, h = 3, X = 12) => {
  const L = [[-gap, 0], [gap - w, 0]]; let ha = h, hb = h;
  if (f === 0) { L[0] = [-gap - 2, -1]; L[1] = [gap - w + 2, 0]; ha = h; } else if (f === 1) { L[0] = [-gap + 1, 0]; hb = h - 1; L[1] = [gap - w - 1, 0]; } else if (f === 2) { L[0] = [-gap + 3, 0]; L[1] = [gap - w - 3 - 0, -1]; } else if (f === 3) { ha = h - 1; L[0] = [-gap + 1, 0]; L[1] = [gap - w - 1, 0]; }
  px(X + L[1][0], y + L[1][1], w, hb, b); px(X + L[1][0], y + L[1][1] + hb - 1, w + 1, 1, foot); px(X + L[0][0], y + L[0][1], w, ha, a); px(X + L[0][0], y + L[0][1] + ha - 1, w + 1, 1, foot);
};
// secondary motion drawn behind / before the body. s:'idle'|'run'|'dash', f frame, y body top
const EXTRA = {
  warden: { leg: ['m', 'd', 'k', 3, 4], back(px, P, s, f, y) { const w = s === 'run' ? [0, 1, 2, 1][f] : s === 'dash' ? 4 : f; px(5 - w, y + 8, 4 + w, 5, P.C); px(6 - w, y + 9, 3, 6 - (s === 'dash' ? 3 : 0), P.c); px(5 - w, y + 13, 3, 2, P.C); }, front(px, P, s, f, y) { const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? 2 : f; px(9 - w, y - 2, 5, 2, P.c); px(7 - w, y - 1, 3, 3, P.c); px(6 - w, y + 1, 2, 3, P.C); px(12 - w, y - 2, 2, 1, '#f0787a'); } },
  cinderwitch: { leg: ['k', 'k', 'k', 2, 3, 2], front(px, P, s, f, y) { const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? -1 : f; if (s === 'dash') { px(3 - f, y, 2, 1, '#ff9a3c'); px(1 - f * 0, y + 2, 1, 1, P.B); } px(9 - w, y - 1, 3, 2, P.h); px(7 - w, y, 3, 2, P.H); px(6 - w, y - 1 + (f & 1), 2, 2, P.b); px(6 - w, y - 1 + (f & 1), 1, 1, '#fff2b0'); } },
  falconer: { leg: ['b', 'B', 'B', 2, 3], back(px, P, s, f, y) { const w = s === 'run' ? [1, 2, 3, 2][f] : s === 'dash' ? 4 : f; for (let i = 0; i < 4; i++) { px(4 - w + i * 2, y + 9 + (i % 2), 3, 5 - (i ? 0 : 1), i % 2 ? P.G : P.g); px(5 - w + i * 2, y + 14 + (i % 2) - (i ? 0 : 1), 1, 1, P.c); } }, front(px, P, s, f, y) { const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? 2 : f; px(7, y + 1, 2, 2, P.r); px(5 - w, y - 1, 3, 3, P.r); px(3 - w, y - 3, 3, 3, P.r); px(2 - w, y - 4, 2, 2, P.R); px(4 - w, y - 2, 1, 1, '#ffb090'); } },
  shade: { leg: ['p', 'P', 'k', 2, 3], back(px, P, s, f, y) { const A = s === 'run' ? [[0, 1, 0, -1], [1, 0, -1, 0], [0, -1, 0, 1], [-1, 0, 1, 0]][f] : s === 'dash' ? [0, 0, 1, 0] : f ? [0, 1, 1, 2] : [0, 0, 1, 1], ln = s === 'idle' ? 1 : 2, dr = s === 'idle' ? 2 : 0; for (let i = 0; i < 4; i++) { px(8 - ln * (i + 1) - (s === 'idle' ? 1 : 0), y + 8 + i * dr + A[i], ln + 1, 2, i > 2 ? P.S : P.s); px(8 - ln * (i + 1) - 1, y + 10 + i * dr + A[(i + 1) & 3], ln + 1, 1, P.S); } } },
  tinker: { leg: ['b', 'B', 'B', 3, 4, 3], back(px, P, s, f, y) { const w = s === 'run' && f & 1 ? 1 : 0; px(3, y + 5 + w, 6, 8, P.M); px(3, y + 5 + w, 5, 7, P.m); px(3, y + 7 + w, 6, 1, P.Y); px(3, y + 10 + w, 6, 1, P.Y); px(3, y + 1 + w, 2, 4, P.M); px(2, y + w, 4, 1, P.m); px(4, y + 8 + w, 2, 2, f & 1 ? '#ff8a4a' : '#ffd84a'); }, front(px, P, s, f, y) { px(11, y - 1, 2, 1, P.n); } },
  chorister: { leg: ['G', 'G', 'G', 2, 3, 1], back(px, P, s, f, y) { const w = s === 'run' ? [1, 2, 2, 1][f] : s === 'dash' ? 5 : f; px(5 - w, y + 11, 4 + w, 2, P.c); px(3 - w, y + 12, 4 + (w > 3 ? 3 : 0), 3, P.C); px(2 - w, y + 14, 2, 2, P.c); } },
};
for (const id in BODY) {
  const P = PAL[id], B = BODY[id], X = EXTRA[id], [la, lb, lf, lw, lg, lh = 3] = X.leg, W = Math.max(...B.map(r => r.length)), x0 = 12 - (W >> 1), base = 23 - lh - B.length;
  const fr = (nm, n, fn) => G.paint('h_' + id + '_' + nm, 26, 24, n, fn, { ox: 13, oy: 23 });
  const one = (px, s, f, dy, lean, lf2) => { if (X.back) X.back(px, P, s, f, base + dy); legs(px, lf2, 23 - lh, P[la], P[lb], P[lf], lw, lg, lh); blit(px, B, P, x0, base + dy, lean); if (X.front) X.front(px, P, s, f, base + dy); };
  fr('idle', 2, (px, f) => one(px, 'idle', f, f, 0, -1));
  fr('run', 4, (px, f) => one(px, 'run', f, f & 1 ? -1 : 0, .06, f));
  fr('dash', 2, (px, f) => one(px, 'dash', f, 1, .22, 0));
}
// falconer rolls: a tucked feathery ball
G.paint('h_falconer_roll', 16, 16, 4, (px, f, c) => { const P = PAL.falconer; c.translate(8, 8); c.rotate(f * Math.PI / 2); c.translate(-8, -8); px.disc(8, 8, 6.4, P.G); px.disc(7, 7, 5.2, P.g); px(3, 4, 4, 2, P.l); px(8, 5, 4, 4, P.f); px(10, 6, 1, 2, P.e); px(5, 10, 7, 2, P.c); px(3, 8, 2, 4, P.b); px(11, 11, 2, 2, P.B); px(1, 2, 3, 3, P.r); }, { oy: 13 });
G.paint('h_mech', 30, 28, 4, (px, f) => { const P = PAL.tinker, b = f & 1 ? 0 : 1, l = [2, 0, -2, 0][f]; for (const [x, d, c, e] of [[17, l, P.M, '#3c4454'], [8, -l, P.m, P.M]]) { px(x + d, 20, 5, 6, c); px(x + d - 1, 25, 8, 3, e); px(x + d, 22, 5, 1, P.Y); } px(4, 9 + b, 21, 12, P.Y); px(4, 8 + b, 20, 11, P.y); px(6, 7 + b, 17, 1, '#ffe08a'); px(4, 18 + b, 21, 2, '#7a4f1c'); px(8, 9 + b, 13, 8, '#23405a'); px(9, 9 + b, 11, 7, P.K); px(10, 9 + b, 4, 1, P.k); px(11, 11 + b, 7, 5, P.f); px(11, 10 + b, 7, 2, P.w); px(12, 12 + b, 2, 2, P.k); px(15, 12 + b, 2, 2, P.k); px(11, 14 + b, 7, 2, P.w); px(9, 3 + b, 11, 4, P.y); px(8, 6 + b, 13, 1, P.Y); px(11, 4 + b, 2, 1, '#fff'); px(1, 10 + b, 5, 7, P.m); px(1, 15 + b, 5, 2, P.M); px(23, 10 + b, 5, 7, P.M); for (const x of [5, 22]) px(x, 19 + b, 1, 1, '#ffe08a'); px(2, 4 + b, 2, 6, P.M); px(1, 3 + b, 4, 1, f & 1 ? '#ff8a4a' : '#889'); }, { ox: 16, oy: 28 });
// ═════════ weapons (drawn pointing right; origin = grip) ═════════
const wp = (n, w, h, k, fn, ox, oy) => G.paint('h_w_' + n, w, h, k, fn, { ox: ox + 1, oy: oy + 1 });
wp('maul', 23, 11, 1, px => { px(0, 5, 17, 2, '#8a5c36'); px(0, 6, 17, 1, '#543622'); px(1, 5, 2, 2, '#f0c255'); px(15, 0, 7, 11, '#55678a'); px(15, 0, 6, 10, '#8599b0'); px(16, 0, 2, 9, '#c6d4e0'); px(14, 4, 9, 3, '#f0c255'); px(14, 6, 9, 1, '#a8762a'); px(21, 1, 1, 9, '#2c3654'); }, 4, 5);
G.paint('h_w_door', 12, 18, 1, px => { px(2, 0, 8, 1, '#a87444'); px(1, 1, 10, 17, '#6e4528'); px(0, 3, 12, 15, '#6e4528'); px(1, 3, 10, 14, '#a87444'); px(2, 1, 8, 2, '#a87444'); px(2, 3, 1, 14, '#c99158'); for (const x of [4, 8]) px(x, 2, 1, 15, '#7e5232'); px(0, 5, 12, 2, '#8599b0'); px(0, 13, 12, 2, '#8599b0'); px(0, 6, 12, 1, '#55678a'); px(0, 14, 12, 1, '#55678a'); px(8, 9, 2, 2, '#ffd860'); px(4, 8, 3, 1, '#2c1a14'); px(3, 0, 6, 1, '#c99158'); }, {});
wp('match', 23, 9, 3, (px, f) => { px(0, 4, 17, 1, '#e8c890'); px(0, 5, 17, 1, '#a87e4c'); px(16, 3, 4, 4, '#3a2020'); px(16, 3, 3, 2, '#c23f36'); const h = [[18, 1, 3], [19, 0, 3], [18, 0, 4]][f]; px(17, 1, 5, 6, '#c8602c'); px(h[0], h[1], h[2], 6, '#ff9a3c'); px(18, 3, 3, 3, '#ffe08a'); px(19, 4, 1, 1, '#fff'); }, 5, 4);
wp('bow', 16, 21, 3, (px, f) => { const b = f; for (let i = 0; i <= 10; i++) { const u = i / 10, x = 9 - u * u * (6 + b); px(x, 10 - i, 2, 1, i > 8 ? '#f0c255' : '#c08048'); px(x, 10 + i, 2, 1, i > 8 ? '#f0c255' : '#8a5c36'); } px(9, 8, 3, 5, '#543622'); px(9, 8, 3, 1, '#f0e4ba'); const sx = [4, 2, 0][f], tx = 9 - 6 - b + 1; px.line(tx, 0, sx, 10, '#f0e4ba'); px.line(sx, 10, tx, 20, '#f0e4ba'); if (f) { px(sx, 10, 14 - sx, 1, '#f8f0de'); px(sx, 9, 2, 3, '#ea5140'); px(13, 9, 2, 3, '#dfe8f0'); } }, 3, 10);
wp('dagger', 11, 5, 1, px => { px(0, 2, 3, 1, '#9e2874'); px(3, 0, 1, 5, '#f0c255'); px(4, 1, 5, 2, '#dfe4ff'); px(4, 3, 5, 1, '#7a80a8'); px(9, 2, 2, 1, '#fff'); }, 1, 2);
wp('nailgun', 17, 10, 2, (px, f) => { px(3, 5, 3, 5, '#7a5136'); px(3, 9, 3, 1, '#4a2f26'); px(1, 1, 11, 5, f ? '#a8402c' : '#ad7822'); px(1, 1, 10, 3, f ? '#ff8a4a' : '#f2c044'); px(2, 1, 5, 1, '#ffe9a0'); px(11, 2, 5, 3, '#5e6778'); px(11, 2, 5, 1, '#a4adba'); px(8, 5, 3, 4, '#5e6778'); px(4, 3, 2, 1, '#2c7f9e'); }, 4, 5);
wp('fork', 21, 9, 1, px => { px(0, 4, 11, 1, '#ffd860'); px(0, 5, 11, 1, '#bf8a32'); px(3, 3, 2, 3, '#62dfe4'); px(10, 1, 2, 7, '#bf8a32'); px(10, 1, 2, 5, '#ffd860'); px(12, 1, 9, 2, '#ffd860'); px(12, 2, 9, 1, '#bf8a32'); px(12, 6, 9, 2, '#ffd860'); px(12, 7, 9, 1, '#bf8a32'); px(19, 1, 2, 1, '#fff'); px(19, 6, 2, 1, '#fff'); }, 5, 4);
// ═════════ bullets, pets, gadgets ═════════
const bk = (id, w, h, n, fn, o) => { G.paint('h_b_' + id, w, h, n, fn, { outline: false, ...(o.so || {}) }); delete o.so; G.bulletKinds['h_' + id] = { sprite: 'h_b_' + id, ...o }; };
bk('bolt', 11, 7, 3, (px, f) => { px(0, 3, 4, 1, '#66357a'); px(1 + f % 2, 2, 5, 3, '#8c3a44'); px(4, 1, 5, 5, '#b4522c'); px(5, 2, 4, 3, '#e08a44'); px(6, 3, 3, 1, '#f6cf90'); px(2, f === 1 ? 1 : 5, 2, 1, '#8c3a44'); }, { r: 3.5, orient: true, trail: '#8c3a44', fps: 14 });
bk('arrow', 13, 5, 1, px => { px(1, 2, 9, 1, '#c9b083'); px(0, 1, 3, 1, '#569447'); px(0, 3, 3, 1, '#326039'); px(9, 1, 2, 3, '#a5b6c4'); px(11, 2, 2, 1, '#dfe8f0'); }, { r: 3, orient: true });
bk('arrow2', 17, 7, 2, (px, f) => { px(0, 3, 5, 1, '#4f9a7a'); px(3, 3, 10, 1, '#d8f0b0'); px(2 - f, 2, 4, 1, '#93c95f'); px(2 - f, 4, 4, 1, '#569447'); px(11, 1, 3, 5, '#6ac08a'); px(12, 2, 3, 3, '#e6ffd0'); px(15, 3, 2, 1, '#fff'); }, { r: 4, orient: true, trail: '#6ac08a' });
bk('dagger', 10, 5, 1, px => { px(0, 2, 3, 1, '#9e2874'); px(3, 1, 1, 3, '#ee4ca4'); px(4, 1, 4, 3, '#7f86b8'); px(4, 2, 6, 1, '#dfe4ff'); }, { r: 3, orient: true });
bk('nail', 8, 3, 1, px => { px(0, 0, 1, 3, '#8a93a4'); px(1, 1, 5, 1, '#c2cad6'); px(6, 1, 2, 1, '#eef2f6'); }, { r: 2.5, orient: true });
bk('nailhot', 9, 3, 1, px => { px(0, 1, 3, 1, '#8c3a34'); px(2, 0, 1, 3, '#b45034'); px(3, 1, 4, 1, '#e08a54'); px(7, 1, 2, 1, '#f6d8a0'); }, { r: 2.5, orient: true, trail: '#8c3a34' });
bk('rocket', 12, 7, 2, (px, f) => { px(0, 2 + f, 3, 2, '#c8602c'); px(2, 1, 2, 5, '#5e6778'); px(4, 2, 5, 3, '#a4adba'); px(4, 4, 5, 1, '#5e6778'); px(9, 2, 2, 3, '#d0523e'); px(11, 3, 1, 1, '#ff9a8a'); }, { r: 4, orient: true, trail: '#889' });
const NOTE = (px, c, d, two) => { if (two) { px(2, 1, 7, 2, c); px(2, 1, 1, 7, c); px(8, 1, 1, 6, c); px(0, 6, 3, 3, d); px(1, 6, 2, 2, c); px(6, 5, 3, 3, d); px(7, 5, 2, 2, c); } else { px(5, 0, 1, 7, c); px(6, 1, 2, 2, c); px(7, 3, 1, 1, d); px(2, 6, 4, 3, d); px(3, 6, 3, 2, c); } };
bk('note', 10, 10, 2, (px, f) => { NOTE(px, '#62dfe4', '#2c7f9e', f); }, { r: 4, trail: '#2c7f9e', fps: 3 });
bk('chord', 14, 14, 2, (px, f) => { px.disc(7, 7, 6.4, '#3a4a90'); px.disc(7, 7, 5.2 + f * .3, '#6a78c8'); px(4, 3, 7, 2, '#f8f6ff'); px(4, 3, 1, 6, '#f8f6ff'); px(10, 3, 1, 5, '#f8f6ff'); px(2, 8, 3, 3, '#f8f6ff'); px(8, 7, 3, 3, '#f8f6ff'); }, { r: 6, trail: '#8088c8', fps: 6 });
bk('wave', 9, 21, 2, (px, f) => { for (let i = -10; i <= 10; i++) { const u = 1 - i * i / 100; const x = 7 * Math.sqrt(Math.max(0, u)), t = 1 + u * 3; px(x - t + 1, 10 + i, t, 1, '#5f7fa8'); px(x, 10 + i, 1, 1, f ? '#dff0ff' : '#a8cbe8'); } }, { r: 8, orient: true });
G.paint('h_falcon', 18, 13, 4, (px, f) => { const w = [0, 2, 5, 2][f], wy = [0, 2, 6, 3][f]; px(4, 6, 9, 3, '#8a5c36'); px(5, 7, 8, 2, '#f0e4ba'); px(0, 6, 5, 2, '#543622'); px(1, 7, 4, 1, '#8a5c36'); px(12, 4, 4, 4, '#a87444'); px(13, 6, 3, 2, '#f0e4ba'); px(14, 5, 1, 1, '#1e1a18'); px(16, 6, 2, 1, '#f2c044'); px(16, 7, 1, 1, '#ad7822'); for (let i = 0; i < 5; i++) { const y = f === 2 ? 7 + i : 6 - (5 - i) * (f ? .5 : 1.1) + (f ? 1 : 0); px(5 + (i > 2 ? i - 2 : 0), f === 2 ? 7 + i : 1 + i + (f ? 2 : 0), 6 - (i >> 1), 1, i & 1 ? '#a87444' : '#6e4528'); } }, {});
G.paint('h_turret', 13, 13, 2, (px, f) => { px(1, 10, 3, 3, '#5e6778'); px(9, 10, 3, 3, '#5e6778'); px(5, 9, 3, 4, '#3c4454'); px(2, 8, 9, 2, '#a4adba'); px(3, 3, 7, 6, '#ad7822'); px(3, 3, 6, 5, '#f2c044'); px(4, 3, 3, 1, '#ffe9a0'); px(6, 0, 1, 3, '#5e6778'); px(5, 0, 3, 1, f ? '#7dff9a' : '#2c7f5e'); }, { oy: 12 });
wp('barrel', 9, 5, 1, px => { px(0, 1, 8, 3, '#5e6778'); px(0, 1, 8, 1, '#a4adba'); px(7, 0, 2, 5, '#3c4454'); }, 1, 2);
G.paint('h_mine', 13, 9, 2, (px, f) => { px.ell(6, 6, 6, 3, '#3c4454'); px.ell(6, 5, 5, 3, '#5e6778'); px(3, 3, 5, 1, '#a4adba'); px(5, 1, 3, 3, f ? '#74e6f0' : '#2c7f9e'); px(6, 0, 1, 2, f ? '#fff' : '#74e6f0'); }, {});
G.paint('h_caltrop', 7, 6, 1, px => { px(3, 0, 1, 5, '#cfd8e2'); px(1, 3, 5, 1, '#8a93a4'); px(0, 5, 2, 1, '#8a93a4'); px(5, 5, 2, 1, '#5e6778'); px(2, 4, 3, 1, '#a4adba'); }, {});
G.paint('h_meteor', 18, 18, 2, (px, f) => { px.line(17, 0, 9, 9, '#c8602c', 6 - f); px.line(16, 2, 9, 9, '#ff9a3c', 4); px.disc(7, 11, 6, '#40204f'); px.disc(6, 10, 4.5, '#8c3a44'); px(4, 8, 3, 2, '#ffae45'); px(7, 12, 3, 2, '#ff9a3c'); px(3, 12, 2, 1, '#ffe08a'); }, { ox: 7, oy: 12 });

// ═════════ shared helpers ═════════
const atk = {}; // playerId -> {t: G.time of last attack, n: count, heavy}
const mark = (pid, h) => { const a = atk[pid] || (atk[pid] = { t: -9, n: 0 }); if (G.time - a.t > .02) a.n++; a.t = G.time; a.h = h || 0; };
const VIS = {}; // local visuals attached to strikes via spec field `vis` (no extra network messages)
{ const os = G.rpc.strike, ob = G.rpc.shot; G.rpc.strike = s => { os(s); if (s.vis && VIS[s.vis]) { if (s.team === 'p' && /slash/.test(s.vis)) mark(s.pid, s.big); VIS[s.vis](s); } }; G.rpc.shot = (t, b) => { ob(t, b); if (t === 'p') mark(b.pid); }; }
/** run fn after sec on the owner's machine (dropped on floor change) */
G.later = (p, sec, fn) => { (p.data.q = p.data.q || []).push({ t: G.time + sec, fn }); };
G.on('floor', () => { for (const p of G.players) { p.data.q = []; p.data.chain = null; p.data.charge = 0; p.data.dome = null; if (p.stealth && p.local) p.stealth = false; } });
const rate = p => { const r = p.stats.rate * G.hook(p, 'rateMod', 1); return r > 1.6 ? 1.6 + (r - 1.6) * .5 : r; }; // attack speed: diminishing returns past +60%
/** extra projectiles thin the volley: each adds 55% of a shot's damage, not 100% */
const thin = (n, x) => x > 0 ? (n + .55 * x) / (n + x) : 1;
const reach = p => 1 + (p.stats.range - 1) * .5 + (p.stats.size - 1) * .5;
const fired = (p, info = {}) => { G.hook(p, 'onFire', info); };
/** best aimed-at enemy: {x,y,e}. Without one: a point `def` px along the aim that is not inside a wall */
G.aimPoint = (p, max = 140, def = 80, arc = .5) => {
  if (p.aimPt) return p.aimPt;   // the player confirmed a target
  let b = null, bs = 1e9; for (const e of G.enemyList) { if (e.dead || e.flags & 32 || e.spawnT > 0) continue; const d = G.dist(p.x, p.y, e.x, e.y); if (d > max + e.r) continue; const q = abs(G.angDiff(p.aim, G.ang(p.x, p.y, e.x, e.y))); if (q > arc + e.r / Math.max(d, 10)) continue; const s = d * (1 + q * 2); if (s < bs && G.los(p.x, p.y, e.x, e.y)) { bs = s; b = e; } }
  if (b) return { x: b.x, y: b.y, e: b }; let d = 8; for (; d < def; d += 6) if (!G.shootable(G.tileAt(p.x + cos(p.aim) * (d + 6), p.y + sin(p.aim) * (d + 6)))) break; return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d, e: null };
};
/** hook-free area damage + ring visual. o:{style colour, status, kb, ult} */
G.nova = (p, x, y, r, dmg, o = {}) => { G.castFx(o.fx || 'blast', x, y, { r, color: o.color }); if (o.sfx) G.castSfx(o.sfx, x, y); for (const e of G.enemiesIn(x, y, r)) if (e !== o.skip) G.damageEnemy(e, dmg, { p, noHook: true, kb: o.kb || 0, ang: G.ang(x, y, e.x, e.y), status: o.status, ult: o.ult }); };
/** primary volley of n (+extraShots) bullets */
const volley = (p, b, o = {}) => { const xs = Math.min(6, Math.round(p.stats.extraShots || 0)), n = (o.n || 1) + xs, tm = thin(o.n || 1, xs), sp = o.spread || .15, a0 = p.aim + (o.off || 0), ox = o.x == null ? p.x : o.x, oy = o.y == null ? p.y - 5 : o.y, m = o.m == null ? 9 : o.m; let first = null; for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? (i - (n - 1) / 2) * sp : 0); const q = G.fire({ ...b, p, x: ox + cos(a0) * m, y: oy + sin(a0) * m, a, dmg: b.dmg * (o.mul || 1) * tm, home: (b.home || 0) + (p.stats.home || 0), sfx: i ? undefined : b.sfx }, o.cb); if (q && o.mul && o.mul !== 1) q.echo = true; first = first || q; } return first; };
/** repeat the hero's basic attack without costing anything. o:{mul,x,y} (used by echo-style relics) */
G.heroVolley = (p, o = {}) => { const d = G.classes[p.cls]; if (d && d.volley && !p.downed && !p.dead) d.volley(p, { mul: 1, ...o }); };
const ultLock = (p, sec) => { p.data.ultLock = sec; };
const slotOf = p => p.data;
const common = (p, dt) => {
  const D = p.data; if (D.q && D.q.length) { const now = D.q.filter(q => q.t <= G.time); if (now.length) { D.q = D.q.filter(q => q.t > G.time); for (const q of now) try { q.fn(); } catch (e) { G.err('later.' + p.cls, e); } } }
  if (D.ultLock > 0) { D.ultLock -= dt; p.ult = 0; }
  // co-op synergy: any hero's shots catch fire when they cross a hero's fire zone
  if (G.frame % 3 === 0) { let Z = null; for (const s of G.strikes) if (s.team === 'p' && s.style === 'fire' && s.active > .5 && s.shape === 'circle' && s.t > s.delay) (Z = Z || []).push(s); if (Z) for (const b of G.bullets) if (b.p === p && b.mine && !b.lit && !(b.status && b.status.burn)) for (const s of Z) if (G.dist(b.x, b.y, s.x, s.y) < s.r) { b.lit = true; b.status = { ...(b.status || {}), burn: 3 }; b.dmg *= 1.2; break; } }
};
const FX = G.fxTypes, fnPart = (life, fn, o = {}) => G.part({ x: 0, y: 0, life, shape: 'fn', fn, ...o });
const plot = (c, x, y, s, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), s, s); };
// ═════════ visuals ═════════
VIS.slash = s => { const { x, y, len, ang, arc, big } = s, dir = s.dir || 1, cols = big ? ['#fff', '#ffe9a0', '#f0a83c'] : ['#fff', '#d6e8f8', '#7f9cc0']; fnPart(big ? .26 : .19, (c, q) => { const k = q.t / q.life, head = Math.min(1, k * 2.4), tail = Math.max(0, k * 1.7 - .7); const N = Math.ceil(arc * len / 2); for (let i = 0; i <= N; i++) { const u = i / N; if (u > head || u < tail) continue; const a = ang + (u - .5) * arc * dir, th = (big ? 13 : 9) * sin(u * Math.PI * .92 + .1) * (1 - k * .5); for (let r = 0; r < th; r += 2) plot(c, x + cos(a) * (len - r), y + sin(a) * (len - r), 2, r < 2 ? cols[0] : r < th * .55 ? cols[1] : cols[2]); } }); };
VIS.cut = s => { const { x, y, len, ang } = s; fnPart(.3, (c, q) => { const k = q.t / q.life; for (let d = 0; d < len; d += 2) { const u = d / len, w = sin(u * Math.PI) * 5 * (1 - k); plot(c, x + cos(ang) * d - sin(ang) * 0, y + sin(ang) * d, Math.max(1, Math.round(w)), k < .35 ? '#fff' : '#ee4ca4'); if (w > 2) plot(c, x + cos(ang) * d + sin(ang) * (w + 1), y + sin(ang) * d - cos(ang) * (w + 1), 1, '#9e2874'); } }); for (let i = 0; i < 6; i++) G.part({ x: x + cos(ang) * len * i / 6, y: y + sin(ang) * len * i / 6, vy: -10, life: .5, col: '#463d78', size: 3 }); };
VIS.flameSlash = s => { const { x, y, len, ang, arc } = s; for (let i = 0; i < 46; i++) { const a = ang + (Math.random() - .5) * arc, v = len * (1.6 + Math.random() * 1.6); G.part({ x: x + cos(a) * 8, y: y + sin(a) * 8, vx: cos(a) * v, vy: sin(a) * v, drag: 2.2, life: .3 + Math.random() * .3, size: 2 + (Math.random() * 2 | 0), col: ['#ffe08a', '#ff9a3c', '#c8602c', '#8c3a44'][i & 3] }); } };
VIS.meteor = s => { fnPart(s.delay, (c, q) => { const k = 1 - q.t / q.life, h = k * 170; G.draw(c, 'h_meteor', q.t * 12, s.x + h * .55, s.y - h, null); if (Math.random() < .6) G.part({ x: s.x + h * .55 + 4, y: s.y - h - 4, vy: -20, life: .4, col: Math.random() < .5 ? '#ff9a3c' : '#8c3a44', size: 2 }); }); };
G.paint('h_flame', 9, 14, 4, (px, f) => { const h = [11, 13, 10, 12][f], l = [0, 1, 0, -1][f]; for (let i = 0; i < h; i++) { const u = i / h, w = Math.round(8 * Math.pow(1 - u, .7) * (i < 2 ? .75 : 1)), x = 4.5 - w / 2 + l * u * 3; px(x, 13 - i, Math.max(1, w), 1, '#b4482c'); if (w > 3 && u < .7) px(x + 1.5, 13 - i, w - 3, 1, '#ff9a3c'); if (w > 5 && u < .4) px(x + 2.5, 13 - i, w - 5, 1, '#ffe08a'); } px(f & 1 ? 1 : 7, 2 + f, 1, 2, '#ff9a3c'); }, { outline: false, oy: 13 });
VIS.inferno = s => { fnPart(s.active, (c, q) => { const k = q.t, R = s.r * Math.min(1, k * 4), out = Math.min(1, (q.life - q.t) * 3); const L = []; for (let j = 0; j < 2; j++) { const n = j ? 7 : 15; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * (j ? -2.2 : 1.6), r = R * (j ? .55 : .95) + sin(k * 9 + i * 2) * 3; L.push([s.x + cos(a) * r, s.y + sin(a) * r * .94, i + j]); } } L.sort((a, b) => a[1] - b[1]); for (const [x, y, i] of L) G.draw(c, 'h_flame', k * 12 + i * 1.7, x, y, { sx: 1, sy: (.75 + (i % 3) * .2) * out || .01 }); }); };
VIS.dome = s => { fnPart(s.active, (c, q) => { const k = Math.min(1, q.t * 6), R = s.r * k; c.globalAlpha = .1; G.pen(c).disc(s.x, s.y, R, '#ffe9a0'); c.globalAlpha = 1; const end = q.life - q.t < 1 && (q.t * 10 & 1); if (end) return; const N = 72; for (let i = 0; i < N; i++) { const a = i / N * TAU, on = (i + (q.t * 12 | 0)) % 9 < 5; plot(c, s.x + cos(a) * R, s.y + sin(a) * R, on ? 2 : 1, on ? '#ffe9a0' : '#8fb4d8'); } c.globalAlpha = .5; for (let i = 0; i < 22; i++) { const a = -2.4 + i / 22 * 1.2; plot(c, s.x + cos(a) * (R - 7), s.y + sin(a) * (R - 7), 2, '#fff'); } c.globalAlpha = 1; }); };
VIS.caltrops = s => { const R = G.rng(Math.round(s.x * 7 + s.y)); const P = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = s.r * .92 * Math.sqrt((i + .5) / 13); P.push([cos(a) * r + R.range(-2, 2), sin(a) * r + R.range(-2, 2)]); } fnPart(s.active, (c, q) => { const k = Math.min(1, q.t * 5); if (q.life - q.t < .8 && (q.t * 12 & 1)) return; for (const [a, b] of P) G.draw(c, 'h_caltrop', 0, s.x + a * k, s.y + b * k - sin(k * Math.PI) * 12, null); }); };
G.paint('h_smoke', 104, 92, 2, (px, f) => { const D = []; for (let i = 0; i < 26; i++) { const q = Math.sqrt((i + .5) / 26) * 36, a = i * 2.4 + f * .5; D.push([52 + cos(a) * q, 48 + sin(a) * q * .82, 9 + (i * 5 + f * 2) % 6]); } for (const [x, y, r] of D) px.disc(x, y, r, '#241d46'); for (const [x, y, r] of D) px.disc(x - 1, y - 2, r - 3, '#3a3168'); D.forEach(([x, y, r], i) => { if (i % 2) px.disc(x - 2, y - 4, r - 7, '#584c92'); }); for (let i = 0; i < 5; i++) px(30 + i * 11, 30 + (i * 17 + f * 5) % 34, 2, 1, '#8f86d0'); }, { outline: false });
VIS.smoke = s => { fnPart(s.active, (c, q) => { const k = Math.min(1, q.t * 5, (q.life - q.t) * 2.5); G.draw(c, 'h_smoke', q.t * 2.5, s.x, s.y + sin(q.t * 2) * 1.5, { alpha: .62 * k, sx: (.5 + .5 * k) * s.r / 44 }); if (G.frame % 6 === 0) { const a = Math.random() * TAU; G.part({ x: s.x + cos(a) * s.r, y: s.y + sin(a) * s.r * .85, vx: cos(a) * 8, vy: -8, life: .7, size: 3, col: '#3a3168' }); } }); };
VIS.rain = s => { fnPart(s.active, (c, q) => { for (let i = 0; i < 26; i++) { const T = .34, u = (q.t / T + i * .618) % 1, seed = Math.floor(q.t / T + i * .618) * 37 + i * 91, a = seed % 628 / 100, r = s.r * Math.sqrt(seed * 13 % 100 / 100), X = s.x + cos(a) * r, Y = s.y + sin(a) * r; if (u < .75) { const h = (1 - u / .75) * 120; const ax = Math.round(X + h * .2), ay = Math.round(Y - h); c.fillStyle = '#c9b083'; c.fillRect(ax, ay - 11, 1, 10); c.fillStyle = '#ea5140'; c.fillRect(ax - 1, ay - 12, 3, 3); c.fillStyle = '#e8f0f4'; c.fillRect(ax - 1, ay - 2, 3, 2); c.fillRect(ax, ay, 1, 1); } else { c.fillStyle = '#c9b083'; c.fillRect(Math.round(X), Math.round(Y - 5), 1, 5); c.fillStyle = '#ea5140'; c.fillRect(Math.round(X) - 1, Math.round(Y - 6), 3, 1); } } }); };
VIS.field = s => { fnPart(s.active, (c, q) => { const k = Math.min(1, q.t * 5), beat = (q.t / .4) % 1; for (let j = 0; j < 5; j++) { const y = s.y - 16 + j * 8, w = Math.sqrt(Math.max(0, s.r * s.r - (y - s.y) * (y - s.y))) * k; c.globalAlpha = .4; c.fillStyle = '#62dfe4'; for (let x = -w; x < w; x += 3) c.fillRect(Math.round(s.x + x), Math.round(y + sin(x * .09 + q.t * 4) * 2), 2, 1); } c.globalAlpha = 1; for (let i = 0; i < 7; i++) { const u = (i / 7 + q.t * .14) % 1, x = (u - .5) * 1.7 * s.r; G.draw(c, 'h_b_note', i, s.x + x, s.y - 14 + (i * 3 % 5) * 7 + sin(x * .09 + q.t * 4) * 2 - (beat < .25 ? 2 : 0), { alpha: Math.min(1, sin(u * Math.PI) * 2) }); } }); };
FX.h_bolt = (x, y, o) => { const P = [[x, y]]; const n = Math.max(2, Math.ceil(G.dist(x, y, o.x, o.y) / 9)); for (let i = 1; i < n; i++) P.push([G.lerp(x, o.x, i / n) + (Math.random() - .5) * 9, G.lerp(y, o.y, i / n) + (Math.random() - .5) * 9]); P.push([o.x, o.y]); fnPart(.16, (c, q) => { const pen = G.pen(c); for (let i = 1; i < P.length; i++) { pen.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], o.color || '#5ab8e8', 3); } for (let i = 1; i < P.length; i++) pen.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], '#fff', 1); }); };
FX.h_erupt = (x, y, o) => { const r = o.r || 26; G.part({ x, y, shape: 'ring', r0: 4, r1: r, life: .25, col: '#ff9a3c', size: 3 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; G.part({ x, y, vx: cos(a) * r * 4, vy: sin(a) * r * 4 - 20, drag: 4, life: .4, size: 3, col: ['#ffe08a', '#ff9a3c', '#c8602c'][i % 3] }); } };
FX.h_steam = (x, y, o) => { for (let i = 0; i < 14; i++) { const a = Math.random() * TAU; G.part({ x: x + cos(a) * 5, y: y + sin(a) * 4, vx: cos(a) * 70, vy: sin(a) * 50 - 14, drag: 3, life: .6, size: 3, col: ['#e8eef4', '#b8c4d0', '#8a93a4'][i % 3] }); } };
FX.h_notes = (x, y, o) => { for (let i = 0; i < (o.n || 8); i++) { const a = i / (o.n || 8) * TAU; G.part({ x, y, vx: cos(a) * 80, vy: sin(a) * 80, drag: 2, life: .8, shape: 'spr', spr: 'h_b_note', f: i }); } G.part({ x, y, shape: 'ring', r0: 6, r1: o.r || 50, life: .45, col: o.color || '#62dfe4', size: 2 }); };
FX.h_discord = (x, y, o) => { fnPart(.4, (c, q) => { const k = q.t / q.life; for (let j = 0; j < 3; j++) { const R = o.r * Math.min(1, k * 1.5) * (1 - j * .22); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, z = R + (i % 4 < 2 ? 4 : -4); plot(c, x + cos(a) * z, y + sin(a) * z, 2, ['#fff', '#ff9fc4', '#cb5f96'][j]); } } }); };
FX.h_thud = (x, y) => { G.part({ x, y, shape: 'ring', r0: 4, r1: 24, life: .22, col: '#c6d4e0', size: 2 }); G.burst(x, y + 2, 8, ['#aab', '#887'], 60, .4); };
FX.h_puff = (x, y, o) => G.burst(x, y - 6, 12, o.cols || ['#463d78', '#7166b8', '#ee4ca4'], 60, .45, { size: 3 });
FX.h_perfect = (x, y) => { G.part({ x, y, shape: 'ring', r0: 12, r1: 4, life: .16, col: '#e6ffd0', size: 1 }); };
// ═════════ drawing heroes ═════════
const wpn = (c, n, f, x, y, a, o) => G.draw(c, 'h_w_' + n, f, x, y, { rot: a || .0001, sy: cos(a) < 0 ? -1 : 1, sx: 1, ...o });
const heroDraw = (id, weapon) => (c, p, x, y, o = {}) => {
  const b = p.buffs || {}, face = p.face || 1, age = G.time - ((atk[p.id] || 0).t || -9), at = p.at || 0, aim = p.aim || 0, op = { flip: face < 0, flash: o.flash }; if (o.alpha != null) op.alpha = o.alpha;
  if (o.rot) { G.draw(c, 'h_' + id + '_idle', 0, x, y - 4, { ...op, rot: o.rot }); return; }
  if (o.dash) { const da = p.dashAng; op.flip = p.local && da != null ? cos(da) < 0 : face < 0; }
  const back = sin(aim) < -.35, w = s => { if (weapon) { const oa = c.globalAlpha; if (o.alpha != null) c.globalAlpha *= o.alpha; weapon(c, p, x, y - 6, aim, s, age, o, at); c.globalAlpha = oa; } };
  w(back ? 'behind' : 'under');
  if (b.mech) { G.draw(c, 'h_mech', p.moving ? at * 8 : 1, x, y + 2, op); if (G.frame % 9 === 0 && !o.alpha) G.part({ x: x - face * 13, y: y - 24, vy: -22, life: .5, size: 2, col: '#889' }); }
  else if (o.dash) { if (id === 'falconer') G.draw(c, 'h_falconer_roll', G.time * 22, x, y, op); else if (id === 'shade') { for (let i = 3; i > 0; i--) G.draw(c, 'h_shade_dash', 0, x - (op.flip ? -1 : 1) * i * 5, y, { ...op, alpha: .25 / i * 2 }); G.draw(c, 'h_shade_dash', G.time * 20, x, y, op); } else G.draw(c, 'h_' + id + '_dash', G.time * 14, x, y - (id === 'chorister' ? 2 + sin(G.time * 20) : 0), op); }
  else G.draw(c, 'h_' + id + (p.moving ? '_run' : '_idle'), p.moving ? at * 9 : at * 2, x, y, op);
  if (!back) w('front');
};
const W = {
  warden(c, p, x, y, a, s, age, o) {
    const b = p.buffs || {}, up = b.bulwark, A = atk[p.id] || { n: 0 }, dir = A.n & 1 ? 1 : -1, dur = A.h ? .24 : .17, k = Math.min(1, age / dur), ease = 1 - (1 - k) * (1 - k), f = o.flash;
    const door = () => { const sy = Math.abs(sin(a)); if (up) G.draw(c, 'h_w_door', 0, x + cos(a) * 12, y + 1 + sin(a) * 9, { sx: .6 + .5 * sy, sy: 1.1, flash: f }); else G.draw(c, 'h_w_door', 0, x - (p.face || 1) * 7, y + 2, { sx: .62, sy: .8, flash: f }); };
    if (s === 'under' && !up) { door(); return; } if (s === 'behind' && up) door(); 
    if (!(s === 'under')) { const sw = age < dur + .12 ? (A.h ? 1.7 : 1.15) * dir * (ease * 2 - 1) : (p.face || 1) * -.55; const ra = a + sw; wpn(c, 'maul', 0, x + cos(ra) * 5, y + 1 + sin(ra) * 4, ra, { flash: f }); }
    if (s === 'behind' && !up) door(); if (s === 'front' && up) door();
  },
  cinderwitch(c, p, x, y, a, s, age, o) { if (s === 'under') return; const k = Math.max(0, 1 - age / .16), up = p.casting > 0 ? -1.2 * sg(cos(a)) : 0, ra = a + up - k * .5 * sg(cos(a)); wpn(c, 'match', G.time * 9, x + cos(a) * (6 + k * 3), y + 1 + sin(a) * 4, ra, { flash: o.flash }); if (G.frame % 10 === 0 && !o.alpha) G.part({ x: x + cos(ra) * 20, y: y + sin(ra) * 18, vy: -18, life: .4, col: '#ff9a3c' }); },
  falconer(c, p, x, y, a, s, age, o) { if (s === 'under' || o.dash) return; const D = p.data || {}, dr = p.local ? (D.draw || 0) / FULL : age < .75 ? age / .7 : 0; const X = x + cos(a) * 6, Y = y + 1 + sin(a) * 5; wpn(c, 'bow', dr > .55 ? 2 : dr > .12 ? 1 : 0, X, Y, a, { flash: o.flash }); if (p.local && D.draw >= PERF) { const q = 12; c.fillStyle = '#fff'; const tx = Math.round(X + cos(a) * q), ty = Math.round(Y + sin(a) * q); c.fillRect(tx - 3, ty, 7, 1); c.fillRect(tx, ty - 3, 1, 7); } },
  shade(c, p, x, y, a, s, age, o) { if (o.dash) return; const k = Math.max(0, 1 - age / .16), A = atk[p.id] || { n: 0 }, l = A.n & 1; const one = (q, z) => wpn(c, 'dagger', 0, x + cos(a) * (5 + z * 6) - sin(a) * q, y + 2 + sin(a) * (4 + z * 5) + cos(a) * q * .7, a + (z ? 0 : q * .06), { flash: o.flash }); if (s === 'under') one(-5, l ? k : 0); else { one(5, l ? 0 : k); if (s === 'behind') one(-5, l ? k : 0); } },
  tinker(c, p, x, y, a, s, age, o) { const m = p.buffs && p.buffs.mech, k = Math.max(0, 1 - age / .08) * 2; if (m) { const q = 9; if (s === 'under') wpn(c, 'nailgun', 0, x + sin(a) * q + cos(a) * 9, y - 5 - cos(a) * q * .4 + sin(a) * 6, a, { flash: o.flash }); else wpn(c, 'nailgun', 0, x - sin(a) * q + cos(a) * 9, y - 2 + cos(a) * q * .4 + sin(a) * 6, a, { flash: o.flash }); if (s !== 'under' && age < .05) { c.fillStyle = '#ffe9a0'; c.fillRect(Math.round(x + cos(a) * 24) - 2, Math.round(y - 3 + sin(a) * 20) - 2, 4, 4); } return; }
    if (s === 'under') return; const h = p.data && p.data.heat || 0, hot = (p.data && p.data.over > 0) || h > .62; wpn(c, 'nailgun', hot ? 1 : 0, x + cos(a) * (6 - k), y + 2 + sin(a) * (5 - k), a, { flash: o.flash }); if (age < .05) { c.fillStyle = '#ffe9a0'; c.fillRect(Math.round(x + cos(a) * 20) - 1, Math.round(y + 1 + sin(a) * 19) - 1, 3, 3); }
    if (p.local && h > .02 && !o.alpha) { c.fillStyle = '#0b0910'; c.fillRect(x - 9, y - 21, 18, 4); c.fillStyle = p.data.over > 0 ? (G.frame & 4 ? '#fff' : '#ff5a4a') : h > .62 ? '#ff8a4a' : '#74e6f0'; c.fillRect(x - 8, y - 20, Math.round(16 * h), 2); c.fillStyle = '#fff'; c.fillRect(x + 2, y - 20, 1, 2); } },
  chorister(c, p, x, y, a, s, age, o) { if (s === 'under') return; const k = Math.max(0, 1 - age / .22), z = k > 0 ? sin(G.time * 90) * k * 1.5 : 0; wpn(c, 'fork', 0, x + cos(a) * (6 + k * 2) + z, y + 2 + sin(a) * 5, a - .25 * sg(cos(a)) * (1 - k), { flash: o.flash }); const D = p.data; if (p.local && D && D.harm != null && !o.alpha && !o.dash) for (let i = 0; i < 3; i++) { c.fillStyle = '#0b0910'; c.fillRect(x - 7 + i * 5, y - 23, 4, 4); c.fillStyle = D.harm >= i + 1 ? '#7dff9a' : '#3c4454'; c.fillRect(x - 6 + i * 5, y - 22, 2, 2); } },
};
// ═════════ player buffs (generic ones usable by every module) ═════════
Object.assign(G.buffs, {
  chill: { name: 'Chilled', mul: { speed: .6 }, color: '#8ae6ff', debuff: true }, weak: { name: 'Weakened', mul: { dmg: .7 }, color: '#a07aa8', debuff: true },
  haste: { name: 'Haste', mul: { speed: 1.22, rate: 1.15 }, color: '#8dff7a' }, might: { name: 'Might', mul: { dmg: 1.3 }, color: '#ff8a5a' }, guard: { name: 'Guard', stats: { armor: .6 }, color: '#8fb4d8' },
  veil: { name: 'Veiled', color: '#7166b8', tick(p) { p.stealth = true; }, end(p) { p.stealth = false; } },
  encore: { name: 'Encore', color: '#ffd860', mul: { cdr: .6, dmg: 1.2 }, tick(p) { if (!p.data.enc) { p.data.enc = true; for (const k in p.cd) p.cd[k] = 0; p.dashCdT = 0; } }, end(p) { p.data.enc = false; } },
  harmony: { name: 'Harmony', mul: { rate: 1.2 }, color: '#62dfe4' },
  bulwark: { name: 'Bulwark', mul: { speed: .72 }, color: '#8fb4d8' }, mech: { name: 'Overdrive', stats: { armor: .6, knock: .5 }, mul: { speed: .95 }, color: '#f2c044', end(p) { G.castFx('h_steam', p.x, p.y - 6); p.shield = Math.min(p.shield, 2); } },
});
// ═════════ minions ═════════
const M = G.minionTypes;
M.h_falcon = { update(m, p, dt) {
    if (!p) return; const i = m.data.i || 0; if (p.dead) return; m.life = 99; let tx, ty, sp = 150; const T = m.tgt && G.enemy(m.tgt); m.cd = (m.cd || 0) - dt;
    if (T && !T.dead && !(T.flags & 32)) { tx = T.x; ty = T.y; sp = 380; if (G.dist(m.x, m.y, tx, ty) < T.r + 8) { m.tgt = 0; m.cd = .5; if (m.dive) { G.damageEnemy(T, 18, { p, status: { mark: 5, stun: .35 }, kb: 60, ang: m.aim }); G.castFx('blast', T.x, T.y, { r: 12, color: '#f0e4ba' }); G.castSfx('slash', T.x, T.y); } else { G.damageEnemy(T, 8, { p, noHook: true, kb: 10, ang: m.aim }); m.cd = 1.1; } m.dive = false; } }
    else { m.tgt = 0; const a = G.time * 1.7 + i * Math.PI; tx = p.x + cos(a) * 24; ty = p.y - 4 + sin(a) * 13; if (m.cd <= 0) { let b = null, bd = 150; for (const e of G.enemyList) if (e.flags & 64 && !e.dead && !(e.spawnT > 0)) { const d = G.dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; b = e; } } if (b) m.tgt = b.id; else m.cd = .2; } }
    const d = G.dist(m.x, m.y, tx, ty); if (d > 300) { m.x = p.x; m.y = p.y; return; } const v = Math.min(sp, d * 7); const a = G.ang(m.x, m.y, tx, ty); if (d > 2) { m.x += cos(a) * v * dt; m.y += sin(a) * v * dt; m.aim = a; }
  }, draw(c, m) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(Math.round(m.x) - 4, Math.round(m.y) + 1, 8, 2); G.draw(c, 'h_falcon', m.t * 10, m.x, m.y - 15 + sin(m.t * 3) * 2, { flip: cos(m.aim) < 0 }); } };
M.h_turret = { r: 7, update(m, p, dt) {
    if (!p) return; const e = G.nearEnemy(m.x, m.y, 135); m.cd = (m.cd == null ? .5 : m.cd) - dt; if (!e) return; const a = G.ang(m.x, m.y - 6, e.x, e.y); m.aim = G.turn(m.aim, a, 9 * dt); if (m.cd > 0 || abs(G.angDiff(m.aim, a)) > .3 || !G.los(m.x, m.y, e.x, e.y)) return;
    const od = p.buffs.mech ? .5 : 1; m.cd = .5 * od / p.stats.rate; const q = G.fire({ p, k: 'h_nail', x: m.x + cos(m.aim) * 9, y: m.y - 6 + sin(m.aim) * 9, a: m.aim, s: 260, dmg: 5, life: .7, status: m.data.shock && ((m.n = (m.n || 0) + 1) % 5 === 0) ? { stun: .6 } : null, sfx: 'click' }); if (q) q.noProc = true;
  }, draw(c, m) { const pop = Math.min(1, m.t * 6), low = m.life < 2 && (m.t * 8 & 1); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(Math.round(m.x) - 6, Math.round(m.y) + 1, 12, 2); if (low) c.globalAlpha = .5; const y = m.y - (1 - pop) * 18; G.draw(c, 'h_turret', m.t * 2, m.x, y, null); G.draw(c, 'h_w_barrel', 0, m.x, y - 6, { rot: m.aim || .001 }); }, end(m) { G.castFx('smoke', m.x, m.y - 4, { n: 5 }); } };
const zapFrom = (p, m) => { const r = 46, L = G.enemiesIn(m.x, m.y, r); G.castFx('blast', m.x, m.y, { r, color: '#5ab8e8' }); G.castSfx('zap', m.x, m.y); L.slice(0, 5).forEach(e => G.castFx('h_bolt', m.x, m.y - 3, { x: Math.round(e.x), y: Math.round(e.y) })); for (const e of L) G.damageEnemy(e, 32, { p, kb: 30, ang: G.ang(m.x, m.y, e.x, e.y), status: { stun: 1.4 } }); };
M.h_mine = { r: 6, update(m, p) { if (p && m.t > .45 && G.enemiesIn(m.x, m.y, 20).length) { zapFrom(p, m); m.life = 0; } }, draw(c, m) { const k = Math.min(1, m.t / .3); if (m.t > .45 && G.frame % 30 < 2) G.part({ x: m.x, y: m.y, shape: 'ring', r0: 4, r1: 20, life: .4, col: '#2c7f9e' }); G.draw(c, 'h_mine', m.t * (m.t > .45 ? 4 : 0), m.x, m.y - 2 - sin(k * Math.PI) * 14, null); } };
// ═════════ classes ═════════
const C = G.classes, FULL = .62, PERF = .44;
const def = (id, d) => { const up = d.update; C[id] = { id, color: COL[id], portrait: 'h_' + id + '_portrait', draw: heroDraw(id, W[id]), ...d, update(p, dt) { common(p, dt); if (up) up.call(C[id], p, dt); } }; for (const k of ['primary', 'a1', 'a2', 'ult']) C[id][k].icon = 'h_' + id + '_' + k; };

def('warden', {
  name: 'Warden', title: 'Keeper of the Last Gate', botRange: 22, stats: { maxHp: 14, speed: 73, ultGain: .5, armor: .22 },
  blurb: 'Guarded a gate for thirty years. When the gate was abandoned, the Warden unscrewed the door and took it along.',
  primary: { name: 'Gate Maul', desc: 'Sweeping arcs. Every third swing is a heavy blow that throws a shockwave and bats bullets back.' },
  passive: { name: 'No Entry', desc: 'Heavy swings reflect bullets. The door swallows one blow outright each time it is raised.' }, dashDur: .17, dashMul: .9, dashDesc: 'Shoulder barge: thuds down, shoving foes away.',
  volley(p, o) { const h = o.heavy != null ? o.heavy : p.data.sw === 2, len = (h ? 42 : 36) * reach(p), arc = h ? 3.3 : 2.3, x = o.x == null ? p.x : o.x, y = o.y == null ? p.y - 4 : o.y; G.strike({ team: 'p', pid: p.id, shape: 'cone', x, y, len, arc, ang: p.aim, dmg: (h ? 24 : 14) * o.mul, kb: h ? 170 : 75, style: 'none', vis: 'slash', big: h ? 1 : 0, dir: (atk[p.id] || { n: 0 }).n & 1 ? -1 : 1, sfx: h ? 'heavySlash' : 'slash' });
    if (h) { G.reflect(p, x, y, len + 6, p.aim, arc, reflDmg(p)); volley(p, { k: 'h_wave', s: 210, life: .42, dmg: 9, pierce: 2, kb: 60 }, { spread: .4, m: 16, mul: o.mul, x: o.x, y: o.y }); } },
  fire(p) { const n = p.data.sw = ((p.data.sw == null ? 2 : p.data.sw) + 1) % 3; p.cd.fire = (n === 2 ? .5 : .36) / rate(p); this.volley(p, { mul: 1 }); fired(p); },
  a1: { name: 'Bulwark', desc: 'Raise the door: bullets from the front are hurled back at their owners.', cd: 7, use(p) { p.data.absorb = 1; G.buffPlayer(p, 'bulwark', 1.9 + (p.relics.includes('hinges') ? .9 : 0)); G.castSfx('shield', p.x, p.y); } },
  a2: { name: 'Door to Door', desc: 'Charge behind the shield, bowling foes over and stunning them. Ends in a slam.', cd: 6, use(p) { p.data.charge = .34; p.data.chA = p.aim; p.data.chHit = new Set(); p.iframes = Math.max(p.iframes, .42); G.buffPlayer(p, 'bulwark', .4); G.castSfx('dash', p.x, p.y); } },
  ult: { name: 'Safe Threshold', desc: 'A dome that eats every bullet, guards allies inside and shoves foes out. Lasts 6s.', use(p) { G.strike({ team: 'a', pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 58, active: 6, tick: .4, buff: ['guard', .6], style: 'none', vis: 'dome', sfx: 'shield' }); p.data.dome = { x: p.x, y: p.y, t: 6, c: 0, k: 0 }; for (const q of G.alive()) if (G.dist(q.x, q.y, p.x, p.y) < 70) G.shieldPlayer(q, 2); G.nova(p, p.x, p.y, 58, 30, { kb: 260, color: '#ffe9a0', ult: false }); G.castSfx('bell', p.x, p.y); ultLock(p, 6); } },
  update(p, dt) {
    const D = p.data; if (p.buffs.bulwark && G.frame % 2 === 0) { const n = G.reflect(p, p.x, p.y - 4, 25, p.aim, 2.5, reflDmg(p)); if (n) G.castSfx('clink', p.x, p.y); }
    if (D.charge > 0) { D.charge -= dt; const a = D.chA, hit = G.move(p, cos(a) * 330 * dt, sin(a) * 330 * dt, 4, false); if (G.frame % 3 === 0) G.fx('ghost', p.x, p.y, { p }); for (const e of G.enemiesIn(p.x + cos(a) * 9, p.y + sin(a) * 9, 13)) if (!D.chHit.has(e.id)) { D.chHit.add(e.id); G.damageEnemy(e, 22, { p, kb: 280, ang: a, status: { stun: 1 } }); } if (hit && D.charge < .28 || D.charge <= 0) { D.charge = 0; G.strike({ team: 'p', pid: p.id, shape: 'circle', x: p.x + cos(a) * 12, y: p.y + sin(a) * 12, r: 32, dmg: 16, kb: 160, style: 'blast', color: '#c6d4e0', status: { stun: .5 }, sfx: 'stomp' }); G.shake(3); } }
    if (D.dome) { const d = D.dome; d.t -= dt; d.c -= dt; d.k -= dt; if (d.c <= 0 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, d.x, d.y) < 60)) { G.clearBullets(d.x, d.y, 60); d.c = .07; } if (d.k <= 0) { d.k = .5; for (const e of G.enemiesIn(d.x, d.y, 50)) G.damageEnemy(e, 5, { p, noHook: true, kb: 150, ang: G.ang(d.x, d.y, e.x, e.y), ult: false, silent: true }); } if (d.t <= 0) D.dome = null; }
  },
  onHurt(p, d) { if (p.buffs.bulwark && p.data.absorb > 0) { p.data.absorb = 0; p.iframes = .5; G.float(p.x, p.y - 16, 'KNOCK KNOCK', '#8fb4d8'); G.castSfx('clink', p.x, p.y); return 0; } },
  onDashEnd(p) { G.castFx('h_thud', p.x, p.y); G.castSfx('stomp', p.x, p.y); for (const e of G.enemiesIn(p.x, p.y, 24)) G.damageEnemy(e, 8, { p, noHook: true, kb: 170, ang: G.ang(p.x, p.y, e.x, e.y) }); },
});
const reflDmg = p => p.relics.includes('hinges') ? 20 : 9;

const kindle = (p, e, n) => {
  const D = p.data, K = D.kin = D.kin || {}, k = K[e.id] = K[e.id] || { n: 0, t: 0, cd: 0 }; if (G.time - k.t > 4) k.n = 0; k.t = G.time; k.n += n; const need = p.relics.includes('blueflame') ? 4 : 6;
  if (k.n >= need && G.time > k.cd) { k.n = 0; k.cd = G.time + .7; const bl = need === 4; G.later(p, .02, () => { G.nova(p, e.x, e.y, bl ? 38 : 28, 22, { fx: 'h_erupt', sfx: 'fire', status: { burn: 3 }, kb: 40 }); }); }
  else { const tok = k.tok = {}; fnPart(1.4, (c, q) => { if (k.tok !== tok || e.dead) { q.t = q.life; return; } for (let i = 0; i < Math.min(need, k.n); i++) { const x = Math.round(e.x - need * 1.5 + i * 3), y = Math.round(e.y - e.r - 12); c.fillStyle = '#0b0910'; c.fillRect(x - 1, y - 1, 4, 4); c.fillStyle = i >= need - 2 ? '#ffe08a' : '#ff9a3c'; c.fillRect(x, y, 2, 2); } }); }
};
def('cinderwitch', {
  name: 'Cinderwitch', title: 'Struck Off the Coven Register', botRange: 85, stats: { maxHp: 8, ultGain: .5 },
  blurb: 'Expelled for burning down the coven kitchen. Twice. Carries the last good match in the kingdom and is not saving it.',
  primary: { name: 'Struck Match', desc: 'Ember bolts that set foes alight and stack Kindling.' },
  passive: { name: 'Kindling', desc: 'Each burning hit adds Kindling. At 6 the target erupts. Any ally shot that crosses your flames catches fire.' }, dashDur: .2, dashMul: 1, dashDesc: 'Cinder step: leaves burning footprints.',
  volley(p, o) { volley(p, { k: 'h_bolt', s: 215, life: .85, dmg: 9.8, status: { burn: 2 }, kb: 25, sfx: 'fire' }, { ...o, spread: .17, m: 14 }); },
  fire(p) { p.cd.fire = .36 / rate(p); this.volley(p, { mul: 1 }); fired(p); },
  a1: { name: 'Backdraft', desc: 'A roaring wave of flame. Burns, shoves, and adds 3 Kindling.', cd: 5, use(p) { p.data.waveF = G.frame; G.strike({ team: 'p', pid: p.id, shape: 'cone', x: p.x, y: p.y - 4, len: 84 * reach(p), arc: 1.25, ang: p.aim, dmg: 20, kb: 170, status: { burn: 4 }, style: 'none', vis: 'flameSlash', sfx: 'fireball' }); } },
  a2: { name: 'Falling Star', desc: 'Call a meteor onto your target. Lands after a beat and leaves the ground burning.', cd: 8, use(p) { const t = G.aimPoint(p, 170, 90), r = 34 * reach(p), e = t.e; const x = t.x, y = t.y; G.strike({ team: 'p', pid: p.id, shape: 'circle', x, y, r, delay: .75, dmg: 48, kb: 120, status: { burn: 4 }, style: 'blast', color: '#ff9a3c', vis: 'meteor', sfx: 'explode' }); G.strike({ team: 'p', pid: p.id, shape: 'circle', x, y, r: r * .85, delay: .8, active: 3.2, tick: .5, dmg: 5, status: { burn: 1 }, style: 'fire' }); p.casting = .15; } },
  ult: { name: 'Inferno', desc: 'Become the middle of a bonfire for 4s. Burns everything near, bullets included.', use(p) { G.strike({ team: 'p', pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 66 * reach(p), active: 4, tick: .25, dmg: 11, status: { burn: 3 }, style: 'fire', follow: 'p' + p.id, vis: 'inferno', isUlt: 1, sfx: 'fireball' }); p.data.inf = 4; ultLock(p, 4); G.shake(6); } },
  update(p, dt) { const D = p.data; if (D.inf > 0) { D.inf -= dt; D.infc = (D.infc || 0) - dt; if (D.infc <= 0 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < 38)) { G.clearBullets(p.x, p.y, 38); D.infc = .1; } } if (p.dashT > 0) { D.trail = (D.trail || 0) - dt; if (D.trail <= 0) { D.trail = .075; G.strike({ team: 'p', pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 11, active: 1.8, tick: .45, dmg: 5, status: { burn: 1.5 }, style: 'fire' }); } } },
  onHit(p, d, e, o) { if (o.status && o.status.burn) kindle(p, e, o.strike && G.frame - (p.data.waveF || -9) <= 1 ? 3 : 1); },
  onDash(p) { p.data.trail = 0; },
});

def('falconer', {
  name: 'Falconer', title: 'And Biscuit', botRange: 130, stats: { maxHp: 9, ultGain: .5, range: 1.15 },
  blurb: 'Came down to find a lost falcon. Found the falcon. Stayed, because the falcon insisted.',
  primary: { name: 'Longbow', desc: 'Hold to draw; looses by itself at full draw. Let go on the white glint for a piercing True Shot.' },
  passive: { name: 'Long View', desc: 'Arrows hit up to 40% harder at range. Biscuit worries anything that is Marked.' }, dashDur: .22, dashMul: 1.05, dashDesc: 'Tumble: comes up with an arrow fully drawn.',
  volley(p, o) { const perf = o.perf, q = volley(p, { k: perf ? 'h_arrow2' : 'h_arrow', s: perf ? 430 : 340, life: .75, dmg: 21 * (o.pow || 1) * (perf ? 1.4 : 1), pierce: perf ? 2 : 0, kb: perf ? 90 : 50, sfx: 'arrow' }, { ...o, spread: .11, m: 10 }); return q; },
  fire(p) { const D = p.data; if (!(D.draw > 0)) { D.draw = D.quick ? PERF + .02 : .001; D.quick = false; } p.cd.fire = .02; },
  loose(p, perf, pow) { p.data.draw = 0; p.cd.fire = .08 / rate(p); this.volley(p, { mul: 1, perf, pow }); if (perf) { G.sfx('chime', p.x, p.y); G.fx('h_perfect', p.x + cos(p.aim) * 14, p.y - 5 + sin(p.aim) * 14); } fired(p, { perf }); },
  a1: { name: 'Biscuit, Fetch!', desc: 'Biscuit dives on your target: damage, a brief stun, and a 5s Mark (+25% damage from everyone).', cd: 5, use(p) { const t = G.aimPoint(p, 230, 80, .7).e || G.nearEnemy(p.x, p.y, 230); if (!t) return false; let L = G.minions.filter(m => m.type === 'h_falcon' && m.pid === p.id); if (!L.length) return false; const seen = new Set(); let e = t; for (const m of L) { m.tgt = e.id; m.dive = true; seen.add(e.id); e = G.nearEnemy(p.x, p.y, 230, seen) || t; } G.castSfx('arrow', p.x, p.y); } },
  a2: { name: 'Caltrops', desc: 'Scatter spikes: the first step roots, every step after slows and stings.', cd: 9, use(p) { const t = G.aimPoint(p, 130, 60), r = 32 * reach(p), b = { team: 'p', pid: p.id, shape: 'circle', x: t.x, y: t.y, r, active: 5 }; G.strike({ ...b, tick: .5, dmg: 3.5, status: { slow: 1 }, style: 'slash', color: '#c9b083', vis: 'caltrops', sfx: 'clink' }); G.strike({ ...b, dmg: 5, status: { stun: 1 }, style: 'none' }); } },
  ult: { name: 'Arrow Storm', desc: 'Every arrow you ever lost comes back down at once. 3.5s, marks everything under it.', use(p) { const t = G.aimPoint(p, 220, 90); G.strike({ team: 'p', pid: p.id, shape: 'circle', x: t.x, y: t.y, r: 60 * reach(p), active: 3.5, tick: .22, dmg: 12, status: { mark: 2 }, style: 'slash', color: '#93c95f', follow: t.e ? t.e.id : 0, vis: 'rain', isUlt: 1, sfx: 'arrow' }); ultLock(p, 2); } },
  update(p, dt) {
    const D = p.data, want = p.relics.includes('secondegg') ? 2 : 1; if (G.frame % 20 === 0) { const n = G.minions.filter(m => m.type === 'h_falcon' && m.pid === p.id).length; if (n < want) G.addMinion(p, 'h_falcon', p.x, p.y, 99, { i: n }); }
    if (D.draw > 0 && !p.dashT) { if (p.input.fire) { D.draw += dt * rate(p); if (D.draw >= FULL) this.loose(p, false, 1); } else if (D.draw >= PERF) this.loose(p, true, 1); else if (D.draw > .16) this.loose(p, false, .35 + .5 * D.draw / PERF); else D.draw = 0; }
  },
  onHit(p, d, e, o) { if (o.bullet && /arrow/.test(o.bullet.k)) return d * (1 + .4 * G.clamp((G.dist(p.x, p.y, e.x, e.y) - 50) / 120, 0, 1)); },
  onDashEnd(p) { p.data.quick = true; p.data.draw = 0; },
});

def('shade', {
  name: 'Shade', title: 'Technically Not Here', botRange: 38, stats: { maxHp: 8, speed: 90, ultGain: .5, crit: .12, dashCd: .85 },
  blurb: 'Faked their own death to get out of a dinner party. Has not found a good moment to mention it.',
  primary: { name: 'Knife Fan', desc: 'A short-range fan of knives. Devastating up close.' },
  passive: { name: 'Bad Manners', desc: 'Backstab: +50% damage to foes hit from behind, stunned, or while you are veiled.' }, dashDur: .11, dashMul: 2.1, dashDesc: 'Flicker: dash close past a bullet and your next fan is doubled and always backstabs.',
  volley(p, o) { const sh = p.data.shave && !(o.mul < 1); if (sh) { p.data.shave = false; p.data.shv = G.time + .5; } volley(p, { k: 'h_dagger', s: 270, life: .4, dmg: 4.7, kb: 18, sfx: 'slash' }, { ...o, n: sh ? 6 : 3, spread: sh ? .13 : .17, m: 8 }); },
  fire(p) { p.cd.fire = .31 / rate(p); this.volley(p, { mul: 1 }); fired(p); },
  a1: { name: 'Cut Through', desc: 'Blink through your target and out the other side. A kill returns most of the cooldown.', cd: 4.5, use(p) { const t = G.aimPoint(p, 105, 78), x = p.x, y = p.y, a = t.e ? G.ang(x, y, t.x, t.y) : p.aim; G.castFx('h_puff', x, y); G.blinkTo(p, a, t.e ? G.dist(x, y, t.x, t.y) + t.e.r + 14 : 80); const len = Math.max(14, G.dist(x, y, p.x, p.y)) + 12; p.iframes = Math.max(p.iframes, .3); p.data.cutT = G.time; G.strike({ team: 'p', pid: p.id, shape: 'line', x, y: y - 4, len, w: 20, ang: a, dmg: 27, kb: 0, style: 'none', vis: 'cut', sfx: 'heavySlash' }); if (p.relics.includes('thirdshadow') && !p.data.ghostUsed) { p.data.ghostUsed = true; G.later(p, .01, () => { p.cd.a1 = Math.min(p.cd.a1, .35); }); } else p.data.ghostUsed = false; } },
  a2: { name: 'Smoke Break', desc: 'A cloud that hides everyone inside. Foes in it stumble; you backstab freely.', cd: 11, use(p) { const b = { pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 44 * reach(p), active: 3.8, style: 'none' }; G.strike({ ...b, team: 'a', tick: .15, buff: ['veil', .35], vis: 'smoke', sfx: 'steam' }); G.strike({ ...b, team: 'p', tick: .5, dmg: 1.5, status: { slow: .8 } }); } },
  ult: { name: 'Guest List', desc: 'Step from foe to foe, seven cuts in a heartbeat, untouchable. The marks then burst.', use(p) { if (!G.nearEnemy(p.x, p.y, 210)) return false; p.data.chain = { n: 7, t: 0, x: p.x, y: p.y, seen: new Set(), all: new Set() }; p.iframes = Math.max(p.iframes, 1.5); G.castSfx('teleport', p.x, p.y); ultLock(p, 1.6); } },
  update(p, dt) {
    const D = p.data; if (p.dashT > 0 && !D.shave) for (const b of G.bullets) if (b.team === 'e' && G.dist(b.x, b.y, p.x, p.y - 3) < 17 + b.r) { D.shave = true; G.float(p.x, p.y - 18, 'CLOSE SHAVE', '#ee4ca4'); G.sfx('chime', p.x, p.y); break; }
    if (D.shave && G.frame % 6 === 0) G.part({ x: p.x + G.R.range(-5, 5), y: p.y - 6, vy: -16, life: .4, col: '#ee4ca4', size: 2 });
    const H = D.chain; if (H) { H.t -= dt; p.iframes = Math.max(p.iframes, .3); if (H.t <= 0) { H.t = .13; let e = H.n > 0 ? G.nearEnemy(p.x, p.y, 200, H.seen) : null; if (!e && H.n > 0) { H.seen.clear(); e = G.nearEnemy(p.x, p.y, 200); }
      if (e) { H.n--; H.seen.add(e.id); H.all.add(e.id); const ox = p.x, oy = p.y, s = H.n & 1 ? 1 : -1; for (const [dx, dy] of [[s, 0], [-s, 0], [0, 1], [0, -1]]) { const x = e.x + dx * (e.r + 9), y = e.y + dy * (e.r + 9); if (!G.blocked(x, y, 4, false)) { p.x = x; p.y = y; break; } } const a = G.ang(ox, oy, p.x, p.y); G.damageEnemy(e, 30, { p, ang: a, ult: false, status: { mark: 3 } }); G.castFx('h_cut', ox, oy - 4, { x: Math.round(p.x), y: Math.round(p.y - 4) }); G.castSfx('slash', p.x, p.y); }
      else { p.x = H.x; p.y = H.y; const all = [...H.all]; D.chain = null; G.castFx('h_puff', p.x, p.y); p.iframes = Math.max(p.iframes, .6); G.later(p, .35, () => { for (const id of all) { const q = G.enemy(id); if (q) { G.damageEnemy(q, 26, { p, ult: false, noHook: true }); G.castFx('blast', q.x, q.y, { r: 14, color: '#ee4ca4' }); } } G.castSfx('shatter', p.x, p.y); }); } } }
  },
  onHit(p, d, e, o) { if (p.stealth || e.flags & 8 || (o.bullet && G.time < (p.data.shv || 0)) || (o.ang != null && abs(cos(o.ang)) > .3 && cos(o.ang) * e.face > 0)) { if (G.R.chance(.3)) G.castFx('spark', e.x, e.y, { color: '#ee4ca4' }); return d * 1.5; } },
  onKill(p) { if (G.time - (p.data.cutT || -9) < .6) p.cd.a1 = Math.min(p.cd.a1, 1); },
});
FX.h_cut = (x, y, o) => VIS.cut({ x, y, len: Math.max(6, G.dist(x, y, o.x, o.y)), ang: G.ang(x, y, o.x, o.y) });

def('tinker', {
  name: 'Tinker', title: 'Warranty Void', botRange: 80, stats: { maxHp: 10, ultGain: .5, speed: 76 },
  blurb: 'Every invention works perfectly, once, in a direction. Has come to see the Ember for "a quick look at the wiring".',
  primary: { name: 'Nailgun', desc: 'Rapid nails that build heat. Red-hot nails hit harder and burn; overheating vents a scalding blast.' },
  passive: { name: 'Spare Parts', desc: 'Every kill shaves half a second off your gadget cooldowns.' }, dashDur: .26, dashMul: .95, dashDesc: 'Rocket boots: a long skid that vents heat and scalds what you leave behind.',
  volley(p, o) { const D = p.data, hot = (D.heat || 0) > .62, w = (G.R.f() - .5) * .1; if (p.buffs.mech) { const s = (D.side = -(D.side || 1)); volley(p, { k: 'h_nailhot', s: 330, life: .65, dmg: 5, kb: 20, sfx: 'shoot' }, { ...o, off: w * .6, m: 20, x: (o.x == null ? p.x : o.x) - sin(p.aim) * 9 * s, y: (o.y == null ? p.y - 8 : o.y) + cos(p.aim) * 4 * s, spread: .1 }); return; }
    volley(p, { k: hot ? 'h_nailhot' : 'h_nail', s: 300, life: .62, dmg: hot ? 5.8 : 4.4, kb: 16, status: hot && G.R.chance(.3) ? { burn: 1.5 } : null, sfx: 'shoot' }, { ...o, off: w, m: 15, spread: .1 }); },
  fire(p) { const D = p.data, r = rate(p), m = p.buffs.mech; p.cd.fire = .1 / r; this.volley(p, { mul: 1 }); D.cool = .25;
    if (m) { if (G.time > (D.rk || 0)) { D.rk = G.time + .8; G.fire({ p, k: 'h_rocket', x: p.x, y: p.y - 22, a: p.aim + G.R.range(-.5, .5), s: 170, acc: 160, max: 320, life: 1.2, dmg: 6, home: 5, sfx: 'arrow' }, { end: b => G.nova(p, b.x, b.y, 24, 11, { color: '#ff9a3c', sfx: 'explode', kb: 60 }) }); } }
    else { D.heat = (D.heat || 0) + .1 * .34; if (D.heat >= 1) { D.heat = 1; D.over = .95; p.cd.fire = .95; G.castFx('h_steam', p.x, p.y - 6); G.castSfx('steam', p.x, p.y); G.nova(p, p.x, p.y, 36, 16, { fx: 'h_thud', kb: 180, status: { burn: 2 } }); } } fired(p); },
  a1: { name: 'Nail Sentry', desc: 'Deploy a turret for 13s (two at a time). It has opinions and expresses them in nails.', cd: 7.5, use(p) { const max = p.relics.includes('unioncard') ? 3 : 2, L = G.minions.filter(m => m.type === 'h_turret' && m.pid === p.id); if (L.length >= max) G.delMinion(L.sort((a, b) => a.life - b.life)[0]); let x = p.x + cos(p.aim) * 16, y = p.y + sin(p.aim) * 16; if (G.blocked(x, y, 5, false)) { x = p.x; y = p.y; } G.addMinion(p, 'h_turret', x, y, 13, { shock: p.relics.includes('unioncard') ? 1 : 0 }); G.castSfx('gear', x, y); } },
  a2: { name: 'Tesla Mine', desc: 'Lob a mine. Whatever wanders close is shocked, stunned and mildly embarrassed.', cd: 6, use(p) { const L = G.minions.filter(m => m.type === 'h_mine' && m.pid === p.id); if (L.length >= 3) G.delMinion(L[0]); const t = G.aimPoint(p, 100, 48); G.addMinion(p, 'h_mine', t.x, t.y, 20); G.castSfx('click', p.x, p.y); } },
  ult: { name: 'Overdrive', desc: 'Climb into the big suit for 7s: twin nailguns, homing rockets, plating, no heat. Sentries fire twice as fast.', use(p) { G.buffPlayer(p, 'mech', 7); G.shieldPlayer(p, 3); p.data.heat = 0; p.data.over = 0; ultLock(p, 7); G.castFx('h_steam', p.x, p.y - 6); G.castSfx('gear', p.x, p.y); G.nova(p, p.x, p.y, 44, 20, { kb: 220, color: '#f2c044', ult: false }); G.shake(5); } },
  update(p, dt) { const D = p.data; if (D.over > 0) { D.over -= dt; D.heat = Math.max(0, D.over / .95); if (G.frame % 5 === 0) G.part({ x: p.x + G.R.range(-6, 6), y: p.y - 12, vy: -34, life: .5, size: 2, col: '#b8c4d0' }); } else { D.cool = (D.cool || 0) - dt; if (D.cool <= 0 && D.heat > 0) D.heat = Math.max(0, D.heat - dt * .55); } if (p.dashT > 0 && G.frame % 2 === 0) G.part({ x: p.x + G.R.range(-3, 3), y: p.y, vy: 10, life: .3, size: 3, col: G.R.pick(['#ff9a3c', '#ffe08a', '#8a93a4']) }); },
  onDash(p) { const D = p.data; D.heat = Math.max(0, (D.heat || 0) - .4); G.castFx('h_steam', p.x, p.y); G.castSfx('steam', p.x, p.y); for (const e of G.enemiesIn(p.x, p.y, 26)) G.damageEnemy(e, 10, { p, noHook: true, kb: 120, ang: G.ang(p.x, p.y, e.x, e.y), status: { burn: 1 } }); },
  onKill(p) { p.cd.a1 -= .5; p.cd.a2 -= .5; },
});

const BEAT = .4;
const singNote = (p, o, hops, seen, b0) => ({ hit(e, b) { seen.add(e.id); if (hops <= 0) return; const t = G.nearEnemy(e.x, e.y, 95, seen); if (!t || !G.los(e.x, e.y, t.x, t.y)) return; const a = G.ang(e.x, e.y, t.x, t.y), d = b0.dmg * .85; const q = G.fire({ p, k: b0.k, x: e.x + cos(a) * (e.r + 5), y: e.y + sin(a) * (e.r + 5), a, s: 250, life: .5, dmg: d, home: 6, sfx: 'note' + Math.min(8, 3 + (7 - hops) % 6) }, singNote(p, o, hops - 1, seen, { ...b0, dmg: d })); if (q) { q.hit = new Set(seen); q.pierce = 0; q.chained = true; } } });
def('chorister', {
  name: 'Chorister', title: 'Last Voice of the Drowned Choir', botRange: 95, stats: { maxHp: 9, ultGain: .6 },
  blurb: 'The rest of the choir left at the interval. Still taking requests, provided the request is the one song.',
  primary: { name: 'Refrain', desc: 'Notes that leap between foes, one per beat. Every fourth beat is a heavy chord that leaps further.' },
  passive: { name: 'Harmony', desc: 'Dealing damage stores up to 3 Harmony. Sanctuary spends it to heal.' }, dashDur: .3, dashMul: .78, dashDesc: 'Glissando: a long weightless glide that hastens nearby allies and ends in a ring of notes.',
  volley(p, o) { const big = o.big != null ? o.big : p.data.beat === 0, met = p.relics.includes('metronome') ? 2 : 0, b = { k: big ? 'h_chord' : 'h_note', dmg: (big ? 24.5 : 12.3) * o.mul * thin(1, Math.round(p.stats.extraShots || 0)) }, n = 1 + Math.round(p.stats.extraShots || 0); for (let i = 0; i < n; i++) { const a = p.aim + (i - (n - 1) / 2) * .22; G.fire({ p, ...b, x: (o.x == null ? p.x : o.x) + cos(a) * 13, y: (o.y == null ? p.y - 5 : o.y) + sin(a) * 13, a, s: big ? 200 : 230, life: .8, kb: big ? 90 : 30, home: 2.2 + (p.stats.home || 0), sine: [big ? 0 : 3, 12], sfx: i ? undefined : big ? 'chime' : 'note' + (1 + (p.data.bar = ((p.data.bar || 0) + 2) % 5)) }, singNote(p, o, (big ? 5 : 3) + met, new Set(), b)); } },
  fire(p) { const D = p.data, bar = p.relics.includes('metronome') ? 3 : 4; D.beat = ((D.beat == null ? 0 : D.beat) + 1) % bar; p.cd.fire = BEAT / rate(p); this.volley(p, { mul: 1 }); fired(p); },
  a1: { name: 'Sanctuary', desc: 'A field of song for 5s: allies attack faster, and each stored Harmony heals everyone inside by 1.', cd: 11, use(p) { const h = Math.floor(p.data.harm || 0), r = 48 * reach(p), b = { team: 'a', pid: p.id, shape: 'circle', x: p.x, y: p.y, r }; p.data.harm = (p.data.harm || 0) - h; G.strike({ ...b, active: 5, tick: .4, buff: ['harmony', .7], style: 'holy', color: '#62dfe4', vis: 'field', sfx: 'chime' }); for (let i = 0; i < h; i++) G.strike({ ...b, delay: .1 + i * 1.3, active: .5, heal: 1, style: 'none' }); } },
  a2: { name: 'Wrong Note', desc: 'A dreadful discord: stuns foes, shoves them off, and shatters bullets around you.', cd: 9, use(p) { const r = 66 * reach(p); G.castFx('h_discord', p.x, p.y, { r }); G.castSfx('wrong', p.x, p.y); G.clearBullets(p.x, p.y, r); G.strike({ team: 'p', pid: p.id, shape: 'circle', x: p.x, y: p.y, r, dmg: 16, kb: 200, status: { stun: 1.5 }, style: 'none' }); G.shake(3); } },
  ult: { name: 'Encore!', desc: 'Heals everyone 2, raises the fallen nearby, resets the party\'s cooldowns and quickens them for 6s.', use(p) { G.castFx('h_notes', p.x, p.y, { n: 16, r: 150, color: '#ffd860' }); G.castSfx('bell', p.x, p.y); G.clearBullets(p.x, p.y, 110); for (const q of G.players) { if (q.dead) continue; if (q.downed) { if (G.dist(q.x, q.y, p.x, p.y) < 170) G.cast('revive', q.id); } else { G.healPlayer(q, 2); G.buffPlayer(q, 'encore', 6); } } G.nova(p, p.x, p.y, 110, 45, { fx: 'h_puff', kb: 140, ult: false, status: { stun: .8 } }); ultLock(p, 6); } },
  update(p) { if (p.data.harm == null) p.data.harm = 1; },
  onHit(p, d, e) { const D = p.data, was = Math.floor(D.harm || 0); D.harm = Math.min(3, (D.harm || 0) + Math.min(d, e.hp) / (230 * G.scale().hp)); if (Math.floor(D.harm) > was) { G.sfx('note8', p.x, p.y); G.float(p.x, p.y - 22, 'HARMONY', '#7dff9a'); } },
  onDash(p) { for (const q of G.alive()) if (G.dist(q.x, q.y, p.x, p.y) < 70) G.buffPlayer(q, 'haste', 1.6); },
  onDashEnd(p) { G.castSfx('note6', p.x, p.y); for (let i = 0; i < 6; i++) { const q = G.fire({ p, k: 'h_note', x: p.x, y: p.y - 4, a: i / 6 * TAU, s: 170, life: .35, dmg: 6 }); if (q) q.noProc = true; } },
});
// ═════════ ability icons (14×14) ═════════
const icon = (id, k, fn) => G.paint('h_' + id + '_' + k, 14, 14, 1, px => { const P = { warden: ['#28344e', '#4a6488'], cinderwitch: ['#3e1c30', '#8c3a44'], falconer: ['#1f3a28', '#3f7040'], shade: ['#231c42', '#5a2c6e'], tinker: ['#3e2a1c', '#80581f'], chorister: ['#1c3450', '#33708e'] }[id]; px(1, 0, 12, 14, P[1]); px(0, 1, 14, 12, P[1]); px(1, 1, 12, 12, P[0]); fn(px); }, { outline: false });
icon('warden', 'primary', px => { px.line(3, 11, 8, 6, '#a87444', 2); px(6, 2, 6, 4, '#8599b0'); px(8, 4, 4, 5, '#8599b0'); px(6, 2, 5, 2, '#c6d4e0'); px(9, 5, 2, 2, '#f0c255'); });
icon('warden', 'a1', px => { px(4, 2, 6, 10, '#a87444'); px(3, 3, 8, 9, '#a87444'); px(4, 3, 1, 9, '#c99158'); px(7, 3, 1, 9, '#6e4528'); px(3, 4, 8, 1, '#c6d4e0'); px(3, 9, 8, 1, '#c6d4e0'); px(9, 6, 1, 2, '#ffd860'); px(12, 5, 1, 1, '#ff8a6a'); px(11, 6, 1, 2, '#ff8a6a'); });
icon('warden', 'a2', px => { px(7, 3, 4, 8, '#a87444'); px(7, 3, 1, 8, '#c99158'); px(7, 4, 4, 1, '#c6d4e0'); px(7, 9, 4, 1, '#c6d4e0'); for (const [y, x] of [[4, 2], [7, 1], [10, 3]]) px(x, y, 5, 1, '#fff'); px(12, 5, 1, 4, '#ffe9a0'); });
icon('warden', 'ult', px => { for (let i = 0; i < 11; i++) { const h = Math.round(Math.sqrt(30 - (i - 5) ** 2) * 1.5); px(2 + i, 11 - h, 1, 1, '#ffe9a0'); px(2 + i, 12 - h, 1, 1, '#f0c255'); } px(2, 11, 11, 1, '#f0c255'); px(6, 7, 3, 4, '#c6d4e0'); px(6, 5, 3, 2, '#8599b0'); px(4, 5, 1, 2, '#fff'); });
icon('cinderwitch', 'primary', px => { px.line(2, 11, 7, 6, '#e8c890', 1); px(6, 4, 4, 4, '#c8602c'); px(8, 2, 3, 6, '#ff9a3c'); px(9, 1, 1, 3, '#ff9a3c'); px(8, 5, 2, 2, '#ffe08a'); });
icon('cinderwitch', 'a1', px => { for (let i = 0; i < 3; i++) { const x = 3 + i * 3, h = 3 + i * 2; px(x, 7 - h / 2, 2, h, '#ff9a3c'); px(x + 1, 6 - h / 2, 1, h + 2, '#c8602c'); } px(2, 6, 1, 2, '#ffe08a'); px(9, 5, 1, 4, '#ffe08a'); px(12, 3, 1, 8, '#c8602c'); });
icon('cinderwitch', 'a2', px => { px.line(12, 1, 6, 8, '#c8602c', 4); px.line(11, 2, 6, 8, '#ff9a3c', 2); px.disc(5, 9, 3.2, '#8c3a44'); px(3, 8, 2, 1, '#ffae45'); px(6, 10, 1, 1, '#ffe08a'); });
icon('cinderwitch', 'ult', px => { px.disc(7, 9, 4, '#c8602c'); px(5, 3, 2, 5, '#c8602c'); px(8, 2, 2, 6, '#ff9a3c'); px(3, 6, 2, 3, '#ff9a3c'); px(10, 6, 1, 3, '#c8602c'); px.disc(7, 10, 2.5, '#ff9a3c'); px(6, 9, 2, 3, '#ffe08a'); px(7, 10, 1, 2, '#fff'); });
icon('falconer', 'primary', px => { px.line(4, 2, 9, 5, '#c08048', 2); px.line(9, 5, 11, 10, '#8a5c36', 2); px.line(4, 2, 11, 11, '#f0e4ba'); px.line(3, 10, 9, 4, '#dfe8f0'); px(2, 10, 2, 2, '#ea5140'); });
icon('falconer', 'a1', px => { px(2, 3, 4, 2, '#6e4528'); px(4, 5, 5, 3, '#8a5c36'); px(6, 7, 4, 3, '#f0e4ba'); px(9, 8, 3, 3, '#a87444'); px(11, 10, 1, 2, '#f2c044'); px(10, 9, 1, 1, '#111'); px(8, 2, 2, 4, '#6e4528'); });
icon('falconer', 'a2', px => { for (const [x, y] of [[4, 4], [9, 3], [7, 9]]) { px(x, y - 2, 1, 4, '#dfe8f0'); px(x - 2, y + 1, 5, 1, '#a4adba'); px(x - 2, y + 2, 1, 1, '#dfe8f0'); px(x + 2, y + 2, 1, 1, '#8a93a4'); } });
icon('falconer', 'ult', px => { for (const [x, y] of [[3, 2], [7, 4], [11, 1], [5, 7], [10, 7]]) { px(x, y, 1, 4, '#c9b083'); px(x - 1, y - 0, 3, 1, '#ea5140'); px(x, y + 4, 1, 1, '#fff'); } px(2, 12, 10, 1, '#93c95f'); });
icon('shade', 'primary', px => { for (const [x, y] of [[11, 3], [12, 7], [11, 11]]) { px.line(4, 7, x, y, '#a5abcc'); px(x - 1, y, 2, 1, '#fff'); } px(2, 6, 3, 3, '#ee4ca4'); });
icon('shade', 'a1', px => { px.line(2, 11, 12, 2, '#ee4ca4', 2); px.line(3, 10, 11, 3, '#fff'); px(3, 3, 2, 3, '#7166b8'); px(9, 9, 2, 3, '#a5abcc'); });
icon('shade', 'a2', px => { px.disc(5, 8, 3, '#7166b8'); px.disc(9, 8, 3, '#7166b8'); px.disc(7, 5, 3, '#8f86d0'); px(5, 7, 2, 1, '#ffe45a'); px(8, 7, 2, 1, '#ffe45a'); });
icon('shade', 'ult', px => { px.disc(7, 7, 4.5, '#ee4ca4'); px.disc(7, 7, 3, '#231c42'); px(7, 1, 1, 12, '#fff'); px(1, 7, 12, 1, '#fff'); px(6, 6, 3, 3, '#ee4ca4'); });
icon('tinker', 'primary', px => { px(2, 4, 7, 4, '#f2c044'); px(2, 7, 7, 1, '#ad7822'); px(3, 8, 2, 4, '#7a5136'); px(9, 5, 2, 2, '#a4adba'); px(12, 5, 1, 1, '#ffe9a0'); px(3, 4, 4, 1, '#ffe9a0'); });
icon('tinker', 'a1', px => { px(4, 4, 5, 4, '#f2c044'); px(9, 5, 3, 2, '#a4adba'); px(3, 8, 7, 1, '#a4adba'); px(3, 9, 2, 3, '#5e6778'); px(8, 9, 2, 3, '#5e6778'); px(6, 2, 1, 2, '#7dff9a'); });
icon('tinker', 'a2', px => { px.ell(7, 10, 5, 2, '#a4adba'); px.line(8, 1, 5, 5, '#74e6f0', 2); px.line(5, 5, 9, 5, '#fff'); px.line(9, 5, 6, 9, '#74e6f0', 2); });
icon('tinker', 'ult', px => { px(3, 3, 8, 6, '#f2c044'); px(4, 4, 6, 3, '#2c7f9e'); px(5, 4, 2, 1, '#74e6f0'); px(1, 5, 2, 4, '#a4adba'); px(11, 5, 2, 4, '#a4adba'); px(4, 9, 2, 3, '#5e6778'); px(8, 9, 2, 3, '#5e6778'); px(3, 8, 8, 1, '#ad7822'); });
icon('chorister', 'primary', px => { px(5, 2, 6, 2, '#62dfe4'); px(5, 2, 1, 8, '#62dfe4'); px(10, 2, 1, 7, '#62dfe4'); px(2, 9, 4, 3, '#f8f6ff'); px(7, 8, 4, 3, '#f8f6ff'); });
icon('chorister', 'a1', px => { for (const y of [3, 6, 9]) px(2, y, 10, 1, '#33909e'); px(6, 3, 3, 8, '#7dff9a'); px(3, 5, 9, 3, '#7dff9a'); px(6, 3, 1, 8, '#c8ffd4'); px(3, 5, 4, 1, '#c8ffd4'); });
icon('chorister', 'a2', px => { px.line(2, 7, 4, 3, '#ff9fc4'); px.line(4, 3, 6, 11, '#ff9fc4'); px.line(6, 11, 8, 2, '#fff'); px.line(8, 2, 10, 10, '#ff9fc4'); px.line(10, 10, 12, 6, '#cb5f96'); });
icon('chorister', 'ult', px => { px(6, 1, 2, 2, '#ffd860'); px(5, 3, 4, 2, '#ffd860'); px(4, 5, 6, 4, '#ffd860'); px(3, 9, 8, 2, '#ffd860'); px(5, 4, 1, 5, '#fff2b0'); px(3, 10, 8, 1, '#bf8a32'); px(6, 11, 2, 1, '#fff'); px(1, 4, 1, 3, '#fff'); px(12, 4, 1, 3, '#fff'); });
// ═════════ portraits (32×32) ═════════
const port = (id, bg, fn) => G.paint('h_' + id + '_portrait', 32, 32, 1, (px, f, c) => { px(0, 0, 32, 32, bg[0]); px.disc(16, 15, 14, bg[1]); px.disc(16, 14, 10, bg[2]); fn(px, PAL[id]); c.globalCompositeOperation = 'destination-in'; px(1, 0, 30, 32, '#000'); }, { outline: false });
port('warden', ['#1b2238', '#26314e', '#334268'], (px, P) => {
  px(18, 1, 0, 0, P.c); px.ell(13, 5, 7, 4, P.C); px.ell(14, 4, 6, 3, P.c); px(12, 1, 5, 1, '#f0787a'); px(5, 5, 4, 8, P.c); px(4, 8, 2, 7, P.C);
  px.ell(15, 33, 15, 10, P.k); px.ell(5, 28, 6, 6, P.d); px.ell(5, 27, 5, 5, P.m); px(2, 24, 4, 1, P.s); px.ell(26, 28, 6, 6, P.k); px.ell(26, 27, 5, 5, P.d); px(1, 29, 9, 1, P.g); px(22, 29, 9, 1, P.G); px(9, 25, 14, 7, P.m); px(16, 25, 7, 7, P.d); px(14, 26, 4, 5, P.g); px(16, 27, 2, 4, P.G);
  px(8, 7, 16, 17, P.d); px(9, 5, 14, 20, P.m); px(11, 4, 10, 2, P.s); px(9, 6, 5, 16, P.s); px(20, 7, 4, 17, P.d); px(8, 11, 16, 1, P.g); px(8, 12, 16, 5, P.k); px(10, 13, 5, 2, P.e); px(18, 13, 5, 2, P.e); px(11, 13, 2, 1, P.y); px(19, 13, 2, 1, P.y); px(8, 17, 16, 1, P.G); px(16, 5, 2, 6, P.g); px(16, 18, 2, 7, P.d); for (const y of [19, 21, 23]) { px(12, y, 3, 1, P.k); px(19, y, 3, 1, P.k); } });
port('cinderwitch', ['#2a1222', '#47203a', '#6e2f3e'], (px, P) => {
  px.ell(16, 34, 12, 10, P.D); px.ell(14, 34, 9, 9, P.d); px(13, 25, 7, 3, P.r); px(14, 24, 5, 3, P.F);
  px.ell(8, 21, 5, 8, P.O); px.ell(24, 21, 5, 8, P.O); px.ell(8, 20, 4, 7, P.o); px.ell(23, 20, 4, 6, P.o); px.ell(16, 18, 7, 7, P.F); px.ell(15, 18, 7, 7, P.f); px(8, 13, 16, 3, P.o); px(9, 15, 3, 3, P.o); px(20, 15, 3, 2, P.O);
  px(11, 18, 3, 3, '#fff'); px(18, 18, 3, 3, '#fff'); px(12, 18, 2, 3, '#7a2f1c'); px(19, 18, 2, 3, '#7a2f1c'); px(12, 18, 1, 1, '#ffd860'); px(19, 18, 1, 1, '#ffd860'); px(10, 17, 4, 1, P.e); px(18, 16, 4, 1, P.e); px(14, 23, 4, 1, '#a8423a'); px(18, 22, 1, 1, '#a8423a'); px(10, 21, 2, 1, '#f0a080'); px(20, 21, 2, 1, '#f0a080'); px(15, 20, 1, 2, P.F);
  px.ell(16, 13, 15, 3, P.H); px.ell(15, 12, 14, 2, P.h); px(4, 11, 10, 1, P.l); for (let i = 0; i < 9; i++) { px(10 + i * .4 - (i > 6 ? 2 : 0), 10 - i, 13 - i * 1.1, 1, P.H); px(10 + i * .4 - (i > 6 ? 2 : 0), 10 - i, 9 - i * .8, 1, P.h); px(10 + i * .4 - (i > 6 ? 2 : 0), 10 - i, 2, 1, P.l); } px(10, 9, 13, 2, P.B); px(10, 9, 9, 1, P.b); px(7, 1, 5, 2, P.h); px(4, 1, 3, 3, P.B); px(5, 0, 2, 3, P.b); px(5, 1, 1, 1, '#fff2b0'); });
port('falconer', ['#132218', '#20402a', '#35623a'], (px, P) => {
  px.ell(16, 34, 15, 9, P.G); px.ell(13, 34, 12, 8, P.g); px(6, 25, 19, 5, P.C); px(6, 24, 16, 4, P.c); px(8, 28, 12, 1, P.C);
  px.disc(16, 15, 11, P.G); px.disc(15, 15, 10.4, P.g); px.ell(12, 8, 6, 3, P.l); px.ell(16, 18, 7.5, 8, P.F); px.ell(15, 18, 7.4, 8, P.f); px(8, 11, 15, 4, P.h); px(8, 14, 3, 5, P.h); px(20, 14, 3, 3, P.h); px(12, 11, 6, 1, '#8a5c36');
  px(11, 18, 3, 3, '#fff'); px(18, 18, 3, 3, '#fff'); px(12, 18, 2, 3, '#326039'); px(19, 18, 2, 3, '#326039'); px(12, 18, 1, 1, '#d8f0b0'); px(19, 18, 1, 1, '#d8f0b0'); px(10, 16, 4, 1, P.h); px(18, 16, 4, 1, P.h); px(15, 20, 2, 2, P.F); px(13, 23, 5, 1, '#9a4a3a'); for (const [x, y] of [[10, 21], [12, 22], [19, 21], [21, 22]]) px(x, y, 1, 1, P.F);
  px(3, 2, 3, 9, P.R); px(4, 1, 3, 10, P.r); px(5, 3, 1, 8, '#ffb090'); px(5, 10, 4, 2, P.b);
  px.ell(26, 22, 5, 5, '#8a5c36'); px.ell(26, 24, 3, 4, P.c); px.disc(25, 16, 3.4, '#a87444'); px(23, 17, 4, 2, P.c); px(23, 15, 2, 2, '#111'); px(23, 15, 1, 1, '#fff'); px(20, 17, 3, 1, '#f2c044'); px(20, 18, 2, 1, '#ad7822'); px(29, 21, 2, 6, '#543622'); });
port('shade', ['#120d22', '#221a42', '#3a2a5e'], (px, P) => {
  px.ell(16, 35, 11, 10, P.P); px.ell(14, 35, 8, 9, P.p); px(5, 1, 3, 9, P.l); px(6, 3, 4, 8, P.p); px(24, 1, 3, 9, P.P); px(22, 3, 4, 8, P.p); px(7, 5, 2, 5, P.S); px(24, 5, 1, 5, P.S);
  px.ell(16, 15, 11, 10, P.P); px.ell(15, 14, 10.4, 9.6, P.p); px.ell(12, 8, 5, 2, P.l); px.ell(16, 17, 8.4, 7, P.k); px(10, 15, 5, 3, P.e); px(18, 15, 5, 3, P.e); px(10, 14, 2, 1, P.k); px(9, 15, 1, 1, P.k); px(14, 15, 1, 1, P.k); px(18, 15, 1, 1, P.k); px(12, 15, 1, 3, '#7a4a10'); px(20, 15, 1, 3, '#7a4a10'); px(10, 17, 1, 1, '#ffb03a'); px(22, 17, 1, 1, '#ffb03a');
  px.ell(16, 24, 11, 4, P.S); px.ell(15, 23, 10.5, 3, P.s); px(8, 22, 9, 1, '#ff8ac6'); px(0, 23, 7, 3, P.s); px(0, 25, 6, 1, P.S); px(0, 28, 5, 2, P.S); px(4, 26, 4, 3, P.S); px.line(21, 31, 28, 22, '#dfe4ff', 2); px(20, 29, 4, 1, '#f0c255'); });
port('tinker', ['#2a1c12', '#4a3018', '#6e4a22'], (px, P) => {
  px(1, 14, 8, 18, P.M); px(1, 14, 6, 17, P.m); px(1, 18, 8, 1, P.Y); px(1, 24, 8, 1, P.Y); px(3, 7, 3, 7, P.M); px(2, 6, 5, 2, P.m); px.disc(4, 3, 2.4, '#b8c4d0'); px.disc(7, 2, 1.6, '#8a93a4');
  px.ell(17, 35, 13, 9, P.R); px.ell(15, 35, 11, 8, P.r); px(13, 27, 2, 5, P.b); px(21, 27, 2, 5, P.B);
  px.ell(17, 17, 10, 9, P.W); px.ell(16, 17, 9.6, 9, P.w); px(9, 12, 16, 10, P.f); px(20, 12, 5, 10, P.F); px.ell(17, 25, 9, 5, P.W); px.ell(16, 24, 8.6, 5, P.w); px(9, 22, 14, 2, P.w); px(15, 19, 4, 3, P.F); px(14, 19, 4, 2, '#f0b484'); px(14, 25, 5, 1, '#8a4a3a');
  px(7, 13, 20, 4, P.B); px.disc(12, 15, 4.4, P.Y); px.disc(22, 15, 4.4, P.Y); px.disc(12, 15, 3.3, P.K); px.disc(22, 15, 3.3, P.K); px.disc(12, 14, 2.2, P.k); px.disc(22, 14, 2.2, P.k); px(10, 13, 2, 1, '#fff'); px(20, 13, 2, 1, '#fff');
  px.ell(16, 8, 10, 6, P.Y); px.ell(15, 7, 9.4, 5.4, P.y); px(4, 9, 25, 2, P.Y); px(5, 9, 18, 1, P.y); px(9, 4, 5, 1, '#fff2b0'); px(15, 1, 3, 8, '#ffe08a'); px.disc(16, 7, 1.6, '#fff'); });
port('chorister', ['#12243a', '#1f4260', '#34708c'], (px, P) => {
  px.ell(16, 35, 14, 9, P.W); px.ell(14, 35, 12, 9, P.w); px(14, 26, 5, 6, P.c); px(17, 26, 2, 6, P.C); px(9, 25, 14, 2, P.g); px(16, 26, 7, 1, P.G); px(6, 29, 2, 3, P.v); px(24, 29, 2, 3, P.v);
  px.disc(16, 15, 10.6, P.H); px.disc(15, 14, 10, P.h); px(5, 14, 5, 11, P.h); px(22, 14, 5, 11, P.H); px.ell(16, 18, 7, 7, P.F); px.ell(15, 18, 7, 7, P.f); px(8, 9, 15, 5, P.h); px(8, 13, 4, 2, P.h); px(10, 6, 7, 1, '#ffd0e2');
  px(10, 18, 4, 1, P.e); px(18, 18, 4, 1, P.e); px(10, 19, 1, 1, P.e); px(21, 19, 1, 1, P.e); px(11, 17, 2, 1, P.e); px(19, 17, 2, 1, P.e); px(10, 21, 2, 1, '#e07a7a'); px(20, 21, 2, 1, '#e07a7a'); px(14, 21, 4, 3, '#4a1c20'); px(15, 23, 2, 1, '#e07a7a'); px(15, 19, 2, 1, P.F);
  px(9, 1, 2, 7, P.g); px(20, 1, 2, 7, P.G); px(9, 7, 13, 2, P.g); px(16, 8, 6, 1, P.G); px(14, 6, 3, 4, P.c); px(14, 6, 1, 2, '#fff'); px(9, 1, 1, 2, '#fff'); px(27, 8, 1, 6, '#fff'); px(25, 13, 3, 2, '#fff'); px(28, 9, 1, 2, '#fff'); px(3, 5, 1, 5, P.c); px(1, 9, 3, 2, P.c); });
}
