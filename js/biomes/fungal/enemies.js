// Fungal Hollow — the enemies.
'use strict';
{
  const PI = Math.PI;
  const kit = G.kits.floor2;
  const { during, room, inside, glide, face, D, ev, pat, shoot } = kit;
  const SKY = '#7ad8ff';
  const shared = G.kits.fungal;
  const { cloud } = shared;

  // ---- enemies ----

  /** sporeling: a rotting stalk wearing its cap low; two pin-prick lights in the shadow, a mouth of gills, root fingers */

  G.enemies.fungal_sporeling = {
    name: 'Rotling',
    floor: 2,
    hp: 18,
    speed: 58,
    r: 7,
    cost: 1,
    color: '#f45ec4',
    light: 18,
    draw(c, e, o) {
      const hop = e.anim === 0 ? Math.abs(Math.sin(e.at * 8)) * 3 : 0;
      const sq = e.anim === 1 ? 1 : 1 + Math.sin(e.at * 16) * 0.06;
      D(
        c,
        e.anim ? 'fungal_sporeling_hide' : 'fungal_sporeling',
        e.anim ? (e.at % 1.3 > 1 ? 1 : 0) : e.at * 8,
        e.x + (e.anim === 1 && e.at < 0.2 ? Math.sin(e.at * 90) : 0),
        e.y + 4 - hop,
        o,
        { sx: 1 / sq, sy: sq },
      );
    },
    *brain(e) {
      // plays dead as scenery, then waddles after you in short rushes
      if (!e.data.woke) {
        e.data.woke = 1;
        G.setAnim(e, 1);
        yield* during(G.R.range(0.8, 2.2), () => G.ai.dist(e) < 62 || e.hp < e.maxHp);
      }
      G.setAnim(e, 0);
      G.castFx('dust', e.x, e.y + 5);
      yield* during(G.R.range(1.2, 2.2), dt =>
        G.ai.chase(e, dt, e.speed * (0.75 + 0.5 * Math.abs(Math.sin(e.at * 8)))),
      );
      if (G.R.chance(0.45)) {
        G.setAnim(e, 1);
        yield 0.7;
      }
    },
    onDeath(e) {
      cloud(e.x, e.y, 24, 3.2);
      G.castFx('fungal_spores', e.x, e.y, { n: 10, cols: [SKY, '#fff', '#f45ec4'] });
    },
  };
  /** puffcap: a bloated, blistered spore sac on stubby roots; sunken embers for eyes, a ragged mouth that gapes as it swells */

  G.enemies.fungal_puffer = {
    name: 'Puffcap',
    floor: 2,
    hp: 36,
    speed: 24,
    r: 9,
    cost: 2,
    color: '#ffcf5a',
    light: 20,
    draw(c, e, o) {
      const k = e.anim === 1 ? 1 + Math.min(0.28, e.at * 0.4) : e.anim === 2 ? 0.8 + Math.min(0.2, e.at * 0.5) : 1;
      D(
        c,
        ['fungal_puffer', 'fungal_puffer_in', 'fungal_puffer_out'][e.anim],
        e.anim === 1 ? Math.min(2, e.at * 4) : e.at * 5,
        e.x + (e.anim === 1 ? Math.sin(G.time * 50) * e.at : 0),
        e.y + 4,
        o,
        { sx: k, sy: k },
      );
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.4, 2.2), dt => G.ai.strafe(e, dt, 50, 100));
      G.setAnim(e, 1);
      G.castSfx('wind', e.x, e.y);
      yield 0.8;
      G.setAnim(e, 2); // seeds the ground with drifting, stalling spores
      pat('rand', {
        k: 'fungal_spore',
        x: e.x,
        y: e.y - 5,
        a: G.R.range(0, 6),
        arc: TAU,
        n: 15,
        s: 50,
        s2: 150,
        acc: -62,
        min: 3,
        life: 3.4,
        sfx: 'eshoot2',
      });
      G.castFx('fungal_spores', e.x, e.y - 8, { n: 8 });
      yield 1;
    },
  };

  G.enemies.fungal_witch = {
    name: 'Threadwitch',
    floor: 2,
    hp: 30,
    speed: 30,
    r: 8,
    cost: 2,
    color: '#4fe0dc',
    light: 24,
    drawHidden: true,
    sh: 8,
    draw(c, e, o) {
      const k = e.anim === 2 ? 1 - Math.min(1, e.at / 0.35) : e.anim === 3 ? Math.min(1, e.at / 0.3) : 1;
      if (e.anim === 4) {
        const px = G.pen(c);
        px.ell(e.x, e.y + 6, 6 + Math.sin(e.at * 12), 2, '#4fe0dc');
        if (ev(5)) G.fx('dust', e.x, e.y + 6);
        return;
      }
      c.save();
      c.beginPath();
      c.rect(e.x - 20, e.y - 40, 40, 48);
      c.clip();
      D(c, e.anim === 1 ? 'fungal_witch_up' : 'fungal_witch', e.at * 5, e.x, e.y + 5 + (1 - k) * 24, o);
      c.restore();
    },
    *brain(e) {
      // bows under the soil, follows its threads, pops up and points at where you stand
      G.setAnim(e, 0);
      yield* during(G.R.range(0.6, 1.1), dt => G.ai.strafe(e, dt, 70, 130));
      G.setAnim(e, 1);
      face(e);
      for (let i = 0; i < 3; i++) {
        const t = G.ai.target(e);
        if (!t) break;
        const p = inside(e, t.x + (t.vx || 0) * 0.35 * i, t.y + (t.vy || 0) * 0.35 * i, 8);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 19,
          delay: 0.85,
          dmg: 1,
          style: 'poison',
          color: '#ffb02a',
          src: 'a Threadwitch root',
          sfx: 'poison',
        });
        yield 0.38;
      }
      pat('fan', {
        k: 'fungal_seed',
        x: e.x,
        y: e.y - 6,
        a: G.ai.aim(e),
        n: 2,
        arc: 1.3,
        s: 88,
        w: 0,
        home: 0.5,
        life: 3,
        sfx: 'eshoot',
      });
      yield 0.5;
      G.setAnim(e, 2);
      yield 0.35;
      e.flags |= 32;
      G.setAnim(e, 4);
      const s = G.freeSpot(e.room && e.room.w ? e.room : room(e).r, 58, 8);
      yield* during(1.6, dt => glide(e, s.x, s.y, 130, dt));
      e.x = s.x;
      e.y = s.y;
      yield 0.25;
      e.flags &= ~32;
      G.setAnim(e, 3);
      yield 0.3;
    },
  };

  G.enemies.fungal_moth = {
    name: 'Glowmoth',
    floor: 2,
    hp: 15,
    speed: 64,
    r: 6,
    cost: 1,
    fly: true,
    color: '#4fe0dc',
    light: 34,
    sh: 14,
    draw(c, e, o) {
      D(c, 'fungal_moth', e.t * (e.anim ? 20 : 11), e.x, e.y - 5 + Math.sin(e.t * 4) * 3, o);
      if (ev(9)) G.part({ x: e.x, y: e.y, vy: 9, life: 0.7, col: '#4fe0dc' });
    },
    *brain(e) {
      G.setAnim(e, 0);
      e.wa = e.wa || 0;
      yield* during(G.R.range(1.3, 2.1), (dt, q) => {
        const t = G.ai.target(e);
        if (!t) return;
        const a = G.ang(e.x, e.y, t.x, t.y);
        const d = G.dist(e.x, e.y, t.x, t.y);
        G.ai.go(e, a + (d < 60 ? 2.6 : 1.1) * Math.sin(q * 3.5 + e.id), e.speed, dt);
      });
      G.setAnim(e, 1);
      yield 0.5;
      const a = G.ai.aim(e);
      shoot({ k: 'fungal_spore', x: e.x, y: e.y - 4, a, s: 64, sine: [15, 5], life: 6, sfx: 'eshoot' });
      shoot({ k: 'fungal_spore', x: e.x, y: e.y - 4, a, s: 64, sine: [-15, 5], life: 6 });
      yield 0.35;
    },
  };
  /** old morel: a hunched brute of pale, bruised flesh; the honeycomb cap shades its face down to two burning eyes and a jaw of teeth */

  G.enemies.fungal_brute = {
    name: 'Rot Shepherd',
    floor: 2,
    hp: 74,
    speed: 32,
    r: 12,
    cost: 4,
    heavy: true,
    color: '#c46a7a',
    barY: 18,
    sh: 6,
    anims: [
      { spr: 'fungal_morel', fps: 6 },
      { spr: 'fungal_morel_mad', fps: 12 },
      { spr: 'fungal_morel_run', fps: 12 },
    ],
    draw(c, e, o) {
      const A = this.anims[e.anim];
      D(c, A.spr, e.at * A.fps, e.x, e.y + 5, o);
    },
    *brain(e) {
      // stamps, lowers its head, charges; loose spores curl off the cap behind it
      G.setAnim(e, 0);
      yield* during(G.R.range(1.2, 1.9), dt => G.ai.chase(e, dt));
      G.setAnim(e, 1);
      face(e);
      const a = G.ai.aim(e, 0.3);
      G.strike({
        team: 'e',
        shape: 'line',
        x: e.x,
        y: e.y,
        ang: a,
        len: 130,
        w: 20,
        delay: 0.7,
        active: 0.05,
        dmg: 0,
        style: 'none',
      });
      G.strike({
        team: 'e',
        shape: 'line',
        x: e.x,
        y: e.y,
        ang: a,
        len: 120,
        w: 16,
        delay: 0.7,
        active: 0.06,
        dmg: 0,
        style: 'poison',
        color: '#ffb02a',
      });
      G.castSfx('stomp', e.x, e.y);
      yield 0.7;
      G.setAnim(e, 2);
      let q = 0;
      let k = 1;
      const hit = yield* during(0.75, dt => {
        q -= dt;
        if (q <= 0) {
          q = 0.15;
          k = -k;
          shoot({ k: 'fungal_spore', x: e.x, y: e.y - 4, a: a + k * 1.7, s: 42, w: k * 0.7, life: 4 });
        }
        return G.ai.go(e, a, 175, dt);
      });
      G.setAnim(e, 1);
      if (hit) {
        G.castSfx('stomp', e.x, e.y);
        G.castFx('blast', e.x, e.y, { r: 18, color: '#ffb02a' });
        pat('fan', {
          k: 'fungal_spore',
          x: e.x,
          y: e.y - 4,
          a: a + PI,
          n: 7,
          arc: 2.2,
          s: 78,
          life: 4,
          sfx: 'eshoot2',
        });
      }
      G.setAnim(e, 0);
      yield hit ? 1.1 : 0.5;
    },
  };
}
