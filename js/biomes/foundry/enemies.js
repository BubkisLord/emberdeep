// Clockwork Foundry — the enemies.
'use strict';
{
  const PI = Math.PI;
  const kit = G.kits.floor2;
  const { HALF, during, inside, face, D, ev, pat, shoot } = kit;

  // ---- enemies ----

  G.enemies.foundry_ticker = {
    name: 'Gearmite',
    floor: 2,
    hp: 20,
    speed: 118,
    r: 7,
    cost: 1,
    color: '#e8b04a',
    anims: [
      { spr: 'foundry_ticker', fps: 16 },
      { spr: 'foundry_ticker_wind', fps: 10 },
      { spr: 'foundry_ticker_bonk', fps: 6 },
    ],
    *brain(e) {
      // winds itself up in front of you, then can barely steer
      G.setAnim(e, 1);
      face(e);
      G.castSfx('gear', e.x, e.y);
      yield G.R.range(0.6, 0.95);
      let a = G.ai.aim(e, 0.5);
      G.setAnim(e, 0);
      const bonk = yield* during(G.R.range(1.1, 1.6), dt => {
        a = G.turn(a, G.ai.aim(e), 1.5 * dt);
        return G.ai.go(e, a, e.speed, dt);
      });
      if (bonk) {
        G.setAnim(e, 2);
        G.castFx('foundry_cogs', e.x, e.y, { n: 4 });
        G.castSfx('clink', e.x, e.y);
        yield 0.7;
      }
    },
  };

  G.enemies.foundry_spitter = {
    name: 'Furnace Drone',
    floor: 2,
    hp: 34,
    speed: 36,
    r: 9,
    cost: 2,
    color: '#d97a48',
    light: 24,
    anims: [{ spr: 'foundry_tot', fps: 7 }, { spr: 'foundry_tot_hot', fps: 14 }, { spr: 'foundry_tot_fire' }],
    draw(c, e, o) {
      const A = this.anims[e.anim];
      const sh = e.anim === 1 ? Math.sin(G.time * 70) * 1.2 : 0;
      if (e.anim === 1 && ev(5)) {
        G.fx('foundry_steam', e.x - e.face * 5, e.y - 18, { n: 1, r: 4, up: 26 });
      }
      D(c, A.spr, e.at * (A.fps || 1), e.x + sh, e.y + 4, o);
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.3, 2), dt => G.ai.strafe(e, dt, 70, 125));
      G.setAnim(e, 1);
      face(e);
      G.castSfx('steam', e.x, e.y);
      yield 0.65;
      G.setAnim(e, 2);
      const a = G.ai.aim(e);
      for (let i = 0; i < 3; i++) {
        pat('fan', {
          k: 'foundry_rivet',
          x: e.x + e.face * 9,
          y: e.y - 3,
          a,
          n: i % 2 ? 3 : 4,
          arc: i % 2 ? 0.5 : 0.8,
          s: 26,
          acc: 95,
          max: 135,
          life: 4,
          sfx: 'eshoot',
        });
        yield 0.22;
      }
      yield 0.5;
    },
  };

  G.enemies.foundry_sawyer = {
    name: 'Sawcaster',
    floor: 2,
    hp: 32,
    speed: 44,
    r: 8,
    cost: 2,
    color: '#55b098',
    sh: 7,
    anims: [
      { spr: 'foundry_sawyer', fps: 8 },
      { spr: 'foundry_sawyer_wind', fps: 12 },
      { spr: 'foundry_sawyer_throw' },
      { spr: 'foundry_sawyer_bare', fps: 9 },
    ],
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1, 1.8), dt => G.ai.strafe(e, dt, 60, 110));
      G.setAnim(e, 1);
      face(e);
      G.castSfx('gear', e.x, e.y);
      yield 0.55;
      const a = G.ai.aim(e, 0.3);
      G.setAnim(e, 2);
      shoot({
        k: 'foundry_saw',
        x: e.x,
        y: e.y - 3,
        a,
        s: 175,
        acc: -150,
        min: -175,
        life: 2.25,
        ghost: 1,
        pierce: 9,
        sfx: 'slash',
      });
      yield 0.3;
      G.setAnim(e, 3);
      yield* during(1.8, dt => G.ai.wander(e, dt, 20));
      G.castSfx('clink', e.x, e.y);
    },
  };

  G.enemies.foundry_piston = {
    name: 'Press Golem',
    floor: 2,
    hp: 72,
    speed: 40,
    r: 12,
    cost: 4,
    heavy: true,
    color: '#b8782a',
    barY: 18,
    sh: 7,
    draw(c, e, o) {
      const h = e.anim === 2 ? Math.sin(Math.min(1, e.at / 0.55) * PI) * 26 : 0;
      D(
        c,
        ['foundry_stamp', 'foundry_stamp_sq', 'foundry_stamp_air', 'foundry_stamp_sq'][e.anim],
        e.at * 3,
        e.x,
        e.y + 5 - h,
        o,
      );
    },
    *brain(e) {
      G.setAnim(e, 0);
      face(e);
      yield G.R.range(0.7, 1.1);
      G.setAnim(e, 1);
      yield 0.35;
      const t = G.ai.target(e);
      if (!t) return;
      const a = G.ang(e.x, e.y, t.x, t.y);
      const d = Math.min(84, G.dist(e.x, e.y, t.x, t.y));
      let p = inside(e, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 16);
      if (G.blocked(p.x, p.y, 8, false)) p = { x: e.x, y: e.y };
      G.strike({
        team: 'e',
        shape: 'circle',
        x: p.x,
        y: p.y,
        r: 30,
        delay: 0.55,
        dmg: 1,
        style: 'blast',
        color: '#ffc04a',
        src: 'Press Golem',
        sfx: 'stomp',
      });
      G.setAnim(e, 2);
      const sx = e.x;
      const sy = e.y;
      yield* during(0.55, (dt, q) => {
        const k = Math.min(1, q / 0.55);
        e.x = G.lerp(sx, p.x, k);
        e.y = G.lerp(sy, p.y, k);
      });
      G.setAnim(e, 3);
      pat('ring', { k: 'foundry_cog', x: e.x, y: e.y, a: G.R.range(0, 1), n: 10, s: 95, acc: -40, min: 48, life: 4 });
      yield 0.7;
    },
  };

  G.enemies.foundry_wasp = {
    name: 'Copper Wasp',
    floor: 2,
    hp: 17,
    speed: 72,
    r: 6,
    cost: 1,
    fly: true,
    color: '#d97a48',
    sh: 14,
    draw(c, e, o) {
      D(
        c,
        e.anim ? 'foundry_wasp_hot' : 'foundry_wasp',
        e.at * 24,
        e.x + (e.anim ? Math.sin(G.time * 60) : 0),
        e.y - 4 + Math.sin(e.t * 5) * 2,
        o,
      );
    },
    *brain(e) {
      // lines up on a row or column, brakes, then drills a straight stitch of rivets
      G.setAnim(e, 0);
      const row = G.R.chance(0.5);
      const side = G.R.chance(0.5) ? 1 : -1;
      yield* during(G.R.range(1.2, 2.2), (dt, q) => {
        const t = G.ai.target(e);
        if (!t) return;
        const p = inside(e, t.x + (row ? side * 92 : 0), t.y + (row ? 0 : side * 72), 10);
        if (G.dist(e.x, e.y, p.x, p.y) < 6 && q > 0.5) return true;
        G.ai.go(e, G.ang(e.x, e.y, p.x, p.y), e.speed, dt);
      });
      const t = G.ai.target(e);
      if (!t) {
        yield 0.4;
        return;
      }
      face(e);
      const raw = G.ang(e.x, e.y, t.x, t.y);
      const a = Math.round(raw / HALF) * HALF;
      G.setAnim(e, 1);
      G.castSfx('gear', e.x, e.y);
      yield 0.5;
      pat('line', { k: 'foundry_rivet', x: e.x, y: e.y - 3, a, n: 5, s: 70, s2: 150, life: 4, sfx: 'eshoot' });
      pat('line', { k: 'foundry_rivet', x: e.x, y: e.y - 3, a: a + 0.16 * side, n: 2, s: 70, s2: 110, life: 4 });
      yield 0.5;
    },
  };
}
