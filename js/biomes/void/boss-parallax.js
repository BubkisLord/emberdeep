// Void Observatory — boss: void_parallax.
'use strict';
{
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    kind,
    area,
    live,
    someone,
    find,
    during,
    SET,
    put,
    unput,
    segD,
    dots,
    beamLine,
    nearest,
    inA,
    stomp,
    stagger,
    dizzy,
    boss,
    enemy,
    rf,
  } = kit;
  const pSrc = 'the distance';

  // ---------- SECOND BOSS: Parallax, Two Halves of a Distance
  // The boss entity is the red (near) half; `void_parallax_b` is the blue (far) half and forwards every hit. Host keeps centre/angle/spread in e.data.
  // COUNTER: stand where the two halves line up from your eyes → they become one white figure, staggered.
  [
    ['void_red', '#ff2a3a', '#ffb0a0'],
    ['void_blu', '#2a7aff', '#b0f0ff'],
  ].forEach(([n, a, b]) =>
    kind(
      n,
      9,
      9,
      2,
      (px, f) => {
        px.disc(4.5, 4.5, 4, a);
        px.disc(4.3, 4.3, 3, b);
        px(3, 3, 3, 3, '#fff');
        if (f) px(5, 6, 2, 1, a);
      },
      { r: 3 },
    ),
  );

  const blue = () => find('void_parallax_b');
  /** how well a viewer sees R and B as one: 1 = perfectly aligned, one behind the other */
  const lined = (p, R, B) => 1 - min(1, abs(G.angDiff(G.ang(p.x, p.y, R.x, R.y), G.ang(p.x, p.y, B.x, B.y))) / 0.55);
  const reach = e => max(0, sin(e.t * 1.1)); // the gesture: reach, almost arrive, forget
  const drawHalf = (c, e, other, spr, near, o) => {
    if (other && G.dist(e.x, e.y, other.x, other.y) < 3) return;
    const up = e.anim === 4 ? sin(min(1, e.at / 1.06) * PI) : 0;
    if (up) G.pen(c).ell(e.x, e.y + 32, 12 + up * 18, 5 + up * 7, 'rgba(0,0,0,.4)');
    const y = e.y + sin(e.t * 1.3 + (near ? 0 : 2)) * (near ? 5 : 3) - up * 66;
    const side = near ? 1 : -1;
    const want = other ? Math.sign(other.x - e.x) || side : side;
    const k = (near ? 1.08 : 0.9) * (1 + up * 0.8);
    const r = e.anim === 5 ? 1 : e.anim === 3 || up ? 0 : reach(e);
    if (e.anim === 3) {
      for (let i = 1; i < 4; i++) {
        G.draw(c, spr, 0, e.x - want * 5 * k + (other ? Math.sign(e.x - other.x) * i * 7 : 0), y, {
          alpha: 0.28 - i * 0.06,
          flip: want !== side,
          sx: k,
        });
      }
    }
    G.glow(c, e.x, y - 8, 46, near ? '#ff3a4a' : '#3a8aff', 0.28);
    G.draw(c, spr, 0, e.x - want * 5 * k, y, {
      flash: o.flash,
      flip: want !== side,
      sx: k * (e.anim === 3 ? 0.82 : 1),
      sy: k * (e.anim === 3 ? 1.12 : 1),
      rot: want * 0.05 * (1 + r),
    });
    if (other) {
      const a = G.ang(e.x, y, other.x, other.y);
      const L = 12 + r * 19;
      c.fillStyle = near ? '#8a1630' : '#1a3a9a';
      for (let i = 0; i < 7; i++) {
        const q = i / 6;
        G.dot(c, round(e.x + cos(a) * L * q) - 2, round(y - 6 + sin(a) * L * q + sin(q * PI) * 5 * (1 - r)) - 2, 4);
      }
      G.draw(c, 'void_glove', r > 0.3 ? 1 : 0, e.x + cos(a) * L, y - 7 + sin(a) * L, {
        rot: r > 0.3 ? a + PI / 2 : PI,
      });
    }
    const m = '1011101110111000'[floor(e.t * 4 + (near ? 0 : 8)) % 16] === '1';
    if (m) G.glow(c, e.x - want * 2, y + 1, 18, near ? '#ffd8c0' : '#d8f8ff', 0.7); // the lamps still signal to each other
    if (G.frame % 5 === 0) {
      G.part({
        x: e.x + want * 3,
        y: y + rf(-36, 30),
        vx: want * 22,
        life: 0.6,
        col: near ? '#ff8a7a' : '#8ad0ff',
        size: 2,
      });
    }
  };
  enemy('void_parallax_b', {
    drawHidden: true,
    touch: e => (e.anim === 3 ? 1 : 0),
    /* only the marked scissor charge hurts, not brushing past */ name: 'Parallax',
    hp: 9999,
    speed: 0,
    r: 14,
    cost: 9,
    fly: true,
    heavy: true,
    anchored: true,
    light: 80,
    color: '#3a8aff',
    sh: 34,
    barY: 9000,
    immune: ['burn', 'poison', 'stun', 'slow'],
    draw(c, e, o) {
      drawHalf(c, e, find('void_parallax'), 'void_parB', false, o);
    },
    onHurt(e, dmg, pid, ang) {
      const b = find('void_parallax');
      if (b) G.rpc.dmg(b.id, dmg, 0, ang, 0, pid);
      return 0;
    },
  });
  const parGo = function* (e, x, y, sep, w, t) {
    const D = e.data;
    const x0 = D.cx;
    const y0 = D.cy;
    const s0 = D.sep;
    D.w = w;
    yield* during(e, t, (e, d, u) => {
      const k = min(1, u / t);
      const q = k * k * (3 - 2 * k);
      D.cx = x0 + (x - x0) * q;
      D.cy = y0 + (y - y0) * q;
      D.sep = s0 + (sep - s0) * q;
    });
  };
  /** paired rings, each with a doorway pointing at the same spot */
  const pair = (e, B, sx, sy, n, s, gw) => {
    for (const [k, q] of [
      ['void_red', e],
      ['void_blu', B],
    ]) {
      if (q) {
        const a = G.ang(q.x, q.y, sx, sy);
        G.pat('ring', {
          n,
          k,
          x: q.x,
          y: q.y,
          a: a + PI / n,
          s,
          gap: [G.r2(a), gw],
          src: pSrc,
          sfx: q === e ? 'eshoot2' : '',
        });
      }
    }
  };
  // moves: scissors through you, clothesline a blinking signal beam, play catch with a growing light, stomp from the near side of the picture, clap.
  /** free mode: the host places both halves directly; tie() hands them back to the slow orbit */
  const loose = e => {
    const D = e.data;
    const B = blue();
    D.free = [e.x, e.y, B ? B.x : e.x, B ? B.y : e.y];
  };
  const tie = e => {
    const D = e.data;
    const F = D.free;
    if (!F) return;
    D.cx = (F[0] + F[2]) / 2;
    D.cy = (F[1] + F[3]) / 2;
    const dx = F[2] - F[0];
    const dy = (F[3] - F[1]) / 0.62;
    D.a = Math.atan2(dy, dx);
    D.sep = hypot(dx, dy) / 2;
    D.free = null;
  };
  const both = function* (e, T, t, sharp) {
    const D = e.data;
    const S = D.free.slice();
    yield* during(e, t, (e, d, u) => {
      const k = min(1, u / t);
      const q = sharp ? k : k * k * (3 - 2 * k);
      for (let i = 0; i < 4; i++) D.free[i] = S[i] + (T[i] - S[i]) * q;
    });
    for (let i = 0; i < 4; i++) D.free[i] = T[i];
  };
  const poseB = (e, a) => {
    G.setAnim(e, a);
    const B = blue();
    if (B) G.setAnim(B, a);
  };
  SET.tether = {
    on: q => q.t > q.wait && (q.t - q.wait) % (q.lit + q.dark) < q.lit,
    ends(q) {
      const a = G.enemy(q.a);
      const b = G.enemy(q.b);
      return a && b ? [a.x, a.y, b.x, b.y] : null;
    },
    hit(q, p) {
      const s = SET.tether.ends(q);
      return s && SET.tether.on(q) && segD(p.x, p.y - 3, ...s) < 6 ? 1 : 0;
    },
    over(c, q) {
      const s = SET.tether.ends(q);
      if (!s) return;
      const u = q.t - q.wait;
      const ph = u < 0 ? 1 : ((u % (q.lit + q.dark)) - q.lit) / q.dark;
      if (SET.tether.on(q)) {
        beamLine(c, ...s, 6 + sin(q.t * 50), '#d8c0ff');
      } else {
        c.fillStyle = ph > 0.55 || u < 0 ? '#ff7a9a' : '#a8a0e0';
        c.globalAlpha = 0.35 + 0.6 * max(0, ph);
        dots(c, ...s, 8, 2, q.t * 40);
      }
    },
  };
  SET.ball = {
    at(q) {
      const k = G.clamp((q.t - q.wait) / q.dur, 0, 1);
      return [G.lerp(q.x0, q.x1, k), G.lerp(q.y0, q.y1, k), k];
    },
    hit(q, p) {
      const [x, y, k] = SET.ball.at(q);
      return q.t > q.wait && k < 1 && hypot(p.x - x, p.y - 3 - y) < q.r + 1 ? 1 : 0;
    },
    light: q => {
      const [x, y] = SET.ball.at(q);
      return [x, y, 40 + q.r];
    },
    over(c, q) {
      const [x, y] = SET.ball.at(q);
      if (q.t < q.wait) {
        c.fillStyle = '#ff7a9a';
        c.globalAlpha = 0.8;
        dots(c, q.x0, q.y0, q.x1, q.y1, 8, 2, q.t * 50);
        c.globalAlpha = 0.22;
        c.strokeStyle = '#ff5a7a';
        c.lineWidth = q.r * 2;
        c.beginPath();
        c.moveTo(q.x0, q.y0);
        c.lineTo(q.x1, q.y1);
        c.stroke();
        c.lineWidth = 1;
        c.globalAlpha = 1;
      }
      G.glow(c, x, y, q.r * 2.6, '#ffffff', 0.5);
      G.pen(c).disc(x, y, q.r + 1, '#1a0a2e');
      G.pen(c).disc(x, y, q.r, '#c8a8ff');
      G.pen(c).disc(x, y, q.r * 0.7, '#fff');
      if (G.frame % 2) {
        G.part({
          x: x + rf(-q.r, q.r),
          y: y + rf(-q.r, q.r),
          life: 0.35,
          col: G.R.pick(['#ff8a7a', '#8ad0ff', '#fff']),
          size: 2,
        });
      }
    },
  };
  const pScissor = function* (e, n) {
    const A = area(e);
    n = n || 2 + e.data.ph;
    loose(e);
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const a = G.R.range(0, PI);
      const b = a + G.R.pick([1, -1]) * G.R.range(1, 1.5);
      const R = 118;
      const P = (g, s) => inA(A, t.x + cos(g) * R * s, t.y + sin(g) * R * s * 0.8, 26);
      const p0 = P(a, 1);
      const p1 = P(a, -1);
      const b0 = P(b, 1);
      const b1 = P(b, -1);
      poseB(e, 0);
      yield* both(e, [...p0, ...b0], i ? 0.34 : 0.5);
      poseB(e, 3);
      const B = blue();
      if (!B) return;
      for (const [f, g] of [
        [p0, p1],
        [b0, b1],
      ]) {
        G.strike({
          team: 'e',
          shape: 'line',
          x: f[0],
          y: f[1],
          ang: G.ang(...f, ...g),
          len: hypot(g[0] - f[0], g[1] - f[1]),
          w: 24,
          delay: 0.55,
          active: 0.02,
          dmg: 0,
          style: 'slash',
        });
      }
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.55;
      G.castSfx('heavySlash', t.x, t.y);
      G.castFx('f4_shake', t.x, t.y, { n: 5 });
      yield* both(e, [...p1, ...b1], 0.24, true);
      if (e.data.ph === 2) pair(e, blue(), t.x, t.y, 14, 66, 0.5);
      yield 0.18;
    }
    poseB(e, 0);
    tie(e);
    e.data.w = 0.3;
    yield 0.7;
  };
  const pCloth = function* (e) {
    const A = area(e);
    const D = e.data;
    const B = blue();
    if (!B) return;
    loose(e);
    const up = nearest(e).y > A.cy;
    const y0 = up ? A.y0 + 36 : A.y1 - 36;
    const y1 = up ? A.y1 - 36 : A.y0 + 36;
    const x0 = A.x0 + 26;
    const x1 = A.x1 - 26;
    yield* both(e, [x0, y0, x1, y0], 0.8);
    const T2 = [2.9, 2.5, 2.3][D.ph];
    const tw = D.ph > 0;
    const id = put('tether', {
      a: e.id,
      b: B.id,
      wait: 0.7,
      lit: 0.95,
      dark: 0.5,
      life: 0.7 + T2 * (tw ? 2.1 : 1) + 0.1,
      src: 'a signal beam',
    });
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.7;
    G.castSfx('laser', e.x, e.y);
    const off = D.ph === 2 ? 60 : 0;
    yield* both(e, [x0, y1 - (up ? off : -off), x1, y1], T2);
    if (tw) {
      const S = D.free.slice();
      const R = min(A.w * 0.36, 170);
      const w = G.R.chance(0.5) ? 1 : -1;
      yield* during(e, T2 * 1.05, (e, d, u) => {
        const k = min(1, u / 0.5);
        const a = w * u * 0.95 + PI;
        const q = [A.cx + cos(a) * R, A.cy + sin(a) * R * 0.6, A.cx - cos(a) * R, A.cy - sin(a) * R * 0.6];
        for (let i = 0; i < 4; i++) D.free[i] = S[i] + (q[i] - S[i]) * k;
      });
    }
    unput(id);
    tie(e);
    D.w = 0.4;
    yield 0.6;
  };
  const pCatch = function* (e) {
    const A = area(e);
    const D = e.data;
    const n = 4 + D.ph;
    loose(e);
    let red = true;
    for (let i = 0; i < n; i++) {
      const B = blue();
      if (!B) return;
      const t = someone(e);
      const F = D.free;
      const h = red ? [F[0], F[1]] : [F[2], F[3]];
      const a = G.ang(h[0], h[1], t.x, t.y);
      const to = inA(A, t.x + cos(a) * 92, t.y + sin(a) * 74, 26);
      const T3 = red ? [...h, ...to] : [...to, ...h];
      yield* both(e, T3, 0.32 - i * 0.02);
      const r = 6 + i * 2.6;
      const w = 0.42 - 0.03 * D.ph;
      G.setAnim(red ? e : B, 5);
      put('ball', {
        x0: h[0],
        y0: h[1] - 4,
        x1: to[0],
        y1: to[1] - 4,
        wait: w,
        dur: 0.42,
        life: w + 0.47,
        r,
        src: 'a thrown light',
      });
      yield w;
      G.castSfx('shoot', h[0], h[1]);
      yield 0.42;
      G.setAnim(red ? e : B, 0);
      G.castSfx('note' + (1 + i), to[0], to[1]);
      G.castFx('f4_ring', to[0], to[1], { b: 20 + r, col: '#fff', life: 0.25 });
      red = !red;
    }
    const F = D.free;
    const h = red ? [F[0], F[1]] : [F[2], F[3]];
    G.strike({
      team: 'e',
      shape: 'circle',
      x: h[0],
      y: h[1],
      r: 46,
      delay: 0.7,
      style: 'blast',
      color: '#d8c0ff',
      src: 'a dropped light',
      sfx: 'explode',
    });
    yield 0.7;
    const g = G.ang(h[0], h[1], nearest(e).x, nearest(e).y);
    G.pat('ring', { n: 20, k: 'void_red', x: h[0], y: h[1], a: g + 0.1, s: 84, src: 'a dropped light' });
    G.pat('ring', { n: 20, k: 'void_blu', x: h[0], y: h[1], a: g + 0.1 + PI / 20, s: 62, src: 'a dropped light' });
    tie(e);
    yield 1;
  };
  /** the near half leans out of the picture, huge, and comes down on someone; then the far one */
  const pStomp = function* (e) {
    const A = area(e);
    const D = e.data;
    const n = 3 + D.ph;
    loose(e);
    for (let i = 0; i < n; i++) {
      const B = blue();
      if (!B) return;
      const h = i % 2 ? B : e;
      const o = i % 2 ? 2 : 0;
      const t = someone(e);
      G.setAnim(h, 4);
      h.flags |= HID;
      D.up = h.id;
      G.castSfx('dash', h.x, h.y);
      yield* during(e, 0.55, (e, d) => {
        const k = min(1, d * 7);
        const [x, y] = inA(A, t.x, t.y, 24);
        D.free[o] += (x - D.free[o]) * k;
        D.free[o + 1] += (y - D.free[o + 1]) * k;
      });
      const x = D.free[o];
      const y = D.free[o + 1];
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y: y + 12,
        r: 40,
        delay: 0.5,
        style: 'blast',
        color: i % 2 ? '#6ab0ff' : '#ff7a6a',
        src: 'Parallax',
        sfx: 'stomp',
      });
      yield 0.5;
      h.flags &= ~HID;
      D.up = 0;
      G.setAnim(h, 0);
      stomp({ x, y }, 8);
      G.pat('ring', {
        n: 10 + D.ph * 2,
        k: i % 2 ? 'void_blu' : 'void_red',
        x,
        y: y + 6,
        a: G.ai.aim(e) + PI / 10,
        s: 78,
        src: pSrc,
      });
      yield 0.28;
    }
    tie(e);
    yield 0.8;
  };
  const pClap = function* (e) {
    const D = e.data;
    const A = area(e);
    for (let i = 0; i < 3 + D.ph; i++) {
      const t = someone(e);
      yield* parGo(e, ...inA(A, (t.x + D.cx) / 2, (t.y + D.cy) / 2, 60), 105, 0.6, 0.42);
      yield* parGo(e, D.cx, D.cy, 13, 0.6, 0.2);
      G.castSfx('clink', e.x, e.y);
      G.castFx('f4_ring', D.cx, D.cy, { b: 44, col: '#fff', size: 3, life: 0.3 });
      G.castFx('f4_shake', e.x, e.y, { n: 4 });
      pair(e, blue(), t.x + G.R.range(-24, 24), t.y + G.R.range(-24, 24), 20, 80, 0.42);
      yield 0.12;
    }
    yield* parGo(e, D.cx, D.cy, 95, 0.35, 0.5);
    yield 0.5;
  };
  boss('void_parallax', {
    name: 'Parallax',
    title: 'The Severed Watcher',
    hp: 690,
    speed: 40,
    touch: e => (e.anim === 3 ? 1 : 0),
    r: 15,
    color: '#ff5a6a',
    sh: 36,
    sayY: 58,
    kids: ['void_parallax_b'],
    immune: ['burn', 'poison'],
    start(e) {
      Object.assign(e.data, { cx: e.x, cy: e.y, sep: 0, a: 0, w: 0.25, cool: 5, see: 0, back: 0 });
    },
    hurt: (e, d) => (e.data.stag ? d : d * 0.5),
    tick(e, dt) {
      const D = e.data;
      let B = blue();
      if (!B && !e.dead) {
        B = G.spawnEnemy('void_parallax_b', e.x, e.y, { room: e.room, owner: e.id });
        if (B) B.spawnT = 0;
      }
      if (!B) return;
      const pull = min(1, dt * 14);
      if (D.stag) {
        e.x += (D.cx - e.x) * pull;
        e.y += (D.cy - e.y) * pull;
        B.x = e.x;
        B.y = e.y;
        B.flags |= HID;
        return;
      }
      if (D.sep > 0) {
        B.flags &= ~HID;
      } else {
        B.flags |= HID;
      }
      if (D.free) {
        [e.x, e.y, B.x, B.y] = D.free;
        if (D.up) (D.up === e.id ? e : B).flags |= HID;
      }
      D.a += D.w * dt;
      if (D.back > 0) D.back = max(0, D.back - dt);
      const A = area(e);
      const s = D.sep * (1 - D.back);
      const cx = x => G.clamp(x, A.x0 + 18, A.x1 - 18);
      const cy = y => G.clamp(y, A.y0 + 30, A.y1 - 30);
      if (!D.free) {
        e.x = cx(D.cx - cos(D.a) * s);
        e.y = cy(D.cy - sin(D.a) * s * 0.62);
        B.x = cx(D.cx + cos(D.a) * s);
        B.y = cy(D.cy + sin(D.a) * s * 0.62);
      }
      D.cool -= dt;
      const ok = D.on === 2 && D.cool <= 0 && G.dist(e.x, e.y, B.x, B.y) > 60 && !((e.flags | B.flags) & (INV | HID));
      const seen = ok && live().some(p => lined(p, e, B) > 0.86);
      e.aux = ok ? 1 : 0;
      D.see = seen ? D.see + dt : max(0, D.see - dt * 2);
      e.aux2 = G.r2(min(1, D.see / 0.45));
      if (D.see > 0.45) {
        tie(e);
        D.cx = (e.x + B.x) / 2;
        D.cy = (e.y + B.y) / 2;
        G.castSfx('solve', e.x, e.y);
        stagger.void_parallax(e, 3.2);
      }
    },
    drawHidden: true,
    reset(e) {
      const D = e.data;
      const B = blue();
      tie(e);
      D.up = 0;
      e.aux = e.aux2 = 0;
      D.see = 0;
      if (B) {
        B.flags &= ~HID;
        G.setAnim(B, 0);
      }
    },
    *prowl(e, t) {
      const D = e.data;
      const A = area(e);
      const q = nearest(e);
      yield* parGo(e, ...inA(A, (D.cx + q.x) / 2, (D.cy + q.y) / 2, 70), 86, 0.7, t);
    },
    wake(e) {
      e.data.cool = 6;
      e.data.back = 1;
      G.castSfx('shatter', e.x, e.y);
    },
    draw(c, e, o) {
      const B = blue();
      const st = e.anim === 9;
      if (st || !B || G.dist(e.x, e.y, B.x, B.y) < 3) {
        const y = e.y + sin(e.t * 1.3) * 3;
        G.glow(c, e.x, y - 8, 80, '#ffffff', 0.4);
        if (st && e.at < 0.3) {
          const q = (1 - e.at / 0.3) * 30;
          G.draw(c, 'void_parR', 0, e.x - q, y);
          G.draw(c, 'void_parB', 0, e.x + q, y);
        } else {
          G.draw(c, 'void_parW', 0, e.x, y + (st ? 4 : 0), { flash: o.flash, rot: st ? sin(e.at * 2) * 0.06 : 0 });
        }
        if (G.frame % 4 === 0) {
          G.part({
            x: e.x + rf(-20, 20),
            y: y + rf(-30, 20),
            vy: -16,
            life: 0.8,
            col: G.R.pick(['#ff8a7a', '#8ad0ff', '#fff']),
            size: 2,
          });
        }
        dizzy(c, e, 58);
        return;
      }
      drawHalf(c, e, B, 'void_parR', true, o);
    },
    *intro(e) {
      const D = e.data;
      G.castFx('f4_cam', e.x, e.y, { t: 3.2 });
      yield 1.3;
      G.castSfx('shatter', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 10 });
      G.castFx('f4_burst', e.x, e.y, { n: 50, cols: ['#ff5a6a', '#5aa8ff', '#fff'], sp: 160, size: 2 });
      yield* parGo(e, D.cx, D.cy, 92, 0.5, 1.3);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.5;
    },
    *shift(e, p) {
      const A = area(e);
      e.data.back = 0;
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 9 });
      yield* parGo(e, A.cx, A.cy, 14, 2.4, 0.9);
      G.castFx('f4_ring', A.cx, A.cy, { b: 200, col: p === 1 ? '#ff5a6a' : '#5aa8ff', size: 4, life: 0.7 });
      yield 0.3;
      yield* parGo(e, A.cx, A.cy, p === 1 ? 105 : 125, 0.4, 0.8);
    },
    phases: [
      [pScissor, pCatch, pStomp, pCloth],
      [pScissor, pCloth, pClap, pCatch, pStomp],
      [
        function* (e) {
          yield* pStomp(e);
          yield* pScissor(e, 2);
        },
        pCloth,
        function* (e) {
          yield* pClap(e);
          yield* pCatch(e);
        },
        pScissor,
      ],
    ],
  });
  /** each viewer sees their own sight-line: dotted when far off, solid and bright when the halves nearly meet */
  const sightLines = c => {
    const R = find('void_parallax');
    const B = R && blue();
    if (!B || R.anim === 9 || !(R.aux > 0.5)) return;
    for (const p of G.locals()) {
      if (p.downed || p.dead) continue;
      const k = lined(p, R, B);
      if (k <= 0.02) continue;
      const y0 = p.y - 4;
      const hot = k > 0.86;
      const sz = hot ? 2 : 1;
      c.fillStyle = hot ? '#fff' : '#e0d0ff';
      for (const q of [R, B]) {
        const a = G.ang(p.x, p.y, q.x, q.y);
        const L = G.dist(p.x, p.y, q.x, q.y);
        c.globalAlpha = 0.16 + 0.8 * k * k;
        for (let d = 14; d < L; d += hot ? 3 : 7) {
          c.fillRect(round(p.x + cos(a) * d), round(y0 + sin(a) * d), sz, sz);
        }
      }
      if (R.aux2 > 0.02) {
        c.beginPath();
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.arc(p.x, y0, 13, -PI / 2, -PI / 2 + TAU * R.aux2);
        c.stroke();
        c.lineWidth = 1;
      }
      c.globalAlpha = 1;
    }
  };
  {
    const old = G.themes.void.drawOver;
    G.themes.void.drawOver = (c, ox, oy) => {
      sightLines(c);
      old(c, ox, oy);
    };
  }
}
