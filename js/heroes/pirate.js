// The Pirate — Captain Morrow. A six-shot revolver with a cylinder you can see, a reload you can do well or badly,
// and a last round that matters. A cutlass that loads while it cuts, a keg to shoot, and the ship's guns.
'use strict';
{
  const { W, M, C, FX, def, VI, at, wpn, rate, reach, fired, self, ps, R_, ultLock, fnPart, plot, bk, COL } = G.forge;
  const { more } = G.kits.heroes;
  const TAU = Math.PI * 2;
  const { sin, cos, round, min, max } = Math;

  Object.assign(COL, { pirate: '#ffb040' });
  const lv = (p, id) => G.lvOf(p, id);

  // ═════════ shot ═════════
  bk(
    'lead',
    6,
    4,
    1,
    px => {
      px(0, 1, 2, 2, '#6a4418');
      px(2, 1, 3, 2, '#c8ccd8');
      px(4, 1, 2, 1, '#fff');
    },
    { r: 3, orient: true, trail: '#b07a28' },
  );
  bk(
    'deadman',
    10,
    6,
    2,
    (px, f) => {
      px(0, 2, 3, 2, '#8a1428');
      px(2, 1, 6, 4, f ? '#ff6a3a' : '#ffb040');
      px(6, 2, 4, 2, '#fff4b0');
    },
    { r: 4.5, orient: true, fps: 14, trail: '#ff6a3a', light: '#ff9a3c' },
  );
  bk(
    'pellet',
    3,
    3,
    1,
    px => {
      px(0, 0, 3, 3, '#8a8ea0');
      px(1, 1, 1, 1, '#fff');
    },
    { r: 2, trail: '#6a6a7a' },
  );

  // ═════════ the guns: how many rounds, how fast they go in ═════════
  const GUNS = {
    revolver: { cap: 6, load: 0.3, cd: 0.24, sprite: 'revolver' },
    blunderbuss: { cap: 2, load: 0.55, cd: 0.5, sprite: 'blunder' },
    pepperbox: { cap: 10, load: 0.18, cd: 0.15, sprite: 'pepper' },
  };
  const gun = p => GUNS[(p.meta && p.meta.load && p.meta.load.fire) || 'revolver'] || GUNS.revolver;
  const cap = p =>
    R_(p, 'c_spot') && gun(p) === GUNS.revolver
      ? 4
      : gun(p).cap + (R_(p, 'c_seventh') && gun(p) === GUNS.revolver ? 1 : 0);
  const rounds = p => {
    const D = p.data;
    if (D.rd == null) D.rd = cap(p);
    return D.rd;
  };
  /** the reload: rounds go in one at a time; a hand sweeps the cylinder, and a press on the gold notch loads the rest at once */
  const SPIN = 0.9;
  const NOTCH = p => (R_(p, 'c_steady') ? 1.3 : 0.9);
  const startReload = p => {
    const D = p.data;
    if (D.rl || rounds(p) >= cap(p)) return;
    D.rl = { t: 0, n: 0, a: G.R.range(1.2, TAU - 1.2), fum: 0, tries: 0 };
    G.sfx('click', p.x, p.y);
  };
  const handAng = rl => (rl.t / SPIN) * TAU;
  const onNotch = (p, rl) => {
    const h = ((handAng(rl) % TAU) + TAU) % TAU;
    return Math.abs(G.angDiff(h, rl.a)) < NOTCH(p) / 2;
  };
  const fastHand = p => {
    const D = p.data;
    D.rd = cap(p);
    D.rl = null;
    D.hot = 1;
    G.float(p.x, p.y - 30, 'FAST HANDS', '#ffd060');
    G.castSfx('chime', p.x, p.y);
    if (lv(p, 'powderhorn')) {
      for (const q of G.alive()) {
        if ((q !== p || lv(p, 'powderhorn') >= 3) && G.dist(q.x, q.y, p.x, p.y) < 120) {
          G.buffPlayer(q, 'haste', lv(p, 'powderhorn') >= 2 ? 3 : 2);
        }
      }
    }
    if (R_(p, 'c_spin')) p.cd.a1 = max(0, p.cd.a1 - 1.5);
    if (R_(p, 'c_captain')) D.allDead = cap(p);
  };
  /** a press of reload: start one, or try for the notch */
  const reloadPress = p => {
    const D = p.data;
    if (!D.rl) {
      startReload(p);
      return;
    }
    const rl = D.rl;
    if (rl.fum > 0 || rl.tries) return;
    rl.tries = 1;
    if (onNotch(p, rl)) fastHand(p);
    else {
      rl.fum = R_(p, 'c_steady') ? 0.25 : 0.45;
      G.float(p.x, p.y - 30, 'FUMBLED', '#c8b8a0');
      G.sfx('clink', p.x, p.y);
    }
  };
  const stepReload = (p, dt) => {
    const D = p.data;
    const rl = D.rl;
    if (!rl) return;
    if (rl.fum > 0) {
      rl.fum -= dt;
      return;
    }
    rl.t += dt;
    const per = gun(p).load / rate(p);
    rl.n += dt;
    if (rl.n >= per) {
      rl.n -= per;
      D.rd = min(cap(p), rounds(p) + 1);
      G.sfx('click', p.x, p.y);
      if (D.rd >= cap(p)) D.rl = null;
    }
  };
  /** load n rounds at once, from anywhere (the cutlass, a roll) */
  const load = (p, n) => {
    const D = p.data;
    D.rd = min(cap(p), rounds(p) + n);
    if (D.rd >= cap(p)) D.rl = null;
  };

  // ═════════ firing ═════════
  /** the last round left in the cylinder is the dead man's round: it hits two and a half times as hard and goes through */
  const shoot = (p, o = {}) => {
    const D = p.data;
    const free = o.mul < 1 || o.free;
    if (!free) {
      if (rounds(p) <= 0) {
        G.sfx('click', p.x, p.y);
        startReload(p);
        return false;
      }
      D.rl = null; // firing cuts a reload short: what is in stays in
    }
    const last = !free && (rounds(p) === 1 || (D.allDead || 0) > 0);
    const hot = !free && D.hot;
    const q = at(p, o);
    const mul =
      (o.mul || 1) * more(p) * (hot ? 2 : 1) * (last ? (R_(p, 'c_spot') ? 4 : R_(p, 'c_deadman') ? 3.2 : 2.5) : 1);
    const G0 = gun(p);
    if (G0 === GUNS.blunderbuss) {
      for (let i = 0; i < 6; i++) {
        G.fire({
          p,
          k: last ? 'h_deadman' : 'h_pellet',
          s: G.R.range(260, 320),
          life: 0.34,
          dmg: 7 * mul,
          kb: 40,
          x: q.x + cos(p.aim) * 10,
          y: q.y + sin(p.aim) * 10,
          a: p.aim + (i - 2.5) * 0.11,
          pierce: last ? 2 : 0,
          sfx: i ? undefined : 'explode',
        });
      }
    } else {
      G.fire({
        p,
        k: last ? 'h_deadman' : 'h_lead',
        s: last ? 400 : 340,
        life: 0.62,
        dmg: (G0 === GUNS.pepperbox ? 9.5 : 15.5) * mul,
        kb: last ? 80 : 24,
        x: q.x + cos(p.aim) * 11,
        y: q.y + sin(p.aim) * 11,
        a: p.aim + (G0 === GUNS.pepperbox ? G.R.range(-0.06, 0.06) : 0),
        pierce: last ? 3 : 0,
        sfx: last ? 'explode' : 'shoot',
      });
    }
    if (!free) {
      if (!((D.colours || 0) > G.time)) D.rd = rounds(p) - 1;
      if (D.allDead > 0) D.allDead--;
      D.hot = 0;
      if (last) {
        G.castFx('h_muzzle', round(q.x + cos(p.aim) * 14), round(q.y + sin(p.aim) * 14), { big: 1 });
        G.shake(2);
        if (lv(p, 'deadmanscoin')) p.cd.a2 = max(0, p.cd.a2 - (lv(p, 'deadmanscoin') >= 2 ? 3 : 2));
      } else G.castFx('h_muzzle', round(q.x + cos(p.aim) * 12), round(q.y + sin(p.aim) * 12), {});
      if (rounds(p) <= 0) G.later(p, 0.25, () => startReload(p));
    }
    return true;
  };

  // ═════════ visuals ═════════
  FX.h_muzzle = (x, y, o) => {
    G.burst(
      x,
      y,
      o.big ? 10 : 4,
      o.big ? ['#fff4b0', '#ff9a3c', '#ff6a3a'] : ['#fff4b0', '#ffd060'],
      o.big ? 90 : 50,
      0.18,
    );
    G.part({ x, y, shape: 'ring', r0: 1, r1: o.big ? 12 : 6, life: 0.12, col: '#fff4b0', size: 1 });
  };
  FX.h_cannon = (x, y, o) => {
    // a black ball whistling down from high above, its shadow growing under it
    fnPart(o.t, (c, q) => {
      const k = min(1, q.t / q.life);
      const s = round(2 + k * 4);
      c.globalAlpha = 0.35 + 0.4 * k;
      G.pen(c).ell(x, y + 2, s, max(1, s / 2), '#000');
      c.globalAlpha = 1;
      const Y = y - (1 - k) * 160;
      plot(c, x - 2, Y - 2, 5, '#1a1a22');
      plot(c, x - 1, Y - 2, 2, '#5a5a6a');
    });
  };
  // ═════════ the keg (a2) ═════════
  const blowKeg = (p, m, big) => {
    if (m.data.gone) return;
    m.data.gone = 1;
    const r = (big ? 80 : 54) * reach(p) * (R_(p, 'c_powder') ? 1.25 : 1);
    G.nova(p, m.x, m.y - 4, r, (big ? 90 : 42) * more(p), {
      kb: 190,
      status: { burn: 2 },
      color: '#ff9a3c',
      sfx: 'explode',
    });
    G.clearBullets(m.x, m.y, r * 0.6);
    G.shake(big ? 6 : 4);
    if (lv(p, 'deadmanscoin') >= 3) p.data.allDead = max(p.data.allDead || 0, 1);
    G.delMinion(m);
  };
  M.h_keg = {
    r: 6,
    update(m, p) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      // a bullet of hers into the keg sets it off; the dead man's round sets it off twice as hard
      for (const b of G.bullets) {
        if (b.team !== 'p' || b.pid !== p.id || b.life <= 0) continue;
        if (G.dist(b.x, b.y, m.x, m.y - 5) < 9) {
          b.life = 0;
          blowKeg(p, m, b.k === 'h_deadman');
          return;
        }
      }
    },
    draw(c, m) {
      const blink = m.life < 1 && (m.t * 12) & 1;
      G.draw(c, 'h_keg', (m.t * 8) & 1, m.x, m.y, { flash: blink });
      if (G.frame % 5 === 0) G.part({ x: m.x + 2, y: m.y - 13, vy: -20, life: 0.3, col: '#ffd060' });
    },
    end(m, p) {
      if (p) blowKeg(p, m, false);
    },
  };

  // ═════════ his gun in his hand ═════════
  W.pirate = (c, p, x, y, a, s, age, o) => {
    if (o.dash) return;
    if (s === 'under') return;
    const kick = age < 0.1 ? (1 - age / 0.1) * 3 : 0;
    const sp = gun(p).sprite;
    const rl = p.data && p.data.rl;
    // tipped up while he reloads, so you can see he is doing it
    const ra = rl && p.local ? a - (p.face || 1) * 0.9 : a;
    wpn(c, sp, 0, x + cos(ra) * (6 - kick), y + 2 + sin(ra) * (5 - kick), ra, { flash: o.flash });
  };

  // ═════════ Captain Morrow ═════════
  def('pirate', {
    name: 'Pirate',
    title: 'Six Shots and a Grudge',
    botRange: 120,
    stats: { maxHp: 10, speed: 80 },
    blurb:
      'Lost a ship, a crew and an eye to whatever lives under the Sunken Trench. Kept the revolver, the cutlass and the grudge.',
    primary: {
      name: 'Revolver',
      desc: "Six rounds, hard-hitting. The last round left in the cylinder is the dead man's round: it hits two and a half times as hard and goes through foes. When it is empty you reload one round at a time; firing stops the reload with what is in.",
      pace: 0.24,
    },
    passive: {
      name: 'Fast Hands',
      desc: 'While you reload, a hand sweeps round the cylinder. Press reload as it crosses the gold notch to load every round at once, and your next shot hits 60% harder. Miss and you fumble for a moment.',
    },
    dashDur: 0.17,
    dashMul: 1.5,
    dashDesc: 'Roll: a quick tumble across the deck.',
    volley(p, o) {
      shoot(p, { ...o, free: true });
    },
    fire(p) {
      p.cd.fire = gun(p).cd / rate(p);
      if (shoot(p)) fired(p);
    },
    alt: {
      name: 'Reload',
      desc: 'Start reloading, or, while you reload, press again on the gold notch for Fast Hands.',
      cd: 0.12,
      free: true,
      minor: true,
      // a practice bot hits the notch on about half its reloads, like a person still learning it
      when: p => rounds(p) === 0 || (p.data.rl && !p.data.rl.tries && p.data.rl.a % 1 < 0.55 && onNotch(p, p.data.rl)),
      use(p) {
        const D = p.data;
        // one press, one try: holding the button does not keep trying
        if (D.altT && G.time - D.altT < 0.2) {
          D.altT = G.time;
          return;
        }
        D.altT = G.time;
        reloadPress(p);
      },
    },
    a1: {
      name: 'Cutlass',
      desc: 'A wide slash with the cutlass. Every foe it cuts slips a round back into the cylinder, up to 3.',
      cd: 4.5,
      aim: p => ({ shape: 'cone', len: 44 * reach(p), arc: 2.4, range: 0 }),
      use(p) {
        const spec = { shape: 'cone', ...at(p, {}), ang: p.aim, len: 44 * reach(p), arc: 2.4 };
        const n = G.enemyList.filter(e => !e.dead && !(e.flags & 32) && G.inStrike(spec, e.x, e.y, e.r)).length;
        ps(p, { ...spec, dmg: 26 * more(p), kb: 90, vis: 'slash', big: 1, sfx: 'heavySlash' });
        if (n) load(p, min(3, n) + (R_(p, 'c_spin') ? 1 : 0));
      },
    },
    a2: {
      name: 'Powder Keg',
      desc: "Roll a keg of powder where you aim. Shoot it to set it off; it goes off by itself after 4s. The dead man's round sets it off twice as big.",
      cd: 8,
      aim: { shape: 'circle', r: 54, range: 110 },
      use(p) {
        const t = G.aimPoint(p, 110, 70);
        const q = G.heroKit.landing(p, t.x, t.y);
        for (const m of G.minions.filter(m => m.type === 'h_keg' && m.pid === p.id)) blowKeg(p, m, false);
        G.addMinion(p, 'h_keg', q.x, q.y, 4, {});
        G.castSfx('crumble', q.x, q.y);
      },
    },
    ult: {
      name: 'Broadside',
      desc: "The ship's guns fire a line of cannonballs across where you aim, and your cylinder fills with six dead man's rounds.",
      aim: { shape: 'line', len: 220, w: 40, range: 0 },
      use(p) {
        const a = p.aim;
        for (let i = 0; i < 8; i++) {
          const d = 30 + i * 26;
          const x = p.x + cos(a) * d + G.R.range(-8, 8);
          const y = p.y + sin(a) * d + G.R.range(-8, 8);
          const t = 0.5 + i * 0.1;
          G.castFx('h_cannon', round(x), round(y), { t });
          ps(p, {
            shape: 'circle',
            x,
            y,
            r: 30 * reach(p),
            delay: t,
            dmg: 48 * more(p),
            kb: 150,
            style: 'blast',
            color: '#ff9a3c',
            sfx: 'explode',
            isUlt: 1,
          });
        }
        p.data.rd = cap(p);
        p.data.rl = null;
        p.data.allDead = 6;
        G.castSfx('bossRoar', p.x, p.y);
        ultLock(p, 2);
      },
    },
    update(p, dt) {
      if (!p.local) return;
      stepReload(p, dt);
    },
    onDash(p) {
      if (R_(p, 'c_roll')) load(p, 1);
    },
    botOk(p, k) {
      if (k === 'a2') return G.nearEnemy(p.x, p.y, 160);
      return true;
    },
  });
  G.pirate = { rounds, cap, load, startReload, reloadPress };

  // ═════════ the cylinder over his head ═════════
  {
    const base = C.pirate.draw;
    C.pirate.draw = (c, p, x, y, o = {}) => {
      base(c, p, x, y, o);
      if (!p.local || o.alpha != null || o.ghost || o.rot || p.downed) return;
      drawCylinder(c, p, round(x), round(y) - 44);
    };
  }
  /** six chambers in a ring: brass when loaded, dark when empty, the dead man's chamber red. While reloading, a hand sweeps
   *  round and the notch shows in gold. A full cylinder fades away after a moment, so it shows when it matters */
  const drawCylinder = (c, p, X, Y) => {
    const P = G.pen(c);
    const n = cap(p);
    const k = rounds(p);
    const D = p.data;
    const rl = D.rl;
    if (k < n || rl) D.cylT = G.time;
    const fade = 1 - min(1, max(0, (G.time - (D.cylT || -9) - 1.2) * 3));
    if (fade <= 0) return;
    const oa = c.globalAlpha;
    c.globalAlpha = oa * fade;
    const R = n > 6 ? 7 : 6;
    // a dark plate with a steel rim
    for (let dy = -R - 2; dy <= R + 2; dy++) {
      const w = Math.floor(Math.sqrt((R + 2.4) ** 2 - dy * dy));
      P(X - w, Y + dy, w * 2 + 1, 1, '#14101a');
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      P(round(X + cos(a) * (R + 2)), round(Y + sin(a) * (R + 2)), 1, 1, i < 14 ? '#8a90a0' : '#4a4e5a');
    }
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / n) * TAU;
      const px = round(X + cos(a) * (R - 2)) - 1;
      const py = round(Y + sin(a) * (R - 2)) - 1;
      const full = i < k;
      const dead = i === 0 || (D.allDead || 0) > 0;
      P(px, py, 3, 3, full ? (dead ? '#ff6a3a' : D.hot ? '#fff4b0' : '#ffd060') : dead ? '#5a1a18' : '#2e2a36');
      if (full) P(px, py, 1, 1, '#fff4b0');
    }
    if (rl) {
      for (let u = -0.5; u <= 0.5; u += 0.08) {
        const a = rl.a + u * NOTCH(p) - Math.PI / 2;
        P(round(X + cos(a) * (R + 4)), round(Y + sin(a) * (R + 4)), 2, 2, rl.tries ? '#6a5a30' : '#ffd060');
      }
      const h = handAng(rl) - Math.PI / 2;
      for (let r = 0; r <= R + 4; r++)
        P(round(X + cos(h) * r), round(Y + sin(h) * r), 1, 1, rl.fum > 0 ? '#ff4a3a' : '#ffffff');
    } else if (k === 0 && (G.time * 4) & 1) G.text(c, 'EMPTY', X, Y - 14, '#ff6a3a', 'c');
    c.globalAlpha = oa;
  };

  // ═════════ variants ═════════
  VI('pirate', 'fire', 'blunderbuss', {
    name: 'Blunderbuss',
    desc: "Two shells of scattershot instead of six rounds: a short, wide spray. The second shell is the dead man's round.",
    pace: 0.5,
    volley(p, o) {
      shoot(p, { ...o, free: true });
    },
    fire(p) {
      p.cd.fire = gun(p).cd / rate(p);
      if (shoot(p)) fired(p);
    },
  });
  VI('pirate', 'fire', 'pepperbox', {
    name: 'Pepperbox',
    desc: "Ten barrels: lighter, faster shots, a quicker reload, and the dead man's round still at the end.",
    pace: 0.15,
    volley(p, o) {
      shoot(p, { ...o, free: true });
    },
    fire(p) {
      p.cd.fire = gun(p).cd / rate(p);
      if (shoot(p)) fired(p);
    },
  });
  VI('pirate', 'a1', 'boot', {
    name: 'Boot to the Gut',
    desc: 'Kick the foe in front of you clean across the room, stunned, and slip a round in.',
    cd: 5,
    aim: { shape: 'cone', len: 34, arc: 1.4, range: 0 },
    use(p) {
      ps(p, {
        shape: 'cone',
        ...at(p, {}),
        ang: p.aim,
        len: 34 * reach(p),
        arc: 1.4,
        dmg: 16 * more(p),
        kb: 420,
        status: { stun: 1 },
        vis: 'slash',
        sfx: 'stomp',
      });
      load(p, 1);
    },
  });
  VI('pirate', 'a1', 'grog', {
    name: 'Bottle of Grog',
    desc: 'A long swig: Haste for 4s and every round back in the cylinder at once.',
    cd: 10,
    aim: self(20),
    use(p) {
      G.buffPlayer(p, 'haste', 4);
      load(p, cap(p));
      G.castSfx('splash', p.x, p.y);
      G.float(p.x, p.y - 22, 'HIC', '#ffd060');
    },
  });
  VI('pirate', 'a2', 'chain', {
    name: 'Chain Shot',
    desc: "Fire two balls chained together: they spin through everything in a line, slowing all they hit for 2s. Costs a round, and is the dead man's round if it is your last.",
    cd: 6,
    aim: { shape: 'line', len: 160, w: 20, range: 0 },
    use(p) {
      const last = rounds(p) === 1;
      if (rounds(p) <= 0) {
        G.float(p.x, p.y - 22, 'EMPTY', '#ff6a3a');
        return false;
      }
      p.data.rd = rounds(p) - 1;
      ps(p, {
        shape: 'line',
        ...at(p, {}),
        ang: p.aim,
        len: 160 * reach(p),
        w: 20,
        dmg: 30 * more(p) * (last ? 2.5 : 1),
        kb: 40,
        status: { slow: 2 },
        vis: 'slashpoke',
        sfx: 'explode',
      });
    },
  });
  VI('pirate', 'a2', 'overboard', {
    name: 'Over the Side',
    desc: 'A long diving roll where you aim, untouchable all the way, loading 3 rounds as you go.',
    cd: 6,
    aim: { shape: 'line', len: 90, w: 16, range: 0 },
    use(p) {
      p.iframes = max(p.iframes, 0.4);
      G.blinkTo(p, p.aim, 90);
      load(p, 3);
      G.castFx('spark', p.x, p.y, { color: '#ffd060' });
      G.castSfx('dash', p.x, p.y);
    },
  });
  VI('pirate', 'ult', 'colours', {
    name: 'Hoist the Colours',
    desc: 'For 6s your shots cost no rounds, and you and allies near you get Might and Haste.',
    aim: self(130),
    use(p) {
      p.data.colours = G.time + 6;
      p.data.rd = cap(p);
      p.data.rl = null;
      for (const q of G.alive()) {
        if (G.dist(q.x, q.y, p.x, p.y) < 130) {
          G.buffPlayer(q, 'might', 6);
          G.buffPlayer(q, 'haste', 6);
        }
      }
      G.castSfx('bell', p.x, p.y);
      ultLock(p, 6);
    },
  });
  VI('pirate', 'ult', 'fan', {
    name: 'Fan the Hammer',
    desc: 'Empty a dozen shots in a heartbeat across everything in front of you, then the cylinder is full again.',
    aim: { shape: 'cone', len: 180, arc: 1.2, range: 0 },
    use(p) {
      for (let i = 0; i < 12; i++) {
        G.later(p, i * 0.05, () => {
          const a0 = p.aim;
          p.aim = a0 + G.R.range(-0.5, 0.5);
          shoot(p, { free: true, mul: 1.6 });
          p.aim = a0;
        });
      }
      G.later(p, 0.65, () => {
        p.data.rd = cap(p);
        p.data.rl = null;
      });
      ultLock(p, 1);
    },
  });
}
