// The Vampire — Mirela. Very little health, darts that give her a taste of a foe, and a bite that kills a common foe
// outright and heals her. The more hurt she is, the sooner she can bite again. A bat for a moment when it goes wrong.
'use strict';
{
  const { W, C, FX, def, VI, at, wpn, rate, reach, fired, self, ps, R_, ultLock, fnPart, plot, bk, COL } = G.forge;
  const { more } = G.kits.heroes;
  const TAU = Math.PI * 2;
  const { sin, cos, round, min, max } = Math;

  Object.assign(COL, { vampire: '#ff5a6e' });
  const RED = ['#4a0a18', '#8a1428', '#d0303e', '#ff6a6a', '#ffc0b8'];
  const lv = (p, id) => G.lvOf(p, id);

  // ═════════ darts ═════════
  bk(
    'bdart',
    9,
    5,
    2,
    (px, f) => {
      px(0, 2, 3, 1, '#4a0a18');
      px(2 - f, 1, 4, 3, '#8a1428');
      px(4, 1, 4, 3, '#d0303e');
      px(6, 2, 3, 1, '#ffc0b8');
    },
    { r: 3, orient: true, fps: 12, trail: '#8a1428' },
  );

  // ═════════ tastes and supper ═════════
  // every hit gives her a taste of that foe. Four tastes and it is marked for supper: her bite will take it whatever it is
  const NEED = p => (R_(p, 'v_taste') ? 3 : 4);
  const tastes = p => (p.data.tz = p.data.tz || {});
  const taste = (p, e, n = 1) => {
    const T = tastes(p);
    const was = T[e.id] || 0;
    T[e.id] = min(9, was + n);
    if (was < NEED(p) && T[e.id] >= NEED(p)) {
      G.castFx('v_marked', round(e.x), round(e.y - e.r - 6), {});
    }
  };
  const marked = (p, e) => (tastes(p)[e.id] || 0) >= NEED(p);
  const common = e => {
    const d = G.enemies[e.type] || {};
    return !d.boss && !d.heavy && !e.elite;
  };
  const hungry = p => p.hp <= (R_(p, 'v_hunger') ? 3 : 2);
  /** how long until she can bite again: 6s at full health, about 3.4s at her last drop */
  const biteCd = p => 6 * (0.45 + 0.55 * min(1, p.hp / p.maxHp));

  // ═════════ forms ═════════
  const form = p => {
    const b = p.buffs || {};
    return b.bats > 0 ? 'bats' : b.mist > 0 ? 'mist' : b.coffin > 0 ? 'coffin' : null;
  };
  const still = p => {
    p.cd.fire = max(p.cd.fire, 0.1);
    p.cd.alt = max(p.cd.alt, 0.1);
  };
  Object.assign(G.buffs, {
    bats: {
      name: 'Bat Form',
      color: '#ff5a6e',
      mul: { speed: 1.7 },
      tick(p) {
        still(p);
      },
      end(p) {
        if (!p.local) return;
        G.castFx('v_bats', round(p.x), round(p.y), { n: 16 });
        G.castSfx('wind', p.x, p.y);
        if (lv(p, 'batwing')) {
          const r = lv(p, 'batwing') >= 2 ? 64 : 46;
          for (const e of G.enemiesIn(p.x, p.y, r)) taste(p, e);
          G.nova(p, p.x, p.y, r, 10 * more(p), {
            color: '#ff5a6e',
            status: lv(p, 'batwing') >= 3 ? { stun: 0.6 } : undefined,
            sfx: 'slash',
          });
        }
      },
    },
    mist: {
      name: 'Mist',
      color: '#c8b8d0',
      mul: { speed: 0.85 },
      tick(p) {
        still(p);
      },
    },
    coffin: {
      name: 'In the Coffin',
      color: '#8a1428',
      mul: { speed: 0.01 },
      tick(p) {
        still(p);
        p.dashCdT = max(p.dashCdT || 0, 0.1);
      },
      end(p) {
        if (!p.local) return;
        G.healPlayer(p, 1);
        G.nova(p, p.x, p.y, 56, 24 * more(p), { kb: 220, color: '#d0303e', sfx: 'crumble' });
      },
    },
  });

  // ═════════ visuals ═════════
  FX.v_marked = (x, y) => {
    G.float(x, y - 4, 'SUPPER', '#ff6a6a');
    G.burst(x, y, 6, RED.slice(1, 4), 40, 0.4);
  };
  FX.v_bite = (x, y, o) => {
    const big = o.big;
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      const g = max(0, 1 - k * 4) * 5;
      // two fangs closing, then two red points
      for (const s of [-1, 1]) {
        const X = x + s * 3;
        for (let t = 0; t < 4 + big; t++) plot(c, X, y - 6 - g + t, 1, t > 2 ? '#fff' : '#f0e8f0');
        for (let t = 0; t < 4 + big; t++) plot(c, X, y + 6 + g - t, 1, t > 2 ? '#fff' : '#f0e8f0');
      }
      if (k > 0.25) {
        c.globalAlpha = 1 - k;
        plot(c, x - 3, y + 1, 2, '#d0303e');
        plot(c, x + 3, y + 1, 2, '#d0303e');
        c.globalAlpha = 1;
      }
    });
    G.burst(x, y, big ? 14 : 6, RED.slice(1, 4), big ? 90 : 50, 0.45);
  };
  FX.v_drain = (x, y, o) => {
    // drops of blood drawn from the foe into her
    for (let i = 0; i < (o.n || 6); i++) {
      const d = 0.05 * i;
      fnPart(0.35 + d, (c, q) => {
        const k = min(1, q.t / q.life);
        const X = x + (o.x2 - x) * k + sin(k * Math.PI + i) * 6;
        const Y = y + (o.y2 - y) * k - sin(k * Math.PI) * 10;
        plot(c, X, Y, 2, i % 2 ? '#d0303e' : '#ff6a6a');
      });
    }
  };
  FX.v_bats = (x, y, o) => {
    for (let i = 0; i < (o.n || 10); i++) {
      const a = (i / (o.n || 10)) * TAU;
      G.part({
        x,
        y: y - 8,
        vx: cos(a) * 70,
        vy: sin(a) * 50 - 20,
        life: 0.5,
        shape: 'fn',
        fn: (c, q) => G.draw(c, 'h_vbat', (q.t * 16) | 0, q.x, q.y, { alpha: 1 - q.t / q.life }),
      });
    }
  };
  FX.v_mist = (x, y, o) => {
    for (let i = 0; i < 10; i++) {
      G.part({
        x: x + G.R.range(-16, 16),
        y: y - 6 + G.R.range(-6, 6),
        vx: G.R.range(-12, 12),
        vy: -6,
        life: 0.7,
        size: 3,
        col: i % 2 ? '#c8b8d0' : '#8a7a9a',
      });
    }
  };

  // ═════════ her rapier (a variant) ═════════
  W.vampire = (c, p, x, y, a, s, age, o) => {
    if (o.dash || form(p)) return;
    if (!(p.meta && p.meta.load && p.meta.load.fire === 'rapier')) return;
    if (s === 'under') return;
    const k = age < 0.16 ? sin((age / 0.16) * Math.PI) : 0;
    wpn(c, 'rapier', 0, x + cos(a) * (4 + k * 12), y + 2 + sin(a) * (4 + k * 10), a, { flash: o.flash });
  };

  // ═════════ the bite ═════════
  /** bite one foe: kill it outright if it is common or marked (or hurt enough), else a deep bite. Returns the health it gives back */
  const bite = (p, e, o = {}) => {
    const d = G.enemies[e.type] || {};
    const boss = !!d.boss;
    const H = hungry(p);
    const k = (H ? 2 : 1) * more(p);
    const tough = !common(e);
    const low = e.hp / e.maxHp < (R_(p, 'v_elder') ? 0.5 : 0.35);
    const kill = !boss && (!tough || marked(p, e) || low);
    const a = G.ang(p.x, p.y, e.x, e.y);
    if (kill) {
      // enough to finish it whatever it has left: no crit, no relic bonus, it simply dies
      G.damageEnemy(e, (e.hp + 40) / max(0.2, p.stats.dmg), {
        p,
        noHook: true,
        noCrit: true,
        kb: 0,
        ang: a,
        silent: true,
      });
      G.float(e.x, e.y - e.r - 6, 'DRAINED', '#ff6a6a');
      if (R_(p, 'v_elder')) p.iframes = max(p.iframes, 1);
      if (R_(p, 'v_noble')) p.cd.a1 = max(0, p.cd.a1 - 2);
      if (lv(p, 'silverchalice')) p.ult = min(100, p.ult + (lv(p, 'silverchalice') >= 2 ? 10 : 6));
      if (lv(p, 'silverchalice') >= 3) p.cd.a1 = max(0, p.cd.a1 - 1);
    } else {
      const m = (boss ? 50 : 60) * (marked(p, e) ? 1.6 : 1) * (boss && R_(p, 'v_elder') ? 1.5 : 1);
      G.damageEnemy(e, m * k, { p, kb: 30, ang: a, status: { slow: 1 } });
    }
    delete tastes(p)[e.id];
    G.castFx('v_bite', round(e.x), round(e.y - e.r / 2 - 4), { big: kill ? 1 : 0 });
    G.castFx('v_drain', round(e.x), round(e.y - 6), { x2: round(p.x), y2: round(p.y - 8), n: kill ? 8 : 5 });
    G.castSfx(kill ? 'killblow' : 'crack', e.x, e.y);
    return (H && kill ? 2 : 1) + (R_(p, 'v_curse') ? 1 : 0) + (o.extra || 0);
  };
  /** blood comes back slowly: a store of up to 2 drinks, refilled one every 16s. Each bite that heals spends one */
  const GULP = 16;
  const drinks = p => {
    const D = p.data;
    const t = G.time;
    if (D.dkT == null) {
      D.dk = 2;
      D.dkT = t;
    }
    D.dk = min(2, D.dk + (t - D.dkT) / GULP);
    D.dkT = t;
    return D.dk;
  };
  const sip = (p, n) => {
    if (drinks(p) < 1) return 0;
    p.data.dk -= 1;
    return n;
  };
  /** health that would go past her maximum goes to the most hurt ally near her */
  const feed = (p, n) => {
    const room = p.maxHp - p.hp;
    G.healPlayer(p, n);
    const spare = n - max(0, room);
    if (spare <= 0) return;
    let b = null;
    for (const q of G.alive()) {
      if (q === p || q.hp >= q.maxHp || G.dist(q.x, q.y, p.x, p.y) > 150) continue;
      if (!b || q.hp / q.maxHp < b.hp / b.maxHp) b = q;
    }
    if (b) {
      G.healPlayer(b, spare);
      G.castFx('v_drain', round(p.x), round(p.y - 8), { x2: round(b.x), y2: round(b.y - 8), n: 4 });
    }
  };
  const BITE_R = 30;
  /** the foe she will bite: the aimed one if close enough, else the nearest close one in front */
  const prey = p => {
    const r = BITE_R * (R_(p, 'v_fangs') ? 1.5 : 1) * reach(p);
    let best = null;
    let bs = 1e9;
    for (const e of G.enemiesIn(p.x, p.y, r + 20)) {
      if (e.dead || e.flags & 32 || e.spawnT > 0) continue;
      const d = G.dist(p.x, p.y, e.x, e.y) - e.r;
      if (d > r) continue;
      const off = Math.abs(G.angDiff(p.aim, G.ang(p.x, p.y, e.x, e.y)));
      const s = d + off * 20;
      if (off < 1.4 && s < bs) {
        bs = s;
        best = e;
      }
    }
    return best;
  };
  const doBite = p => {
    const e = prey(p);
    if (!e) {
      G.float(p.x, p.y - 20, 'TOO FAR', '#ff6a6a');
      p.cd.alt = 0.5;
      return false;
    }
    // a short draw back, then the lunge: she is in the open for that moment
    const a = G.ang(p.x, p.y, e.x, e.y);
    p.face = cos(a) < 0 ? -1 : 1;
    G.castFx('spark', p.x, p.y - 6, { color: '#ff6a6a' });
    G.later(p, 0.16, () => {
      if (e.dead || p.downed || p.dead) return;
      const gap = G.dist(p.x, p.y, e.x, e.y) - e.r - 6;
      if (gap > 0) G.blinkTo(p, G.ang(p.x, p.y, e.x, e.y), gap);
      const night = (p.data.feastT || 0) > G.time;
      const h = bite(p, e, { extra: night ? 1 : 0 });
      const got = night ? h : sip(p, h);
      if (got) feed(p, got);
      else G.float(p.x, p.y - 22, 'NOT THIRSTY YET', '#c8b8d0');
      if (got && (p.data.bondT || 0) > G.time) {
        for (const q of G.alive()) if (q !== p && G.dist(q.x, q.y, p.x, p.y) < 140) G.healPlayer(q, 1);
      }
    });
    const boss = (G.enemies[e.type] || {}).boss;
    p.cd.alt = (p.data.feastT || 0) > G.time ? 1 : biteCd(p) + (boss ? 2 : 0);
    return true;
  };

  // ═════════ Mirela ═════════
  def('vampire', {
    name: 'Vampire',
    title: 'Last of the Old Blood',
    botRange: 90,
    stats: { maxHp: 7, speed: 84 },
    blurb:
      'Slept under the deep chapel for three hundred years and woke up hungry. Very little left of her but manners and teeth.',
    primary: {
      name: 'Blood Darts',
      desc: 'Flick darts of blood. Every hit gives you a taste of that foe; four tastes and it is marked for supper.',
      pace: 0.3,
    },
    passive: {
      name: 'Old Blood',
      desc: 'You have very little health. Bite comes back sooner the more hurt you are, and at 2 health or less it bites twice as hard, and draining a foe heals twice as much. Health your bite gives past your maximum goes to the most hurt ally near you.',
    },
    dashDur: 0.15,
    dashMul: 1.7,
    dashDesc: 'Glide: a quick, low drift.',
    volley(p, o) {
      const q = at(p, o);
      G.fire(
        {
          p,
          k: 'h_bdart',
          s: 270,
          life: 0.6,
          dmg: 12 * (o.mul || 1) * more(p),
          x: q.x + cos(p.aim) * 8,
          y: q.y + sin(p.aim) * 8,
          a: p.aim,
          pierce: (p.data.price || 0) > 0 ? 2 : 0,
          sfx: 'shoot',
        },
        { hit: e => taste(p, e, (p.data.price || 0) > 0 ? 3 : 1) },
      );
      if ((p.data.price || 0) > 0) p.data.price--;
    },
    fire(p) {
      p.cd.fire = 0.3 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    alt: {
      name: 'Bite',
      desc: 'Lunge onto the foe right in front of you and bite. A common foe dies outright, and so does any foe marked for supper or below a third of its health, except a boss. Anything else takes a deep bite. Either way you drink, and get 1 health back, but blood comes slowly: you hold two drinks and get one back every 16s. Ready again in 6s, sooner the more hurt you are.',
      cd: 6,
      when: (p, d) => d < 40,
      use(p) {
        return doBite(p);
      },
    },
    a1: {
      name: 'Bat Form',
      desc: 'Burst into bats for 1.6s: nothing can touch you, you fly 70% faster and through foes, and every foe you pass gets tasted. You cannot attack until you are yourself again.',
      cd: 10,
      aim: self(30),
      use(p) {
        G.buffPlayer(p, 'bats', 1.6 + (R_(p, 'v_wings') ? 0.6 : 0));
        p.data.batHit = {};
        G.castFx('v_bats', round(p.x), round(p.y), { n: 12 });
        G.castSfx('wind', p.x, p.y);
      },
    },
    a2: {
      name: 'Mesmerise',
      desc: 'Catch the eyes of every foe in front of you: they stand stunned for 1.2s, and each gets two tastes. Bosses barely notice.',
      cd: 9,
      aim: p => ({ shape: 'cone', len: 96 * reach(p), arc: 1, range: 0 }),
      use(p) {
        const spec = { shape: 'cone', ...at(p, {}), ang: p.aim, len: 96 * reach(p), arc: 1 };
        for (const e of G.enemyList) {
          if (e.dead || e.flags & 32 || !G.inStrike(spec, e.x, e.y, e.r)) continue;
          taste(p, e, 2);
          G.toHost('r_status', e.id, { stun: 1.2 });
          G.castFx('v_marked', round(e.x), round(e.y - e.r - 2), {});
        }
        G.castFx('h_flash', round(p.x + cos(p.aim) * 30), round(p.y + sin(p.aim) * 30), { r: 40 });
        G.castSfx('whisper', p.x, p.y);
      },
    },
    ult: {
      name: 'The Long Night',
      desc: 'For 7s Bite is ready again every second, every bite heals whatever drinks you have left and gives back 1 more health, and you move with Haste.',
      aim: self(40),
      use(p) {
        p.data.feastT = G.time + 7;
        p.cd.alt = 0;
        G.buffPlayer(p, 'haste', 7);
        G.castFx('v_bats', round(p.x), round(p.y), { n: 20 });
        G.castFx('h_flash', round(p.x), round(p.y), { r: 70 });
        G.castSfx('bossRoar', p.x, p.y);
        ultLock(p, 7);
      },
    },
    update(p) {
      const f = form(p);
      if (f === 'bats' && p.local) {
        // bats nick what they fly through, once each
        const H = (p.data.batHit = p.data.batHit || {});
        for (const e of G.enemiesIn(p.x, p.y, 16)) {
          if (H[e.id]) continue;
          H[e.id] = 1;
          taste(p, e);
          G.damageEnemy(e, 6 * more(p), { p, noHook: true, kb: 0 });
        }
      }
      if (f === 'mist' && p.local && G.frame % 18 === 0) {
        for (const e of G.enemiesIn(p.x, p.y, 40)) G.toHost('r_status', e.id, { slow: 1 });
      }
    },
    onHurt(p, d) {
      return form(p) ? 0 : d;
    },
    onHit(p, d, e, o) {
      if (o.noHook) return d;
      if (o.strike && p.meta && p.meta.load && p.meta.load.fire === 'rapier') taste(p, e, 2);
      return d;
    },
    botOk(p, k) {
      if (k === 'a1') return p.hp <= 3 || G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < 30);
      return true;
    },
  });
  G.vampire = { taste, marked, bite, feed, form };

  // ═════════ her look: the lady, or her bats, or her mist ═════════
  {
    const base = C.vampire.draw;
    C.vampire.draw = (c, p, x, y, o = {}) => {
      const f = !o.rot && form(p);
      if (f === 'bats') {
        // three bats wheeling round where she is
        for (let i = 0; i < 3; i++) {
          const a = G.time * 7 + (i * TAU) / 3;
          G.draw(c, 'h_vbat', G.time * 14 + i, x + cos(a) * 7, y - 10 + sin(a) * 4 + (i - 1) * 2, {
            flip: (p.face || 1) < 0,
            alpha: o.alpha,
          });
        }
        return;
      }
      if (f === 'mist') {
        if (G.frame % 4 === 0 && !o.alpha) G.fx('v_mist', x, y, {});
        base(c, p, x, y, { ...o, alpha: 0.3 });
        return;
      }
      if (f === 'coffin') {
        G.draw(c, 'h_vcoffin', 0, x, y, { flash: o.flash });
        return;
      }
      base(c, p, x, y, o);
    };
  }

  // ═════════ variants ═════════
  VI('vampire', 'fire', 'rapier', {
    name: 'Duelling Rapier',
    desc: 'Thrust with a thin old rapier instead: quick and close, and every hit is two tastes.',
    pace: 0.3,
    volley(p, o) {
      ps(p, {
        shape: 'line',
        ...at(p, o),
        ang: p.aim,
        len: 46 * reach(p),
        w: 10,
        dmg: 13 * (o.mul || 1) * more(p),
        kb: 20,
        vis: 'slashpoke',
        sfx: 'slash',
      });
    },
    fire(p) {
      p.cd.fire = 0.3 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
  });
  VI('vampire', 'fire', 'fan', {
    name: 'Crimson Fan',
    desc: 'Flick three darts at once in a fan, each lighter, slower to come again.',
    pace: 0.5,
    volley(p, o) {
      const q = at(p, o);
      for (let i = -1; i <= 1; i++) {
        G.fire(
          {
            p,
            k: 'h_bdart',
            s: 250,
            life: 0.5,
            dmg: 8 * (o.mul || 1) * more(p),
            x: q.x + cos(p.aim) * 8,
            y: q.y + sin(p.aim) * 8,
            a: p.aim + i * 0.2,
            sfx: i ? undefined : 'shoot',
          },
          { hit: e => taste(p, e) },
        );
      }
    },
    fire(p) {
      p.cd.fire = 0.5 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
  });
  VI('vampire', 'a1', 'mist', {
    name: 'Turn to Mist',
    desc: 'Become mist for 2.6s: nothing can touch you and foes in the mist are slowed, but you drift slowly and cannot attack.',
    cd: 11,
    aim: self(40),
    use(p) {
      G.buffPlayer(p, 'mist', 2.6);
      G.castSfx('wind', p.x, p.y);
    },
  });
  VI('vampire', 'a1', 'coffin', {
    name: 'Coffin Nap',
    desc: 'Shut yourself in your coffin for 2s: nothing can touch you, but you cannot move. When it opens you get 1 health back and the lid throws foes away.',
    cd: 18,
    aim: self(56),
    use(p) {
      G.buffPlayer(p, 'coffin', 2);
      G.castSfx('door', p.x, p.y);
    },
  });
  VI('vampire', 'a2', 'price', {
    name: 'Blood Price',
    desc: 'Pay 1 health: your next 5 darts go through foes and each hit is three tastes. Not at your last drop of health.',
    cd: 6,
    aim: self(20),
    use(p) {
      if (p.hp <= 1) {
        G.float(p.x, p.y - 20, 'TOO WEAK', '#ff6a6a');
        return false;
      }
      p.hp -= 1;
      p.data.price = 5;
      G.castFx('v_drain', round(p.x), round(p.y - 8), { x2: round(p.x + cos(p.aim) * 20), y2: round(p.y - 8), n: 4 });
      G.castSfx('crack', p.x, p.y);
    },
  });
  VI('vampire', 'a2', 'chill', {
    name: 'Grave Chill',
    desc: 'A cold from under the earth: every foe around you is slowed for 3s and tasted once.',
    cd: 8,
    aim: self(70),
    use(p) {
      const r = 70 * reach(p);
      for (const e of G.enemiesIn(p.x, p.y, r)) taste(p, e);
      G.nova(p, p.x, p.y, r, 8 * more(p), { status: { slow: 3 }, color: '#8a7a9a', sfx: 'ice' });
    },
  });
  VI('vampire', 'ult', 'feast', {
    name: 'The Feast',
    desc: 'Bite every foe close around you at once, by the same rules as your bite. You get back 1 health for each, up to 3.',
    aim: self(70),
    use(p) {
      const L = G.enemiesIn(p.x, p.y, 70 * reach(p)).filter(e => !e.dead && !(e.flags & 32));
      if (!L.length) return false;
      let h = 0;
      for (const e of L) h += bite(p, e) > 0 ? 1 : 0;
      feed(p, min(3, h));
      G.castFx('v_bats', round(p.x), round(p.y), { n: 20 });
      ultLock(p, 2);
    },
  });
  VI('vampire', 'ult', 'bond', {
    name: 'Blood Bond',
    desc: 'For 10s every bite you land also gives 1 health to each ally near you, and Bite is ready now.',
    aim: self(140),
    use(p) {
      p.data.bondT = G.time + 10;
      p.cd.alt = 0;
      G.castFx('h_flash', round(p.x), round(p.y), { r: 140 });
      G.castSfx('chime', p.x, p.y);
      ultLock(p, 10);
    },
  });
}
