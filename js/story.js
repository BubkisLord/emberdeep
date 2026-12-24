// story.js — runs the story: save, echoes, Nan's memories, boss dialogue, and the Hearthside scene. All words live in lore.js / talk.js.
'use strict';
{
const L = G.lore, ST = G.story = {}, ids = Object.keys(L.bosses);
// ================= save =================
const fresh = () => ({ paid: 0, ledger: [], echoes: [], bosses: {}, talk: {}, wins: 0, runs: 0, ended: false, last: '', nan: {} });
const isO = v => v && typeof v === 'object' && !Array.isArray(v);
function load() { const f = fresh(), s = isO(G.save.story) ? G.save.story : {}; for (const k in f) if (typeof s[k] !== typeof f[k] || Array.isArray(f[k]) !== Array.isArray(s[k])) s[k] = f[k]; s.echoes = [...new Set(s.echoes.filter(i => Number.isInteger(i) && i >= 0 && i < L.echoes.length))]; s.ledger = s.ledger.filter(isO); ST.save = G.save.story = s; }
ST.reset = () => { G.save.story = fresh(); load(); home.line = null; }; const S = () => ST.save;
Object.defineProperties(ST, { ledger: { get: () => S().ledger }, echoesFound: { get: () => S().echoes.length } });
const rec = id => S().bosses[id] || (S().bosses[id] = { m: 0, k: 0, s: 0 });
ST.met = id => (S().bosses[id] || {}).m || 0; ST.beaten = () => ids.filter(i => (S().bosses[i] || {}).k > 0).length;
ST.pages = id => { const b = S().bosses[id] || {}; return [b.m > 0, b.k > 0, b.s > 0 || b.k > 1]; };
ST.hasEnded = () => !!S().ended; ST.finish = () => { S().ended = true; S().last = ''; home.line = null; G.persist(); };
const open = t => t === 0 || (t === 1 ? ST.beaten() >= 4 : t === 2 ? S().wins > 0 : S().wins > 0 && ST.beaten() >= 10);
ST.tier = () => [3, 2, 1, 0].find(open);
const avail = () => { const r = []; for (let t = 0; t < 4; t++) if (open(t)) L.echoes.forEach((e, i) => { if (e.t === t && !S().echoes.includes(i)) r.push(i); }); return r; };
ST.nextEcho = () => avail()[0]; ST.echoesLeft = () => avail().length;
ST.canPot = () => !S().ended && S().wins > 0 && S().echoes.length >= L.echoes.length;
ST.hasTally = () => S().echoes.includes(L.echoes.findIndex(e => /Tally, first page/.test(e.title)));
/** one more thing goes on the fire. Returns the memory ('' once the ending has been seen) */
ST.payNext = (cause = '', o = {}) => { if (S().ended) return ''; const i = S().paid++, m = L.memories[i]; if (m) S().ledger.push({ m, cause, cls: o.cls || '', run: S().runs, floor: o.floor || '' }); G.persist(); return m || L.memoryAfter; };
ST.heroName = cls => (L.heroes[cls] || {}).name || (G.classes[cls] || {}).name || 'Somebody';
// ================= run bookkeeping (every machine keeps its own) =================
const hurtBy = {}; let once = {}, deathLine = '', cap = null;
const pay = p => ST.payNext(hurtBy[p.id] || p.lastSrc || 'the dark', { cls: p.cls, floor: G.floor ? G.floor.theme.name : '' });
G.on('runStart', () => { S().runs++; S().last = ''; home.line = null; deathLine = ''; for (const k in hurtBy) delete hurtBy[k]; G.persist(); });
G.on('playerHurt', (p, src) => { hurtBy[p.id] = src; }); let lastDown = null; G.on('down', p => { if (p.local) lastDown = p; });
G.on('phoenix', p => { const m = pay(p); if (m) cap = { t: 0, s: L.runEndPhoenix.replace('{m}', m) }; });
/** called once by ui when a run ends here; returns the small line for the summary */
ST.runEnded = win => { const r = G.run; if (r.storyDone === r.loop + (win ? 'w' : 'l')) return deathLine; r.storyDone = r.loop + (win ? 'w' : 'l'); if (win) { S().wins++; S().last = 'win'; deathLine = S().ended ? '' : L.runEndWin; } else { const p = lastDown && lastDown.local ? lastDown : G.locals()[0], m = p ? pay(p) : ''; S().last = r.pot ? 'pot' : 'lose'; deathLine = m ? L.runEnd.replace('{m}', m) : ''; } home.line = null; G.persist(); return deathLine; };
G.on('stagger', t => { if (L.bosses[t]) { rec(t).s = 1; G.persist(); } });
G.on('floor', () => { cv = null; stamped = null; once = {}; hold = null; ask = null; sub = null; queue = []; cap = null; paper = null; planned = 0; lastDown = null; if (G.isHost()) G.start(seedEchoes()); });
// ================= echoes =================
G.paint('s_echo', 11, 13, 4, (p, f) => { const y = 7, o = [0, 1, 0, -1][f]; p.disc(5.5, y, 4, '#7a2f1c'); p.disc(5.5, y, 3, '#e8762a'); p.disc(5.5 + o * .4, y + .5, 2, '#ffc861'); p(5, y - 1, 2, 2, '#fff4d0'); p(5 + o, 1, 1, 3, '#e8762a'); p(4 + (f % 2) * 2, 2, 1, 1, '#ffc861'); }, { outline: '#2a0f14' });
let planned = 0; const has = (o, p) => (o.s.got || ',').includes(',' + p.id + ',');
/** how many echoes the hungriest player at the table still has open (guests report theirs in meta.ec) */
const wanted = () => Math.max(0, ...G.players.map(p => p.local ? ST.echoesLeft() : +(p.meta || {}).ec || 0)) - G.objs.filter(o => o.type === 's_echo').length;
const put = (r, x, y) => { if (wanted() <= 0) return; if (x == null || G.blocked(x, y, 6, false) || G.tileAt(x, y) !== G.T.FLOOR) { let q = null; for (let i = 0; i < 12; i++) { q = G.freeSpot(r, 0, 8); if (G.tileAt(q.x, q.y) === G.T.FLOOR && !G.objs.some(o => o.room === r && G.dist(o.x, o.y, q.x, q.y) < 22)) break; } x = q.x; y = q.y; } G.addObj('s_echo', x, y, {}, r); planned++; };
function* seedEchoes() { yield .2; const run = G.run, R = G.R; for (const r of G.floor.rooms) if ((r.type === 'secret' || r.type === 'supersecret') && planned < 2) put(r); for (const r of G.floor.rooms) { if (r.type !== 'puzzle' && r.type !== 'treasure') continue; const y = R.chance(.35); if (!y || planned >= 2) continue; if (r.type === 'treasure') put(r); else { planned++; r.data.echo = 1; } } }
G.on('roomClear', r => { if (!G.isHost()) return; if (r.data.echo) { r.data.echo = 0; planned--; G.start(function* () { yield 1.6; put(r); }()); } if (r.type === 'boss') { const f = G.floor; G.start(function* () { yield 2.4; if (G.floor === f) { const c = G.roomCenter(r); put(r, c.x - 46, c.y - 44); } }()); } });
G.objTypes.s_echo = { r: 7, light: 44, label: () => 'Listen', use(o) { if (o.gone) return; o.gone = 1; G.cast('s_echo', o.x | 0, o.y | 0); G.delObj(o); },
  draw(c, o) { const x = o.dx + Math.sin(o.t * .9) * 3, y = o.dy - 7 + Math.sin(o.t * 1.7) * 2.5; G.glow(c, x, y, 22, '#ff9a3c', .3 + .08 * Math.sin(o.t * 3)); G.draw(c, 's_echo', o.t * 7, x, y); if (G.frame % 9 === 0) G.part({ x: x + (Math.random() - .5) * 6, y: y - 3, vx: Math.sin(o.t) * 6, vy: -12, life: .9, col: Math.random() < .5 ? '#ffc861' : '#e8762a' }); } };
G.rpc.s_echo = (x, y) => { G.burst(x, y - 6, 14, ['#ffc861', '#e8762a', '#fff4d0'], 40, .9); const i = ST.nextEcho(); if (i == null) return; S().echoes.push(i); G.persist(); G.sfx('chime', x, y); const e = L.echoes[i]; paper = { t: 0, title: e.title, text: e.text, life: G.clamp(4 + e.text.length * .062, 7, 24) }; };
let paper = null; ST.closePaper = () => { paper = null; };
// ================= Mossop =================
G.on('roomEnter', r => { if (r.type === 'shop' && G.isHost() && S().runs > 1 && G.R.chance(.4)) { const k = G.objs.find(o => o.type === 'd_keeper' && o.room === r); if (k) G.start(function* () { yield .6; G.setObj(k, { say: 'Same as last time? Same as every time.' }); }()); } });
// ================= boss dialogue =================
let hold = null, ask = null, sub = null, queue = [], boss = null, bubble = null; const mode = () => G.settings.talk || 'full', hear = (id, k) => { const t = S().talk[id] || (S().talk[id] = {}); if (!t[k]) { t[k] = 1; G.persist(); } }, heard = (id, k) => !!(S().talk[id] || {})[k];
ST.holding = () => !!hold; ST.talking = () => !!sub && mode() !== 'off'; ST.choosing = () => ask && !ask.done && ask.t > .25 ? ask : null; ST.said = id => S().talk[id] || {};
const dur = s => G.clamp(1.3 + s.length * .043, 1.7, 4.3);
/** gives every word its own moment: '…' drags, full stops breathe, the second voice waits its turn */
function time(o) { const nar = /^\(.*\)$/.test(o.s), up = o.s === o.s.toUpperCase() && /[A-Z]{3}/.test(o.s); let t = nar ? .1 : .16; o.nar = nar; o.v = o.s.split(' / ').map((v, i) => { if (i) t += .22; return { t0: t, w: v.split(' ').map(w => { const q = { s: w, t, caps: /[A-Z]{2}/.test(w) && w === w.toUpperCase(), soft: up }; t += w.length * (nar ? .026 : .021) + .02 + (/…|\.\.\./.test(w) ? .38 : /[.?!]”?$/.test(w) ? .13 : /[,;:—]$/.test(w) ? .07 : 0); return q; }) }; }); o.end = t; o.d = Math.max(o.d, t + 1.15); }
// s: {b boss id, k key of the line (for the Ledger), s text, d seconds, q queue politely}
G.rpc.s_say = o => { const L1 = { ...o, t: 0, n: 0, d: o.d || dur(o.s) }; if (o.q && sub) { queue.push(L1); if (queue.length > 2) queue.shift(); } else { sub = L1; if (!o.q) queue = []; } time(L1); if (o.k) hear(o.b, o.k); };
G.rpc.s_ask = (b, d) => { const T = L.talk[b]; if (T) ask = { b, t: 0, d, sel: 0, r: T.replies.map(r => r[0]) }; hear(b, 'ask'); G.sfx('ribbon'); };
let stamped = null; G.rpc.s_ans = (b, i, pid) => { const r0 = (L.talk[b] || {}).replies; stamped = { i, t: 0, pid, box: (ST.hit || []).slice(), r: r0 ? r0.map(q => q[0]) : ['', ''] }; if (ask) ask.done = true; ask = null; if (sub && sub.p) sub.d = Math.min(sub.d, sub.t + .35); const T = L.talk[b]; if (!T) return; hear(b, 'r' + i); G.sfx('stamp'); G.sfx('crumbs'); };
let cv = null; G.rpc.s_hold = (id, on) => { const he = G.enemy(id); if (on) cv = { t: 0, out: 0, b: he && he.type, id, h: 0 }; else if (cv) { cv.out = .001; G.camLock = null; } if (!on && hold && G.music) G.music('boss'); hold = on ? { id, t: 0 } : null; if (!on) { ask = null; if (sub && sub.p) sub = null; } };
let pick = null, skip = false; G.rpc.s_pick = (i, pid) => { if (G.isHost() && pick === null) pick = [i ? 1 : 0, pid]; }; G.rpc.s_pick.guest = a => a[0] === 0 || a[0] === 1; G.rpc.s_skip = () => { skip = true; }; G.rpc.s_skip.guest = true;
ST.pick = (i, p) => { const a = ST.choosing(); if (!a) return false; p = p || G.locals().find(q => !q.downed && !q.dead); if (!p) return false; a.done = true; G.toHost('s_pick', i, p.id); return true; };
const potLine = n => { const o = G.rng(G.run.seed + ':pot').shuffle(L.bossPot); return o[n % o.length]; };
/** the one meeting where this boss asks something: it is held still until answered, skipped, or left waiting */
function* parley(e, id) {
  const T = L.talk[id], t0 = G.time; pick = null; skip = false; const wait = function* (s, f) { while (s > 0 && !skip && !e.dead && !(f && f()) && G.time - t0 < 14) { yield .05; s -= .05; } }, say = (s, d) => { G.cast('s_say', { b: id, s, d, p: 1 }); return d || dur(s); };
  yield* wait(1.75); if (!skip && !e.dead) { say(T.ask, 9); G.cast('s_ask', id, 7.5); yield* wait(7.5, () => pick); if (pick) { const [i, pid] = pick; G.cast('s_ans', id, i, pid); yield* wait(1.25); if (!skip) yield* wait(say(T.replies[i][1])); } else if (!skip) yield* wait(say('…', .9)); }
  G.cast('s_hold', e.id, 0); yield .1;
}
/** how a meeting opens. Mostly a line over a live fight, often nothing at all; never the same opening twice running */
function opening(id, n) {
  const P = (L.pace || {})[id] || {}, T = L.talk[id], B = L.bosses[id], short = mode() === 'short', r = rec(id), all = { intro: B.intro, a0: T && T.again[0], a1: T && T.again[1] }; if (n === 1) { if (P.first === 'none' || (short && G.R.chance(.5))) return null; r.o = 'intro'; return ['intro', B.intro]; }
  const owed = n === 2 && P.first === 'none' && !heard(id, 'intro'); if (!(owed && !short) && G.R.chance(short ? .72 : .45)) return null;
  let c = ['intro', 'a0', ...(n > 2 ? ['a1'] : [])].filter(k => all[k] && k !== r.o); const u = c.filter(k => !heard(id, k)); if (owed) c = ['intro']; else if (u.length) c = u; if (!c.length) return null; const k = G.R.pick(c); r.o = k; return [k, all[k]];
}
G.on('bossStart', e => {
  const id = e.type; if (!L.bosses[id]) return; const r = rec(id), n = ++r.m, T = L.talk[id], P = (L.pace || {})[id] || {}; boss = { id: e.id, b: id, n: 0, said: 0, one: G.R.i(0, 2), done: T ? [0, 1, 2].every(i => heard(id, 'm' + i)) : false }; G.persist(); if (!G.isHost() || mode() === 'off' || G.bot) return;
  if (G.run.pot) { const s = potLine(G.run.floorN - 1); G.start(function* () { yield .6; G.cast('s_say', { b: id, s }); }()); return; }
  if (T && P.askOn === n) { G.cast('s_hold', e.id, 1); G.start(parley(e, id)); return; } const o = opening(id, n); if (o) G.start(function* () { yield .6; if (!e.dead) G.cast('s_say', { b: id, s: o[1], k: o[0] }); }());
});
G.on('kill', k => { if (!k.boss || !L.bosses[k.type]) return; if (cv) { cv = null; G.camLock = null; } boss = null; hold = null; ask = null; if (once[k.type]) return; once[k.type] = 1; rec(k.type).k++; hear(k.type, 'defeat'); G.persist(); queue = []; if (mode() !== 'off') G.rpc.s_say({ b: k.type, s: L.bosses[k.type].defeat, d: dur(L.bosses[k.type].defeat) + 1 }); });
/** host: lines during the fight, at the boss's hp marks */
function fightTalk() {
  if (!boss || hold || !G.isHost() || mode() === 'off' || G.run.pot) return; const e = G.enemy(boss.id), T = L.talk[boss.b], M = [.66, .45, .2]; if (!e || !T || boss.n > 2) return; const k = e.hp / e.maxHp; if (k > M[boss.n]) return; while (boss.n < 3 && k <= M[boss.n]) boss.n++; const i = boss.n - 1, short = mode() === 'short'; let s = T.mid[i], key = 'm' + i; if (boss.said > 1) return;
  if (i === 1) { const p = G.players.find(p => T.to[p.cls] && !heard(boss.b, 'to_' + p.cls)); if (p) { s = T.to[p.cls]; key = 'to_' + p.cls; } }
  if (key[0] === 'm') { if (boss.done ? i !== boss.one || G.R.chance(.35) : heard(boss.b, key) || G.R.chance(.2)) return; } if (short && G.R.chance(.5)) return; boss.said++; if (s) G.cast('s_say', { b: boss.b, s, k: key, q: 1 });
}
const pv = {};
/** a boss that is talking is kept 'spawning' only while the world steps: that freezes its brain and think(), and nothing can hit it */
const step0 = G.step; G.step = dt => {
  const e = hold && G.enemy(hold.id); if (e) { e.spawnT = 1; hold.t += dt; if (G.bot) skip = true; for (const p of G.locals()) { const I = p.input, q = pv[p.id] || (pv[p.id] = {}), on = I.fire || I.a1 || I.a2 || I.ult || I.dash; q.held = I.fire ? (q.held || 0) + dt : 0; if (!p.downed && hold.t > .8 && !hold.sk && ((on && !q.on) || q.held > 1.6)) { hold.sk = 1; G.toHost('s_skip'); } q.on = on; } if (hold.t > 20) hold = null; } else if (hold && hold.t > 3) hold = null; else if (hold) hold.t += dt;
  if (cv && e && cv.b == null) cv.b = e.type; if (cv && !cv.out && !hold) { cv.out = .001; G.camLock = null; } if (e && cv && cv.t > .9) frameShot(e);
  step0(dt); if (e) e.spawnT = 0; fightTalk();
  if (sub) { sub.t += dt; const n = sub.t < sub.end ? Math.floor(sub.t / .062) : sub.n; if (n > sub.n) { sub.n = n; let w = null, vi = 0; sub.v.forEach((v, i) => { for (const q of v.w) if (q.t <= sub.t) { w = q; vi = i; } }); if (w && !sub.nar && /[a-zA-Z0-9♪]/.test(w.s) && sub.t - w.t < .05 + w.s.length * .024) G.sfx('speech', null, null, (.62 + (G.hash(sub.b) % 90) / 100) * (w.caps && !w.soft ? 1.25 : 1) + (vi % 2 ? .25 : 0)); } if (!sub.open) { sub.open = 1; if (!sub.nar) G.sfx('ribbon'); } if (sub.t > sub.d) sub = queue.shift() || null; }
  if (stamped && (stamped.t += dt) > 1.25) stamped = null;
  if (ask) { ask.t += dt; if (ask.t > ask.d + 1) ask = null; } if (bubble && (bubble.t += dt) > 3) bubble = null; if (cap && (cap.t += dt) > 7) cap = null; if (paper && (paper.t += dt) > paper.life) paper = null;
};
// ================= the faces =================
/* Hand-framed portraits. p: layers [sprite, frame, frame while talking, dx, dy, flip] or a painter (pen, talking); at: middle of the face; w: pixels across the crop; bg: backdrop; m: mouth [x, y, w, h, colour] opened on the talking frame.
   Coordinates are pixels of the first layer's sprite. Floor files own those sprites, so a missing one falls back to the automatic crop. */
const FACE = {
  bonecrypt_maestro: { p: [['bonecrypt_maestro', 0, 0, 0, 0], ['bonecrypt_maestro_head', 0, 1, 6, -23]], at: [24, -6], w: 42, bg: '#3a2a52' },
  bonecrypt_ottoline: { p: [['bonecrypt_otto', 0, 0, 0, 0], ['bonecrypt_otto_head', 0, 1, 8, -12]], at: [18, 1], w: 28, bg: '#4a3a34' },
  sewers_toadking: { p: [['sewers_toad0', 0, 0, 0, 0], ['sewers_crown', 0, 0, 22, -3]], at: [35, 22], w: 56, bg: '#1c3a2c', m: [28, 30, 15, 4, '#4a0f22'] },
  sewers_sluice: { p: [['sewers_dame', 0, 0, 0, 0], (p, t) => { p(21, 19, 11, 1, '#2f6a68'); p(22, 21, 9, 1, '#24504e'); p(29, 11, 2, 3, '#7fb8b0'); p(28, 10, 2, 1, '#7fb8b0'); for (const [x, y] of t ? [[25, 15], [27, 11], [24, 10]] : [[26, 17], [25, 13]]) p(x, y, 2, 2, '#9fe0d4'); }], at: [26, 16], w: 28, bg: '#1d3f44' },
  rootruin_oakenhart: { p: [['rootruin_stag0', 0, 0, 0, 0]], at: [41, 42], w: 42, bg: '#2f4a30', m: [39, 52, 4, 3, '#2a140c'] },
  rootruin_quill: { p: [['rootruin_abel', 0, 0, 0, 0], ['rootruin_abel_hat', 0, 0, -1, -13]], at: [21, 5], w: 42, bg: '#4a4a22', m: [18, 14, 6, 2, '#1c1210'] },
  foundry_boss: { p: [['foundry_face3', 0, 0, 0, 0]], at: [39, 44], w: 42, bg: '#4a2f1c', m: [35, 57, 9, 4, '#3a1412'] },
  foundry_nine: { p: [['foundry_nine_d', 0, 0, 0, 0], (p, t) => { if (t) { p.disc(26, 28.5, 8, '#ffb84a'); p.disc(26, 28.5, 6.5, '#fff0c0'); } else p(22, 24, 3, 3, '#fff4d0'); }], at: [26, 30], w: 42, bg: '#3a1c22' },
  fungal_boss: { p: [['fungal_queen', 0, 0, 0, 0]], at: [39, 28], w: 28, bg: '#4a1f4c', m: [37, 35, 4, 2, '#4a0f3c'] },
  fungal_morel: { p: [['fungal_doc_walk0', 0, 0, 0, 0]], at: [34, 32], w: 28, bg: '#26443c', m: [36, 39, 4, 2, '#3a1418'] },
  library_boss: { p: [['library_hush', 0, 0, 0, 0]], at: [34, 20], w: 28, bg: '#3a2c54', m: [32, 25, 5, 3, '#4a0f22'] },
  library_errata: { p: [['library_blob', 0, 2, 0, 0], ['library_bquill', 0, 0, 52, -34], (p, t) => { for (const s of [-1, 1]) { const x = 42 + s * 9; p(x - 1, 26, 3, 9, '#f4f0e4'); p(x + s * 2 - (s > 0 ? 1 : 0), 25, 2, 2, '#f4f0e4'); p(x + s * 2 - (s > 0 ? 1 : 0), 34, 2, 2, '#f4f0e4'); } t ? p(37, 41, 11, 4, '#e8335a') : p(37, 42, 11, 2, '#f4f0e4'); }], at: [49, 32], w: 44, bg: '#2b2a5c' },
  frost_sisters: { p: [['frost_rime', 0, 0, 0, 0], ['frost_auro', 0, 0, 15, 1, 1]], at: [25, 11], w: 34, bg: '#27406a', m: [18, 11, 3, 2, '#7a1d58'] },
  frost_halloran: { p: [['frost_hcoat', 0, 0, 0, 0], ['frost_hhead', 0, 0, 4, -18]], at: [19, -5], w: 28, bg: '#2a3a5c', m: [18, -1, 4, 2, '#22183a'] },
  forge_smith: { p: [['forge_body', 0, 0, 0, 0], ['forge_head', 0, 0, 11, -27]], at: [29, -11], w: 36, bg: '#4a1f16', m: [25, -6, 7, 3, '#3a0c0c'] },
  forge_hound: { p: [['forge_dhead', 0, 1, 0, 0]], at: [22, 17], w: 42, bg: '#4a2018' },
  sands_sphinx: { p: [['sands_shead', 0, 0, 0, 0]], at: [24, 19], w: 42, bg: '#1f5a58', m: [21, 27, 6, 2, '#4a1c14'] },
  sands_ibbet: { p: [['s_b_ibbet', 0, 1, 0, 0]], at: [20, 19], w: 38, bg: '#5a4626' },
  void_astronomer: { p: [['void_vesper', 0, 0, 0, 0], (p, t) => { if (t) p(26, 15, 5, 4, '#ffffff'); }], at: [25, 17], w: 28, bg: '#1c2250' },
  void_parallax: { p: [['void_parR', 0, 0, -3, 1], ['void_parB', 0, 0, 3, -1]], at: [33, 18], w: 28, bg: '#241a3a', m: [31, 26, 4, 2, '#1a0c20'] },
  crimson_saint: { p: [['crimson_saint', 0, 0, 0, 0]], at: [33, 27], w: 38, bg: '#5a1a28', m: [31, 34, 4, 2, '#3a1408'] },
  crimson_confessor: { p: [['crimson_booth', 0, 0, 0, 0], (p, t) => { for (const x of [33, 40]) { p(x, 35, 4, t ? 3 : 2, '#ffb060'); p(x + 1, 35, 2, 1, '#fff0c0'); } }], at: [38, 37], w: 28, bg: '#3a1418' },
  crystal_oneira: { p: [['crystal_oneira', 0, 0, 0, 0]], at: [25, 36], w: 40, bg: '#4a3a7a', m: [23, 40, 4, 3, '#a01a5a'] },
  crystal_adagio: { p: [['s_b_adagio', 0, 1, 0, 0]], at: [20, 19], w: 38, bg: '#4a5cc0' },
};
/* two that are only a few pixels tall in the room */
G.paint('s_b_adagio', 40, 40, 2, (p, f) => { const K = '#2e2468', A = '#e8f2ff', S = '#b4c8f4', H = '#5a48a8';
  for (const [x, y] of [[3, 6], [34, 4], [7, 21], [35, 17], [2, 30], [30, 9]]) p(x, y, 2, 2, '#e8f2ff');
  p.disc(20, 20, 20, '#dfe8ff'); p.disc(20, 20, 18.6, '#5468cc'); for (const [x, y] of [[7, 12], [32, 9], [5, 22], [34, 20], [29, 5], [8, 28]]) p(x, y, 1, 1, '#ffffff'); p.line(6, 13, 12, 7, '#ffffff');
  p(8, 33, 24, 7, K); p(9, 34, 22, 6, '#ff9ad8'); p(9, 34, 22, 1, '#ffd0ec'); p(16, 28, 8, 8, K); p(17, 28, 6, 8, S); p(12, 31, 5, 4, A); p(23, 31, 5, 4, S); p(14, 34, 2, 4, '#ff6abf'); p(24, 34, 2, 4, '#ff6abf');
  p.ell(20, 7, 5, 4, K); p.ell(20, 7, 4, 3, H); p(18, 5, 2, 1, '#9a8ae8'); p(16, 10, 8, 1, '#ff9ad8'); p.ell(20, 19, 10, 11, K); p.ell(20, 19, 9, 10, A); for (let y = 11; y < 28; y++) p(26 - Math.max(0, y - 23), y, 3, 1, S); p(12, 12, 16, 3, H); p(11, 14, 4, 4, H); p(25, 14, 4, 4, H); p(14, 10, 12, 3, H); p(16, 11, 5, 1, '#9a8ae8');
  for (const x of [13, 22]) { p(x, 19, 5, 1, K); p(x + (x < 20 ? -1 : 5), 18, 1, 1, K); p(x + 1, 20, 1, 1, K); p(x + 3, 20, 1, 1, K); p(x + (x < 20 ? -1 : 2), 22, 4, 2, '#ffb0dc'); } f ? (p(18, 24, 4, 3, '#8a2a7a'), p(19, 25, 2, 1, '#ff9ad8')) : p(18, 25, 4, 1, '#d0408c'); });
G.paint('s_b_ibbet', 40, 40, 2, (p, f) => { const K = '#1a0f1c', L = ['#8a7456', '#c0a67a', '#e6d3a6', '#fbf0d0'];
  p(6, 31, 28, 9, K); p(7, 32, 26, 8, '#4a2a48'); p(7, 32, 9, 8, '#6a4064'); p(17, 30, 7, 10, L[1]); p(17, 34, 7, 1, L[0]); p.ell(20, 20, 12, 13, K); p.ell(20, 20, 11, 12, L[2]); for (let y = 10; y < 32; y++) p(27 - Math.max(0, y - 26), y, 4 - Math.max(0, y - 28), 1, L[1]);
  for (const [x0, y0, x1, y1] of [[10, 14, 29, 17], [9, 20, 20, 18], [10, 25, 30, 23], [12, 29, 28, 27], [22, 22, 30, 20]]) { p.line(x0, y0, x1, y1, L[0]); p.line(x0, y0 - 1, x1, y1 - 1, L[3]); } p(28, 28, 5, 2, L[2]); p(31, 29, 2, 6, L[1]);
  p.ell(25, 19, 5, 4, K); p(23, 17, 4, 4, '#a8ffe4'); p(24, 17, 2, 2, '#fff'); p(12, 19, 5, 1, L[0]); if (f) { p(17, 25, 7, 4, K); p(18, 27, 5, 1, '#6a2a34'); } else p(17, 26, 7, 1, K);
  p(2, 9, 36, 4, K); p(3, 9, 34, 2, '#d02a5e'); p(3, 11, 34, 1, '#7a1038'); p(10, 1, 20, 9, K); p(11, 2, 18, 7, '#3a2440'); p(11, 2, 6, 7, '#5a3a5c'); p(11, 7, 18, 2, '#d02a5e'); p(29, 30, 11, 10, K); p(30, 31, 10, 9, '#6e4426'); p(30, 31, 10, 1, '#cf9c54'); p.disc(35, 36, 3.6, '#cf9c54'); p.disc(35, 36, 2.6, f ? '#ffffff' : '#148a8e'); p(34, 34, 1, 1, '#a8ffe4'); });
const faces = {};
/** boss portrait at an exact size, always at a whole-pixel scale (or a clean half for the little plate). Pulls straight from the floor's own sprites */
ST.bust = (id, W, H, talk) => { const key = id + W + (talk ? 't' : ''); if (faces[key]) return faces[key]; const F = FACE[id], o = G.canvas(W, H), x = o.getContext('2d'); x.imageSmoothingEnabled = false;
  if (!F || F.p.some(l => Array.isArray(l) && !G.sprites[l[0]])) { const b = G.ui.bust(id); if (!b) return null; x.drawImage(b, 0, 0, W, H); return faces[key] = o; }
  const r = W / F.w, z = r < .75 ? .5 : Math.max(1, Math.round(r - .1)), cw = Math.round(W / z), ch = Math.round(H / z), t = G.canvas(cw, ch), y = t.getContext('2d'), sh = x => Math.round(x), p0 = G.pen(y); y.translate(sh(cw / 2 - F.at[0]), sh(ch / 2 - F.at[1]));
  for (const l of F.p) { if (typeof l === 'function') { l(p0, !!talk); continue; } const s = G.sprites[l[0]], im = s.frames[(talk ? l[2] : l[1]) % s.frames.length]; if (l[5]) { y.save(); y.translate(l[3] + s.w, l[4]); y.scale(-1, 1); y.drawImage(im, 0, 0); y.restore(); } else y.drawImage(im, l[3], l[4]); } if (talk && F.m) p0(...F.m);
  const g = G.pen(x), hh = Math.ceil(H / 6); g(0, 0, W, H, F.bg); x.globalAlpha = .16; for (let i = 0; i < 6; i++) g(0, i * hh, W, hh, i < 2 ? '#fff0d0' : i > 3 ? '#000' : F.bg); x.globalAlpha = .1; for (let i = -H; i < W; i += Math.round(W / 5)) for (let j = 0; j < H; j += 2) g(i + j, j, 3, 2, '#fff0d0'); x.globalAlpha = 1; x.drawImage(t, 0, 0, cw * z, ch * z); return faces[key] = o; };

// ================= slate and chalk =================
const hs = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, ptr = { x: -9, y: -9 };
addEventListener('mousemove', e => { const q = document.getElementById('game').getBoundingClientRect(); ptr.x = (e.clientX - q.left) / G.view.scale; ptr.y = (e.clientY - q.top) / G.view.scale; });
/** a broken slab of soot-black slate, hung a little crooked, its edge gone over in chalk. lean = px the right end rises */
function slab(c, x, y, w, h, ac, lean = 3) { const px = G.pen(c), n = 3; for (let i = 0; i < w; i += n) { const k = i / w, d = Math.min(n, w - i), t = Math.round((.5 - k) * lean + hs(i >> 3) * 1.6), b = Math.round((.5 - k) * -lean * .6 - hs((i >> 3) + 90) * 1.6), e = i < 3 || i > w - 5 ? 2 : i < 6 || i > w - 8 ? 1 : 0, Y = y + t + e, H = h - t + b - e * 2; px(x + i, Y - 1, d, H + 3, '#060507'); px(x + i, Y, d, H, '#19161a'); px(x + i, Y, d, 2, '#2c272b'); px(x + i, Y + H - 2, d, 2, '#0e0c0f'); if (hs(i + 5) > .16) px(x + i, Y + 3, d, 1, hs(i + 9) > .45 ? '#cfc5b2' : '#8a8176'); if (hs(i + 40) > .3) px(x + i, Y + H - 4, d, 1, hs(i + 44) > .6 ? '#8a8176' : '#554e4a'); }
  for (let j = 7; j < h - 6; j += 2) { if (hs(j + 200) > .25) px(x + 3 + (hs(j) > .6 ? 1 : 0), y + j, 1, 2, '#8a8176'); if (hs(j + 260) > .35) px(x + w - 5 + (hs(j + 1) > .6 ? 1 : 0), y + j, 1, 2, '#6d655e'); }
  c.globalAlpha = .05; for (let i = 0; i < 5; i++) for (let q = 0; q < 26; q++) px(x + w * (.14 + i * .18) + q * 2, y + h * (.3 + hs(i) * .4) - q * .5 + hs(i + 9) * 6, 2, 3, '#f0e6d6'); c.globalAlpha = 1; if (ac) { px(x + 8, y + h - 7 + Math.round(lean * .4), Math.round(w * .11), 1, ac); } }
/** torn paper tag with a name cut in wood */
function nameTag(c, nm, x, y, col, right) { const w = G.wood.width(nm) + 18, px = G.pen(c); if (right) x -= w; for (let i = 0; i < w; i += 2) { const t = Math.round(-i * .045), a = i < 2 || i > w - 4 ? 3 : i < 4 || i > w - 6 ? 1 : 0, u = y + t + a + (hs(i >> 1) > .7 ? 1 : 0), h = 23 - a * 2 - (hs((i >> 1) + 30) > .6 ? 1 : 0); px(x + i, u - 1, 2, h + 3, '#060507'); px(x + i, u, 2, h, '#e2cfa2'); px(x + i, u, 2, 1, '#f6ead0'); px(x + i, u + h - 2, 2, 2, '#b79a68'); } px(x + 4, y + 9, 3, 3, '#2a1620'); px(x + w - 5, y + 9 - Math.round(w * .045), 2, 5, col); G.wood.draw(c, nm, x + 10, y + 1, '#3a1a20', 'l', 1, { plain: 1, slope: -.045, x0: x + 10 }); return w; }
/** one lick of ember paint behind a chosen word */
function brush(c, x, y, w, h, k = 1) { const px = G.pen(c), W = Math.round(w * k); for (let j = 0; j < h; j++) { const a = Math.round(hs(j + 3) * 7), b = Math.round(hs(j + 17) * 16), sk = Math.round((h - j) * .5); if (hs(j + 51) < .12) continue; px(x + a + sk, y + j, Math.max(1, W - a - b), 1, j < h * .22 ? '#ffb04a' : j < h * .62 ? '#e8641e' : '#a03418'); } }

// ================= overlay (called by the HUD) =================
/** top stack: subtitle, replies, parchment. Returns the new y. box = {x0,x1} free columns, plate(), touch */
ST.drawTop = (c, y, x0, x1, U) => {
  const V = G.view, w = Math.min(300, x1 - x0), cx = Math.round((x0 + x1) / 2); ST.hit = [];
  const held = !!hold, side = !U.port && !held, rm = matchMedia('(prefers-reduced-motion: reduce)').matches, spring = k => { if (k >= 1) return 1; if (k <= 0) return 0; const q = k - 1; return q * q * (3.2 * q + 2.2) + 1; };
  if (sub && !cv && mode() !== 'off') { // landscape fights: a narrow plate under the hearts, clear of the arena. Otherwise a ribbon under the boss bar
    const d0 = G.enemies[sub.b] || {}, ac = d0.color || '#c48a4a', bust = sub.nar ? null : ST.bust(sub.b, 28, 24, sub.t < sub.end && Math.floor(sub.t * 9) % 2), bw = bust ? 33 : 0, maxW = side ? Math.min(158, Math.max(126, V.w * .32)) : Math.min(w, 290), talk = sub.t < sub.end, bar = G.enemyList.some(e => e.type === sub.b && !e.dead); let Y = side ? Math.max(U.left.y, 44) : y; const nm = d0.name || '';
    sub.v.forEach((v, vi) => { const a = sub.t - (vi ? v.t0 - .14 : 0); if (a < 0) return; const right = vi % 2 === 1, bb = vi ? 0 : bw, ls = [[]]; let x = 0; for (const q of v.w) { const ww = G.textW(q.s); if (x && x + ww > maxW - bb - 14) { ls.push([]); x = 0; } ls[ls.length - 1].push([q, x]); x += ww + 4; } const tw = Math.max(...ls.map(l => { const z = l[l.length - 1]; return z ? z[1] + G.textW(z[0].s) : 0; }), !vi && !bar ? G.wood.width(nm) : 0), hd = !vi && !bar ? 23 : 5, h = Math.max(bb ? 30 : 0, ls.length * 10 + hd + 3), wd = tw + bb + 14, shut = Math.max(0, 1 - (sub.d - sub.t) / .12), k = rm ? 1 : sub.nar ? 1 : a < .03 ? .2 : spring(a / .2) * (1 - shut), X0 = side ? U.left.x + (right ? Math.min(14, maxW - wd) : 0) : Math.round(sub.v.length > 1 ? (right ? cx + 10 - wd / 2 + 8 : cx - wd / 2 - 18) : cx - wd / 2), X = Math.max(3, Math.min(V.w - wd - 3, X0 + (rm ? 0 : Math.round((1 - Math.min(1, a / .1)) * (right ? 40 : -40))))), al = sub.nar ? Math.min(1, a * 2.4, (sub.d - sub.t) * 3) : 1;
      if (k > .02) { ribbon(c, X, Y, Math.round(wd * k), h, right ? '#7fc4ff' : ac, (bar && !held ? .56 : .9) * al, sub.nar, right ? wd : 0); if (k > .6) { c.save(); c.beginPath(); c.rect(right ? X + wd - Math.round(wd * k) : X, Y - 4, Math.round(wd * Math.min(1, k)), h + 8); c.clip();
        if (bb) { c.fillStyle = '#060507'; c.fillRect(X + 3, Y + 2, 30, 26); c.fillStyle = '#d8c79c'; c.fillRect(X + 3, Y + 2, 30, 26); c.drawImage(bust, X + 4, Y + 3); }
        if (!vi && !bar) G.wood.draw(c, nm, X + bb + 7, Y + 2, ac); ls.forEach((l, i) => l.forEach(([q, qx]) => { const b = sub.t - q.t; if (b < 0) return; let ox = 0, oy = 0; if (sub.nar) { oy = rm ? 0 : Math.round(Math.sin(sub.t * 1.6 + qx * .05) * 1.2); c.globalAlpha = al * Math.min(1, b * 4); } else if (!rm) { oy = b < .035 ? 3 : b < .075 ? -2 : 0; if (q.caps && (!q.soft || b < .16)) { ox = b < .5 ? Math.round(Math.sin(b * 90)) : 0; if (b < .12) oy -= 1; } } G.text(c, q.s, X + bb + 7 + qx + ox, Y + hd + i * 10 + oy, sub.nar ? '#b3abd0' : q.caps && !q.soft ? ac : right ? '#cfe6ff' : '#fff6e4'); c.globalAlpha = 1; })); c.restore(); } } Y += h + 3; });
    if (!side) y = Y; }
  if (paper) { const a = Math.min(1, paper.t * 4, (paper.life - paper.t) * 2), ls = G.textWrap(paper.text, w - 18), wd = Math.max(G.textW(paper.title), ...ls.map(s => G.textW(s))) + 18, h = ls.length * 10 + 20, x = Math.round(cx - wd / 2); c.globalAlpha = Math.max(0, a) * .95; parchment(c, x, y, wd, h); c.globalAlpha = Math.max(0, a); G.text(c, paper.title, x + 9, y + 5, '#8a3420', 'l', 1, true); ls.forEach((s, i) => G.text(c, s, x + 9, y + 16 + i * 10, '#3a2430', 'l', 1, true)); c.globalAlpha = 1; ST.paperBox = [x, y, wd, h]; y += h + 3; } else ST.paperBox = null;
  return y;
};
/** the light version: a sliver of the same slate, chalk under it. grow = full width when it slides in from the right */
function ribbon(c, x, y, w, h, ac, al, soft, grow) { if (grow) x += grow - w; const px = G.pen(c); c.globalAlpha = al * (soft ? .6 : 1); for (let i = 0; i < w; i += 3) { const t = soft ? 0 : Math.round(hs(i >> 3) * 1.4 + (.5 - i / w) * 2), e = soft ? 0 : i < 3 || i > w - 5 ? 2 : 0; px(x + i, y + t + e, Math.min(3, w - i), h - t - e * 2, '#141114'); } if (!soft) { c.globalAlpha = al * .8; for (let i = 5; i < w - 5; i += 3) if (hs(i + 7) > .22) px(x + i, y + h - 2 - (hs(i >> 4) > .5 ? 1 : 0), 3, 1, i < w * .3 ? ac : '#8a8176'); } c.globalAlpha = 1; }
function parchment(c, x, y, w, h) { c.fillStyle = '#2a1a1a'; c.fillRect(x - 1, y, w + 2, h); c.fillRect(x, y - 1, w, h + 2); c.fillStyle = '#e6d2a4'; c.fillRect(x, y, w, h); c.fillStyle = '#f3e4be'; c.fillRect(x + 2, y + 1, w - 4, h - 3); c.fillStyle = '#c9ab74'; c.fillRect(x, y + h - 1, w, 1); for (let i = 0; i < 6; i++) { const q = (i * 37 + 11) % (w - 6); c.fillRect(x + q, y + h - 1 - i % 2, 3, 1); c.fillRect(x + (q * 3) % (w - 5), y, 2, 1); } c.fillStyle = '#dcc48f'; c.fillRect(x + 3, y + 12, w - 6, 1); }
/** world-anchored bits: the reply over a hero's head, the pot, the quiet caption */
ST.drawWorld = c => {
  const V = G.view, ox = G.cam.ox, oy = G.cam.oy; if (G.run.pot && G.state === 'play') { const p = G.players.find(p => !p.downed && !p.dead); if (p) { const x = Math.round(p.x - ox - p.face * 9), y = Math.round(p.y - oy - 6 + (p.moving ? Math.sin(p.at * 14) * .8 : 0)); G.glow(c, x, y - 2, 20, '#ff9a3c', .34 + .06 * Math.sin(G.time * 5)); G.draw(c, 's_pot', G.time * 5, x, y); } }
  if (bubble) { const p = G.player(bubble.pid); if (p) { const ls = G.textWrap(bubble.s, 130), w = Math.max(...ls.map(s => G.textW(s))) + 10, x = Math.round(G.clamp(p.x - ox - w / 2, 3, V.w - w - 3)), y = Math.round(p.y - oy - 34 - ls.length * 10); c.fillStyle = '#0b0814'; c.fillRect(x - 1, y - 1, w + 2, ls.length * 10 + 7); c.fillStyle = '#efe0c8'; c.fillRect(x, y, w, ls.length * 10 + 5); c.fillRect(Math.round(p.x - ox) - 2, y + ls.length * 10 + 5, 4, 3); ls.forEach((s, i) => G.text(c, s, x + 5, y + 3 + i * 10, '#2a1a2c', 'l', 1, true)); if (bubble.t < .07) { c.globalAlpha = .7; c.fillStyle = '#fff'; c.fillRect(x - 2, y - 2, w + 4, ls.length * 10 + 9); c.globalAlpha = 1; } } }
  if (cap) { c.globalAlpha = G.clamp(Math.min(cap.t, (7 - cap.t) * .7), 0, 1) * .85; const ls = G.textWrap(cap.s, Math.min(V.w - 30, 240)); ls.forEach((s, i) => G.text(c, s, V.w / 2, Math.round(V.h * (V.h > V.w ? .64 : .74)) + i * 10, '#a79fc0', 'c')); c.globalAlpha = 1; }
};
ST.tap = (x, y) => { const inB = b => b && x >= b[0] && y >= b[1] && x <= b[0] + b[2] && y <= b[1] + b[3]; if (ST.choosing()) for (let i = 0; i < (ST.hit || []).length; i++) if (ST.hit[i] && inB(ST.hit[i])) return ST.pick(i); if (paper && paper.t > .6 && inB(ST.paperBox)) { paper = null; return true; } return false; };
// ================= conversation: only while a boss waits for an answer =================
ST.convo = () => !!cv && cv.t > 1.5;
/** where the box goes: across the bottom, or above the thumbs on a tall phone, or between them on a wide one */
function talkBox(touch) {
  const V = G.view, y = G.input.touch.lay || G.input.layout(), port = V.h > V.w; let x = 0, w, bot = V.h - 5; if (port) { x = 5; w = V.w - 10; if (touch) bot = Math.min(...['dash', 'a1', 'a2', 'ult'].map(n => y.btns[n].y - y.btns[n].r)) - 7; } else if (touch) { const d = y.btns.dash, a = y.sw ? d.x + d.r : y.mv.x + y.mv.r, b = y.sw ? y.mv.x - y.mv.r : d.x - d.r; x = Math.round(a + 5); w = Math.round(b - a - 10); } else { w = Math.min(V.w - 12, 452); x = Math.round((V.w - w) / 2); }
  const bs = port || touch ? 2 : 3, inside = !port, rh = touch ? Math.ceil(44 / V.scale) : 21, tx = inside ? 28 * bs + 16 : 9, tw = w - tx - 9; return { x, w, bot, bs, inside, rh, tx, tw, port };
}
/** ease the camera so boss and hero both stand clear of the box */
function frameShot(e) { const V = G.view, B = talkBox(!!G.input.usesTouch()), p = G.locals().filter(q => !q.downed && !q.dead).sort((a, b) => G.dist(a.x, a.y, e.x, e.y) - G.dist(b.x, b.y, e.x, e.y))[0] || G.locals()[0]; if (!p) return; const bh = Math.min(110, G.ui.picH(e.type)) + 6, top = B.port ? 112 : 34, bot = B.bot - (cv.full || 84) - (B.port ? 6 : 10), y0 = e.y - bh, y1 = Math.max(e.y + 12, p.y + 6), mid = y1 - y0 > bot - top ? y0 + (bot - top) / 2 : (y0 + y1) / 2; G.camLock = { x: Math.abs(p.x - e.x) < V.w * .8 ? (e.x + p.x) / 2 : e.x, y: mid + V.h / 2 - (top + bot) / 2 }; }
const wrapV = (v, tw, s) => { const ls = []; v.forEach((q, vi) => { let l = [], x = vi ? 10 * s : 0; for (const w of q.w) { const ww = G.textW(w.s) * s; if (l.length && x + ww > tw) { ls.push(l); l = []; x = vi ? 10 * s : 0; } l.push([w, x, vi]); x += ww + 4 * s; } ls.push(l); }); return ls; };
ST.drawTalk = (c, dt, U) => {
  if (!cv) return; cv.t += dt; if (cv.out && (cv.out += dt) > .16) { cv = null; return; } const t = cv.t - 1.5; ST.hit = []; if (t < 0 || !cv.b) return;
  const V = G.view, B = talkBox(U.touch), rm = matchMedia('(prefers-reduced-motion: reduce)').matches, spring = k => { if (k >= 1) return 1; if (k <= 0) return 0; const q = k - 1; return q * q * (3 * q + 2) + 1; }, d0 = G.enemies[cv.b] || {}, ac = d0.color || '#c48a4a', A = ask && !ask.done ? ask : null, mine = stamped, cur = mine ? null : sub && sub.p ? sub : null, T = L.talk[cv.b], fit = v => { let l = wrapV(v, B.tw, 2); return l.length <= 3 ? [l, 2] : [wrapV(v, B.tw, 1), 1]; };
  const low0 = B.inside && U.touch && !B.port, pad = U.touch ? 14 : 36, room = B.port ? B.w - 7 : low0 ? B.w - 14 : B.tw + 2, wide = f => T.replies.reduce((a, q) => a + f(q[0]) + pad, 5), tight = T.replies.some(q => G.hand.width(q[0]) + pad > room) || low0 && T.replies.reduce((a, q) => a + G.hand.width(q[0]) + pad, 5) > room ? 1 : 0, hw = q => G.hand.width(q, 1, tight), small = low0 && wide(hw) > room && wide(G.textW) <= room || T.replies.some(q => hw(q[0]) + pad > room), rw = small ? G.textW : hw, ws = T.replies.map(q => rw(q[0]) + pad), low = B.inside && U.touch, beside = !B.port && ws[0] + ws[1] + 5 <= (low ? B.w - 14 : B.tw + 2), repH = beside ? B.rh + 5 : B.rh * 2 + 9, txtH = (low ? (cur ? cv.ln = Math.max(2, fit(sub.v)[0].length) : cv.ln || 3) : 3) * 17 + 4, full = low ? Math.max(24 * B.bs + 14, 14 + txtH) + repH : Math.max(B.inside ? 24 * B.bs + 16 : 0, 14 + txtH + repH); cv.full = full; const want = A || mine ? full : Math.max(B.inside ? 24 * B.bs + 16 : 0, 18 + txtH); cv.h = cv.h ? cv.h + (want - cv.h) * Math.min(1, dt * 20) : want;
  const inn = rm ? 1 : spring(t / .24), out = cv.out / .16, H = Math.round(cv.h), y = Math.round(B.bot - H + (1 - inn) * (H + 40) + out * (H + 40)), x = B.x; c.save(); if (mine && mine.t < .12 && !rm) c.translate(Math.round((Math.random() - .5) * 5 * U.shk), Math.round((Math.random() - .5) * 5 * U.shk));
  // the box
  const hc = (G.classes[(G.player((mine || {}).pid) || G.locals()[0] || {}).cls] || {}).color || '#ffc861', ec = mine ? hc : ac, px = G.pen(c); slab(c, x, y, B.w, H, ec);
  // whoever is speaking
  const talk = cur && sub.t < sub.end, bk = rm ? 1 : spring((t - .08) / .22), bw = 28 * B.bs, bh2 = 24 * B.bs, bx = x + 9, by = low ? y + 8 : B.inside ? y + Math.round((H - bh2) / 2) : y - bh2 + 4, open = talk && Math.floor(sub.t * 9) % 2, bob = open && !rm ? -1 : 0, bust = ST.bust(cv.b, bw, bh2, open);
  if (bust) { const Y0 = Math.round(by + bob + (1 - bk) * (B.inside ? 14 : 40)); c.save(); if (!B.inside) { c.beginPath(); c.rect(0, 0, V.w, y + 8); c.clip(); } c.translate(bx + bw / 2, Y0 + bh2 / 2); c.globalAlpha = Math.min(1, bk + .2); const g = G.pen(c), a = -bw / 2, b = -bh2 / 2; g(a - 3, b - 2, bw + 6, bh2 + 5, '#060507'); g(a - 2, b - 2, bw + 4, bh2 + 4, '#d8c79c'); g(a - 2, b - 2, bw + 4, 1, '#f6ead0'); c.drawImage(bust, a, b); if (mine) { c.globalAlpha = .5; g(a, b, bw, bh2, '#141114'); c.globalAlpha = 1; } g(-2, b - 5, 5, 5, '#060507'); g(-1, b - 4, 3, 3, '#c8372a'); g(-1, b - 4, 1, 1, '#ffb09a'); c.restore(); c.globalAlpha = 1; }
  const me = mine && (G.player(mine.pid) || G.locals()[0]), nm = mine ? ST.heroName(me.cls) : d0.name || ''; { const X1 = B.inside ? x + B.tx - 6 : x + bw + 16, Y1 = y - (B.inside ? 15 : 13), fits = q => X1 + G.wood.width(q) + 18 <= V.w - 3, cut = nm.indexOf(' ', nm.includes('&') ? nm.indexOf('&') : 0); if (mine) nameTag(c, nm, x + B.w - 8, Y1, ec, true); else if (fits(nm) || cut < 0) nameTag(c, nm, Math.min(X1, V.w - 21 - G.wood.width(nm)), Y1, ec); else { const n2 = nm.slice(cut + 1); nameTag(c, nm.slice(0, cut), X1, Y1 - 21, ec); nameTag(c, n2, Math.min(X1 + 6, V.w - 21 - G.wood.width(n2)), Y1, ec); } }
  const X = x + B.tx, Y = y + 14;
  if (mine) { const a = mine.t, l1 = G.textWrap(mine.r[mine.i], B.tw, 2), s = l1.length <= 3 ? 2 : 1, ls = s === 2 ? l1 : G.textWrap(mine.r[mine.i], B.tw), g = rm ? 0 : a < .05 ? 2 : a < .09 ? 1 : 0; if (!mine.hit) { mine.hit = 1; U.kick(4); G.sfx('slam'); } c.save(); c.beginPath(); c.rect(x + 3, y + 3, B.w - 6, H - 6); c.clip(); ls.forEach((q, i) => G.text(c, q, X - g * 4, Y + i * 9 * s - g * 3, a < .1 ? '#fff' : hc, 'l', s + g)); c.restore(); }
  else if (cur) { const [ls, s] = fit(sub.v); ls.forEach((l, i) => l.forEach(([q, qx, vi]) => { const b = sub.t - q.t; if (b < 0) return; let ox = 0, oy = 0; if (sub.nar) { oy = rm ? 0 : Math.round(Math.sin(sub.t * 1.6 + qx * .05) * 1.5); c.globalAlpha = Math.min(1, b * 4); } else if (!rm) { oy = b < .035 ? 5 : b < .075 ? -3 : 0; if (q.caps && (!q.soft || b < .16) && b < .5) ox = Math.round(Math.sin(b * 90) * 1.4); } G.text(c, q.s, X + qx + ox, Y + i * 9 * s + oy, sub.nar ? '#b3abd0' : q.caps && !q.soft ? ac : vi % 2 ? '#a8d8ff' : '#fff6e4', 'l', s); c.globalAlpha = 1; })); }
  // replies: chunky, with the hero's face, and the time left as one thin burning line
  const ry = y + H - repH - 4, slot = i => { const in2 = B.inside && !low, bw2 = beside ? ws[i] : B.w - (in2 ? B.tx + 7 : 14), x2 = (in2 ? X - 2 : x + 7) + (beside && i ? ws[0] + 5 : 0); return [x2, ry + (beside ? 0 : i * (B.rh + 3)), bw2, B.rh]; };
  if (A && A.t > .2) T.replies.forEach((q, i) => { const a = A.t - .55 - i * .08; if (a < 0) return; const [x2, y0, w2, h2] = slot(i), y2 = y0 + (rm ? 0 : Math.round((1 - spring(a / .22)) * 30)), on = G.input.scheme === 'pad' ? A.sel === i : !U.touch && ptr.x >= x2 && ptr.x <= x2 + w2 && ptr.y >= y0 && ptr.y <= y0 + h2; if (y2 > y + H - 8) return; const tx2 = x2 + (U.touch ? 7 : 23), tw2 = rw(q[0]), ty = y2 + Math.round(h2 / 2 - 10) + (i ? 1 : 0), sl = i ? .025 : -.03; if (on) { A.hot = A.hot && A.hot.i === i ? A.hot : { i, t: A.t }; brush(c, x2 + 1, y2 + Math.round(h2 / 2) - 7, tw2 + pad, 16, rm ? 1 : Math.min(1, (A.t - A.hot.t) / .1)); } if (!U.touch) { px(x2 + 7, y2 + Math.round(h2 / 2) - 6, 11, 12, '#060507'); px(x2 + 8, y2 + Math.round(h2 / 2) - 5, 9, 10, on ? '#fff4d0' : '#8a8176'); G.text(c, String(i + 1), x2 + 10, y2 + Math.round(h2 / 2) - 3, '#19161a', 'l', 1, true); } if (small) G.text(c, q[0], tx2, ty + 6, on ? '#fff8e6' : '#e9dfcb'); else G.hand.draw(c, q[0], tx2, ty - (on && !rm ? 1 : 0), on ? '#fff8e6' : '#e9dfcb', 'l', 1, { slope: sl, tight, x0: tx2, out: '#060507' }); if (!on) for (let k = 0; k < tw2; k += 3) if (hs(k + i * 60) > .3) px(tx2 + k, ty + 19 + Math.round(k * sl), 3, 1, '#6d655e'); if (a > .1) ST.hit[i] = [x2, y0, w2, h2]; });
  if (mine && mine.t < .5 && !rm) mine.box.forEach((b, i) => { if (!b) return; const a = mine.t; if (i === mine.i) { if (a < .12) { const g = Math.round(a * 60); c.globalAlpha = 1 - a / .12; px(b[0] - g, b[1] - g, b[2] + g * 2, b[3] + g * 2, '#fff4d0'); c.globalAlpha = 1; } return; } for (let q = 0; q < b[2]; q += 6) for (let z = 0; z < b[3]; z += 6) { const v = ((q * 7 + z * 13) % 11) / 11, f = Math.max(0, a - v * .12); if (f > .4) continue; c.globalAlpha = 1 - f * 2.4; px(b[0] + q + (v - .5) * 50 * f, b[1] + z + 340 * f * f, 6 - f * 7, 6 - f * 7, (q + z) % 4 ? '#cfc5b2' : '#8a8176'); } c.globalAlpha = 1; });
  if (A) { const k = Math.max(0, 1 - A.t / A.d), wd = Math.round((B.w - 8) * k); px(x + 4, y + H - 2, wd, 2, k < .25 ? '#ff5a2a' : '#ff9a3c'); if (wd > 2) { px(x + 3 + wd, y + H - 3, 2, 3, '#fff4d0'); if (!rm && Math.random() < .35) U.shards(x + 4 + wd, y + H - 2, 1, ['#ffc861', '#ff9a3c'], 26, { a: -1.57, arc: 1.6, g: -10 }); } }
  c.restore();
};
ST.floorLine = n => G.run && G.run.pot ? L.pot.floorIn[(n - 1) % L.pot.floorIn.length] : null;
// ================= Nan =================
const home = { line: null, cold: false };
ST.stage = () => { if (ST.echoesFound >= L.echoes.length) return 4; let s = L.nan.findIndex(n => S().paid <= n.upTo); if (s < 0) s = 4; const t2 = L.echoes.every((e, i) => e.t > 2 || S().echoes.includes(i)); return t2 ? Math.max(3, s) : s; };
/** choose what Nan says; `more` = tapped for another line */
ST.nanLine = (more, first) => {
  if (home.line && !more) return home.line; if (first) more = false; const s = S(), from = (tag, list) => { const seen = s.nan[tag] || (s.nan[tag] = []); let c = list.map((_, i) => i).filter(i => !seen.includes(i)); if (!c.length) { seen.length = 0; c = list.map((_, i) => i).filter(i => list.length < 2 || list[i] !== home.line); } const i = c[0]; seen.push(i); return list[i]; };
  let l; home.cold = false; if (s.ended) l = from('after', L.nanAfter); else if (s.last === 'pot' && !more) { l = L.nanAfterFail; home.cold = true; s.last = ''; } else if (s.last === 'win' && !more) { l = from('win', L.nanWin); s.last = ''; } else if (ST.canPot() && !more) l = L.nanReady; else { const k = ST.stage(); l = from('s' + k, L.nan[k].lines); } G.persist(); return home.line = l;
};
ST.fill = (l, cls) => { const K = Object.keys(L.heroes).filter(k => !L.heroes[k].guest), h = L.heroes[cls] || L.heroes[K[0]], w = L.heroes[K[(K.indexOf(cls) + 1 + S().runs) % K.length]], o = w === h ? L.heroes[K[(K.indexOf(cls) + 2) % K.length]] : w; return l.replace(/\{n\}/g, h.nan).replace(/\{h\}/g, h.name).replace(/\{w\}/g, o.name); };
// ================= Nan and her pot, painted =================
{
  const P = { w: '#fbf6ec', W: '#cbbfd0', s: '#eab88e', S: '#c08562', k: '#241626', p: '#e58b78', d: '#6a5690', D: '#443564', a: '#f2e6c8', A: '#c8b086', b: '#2c1a26', g: '#b98a4a' };
  const top = ['....ww......', '...wwWw.....', '....ww......', '..wwwwwww...', '.wwwsssww...', '.wwsskssk...', '.wWspssps...', '..WsssssS...'], body = ['..ddaadd....', '.dddaaadd...', '.ddsaaads...', '.dddaaadd...', '.dDdaaadd...', '..DdaaAd....', '..DdaaAd....', '..DDdAdD....'], stir = ['..ddaadd....', '.dddaaassggg', '.dddaaadd..g', '.dddaaadd..g', '.dDdaaadd...', '..DdaaAd....', '..DdaaAd....', '..DDdAdD....'];
  G.sprite('s_nan', { pal: P, frames: [[...top, ...body, '...bb.bb....'], ['............', ...top, ...body.slice(1), '...bb.bb....'], [...top, ...body, '..bb...bb...'], ['............', ...top, ...body.slice(1), '....bbb.....'], [...top, ...stir, '...bb.bb....'], ['............', ...top, ...stir.slice(0, 7), '...bb.bb....']], ox: 7, oy: 17 });
  G.paint('s_pot', 13, 12, 3, (p, f) => { p.ell(6.5, 7, 6, 5, '#2a2434'); p.ell(6.5, 6.5, 5, 4, '#453c54'); p(2, 6, 2, 3, '#6a5f7c'); p(1, 3, 11, 2, '#5a5068'); p(2, 2, 9, 2, '#e8762a'); p(3 + f, 2, 5, 1, '#ffc861'); p(5 + (f % 2), 2, 2, 1, '#fff4d0'); p(0, 5, 1, 3, '#453c54'); p(12, 5, 1, 3, '#453c54'); }, { outline: '#14101e' });
}
const RAMP = { night: ['#0d0914', '#17101d', '#241727', '#372330', '#523535', '#75503d', '#a07148', '#cd9a5e'], moon: ['#0d0914', '#131022', '#1c1a34', '#2a2a4c', '#3e4168', '#59608a', '#7f8bb0', '#aab8d4'], dawn: ['#3a2836', '#543c44', '#745450', '#96705c', '#b88f6a', '#d6b37e', '#eed39a', '#fff0c4'] }, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
for (const k in RAMP) RAMP[k] = RAMP[k].map(hx); const nz = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), f = (a, b) => (((a * 374761393 + b * 668265263 + s * 1442695) ^ (a * b * 1274126177)) >>> 0) % 1000 / 1000, u = x - xi, v = y - yi; return G.lerp(G.lerp(f(xi, yi), f(xi + 1, yi), u), G.lerp(f(xi, yi + 1), f(xi + 1, yi + 1), u), v); };
const mix = (a, b, k) => { const p = hx(a), q = hx(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const TREE = {}; function outside(dawn) { if (TREE[dawn]) return TREE[dawn]; const c = G.canvas(40, 36), p = G.pen(c.getContext('2d')); const sky = dawn ? ['#ffe9b0', '#ffdc98', '#fbc98a', '#f0b48c', '#d8a898'] : ['#0b1028', '#101634', '#161e44', '#1e2852', '#27325e']; for (let y = 0; y < 36; y++) for (let x = 0; x < 40; x++) p(x, y, 1, 1, sky[G.clamp(Math.floor((dawn ? 1 - y / 36 : y / 36) * 4.4 + B4[(y & 3) * 4 + (x & 3)] * .9), 0, 4)]); if (dawn) { p.disc(10, 19, 6, '#fff6d8'); p.disc(10, 19, 4, '#ffffff'); } const t = dawn ? '#5a4238' : '#060814'; p.ell(24, 34, 26, 6, dawn ? '#b8c88a' : '#8a9cc8'); p.ell(24, 35, 26, 5, dawn ? '#9ab070' : '#b4c4e4'); p.line(27, 31, 27, 14, t, 3); p.line(27, 18, 18, 8, t, 2); p.line(27, 16, 35, 6, t, 2); p.line(27, 15, 26, 3, t); p.line(21, 11, 14, 9, t); p.line(20, 10, 19, 3, t); p.line(32, 9, 38, 10, t); p.line(33, 8, 32, 2, t); p.line(23, 13, 17, 15, t); if (dawn) for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 3 + (i * 7 % 10); p(27 + Math.cos(a) * r * 1.1, 8 + Math.sin(a) * r * .7, 2, 2, ['#8fb45a', '#b8cf74', '#6f9648'][i % 3]); } else { p(18, 7, 3, 1, '#b4c4e4'); p(33, 5, 3, 1, '#b4c4e4'); p(14, 8, 3, 1, '#b4c4e4'); } return TREE[dawn] = c; }
// ================= the tavern (js/tavern.js) borrows the brushes and the last run =================
ST.kit = { RAMP, B4, nz, mix, hx, outside };
/** 'night' | 'cold' (the pot came back) | 'dawn' (after the ending) */
ST.mood = () => S().ended ? 'dawn' : home.cold || S().last === 'pot' ? 'cold' : 'night';
/** how the last run went ('win' | 'lose' | 'pot'), until somebody has talked to Nan about it */
ST.news = () => S().ended ? '' : S().last;
/** what Nan says when you walk up to the bar: about the run you just came back from if there was one */
ST.greet = () => {
  if (S().last === 'lose' && ST.canPot()) S().last = ''; if (S().last !== 'lose' || S().ended) return ST.nanLine(true, true); const s = S(), k = ST.stage(), pool = L.nanBack[k], seen = s.nan['b' + k] || (s.nan['b' + k] = []); let i = pool.findIndex((_, j) => !seen.includes(j)); if (i < 0) { seen.length = 0; i = 0; } seen.push(i); s.last = '';
  const d = s.ledger[s.ledger.length - 1] || {}, c = d.cause || 'the dark'; home.cold = false; home.line = pool[i].replace(/\{K\}/g, c[0].toUpperCase() + c.slice(1)).replace(/\{k\}/g, c).replace(/\{f\}/g, (d.floor || 'the dark').replace(/^The /, 'the ')); G.persist(); return home.line;
};
/** the next line out of a list, going round. Kept in the save so nobody repeats themselves too soon */
ST.turn = (tag, list) => { const n = S().nan, i = ((n['t_' + tag] || [0])[0]) % list.length; n['t_' + tag] = [i + 1]; G.persist(); return list[i]; };
// ================= boot =================
load();
G.on('boot', () => { if (G.debug) G.debug.story = ({ echoes = 0, deaths = 0, wins = 0, bosses = 0, ended = false } = {}) => { ST.reset(); const s = S(); s.wins = wins; s.runs = deaths + wins; ids.slice(0, bosses).forEach((id, i) => { s.bosses[id] = { m: 1 + i % 3, k: 1 + i % 2, s: i % 4 ? 0 : 1 }; s.talk[id] = { intro: 1, ask: 1, ['r' + i % 2]: 1, m0: 1, defeat: 1 }; }); const K = Object.keys(L.heroes).filter(k => !L.heroes[k].guest), th = Object.values(G.themes); for (let i = 0; i < deaths; i++) { s.runs = i + 1; ST.payNext(['a tape measure', 'a stray bullet', 'a long fall', 'Bulgor'][i % 4], { cls: K[i * 5 % 6], floor: (th[i * 3 % th.length] || {}).name }); } s.runs = deaths + wins; const ord = L.echoes.map((e, i) => i).sort((a, b) => L.echoes[a].t - L.echoes[b].t || a - b); s.echoes = ord.slice(0, echoes); s.ended = !!ended; if (deaths || wins) s.last = wins ? 'win' : 'lose'; G.persist(); return { tier: ST.tier(), stage: ST.stage(), canPot: ST.canPot() }; }; });
}
