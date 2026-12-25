// Interface — the tavern menu, and who carries what.
'use strict';
{
  const shared = G.kits.ui;
  const {
    PE,
    ui,
    clamp,
    hero,
    col,
    kit,
    iconOf,
    h,
    btn,
    pic,
    portrait,
    screens,
    open,
    draw,
    wt,
    scrap,
    word,
    frame,
    tree,
    txt,
    pactLines,
    SLOTN,
    SLOTS,
    nick,
    couch,
    net,
    talkNan,
    fullscreenButton,
  } = shared;

  // ---------- the tavern menu: everything in the room for whoever would rather not walk ----------
  const toRoom = () => {
    shared.stack = [['title', null]];
    open('home');
  };
  screens.hall = {
    view() {
      const L = G.online() && G.net.lobby;
      const me = L && L.players.find(p => p.isMe);
      const go = (t, f, k) => btn(t, f, { k, cls: 'chalkb', sfx: 'page' });
      return frame(
        PE.tavern,
        [
          h(
            'div.pbtn',
            word('Resume', toRoom, { cls: 'go', k: 'resume', z: 58, r: -4 }),
            word('Change keys', () => ui.show('keys'), { k: 'keys', z: 34, r: -2, i: 1 }),
            word('How to play', () => ui.show('how'), { k: 'how', z: 28, r: 1.5, i: 2 }),
            word('Settings', () => ui.show('settings'), { k: 'settings', z: 28, r: -1.5, i: 3 }),
            fullscreenButton(),
            L
              ? btn(
                  'Leave the room',
                  () => {
                    G.net.leave();
                    net.ready = false;
                    toRoom();
                  },
                  { cls: 'warn chalkb', k: 'leave' },
                )
              : couch.on
                ? btn(
                    'Play alone',
                    () => {
                      couch.on = false;
                      toRoom();
                    },
                    { cls: 'warn chalkb', k: 'leave' },
                  )
                : null,
            btn(
              'Title screen',
              () => {
                if (G.online()) G.net.leave();
                net.ready = false;
                ui.show('title');
              },
              { cls: 'chalkb', k: 'title', sfx: 'uiBack' },
            ),
          ),
          h(
            'div',
            h('h2.chalk.ph', 'Straight to'),
            h(
              'div.hgrid',
              go(
                'Nan',
                () => {
                  toRoom();
                  talkNan();
                },
                'nan',
              ),
              go(L ? 'The party' : 'The stairs', () => ui.show('door'), 'door'),
              !me || me.slot < 4 ? go('Heroes', () => ui.show('solo', { seat: 0 }), 'heroes') : null,
              go('The Hearth', () => ui.show('hearth'), 'hearth'),
              go('Specimens', () => ui.show('codex'), 'codex'),
              L ? null : go('Online co-op', () => ui.show('online'), 'online'),
              L ? null : go('Couch co-op', () => ui.show('couch'), 'couch'),
            ),
          ),
        ],
        null,
        { cls: 'two', noBack: true },
      );
    },
    back() {
      toRoom();
      return false;
    },
  };
  ui.toHome = () => {
    shared.toMenu();
    ui.show('home');
  };
  // ---------- the party: who carries what ----------
  const RARN = { common: 'Common', rare: 'Rare', epic: 'Epic', cursed: 'Cursed', fused: 'Fused' };
  const RARI = { common: '#7a2430', rare: '#24548a', epic: '#74349a', cursed: '#a8281f', fused: '#9a5a10' };
  let paSel = null;
  let paRel = {};
  let kickSure = null;
  /** stats against the same hero with nothing on: [key, label, kind]. up = bigger is better, inv = smaller is better, abs = already a chance, n = a plain count */
  const STATS = [
    ['dmg', 'Damage', 'up'],
    ['rate', 'Attack speed', 'up'],
    ['cdr', 'Ability recharge', 'inv'],
    ['ultGain', 'Ultimate charge', 'up'],
    ['crit', 'Critical chance', 'abs'],
    ['critMul', 'Critical damage', 'up'],
    ['speed', 'Move speed', 'up'],
    ['dashCd', 'Dash recharge', 'inv'],
    ['range', 'Range', 'up'],
    ['armor', 'Chance to shrug off a hit', 'abs'],
    ['lifesteal', 'Lifesteal', 'abs'],
    ['extraShots', 'Extra shots', 'n'],
    ['pierce', 'Shots pierce', 'n'],
    ['bounce', 'Shots bounce', 'n'],
    ['luck', 'Luck', 'n'],
  ];
  const baseOf = {};
  function statList(p) {
    const b = baseOf[p.cls] || (baseOf[p.cls] = G.makePlayer({ id: 0, slot: 0, cls: p.cls, local: false }).stats);
    const s = p.stats;
    return h(
      'dl.stt',
      STATS.map(([k, nm, how]) => {
        const a = b[k] || 0;
        const v = s[k] || 0;
        let t, d;
        if (how === 'abs') {
          t = Math.round(v * 100) + '%';
          d = v - a;
          if (!v && !a) return null;
        } else if (how === 'n') {
          if (v === a && !v) return null;
          t = (v > 0 ? '+' : '') + Math.round(v * 10) / 10;
          d = v - a;
        } else {
          d = how === 'inv' ? (v > 0 && a ? a / v - 1 : 0) : a ? v / a - 1 : 0;
          const q = Math.round(d * 100);
          t = q ? (q > 0 ? '+' : '') + q + '%' : '—';
          if (!q) d = 0;
        }
        return h('div' + (d > 0.001 ? '.up' : d < -0.001 ? '.dn' : ''), h('dt', nm), h('dd', t));
      }),
    );
  }
  const heartRow = p =>
    h(
      'span.hrts',
      { 'aria-label': `Health ${Math.ceil(p.hp)} of ${p.maxHp}` },
      Array.from({ length: Math.ceil(p.maxHp / 2) }, (_, i) =>
        pic('u_heart', 1, { f: clamp(Math.ceil(p.hp) - i * 2, 0, 2) }),
      ),
      p.shield > 0 ? Array.from({ length: Math.ceil(p.shield / 2) }, () => pic('u_shield', 1, { f: 1 })) : null,
    );
  /** two-step 'Send home' for hosts */
  const kickBtn = (peer, name) =>
    G.net && G.net.kick && G.isHost() && peer && peer !== G.net.myPeer
      ? btn(
          kickSure === peer ? 'Really?' : 'Send home',
          () => {
            if (kickSure !== peer) {
              kickSure = peer;
              draw();
              return;
            }
            kickSure = null;
            G.net.kick(peer);
            ui.say(name + ' was sent home.');
            draw();
          },
          { cls: 'warn kick', k: 'kick' + peer, label: 'Send ' + name + ' home', sfx: 'uiMove' },
        )
      : null;
  /** a recipe is known once this machine has held both halves (or carries one now, which the forge tells you anyway) */
  const known = id => {
    const cx = G.save.codex.relics;
    const q = G.partnerOf(id);
    return !!(q && cx[id] && cx[q]);
  };
  function relicGrid(p) {
    if (!p.relics.length) return h('p.dim', 'No relics yet.');
    const ids = G.shown(p);
    const lore = (id, n = G.lvOf(p, id)) => {
      const r = G.relics[id] || {};
      return [
        h('p', r.desc || ''),
        (r.stars || []).slice(0, Math.max(0, n - 1)).map((s, i) => h('p', h('b', '★'.repeat(i + 2) + ' '), s.desc)),
      ];
    };
    const out = h('div.rnote');
    const say = id => {
      paRel[p.id] = id;
      const r = G.relics[id] || {};
      out.replaceChildren(
        h(
          'p',
          h('b', { style: `color:${RARI[r.rarity] || ''}` }, r.name || id),
          h('small', RARN[r.rarity] || '', G.stars(G.lvOf(p, id))),
        ),
        ...lore(id).flat(2).filter(Boolean),
        ...(r.from || []).flatMap(q => [h('p', h('b', G.relics[q].name + G.stars(G.lvOf(p, q)))), ...lore(q).flat(2)]),
        ...(!r.from && G.partnerOf(id) && known(id)
          ? [h('p.dim', `Fuses with ${G.relics[G.partnerOf(id)].name}.`)]
          : []),
      );
      cells.forEach((e, i) => e.setAttribute('aria-pressed', String(ids[i] === id)));
    };
    const cells = ids.map(id => {
      const r = G.relics[id] || {};
      const b = btn(pic(r.icon, 1.5), () => say(id), {
        cls: 'cell pinned r-' + r.rarity,
        on: false,
        k: 'pr_' + p.id + id,
        sfx: 'uiMove',
        label: `${r.name}, ${RARN[r.rarity] || ''}. ${r.desc || ''}`,
      });
      b.addEventListener('pointerenter', () => say(id));
      b.addEventListener('focus', () => say(id));
      return b;
    });
    say(ids.includes(paRel[p.id]) ? paRel[p.id] : ids[ids.length - 1]);
    return [h('div.cx', cells), out];
  }
  function memberSheet(p) {
    const row = (k, A) =>
      A && A.name
        ? h(
            'li',
            iconOf(A.icon) ? pic(A.icon, 1.5) : h('span.nopic', A.name[0]),
            h(
              'div',
              h('b', A.name),
              h('small', SLOTN[k]),
              h('p', A.desc || ''),
              G.infusionOf(p, k) ? h('p', h('b', G.infusionOf(p, k).name + '. '), G.infusionOf(p, k).desc) : null,
            ),
          )
        : null;
    const pk = (p.meta && p.meta.perks) || {};
    const all = Object.keys(pk).filter(id => pk[id] > 0);
    const nd = id => tree().find(n => n.perk === id || n.id === id);
    const pacts = all.filter(id => (nd(id) || {}).kind === 'pact' || ((G.perks || {})[id] || {}).pact);
    const perks = all.filter(id => !pacts.includes(id));
    const nameP = id => (nd(id) || {}).name || ((G.perks || {})[id] || {}).name || id;
    const descP = id => {
      const n = nd(id);
      return n ? txt(n, pk[id]) : ((G.perks || {})[id] || {}).desc || '';
    };
    const d = hero(p.cls);
    return [
      h(
        'div.mhead',
        { style: `--pc:${col(p.slot)}` },
        portrait(p.cls, 1),
        h(
          'div',
          h('h2.nm', wt(G.players.length > 1 ? p.name : nick(p.cls))),
          h(
            'p',
            (G.players.length > 1 ? nick(p.cls) + ', ' : '') +
              d.name +
              (p.downed ? ' · down' : p.dead ? ' · fallen' : ''),
          ),
          heartRow(p),
          h('p', p.gold + ' gold'),
        ),
        p.local ? null : kickBtn(p.peer, p.name),
      ),
      h('h2', 'Carries'),
      h(
        'ul.abil',
        SLOTS.map(k => row(k, kit(p, k))),
        d.passive
          ? h(
              'li',
              pic(iconOf(d.passive.icon) || 'u_ember', 1.5),
              h('div', h('b', d.passive.name), h('small', 'Passive'), h('p', d.passive.desc || '')),
            )
          : null,
      ),
      h('h2', 'Relics'),
      relicGrid(p),
      h('h2', 'In numbers'),
      statList(p),
      pacts.length
        ? [
            h('h2', 'Pacts'),
            h(
              'ul.pks',
              pacts.map(id => {
                const n = nd(id);
                const [g, c] = n ? pactLines(n, pk[id]) : [descP(id), ''];
                return h(
                  'li',
                  h('b', nameP(id)),
                  h('p.gain', h('b', '+'), h('span', g)),
                  c ? h('p.pay', h('b', '−'), h('span', c)) : null,
                );
              }),
            ),
          ]
        : null,
      perks.length
        ? [
            h('h2', 'Kindled at the Hearth'),
            h(
              'ul.pks',
              perks.map(id => h('li', h('b', nameP(id), pk[id] > 1 ? ' ×' + pk[id] : ''), h('p', descP(id)))),
            ),
          ]
        : null,
    ];
  }
  function partyView() {
    const P = G.players;
    const me = G.locals()[0] || P[0];
    let p = P.find(q => q.id === paSel) || me;
    if (!p) return h('p', 'Nobody here.');
    return h(
      'div.party',
      P.length > 1
        ? h(
            'div.ptags',
            { role: 'group', 'aria-label': 'Party' },
            P.map(q =>
              btn(
                [h('i.pdot', { style: `background:${col(q.slot)}` }), portrait(q.cls, 0.75), h('span', q.name)],
                () => {
                  paSel = q.id;
                  kickSure = null;
                  draw();
                },
                { cls: 'ptag', on: q === p, k: 'pt' + q.id, sfx: 'page', label: q.name + ', ' + nick(q.cls) },
              ),
            ),
          )
        : null,
      scrap('party' + p.id, 'paper card2 sheet', memberSheet(p)),
    );
  }
  /** an open party sheet keeps up with a dungeon that has not stopped */
  let liveT = 0;
  let liveK = '';
  function liveSheet(dt) {
    if ((shared.cur !== 'pause' && shared.cur !== 'map') || (liveT -= dt) > 0) return;
    liveT = 0.4;
    const k =
      shared.cur +
      shared.mapTab +
      G.players
        .map(p =>
          [
            p.id,
            Math.ceil(p.hp),
            p.maxHp,
            p.shield | 0,
            p.downed,
            p.relics.length,
            p.gold,
            Object.values(p.infuse).join('.'),
          ].join(),
        )
        .join('|') +
      (shared.cur === 'map'
        ? G.floor.rooms
            .map(
              r =>
                (r.seen ? 1 : 0) +
                r.state[0] +
                (r.visited ? 1 : 0) +
                (r.state === 'active'
                  ? G.locals()
                      .map(p => {
                        const q = G.friendIn(p, r);
                        return q ? q.id + (q.downed ? 'd' : '') : '';
                      })
                      .join()
                  : ''),
            )
            .join('') + G.locals().map(p => (G.roomAt(p.x, p.y) || {}).id)
        : '');
    if (liveK && liveK !== k) draw();
    liveK = k;
  }

  // used by the other files of this group
  Object.assign(shared, { kickBtn, known, partyView, liveSheet });
}
