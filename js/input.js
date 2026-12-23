// input.js — keyboard/mouse, second keyboard player, gamepads and touch → player.input. Also feeds menu navigation.
'use strict';
{
const cv = document.getElementById('game'), stage = cv.parentElement, K = {}, L = {}, M = { x: 240, y: 135, b0: 0, b2: 0, l0: 0, l2: 0, at: 0, cx: 0, cy: 0 };
const blocked = () => !!(G.ui && (G.ui.blocking && G.ui.blocking() || G.ui.seq && G.ui.seq()));            // a menu is open: the hero must stand still
const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); };
const clampA = G.clamp, inp = G.input = { scheme: 'kbm', map: {}, pads: [], touchSeen: false, touchOn: false, padErr: false };
/** map: slot → device id ('kbm','kb2','pad0'..'pad3','touch') for shared-screen play; empty = one player using anything */
inp.setMap = m => { inp.map = m || {}; };
const KBM = { up: ['KeyW'], dn: ['KeyS'], lf: ['KeyA'], rt: ['KeyD'], a1: ['KeyQ'], a2: ['KeyE'], ult: ['KeyR'], dash: ['Space'], use: ['KeyF'] };
const KB2 = { up: ['ArrowUp'], dn: ['ArrowDown'], lf: ['ArrowLeft'], rt: ['ArrowRight'], fire: ['KeyK', 'Numpad0'], a1: ['KeyL', 'Numpad1'], a2: ['Semicolon', 'Numpad2'], ult: ['KeyP', 'Numpad3'], dash: ['KeyM', 'ShiftRight', 'NumpadEnter'], use: ['KeyO', 'Numpad5'] };
const GAME = new Set([...Object.values(KBM), ...Object.values(KB2)].flat().concat(['Tab', 'Enter']));
const down = l => { let r = false; if (l) for (const c of l) if (K[c] || L[c]) { r = true; L[c] = 0; } return r; };   // L latches taps shorter than a frame
const setScheme = s => { if (inp.scheme !== s) { inp.scheme = s; if (G.ui && G.ui.onScheme) G.ui.onScheme(s); } }; inp.setScheme = setScheme;
// ---------- keyboard ----------
addEventListener('keydown', e => {
  if (typing(e)) { if (G.ui && G.ui.key) G.ui.key(e, true); return; } const c = e.code; if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (GAME.has(c) || /^Arrow/.test(c)) { if (!(e.target && e.target.tagName === 'BUTTON' && (c === 'Enter' || c === 'Space') && blocked())) e.preventDefault(); }
  if (!e.repeat) { K[c] = 1; if (!blocked()) L[c] = 1; } if (inp.touchOn && !e.repeat) inp.touchOn = false; if (GAME.has(c)) setScheme(Object.values(KB2).some(l => l.includes(c)) && !/^Arrow/.test(c) ? 'kb2' : /^Arrow/.test(c) ? inp.scheme === 'kb2' ? 'kb2' : 'kbm' : 'kbm');
  if (!blocked() && !e.repeat && G.story && G.story.choosing() && /^(Digit|Numpad)[12]$/.test(c)) { G.story.pick(+c.slice(-1) - 1); L[c] = K[c] = 0; return; }
  if (G.ui && G.ui.key) G.ui.key(e, false);
});
addEventListener('keyup', e => { K[e.code] = 0; });
// ---------- mouse ----------
const mpos = e => { M.cx = e.clientX; M.cy = e.clientY; const r = cv.getBoundingClientRect(); M.x = (e.clientX - r.left) / G.view.scale; M.y = (e.clientY - r.top) / G.view.scale; M.at = performance.now(); };
let lastTouch = -1e9; const ghost = () => performance.now() - lastTouch < 900;   // browsers replay taps as mouse events
addEventListener('mousemove', e => { if (ghost()) return; mpos(e); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1 && !blocked()) { inp.touchOn = false; setScheme('kbm'); } });
cv.addEventListener('mousedown', e => { if (ghost()) return; mpos(e); window.focus(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (blocked()) return; if (G.ui && G.ui.canvasTap && G.ui.canvasTap(M.x, M.y)) return; inp.touchOn = false; setScheme('kbm'); M['b' + e.button] = 1; M['l' + e.button] = 1; e.preventDefault(); });
addEventListener('mouseup', e => { M['b' + e.button] = 0; }); addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
// ---------- touch ----------
const T = inp.touch = { move: null, aim: null, btn: {}, lay: null }; const ids = {};
let safe = { l: 0, r: 0, t: 0, b: 0 }; const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe);
/** touch layout in game pixels; sizes are chosen in CSS pixels so thumbs always get the same room */
inp.layout = () => {
  const s = getComputedStyle(probe); safe = { l: parseFloat(s.paddingLeft) || 0, r: parseFloat(s.paddingRight) || 0, t: parseFloat(s.paddingTop) || 0, b: parseFloat(s.paddingBottom) || 0 };
  const q = G.view.scale, W = stage.clientWidth, H = stage.clientHeight, k = clampA(Math.min(W, H) / 390, .86, 1.25) * (G.settings.touchSize || 1), port = H > W, sw = G.settings.swap ? 1 : 0, X = x => (sw ? W - x : x) / q;
  const R = 46 * k, ax = W - safe.r - (port ? 74 : 86) * k, ay = H - safe.b - (port ? 92 : 78) * k, mx = safe.l + (port ? 80 : 98) * k, my = ay, B = {}, arc = (n, deg, d, r) => { const a = deg * Math.PI / 180; B[n] = { x: X(ax + Math.cos(a) * d * k), y: (ay + Math.sin(a) * d * k) / q, r: r * k / q }; };
  arc('dash', 176, 96, 27); arc('a1', 211, 98, 25); arc('a2', 245, 98, 25); arc('ult', 279, 98, 26); arc('use', port ? 228 : 226, port ? 160 : 158, 27);
  B.pause = { x: (W - safe.r - 24) / q, y: (safe.t + 24) / q, r: 22 / q, hud: 1 };
  T.lay = { q, port, mv: { x: X(mx), y: my / q, r: R * 1.08 / q }, fire: { x: X(ax), y: ay / q, r: R / q }, btns: B, split: (sw ? W - W * .46 : W * .46) / q, sw, safe: { l: safe.l / q, r: safe.r / q, t: safe.t / q, b: safe.b / q } }; return T.lay;
};
G.on('resize', () => { if (G.settings) inp.layout(); });
const tp = t => { const r = cv.getBoundingClientRect(); return [(t.clientX - r.left) / G.view.scale, (t.clientY - r.top) / G.view.scale]; };
function tstart(e) {
  lastTouch = performance.now(); inp.touchSeen = true; if (blocked() || G.state !== 'play') return; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); inp.touchOn = true; setScheme('touch'); const Y = T.lay || inp.layout();
  for (const t of e.changedTouches) {
    const [x, y] = tp(t); let hit = null, bd = 1e9; for (const n in Y.btns) { if (n === 'use' && !inp.useVisible) continue; const b = Y.btns[n], d = Math.hypot(x - b.x, y - b.y); if (d < b.r * 1.22 && d < bd) { bd = d; hit = n; } }
    if (hit === 'pause') { if (G.ui.pause) G.ui.pause(); continue; } if (hit) { ids[t.identifier] = 'b:' + hit; T.btn[hit] = 1; L['t_' + hit] = 1; continue; }
    if (G.ui && G.ui.canvasTap && G.ui.canvasTap(x, y)) continue;
    const left = Y.sw ? x > Y.split : x < Y.split; if (left && !T.move) { const r = Y.mv.r, cx = clampA(x, r * .6, G.view.w - r * .6), cy = Math.min(y, G.view.h - r * .6); T.move = { id: t.identifier, ox: cx, oy: cy, x, y }; ids[t.identifier] = 'move'; }
    else if (!left && !T.aim) { const f = Y.fire, near = Math.hypot(x - f.x, y - f.y) < f.r * 1.15; T.aim = { id: t.identifier, ox: near ? f.x : x, oy: near ? f.y : y, x, y, sx: x, sy: y, drag: false }; ids[t.identifier] = 'aim'; }
  }
}
function tmove(e) { lastTouch = performance.now(); if (!Object.keys(ids).length) return; e.preventDefault(); const Y = T.lay; for (const t of e.changedTouches) { const w = ids[t.identifier]; if (!w) continue; const [x, y] = tp(t); if (w === 'move' && T.move) { const m = T.move; m.x = x; m.y = y; const d = Math.hypot(x - m.ox, y - m.oy), r = Y.mv.r; if (d > r) { m.ox += (x - m.ox) * (1 - r / d); m.oy += (y - m.oy) * (1 - r / d); } } else if (w === 'aim' && T.aim) { const a = T.aim; a.x = x; a.y = y; if (Math.hypot(x - a.sx, y - a.sy) > 11 / Y.q) a.drag = true; } } }
function tend(e) { lastTouch = performance.now(); for (const t of e.changedTouches) { const w = ids[t.identifier]; if (!w) continue; delete ids[t.identifier]; if (w === 'move') T.move = null; else if (w === 'aim') T.aim = null; else T.btn[w.slice(2)] = 0; if (e.cancelable) e.preventDefault(); } }
cv.addEventListener('touchstart', tstart, { passive: false }); addEventListener('touchmove', tmove, { passive: false }); addEventListener('touchend', tend, { passive: false }); addEventListener('touchcancel', tend, { passive: false });
if (matchMedia && matchMedia('(pointer: coarse)').matches) { inp.touchSeen = inp.touchOn = true; inp.scheme = 'touch'; }
// ---------- release everything ----------
inp.release = () => { for (const k in K) K[k] = 0; for (const k in L) L[k] = 0; M.b0 = M.b2 = M.l0 = M.l2 = 0; T.move = T.aim = null; T.btn = {}; for (const k in ids) delete ids[k]; };
addEventListener('blur', () => { inp.release(); if (!inp.touchOn && G.ui && G.ui.autoPause) G.ui.autoPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { inp.release(); if (G.ui && G.ui.autoPause) G.ui.autoPause(); } });
// ---------- gamepads ----------
const padMute = {}, PB = { a1: 4, a2: 5, ult: 3, dash: [0, 6], use: 2 }, prevPad = {}, rep = {};
function readPads() { if (inp.padErr || !navigator.getGamepads) return []; try { return Array.from(navigator.getGamepads()).filter(Boolean); } catch (e) { inp.padErr = true; return []; } }   // blocked by permissions policy in some frames
const dz = (x, y, d = .22) => { const m = Math.hypot(x, y); if (m < d) return [0, 0, 0]; const k = Math.min(1, (m - d) / (.95 - d)) / m; return [x * k, y * k, Math.min(1, (m - d) / (.95 - d))]; };
inp.frame = dt => {
  const list = readPads(); inp.pads = list.map(p => p.index);
  for (const p of list) {
    const id = 'pad' + p.index, pv = prevPad[id] || {}, nw = {}; p.buttons.forEach((b, i) => { nw[i] = b.pressed || b.value > .4; }); const [x, y] = dz(p.axes[0] || 0, p.axes[1] || 0, .35); const used = Object.values(nw).some(Boolean) || Math.hypot(p.axes[0] || 0, p.axes[1] || 0) > .4 || Math.hypot(p.axes[2] || 0, p.axes[3] || 0) > .4;
    if (used) { if (!prevPad[id]) G.audioBoot && 0; inp.touchOn = false; setScheme('pad'); inp.lastPad = id; } const hit = i => nw[i] && !pv[i];
    if (hit(9)) G.ui && G.ui.padKey && G.ui.padKey(id, 'start'); else if ((blocked() || G.ui && G.ui.seq && G.ui.seq()) && G.ui.padKey) {
      const dir = nw[12] || y < -.5 ? 'up' : nw[13] || y > .5 ? 'down' : nw[14] || x < -.5 ? 'left' : nw[15] || x > .5 ? 'right' : null, r = rep[id] || (rep[id] = { d: null, t: 0 }); if (dir !== r.d) { r.d = dir; r.t = .38; if (dir) G.ui.padKey(id, dir); } else if (dir && (r.t -= dt) <= 0) { r.t = .12; G.ui.padKey(id, dir); }
      if (hit(0)) G.ui.padKey(id, 'ok'); if (hit(1)) G.ui.padKey(id, 'back'); if (hit(4)) G.ui.padKey(id, 'l'); if (hit(5)) G.ui.padKey(id, 'r'); if (hit(3) || hit(2)) G.ui.padKey(id, 'alt');
    } else if (G.story && G.story.choosing()) { const q = G.story.choosing(); if (hit(14) || hit(12)) q.sel = 0; if (hit(15) || hit(13)) q.sel = 1; if (hit(0)) { G.story.pick(q.sel, G.locals().find(p => inp.deviceOf(p) === id)); padMute[id] = 1; } } else { if (hit(8) && G.ui) G.ui.toggleMap && G.ui.toggleMap(); for (const n in PB) for (const i of [].concat(PB[n])) if (hit(i)) L[id + n] = 1; }
    prevPad[id] = nw;
  }
};
// ---------- auto-aim ----------
const sticky = {};
/** closest shootable enemy, preferring the current target; falls back to nothing */
inp.target = (p, range = 210) => { let b = null, bs = 1e9; for (const e of G.enemyList) { if (e.dead || e.flags & 32 || e.spawnT > 0) continue; const d = G.dist(p.x, p.y, e.x, e.y) - e.r; if (d > range) continue; let s = d + (e.flags & 16 ? 120 : 0) - (sticky[p.id] === e.id ? 26 : 0); if (s >= bs) continue; if (!G.los(p.x, p.y - 3, e.x, e.y)) { s += 160; if (s >= bs) continue; } bs = s; b = e; } sticky[p.id] = b ? b.id : 0; return b; };
const aimAuto = (p, I, st) => { const t = G.settings.autoaim !== false ? inp.target(p) : null; if (t) { st.a = G.ang(p.x, p.y - 4, t.x + (t.vx || 0) * .1, t.y); return true; } if (Math.hypot(I.mx, I.my) > .25) st.a = Math.atan2(I.my, I.mx); return false; };
const AS = {}; // per-player aim memory
// ---------- poll: called every simulation step for each local player ----------
const zero = I => { I.tx = I.ty = null; I.tilt = 0; I.trig = I.cancel = I.touchUp = false; I.mx = I.my = 0; I.fire = I.a1 = I.a2 = I.ult = I.dash = I.use = false; };
inp.deviceOf = p => { const L2 = G.locals(); if (L2.length > 1) return inp.map[p.slot] || (p.slot === L2[0].slot && !Object.keys(inp.map).length ? 'auto' : null); return inp.map[p.slot] && Object.keys(inp.map).length > 1 ? inp.map[p.slot] : 'auto'; };
/** scheme used for key hints: 'kbm' | 'kb2' | 'pad' | 'touch' */
inp.hintOf = p => { const d = inp.deviceOf(p); return d === 'auto' ? inp.scheme : d ? d.slice(0, 3) === 'pad' ? 'pad' : d : 'none'; };
inp.poll = (p, dt) => {
  const I = p.input; zero(I); if (blocked()) return; const dev = inp.deviceOf(p), auto = dev === 'auto', st = AS[p.id] || (AS[p.id] = { a: 0 }); I.aim = st.a; if (!dev) return; let aimed = false, wantFire = false;
  if (auto || dev === 'kbm') {
    I.mx += (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); I.my += (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0); if (M.b0 || M.l0) { I.fire = I.trig = true; aimed = true; } M.l0 = 0; if (M.b2 || M.l2) { if (p.tgt || p.rmbHold) { I.cancel = true; p.rmbHold = !!M.b2; } else I.a1 = true; } else p.rmbHold = false; M.l2 = 0; for (const k of ['a1', 'a2', 'ult', 'dash', 'use']) if (down(KBM[k])) I[k] = true;
    if (!auto || inp.scheme === 'kbm') { st.a = G.ang(p.x, p.y - 4, M.x + (G.cam.ox || 0), M.y + (G.cam.oy || 0)); I.tx = M.x + (G.cam.ox || 0); I.ty = M.y + (G.cam.oy || 0); aimed = true; }
  }
  if (auto || dev === 'kb2') { I.mx += (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); I.my += (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); if (down(KB2.fire)) { I.fire = I.trig = true; wantFire = true; } for (const k of ['a1', 'a2', 'ult', 'dash', 'use']) if (down(KB2[k])) I[k] = true; if (dev === 'kb2' || (inp.scheme === 'kb2' && !M.b0)) { aimAuto(p, I, st); aimed = true; } }
  if (auto || dev.startsWith('pad')) for (const g of readPads()) {
    const id = 'pad' + g.index; if (!auto && id !== dev) continue; const talking = G.story && G.story.choosing(); if (padMute[id] && !talking && !(g.buttons[0] && g.buttons[0].pressed)) padMute[id] = 0; const bt = i => !((talking || padMute[id]) && (i === 0 || i > 11)) && g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .35), [x, y] = dz(g.axes[0] || 0, g.axes[1] || 0), [ax, ay, am] = dz(g.axes[2] || 0, g.axes[3] || 0, .28);
    I.mx += x + (bt(15) ? 1 : 0) - (bt(14) ? 1 : 0); I.my += y + (bt(13) ? 1 : 0) - (bt(12) ? 1 : 0); for (const k in PB) { if ([].concat(PB[k]).some(bt) || L[id + k]) I[k] = true; L[id + k] = 0; }
    if (am > 0) { st.a = Math.atan2(ay, ax); I.tilt = am; aimed = true; if (am > .45) I.fire = true; } if (bt(7)) I.fire = I.trig = true; if (p.tgt && bt(1)) I.cancel = true; if (!aimed && (id === dev || inp.scheme === 'pad')) { aimAuto(p, I, st); aimed = true; }
  }
  if ((auto && (inp.touchOn || T.move || T.aim)) || dev === 'touch') {
    const Y = T.lay || inp.layout(); if (T.move) { const m = T.move, [x, y] = dz((m.x - m.ox) / Y.mv.r, (m.y - m.oy) / Y.mv.r, .16); I.mx += x; I.my += y; } for (const k of ['a1', 'a2', 'ult', 'dash', 'use']) { if (T.btn[k] || L['t_' + k]) I[k] = true; L['t_' + k] = 0; }
    const a = T.aim; if (a) { I.fire = true; const dx = a.x - a.ox, dy = a.y - a.oy; if (a.drag && Math.hypot(dx, dy) > 9 / Y.q) { st.a = Math.atan2(dy, dx); I.tilt = Math.min(1, Math.hypot(dx, dy) / (Y.fire.r * 1.3)); aimed = true; } } if (p.tgt && p.hadAim && !a) I.touchUp = true; p.hadAim = !!(p.tgt && a);
    if (!aimed) { const t = aimAuto(p, I, st); if (t && !a && G.settings.autofire && !(G.story && G.story.holding())) { const e = inp.target(p); I.fire = !!e && G.los(p.x, p.y - 3, e.x, e.y); } aimed = true; }
  }
  const m = Math.hypot(I.mx, I.my); if (m > 1) { I.mx /= m; I.my /= m; } I.aim = st.a;
};
inp.press = n => { L['t_' + n] = 1; };
inp.usesTouch = () => { for (const p of G.locals()) { const d = inp.deviceOf(p); if (d === 'touch' || (d === 'auto' && inp.touchOn)) return p; } return null; };
inp.mouse = M; inp.kb = K;
inp.devName = d => !d ? '' : d === 'kbm' ? 'Mouse + keys' : d === 'kb2' ? 'Arrow keys' : d === 'touch' ? 'Touch' : 'Gamepad ' + (+d.slice(3) + 1);
/** key label for an action under a scheme */
inp.label = (a, s) => ({ kbm: { fire: 'LMB', a1: 'Q', a2: 'E', ult: 'R', dash: 'SPC', use: 'F' }, kb2: { fire: 'K', a1: 'L', a2: ';', ult: 'P', dash: 'M', use: 'O' }, pad: { fire: 'RT', a1: 'LB', a2: 'RB', ult: 'Y', dash: 'A', use: 'X' }, touch: {}, none: {} }[s] || {})[a] || '';
}
