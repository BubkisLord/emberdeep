// The Chorister — kit, icons, ability variants, portrait.
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const BEAT = 0.4;
  const kit = G.kits.heroes;
  const {
    mark,
    rate,
    thin,
    reach,
    fired,
    volley,
    R_,
    mine,
    landing,
    self,
    ps,
    ultLock,
    M,
    C,
    def,
    icon,
    VI,
    at,
    shade,
    port,
  } = kit;

  /** a sound only this player originates: full here, quiet everywhere else */
  const song = (p, n, x = p.x, y = p.y) => {
    G.sfx(n, x, y);
    if (G.online()) G.net.broadcast('sfx', [n, Math.round(x), Math.round(y)]);
  };
  const every = p => (p.relics.includes('metronome') ? 3 : 4);
  /** the shared singing engine: a steady note at the hero's own pace while fire is held, in key with whatever is playing; every fourth is a heavy chord. V(p,{mul,big,sfx}) makes the actual attack */
  const sing = (p, V) => {
    const D = p.data;
    const since = G.time - (D.noteT == null ? -9 : D.noteT);
    const sub = 2;
    const slot = (D.slot = (D.slot || 0) + 1);
    const N = G.tune(sub, slot, every(p));
    const big = (D.big = (D.song = (D.song || 0) + 1) % every(p) === 0);
    const sfx =
      big === N.heavy
        ? N.sfx(1)
        : big
          ? G.tune(sub, slot - (slot % every(p)), every(p)).sfx(1)
          : G.inKey('h', slot % 5);
    p.cd.fire = BEAT / rate(p);
    D.noteT = G.time;
    if (big) D.chords = (D.chords || 0) + 1;
    V(p, { mul: (R_(p, 'o_breath') && since > 2 ? 1.5 : 1) * (R_(p, 'o_strict') ? (big ? 1.6 : 0.75) : 1), big, sfx });
    fired(p, { big });
    if (big) G.hook(p, 'onChord');
  };
  const singNote = (p, o, hops, seen, b0, i = 0) => ({
    hit(e, b) {
      seen.add(e.id);
      if (hops <= 0) return;
      const t = G.nearEnemy(e.x, e.y, 95, seen);
      if (!t || !G.los(e.x, e.y, t.x, t.y)) return;
      const a = G.ang(e.x, e.y, t.x, t.y);
      const d = b0.dmg * 0.65;
      const q = G.fire(
        {
          p,
          k: b0.k,
          x: e.x + cos(a) * (e.r + 5),
          y: e.y + sin(a) * (e.r + 5),
          a,
          s: 250,
          life: 0.5,
          dmg: d,
          home: 6,
          sfx: i < 3 ? G.inKey('h', i) : undefined,
        },
        singNote(p, o, hops - 1, seen, { ...b0, dmg: d }, i + 1),
      );
      if (q) {
        q.hit = new Set(seen);
        q.pierce = 0;
        q.chained = true;
      }
    },
  });
  def('chorister', {
    name: 'Chorister',
    title: 'Last Voice of the Drowned Choir',
    botRange: 95,
    stats: { maxHp: 8, ultGain: 0.5 },
    blurb: 'The rest of the choir left at the interval. Still taking requests, provided the request is the one song.',
    primary: {
      name: 'Refrain',
      desc: 'Hold to sing. Notes leap to two more foes, softer each time; every fourth is a heavy chord that leaps to four.',
    },
    passive: { name: 'Harmony', desc: 'Dealing damage slowly stores up to 3 Harmony. Sanctuary spends it to heal.' },
    dashDur: 0.3,
    dashMul: 0.78,
    dashDesc: 'Glissando: a long weightless glide that hastens nearby allies and ends in a ring of notes.',
    volley(p, o) {
      const big = !!o.big;
      const met = (p.relics.includes('metronome') ? 2 : 0) + (big && R_(p, 'o_groove') ? 1 : 0);
      const b = {
        k: big ? 'h_chord' : 'h_note',
        dmg: (big ? 25 : 12.5) * o.mul * thin(1, Math.round(p.stats.extraShots || 0)),
      };
      const n = 1 + Math.round(p.stats.extraShots || 0);
      for (let i = 0; i < n; i++) {
        const a = p.aim + (i - (n - 1) / 2) * 0.22;
        G.fire(
          {
            p,
            ...b,
            x: (o.x == null ? p.x : o.x) + cos(a) * 13,
            y: (o.y == null ? p.y - 5 : o.y) + sin(a) * 13,
            a,
            s: big ? 200 : 230,
            life: 0.8,
            kb: big ? 90 : 30,
            home: 2.2 + (p.stats.home || 0),
            sine: [big ? 0 : 3, 12],
            sfx: i ? undefined : o.sfx || G.inKey('h', 1),
          },
          singNote(p, o, (big ? 4 : 2) + met, new Set(), b),
        );
      }
    },
    fire(p) {
      sing(p, (q, o) => this.volley(q, o));
    },
    a1: {
      name: 'Sanctuary',
      desc: 'A field of song for 5s: allies attack faster, and each stored Harmony heals everyone inside by 1.',
      cd: 13,
      aim: self(48),
      use(p) {
        const h = Math.floor(p.data.harm || 0);
        const r = 48 * reach(p);
        const b = { team: 'a', pid: p.id, shape: 'circle', x: p.x, y: p.y, r };
        p.data.harm = (p.data.harm || 0) - h;
        G.strike({ ...b, active: 5, tick: 0.4, buff: ['harmony', 0.7], style: 'holy', color: '#62dfe4', vis: 'field' });
        song(p, G.inKey('a'));
        for (let i = 0; i < h; i++) {
          G.strike({ ...b, delay: 0.1 + i * 1.3, active: 0.5, heal: 1, style: 'none' });
        }
      },
    },
    a2: {
      name: 'Wrong Note',
      desc: 'A dreadful discord: stuns foes, shoves them off, and shatters bullets around you.',
      cd: 9,
      aim: self(66),
      use(p) {
        const r = 66 * reach(p);
        G.castFx('h_discord', p.x, p.y, { r });
        song(p, G.inKey('x'));
        G.clearBullets(p.x, p.y, r);
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          dmg: 16,
          kb: 200,
          status: { stun: 1.5 },
          style: 'none',
        });
        G.shake(3);
      },
    },
    ult: {
      name: 'Encore!',
      desc: "Heals allies 2 and yourself 1, raises the fallen nearby, resets the party's cooldowns and quickens them for 6s.",
      use(p) {
        G.castFx('h_notes', p.x, p.y, { n: 16, r: 150, color: '#ffd860' });
        song(p, G.inKey('e'));
        G.clearBullets(p.x, p.y, 110);
        for (const q of G.players) {
          if (q.dead) continue;
          if (q.downed) {
            if (G.dist(q.x, q.y, p.x, p.y) < 170) G.cast('revive', q.id);
          } else {
            G.healPlayer(q, q === p ? 1 : 2);
            G.buffPlayer(q, 'encore', 6);
          }
        }
        G.nova(p, p.x, p.y, 110, 45, { fx: 'h_puff', kb: 140, ult: false, status: { stun: 0.8 } });
        ultLock(p, 6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (D.harm == null) D.harm = 1;
    },
    onHit(p, d, e) {
      const D = p.data;
      const was = Math.floor(D.harm || 0);
      D.harm = Math.min(
        R_(p, 'o_fourth') ? 4 : 3,
        (D.harm || 0) + (Math.min(d, e.hp) / (450 * G.scale().hp)) * (R_(p, 'o_ear') ? 1.25 : 1),
      );
      if (Math.floor(D.harm) > was) {
        G.sfx(G.inKey('h', 1), p.x, p.y);
        G.float(p.x, p.y - 22, 'HARMONY', '#7dff9a');
      }
    },
    onDash(p) {
      song(p, G.inKey('s'));
      for (const q of G.alive()) {
        if (G.dist(q.x, q.y, p.x, p.y) < 70) G.buffPlayer(q, 'haste', R_(p, 'o_slide') ? 3.2 : 1.6);
      }
    },
    onDashEnd(p) {
      for (let i = 0; i < 6; i++) {
        const q = G.fire({ p, k: 'h_note', x: p.x, y: p.y - 4, a: (i / 6) * TAU, s: 170, life: 0.35, dmg: 6 });
        if (q) q.noProc = true;
      }
    },
  });
  icon('chorister', 'primary', px => {
    px(5, 2, 6, 2, '#62dfe4');
    px(5, 2, 1, 8, '#62dfe4');
    px(10, 2, 1, 7, '#62dfe4');
    px(2, 9, 4, 3, '#f8f6ff');
    px(7, 8, 4, 3, '#f8f6ff');
  });
  icon('chorister', 'a1', px => {
    for (const y of [3, 6, 9]) px(2, y, 10, 1, '#33909e');
    px(6, 3, 3, 8, '#7dff9a');
    px(3, 5, 9, 3, '#7dff9a');
    px(6, 3, 1, 8, '#c8ffd4');
    px(3, 5, 4, 1, '#c8ffd4');
  });
  icon('chorister', 'a2', px => {
    px.line(2, 7, 4, 3, '#ff9fc4');
    px.line(4, 3, 6, 11, '#ff9fc4');
    px.line(6, 11, 8, 2, '#fff');
    px.line(8, 2, 10, 10, '#ff9fc4');
    px.line(10, 10, 12, 6, '#cb5f96');
  });
  icon('chorister', 'ult', px => {
    px(6, 1, 2, 2, '#ffd860');
    px(5, 3, 4, 2, '#ffd860');
    px(4, 5, 6, 4, '#ffd860');
    px(3, 9, 8, 2, '#ffd860');
    px(5, 4, 1, 5, '#fff2b0');
    px(3, 10, 8, 1, '#bf8a32');
    px(6, 11, 2, 1, '#fff');
    px(1, 4, 1, 3, '#fff');
    px(12, 4, 1, 3, '#fff');
  });

  // ───────── Chorister ─────────
  M.h_choir = {
    update(m, p, dt) {
      if (!p) {
        m.life = 0;
        return;
      }
      const a = p.aim + Math.PI + (m.data.i - 1) * 0.95;
      const k = 1 - Math.exp(-8 * dt);
      m.x += (p.x + cos(a) * 26 - m.x) * k;
      m.y += (p.y + sin(a) * 20 - m.y) * k;
      m.aim = p.aim;
    },
    draw(c, m) {
      G.draw(c, 'h_chorister_idle', m.t * 3 + m.data.i, m.x, m.y - 2 + sin(m.t * 3 + m.data.i) * 2, {
        flip: cos(m.aim) < 0,
        alpha: 0.42 * Math.min(1, m.t * 3, m.life * 2),
      });
    },
    end(m) {
      G.castFx('h_puff', m.x, m.y, { cols: ['#62dfe4', '#f8f6ff'] });
    },
  };
  M.h_fork = {
    r: 6,
    update(m, p, dt) {
      if (!p) return;
      if ((m.next == null ? (m.next = 0.5) : m.next) <= m.t) {
        m.next += 0.5;
        const s = (m.s = (m.s || 0) + 1);
        const big = s % 4 === 0;
        G.nova(p, m.x, m.y, 44, 4.5 * (big ? 1.6 : 1), {
          fx: 'h_notes',
          color: '#ffd860',
          kb: big ? 80 : 20,
          status: big ? { stun: 0.4 } : { slow: 0.5 },
        });
        song(p, G.inKey('h', s & 3), m.x, m.y);
      }
    },
    draw(c, m) {
      shade(c, m, 10);
      G.draw(c, 'h_bigfork', 0, m.x + sin(G.time * 60) * 0.6, m.y, { alpha: m.life < 1 && (m.t * 10) & 1 ? 0.4 : 1 });
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 6, { n: 4 });
    },
  };
  const ghosts = (p, o) => {
    if (o.x != null || o.mul < 0.5) return;
    for (const m of mine(p, 'h_choir')) {
      G.later(p, 0.03 + m.data.i * 0.03, () =>
        G.heroVolley(p, { mul: 0.38, x: m.x, y: m.y - 5, big: o.big, ghost: 1 }),
      );
    }
  };
  {
    const v = C.chorister.volley;
    C.chorister.volley = function (p, o) {
      v.call(this, p, o);
      ghosts(p, o);
    };
  }
  const sung = V => {
    const volley = (p, o) => {
      V(p, { mul: 1, ...o, big: !!o.big, sfx: o.sfx || G.inKey('h', 1) });
      ghosts(p, o);
    };
    return {
      volley,
      fire(p) {
        sing(p, volley);
      },
    };
  };
  VI(
    'chorister',
    'fire',
    'hymn',
    {
      name: 'Low Hymn',
      desc: 'Sing from the chest: a wide wave of sound that passes through everyone close by. The fourth note rolls out in every direction.',
      ...sung((p, o) => {
        const q = at(p, o);
        song(p, o.sfx);
        ps(p, {
          shape: 'cone',
          ...q,
          ang: p.aim,
          len: (o.big ? 62 : 76) * reach(p),
          arc: o.big ? 6.28 : 1.15,
          dmg: (o.big ? 24 : 13) * o.mul,
          kb: o.big ? 110 : 40,
          vis: 'hum',
          big: o.big ? 1 : 0,
        });
        mark(p.id);
      }),
    },
    px => {
      px(2, 6, 2, 3, '#ff9fc4');
      for (let i = 0; i < 3; i++) {
        for (let a = -1; a <= 1; a += 0.25) {
          px(3 + cos(a) * (4 + i * 3), 7 + sin(a) * (4 + i * 3), 1, 1, i === 2 ? '#ffd860' : '#62dfe4');
        }
      }
    },
  );
  VI(
    'chorister',
    'fire',
    'solo',
    {
      name: 'Solo',
      desc: 'One held note that flies straight and passes through everyone. It does not leap, but it hits harder.',
      ...sung((p, o) =>
        volley(
          p,
          {
            k: 'h_solo',
            s: o.big ? 230 : 260,
            life: 0.9,
            dmg: o.big ? 26 : 13,
            pierce: 3,
            kb: o.big ? 90 : 30,
            sx: o.big ? 1.4 : 1,
            r: o.big ? 8 : 6,
            sfx: o.sfx,
          },
          { mul: o.mul, x: o.x, y: o.y, m: 13, spread: 0.2 },
        ),
      ),
    },
    px => {
      px.disc(8, 7, 4, '#2c7f9e');
      px(9, 2, 1, 7, '#fff');
      px(10, 3, 2, 2, '#fff');
      px(6, 8, 4, 3, '#fff');
      px(1, 5, 3, 1, '#62dfe4');
      px(1, 9, 3, 1, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'a1',
    'lullaby',
    {
      name: 'Lullaby',
      desc: 'Sing a patch of the room to sleep: a long stun, then sluggishness. Heals you 1 if you have Harmony to spend.',
      cd: 10,
      aim: p => ({ shape: 'circle', r: 46 * reach(p), range: 140, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 140, 70);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 46 * reach(p),
          delay: 0.25,
          dmg: 26,
          status: { stun: 2, slow: 5 },
          vis: 'sleep',
        });
        if (p.data.harm >= 1 && p.hp < p.maxHp) {
          p.data.harm -= 1;
          G.healPlayer(p, 1);
        }
        song(p, G.inKey('a'));
      },
    },
    px => {
      px.disc(6, 7, 4.4, '#ffe9a0');
      px.disc(8, 5, 4, '#1c3450');
      px(8, 3, 3, 1, '#fff');
      px(9, 4, 1, 1, '#fff');
      px(8, 5, 3, 1, '#fff');
      px(11, 8, 2, 1, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'a1',
    'march',
    {
      name: 'Marching Song',
      desc: 'Everyone near you gains +30% damage and Haste for 3s, plus 1.5s for each Harmony spent.',
      cd: 14,
      aim: { shape: 'circle', r: 120, range: 0 },
      use(p) {
        const h = Math.floor(p.data.harm || 0);
        const d = 3 + h * 1.5;
        p.data.harm = (p.data.harm || 0) - h;
        for (const q of G.alive()) {
          if (G.dist(q.x, q.y, p.x, p.y) < 125) {
            G.buffPlayer(q, 'might', d);
            G.buffPlayer(q, 'haste', d);
          }
        }
        G.castFx('h_notes', p.x, p.y, { n: 12, r: 120, color: '#ff8a5a' });
        song(p, G.inKey('e'));
      },
    },
    px => {
      px(3, 2, 1, 11, '#bf8a32');
      px(4, 2, 7, 5, '#ff8a5a');
      px(4, 2, 7, 1, '#ffd0b0');
      px(6, 3, 1, 3, '#fff');
      px(6, 3, 3, 1, '#fff');
      px(5, 5, 2, 1, '#fff');
    },
  );
  VI(
    'chorister',
    'a2',
    'highc',
    {
      name: 'High C',
      desc: 'One perfect note down a line. Bullets in its path shatter, and foes reel.',
      cd: 7,
      aim: { shape: 'line', len: 180, w: 20, range: 0 },
      use(p) {
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y - 3,
          ang: p.aim,
          len: 180,
          w: 20,
          dmg: 36,
          kb: 140,
          status: { stun: 1 },
          vis: 'highc',
        });
        for (let d = 15; d < 180; d += 28) G.clearBullets(p.x + cos(p.aim) * d, p.y + sin(p.aim) * d, 17);
        song(p, G.tune(2, 0).sfx(1));
        G.shake(2);
      },
    },
    px => {
      px.line(1, 12, 12, 1, '#cb5f96', 4);
      px.line(1, 12, 12, 1, '#ff9fc4', 2);
      px.line(2, 11, 12, 1, '#fff');
      px(3, 3, 2, 2, '#62dfe4');
      px(10, 9, 2, 2, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'a2',
    'fork',
    {
      name: 'Tuning Fork',
      desc: 'Plant a fork that rings twice a second for 9s, hurting and slowing whatever is near.',
      cd: 12,
      aim: { shape: 'circle', r: 44, range: 120 },
      use(p) {
        const t = G.aimPoint(p, 120, 50);
        const q = landing(p, t.x, t.y);
        for (const m of mine(p, 'h_fork')) G.delMinion(m);
        G.addMinion(p, 'h_fork', q.x, q.y, 9);
        song(p, G.inKey('h', 0), q.x, q.y);
      },
    },
    px => {
      px(4, 1, 2, 7, '#ffd860');
      px(8, 1, 2, 7, '#bf8a32');
      px(4, 7, 6, 2, '#ffd860');
      px(6, 9, 2, 4, '#bf8a32');
      px(1, 3, 1, 4, '#62dfe4');
      px(12, 3, 1, 4, '#62dfe4');
    },
  );
  VI(
    'chorister',
    'ult',
    'requiem',
    {
      name: 'Requiem',
      desc: 'For 6s the song pours out of you: foes near you are worn down, and allies near you heal 1 every 2s.',
      aim: self(92),
      use(p) {
        const r = 92 * reach(p);
        const f = 'p' + p.id;
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          active: 6,
          tick: 0.4,
          dmg: 17,
          kb: 0,
          status: { slow: 0.6 },
          follow: f,
          vis: 'requiem',
          isUlt: 1,
        });
        G.strike({
          team: 'a',
          pid: p.id,
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          active: 5.9,
          tick: 2,
          heal: 1,
          follow: f,
          style: 'none',
        });
        song(p, G.inKey('e'));
        ultLock(p, 6);
      },
    },
    px => {
      px.disc(7, 7, 5.6, '#2c7f9e');
      px.disc(7, 7, 4.2, '#1c3450');
      px(6, 3, 2, 8, '#ffd860');
      px(4, 5, 6, 2, '#ffd860');
    },
  );
  VI(
    'chorister',
    'ult',
    'choir',
    {
      name: 'The Whole Choir',
      desc: 'Three drowned choristers stand behind you for 9s and repeat every note you sing.',
      use(p) {
        for (const m of mine(p, 'h_choir')) G.delMinion(m);
        for (let i = 0; i < 3; i++) G.addMinion(p, 'h_choir', p.x, p.y, 9, { i });
        G.castFx('h_notes', p.x, p.y, { n: 12, r: 60 });
        G.clearBullets(p.x, p.y, 70);
        song(p, G.inKey('e'));
        ultLock(p, 7);
      },
    },
    px => {
      for (const [x, y, h] of [
        [2, 4, '#8088c8'],
        [9, 4, '#8088c8'],
        [5, 2, '#f8f6ff'],
      ]) {
        px(x, y, 3, 3, '#ff9fc4');
        px(x, y + 3, 3, 6, h);
        px(x + 1, y + 1, 1, 1, '#4a1c20');
      }
    },
  );
  port('chorister', ['#12243a', '#1f4260', '#34708c'], (px, P) => {
    px.ell(16, 35, 14, 9, P.W);
    px.ell(14, 35, 12, 9, P.w);
    px(14, 26, 5, 6, P.c);
    px(17, 26, 2, 6, P.C);
    px(9, 25, 14, 2, P.g);
    px(16, 26, 7, 1, P.G);
    px(6, 29, 2, 3, P.v);
    px(24, 29, 2, 3, P.v);
    px.disc(16, 15, 10.6, P.H);
    px.disc(15, 14, 10, P.h);
    px(5, 14, 5, 11, P.h);
    px(22, 14, 5, 11, P.H);
    px.ell(16, 18, 7, 7, P.F);
    px.ell(15, 18, 7, 7, P.f);
    px(8, 9, 15, 5, P.h);
    px(8, 13, 4, 2, P.h);
    px(10, 6, 7, 1, '#ffd0e2');
    px(10, 18, 4, 1, P.e);
    px(18, 18, 4, 1, P.e);
    px(10, 19, 1, 1, P.e);
    px(21, 19, 1, 1, P.e);
    px(11, 17, 2, 1, P.e);
    px(19, 17, 2, 1, P.e);
    px(10, 21, 2, 1, '#e07a7a');
    px(20, 21, 2, 1, '#e07a7a');
    px(14, 21, 4, 3, '#4a1c20');
    px(15, 23, 2, 1, '#e07a7a');
    px(15, 19, 2, 1, P.F);
    px(9, 1, 2, 7, P.g);
    px(20, 1, 2, 7, P.G);
    px(9, 7, 13, 2, P.g);
    px(16, 8, 6, 1, P.G);
    px(14, 6, 3, 4, P.c);
    px(14, 6, 1, 2, '#fff');
    px(9, 1, 1, 2, '#fff');
    px(27, 8, 1, 6, '#fff');
    px(25, 13, 3, 2, '#fff');
    px(28, 9, 1, 2, '#fff');
    px(3, 5, 1, 5, P.c);
    px(1, 9, 3, 2, P.c);
  });

  // used by the other files of this group
  Object.assign(kit, { song });
}
