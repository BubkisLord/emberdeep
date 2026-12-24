// Frostbound Vault — the enemies.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, P, SK, near, hang, during } = kit;
  const shared = (G.kits.frost = {});

  // Glacier Brute — a wall that got bored

  // Abbot of the Six Arms — a very long beard, a very slow sermon

  // ---------- enemies
  const E = G.enemies;
  const S = G.draw;
  const bob = (e, k = 4, a = 1) => sin(e.t * k) * a;
  E.frost_mite = {
    name: 'Rime Biter',
    floor: 3,
    hp: 20,
    speed: 46,
    r: 6,
    cost: 1,
    color: '#7596d8',
    draw(c, e, o) {
      if (e.anim === 1) {
        S(c, 'frost_mite', 0, e.x + (G.frame % 4 < 2 ? 1 : -1), e.y, { ...o, sx: 1.12, sy: 0.82 });
      } else if (e.anim === 2) {
        S(c, 'frost_mite', 4 + (((e.at * 12) | 0) % 2), e.x, e.y, { ...o, flip: cos(e.aux) < 0 });
      } else {
        S(c, 'frost_mite', ((e.t * 8) | 0) % 4, e.x, e.y, o);
      }
      if (e.anim === 2 && G.frame % 2) {
        G.part({
          x: e.x - cos(e.aux) * 7,
          y: e.y + 4,
          vx: rnd(-20, 20),
          vy: rnd(-26, -6),
          life: 0.35,
          col: '#fff',
          grav: 60,
        });
      }
      if (e.anim === 1) G.text(c, '!', e.x, e.y - 20, '#ff6aa8', 'c');
    },
    *brain(e) {
      G.setAnim(e, 0);
      const w = G.R.range(0.7, 1.5);
      yield* during(w, d => G.ai.chase(e, d));
      if (G.ai.dist(e) > 150) return;
      G.setAnim(e, 1);
      e.aux = G.r2(G.ai.aim(e, 0.5));
      yield 0.5;
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      let a = e.aux;
      let n = 0;
      let hit = 0;
      yield* during(0.85, (d, t) => {
        const X = e.x;
        const Y = e.y;
        if (hit < 2 && G.ai.go(e, a, 175 * (1 - t * 0.7), d)) {
          hit++;
          const hx = Math.abs(e.x - X) < 0.4;
          a = hx ? PI - a : -a;
          e.aux = G.r2(a);
          G.castSfx('clink', e.x, e.y);
        }
        if (t > n * 0.2 + 0.1) {
          n++;
          G.shoot({
            k: 'frost_shard',
            x: e.x,
            y: e.y,
            a: a + PI + (n % 2 ? 0.9 : -0.9),
            s: 52,
            life: 2.6,
            src: 'a Rime Biter',
          });
        }
      });
      G.setAnim(e, 0);
      yield 0.5;
    },
  };
  E.frost_archer = {
    name: 'Hoarfrost Archer',
    floor: 3,
    hp: 28,
    speed: 42,
    r: 7,
    cost: 2,
    color: '#5a63a8',
    draw(c, e, o) {
      const dr = e.anim === 1;
      const a = dr || e.anim === 2 ? e.aux : e.face < 0 ? PI - 0.25 : 0.25;
      S(c, 'frost_arch', dr || e.anim === 2 ? 0 : ((e.t * 6) | 0) % 4, e.x, e.y, o);
      const k = dr ? Math.min(2, e.at * 3.4) : 0;
      const bx = e.x + cos(a) * 9;
      const by = e.y - 4 + sin(a) * 7;
      S(c, 'frost_bow', k, bx, by, { rot: a, flash: o.flash });
      if (dr) {
        S(c, 'bk_frost_shard', 0, bx - cos(a) * (k * 2 - 3), by - sin(a) * (k * 2 - 3), { rot: a });
      }
      if (dr) {
        c.globalAlpha = 0.25 + e.at * 0.5;
        c.fillStyle = '#ff4f9a';
        for (let i = 3; i < 26; i++) {
          c.fillRect((e.x + cos(a) * i * 9) | 0, (e.y - 4 + sin(a) * i * 9) | 0, 2, 1);
        }
        c.globalAlpha = 1;
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1, 1.8), d => G.ai.strafe(e, d, 90, 150));
      G.setAnim(e, 1);
      e.aux = G.r2(G.ai.aim(e));
      yield* during(0.45, d => {
        e.aux = G.r2(G.turn(e.aux, G.ai.aim(e, 0.5), 2 * d));
      });
      yield 0.3;
      G.setAnim(e, 2);
      const b = { k: 'frost_shard', y: e.y - 4 };
      P(e, 'line', { ...b, n: 3, a: e.aux, s: 130, s2: 185, sfx: 'arrow' });
      P(e, 'fan', { ...b, n: 4, a: e.aux, arc: 1.3, s: 88 });
      yield 0.6;
    },
  };
  E.frost_wisp = {
    name: 'Cold Wisp',
    floor: 3,
    hp: 22,
    speed: 40,
    r: 7,
    cost: 2,
    color: '#8fd8f8',
    fly: true,
    light: 34,
    draw(c, e, o) {
      const y = e.y - 5 + bob(e, 3, 2);
      const ex = e.anim === 1 ? 7 + e.at * 13 : 13;
      S(c, 'frost_wisp', e.t * 7, e.x, y, { ...o, sx: e.anim === 1 ? 1 + sin(e.at * 40) * 0.08 : 1 });
      if (e.anim !== 2 || e.at > 0.8) {
        for (let i = 0; i < 6; i++) {
          const a = e.t * (e.anim === 1 ? 7 : 2.2) + (i * TAU) / 6;
          S(c, 'frost_splint', 0, e.x + cos(a) * ex, y + 2 + sin(a) * ex * 0.7, { rot: a + PI / 2 });
        }
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.2, 2), d => G.ai.strafe(e, d, 60, 110));
      G.setAnim(e, 1);
      G.castSfx('chime', e.x, e.y);
      yield 0.6;
      G.setAnim(e, 2);
      const a = G.R.range(0, 1);
      P(e, 'ring', { k: 'frost_flake', n: 6, a, s: 74, w: 0.9, sfx: 'ice', life: 3.5 });
      P(e, 'ring', { k: 'frost_flake', n: 6, a, s: 74, w: -0.9, life: 3.5 });
      yield 0.8;
    },
    onDeath(e) {
      P(e, 'ring', { k: 'frost_flake', n: 6, a: G.ai.aim(e) + PI / 6, s: 60, life: 2.4 });
    },
  };
  E.frost_golem = {
    name: 'Glacier Brute',
    floor: 3,
    hp: 78,
    speed: 24,
    r: 12,
    cost: 4,
    color: '#a9cbf0',
    heavy: true,
    barY: 14,
    draw(c, e, o) {
      const u = e.anim === 1 ? Math.min(1, e.at * 3) : e.anim === 2 ? Math.max(-0.3, 0.9 - e.at * 14) : 0;
      const f = e.anim ? 0 : ((e.t * 4) | 0) % 4;
      const m = e.face;
      const sw = e.anim ? 0 : sin(e.t * 6) * 3;
      S(c, 'frost_fist', 0, e.x - 16 * m, e.y - 1 - u * 20 + sw, o);
      S(c, 'frost_golem', f, e.x, e.y + (e.anim === 1 ? -u * 2 : 0), o);
      S(c, 'frost_fist', 0, e.x + 16 * m, e.y + 1 - u * 20 - sw, o);
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.4, 2.2), d => {
        if (G.ai.dist(e) > 40) G.ai.chase(e, d);
      });
      G.setAnim(e, 1);
      const a = G.ai.aim(e);
      e.face = cos(a) > 0 ? 1 : -1;
      if (G.ai.dist(e) < 58) {
        SK(e, { shape: 'circle', r: 40, delay: 0.8, style: 'ice', kb: 120, sfx: 'stomp' });
        yield 0.8;
        G.setAnim(e, 2);
        G.castFx('f3_ring', e.x, e.y, { b: 46, c: '#dff6ff' });
        P(e, 'ring', { k: 'frost_shard', n: 14, a, s: 80 });
        yield 0.8;
      } else {
        for (let i = 1; i <= 7; i++) {
          const x = e.x + cos(a) * i * 21;
          const y = e.y + sin(a) * i * 21;
          if (!G.walkable(G.tileAt(x, y))) break;
          G.strike({
            team: 'e',
            shape: 'circle',
            x,
            y,
            r: 11,
            delay: 0.6 + i * 0.11,
            active: 0.3,
            dmg: 1,
            style: 'ice',
            look: 'spike',
            src: 'a Glacier Brute',
          });
        }
        yield 0.62;
        G.setAnim(e, 2);
        G.castSfx('stomp', e.x, e.y);
        P(e, 'fan', { k: 'frost_ball', n: 2, a, arc: 1.1, s: 70 });
        yield 1;
      }
    },
  };
  E.frost_abbot = {
    name: 'The Six-Armed Abbot',
    floor: 3,
    hp: 38,
    speed: 26,
    r: 8,
    cost: 3,
    color: '#7a62b8',
    barY: 16,
    draw(c, e, o) {
      const y = e.y - 3 + bob(e, 2, 1.5);
      const k = e.anim === 1 ? 1 + Math.min(0.5, e.at * 0.5) : 1;
      S(c, 'frost_halo', 0, e.x, y - 15, { rot: e.t * (e.anim === 1 ? 4 : 0.6), sx: k, alpha: 0.9 });
      S(c, 'frost_abb', e.t * 3, e.x, y, o);
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.2, 1.8), d => G.ai.strafe(e, d, 80, 140));
      G.setAnim(e, 1);
      G.castSfx('bell', e.x, e.y);
      yield 0.5;
      const t = near(e);
      const L = [];
      const a0 = G.R.range(0, 1);
      const D = G.clamp(G.dist(e.x, e.y, t.x, t.y), 60, 120);
      const q = G.ai.aim(e);
      const X = e.x + cos(q) * D * 0.45;
      const Y = e.y - 6 + sin(q) * D * 0.45;
      for (let i = 0; i < 6; i++) {
        const a = a0 + (i * PI) / 3;
        for (const [r, s] of [
          [14, 0],
          [26, 0],
          [26, 0.35],
          [26, -0.35],
        ]) {
          const x = X + cos(a + s) * r;
          const y = Y + sin(a + s) * r;
          if (G.shootable(G.tileAt(x, y))) L.push([x, y, a + s * 0.6, 0.8]);
        }
      }
      hang(L.flat(), { k: 'frost_held', s: 76, life: 4, sfx: 'ice', src: 'the Six-Armed Abbot' });
      for (const o of G.enemiesIn(e.x, e.y, 90)) {
        if (o !== e && !G.enemies[o.type].boss && o.hp < o.maxHp) {
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.15);
          G.castFx('heal', o.x, o.y);
        }
      }
      yield 1.3;
    },
  };

  // used by the other files of this group
  Object.assign(shared, { E, S });
}
