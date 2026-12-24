// Prism Dream — boss: crystal_adagio.
'use strict';
{
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    paint,
    oval,
    kind,
    area,
    someone,
    during,
    glide,
    phase,
    SET,
    put,
    unput,
    anySet,
    upright,
    grab,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    boss,
    rf,
  } = kit;
  const shared = G.kits.crystal;
  const { RAIN } = shared;

  // ---------- SECOND BOSS: Little Adagio, Wound Too Often
  // e.aux = how tightly she is wound (0..1), e.aux2 = key angle. COUNTER: every hit winds her; stop hitting for a few seconds and she runs down and folds.
  kind(
    'crystal_snow',
    9,
    9,
    2,
    (px, f) => {
      px(4, 0, 1, 9, '#2a6ad8');
      px(0, 4, 9, 1, '#2a6ad8');
      px(1, 1, 7, 7, '#4a90f0');
      px(4, 1, 1, 7, '#fff');
      px(1, 4, 7, 1, '#fff');
      px(3, 3, 3, 3, '#fff');
      for (const [a, b] of f
        ? [
            [2, 2],
            [6, 6],
          ]
        : [
            [6, 2],
            [2, 6],
          ])
        px(a, b, 1, 1, '#fff');
    },
    { r: 2.8, spin: 2 },
  );
  kind(
    'crystal_note',
    10,
    11,
    2,
    (px, f) => {
      px(3, 0, 6, 2, '#d01880');
      px(3, 0, 2, 9, '#d01880');
      px(7, 1, 2, 2 + f, '#d01880');
      px.ell(3, 8, 3, 2.6, '#ff5ab0');
      px(1, 7, 2, 1, '#fff');
      px(3, 1, 1, 6, '#ffc0e4');
    },
    { r: 3 },
  );

  paint(
    'crystal_shine',
    60,
    58,
    3,
    (px, f) => {
      oval(px, 30, 29, 23, 23, '#ffffff', 0, 2, PI * 1.05, PI * 1.42);
      px(16, 13, 3, 3, '#fff');
      oval(px, 30, 29, 24, 24, '#a8f0ff', 0, 1, 0.2, 0.9);
      px(10, 34, 1, 5, '#ffd0f0');
      const L = f
        ? [
            [41, 5, 36, 16],
            [36, 16, 44, 23],
            [36, 16, 29, 14],
            [44, 23, 41, 30],
          ]
        : [];
      if (f > 1) {
        L.push([10, 22, 19, 27], [19, 27, 15, 38], [19, 27, 26, 25], [48, 40, 40, 44], [29, 14, 24, 19]);
      }
      for (const l of L) px.line(...l, '#fff');
    },
    { outline: false },
  );

  const tempo = e => 1.2 - 0.55 * e.aux;
  const dens = (e, lo, hi) => round(lo + (hi - lo) * e.aux);
  const busy = e => e.dead || e.data.stag || e.flags & INV;
  /** she never walks: the whole box waltzes along a curve */
  const waltz = function* (e, x, y, t) {
    const x0 = e.x;
    const y0 = e.y;
    const b = (G.R.chance(0.5) ? 1 : -1) * min(50, hypot(x - x0, y - y0) * 0.4);
    const a = G.ang(x0, y0, x, y) + PI / 2;
    yield* during(e, t, (e, d, u) => {
      const k = min(1, u / t);
      const q = k * k * (3 - 2 * k);
      e.x = x0 + (x - x0) * q + cos(a) * sin(k * PI) * b;
      e.y = y0 + (y - y0) * q + sin(a) * sin(k * PI) * b;
      if (e.room && e.room.w) G.clampRoom(e);
    });
  };

  // moves: pirouettes in on a spiral, leaps on the beat, rolls the pinned cylinder over the floor, is shaken so that everyone slides, throws her own key and waits for it, asks someone to dance.
  // COUNTER: leave her unwound. While the key is in the air nothing winds her at all.
  paint(
    'crystal_bigkey',
    31,
    21,
    1,
    px => {
      px(12, 8, 18, 5, '#b07a2a');
      px(12, 8, 18, 2, '#fff0a0');
      px(24, 13, 3, 5, '#c8902e');
      px(28, 13, 2, 4, '#c8902e');
      px.disc(6.5, 5.5, 5, '#e8b84a');
      px.disc(6.5, 15, 5, '#c8902e');
      px.disc(6.5, 5.5, 2.4, '#4a2a88');
      px.disc(6.5, 15, 2.4, '#4a2a88');
      px(10, 7, 4, 7, '#fff0a0');
      px(3, 2, 3, 1, '#fff');
    },
    { outline: '#3a1a50' },
  );
  /** the pinned cylinder: eight tracks; the smooth ones pass over you, the pinned ones do not */
  SET.roller = {
    x: q =>
      q.d > 0 ? G.lerp(q.x0, q.x1, max(0, q.t - q.wait) / q.dur) : G.lerp(q.x1, q.x0, max(0, q.t - q.wait) / q.dur),
    track: (q, y) => floor(((y - q.y0) / (q.y1 - q.y0)) * q.pins.length),
    hit(q, p) {
      return q.t > q.wait && abs(p.x - SET.roller.x(q)) < 12 && q.pins[SET.roller.track(q, p.y - 1)] ? 1 : 0;
    },
    draw(c, q) {
      const x = SET.roller.x(q);
      const n = q.pins.length;
      const h = (q.y1 - q.y0) / n;
      for (let i = 0; i < n; i++) {
        const y = q.y0 + i * h;
        if (!q.pins[i]) {
          c.fillStyle = '#7dffe0';
          c.globalAlpha = 0.13;
          c.fillRect(q.x0, y, q.x1 - q.x0, h);
          c.globalAlpha = 0.55;
          for (let k = 0; k < 7; k++) {
            const u = (k / 7 + q.t * 0.25) % 1;
            c.fillRect(round(G.lerp(q.x0, q.x1, u)), round(y + h / 2), 5, 1);
          }
        }
      }
      if (q.t < q.wait) {
        c.globalAlpha = 0.4 + 0.3 * sin(q.t * 16);
        c.fillStyle = '#ff4a8a';
        c.fillRect(round(x) - 1, q.y0, 3, q.y1 - q.y0);
      }
    },
    over(c, q) {
      const x = round(SET.roller.x(q));
      const n = q.pins.length;
      const h = (q.y1 - q.y0) / n;
      const roll = (q.t > q.wait ? (q.t - q.wait) * 9 : 0) * q.d;
      c.globalAlpha = min(1, q.t * 3, (q.life - q.t) * 4);
      c.fillStyle = 'rgba(30,10,60,.35)';
      c.fillRect(x - 11, q.y0 + 5, 26, q.y1 - q.y0);
      for (const [a, w, col] of [
        [-12, 24, '#3a1a50'],
        [-11, 22, '#c8902e'],
        [-11, 14, '#e8b84a'],
        [-9, 4, '#fff0a0'],
      ]) {
        c.fillStyle = col;
        c.fillRect(x + a, round(q.y0), w, round(q.y1 - q.y0));
      }
      for (let i = 0; i < n; i++) {
        const y = round(q.y0 + i * h);
        c.fillStyle = '#8a5a1e';
        c.fillRect(x - 11, y, 22, 1);
        if (q.pins[i]) {
          for (let r = 0; r < 3; r++) {
            for (let k = 0; k < 6; k++) {
              const a = roll + (k * TAU) / 6 + r;
              const u = cos(a);
              if (sin(a) < -0.15) continue;
              const Y = y + 4 + round((r * (h - 6)) / 3);
              const X = round(x + u * 12);
              c.fillStyle = '#3a0a30';
              G.dot(c, X - 2, Y - 2, 5);
              c.fillStyle = '#ff3a8a';
              G.dot(c, X - 1, Y - 1, 3);
              c.fillStyle = '#fff';
              c.fillRect(X - 1, Y - 1, 1, 1);
            }
          }
        } else {
          c.fillStyle = '#7dffe0';
          c.fillRect(x - 11, y + round(h / 2), 22, 2);
          c.globalAlpha *= 0.5;
          c.fillStyle = '#fff';
          c.fillRect(x - 11, y + 2, 22, round(h) - 3);
          c.globalAlpha = min(1, q.t * 3, (q.life - q.t) * 4);
        }
      }
    },
  };
  /** the globe is tipped: the floor slides under everybody, in a new direction on every beat. The next one is shown first */
  SET.tilt = {
    at(q) {
      const u = max(0, q.t - q.wait);
      const k = min(q.dirs.length - 1, floor(u / q.beat));
      return {
        a: q.dirs[k],
        nx: q.dirs[min(q.dirs.length - 1, k + 1)],
        f: u / q.beat - k,
        last: k === q.dirs.length - 1,
      };
    },
    step(q, dt) {
      if (q.t < q.wait) return;
      const s = SET.tilt.at(q);
      const k = q.s * min(1, s.f * 5);
      for (const p of G.players) {
        if (upright(p) && !(p.dashT > 0) && !p._held) {
          G.move(p, cos(s.a) * k * dt, sin(s.a) * k * dt, 4, false);
        }
      }
      if (Math.random() < 0.8) {
        const V = G.view;
        G.part({
          x: G.cam.x + rf(-0.5, 0.5) * V.w,
          y: G.cam.y + rf(-0.5, 0.5) * V.h,
          vx: cos(s.a) * 190,
          vy: sin(s.a) * 190,
          life: 0.5,
          col: '#fff',
          size: 2,
        });
      }
    },
    over(c, q) {
      const s = SET.tilt.at(q);
      const hot = q.t > q.wait;
      const show = (a, r, col, al) => {
        c.globalAlpha = al;
        c.fillStyle = col;
        for (let i = 0; i < 3; i++) {
          for (let j = -4; j <= 4; j++) {
            const d = r + i * 11 - abs(j) * 2.2;
            const X = G.cam.x + cos(a) * d - sin(a) * j * 3.4;
            const Y = G.cam.y + sin(a) * d + cos(a) * j * 3.4;
            G.dot(c, round(X) - 1, round(Y) - 1, 3);
          }
        }
      };
      show(hot ? s.a : q.dirs[0], 66 + ((q.t * 40) % 11), hot ? '#eaf6ff' : '#ff7ab8', hot ? 0.5 : 0.8);
      if (hot && s.f > 0.55 && !s.last) show(s.nx, 66, '#ff5aa8', G.frame % 8 < 5 ? 0.95 : 0.3);
    },
  };
  /** her key, flung out and curving home */
  SET.key = {
    at(q) {
      const u = G.clamp((q.t - q.wait) / q.dur, 0, 1);
      const r = sin(u * PI) * q.d;
      const l = sin(u * TAU) * q.side;
      return [q.x + cos(q.a) * r - sin(q.a) * l, q.y + sin(q.a) * r + cos(q.a) * l];
    },
    hit(q, p) {
      if (q.t < q.wait) return 0;
      const [x, y] = SET.key.at(q);
      return hypot(p.x - x, p.y - 3 - y) < 15 ? 1 : 0;
    },
    light: q => [...SET.key.at(q), 40],
    draw(c, q) {
      c.fillStyle = '#ff4a8a';
      for (let i = 1; i < 36; i++) {
        const u = i / 36;
        const r = sin(u * PI) * q.d;
        const l = sin(u * TAU) * q.side;
        c.globalAlpha = q.t < q.wait ? 0.85 : u > (q.t - q.wait) / q.dur ? 0.4 : 0;
        G.dot(c, round(q.x + cos(q.a) * r - sin(q.a) * l) - 1, round(q.y + sin(q.a) * r + cos(q.a) * l) - 1, 2);
      }
    },
    over(c, q) {
      const [x, y] = SET.key.at(q);
      if (q.t < q.wait) return;
      G.glow(c, x, y, 26, '#ffd84a', 0.4);
      G.draw(c, 'crystal_bigkey', 0, x, y, { rot: q.t * 17 });
    },
  };
  /** may I have this dance: the held player steps the way the arrow points, on the beat. Judged on their own machine */
  SET.dance = {
    step(q, dt) {
      const p = G.player(q.pid);
      if (!p || !p.local || !p._held) return;
      const k = floor(q.t / q.beat);
      if (k >= q.seq.length) {
        if (!q.sent) {
          q.sent = 1;
          G.toHost('f4dance', q.eid, q.good || 0);
        }
        return;
      }
      const I = p.input;
      const a = (q.seq[k] * PI) / 2;
      if (q.k0 !== k) {
        q.k0 = k;
        q.ok = false;
      }
      if (
        !q.ok &&
        hypot(I.mx, I.my) > 0.4 &&
        abs(G.angDiff(Math.atan2(I.my, I.mx), a)) < 0.8 &&
        q.t % q.beat > q.beat * 0.15
      ) {
        q.ok = true;
        q.good = (q.good || 0) + 1;
        G.sfx('note' + (3 + k * 2), p.x, p.y);
        G.fx('f4_ring', p.x, p.y, { b: 34, col: '#7dffe0', life: 0.3 });
      }
    },
    over(c, q) {
      const p = G.player(q.pid);
      if (!p) return;
      const k = floor(q.t / q.beat);
      const x = round(p.x);
      const y = round(p.y - 54);
      if (k >= q.seq.length) return;
      const ar = (a, X, Y, s, col) => {
        c.save();
        c.translate(X, Y);
        c.rotate(a);
        c.fillStyle = '#1a0a2e';
        c.fillRect(-7 * s, -4 * s, 10 * s, 8 * s);
        c.fillRect(0, -8 * s, 4 * s, 16 * s);
        c.fillRect(4 * s, -5 * s, 4 * s, 10 * s);
        c.fillRect(7 * s, -2 * s, 3 * s, 4 * s);
        c.fillStyle = col;
        c.fillRect(-6 * s, -2 * s, 8 * s, 4 * s);
        c.fillRect(1 * s, -6 * s, 2 * s, 12 * s);
        c.fillRect(3 * s, -4 * s, 2 * s, 8 * s);
        c.fillRect(5 * s, -2 * s, 3 * s, 4 * s);
        c.restore();
      };
      ar((q.seq[k] * PI) / 2, x, y, 2, q.ok ? '#7dffe0' : '#ffe97a');
      if (k + 1 < q.seq.length) {
        c.globalAlpha = 0.7;
        ar((q.seq[k + 1] * PI) / 2, x + 34, y, 1, '#fff');
        c.globalAlpha = 1;
      }
      c.strokeStyle = q.ok ? '#7dffe0' : '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, 21, -PI / 2, -PI / 2 + TAU * (1 - (q.t % q.beat) / q.beat));
      c.stroke();
      for (let i = 0; i < q.seq.length; i++) {
        c.fillStyle = i < (q.good || 0) ? '#7dffe0' : '#5a4a88';
        c.fillRect(x - 12 + i * 9, y + 25, 6, 4);
      }
    },
  };
  G.rpc.f4dance = (eid, n) => {
    const e = G.enemy(eid);
    if (e) e.data.score = n;
  };
  const sway = function* (e, t, sp = 78) {
    const D = e.data;
    yield* during(e, t, (e, d) => {
      D.hd = (D.hd || 0) + 2.7 * d * (D.sg || 1);
      const q = nearest(e);
      const a = G.ang(e.x, e.y, q.x, q.y);
      const far = G.dist(e.x, e.y, q.x, q.y);
      const vx = cos(D.hd) * sp + cos(a) * (far > 130 ? 45 : far < 70 ? -55 : 0);
      const vy = sin(D.hd) * sp * 0.8 + sin(a) * (far > 130 ? 45 : far < 70 ? -55 : 0);
      G.ai.go(e, Math.atan2(vy, vx), hypot(vx, vy), d);
    });
    if (G.R.chance(0.4)) D.sg = -(D.sg || 1);
  };
  const aSpin = function* (e) {
    const D = e.data;
    const A = area(e);
    const t = someone(e);
    const w = G.R.pick([1, -1]) * (2.5 + 0.5 * e.aux);
    const a0 = G.ang(t.x, t.y, e.x, e.y);
    const T3 = 3.4;
    const r0 = 132;
    yield* glide(e, ...inA(A, t.x + cos(a0) * r0, t.y + sin(a0) * r0 * 0.75, 40), 0.45);
    G.setAnim(e, 1);
    let c = 0;
    let cx = t.x;
    let cy = t.y;
    yield* during(e, T3, (e, d, u) => {
      cx += (t.x - cx) * min(1, d * 0.9);
      cy += (t.y - cy) * min(1, d * 0.9);
      const r = G.lerp(r0, 40, min(1, u / T3));
      const a = a0 + w * u;
      const [x, y] = inA(A, cx + cos(a) * r, cy + sin(a) * r * 0.75, 26);
      const k = min(1, d * 9);
      e.x += (x - e.x) * k;
      e.y += (y - e.y) * k;
      if ((c -= d) < 0) {
        c = 0.27 * tempo(e);
        const b = a + (Math.sign(w) * PI) / 2;
        for (const o of D.ph ? [0, PI] : [0]) {
          G.pat('fan', {
            n: e.aux > 0.6 ? 3 : 2,
            arc: 0.5,
            k: 'crystal_petal',
            x: e.x,
            y: e.y - 6,
            a: b + o,
            s: 78,
            src: 'a flung petal',
            sfx: 'eshoot',
          });
        }
      }
    });
    G.setAnim(e, 3);
    G.castSfx('chime', e.x, e.y);
    yield 0.25;
    G.setAnim(e, 0);
    yield 0.75;
  };
  const aLeap = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const [x, y] = inA(A, t.x + (t.vx || 0) * 0.25, t.y + (t.vy || 0) * 0.25, 36);
      const x0 = e.x;
      const y0 = e.y;
      const T1 = 0.72 * (0.75 + 0.25 * tempo(e));
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y: y + 10,
        r: 40,
        delay: T1 + 0.2,
        style: 'blast',
        color: '#ff9ad8',
        src: 'a killing leap',
        sfx: 'stomp',
      });
      G.castSfx('note' + (1 + i * 2), e.x, e.y);
      yield 0.2;
      G.setAnim(e, 2);
      e.flags |= HID;
      yield* during(e, T1, (e, d, u) => {
        const k = min(1, u / T1);
        e.x = x0 + (x - x0) * k;
        e.y = y0 + (y - y0) * k;
      });
      e.flags &= ~HID;
      G.setAnim(e, 0);
      stomp(e, 5);
      G.pat('ring', {
        n: dens(e, 8, 13),
        k: 'crystal_note',
        x,
        y,
        a: G.ai.aim(e) + PI / 10,
        s: 80,
        src: 'a killing leap',
      });
      yield 0.3 * tempo(e);
    }
    yield 0.8;
  };
  const aRoll = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 2 + D.ph;
    const N2 = 8;
    let d0 = G.R.pick([1, -1]);
    let hole = G.R.i(0, 6);
    for (let i = 0; i < n; i++) {
      const pins = Array(N2).fill(1);
      const t = someone(e);
      if (!i) hole = G.clamp(floor(((t.y - A.y0) / A.h) * N2) + G.R.pick([-2, 2]), 0, 6);
      pins[hole] = pins[hole + 1] = 0;
      if (D.ph === 0) pins[(hole + 4) % N2] = pins[(hole + 5) % N2] = 0;
      const dur = A.w / (98 + 20 * e.aux);
      put('roller', {
        x0: A.x0 + 8,
        x1: A.x1 - 8,
        y0: A.y0,
        y1: A.y1,
        d: d0,
        pins,
        wait: 0.95,
        dur,
        life: 0.95 + dur,
        src: 'a music-box cylinder',
      });
      G.castSfx('gear', e.x, e.y);
      yield* sway(e, 1.9 * tempo(e) + 0.35, 70);
      hole = G.clamp(hole + G.R.pick([-2, 2, 3, -3]), 0, 6);
      if (D.ph > 1) d0 = -d0;
    }
    yield* sway(e, 1.6, 60);
  };
  const aTilt = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 4 + (D.ph > 1 ? 1 : 0);
    const beat = 1.45;
    const dirs = [];
    for (let i = 0; i < n; i++) {
      let a;
      do {
        a = (G.R.i(0, 3) * PI) / 2;
      } while (i && abs(a - dirs[i - 1]) < 0.1);
      dirs.push(round(a * 1000) / 1000);
    }
    G.setAnim(e, 3);
    G.castSfx('gear', e.x, e.y);
    G.castFx('f4_shake', e.x, e.y, { n: 8 });
    put('tilt', { dirs, beat, s: 54 + 6 * D.ph, wait: 0.9, life: 0.9 + n * beat, src: 'the snow' });
    yield 0.9;
    G.setAnim(e, 1);
    for (let i = 0; i < n; i++) {
      const a = dirs[i];
      const v = abs(sin(a)) > 0.5;
      const L = v ? A.w : A.h;
      const m = floor(L / 22);
      const g = G.R.i(1, m - 5);
      G.castSfx('wind', e.x, e.y);
      G.pat('wall', {
        n: m,
        sp: 22,
        k: 'crystal_snow',
        x: v ? A.cx : cos(a) > 0 ? A.x0 + 5 : A.x1 - 5,
        y: v ? (sin(a) > 0 ? A.y0 + 5 : A.y1 - 5) : A.cy,
        a,
        s: 98,
        gapI: [g, g + 3],
        life: 6,
        src: 'the snow',
      });
      yield* during(e, beat, (e, d) => {
        G.ai.go(e, a + sin(e.t * 3) * 0.5, 84, d);
      });
    }
    G.setAnim(e, 0);
    yield 0.7;
  };
  /** she cannot be wound without her key, so she stands with her hand out, running down, until it comes back */
  const aKey = function* (e) {
    const D = e.data;
    for (let i = 0; i < 1 + (D.ph > 0); i++) {
      const t = someone(e);
      const a = G.ai.aim(e);
      const dist = min(250, G.dist(e.x, e.y, t.x, t.y) * 1.25 + 40);
      const dur = 2.3 - 0.15 * D.ph;
      const w = 0.75;
      G.setAnim(e, 3);
      G.castSfx('gear', e.x, e.y);
      const id = put('key', {
        x: e.x,
        y: e.y - 6,
        a,
        d: dist,
        side: G.R.pick([1, -1]) * (46 + 10 * D.ph),
        wait: w,
        dur,
        life: w + dur,
        src: 'an iron key',
      });
      yield w;
      G.setAnim(e, 4);
      G.castSfx('dash', e.x, e.y);
      D.nokey = G.time + dur;
      let c = 0.5;
      yield* during(e, dur, (e, d, u) => {
        e.x += cos(e.t * 4) * 9 * d;
        if ((c -= d) < 0) {
          c = 0.55;
          const [x, y] = SET.key.at({ x: e.x, y: e.y - 6, a, d: dist, side: 0, t: u, wait: 0, dur });
          G.pat('ring', {
            n: 5,
            k: 'crystal_note',
            x,
            y,
            a: u * 2,
            s: 60,
            src: 'a loose note',
            sfx: 'note' + G.R.i(1, 8),
          });
        }
      });
      D.nokey = 0;
      G.castSfx('gear', e.x, e.y);
      G.castFx('f4_ring', e.x, e.y - 10, { b: 40, col: '#ffd84a', life: 0.3 });
    }
    G.setAnim(e, 0);
    yield 0.5;
  };
  const aPartner = function* (e) {
    const D = e.data;
    for (let i = 0; i < 2; i++) {
      const p = nearest(e);
      if (!p.id) return;
      G.setAnim(e, 4);
      yield* during(e, 0.7, (e, d) => {
        G.ai.chase(e, d, 62);
      });
      const a = G.ang(e.x, e.y, p.x, p.y);
      const L = min(130, G.dist(e.x, e.y, p.x, p.y) + 18);
      lane(e, a, L, 34, 0.5);
      yield 0.5;
      yield* rush(e, a, L, 330);
      const beat = 0.85 - 0.06 * D.ph;
      const seq = Array.from({ length: 3 }, () => G.R.i(0, 3));
      D.score = 0;
      let id = 0;
      const r = yield* grab(e, {
        p,
        x: e.x,
        y: e.y + 4,
        r: 30,
        secs: beat * 3 + 0.25,
        need: 0.03,
        ox: 0,
        oy: 18,
        src: 'a last dance',
        hint: 'DANCE! Step where the arrow points',
        vy: 170,
        pass: () => D.score >= 2,
        caught: () => {
          G.setAnim(e, 5);
          id = put('dance', { pid: p.id, eid: e.id, seq, beat, life: beat * 3 + 0.3 });
        },
      });
      if (id) unput(id);
      if (r) {
        G.setAnim(e, r < 0 ? 4 : 3);
        if (r < 0) {
          e.aux = max(0.05, e.aux - 0.3);
          G.castSfx('chime', e.x, e.y);
          G.castFx('f4_burst', e.x, e.y - 20, { n: 30, cols: RAIN, sp: 100, size: 2 });
        }
        yield 1.2;
        break;
      }
      yield 0.35;
    }
    G.setAnim(e, 0);
    yield 0.4;
  };
  boss('crystal_adagio', {
    name: 'Adagio',
    title: 'The Broken Dancer',
    hp: 1150,
    speed: 40,
    r: 21,
    color: '#ff9ad8',
    sh: 26,
    sayY: 78,
    drawHidden: true,
    *prowl(e, t) {
      yield* sway(e, t, 74);
    },
    start(e) {
      e.aux = 0.5;
      e.data.quiet = 0;
    },
    hurt(e, dmg) {
      const D = e.data;
      D.quiet = 0;
      if (!D.stag && !(D.nokey > G.time)) {
        const b = e.aux;
        e.aux = min(1, e.aux + (dmg / e.maxHp) * 5.5 + 0.012);
        if (b < 0.85 && e.aux >= 0.85) G.castSfx('gear', e.x, e.y);
      }
      return dmg;
    },
    tick(e, dt) {
      const D = e.data;
      if (D.on !== 2 || busy(e)) return;
      D.quiet += dt;
      const away = D.nokey > G.time;
      const idle = away || D.quiet > 0.8;
      if (idle) e.aux = max(0, e.aux - (away ? 0.11 : 0.14) * dt);
      e.aux2 += (0.6 + e.aux * 7) * dt * (idle ? -1 : 1);
      if (e.aux <= 0) {
        G.castSfx('chime', e.x, e.y);
        stagger.crystal_adagio(e, 3.6);
      }
    },
    wake(e) {
      e.aux = 0.55;
      e.data.quiet = 0;
      G.castSfx('gear', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y - 20, { n: 24, cols: ['#fff', '#ffc0e4', '#a8f0ff'], sp: 90 });
    },
    draw(c, e, o) {
      const st = e.anim === 9;
      const k = e.aux;
      const up = e.anim === 2 ? sin(min(1, e.at / 0.68) * PI) * 58 : 0;
      const y = e.y + 12 - up;
      const X = e.x + (!st && k > 0.8 ? sin(e.t * 55) : 0) + (e.anim === 3 ? sin(e.at * 45) * 3 : 0);
      const sp = floor(e.t * (st ? 0 : 3 + k * 17));
      G.glow(c, X, y - 44, 58, k > 0.8 && !st ? '#ff3a8a' : '#ffc0f0', st ? 0.15 : 0.25 + k * 0.15);
      if (!anySet('key') || anySet('key').t < anySet('key').wait) {
        G.draw(c, 'crystal_key', 0, X + 30, y - 12, { rot: PI / 2, sx: abs(cos(e.aux2)) * 0.85 + 0.15, sy: 1 });
      }
      G.draw(c, 'crystal_musicbox', st ? 0 : e.t * (3 + k * 14), X, y, {
        flash: o.flash,
        rot: st ? 0.03 : e.anim === 1 ? sin(e.t * 9) * 0.1 : sin(e.t * (1.5 + k * 3)) * 0.05,
      });
      G.draw(c, 'crystal_globe', st ? 0 : e.t * (2 + k * 8), X, y - 56); // only the box flashes: the dancer must stay readable
      G.draw(
        c,
        'crystal_dancer',
        st ? 5 : e.anim === 2 || e.anim === 4 ? 4 : e.anim === 1 || e.anim === 5 ? floor(e.t * 16) % 4 : sp % 4,
        X,
        y - 36 - (st ? 0 : abs(sin(e.t * (2 + k * 5))) * 2),
        { flip: !st && sp % 8 > 3, sx: 1.15 },
      );
      G.draw(c, 'crystal_shine', phase(e), X, y - 56);
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i < round(k * 12) ? (k > 0.8 ? '#ff2a6a' : k > 0.4 ? '#ffd84a' : '#8affd0') : '#3a2a78';
        G.dot(c, round(X - 24 + i * 4), round(y + 5), 3);
      }
      if (st && G.frame % 22 === 0) {
        G.part({ x: X + rf(-14, 14), y: y - 74, vy: 10, life: 2, col: '#fff' });
      }
      dizzy(c, e, 78);
    }, // the row of notches is her mainspring
    *intro(e) {
      G.castFx('f4_cam', e.x, e.y - 20, { t: 3.4 });
      for (let i = 0; i < 5; i++) {
        e.aux = 0.1 + i * 0.1;
        e.aux2 += 1.2;
        G.castSfx('gear', e.x, e.y);
        yield 0.3;
      }
      for (let i = 0; i < 5; i++) {
        G.castSfx('note' + [1, 3, 5, 8, 6][i], e.x, e.y);
        G.castFx('f4_ring', e.x, e.y - 30, { a: 10, b: 60 + i * 22, col: RAIN[i], life: 0.5 });
        yield 0.28;
      }
      yield 0.4;
    },
    *shift(e, p) {
      G.castSfx('shatter', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 9 });
      G.castFx('f4_burst', e.x, e.y - 40, { n: 60, cols: ['#fff', '#d8f4ff', '#ffc0e4'], sp: 170, size: 2 });
      const A = area(e);
      G.setAnim(e, 0);
      yield* waltz(e, A.cx, A.cy, 1.2);
      for (let i = 0; i < 4; i++) {
        G.castSfx('gear', e.x, e.y);
        yield 0.15;
      }
      e.aux = max(e.aux, 0.55);
      e.data.quiet = 0;
    },
    phases: [
      [aSpin, aLeap, aRoll, aKey],
      [aSpin, aTilt, aPartner, aRoll, aLeap, aKey],
      [
        function* (e) {
          yield* aLeap(e);
          yield* aSpin(e);
        },
        aTilt,
        aRoll,
        aPartner,
        aKey,
      ],
    ],
  });
}
