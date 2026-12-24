// Prism Dream — the enemies.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const { sin, cos, abs, floor, round, min, max } = Math;
  const kit = G.kits.floor4;
  const { during, RGB, pat, enemy, rf } = kit;
  const shared = G.kits.crystal;
  const { Q, RAIN } = shared;

  // ---------- enemies

  const drift = function* (e, t, lo, hi) {
    yield* during(e, t, (e, d, u) => {
      const p = 0.4 + 1.3 * max(0, sin(u * 5));
      G.ai.strafe(e, d, lo, hi, e.speed * p);
    });
  };
  enemy('crystal_jelly', {
    name: 'Veil Drifter',
    hp: 24,
    speed: 46,
    r: 8,
    cost: 2,
    fly: true,
    color: '#f0dcff',
    light: 24,
    sh: 12,
    draw(c, e, o) {
      G.draw(c, 'crystal_jelly', e.t * 5, e.x, e.y - 4 + sin(e.t * 5) * 2, o);
      if (e.anim) G.glow(c, e.x, e.y - 5, 20, '#ffffff', 0.5);
    },
    *brain(e) {
      yield* drift(e, G.R.range(1.4, 2.2), 50, 110);
      G.setAnim(e, 1);
      yield 0.5;
      const a = G.ai.aim(e);
      pat('refract', {
        x: e.x,
        y: e.y - 4,
        a,
        s: 92,
        life: 0.8,
        arc: 1.5,
        m: 1,
        s2: 66,
        src: 'a Veil Drifter',
        sfx: 'eshoot2',
      });
      G.setAnim(e, 0);
      yield 0.3;
    },
    onDeath(e) {
      G.castSfx('chime', e.x, e.y);
      for (let i = 0; i < 3; i++) {
        const k = G.spawnEnemy('crystal_jellet', e.x + cos(i * 2.1) * 9, e.y + sin(i * 2.1) * 9, {
          room: e.room,
          owner: e.id,
        });
        if (k) {
          k.aux = i;
          k.spawnT = 0.35;
          k.kbx = cos(i * 2.1) * 150;
          k.kby = sin(i * 2.1) * 150;
        }
      }
    },
  });
  enemy('crystal_jellet', {
    name: 'Lesser Drifter',
    hp: 6,
    speed: 62,
    r: 5,
    cost: 1,
    fly: true,
    color: '#ffffff',
    sh: 8,
    draw(c, e, o) {
      G.draw(c, 'crystal_jellet' + (e.aux | 0), e.t * 7, e.x, e.y - 3 + sin(e.t * 7) * 2, { ...o, sx: 0.65 });
    },
    *brain(e) {
      yield* drift(e, G.R.range(0.8, 1.6), 30, 90);
      G.shoot({ k: RGB[e.aux | 0], x: e.x, y: e.y - 3, a: G.ai.aim(e), s: 82, src: 'a Lesser Drifter', sfx: 'eshoot' });
    },
  });

  enemy('crystal_prismite', {
    name: 'Prism Crawler',
    hp: 26,
    speed: 52,
    r: 8,
    cost: 2,
    color: '#dff6ff',
    light: 20,
    draw(c, e, o) {
      const j = e.anim === 1 ? abs(sin(min(1, e.at / 0.5) * PI)) * 12 : 0;
      G.draw(
        c,
        'crystal_prismite',
        e.anim === 2 ? 3 : j > 2 ? 2 : (e.t * 3) % 2,
        e.x + (e.anim === 2 ? sin(e.at * 50) : 0),
        e.y - j,
        o,
      );
      if (e.anim === 2) {
        for (let i = 0; i < 3; i++) {
          const a = e.at * 7 + i * 2.1;
          const r = 18 - e.at * 18;
          c.fillStyle = ['#ff3a6a', '#2ae07a', '#3a8aff'][i];
          G.dot(c, round(e.x + cos(a) * r), round(e.y - 4 + sin(a) * r), 3);
        }
      }
    },
    *brain(e) {
      for (let i = 0; i < 3; i++) {
        G.setAnim(e, 1);
        G.castSfx('step', e.x, e.y);
        yield* during(e, 0.5, (e, d) => G.ai.strafe(e, d, 80, 130, e.speed * 1.4));
        G.setAnim(e, 0);
        yield 0.25;
      }
      G.setAnim(e, 2);
      yield 0.6;
      const a = G.ai.aim(e, 0.2);
      const D = G.clamp(G.ai.dist(e) * 0.6, 40, 90);
      pat('refract', {
        x: e.x,
        y: e.y - 4,
        a,
        s: 125,
        life: D / 125,
        arc: 1.25,
        m: 3,
        s2: 72,
        src: 'a Prism Crawler',
        sfx: 'ice',
      });
      G.setAnim(e, 0);
      yield 0.5;
    },
  });
  /** looking-glass: a tarnished hand mirror; the face in it is pale, hollow-eyed and grinning too wide, and it screams when it strikes */

  enemy('crystal_glass', {
    name: 'False Mirror',
    hp: 36,
    speed: 38,
    r: 9,
    cost: 3,
    fly: true,
    color: Q.pk,
    light: 24,
    sh: 10,
    draw(c, e, o) {
      G.draw(c, 'crystal_glass', e.anim === 1 ? 2 : (e.t * 2) % 2, e.x, e.y - 3 + sin(e.t * 2.2) * 2, o);
      if (e.anim === 1) {
        G.glow(c, e.x, e.y - 8, 26, '#ffffff', 0.4);
        const k = (e.at * 2) % 1;
        c.strokeStyle = '#fff';
        c.globalAlpha = 1 - k;
        c.beginPath();
        c.arc(e.x, e.y - 8, 10 + k * 12, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      } else if (e.anim === 2 && G.frame % 3 === 0) {
        G.fx('f4_in', e.x, e.y - 8, { n: 1, r: 26, cols: ['#fff'] });
      }
    },
    onHurt(e, dmg, pid, ang) {
      if (e.anim !== 1) return;
      if (!(e.data.rt > G.time)) {
        e.data.rt = G.time + 0.2;
        G.castSfx('reflect', e.x, e.y);
        G.pat('fan', {
          n: 2,
          arc: 0.3,
          k: 'crystal_b',
          x: e.x - cos(ang) * 8,
          y: e.y - 5 - sin(ang) * 8,
          a: ang + PI,
          s: 98,
          src: 'your own reflection',
        });
        G.castSfx('clink', e.x, e.y);
      }
      return dmg * 0.1;
    },
    *brain(e) {
      yield* during(e, G.R.range(1.5, 2.2), (e, d) => G.ai.strafe(e, d, 70, 120));
      G.pat('fan', {
        n: 5,
        arc: 1.1,
        k: 'crystal_petal',
        x: e.x,
        y: e.y - 5,
        a: G.ai.aim(e),
        s: 76,
        src: 'a False Mirror',
        sfx: 'eshoot',
      });
      yield 0.5;
      G.setAnim(e, 2);
      yield 0.55;
      G.setAnim(e, 1);
      yield* during(e, 1.7, (e, d) => G.ai.chase(e, d, e.speed * 0.8));
      G.setAnim(e, 0);
      yield 0.3;
    },
  });
  /** hobbydream: a carousel horse gone wrong, cracked porcelain on a tarnished pole; a hollow eye, bared teeth and stained-glass mane */

  enemy('crystal_hobby', {
    name: 'Nightmare',
    hp: 60,
    speed: 40,
    r: 12,
    cost: 4,
    heavy: true,
    color: '#e0d4ff',
    light: 28,
    draw(c, e, o) {
      const b = e.anim === 2 ? abs(sin(e.at * 14)) * 6 : sin(e.t * 4) * 2 + 2;
      G.draw(
        c,
        'crystal_hobby',
        (e.t * (e.anim === 2 ? 14 : 5)) % 4,
        e.x + (e.anim === 1 ? sin(e.at * 45) : 0),
        e.y - b,
        { ...o, rot: e.anim === 1 ? -0.22 * e.face : e.anim === 3 ? 0.15 : 0 },
      );
      if (e.anim === 2 && G.frame % 2) {
        G.part({ x: e.x + rf(-5, 5), y: e.y + rf(-9, 5), life: 0.5, col: RAIN[(G.frame >> 1) % 6], size: 3 });
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1.2, 1.8), (e, d) => G.ai.strafe(e, d, 70, 120));
      let a = G.ai.aim(e);
      for (let i = 0; i < 3; i++) {
        e.face = cos(a) > 0 ? 1 : -1;
        let L = 0;
        let x = e.x;
        let y = e.y;
        while (L < 300 && !G.blocked(x, y, 7, true)) {
          x += cos(a) * 6;
          y += sin(a) * 6;
          L += 6;
        }
        G.setAnim(e, 1);
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y: e.y,
          ang: a,
          len: L + 8,
          w: 18,
          delay: i ? 0.5 : 0.7,
          active: 0.1,
          dmg: 0,
          style: 'slash',
        });
        if (!i) G.castSfx('chime', e.x, e.y);
        yield i ? 0.5 : 0.7;
        G.setAnim(e, 2);
        let u = 0;
        let d = DT;
        let c = 0;
        let hit = false;
        while (u < 1.4 && !hit) {
          hit = G.ai.go(e, a, 240, d);
          u += d;
          if ((c += d) > 0.12) {
            c = 0;
            G.shoot({
              k: RGB[floor(u * 8) % 3],
              x: e.x,
              y: e.y,
              a: a + ((floor(u * 8) % 2 ? 1 : -1) * PI) / 2,
              s: 1,
              acc: 45,
              max: 70,
              delay: 0.55,
              src: 'a Nightmare',
            });
          }
          d = yield 0;
        }
        G.castSfx('stomp', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 3 });
        a = G.ai.aim(e);
      }
      G.setAnim(e, 3);
      yield 1.2;
      G.setAnim(e, 0);
    },
  });
  /** prism wasp: a glass-winged wasp, faceted and narrow-waisted; red compound eyes and a long stinger */

  enemy('crystal_bee', {
    name: 'Glass Hornet',
    hp: 21,
    speed: 50,
    r: 7,
    cost: 2,
    fly: true,
    color: '#ffb0dc',
    light: 20,
    sh: 13,
    draw(c, e, o) {
      G.draw(c, 'crystal_bee', e.t * 16, e.x, e.y - 6 + sin(e.t * 2.6) * 4, { ...o, rot: sin(e.t * 2.6) * 0.15 });
    },
    *brain(e) {
      yield* during(e, G.R.range(1.3, 2), (e, d, u) => {
        const t = G.ai.target(e);
        if (t) {
          G.ai.go(e, G.ang(e.x, e.y, t.x, t.y) + (G.ai.dist(e) < 80 ? 1.9 : 0.9) * sin(u * 2.6 + e.id), e.speed, d);
        }
      });
      const t = G.ai.target(e);
      G.setAnim(e, 1);
      if (t) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 30,
          delay: 0.7,
          active: 3.2,
          dmg: 0,
          slowMul: 0.5,
          style: 'void',
          color: '#c88aff',
          quiet: 1,
          src: 'a droning song',
        });
      }
      G.castSfx('whisper', e.x, e.y);
      yield 0.8;
      for (let i = 0; i < 2; i++) {
        G.shoot({
          k: 'crystal_bub',
          x: e.x,
          y: e.y - 5,
          a: G.ai.aim(e) + (i ? 0.35 : -0.35),
          s: 62,
          acc: -10,
          min: 30,
          life: 1.7,
          end: 'ring5',
          src: 'a Glass Hornet',
          sfx: 'splash',
        });
        yield 0.25;
      }
      G.setAnim(e, 0);
      yield 0.4;
    },
  });
}
