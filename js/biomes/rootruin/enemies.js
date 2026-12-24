// Rootbound Ruins — the enemies and the miniboss.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, floor, PI } = Math;
  const HID = 32;
  const kit = G.kits.floor1;
  const { rm, keep, hold, tgt, lookAt, st, sh, pt, E } = kit;

  // ============================================================ ROOTRUIN enemies
  E('rootruin_cadet', {
    name: 'Oakling',
    hp: 16,
    speed: 42,
    r: 6,
    cost: 1,
    color: '#c88434',
    draw(c, e, o) {
      if (e.anim === 2) {
        G.draw(c, 'rootruin_acorn_ball', 0, e.x, e.y + 1 - abs(sin(e.at * 12)) * 3, {
          rot: e.at * 16 * e.face,
          flash: o.flash,
        });
      } else if (e.anim === 3) {
        G.draw(c, 'rootruin_acorn', 0, e.x, e.y, { ...o, rot: sin(e.at * 14) * 0.25 });
      } else {
        G.draw(
          c,
          e.anim ? 'rootruin_acorn_wind' : 'rootruin_acorn',
          e.t * 9,
          e.x + (e.anim ? sin(e.t * 50) : 0),
          e.y,
          o,
        );
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1, 1.9), dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 40;
      });
      G.setAnim(e, 1);
      lookAt(e);
      yield 0.55;
      let a = G.ai.aim(e, 0.3);
      let b = 2;
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      yield* hold(0.95, (dt, t) => {
        const x = e.x;
        const y = e.y;
        if (G.ai.go(e, a, 150 * (1 - t * 0.5), dt) && b-- > 0) {
          const hx = abs(e.x - x) < 0.1;
          const hy = abs(e.y - y) < 0.1;
          a = Math.atan2(hy ? -sin(a) : sin(a), hx ? -cos(a) : cos(a));
          G.castSfx('click', e.x, e.y);
        }
        return b < 0;
      });
      G.setAnim(e, 3);
      yield 0.8;
    },
  });
  E('rootruin_snapdragon', {
    name: 'Snapjaw',
    hp: 24,
    speed: 0,
    r: 8,
    cost: 1,
    anchored: true,
    heavy: true,
    color: '#ff7a4a',
    sh: 6,
    barY: 14,
    drawHidden: true,
    draw(c, e, o) {
      if (e.anim === 3) {
        if (G.frame % 5 === 0) {
          G.part({ x: e.x + Math.random() * 12 - 6, y: e.y + 4, vy: -16, life: 0.4, col: '#7a5c34', size: 2 });
        }
        G.pen(c).ell(e.x, e.y + 5, 7, 3, '#5a4022');
        G.pen(c).ell(e.x - 1, e.y + 4, 5, 2, '#7a5c34');
        return;
      }
      const s = [
        'rootruin_spitter',
        'rootruin_spitter_puff',
        'rootruin_spitter_spit',
        '',
        'rootruin_spitter_grow',
        'rootruin_spitter_sink',
      ][e.anim];
      G.draw(c, s, e.anim === 4 ? min(2, e.at * 8) : e.anim === 5 ? min(1, e.at * 6) : e.t * 4, e.x, e.y, o);
    },
    *brain(e) {
      for (let i = 0; i < 2; i++) {
        G.setAnim(e, 0);
        yield G.R.range(0.8, 1.3);
        lookAt(e);
        G.setAnim(e, 1);
        yield 0.55;
        G.setAnim(e, 2);
        if (i) {
          pt(e, 'line', { k: 'rootruin_seed', n: 4, a: G.ai.aim(e, 0.6), s: 60, s2: 104, y: e.y - 6, sfx: 'eshoot2' });
        } else {
          pt(e, 'fan', { k: 'rootruin_seed', n: 3, arc: 0.7, a: G.ai.aim(e), s: 74, y: e.y - 6, sfx: 'eshoot' });
        }
        yield 0.3;
      }
      G.setAnim(e, 0);
      yield 0.5;
      G.setAnim(e, 5);
      yield 0.33;
      e.flags |= HID;
      G.setAnim(e, 3);
      yield 0.7;
      const r = e.room && e.room.w ? G.freeSpot(e.room, 64, 9) : e;
      e.x = r.x;
      e.y = r.y;
      yield 0.7;
      e.flags &= ~HID;
      G.setAnim(e, 4);
      yield 0.45;
    },
  });
  E('rootruin_rootcaller', {
    name: 'Rootcaller',
    hp: 26,
    speed: 28,
    r: 7,
    cost: 2,
    color: '#7ba63a',
    draw(c, e, o) {
      G.draw(c, 'rootruin_mole', e.anim ? 4 + (floor(e.at * 8) & 1) : floor(e.t * 7) & 3, e.x, e.y, o);
      if (e.anim && G.frame % 4 === 0) {
        G.part({ x: e.x + 9 * e.face, y: e.y - 14, vx: Math.random() * 20 - 10, vy: -14, life: 0.5, col: '#ffe89a' });
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1.6, 2.4), dt => {
        G.ai.strafe(e, dt, 80, 130);
      });
      G.setAnim(e, 1);
      lookAt(e);
      G.castSfx('gear', e.x, e.y);
      yield 0.3;
      const a = G.ai.aim(e);
      for (let i = 1; i < 9; i++) {
        const x = e.x + cos(a) * i * 20;
        const y = e.y + sin(a) * i * 20 + sin(i * 1.3) * 3;
        if (!G.walkable(G.tileAt(x, y))) break;
        st(e, {
          shape: 'circle',
          x,
          y,
          r: 11,
          delay: 0.5 + i * 0.1,
          active: 0.3,
          style: 'blast',
          color: '#b0603a',
          quiet: 1,
          sfx: i % 3 === 1 ? 'crumble' : undefined,
        });
      }
      yield 1.2;
      const t = tgt(e);
      const p = keep(e, t.x, t.y, 8);
      st(e, {
        shape: 'ring',
        x: p.x,
        y: p.y,
        r: 34,
        r2: 21,
        delay: 0.9,
        active: 1.4,
        tick: 1,
        style: 'poison',
        color: '#9a6a34',
      });
      yield 0.8;
    },
  });
  E('rootruin_moth', {
    name: 'Sporemother',
    hp: 18,
    speed: 48,
    r: 7,
    cost: 2,
    fly: true,
    sh: 14,
    color: '#f0b44a',
    light: 34,
    draw(c, e, o) {
      G.draw(c, 'rootruin_moth', e.t * 14, e.x, e.y - 3 + sin(e.t * 5) * 3, o);
      if (G.frame % 9 === 0) {
        G.part({ x: e.x + Math.random() * 14 - 7, y: e.y + 4, vy: 16, life: 0.7, col: '#ffe04a' });
      }
    },
    *brain(e) {
      yield* hold(G.R.range(1.8, 2.6), dt => {
        let w = null;
        let k = 1;
        for (const a of G.enemyList) {
          if (a !== e && a.type !== e.type && a.hp / a.maxHp < k && !G.enemies[a.type].boss) {
            k = a.hp / a.maxHp;
            w = a;
          }
        }
        if (w && G.dist(w.x, w.y, e.x, e.y) > 26) {
          G.ai.go(e, G.ang(e.x, e.y, w.x, w.y) + sin(e.t * 4) * 0.5, e.speed, dt);
        } else {
          G.ai.strafe(e, dt, 80, 130);
        }
      });
      let done = 0;
      for (const a of G.enemyList) {
        if (a !== e && a.hp < a.maxHp && !G.enemies[a.type].boss && G.dist(a.x, a.y, e.x, e.y) < 50) {
          a.hp = min(a.maxHp, a.hp + 8 * G.scale().hp);
          G.castFx('heal', a.x, a.y);
          done = 1;
        }
      }
      if (done) {
        G.castFx('f1_ring', e.x, e.y, { r: 50, c: '#ffe04a' });
        G.castSfx('heal', e.x, e.y);
      }
      for (let i = 0; i < 6; i++) {
        sh(e, { k: 'gold', a: (i / 6) * TAU, s: 34, acc: -26, min: 7, life: 3.2, x: e.x, y: e.y - 2 });
      }
      yield 0.4;
    },
  });
  E('rootruin_idol', {
    name: 'Moss Idol',
    hp: 72,
    speed: 24,
    r: 11,
    cost: 4,
    heavy: true,
    color: '#b8965a',
    sh: 8,
    barY: 20,
    anims: [
      { spr: 'rootruin_idol', fps: 5 },
      { spr: 'rootruin_idol_up' },
      { spr: 'rootruin_idol_slam' },
      { spr: 'rootruin_idol_sleep' },
    ],
    init(e) {
      e.anim = 3;
    },
    *brain(e) {
      if (!e.data.woke) {
        yield* hold(5, () => e.hp < e.maxHp || G.ai.dist(e) < 85);
        e.data.woke = 1;
        G.castFx('crumb', e.x, e.y - 10);
        G.castSfx('crumble', e.x, e.y);
        yield 0.3;
      }
      G.setAnim(e, 0);
      yield* hold(G.R.range(2, 3), dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 44;
      });
      lookAt(e);
      const a = G.ai.aim(e);
      G.setAnim(e, 1);
      if ((e.data.k ^= 1)) {
        for (const d of [-0.55, 0, 0.55]) {
          st(e, {
            shape: 'line',
            x: e.x,
            y: e.y + 6,
            ang: a + d,
            len: 120,
            w: 13,
            delay: 0.85,
            style: 'fire',
            color: '#ffb84a',
            sfx: d ? undefined : 'stomp',
          });
        }
        yield 0.85;
        G.setAnim(e, 2);
        G.castFx('rubble', e.x, e.y + 10);
        yield 1;
      } else {
        yield 0.7;
        G.setAnim(e, 2);
        sh(e, { k: 'sewers_glob', a: G.ai.aim(e, 0.5), s: 70, life: 1.7, end: 'ring8', sfx: 'eshootBig' });
        yield 0.8;
      }
    },
  });
  // miniboss — Old Mother Thistle. anim: 0 trot, 1 pawing, 2 charge, 3 dazed, 4 bristle
  E('rootruin_thistle', {
    name: 'The Thornback',
    hp: 300,
    speed: 46,
    r: 14,
    cost: 10,
    heavy: true,
    miniboss: true,
    color: '#c05ae0',
    sh: 9,
    barY: 18,
    light: 50,
    immune: ['stun'],
    draw(c, e, o) {
      const s = e.anim === 1 ? 'rootruin_boar_paw' : e.anim === 3 ? 'rootruin_boar_daze' : 'rootruin_boar';
      const j = e.anim === 1 || e.anim === 4 ? sin(e.t * 50) : 0;
      G.draw(c, s, e.t * (e.anim === 2 ? 18 : 8), e.x + j, e.y - (e.anim === 2 ? abs(sin(e.t * 16)) * 3 : 0), o);
      if (e.anim === 3) {
        for (let i = 0; i < 3; i++) {
          const a = e.t * 5 + i * 2.1;
          c.fillStyle = '#ffe97a';
          G.dot(c, (e.x + e.face * 14 + cos(a) * 9) | 0, (e.y - 18 + sin(a) * 3) | 0, 2);
        }
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(1.4, dt => {
        G.ai.strafe(e, dt, 90, 150);
      });
      const n = (e.data.n = ((e.data.n || 0) + 1) % 3);
      if (n) {
        for (let i = 0; i < n; i++) {
          lookAt(e);
          const a = G.ai.aim(e, 0.3);
          G.setAnim(e, 1);
          st(e, { shape: 'line', x: e.x, y: e.y, ang: a, len: 230, w: 24, delay: 0.75, dmg: 0, style: 'none' });
          st(e, {
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: 230,
            w: 24,
            delay: 0.75,
            active: 0.05,
            dmg: 0,
            style: 'slash',
          });
          yield 0.75;
          G.setAnim(e, 2);
          G.castSfx('dash', e.x, e.y);
          let hit = false;
          let q = 0;
          yield* hold(1, dt => {
            q += dt;
            if (q > 0.12) {
              q = 0;
              for (const s of [-1, 1]) sh(e, { k: 'violet', a: a + (s * PI) / 2, s: 34, delay: 0.5, life: 3 });
            }
            hit = G.ai.go(e, a, 240, dt) || !G.inRoom(rm(e).r, e.x, e.y, 13);
            return hit;
          });
          if (hit) {
            G.setAnim(e, 3);
            G.castFx('rubble', e.x, e.y);
            G.castSfx('stomp', e.x, e.y);
            pt(e, 'ring', { k: 'violet', n: 14, a, s: 56, sfx: 'eshoot2' });
            yield i === n - 1 ? 1.5 : 0.7;
          }
        }
      } else {
        G.setAnim(e, 4);
        yield 0.7;
        const a = G.ai.aim(e);
        for (let i = 0; i < 5; i++) {
          pt(e, 'ring', { k: i % 2 ? 'orb' : 'violet', n: 14, a: a + ((i % 2) * PI) / 14, s: 62, sfx: 'eshoot2' });
          yield 0.5;
        }
        yield 0.7;
      }
    },
  });
}
