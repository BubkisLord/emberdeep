// Sandglass Tomb — the enemies.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, sc, P, SK, near, hang, during } = kit;
  const shared = G.kits.sands;

  // ---------- enemy art
  // Gilded Scarab — worth a fortune, knows it

  // Overdue Mummy — thirty centuries late and keeps winding back the clock

  // Dust Djinn — mostly weather

  // Hour Acolyte — ibis mask, borrowed watch

  // Ushabti — a servant statue whose employer died; still very much on shift

  // ---------- enemies
  const E = G.enemies;
  const S = G.draw;
  E.sands_scarab = {
    name: 'Gilded Scarab',
    floor: 3,
    hp: 15,
    speed: 62,
    r: 6,
    cost: 1,
    color: '#2fd0bc',
    draw(c, e, o) {
      const a = e.anim ? e.aux : 0;
      const fly = e.anim === 2;
      if (e.anim === 1) {
        S(c, 'sands_scar', G.frame % 4 < 2 ? 0 : 1, e.x + rnd(-0.8, 0.8), e.y, { rot: a, flash: o.flash, sx: 1.1 });
        c.fillStyle = '#ffef9a';
        c.globalAlpha = 0.6;
        for (let i = 2; i < 9; i++) c.fillRect((e.x + cos(a) * i * 8) | 0, (e.y + sin(a) * i * 8) | 0, 1, 1);
        c.globalAlpha = 1;
      } else if (fly) {
        S(c, 'sands_scar', 2 + ((G.frame >> 1) % 2), e.x, e.y - 4, { rot: a, flash: o.flash });
      } else {
        S(c, 'sands_scar', e.t * 12, e.x, e.y, o);
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      let k = G.R.chance(0.5) ? 1 : -1;
      yield* during(G.R.range(0.8, 1.6), (d, t) => G.ai.go(e, G.ai.aim(e) + k * (0.9 + sin(t * 6) * 0.5), e.speed, d));
      G.setAnim(e, 1);
      const a = G.ai.aim(e, 0.4);
      e.aux = G.r2(a);
      yield 0.45;
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      let stop = 0;
      yield* during(0.42, d => {
        if (!stop && G.ai.go(e, a, 230, d)) stop = 1;
      });
      G.setAnim(e, 0);
      P(e, 'fan', { k: 'sands_orb', n: 2, arc: 1.6, a: G.ai.aim(e), s: 78 });
      yield 0.35;
    },
  };
  E.sands_mummy = {
    name: 'Tomb Walker',
    floor: 3,
    hp: 40,
    speed: 33,
    r: 7,
    cost: 2,
    color: '#e4d6b0',
    init(e) {
      e.data.h = [];
    },
    think(e, d) {
      const h = e.data.h;
      e.data.ht = (e.data.ht || 0) + d;
      if (e.data.ht > 0.1) {
        e.data.ht = 0;
        h.push([e.x, e.y, e.hp]);
        if (h.length > 28) h.shift();
      }
    },
    draw(c, e, o) {
      if (e.anim === 2) {
        for (let i = 1; i < 4; i++) {
          S(c, 'sands_mum', 3 - i, e.x + sin(e.at * 9 + i) * 6 * i, e.y, { alpha: 0.25, flip: o.flip });
        }
        S(c, 'sands_mum', 40 - e.at * 14, e.x, e.y, { ...o, alpha: 0.8 });
        c.strokeStyle = '#2fd0bc';
        c.beginPath();
        c.arc(e.x, e.y - 6, 14, -e.at * 9, -e.at * 9 + 4.6);
        c.stroke();
      } else {
        S(c, 'sands_mum', e.anim ? 1 : e.t * 5, e.x, e.y, {
          ...o,
          rot: e.anim === 1 ? -0.12 * e.face : sin(e.t * 5) * 0.05,
        });
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.6, 2.4), d => G.ai.chase(e, d));
      if (G.ai.dist(e) < 110) {
        G.setAnim(e, 1);
        const a = G.ai.aim(e);
        e.face = cos(a) > 0 ? 1 : -1;
        SK(e, {
          shape: 'line',
          y: e.y - 3,
          ang: a,
          len: 100,
          w: 9,
          delay: 0.6,
          style: 'slash',
          kb: -150,
          sfx: 'slash',
        });
        yield 0.75;
        P(e, 'fan', { k: 'sands_orb', n: 3, arc: 0.9, a, s: 70 });
        G.setAnim(e, 0);
        yield 0.5;
      }
      if (e.data.h.length > 20 && (e.hp < e.data.h[0][2] || G.R.chance(0.35))) {
        G.setAnim(e, 2);
        G.castSfx('reset', e.x, e.y);
        const h = e.data.h.slice().reverse();
        const hp = e.hp;
        const N = h.length;
        let i = 0;
        P(e, 'ring', { k: 'sands_orb', n: 9, a: rnd(0, 1), s: 118, acc: -78, min: -118, life: 3 });
        yield* during(0.8, (d, t) => {
          i = Math.min(N - 1, Math.floor((t / 0.8) * N));
          e.x += (h[i][0] - e.x) * 0.5;
          e.y += (h[i][1] - e.y) * 0.5;
        });
        e.hp = Math.min(h[N - 1][2], hp + e.maxHp * 0.3);
        e.data.h = [];
        G.castFx('heal', e.x, e.y);
        G.setAnim(e, 0);
        yield 0.4;
      }
    },
  };
  E.sands_djinn = {
    name: 'Dust Wraith',
    floor: 3,
    hp: 36,
    speed: 42,
    r: 9,
    cost: 3,
    color: '#cf9c54',
    fly: true,
    barY: 18,
    draw(c, e, o) {
      const y = e.y - 4 + sin(e.t * 3) * 2;
      const m = e.face;
      const up = e.anim ? -1.1 - sin(e.at * 10) * 0.15 : 0.5 + sin(e.t * 3) * 0.2;
      const w = e.anim === 1 ? 1 + sin(e.at * 26) * 0.06 : 1;
      S(c, 'sands_djarm', 0, e.x - 7, y - 11, { flip: true, rot: -up, flash: o.flash });
      S(c, 'sands_dji', e.t * (e.anim ? 18 : 9), e.x, y, { ...o, sx: w, sy: 1 });
      S(c, 'sands_djarm', 0, e.x + 7, y - 11, { rot: up, flash: o.flash });
      if (G.frame % 4 === 0) {
        G.part({ x: e.x + rnd(-10, 10), y: e.y + 8, vx: rnd(-20, 20), vy: -8, life: 0.6, col: '#ecc985' });
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1.2, 2), d => G.ai.strafe(e, d, 70, 120));
      G.setAnim(e, 1);
      G.castSfx('wind', e.x, e.y);
      yield 0.55;
      P(e, 'spiral', {
        y: e.y - 8,
        k: 'sands_orb',
        n: 9,
        arms: 2,
        step: 0.36 * G.R.pick([-1, 1]),
        dt: 0.09,
        a: G.ai.aim(e) - 1,
        s: 130,
        acc: -72,
        min: -130,
        life: 4.2,
        sfx: 'eshoot2',
      });
      yield 1.4;
      G.setAnim(e, 0);
      yield 0.5;
    },
  };
  E.sands_acolyte = {
    name: 'Hourglass Cultist',
    floor: 3,
    hp: 32,
    speed: 36,
    r: 7,
    cost: 2,
    color: '#ffc53a',
    barY: 14,
    draw(c, e, o) {
      const m = e.face;
      const k = e.anim ? Math.min(1, e.at * 4) : 0;
      S(c, 'sands_aco', e.anim ? 0 : e.t * 5, e.x, e.y, o);
      S(c, 'sands_hg', e.anim ? e.at * 4 : 0, e.x + 11 * m, e.y - 2 - k * 14, {
        sx: 0.6,
        sy: 0.6,
        rot: e.anim ? sin(e.at * 8) * 0.3 : 0,
      });
      if (e.anim) {
        c.strokeStyle = '#2fd0bc';
        c.globalAlpha = 0.5;
        c.beginPath();
        c.arc(e.x + 11 * m, e.y - 18, 9 + sin(e.at * 12) * 2, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(G.R.range(1, 1.7), d => G.ai.strafe(e, d, 80, 150));
      G.setAnim(e, 1);
      G.castSfx('click', e.x, e.y);
      const n = 7;
      const a = G.ai.aim(e);
      const D = 46;
      const t0 = 0.5;
      const y = e.y - 6;
      const v = (2 * D) / t0;
      P(e, 'fan', { y, k: 'sands_orb', n, arc: 2, a, s: v / sc(), acc: -v / t0, min: 0, life: t0, sfx: 'eshoot' });
      yield t0;
      const L = [];
      const q = near(e);
      for (let i = 0; i < n; i++) {
        const b = a + (i / (n - 1) - 0.5) * 2;
        const X = e.x + cos(b) * D;
        const Y = y + sin(b) * D;
        if (G.shootable(G.tileAt(X, Y))) L.push(X, Y, G.ang(X, Y, q.x, q.y - 3), 0.6 + i * 0.12);
      }
      hang(L, { k: 'sands_dart', s: 145, life: 3, src: 'an Hourglass Cultist' });
      yield 1.5;
    },
  };
  E.sands_ushabti = {
    name: 'Tomb Guardian',
    floor: 3,
    hp: 80,
    speed: 22,
    r: 11,
    cost: 4,
    color: '#ecc985',
    heavy: true,
    barY: 24,
    immune: ['poison'],
    draw(c, e, o) {
      const f = e.anim === 3 ? 0 : 1;
      const h =
        e.anim === 0
          ? Math.abs(sin(e.t * 5)) * 3
          : e.anim === 1
            ? Math.min(1, e.at * 2) * 14
            : e.anim === 2
              ? Math.max(0, 14 - e.at * 200)
              : 0;
      S(c, 'sands_ush', f, e.x, e.y - h, { ...o, rot: e.anim === 0 ? sin(e.t * 5) * 0.07 : 0 });
      if (e.anim === 4) {
        c.fillStyle = '#ff2f6a';
        c.fillRect(e.x - 5, e.y - 24, 10, 3);
      }
    },
    *brain(e) {
      if (!e.data.woke) {
        e.data.woke = 1;
        G.setAnim(e, 3);
        for (let t = 0; t < 2.2 && G.ai.dist(e) > 70 && e.hp === e.maxHp; t += 0.1) yield 0.1;
        G.castSfx('stomp', e.x, e.y);
      }
      G.setAnim(e, 0);
      yield* during(G.R.range(1.4, 2.2), d => {
        if (G.ai.dist(e) > 36) G.ai.chase(e, d);
      });
      if (G.R.chance(0.55)) {
        G.setAnim(e, 1);
        SK(e, { shape: 'circle', r: 32, delay: 0.75, style: 'blast', color: '#ecc985', kb: 120, sfx: 'stomp' });
        yield 0.75;
        G.setAnim(e, 2);
        const o = G.R.chance(0.5) ? 0 : PI / 4;
        for (let i = 0; i < 4; i++) {
          P(e, 'wall', { k: 'sands_orb', n: 5, sp: 11, a: o + (i * PI) / 2, s: 84 });
        }
        yield 0.9;
      } else {
        G.setAnim(e, 4);
        const a = G.ai.aim(e);
        const k = G.R.pick([-1, 1]);
        SK(e, {
          y: e.y - 18,
          shape: 'line',
          ang: a - k * 0.75,
          len: 180,
          w: 8,
          delay: 0.8,
          active: 1.5,
          tick: 0.9,
          spin: k * 0.62,
          style: 'beam',
          color: '#ff2f6a',
          sfx: 'laser',
        });
        yield 2.5;
      }
    },
  };

  // used by the other files of this group
  Object.assign(shared, { E, S });
}
