// The Tinker — kit, icons, ability variants, portrait.
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const kit = G.kits.heroes;
  const {
    mark,
    rate,
    reach,
    fired,
    volley,
    R_,
    has,
    mine,
    landing,
    leap,
    dest,
    ps,
    ultLock,
    M,
    C,
    def,
    heatUp,
    icon,
    VI,
    at,
    shade,
    port,
  } = kit;

  def('tinker', {
    name: 'Tinker',
    title: 'Warranty Void',
    botRange: 80,
    stats: { maxHp: 10, ultGain: 0.5, speed: 76 },
    blurb:
      'Every invention works perfectly, once, in a direction. Has come to see the Ember for "a quick look at the wiring".',
    primary: {
      name: 'Nailgun',
      desc: 'Rapid nails that build heat. Red-hot nails hit harder and burn; overheating vents a scalding blast.',
    },
    passive: { name: 'Spare Parts', desc: 'Every kill shaves half a second off your gadget cooldowns.' },
    dashDur: 0.26,
    dashMul: 0.95,
    dashDesc: 'Rocket boots: a long skid that vents heat and scalds what you leave behind.',
    volley(p, o) {
      const D = p.data;
      const hot = (D.heat || 0) > 0.62;
      const hm = R_(p, 't_catch') ? 1.65 : 1;
      const w = (G.R.f() - 0.5) * 0.1;
      if (p.buffs.mech) {
        const s = (D.side = -(D.side || 1));
        volley(
          p,
          { k: 'h_nailhot', s: 330, life: 0.65, dmg: 5, kb: 20, sfx: 'shoot' },
          {
            ...o,
            off: w * 0.6,
            m: 20,
            x: (o.x == null ? p.x : o.x) - sin(p.aim) * 9 * s,
            y: (o.y == null ? p.y - 8 : o.y) + cos(p.aim) * 4 * s,
            spread: 0.1,
          },
        );
        return;
      }
      volley(
        p,
        {
          k: hot ? 'h_nailhot' : 'h_nail',
          s: 300,
          life: 0.62,
          dmg: hot ? 5.8 * hm : 4.4,
          kb: 16,
          status: hot && G.R.chance(0.3) ? { burn: 1.5 } : null,
          sfx: 'shoot',
        },
        { ...o, off: w, m: 15, spread: 0.1 },
      );
    },
    fire(p) {
      const r = rate(p);
      const m = p.buffs.mech;
      const D = p.data;
      p.cd.fire = 0.1 / r;
      this.volley(p, { mul: 1 });
      D.cool = 0.25;
      if (m) {
        if (G.time > (D.rk || 0)) {
          D.rk = G.time + 0.8;
          G.fire(
            {
              p,
              k: 'h_rocket',
              x: p.x,
              y: p.y - 22,
              a: p.aim + G.R.range(-0.5, 0.5),
              s: 170,
              acc: 160,
              max: 320,
              life: 1.2,
              dmg: 6,
              home: 5,
              sfx: 'arrow',
            },
            { end: b => G.nova(p, b.x, b.y, 24, 11, { color: '#ff9a3c', sfx: 'explode', kb: 60 }) },
          );
        }
      } else {
        heatUp(p, 0.034);
      }
      fired(p);
    },
    a1: {
      name: 'Nail Sentry',
      desc: 'Deploy a turret for 13s (two at a time). It has opinions and expresses them in nails.',
      cd: 7.5,
      aim: { shape: 'circle', r: 8, range: 60 },
      use(p) {
        const max = p.relics.includes('unioncard') ? 3 : 2;
        const L = G.minions.filter(m => m.type === 'h_turret' && m.pid === p.id);
        if (L.length >= max) G.delMinion(L.sort((a, b) => a.life - b.life)[0]);
        const q = p.aimPt || { x: p.x + cos(p.aim) * 16, y: p.y + sin(p.aim) * 16 };
        const { x, y } = landing(p, q.x, q.y);
        G.addMinion(p, 'h_turret', x, y, 13, { shock: p.relics.includes('unioncard') ? 1 : 0 });
        G.castSfx('gear', x, y);
      },
    },
    a2: {
      name: 'Tesla Mine',
      desc: 'Lob a mine. Whatever wanders close is shocked, stunned and mildly embarrassed.',
      cd: 6,
      aim: { shape: 'circle', r: 20, range: 100 },
      use(p) {
        const L = G.minions.filter(m => m.type === 'h_mine' && m.pid === p.id);
        if (L.length >= (R_(p, 't_two') ? 5 : 3)) G.delMinion(L[0]);
        const t = G.aimPoint(p, 100, 48);
        G.addMinion(p, 'h_mine', t.x, t.y, 20);
        if (R_(p, 't_two')) {
          const q = landing(p, t.x + G.R.pick([-26, 26]), t.y + G.R.range(-14, 14));
          G.addMinion(p, 'h_mine', q.x, q.y, 20, { twin: 1 });
        }
        G.castSfx('click', p.x, p.y);
      },
    },
    ult: {
      name: 'Overdrive',
      desc: 'Climb into the big suit for 7s: twin nailguns, homing rockets, plating, no heat. Sentries fire twice as fast.',
      use(p) {
        G.buffPlayer(p, 'mech', 7);
        G.shieldPlayer(p, 3);
        p.data.heat = 0;
        p.data.over = 0;
        ultLock(p, 7);
        G.castFx('h_steam', p.x, p.y - 6);
        G.castSfx('gear', p.x, p.y);
        G.nova(p, p.x, p.y, 44, 20, { kb: 220, color: '#f2c044', ult: false });
        G.shake(5);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (D.over > 0) {
        D.over -= dt;
        D.heat = Math.max(0, D.over / 0.95);
        if (G.frame % 5 === 0) {
          G.part({ x: p.x + G.R.range(-6, 6), y: p.y - 12, vy: -34, life: 0.5, size: 2, col: '#b8c4d0' });
        }
      } else {
        D.cool = (D.cool || 0) - dt;
        if (D.cool <= 0 && D.heat > 0) D.heat = Math.max(0, D.heat - dt * 0.55);
      }
      if (p.dashT > 0 && G.frame % 2 === 0) {
        G.part({
          x: p.x + G.R.range(-3, 3),
          y: p.y,
          vy: 10,
          life: 0.3,
          size: 3,
          col: G.R.pick(['#ff9a3c', '#ffe08a', '#8a93a4']),
        });
      }
    },
    onDash(p) {
      const D = p.data;
      D.heat = Math.max(0, (D.heat || 0) - 0.4);
      G.castFx('h_steam', p.x, p.y);
      G.castSfx('steam', p.x, p.y);
      for (const e of G.enemiesIn(p.x, p.y, 26)) {
        G.damageEnemy(e, 10, { p, noHook: true, kb: 120, ang: G.ang(p.x, p.y, e.x, e.y), status: { burn: 1 } });
      }
    },
    onKill(p) {
      const k = R_(p, 't_scrap') ? 0.8 : 0.5;
      p.cd.a1 -= k;
      p.cd.a2 -= k;
    },
  });
  icon('tinker', 'primary', px => {
    px(2, 4, 7, 4, '#f2c044');
    px(2, 7, 7, 1, '#ad7822');
    px(3, 8, 2, 4, '#7a5136');
    px(9, 5, 2, 2, '#a4adba');
    px(12, 5, 1, 1, '#ffe9a0');
    px(3, 4, 4, 1, '#ffe9a0');
  });
  icon('tinker', 'a1', px => {
    px(4, 4, 5, 4, '#f2c044');
    px(9, 5, 3, 2, '#a4adba');
    px(3, 8, 7, 1, '#a4adba');
    px(3, 9, 2, 3, '#5e6778');
    px(8, 9, 2, 3, '#5e6778');
    px(6, 2, 1, 2, '#7dff9a');
  });
  icon('tinker', 'a2', px => {
    px.ell(7, 10, 5, 2, '#a4adba');
    px.line(8, 1, 5, 5, '#74e6f0', 2);
    px.line(5, 5, 9, 5, '#fff');
    px.line(9, 5, 6, 9, '#74e6f0', 2);
  });
  icon('tinker', 'ult', px => {
    px(3, 3, 8, 6, '#f2c044');
    px(4, 4, 6, 3, '#2c7f9e');
    px(5, 4, 2, 1, '#74e6f0');
    px(1, 5, 2, 4, '#a4adba');
    px(11, 5, 2, 4, '#a4adba');
    px(4, 9, 2, 3, '#5e6778');
    px(8, 9, 2, 3, '#5e6778');
    px(3, 8, 8, 1, '#ad7822');
  });

  // ───────── Tinker ─────────
  M.h_walker = {
    r: 9,
    update(m, p, dt) {
      if (!p) return;
      const e = G.nearEnemy(m.x, m.y, 170);
      const far = G.dist(m.x, m.y, p.x, p.y) > 190;
      let a = null;
      if (far || !e) {
        if (G.dist(m.x, m.y, p.x, p.y) > 34) a = G.ang(m.x, m.y, p.x, p.y);
      } else {
        const d = G.dist(m.x, m.y, e.x, e.y);
        a = d > 80 ? G.ang(m.x, m.y, e.x, e.y) : d < 46 ? G.ang(e.x, e.y, m.x, m.y) : null;
      }
      if (a != null) G.move(m, cos(a) * 58 * dt, sin(a) * 58 * dt, 6, false);
      m.cd = (m.cd == null ? 0.6 : m.cd) - dt;
      if (!e) return;
      m.aim = G.turn(m.aim, G.ang(m.x, m.y - 10, e.x, e.y), 7 * dt);
      if (m.cd > 0 || !G.los(m.x, m.y, e.x, e.y)) return;
      const od = p.buffs.mech ? 0.6 : 1;
      m.cd = (0.62 * od) / p.stats.rate;
      for (const s of [-1, 1]) {
        const q = G.fire({
          p,
          k: 'h_rivet',
          x: m.x + cos(m.aim) * 11 - sin(m.aim) * 5 * s,
          y: m.y - 10 + sin(m.aim) * 11 + cos(m.aim) * 5 * s,
          a: m.aim + s * 0.03,
          s: 270,
          life: 0.8,
          dmg: 6.5,
          kb: 40,
          status: m.data.shock && (m.n = (m.n || 0) + 1) % 5 === 0 ? { stun: 0.6 } : null,
          sfx: s < 0 ? 'click' : undefined,
        });
        if (q) q.noProc = true;
      }
    },
    draw(c, m) {
      shade(c, m, 18);
      if (m.life < 2 && (m.t * 8) & 1) c.globalAlpha = 0.5;
      const mv = Math.abs(m.x - (m.lx || m.x)) + Math.abs(m.y - (m.ly || m.y)) > 0.05;
      m.lx = m.x;
      m.ly = m.y;
      G.draw(c, 'h_walker', mv ? m.t * 7 : 1, m.x, m.y, { flip: cos(m.aim) < 0 });
      G.draw(c, 'h_w_barrel', 0, m.x, m.y - 9, { rot: m.aim || 0.001, sx: 1.3 });
      c.globalAlpha = 1;
    },
    end(m, p) {
      M.h_turret.end(m, p);
    },
  };
  M.h_drone = {
    update(m, p, dt) {
      if (!p) return;
      let b = p;
      let bv = 1e9;
      for (const q of G.alive()) {
        const v = q.hp + q.shield * 2;
        if (v < bv && G.dist(q.x, q.y, p.x, p.y) < 220) {
          bv = v;
          b = q;
        }
      }
      const k = 1 - Math.exp(-4 * dt);
      m.x += (b.x + cos(m.t * 1.6) * 17 - m.x) * k;
      m.y += (b.y + sin(m.t * 1.6) * 9 - m.y) * k;
      m.sh = (m.sh == null ? 0.4 : m.sh) - dt;
      if (m.sh <= 0 && b.shield < 2) {
        m.sh = 4.5;
        G.shieldPlayer(b, 1, 2);
        G.castFx('spark', b.x, b.y - 8, { color: '#9cf' });
        G.castSfx('shield', b.x, b.y);
      }
      m.z = (m.z || 0) - dt;
      const e = m.z <= 0 && G.nearEnemy(m.x, m.y, 85);
      if (e) {
        m.z = 0.9;
        G.castFx('h_bolt', m.x, m.y - 14, { x: Math.round(e.x), y: Math.round(e.y) });
        G.damageEnemy(e, 12, { p, noHook: true, status: { slow: 1 } });
        G.castSfx('zap', m.x, m.y);
      }
    },
    draw(c, m) {
      shade(c, m, 8);
      G.draw(c, 'h_drone', m.t * 20, m.x, m.y - 14 + sin(m.t * 5) * 2, {
        alpha: m.life < 1.5 && (m.t * 8) & 1 ? 0.4 : 1,
      });
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 14, { n: 4 });
    },
  };
  M.h_cratefall = {
    draw(c, m) {
      const k = Math.max(0, 1 - m.t / 0.55);
      shade(c, m, 18);
      G.draw(c, 'h_crate', 0, m.x, m.y - k * 170, { rot: k * 0.4 || 0.001 });
    },
  };
  const weld = (p, o) => {
    const q = at(p, o, 2);
    let e = null;
    let bd = 88 * reach(p);
    for (const n of G.enemiesIn(q.x, q.y, bd)) {
      const d = G.dist(q.x, q.y, n.x, n.y) - n.r;
      if (
        d < bd &&
        abs(G.angDiff(p.aim, G.ang(q.x, q.y, n.x, n.y))) < 0.55 + n.r / Math.max(12, d) &&
        G.los(q.x, q.y, n.x, n.y)
      ) {
        bd = d;
        e = n;
      }
    }
    const hot = (p.data.heat || 0) > 0.62;
    const x = q.x + cos(p.aim) * 14;
    const y = q.y + sin(p.aim) * 13;
    const col = hot ? '#ff9a4a' : '#5ab8e8';
    if (!e) {
      G.castFx('h_bolt', x, y, { x: Math.round(x + cos(p.aim) * 34), y: Math.round(y + sin(p.aim) * 34), color: col });
      return;
    }
    const seen = new Set();
    let X = x;
    let Y = y;
    let dmg = (hot ? 9 * (R_(p, 't_catch') ? 1.65 : 1) : 6.8) * o.mul;
    for (let i = 0; i < 3 + Math.round(p.stats.extraShots || 0) && e; i++) {
      G.castFx('h_bolt', X, Y, { x: Math.round(e.x), y: Math.round(e.y), color: col });
      G.damageEnemy(e, dmg, { p, ang: G.ang(X, Y, e.x, e.y), kb: 8, noHook: i > 0 });
      seen.add(e.id);
      X = e.x;
      Y = e.y;
      dmg *= 0.7;
      e = G.nearEnemy(X, Y, 62, seen);
    }
  };
  const T0 = C.tinker;
  const mechOr = (cd, heat, V) => ({
    pace: cd,
    volley(p, o) {
      if (p.buffs.mech) {
        T0.volley(p, o);
      } else {
        V(p, o);
      }
    },
    fire(p) {
      if (p.buffs.mech) return T0.fire(p);
      p.cd.fire = cd / rate(p);
      V(p, { mul: 1 });
      heatUp(p, heat);
      mark(p.id);
      fired(p);
    },
  });
  VI(
    'tinker',
    'fire',
    'rivet',
    {
      name: 'Rivet Rifle',
      desc: 'One fat rivet at a time, straight through two foes. Red-hot rivets set them alight. Heat builds as usual.',
      ...mechOr(0.46, 0.13, (p, o) => {
        const hot = (p.data.heat || 0) > 0.62;
        volley(
          p,
          {
            k: 'h_rivet',
            s: 380,
            life: 0.8,
            dmg: hot ? 22 * (R_(p, 't_catch') ? 1.65 : 1) : 17.5,
            pierce: 2,
            kb: 80,
            status: hot ? { burn: 2.5 } : null,
            sfx: 'crack',
          },
          { ...o, m: 15, spread: 0.12 },
        );
      }),
    },
    px => {
      px(1, 6, 7, 3, '#ad7822');
      px(1, 6, 7, 1, '#f2c044');
      px(8, 6, 3, 2, '#5e6778');
      px(2, 9, 2, 3, '#7a5136');
      px(11, 6, 2, 2, '#fff');
      px(5, 3, 3, 2, '#a4adba');
    },
  );
  VI(
    'tinker',
    'fire',
    'weld',
    {
      name: 'Arc Welder',
      desc: 'A crackling arc that finds its own way to the nearest foe in front of you, then to two more. Short reach.',
      ...mechOr(0.15, 0.05, (p, o) => {
        weld(p, o);
        if (o.mul >= 1) G.castSfx('zap', p.x, p.y);
      }),
    },
    px => {
      px(1, 7, 4, 3, '#f2c044');
      px.line(5, 8, 8, 4, '#74e6f0', 2);
      px.line(8, 4, 9, 9, '#74e6f0', 2);
      px.line(9, 9, 12, 5, '#74e6f0', 2);
      px.line(5, 8, 8, 4, '#fff');
      px.line(9, 9, 12, 5, '#fff');
    },
  );
  VI(
    'tinker',
    'a1',
    'walker',
    {
      name: 'Walking Sentry',
      desc: 'One big sentry with legs instead of two without. It follows the fight for 15s and has never been told to stop.',
      cd: 13,
      aim: { shape: 'circle', r: 10, range: 60 },
      use(p) {
        for (const m of mine(p, 'h_walker')) {
          if (!has(p, 'unioncard') || mine(p, 'h_walker').length > 1) {
            G.delMinion(m);
            break;
          }
        }
        const t = p.aimPt || { x: p.x + cos(p.aim) * 18, y: p.y + sin(p.aim) * 18 };
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_walker', q.x, q.y, 15, { shock: has(p, 'unioncard') ? 1 : 0 });
        G.castFx('h_steam', q.x, q.y - 6);
        G.castSfx('gear', q.x, q.y);
      },
    },
    px => {
      px(3, 2, 7, 6, '#f2c044');
      px(4, 4, 4, 2, '#2c7f9e');
      px(10, 4, 3, 2, '#a4adba');
      px(4, 8, 2, 4, '#a4adba');
      px(8, 8, 2, 4, '#5e6778');
      px(3, 12, 4, 1, '#a4adba');
      px(8, 12, 4, 1, '#5e6778');
    },
  );
  VI(
    'tinker',
    'a1',
    'trolley',
    {
      name: 'Tea Trolley',
      desc: 'A hovering drone for 16s. It gives whoever needs it most a shield every few seconds, and zaps the rude.',
      cd: 15,
      use(p) {
        for (const m of mine(p, 'h_drone')) G.delMinion(m);
        G.addMinion(p, 'h_drone', p.x, p.y, 16);
        G.castSfx('gear', p.x, p.y);
      },
    },
    px => {
      px(2, 2, 10, 1, '#a4adba');
      px(6, 3, 2, 2, '#5e6778');
      px(3, 5, 8, 5, '#f8f0de');
      px(6, 6, 2, 3, '#d0523e');
      px(5, 7, 4, 1, '#d0523e');
      px(4, 10, 1, 2, '#5e6778');
      px(9, 10, 1, 2, '#5e6778');
    },
  );
  VI(
    'tinker',
    'a2',
    'magnet',
    {
      name: 'Junk Magnet',
      desc: 'Drop a magnet. For 2.5s it drags foes and bullets in, then shorts out with a bang.',
      cd: 9,
      aim: { shape: 'circle', r: 62, range: 120 },
      use(p) {
        const t = G.aimPoint(p, 120, 60);
        const x = t.x;
        const y = t.y;
        ps(p, {
          shape: 'circle',
          x,
          y,
          r: 62,
          active: 2.5,
          tick: 0.2,
          dmg: 1.5,
          kb: -75,
          status: { slow: 0.5 },
          vis: 'magnet',
          sfx: 'gear',
        });
        for (let i = 0; i < 6; i++) G.later(p, 0.3 + i * 0.4, () => G.clearBullets(x, y, 40));
        G.later(p, 2.5, () => G.nova(p, x, y, 40, 34, { color: '#5ab8e8', sfx: 'zap', status: { stun: 0.8 } }));
      },
    },
    px => {
      px(3, 2, 3, 7, '#d0404a');
      px(8, 2, 3, 7, '#d0404a');
      px(3, 8, 8, 3, '#d0404a');
      px(3, 2, 3, 2, '#dfe6f0');
      px(8, 2, 3, 2, '#dfe6f0');
      px(6, 1, 2, 1, '#74e6f0');
      px(6, 5, 2, 1, '#74e6f0');
    },
  );
  VI(
    'tinker',
    'a2',
    'spring',
    {
      name: 'Springboard',
      desc: 'A charge under your own boots. Blasts what is near and throws you to safety.',
      cd: 7,
      aim: { shape: 'circle', r: 8, range: 130 },
      use(p) {
        G.nova(p, p.x, p.y, 40, 30, { color: '#ff9a3c', sfx: 'explode', kb: 200, status: { stun: 0.5 } });
        const t = dest(p, 130, -90);
        p.data.heat = 0;
        leap(p, t.x, t.y, 0.36, () => {
          G.castFx('h_thud', p.x, p.y);
          G.castSfx('stomp', p.x, p.y);
        });
      },
    },
    px => {
      for (let i = 0; i < 3; i++) px.line(2, 12 - i * 2, 7, 11 - i * 2, i & 1 ? '#a4adba' : '#dfe6f0');
      px(2, 5, 6, 1, '#f2c044');
      px(10, 2, 1, 6, '#fff');
      px(9, 3, 3, 1, '#fff');
      px(8, 4, 5, 1, '#fff');
    },
  );
  VI(
    'tinker',
    'ult',
    'crate',
    {
      name: 'Special Delivery',
      desc: 'A crate from the workshop, landing on someone. It opens into four sentries for 9s.',
      aim: { shape: 'circle', r: 44, range: 160, snap: true },
      use(p) {
        const t = G.aimPoint(p, 160, 70);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_cratefall', q.x, q.y, 0.6);
        ps(p, {
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 44,
          delay: 0.55,
          dmg: 80,
          kb: 200,
          status: { stun: 1.2 },
          style: 'blast',
          color: '#f2c044',
          isUlt: 1,
          sfx: 'explode',
        });
        G.later(p, 0.6, () => {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU + 0.78;
            const z = landing({ x: q.x, y: q.y }, q.x + cos(a) * 18, q.y + sin(a) * 15);
            G.addMinion(p, 'h_turret', z.x, z.y, 9, { shock: 1 });
          }
          G.shake(6);
        });
        G.castSfx('fall', q.x, q.y);
        ultLock(p, 7);
      },
    },
    px => {
      px(2, 5, 9, 8, '#a87444');
      px.line(3, 6, 10, 12, '#6e4528');
      px.line(10, 6, 3, 12, '#6e4528');
      px(2, 5, 9, 1, '#c99158');
      px(3, 1, 1, 3, '#fff');
      px(6, 0, 1, 4, '#fff');
      px(9, 1, 1, 3, '#fff');
    },
  );
  VI(
    'tinker',
    'ult',
    'clock',
    {
      name: 'Stop the Clock',
      desc: 'Everyone and every bullet inside a great dial runs down. 5s of very slow company.',
      aim: { shape: 'circle', r: 88, range: 150 },
      use(p) {
        const t = G.aimPoint(p, 150, 60);
        const x = t.x;
        const y = t.y;
        ps(p, {
          shape: 'circle',
          x,
          y,
          r: 88,
          active: 5,
          tick: 0.4,
          dmg: 13,
          status: { slow: 1.2 },
          vis: 'clock',
          isUlt: 1,
          sfx: 'bell',
        });
        ps(p, { shape: 'circle', x, y, r: 88, dmg: 10, status: { stun: 2 } });
        for (let i = 0; i < 25; i++) {
          G.later(p, i * 0.2, () => {
            if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, x, y) < 88)) G.clearBullets(x, y, 88);
          });
        }
        ultLock(p, 5);
      },
    },
    px => {
      px.disc(7, 7, 5.6, '#f2c044');
      px.disc(7, 7, 4.4, '#f8f0de');
      px(6, 4, 1, 4, '#4a2f26');
      px(6, 7, 4, 1, '#d0523e');
      px(6, 2, 1, 1, '#4a2f26');
      px(6, 11, 1, 1, '#4a2f26');
      px(2, 7, 1, 1, '#4a2f26');
      px(11, 7, 1, 1, '#4a2f26');
    },
  );
  port('tinker', ['#2a1c12', '#4a3018', '#6e4a22'], (px, P) => {
    px(1, 14, 8, 18, P.M);
    px(1, 14, 6, 17, P.m);
    px(1, 18, 8, 1, P.Y);
    px(1, 24, 8, 1, P.Y);
    px(3, 7, 3, 7, P.M);
    px(2, 6, 5, 2, P.m);
    px.disc(4, 3, 2.4, '#b8c4d0');
    px.disc(7, 2, 1.6, '#8a93a4');
    px.ell(17, 35, 13, 9, P.R);
    px.ell(15, 35, 11, 8, P.r);
    px(13, 27, 2, 5, P.b);
    px(21, 27, 2, 5, P.B);
    px.ell(17, 17, 10, 9, P.W);
    px.ell(16, 17, 9.6, 9, P.w);
    px(9, 12, 16, 10, P.f);
    px(20, 12, 5, 10, P.F);
    px.ell(17, 25, 9, 5, P.W);
    px.ell(16, 24, 8.6, 5, P.w);
    px(9, 22, 14, 2, P.w);
    px(15, 19, 4, 3, P.F);
    px(14, 19, 4, 2, '#f0b484');
    px(14, 25, 5, 1, '#8a4a3a');
    px(7, 13, 20, 4, P.B);
    px.disc(12, 15, 4.4, P.Y);
    px.disc(22, 15, 4.4, P.Y);
    px.disc(12, 15, 3.3, P.K);
    px.disc(22, 15, 3.3, P.K);
    px.disc(12, 14, 2.2, P.k);
    px.disc(22, 14, 2.2, P.k);
    px(10, 13, 2, 1, '#fff');
    px(20, 13, 2, 1, '#fff');
    px.ell(16, 8, 10, 6, P.Y);
    px.ell(15, 7, 9.4, 5.4, P.y);
    px(4, 9, 25, 2, P.Y);
    px(5, 9, 18, 1, P.y);
    px(9, 4, 5, 1, '#fff2b0');
    px(15, 1, 3, 8, '#ffe08a');
    px.disc(16, 7, 1.6, '#fff');
  });
}
