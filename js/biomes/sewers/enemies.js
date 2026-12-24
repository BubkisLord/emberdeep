// Drowned Sewers — the enemies and the miniboss.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, floor, PI } = Math;
  const INV = 16;
  const HID = 32;
  const kit = G.kits.floor1;
  const { keep, hold, tgt, lookAt, st, sh, pt, wipeKids, E } = kit;

  // ============================================================ SEWERS enemies
  E('sewers_ratling', {
    name: 'Plague Rat',
    hp: 13,
    speed: 74,
    r: 6,
    cost: 1,
    color: '#94807a',
    sh: 4,
    draw(c, e, o) {
      G.draw(c, 'sewers_rat', e.anim ? 4 + (floor(e.at * 7) & 1) : floor(e.t * 14) & 3, e.x, e.y, o);
    },
    *brain(e) {
      G.setAnim(e, 0);
      const s = G.R.chance(0.5) ? 1 : -1;
      yield* hold(G.R.range(0.7, 1.1), (dt, t) => {
        const T2 = tgt(e);
        const a = G.ang(e.x, e.y, T2.x, T2.y);
        if (G.los(e.x, e.y, T2.x, T2.y) && G.ai.dist(e) > 24) {
          G.ai.go(e, a + sin(t * 9) * 0.9 * s, e.speed, dt);
        } else {
          G.ai.chase(e, dt);
        }
      });
      G.setAnim(e, 1);
      yield G.R.range(0.35, 0.7);
    },
  });
  E('sewers_gulper', {
    name: 'Gulper',
    hp: 20,
    speed: 60,
    r: 8,
    cost: 1,
    color: '#62a850',
    sh: 5,
    drawHidden: true,
    anchored: true,
    draw(c, e, o) {
      if (e.anim === 3) {
        G.draw(c, 'sewers_ripple', e.t * 6, e.x, e.y + 4);
        return;
      }
      const k = min(1, e.at / 0.15);
      const s = ['sewers_gulper', 'sewers_gulper_swell', 'sewers_gulper_spit'][e.anim];
      G.draw(c, s, e.at * 8, e.x, e.y + (e.anim === 0 ? (1 - k) * 5 : 0), o);
    },
    *brain(e) {
      e.flags |= HID;
      G.setAnim(e, 3);
      G.castSfx('splash', e.x, e.y);
      yield* hold(G.R.range(1, 1.8), dt => {
        G.ai.strafe(e, dt, 70, 120, 58);
      });
      yield 0.45;
      e.flags &= ~HID;
      G.setAnim(e, 0);
      lookAt(e);
      G.castFx('f1_puff', e.x, e.y + 4);
      yield 0.3;
      G.setAnim(e, 1);
      yield 0.6;
      const a = G.ai.aim(e);
      G.setAnim(e, 2);
      for (let i = 0; i < 3; i++) {
        sh(e, { k: 'sewers_drop', a: a + (i - 1) * 0.2, s: 78, sfx: 'eshoot' });
        yield 0.16;
      }
      yield 0.15;
      G.setAnim(e, 0);
      yield 1.1;
    },
  });
  E('sewers_slurry', {
    name: 'Slurry',
    hp: 34,
    speed: 24,
    r: 9,
    cost: 2,
    color: '#8cd844',
    sh: 5,
    draw(c, e, o) {
      G.draw(c, 'sewers_slurry', e.t * 5, e.x, e.y, o);
    },
    immune: ['poison'],
    think(e, dt) {
      G.ai.chase(e, dt, e.speed * (0.6 + 0.7 * abs(sin(e.t * 3))));
      e.data.tr = (e.data.tr || 0) + dt;
      if (e.data.tr > 0.9) {
        e.data.tr = 0;
        st(e, { shape: 'circle', x: e.x, y: e.y + 4, r: 12, delay: 0.5, active: 2.6, tick: 1, style: 'poison' });
      }
    },
    onDeath(e) {
      st(e, {
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 24,
        delay: 0.6,
        active: 2.4,
        tick: 1,
        style: 'poison',
        sfx: 'poison',
      });
      pt(e, 'ring', { k: 'sewers_drop', n: 6, a: G.R.range(0, 1), s: 44 });
    },
  });
  E('sewers_brolly', {
    name: 'Sewer Stalker',
    hp: 26,
    speed: 44,
    r: 7,
    cost: 2,
    color: '#e87832', // aux = umbrella facing
    draw(c, e, o) {
      const sp = e.anim === 1;
      const f = sp ? 4 + (floor(e.at * 8) & 1) : floor(e.t * 8) & 3;
      const a = sp ? e.aux + e.at * 11 : e.aux;
      const x = e.x + cos(a) * 8;
      const y = e.y - 2 + sin(a) * 6;
      const back = sin(a) < -0.2;
      const u = () => G.draw(c, 'sewers_brolly', sp ? e.at * 14 : 0, x, y, { rot: a, sx: 0.85, flash: o.flash });
      if (back) u();
      G.draw(c, 'sewers_newt', f, e.x, e.y, o);
      if (!back) u();
    },
    init(e) {
      e.aux = 0;
    },
    think(e, dt) {
      if (e.anim === 0) e.aux = G.r2(G.turn(e.aux, G.ai.aim(e), 2.4 * dt));
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(2, 3), dt => {
        const t = tgt(e);
        let ally = null;
        let bd = 150;
        for (const a of G.enemyList) {
          if (a !== e && a.type !== e.type && !(a.flags & HID)) {
            const d = G.dist(a.x, a.y, e.x, e.y);
            if (d < bd) {
              bd = d;
              ally = a;
            }
          }
        }
        if (ally) {
          const a = G.ang(ally.x, ally.y, t.x, t.y);
          const x = ally.x + cos(a) * 22;
          const y = ally.y + sin(a) * 22;
          if (G.dist(e.x, e.y, x, y) > 5) G.ai.go(e, G.ang(e.x, e.y, x, y), e.speed, dt);
        } else {
          G.ai.strafe(e, dt, 40, 70);
        }
        lookAt(e);
      });
      G.setAnim(e, 1);
      G.castSfx('splash', e.x, e.y);
      yield 0.55;
      pt(e, 'spiral', { k: 'sewers_drop', n: 6, arms: 2, step: 0.52, dt: 0.09, a: e.aux, s: 60, sfx: 'eshoot' });
      yield 0.9;
      e.aux = G.r2(G.ai.aim(e));
    },
    onHurt(e, dmg, pid, ang) {
      if (e.anim === 0 && pid && abs(G.angDiff(ang + PI, e.aux)) < 1) {
        G.castSfx('clink', e.x, e.y);
        G.castFx('spark', e.x + cos(e.aux) * 10, e.y + sin(e.aux) * 8, { color: '#ff8a80' });
        return dmg * 0.2;
      }
    },
  });
  E('sewers_manhole', {
    name: 'Iron Crab',
    hp: 66,
    speed: 40,
    r: 12,
    cost: 4,
    heavy: true,
    color: '#7c989a',
    sh: 6,
    barY: 12,
    anims: [{ spr: 'sewers_crab', fps: 10 }, { spr: 'sewers_crab_up' }, { spr: 'sewers_crab_shell' }],
    *brain(e) {
      const k = e.data;
      if (!k.hid && e.hp < e.maxHp * 0.5) {
        k.hid = 1;
        G.setAnim(e, 2);
        e.flags |= INV;
        G.castSfx('clink', e.x, e.y);
        yield 0.7;
        pt(e, 'spiral', {
          k: 'sewers_drop',
          n: 10,
          arms: 3,
          step: 0.27,
          dt: 0.14,
          a: G.R.range(0, 6),
          s: 56,
          sfx: 'splash',
        });
        yield 1.7;
        e.flags &= ~INV;
      }
      G.setAnim(e, 0);
      k.d = G.R.chance(0.5) ? 1 : -1;
      yield* hold(G.R.range(1.6, 2.4), dt => {
        const t = tgt(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        if (G.los(e.x, e.y, t.x, t.y)) {
          if (G.ai.go(e, a + k.d * 0.85, e.speed, dt)) k.d *= -1;
        } else {
          G.ai.chase(e, dt);
        }
        return G.ai.dist(e) < 34;
      });
      G.setAnim(e, 1);
      const a = G.ai.aim(e);
      const x = e.x + cos(a) * 20;
      const y = e.y + sin(a) * 20;
      if (G.ai.dist(e) < 70) {
        st(e, { shape: 'circle', x, y, r: 32, delay: 0.75, style: 'blast', color: '#7ad8cc', sfx: 'stomp', kb: 130 });
        yield 0.75;
        pt(e, 'ring', { k: 'sewers_drop', x, y, n: 10, a, s: 58 });
      } else {
        yield 0.55;
        pt(e, 'line', { k: 'sewers_glob', n: 3, a: G.ai.aim(e, 0.5), s: 58, s2: 96, sfx: 'eshoot2' });
      }
      G.setAnim(e, 0);
      yield 0.8;
    },
  });
  // a bubble: drifts, can be popped by any hit; if ignored it bursts into a ring
  E('sewers_bubble', {
    name: 'Rot Bubble',
    hp: 5,
    speed: 20,
    r: 9,
    cost: 0,
    minor: true,
    fly: true,
    color: '#a8f0e0',
    sh: 14,
    light: 30,
    touch: 1,
    draw(c, e, o) {
      G.draw(
        c,
        'sewers_bubble',
        (e.anim ? 2 : 0) + (floor(e.t * (e.anim ? 12 : 4)) & 1),
        e.x,
        e.y + sin(e.t * 3) * 2,
        o,
      );
    },
    *brain(e) {
      const k = e.data;
      if (k.a != null) {
        yield* hold(0.7, (dt, t) => {
          G.ai.go(e, k.a, 90 * (1 - t), dt);
        });
      }
      yield* hold(k.life || 4.5, dt => {
        const p = tgt(e);
        G.ai.go(e, G.ang(e.x, e.y, p.x, p.y), e.speed, dt);
      });
      G.setAnim(e, 1);
      yield 0.8;
      pt(e, 'ring', { k: 'sewers_drop', n: 8, a: G.R.range(0, 1), s: 50, sfx: 'splash' });
      G.castFx('f1_puff', e.x, e.y);
      G.killEnemy(e, 0, true);
    },
    onDeath(e) {
      G.castFx('f1_ring', e.x, e.y, { r: 16, c: '#a8f0e0' });
      G.castSfx('splash', e.x, e.y);
    },
  });
  // miniboss — Madame Siphon. anim: 0 up, 1 mouth, 2 sinking, 3 under, 4 rising
  E('sewers_siphon', {
    name: 'The Siphon Eel',
    hp: 290,
    speed: 90,
    r: 13,
    cost: 10,
    heavy: true,
    miniboss: true,
    anchored: true,
    fly: true,
    color: '#5cc0ac',
    drawHidden: true,
    sh: 6,
    barY: 24,
    light: 60,
    immune: ['stun'],
    draw(c, e, o) {
      G.draw(c, 'sewers_foam', e.t * 7, e.x, e.y + 8);
      if (e.anim === 3) {
        G.draw(c, 'sewers_ripple', e.t * 7, e.x, e.y + 6);
        return;
      }
      const s = ['sewers_eel', 'sewers_eel_open', 'sewers_eel_sink', '', 'sewers_eel_rise'][e.anim];
      G.draw(
        c,
        s,
        e.anim === 2 ? min(2, e.at * 9) : e.anim === 4 ? min(3, e.at * 12) : e.t * 4,
        e.x + (e.anim ? 0 : sin(e.t * 2) * 2),
        e.y,
        o,
      );
    },
    *dive(e) {
      G.setAnim(e, 2);
      G.castSfx('splash', e.x, e.y);
      yield 0.33;
      e.flags |= HID;
      G.setAnim(e, 3);
      const t = tgt(e);
      const a = G.R.range(0, TAU);
      const p = keep(e, t.x + cos(a) * 60, t.y + sin(a) * 50, 26);
      yield* hold(1.6, dt => {
        const D = G.dist(e.x, e.y, p.x, p.y);
        if (D < 4) return true;
        const s = min(e.speed * 1.4 * dt, D);
        e.x += ((p.x - e.x) / D) * s;
        e.y += ((p.y - e.y) / D) * s;
      });
      st(e, { shape: 'circle', x: e.x, y: e.y, r: 28, delay: 0.7, style: 'blast', color: '#7ad8cc', kb: 110 });
      yield 0.7;
      e.flags &= ~HID;
      G.setAnim(e, 4);
      G.castFx('f1_puff', e.x, e.y, { n: 26, s: 110 });
      pt(e, 'ring', { k: 'sewers_drop', n: 12, a: 0, s: 54, sfx: 'splash' });
      yield 0.5;
      G.setAnim(e, 0);
      yield 0.3;
    },
    *brain(e) {
      yield* G.enemies[e.type].dive(e);
      const n = (e.data.n = ((e.data.n || 0) + 1) % 3);
      G.setAnim(e, 1);
      if (n === 1) {
        const d = G.R.chance(0.5) ? 1 : -1;
        const a = G.ai.aim(e);
        G.castSfx('laserCharge', e.x, e.y);
        st(e, {
          shape: 'line',
          x: e.x,
          y: e.y - 6,
          ang: a - d * 0.75,
          len: 260,
          w: 13,
          delay: 0.95,
          active: 2,
          tick: 0.8,
          spin: 0,
          style: 'beam',
          color: '#5ae0d0',
          sid: 'siph' + e.id + G.newId(),
          sfx: 'laser',
        });
        yield 0.95;
        for (let i = 0; i < 5; i++) {
          pt(e, 'fan', {
            k: 'sewers_drop',
            n: 5,
            arc: 1.3,
            a: a - d * 0.75 + d * (0.55 + i * 0.22),
            s: 62,
            sfx: 'eshoot',
          });
          yield 0.42;
        }
      } else if (n === 2) {
        for (let i = 0; i < 4; i++) {
          G.spawnEnemy('sewers_bubble', e.x, e.y - 6, {
            room: e.room,
            owner: e.id,
            data: { a: (i * TAU) / 4 + 0.5 },
          }).spawnT = 0;
          yield 0.25;
        }
        yield 1;
      } else {
        for (let i = 0; i < 4; i++) {
          pt(e, 'fan', { k: 'sewers_drop', n: i % 2 ? 6 : 7, arc: 1.7, a: G.ai.aim(e), s: 66, sfx: 'eshoot2' });
          yield 0.55;
        }
      }
      G.setAnim(e, 0);
      yield 1;
    },
    onDeath(e) {
      wipeKids(e);
    },
  });
}
