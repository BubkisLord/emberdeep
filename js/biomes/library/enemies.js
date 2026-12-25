// Sunless Library — the enemies.
'use strict';
{
  const kit = G.kits.floor2;
  const { HALF, during, room, face, D, ev, pat, shoot } = kit;
  const INK = '#7a6cff';

  // ---- enemies ----

  G.enemies.library_flutter = {
    name: 'Grimoire',
    floor: 2,
    hp: 15,
    speed: 62,
    r: 7,
    cost: 1,
    fly: true,
    color: '#d0505a',
    sh: 14,
    draw(c, e, o) {
      if (e.anim) {
        D(
          c,
          'library_flutter_shut',
          e.at * 9,
          e.x + (e.anim === 1 ? Math.sin(G.time * 60) : 0),
          e.y - 4 - (e.anim === 1 ? e.at * 10 : 0),
          o,
          { rot: e.anim === 2 ? (e.face < 0 ? -1 : 1) * e.at * 14 : 0 },
        );
      } else {
        D(c, 'library_flutter', e.t * 11 + e.id, e.x, e.y - 6 + Math.sin(e.t * 5 + e.id) * 3, o);
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.1, 2), dt => G.ai.strafe(e, dt, 60, 95));
      G.setAnim(e, 1);
      face(e);
      G.castSfx('page', e.x, e.y);
      yield 0.5;
      const a = G.ai.aim(e, 0.4);
      G.setAnim(e, 2);
      let q = 0.1;
      yield* during(0.6, dt => {
        q -= dt;
        if (q <= 0) {
          q = 0.19;
          for (const s of [-1, 1]) {
            shoot({ k: 'library_page', x: e.x, y: e.y - 4, a: a + s * 1.57, s: 46, acc: -10, min: 26, life: 3.2 });
          }
        }
        return G.ai.go(e, a, 185, dt);
      });
      G.castFx('library_pages', e.x, e.y, { n: 2 });
    },
  };

  G.enemies.library_inkling = {
    name: 'Ink Wretch',
    floor: 2,
    hp: 20,
    speed: 66,
    r: 7,
    cost: 1,
    fly: false,
    color: INK,
    drawHidden: true,
    noShadow: true,
    draw(c, e, o) {
      const px = G.pen(c);
      const k = e.anim === 1 ? 1 : e.anim === 2 ? 1 + e.at * 1.3 : 0;
      if (e.anim === 1 || e.anim === 2) {
        const w = 8 * k + Math.sin(e.t * 9) * 1.2;
        px.ell(e.x, e.y + 5, w + 1, 4.5 * k, '#8a7cff');
        px.ell(e.x, e.y + 5, w, 3.6 * k, '#0a0a1e');
        px(e.x - 3, e.y + 3, 2, 2, '#e0a23c');
        px(e.x + 2, e.y + 3, 2, 2, '#e0a23c');
        if (ev(10)) G.part({ x: e.x, y: e.y + 6, life: 0.9, col: '#4a42b8', size: 2 });
        return;
      }
      const pop = e.at < 0.2 ? 1.5 - e.at * 2.5 : 1;
      D(c, e.anim === 3 ? 'library_inkling_spit' : 'library_inkling', e.at * 7, e.x, e.y + 4, o, {
        sx: 2 - pop,
        sy: pop,
      });
    },
    *brain(e) {
      // a puddle with ambitions
      e.flags |= 32;
      G.setAnim(e, 1);
      const s = G.R.range(-1, 1);
      yield* during(G.R.range(1.1, 2), dt => {
        const t = G.ai.target(e);
        if (t && G.dist(e.x, e.y, t.x, t.y) < 44) return true;
        G.ai.chase(e, dt);
        G.ai.go(e, G.ai.aim(e) + 1.57, s * 30, dt);
      });
      G.setAnim(e, 2);
      G.castSfx('splash', e.x, e.y);
      yield 0.55;
      e.flags &= ~32;
      G.setAnim(e, 3);
      pat('ring', {
        k: 'library_blot',
        x: e.x,
        y: e.y - 4,
        a: G.R.range(0, 1),
        n: 8,
        s: 72,
        w: G.R.pick([-0.5, 0.5]),
        life: 3.5,
        sfx: 'eshoot',
      });
      yield 0.4;
      G.setAnim(e, 0);
      yield* during(1.2, dt => G.ai.wander(e, dt, 16));
    },
  };

  G.enemies.library_quill = {
    name: 'Quill Blade',
    floor: 2,
    hp: 30,
    speed: 56,
    r: 7,
    cost: 2,
    color: '#a8b8e8',
    sh: 7,
    draw(c, e, o) {
      const h = e.anim === 0 ? Math.abs(Math.sin(e.at * 7)) * 5 : 0;
      if (e.anim === 2) {
        for (let i = 1; i < 4; i++) {
          D(c, 'library_quill_aim', 0, e.x - Math.cos(e.aux) * i * 9, e.y + 4 - Math.sin(e.aux) * i * 9, o, {
            alpha: 0.4 - i * 0.1,
          });
        }
        D(c, 'library_quill_aim', 1, e.x, e.y + 4, o);
      } else {
        D(c, e.anim ? 'library_quill_aim' : 'library_quill', e.at * (e.anim ? 5 : 9), e.x, e.y + 4 - h, o);
      }
    },
    *brain(e) {
      // lunges along a ruled line and leaves a sentence behind
      G.setAnim(e, 0);
      yield* during(G.R.range(1, 1.7), dt => G.ai.strafe(e, dt, 65, 110));
      for (let k = 0; k < 2; k++) {
        G.setAnim(e, 1);
        face(e);
        const a = G.ai.aim(e, 0.25);
        e.aux = G.r2(a);
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y: e.y,
          ang: a,
          len: 122,
          w: 10,
          delay: 0.6,
          active: 0.16,
          dmg: 1,
          style: 'slash',
          src: 'a Quill Blade',
        });
        yield 0.6;
        G.setAnim(e, 2);
        G.castSfx('slash', e.x, e.y);
        let gone = 0;
        let nx = 14;
        let i = 0;
        const s = k ? -1 : 1;
        yield* during(0.3, dt => {
          const h = G.ai.go(e, a, 400, dt);
          gone += 400 * dt;
          if (gone > nx) {
            nx += 17;
            shoot({
              k: 'library_let' + (i++ % 4),
              x: e.x - Math.cos(a) * 10,
              y: e.y - 4 - Math.sin(a) * 10,
              a: a + s * HALF,
              s: 12,
              acc: 40,
              max: 74,
              delay: 0.65,
              life: 4,
            });
          }
          return h;
        });
        G.setAnim(e, 0);
        yield 0.5;
      }
      yield 0.5;
    },
  };

  G.enemies.library_scholar = {
    name: 'Hollow Scholar',
    floor: 2,
    hp: 30,
    speed: 34,
    r: 8,
    cost: 2,
    fly: true,
    color: '#8aa4e0',
    light: 34,
    sh: 10,
    draw(c, e, o) {
      const v = e.anim === 2 ? Math.max(0.05, 1 - e.at / 0.3) : e.anim === 3 ? Math.min(1, e.at / 0.3) : 0.92;
      D(
        c,
        e.anim === 1 ? 'library_scholar_cast' : 'library_scholar',
        e.at * 5,
        e.x,
        e.y + 3 + Math.sin(e.t * 2.5) * 2,
        o,
        { alpha: v, sx: e.anim > 1 ? Math.max(0.1, v) : 1, sy: 1 },
      );
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.1, 1.8), dt => {
        G.ai.strafe(e, dt, 95, 150);
        return G.ai.dist(e) < 42;
      });
      if (G.ai.dist(e) < 55) {
        G.setAnim(e, 2);
        G.castSfx('teleport', e.x, e.y);
        yield 0.3;
        const s = G.freeSpot(e.room && e.room.w ? e.room : room(e).r, 90, 8);
        e.x = s.x;
        e.y = s.y;
        G.setAnim(e, 3);
        yield 0.35;
      }
      G.setAnim(e, 1);
      face(e);
      G.castSfx('whisper', e.x, e.y);
      yield 0.55;
      const s = G.R.pick([-1, 1]);
      for (let i = 0; i < 4; i++) {
        shoot({
          k: 'library_let' + i,
          x: e.x + e.face * 7,
          y: e.y - 6,
          a: G.ai.aim(e) + s * (1.1 - i * 0.3),
          s: 74,
          home: 0.95,
          life: 2.8,
          sfx: 'eshoot',
        });
        yield 0.24;
      }
      yield 0.6;
    },
  };

  G.enemies.library_tome = {
    name: 'Chained Tome',
    floor: 2,
    hp: 76,
    speed: 27,
    r: 12,
    cost: 4,
    heavy: true,
    color: '#96283a',
    barY: 18,
    sh: 6,
    anims: [{ spr: 'library_golem', fps: 6 }, { spr: 'library_golem_up', fps: 10 }, { spr: 'library_golem_clap' }],
    draw(c, e, o) {
      const A = this.anims[e.anim];
      D(c, A.spr, e.at * (A.fps || 1), e.x, e.y + 5, o);
    },
    *brain(e) {
      // claps, and out come three lines of very small print
      G.setAnim(e, 0);
      yield* during(G.R.range(1.4, 2.1), dt => G.ai.chase(e, dt));
      G.setAnim(e, 1);
      face(e);
      yield 0.75;
      const a = G.ai.aim(e);
      G.setAnim(e, 2);
      G.castSfx('stomp', e.x, e.y);
      G.castFx('library_pages', e.x + e.face * 12, e.y - 6, { n: 5 });
      if (G.ai.dist(e) < 60) {
        G.strike({
          team: 'e',
          shape: 'cone',
          x: e.x,
          y: e.y,
          ang: a,
          len: 40,
          arc: 1.4,
          delay: 0.02 + 0.45,
          dmg: 1,
          style: 'slash',
          src: 'Chained Tome',
        });
      }
      let g = G.R.i(1, 5);
      for (let i = 0; i < 3; i++) {
        pat('wall', {
          k: 'library_let' + i,
          x: e.x,
          y: e.y - 4,
          a,
          n: 9,
          sp: 13,
          gapI: [g, g + 2],
          s: 68,
          life: 5,
          sfx: 'eshoot2',
        });
        g = G.clamp(g + G.R.pick([-2, 2]), 0, 6);
        yield 0.42;
      }
      yield 0.8;
    },
  };
}
