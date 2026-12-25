// Emberforge — the enemies.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, P, SK, near, hang, during } = kit;
  const shared = (G.kits.forge = {});

  // Clinkerjaw — segmented slag wyrm

  // ---------- enemies
  const E = G.enemies;
  const S = G.draw;
  const lob = (e, x, y, d = 1, o = {}) =>
    G.strike({
      team: 'e',
      shape: 'circle',
      x,
      y,
      r: 14,
      delay: d,
      active: 1.7,
      tick: 0.9,
      dmg: 1,
      style: 'fire',
      look: 'lob',
      lx: Math.round(e.x),
      ly: Math.round(e.y - 14),
      src: E[e.type].name,
      ...o,
    });
  E.forge_cinder = {
    name: 'Cinder Fiend',
    floor: 3,
    hp: 18,
    speed: 50,
    r: 6,
    cost: 1,
    color: '#ff8a1e',
    light: 34,
    draw(c, e, o) {
      const h = e.anim === 2 ? sin(Math.min(1, e.at / 0.5) * PI) * 20 : 0;
      const q =
        e.anim === 1
          ? { sx: 1.25, sy: 0.7 }
          : h > 2
            ? { sx: 0.9, sy: 1.15 }
            : e.anim === 3 && e.at < 0.15
              ? { sx: 1.3, sy: 0.65 }
              : {};
      S(c, 'forge_cind', e.t * 8, e.x, e.y - h, { ...o, ...q });
      if (G.frame % 7 === 0) {
        G.part({ x: e.x + rnd(-4, 4), y: e.y - 12 - h, vy: -24, life: 0.5, col: '#ffb52a' });
      }
    },
    *brain(e) {
      for (let i = 0, n = G.R.i(2, 4); i < n; i++) {
        G.setAnim(e, 1);
        yield G.R.range(0.22, 0.4);
        const a = G.ai.aim(e) + G.R.range(-0.35, 0.35);
        const D = Math.min(1, G.ai.dist(e) / 60);
        G.setAnim(e, 2);
        yield* during(0.5, d => {
          const t = near(e);
          if (G.dist(e.x, e.y, t.x, t.y) > 14) G.ai.go(e, a, 105 * D + 20, d);
        });
        G.setAnim(e, 3);
        G.castFx('dust', e.x, e.y + 5);
        yield 0.12;
      }
      P(e, 'fan', { k: 'forge_ember', n: 3, arc: 0.5, a: G.ai.aim(e), s: 92, sfx: 'eshoot' });
      G.setAnim(e, 0);
      yield 0.5;
    },
    onDeath(e) {
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 24,
        delay: 0.7,
        dmg: 1,
        style: 'blast',
        sfx: 'explode',
        src: 'a dying Cinder Fiend',
      });
    },
  };
  E.forge_slinger = {
    name: 'Slag Slinger',
    floor: 3,
    hp: 32,
    speed: 34,
    r: 7,
    cost: 2,
    color: '#eb9850',
    draw(c, e, o) {
      const m = e.face;
      const k = e.anim === 1 ? -Math.min(1.3, e.at * 3) : e.anim === 2 ? Math.min(1.5, -1.3 + e.at * 22) : -0.35;
      S(c, 'forge_ladle', e.anim === 2 ? 1 : 0, e.x + 8 * m, e.y - 1, { rot: k * m, flash: o.flash });
      S(c, 'forge_sling', e.anim ? 0 : e.t * 6, e.x, e.y, o);
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1, 1.7), d => G.ai.strafe(e, d, 90, 160));
      G.setAnim(e, 1);
      yield 0.45;
      G.setAnim(e, 2);
      G.castSfx('eshootBig', e.x, e.y);
      const t = near(e);
      const n = G.R.i(2, 3);
      lob(e, t.x, t.y, 1);
      for (let i = 1; i < n; i++) {
        const a = G.R.range(0, TAU);
        lob(e, t.x + cos(a) * 34, t.y + sin(a) * 34, 1 + i * 0.18);
      }
      yield 0.7;
    },
  };
  E.forge_bellows = {
    name: 'Bellows Brute',
    floor: 3,
    hp: 44,
    speed: 26,
    r: 10,
    cost: 3,
    color: '#8fa044',
    draw(c, e, o) {
      const f = e.anim === 1 ? 1 : e.anim === 2 ? 2 : 0;
      const k =
        e.anim === 1
          ? 1 + Math.min(0.28, e.at * 0.4)
          : e.anim === 2
            ? 1 + sin(e.at * 30) * 0.04
            : 1 + sin(e.t * 5) * 0.03;
      S(c, 'forge_bell', f, e.x + (e.anim === 1 && e.at > 0.4 ? (G.frame % 4 < 2 ? 1 : 0) : 0), e.y, {
        ...o,
        sx: k,
        sy: k * (e.anim === 0 ? 2 - k : 1),
      });
      if (e.anim === 1 && G.frame % 3 === 0) {
        const a = rnd(0, TAU);
        G.part({
          x: e.x + e.face * 14 + cos(a) * 26,
          y: e.y + sin(a) * 26,
          vx: -cos(a) * 60,
          vy: -sin(a) * 60,
          life: 0.4,
          col: '#ffb52a',
        });
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(0.9, 1.6), d => {
        if (G.ai.dist(e) > 60) G.ai.chase(e, d);
      });
      const a = G.ai.aim(e, 0.3);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 1);
      G.castSfx('wind', e.x, e.y);
      SK(e, {
        shape: 'cone',
        len: 74,
        arc: 1,
        ang: a,
        delay: 0.85,
        active: 0.5,
        tick: 0.9,
        style: 'fire',
        sfx: 'fireball',
      });
      yield 0.85;
      G.setAnim(e, 2);
      for (let i = 0; i < 4; i++) {
        P(e, 'fan', { k: 'forge_ember', n: 5 - (i % 2), arc: 1.05, a, s: 66 + i * 16 });
        yield 0.16;
      }
      G.setAnim(e, 0);
      yield 0.9;
    },
  };
  E.forge_guard = {
    name: 'Anvil Guard',
    floor: 3,
    hp: 72,
    speed: 27,
    r: 10,
    cost: 4,
    color: '#aca4bc',
    heavy: true,
    barY: 18,
    onHurt(e, dmg, pid, ang) {
      if (e.anim === 0 && Math.abs(G.angDiff(ang + PI, e.aux)) < 0.95) {
        if (G.frame % 6 === 0) G.castSfx('clink', e.x, e.y);
        G.castFx('spark', e.x + cos(e.aux) * 12, e.y + sin(e.aux) * 9, { color: '#ffd84a' });
        return dmg * 0.3;
      }
    },
    draw(c, e, o) {
      const m = e.face;
      const a = e.aux;
      const up =
        e.anim === 1 ? -2.3 * Math.min(1, e.at * 3) : e.anim === 2 ? -2.3 + Math.min(1, e.at * 12) * 3.9 : -0.3;
      const sh = () =>
        S(c, 'forge_shield', 0, e.x + cos(a) * 12, e.y - 2 + sin(a) * 7, {
          flash: o.flash,
          sx: Math.max(0.45, Math.abs(sin(a)) * 0.6 + 0.55),
          sy: 1,
        });
      if (sin(a) < 0 && !e.anim) sh();
      S(c, 'forge_kni', e.anim ? 0 : e.t * 5, e.x, e.y, o);
      S(c, 'forge_mallet', 0, e.x - (e.anim ? -9 : 9) * m, e.y - 4, { rot: up * m, flash: o.flash });
      if (e.anim) {
        S(c, 'forge_shield', 0, e.x - 11 * m, e.y + 2, { flash: o.flash });
      } else if (sin(a) >= 0) sh();
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.5, 2.4), d => {
        e.aux = G.r2(G.turn(e.aux, G.ai.aim(e), 1.9 * d));
        if (G.ai.dist(e) > 34) G.ai.chase(e, d);
      });
      G.setAnim(e, 1);
      const a = G.ai.aim(e);
      e.face = cos(a) > 0 ? 1 : -1;
      const x = e.x + cos(a) * 20;
      const y = e.y + sin(a) * 20;
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 26,
        delay: 0.75,
        dmg: 1,
        style: 'blast',
        kb: 130,
        sfx: 'stomp',
        src: 'an Anvil Guard',
      });
      yield 0.72;
      G.setAnim(e, 2);
      yield 0.06;
      const g = a + G.R.range(-0.8, 0.8);
      G.pat('ring', { k: 'forge_wave', x, y, n: 20, a: g, gap: [g, 0.4], s: 84, src: 'an Anvil Guard' });
      yield 1.1;
    },
  };
  E.forge_apprentice = {
    name: 'Apprentice Smith',
    floor: 3,
    hp: 34,
    speed: 38,
    r: 7,
    cost: 3,
    color: '#e8703a',
    draw(c, e, o) {
      const m = e.face;
      const w = e.anim === 1;
      const k = w ? Math.abs(sin((e.at * PI) / 0.34)) : 0;
      const mallet = (dx, rot) =>
        S(c, 'forge_mallet', 0, e.x + dx * m, e.y - 1, { sx: 0.7, sy: 0.7, rot: rot * m, flash: o.flash });
      // at rest the mallet hangs behind, so that it does not cover the face
      if (!w) mallet(-5, -0.4);
      S(c, 'forge_appr', w ? 0 : e.t * 7, e.x, e.y, o);
      if (w) {
        S(c, 'forge_anvil', 0, e.x + 14 * m, e.y + 3);
        c.fillStyle = '#ffd84a';
        c.fillRect((e.x + 8 * m - 3) | 0, (e.y - 6) | 0, 13, 2);
        if (k < 0.12 && G.frame % 2) {
          G.burst(e.x + 14 * m, e.y - 6, 5, ['#ffd84a', '#fff', '#ff8a1e'], 80, 0.3);
        }
      }
      if (w) mallet(6, 1.5 - k * 2);
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1, 1.6), d => G.ai.strafe(e, d, 80, 140));
      const t = near(e);
      e.face = t.x > e.x ? 1 : -1;
      G.setAnim(e, 1);
      for (let i = 0; i < 3; i++) {
        yield 0.34;
        G.castSfx('clink', e.x, e.y);
        const x = e.x + (i - 1) * 20;
        const y = e.y - 26 - (i === 1 ? 6 : 0);
        const q = near(e);
        hang([x, y, G.ang(x, y, q.x, q.y), 0.75 + (2 - i) * 0.1], {
          k: 'forge_sword',
          s: 60,
          acc: 330,
          max: 240,
          life: 4,
          src: 'a hammer',
        });
      }
      yield 0.5;
      G.setAnim(e, 0);
      yield 0.9;
    },
  };

  // used by the other files of this group
  Object.assign(shared, { E, S, lob });
}
