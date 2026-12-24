// The Warden — kit, icons, ability variants, portrait.
'use strict';
{
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = G.kits.heroes;
  const { atk, rate, reach, fired, volley, R_, landing, leap, ps, ultLock, def, icon, VI, prim, at, port } = kit;

  def('warden', {
    name: 'Warden',
    title: 'Keeper of the Last Gate',
    botRange: 22,
    stats: { maxHp: 14, speed: 73, ultGain: 0.5, armor: 0.22 },
    blurb:
      'Guarded a gate for thirty years. When the gate was abandoned, the Warden unscrewed the door and took it along.',
    primary: {
      name: 'Gate Maul',
      desc: 'Sweeping arcs. Every third swing is a heavy blow that throws a shockwave and bats bullets back.',
    },
    passive: {
      name: 'No Entry',
      desc: 'Heavy swings reflect bullets. The door swallows one blow outright each time it is raised.',
    },
    dashDur: 0.17,
    dashMul: 0.9,
    dashDesc: 'Shoulder barge: thuds down, shoving foes away.',
    volley(p, o) {
      const h = o.heavy != null ? o.heavy : p.data.sw === 2;
      const len = (h ? 42 : 36) * reach(p);
      const arc = h ? (R_(p, 'w_wide') ? 6.28 : 3.3) : 2.3;
      const x = o.x == null ? p.x : o.x;
      const y = o.y == null ? p.y - 4 : o.y;
      G.strike({
        team: 'p',
        pid: p.id,
        shape: 'cone',
        x,
        y,
        len,
        arc,
        ang: p.aim,
        dmg: (h ? 24 : 14) * o.mul,
        kb: h ? 170 : 75,
        style: 'none',
        vis: 'slash',
        big: h ? 1 : 0,
        dir: (atk[p.id] || { n: 0 }).n & 1 ? -1 : 1,
        sfx: h ? 'heavySlash' : 'slash',
      });
      if (h) {
        G.reflect(p, x, y, len + 6, p.aim, arc, reflDmg(p));
        volley(
          p,
          { k: 'h_wave', s: 210, life: 0.42, dmg: 9, pierce: 2, kb: 60 },
          { spread: 0.4, m: 16, mul: o.mul, x: o.x, y: o.y },
        );
      }
    },
    fire(p) {
      const n = (p.data.sw = p.buffs.overtime ? 2 : ((p.data.sw == null ? 2 : p.data.sw) + 1) % 3);
      p.cd.fire = (n === 2 ? 0.5 : 0.36) / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    a1: {
      name: 'Bulwark',
      desc: 'Raise the door: bullets from the front are hurled back at their owners.',
      cd: 7,
      use(p) {
        p.data.absorb = 1;
        G.buffPlayer(p, 'bulwark', 1.9 + (p.relics.includes('hinges') ? 0.9 : 0));
        G.castSfx('shield', p.x, p.y);
      },
    },
    a2: {
      name: 'Door to Door',
      desc: 'Charge behind the shield, bowling foes over and stunning them. Ends in a slam.',
      cd: 6,
      aim: { shape: 'line', len: 124, w: 26, range: 0 },
      use(p) {
        p.data.charge = 0.34;
        p.data.chA = p.aim;
        p.data.chHit = new Set();
        p.iframes = Math.max(p.iframes, 0.42);
        G.buffPlayer(p, 'bulwark', 0.4);
        G.castSfx('dash', p.x, p.y);
      },
    },
    ult: {
      name: 'Safe Threshold',
      desc: 'A dome that eats every bullet, guards allies inside and shoves foes out. Lasts 6s.',
      aim: { shape: 'circle', r: 58, range: 0 },
      use(p) {
        G.strike({
          team: 'a',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 58,
          active: 6,
          tick: 0.4,
          buff: ['guard', 0.6],
          style: 'none',
          vis: 'dome',
          sfx: 'shield',
        });
        p.data.dome = { x: p.x, y: p.y, t: 6, c: 0, k: 0 };
        for (const q of G.alive()) {
          if (G.dist(q.x, q.y, p.x, p.y) < 70) G.shieldPlayer(q, 2);
        }
        G.nova(p, p.x, p.y, 58, 30, { kb: 260, color: '#ffe9a0', ult: false });
        G.castSfx('bell', p.x, p.y);
        ultLock(p, 6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (p.buffs.bulwark && G.frame % 2 === 0) {
        const n = G.reflect(p, p.x, p.y - 4, 25, p.aim, 2.5, reflDmg(p));
        if (n) {
          G.castSfx('clink', p.x, p.y);
          if (R_(p, 'w_latch')) p.cd.a1 -= 0.15 * n;
        }
      }
      if (D.charge > 0) {
        D.charge -= dt;
        const a = D.chA;
        const hit = G.move(p, cos(a) * 330 * dt, sin(a) * 330 * dt, 4, false);
        if (G.frame % 3 === 0) G.fx('ghost', p.x, p.y, { p });
        for (const e of G.enemiesIn(p.x + cos(a) * 9, p.y + sin(a) * 9, 13)) {
          if (!D.chHit.has(e.id)) {
            D.chHit.add(e.id);
            G.damageEnemy(e, 22, { p, kb: 280, ang: a, status: { stun: 1 } });
          }
        }
        if ((hit && D.charge < 0.28) || D.charge <= 0) {
          D.charge = 0;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: p.x + cos(a) * 12,
            y: p.y + sin(a) * 12,
            r: 32,
            dmg: 16,
            kb: 160,
            style: 'blast',
            color: '#c6d4e0',
            status: { stun: 0.5 },
            sfx: 'stomp',
          });
          G.shake(3);
        }
      }
      if (D.dome) {
        const d = D.dome;
        d.t -= dt;
        d.c -= dt;
        d.k -= dt;
        if (d.c <= 0 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, d.x, d.y) < 60)) {
          G.clearBullets(d.x, d.y, 60);
          d.c = 0.07;
        }
        if (d.k <= 0) {
          d.k = 0.5;
          for (const e of G.enemiesIn(d.x, d.y, 50)) {
            G.damageEnemy(e, 5, { p, noHook: true, kb: 150, ang: G.ang(d.x, d.y, e.x, e.y), ult: false, silent: true });
          }
        }
        if (d.t <= 0) D.dome = null;
      }
    },
    onHurt(p, d) {
      if (p.buffs.bulwark && p.data.absorb > 0 && !R_(p, 'w_unhinged')) {
        p.data.absorb = 0;
        if (R_(p, 'w_later')) {
          G.nova(p, p.x, p.y, 54, 20, { kb: 220, status: { stun: 1 }, color: '#8fb4d8' });
        }
        p.iframes = 0.5;
        G.float(p.x, p.y - 16, 'KNOCK KNOCK', '#8fb4d8');
        G.castSfx('clink', p.x, p.y);
        return 0;
      }
    },
    onDashEnd(p) {
      G.castFx('h_thud', p.x, p.y);
      G.castSfx('stomp', p.x, p.y);
      for (const e of G.enemiesIn(p.x, p.y, 24)) {
        G.damageEnemy(e, 8, {
          p,
          noHook: true,
          kb: 170,
          ang: G.ang(p.x, p.y, e.x, e.y),
          status: R_(p, 'w_barge') ? { stun: 0.6 } : null,
        });
      }
    },
  });
  const reflDmg = p => (p.relics.includes('hinges') ? 20 : 9);
  icon('warden', 'primary', px => {
    px.line(3, 11, 8, 6, '#a87444', 2);
    px(6, 2, 6, 4, '#8599b0');
    px(8, 4, 4, 5, '#8599b0');
    px(6, 2, 5, 2, '#c6d4e0');
    px(9, 5, 2, 2, '#f0c255');
  });
  icon('warden', 'a1', px => {
    px(4, 2, 6, 10, '#a87444');
    px(3, 3, 8, 9, '#a87444');
    px(4, 3, 1, 9, '#c99158');
    px(7, 3, 1, 9, '#6e4528');
    px(3, 4, 8, 1, '#c6d4e0');
    px(3, 9, 8, 1, '#c6d4e0');
    px(9, 6, 1, 2, '#ffd860');
    px(12, 5, 1, 1, '#ff8a6a');
    px(11, 6, 1, 2, '#ff8a6a');
  });
  icon('warden', 'a2', px => {
    px(7, 3, 4, 8, '#a87444');
    px(7, 3, 1, 8, '#c99158');
    px(7, 4, 4, 1, '#c6d4e0');
    px(7, 9, 4, 1, '#c6d4e0');
    for (const [y, x] of [
      [4, 2],
      [7, 1],
      [10, 3],
    ])
      px(x, y, 5, 1, '#fff');
    px(12, 5, 1, 4, '#ffe9a0');
  });
  icon('warden', 'ult', px => {
    for (let i = 0; i < 11; i++) {
      const h = Math.round(Math.sqrt(30 - (i - 5) ** 2) * 1.5);
      px(2 + i, 11 - h, 1, 1, '#ffe9a0');
      px(2 + i, 12 - h, 1, 1, '#f0c255');
    }
    px(2, 11, 11, 1, '#f0c255');
    px(6, 7, 3, 4, '#c6d4e0');
    px(6, 5, 3, 2, '#8599b0');
    px(4, 5, 1, 2, '#fff');
  });
  VI(
    'warden',
    'fire',
    'bell',
    {
      name: 'Curfew Bell',
      desc: 'Slow tolls that strike everything around you and swallow bullets close by. No aiming needed.',
      ...prim(0.78, (p, o) => {
        const q = at(p, o);
        const r = 42 * reach(p);
        ps(p, { shape: 'circle', ...q, r, dmg: 34 * o.mul, kb: 90, vis: 'toll', sfx: 'heavySlash' });
        if (o.mul >= 1 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, q.x, q.y) < 28)) {
          G.clearBullets(q.x, q.y, 28);
        }
      }),
    },
    px => {
      px.disc(7, 6, 3.6, '#ffd860');
      px(3, 7, 8, 3, '#ffd860');
      px(2, 10, 10, 1, '#a8762a');
      px(6, 11, 2, 2, '#c6d4e0');
      px(5, 3, 1, 6, '#fff2b0');
      px(6, 1, 2, 2, '#a8762a');
    },
  );
  VI(
    'warden',
    'fire',
    'knocker',
    {
      name: 'Door Knocker',
      desc: 'Jabs a weight on a long chain. Every third jab hooks foes and drags them to you.',
      ...prim(0.44, (p, o) => {
        const h = o.heavy != null ? o.heavy : p.data.kn === 2;
        ps(p, {
          shape: 'line',
          ...at(p, o),
          ang: p.aim,
          len: 82 * reach(p),
          w: 14,
          dmg: (h ? 26 : 18) * o.mul,
          kb: h ? -330 : 30,
          vis: 'slashpoke',
          big: h ? 1 : 0,
          sfx: h ? 'heavySlash' : 'clink',
        });
      }),
      fire(p) {
        p.data.kn = ((p.data.kn || 0) + 1) % 3;
        p.cd.fire = 0.44 / rate(p);
        this.volley(p, { mul: 1 });
        fired(p);
      },
    },
    px => {
      for (let i = 0; i < 4; i++) px(2 + i * 2, 11 - i * 2, 2, 2, i & 1 ? '#a4adba' : '#5e6778');
      px.disc(10, 4, 3, '#c6d4e0');
      px(9, 3, 2, 1, '#fff');
    },
  );
  VI(
    'warden',
    'a1',
    'throw',
    {
      name: 'Revolving Door',
      desc: 'Hurl the door. It cuts through foes and bullets on the way out, and again on the way home. Catching it saves a quarter of the cooldown.',
      cd: 6,
      aim: { shape: 'line', len: 130, w: 24, range: 0 },
      use(p) {
        G.addMinion(p, 'h_doorfly', p.x, p.y, 3, { a: G.r2(p.aim), len: 118, x: p.x, y: p.y });
        G.castSfx('heavySlash', p.x, p.y);
      },
    },
    px => {
      px.line(5, 9, 9, 4, '#a87444', 4);
      px.line(4, 8, 8, 3, '#c99158');
      px(2, 3, 3, 1, '#fff');
      px(1, 5, 2, 1, '#fff');
      px(9, 11, 3, 1, '#fff');
      px(11, 9, 2, 1, '#fff');
    },
  );
  VI(
    'warden',
    'a1',
    'stop',
    {
      name: 'Doorstop',
      desc: 'Stand the door upright for 6s. It eats every bullet that touches it, and foes attack it instead of you.',
      cd: 11,
      aim: { shape: 'circle', r: 22, range: 80 },
      use(p) {
        const t = G.aimPoint(p, 80, 34);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_doorstop', q.x, q.y, 6);
        G.castSfx('stomp', q.x, q.y);
      },
    },
    px => {
      px(4, 2, 6, 10, '#a87444');
      px(4, 2, 1, 10, '#c99158');
      px(4, 5, 6, 1, '#c6d4e0');
      px(4, 9, 6, 1, '#c6d4e0');
      px(1, 12, 12, 1, '#8599b0');
      px(2, 4, 1, 1, '#ff8a6a');
      px(1, 7, 2, 1, '#ff8a6a');
      px(12, 6, 1, 1, '#ff8a6a');
    },
  );
  VI(
    'warden',
    'a2',
    'leap',
    {
      name: 'Mind the Step',
      desc: 'Jump, untouchable, to a spot and land hard. Stuns everyone underneath.',
      cd: 7,
      aim: { shape: 'circle', r: 36, range: 115 },
      use(p) {
        const t = G.aimPoint(p, 115, 80);
        const q = leap(p, t.x, t.y, 0.34, () => {
          ps(p, {
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: 36,
            dmg: 34,
            kb: 150,
            status: { stun: 0.9 },
            style: 'blast',
            color: '#c6d4e0',
            sfx: 'stomp',
          });
          G.shake(4);
        });
        G.castSfx('dash', p.x, p.y);
      },
    },
    px => {
      px.line(2, 10, 5, 3, '#fff');
      px.line(5, 3, 9, 3, '#fff');
      px.line(9, 3, 11, 8, '#fff');
      px(9, 8, 4, 1, '#ffe9a0');
      px(10, 9, 2, 1, '#ffe9a0');
      px(7, 11, 6, 1, '#c6d4e0');
    },
  );
  VI(
    'warden',
    'a2',
    'hook',
    {
      name: 'Do Come In',
      desc: 'Throw five chains and haul everyone in front of you to the doorstep, dazed.',
      cd: 6,
      aim: { shape: 'cone', len: 105, arc: 1, range: 0 },
      use(p) {
        ps(p, {
          shape: 'cone',
          x: p.x,
          y: p.y,
          len: 105,
          arc: 1,
          ang: p.aim,
          dmg: 22,
          kb: -480,
          status: { stun: 0.7, slow: 2 },
          vis: 'chains',
          sfx: 'clink',
        });
      },
    },
    px => {
      for (const y of [3, 7, 11]) {
        for (let i = 0; i < 4; i++) px(4 + i * 2, y, 1, 1, '#a4adba');
        px(2, y - 1, 2, 3, '#c6d4e0');
      }
      px(12, 5, 1, 5, '#ffe9a0');
    },
  );
  VI(
    'warden',
    'ult',
    'gates',
    {
      name: 'Gatecrash',
      desc: 'Every gate you ever kept falls in a row down one long lane, stunning whatever is left.',
      aim: { shape: 'line', len: 200, w: 54, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: 200,
          w: 54,
          delay: 0.5,
          dmg: 135,
          kb: 120,
          status: { stun: 1.8 },
          vis: 'gates',
          isUlt: 1,
          sfx: 'explode',
        });
        G.reflect(p, p.x, p.y, 200, p.aim, 0.5, 12);
        G.shake(7);
        ultLock(p, 2);
      },
    },
    px => {
      for (let i = 0; i < 3; i++) {
        px(1 + i * 4, 3 + i, 3, 9 - i, '#a87444');
        px(1 + i * 4, 5 + i, 3, 1, '#c6d4e0');
      }
      px(1, 12, 12, 1, '#ffe9a0');
    },
  );
  VI(
    'warden',
    'ult',
    'overtime',
    {
      name: 'Thirty Years of Overtime',
      desc: 'For 8s every swing is the heavy one, 30% faster, and you may shrug off blows.',
      use(p) {
        G.buffPlayer(p, 'overtime', 8);
        G.shieldPlayer(p, 2);
        G.castSfx('bell', p.x, p.y);
        G.castFx('h_thud', p.x, p.y);
        ultLock(p, 8);
      },
    },
    px => {
      px.disc(7, 7, 5, '#c6d4e0');
      px.disc(7, 7, 4, '#28344e');
      px(7, 4, 1, 4, '#ffe9a0');
      px(7, 7, 3, 1, '#ffe9a0');
      px(1, 1, 2, 2, '#f0c255');
      px(11, 1, 2, 2, '#f0c255');
    },
  );
  port('warden', ['#1b2238', '#26314e', '#334268'], (px, P) => {
    px(18, 1, 0, 0, P.c);
    px.ell(13, 5, 7, 4, P.C);
    px.ell(14, 4, 6, 3, P.c);
    px(12, 1, 5, 1, '#f0787a');
    px(5, 5, 4, 8, P.c);
    px(4, 8, 2, 7, P.C);
    px.ell(15, 33, 15, 10, P.k);
    px.ell(5, 28, 6, 6, P.d);
    px.ell(5, 27, 5, 5, P.m);
    px(2, 24, 4, 1, P.s);
    px.ell(26, 28, 6, 6, P.k);
    px.ell(26, 27, 5, 5, P.d);
    px(1, 29, 9, 1, P.g);
    px(22, 29, 9, 1, P.G);
    px(9, 25, 14, 7, P.m);
    px(16, 25, 7, 7, P.d);
    px(14, 26, 4, 5, P.g);
    px(16, 27, 2, 4, P.G);
    px(8, 7, 16, 17, P.d);
    px(9, 5, 14, 20, P.m);
    px(11, 4, 10, 2, P.s);
    px(9, 6, 5, 16, P.s);
    px(20, 7, 4, 17, P.d);
    px(8, 11, 16, 1, P.g);
    px(8, 12, 16, 5, P.k);
    px(10, 13, 5, 2, P.e);
    px(18, 13, 5, 2, P.e);
    px(11, 13, 2, 1, P.y);
    px(19, 13, 2, 1, P.y);
    px(8, 17, 16, 1, P.G);
    px(16, 5, 2, 6, P.g);
    px(16, 18, 2, 7, P.d);
    for (const y of [19, 21, 23]) {
      px(12, y, 3, 1, P.k);
      px(19, y, 3, 1, P.k);
    }
  });
}
