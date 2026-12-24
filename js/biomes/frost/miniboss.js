// Frostbound Vault — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, box, inB, P, SK, during } = kit;
  const shared = G.kits.frost;
  const { E, S } = shared;

  // ---------- miniboss: Grandfather Drift, a mammoth who has been napping since the last ice age and resents the interruption

  E.frost_mammoth = {
    name: 'The Avalanche',
    title: 'Woken Early',
    floor: 3,
    hp: 430,
    speed: 30,
    r: 19,
    cost: 9,
    color: '#7468b8',
    heavy: true,
    barY: 28,
    immune: ['stun'],
    sh: 8,
    think(e) {
      const b = box(e);
      e.x = G.clamp(e.x, b.x0 + 24, b.x1 - 24);
      e.y = G.clamp(e.y, b.y0 + 14, b.y1 - 12);
    },
    draw(c, e, o) {
      const m = e.face;
      const run = e.anim === 2;
      const k = e.anim === 1 ? Math.min(1, e.at * 2) : 0;
      const up = e.anim === 3 ? Math.max(0, sin(Math.min(1, e.at / 0.9) * PI)) : 0;
      const sh = e.anim === 1 ? (G.frame % 4 < 2 ? 1 : 0) : 0;
      const f = e.anim === 0 ? e.t * 4 : run ? e.at * 14 : 0;
      c.save();
      c.translate(Math.round(e.x) + sh, Math.round(e.y));
      c.scale(m, 1);
      if (up) {
        c.translate(-14, 0);
        c.rotate(-up * 0.35);
        c.translate(14, 0);
      }
      if (run) c.rotate(0.05);
      const q = { flash: o.flash };
      S(c, 'frost_tusk', 0, 23, -4, { ...q, rot: -k * 0.3 });
      S(c, 'frost_mam', f, 0, 0, q);
      S(c, 'frost_trunk', 0, 26, -10, {
        ...q,
        rot: -0.15 - k * 0.9 - up * 1.4 + sin(e.t * 2) * 0.12 - (e.anim === 4 ? 1.1 : 0),
      });
      S(c, 'frost_tusk', 0, 19, -2, { ...q, rot: -k * 0.3 });
      c.restore();
      if (run && G.frame % 2) {
        G.part({
          x: e.x - cos(e.aux) * 20,
          y: e.y + 8 + rnd(-4, 4),
          vy: rnd(-30, -5),
          life: 0.5,
          col: '#fff',
          size: 2,
        });
      }
      if (e.anim === 1 && G.frame % 6 === 0) {
        G.part({ x: e.x + m * 30, y: e.y + 4, vx: m * 40, vy: 4, life: 0.5, col: '#dff', size: 3, drag: 3 });
      }
    },
    *brain(e) {
      const k = G.R.pick(e.data.last === 1 ? [0, 2, 3] : e.data.last === 2 ? [0, 1, 3] : [0, 1, 2, 3]);
      const mad = e.hp < e.maxHp * 0.5;
      e.data.last = k;
      G.setAnim(e, 0);
      yield* during(0.7, d => G.ai.chase(e, d, 34));
      if (k <= 1) {
        for (let j = 0; j < (mad ? 3 : 2); j++) {
          G.setAnim(e, 1);
          e.aux = G.r2(G.ai.aim(e, 0.3));
          e.face = cos(e.aux) > 0 ? 1 : -1;
          SK(e, {
            shape: 'line',
            ang: e.aux,
            len: 190,
            w: 34,
            delay: 0.75,
            active: 0.004,
            dmg: 0,
            style: 'ice',
            quiet: 1,
          });
          yield 0.75;
          G.setAnim(e, 2);
          G.castSfx('stomp', e.x, e.y);
          let stop = 0;
          let n = 0;
          yield* during(0.95, (d, t) => {
            if (stop) return;
            if (
              G.ai.go(e, e.aux, 215, d) ||
              !inB(box(e), e.x, e.y, 15) ||
              e.x < box(e).x0 + 26 ||
              e.x > box(e).x1 - 26
            ) {
              stop = 1;
              G.castSfx('explode', e.x, e.y);
              G.castFx('f3_ring', e.x, e.y, { b: 60, c: '#fff' });
              P(e, 'ring', { k: 'frost_shard', n: 16, a: rnd(0, 1), s: 86 });
              for (let i = 0; i < (mad ? 7 : 5); i++) {
                const s = G.freeSpot(e.room, 0);
                G.strike({
                  team: 'e',
                  shape: 'circle',
                  x: s.x,
                  y: s.y,
                  r: 13,
                  delay: 0.8 + i * 0.14,
                  dmg: 1,
                  style: 'ice',
                  look: 'icicle',
                  src: 'a falling icicle',
                });
              }
            }
            if (t > n * 0.12) {
              n++;
              for (const s of [-1, 1]) {
                G.shoot({
                  k: 'frost_flake',
                  x: e.x,
                  y: e.y,
                  a: e.aux + (s * PI) / 2,
                  s: 16,
                  acc: 34,
                  max: 70,
                  life: 3,
                  src: 'The Avalanche',
                });
              }
            }
          });
          G.setAnim(e, 0);
          yield 0.55;
        }
      } else if (k === 2) {
        G.setAnim(e, 4);
        G.castSfx('wind', e.x, e.y);
        yield 0.6;
        const a = G.ai.aim(e);
        for (let i = 0; i < (mad ? 5 : 4); i++) {
          P(e, 'fan', {
            x: e.x + e.face * 28,
            y: e.y - 6,
            k: 'frost_ball',
            n: 3 + (i % 2),
            arc: 0.9,
            a: G.turn(a, G.ai.aim(e), 0.5),
            s: 92,
            bounce: 1,
            life: 4,
            end: 'ring5',
            sfx: 'eshootBig',
          });
          yield 0.42;
        }
        yield 0.4;
      } else {
        for (let i = 0; i < (mad ? 3 : 2); i++) {
          G.setAnim(e, 0);
          yield 0.06;
          G.setAnim(e, 3);
          SK(e, { shape: 'circle', r: 44, delay: 0.85, dmg: 2, style: 'ice', kb: 150, sfx: 'stomp' });
          yield 0.85;
          G.castFx('f3_ring', e.x, e.y, { b: 90, c: '#dff6ff' });
          const g = G.ai.aim(e) + G.R.range(-0.7, 0.7);
          P(e, 'ring', { k: 'frost_flake', n: 30, a: g, gap: [g, 0.34], s: 82 });
          P(e, 'ring', { k: 'frost_shard', n: 10, a: g + 0.3, s: 118 });
          yield 0.35;
        }
        yield 0.5;
      }
    },
  };
  G.f3 = { box, atk: {} }; // atk: boss attack generators, exposed for G.setBrain in tests
}
