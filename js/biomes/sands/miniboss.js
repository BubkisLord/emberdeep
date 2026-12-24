// Sandglass Tomb — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, box, P, near, during } = kit;
  const shared = G.kits.sands;
  const { slowZone, bubble, E, S } = shared;

  // ---------- miniboss: the Second Hand, a clockwork scorpion that strikes on the hour

  E.sands_scorpion = {
    name: 'The Glass Scorpion',
    title: 'Never Early, Never Late',
    floor: 3,
    hp: 430,
    speed: 52,
    r: 16,
    cost: 9,
    color: '#ffc53a',
    heavy: true,
    barY: 34,
    immune: ['stun'],
    sh: 6,
    think(e) {
      const b = box(e);
      e.x = G.clamp(e.x, b.x0 + 24, b.x1 - 24);
      e.y = G.clamp(e.y, b.y0 + 16, b.y1 - 14);
    },
    draw(c, e, o) {
      const m = e.face;
      const F = { flash: o.flash };
      const sn = e.anim === 2 ? Math.floor(e.at * 5) % 2 : e.anim === 1 ? 1 : Math.sin(e.t * 2) > 0.6 ? 1 : 0;
      const w = sin(e.t * 3) * 0.15;
      c.save();
      c.translate(Math.round(e.x), Math.round(e.y));
      c.scale(m, 1);
      S(c, 'sands_claw', sn, 14, -8, { ...F, rot: -0.35 + w });
      S(c, 'sands_sco', e.anim === 0 ? e.t * 10 : 0, 0, 0, F);
      S(c, 'sands_claw', sn, 14, 8, { ...F, rot: 0.35 - w });
      let sx = -20;
      let sy = -2;
      let st = e.anim === 3 ? Math.min(1, e.at * 9) : 0;
      let up = e.anim === 1 ? Math.min(1, e.at * 3) : 0;
      for (let i = 0; i < 6; i++) {
        S(c, 'sands_tail', 0, sx, sy, F);
        const a = -PI / 2 - 0.9 + i * (0.42 + st * 0.12 - up * 0.06) + sin(e.t * 2 + i * 0.5) * 0.06;
        sx += cos(a) * 7.5;
        sy += sin(a) * 7.5;
      }
      const wa = m > 0 ? e.aux : PI - e.aux;
      S(c, 'sands_sting', 0, sx, sy, { ...F, rot: e.anim === 2 || e.anim === 1 ? wa : st ? 0.9 : -0.2 + w });
      c.restore();
    },
    *brain(e) {
      const mad = e.hp < e.maxHp * 0.5;
      const k = (e.data.k = ((e.data.k || 0) + G.R.i(1, 2)) % 3);
      G.setAnim(e, 0);
      yield* during(0.9, d => {
        if (G.ai.dist(e) > 60) {
          G.ai.chase(e, d);
        } else {
          G.ai.strafe(e, d, 60, 90);
        }
      });
      e.face = near(e).x > e.x ? 1 : -1;
      if (k === 0) {
        G.setAnim(e, 1);
        e.aux = -PI / 2;
        yield 0.4;
        G.setAnim(e, 2);
        for (let h = 0; h < (mad ? 24 : 16); h++) {
          const a = -PI / 2 + (h * PI) / 6;
          e.aux = G.r2(a);
          G.castSfx('click', e.x, e.y);
          P(e, 'line', { y: e.y - 20, k: 'sands_dart', n: 3, a, s: 70, s2: 120 });
          P(e, 'fan', { y: e.y - 20, k: 'sands_orb', n: 2, arc: PI * 1.05, a: a + PI, s: 62 });
          yield mad ? 0.15 : 0.2;
        }
        yield 0.3;
      } else if (k === 1) {
        for (let i = 0; i < (mad ? 5 : 3); i++) {
          const t = near(e);
          e.face = t.x > e.x ? 1 : -1;
          G.setAnim(e, 1);
          e.aux = G.r2(G.ai.aim(e));
          const x = t.x + (t.vx || 0) * 0.25;
          const y = t.y + (t.vy || 0) * 0.25;
          G.strike({
            team: 'e',
            shape: 'circle',
            x,
            y,
            r: 17,
            delay: 0.62,
            dmg: 1,
            style: 'blast',
            color: '#ff7ab0',
            sfx: 'heavySlash',
            src: e.data.nm || 'The Glass Scorpion',
          });
          yield* during(0.6, d => {
            if (G.dist(e.x, e.y, x, y) > 40) G.ai.go(e, G.ang(e.x, e.y, x, y), 120, d);
          });
          G.setAnim(e, 3);
          G.pat('ring', { k: 'sands_orb', x, y, n: 12, a: rnd(0, 1), s: 82, src: 'The Glass Scorpion' });
          yield 0.28;
        }
        yield 0.5;
      } else {
        G.setAnim(e, 1);
        G.castSfx('reset', e.x, e.y);
        yield 0.4;
        G.setAnim(e, 2);
        for (let i = 0; i < (mad ? 3 : 2); i++) {
          P(e, 'ring', {
            k: 'sands_orb',
            n: 20,
            a: G.ai.aim(e) + PI / 20,
            s: 150,
            acc: -80,
            min: -120,
            w: i % 2 ? 0.25 : -0.25,
            life: 5,
            sfx: 'eshoot',
          });
          yield 0.55;
          P(e, 'fan', { k: 'sands_viol', n: 5, arc: 1, a: G.ai.aim(e), s: 96, sfx: 'eshoot2' });
          yield 0.55;
        }
        yield 0.6;
      }
    },
  };
  G.f3.bubble = bubble;
  G.f3.slowZone = slowZone;
}
