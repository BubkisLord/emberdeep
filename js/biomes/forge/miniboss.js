// Emberforge — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, box, P, SK, near, during } = kit;
  const shared = G.kits.forge;
  const { E, S, lob } = shared;

  // ---------- miniboss: Clinkerjaw, the slag wyrm (body drawn from a locally kept trail)
  const trails = new Map();
  G.on('floor', () => trails.clear());
  function stepTrails() {
    for (const e of G.enemyList) {
      if (e.type === 'forge_wyrm') {
        let L = trails.get(e.id);
        if (!L || e.anim === 3) trails.set(e.id, (L = []));
        const h = L[0];
        if (!h || G.dist(h.x, h.y, e.x, e.y) > 3) L.unshift({ x: e.x, y: e.y });
        if (L.length > 34) L.length = 34;
      }
    }
  }
  E.forge_wyrm = {
    name: 'The Slag Serpent',
    title: 'Plumbing Problem',
    floor: 3,
    hp: 440,
    speed: 80,
    r: 14,
    cost: 9,
    color: '#ff8a1e',
    heavy: true,
    fly: true,
    drawHidden: true,
    light: 60,
    barY: 26,
    immune: ['stun', 'burn'],
    draw(c, e, o) {
      const T0 = trails.get(e.id) || [{ x: e.x, y: e.y }];
      if (e.anim === 3) {
        if (G.frame % 2) {
          G.part({
            x: e.x + rnd(-9, 9),
            y: e.y + rnd(-3, 5),
            vy: rnd(-40, -10),
            grav: 120,
            life: 0.45,
            col: ['#5b485e', '#ff8a1e', '#3a2d40'][(Math.random() * 3) | 0],
            size: 2,
          });
        }
        G.pen(c).ell(e.x, e.y + 4, 13 + sin(e.t * 14) * 2, 5, '#5e1612');
        G.pen(c).ell(e.x, e.y + 4, 9, 3, '#ff8a1e');
        return;
      }
      const rise = e.anim === 1 ? Math.min(1, e.at * 4) * 24 : e.anim === 2 ? 24 + sin(e.t * 4) * 3 : 6;
      const base = T0[T0.length - 1];
      for (let i = 9; i > 0; i--) {
        const p = T0[Math.min(T0.length - 1, i * 3 + 1)] || base;
        const k = Math.max(0, 1 - i / 6);
        const short = T0.length < 10;
        const x = short ? e.x - e.face * i * 1.2 + sin(e.t * 5 + i) * 2 : p.x;
        const y = (short ? e.y + 3 : p.y + 3) - rise * k * k;
        S(c, 'forge_wseg' + (i > 7 ? 2 : i > 3 ? 1 : 0), ((e.t * 4 + i) | 0) % 2, x, y, { flash: o.flash });
      }
      const run = e.anim === 4;
      S(
        c,
        'forge_whead',
        (e.anim === 2 && e.at % 0.55 < 0.3) || e.anim === 1 ? 1 : 0,
        e.x + (run ? 0 : e.face * 5),
        e.y - rise,
        { ...o, rot: run ? 0 : sin(e.t * 3) * 0.08 },
      );
    },
    *brain(e) {
      const mad = e.hp < e.maxHp * 0.5;
      G.setAnim(e, 3);
      e.flags |= 32;
      G.castSfx('crumble', e.x, e.y);
      yield* during(mad ? 0.9 : 1.3, d => {
        const a = G.ai.aim(e);
        if (G.ai.dist(e) > 8) G.ai.go(e, a, 105, d);
      });
      G.clampRoom(e);
      SK(e, {
        shape: 'circle',
        r: 30,
        delay: 0.8,
        dmg: 2,
        style: 'fire',
        look: 'erupt',
        kb: 160,
        src: 'Clinkerjaw, from below',
      });
      yield 0.8;
      e.flags &= ~32;
      const t = near(e);
      e.face = t.x > e.x ? 1 : -1;
      G.setAnim(e, 1);
      G.castSfx('bossRoar', e.x, e.y);
      const g = G.R.range(0, TAU);
      P(e, 'ring', { k: 'forge_slag', n: 14, a: g, s: 74 });
      P(e, 'ring', { k: 'forge_ember', n: 22, a: g, s: 112 });
      yield 0.8;
      if (G.R.chance(0.5)) {
        G.setAnim(e, 2);
        for (let i = 0; i < (mad ? 5 : 4); i++) {
          e.face = near(e).x > e.x ? 1 : -1;
          const a = G.ai.aim(e, 0.3);
          P(e, 'fan', {
            x: e.x + e.face * 18,
            y: e.y - 18,
            k: 'forge_slag',
            n: 3,
            arc: 0.7,
            a,
            s: 100,
            end: 'ring6',
            life: 1.3,
            sfx: 'fireball',
          });
          if (mad) {
            const q = near(e);
            lob(e, q.x + G.R.range(-30, 30), q.y + G.R.range(-30, 30), 1.1);
          }
          yield 0.55;
        }
      } else {
        G.setAnim(e, 4);
        let a = G.ai.aim(e) + 0.8;
        let n = 0;
        const b = box(e);
        yield* during(mad ? 3.2 : 2.6, (d, t) => {
          a = G.turn(a, G.ai.aim(e) + sin(t * 4) * 0.9, 2.6 * d);
          const X = e.x;
          const Y = e.y;
          G.ai.go(e, a, 100, d);
          e.x = G.clamp(e.x, b.x0 + 16, b.x1 - 16);
          e.y = G.clamp(e.y, b.y0 + 14, b.y1 - 14);
          if (t > n * 0.24) {
            n++;
            for (const s of [-1, 1]) {
              G.shoot({
                k: 'forge_ember',
                x: X,
                y: Y,
                a: a + (s * PI) / 2,
                s: 14,
                acc: 40,
                max: 74,
                life: 3.5,
                src: 'The Slag Serpent',
              });
            }
          }
        });
      }
      G.setAnim(e, 0);
      yield mad ? 0.5 : 0.9;
    },
    onDeath() {
      G.castSfx('explode', 0, 0);
    },
  };
  G.f3.lob = lob;
  G.f3.stepTrails = stepTrails;
}
