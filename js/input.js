// input.js — keyboard/mouse, second keyboard player, gamepads and touch → player.input. Also feeds menu navigation.
'use strict';
{
  const cv = document.getElementById('game');
  const stage = cv.parentElement;
  const K = {};
  const L = {};
  const M = { x: 240, y: 135, b0: 0, b2: 0, at: 0, cx: 0, cy: 0 };
  const blocked = () => !!(G.ui && ((G.ui.blocking && G.ui.blocking()) || (G.ui.seq && G.ui.seq()))); // a menu is open: the hero must stand still
  const typing = e => {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
  };
  const clampA = G.clamp;
  const inp = (G.input = { scheme: 'kbm', map: {}, pads: [], touchSeen: false, touchOn: false, padErr: false });
  /** map: slot → device id ('kbm','kb2','pad0'..'pad3','touch') for shared-screen play; empty = one player using anything */
  inp.setMap = m => {
    inp.map = m || {};
  };
  // ---------- bindings ----------
  // Codes: KeyboardEvent.code, 'Mouse0'…'Mouse4', 'WheelUp', 'WheelDown'; gamepad buttons are 'B0'…'B16'. Two per action.
  const DEFB = {
    kbm: {
      up: ['KeyW'],
      dn: ['KeyS'],
      lf: ['KeyA'],
      rt: ['KeyD'],
      fire: ['Mouse0'],
      alt: ['Mouse2', 'KeyC'],
      a1: ['KeyQ'],
      a2: ['KeyE'],
      ult: ['KeyR'],
      dash: ['Space'],
      use: ['KeyF'],
      map: ['Tab'],
      pause: ['Escape'],
      dmgUp: ['Equal', 'NumpadAdd'],
      dmgDn: ['Minus', 'NumpadSubtract'],
    },
    kb2: {
      up: ['ArrowUp'],
      dn: ['ArrowDown'],
      lf: ['ArrowLeft'],
      rt: ['ArrowRight'],
      fire: ['KeyK', 'Numpad0'],
      alt: ['KeyI', 'Numpad4'],
      a1: ['KeyL', 'Numpad1'],
      a2: ['Semicolon', 'Numpad2'],
      ult: ['KeyP', 'Numpad3'],
      dash: ['KeyM', 'NumpadEnter', 'ShiftRight'],
      use: ['KeyO', 'Numpad5'],
    },
    pad: {
      up: ['B12'],
      dn: ['B13'],
      lf: ['B14'],
      rt: ['B15'],
      fire: ['B7'],
      alt: ['B6'],
      a1: ['B4'],
      a2: ['B5'],
      ult: ['B3'],
      dash: ['B0'],
      use: ['B2'],
      map: ['B8'],
      pause: ['B9'],
    },
  };
  inp.ACTS = [
    ['up', 'Move up'],
    ['dn', 'Move down'],
    ['lf', 'Move left'],
    ['rt', 'Move right'],
    ['fire', 'Attack'],
    ['alt', 'Second attack'],
    ['a1', 'Ability 1'],
    ['a2', 'Ability 2'],
    ['ult', 'Ultimate'],
    ['dash', 'Dash'],
    ['use', 'Interact'],
    ['map', 'Map'],
    ['pause', 'Pause'],
    ['dmgUp', 'Dev: more damage'],
    ['dmgDn', 'Dev: less damage'],
  ];
  const KEYACT = ['fire', 'alt', 'a1', 'a2', 'ult', 'dash', 'use'];
  const B = (inp.binds = {});
  let GAME = new Set();
  let KB2ACT = new Set();
  let KB2MOVE = new Set();
  /** settings.binds keeps only what differs from the defaults, so new actions added later still get their default key */
  const loadBinds = () => {
    const sv = G.settings.binds || {};
    for (const s in DEFB) {
      B[s] = {};
      for (const a in DEFB[s]) {
        const v = sv[s] && sv[s][a];
        B[s][a] = Array.isArray(v) ? v.filter(c => typeof c === 'string').slice(0, 3) : DEFB[s][a].slice();
      }
      // keys somebody chose before the second attack existed stay theirs
      if (sv[s] && !sv[s].alt) {
        const chosen = Object.values(sv[s]).flat();
        B[s].alt = B[s].alt.filter(c => !chosen.includes(c));
      }
    }
    derive();
  };
  const derive = () => {
    GAME = new Set(Object.values(B.kbm).flat().concat(Object.values(B.kb2).flat(), ['Tab', 'Enter']));
    KB2ACT = new Set(KEYACT.flatMap(a => B.kb2[a]));
    KB2MOVE = new Set(['up', 'dn', 'lf', 'rt'].flatMap(a => B.kb2[a]));
  };
  const saveBinds = () => {
    const o = {};
    for (const s in B) {
      for (const a in B[s]) {
        if (JSON.stringify(B[s][a]) !== JSON.stringify(DEFB[s][a])) {
          (o[s] = o[s] || {})[a] = B[s][a].slice();
        }
      }
    }
    if (Object.keys(o).length) {
      G.settings.binds = o;
    } else {
      delete G.settings.binds;
    }
    G.persist();
    derive();
    inp.release();
  };
  /** put a code on an action. Whatever had it before gets this slot's old key instead. Returns {scheme, act} of the swapped action, or null */
  inp.bind = (s, act, i, code) => {
    const L = B[s][act];
    const old = L[i] || null;
    let hit = null;
    for (const q of s === 'pad' ? ['pad'] : ['kbm', 'kb2']) {
      for (const a in B[q]) {
        const j = B[q][a].indexOf(code);
        if (j < 0) continue;
        if (q === s && a === act) {
          if (j === i) return null;
          if (old) {
            L[j] = old;
          } else {
            L.splice(j, 1);
          }
          L[Math.min(i, L.length)] = code;
          saveBinds();
          return null;
        }
        if (old) {
          B[q][a][j] = old;
        } else {
          B[q][a].splice(j, 1);
        }
        hit = { scheme: q, act: a, code: old };
      }
    }
    L[Math.min(i, L.length)] = code;
    saveBinds();
    return hit;
  };
  inp.unbind = (s, act, i) => {
    if (B[s][act].length < 2) return false;
    B[s][act].splice(i, 1);
    saveBinds();
    return true;
  };
  inp.resetBinds = s => {
    const sv = G.settings.binds;
    if (sv) {
      delete sv[s];
    }
    loadBinds();
    saveBinds();
  };
  inp.isDefault = s => JSON.stringify(B[s]) === JSON.stringify(DEFB[s]);
  loadBinds();
  /** one-shot: the next key, click, wheel notch or pad button goes to fn(code) instead of the game. kind: 'key' | 'pad' */
  let cap = null;
  inp.capture = (kind, fn, esc) => {
    cap = fn ? { kind, fn, esc, at: performance.now() } : null;
  };
  inp.capturing = () => !!cap;
  const give = code => {
    const c = cap;
    cap = null;
    inp.release();
    c.fn(code);
  };
  // names. On other keyboard layouts the browser tells us what is printed on the key
  let layoutMap = null;
  try {
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) {
      navigator.keyboard.getLayoutMap().then(
        m => {
          layoutMap = m;
        },
        () => {},
      );
    }
  } catch (e) {}
  const SHORT = {
    Mouse0: 'LMB',
    Mouse1: 'MMB',
    Mouse2: 'RMB',
    Mouse3: 'MB4',
    Mouse4: 'MB5',
    WheelUp: 'WH↑',
    WheelDown: 'WH↓',
    Space: 'SPC',
    Escape: 'ESC',
    Tab: 'TAB',
    Enter: 'ENT',
    ShiftLeft: 'SHF',
    ShiftRight: 'SHF',
    Backspace: 'BSP',
    CapsLock: 'CAP',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    NumpadEnter: 'N ENT',
    NumpadAdd: 'N+',
    NumpadSubtract: 'N-',
    NumpadMultiply: 'N*',
    NumpadDivide: 'N/',
    NumpadDecimal: 'N.',
    Delete: 'DEL',
    Insert: 'INS',
    Home: 'HOM',
    End: 'END',
    PageUp: 'PGU',
    PageDown: 'PGD',
  };
  const LONG = {
    Mouse0: 'Left click',
    Mouse1: 'Middle click',
    Mouse2: 'Right click',
    Mouse3: 'Mouse 4',
    Mouse4: 'Mouse 5',
    WheelUp: 'Wheel up',
    WheelDown: 'Wheel down',
    Space: 'Space',
    Escape: 'Esc',
    Tab: 'Tab',
    Enter: 'Enter',
    ShiftLeft: 'Left Shift',
    ShiftRight: 'Right Shift',
    Backspace: 'Backspace',
    CapsLock: 'Caps Lock',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    NumpadEnter: 'Num Enter',
    NumpadAdd: 'Num +',
    NumpadSubtract: 'Num -',
    NumpadMultiply: 'Num *',
    NumpadDivide: 'Num /',
    NumpadDecimal: 'Num .',
    PageUp: 'Page Up',
    PageDown: 'Page Down',
  };
  const SIGN = {
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    BracketLeft: '[',
    BracketRight: ']',
    Minus: '-',
    Equal: '=',
    Backquote: '`',
    IntlBackslash: '\\',
  };
  const PADN = [
    'A',
    'B',
    'X',
    'Y',
    'LB',
    'RB',
    'LT',
    'RT',
    'Back',
    'Start',
    'L3',
    'R3',
    'D-pad up',
    'D-pad down',
    'D-pad left',
    'D-pad right',
    'Home',
  ];
  const PADS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BCK', 'STA', 'L3', 'R3', '↑', '↓', '←', '→', 'HOM'];
  inp.keyName = (c, long) => {
    if (!c) return '';
    if (/^B\d+$/.test(c)) return (long ? PADN : PADS)[+c.slice(1)] || 'Button ' + c.slice(1);
    const T1 = long ? LONG : SHORT;
    if (T1[c]) return T1[c];
    const pr = layoutMap && layoutMap.get(c);
    if (pr && /^[\x21-\x7e]$/.test(pr)) return pr.toUpperCase();
    if (/^Key/.test(c)) return c.slice(3);
    if (/^Digit/.test(c)) return c.slice(5);
    if (/^Numpad\d/.test(c)) return (long ? 'Num ' : 'N') + c.slice(6);
    return SIGN[c] || (long ? c.replace(/([a-z])([A-Z])/g, '$1 $2') : c.slice(0, 3).toUpperCase());
  };
  /** short key label for an action under a scheme ('' for touch) */
  inp.label = (a, s) => (B[s] && B[s][a] ? inp.keyName(B[s][a][0]) : '');
  /** every key of an action, spelled out */
  inp.names = (a, s) => (B[s] && B[s][a] ? B[s][a].map(c => inp.keyName(c, true)) : []);
  /** does this code belong to an action on either keyboard half? */
  inp.isKey = (act, code) => B.kbm[act].includes(code) || !!(B.kb2[act] && B.kb2[act].includes(code));
  const down = l => {
    let r = false;
    if (l) {
      for (const c of l) {
        if (K[c] || L[c]) {
          r = true;
          L[c] = 0;
        }
      }
    }
    return r;
  }; // L latches taps shorter than a frame
  const held = l => {
    for (const c of l) {
      if (K[c]) return 1;
    }
    return 0;
  };
  const setScheme = s => {
    if (inp.scheme !== s) {
      inp.scheme = s;
      if (G.ui && G.ui.onScheme) G.ui.onScheme(s);
    }
  };
  inp.setScheme = setScheme;
  // ---------- keyboard ----------
  addEventListener('keydown', e => {
    if (cap) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === 'Escape' && !cap.esc) return give(null);
      if (cap.kind === 'pad') return;
      return give(/^(Control|Alt|Meta|OS)/.test(e.code) ? '!mod' : /^F\d/.test(e.code) || !e.code ? '!fn' : e.code);
    }
    if (typing(e)) {
      if (G.ui && G.ui.key) G.ui.key(e, true);
      return;
    }
    const c = e.code;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (GAME.has(c) || /^Arrow/.test(c)) {
      if (!(e.target && e.target.tagName === 'BUTTON' && (c === 'Enter' || c === 'Space') && blocked())) {
        e.preventDefault();
      }
    }
    if (!e.repeat) {
      K[c] = 1;
      if (!blocked()) L[c] = 1;
    }
    // not for volume keys and the like: a phone has those too
    if (inp.touchOn && !e.repeat && GAME.has(c)) inp.touchOn = false;
    if (GAME.has(c)) {
      setScheme(KB2ACT.has(c) ? 'kb2' : KB2MOVE.has(c) && inp.scheme === 'kb2' ? 'kb2' : 'kbm');
    }
    if (G.ui && G.ui.key) G.ui.key(e, false);
  });
  addEventListener('keyup', e => {
    K[e.code] = 0;
  });
  // ---------- mouse ----------
  const mpos = e => {
    M.cx = e.clientX;
    M.cy = e.clientY;
    const r = cv.getBoundingClientRect();
    M.x = (e.clientX - r.left) / G.view.scale;
    M.y = (e.clientY - r.top) / G.view.scale;
    M.at = performance.now();
  };
  let lastTouch = -1e9;
  const ghost = () => performance.now() - lastTouch < 900; // browsers replay taps as mouse events
  addEventListener('mousemove', e => {
    if (ghost()) return;
    mpos(e);
    // a menu that came and went while the button was held down: go on firing
    if (M.kept && !blocked()) {
      M.kept = false;
      if (e.buttons & 1) K.Mouse0 = 1;
    }
    if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1 && !blocked()) {
      inp.touchOn = false;
      setScheme('kbm');
    }
  });
  addEventListener(
    'mousedown',
    e => {
      if (!cap || cap.kind === 'pad' || ghost() || performance.now() - cap.at < 120) return;
      e.preventDefault();
      e.stopPropagation();
      eat = performance.now();
      give('Mouse' + e.button);
    },
    true,
  );
  let eat = -1e9;
  for (const ev of ['click', 'auxclick', 'pointerdown']) {
    addEventListener(
      ev,
      e => {
        if (ev === 'pointerdown' && e.pointerType === 'touch') lastTouch = performance.now();
        if (ev === 'pointerdown') eat = -1e9;
        if (
          (ev !== 'pointerdown' && performance.now() - eat < 500) ||
          (ev === 'pointerdown' &&
            cap &&
            cap.kind !== 'pad' &&
            performance.now() - cap.at > 120 &&
            e.pointerType === 'mouse')
        ) {
          if (ev !== 'pointerdown') e.preventDefault();
          // on pointerdown it would swallow the mousedown we are waiting for
          e.stopPropagation();
          if (ev !== 'pointerdown') eat = -1e9;
        }
      },
      true,
    );
  }
  let wheelT = 0;
  addEventListener(
    'wheel',
    e => {
      const c = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
      if (!e.deltaY) return;
      if (cap && cap.kind !== 'pad') {
        e.preventDefault();
        e.stopPropagation();
        return give(c);
      }
      if (blocked() || G.state !== 'play') return;
      const n = performance.now();
      if (n - wheelT < 90) return;
      wheelT = n;
      if (GAME.has(c)) {
        L[c] = 1;
        sysKey(c);
      }
    },
    { passive: false, capture: true },
  );
  /** map and pause may live on mouse buttons or the wheel too */
  const sysKey = c => {
    if (!G.ui) return false;
    if (B.kbm.map.includes(c)) {
      L[c] = 0;
      if (G.ui.toggleMap) G.ui.toggleMap();
      return true;
    }
    if (B.kbm.pause.includes(c)) {
      L[c] = 0;
      if (G.ui.pause) G.ui.pause();
      return true;
    }
    return false;
  };
  cv.addEventListener('mousedown', e => {
    if (e.button === 3 || e.button === 4) e.preventDefault();
    if (ghost()) return;
    mpos(e);
    window.focus();
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    if (blocked()) return;
    if (G.ui && G.ui.canvasTap && G.ui.canvasTap(M.x, M.y)) return;
    inp.touchOn = false;
    setScheme('kbm');
    e.preventDefault();
    const c = 'Mouse' + e.button;
    if (sysKey(c)) return;
    M['b' + e.button] = 1;
    K[c] = 1;
    L[c] = 1;
  });
  addEventListener('mouseup', e => {
    M['b' + e.button] = 0;
    K['Mouse' + e.button] = 0;
    if (e.button === 0) M.kept = false;
    if (e.button > 2) e.preventDefault();
  });
  addEventListener('contextmenu', e => {
    if (!typing(e)) e.preventDefault();
  });
  // ---------- touch ----------
  const T = (inp.touch = { move: null, aim: null, btn: {}, lay: null });
  const ids = {};
  let safe = { l: 0, r: 0, t: 0, b: 0 };
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  /** touch layout in game pixels; sizes are chosen in CSS pixels so thumbs always get the same room */
  inp.layout = () => {
    const s = getComputedStyle(probe);
    safe = {
      l: parseFloat(s.paddingLeft) || 0,
      r: parseFloat(s.paddingRight) || 0,
      t: parseFloat(s.paddingTop) || 0,
      b: parseFloat(s.paddingBottom) || 0,
    };
    const q = G.view.scale;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const k = clampA(Math.min(W, H) / 390, 0.86, 1.25) * (G.settings.touchSize || 1);
    const port = H > W;
    const sw = G.settings.swap ? 1 : 0;
    const X = x => (sw ? W - x : x) / q;
    const R = 46 * k;
    const ax = W - safe.r - (port ? 74 : 86) * k;
    const ay = H - safe.b - (port ? 92 : 78) * k;
    const mx = safe.l + (port ? 80 : 98) * k;
    const my = ay;
    const B = {};
    const arc = (n, deg, d, r) => {
      const a = (deg * Math.PI) / 180;
      B[n] = { x: X(ax + Math.cos(a) * d * k), y: (ay + Math.sin(a) * d * k) / q, r: (r * k) / q };
    };
    arc('dash', 176, 96, 27);
    arc('alt', 196, 156, 25);
    arc('a1', 211, 98, 25);
    arc('a2', 245, 98, 25);
    arc('ult', 279, 98, 26);
    arc('use', port ? 228 : 226, port ? 160 : 158, 27);
    B.pause = { x: (W - safe.r - 24) / q, y: (safe.t + 24) / q, r: 22 / q, hud: 1 };
    T.lay = {
      q,
      port,
      mv: { x: X(mx), y: my / q, r: (R * 1.08) / q },
      fire: { x: X(ax), y: ay / q, r: R / q },
      btns: B,
      split: (sw ? W - W * 0.46 : W * 0.46) / q,
      sw,
      safe: { l: safe.l / q, r: safe.r / q, t: safe.t / q, b: safe.b / q },
    };
    return T.lay;
  };
  G.on('resize', () => {
    if (G.settings) inp.layout();
  });
  const tp = t => {
    const r = cv.getBoundingClientRect();
    return [(t.clientX - r.left) / G.view.scale, (t.clientY - r.top) / G.view.scale];
  };
  /** Lets go of fingers whose end the browser never told us about; otherwise they would hold their stick or button for good. */
  function dropLost(e) {
    const there = new Set(Array.from(e.touches, t => String(t.identifier)));
    for (const id in ids) {
      if (there.has(id)) continue;
      const held = ids[id];
      delete ids[id];
      if (held === 'move') {
        T.move = null;
      } else if (held === 'aim') {
        T.aim = null;
      } else {
        const name = held.slice(2);
        T.btn[name] = 0;
        if (T.drag && T.drag.n === name) {
          if (T.drag.on) T.drop = 2;
          T.drag = null;
        }
      }
    }
  }
  function tstart(e) {
    lastTouch = performance.now();
    inp.touchSeen = true;
    dropLost(e);
    const room = !!(G.ui && G.ui.walking && G.ui.walking());
    if (blocked() || (G.state !== 'play' && !room)) return;
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    inp.touchOn = true;
    setScheme('touch');
    const Y = T.lay || inp.layout();
    if (G.net && G.net.spectating && G.ui && G.ui.canvasTap) {
      for (const t of e.changedTouches) G.ui.canvasTap(...tp(t));
      return;
    }
    // in the tavern there are no buttons to aim for: drag anywhere to walk, tap something to go and use it
    if (room) {
      for (const t of e.changedTouches) {
        if (!T.move) {
          const [x, y] = tp(t);
          T.move = { id: t.identifier, ox: x, oy: y, x, y, sx: x, sy: y, at: performance.now(), tap: true };
          ids[t.identifier] = 'move';
        }
      }
      return;
    }
    for (const t of e.changedTouches) {
      const [x, y] = tp(t);
      let hit = null;
      let bd = 1e9;
      for (const n in Y.btns) {
        if (n === 'use' && !inp.useVisible) continue;
        const b = Y.btns[n];
        const d = Math.hypot(x - b.x, y - b.y);
        if (d < b.r * 1.22 && d < bd) {
          bd = d;
          hit = n;
        }
      }
      if (hit === 'pause') {
        if (G.ui.pause) G.ui.pause();
        continue;
      }
      if (hit) {
        ids[t.identifier] = 'b:' + hit;
        T.btn[hit] = 1;
        L['t_' + hit] = 1;
        if (/^(a1|a2|ult)$/.test(hit)) {
          T.drag = { n: hit, ox: Y.btns[hit].x, oy: Y.btns[hit].y, sx: x, sy: y, x, y, on: false };
        }
        continue;
      }
      if (G.ui && G.ui.canvasTap && G.ui.canvasTap(x, y)) continue;
      const left = Y.sw ? x > Y.split : x < Y.split;
      if (left && !T.move) {
        const r = Y.mv.r;
        const cx = clampA(x, r * 0.6, G.view.w - r * 0.6);
        const cy = Math.min(y, G.view.h - r * 0.6);
        T.move = { id: t.identifier, ox: cx, oy: cy, x, y };
        ids[t.identifier] = 'move';
      } else if (!left && !T.aim) {
        const f = Y.fire;
        const near = Math.hypot(x - f.x, y - f.y) < f.r * 1.15;
        T.aim = { id: t.identifier, ox: near ? f.x : x, oy: near ? f.y : y, x, y, sx: x, sy: y, drag: false };
        ids[t.identifier] = 'aim';
      }
    }
  }
  function tmove(e) {
    lastTouch = performance.now();
    if (!Object.keys(ids).length) return;
    e.preventDefault();
    const Y = T.lay;
    for (const t of e.changedTouches) {
      const w = ids[t.identifier];
      if (!w) continue;
      const [x, y] = tp(t);
      if (w === 'move' && T.move) {
        const m = T.move;
        m.x = x;
        m.y = y;
        if (m.tap && Math.hypot(x - m.sx, y - m.sy) > 9 / Y.q) m.tap = false;
        const d = Math.hypot(x - m.ox, y - m.oy);
        const r = Y.mv.r;
        if (d > r) {
          m.ox += (x - m.ox) * (1 - r / d);
          m.oy += (y - m.oy) * (1 - r / d);
        }
      } else if (w === 'aim' && T.aim) {
        const a = T.aim;
        a.x = x;
        a.y = y;
        if (Math.hypot(x - a.sx, y - a.sy) > 11 / Y.q) a.drag = true;
      } else if (T.drag && w === 'b:' + T.drag.n) {
        const d = T.drag;
        d.x = x;
        d.y = y;
        if (Math.hypot(x - d.sx, y - d.sy) > 13 / Y.q) d.on = true;
      }
    }
  }
  /** how far an ability button has been pulled: [angle, 0..1] or null while it is back over the button (= let go to cancel) */
  const dragOff = d => {
    const Y = T.lay;
    const dx = d.x - d.ox;
    const dy = d.y - d.oy;
    const m = Math.hypot(dx, dy);
    const r = Y.btns[d.n] ? Y.btns[d.n].r : 20;
    return m < r * 0.62 ? null : [Math.atan2(dy, dx), Math.min(1, (m - r * 0.5) / (r * 2.1))];
  };
  inp.dragOff = () => (T.drag && T.drag.on ? dragOff(T.drag) : null);
  function tend(e) {
    lastTouch = performance.now();
    for (const t of e.changedTouches) {
      const w = ids[t.identifier];
      if (!w) continue;
      delete ids[t.identifier];
      if (w === 'move') {
        const m = T.move;
        T.move = null;
        if (m && m.tap && e.type === 'touchend' && performance.now() - m.at < 600 && G.ui.canvasTap) {
          G.ui.canvasTap(m.x, m.y);
        }
      } else if (w === 'aim') {
        T.aim = null;
      } else {
        const n = w.slice(2);
        T.btn[n] = 0;
        if (T.drag && T.drag.n === n) {
          if (T.drag.on && e.type === 'touchend') {
            T.drop = dragOff(T.drag) ? 1 : 2;
          } else if (T.drag.on) T.drop = 2;
          T.drag = null;
        }
      }
      if (e.cancelable) e.preventDefault();
    }
  }
  cv.addEventListener('touchstart', tstart, { passive: false });
  addEventListener('touchmove', tmove, { passive: false });
  addEventListener('touchend', tend, { passive: false });
  addEventListener('touchcancel', tend, { passive: false });
  if (matchMedia && matchMedia('(pointer: coarse)').matches) {
    inp.touchSeen = inp.touchOn = true;
    inp.scheme = 'touch';
  }
  // ---------- release everything ----------
  inp.release = () => {
    M.kept = M.kept || !!K.Mouse0;
    for (const k in K) K[k] = 0;
    for (const k in L) L[k] = 0;
    M.b0 = M.b1 = M.b2 = 0;
    T.move = T.aim = T.drag = null;
    T.drop = 0;
    T.btn = {};
    for (const k in ids) delete ids[k];
  };
  addEventListener('blur', () => {
    inp.release();
    if (!inp.touchOn && G.ui && G.ui.autoPause) G.ui.autoPause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      inp.release();
      if (G.ui && G.ui.autoPause) G.ui.autoPause();
    }
  });
  // ---------- gamepads ----------
  const padMute = {};
  const PI = c => +c.slice(1);
  const prevPad = {};
  const rep = {};
  function readPads() {
    if (inp.padErr || !navigator.getGamepads) return [];
    try {
      return Array.from(navigator.getGamepads()).filter(Boolean);
    } catch (e) {
      inp.padErr = true;
      return [];
    }
  } // blocked by permissions policy in some frames
  const dz = (x, y, d = 0.22) => {
    const m = Math.hypot(x, y);
    if (m < d) return [0, 0, 0];
    const k = Math.min(1, (m - d) / (0.95 - d)) / m;
    return [x * k, y * k, Math.min(1, (m - d) / (0.95 - d))];
  };
  const E1 = () => !!(G.ui && G.ui.seq && G.ui.seq());
  inp.frame = dt => {
    const list = readPads();
    inp.pads = list.map(p => p.index);
    for (const p of list) {
      const id = 'pad' + p.index;
      const pv = prevPad[id] || {};
      const nw = {};
      p.buttons.forEach((b, i) => {
        nw[i] = b.pressed || b.value > 0.4;
      });
      const [x, y] = dz(p.axes[0] || 0, p.axes[1] || 0, 0.35);
      const used =
        Object.values(nw).some(Boolean) ||
        Math.hypot(p.axes[0] || 0, p.axes[1] || 0) > 0.4 ||
        Math.hypot(p.axes[2] || 0, p.axes[3] || 0) > 0.4;
      if (used) {
        if (!prevPad[id]) {
          if (G.audioBoot) {
            0;
          }
        }
        inp.touchOn = false;
        setScheme('pad');
        inp.lastPad = id;
      }
      const hit = i => nw[i] && !pv[i];
      const hitA = a => B.pad[a].some(c => hit(PI(c)));
      if (cap && cap.kind === 'pad') {
        const i = Object.keys(nw).find(i => hit(+i));
        if (i != null && performance.now() - cap.at > 80) {
          give('B' + i);
        }
        prevPad[id] = nw;
        continue;
      }
      const free9 = !Object.values(B.pad).some(l => l.includes('B9'));
      if (blocked() || E1() ? hit(9) || (hitA('pause') && !hit(0) && !hit(1)) : hitA('pause') || (free9 && hit(9))) {
        if (G.ui && G.ui.padKey) {
          G.ui.padKey(id, 'start');
        }
      } else if ((blocked() || (G.ui && G.ui.seq && G.ui.seq())) && G.ui.padKey) {
        const dir =
          nw[12] || y < -0.5
            ? 'up'
            : nw[13] || y > 0.5
              ? 'down'
              : nw[14] || x < -0.5
                ? 'left'
                : nw[15] || x > 0.5
                  ? 'right'
                  : null;
        const r = rep[id] || (rep[id] = { d: null, t: 0 });
        if (dir !== r.d) {
          r.d = dir;
          r.t = 0.38;
          if (dir) G.ui.padKey(id, dir);
        } else if (dir && (r.t -= dt) <= 0) {
          r.t = 0.12;
          G.ui.padKey(id, dir);
        }
        if (hit(0)) G.ui.padKey(id, 'ok');
        if (hit(1)) G.ui.padKey(id, 'back');
        if (hit(4)) G.ui.padKey(id, 'l');
        if (hit(5)) G.ui.padKey(id, 'r');
        if (hit(3)) G.ui.padKey(id, 'y');
        if (hit(2)) G.ui.padKey(id, 'x');
        if (hit(8) || (hitA('map') && !hit(0) && !hit(1))) G.ui.padKey(id, 'map');
      } else if (G.net && G.net.spectating && G.ui.spectate) {
        if (hit(14) || hit(4)) G.ui.spectate(-1);
        if (hit(15) || hit(5)) G.ui.spectate(1);
        if (hitA('map')) G.ui.toggleMap();
      } else {
        if (hitA('map') && G.ui) {
          if (G.ui.toggleMap) {
            G.ui.toggleMap();
          }
        }
        for (const n of KEYACT) {
          if (hitA(n)) L[id + n] = 1;
        }
      }
      prevPad[id] = nw;
    }
  };
  // ---------- auto-aim ----------
  const sticky = {};
  /** closest shootable enemy, preferring the current target; falls back to nothing */
  inp.target = (p, range = 210) => {
    let b = null;
    let bs = 1e9;
    for (const e of G.enemyList) {
      if (e.dead || e.flags & 32 || e.spawnT > 0) continue;
      const d = G.dist(p.x, p.y, e.x, e.y) - e.r;
      if (d > range) continue;
      let s = d + (e.flags & 16 ? 120 : 0) - (sticky[p.id] === e.id ? 26 : 0);
      if (s >= bs) continue;
      if (!G.los(p.x, p.y - 3, e.x, e.y)) {
        s += 160;
        if (s >= bs) continue;
      }
      bs = s;
      b = e;
    }
    sticky[p.id] = b ? b.id : 0;
    return b;
  };
  const aimAt = (p, e) => G.ang(p.x, p.y - 4, e.x + (e.vx || 0) * 0.1, e.y);
  /** where a shot can reach it, or null; the middle of something big may be over a wall while its side is not */
  const openSide = (p, e) => {
    const side = e.r < 12 ? 0 : e.r * 0.8;
    const spots = [[0, 0]];
    if (side) spots.push([-side, 0], [side, 0], [0, -side], [0, side]);
    const spot = spots.find(([dx, dy]) => G.los(p.x, p.y - 3, e.x + dx, e.y + dy));
    return spot ? { x: e.x + spot[0], y: e.y + spot[1], vx: e.vx } : null;
  };
  /** what auto-fire shoots at: the nearest foe on the screen with nothing in between */
  const inSight = p => {
    let best = null;
    let least = 1e9;
    for (const e of G.enemyList) {
      if (e.dead || e.flags & 32 || e.spawnT > 0) continue;
      const x = e.x - G.cam.ox;
      const y = e.y - G.cam.oy;
      if (x < -e.r || y < -e.r || x > G.view.w + e.r || y > G.view.h + e.r) continue;
      const cost = G.dist(p.x, p.y, e.x, e.y) - e.r + (e.flags & 16 ? 120 : 0) - (sticky[p.id] === e.id ? 26 : 0);
      const spot = cost < least && openSide(p, e);
      if (!spot) continue;
      least = cost;
      best = spot;
      sticky[p.id] = e.id;
    }
    return best;
  };
  const aimAuto = (p, I, st) => {
    const t = G.settings.autoaim !== false ? inp.target(p) : null;
    if (t) {
      st.a = aimAt(p, t);
      return true;
    }
    if (Math.hypot(I.mx, I.my) > 0.25) st.a = Math.atan2(I.my, I.mx);
    return false;
  };
  const AS = {}; // per-player aim memory
  // ---------- poll: called every simulation step for each local player ----------
  const zero = I => {
    I.tx = I.ty = null;
    I.tilt = 0;
    I.trig = I.cancel = I.touchUp = I.auto = false;
    I.mx = I.my = 0;
    I.fire = I.alt = I.a1 = I.a2 = I.ult = I.dash = I.use = false;
  };
  inp.deviceOf = p => {
    if (p.dev) return p.dev;
    const L2 = G.locals();
    if (L2.length > 1) {
      return inp.map[p.slot] || (p.slot === L2[0].slot && !Object.keys(inp.map).length ? 'auto' : null);
    }
    return inp.map[p.slot] && Object.keys(inp.map).length > 1 ? inp.map[p.slot] : 'auto';
  };
  /** scheme used for key hints: 'kbm' | 'kb2' | 'pad' | 'touch' */
  inp.hintOf = p => {
    const d = inp.deviceOf(p);
    return d === 'auto' ? inp.scheme : d ? (d.slice(0, 3) === 'pad' ? 'pad' : d) : 'none';
  };
  inp.poll = (p, dt) => {
    const I = p.input;
    zero(I);
    if (blocked()) return;
    const dev = inp.deviceOf(p);
    const auto = dev === 'auto';
    const st = AS[p.id] || (AS[p.id] = { a: 0 });
    I.aim = st.a;
    if (!dev) return;
    let aimed = false;
    if (auto || dev === 'kbm') {
      const kb = B.kbm;
      I.mx += held(kb.rt) - held(kb.lf);
      I.my += held(kb.dn) - held(kb.up);
      // right click while placing means "never mind", until it is let go; otherwise it is whatever it is bound to
      if (K.Mouse2 || L.Mouse2) {
        if (!p.rmb) p.rmb = p.tgt && !kb.fire.includes('Mouse2') ? 'no' : 'go';
        if (p.rmb === 'no') {
          I.cancel = true;
          L.Mouse2 = 0;
        }
      } else {
        p.rmb = null;
      }
      const no = p.rmb === 'no';
      const dn = l => down(no ? l.filter(c => c !== 'Mouse2') : l);
      if (dn(kb.fire)) {
        I.fire = I.trig = true;
        aimed = true;
      }
      for (const k of ['alt', 'a1', 'a2', 'ult', 'dash', 'use']) {
        if (dn(kb[k])) I[k] = true;
      }
      if (!auto || inp.scheme === 'kbm') {
        st.a = G.ang(p.x, p.y - 4, M.x + (G.cam.ox || 0), M.y + (G.cam.oy || 0));
        I.tx = M.x + (G.cam.ox || 0);
        I.ty = M.y + (G.cam.oy || 0);
        aimed = true;
      }
    }
    if (auto || dev === 'kb2') {
      const kb = B.kb2;
      I.mx += held(kb.rt) - held(kb.lf);
      I.my += held(kb.dn) - held(kb.up);
      if (down(kb.fire)) {
        I.fire = I.trig = true;
      }
      for (const k of ['alt', 'a1', 'a2', 'ult', 'dash', 'use']) {
        if (down(kb[k])) I[k] = true;
      }
      if (dev === 'kb2' || (inp.scheme === 'kb2' && !held(B.kbm.fire))) {
        aimAuto(p, I, st);
        aimed = true;
      }
    }
    if (auto || dev.startsWith('pad')) {
      for (const g of readPads()) {
        const id = 'pad' + g.index;
        if (!auto && id !== dev) continue;
        if (padMute[id] && !(g.buttons[0] && g.buttons[0].pressed)) padMute[id] = 0;
        const bt = i =>
          !(padMute[id] && (i === 0 || i > 11)) && g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.35);
        const [x, y] = dz(g.axes[0] || 0, g.axes[1] || 0);
        const [ax, ay, am] = dz(g.axes[2] || 0, g.axes[3] || 0, 0.28);
        const on = a => B.pad[a].some(c => bt(PI(c)));
        I.mx += x + (on('rt') ? 1 : 0) - (on('lf') ? 1 : 0);
        I.my += y + (on('dn') ? 1 : 0) - (on('up') ? 1 : 0);
        for (const k of KEYACT) {
          if (on(k) || L[id + k]) {
            I[k] = true;
            if (k === 'fire') I.trig = true;
          }
          L[id + k] = 0;
        }
        if (am > 0) {
          st.a = Math.atan2(ay, ax);
          I.tilt = am;
          aimed = true;
          if (am > 0.45) I.fire = true;
        }
        if (p.tgt && bt(1) && !B.pad[p.tgt.slot].includes('B1') && !B.pad.fire.includes('B1')) {
          I.cancel = true;
        }
        if (!aimed && (id === dev || inp.scheme === 'pad')) {
          aimAuto(p, I, st);
          aimed = true;
        }
      }
    }
    if ((auto && (inp.touchOn || T.move || T.aim)) || dev === 'touch') {
      const Y = T.lay || inp.layout();
      if (T.move && !T.move.tap) {
        const m = T.move;
        const [x, y] = dz((m.x - m.ox) / Y.mv.r, (m.y - m.oy) / Y.mv.r, 0.16);
        I.mx += x;
        I.my += y;
      }
      for (const k of ['alt', 'a1', 'a2', 'ult', 'dash', 'use']) {
        if (T.btn[k] || L['t_' + k]) I[k] = true;
        L['t_' + k] = 0;
      }
      const a = T.aim;
      if (a) {
        I.fire = true;
        const dx = a.x - a.ox;
        const dy = a.y - a.oy;
        if (a.drag && Math.hypot(dx, dy) > 9 / Y.q) {
          st.a = Math.atan2(dy, dx);
          I.tilt = Math.min(1, Math.hypot(dx, dy) / (Y.fire.r * 1.3));
          aimed = true;
        }
      }
      if (p.tgt && p.hadAim && !a) I.touchUp = true;
      p.hadAim = !!(p.tgt && a);
      // pull an ability button like a little stick: it aims, letting go places it, letting go over the button calls it off
      const dg = T.drag;
      if (dg && dg.on) {
        const q = dragOff(dg);
        if (q) {
          st.a = q[0];
          I.tilt = q[1];
          p.lastPull = q;
        } else {
          I.tilt = 0.02;
        }
        I.fire = false;
        aimed = true;
      } else if (T.drop) {
        if (p.tgt) {
          if (T.drop === 1) {
            I.touchUp = true;
            if (p.lastPull) {
              st.a = p.lastPull[0];
              I.tilt = p.lastPull[1];
              aimed = true;
            }
          } else {
            I.cancel = true;
          }
        }
        T.drop = 0;
      }
      if (!aimed) {
        const foe = !a && G.settings.autofire ? inSight(p) : null;
        if (foe) {
          I.fire = I.auto = true;
          st.a = aimAt(p, foe);
        } else {
          aimAuto(p, I, st);
        }
        aimed = true;
      }
    }
    const m = Math.hypot(I.mx, I.my);
    if (m > 1) {
      I.mx /= m;
      I.my /= m;
    }
    I.aim = st.a;
  };
  inp.press = n => {
    L['t_' + n] = 1;
  };
  inp.usesTouch = () => {
    for (const p of G.locals()) {
      const d = inp.deviceOf(p);
      if (d === 'touch' || (d === 'auto' && inp.touchOn)) return p;
    }
    return null;
  };
  inp.mouse = M;
  inp.kb = K;
  inp.devName = d =>
    !d
      ? ''
      : d === 'kbm'
        ? 'Mouse + keys'
        : d === 'kb2'
          ? 'Arrow keys'
          : d === 'touch'
            ? 'Touch'
            : 'Gamepad ' + (+d.slice(3) + 1);
}
