// Bonecrypt — the enemies and the miniboss.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, floor, PI } = Math;
  const kit = G.kits.floor1;
  const { rm, keep, hold, tgt, others, lookAt, st, pt, E } = kit;

  E('bonecrypt_rattler', {
    name: 'Bone Soldier',
    hp: 22,
    speed: 40,
    r: 7,
    cost: 1,
    color: '#e8dcc0',
    anims: [
      { spr: 'bonecrypt_rattler', fps: 8 },
      { spr: 'bonecrypt_rattler_wind', fps: 16 },
      { spr: 'bonecrypt_rattler_lunge' },
      { spr: 'bonecrypt_rattler_pile' },
    ],
    *brain(e) {
      if (e.anim === 3) {
        G.castFx('f1_puff', e.x, e.y, { c: ['#f4ead0', '#8a5ad0'], n: 8 });
        e.data.up = true;
      }
      G.setAnim(e, 0);
      yield* hold(3, dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 60 && G.los(e.x, e.y, tgt(e).x, tgt(e).y);
      });
      if (G.ai.dist(e) > 70) return;
      G.setAnim(e, 1);
      lookAt(e);
      G.castSfx('click', e.x, e.y);
      yield 0.55;
      const a = G.ai.aim(e);
      G.setAnim(e, 2);
      yield* hold(0.36, dt => {
        G.ai.go(e, a, 165, dt);
      });
      G.setAnim(e, 0);
      yield 0.65;
    },
    onHurt(e, dmg) {
      if (!e.data.fell && e.hp - dmg <= 0) {
        e.data.fell = true;
        e.hp = dmg + Math.max(6, e.maxHp * 0.4);
        e.status.stun = 2.2;
        G.setAnim(e, 3);
        e.co = null;
        G.setBrain(e, G.enemies[e.type].brain(e));
        G.castSfx('crumble', e.x, e.y);
        G.castFx('f1_bits', e.x, e.y, { c: ['#f4ead0', '#d0be9c'] });
        return dmg;
      }
    },
  });
  E('bonecrypt_candlewick', {
    name: 'Tallow Wretch',
    hp: 18,
    speed: 34,
    r: 7,
    cost: 1,
    fly: true,
    sh: 11,
    barY: 14,
    light: 52,
    color: '#ffb84a',
    anims: [
      { spr: 'bonecrypt_wick', fps: 7 },
      { spr: 'bonecrypt_wick_charge', fps: 12 },
    ],
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1.3, 2.2), dt => {
        G.ai.strafe(e, dt, 75, 125);
      });
      G.setAnim(e, 1);
      lookAt(e);
      G.castSfx('fire', e.x, e.y);
      yield 0.6;
      e.data.n = (e.data.n || 0) + 1;
      if (e.data.n % 3) {
        pt(e, 'fan', { k: 'bonecrypt_flame', n: 3, arc: 0.6, a: G.ai.aim(e), s: 66, y: e.y - 4, sfx: 'eshoot' });
      } else {
        pt(e, 'ring', { k: 'bonecrypt_flame', n: 8, a: G.ai.aim(e) + 0.39, s: 52, sfx: 'eshoot' });
      }
      yield 0.5;
    },
  });
  E('bonecrypt_thurifer', {
    name: 'Censer Bearer',
    hp: 28,
    speed: 26,
    r: 7,
    cost: 2,
    color: '#8a5ad0',
    light: 30,
    draw(c, e, o) {
      const k = e.anim === 1 ? min(1, e.at / 0.7) : 0;
      const a = PI / 2 + sin(e.t * 3) * 0.7 + k * TAU * 1.5 * k;
      const l = 9 + k * 6;
      const f = e.face;
      const hx = e.x + 6 * f;
      const hy = e.y - 1;
      const cx = hx + cos(a) * l * f;
      const cy = hy + sin(a) * l * 0.8;
      const front = sin(a) > 0;
      const cen = () => {
        const p = G.pen(c);
        for (let i = 1; i < 5; i++) {
          p(hx + ((cx - hx) * i) / 5, hy + ((cy - hy) * i) / 5, 1, 1, i % 2 ? '#fff0b0' : '#8a6430');
        }
        G.draw(c, 'bonecrypt_censer', e.t * 5, cx, cy + 3);
      };
      if (!front) cen();
      G.draw(c, 'bonecrypt_monk', e.t * 5, e.x, e.y, o);
      if (front) cen();
      if (G.frame % 7 === 0) G.part({ x: cx, y: cy, vy: -14, vx: 2, life: 0.9, col: '#b07ae0', size: 2 });
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1.8, 2.5), dt => {
        G.ai.strafe(e, dt, 60, 120);
      });
      G.setAnim(e, 1);
      yield 0.6;
      const t = tgt(e);
      const a = G.R.range(0, TAU);
      for (const [x, y] of [
        [t.x, t.y],
        [t.x + cos(a) * 44, t.y + sin(a) * 36],
      ]) {
        const p = keep(e, x, y, 8);
        st(e, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 21,
          delay: 0.85,
          active: 2.8,
          tick: 1,
          style: 'void',
          sfx: 'poison',
        });
      }
      yield 0.4;
    },
  });
  E('bonecrypt_sexton', {
    name: 'Grave Sexton',
    hp: 20,
    speed: 46,
    r: 7,
    cost: 2,
    color: '#f0b83a',
    anims: [{ spr: 'bonecrypt_sexton', fps: 0 }],
    draw(c, e, o) {
      const f = e.anim === 1 ? 4 + (floor(e.at * 9) & 1) : floor(e.t * 11) & 3;
      const hop = e.anim === 1 ? abs(sin(e.at * 14)) * 4 : 0;
      G.draw(c, 'bonecrypt_sexton', f, e.x, e.y - hop, o);
      if (e.anim === 1 && e.at < 0.6) G.text(c, '!', e.x, e.y - 28 - hop, '#ffd45a', 'c');
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(2.4, 3.2), dt => {
        G.ai.strafe(e, dt, 115, 170);
      });
      G.setAnim(e, 1);
      G.castSfx('bell', e.x, e.y);
      yield 0.65;
      G.castFx('f1_ring', e.x, e.y, { r: 110, l: 0.5, c: '#ffd45a' });
      pt(e, 'ring', { k: 'bonecrypt_note', n: 10, a: G.R.range(0, 1), s: 48, sfx: 'eshoot2' });
      for (const a of G.enemyList) {
        if (a !== e && !G.enemies[a.type].boss && G.dist(a.x, a.y, e.x, e.y) < 110) {
          if (a.anim === 3 && a.type === 'bonecrypt_rattler') a.status.stun = min(a.status.stun || 0.1, 0.1);
          if (!a.data.hasteT) {
            const b = a.speed;
            a.speed = b * 1.35;
            a.data.hasteT = 1;
            G.castFx('f1_ring', a.x, a.y, { r: 14 });
            G.start(
              (function* () {
                yield 3;
                a.speed = b;
                a.data.hasteT = 0;
              })(),
            );
          }
        }
      }
      yield 0.7;
    },
  });
  E('bonecrypt_pallbearer', {
    name: 'Pallbearer',
    hp: 68,
    speed: 25,
    r: 11,
    cost: 4,
    heavy: true,
    color: '#b07458',
    sh: 7,
    barY: 18,
    anims: [{ spr: 'bonecrypt_bearer', fps: 5 }, { spr: 'bonecrypt_bearer_heave' }, { spr: 'bonecrypt_bearer_slam' }],
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(2.4, 3.4), dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 50;
      });
      lookAt(e);
      const a = G.ai.aim(e);
      G.setAnim(e, 1);
      if (G.ai.dist(e) < 76) {
        st(e, {
          shape: 'line',
          x: e.x,
          y: e.y + 3,
          ang: a,
          len: 66,
          w: 26,
          delay: 0.8,
          style: 'blast',
          sfx: 'stomp',
          kb: 120,
        });
        yield 0.8;
        G.setAnim(e, 2);
        G.castFx('rubble', e.x + cos(a) * 44, e.y + sin(a) * 44);
        pt(e, 'fan', { k: 'bonecrypt_bone', n: 5, arc: 1.5, a, s: 64, x: e.x + cos(a) * 34, y: e.y + sin(a) * 34 });
        yield 1.1;
      } else {
        yield 0.7;
        pt(e, 'wall', { k: 'bonecrypt_bone', n: 4, sp: 15, a: G.ai.aim(e, 0.4), s: 74, sfx: 'eshoot2' });
        G.setAnim(e, 2);
        yield 0.7;
      }
    },
  });
  // miniboss — Sir Ribald. anim: 0 walk, 1 sword raised, 2 swung, 3 planted
  E('bonecrypt_ribald', {
    name: 'Sir Aldric, Unburied',
    hp: 300,
    speed: 34,
    r: 12,
    cost: 10,
    heavy: true,
    miniboss: true,
    color: '#8a5ad0',
    sh: 9,
    barY: 26,
    light: 60,
    immune: ['stun'],
    draw(c, e, o) {
      const y = e.y + (e.anim === 3 ? 1 : 0);
      const fr = e.anim ? 0 : e.t * 6;
      const f = e.face;
      let a;
      let hx = e.x + 9 * f;
      let hy = y;
      if (e.anim === 1) {
        a = e.aux - f * (1.9 * min(1, e.at / 0.3));
      } else if (e.anim === 2) {
        a = e.aux + f * (-1.9 + 3.4 * min(1, e.at / 0.12));
      } else if (e.anim === 3) {
        a = PI / 2;
        hx = e.x + 13 * f;
        hy = y - 14 + min(1, e.at / 0.1) * 6;
      } else {
        a = f > 0 ? -0.9 : PI + 0.9;
      }
      const back = e.anim === 1;
      if (back) G.draw(c, 'bonecrypt_sword', 0, hx, hy, { rot: a, flash: o.flash });
      G.draw(c, 'bonecrypt_knight', fr, e.x, y, o);
      if (!back) G.draw(c, 'bonecrypt_sword', 0, hx, hy, { rot: a, flash: o.flash });
      G.pen(c).disc(hx, hy, 2, '#c4c8d8');
    },
    *slash(e, d) {
      e.aux = G.ai.aim(e);
      lookAt(e);
      G.setAnim(e, 1);
      st(e, {
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: e.aux,
        len: 58,
        arc: 2,
        delay: d,
        style: 'slash',
        sfx: 'heavySlash',
        kb: 100,
      });
      yield d;
      G.setAnim(e, 2);
      pt(e, 'fan', {
        k: 'bonecrypt_bone',
        n: 6,
        arc: 1.5,
        a: e.aux,
        s: 70,
        x: e.x + cos(e.aux) * 24,
        y: e.y + sin(e.aux) * 24,
        sfx: 'eshoot2',
      });
      yield 0.35;
    },
    *brain(e) {
      const D = G.enemies[e.type];
      G.setAnim(e, 0);
      yield* hold(1.8, dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 46;
      });
      const n = (e.data.n = ((e.data.n || 0) + 1) % 3);
      if (n === 1) {
        yield* D.slash(e, 0.7);
        yield* hold(0.25, dt => {
          G.ai.chase(e, dt, 90);
        });
        yield* D.slash(e, 0.55);
        yield 0.8;
      } else if (n === 2) {
        G.setAnim(e, 1);
        e.aux = -PI / 2;
        yield 0.5;
        G.setAnim(e, 3);
        G.castFx('rubble', e.x, e.y + 8);
        G.castSfx('stomp', e.x, e.y);
        let g = G.ai.aim(e);
        for (let i = 0; i < 4; i++) {
          pt(e, 'ring', { k: 'bonecrypt_bone', n: 18, a: g, gap: [g, 0.45], s: 58, sfx: 'eshoot2' });
          g += 0.5 * (e.data.n2 = -(e.data.n2 || 1)) * (i + 1) * 0.6;
          yield 0.65;
        }
        yield 0.6;
      } else {
        e.aux = G.ai.aim(e);
        lookAt(e);
        G.setAnim(e, 1);
        yield 0.45;
        G.setAnim(e, 3);
        G.castSfx('stomp', e.x, e.y);
        for (const p of others(e, 2)) {
          const a = G.ang(e.x, e.y, p.x, p.y);
          for (let i = 1; i < 9; i++) {
            const q = { x: e.x + cos(a) * i * 22, y: e.y + sin(a) * i * 22 };
            if (G.inRoom(rm(e).r, q.x, q.y, 4)) {
              st(e, {
                shape: 'circle',
                ...q,
                r: 12,
                delay: 0.5 + i * 0.1,
                style: 'blast',
                color: '#f4ead0',
                quiet: i % 2,
              });
            }
          }
        }
        yield 1.6;
      }
    },
  });
}
