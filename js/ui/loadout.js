// Interface — choosing a hero and what they carry.
'use strict';
{
  const shared = G.kits.ui;
  const {
    PE,
    ui,
    inp,
    clamp,
    C,
    hero,
    heroIds,
    iconOf,
    calm,
    h,
    btn,
    pic,
    animate,
    portrait,
    screens,
    draw,
    wt,
    rot,
    scrap,
    frame,
    PG,
    asL,
    tree,
    rankN,
  } = shared;

  // ---------- loadout ----------
  const SLOTN = { fire: 'Attack', alt: 'Second attack', a1: 'Ability 1', a2: 'Ability 2', ult: 'Ultimate' };
  const SLOTS = ['fire', 'a1', 'a2', 'ult'];
  const variantsOf = (cls, k) => (hero(cls).variants || {})[k] || {};
  const hasVariants = cls => SLOTS.some(k => Object.keys(variantsOf(cls, k)).length);
  const loadOf = cls => {
    let L = null;
    try {
      L = (PG().buildMeta(G.save, cls) || {}).load;
    } catch (e) {}
    return L || (G.save.load || {})[cls] || {};
  };
  const equipped = (cls, k) => {
    const v = loadOf(cls)[k];
    return v && variantsOf(cls, k)[v] ? v : null;
  };
  const teaches = (cls, k, v) =>
    tree().find(n => n.branch === cls && n.ability && n.ability.slot === k && n.ability.id === v);
  const knows = (cls, k, v) => {
    const n = teaches(cls, k, v);
    return !n || rankN(n) > 0;
  };
  function equip(cls, k, v, quiet) {
    const pg = PG();
    if (pg.equip) {
      pg.equip(G.save, cls, k, v);
    } else {
      const A = (G.save.load = G.save.load || {});
      const L = (A[cls] = A[cls] || {});
      if (v) {
        L[k] = v;
      } else {
        delete L[k];
      }
    }
    G.persist();
    shared.pushMe();
    if (!quiet) G.sfx('stamp');
  }
  const kitOf = (cls, k) => {
    const v = equipped(cls, k);
    return v ? variantsOf(cls, k)[v] : k === 'fire' ? hero(cls).primary || {} : hero(cls)[k] || {};
  };
  shared.loOpen = null;
  /** everything one slot could hold: the standard one, what has been learned, and what is still waiting in the hearth */
  function choices(cls, k) {
    const now = equipped(cls, k);
    const std = k === 'fire' ? hero(cls).primary || {} : hero(cls)[k] || {};
    const row = (id, A) => {
      const ok = !id || knows(cls, k, id);
      const n = id && teaches(cls, k, id);
      const on = (id || null) === now;
      return btn(
        [
          iconOf(A.icon) ? pic(A.icon, 1.5) : h('span.nopic', '?'),
          h(
            'span.vt',
            h('b', A.name || id),
            h('span', A.desc || ''),
            ok ? null : h('em', n ? `Waiting at the Hearth, ${asL(n.cost)[0]} embers` : 'Not learned yet'),
          ),
        ],
        () => {
          if (ok) {
            equip(cls, k, id);
            draw();
          } else {
            ui.show('hearth', { tab: cls, id: n && n.id });
          }
        },
        {
          cls: 'variant' + (ok ? '' : ' unk'),
          on,
          k: 'v_' + k + id,
          sfx: ok ? 'uiMove' : 'page',
          label: `${A.name}. ${A.desc || ''} ${on ? 'In use' : ok ? 'Use this' : 'Locked. Open the Hearth'}`,
        },
      );
    };
    return h(
      'div.variants',
      row(null, std),
      Object.entries(variantsOf(cls, k))
        .filter(([id, A]) => A.name !== std.name)
        .map(([id, A]) => row(id, A)),
    );
  }
  const loadBar = cls =>
    h(
      'div.loadbar',
      h(
        'div.lslots',
        { role: 'group', 'aria-label': 'Loadout' },
        SLOTS.map(k => {
          const A = kitOf(cls, k);
          return btn(
            [iconOf(A.icon) ? pic(A.icon, 1.5) : '?', h('small', SLOTN[k])],
            () => {
              shared.loOpen = shared.loOpen === k ? null : k;
              draw();
            },
            {
              cls: 'lslot',
              on: shared.loOpen === k,
              k: 'ls_' + k,
              sfx: 'uiMove',
              label: SLOTN[k] + ': ' + A.name + '. Change',
            },
          );
        }),
      ),
      shared.loOpen ? scrap('lo', 'paper lopick', choices(cls, shared.loOpen)) : null,
    );
  // ---------- hero picking ----------
  const setup = { cls: null, diff: G.save.diff, seed: '' };
  const pickDefault = () => {
    const ids = heroIds();
    if (!ids.includes(setup.cls)) setup.cls = ids.includes(G.save.cls) ? G.save.cls : ids[0];
    return setup.cls;
  };
  const nick = id => PE.heroes[id] || hero(id).name;
  /** who else has this hero ('' if nobody). No two players are ever the same one */
  const taken = (id, seat = 0) => {
    if (G.online()) {
      const L = G.net.lobby;
      const me = L && L.players.find(p => p.isMe);
      const q = L && L.players.find(p => p !== me && p.slot < 4 && p.cls === id);
      return q ? q.name || 'Wanderer' : '';
    }
    if (!shared.couch.on) return '';
    const i = shared.couch.s.findIndex((s, j) => s && j !== seat && s.cls === id);
    return i < 0 ? '' : 'P' + (i + 1);
  };
  const heroIn = seat => (shared.couch.on && shared.couch.s[seat || 0] ? shared.couch.s[seat || 0].cls : pickDefault());
  /** put somebody in a hero's boots; false if they are taken */
  function setHero(id, seat = 0) {
    const by = taken(id, seat);
    if (by) {
      G.sfx('deny');
      ui.say(nick(id) + ' is with ' + by + '.');
      return false;
    }
    if (shared.couch.on && shared.couch.s[seat]) {
      shared.couch.s[seat].cls = id;
    } else {
      setup.cls = G.save.cls = id;
      G.persist();
      if (G.online()) shared.pushMe();
    }
    shared.crowd();
    return true;
  }
  const heroTile = (id, on, fn, by = '') =>
    h(
      'div.post' + (on ? '.gone' : '') + (by ? '.taken' : ''),
      { style: `--r:${rot('p' + id, -5, 5)};--hc:${hero(id).color || C.ember}` },
      btn(
        [portrait(id, 1), wt(nick(id))],
        () => {
          if (!on) G.sfx('ribbon');
          fn(id);
        },
        {
          cls: 'hero',
          on,
          off: !!by,
          k: 'h_' + id,
          sfx: 'stamp',
          label:
            nick(id) +
            ', ' +
            hero(id).name +
            (hero(id).title ? ', ' + hero(id).title : '') +
            (by ? '. Taken by ' + by : ''),
        },
      ),
      by ? h('span.by', by) : null,
    );
  /** what the hero carries down. Slots that can hold something else open on a tap */
  function abil(id) {
    const d = hero(id);
    const S = inp.scheme;
    const tch = inp.touchOn || S === 'touch';
    const row = (a, k, tag, sl) => {
      if (!a || !a.name) return null;
      const can = sl && Object.keys(variantsOf(id, sl)).length;
      const open = can && shared.loOpen === sl;
      return h(
        'li' + (open ? '.open' : ''),
        iconOf(a.icon) ? pic(a.icon, 1.5) : h('span.nopic', a.name[0]),
        h(
          'div',
          h('b', a.name),
          k ? h('small', k) : null,
          h('p', a.desc || ''),
          can
            ? btn(
                open ? 'Keep this' : 'Swap',
                () => {
                  shared.loOpen = open ? null : sl;
                  draw();
                },
                {
                  cls: 'swap',
                  on: open,
                  k: 'sw_' + sl,
                  sfx: 'page',
                  label: (open ? 'Close choices for ' : 'Change ') + SLOTN[sl],
                },
              )
            : null,
          open ? choices(id, sl) : null,
        ),
      );
    };
    const L = k => (tch ? SLOTN[k] : inp.label(k, S) + ' · ' + SLOTN[k]);
    return h(
      'ul.abil',
      ['fire', 'alt', 'a1', 'a2', 'ult'].map(k => row(kitOf(id, k), L(k), null, k)),
      d.passive ? row({ ...d.passive, icon: d.passive.icon || 'u_ember' }, 'Passive') : null,
    );
  }
  const pace = v => clamp(Math.round((v - 67) / 5), 1, 5);
  function statRow(id) {
    const p = G.makePlayer({ id: 0, slot: 0, cls: id, local: false });
    const s = p.stats;
    const full = Math.ceil(s.maxHp / 2);
    return h(
      'div.stats',
      h(
        'span',
        { title: 'Health' },
        Array.from({ length: full }, (_, i) => pic('u_heart', 1, { f: i * 2 + 1 === s.maxHp ? 1 : 2 })),
      ),
      h(
        'span',
        { 'aria-label': 'Speed ' + pace(s.speed) + ' of 5' },
        'Speed ',
        h(
          'i.pace',
          { 'aria-hidden': 'true' },
          [1, 2, 3, 4, 5].map(i => h('i' + (i <= pace(s.speed) ? '.on' : ''))),
        ),
      ),
      h(
        'span',
        'Reach ',
        h(
          'b',
          { style: '' },
          (hero(id).botRange || 90) < 55 ? 'Close' : (hero(id).botRange || 90) < 100 ? 'Mid' : 'Long',
        ),
      ),
    );
  }
  /** the hero on a small stage, walking up and swinging. Runs the class's own attack inside a sandboxed little world */
  function heroShow(id) {
    const W = 58;
    const Hh = 40;
    const c = G.canvas(W, Hh);
    c.className = 'px';
    c.style.width = 'calc(var(--u)*116)';
    c.style.height = 'calc(var(--u)*80)';
    const p = G.makePlayer({ id: 'show', slot: 0, cls: id, local: false, meta: { load: { ...loadOf(id) } } });
    const d = hero(id);
    const F0 = G.kit(p, 'fire');
    const S = {
      bullets: [],
      strikes: [],
      parts: [],
      floats: [],
      time: 0,
      players: [p],
      net: null,
      sfx: () => {},
      minions: [],
      enemyList: [],
      objs: [],
      coros: [],
    };
    let last = 0;
    let ok = true;
    let t0 = 0;
    animate(c, (x, now) => {
      const dt = Math.min(0.05, now - (last || now));
      last = now;
      t0 += dt;
      const cyc = t0 % 4.6;
      const walk = cyc < 1.1;
      const go = cyc > 1.3 && cyc < 3.9;
      p.x = 18;
      p.y = 28;
      p.at = p.anim = t0;
      p.moving = walk;
      p.aim = -0.12 + Math.sin(t0 * 0.7) * 0.1;
      p.face = 1;
      p.input.fire = go;
      p.input.aim = p.aim;
      if (ok && !G.floor && !calm()) {
        const sv = {};
        for (const k in S) {
          sv[k] = G[k];
          G[k] = S[k];
        }
        p.local = true;
        try {
          S.time = G.time = G.time + dt;
          if (p.cd.fire > 0) p.cd.fire -= dt;
          if (go && p.cd.fire <= 0 && F0 && F0.fire) F0.fire(p);
          if (id === 'falconer' && d.loose && p.data.draw > 0) {
            p.data.draw += dt;
            if (p.data.draw >= 0.62) d.loose(p, false, 1);
          }
          for (const b of G.bullets) {
            b.t += dt;
            b.x += Math.cos(b.a) * b.s * dt;
            b.y += Math.sin(b.a) * b.s * dt;
            b.life -= dt;
          }
          G.bullets = G.bullets.filter(b => b.life > 0 && b.x < W + 20);
          for (const q of G.parts) {
            q.t += dt;
            q.x += (q.vx || 0) * dt;
            q.y += (q.vy || 0) * dt;
          }
          G.parts = G.parts.filter(q => q.t < q.life).slice(-60);
          G.strikes = [];
        } catch (e) {
          ok = false;
        }
        p.local = false;
        for (const k in S) {
          S[k] = G[k];
        }
        S.sfx = () => {};
        S.net = null;
        x.fillStyle = 'rgba(6,4,14,.6)';
        G.pen(x).ell(18, 29, 8, 3, x.fillStyle);
        try {
          G.drawPlayerSprite(x, p, 18, 28, { flash: false });
          for (const b of S.bullets) {
            const K = G.bulletKinds[b.k];
            if (K) {
              G.draw(x, K.sprite, b.t * (K.fps || 8), b.x, b.y, {
                rot: K.orient ? b.a : K.spin ? b.t * K.spin : 0.0001,
                sx: b.sx || 1,
              });
            }
          }
          for (const q of S.parts) {
            const k = q.t / q.life;
            x.globalAlpha = 1 - k;
            if (q.shape === 'fn') {
              x.save();
              q.fn(x, q);
              x.restore();
            } else if (q.shape === 'ring') {
              x.strokeStyle = q.col;
              x.lineWidth = q.size || 1;
              x.beginPath();
              x.arc(q.x, q.y, G.lerp(q.r0, q.r1, k), 0, 6.29);
              x.stroke();
            } else if (q.shape === 'spr') {
              G.draw(x, q.spr, q.f || 0, q.x, q.y, { rot: q.rot || 0.0001 });
            } else {
              x.fillStyle = q.col;
              x.fillRect(Math.round(q.x), Math.round(q.y), q.size || 1, q.size || 1);
            }
            x.globalAlpha = 1;
          }
        } catch (e) {
          ok = false;
        }
        for (const k in sv) G[k] = sv[k];
        return;
      }
      x.fillStyle = 'rgba(6,4,14,.6)';
      G.pen(x).ell(18, 29, 8, 3, x.fillStyle);
      G.drawPlayerSprite(x, p, 18, 28);
    });
    return c;
  }
  const heroDetail = id =>
    h(
      'div.hd',
      { style: `--hc:${hero(id).color || C.ember}` },
      h('div.big', h('i.paint'), heroShow(id), h('h2.hname', { 'aria-label': nick(id) }, wt(nick(id)))),
      h('p.htitle', hero(id).name + ', ' + (hero(id).title || '')),
      statRow(id),
      scrap('ab' + id, 'paper', hero(id).blurb ? h('p.blurb', hero(id).blurb) : null, abil(id)),
    );
  const newSeed = () => {
    const A = 'BCDFGHJKLMNPRSTVWXZ';
    const B = 'AEIOU';
    let s = '';
    for (let i = 0; i < 6; i++) {
      const L = i % 2 ? B : A;
      s += L[Math.floor(Math.random() * L.length)];
    }
    return s;
  };
  function begin(cfg, map) {
    G.save.cls = pickDefault();
    inp.setMap(map || {});
    G.sfx('portal');
    G.startRun(cfg);
  }
  const soloGo = () =>
    begin({
      seed: setup.seed.trim().toUpperCase() || newSeed(),
      diff: setup.diff,
      players: [{ id: 1, peer: 'local', slot: 0, name: nick(pickDefault()), cls: setup.cls, meta: ui.meta(setup.cls) }],
    });
  screens.solo = {
    view(a) {
      const seat = (a && a.seat) || 0;
      const id = heroIn(seat);
      return frame(
        'Who goes?',
        [
          h(
            'div.heroes',
            heroIds().map(i =>
              heroTile(
                i,
                i === id,
                q => {
                  setHero(q, seat);
                  draw();
                },
                taken(i, seat),
              ),
            ),
          ),
          heroDetail(id),
        ],
        [btn('Right then', () => ui.back(), { cls: 'go', k: 'go', label: 'Back to the tavern as ' + nick(id) })],
        { cls: 'two' },
      );
    },
  };

  // used by the other files of this group
  Object.assign(shared, {
    SLOTN,
    SLOTS,
    hasVariants,
    equipped,
    equip,
    kitOf,
    loadBar,
    setup,
    pickDefault,
    nick,
    setHero,
    newSeed,
    begin,
    soloGo,
  });
}
