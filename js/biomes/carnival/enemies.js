// The Last Carnival — the enemies.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, abs, min } = Math;
  const kit = G.kits.floor6;
  const { area, inA, during, lane, rush, stomp, enemy } = kit;
  const shared = G.kits.carnival;
  const { N, BALLS } = shared;

  // ---------- foes

  enemy('carnival_hound', {
    name: 'Flayed Hound',
    hp: 14,
    speed: 84,
    r: 7,
    cost: 1,
    color: '#ff5aa0',
    draw(c, e, o) {
      G.draw(c, 'carnival_hound', e.t * 9, e.x, e.y - abs(sin(e.t * 8)) * 4 + (e.anim ? 2 : 0), {
        ...o,
        sx: e.anim ? 1 + e.at * 0.5 : 1,
        sy: e.anim ? 1 + e.at * 0.4 : 1,
      });
    },
    *brain(e) {
      yield* during(e, G.R.range(0.8, 1.4), (e, d) => G.ai.strafe(e, d, 50, 90));
      const a = G.ai.aim(e, 0.2);
      G.setAnim(e, 1);
      lane(e, a, 110, 12, 0.5);
      yield 0.5;
      G.setAnim(e, 0);
      yield* rush(e, a, 110, 250);
      yield 0.7;
    },
    onDeath(e) {
      G.pat('ring', {
        n: 7,
        k: 'carnival_ball0',
        x: e.x,
        y: e.y,
        a: G.R.range(0, 1),
        s: 62,
        delay: 0.35,
        sfx: 'eshoot2',
        src: 'a bursting hound',
      });
    },
  });

  enemy('carnival_juggler', {
    name: 'Cutthroat',
    hp: 27,
    speed: 44,
    r: 7,
    cost: 2,
    color: N.go,
    draw(c, e, o) {
      G.draw(c, 'carnival_juggler', e.anim === 1 ? 2 : e.anim === 2 ? 3 : (e.t * 6) % 2, e.x, e.y, o);
      if (e.anim !== 2) {
        for (let i = 0; i < 3; i++) {
          const u = (e.t * (e.anim ? 2 : 1.1) + i / 3) % 1;
          G.draw(c, 'carnival_jball', i, e.x + cos(u * PI) * 9, e.y - 12 - sin(u * PI) * 17);
        }
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.strafe(e, d, 90, 145));
      G.setAnim(e, 1);
      yield 0.55;
      G.setAnim(e, 2);
      for (let i = 0; i < 3; i++) {
        G.pat('fan', {
          n: 3,
          arc: 0.7,
          k: BALLS[i],
          x: e.x,
          y: e.y - 8,
          a: G.ai.aim(e, 0.15),
          s: 78 + i * 18,
          bounce: 2,
          life: 4,
          sfx: 'eshoot',
          src: 'a Cutthroat',
        });
        yield 0.2;
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });

  enemy('carnival_jack', {
    name: 'The Box',
    hp: 36,
    speed: 0,
    r: 9,
    cost: 3,
    heavy: true,
    color: '#4a8ae8',
    draw(c, e, o) {
      const z = e.anim === 3 ? sin(min(1, e.at / 0.5) * PI) * 26 : 0;
      if (z) G.pen(c).ell(e.x, e.y + 5, 10, 4, 'rgba(0,0,0,.35)');
      G.draw(c, 'carnival_jack', e.anim === 2 ? 2 : 0, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y - z, o);
    },
    *brain(e) {
      yield G.R.range(0.4, 0.8);
      for (let i = 0; i < 2; i++) {
        const t = G.ai.target(e);
        if (!t) break;
        const a = G.ang(e.x, e.y, t.x, t.y);
        const L = min(80, G.dist(e.x, e.y, t.x, t.y));
        G.setAnim(e, 3);
        yield* rush(e, a, L, L / 0.5 + 1);
        G.castSfx('stomp', e.x, e.y);
        G.setAnim(e, 0);
        yield 0.22;
      }
      G.setAnim(e, 1);
      G.castSfx('gear', e.x, e.y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 40,
        delay: 0.7,
        active: 0.14,
        dmg: 1,
        style: 'slash',
        color: N.pk,
        src: 'the Box',
        sfx: 'heavySlash',
      });
      yield 0.72;
      G.setAnim(e, 2);
      G.pat('ring', {
        n: 14,
        k: 'carnival_corn',
        x: e.x,
        y: e.y - 8,
        a: G.ai.aim(e) + 0.22,
        s: 86,
        sfx: 'eshoot2',
        src: 'the Box',
      });
      yield 1;
      G.setAnim(e, 0);
    },
  });

  enemy('carnival_mime', {
    name: 'Hollow Mime',
    hp: 28,
    speed: 50,
    r: 7,
    cost: 2,
    color: '#e8e0f8',
    draw(c, e, o) {
      G.draw(c, 'carnival_mime', e.anim ? 2 : (e.t * 6) % 2, e.x, e.y, o);
      if (e.anim === 1) {
        const a = e.aux;
        c.save();
        c.translate(e.x, e.y - 4);
        c.rotate(a);
        c.globalAlpha = 0.3 + e.at * 0.6;
        c.fillStyle = '#d8f0ff';
        c.fillRect(13, -34, 4, 68);
        c.fillStyle = '#fff';
        c.fillRect(13, -34, 1, 68);
        c.restore();
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 80, 130));
      const a = G.ai.aim(e, 0.1);
      e.aux = G.r2(a);
      G.setAnim(e, 1);
      G.castSfx('clink', e.x, e.y);
      yield 0.65;
      const g = G.R.i(1, 6);
      G.pat('wall', {
        n: 9,
        sp: 14,
        k: 'carnival_corn',
        x: e.x + cos(a) * 16,
        y: e.y - 4 + sin(a) * 16,
        a,
        s: 98,
        gapI: [g, g],
        sfx: 'eshoot2',
        src: 'a wall that was not there',
      });
      G.setAnim(e, 2);
      yield 0.35;
      G.pat('fan', {
        n: 3,
        arc: 0.3,
        k: 'carnival_knife',
        x: e.x,
        y: e.y - 4,
        a: G.ai.aim(e, 0.2),
        s: 135,
        src: 'a Hollow Mime',
      });
      yield 0.5;
      G.setAnim(e, 0);
    },
  });

  enemy('carnival_eleph', {
    name: 'Chained Behemoth',
    hp: 66,
    speed: 32,
    r: 14,
    cost: 4,
    heavy: true,
    color: '#6e6890',
    draw(c, e, o) {
      G.draw(c, 'carnival_eleph', e.anim ? 2 : (e.t * 4) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.6), (e, d) => G.ai.chase(e, d));
      const a = G.ai.aim(e, 0.15);
      G.setAnim(e, 1);
      if (G.R.chance(0.5)) {
        G.castSfx('laserCharge', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'cone',
          x: e.x,
          y: e.y,
          ang: a,
          len: 96,
          arc: 1.1,
          delay: 0.72,
          active: 0.3,
          dmg: 1,
          style: 'holy',
          color: N.go,
          src: 'a Chained Behemoth',
          sfx: 'bossRoar',
        });
        yield 0.75;
        for (let i = 0; i < 3; i++) {
          G.pat('fan', {
            n: 7,
            arc: 1.6,
            k: BALLS[i],
            x: e.x,
            y: e.y - 6,
            a,
            s: 78 + i * 12,
            src: 'a Chained Behemoth',
          });
          yield 0.16;
        }
      } else {
        for (let i = 1; i < 4; i++) {
          G.strike({
            team: 'e',
            shape: 'ring',
            x: e.x,
            y: e.y,
            r: 20 + i * 26,
            r2: i * 26 - 4,
            delay: 0.4 + i * 0.3,
            active: 0.14,
            dmg: 1,
            style: 'blast',
            color: '#c89a6a',
            src: 'a crushing weight',
            quiet: 1,
          });
        }
        for (let i = 0; i < 3; i++) {
          yield i ? 0.3 : 0.7;
          stomp(e, 4);
        }
      }
      G.setAnim(e, 0);
      yield 0.8;
    },
  });

  /** the strongman: he lobs a cannonball where you are going, or stamps a ring out of the boards */
  G.fxTypes.carnival_lob = (x, y, o) =>
    G.part({
      x,
      y,
      life: o.t,
      fn(c, q) {
        const u = min(1, q.t / q.life);
        const bx = Math.round(x + (o.x2 - x) * u);
        const by = Math.round(y + (o.y2 - y) * u - sin(u * PI) * 56);
        c.fillStyle = 'rgba(0,0,0,.35)';
        c.fillRect(Math.round(x + (o.x2 - x) * u) - 3, Math.round(y + (o.y2 - y) * u) + 4, 7, 2);
        c.fillStyle = '#26262e';
        c.fillRect(bx - 3, by - 2, 7, 5);
        c.fillRect(bx - 2, by - 3, 5, 7);
        c.fillStyle = '#5a5a6a';
        c.fillRect(bx - 2, by - 2, 2, 2);
      },
    });
  enemy('carnival_strong', {
    name: 'Strongman',
    hp: 62,
    speed: 34,
    r: 11,
    cost: 4,
    heavy: true,
    color: '#843a40',
    draw(c, e, o) {
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 : Math.floor(e.t * 4) % 2;
      G.draw(c, 'carnival_strong', f, e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(1.2, 1.8), (e, d) => G.ai.chase(e, d));
      const t = G.ai.target(e);
      if (!t) {
        yield 0.5;
        return;
      }
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.55;
      if (G.dist(e.x, e.y, t.x, t.y) > 60) {
        const A = area(e);
        const [x, y] = inA(A, t.x + (t.vx || 0) * 0.6, t.y + (t.vy || 0) * 0.6, 20);
        G.setAnim(e, 2);
        G.castFx('carnival_lob', Math.round(e.x), Math.round(e.y - 26), {
          x2: Math.round(x),
          y2: Math.round(y),
          t: 0.9,
        });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: Math.round(x),
          y: Math.round(y),
          r: 26,
          delay: 0.9,
          active: 0.14,
          dmg: 1,
          style: 'blast',
          color: N.rd,
          src: 'a Strongman',
          sfx: 'stomp',
        });
        G.pat('ring', { n: 8, k: 'carnival_corn', x, y, a: G.R.range(0, PI), s: 64, delay: 0.92, src: 'a Strongman' });
        yield 1;
      } else {
        // too close to throw: he stamps, and the boards ring out all round but one way
        yield 0.15;
        G.setAnim(e, 0);
        stomp(e, 6);
        const a = G.ai.aim(e) + G.R.pick([-1, 1]) * 1.6;
        G.pat('ring', { n: 16, k: 'carnival_corn', x: e.x, y: e.y, a, s: 74, gap: [a, 0.45], src: 'a Strongman' });
        yield 0.5;
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });
}
