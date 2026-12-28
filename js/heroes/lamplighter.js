// The Lamplighter — kit, lamps and the wires between them, ability variants.
// She throws lamps. Every lamp is wired to her and to the lamps near it; a wire burns what it touches, so where she walks drags fire.
'use strict';
{
  const {
    W,
    M,
    FX,
    def,
    VI,
    at,
    wpn,
    volley,
    rate,
    reach,
    fired,
    mark,
    self,
    ps,
    mine,
    has,
    R_,
    ultLock,
    fnPart,
    plot,
    shade,
    bk,
    COL,
  } = G.forge;
  const { more } = G.kits.heroes;
  const TAU = Math.PI * 2;
  const { sin, cos, round, min, max, hypot } = Math;

  Object.assign(COL, { lamplighter: '#ffb85a' });
  const FLAME = ['#fff4c0', '#ffd27a', '#ff9a3c', '#c8501c'];

  // ═════════ bullets ═════════
  bk(
    'oil',
    7,
    7,
    2,
    (px, f) => {
      px.disc(3.5, 3.5, 3, '#3a2a14');
      px.disc(3.2, 3.2, 2.2, '#8a6a2a');
      px(2, 2, 1 + f, 1, '#f0d48a');
    },
    { r: 3, fps: 10, trail: '#5a4420' },
  );
  bk(
    'spark',
    5,
    5,
    2,
    (px, f) => {
      px(1, 1, 3, 3, f ? '#ff9a3c' : '#ffd27a');
      px(2, 2, 1, 1, '#fff4c0');
    },
    { r: 2.5, fps: 16, trail: '#ff9a3c', light: '#ff9a3c' },
  );

  // ═════════ lamps ═════════
  const LAMP = ['h_lamp', 'h_flarepot', 'h_beacon'];
  const lamps = p => G.minions.filter(m => m.pid === p.id && LAMP.includes(m.type) && m.life > 0);
  const posts = p => mine(p, 'h_lamp');
  const cap = p => 3 + (R_(p, 'n_four') ? 1 : 0);
  const lampLife = p => 12 + (R_(p, 'n_wick') ? 6 : 0) + (has(p, 'lampoil') ? 4 : 0);
  const span = p => (R_(p, 'n_spark') ? 190 : 150);
  const THROW = 150;
  const lanternOn = p => G.time < (p.data.lantern || 0);
  /** the ends of her wires: every lamp, and Nell herself. r is how far its light reaches (0: no light) */
  const nodes = p => {
    const L = lamps(p).map(m => ({ x: m.x, y: m.y, r: m.type === 'h_beacon' ? 80 : 64 }));
    if (!p.dead && !p.downed) L.push({ x: p.x, y: p.y, r: lanternOn(p) ? 56 : 0, you: 1 });
    return L;
  };
  const lights = p => nodes(p).filter(q => q.r > 0);
  const lit = (p, x, y) => lights(p).some(q => G.dist(q.x, q.y, x, y) < q.r);
  /** pairs of ends near enough to be wired together */
  const wires = p => {
    const L = nodes(p);
    const out = [];
    const s = span(p);
    for (let i = 0; i < L.length; i++) {
      for (let j = i + 1; j < L.length; j++) {
        if (G.dist(L[i].x, L[i].y, L[j].x, L[j].y) < s) out.push([L[i], L[j]]);
      }
    }
    return out;
  };
  const segD = (x, y, a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = dx * dx + dy * dy || 1;
    const u = max(0, min(1, ((x - a.x) * dx + (y - a.y) * dy) / L));
    return hypot(x - a.x - dx * u, y - a.y - dy * u);
  };
  const hot = p => G.time < (p.data.street || 0);
  /** plant a lamp. With too many burning, the one furthest from the new one goes out, so the street follows her */
  const plant = (p, x, y, life, o = {}) => {
    const q = G.blocked(x, y, 4, false) ? G.heroKit.landing(p, x, y) : { x, y };
    if (!o.free) {
      const L = posts(p).filter(m => !m.data.free);
      if (L.length >= cap(p)) {
        const far = L.sort((a, b) => G.dist(b.x, b.y, q.x, q.y) - G.dist(a.x, a.y, q.x, q.y))[0];
        if (R_(p, 'n_bang')) bang(p, far);
        G.delMinion(far);
      }
      const D = p.data;
      D.lit = (D.lit || 0) + 1;
      // the capstone: every fifth lamp lit sets the wires white-hot
      if (R_(p, 'n_street') && D.lit % 5 === 0) {
        D.street = max(D.street || 0, G.time + 2);
        G.float(p.x, p.y - 22, 'WHITE-HOT', '#fff4c0');
      }
    }
    G.addMinion(p, o.type || 'h_lamp', q.x, q.y, life, o.free ? { free: 1, ...(o.tag || {}) } : {});
    G.castFx('h_kindle', round(q.x), round(q.y), {});
    G.castSfx('fire', q.x, q.y);
  };
  /** a lamp going out with a bang (Bad Wiring) */
  const bang = (p, m) => G.nova(p, m.x, m.y, 40, 22 * more(p), { color: '#ff9a3c', status: { burn: 2 }, sfx: 'fire' });
  /** a lamp flying from her hand to where it lands */
  FX.h_toss = (x, y, o) =>
    fnPart(o.t, (c, q) => {
      const k = min(1, q.t / q.life);
      const X = x + (o.x2 - x) * k;
      const Y = y + (o.y2 - y) * k - sin(k * Math.PI) * 26;
      plot(c, X, Y - 1, 3, '#ffd27a');
      plot(c, X, Y - 2, 1, '#fff4c0');
      for (let i = 1; i < 4; i++) {
        const u = max(0, k - i * 0.07);
        const tx = x + (o.x2 - x) * u;
        const ty = y + (o.y2 - y) * u - sin(u * Math.PI) * 26;
        plot(c, tx, ty, 1, i < 2 ? '#ff9a3c' : '#c8501c');
      }
    });
  FX.h_kindle = (x, y) => {
    G.burst(x, y - 18, 10, FLAME, 50, 0.4);
    G.part({ x, y: y - 18, shape: 'ring', r0: 3, r1: 18, life: 0.3, col: '#ffd27a', size: 1 });
  };
  FX.h_gas = (x, y, o) =>
    fnPart(o.t, (c, q) => {
      const k = q.t / q.life;
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39 + q.t * 1.5;
        const r = o.r * Math.sqrt((i + 0.5) / 14) * (0.6 + 0.4 * k);
        c.globalAlpha = 0.25 + 0.3 * k;
        plot(c, x + cos(a) * r, y + sin(a) * r * 0.8, 3, i % 3 ? '#8a9a5a' : '#b8c47a');
      }
      c.globalAlpha = 1;
    });
  FX.h_flash = (x, y, o) => {
    G.part({ x, y, shape: 'ring', r0: 8, r1: o.r || 130, life: 0.4, col: '#fff4c0', size: 3 });
    G.part({ x, y, shape: 'ring', r0: 4, r1: (o.r || 130) * 0.7, life: 0.5, col: '#ffd27a', size: 2 });
    G.burst(x, y, 30, FLAME, 160, 0.6);
  };
  const drawLamp = (spr, h) => (c, m) => {
    drawWires(c, m);
    const k = min(1, m.t * 6);
    const low = m.life < 2 && (m.t * 8) & 1;
    shade(c, m, 10);
    G.draw(c, spr, (m.t * 7) & 1, m.x, m.y + (1 - k) * 10, { sy: k || 0.01, alpha: low ? 0.5 : 1 });
    G.glow(c, m.x, m.y - h, 26, '#ffb85a', 0.22);
  };
  M.h_lamp = {
    r: 5,
    update(m, p) {
      if (!p || p.dead) m.life = 0;
    },
    draw: drawLamp('h_lamp', 20),
    end(m, p) {
      if (p && R_(p, 'n_bang')) bang(p, m);
    },
  };
  M.h_flarepot = {
    r: 3,
    update(m, p) {
      if (!p || p.dead) m.life = 0;
    },
    draw(c, m) {
      drawWires(c, m);
      G.draw(c, 'h_b_spark', m.t * 16, m.x, m.y - 2, null);
      G.glow(c, m.x, m.y - 2, 22, '#ff7a3c', 0.3);
      if (G.frame % 3 === 0)
        G.part({ x: m.x, y: m.y - 3, vy: -30, vx: (Math.random() - 0.5) * 30, life: 0.4, col: '#ffd27a' });
    },
  };
  M.h_beacon = {
    r: 6,
    update(m, p) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      if (m.t - (m.data.f || 0) > 1.5) {
        m.data.f = m.t;
        G.nova(p, m.x, m.y - 4, 56 * reach(p), 20 * more(p), { color: '#ffb85a', status: { burn: 2 }, sfx: 'fire' });
      }
    },
    draw: drawLamp('h_beacon', 30),
  };

  // the wires: drawn by every machine from the replicated lamps, hurting only on the owner's.
  // A wire burns a foe the moment it touches, then at most every WIRE_GAP s, so a quick sweep still lands.
  const WIRE_GAP = 0.35;
  const wireTick = (p, dt) => {
    const D = p.data;
    if ((D.wt = (D.wt || 0) - dt) > 0) return;
    D.wt = 0.1;
    const W2 = wires(p);
    if (!W2.length) return;
    const k =
      (hot(p) ? 3.5 : 1) * (R_(p, 'n_oil') ? 1.5 : 1) * (has(p, 'lampoil') && G.lvOf(p, 'lampoil') >= 2 ? 1.3 : 1);
    const last = (D.wh = D.wh || {});
    // a foe across several wires at once still burns once
    const done = new Set();
    const clear = hot(p) && (D.ht = (D.ht || 0) + 1) % 3 === 0;
    for (const [a, b] of W2) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      for (const e of G.enemiesIn(mx, my, G.dist(a.x, a.y, b.x, b.y) / 2 + 16)) {
        if (done.has(e.id) || segD(e.x, e.y, a, b) > e.r + 4) continue;
        done.add(e.id);
        if (G.time - (last[e.id] || -9) < WIRE_GAP) continue;
        last[e.id] = G.time;
        G.damageEnemy(e, 6 * k, {
          p,
          noHook: true,
          silent: !hot(p),
          status: has(p, 'lampoil') ? { burn: 2, slow: 0.6 } : { burn: 2 },
        });
      }
      if (clear) {
        for (let u = 0.15; u < 1; u += 0.2) G.clearBullets(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 12);
      }
    }
    if (G.frame % 600 === 0) {
      for (const id in last) if (G.time - last[id] > 5) delete last[id];
    }
  };
  /** a lamp draws the wires from itself to the lights after it in its owner's list, so each wire is drawn once */
  const drawWires = (c, m) => {
    const p = G.player(m.pid);
    if (!p || p.dead) return;
    const L = lamps(p);
    const i = L.indexOf(m);
    if (i < 0) return;
    const s = span(p);
    const white = hot(p);
    const me = { x: m.x, y: m.y - (m.type === 'h_beacon' ? 30 : 20) };
    const others = L.slice(i + 1).map(q => ({ x: q.x, y: q.y - (q.type === 'h_beacon' ? 30 : 20), gx: q.x, gy: q.y }));
    if (!p.downed) others.push({ x: p.x, y: p.y - 8, gx: p.x, gy: p.y });
    for (const b of others) {
      if (G.dist(m.x, m.y, b.gx, b.gy) >= s) continue;
      const D = G.dist(me.x, me.y, b.x, b.y);
      for (let d = 0; d <= D; d += 2) {
        const u = d / (D || 1);
        const x = round(me.x + (b.x - me.x) * u);
        const y = round(me.y + (b.y - me.y) * u + sin(u * Math.PI) * 6);
        const fl = sin(d * 0.6 + G.time * 18);
        c.fillStyle = white ? (fl > 0 ? '#fff4c0' : '#ffd27a') : fl > 0.4 ? '#ffd27a' : '#ff9a3c';
        c.fillRect(x, y, 1, white ? 2 : 1);
      }
      if (G.frame % 4 === 0) {
        const u = Math.random();
        G.part({
          x: me.x + (b.x - me.x) * u,
          y: me.y + (b.y - me.y) * u + sin(u * Math.PI) * 6,
          vy: -24,
          life: 0.35,
          col: '#ffd27a',
        });
      }
    }
  };

  /** throw a lamp at the aimed spot: it lands with a burst of flame, then burns as a lamp */
  const toss = (p, life, o = {}) => {
    const t = G.aimPoint(p, THROW, 90);
    const q = G.heroKit.landing(p, t.x, t.y);
    const fly = 0.18;
    G.castFx('h_toss', round(p.x), round(p.y - 10), { x2: round(q.x), y2: round(q.y - 4), t: fly });
    ps(p, {
      shape: 'circle',
      x: q.x,
      y: q.y,
      r: 26 * reach(p),
      delay: fly,
      dmg: 10 * more(p),
      status: { burn: 2 },
      style: 'blast',
      color: '#ff9a3c',
      sfx: 'fire',
    });
    G.later(p, fly, () => plant(p, q.x, q.y, life, o));
  };

  // ═════════ her pole ═════════
  W.lamplighter = (c, p, x, y, a, s, age, o) => {
    if (s === 'under' || o.dash) return;
    const k = age < 0.16 ? sin((age / 0.16) * Math.PI) : 0;
    const ra = a - (p.face || 1) * 0.1;
    const r = 4 + k * 12;
    wpn(c, 'pole', 0, x + cos(ra) * r, y + 1 + sin(ra) * r * 0.8, ra, { flash: o.flash });
    if (G.frame % 8 === 0 && !o.alpha) {
      G.part({ x: x + cos(ra) * (r + 18), y: y + sin(ra) * (r + 18) * 0.8, vy: -16, life: 0.35, col: '#ffd27a' });
    }
  };
  const jab = (p, o) => {
    const q = at(p, o);
    const len = 62 * reach(p);
    const D = p.data;
    D.jab = (D.jab || 0) + 1;
    const burn = D.jab % 3 === 0;
    ps(p, {
      shape: 'line',
      ...q,
      ang: p.aim,
      len,
      w: 13,
      dmg: 16 * o.mul * more(p),
      kb: 60,
      status: burn ? { burn: 2.5 } : undefined,
      sfx: burn ? 'fire' : 'slash',
    });
    if (burn) G.castFx('h_kindle', round(q.x + cos(p.aim) * len), round(q.y + sin(p.aim) * len + 18), {});
  };

  def('lamplighter', {
    name: 'Lamplighter',
    title: 'Last Light on the Street',
    botRange: 58,
    stats: { maxHp: 10, speed: 78 },
    blurb:
      'Lit every lamp on the long street for thirty years, until the night they would not stay lit. Has come down with her pole and her oil can to find out why.',
    primary: {
      name: 'Lighting Pole',
      desc: 'A long jab with the lamplighting pole. Every third one sets what it hits alight.',
      pace: 0.42,
    },
    passive: {
      name: 'Lamplight',
      desc: "Every lamp is wired to you and to the lamps near it, and a wire burns whatever it touches. Foes in a lamp's light take +20% damage from you.",
    },
    dashDur: 0.22,
    dashMul: 1,
    dashDesc: 'Hop: a quick step with the pole.',
    volley(p, o) {
      jab(p, o);
    },
    fire(p) {
      const t = 0.42 / rate(p);
      p.cd.fire = t;
      jab(p, { mul: 1 });
      mark(p.id, 0);
      fired(p);
    },
    alt: {
      name: 'Flare',
      desc: 'Toss a flare. It bursts, slows what it lands among, and burns for 4s as a light of yours.',
      cd: 3.4,
      when: (p, d) => d < 150,
      use(p) {
        const t = G.aimPoint(p, 130, 80);
        const q = G.heroKit.landing(p, t.x, t.y);
        ps(p, {
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 30 * reach(p),
          delay: 0.25,
          dmg: 18 * more(p),
          status: { slow: 1.5 },
          style: 'blast',
          color: '#ff9a3c',
          sfx: 'fireball',
        });
        G.later(p, 0.25, () => G.addMinion(p, 'h_flarepot', q.x, q.y, 4, {}));
        mark(p.id, 0);
        fired(p);
      },
    },
    a1: {
      name: 'Light a Lamp',
      desc: 'Throw a lit lamp: it bursts into flame where it lands and burns for 12s. Three burn at once; a fourth puts out the one furthest from it.',
      cd: 1.5,
      aim: { shape: 'circle', r: 64, range: THROW },
      use(p) {
        toss(p, lampLife(p));
      },
    },
    a2: {
      name: 'Gas Leak',
      desc: 'Gas hisses up where you aim and catches a moment later. Each lamp inside it goes up as well, and is spent.',
      cd: 7,
      aim: p => ({ shape: 'circle', r: 44 * reach(p), range: 110, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 110, 60);
        const r = 44 * reach(p);
        G.castFx('h_gas', round(t.x), round(t.y), { r, t: 0.7 });
        G.castSfx('steam', t.x, t.y);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r,
          delay: 0.7,
          dmg: 46 * more(p),
          kb: 120,
          status: { burn: 3 },
          style: 'blast',
          color: '#ff9a3c',
          sfx: 'explode',
        });
        G.later(p, 0.72, () => {
          // a lamp in the gas goes up with it and is spent: more fire now, fewer wires until you throw again
          for (const m of lamps(p)) {
            if (G.dist(m.x, m.y, t.x, t.y) < r + 6) {
              G.nova(p, m.x, m.y - 6, 56, 26 * more(p), { color: '#ffd27a', status: { burn: 3 }, sfx: 'explode' });
              G.delMinion(m);
            }
          }
        });
      },
    },
    ult: {
      name: 'Every Lamp on the Street',
      desc: 'Three more lamps spring up round you, and for 6s every wire burns white-hot: it hits far harder and burns bullets out of the air.',
      aim: self(70),
      use(p) {
        for (let i = 0; i < 3; i++) {
          const a = p.aim + (i / 3) * TAU;
          plant(p, p.x + cos(a) * 52, p.y + sin(a) * 44, 8, { free: 1 });
        }
        p.data.street = G.time + 6;
        G.castFx('h_flash', round(p.x), round(p.y), { r: 90 });
        G.castSfx('bell', p.x, p.y);
        ultLock(p, 6);
      },
    },
    update(p, dt) {
      if (p.local && !p.dead) wireTick(p, dt);
      const D = p.data;
      if (R_(p, 'n_glow') && p.local && !p.downed && G.frame % 15 === 0 && p.hp < p.maxHp) {
        if (lit(p, p.x, p.y) && G.enemiesIn(p.x, p.y, 220).length && G.time > (D.glow || 0)) {
          D.glow = G.time + 15;
          G.healPlayer(p, 1);
        }
      }
      if (G.time < (D.lantern || 0) && p.local && G.frame % 24 === 0) {
        for (const e of G.enemiesIn(p.x, p.y, 40))
          G.damageEnemy(e, 6 * more(p), { p, noHook: true, status: { burn: 2 } });
      }
    },
    onHit(p, d, e) {
      if (!lit(p, e.x, e.y)) return R_(p, 'n_dark') ? d * 0.8 : d;
      return d * (R_(p, 'n_dark') ? 1.45 : 1.2);
    },
    onDash(p) {
      G.castFx('spark', p.x, p.y, { color: '#ffd27a' });
    },
  });

  // ═════════ variants ═════════
  VI('lamplighter', 'fire', 'oil', {
    name: 'Oil Can',
    desc: 'Squirt lamp oil instead: quick, short, sticky shots that slow what they hit.',
    pace: 0.3,
    volley(p, o) {
      volley(
        p,
        { k: 'h_oil', s: 210, life: 0.5, dmg: 11, status: { slow: 0.8 }, sfx: 'shoot' },
        { ...o, m: 8, spread: 0.18 },
      );
    },
    fire(p) {
      p.cd.fire = 0.3 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
  });
  VI('lamplighter', 'fire', 'flint', {
    name: 'Flint and Steel',
    desc: 'Strike sparks at them: a spray of three that each might set a foe alight.',
    pace: 0.5,
    volley(p, o) {
      volley(
        p,
        { k: 'h_spark', s: 240, life: 0.55, dmg: 9, sfx: 'shoot' },
        {
          ...o,
          n: 3,
          m: 8,
          spread: 0.22,
          cb: {
            hit(e) {
              if (G.R.chance(0.3)) G.toHost('r_status', e.id, { burn: 2 });
            },
          },
        },
      );
    },
    fire(p) {
      p.cd.fire = 0.5 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
  });
  VI('lamplighter', 'a1', 'lantern', {
    name: 'Hand Lantern',
    desc: 'Hang a lantern on yourself for 8s. Your own light reaches round you, so foes near you take more from you, and foes close to you burn.',
    cd: 9,
    aim: self(56),
    use(p) {
      p.data.lantern = G.time + 8;
      G.castFx('h_kindle', round(p.x), round(p.y + 10), {});
      G.castSfx('fire', p.x, p.y);
    },
  });
  VI('lamplighter', 'a1', 'beacon', {
    name: 'Beacon',
    desc: 'One tall lamp for 10s. It flares every 1.5s and scorches everything close to it, and its light reaches further.',
    cd: 8,
    aim: { shape: 'circle', r: 80, range: THROW },
    use(p) {
      for (const m of mine(p, 'h_beacon')) G.delMinion(m);
      const t = G.aimPoint(p, THROW, 90);
      plant(p, t.x, t.y, 10, { free: 1, type: 'h_beacon' });
    },
  });
  VI('lamplighter', 'a2', 'vault', {
    name: 'Pole Vault',
    desc: 'Vault on the pole to where you aim. Nothing touches you in the air, and you land in a ring of sparks.',
    cd: 5,
    aim: { shape: 'line', len: 96, w: 16, range: 0 },
    use(p) {
      p.iframes = max(p.iframes, 0.4);
      G.blinkTo(p, p.aim, 96);
      G.later(p, 0.05, () => {
        G.nova(p, p.x, p.y, 34 * reach(p), 20 * more(p), { color: '#ffd27a', status: { slow: 1 }, sfx: 'fire' });
        G.castFx('h_kindle', round(p.x), round(p.y + 16), {});
      });
    },
  });
  VI('lamplighter', 'a2', 'snuff', {
    name: 'Snuff Out',
    desc: 'Put every lamp out at once. Each goes in a burst that stuns, and Light a Lamp is ready again.',
    cd: 7,
    aim: self(50),
    use(p) {
      const L = lamps(p);
      L.forEach((m, i) => {
        G.later(p, i * 0.06, () => {
          G.nova(p, m.x, m.y - 6, 50, 40 * more(p), {
            color: '#ffd27a',
            status: { stun: 0.7 },
            kb: 120,
            sfx: 'explode',
          });
          G.delMinion(m);
        });
      });
      if (L.length) p.cd.a1 = 0;
      if (!L.length) G.float(p.x, p.y - 20, 'NO LAMPS', '#ffd27a');
    },
  });
  VI('lamplighter', 'ult', 'dawn', {
    name: 'First Light',
    desc: 'A blinding flash: everything within reach is stunned for 1.6s and scorched, and the bullets in the air are gone.',
    aim: self(130),
    use(p) {
      const r = 130 * reach(p);
      G.nova(p, p.x, p.y, r, 60 * more(p), {
        status: { stun: 1.6, burn: 2 },
        color: '#fff4c0',
        sfx: 'explode',
        ult: false,
      });
      G.clearBullets(p.x, p.y, r);
      G.castFx('h_flash', round(p.x), round(p.y), { r });
      G.shake(6);
      ultLock(p, 4);
    },
  });
  VI('lamplighter', 'ult', 'gasworks', {
    name: 'Gasworks',
    desc: 'Six lamps ring the place you aim, all wired together, for 8s. When they go out, they go out with a bang.',
    aim: { shape: 'circle', r: 64, range: 120 },
    use(p) {
      const t = G.aimPoint(p, 120, 60);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        plant(p, t.x + cos(a) * 60, t.y + sin(a) * 50, 8, { free: 1 });
      }
      G.later(p, 8, () => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          G.nova(p, t.x + cos(a) * 60, t.y + sin(a) * 50, 40, 34 * more(p), {
            color: '#ff9a3c',
            status: { burn: 2 },
            sfx: 'explode',
          });
        }
      });
      G.castSfx('bell', t.x, t.y);
      ultLock(p, 8);
    },
  });
  G.lamplighter = { lamps, lit, wires, plant };
}
