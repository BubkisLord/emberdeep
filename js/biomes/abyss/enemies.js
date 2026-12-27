// Sunken Trench — the enemies.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const { sin, min } = Math;
  const kit = G.kits.floor5;
  const { during, ringLine, rf, enemy, burst } = kit;

  // ---------- foes

  enemy('abyss_lantern', {
    name: 'Drowned Lure',
    hp: 14,
    speed: 62,
    r: 7,
    cost: 1,
    fly: true,
    color: '#4a86a0',
    light: 40,
    sh: 8,
    draw(c, e, o) {
      const y = e.y - 4 + sin(e.t * 3 + e.id) * 2;
      G.draw(c, 'abyss_lantern', e.anim ? 2 : (e.t * 5) % 2, e.x, y, o);
      G.glow(c, e.x + e.face * 8, y - 6, e.anim ? 10 + e.at * 14 : 12, '#6af0e0', 0.4);
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.8), (e, d) => G.ai.strafe(e, d, 60, 105));
      G.setAnim(e, 1);
      yield 0.5;
      G.pat('fan', {
        n: 3,
        arc: 0.5,
        k: 'abyss_bub',
        x: e.x,
        y: e.y - 4,
        a: G.ai.aim(e, 0.2),
        s: 92,
        sfx: 'eshoot',
        src: 'a Drowned Lure',
      });
      G.setAnim(e, 0);
      yield 0.3;
    },
  });

  enemy('abyss_puffer', {
    name: 'Spinewretch',
    hp: 27,
    speed: 50,
    r: 8,
    cost: 2,
    fly: true,
    color: '#ff8a6a',
    sh: 8,
    draw(c, e, o) {
      G.draw(
        c,
        'abyss_puffer',
        e.anim === 1 ? (e.at > 0.3 ? 2 : 1) : (e.t * 3) % 2,
        e.x + (e.anim ? sin(e.at * 55) : 0),
        e.y - 3 + sin(e.t * 3) * 2,
        o,
      );
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.7), (e, d) => (G.ai.dist(e) > 56 ? G.ai.chase(e, d) : G.ai.strafe(e, d, 40, 70)));
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.62;
      G.setAnim(e, 0);
      const a = G.ai.aim(e);
      G.pat('ring', { n: 12, k: 'abyss_spine', x: e.x, y: e.y - 3, a, s: 96, sfx: 'eshoot2', src: 'a Spinewretch' });
      yield 0.28;
      G.pat('ring', { n: 12, k: 'abyss_spine', x: e.x, y: e.y - 3, a: a + PI / 12, s: 74, src: 'a Spinewretch' });
      yield 0.6;
    },
  });

  enemy('abyss_jelly', {
    name: 'Drowned Veil',
    hp: 24,
    speed: 40,
    r: 8,
    cost: 2,
    fly: true,
    color: '#e07ac8',
    light: 34,
    sh: 12,
    draw(c, e, o) {
      const y = e.y - 6 + sin(e.t * 2.4 + e.id) * 3;
      G.glow(c, e.x, y, 20 + (e.anim ? e.at * 20 : 0), '#ff7ad0', e.anim ? 0.5 : 0.22);
      G.draw(c, 'abyss_jelly', e.t * 5, e.x, y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(1.1, 1.8), (e, d) => (G.ai.dist(e) > 70 ? G.ai.chase(e, d) : G.ai.wander(e, d)));
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 46,
        delay: 0.75,
        active: 0.3,
        dmg: 1,
        style: 'shock',
        color: '#ff9ad0',
        src: 'a Drowned Veil',
        sfx: 'zap',
      });
      yield 0.8;
      G.setAnim(e, 0);
      G.pat('ring', {
        n: 6,
        k: 'abyss_pearl',
        x: e.x,
        y: e.y - 4,
        a: G.ai.aim(e) + PI / 6,
        s: 46,
        acc: 26,
        max: 104,
        w: 0.5,
        src: 'a Drowned Veil',
      });
      yield 0.7;
    },
  });

  enemy('abyss_crab', {
    name: 'Carrion Crab',
    hp: 40,
    speed: 62,
    r: 10,
    cost: 3,
    color: '#d8443a',
    draw(c, e, o) {
      G.draw(c, 'abyss_crab', e.anim ? 2 : (e.t * 9) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
    },
    *brain(e) {
      const w = G.R.chance(0.5) ? 1 : -1;
      yield* during(e, G.R.range(1, 1.7), (e, d) => {
        const t = G.ai.target(e);
        if (t) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y) + (G.ai.dist(e) > 90 ? 0.7 : 1.6) * w, e.speed, d);
      });
      const a = G.ai.aim(e, 0.2);
      G.setAnim(e, 1);
      for (const q of [-0.38, 0.38]) {
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y: e.y,
          ang: a + q,
          len: 130,
          w: 14,
          delay: 0.62,
          active: 0.14,
          dmg: 1,
          style: 'slash',
          src: 'a pincer',
          sfx: 'heavySlash',
        });
      }
      yield 0.66;
      G.setAnim(e, 2);
      G.pat('fan', { n: 5, arc: 0.5, k: 'abyss_bub', x: e.x, y: e.y - 3, a, s: 80, s2: 80, src: 'a Carrion Crab' });
      yield 0.6;
      G.setAnim(e, 0);
    },
  });

  enemy('abyss_eel', {
    name: 'Deep Maw',
    hp: 62,
    speed: 74,
    r: 12,
    cost: 4,
    heavy: true,
    anchored: false,
    drawHidden: true,
    touch: e => (e.anim === 1 ? 0 : 1),
    color: '#1f7a5a',
    draw(c, e, o) {
      if (e.anim === 1) {
        const k = 0.7 + 0.3 * sin(e.t * 12);
        G.pen(c).ell(e.x, e.y, 12 * k, 5 * k, '#04141c');
        ringLine(c, e.x, e.y, 13, '#3ab07a', 0.6);
        if (G.frame % 3 === 0) {
          G.part({ x: e.x + rf(-9, 9), y: e.y, vy: -26, life: 0.5, col: '#8ae8d0', size: 2 });
        }
        return;
      }
      const u = e.anim === 2 ? min(1, e.at * 9) : 1;
      G.draw(c, 'abyss_eel', e.anim === 2 && e.at < 0.5 ? 1 : e.anim === 3 ? 1 : 0, e.x + sin(e.t * 5), e.y + 6, {
        ...o,
        sy: 0.2 + 0.8 * u,
      });
    },
    *brain(e) {
      G.setAnim(e, 1);
      e.flags |= HID;
      yield* during(e, G.R.range(0.8, 1.4), (e, d) => {
        if (G.ai.dist(e) > 8) G.ai.chase(e, d, 96);
      });
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 34,
        delay: 0.62,
        active: 0.15,
        dmg: 1,
        style: 'blast',
        color: '#3ab07a',
        src: 'a Deep Maw',
        sfx: 'stomp',
      });
      yield 0.62;
      e.flags &= ~HID;
      G.setAnim(e, 2);
      burst(e, ['#8ae8d0', '#fff', '#1f7a5a'], 18);
      yield 0.55;
      for (let i = 0; i < 2; i++) {
        G.setAnim(e, 3);
        const a = G.ai.aim(e, 0.15);
        yield 0.35;
        G.pat('fan', {
          n: 7,
          arc: 1.3,
          k: i ? 'abyss_spine' : 'abyss_bub',
          x: e.x,
          y: e.y - 8,
          a,
          s: 84 + i * 20,
          sfx: 'eshoot2',
          src: 'a Deep Maw',
        });
        G.setAnim(e, 0);
        yield 0.4;
      }
      yield 0.7;
    },
  });

  /** tube worms on a rock: they pull in when anyone comes close and can't be hurt, then plume out and spit. Right after spitting they are slow to pull back in */
  enemy('abyss_tubes', {
    name: 'Tube Colony',
    hp: 30,
    speed: 0,
    r: 9,
    cost: 2,
    anchored: true,
    heavy: true,
    touch: 0,
    color: '#e06a7a',
    sh: 12,
    immune: ['slow'],
    draw(c, e, o) {
      G.draw(c, 'abyss_tubes', e.anim === 1 ? 2 : e.anim === 2 ? 3 : Math.floor(e.t * 3) % 2, e.x, e.y, o);
    },
    *brain(e) {
      for (;;) {
        const t = G.ai.target(e);
        const near = t ? G.dist(e.x, e.y, t.x, t.y) : 999;
        if (near < 58) {
          if (e.anim !== 1) {
            G.setAnim(e, 1);
            e.flags |= 16;
            G.castSfx('clink', e.x, e.y);
          }
          yield 0.2;
          continue;
        }
        if (e.anim === 1) {
          e.flags &= ~16;
          G.setAnim(e, 0);
          yield 0.6;
          continue;
        }
        yield G.R.range(1.2, 1.8);
        if (!(G.ai.dist(e) < 240) || G.ai.dist(e) < 58) continue;
        G.setAnim(e, 2);
        G.castSfx('laserCharge', e.x, e.y);
        yield 0.55;
        const a = G.ai.aim(e, 0.15);
        G.pat('fan', {
          n: 3,
          arc: 0.36,
          k: 'abyss_pearl',
          x: e.x,
          y: e.y - 10,
          a,
          s: 96,
          sfx: 'eshoot2',
          src: 'a Tube Colony',
        });
        yield 0.3;
        G.pat('ring', { n: 8, k: 'abyss_bub', x: e.x, y: e.y - 10, a: a + PI / 8, s: 62, src: 'a Tube Colony' });
        // spat out and slow to close: get in now
        yield 1.2;
        G.setAnim(e, 0);
      }
    },
  });
}
