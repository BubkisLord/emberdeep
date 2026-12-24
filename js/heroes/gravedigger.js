// The Gravedigger — kit, icons, ability variants, portrait.
'use strict';
{
  const {
    W,
    C,
    M,
    VIS,
    FX,
    def,
    icon,
    VI,
    at,
    wpn,
    port,
    volley,
    rate,
    reach,
    fired,
    mark,
    landing,
    self,
    ps,
    mine,
    has,
    R_,
    ultLock,
    fnPart,
    plot,
    shade,
    eat,
  } = G.forge;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = G.kits.newcomers;
  const { more, FACE, sum, total, onHook } = kit;

  // ═════════ the Gravedigger: graves, and who is in them ═════════
  const plots = p => mine(p, 'h_grave');
  const dead = p => mine(p, 'h_zomb');
  const hands = p => 5 + (R_(p, 'd_deep') ? 2 : 0) + (has(p, 'graveboots') ? 1 : 0);
  FX.h_dirt = (x, y, o) => {
    for (let i = 0; i < (o.n || 12); i++) {
      const a = Math.random() * TAU;
      G.part({
        x: x + cos(a) * 4,
        y,
        vx: cos(a) * 50,
        vy: -40 - Math.random() * 50,
        grav: 260,
        life: 0.5,
        size: 2 + (i & 1),
        col: ['#6a4c34', '#8a6a4a', '#3a2a20'][i % 3],
      });
    }
  };
  VIS.spadeslash = s => VIS.slash({ ...s });
  VIS.crack = s => {
    fnPart(0.45, (c, q) => {
      const k = q.t / q.life;
      const L = s.len * Math.min(1, k * 4);
      const R = G.rng(Math.round(s.x * 3 + s.y));
      const p = G.pen(c);
      let o = 0;
      c.globalAlpha = Math.min(1, (1 - k) * 2);
      for (let d = 8; d < L; d += 5) {
        const n = R.range(-5, 5);
        p.line(
          s.x + cos(s.ang) * d - sin(s.ang) * o,
          s.y + sin(s.ang) * d + cos(s.ang) * o,
          s.x + cos(s.ang) * (d + 5) - sin(s.ang) * n,
          s.y + sin(s.ang) * (d + 5) + cos(s.ang) * n,
          '#1a120e',
          4,
        );
        plot(c, s.x + cos(s.ang) * d + n, s.y + sin(s.ang) * d - 8 * sin(k * 3.1) + n, 2, '#8a6a4a');
        o = n;
      }
      c.globalAlpha = 1;
    });
  };
  VIS.pit = s =>
    fnPart(1.6, (c, q) => {
      const k = Math.min(1, q.t * 6, (q.life - q.t) * 3);
      const p = G.pen(c);
      p.ell(s.x, s.y, s.r * k, s.r * 0.7 * k, '#3a2a20');
      p.ell(s.x, s.y + 1, s.r * 0.84 * k, s.r * 0.55 * k, '#120c0a');
    });
  VIS.hands = s => {
    const P = Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4;
      const r = s.r * 0.9 * Math.sqrt((i + 0.5) / 9);
      return [cos(a) * r, sin(a) * r * 0.85];
    });
    fnPart(s.active, (c, q) => {
      const u = Math.min(1, q.t * 5, (q.life - q.t) * 4);
      const p = G.pen(c);
      P.forEach(([x, y], i) => {
        const X = Math.round(s.x + x + sin(q.t * 6 + i) * 2);
        const h = Math.round((9 + (i % 3) * 2) * u);
        p(s.x + x - 3, s.y + y, 7, 2, '#3a2a20');
        p(X, s.y + y - h, 2, h, '#a8d4a4');
        p(X - 1, s.y + y - h - 2, 1, 3, '#a8d4a4');
        p(X + 1, s.y + y - h - 3, 1, 3, '#a8d4a4');
        p(X + 3, s.y + y - h - 2, 1, 3, '#7fae8a');
      });
    });
  };
  VIS.wake = s =>
    fnPart(s.active, (c, q) => {
      const f = G.player(+String(s.follow).slice(1));
      if (!f) return;
      const out = Math.min(1, q.t * 4, (q.life - q.t) * 3);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + q.t * 2.6;
        const R = s.r * (0.55 + 0.4 * sin(q.t * 3 + i * 2));
        G.draw(c, 'h_zomb', q.t * 6 + i, f.x + cos(a) * R, f.y + sin(a) * R * 0.85 - 3, {
          alpha: 0.5 * out || 0.01,
          flip: sin(a) > 0,
        });
        G.draw(c, 'h_b_wisp', q.t * 8 + i, f.x + cos(a) * R, f.y + sin(a) * R * 0.85 - 9, { alpha: 0.6 * out || 0.01 });
      }
    });
  VIS.tombfall = s =>
    fnPart(s.delay, (c, q) => {
      const h = (1 - q.t / q.life) ** 1.5 * 200;
      c.globalAlpha = 0.35;
      G.pen(c).ell(s.x, s.y, 20 * (1 - h / 230), 9 * (1 - h / 230), '#0b0910');
      c.globalAlpha = 1;
      G.draw(c, 'h_tomb', 0, s.x, s.y - h, null);
    });
  /** turn up a grave, if there is ground there to dig */
  const dig = (p, x, y) => {
    const q = G.blocked(x, y, 4, false) ? landing(p, x, y) : { x, y };
    const L = plots(p);
    if (L.some(m => G.dist(m.x, m.y, q.x, q.y) < 13)) return;
    if (L.length >= 6) G.delMinion(L.sort((a, b) => a.life - b.life)[0]);
    G.addMinion(p, 'h_grave', q.x, q.y, 18);
    G.castFx('h_dirt', q.x, q.y, { n: 10 });
  };
  const rise = (p, x, y, life = 12, o = {}) => {
    const L = dead(p).filter(m => !m.data.big);
    const cap = o.cap || hands(p);
    if (L.length >= cap) G.delMinion(L.sort((a, b) => a.life - b.life)[0]);
    G.addMinion(p, 'h_zomb', x, y, life + (R_(p, 'd_wake') ? 5 : 0) + (G.lvOf && G.lvOf(p, 'graveboots') > 1 ? 3 : 0), {
      s: G.R.i(0, 9),
      ...o.d,
    });
    G.castFx('h_dirt', x, y, {});
  };
  M.h_grave = {
    r: 6,
    update(m, p) {
      if (!p || p.dead) m.life = 0;
    },
    draw(c, m) {
      const k = Math.min(1, m.t * 5);
      const low = m.life < 3 && (m.t * 6) & 1;
      G.draw(c, 'h_grave', 0, m.x, m.y + (1 - k) * 8, { sy: k || 0.01, alpha: low ? 0.5 : 1 });
      if (G.frame % 24 === (m.x | 0) % 24) {
        G.part({ x: m.x + (Math.random() - 0.5) * 8, y: m.y - 6, vy: -16, life: 0.8, col: '#4acfa4' });
      }
    },
  };
  M.h_zomb = {
    r: 6,
    update(m, p, dt) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      if (m.t < 0.45) return;
      const big = m.data.big;
      let e = m.tgt && G.enemy(m.tgt);
      if (!e || e.dead || e.flags & 32 || G.frame % 50 === m.data.s * 5) {
        e = G.nearEnemy(m.x, m.y, 190);
        m.tgt = e ? e.id : 0;
      }
      const t = e || { x: p.x + cos(m.data.s * 0.7) * 26, y: p.y + sin(m.data.s * 0.7) * 20, r: 0 };
      const d = G.dist(m.x, m.y, t.x, t.y);
      const a = G.ang(m.x, m.y, t.x, t.y);
      const near = e ? e.r + (big ? 16 : 9) : 6;
      m.aim = a;
      if (d > 260) {
        const q = landing(p, p.x + 10, p.y + 8);
        m.x = q.x;
        m.y = q.y;
      }
      m.moving = d > near;
      if (m.moving) {
        const o = a + sin(m.t * 2 + m.data.s) * 0.3;
        G.move(m, cos(o) * (big ? 60 : 76) * dt, sin(o) * (big ? 60 : 76) * dt, 3, true);
      }
      m.cd = (m.cd == null ? 0.2 : m.cd) - dt;
      if (e && !m.moving && m.cd <= 0) {
        const w = (R_(p, 'd_work') ? 1.7 : 1) * (G.lvOf && G.lvOf(p, 'graveboots') > 1 ? 1.2 : 1);
        m.hitT = G.time;
        if (big) {
          m.cd = 1;
          G.nova(p, m.x, m.y, 40, 27 * w, {
            color: '#8dffcf',
            kb: 130,
            sfx: 'stomp',
            status: { stun: 0.25 },
            ult: false,
          });
        } else {
          m.cd = 0.8;
          G.damageEnemy(e, 7.5 * w, { p, noHook: true, kb: 20, ang: a, ult: m.data.u ? false : undefined });
          G.castFx('spark', e.x, e.y, { color: '#8dffcf' });
        }
      }
      if (G.time > (m.eatN || 0) && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, m.x, m.y - 4) < 8)) {
        m.eatN = G.time + (big ? 0.1 : 1.4);
        G.clearBullets(m.x, m.y - 4, big ? 20 : 9);
      } // they shamble into the way
    },
    draw(c, m) {
      const k = Math.min(1, m.t / 0.45);
      const z = m.data.big ? 2.1 : 1;
      const bite = G.time - (m.hitT || -9) < 0.15 ? 3 : 0;
      if (!m.mine) {
        m.moving = G.dist(m.x, m.y, m.lx || 0, m.ly || 0) > 0.2;
        m.lx = m.x;
        m.ly = m.y;
      }
      if (k < 1) {
        c.save();
        c.beginPath();
        c.rect(m.x - 30, m.y - 60, 60, 61);
        c.clip();
        G.draw(c, 'h_zomb', 0, m.x, m.y + (1 - k) * 17 * z, { sx: z, sy: z });
        c.restore();
        return;
      }
      shade(c, m, 10 * z);
      G.draw(c, 'h_zomb', m.moving ? m.t * 7 : 0, m.x + cos(m.aim || 0) * bite, m.y, {
        sx: z,
        sy: z,
        flip: cos(m.aim || 0) < 0,
        alpha: m.life < 1.2 && (m.t * 9) & 1 ? 0.5 : 1,
      });
    },
    end(m, p) {
      G.castFx('h_dirt', m.x, m.y, {});
      if (p && !p.dead && R_(p, 'd_spite')) G.nova(p, m.x, m.y, 30, 18, { color: '#8dffcf', kb: 50 });
    },
  };
  M.h_tomb = {
    r: 14,
    update(m, p, dt) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      m.cd = (m.cd == null ? 0.3 : m.cd) - dt;
      if (m.cd <= 0) {
        m.cd = 1.1;
        const a = G.R.range(0, TAU);
        const q = landing(m, m.x + cos(a) * 26, m.y + 6 + sin(a) * 14);
        rise(p, q.x, q.y, 8, { cap: 10, d: { u: 1 } });
      }
    },
    draw(c, m) {
      const j = m.t < 0.2 ? (G.frame & 1) * 2 - 1 : 0;
      G.glow(c, m.x, m.y - 14, 46, '#8dffcf', 0.3 + 0.1 * sin(m.t * 4));
      G.draw(c, 'h_tomb', 0, m.x + j, m.y, { alpha: m.life < 1 && (m.t * 10) & 1 ? 0.5 : 1 });
      if (G.frame % 8 === 0) {
        G.part({ x: m.x + (Math.random() - 0.5) * 40, y: m.y, vy: -26, life: 1, col: '#4acfa4' });
      }
    },
    end(m) {
      G.castFx('h_dirt', m.x, m.y, { n: 24 });
      G.castSfx('crumble', m.x, m.y);
    },
  };
  W.gravedigger = (c, p, x, y, a, s, age, o) => {
    if (s === 'under') return;
    const v = ((p.meta && p.meta.load) || {}).fire;
    const A = (p.data && p.data.sw) || 0;
    if (v === 'lantern') {
      wpn(c, 'candle', G.time * 5, x + cos(a) * (8 + Math.max(0, 1 - age / 0.15) * 4), y + 2 + sin(a) * 6, 0, {
        flash: o.flash,
      });
      return;
    }
    const dur = v === 'mattock' ? 0.26 : 0.18;
    const k = Math.min(1, age / dur);
    const e = 1 - (1 - k) * (1 - k);
    const sw = age < dur + 0.12 ? 1.25 * (A & 1 ? 1 : -1) * (e * 2 - 1) : (p.face || 1) * -0.6;
    const r = a + sw;
    wpn(c, v === 'mattock' ? 'pick' : 'spade', 0, x + cos(r) * 6, y + 1 + sin(r) * 5, r, { flash: o.flash });
  };
  /** every few seconds of honest work turns up a grave by itself */
  const toil = (p, t, x, y) => {
    const D = p.data;
    if (!G.enemiesIn(x, y, 60).length) return;
    D.dig = (D.dig || 0) + t;
    if (D.dig >= 4.2) {
      D.dig = 0;
      const e = G.nearEnemy(x, y, 90);
      if (e) dig(p, e.x + (p.x > e.x ? 1 : -1) * (e.r + 6), e.y + 4);
    }
  };
  const swing = (p, o) => {
    const D = p.data;
    const big = o.big;
    const q = at(p, o);
    const m = o.mul * more(p);
    if (big) {
      const x = q.x + cos(p.aim) * 26;
      const y = q.y + sin(p.aim) * 26;
      ps(p, {
        shape: 'circle',
        x,
        y,
        r: 25 * reach(p),
        dmg: 25 * m,
        kb: 110,
        status: { stun: 0.25 },
        style: 'blast',
        color: '#8a6a4a',
        sfx: 'slam',
      });
      G.castFx('h_dirt', x, y, { n: 8 });
      mark(p.id, 1);
    } else {
      ps(p, {
        shape: 'cone',
        ...q,
        ang: p.aim,
        len: 40 * reach(p),
        arc: 2,
        dmg: 14 * m,
        kb: 55,
        vis: 'spadeslash',
        dir: D.sw & 1 ? 1 : -1,
        sfx: 'slash',
      });
    }
  };
  def('gravedigger', {
    name: 'Gravedigger',
    title: 'Six Feet and No Further',
    botRange: 26,
    stats: { maxHp: 12, speed: 72, ultGain: 0.5, armor: 0.15 },
    blurb:
      'Has buried half the county and is on good terms with most of them. Came down to ask, politely, who keeps sending people back up.',
    primary: {
      name: 'Spade',
      desc: 'Two broad swings and then a flat-of-the-blade slam that stuns. Close work.',
      pace: 0.46,
    },
    passive: {
      name: 'Fresh Ground',
      desc: 'Foes that die near you leave a grave, up to six at once. Digging away at one foe turns up a grave every few seconds as well.',
    },
    dashDur: 0.26,
    dashMul: 0.9,
    dashDesc: 'Mole: duck under the ground and come up in a spray of dirt.',
    volley(p, o) {
      swing(p, o);
    },
    fire(p) {
      const D = p.data;
      const t = 0.46 / rate(p);
      D.sw = (D.sw || 0) + 1;
      const big = D.sw % 3 === 0;
      p.cd.fire = t * (big ? 1.25 : 1);
      swing(p, { mul: 1, big });
      mark(p.id, big ? 1 : 0);
      toil(p, t, p.x + cos(p.aim) * 24, p.y + sin(p.aim) * 24);
      fired(p, { big });
    },
    a1: {
      name: 'Up You Get',
      desc: 'Everyone buried in the area climbs out and fights for you for 12s, five at most. With no grave there, you turn one up yourself.',
      cd: 6,
      aim: { shape: 'circle', r: 62, range: 120 },
      use(p) {
        const t = G.aimPoint(p, 120, 40);
        const L = plots(p).filter(m => G.dist(m.x, m.y, t.x, t.y) < 66);
        if (!L.length) {
          const q = landing(p, t.x, t.y);
          L.push({ x: q.x, y: q.y });
        }
        for (const m of L) {
          if (m.id) G.delMinion(m);
          G.nova(p, m.x, m.y, 28, 16, { color: '#8dffcf', kb: 40 });
          rise(p, m.x, m.y);
          if (R_(p, 'd_rob') && G.R.chance(0.25)) {
            G.toHost('r_gold', 2, p.id);
            G.float(m.x, m.y - 16, '+2', '#ffd84a');
          }
        }
        if (R_(p, 'd_over')) p.cd.a2 -= 0.8 * L.length;
        G.castSfx('summon', t.x, t.y);
      },
    },
    a2: {
      name: 'Six Feet Under',
      desc: 'The ground gives way. Foes in the pit are hurt and held for a moment, and a grave is left behind.',
      cd: 7.5,
      aim: p => ({ shape: 'circle', r: 36 * reach(p), range: 110, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 110, 40);
        const r = 36 * reach(p);
        const x = t.x;
        const y = t.y;
        ps(p, { shape: 'circle', x, y, r, delay: 0.2, dmg: 32, status: { stun: 1.3 }, vis: 'pit', sfx: 'crumble' });
        G.later(p, 0.3, () => dig(p, x, y));
      },
    },
    ult: {
      name: 'Family Plot',
      desc: 'A gravestone the size of a house comes down on your foes. While it stands, 10s, the dead keep climbing out from under it.',
      aim: { shape: 'circle', r: 54, range: 140, snap: true },
      use(p) {
        const t = G.aimPoint(p, 140, 60);
        const q = landing(p, t.x, t.y);
        ps(p, {
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 54,
          delay: 0.55,
          dmg: 95,
          kb: 220,
          status: { stun: 1.2 },
          vis: 'tombfall',
          isUlt: 1,
        });
        G.castSfx('fall', q.x, q.y);
        G.later(p, 0.55, () => {
          G.addMinion(p, 'h_tomb', q.x, q.y, 10);
          G.clearBullets(q.x, q.y, 70);
          G.castFx('h_dirt', q.x, q.y, { n: 26 });
          G.castSfx('slam', q.x, q.y);
          G.shake(9);
        });
        ultLock(p, 8);
      },
    },
    onKill(p, k) {
      if (!k.boss && G.dist(p.x, p.y, k.x, k.y) < 240) dig(p, k.x, k.y);
    },
    onDash(p) {
      G.castFx('h_dirt', p.x, p.y, {});
    },
    onDashEnd(p) {
      G.castFx('h_dirt', p.x, p.y, { n: 16 });
      for (const e of G.enemiesIn(p.x, p.y, 28)) {
        G.damageEnemy(e, 12, { p, noHook: true, kb: 130, ang: G.ang(p.x, p.y, e.x, e.y) });
      }
    },
  });
  {
    const d = C.gravedigger.draw;
    C.gravedigger.draw = (c, p, x, y, o = {}) => {
      if (!o.ghost && (!o.dash || o.alpha)) return d(c, p, x, y, o);
      // the trail behind a dash is dirt as well
      const n = G.pen(c);
      const j = sin(G.time * 40) * 1.5;
      n.ell(x, y, 9, 5, '#3a2a20');
      n.ell(x + j, y - 2, 7, 4, '#6a4c34');
      n.ell(x - 1, y - 3, 4, 2, '#8a6a4a');
      if (!o.ghost && G.frame % 2 === 0) {
        G.part({ x: x + (Math.random() - 0.5) * 8, y: y + 2, vy: -30, life: 0.3, size: 2, col: '#6a4c34' });
      }
    };
  }
  icon('gravedigger', 'primary', px => {
    px.line(2, 12, 8, 6, '#a87444', 2);
    px(7, 2, 5, 5, '#a4adba');
    px(8, 1, 5, 4, '#dfe6f0');
    px(7, 6, 3, 2, '#5e6778');
  });
  icon('gravedigger', 'a1', px => {
    px.ell(7, 11, 5.4, 2, '#6a4c34');
    px(6, 4, 2, 7, '#a8d4a4');
    px(4, 2, 1, 4, '#a8d4a4');
    px(6, 1, 1, 4, '#a8d4a4');
    px(8, 1, 1, 4, '#a8d4a4');
    px(10, 3, 1, 3, '#7fae8a');
    px(4, 5, 6, 2, '#a8d4a4');
  });
  icon('gravedigger', 'a2', px => {
    px.ell(7, 8, 6, 4, '#6a4c34');
    px.ell(7, 8, 4.6, 2.8, '#120c0a');
    px(6, 1, 2, 4, '#8dffcf');
    px(5, 4, 4, 1, '#8dffcf');
    px(6, 5, 2, 1, '#8dffcf');
  });
  icon('gravedigger', 'ult', px => {
    px(3, 3, 8, 9, '#8a93a4');
    px(4, 2, 6, 1, '#8a93a4');
    px(3, 3, 1, 9, '#c2cad6');
    px(6, 4, 2, 6, '#3c4454');
    px(5, 5, 4, 2, '#3c4454');
    px(1, 12, 12, 1, '#6a4c34');
  });
  VI(
    'gravedigger',
    'fire',
    'mattock',
    {
      name: 'Mattock',
      desc: 'One great overhead blow at a time. It splits the floor in a line and hits everyone standing on it.',
      pace: 0.82,
      volley(p, o) {
        const q = at(p, o);
        ps(p, {
          shape: 'line',
          ...q,
          ang: p.aim,
          len: 74 * reach(p),
          w: 24,
          dmg: 36 * o.mul * more(p),
          kb: 120,
          status: { slow: 0.8 },
          vis: 'crack',
          sfx: 'slam',
        });
      },
      fire(p) {
        const t = 0.82 / rate(p);
        p.data.sw = (p.data.sw || 0) + 1;
        p.cd.fire = t;
        this.volley(p, { mul: 1 });
        mark(p.id, 1);
        G.shake(1);
        toil(p, t, p.x + cos(p.aim) * 36, p.y + sin(p.aim) * 36);
        fired(p);
      },
    },
    px => {
      px.line(3, 12, 8, 4, '#a87444', 2);
      px.line(3, 3, 12, 5, '#a4adba', 2);
      px(2, 3, 2, 2, '#dfe6f0');
      px(12, 5, 1, 2, '#5e6778');
    },
  );
  VI(
    'gravedigger',
    'fire',
    'lantern',
    {
      name: 'Corpse Candle',
      desc: 'Swap the spade for a lantern that lets out seeking wisps. Safer, further off, and gentler.',
      pace: 0.4,
      volley(p, o) {
        volley(
          p,
          { k: 'h_wisp', s: 190, life: 0.85, dmg: 12, home: 5, kb: 20, sfx: 'shoot' },
          { ...o, m: 12, spread: 0.5 },
        );
      },
      fire(p) {
        const t = 0.4 / rate(p);
        p.cd.fire = t;
        this.volley(p, { mul: 1 });
        const e = G.aimPoint(p, 150, 60);
        toil(p, t, e.x, e.y);
        fired(p);
      },
    },
    px => {
      px(4, 3, 6, 8, '#2a211b');
      px(5, 4, 4, 6, '#1f7a62');
      px(6, 5, 2, 4, '#8dffcf');
      px(5, 1, 4, 1, '#a4adba');
      px(4, 2, 1, 1, '#a4adba');
      px(9, 2, 1, 1, '#a4adba');
    },
  );
  VI(
    'gravedigger',
    'a1',
    'bones',
    {
      name: 'Bone Yard',
      desc: 'Let nobody up: every grave in the area goes off like a bomb and throws bones. With no grave there, a small one does.',
      cd: 5.5,
      aim: { shape: 'circle', r: 62, range: 130 },
      use(p) {
        const t = G.aimPoint(p, 130, 40);
        const L = plots(p).filter(m => G.dist(m.x, m.y, t.x, t.y) < 66);
        const one = !L.length;
        if (one) L.push({ x: t.x, y: t.y });
        L.forEach((m, i) => {
          if (m.id) G.delMinion(m);
          G.later(p, i * 0.08, () => {
            G.nova(p, m.x, m.y, one ? 30 : 42, one ? 26 : 38, { color: '#d6d6c8', kb: 130, sfx: 'explode' });
            G.castFx('h_dirt', m.x, m.y, {});
            G.clearBullets(m.x, m.y, 30);
            if (!one) {
              for (let j = 0; j < 5; j++) {
                const q = G.fire({
                  p,
                  k: 'h_nail',
                  x: m.x,
                  y: m.y - 4,
                  a: (j / 5) * TAU + i,
                  s: 230,
                  life: 0.45,
                  dmg: 9,
                  pierce: 1,
                });
                if (q) q.noProc = true;
              }
            }
          });
        });
      },
    },
    px => {
      px.line(3, 3, 11, 11, '#d6d6c8', 2);
      px.line(11, 3, 3, 11, '#96988c', 2);
      for (const [x, y] of [
        [2, 2],
        [10, 2],
        [2, 10],
        [10, 10],
      ])
        px(x, y, 3, 3, '#d6d6c8');
    },
  );
  VI(
    'gravedigger',
    'a1',
    'grasp',
    {
      name: 'Grasping Hands',
      desc: 'Hands come up wherever you aim and out of every grave you have, dragging at ankles for 4s.',
      cd: 8,
      aim: p => ({ shape: 'circle', r: 40 * reach(p), range: 130, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 130, 50);
        for (const q of [t, ...plots(p)]) {
          ps(p, {
            shape: 'circle',
            x: q.x,
            y: q.y,
            r: 40 * reach(p),
            active: 4,
            tick: 0.4,
            dmg: 6,
            status: { slow: 1 },
            vis: 'hands',
            sfx: 'crumble',
          });
        }
      },
    },
    px => {
      px.ell(7, 12, 6, 1.6, '#6a4c34');
      for (const [x, h] of [
        [2, 6],
        [6, 9],
        [10, 5],
      ]) {
        px(x, 11 - h, 2, h, '#a8d4a4');
        px(x - 1, 10 - h, 1, 2, '#a8d4a4');
        px(x + 2, 10 - h, 1, 2, '#7fae8a');
      }
    },
  );
  M.h_coffin = {
    r: 12,
    update(m, p, dt) {
      if (!p) return;
      const a = m.data.a;
      const v = 270 * Math.max(0.3, 1 - m.t);
      m.aim = a;
      if (G.move(m, cos(a) * v * dt, sin(a) * v * dt, 6, true)) m.life = Math.min(m.life, 0.05);
      eat(m, 17);
      m.hits = m.hits || new Set();
      for (const e of G.enemiesIn(m.x, m.y, 16)) {
        if (!m.hits.has(e.id)) {
          m.hits.add(e.id);
          G.damageEnemy(e, 34, { p, kb: 240, ang: a, status: { stun: 0.7 } });
        }
      }
      if (G.frame % 3 === 0) G.castFx('h_dirt', m.x - cos(a) * 12, m.y - sin(a) * 12, { n: 2 });
    },
    draw(c, m) {
      shade(c, m, 24);
      G.draw(c, 'h_coffin', 0, m.x, m.y - 3, { rot: m.aim || 0.001 });
    },
    end(m, p) {
      G.castFx('h_dirt', m.x, m.y, {});
      if (p) dig(p, m.x, m.y);
    },
  };
  VI(
    'gravedigger',
    'a2',
    'coffin',
    {
      name: 'Special Delivery',
      desc: 'Shove a coffin across the floor. It bowls foes over, soaks up bullets, and becomes a grave where it stops.',
      cd: 6.5,
      aim: { shape: 'line', len: 150, w: 30, range: 0 },
      use(p) {
        G.addMinion(p, 'h_coffin', p.x + cos(p.aim) * 10, p.y + sin(p.aim) * 10, 0.8, { a: G.r2(p.aim) });
        G.castSfx('push', p.x, p.y);
      },
    },
    px => {
      px(3, 1, 7, 12, '#4a2f20');
      px(2, 3, 9, 4, '#4a2f20');
      px(4, 2, 5, 10, '#8a5c36');
      px(3, 4, 7, 2, '#8a5c36');
      px(6, 4, 1, 5, '#ffd860');
      px(5, 5, 3, 1, '#ffd860');
    },
  );
  VI(
    'gravedigger',
    'a2',
    'play',
    {
      name: 'Play Dead',
      desc: 'Lie down in the dirt. Nothing can touch you for 1.2s and foes lose interest, then you sit up rather suddenly. Heals 1 if a grave is near.',
      cd: 11,
      aim: self(56),
      use(p) {
        p.iframes = Math.max(p.iframes, 1.3);
        G.buffPlayer(p, 'veil', 1.2);
        p.casting = 1.2;
        G.castFx('h_dirt', p.x, p.y, { n: 18 });
        G.later(p, 1.2, () => {
          G.nova(p, p.x, p.y, 56 * reach(p), 46, { color: '#8dffcf', kb: 180, status: { stun: 1 }, sfx: 'slam' });
          G.castFx('h_dirt', p.x, p.y, { n: 18 });
          const m = plots(p).find(q => G.dist(q.x, q.y, p.x, p.y) < 70);
          if (m) {
            G.delMinion(m);
            G.healPlayer(p, 1);
          }
          G.shake(4);
        });
      },
    },
    px => {
      px.ell(7, 10, 6, 3, '#6a4c34');
      px(2, 7, 8, 2, '#7c6a50');
      px(10, 6, 3, 3, '#dcae86');
      px(11, 3, 1, 2, '#8dffcf');
      px(9, 2, 1, 1, '#8dffcf');
    },
  );
  VI(
    'gravedigger',
    'ult',
    'wake',
    {
      name: 'The Wake',
      desc: 'For 6s every mourner in the parish walks in a ring around you. They wear foes down and soak up bullets.',
      aim: self(84),
      use(p) {
        const r = 84 * reach(p);
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          active: 6,
          tick: 0.4,
          dmg: 17,
          kb: 20,
          status: { slow: 0.6 },
          follow: 'p' + p.id,
          vis: 'wake',
          isUlt: 1,
        });
        for (let i = 0; i < 20; i++) {
          G.later(p, i * 0.3, () => {
            if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < r)) {
              G.clearBullets(p.x, p.y, r);
            }
          });
        }
        G.castSfx('bell', p.x, p.y);
        ultLock(p, 6);
      },
    },
    px => {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        px(6 + cos(a) * 5, 6 + sin(a) * 5, 2, 2, '#8dffcf');
      }
      px(6, 4, 2, 6, '#d6bc8c');
      px(5, 5, 4, 1, '#d6bc8c');
    },
  );
  VI(
    'gravedigger',
    'ult',
    'tom',
    {
      name: 'Old Tom',
      desc: 'Dig up the biggest one. Old Tom fights for 14s, hits everything around him, and stands in front of bullets.',
      aim: { shape: 'circle', r: 40, range: 90 },
      use(p) {
        const t = G.aimPoint(p, 90, 40);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_zomb', q.x, q.y, 14, { big: 1, s: 3 });
        G.nova(p, q.x, q.y, 50, 60, { color: '#8dffcf', kb: 180, sfx: 'slam', ult: false });
        G.castFx('h_dirt', q.x, q.y, { n: 26 });
        G.castSfx('bossRoar', q.x, q.y);
        G.shake(6);
        ultLock(p, 9);
      },
    },
    px => {
      px(3, 1, 8, 7, '#a8d4a4');
      px(3, 1, 7, 2, '#5a4a3a');
      px(5, 4, 1, 2, '#1a2a22');
      px(8, 4, 2, 1, '#d8405a');
      px(5, 7, 5, 1, '#3a5a48');
      px(2, 8, 10, 5, '#7c6a50');
    },
  );
  G.newcomers = { sum, total, dig, rise, plots, onHook, FACE };
  port('gravedigger', ['#1c1814', '#383024', '#5a4c38'], (px, P) => {
    px.ell(16, 35, 15, 10, P.C);
    px.ell(13, 35, 12, 9, P.c);
    px(9, 26, 14, 3, P.s);
    px(26, 2, 2, 30, '#6e4528');
    px(26, 2, 1, 30, '#a87444');
    px(23, 0, 8, 8, '#5e6778');
    px(23, 0, 7, 7, '#a4adba');
    px(24, 0, 5, 1, '#dfe6f0');
    px.ell(16, 15, 9, 8, P.F);
    px.ell(15, 15, 8.6, 8, P.f);
    px(10, 14, 3, 2, '#fff');
    px(18, 14, 3, 2, '#fff');
    px(11, 14, 2, 2, '#3a5a48');
    px(18, 14, 2, 2, '#3a5a48');
    px(9, 12, 5, 2, P.B);
    px(17, 12, 5, 2, P.B);
    px(14, 15, 4, 4, P.F);
    px(14, 15, 3, 3, '#f0c49c');
    px.ell(16, 23, 9, 7, P.B);
    px.ell(15, 22, 8.6, 6.6, P.b);
    px(9, 18, 13, 3, P.b);
    px(13, 21, 5, 1, '#7a4a3a');
    px(11, 24, 2, 4, P.B);
    px(17, 25, 2, 3, P.B);
    px.ell(16, 8, 13, 3, P.H);
    px.ell(15, 7, 12.4, 2.4, P.h);
    px(8, 1, 15, 7, P.H);
    px(8, 1, 13, 6, P.h);
    px(9, 1, 3, 5, '#8c8a62');
    px(8, 6, 15, 1, P.k);
  });
}
