// Void Observatory — boss: void_astronomer.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const HID = 32;
  const { sin, cos, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    paint,
    oval,
    ball,
    area,
    live,
    someone,
    during,
    glide,
    say,
    pat,
    phase,
    SET,
    put,
    unput,
    getSet,
    refl,
    dots,
    ringLine,
    upright,
    nearest,
    inA,
    rush,
    stagger,
    dizzy,
    partyHp,
    boss,
    rf,
  } = kit;
  const shared = G.kits.void;
  const { N } = shared;

  // ---------- BOSS: Vesperine, who counted the last star

  paint('void_planet', 19, 19, 4, (px, f) => {
    if (f === 0) {
      ball(px, 9, 9, 7, ['#8a2a2a', '#e0563a', '#ffa05a']);
      px(5, 11, 6, 1, '#8a2a2a');
      px(8, 6, 4, 1, '#ffd08a');
    }
    if (f === 1) {
      ball(px, 9, 9, 6, ['#8a5a2a', '#e0a84a', '#ffe09a']);
      oval(px, 9, 9, 9, 3, '#fff0c0', -0.4, 1, -0.3, PI + 0.3);
      px(5, 8, 7, 1, '#b8803a');
    }
    if (f === 2) {
      ball(px, 9, 9, 7, ['#2a4aa0', '#4a90e0', '#a8e4ff']);
      px(6, 5, 4, 2, '#fff');
      px(10, 11, 3, 2, '#d8f4ff');
    }
    if (f === 3) {
      ball(px, 9, 9, 6, ['#5a2a8a', '#a05ad8', '#e0a8ff']);
      px(7, 7, 2, 2, '#5a2a8a');
      px(11, 10, 2, 2, '#5a2a8a');
    }
  });
  const ORB = [
    [1.7, 0.62, 0],
    [1.2, 0.95, 2.1],
    [0.85, 1.28, 4.2],
    [0.6, 1.6, 1],
  ]; // speed, radius ×, phase
  const planet = (e, i) => {
    const [v, r, p] = ORB[i];
    const a = e.aux * v + p;
    const R = e.aux2 * r;
    return { x: e.x + cos(a) * R, y: e.y + sin(a) * R * 0.72, a: Math.atan2(sin(a) * 0.72, cos(a)) };
  };
  shared.ecl = 0;
  // moves: bowls her planets, swings the orrery wide, draws constellations with her own footsteps, strides through star-doors, cups a black hole, calls totality.
  // COUNTERS: come through totality unhurt, or stand so that a bowled planet rebounds straight back into her.
  const bowlAt = q => {
    const s = max(0, q.t - q.wait) * q.s;
    return [refl(q.x + cos(q.a) * s, q.A[0], q.A[2]), refl(q.y + sin(q.a) * s, q.A[1], q.A[3])];
  };
  SET.bowl = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const [x, y] = bowlAt(q);
      return hypot(p.x - x, p.y - 3 - y) < 14 ? 1 : 0;
    },
    light: q => {
      const [x, y] = bowlAt(q);
      return [x, y, 44];
    },
    draw(c, q) {
      const [x, y] = bowlAt(q);
      if (q.t < q.wait) {
        c.fillStyle = '#ffd8a0';
        c.globalAlpha = 0.75;
        let [a, b] = [q.x, q.y];
        for (let i = 1; i < 34; i++) {
          const s = i * 17 + ((q.t * 60) % 17);
          const X = refl(q.x + cos(q.a) * s, q.A[0], q.A[2]);
          const Y = refl(q.y + sin(q.a) * s, q.A[1], q.A[3]);
          c.globalAlpha = 0.8 * (1 - i / 34);
          G.dot(c, round(X) - 1, round(Y) - 1, 3);
        }
        return;
      }
      G.pen(c).ell(x, y + 9, 13, 5, 'rgba(0,0,0,.45)');
      if (G.frame % 2) {
        G.part({
          x: x + rf(-6, 6),
          y: y + rf(-4, 8),
          life: 0.5,
          col: G.R.pick(['#ffd8a0', '#ff8a5a', '#fff']),
          size: 2,
        });
      }
    },
    over(c, q) {
      const [x, y] = bowlAt(q);
      if (q.t < q.wait) return;
      G.glow(c, x, y, 26, '#ff8a4a', 0.4);
      G.draw(c, 'void_planet', q.i, x, y - 2, { sx: 1.45, rot: q.t * 9 * (cos(q.a) > 0 ? 1 : -1) });
    },
  };
  SET.star = {
    draw(c, q) {
      const k = min(1, q.t * 5);
      if (q.px != null) {
        c.fillStyle = '#9ab8ff';
        c.globalAlpha = 0.7;
        dots(c, q.px, q.py, q.x, q.y, 6, 1, 0);
      }
      c.globalAlpha = 1;
      G.draw(c, 'bk_void_star', 1, q.x, q.y, { sx: 2 * k + 0.01, rot: q.t * 2 });
    },
    over(c, q) {
      G.glow(c, q.x, q.y, 16, '#ffe09a', 0.5);
    },
  };
  const inPoly = (x, y, P) => {
    let r = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i];
      const [u, v] = P[j];
      if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) r = !r;
    }
    return r;
  };
  SET.figure = {
    hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.22 && inPoly(p.x, p.y - 3, q.pts) ? 1 : 0),
    draw(c, q) {
      const f = q.t > q.wait;
      const k = min(1, q.t / q.wait);
      c.fillStyle = f ? '#dff2ff' : '#ff2a5a';
      c.globalAlpha = f ? max(0, 0.85 - (q.t - q.wait) * 2) : 0.1 + 0.22 * k;
      c.beginPath();
      q.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fill();
    },
  };
  SET.hole = {
    init(q) {
      G.sfx('wind', q.x, q.y);
    },
    step(q, dt) {
      if (q.t < q.wait) return;
      for (const p of G.players) {
        if (upright(p) && !(p.dashT > 0) && !p._held) {
          const d = hypot(q.x - p.x, q.y - p.y);
          const k = 34 + 34 * max(0, 1 - d / 230);
          if (d > 6) G.move(p, ((q.x - p.x) / d) * k * dt, ((q.y - p.y) / d) * k * dt, 4, false);
        }
      }
      if (G.frame % 2) {
        G.fx('f4_in', q.x, q.y, { n: 1, r: 150, cols: ['#b088ff', '#8fe6ff', '#ffe09a'] });
      }
    },
    hit: (q, p) => (q.t > q.wait && hypot(p.x - q.x, p.y - 3 - q.y) < 15 ? 2 : 0),
    light: q => [q.x, q.y, 50],
    over(c, q) {
      const k = min(1, q.t / q.wait) * (q.t > q.life - 0.25 ? 1.5 : 1);
      const y = q.y;
      if (q.t < q.wait) ringLine(c, q.x, y, 16 + (1 - q.t / q.wait) * 60, '#ff5a8a', 0.8, 2);
      G.glow(c, q.x, y, 60, '#7a3aff', 0.55 * k);
      for (let i = 0; i < 26; i++) {
        const a = i * 0.24 + q.t * 5;
        const r = (15 + (i % 9) * 3) * k;
        c.fillStyle = i % 3 ? '#b088ff' : '#ffe0a8';
        c.fillRect(round(q.x + cos(a) * r * 1.35) - 1, round(y + sin(a) * r * 0.55) - 1, 3, 2);
      }
      G.pen(c).disc(q.x, y, 13 * k, '#d8b8ff');
      G.pen(c).disc(q.x, y, 11.5 * k, '#030108');
    },
  };
  SET.door = {
    light: q => [q.x, q.y - 10, q.lit != null && q.t > q.lit ? 60 : 24],
    draw(c, q) {
      const k = min(1, q.t * 4, (q.life - q.t) * 5);
      const on = q.lit != null && q.t > q.lit;
      const h = 23 * k;
      c.fillStyle = '#5e3f22';
      G.pen(c).ell(q.x, q.y - 12, 16, h + 3, '#5e3f22');
      G.pen(c).ell(q.x, q.y - 12, 14, h + 1, on ? '#fff2c0' : '#d29a45');
      G.pen(c).ell(q.x, q.y - 12, 12, h - 1, on ? '#c8f0ff' : '#0a0828');
      const R = G.rng(round(q.x));
      for (let i = 0; i < 9; i++) {
        const x = R.range(-8, 8);
        const y = R.range(-15, 15);
        if (h > 18) {
          c.fillStyle = on ? '#fff' : '#8fb8ff';
          c.fillRect(round(q.x + x), round(q.y - 12 + y), 1, 1);
        }
      }
    },
    over(c, q) {
      if (q.lit != null && q.t > q.lit) G.glow(c, q.x, q.y - 12, 44, '#bfe8ff', 0.6 + 0.2 * sin(q.t * 30));
    },
  };
  const moonAt = q => {
    let d = max(0, q.t - q.wait) * q.s;
    const P = q.pts;
    for (let i = 0; i + 1 < P.length; i++) {
      const L = hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
      if (d < L) return [G.lerp(P[i][0], P[i + 1][0], d / L), G.lerp(P[i][1], P[i + 1][1], d / L), i];
      d -= L;
    }
    return [...P[P.length - 1], P.length - 1];
  };
  SET.eclipse = {
    hit: (q, p) => {
      if (q.t < q.wait || q.t > q.life - 0.3) return 0;
      const [x, y] = moonAt(q);
      return hypot(p.x - x, p.y - 3 - y) > q.r ? 1 : 0;
    },
    light: q => {
      const [x, y] = moonAt(q);
      return [x, y, q.r + 14];
    },
    draw(c, q) {
      const [x, y, i] = moonAt(q);
      const hot = q.t > q.wait;
      const k = min(1, q.t / q.wait);
      c.beginPath();
      c.arc(x, y, 760, 0, TAU);
      c.moveTo(x + q.r, y);
      c.arc(x, y, q.r, 0, TAU, true);
      c.fillStyle = hot ? '#ff8a3a' : '#ff2a4a';
      c.globalAlpha = hot ? 0.3 + 0.05 * sin(q.t * 14) : 0.06 + 0.16 * k;
      c.fill();
    },
    over(c, q) {
      const [x, y, i] = moonAt(q);
      const hot = q.t > q.wait;
      ringLine(c, x, y, q.r, hot ? '#fff0b0' : '#7dffe0', 1, hot ? 3 : 2);
      c.fillStyle = '#7dffe0';
      let [a, b] = [x, y];
      for (let j = i + 1; j < min(q.pts.length, i + 3); j++) {
        c.globalAlpha = j === i + 1 ? 0.75 : 0.3;
        dots(c, a, b, q.pts[j][0], q.pts[j][1], 9, 2, ((-q.t * 20) % 9) + 9);
        [a, b] = q.pts[j];
      }
    },
  };
  const stroll = function* (e, t, sp = 70) {
    yield* during(e, t, (e, d) => G.ai.strafe(e, d, 90, 150, sp));
  };
  const vBowl = function* (e) {
    const n = 2 + e.data.ph;
    const A = area(e);
    const box = [A.x0 + 12, A.y0 + 12, A.x1 - 12, A.y1 - 12].map(round);
    let ids = [];
    for (let i = 0; i < n; i++) {
      G.setAnim(e, 8);
      const t = someone(e);
      const a = G.ang(e.x, e.y, t.x, t.y - 3);
      const w = i ? 0.55 : 0.8;
      e.face = cos(a) > 0 ? 1 : -1;
      ids.push(
        put('bowl', {
          x: e.x,
          y: e.y,
          a,
          s: 205 + 18 * e.data.ph,
          wait: w,
          life: w + 3.1,
          i: i % 4,
          A: box,
          src: 'a bowled planet',
        }),
      );
      G.castSfx('gear', e.x, e.y);
      yield w;
      G.castSfx('stomp', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 4 });
      G.setAnim(e, 1);
      yield 0.22;
    }
    for (let u = 0; u < 1.9; ) {
      const d = (yield 0) || DT;
      u += d;
      for (const id of ids) {
        const q = getSet(id);
        if (!q || (q.t - q.wait) * q.s < 60) continue;
        const [x, y] = bowlAt(q);
        if (hypot(x - e.x, y - e.y) < 24) {
          G.castFx('blast', x, y, { r: 40, color: '#ffb04a' });
          unput(id);
          stagger.void_astronomer(e, 3);
          yield 0;
          return;
        }
      }
      if (u > 0.9) G.ai.strafe(e, d, 90, 150, 60);
    }
  };
  const vOrbit = function* (e) {
    G.setAnim(e, 2);
    G.castSfx('gear', e.x, e.y);
    e.data.rad = 96 + 8 * e.data.ph;
    yield* during(e, 1, (e, d) => G.ai.strafe(e, d, 70, 120, 40));
    G.setAnim(e, 7);
    e.data.spin = (1.05 + 0.15 * e.data.ph) * (e.data.ph === 2 ? 1.1 : 1);
    yield* during(e, 4.6, (e, d) => {
      if (G.ai.dist(e) > 40) G.ai.chase(e, d, 44);
    });
    G.setAnim(e, 1);
    e.data.rad = 52;
    e.data.spin = 0.55;
    yield 0.7;
  };
  /** she paces out the figure herself: every footfall leaves a star, then the threads snap taut */
  const vDraw = function* (e) {
    const D = e.data;
    const A = area(e);
    const t = someone(e);
    const n = 5 + D.ph;
    const closed = D.ph > 0;
    const r = 88 + 8 * D.ph;
    const a0 = G.ang(t.x, t.y, e.x, e.y);
    const w = G.R.chance(0.5) ? 1 : -1;
    const pts = [];
    const ids = [];
    G.setAnim(e, 2);
    for (let i = 0; i < n; i++) {
      const k = closed ? i : (i * 2) % n;
      const a = a0 + ((w * k) / n) * TAU;
      const [x, y] = inA(A, t.x + cos(a) * r * 1.25, t.y + sin(a) * r * 0.85, 18).map(round);
      yield* glide(e, x, y - 12, 0.26);
      G.castSfx('note' + (1 + i), x, y);
      const p = pts[pts.length - 1];
      ids.push(put('star', { x, y, px: p && p[0], py: p && p[1], life: 5 }));
      pts.push([x, y]);
      yield 0.06;
    }
    pts.push(pts[0]);
    G.castSfx('laserCharge', e.x, e.y);
    pat('path', {
      pts,
      w: 10,
      delay: 0.75,
      dt: 0.1,
      active: 0.28,
      cols: ['#ffe09a', '#8fe6ff'],
      src: 'a new constellation',
    });
    if (closed) {
      put('figure', {
        pts: pts.slice(0, n),
        wait: 0.75 + n * 0.1 + 0.5,
        life: 2.6 + n * 0.1,
        src: 'the inside of a constellation',
      });
    }
    yield* glide(e, ...inA(A, e.x + (e.x - t.x) * 0.4, e.y + (e.y - t.y) * 0.4, 40), 0.7);
    G.castSfx('laser', e.x, e.y);
    yield* stroll(e, 0.6 + n * 0.1 + (closed ? 0.7 : 0));
    ids.forEach(unput);
    G.setAnim(e, 0);
  };
  const vDoors = function* (e) {
    const D = e.data;
    const A = area(e);
    const hops = 2 + D.ph;
    G.setAnim(e, 1);
    put('door', { x: e.x, y: e.y, life: 0.9, lit: 0 });
    G.castSfx('portal', e.x, e.y);
    yield 0.55;
    for (let h = 0; h < hops; h++) {
      e.flags |= HID;
      G.castSfx('teleport', e.x, e.y);
      const t = someone(e);
      const n = 3 + (D.ph > 0);
      const a0 = G.R.range(0, TAU);
      const pick = G.R.i(0, n - 1);
      const lit = h ? 0.45 : 0.6;
      let at = null;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU;
        const [x, y] = inA(A, t.x + cos(a) * 84, t.y + sin(a) * 66, 26).map(round);
        if (i === pick) at = [x, y];
        put('door', i === pick ? { x, y, life: lit + 1.05, lit } : { x, y, life: lit + 0.5 });
      }
      yield lit;
      [e.x, e.y] = at;
      const q = nearest(e);
      const a = G.ang(at[0], at[1], q.x, q.y);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: at[0],
        y: at[1],
        ang: a,
        len: 88,
        arc: 1.7,
        delay: 0.5,
        active: 0.14,
        style: 'slash',
        src: 'a colossal stride',
        sfx: 'heavySlash',
      });
      yield 0.36;
      e.flags &= ~HID;
      G.setAnim(e, 1);
      yield* rush(e, a, 52, 260);
      yield 0.25;
    }
    G.setAnim(e, 0);
    yield 0.9;
  };
  const vHole = function* (e) {
    const D = e.data;
    const A = area(e);
    const t = someone(e);
    G.setAnim(e, 5);
    yield* stroll(e, 0.7, 50);
    const [x, y] = inA(A, (e.x + t.x) / 2, (e.y + t.y) / 2, 60);
    G.castSfx('laserCharge', x, y);
    put('hole', { x, y, wait: 0.8, life: 4.2, src: 'a black hole' });
    yield* during(e, 4.1, (e, d) => {
      G.ai.strafe(e, d, 110, 170, 60);
    });
    const g = G.ang(x, y, nearest({ x, y }).x, nearest({ x, y }).y) + G.R.pick([-0.7, 0.7]);
    G.castSfx('explode', x, y);
    G.castFx('f4_shake', x, y, { n: 9 });
    G.castFx('f4_ring', x, y, { b: 130, col: '#d8b8ff', size: 4 });
    for (let i = 0; i < 2 + (D.ph > 1); i++) {
      G.pat('ring', {
        n: 20,
        k: ['void_star', 'void_moon', 'void_comet'][i],
        x,
        y,
        a: g + PI / 20,
        s: 74 + i * 30,
        gap: [G.r2(g), 0.42],
        src: 'a collapsing star',
      });
    }
    G.setAnim(e, 0);
    yield* stroll(e, 1);
  };
  const vEclipse = function* (e) {
    const D = e.data;
    const A = area(e);
    const L = live();
    const hp0 = partyHp();
    G.setAnim(e, 3);
    say(e, 'Stand in the shadow.', 1.8);
    let x = L.reduce((s, p) => s + p.x, 0) / (L.length || 1) || A.cx;
    let y = L.reduce((s, p) => s + p.y, 0) / (L.length || 1) || A.cy;
    let a = G.R.range(0, TAU);
    const m = 62;
    const pts = [];
    const r = 40 - D.ph * 2 + L.length * 3;
    const s = 54 + D.ph * 7;
    [x, y] = inA(A, x + cos(a) * 40, y + sin(a) * 40, m);
    pts.push([round(x), round(y)]);
    for (let i = 0; i < 5; i++) {
      let q;
      for (let k = 0; k < 14; k++) {
        a += G.R.range(0.7, 1.9) * G.R.pick([1, -1]);
        q = inA(A, x + cos(a) * 92, y + sin(a) * 92, m);
        if (hypot(q[0] - x, q[1] - y) > 66) break;
      }
      [x, y] = q;
      pts.push([round(x), round(y)]);
    }
    const wait = 2;
    const life = wait + 6 + 0.3;
    put('eclipse', { pts, r, s, wait, life, src: 'the corona' });
    yield* glide(e, A.cx, A.y0 + 40, 0.9);
    yield* during(e, life - 0.9, (e, d, u) => {
      e.x = A.cx + sin(u * 0.7) * A.w * 0.28;
    });
    if (L.length && partyHp() >= hp0 - 0.01) {
      stagger.void_astronomer(e, 3);
      yield 0;
    }
    G.setAnim(e, 0);
  };
  boss('void_astronomer', {
    name: 'Vesperine',
    title: 'The Starless King',
    hp: 1180,
    speed: 40,
    r: 17,
    color: '#8fe6ff',
    sh: 19,
    sayY: 44,
    start(e) {
      e.aux2 = 0;
    },
    tick(e, dt) {
      const D = e.data;
      D.spin = D.spin == null ? 0.55 : D.spin;
      e.aux = e.aux + D.spin * dt;
      D.rad = D.rad == null ? 0 : D.rad;
      e.aux2 += (D.rad - e.aux2) * min(1, dt * 1.6);
    },
    reset(e) {
      e.data.rad = 52;
      e.data.spin = 0.55;
    },
    *prowl(e, t) {
      yield* stroll(e, t, 76);
    },
    draw(c, e, o) {
      const n = 2 + phase(e);
      const y = round(e.y + sin(e.t * 1.8) * 3);
      const ph = phase(e);
      const cast = e.anim;
      const R = e.aux2;
      if (R > 4) {
        for (let i = 0; i <= min(3, n); i++) {
          const [, r] = ORB[i];
          const m = round(R * r * 0.9);
          c.fillStyle = N.B1;
          c.globalAlpha = 0.6;
          for (let k = 0; k < m; k++) {
            const a = (k / m) * TAU;
            c.fillRect(round(e.x + cos(a) * R * r), round(e.y + sin(a) * R * r * 0.72), 1, 1);
          }
          c.globalAlpha = 1;
        }
      }
      const pl = [];
      if (R > 4) {
        for (let i = 0; i <= min(3, n); i++) pl.push([planet(e, i), i]);
      }
      const hot = cast === 7;
      const out = i => kit.sets.some(q => q.k === 'bowl' && q.i === i);
      const PL = (i, p) => {
        if (out(i) || (cast === 8 && i === 0)) return;
        if (hot) {
          G.glow(c, p.x, p.y, 24, '#ff4a3a', 0.5);
          ringLine(c, p.x, p.y, 15 + sin(e.t * 12) * 1.5, '#ff7a5a', 0.9, 2);
        }
        G.draw(c, 'void_planet', i, p.x, p.y, hot ? { sx: 1.35 } : null);
      };
      for (const [p, i] of pl) {
        if (p.y < e.y) PL(i, p);
      }
      G.glow(c, e.x, y - 12, 58, ph === 2 ? '#ff9a3a' : '#5a6aff', 0.3);
      G.draw(
        c,
        'void_vesper',
        ph * 4 + (floor(e.t * 5) % 4),
        e.x + (cast === 4 ? sin(e.at * 50) : cast === 8 ? -e.face * min(6, e.at * 12) : 0),
        y,
        {
          ...o,
          alpha: cast === 6 ? 0.55 : null,
          rot: cast === 8 ? -e.face * 0.14 : cast === 9 ? 0.16 + sin(e.at * 2) * 0.04 : 0,
        },
      );
      dizzy(c, e, 56);
      const up = cast && cast < 9 ? 1 : 0;
      const w = sin(e.t * 2.5) * 2;
      const X = up ? 26 : 19;
      const Y = up ? -22 + w : 0 + w;
      G.draw(c, 'void_glove', up, e.x - X, y + Y, { flip: true, flash: o.flash });
      G.draw(c, 'void_glove', up, e.x + X, y + Y - (cast === 2 ? 8 : 0), { flash: o.flash });
      if (up && G.frame % 3 === 0) {
        for (const s of [-1, 1]) {
          G.part({
            x: e.x + s * X,
            y: y + Y - 4,
            vx: rf(-12, 12),
            vy: -20,
            life: 0.5,
            col: ph === 2 ? '#ffcf6a' : '#8fe6ff',
          });
        }
      }
      for (const [p, i] of pl) {
        if (p.y >= e.y) PL(i, p);
      }
      if (cast === 8) {
        const k = min(1, e.at * 2);
        G.draw(c, 'void_planet', 0, e.x - e.face * (18 + k * 16), y - 14 - k * 12, { sx: 1 + k * 0.45, rot: -k * 3 });
      }
      if (cast === 5 && G.frame % 2) {
        G.fx('f4_in', e.x, y, { n: 2, r: 120, cols: ['#b088ff', '#8fe6ff'] });
      }
    },
    *intro(e) {
      G.castFx('f4_cam', e.x, e.y, { t: 3.4 });
      yield 1.7;
      G.castFx('f4_in', e.x, e.y, { n: 40, r: 110, cols: ['#ffe09a', '#8fe6ff'] });
      G.castSfx('chime', e.x, e.y);
      e.data.rad = 52;
      yield 0.5;
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_ring', e.x, e.y, { b: 150, col: '#ffe09a', size: 3 });
      G.setAnim(e, 1);
      yield 1.2;
      G.setAnim(e, 0);
    },
    *shift(e, p) {
      G.setAnim(e, 4);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 9 });
      0;
      yield 1;
      const A = area(e);
      yield* glide(e, A.cx, A.cy, 0.8);
      G.castFx('f4_ring', e.x, e.y, { b: 220, col: p === 1 ? '#b088ff' : '#ffcf6a', size: 4, life: 0.8 });
      yield 0.4;
      G.setAnim(e, 0);
    },
    phases: [
      [vBowl, vDraw, vOrbit, vDoors],
      [vBowl, vHole, vDraw, vEclipse, vDoors],
      [
        function* (e) {
          yield* vDoors(e);
          yield* vBowl(e);
        },
        vHole,
        function* (e) {
          yield* vDraw(e);
          yield* vOrbit(e);
        },
        vEclipse,
        vDoors,
      ],
    ],
  });

  // used by the other files of this group
  Object.assign(shared, { planet });
}
