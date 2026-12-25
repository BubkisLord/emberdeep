// The Warden — kit, icons, ability variants, portrait.
'use strict';
{
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = G.kits.heroes;
  const { atk, rate, reach, more, fired, volley, R_, landing, leap, ps, ultLock, def, VI, prim, at } = kit;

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
    alt: {
      name: 'Demolition',
      desc: 'Hold to haul the maul back, let go to bring it down. A full swing is enormous: it stuns, breaks bullets and cracks the floor.',
      cd: 1.6,
      when: (p, d) => d < 56,
      charge: 0.9,
      spot(p, k) {
        const d = 24 + 10 * k;
        return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d, r: (24 + 26 * k) * reach(p) };
      },
      mark(c, p, k) {
        const q = this.spot(p, k);
        kit.hoop(c, q.x, q.y, q.r, '#0b0910', 3, 0.85);
        kit.hoop(c, q.x, q.y, q.r, k < 1 ? '#f0a83c' : '#fff', 1, 0.85);
      },
      release(p, k) {
        const q = this.spot(p, k);
        const full = k >= 1;
        const FALL = 0.09;
        ps(p, {
          shape: 'circle',
          ...q,
          ang: p.aim,
          delay: FALL,
          dmg: (full ? 82 : 16 + 50 * k * k) * more(p),
          kb: 90 + 160 * k,
          status: full ? { stun: 1.1 } : k > 0.5 ? { stun: 0.4 } : undefined,
          vis: 'mauldownslash',
          big: 2,
        });
        p.cd.fire = 0.4;
        G.later(p, FALL, () => {
          G.castSfx(k > 0.5 ? 'explode' : 'slam', q.x, q.y);
          G.shake(2 + 5 * k);
          if (full) G.clearBullets(q.x, q.y, q.r);
        });
        fired(p, { heavy: full });
      },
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

  VI('warden', 'fire', 'bell', {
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
  });
  VI('warden', 'fire', 'knocker', {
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
  });
  VI('warden', 'a1', 'throw', {
    name: 'Revolving Door',
    desc: 'Hurl the door. It cuts through foes and bullets on the way out, and again on the way home. Catching it saves a quarter of the cooldown.',
    cd: 6,
    aim: { shape: 'line', len: 130, w: 24, range: 0 },
    use(p) {
      G.addMinion(p, 'h_doorfly', p.x, p.y, 3, { a: G.r2(p.aim), len: 118, x: p.x, y: p.y });
      G.castSfx('heavySlash', p.x, p.y);
    },
  });
  VI('warden', 'a1', 'stop', {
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
  });
  VI('warden', 'a2', 'leap', {
    name: 'Mind the Step',
    desc: 'Jump, untouchable, to a spot and land hard. Stuns everyone underneath.',
    cd: 7,
    aim: { shape: 'circle', r: 36, range: 115 },
    use(p) {
      const t = G.aimPoint(p, 115, 80);
      leap(p, t.x, t.y, 0.34, () => {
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
  });
  VI('warden', 'a2', 'hook', {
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
  });
  VI('warden', 'ult', 'gates', {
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
  });
  VI('warden', 'ult', 'overtime', {
    name: 'Thirty Years of Overtime',
    desc: 'For 8s every swing is the heavy one, 30% faster, and you may shrug off blows.',
    use(p) {
      G.buffPlayer(p, 'overtime', 8);
      G.shieldPlayer(p, 2);
      G.castSfx('bell', p.x, p.y);
      G.castFx('h_thud', p.x, p.y);
      ultLock(p, 8);
    },
  });
}
