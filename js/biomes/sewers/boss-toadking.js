// Drowned Sewers — the first boss: Bulgor.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, floor, PI } = Math;
  const HID = 32;
  const LEAP = 0.75;
  const HOP = 0.36;
  const TL = 175;
  const kit = G.kits.floor1;
  const {
    rm,
    keep,
    hold,
    tgt,
    lookAt,
    st,
    pt,
    arena,
    kidsOf,
    bossDef,
    stagger,
    dizzy,
    E,
    HOLDS,
    act,
    unact,
    grab,
    catchBy,
    shotAt,
    quake,
    lane,
    runTo,
    wave,
    objsOf,
    dropObs,
  } = kit;

  G.paint(
    'sewers_pad',
    58,
    38,
    1,
    px => {
      px.ell(28, 19, 28, 18, '#1c4a3a');
      px.ell(28, 18, 27, 16, '#3a8a4a');
      px.ell(26, 16, 23, 12, '#58b050');
      px.ell(22, 12, 12, 5, '#86d060');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        px.line(28, 18, 28 + cos(a) * 24, 18 + sin(a) * 14, '#2c6a40');
      }
      px(40, 20, 18, 3, '#1c6a7a');
      px(48, 18, 10, 8, 'rgba(0,0,0,0)');
      px.ell(12, 26, 4, 3, '#ff9ac4');
      px.ell(12, 25, 2, 1.6, '#fff0f6');
    },
    { outline: '#0c2a26', ox: 29, oy: 20 },
  );
  G.paint(
    'sewers_crest',
    17,
    19,
    4,
    (px, f) => {
      const h = [0, 2, 3, 1][f];
      px(1, 2, 13, 15, '#1c6a7a');
      px(5, 1, 10, 17, '#2f98a4');
      px(10, 1, 6, 17, '#7ae0dc');
      for (let i = 0; i < 4; i++) px(12 + ((i + f) % 3), 1 + i * 4.4, 4, 4, '#fff');
      px(3 - (h % 2), 5 + h, 5, 1, '#48b8c0');
      px(2, 12 - h, 6, 1, '#48b8c0');
    },
    { outline: '#06201f' },
  );
  G.objTypes.sewers_pad = {
    r: 10,
    flat: true,
    draw(c, o) {
      const k = min(1, o.t * 2);
      const s = o.t - (o.kt == null ? -9 : o.kt);
      const b = s < 0.5 ? sin(s * 20) * (1 - s * 2) * 0.12 : 0;
      G.draw(c, 'sewers_pad', 0, o.dx, o.dy + sin(o.t * 2 + o.x) * 1.5, { alpha: k, sx: 1 - b, sy: 1 + b });
    },
    onState(o, p) {
      if (p.b != null) {
        o.kt = o.t;
        G.fx('f1_puff', o.x, o.y, { n: 14, s: 90 });
      }
    },
  };
  const drawToad = (c, e, o) => {
    const p = e.aux2 | 0;
    const n = 'sewers_toad' + p;
    const a = e.anim;
    if (a === 12) {
      const k = min(1, e.at / 1.6);
      const r = 10 + k * 26;
      const hot = e.at > 1.1;
      const P = G.pen(c);
      P.ell(e.x, e.y + 8, r + 3, (r + 3) * 0.55, 'rgba(0,0,0,.35)');
      P.ell(e.x, e.y + 8, r, r * 0.55, hot && G.frame % 8 < 4 ? '#3a0a14' : '#04100f');
      return;
    }
    let s = n;
    let f = e.t * 3;
    let y = e.y;
    let sq = { flash: o.flash, flip: e.face < 0 };
    let cr = 31;
    if ([1, 2, 7, 9, 14].includes(a)) {
      s = n + '_open';
    } else if (a === 3 || a === 5) {
      s = n + '_crouch';
      cr = 25;
    } else if (a === 20 || a === 8) {
      s = n + '_shut';
      cr = 29;
    } else if (a === 4 || a === 10) {
      const D = a === 4 ? LEAP : HOP;
      s = n + '_air';
      cr = 33;
      y -= sin(min(1, e.at / D) * PI) * (a === 4 ? 56 : 20);
    } else if (a === 11 || a === 13) {
      s = n + '_air';
      cr = 33;
      const k = a === 11 ? (e.at / 0.34) ** 2 : 1 - min(1, e.at / 0.15);
      y -= k * 250;
      sq.sy = 1.15;
      sq.sx = 0.92;
    } else if (a === 6) {
      s = n + '_puff';
      f = e.at % 0.8 < 0.4 ? 0 : 1;
    } else if (a === 15) {
      s = n + ((e.at * 6) & 1 ? '_crouch' : '_shut');
      cr = (e.at * 6) & 1 ? 25 : 29;
    } else if (a === 16) s = n + '_open';
    if (a === 5 && e.at < 0.14) {
      sq.sx = 1.18;
      sq.sy = 0.8;
      cr = 20;
    }
    const jit = a === 7 || a === 3 || a === 1 ? sin(e.t * 45) : a === 16 ? sin(e.t * 9) * 3 : 0;
    G.draw(c, s, f, e.x + jit, y, sq);
    const cy = y - cr * (sq.sy || 1) + (a === 0 ? sin(e.t * 3) : 0);
    if (p < 2) {
      G.draw(c, 'sewers_crown', 0, e.x + 1 + jit, cy - (a === 5 && e.at < 0.3 ? sin((e.at / 0.3) * PI) * 9 : 0), {
        rot: p ? 0.22 : -0.06,
        flash: o.flash,
      });
    }
    if (a === 16) {
      const P = G.pen(c);
      const q = sin(e.t * 5) * 4;
      P.line(e.x, y - 4, e.x + 6 + q, y + 14, '#1a0a14', 10);
      P.line(e.x, y - 4, e.x + 6 + q, y + 13, '#ff7a8a', 7);
      P.line(e.x - 1, y - 4, e.x + 5 + q, y + 12, '#ffc0c4', 2);
    }
    if (a === 7) {
      for (let i = 0; i < 2; i++) {
        const q = Math.random() * TAU;
        const R = 60 + Math.random() * 90;
        G.part({
          x: e.x + cos(q) * R,
          y: e.y + sin(q) * R * 0.8,
          vx: -cos(q) * R * 1.9,
          vy: -sin(q) * R * 1.5,
          life: 0.5,
          col: '#c8fff0',
          size: 1 + i,
        });
      }
      c.strokeStyle = '#c8fff0';
      for (let i = 0; i < 3; i++) {
        const k = 1 - ((e.at * 1.4 + i / 3) % 1);
        c.globalAlpha = (1 - k) * 0.5;
        c.beginPath();
        c.ellipse(e.x, e.y, 20 + k * 90, 14 + k * 70, 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (a === 20 || a === 16) dizzy(c, e, y - 36, 24);
    if (a === 8 && G.frame % 40 === 0) G.float(e.x + 24, e.y - 30, 'z', '#a8f0e0');
  };

  // the burp: a bubble big enough to live in. Pop it (or dash) before it floats you home to him
  E('sewers_burp', {
    name: 'Bile Cloud',
    hp: 14,
    speed: 40,
    r: 15,
    cost: 0,
    minor: true,
    fly: true,
    heavy: true,
    touch: 0,
    color: '#a8f0e0',
    sh: 20,
    light: 44,
    draw(c, e, o) {
      if (!Object.values(HOLDS).some(h => h.e === e.id)) {
        G.draw(c, 'sewers_bubble', floor(e.t * 4) & 1, e.x, e.y + sin(e.t * 3) * 2, {
          ...o,
          sx: 1.55 + sin(e.t * 5) * 0.05,
        });
      }
    },
    think(e, dt) {
      const k = e.data;
      const b = G.enemy(e.parent);
      if (!b) return;
      const held = Object.values(HOLDS).find(h => h.e === e.id);
      if (held) {
        const a = G.ang(e.x, e.y, b.x, b.y);
        const D = G.dist(e.x, e.y, b.x, b.y);
        e.x += cos(a) * 44 * dt;
        e.y += sin(a) * 44 * dt;
        if (D < 34 && held.t < held.dur) {
          G.cast('f1_endhold', held.pid);
          if (b.anim < 11) {
            G.setAnim(b, 15);
          }
        }
        k.had = held.pid;
        return;
      }
      if (k.had) {
        G.killEnemy(e, 0, true);
        G.castFx('f1_puff', e.x, e.y);
        return;
      }
      const t = tgt(e);
      if (b.anim !== 7) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), e.speed, dt);
      if (e.t > 8) {
        G.castFx('f1_puff', e.x, e.y);
        G.killEnemy(e, 0, true);
        return;
      }
      for (const p of G.alive()) {
        if (G.dist(p.x, p.y - 4, e.x, e.y) < 17 && !(p.dashT > 0) && !HOLDS[p.id]) {
          G.cast('f1_hold', p.id, { e: e.id, b: b.id, k: 'bubble', dur: 4.5, dmg: 1, src: 'Bulgor' });
          G.castSfx('splash', e.x, e.y);
          return;
        }
      }
    },
    onDeath(e) {
      for (const q in HOLDS) {
        if (HOLDS[q].e === e.id) G.cast('f1_free', HOLDS[q].pid, 'cut');
      }
      G.castFx('f1_ring', e.x, e.y, { r: 30, c: '#a8f0e0' });
      G.castSfx('splash', e.x, e.y);
    },
  });
  /** one hop of at most d px towards x,y */
  function* hop(e, x, y, d = 62) {
    const a = G.ang(e.x, e.y, x, y);
    const D = min(d, G.dist(e.x, e.y, x, y));
    const p = keep(e, e.x + cos(a) * D, e.y + sin(a) * D, 30);
    if (abs(cos(a)) > 0.2) e.face = cos(a) > 0 ? 1 : -1;
    G.setAnim(e, 3);
    yield 0.15;
    G.setAnim(e, 10);
    G.castSfx('push', e.x, e.y);
    yield* runTo(e, p.x, p.y, HOP);
    G.setAnim(e, 5);
    G.castFx('f1_step', e.x, e.y + 14, { c: '#7ad8cc' });
    yield 0.13;
  }
  function* leap(e, x, y, o = {}) {
    const p = keep(e, x, y, 36);
    e.face = p.x > e.x ? 1 : -1;
    G.setAnim(e, 3);
    st(e, {
      shape: 'circle',
      x: p.x,
      y: p.y + 8,
      r: o.r || 36,
      delay: 0.32 + LEAP,
      style: 'blast',
      color: '#7ad8cc',
      kb: 150,
      quiet: 1,
    });
    yield 0.32;
    G.setAnim(e, 4);
    e.flags |= HID;
    G.castSfx('dash', e.x, e.y);
    yield* runTo(e, p.x, p.y, LEAP);
    e.flags &= ~HID;
    G.setAnim(e, 5);
    quake(e, { c: ['#7ad8cc', '#e0fff6'], n: 6 });
  }
  const TO = {
    // hops about you in a restless ring
    *prowl(e, s) {
      let t = 0;
      const d = G.R.pick([-1, 1]);
      while (t < s) {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + d * 0.75;
        yield* hop(e, p.x + cos(a) * 92, p.y + sin(a) * 76);
        t += 0.65;
      }
    },
    // 1. Off the top of the screen. Watch the shadow, not the ceiling.
    *sky(e, ph) {
      for (let i = 0; i < 1 + ph; i++) {
        const T1 = [1.75, 1.35, 1.05][i];
        G.setAnim(e, 3);
        yield i ? 0.4 : 0.65;
        G.setAnim(e, 11);
        e.flags |= HID;
        G.castFx('f1_quake', e.x, e.y + 14, { n: 4, c: ['#7ad8cc', '#e0fff6'] });
        G.castSfx('dash', e.x, e.y);
        yield 0.36;
        G.setAnim(e, 12);
        yield* hold(T1, (dt, t) => {
          const p = tgt(e);
          const a = G.ang(e.x, e.y, p.x, p.y);
          const D = G.dist(e.x, e.y, p.x, p.y);
          const s = min(D / dt, 118 + D * 0.4) * dt;
          e.x += cos(a) * s;
          e.y += sin(a) * s;
          const q = keep(e, e.x, e.y, 30);
          e.x = q.x;
          e.y = q.y;
        });
        st(e, {
          shape: 'circle',
          x: e.x,
          y: e.y + 8,
          r: 40,
          delay: 0.6,
          dmg: 2,
          style: 'blast',
          color: '#7ad8cc',
          kb: 170,
        });
        yield 0.46;
        G.setAnim(e, 13);
        yield 0.14;
        e.flags &= ~HID;
        G.setAnim(e, 5);
        quake(e, { n: 11, c: ['#7ad8cc', '#fff'] });
        wave(e, { r0: 40, v: 140 + ph * 8, gw: 0.4 });
        if (ph === 2 && i === ph) {
          pt(e, 'ring', { k: 'sewers_drop', n: 14, a: G.R.range(0, 1), s: 58, sfx: 'splash' });
        }
        yield i === ph ? 1.3 : 0.45;
      }
    },
    // 2. The tongue. It grabs, it reels, he chews. Dash out of it or shoot it.
    *lash(e, ph) {
      for (let i = 0; i < 1 + (ph > 0); i++) {
        const k = e.data;
        const u = tgt(e);
        if (G.dist(u.x, u.y, e.x, e.y) > 110 || i) {
          yield* hop(e, u.x, u.y, 58);
        } else {
          const b = G.ang(e.x, e.y, u.x, u.y) + 1.4;
          yield* hop(e, e.x + cos(b) * 60, e.y + sin(b) * 50);
        }
        lookAt(e);
        G.setAnim(e, 1);
        const D = i ? 0.5 : 0.62;
        const a = G.r2(G.ai.aim(e, 0.3));
        lane(e, a, TL + 6, 20, D, { y: e.y - 6, sfx: 'slash' });
        yield D;
        G.setAnim(e, 2);
        const id = act(e, 'lash', {
          x: e.x,
          y: e.y - 6,
          a,
          len: TL,
          out: 0.13,
          stay: 0.5,
          back: 0.2,
          w: 9,
          head: 13,
          once: 1,
          grab: 1,
          skin: 'tongue',
          dur: 0.84,
        });
        const pid = yield* catchBy(id, 0.3);
        if (pid != null) {
          unact(id);
          G.setAnim(e, 14);
          const w = grab(e, pid, { k: 'tongue', dur: 1.45, dmg: 2 }, 26);
          let r;
          while (!(r = w.next()).done) {
            const p = G.player(pid);
            if (p) shotAt(e, e.x, e.y - 6, p.x, p.y - 4);
            yield 0;
          }
          if (r.value === 'end') {
            G.setAnim(e, 15);
            G.castSfx('stomp', e.x, e.y);
            yield 0.9;
            continue;
          }
          G.castSfx('hurt', e.x, e.y);
          G.setAnim(e, 16);
          yield 1.9;
          return;
        }
        yield 0.55;
        G.setAnim(e, 16);
        yield i || !ph ? 1.1 : 0.4;
      }
    },
    // 3. The big gulp: he waddles after you, mouth first. A bubble in the throat stops him cold.
    *gulp(e, ph) {
      G.setAnim(e, 3);
      yield 0.35;
      G.setAnim(e, 7);
      G.castSfx('wind', e.x, e.y);
      for (const s of [-1, 1]) {
        if (kidsOf(e).length < 7) {
          const p = keep(e, e.x + s * 140, e.y + 60, 16);
          const b = G.spawnEnemy('sewers_bubble', p.x, p.y, { room: e.room, owner: e.id, data: { life: 6 } });
          if (b) b.spawnT = 0.3;
        }
      }
      yield 0.5;
      let got = null;
      yield* hold(3.1 + ph * 0.3, dt => {
        const p = tgt(e);
        const a = G.ang(e.x, e.y, p.x, p.y);
        e.x += cos(a) * (16 + ph * 5) * dt;
        e.y += sin(a) * (16 + ph * 5) * dt;
        e.face = p.x > e.x ? 1 : -1;
        const q = keep(e, e.x, e.y, 30);
        e.x = q.x;
        e.y = q.y;
        for (const u of G.alive()) {
          if (G.dist(u.x, u.y, e.x, e.y + 4) < 27 && !(u.dashT > 0) && !HOLDS[u.id]) {
            got = u.id;
            return true;
          }
        }
      });
      if (got != null) {
        G.setAnim(e, 14);
        const r = yield* grab(e, got, { k: 'mouth', dur: 0.75, dmg: 2 }, 22);
        G.setAnim(e, r === 'end' ? 15 : 16);
        yield 1.1;
      } else {
        G.setAnim(e, 16);
        yield 1.2;
      }
      if (ph) yield* TO.burp(e, ph);
    },
    // 4. Excuse him.
    *burp(e, ph) {
      G.setAnim(e, 6);
      yield 0.7;
      G.setAnim(e, 9);
      G.castSfx('eshootBig', e.x, e.y);
      for (let i = 0; i < 1 + (ph > 1) + (G.players.length > 2); i++) {
        if (!G.enemyList.some(q => q.type === 'sewers_burp' && q.parent === e.id && i)) {
          const a = G.ai.aim(e) + i * 0.9;
          const b = G.spawnEnemy('sewers_burp', e.x + cos(a) * 26, e.y - 4 + sin(a) * 20, {
            room: e.room,
            owner: e.id,
          });
          if (b) b.spawnT = 0;
        }
      }
      yield 0.4;
      yield* TO.prowl(e, 0.8);
    },
    // 5. Pad to pad to pad to you
    *pads(e, ph) {
      const L = objsOf(e);
      if (!L.length) return;
      let last = null;
      for (let i = 0; i < 2 + ph; i++) {
        const p = tgt(e);
        const o =
          L.filter(q => q !== last && G.dist(q.x, q.y, e.x, e.y) > 40).sort(
            (a, b) => G.dist(a.x, a.y, p.x, p.y) - G.dist(b.x, b.y, p.x, p.y),
          )[G.R.i(0, 1)] || L[0];
        last = o;
        yield* leap(e, o.x, o.y - 6, { r: 32 });
        G.setObj(o, { b: (o.s.b || 0) + 1 });
        wave(e, { r0: 28, v: 120, dur: 0.75, gw: 0.42 });
        yield 0.22;
      }
      const p = tgt(e);
      yield* leap(e, p.x, p.y);
      wave(e, { r0: 36, v: 140, dur: 1.2 });
      yield 1.4;
    },
    // 6. No crown, no manners: the tongue goes all the way round
    *whirl(e, ph) {
      yield* hop(e, rm(e).cx, rm(e).cy, 90);
      G.setAnim(e, 1);
      const a = G.ai.aim(e) + PI;
      const d = G.R.chance(0.5) ? 1 : -1;
      const L = 118;
      st(e, { shape: 'circle', x: e.x, y: e.y - 6, r: L + 8, delay: 0.9, active: 0.01, dmg: 0, style: 'slash' });
      yield 0.9;
      G.setAnim(e, 2);
      G.castSfx('heavySlash', e.x, e.y);
      act(e, 'lash', {
        x: e.x,
        y: e.y - 6,
        a,
        len: L,
        out: 0.16,
        stay: 2.7,
        back: 0.2,
        sw: d * TAU * 1.15,
        st: 2.4,
        w: 8,
        head: 12,
        skin: 'tongue',
        dur: 3.05,
      });
      yield 3.05;
      G.setAnim(e, 16);
      yield 1.7;
    },
  };
  bossDef('sewers_toadking', {
    name: 'Bulgor',
    title: 'The Bloated King',
    hp: 1300,
    speed: 30,
    r: 24,
    sh: 15,
    color: '#8cd844',
    drawHidden: true,
    phases: [0.66, 0.33],
    rest: [1.3, 0.7, 0.65],
    draw: drawToad,
    prowl: (e, s) => TO.prowl(e, s),
    tick(e, dt) {
      if (e.anim === 7 && e.at > 0.5) {
        for (const b of kidsOf(e)) {
          if (b.type === 'sewers_bubble' || b.type === 'sewers_burp') {
            const a = G.ang(b.x, b.y, e.x, e.y);
            b.x += cos(a) * 58 * dt;
            b.y += sin(a) * 58 * dt;
            if (G.dist(b.x, b.y, e.x, e.y) < 26) {
              G.killEnemy(b, 0, true);
              stagger(e, 3.4, '#a8f0e0');
              return;
            }
          }
        }
      }
    },
    attacks: [
      [TO.sky, TO.lash, TO.burp, TO.gulp],
      [TO.pads, TO.sky, TO.lash, TO.gulp],
      [TO.sky, TO.whirl, TO.lash, TO.pads, TO.gulp],
    ],
    setup(e) {
      e.anim = 8;
    },
    *intro(e) {
      yield 1.1;
      G.setAnim(e, 0);
      G.castSfx('click', e.x, e.y);
      yield 0.5;
      G.setAnim(e, 6);
      yield 0.9;
      G.setAnim(e, 9);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f1_ring', e.x, e.y, { r: 130, l: 0.6, c: '#c4f05c', w: 3 });
      yield 0.9;
    },
    *trans(e, ph) {
      const q = rm(e);
      G.setAnim(e, 9);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.9;
      e.aux2 = ph;
      G.setAnim(e, 3);
      yield 0.2;
      G.setAnim(e, 4);
      yield* runTo(e, q.cx, q.cy - 10, LEAP);
      G.setAnim(e, 5);
      quake(e, { n: 12, c: ['#7ad8cc', '#fff'] });
      arena.undo(e);
      dropObs(e, ['#58b050', '#86d060']);
      e.data.obs = [];
      const l = [];
      const P = [
        [0.2, 0.24],
        [0.8, 0.24],
        [0.5, 0.5],
        [0.2, 0.76],
        [0.8, 0.76],
      ];
      for (const [fx, fy] of P) {
        const o = G.addObj('sewers_pad', q.x0 + q.w * fx, q.y0 + q.h * fy, {}, e.room);
        e.data.obs.push(o.id);
      }
      if (ph === 1) {
        for (const [f, d] of [
          [0.18, 0],
          [0.44, 2],
          [0.7, 0],
        ]) {
          for (let j = 0; j < 2; j++) {
            for (let x = 0; x < q.r.w; x++) l.push([q.r.x + x, q.r.y + floor(q.r.h * f) + j, d]);
          }
        }
      } else {
        const m = 2;
        const w = q.r.w - 1 - m;
        const h = q.r.h - 1 - m;
        for (let k = 0; k < 2; k++) {
          for (let x = m + k; x < w - k; x++) {
            l.push([q.r.x + x, q.r.y + m + k, 0]);
            l.push([q.r.x + x + 1, q.r.y + h - k, 2]);
          }
          for (let y = m + k; y < h - k; y++) {
            l.push([q.r.x + w - k, q.r.y + y, 1]);
            l.push([q.r.x + m + k, q.r.y + y + 1, 3]);
          }
        }
      }
      arena.set(e, l, T.SPEC);
      yield 0.8;
    },
    fin(e) {
      dropObs(e, ['#58b050', '#86d060']);
    },
  });
}
