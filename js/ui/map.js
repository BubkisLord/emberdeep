// Interface — the map.
'use strict';
{
  const shared = G.kits.ui;
  const {
    ui,
    inp,
    col,
    spect,
    calm,
    dom,
    h,
    btn,
    pic,
    animate,
    screens,
    draw,
    wt,
    torn,
    scrap,
    frame,
    seg,
    partyView,
  } = shared;

  // ---------- the map ----------
  shared.mapTab = 'map';
  shared.mapSel = null;
  const ROOMN = {
    start: ['Way in', 'Where you came down.'],
    combat: ['Guarded room', 'Foes, and sometimes a chest.'],
    elite: ['Elite', 'A small boss with a big temper.'],
    puzzle: ['Puzzle', 'A reward for whoever works it out.'],
    treasure: ['Treasure', 'A chest nobody is guarding.'],
    shop: ["Mossop's shop", 'Relics and hearts for gold.'],
    shrine: ['Shrine', 'Offers a bargain.'],
    rest: ['Campfire', 'Heal, or sharpen up.'],
    secret: ['Secret room', 'Not on any other map.'],
    supersecret: ['Hidden room', 'Not on any other map.'],
    miniboss: ['Lesser guardian', 'A hard fight with a good prize.'],
    boss: ['The guardian', 'The way down is behind it.'],
  };
  const WASH = {
    boss: '#c4614e',
    miniboss: '#cf8a55',
    elite: '#d19a62',
    shop: '#d8b54a',
    treasure: '#cfa04e',
    shrine: '#a98ac0',
    puzzle: '#7fa6b8',
    rest: '#dc9a4e',
    secret: '#86ac7a',
    supersecret: '#86ac7a',
    start: '#d8c494',
    combat: '#d6bf92',
  };
  /** the floor inked on paper: 5 px to a tile, washes for what a room is, hatching where nobody has been yet */
  function inkMap(B) {
    const f = G.floor;
    const Q = 5;
    const c = G.canvas(B.w * Q, B.h * Q);
    const p = G.pen(c.getContext('2d'));
    const T = G.T;
    const at = (x, y) =>
      x < 0 || y < 0 || x >= f.w || y >= f.h || !(f.seen && f.seen[y * f.w + x]) ? 0 : f.tiles[y * f.w + x];
    const solid = t => !t || t === T.WALL || t === T.CRACK || t === T.ILLUS;
    const ink = '#3a2028';
    for (let y = B.y; y < B.y + B.h; y++) {
      for (let x = B.x; x < B.x + B.w; x++) {
        const t = at(x, y);
        const X = (x - B.x) * Q;
        const Y = (y - B.y) * Q;
        if (solid(t)) continue;
        const ri = f.roomAt[y * f.w + x];
        const r = ri >= 0 ? f.rooms[ri] : null;
        const been = !r || r.visited || r.state !== 'idle' || r.type === 'start';
        p(X, Y, Q, Q, t === T.PIT ? '#8a7258' : r ? WASH[r.type] || WASH.combat : '#c8b083');
        if (!been) {
          for (let i = 0; i < Q; i++) {
            if ((X + Y + i * 2) % 10 < 4) p(X + i, Y + ((X + i + Y) % 5), 1, 1, '#a08458');
          }
        }
        if (t === T.SHUT) p(X + 1, Y + 1, Q - 2, Q - 2, '#7a4a2c');
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (solid(at(x + dx, y + dy))) {
            p(
              X + (dx > 0 ? Q - 1 : dx < 0 ? -1 : 0),
              Y + (dy > 0 ? Q - 1 : dy < 0 ? -1 : 0),
              dx ? 2 : Q,
              dy ? 2 : Q,
              (x * 7 + y * 13) % 9 ? ink : '#6a4a44',
            );
          }
        }
      }
    }
    c.className = 'px mapink';
    return c;
  }
  const mapGo = r => {
    const L = G.locals();
    const a = L[0];
    if (!a) return;
    let ok = 'Not from here';
    const go = L.filter(p => {
      const v = G.canWarp ? G.canWarp(p, r) : 'Not from here';
      if (p === a || v === true) ok = ok === true ? true : v;
      return v === true;
    });
    if (!go.length) {
      G.sfx('deny');
      ui.say(ok);
      return;
    }
    shared.resume();
    for (const p of go) G.warp(p, r);
  };
  function mapSheet() {
    const f = G.floor;
    const R = f.rooms.filter(r => r.seen);
    const me = G.locals()[0];
    const here = me && G.roomAt(me.x, me.y);
    if (!R.length) return h('p', 'Nothing drawn yet.');
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = 0;
    let y1 = 0;
    for (const r of R) {
      x0 = Math.min(x0, r.x - 3);
      y0 = Math.min(y0, r.y - 4);
      x1 = Math.max(x1, r.x + r.w + 3);
      y1 = Math.max(y1, r.y + r.h + 3);
    }
    const B = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    const pc = (v, t) => ((v / t) * 100).toFixed(2) + '%';
    if (!R.some(r => r.id === shared.mapSel)) shared.mapSel = here ? here.id : R[0].id;
    const info = h('div.minfo');
    const why = r => (me && G.canWarp ? G.canWarp(me, r) : 'Only watching');
    const say = r => {
      shared.mapSel = r.id;
      const [nm, ds] = ROOMN[r.type] || ['Room', ''];
      const ok = why(r);
      const fight = /combat|elite|boss/.test(r.type);
      const stt =
        r === here
          ? 'You are here.'
          : r.state === 'active'
            ? r.type !== 'puzzle' && ok === true && G.friendIn(me, r)
              ? G.friendIn(me, r).name + (G.friendIn(me, r).downed ? ' is down in there!' : ' is fighting in there.')
              : 'Something is still going on in there.'
            : r.state === 'clear'
              ? fight
                ? 'Cleared.'
                : r.type === 'puzzle'
                  ? 'Solved.'
                  : 'Visited.'
              : r.visited
                ? 'Visited.'
                : G.dev.on()
                  ? 'Not entered yet.'
                  : 'Seen from the door only.';
      info.replaceChildren(
        h('div', h('h2.nm', pic('u_m_' + r.type, 2), wt(nm)), h('p', stt + ' ' + ds)),
        btn(
          ok === true
            ? r.state === 'active' && r.type !== 'puzzle' && G.friendIn(me, r)
              ? 'Join the fight'
              : 'Go here'
            : r === here
              ? 'You are here'
              : String(ok),
          () => mapGo(r),
          { cls: 'go', off: ok !== true, k: 'warp', sfx: 'uiMove' },
        ),
      );
      btns.forEach((b, i) => b.setAttribute('aria-pressed', String(R[i] === r)));
    };
    let tch = false;
    const btns = R.map(r => {
      const ok = why(r) === true;
      const S = G.sprites['u_m_' + r.type];
      const b = btn(
        S && r.type !== 'combat' ? pic('u_m_' + r.type, 2) : '',
        () => {
          if ((tch && shared.mapSel !== r.id) || r === here) {
            say(r);
            return;
          }
          mapGo(r);
        },
        {
          cls: 'mroom' + (ok ? ' can' : '') + (r === here ? ' here' : ''),
          on: shared.mapSel === r.id,
          k: 'm' + r.id,
          sfx: 'uiMove',
          label:
            (ROOMN[r.type] || ['Room'])[0] + (r === here ? ', you are here' : ok ? ', travel here' : ', ' + why(r)),
          style: `left:${pc(r.x - 1 - B.x, B.w)};top:${pc(r.y - 1 - B.y, B.h)};width:${pc(r.w + 2, B.w)};height:${pc(r.h + 2, B.h)}`,
        },
      );
      b.addEventListener('pointerdown', e => {
        tch = e.pointerType !== 'mouse';
      });
      b.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') say(r);
      });
      b.addEventListener('focus', () => {
        if (dom.classList.contains('nav')) {
          tch = false;
          say(r);
        }
      });
      return b;
    });
    const pl = G.canvas(B.w * 5, B.h * 5);
    pl.className = 'px mapink';
    animate(pl, (x, t) => {
      const p = G.pen(x);
      for (const q of G.players) {
        if (!q.dead) {
          const X = (q.x / 16 - B.x) * 5;
          const Y = (q.y / 16 - B.y) * 5;
          const k = q === me ? 1 + ((t * 2) % 1) * 6 : 0;
          const cl = q.downed ? '#e8404a' : G.players.length > 1 ? col(q.slot) : '#fff6e4';
          if (k && !calm()) {
            x.globalAlpha = 1 - (k - 1) / 6;
            x.strokeStyle = '#a8281f';
            x.lineWidth = 2;
            x.beginPath();
            x.arc(X, Y, 5 + k, 0, 6.29);
            x.stroke();
            x.globalAlpha = 1;
          }
          p.disc(X, Y, 6, '#1c0f14');
          p.disc(X, Y, 4, cl);
        }
      }
    });
    const out = h(
      'div.mapsheet',
      h(
        'div.scrapw.mapw',
        { style: '--r:-.4deg' },
        h(
          'div.scrap.mapp',
          { style: torn('map' + f.n, 5, 16) },
          h(
            'div.mapfit',
            h(
              'div.mapbox',
              {
                style: `aspect-ratio:${B.w}/${B.h};--ar:${(B.w / B.h).toFixed(4)};max-width:calc(var(--u)*${B.w * 5})`,
              },
              inkMap(B),
              pl,
              btns,
            ),
          ),
        ),
      ),
      scrap('minfo', 'detail', info),
    );
    say(R.find(r => r.id === shared.mapSel));
    return out;
  }
  screens.map = {
    view() {
      const s = inp.scheme === 'kb2' ? 'kbm' : inp.scheme;
      const k = inp.names('map', s)[0];
      return frame(
        G.floor.theme.name,
        [
          h(
            'div.mtop',
            seg(
              [
                ['map', 'Map'],
                ['party', G.players.length > 1 || spect() ? 'The party' : 'What you carry'],
              ],
              shared.mapTab,
              v => {
                shared.mapTab = v;
              },
              { label: 'Page', k: 'mt' },
            ),
            G.online() ? h('span.warnt', 'The dungeon does not wait.') : null,
            h('span.dim', inp.touchOn ? '' : k ? k + ' to close' : ''),
          ),
          shared.mapTab === 'map' ? mapSheet() : partyView(),
        ],
        null,
        { cls: shared.mapTab === 'map' ? 'mapscr' : '' },
      );
    },
    pad(id, k) {
      if (k !== 'l' && k !== 'r') return false;
      shared.mapTab = shared.mapTab === 'map' ? 'party' : 'map';
      G.sfx('page');
      draw();
      return true;
    },
  };
  G.on('playerHurt', p => {
    if (p.local && shared.cur === 'map' && G.online()) shared.resume();
  });
}
