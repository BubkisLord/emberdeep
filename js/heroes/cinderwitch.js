// The Cinderwitch — kit, icons, ability variants, portrait.
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = G.kits.heroes;
  const {
    rate,
    reach,
    fired,
    volley,
    R_,
    landing,
    dest,
    self,
    spot,
    ps,
    ultLock,
    fnPart,
    def,
    icon,
    VI,
    prim,
    at,
    port,
  } = kit;

  const kindle = (p, e, n) => {
    const D = p.data;
    const K = (D.kin = D.kin || {});
    const k = (K[e.id] = K[e.id] || { n: 0, t: 0, cd: 0 });
    if (G.time - k.t > 4) k.n = 0;
    k.t = G.time;
    k.n += n;
    const need = p.relics.includes('blueflame') ? 4 : 6;
    if (k.n >= need && G.time > k.cd) {
      k.n = 0;
      k.cd = G.time + 0.7;
      const big = (need === 4 ? 1.36 : 1) * (R_(p, 'c_overfed') ? 1.35 : 1);
      const q = 28 * big;
      const x = e.x;
      const y = e.y;
      G.later(p, 0.02, () => {
        G.nova(p, x, y, q, 22 * (R_(p, 'c_overfed') ? 1.5 : 1), {
          fx: 'h_erupt',
          sfx: 'fire',
          status: { burn: 3 },
          kb: 40,
        });
        if (R_(p, 'c_screen')) G.clearBullets(x, y, q + 6);
        if (R_(p, 'c_catch')) {
          const o = G.nearEnemy(x, y, q + 10, e);
          if (o) kindle(p, o, 1);
        }
      });
    } else {
      const tok = (k.tok = {});
      fnPart(1.4, (c, q) => {
        if (k.tok !== tok || e.dead) {
          q.t = q.life;
          return;
        }
        for (let i = 0; i < Math.min(need, k.n); i++) {
          const x = Math.round(e.x - need * 1.5 + i * 3);
          const y = Math.round(e.y - e.r - 12);
          c.fillStyle = '#0b0910';
          c.fillRect(x - 1, y - 1, 4, 4);
          c.fillStyle = i >= need - 2 ? '#ffe08a' : '#ff9a3c';
          c.fillRect(x, y, 2, 2);
        }
      });
    }
  };
  def('cinderwitch', {
    name: 'Cinderwitch',
    title: 'Struck Off the Coven Register',
    botRange: 85,
    stats: { maxHp: 8, ultGain: 0.5 },
    blurb:
      'Expelled for burning down the coven kitchen. Twice. Carries the last good match in the kingdom and is not saving it.',
    primary: { name: 'Struck Match', desc: 'Ember bolts that set foes alight and stack Kindling.' },
    passive: {
      name: 'Kindling',
      desc: 'Each burning hit adds Kindling. At 6 the target erupts. Any ally shot that crosses your flames catches fire.',
    },
    dashDur: 0.2,
    dashMul: 1,
    dashDesc: 'Cinder step: leaves burning footprints.',
    volley(p, o) {
      volley(
        p,
        { k: 'h_bolt', s: 215, life: 0.85, dmg: 9.8, status: { burn: 2 }, kb: 25, sfx: 'fire' },
        { ...o, spread: 0.17, m: 14 },
      );
    },
    fire(p) {
      p.cd.fire = 0.36 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    a1: {
      name: 'Backdraft',
      desc: 'A roaring wave of flame. Burns, shoves, and adds 3 Kindling.',
      cd: 5,
      aim: p => ({ shape: 'cone', len: 84 * reach(p), arc: 1.25, range: 0 }),
      use(p) {
        p.data.waveF = G.frame;
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'cone',
          x: p.x,
          y: p.y - 4,
          len: 84 * reach(p),
          arc: 1.25,
          ang: p.aim,
          dmg: 20,
          kb: 170,
          status: { burn: 4 },
          style: 'none',
          vis: 'flameSlash',
          sfx: 'fireball',
        });
      },
    },
    a2: {
      name: 'Falling Star',
      desc: 'Call a meteor onto your target. Lands after a beat and leaves the ground burning.',
      cd: 8,
      aim: spot(34, 170, { snap: true }),
      use(p) {
        const t = G.aimPoint(p, 170, 90);
        const r = 34 * reach(p);
        const e = t.e;
        const x = t.x;
        const y = t.y;
        if (R_(p, 'c_twin')) {
          const a = G.R.range(0, TAU);
          const X = x + cos(a) * r * 0.9;
          const Y = y + sin(a) * r * 0.9;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: X,
            y: Y,
            r: r * 0.7,
            delay: 1.05,
            dmg: 14,
            status: { burn: 3 },
            style: 'blast',
            color: '#ff9a3c',
            vis: 'meteor',
            sfx: 'explode',
          });
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: X,
            y: Y,
            r: r * 0.6,
            delay: 1.1,
            active: 3,
            tick: 0.5,
            dmg: 3,
            status: { burn: 1 },
            style: 'fire',
          });
        }
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x,
          y,
          r,
          delay: 0.75,
          dmg: 48,
          kb: 120,
          status: { burn: 4 },
          style: 'blast',
          color: '#ff9a3c',
          vis: 'meteor',
          sfx: 'explode',
        });
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x,
          y,
          r: r * 0.85,
          delay: 0.8,
          active: 3.2,
          tick: 0.5,
          dmg: 5,
          status: { burn: 1 },
          style: 'fire',
        });
        p.casting = 0.15;
      },
    },
    ult: {
      name: 'Inferno',
      desc: 'Become the middle of a bonfire for 4s. Burns everything near, bullets included.',
      aim: self(66),
      use(p) {
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 66 * reach(p),
          active: 4,
          tick: 0.25,
          dmg: 11,
          status: { burn: 3 },
          style: 'fire',
          follow: 'p' + p.id,
          vis: 'inferno',
          isUlt: 1,
          sfx: 'fireball',
        });
        p.data.inf = 4;
        ultLock(p, 4);
        G.shake(6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (D.inf > 0) {
        D.inf -= dt;
        D.infc = (D.infc || 0) - dt;
        if (D.infc <= 0 && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < 38)) {
          G.clearBullets(p.x, p.y, 38);
          D.infc = 0.1;
        }
      }
      if (p.dashT > 0) {
        D.trail = (D.trail || 0) - dt;
        if (D.trail <= 0) {
          D.trail = 0.075;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: R_(p, 'c_hem') ? 15 : 11,
            active: R_(p, 'c_hem') ? 3.6 : 1.8,
            tick: 0.45,
            dmg: 5,
            status: { burn: 1.5 },
            style: 'fire',
          });
        }
      }
    },
    onHit(p, d, e, o) {
      if (o.status && o.status.burn) {
        kindle(
          p,
          e,
          o.strike && G.frame - (p.data.waveF || -9) <= 1
            ? 3
            : o.strike && p.data.kf > G.time
              ? 0.34
              : o.bullet && o.bullet.k === 'h_coal'
                ? 2
                : 1,
        );
      }
    },
    onDash(p) {
      p.data.trail = 0;
    },
  });
  icon('cinderwitch', 'primary', px => {
    px.line(2, 11, 7, 6, '#e8c890', 1);
    px(6, 4, 4, 4, '#c8602c');
    px(8, 2, 3, 6, '#ff9a3c');
    px(9, 1, 1, 3, '#ff9a3c');
    px(8, 5, 2, 2, '#ffe08a');
  });
  icon('cinderwitch', 'a1', px => {
    for (let i = 0; i < 3; i++) {
      const x = 3 + i * 3;
      const h = 3 + i * 2;
      px(x, 7 - h / 2, 2, h, '#ff9a3c');
      px(x + 1, 6 - h / 2, 1, h + 2, '#c8602c');
    }
    px(2, 6, 1, 2, '#ffe08a');
    px(9, 5, 1, 4, '#ffe08a');
    px(12, 3, 1, 8, '#c8602c');
  });
  icon('cinderwitch', 'a2', px => {
    px.line(12, 1, 6, 8, '#c8602c', 4);
    px.line(11, 2, 6, 8, '#ff9a3c', 2);
    px.disc(5, 9, 3.2, '#8c3a44');
    px(3, 8, 2, 1, '#ffae45');
    px(6, 10, 1, 1, '#ffe08a');
  });
  icon('cinderwitch', 'ult', px => {
    px.disc(7, 9, 4, '#c8602c');
    px(5, 3, 2, 5, '#c8602c');
    px(8, 2, 2, 6, '#ff9a3c');
    px(3, 6, 2, 3, '#ff9a3c');
    px(10, 6, 1, 3, '#c8602c');
    px.disc(7, 10, 2.5, '#ff9a3c');
    px(6, 9, 2, 3, '#ffe08a');
    px(7, 10, 1, 2, '#fff');
  });
  VI(
    'cinderwitch',
    'fire',
    'cough',
    {
      name: 'Dragon Cough',
      desc: 'A short, constant breath of flame. Hits everything in front of you; Kindling builds slowly.',
      ...prim(0.12, (p, o) => {
        p.data.kf = G.time + 0.03;
        ps(p, {
          shape: 'cone',
          ...at(p, o),
          ang: p.aim,
          len: 58 * reach(p),
          arc: 0.66,
          dmg: 3.2 * o.mul,
          kb: 8,
          status: { burn: 1.5 },
          vis: 'puffcone',
          sfx: 'fire',
        });
      }),
    },
    px => {
      px(1, 6, 3, 3, '#e8c890');
      for (let i = 0; i < 4; i++) {
        px(4 + i * 2, 7 - i - 1, 2, 3 + i * 2, ['#ffe08a', '#ffae45', '#ff9a3c', '#c8602c'][i]);
      }
    },
  );
  VI(
    'cinderwitch',
    'fire',
    'coal',
    {
      name: 'Coal Scuttle',
      desc: 'Lob a heavy, slow coal that bursts on whatever it meets. Two Kindling a hit.',
      ...prim(0.82, (p, o) =>
        volley(
          p,
          { k: 'h_coal', s: 165, life: 1.05, dmg: 14, status: { burn: 2.5 }, kb: 70, sfx: 'fireball' },
          { ...o, spread: 0.24, m: 14 },
          {
            end: b =>
              G.nova(p, b.x, b.y, 28 * reach(p), 11 * (b.dmg / 14), {
                color: '#ff9a3c',
                sfx: 'explode',
                status: { burn: 2 },
                kb: 50,
              }),
          },
        ),
      ),
    },
    px => {
      px.disc(8, 6, 4, '#c8602c');
      px.disc(7, 5, 2.6, '#ff9a3c');
      px(6, 4, 2, 1, '#ffe08a');
      px(2, 10, 2, 2, '#8c3a44');
      px(4, 9, 1, 1, '#ff9a3c');
      px(1, 8, 1, 1, '#ff9a3c');
    },
  );
  VI(
    'cinderwitch',
    'a1',
    'fuse',
    {
      name: 'Lit Fuse',
      desc: 'A line of fire runs along the floor, burns for 4s, and ends in a bang.',
      cd: 7,
      aim: p => ({ shape: 'line', len: 125 * reach(p), w: 18, range: 0 }),
      use(p) {
        const len = 125 * reach(p);
        const a = p.aim;
        const x = p.x;
        const y = p.y;
        ps(p, {
          shape: 'line',
          x,
          y,
          ang: a,
          len,
          w: 18,
          active: 4,
          tick: 0.4,
          dmg: 5,
          status: { burn: 1.5 },
          vis: 'fuse',
          sfx: 'fire',
        });
        ps(p, {
          shape: 'circle',
          x: x + cos(a) * (len - 18),
          y: y + sin(a) * (len - 18),
          r: 28,
          delay: 0.5,
          dmg: 28,
          kb: 120,
          status: { burn: 3 },
          style: 'blast',
          color: '#ff9a3c',
          sfx: 'explode',
        });
      },
    },
    px => {
      px.line(1, 11, 8, 6, '#e8c890');
      px.disc(10, 4, 2.6, '#ff9a3c');
      px(9, 3, 2, 2, '#ffe08a');
      px(10, 0, 1, 2, '#ffe08a');
      px(12, 6, 1, 1, '#ffe08a');
      px(3, 8, 1, 2, '#ff9a3c');
      px(6, 5, 1, 2, '#ff9a3c');
    },
  );
  VI(
    'cinderwitch',
    'a1',
    'snuff',
    {
      name: 'All at Once',
      desc: 'Snap your fingers: every burning foe around you erupts. Useless if nobody is on fire.',
      cd: 6,
      aim: { shape: 'circle', r: 96, range: 0 },
      use(p) {
        const L = G.enemiesIn(p.x, p.y, 96).filter(e => e.flags & 2);
        if (!L.length) return false;
        for (const e of L.slice(0, 12)) {
          G.nova(p, e.x, e.y, 26, 30, { fx: 'h_erupt', sfx: 'fireball', kb: 60, status: { burn: 3 } });
        }
        G.shake(4);
      },
    },
    px => {
      px.disc(4, 4, 2.4, '#ff9a3c');
      px.disc(10, 5, 2.4, '#ff9a3c');
      px.disc(6, 10, 2.4, '#ff9a3c');
      px(4, 3, 1, 2, '#fff');
      px(10, 4, 1, 2, '#fff');
      px(6, 9, 1, 2, '#fff');
      px(7, 6, 1, 1, '#ffe08a');
    },
  );
  VI(
    'cinderwitch',
    'a2',
    'cat',
    {
      name: 'Soot Cat',
      desc: 'Call something small and flammable. For 9s it trots from foe to foe, setting each alight.',
      cd: 13,
      aim: { shape: 'circle', r: 9, range: 100 },
      use(p) {
        const t = G.aimPoint(p, 100, 40);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_cat', q.x, q.y, 9);
        G.castFx('h_puff', q.x, q.y, { cols: ['#ff9a3c', '#40204f', '#c8602c'] });
        G.castSfx('fire', q.x, q.y);
      },
    },
    px => {
      px(3, 6, 6, 4, '#8a6a9a');
      px(8, 3, 4, 4, '#8a6a9a');
      px(8, 2, 1, 1, '#8a6a9a');
      px(11, 2, 1, 1, '#8a6a9a');
      px(9, 5, 1, 1, '#ffd860');
      px(11, 5, 1, 1, '#ffd860');
      px(3, 10, 1, 2, '#8a6a9a');
      px(8, 10, 1, 2, '#8a6a9a');
      px(1, 3, 2, 4, '#ff9a3c');
      px(1, 2, 1, 2, '#ffe08a');
    },
  );
  VI(
    'cinderwitch',
    'a2',
    'flue',
    {
      name: 'Up the Flue',
      desc: 'Leave in a burst of flame and arrive in another, somewhere better.',
      cd: 7,
      aim: { shape: 'circle', r: 32, range: 125 },
      use(p) {
        const t = dest(p, 125, -70);
        const q = landing(p, t.x, t.y);
        const b = (x, y) => G.nova(p, x, y, 32, 24, { fx: 'h_erupt', sfx: 'fireball', status: { burn: 3 }, kb: 110 });
        b(p.x, p.y);
        p.x = q.x;
        p.y = q.y;
        p.iframes = Math.max(p.iframes, 0.35);
        b(p.x, p.y);
      },
    },
    px => {
      px(2, 8, 4, 4, '#8c3a44');
      px(3, 6, 2, 3, '#ff9a3c');
      px(8, 2, 4, 4, '#8c3a44');
      px(9, 1, 2, 3, '#ffe08a');
      px(6, 7, 1, 1, '#fff');
      px(7, 6, 1, 1, '#fff');
      px(5, 9, 1, 1, '#fff');
    },
  );
  VI(
    'cinderwitch',
    'ult',
    'stars',
    {
      name: 'Every Star at Once',
      desc: 'Fourteen meteors come down across a wide circle in three seconds.',
      aim: { shape: 'circle', r: 78, range: 200, snap: true },
      use(p) {
        const t = G.aimPoint(p, 200, 90);
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4;
          const q = i ? 56 * Math.sqrt(i / 14) : 0;
          const d = 0.5 + i * 0.2;
          const X = t.x + cos(a) * q;
          const Y = t.y + sin(a) * q;
          ps(p, {
            shape: 'circle',
            x: X,
            y: Y,
            r: 26,
            delay: d,
            dmg: 40,
            kb: 50,
            status: { burn: 3 },
            style: 'blast',
            color: '#ff9a3c',
            vis: 'meteor',
            isUlt: 1,
            sfx: 'explode',
          });
        }
        ultLock(p, 3.5);
      },
    },
    px => {
      for (const [x, y] of [
        [4, 6],
        [9, 9],
        [11, 4],
      ]) {
        px.line(x + 2, y - 4, x, y, '#ff9a3c', 1);
        px.disc(x, y, 1.8, '#c8602c');
        px(x - 1, y - 1, 1, 1, '#ffe08a');
      }
      px(1, 12, 12, 1, '#ff9a3c');
    },
  );
  VI(
    'cinderwitch',
    'ult',
    'match',
    {
      name: 'The Long Match',
      desc: 'Strike the last good match. For 3s a beam of white fire goes wherever you look, and bullets in it boil away.',
      aim: { shape: 'line', len: 185, w: 26, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: 185,
          w: 26,
          active: 3,
          tick: 0.15,
          dmg: 11,
          kb: 20,
          status: { burn: 3 },
          follow: 'p' + p.id,
          followAim: 1,
          vis: 'firebeam',
          isUlt: 1,
          sfx: 'fireball',
        });
        p.data.lm = 3;
        ultLock(p, 3);
        G.shake(5);
      },
    },
    px => {
      px(1, 9, 3, 2, '#e8c890');
      px.line(4, 8, 13, 2, '#c8602c', 4);
      px.line(4, 8, 13, 2, '#ffae45', 2);
      px.line(5, 8, 13, 2, '#fff');
    },
  );
  port('cinderwitch', ['#2a1222', '#47203a', '#6e2f3e'], (px, P) => {
    px.ell(16, 34, 12, 10, P.D);
    px.ell(14, 34, 9, 9, P.d);
    px(13, 25, 7, 3, P.r);
    px(14, 24, 5, 3, P.F);
    px.ell(8, 21, 5, 8, P.O);
    px.ell(24, 21, 5, 8, P.O);
    px.ell(8, 20, 4, 7, P.o);
    px.ell(23, 20, 4, 6, P.o);
    px.ell(16, 18, 7, 7, P.F);
    px.ell(15, 18, 7, 7, P.f);
    px(8, 13, 16, 3, P.o);
    px(9, 15, 3, 3, P.o);
    px(20, 15, 3, 2, P.O);
    px(11, 18, 3, 3, '#fff');
    px(18, 18, 3, 3, '#fff');
    px(12, 18, 2, 3, '#7a2f1c');
    px(19, 18, 2, 3, '#7a2f1c');
    px(12, 18, 1, 1, '#ffd860');
    px(19, 18, 1, 1, '#ffd860');
    px(10, 17, 4, 1, P.e);
    px(18, 16, 4, 1, P.e);
    px(14, 23, 4, 1, '#a8423a');
    px(18, 22, 1, 1, '#a8423a');
    px(10, 21, 2, 1, '#f0a080');
    px(20, 21, 2, 1, '#f0a080');
    px(15, 20, 1, 2, P.F);
    px.ell(16, 13, 15, 3, P.H);
    px.ell(15, 12, 14, 2, P.h);
    px(4, 11, 10, 1, P.l);
    for (let i = 0; i < 9; i++) {
      px(10 + i * 0.4 - (i > 6 ? 2 : 0), 10 - i, 13 - i * 1.1, 1, P.H);
      px(10 + i * 0.4 - (i > 6 ? 2 : 0), 10 - i, 9 - i * 0.8, 1, P.h);
      px(10 + i * 0.4 - (i > 6 ? 2 : 0), 10 - i, 2, 1, P.l);
    }
    px(10, 9, 13, 2, P.B);
    px(10, 9, 9, 1, P.b);
    px(7, 1, 5, 2, P.h);
    px(4, 1, 3, 3, P.B);
    px(5, 0, 2, 3, P.b);
    px(5, 1, 1, 1, '#fff2b0');
  });

  // used by the other files of this group
  Object.assign(kit, { kindle });
}
