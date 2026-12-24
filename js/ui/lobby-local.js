// Interface — the lobby on one screen.
'use strict';
{
  const shared = G.kits.ui;
  const {
    ui,
    inp,
    hero,
    heroIds,
    col,
    iconOf,
    h,
    btn,
    pic,
    portrait,
    key,
    screens,
    draw,
    wt,
    rot,
    frame,
    kitOf,
    setup,
    nick,
    newSeed,
    begin,
  } = shared;

  // ---------- shared-screen lobby ----------
  const couch = { s: [null, null, null, null], on: false };
  // on: these people are in the tavern together
  const cCount = () => couch.s.filter(Boolean).length;
  const allReady = () => cCount() > 0 && couch.s.every(s => !s || s.ready);
  function cJoin(dev) {
    if (couch.s.some(s => s && s.dev === dev)) return couch.s.findIndex(s => s && s.dev === dev);
    const i = couch.s.indexOf(null);
    if (i < 0) {
      G.sfx('deny');
      return -1;
    }
    const used = couch.s.filter(Boolean).map(s => s.cls);
    const ids = heroIds();
    couch.s[i] = { dev, cls: ids.find(x => !used.includes(x)) || ids[0], ready: false };
    G.sfx('relic');
    draw();
    return i;
  }
  function cAct(dev, a) {
    const i = couch.s.findIndex(s => s && s.dev === dev);
    if (i < 0) {
      if (a === 'ok') {
        cJoin(dev);
        return true;
      }
      return false;
    }
    const s = couch.s[i];
    const ids = heroIds();
    if ((a === 'left' || a === 'right') && !s.ready) {
      const d = a === 'left' ? ids.length - 1 : 1;
      let n = ids.indexOf(s.cls);
      do {
        n = (n + d) % ids.length;
      } while (couch.s.some(q => q && q !== s && q.cls === ids[n]));
      s.cls = ids[n];
      G.sfx('uiMove');
    } else if (a === 'ok') {
      if (s.ready && allReady()) {
        cStart();
        return true;
      }
      s.ready = true;
      G.sfx('uiOk');
    } else if (a === 'back') {
      G.sfx('uiBack');
      if (s.ready) {
        s.ready = false;
      } else {
        couch.s[i] = null;
      }
    } else {
      return false;
    }
    draw();
    return true;
  }
  /** everybody has a tag: into the tavern together */
  function cStart() {
    if (!allReady()) return G.sfx('deny');
    const L = couch.s.filter(Boolean);
    couch.s = [0, 1, 2, 3].map(i => L[i] || null);
    couch.on = L.length > 1;
    if (!couch.on) {
      setup.cls = G.save.cls = L[0].cls;
      G.persist();
    }
    G.sfx('door');
    ui.show('home');
  }
  const couchGo = () => {
    const map = {};
    const players = couch.s.filter(Boolean).map((s, i) => {
      map[i] = s.dev;
      return { id: i + 1, peer: 'local', slot: i, name: 'P' + (i + 1), cls: s.cls, meta: ui.meta(s.cls) };
    });
    begin({ seed: setup.seed.trim().toUpperCase() || newSeed(), diff: setup.diff, players }, map);
  };
  screens.couch = {
    view() {
      const card = (s, i) => {
        if (!s) {
          return h(
            'button.card.empty',
            {
              type: 'button',
              'data-k': 'c' + i,
              style: `--r:${rot('c' + i, -5, 5)};--n:'${i + 1}'`,
              onclick: () => cJoin(inp.touchOn || inp.scheme === 'touch' ? 'touch' : 'kbm'),
            },
            wt(String(i + 1)),
            h('span', 'Empty nail'),
            i === couch.s.indexOf(null) ? h('span.dim', inp.touchSeen ? 'Tap to join' : 'Click to join') : null,
          );
        }
        const d = hero(s.cls);
        return h(
          'div.card' + (s.ready ? '.ready' : ''),
          { style: `--pc:${col(i)};--r:${rot('c' + i, -4, 4)};--n:'${i + 1}'` },
          h(
            'div.ctop',
            h('b', 'P' + (i + 1)),
            h('small', inp.devName(s.dev)),
            btn(
              '✗',
              () => {
                couch.s[i] = null;
                draw();
              },
              { cls: 'mini', label: 'Leave', sfx: 'uiBack', k: 'x' + i },
            ),
          ),
          h(
            'div.cmid',
            btn('◀', () => cAct(s.dev, 'left'), {
              cls: 'mini',
              label: 'Previous hero',
              k: 'l' + i,
              sfx: 'uiMove',
              off: s.ready,
            }),
            h('div.cp', portrait(s.cls, 1.5)),
            btn('▶', () => cAct(s.dev, 'right'), {
              cls: 'mini',
              label: 'Next hero',
              k: 'r' + i,
              sfx: 'uiMove',
              off: s.ready,
            }),
          ),
          h('h2.nm', wt(nick(s.cls))),
          h('p.dim', d.name),
          h(
            'p.abn',
            ['a1', 'a2', 'ult']
              .map(k => kitOf(s.cls, k))
              .filter(a => a.name)
              .map(a => h('span', iconOf(a.icon) ? pic(a.icon, 1) : null, a.name)),
          ),
          btn(
            s.ready ? 'Ready ✓' : 'Ready up',
            () => {
              s.ready = !s.ready;
              draw();
            },
            { cls: 'rdy', on: s.ready, k: 'ok' + i },
          ),
        );
      };
      const pads = inp.padErr ? 'Gamepads are blocked on this page. Keyboards still work.' : null;
      return frame(
        'One couch',
        [
          h(
            'div.joinhelp',
            h('span', key('Space'), ' keyboard + mouse'),
            h('span', key('Enter'), ' arrow keys'),
            h('span', key('A'), ' each gamepad'),
            inp.touchSeen ? h('span', 'Tap a seat for touch') : null,
            pads ? h('span.dim', pads) : null,
          ),
          h('div.cards', couch.s.map(card)),
        ],
        [
          btn(cCount() ? (allReady() ? 'Go in' : 'Not ready') : 'Hang a tag', cStart, {
            cls: 'go',
            off: !allReady(),
            k: 'go',
          }),
        ],
      );
    },
    key(c) {
      const A = document.activeElement;
      const m = {
        Space: ['kbm', 'ok'],
        KeyA: ['kbm', 'left'],
        KeyD: ['kbm', 'right'],
        KeyQ: ['kbm', 'back'],
        Enter: ['kb2', 'ok'],
        ArrowLeft: ['kb2', 'left'],
        ArrowRight: ['kb2', 'right'],
        Backspace: ['kb2', 'back'],
      }[c];
      if (!m) return false;
      if (m[1] === 'back' && !couch.s.some(s => s && s.dev === m[0])) return false;
      cAct(m[0], m[1]);
      return true;
    },
    pad(id, k) {
      if (k === 'start') {
        if (allReady()) cStart();
        return true;
      }
      if (k === 'back' && !couch.s.some(s => s && s.dev === id)) return false;
      if (k === 'up' || k === 'down') return true;
      return cAct(id, k) || true;
    },
  };

  // used by the other files of this group
  Object.assign(shared, { couch, couchGo });
}
