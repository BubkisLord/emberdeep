// Interface — how menus work: opening, closing, moving through them with keys and pads.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, inp, spect, crossHud } = shared;

  // ================= DOM menus =================
  shared.cur = null;
  shared.stack = [];
  shared.arg = null;
  const dom = document.getElementById('ui');
  const scr = document.createElement('div');
  scr.id = 'scr';
  dom.append(scr);
  /** tiny element builder: h('div.cls', {attrs/on*}, ...children) */
  function h(tag, at, ...ch) {
    const [t, ...cl] = tag.split('.');
    const e = document.createElement(t || 'div');
    if (cl.length) e.className = cl.join(' ');
    if (t === 'button') e.type = 'button';
    if (at && (at.nodeType || typeof at !== 'object' || Array.isArray(at))) {
      ch.unshift(at);
      at = null;
    }
    for (const k in at || {}) {
      const v = at[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) {
        e.addEventListener(k.slice(2), v);
      } else if (k === 'style') {
        e.style.cssText = v;
      } else if (k === 'cls') {
        e.className += ' ' + v;
      } else {
        e.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of ch.flat(3)) {
      if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    }
    return e;
  }
  const btn = (txt, fn, o = {}) =>
    h(
      'button.b' + (o.cls ? '.' + o.cls.split(' ').join('.') : ''),
      {
        onclick: e => {
          if (e.currentTarget.getAttribute('aria-disabled') === 'true') {
            G.sfx('deny');
            return;
          }
          G.sfx(o.sfx || 'uiOk');
          fn(e);
        },
        'data-k': o.k || (typeof txt === 'string' ? txt : null),
        'aria-disabled': o.off ? 'true' : null,
        'aria-pressed': o.on == null ? null : String(!!o.on),
        'aria-label': o.label || (/\bgo\b/.test(o.cls || '') && typeof txt === 'string' ? txt : null),
        title: o.title,
        style: o.style,
      },
      /\bgo\b/.test(o.cls || '') && !/\bw\b/.test(o.cls)
        ? [h('i.br'), typeof txt === 'string' ? shared.wt(txt) : txt]
        : txt,
    );
  /** sprite as a crisp element scaled in UI pixels */
  function pic(name, scale = 1, o = {}) {
    const s = G.sprites[name];
    if (!s) return h('span.nopic', o.letter || '?');
    const f = s.frames[o.f || 0];
    const c = G.canvas(f.width, f.height);
    const x = c.getContext('2d');
    const paint = () => {
      const now = s.frames[o.f || 0];
      x.clearRect(0, 0, c.width, c.height);
      x.drawImage(o.dark ? G.tint(now, '#0d0a1c', 1) : now, 0, 0);
    };
    paint();
    // a menu can be open before the picture files are in
    if (s.fromFile) G.artReady.then(paint);
    c.className = 'px';
    c.style.width = `calc(var(--u)*${f.width * scale})`;
    c.style.height = `calc(var(--u)*${f.height * scale})`;
    return c;
  }
  const anims = [];
  let animOn = false;
  function animate(c, fn) {
    anims.push({ c, fn, x: c.getContext('2d') });
    if (!animOn) {
      animOn = true;
      requestAnimationFrame(tickAnims);
    }
  }
  function tickAnims(now) {
    for (let i = anims.length - 1; i >= 0; i--) {
      if (!anims[i].c.isConnected && anims[i].seen) anims.splice(i, 1);
    }
    if (!anims.length) {
      animOn = false;
      return;
    }
    for (const a of anims) {
      if (!a.c.isConnected) {
        a.seen = true;
        continue;
      }
      a.seen = true;
      a.x.setTransform(1, 0, 0, 1, 0, 0);
      a.x.clearRect(0, 0, a.c.width, a.c.height);
      a.x.imageSmoothingEnabled = false;
      try {
        a.fn(a.x, now / 1000);
      } catch (e) {
        a.fn = () => {};
      }
    }
    requestAnimationFrame(tickAnims);
  }
  /** live hero turntable: walks in place */
  function heroCanvas(id, slot = 0, w = 40, hh = 40, sc = 2) {
    const c = G.canvas(w, hh);
    c.className = 'px';
    c.style.width = `calc(var(--u)*${w * sc})`;
    c.style.height = `calc(var(--u)*${hh * sc})`;
    const p = G.makePlayer({ id: 0, slot, cls: id, local: false });
    animate(c, (x, t) => {
      p.moving = Math.sin(t * 0.7) > -0.3;
      p.at = t;
      p.anim = t;
      p.aim = Math.sin(t * 0.45) * 0.9 + (Math.sin(t * 0.31) > 0 ? 0 : Math.PI);
      p.face = Math.cos(p.aim) >= 0 ? 1 : -1;
      x.fillStyle = 'rgba(6,4,14,.6)';
      G.pen(x).ell(w / 2, hh * 0.7 + 1, 8, 3, x.fillStyle);
      G.drawPlayerSprite(x, p, w / 2, Math.round(hh * 0.7));
    });
    return c;
  }
  const portrait = (id, sc = 1) =>
    G.sprites['h_' + id + '_portrait'] ? pic('h_' + id + '_portrait', sc) : heroCanvas(id, 0, 34, 34, sc);
  const key = k => h('kbd', k);
  // ---------- navigation ----------
  const T = G.tavern;
  shared.talk = null;
  /** in the tavern with nothing open: the hero walks, the page does not take the keys */ ui.walking = () =>
    shared.cur === 'home' && !shared.talk && !shared.E;
  ui.blocking = () => !!shared.cur && !ui.walking();
  ui.current = () => shared.cur;
  const screens = {};
  const isIn = a => a === 'title' || a === 'pause' || a === 'map' || a === 'end' || a === 'closed';
  ui.show = (name, a) => {
    if (!screens[name]) return;
    if (name === 'title') shared.atHome = false;
    if (name !== 'home') shared.hush();
    if (name === 'home') {
      shared.atHome = true;
      shared.stack = [['title', null]];
    } else if (isIn(name)) {
      shared.stack = [];
    } else if (shared.cur && shared.cur !== name) shared.stack.push([shared.cur, shared.arg]);
    open(name, a);
  };
  function open(name, a) {
    crossHud(null);
    const was = shared.cur;
    shared.cur = name;
    shared.arg = a;
    inp.release();
    draw(true);
    if (was !== name && !G.floor && name !== 'closed') G.music(shared.atHome ? 'tavern' : 'menu');
    if (!G.floor && G.state !== 'menu') G.state = 'menu';
  }
  ui.back = () => {
    const S = screens[shared.cur];
    if (S && S.back && S.back() === false) return;
    const p = shared.stack.pop();
    if (p) {
      const k = p[0];
      if (k === 'title') shared.atHome = false;
      if (k !== 'home') {
      }
      open(k, p[1]);
    } else if (G.floor && G.state === 'play') {
      shared.resume();
    } else if (shared.cur !== 'title' && !G.floor) open('title');
  };
  ui.hideAll = () => {
    shared.cur = null;
    shared.stack = [];
    scr.replaceChildren();
    scr.className = '';
    dom.classList.remove('open');
    setPause(false);
    inp.release();
  };
  const setPause = v => {
    v = v && !G.online();
    if (G.paused !== v) {
      G.paused = v;
      if (G.setVolumes) G.setVolumes();
    }
  };
  function draw(fresh) {
    if (!shared.cur) return;
    if (shared.atHome && !G.floor) shared.crowd();
    const act = document.activeElement;
    const k = act && scr.contains(act) ? act.getAttribute('data-k') : null;
    const bd = scr.querySelector('.body');
    const top = bd ? bd.scrollTop : 0;
    const typed = act && act.tagName === 'INPUT' && scr.contains(act) ? [act.value, act.selectionStart] : null;
    const S = screens[shared.cur];
    scr.className = 's-' + shared.cur + (G.floor ? ' over' : '') + (fresh ? ' fresh' : '');
    dom.classList.add('open');
    scr.replaceChildren(S.view(shared.arg));
    const nb = scr.querySelector('.body');
    if (nb && !fresh) nb.scrollTop = top;
    if (!fresh && k) {
      const e = [...scr.querySelectorAll('[data-k]')].find(e => e.getAttribute('data-k') === k);
      if (e) {
        e.focus({ preventScroll: true });
        if (typed && e.tagName === 'INPUT') {
          e.value = typed[0];
          try {
            e.setSelectionRange(typed[1], typed[1]);
          } catch (x) {}
        }
      }
    } else if (fresh && dom.classList.contains('nav')) {
      const f = firstItem();
      if (f) f.focus();
    }
  }
  const firstItem = () => {
    const L = items();
    const T =
      shared.cur === 'solo'
        ? '.hero[aria-pressed=true]'
        : shared.cur === 'map'
          ? '.mroom.here'
          : shared.cur === 'hearth'
            ? '.node[aria-pressed=true]'
            : '.go:not([aria-disabled])';
    return L.find(e => e.matches(T)) || L.find(e => !e.classList.contains('back')) || L[0];
  };
  ui.redraw = () => draw(false);
  const items = () => [...scr.querySelectorAll('button,input')].filter(e => e.offsetParent && !e.closest('[inert]'));
  function nav(d) {
    dom.classList.add('nav');
    const L = items();
    if (!L.length) return;
    const a = document.activeElement;
    if (!scr.contains(a) || a === document.body) {
      firstItem().focus({ preventScroll: true });
      G.sfx('uiMove');
      return;
    }
    const A = a.getBoundingClientRect();
    const ax = (A.left + A.right) / 2;
    const ay = (A.top + A.bottom) / 2;
    let b = null;
    let bs = 1e9;
    for (const e of L) {
      if (e === a) continue;
      const B = e.getBoundingClientRect();
      const x = (B.left + B.right) / 2;
      const y = (B.top + B.bottom) / 2;
      let m, s;
      if (d === 'left' || d === 'right') {
        m = d === 'left' ? A.left - B.right : B.left - A.right;
        if ((d === 'left' ? ax - x : x - ax) < 4) continue;
        s =
          Math.max(0, m) +
          Math.max(0, Math.max(A.top, B.top) - Math.min(A.bottom, B.bottom)) * 6 +
          Math.abs(y - ay) * 0.3;
        if (Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) < 2) s += 400;
      } else {
        if ((d === 'up' ? ay - y : y - ay) < 4) continue;
        m = d === 'up' ? A.top - B.bottom : B.top - A.bottom;
        if (m < -Math.min(A.height, B.height) * 0.5) continue;
        s =
          Math.max(0, m) * 2 +
          Math.max(0, Math.max(A.left, B.left) - Math.min(A.right, B.right)) +
          Math.abs(x - ax) * 0.3;
      }
      if (s < bs) {
        bs = s;
        b = e;
      }
    }
    if (b) {
      b.focus({ preventScroll: true });
      if (!b.closest('.web')) b.scrollIntoView({ block: 'nearest' });
      G.sfx('uiMove');
    } else {
      const bd = a.closest('.body');
      if (bd && (d === 'up' || d === 'down')) bd.scrollBy({ top: d === 'up' ? -90 : 90 });
    }
  }
  ui.key = (e, typing) => {
    const c = e.code;
    if (shared.E && !typing) {
      if (e.repeat) return;
      const foc = scr.contains(document.activeElement) && document.activeElement !== document.body;
      if (
        shared.cur === 'end' &&
        (/^(Arrow|Tab)/.test(c) || (foc && dom.classList.contains('nav') && /Enter|Space/.test(c)))
      ) {
        if (/^Arrow/.test(c)) {
          nav({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[c]);
          e.preventDefault();
        }
        return;
      }
      e.preventDefault();
      if (c === 'Escape' && shared.cur === 'end') {
        ui.toHome();
        return;
      }
      ui.endPress();
      return;
    }
    if (!shared.cur) {
      if (e.repeat) return;
      if (
        inp.isKey('pause', c) ||
        (c === 'Escape' &&
          !Object.values(inp.binds.kbm)
            .concat(Object.values(inp.binds.kb2))
            .some(l => l.includes(c)))
      ) {
        ui.pause();
      } else if (inp.isKey('map', c)) {
        e.preventDefault();
        ui.toggleMap();
      } else if (G.dev.key(c)) {
        e.preventDefault();
      } else if (spect()) {
        if (inp.isKey('lf', c)) {
          ui.spectate(-1);
        } else if (inp.isKey('rt', c)) ui.spectate(1);
      }
      return;
    }
    if (ui.walking() && !typing) {
      if (e.repeat) return;
      if (c === 'Escape' || inp.isKey('pause', c) || inp.isKey('map', c)) {
        e.preventDefault();
        G.sfx('page');
        ui.show('hall');
      } else if (c === 'Enter') {
        e.preventDefault();
        T.act();
      }
      return;
    }
    if (typing) {
      if (c === 'Escape') {
        e.target.blur();
        e.preventDefault();
      } else if (c === 'ArrowDown' || c === 'ArrowUp') {
        nav(c === 'ArrowUp' ? 'up' : 'down');
        e.preventDefault();
      } else if (c === 'Enter' && e.target.onenter) {
        e.target.onenter();
      }
      return;
    }
    if (
      !e.repeat &&
      ((shared.cur === 'map' && (inp.isKey('map', c) || inp.isKey('pause', c))) ||
        (shared.cur === 'pause' && inp.isKey('pause', c)))
    ) {
      e.preventDefault();
      G.sfx('uiBack');
      shared.resume();
      return;
    }
    const S = screens[shared.cur];
    if (S.key && !e.repeat && S.key(c)) {
      e.preventDefault();
      return;
    }
    const d = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    }[c];
    if (d) {
      nav(d);
      e.preventDefault();
      return;
    }
    if (c === 'Tab') {
      dom.classList.add('nav');
      return;
    }
    if (e.repeat) return;
    if (c === 'Escape' || c === 'Backspace') {
      G.sfx('uiBack');
      if (shared.cur === 'pause') {
        shared.resume();
      } else {
        ui.back();
      }
      e.preventDefault();
    } else if ((c === 'Enter' || c === 'Space') && !scr.contains(document.activeElement)) {
      const f = firstItem();
      if (f) {
        dom.classList.add('nav');
        f.focus();
      }
    }
  };
  ui.padKey = (id, k) => {
    if (shared.E) {
      if (shared.cur !== 'end' || !shared.E.fin) return ui.endPress();
      if (k === 'left' || k === 'right' || k === 'up' || k === 'down') return nav(k);
      const a = document.activeElement;
      if (k === 'back') return ui.toHome();
      if (k === 'ok' && dom.classList.contains('nav') && scr.contains(a) && a.tagName === 'BUTTON') {
        return a.click();
      }
      return ui.endPress();
    }
    if (!shared.cur) {
      if (k === 'start') ui.pause(id);
      return;
    }
    const S = screens[shared.cur];
    if (S.pad && S.pad(id, k)) return;
    if (k === 'start' || k === 'map') {
      if (shared.cur === 'pause' || shared.cur === 'map') shared.resume();
      return;
    }
    if (['up', 'down', 'left', 'right'].includes(k)) return nav(k);
    const a = document.activeElement;
    if (k === 'ok') {
      if (scr.contains(a) && a.tagName === 'BUTTON') {
        a.click();
      } else {
        nav('down');
      }
    } else if (k === 'back') {
      G.sfx('uiBack');
      if (shared.cur === 'pause') {
        shared.resume();
      } else {
        ui.back();
      }
    }
  };
  addEventListener(
    'pointerdown',
    e => {
      dom.classList.remove('nav');
      if (shared.E && !(e.target.closest && e.target.closest('button'))) ui.endPress();
    },
    true,
  );
  let schemeT = 0;
  ui.onScheme = () => {
    clearTimeout(schemeT);
    schemeT = setTimeout(() => {
      if (shared.cur === 'how' || shared.cur === 'map' || shared.cur === 'home') draw();
    }, 50);
  };

  // used by the other files of this group
  Object.assign(shared, { dom, scr, h, btn, pic, animate, portrait, key, T, screens, open, setPause, draw });
}
