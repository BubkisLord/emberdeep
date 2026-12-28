// The Werewolf — Garrow. Four swings of the claws, a bite that finishes what they start, and a moon that fills
// faster the longer he keeps hitting. When it is full he is a wolf for a while, with his own swings and his own bite.
'use strict';
{
  const { W, M, C, FX, VIS, def, VI, at, wpn, rate, reach, fired, self, ps, R_, ultLock, fnPart, plot, COL } = G.forge;
  const { more } = G.kits.heroes;
  const TAU = Math.PI * 2;
  const { sin, cos, round, min, max } = Math;

  Object.assign(COL, { werewolf: '#e0d6c0' });
  const MOON = ['#fff8e0', '#e8e0c4', '#b8b4a8', '#5a5870'];
  const BLOOD = ['#fff', '#ffd6c8', '#e8604a', '#8a1e26'];
  const lv = (p, id) => G.lvOf(p, id);

  // ═════════ the wolf ═════════
  const wolf = p => (p.buffs || {}).wolf > 0;
  const crookOf = p => !!(p.meta && p.meta.load && p.meta.load.fire === 'crook');
  const FORM = 10;
  G.buffs.wolf = {
    name: 'Full Moon',
    color: '#e8e0c4',
    mul: { speed: 1.2, rate: 1.08 },
    stats: { armor: 0.3 },
    tick(p) {
      if (R_(p, 'g_hide')) p.stats.armor = max(p.stats.armor, 0.5);
    },
    end(p) {
      if (!p.local) return;
      p.data.wx = 0;
      p.data.blood = 0;
      G.castFx('h_unwolf', round(p.x), round(p.y), {});
      G.castSfx('wind', p.x, p.y);
    },
  };
  // the hunting streak: every hit within a moment of the last adds one, a pause loses it all
  const gapOf = p => (R_(p, 'g_moon') ? 1.8 : 1.2);
  const streak = p => {
    const D = p.data;
    return G.time - (D.stT || -9) < gapOf(p) ? D.st || 0 : 0;
  };
  const STMAX = 10;
  const addStreak = (p, n) => {
    const D = p.data;
    D.st = min(STMAX, streak(p) + n);
    D.stT = G.time;
  };
  /** torn foes take a bite far harder. The finisher tears, and so do a few other things */
  const torn = (p, e) => (p.data.torn || {})[e.id] > G.time;
  const tear = (p, e, s = 2.5) => {
    const T = (p.data.torn = p.data.torn || {});
    if (!(T[e.id] > G.time)) G.castFx('h_torn', round(e.x), round(e.y - e.r), { r: e.r });
    T[e.id] = G.time + s;
  };
  const moon = (p, n) => {
    if ((p.data.ultLock || 0) > 0) return;
    p.ult = min(100, p.ult + n * p.stats.ultGain);
  };

  // ═════════ visuals (every machine) ═════════
  const SWING = {}; // pid -> G.time of his last swing, so the wolf can show his teeth
  /** three claw marks side by side. s.dir: which way they sweep; s.big: the finisher; s.straight: a raking lunge */
  VIS.clawslash = s => {
    SWING[s.pid] = { t: G.time, bite: 0 };
    const { x, y, len, ang } = s;
    const arc = s.arc || 1.6;
    const dir = s.dir || 1;
    const fat = s.big ? 2 : 1;
    const cols = s.wolf ? ['#fff', '#fff0d0', '#e8604a', '#6a1420'] : ['#fff', '#f0ecf8', '#b8b4d0', '#5a5880'];
    const life = s.big ? 0.24 : 0.17;
    fnPart(life, (c, q) => {
      const k = q.t / q.life;
      const head = min(1, k * 2.6);
      const tail = max(0, k * 1.8 - 0.75);
      for (let n = 0; n < 3; n++) {
        if (s.straight) {
          // three straight rakes along the lunge, staggered
          const off = (n - 1) * 5;
          const L0 = len * tail;
          const L1 = len * head;
          for (let d = L0; d < L1; d++) {
            const u = d / len;
            const th = round(fat * (1 + (u > 0.2 && u < 0.85 ? 1 : 0)));
            for (let t = 0; t < th; t++) {
              plot(
                c,
                x + cos(ang) * d - sin(ang) * (off + t),
                y + sin(ang) * d + cos(ang) * (off + t),
                1,
                cols[min(3, (t ? 2 : u < 0.5 ? 1 : 0) + (k > 0.6 ? 1 : 0))],
              );
            }
          }
          continue;
        }
        const R = len - n * 4;
        const N = Math.ceil(arc * R * 1.2);
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          if (u > head || u < tail) continue;
          // each mark is a crescent: thin at both ends, fat in the middle, the outer one longest
          const lag = n * 0.06;
          if (u < lag) continue;
          const a = ang + (u - 0.5) * arc * dir;
          const th = round(fat * (1 + 2 * sin(((u - lag) / (1 - lag)) * Math.PI)) * (1 - k * 0.4));
          for (let r = 0; r < th; r++) {
            plot(
              c,
              x + cos(a) * (R - r),
              y + sin(a) * (R - r) * 0.9,
              1,
              cols[r === 0 ? 0 : r < th - 1 ? 1 : 2 + (k > 0.5)],
            );
          }
        }
      }
    });
  };
  /** the full turn of the wolf: claws all the way round */
  VIS.clawspin = s => {
    SWING[s.pid] = { t: G.time, bite: 0 };
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      for (let n = 0; n < 3; n++) {
        const R = s.r - n * 5;
        const from = k * TAU * 1.1 - 2.4 + n * 0.3;
        for (let i = 0; i < 40; i++) {
          const a = from + (i / 40) * 2.4;
          const th = round(1 + 2 * sin((i / 40) * Math.PI));
          for (let r = 0; r < th; r++)
            plot(c, s.x + cos(a) * (R - r), s.y + sin(a) * (R - r) * 0.85, 1, BLOOD[r ? 2 : 1]);
        }
      }
    });
  };
  FX.h_bite = (x, y, o) => {
    if (o.pid) SWING[o.pid] = { t: G.time, bite: 1 };
    const big = o.big;
    const w = big ? 9 : 6;
    fnPart(0.22, (c, q) => {
      const k = q.t / q.life;
      const g = max(0, 1 - k * 3) * w; // jaws close fast, then hold
      for (const s of [-1, 1]) {
        const Y = y + s * (2 + g);
        for (let i = -w; i <= w; i += 3) {
          // a row of teeth, the long ones at the front
          const h = 2 + (Math.abs(i) < w / 2 ? 2 : 1) + (big ? 1 : 0);
          for (let t = 0; t < h; t++) plot(c, x + i, Y - s * t, 1, t ? MOON[1] : MOON[0]);
        }
      }
      if (k > 0.3 && k < 0.5) G.burst(x, y, big ? 8 : 4, ['#e8604a', '#8a1e26'], 60, 0.3);
    });
  };
  FX.h_torn = (x, y, o) => {
    for (let i = 0; i < 3; i++) {
      G.part({ x: x - 4 + i * 4, y: y - 2, vy: -10, life: 0.5, col: '#e8604a', size: 1 });
    }
    G.float(x, y - 6, 'TORN', '#e8604a');
  };
  FX.h_howl = (x, y, o) => {
    const r = o.r || 90;
    for (let i = 0; i < 3; i++) {
      G.part({
        x,
        y: y - 8,
        shape: 'ring',
        r0: 6 + i * 8,
        r1: r,
        life: 0.45 + i * 0.12,
        col: i ? '#b8b4d0' : '#e8e0c4',
        size: 2 - (i > 1),
      });
    }
  };
  FX.h_moonturn = (x, y) => {
    G.part({ x, y: y - 10, shape: 'ring', r0: 4, r1: 74, life: 0.5, col: '#fff8e0', size: 3 });
    G.part({ x, y: y - 10, shape: 'ring', r0: 2, r1: 50, life: 0.6, col: '#e8604a', size: 2 });
    G.burst(x, y - 10, 26, MOON, 150, 0.6);
    G.burst(x, y - 6, 14, ['#5a4a3a', '#8a7058', '#c8a880'], 90, 0.5, { size: 2 });
  };
  FX.h_unwolf = (x, y) => G.burst(x, y - 8, 16, ['#5a4a3a', '#8a7058', '#c8a880', '#e8e0c4'], 60, 0.6, { size: 2 });

  // ═════════ his hands (human), his crook (a variant) ═════════
  W.werewolf = (c, p, x, y, a, s, age, o) => {
    if (o.dash || wolf(p)) return;
    const crook = crookOf(p);
    const k = age < 0.18 ? sin((age / 0.18) * Math.PI) : 0;
    const side = (SWING[p.id] && SWING[p.id].n) || 1;
    if (crook) {
      const ra = a + (p.face || 1) * (0.5 - k * 1.2) * side;
      if (s === 'under' || s === 'front')
        wpn(c, 'crook', 0, x + cos(ra) * (3 + k * 8), y + 1 + sin(ra) * 3, ra, { flash: o.flash });
      return;
    }
    if (s === 'under') return;
    const r = 5 + k * 9;
    const ra = a + side * 0.25 * (1 - k);
    wpn(c, 'claw', 0, x + cos(ra) * r, y + 2 + sin(ra) * r * 0.8, ra, { flash: o.flash });
  };

  // ═════════ the swings ═════════
  // he: rake, backhand, lunge, rend. The wolf: the same four, bigger, and the last goes all the way round
  const HUMAN = [
    { len: 30, arc: 1.7, dmg: 9, kb: 16, dir: 1, cd: 0.21 },
    { len: 34, arc: 2.1, dmg: 10, kb: 22, dir: -1, cd: 0.24 },
    { len: 50, w: 15, dmg: 13, kb: 60, lunge: 18, cd: 0.3 },
    { len: 44, arc: 2.6, dmg: 26, kb: 140, dir: 1, cd: 0.5, fin: 1 },
  ];
  const CROOK = [
    { len: 52, arc: 1.1, dmg: 11, kb: 20, dir: 1, cd: 0.28 },
    { len: 56, arc: 1.3, dmg: 12, kb: 24, dir: -1, cd: 0.3 },
    { len: 66, w: 14, dmg: 15, kb: 40, lunge: 10, cd: 0.36 },
    { len: 58, arc: 1.9, dmg: 28, kb: -170, dir: 1, cd: 0.56, fin: 1 },
  ];
  const WOLF = [
    { len: 40, arc: 2.0, dmg: 14, kb: 30, dir: 1, cd: 0.19 },
    { len: 44, arc: 2.3, dmg: 15, kb: 34, dir: -1, cd: 0.21 },
    { len: 64, w: 20, dmg: 19, kb: 90, lunge: 30, cd: 0.27 },
    { r: 50, dmg: 36, kb: 170, cd: 0.46, fin: 1, spin: 1 },
  ];
  const setFor = p => (wolf(p) ? WOLF : crookOf(p) ? CROOK : HUMAN);
  const swing = (p, step, o = {}) => {
    const S = setFor(p)[step - 1];
    const q = at(p, o);
    const mul = (o.mul || 1) * more(p) * (wolf(p) && p.data.blood ? 1.25 : 1);
    const W2 = wolf(p);
    const fin = S.fin && !(o.mul < 1);
    const tears = fin || p.data.blood || (S.lunge && R_(p, 'g_rake'));
    if (S.lunge && !(o.mul < 1) && o.x == null) G.blinkTo(p, p.aim, S.lunge);
    let spec;
    if (S.spin) {
      spec = { shape: 'circle', x: p.x, y: p.y - 4, r: S.r * reach(p), vis: 'clawspin', sfx: 'heavySlash' };
    } else if (S.lunge) {
      spec = {
        shape: 'line',
        ...at(p, {}),
        ang: p.aim,
        len: S.len * reach(p),
        w: S.w,
        straight: 1,
        vis: 'clawslash',
        sfx: 'slash',
      };
    } else {
      spec = {
        shape: 'cone',
        ...q,
        ang: p.aim,
        len: S.len * reach(p),
        arc: S.arc,
        dir: S.dir,
        big: fin ? 1 : 0,
        vis: 'clawslash',
        sfx: fin ? 'heavySlash' : 'slash',
      };
    }
    Object.assign(spec, { dmg: S.dmg * mul, kb: S.kb, wolf: W2 ? 1 : 0 });
    ps(p, spec);
    if (tears) for (const e of struck(spec)) tear(p, e);
    SWING[p.id] = { t: G.time, n: S.dir || 1 };
  };
  /** the foes a swing lands on, worked out on the spot so the swing can tear them */
  const struck = spec =>
    G.enemyList.filter(e => !e.dead && !(e.flags & 32) && !(e.spawnT > 0) && G.inStrike(spec, e.x, e.y, e.r));
  const nextStep = (p, loop = 4) => {
    const D = p.data;
    D.combo = G.time - (D.comboT || -9) > 0.8 ? 1 : (D.combo % loop) + 1;
    D.comboT = G.time;
    return D.combo;
  };
  /** the next swing will be the finisher (after a pounce) */
  const primeRend = p => {
    p.data.combo = 3;
    p.data.comboT = G.time;
  };

  // ═════════ the bite ═════════
  const BITE = { len: 46, dmg: 22, cd: 3.5 };
  const SAVAGE = { len: 84, dmg: 30, cd: 1.6 };
  const bite = p => {
    const B = wolf(p) ? SAVAGE : BITE;
    const reachB = B.len * reach(p);
    const t = G.aimPoint(p, reachB + 20, 30);
    let e = t.e && G.dist(p.x, p.y, t.e.x, t.e.y) < reachB + t.e.r + 20 ? t.e : null;
    if (!e) {
      const n = G.nearEnemy(p.x, p.y, reachB + 10);
      if (n && Math.abs(G.angDiff(p.aim, G.ang(p.x, p.y, n.x, n.y))) < 1) e = n;
    }
    if (!e) {
      G.blinkTo(p, p.aim, 22);
      G.castFx('h_bite', round(p.x + cos(p.aim) * 12), round(p.y - 6 + sin(p.aim) * 10), { pid: p.id });
      G.castSfx('crack', p.x, p.y);
      return;
    }
    const a = G.ang(p.x, p.y, e.x, e.y);
    const gap = G.dist(p.x, p.y, e.x, e.y) - e.r - 8;
    if (gap > 0) G.blinkTo(p, a, gap);
    p.face = cos(a) < 0 ? -1 : 1;
    const T = torn(p, e);
    const k = (T ? 2.2 : 1) * (R_(p, 'g_teeth') ? 1.3 : 1) * more(p) * (wolf(p) && p.data.blood ? 1.25 : 1);
    const st = T ? { stun: wolf(p) ? 1 : 0.6 } : wolf(p) ? { stun: 0.5 } : undefined;
    G.damageEnemy(e, B.dmg * k, { p, kb: 40, ang: a, status: st });
    if (wolf(p)) {
      // the wolf shakes what it holds
      for (let i = 1; i <= 2; i++)
        G.later(p, i * 0.12, () => !e.dead && G.damageEnemy(e, B.dmg * 0.25 * k, { p, ang: a }));
    }
    if (T) {
      delete p.data.torn[e.id];
      moon(p, 9);
      addStreak(p, 2);
      if (lv(p, 'wolfsbane')) {
        const s = lv(p, 'wolfsbane') >= 2 ? 1.5 : 1;
        p.cd.a1 = max(0, p.cd.a1 - s);
        p.cd.a2 = max(0, p.cd.a2 - s);
        if (lv(p, 'wolfsbane') >= 3) moon(p, 4);
      }
      if (R_(p, 'g_alpha')) {
        for (const f of G.enemiesIn(e.x, e.y, 56)) if (f !== e) tear(p, f);
      }
      G.float(p.x, p.y - 26, 'MAULED', '#e8604a');
    } else moon(p, 1.5);
    G.castFx('h_bite', round((p.x + e.x) / 2), round((p.y + e.y) / 2 - 6), { pid: p.id, big: T ? 1 : 0 });
    G.castSfx(T ? 'killblow' : 'crack', e.x, e.y);
    if (T) G.shake(3);
  };

  // ═════════ his pack (an ultimate variant) ═════════
  M.h_wolfkin = {
    r: 6,
    update(m, p, dt) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      if (m.t < 0.3) return;
      let e = m.tgt && G.enemy(m.tgt);
      if (!e || e.dead || e.flags & 32 || G.frame % 40 === (m.data.s || 0) * 7) {
        e = G.nearEnemy(m.x, m.y, 220);
        m.tgt = e ? e.id : 0;
      }
      const s = m.data.s || 0;
      const T = e || { x: p.x + cos(s * 2.1) * 24, y: p.y + sin(s * 2.1) * 18, r: 0 };
      const d = G.dist(m.x, m.y, T.x, T.y);
      const a = G.ang(m.x, m.y, T.x, T.y);
      m.aim = a;
      if (d > 300) {
        m.x = p.x;
        m.y = p.y;
      }
      m.moving = d > (e ? e.r + 8 : 8);
      if (m.moving) G.move(m, cos(a) * 118 * dt, sin(a) * 118 * dt, 3, true);
      m.cd = (m.cd == null ? 0.2 : m.cd) - dt;
      if (e && !m.moving && m.cd <= 0) {
        m.cd = 0.55;
        m.hitT = G.time;
        const hard = torn(p, e);
        G.damageEnemy(e, (hard ? 16 : 8) * more(p), { p, noHook: true, kb: 16, ang: a, ult: false });
        if (G.R.chance(0.3)) tear(p, e);
        G.castFx('h_bite', round(e.x), round(e.y - 4), {});
      }
    },
    draw(c, m) {
      const L = m.life < 1 && (m.t * 10) & 1;
      G.draw(c, 'h_wolfkin', m.moving ? m.t * 12 : 0, m.x, m.y, { flip: cos(m.aim || 0) < 0, alpha: L ? 0.5 : 1 });
    },
  };

  // ═════════ Garrow ═════════
  def('werewolf', {
    name: 'Werewolf',
    title: 'Bitten on the Moor',
    botRange: 34,
    stats: { maxHp: 12, speed: 80, ultGain: 0.55 },
    blurb:
      "A shepherd who went out after a lost ewe and came home three days later with someone else's teeth. Keeps the wolf on a short chain. Lets it off when the moon is full.",
    primary: {
      name: 'Claws',
      desc: 'Four swings that run together: a rake, a backhand, a lunge, then Rend, a wide tearing blow. Rend leaves foes torn for a bite.',
      pace: 0.31,
    },
    passive: {
      name: 'Bloodlust',
      desc: 'Every hit that comes soon after the last adds to your streak, up to 10. The higher it runs, the faster the moon fills: from half as fast as anyone else to half as fast again. Stop hitting and it is gone.',
    },
    dashDur: 0.16,
    dashMul: 1.6,
    dashDesc: 'Lope: a low quick run.',
    volley(p, o) {
      swing(p, o.step || p.data.combo || 1, o);
    },
    fire(p) {
      const n = nextStep(p);
      p.cd.fire = setFor(p)[n - 1].cd / rate(p);
      swing(p, n);
      fired(p);
    },
    alt: {
      name: 'Bite',
      desc: 'Lunge in and bite the foe in front of you. A torn foe takes more than twice as much, is stunned, and fills the moon. As a wolf: Savage Bite, longer, every 1.6s, and it shakes what it catches.',
      cd: BITE.cd,
      when: (p, d) => d < 60,
      use(p) {
        bite(p);
        if (wolf(p)) p.cd.alt = SAVAGE.cd;
        fired(p);
      },
    },
    a1: {
      name: 'Howl',
      desc: 'Foes around you are knocked back, slowed and stunned for a moment, allies near you get Haste for 3s, and your streak jumps by 4. As a wolf it reaches further, stuns longer and gives allies Might too.',
      cd: 10,
      aim: p => self(wolf(p) ? 130 : 90)(p),
      use(p) {
        const r = (wolf(p) ? 130 : 90) * reach(p);
        G.nova(p, p.x, p.y, r, 8 * more(p), {
          status: { slow: 2, stun: wolf(p) ? 1 : 0.5 },
          kb: 110,
          color: '#e8e0c4',
          sfx: 'bossRoar',
        });
        for (const q of G.alive()) {
          if (G.dist(q.x, q.y, p.x, p.y) < 140) {
            G.buffPlayer(q, 'haste', 3);
            if (wolf(p)) G.buffPlayer(q, 'might', 4);
          }
        }
        addStreak(p, 4);
        G.castFx('h_howl', round(p.x), round(p.y), { r });
      },
    },
    a2: {
      name: 'Pounce',
      desc: 'Leap to where you aim, untouchable in the air, and land in a ring of claws. Your next swing is Rend. As a wolf it reaches further and is ready again sooner.',
      cd: 6,
      aim: p => ({ shape: 'line', len: wolf(p) ? 140 : 100, w: 18, range: 0 }),
      use(p) {
        const W2 = wolf(p);
        p.iframes = max(p.iframes, 0.35);
        G.blinkTo(p, p.aim, W2 ? 140 : 100);
        G.later(p, 0.05, () => {
          const hit = G.enemiesIn(p.x, p.y, (W2 ? 42 : 34) * reach(p));
          G.nova(p, p.x, p.y, (W2 ? 42 : 34) * reach(p), (W2 ? 30 : 20) * more(p), {
            color: '#e8e0c4',
            status: { slow: 1 },
            kb: 80,
            sfx: 'stomp',
          });
          if (R_(p, 'g_pounce')) for (const e of hit) tear(p, e);
        });
        primeRend(p);
        if (W2) G.later(p, 0, () => (p.cd.a2 = min(p.cd.a2, 3)));
      },
    },
    ult: {
      name: 'Full Moon',
      desc: 'Become the wolf for 10s: faster, tougher, with bigger swings, a spinning Rend and Savage Bite in place of Bite. You come out of it with a roar that throws foes back. Kills add time, up to 4s more.',
      aim: self(70),
      use(p) {
        transform(p, FORM + (R_(p, 'g_long') ? 3 : 0));
      },
    },
    onHit(p, d, e, o) {
      if (o.noHook) return d;
      addStreak(p, p.data.preyId === e.id && G.time < p.data.preyT ? 2 : 1);
      // the moon fills on top of the usual: up to 1.8 times as fast with a full streak
      const n = streak(p);
      const k = 0.18 * n * (R_(p, 'g_feral') ? 1.5 : 1);
      moon(p, ((d * 0.16 * k) / G.scale().hp) * (1 + 0.8 * (G.players.length - 1)));
      let m = d;
      if (p.data.preyId === e.id && G.time < p.data.preyT) m *= 1.3;
      if (R_(p, 'g_feral')) m *= wolf(p) ? 1.3 : 0.8;
      return m;
    },
    onKill(p) {
      if (!wolf(p)) return;
      const D = p.data;
      const add = (R_(p, 'g_long') ? 1 : 0.6) * (lv(p, 'moonlocket') >= 3 ? 2 : 1);
      if ((D.wx || 0) + add > 4) return;
      D.wx = (D.wx || 0) + add;
      p.buffs.wolf += add;
      D.ultLock = (D.ultLock || 0) + add;
    },
    onDash(p) {
      if (wolf(p)) G.castFx('spark', p.x, p.y, { color: '#e8e0c4' });
    },
  });
  /** the turn: a burst, the bullets around him gone, and ten seconds of wolf */
  const transform = (p, sec) => {
    const D = p.data;
    D.wx = 0;
    D.blood = 0;
    G.buffPlayer(p, 'wolf', sec);
    G.nova(p, p.x, p.y, 70 * reach(p) * (lv(p, 'moonlocket') >= 2 ? 1.5 : 1), 40 * more(p), {
      kb: 200,
      color: '#e8e0c4',
      sfx: 'bossRoar',
      ult: false,
    });
    G.clearBullets(p.x, p.y, 60);
    G.castFx('h_moonturn', round(p.x), round(p.y), {});
    G.shake(5);
    ultLock(p, sec);
    if (R_(p, 'g_alpha')) {
      for (const q of G.alive()) if (q !== p && G.dist(q.x, q.y, p.x, p.y) < 160) G.buffPlayer(q, 'might', 6);
    }
    if (lv(p, 'moonlocket')) addStreak(p, STMAX);
  };
  G.werewolf = { wolf, torn, tear, streak, transform };

  // ═════════ his look: the man, the wolf, and the moon over him ═════════
  {
    const base = C.werewolf.draw;
    C.werewolf.draw = (c, p, x, y, o = {}) => {
      if (!wolf(p) || o.rot) {
        base(c, p, x, y, o);
      } else {
        const op = { flip: (p.face || 1) < 0, flash: o.flash };
        if (o.alpha != null) op.alpha = o.alpha;
        if (o.dash) {
          const da = p.dashAng;
          op.flip = p.local && da != null ? cos(da) < 0 : op.flip;
          G.draw(c, 'h_werewolf_wolf_dash', G.time * 14, x, y, op);
        } else {
          const S = SWING[p.id];
          const age = S ? G.time - S.t : 9;
          if (age < 0.2) {
            G.draw(c, 'h_werewolf_wolf_bite', S.bite ? 1 : 0, x, y, { ...op, flip: cos(p.aim || 0) < 0 });
          } else G.draw(c, 'h_werewolf_wolf_' + (p.moving ? 'run' : 'idle'), p.moving ? p.at * 12 : p.at * 2, x, y, op);
        }
        if (G.frame % 10 === 0 && !o.alpha && !o.ghost) {
          G.part({ x: x + G.R.range(-8, 8), y: y - 14, vy: -14, life: 0.5, col: '#e8e0c4', size: 1 });
        }
        return;
      }
      // the moon over him fills as the ultimate does
      if (o.alpha == null && !o.ghost && !o.rot && p.ult > 0 && (p.local || G.players.length > 1)) {
        drawMoon(c, x, y - 34, p.ult / 100, p.local ? streak(p) / STMAX : 0);
      }
    };
  }
  /** a small moon, waxing from the left as the ultimate fills; full, it glows. Red ticks under it count his streak */
  const drawMoon = (c, x, y, k, s) => {
    const P = G.pen(c);
    const R = 3;
    const X = round(x);
    const Y = round(y);
    for (let dy = -R; dy <= R; dy++) {
      const w = Math.floor(Math.sqrt(R * R + 0.6 - dy * dy));
      for (let dx = -w; dx <= w; dx++) {
        // lit where the terminator has passed: it sweeps from left to right as k grows
        const u = (dx + w + 0.5) / (2 * w + 1);
        P(X + dx, Y + dy, 1, 1, u < k ? (dx < 0 && dy < 0 ? MOON[0] : MOON[1]) : '#2a2838');
      }
    }
    P(X - R - 1, Y - 1, 1, 3, '#0e0b12');
    P(X + R + 1, Y - 1, 1, 3, '#0e0b12');
    P(X - 1, Y - R - 1, 3, 1, '#0e0b12');
    P(X - 1, Y + R + 1, 3, 1, '#0e0b12');
    if (k >= 1) G.glow(c, X, Y, 10, '#fff8e0', 0.25 + 0.1 * sin(G.time * 6));
    const n = round(s * 5);
    for (let i = 0; i < n; i++) P(X - 4 + i * 2, Y + R + 3, 1, 2, '#e8604a');
  };

  // ═════════ variants ═════════
  VI('werewolf', 'fire', 'crook', {
    name: "Shepherd's Crook",
    desc: 'Swing the old crook instead: further, a little slower and harder, and its Rend hooks foes in towards you. The wolf still uses its claws.',
    pace: 0.37,
    volley(p, o) {
      swing(p, o.step || p.data.combo || 1, o);
    },
    fire(p) {
      const n = nextStep(p);
      p.cd.fire = setFor(p)[n - 1].cd / rate(p);
      swing(p, n);
      fired(p);
    },
  });
  VI('werewolf', 'fire', 'frenzy', {
    name: 'Frenzy',
    desc: 'Two quick rakes, over and over, with no finisher. Each hit of your streak makes the next come faster, up to 60% faster. Every eighth hit in a row tears.',
    pace: 0.2,
    volley(p, o) {
      const D = p.data;
      const n = (D.fz = ((D.fz || 0) % 2) + 1);
      const W2 = wolf(p);
      const spec = {
        shape: 'cone',
        ...at(p, o),
        ang: p.aim,
        len: (W2 ? 40 : 30) * reach(p),
        arc: 1.8,
        dmg: (W2 ? 12 : 8) * (o.mul || 1) * more(p),
        kb: 12,
        dir: n === 1 ? 1 : -1,
        wolf: W2 ? 1 : 0,
        vis: 'clawslash',
        sfx: 'slash',
      };
      ps(p, spec);
      for (const e of struck(spec)) {
        if (streak(p) >= 7 && (D.fzT = (D.fzT || 0) + 1) % 8 === 0) tear(p, e);
      }
      SWING[p.id] = { t: G.time, n: n === 1 ? 1 : -1 };
    },
    fire(p) {
      p.cd.fire = 0.21 / (1 + 0.06 * streak(p)) / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
  });
  VI('werewolf', 'a1', 'scent', {
    name: 'Scent of Blood',
    desc: 'Pick out the most hurt foe near you for 8s: it takes 30% more from you, every hit on it counts twice towards your streak, and it is torn.',
    cd: 9,
    aim: self(160),
    use(p) {
      let b = null;
      for (const e of G.enemiesIn(p.x, p.y, 160 * reach(p))) {
        if (!b || e.hp / e.maxHp < b.hp / b.maxHp) b = e;
      }
      if (!b) {
        G.float(p.x, p.y - 20, 'NOTHING NEAR', '#e8e0c4');
        return false;
      }
      p.data.preyId = b.id;
      p.data.preyT = G.time + 8;
      tear(p, b, 8);
      G.toHost('r_status', b.id, { mark: 8 });
      G.castFx('h_howl', round(b.x), round(b.y), { r: 24 });
      G.castSfx('whisper', p.x, p.y);
    },
  });
  VI('werewolf', 'a1', 'hackles', {
    name: 'Hackles Up',
    desc: 'Bristle for 3s: you get Guard, and every foe close to you is shoved back and torn, ready for a bite.',
    cd: 8,
    aim: self(64),
    use(p) {
      G.buffPlayer(p, 'guard', 3);
      const r = 64 * reach(p);
      for (const e of G.enemiesIn(p.x, p.y, r)) tear(p, e, 3);
      G.nova(p, p.x, p.y, r, 6 * more(p), { kb: 140, color: '#b8b4d0', sfx: 'stomp' });
      G.castFx('h_howl', round(p.x), round(p.y), { r });
    },
  });
  VI('werewolf', 'a2', 'hamstring', {
    name: 'Hamstring',
    desc: 'Rake low along the ground ahead of you: everything in the line is hobbled, slowed hard for 3s, and torn. As a wolf the line is longer.',
    cd: 7,
    aim: p => ({ shape: 'line', len: (wolf(p) ? 110 : 80) * reach(p), w: 22, range: 0 }),
    use(p) {
      const spec = {
        shape: 'line',
        ...at(p, {}),
        ang: p.aim,
        len: (wolf(p) ? 110 : 80) * reach(p),
        w: 22,
        dmg: 14 * more(p),
        kb: 10,
        status: { slow: 3 },
        straight: 1,
        wolf: wolf(p) ? 1 : 0,
        vis: 'clawslash',
        sfx: 'heavySlash',
      };
      ps(p, spec);
      for (const e of struck(spec)) tear(p, e, 3);
    },
  });
  VI('werewolf', 'a2', 'scruff', {
    name: 'By the Scruff',
    desc: 'Grab what is in front of you and fling it over your shoulder: it lands hard behind you, torn, and your next swing is Rend.',
    cd: 7,
    aim: { shape: 'cone', len: 46, arc: 1.4, range: 0 },
    use(p) {
      const L = G.enemiesIn(p.x, p.y, 46 * reach(p)).filter(
        e => Math.abs(G.angDiff(p.aim, G.ang(p.x, p.y, e.x, e.y))) < 0.8,
      );
      for (const e of L) {
        tear(p, e);
        G.damageEnemy(e, 20 * more(p), { p, kb: -380, ang: G.ang(p.x, p.y, e.x, e.y), status: { stun: 0.6 } });
      }
      G.later(p, 0.3, () => {
        const bx = p.x - cos(p.aim) * 40;
        const by = p.y - sin(p.aim) * 40;
        G.nova(p, bx, by, 34, L.length ? 16 * more(p) : 0, { color: '#8a7058', sfx: 'stomp', kb: 60 });
      });
      G.castSfx('heavySlash', p.x, p.y);
      primeRend(p);
    },
  });
  VI('werewolf', 'ult', 'bloodmoon', {
    name: 'Blood Moon',
    desc: 'Become the wolf for 6s instead of 10s, but every swing tears and every blow lands 25% harder.',
    aim: self(70),
    use(p) {
      transform(p, 6 + (R_(p, 'g_long') ? 2 : 0));
      p.data.blood = 1;
    },
  });
  VI('werewolf', 'ult', 'pack', {
    name: 'Call the Pack',
    desc: 'Stay a man and howl up three wolves for 12s. They hunt the nearest foes, bite torn ones twice as hard, and sometimes tear what they bite.',
    aim: self(60),
    use(p) {
      for (let i = 0; i < 3; i++) {
        const a = p.aim + (i / 3) * TAU;
        const q = G.heroKit.landing(p, p.x + cos(a) * 26, p.y + sin(a) * 20);
        G.addMinion(p, 'h_wolfkin', q.x, q.y, 12, { s: i });
      }
      G.castFx('h_howl', round(p.x), round(p.y), { r: 110 });
      G.castSfx('bossRoar', p.x, p.y);
      ultLock(p, 12);
    },
  });
  // the blood moon ends with the form
  G.on('floor', () => {
    for (const p of G.players) if (p.data) p.data.blood = 0;
  });
}
