// Sunken Trench — boss: abyss_leviathan.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor5;
  const {
    area,
    live,
    someone,
    find,
    during,
    glide,
    pat,
    SET,
    put,
    ringLine,
    upright,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    boss,
    rf,
    enemy,
    stroll,
    burst,
    roar,
    arrive,
    turn,
  } = kit;

  // ---------- BOSS: Mother Fathom, a sea serpent whose body follows the path her head took

  /** a mine Mother Fathom has breathed in: hits shove it instead of hurting it. Send it down her throat */
  enemy('abyss_mine', {
    name: 'Old Mine',
    hp: 9999,
    speed: 0,
    r: 10,
    cost: 99,
    fly: true,
    heavy: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    light: 40,
    color: '#ff4a4a',
    immune: ['burn', 'poison', 'stun', 'slow'],
    draw(c, e, o) {
      G.draw(c, 'abyss_mine', (e.t * 5) % 2, e.x, e.y + sin(e.t * 3 + e.id) * 2, {
        rot: sin(e.t * 1.3 + e.id) * 0.3,
        flash: o.flash,
      });
      ringLine(c, e.x, e.y, 15 + sin(e.t * 6) * 1.5, '#7dffe0', 0.6);
    },
    onHurt(e, dmg, pid, ang) {
      const D = e.data;
      const v = min(26, 10 + dmg * 0.8);
      D.vx = (D.vx || 0) + cos(ang) * v;
      D.vy = (D.vy || 0) + sin(ang) * v;
      const s = hypot(D.vx, D.vy);
      if (s > 190) {
        D.vx *= 190 / s;
        D.vy *= 190 / s;
      }
      return 0;
    },
    think(e, dt) {
      const D = e.data;
      const b = find('abyss_leviathan');
      if (!b || b.anim !== 3 || D.stop) {
        burst(e, ['#8ae8e0', '#fff'], 8, 50);
        return G.killEnemy(e, 0, true);
      }
      if (D.vx || D.vy) {
        G.move(e, D.vx * dt, D.vy * dt, 7, true);
        D.vx *= 0.985;
        D.vy *= 0.985;
      }
      G.clampRoom(e);
      if (hypot(b.x + b.face * 14 - e.x, b.y - e.y) < 34) {
        D.stop = 1;
        G.castFx('blast', b.x, b.y, { r: 60, color: '#ffb45a' });
        G.castSfx('explode', b.x, b.y);
        return stagger.abyss_leviathan(b, 3.4);
      }
      for (const p of live()) {
        if (e.t > 1 && G.dist(p.x, p.y, e.x, e.y) < 15) {
          D.stop = 1;
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 36,
            delay: 0.45,
            active: 0.14,
            dmg: 1,
            style: 'blast',
            color: '#ff7a4a',
            src: 'an old mine',
            sfx: 'explode',
          });
          return;
        }
      }
    },
  });
  /** the tail: a long body running down a sine path right across the arena */
  const wormAt = (q, d) => {
    const u = d / q.L;
    const x = q.x + cos(q.a) * d;
    const y = q.y + sin(q.a) * d;
    const o = sin(u * q.f + q.p) * q.amp;
    return [x - sin(q.a) * o, y + cos(q.a) * o];
  };
  SET.worm = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const h = (q.t - q.wait) * q.s;
      for (let i = 0; i < 16; i++) {
        const d = h - i * 12;
        if (d < 0 || d > q.L) continue;
        const [x, y] = wormAt(q, d);
        if (hypot(x - p.x, y - p.y + 3) < 11 - i * 0.3) return 1;
      }
      return 0;
    },
    draw(c, q) {
      const h = max(0, q.t - q.wait) * q.s;
      c.fillStyle = '#ff5a7a';
      for (let d = h; d < q.L; d += 9) {
        const [x, y] = wormAt(q, d);
        c.globalAlpha = q.t < q.wait ? 0.35 + 0.45 * (q.t / q.wait) : 0.4;
        G.dot(c, round(x) - 1, round(y) - 1, 3);
      }
      c.globalAlpha = 1;
      if (q.t < q.wait) return;
      for (let i = 15; i >= 0; i--) {
        const d = h - i * 12;
        if (d < 0 || d > q.L) continue;
        const [x, y] = wormAt(q, d);
        G.draw(c, 'abyss_body', min(3, i >> 2), x, y);
      }
      if (G.frame % 3 === 0) {
        const [x, y] = wormAt(q, min(h, q.L));
        G.part({ x: x + rf(-8, 8), y, vy: -20, life: 0.5, col: '#8ae8e0', size: 2 });
      }
    },
  };
  /** tidal wall with one or two doorways */
  const waveX = q => (q.d > 0 ? q.x0 : q.x1) + q.d * max(0, q.t - q.wait) * q.s;
  SET.wave = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const X = waveX(q);
      return X > q.x0 - 4 && X < q.x1 + 4 && abs(p.x - X) < 9 && !q.g.some(g => abs(p.y - g) < q.gw - 2) ? 1 : 0;
    },
    draw(c, q) {
      const X = waveX(q);
      const k = min(1, q.t / q.wait);
      const hot = q.t > q.wait;
      if (!hot) {
        c.fillStyle = '#7dffe0';
        for (const g of q.g) {
          for (let i = 0; i < 6; i++) {
            c.globalAlpha = 0.8 * (1 - i / 6);
            const x = X + q.d * (8 + i * 11 + ((q.t * 22) % 11));
            for (let j = 0; j < 4; j++) {
              c.fillRect(round(x - q.d * j), round(g - j), 2, 1);
              c.fillRect(round(x - q.d * j), round(g + j), 2, 1);
            }
          }
        }
        c.globalAlpha = 0.18 + 0.3 * k;
        c.fillStyle = '#ff3a5a';
        for (let y = q.y0; y < q.y1; y += 2) {
          if (!q.g.some(g => abs(y - g) < q.gw)) c.fillRect(X - (q.d > 0 ? 0 : 26 * k), y, 26 * k, 1);
        }
        return;
      }
      for (let y = floor(q.y0); y < q.y1; y += 2) {
        if (q.g.some(g => abs(y - g) < q.gw)) continue;
        const w = round(sin(y * 0.11 + q.t * 9) * 3);
        const x = round(X) + w;
        c.globalAlpha = 0.35;
        c.fillStyle = '#1a8aa0';
        c.fillRect(x - q.d * 22 - 11, y, 22, 2);
        c.globalAlpha = 0.9;
        c.fillStyle = '#2ab0c0';
        c.fillRect(x - 9, y, 17, 2);
        c.fillStyle = '#a8fff0';
        c.fillRect(x + (q.d > 0 ? 3 : -7), y, 5, 2);
        c.fillStyle = '#fff';
        c.fillRect(x + (q.d > 0 ? 7 : -9), y, 2, 2);
      }
      c.globalAlpha = 1;
      for (const g of q.g) {
        for (const s of [-1, 1]) {
          c.fillStyle = '#7dffe0';
          c.fillRect(round(X) - 9, round(g + s * q.gw), 18, 2);
        }
      }
    },
  };
  /** the great breath in: everything slides towards her mouth */
  SET.gulp = {
    step(q, dt) {
      if (q.t < q.wait) return;
      for (const p of G.players) {
        if (upright(p) && !(p.dashT > 0)) {
          const d = hypot(q.x - p.x, q.y - p.y);
          const k = 30 + 34 * max(0, 1 - d / 330);
          if (d > 8) G.move(p, ((q.x - p.x) / d) * k * dt, ((q.y - p.y) / d) * k * dt, 4, false);
        }
      }
    },
    hit: (q, p) => (q.t > q.wait && q.t < q.life && hypot(q.x - p.x, (q.y - p.y) * 1.1) < 25 ? 2 : 0),
    light: q => [q.x, q.y, 70],
    draw(c, q) {
      const hot = q.t > q.wait;
      const k = min(1, q.t / q.wait);
      ringLine(c, q.x, q.y, 25 + (1 - k) * 40, '#ff4a6a', 0.8, 2);
      for (let i = 0; i < 40; i++) {
        const a = PI * (q.d > 0 ? 0 : 1) + (((i * 37) % 100) / 100 - 0.5) * 2.3;
        const u = 1 - ((q.t * (hot ? 1.5 : 0.6) + i * 0.071) % 1);
        const r = 26 + u * 300;
        c.globalAlpha = (1 - u) * (hot ? 0.8 : 0.35);
        c.fillStyle = i % 4 ? '#8ae8e0' : '#fff';
        const x = q.x + cos(a) * r;
        const y = q.y + sin(a) * r * 0.75;
        for (let j = 0; j < 5; j++) G.dot(c, round(x + cos(a) * j * 3), round(y + sin(a) * j * 3), 2);
      }
      c.globalAlpha = 1;
    },
  };
  /** a light in the dark, then teeth */
  SET.bite = {
    hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.2 && hypot(p.x - q.x, p.y - 3 - q.y) < q.r ? 1 : 0),
    light: q => [q.x, q.y - 6, q.t < q.wait ? 26 : 44],
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      if (q.t < q.wait) {
        c.globalAlpha = 0.1 + 0.28 * k;
        c.fillStyle = '#ff2a5a';
        c.beginPath();
        c.arc(q.x, q.y, q.r * k, 0, TAU);
        c.fill();
        ringLine(c, q.x, q.y, q.r, '#ff5a7a', 0.9, 2);
      }
    },
    over(c, q) {
      if (q.t < q.wait) {
        const b = sin(q.t * 6 + q.x) * 3;
        G.glow(c, q.x, q.y - 8 + b, 20, '#6af0e0', 0.5);
        G.draw(c, 'abyss_lure', 0, q.x, q.y - 8 + b);
        return;
      }
      const u = q.t - q.wait;
      const g = u < 0.1 ? (1 - u / 0.1) * 24 : 0;
      const a = max(0, min(1, (0.45 - u) * 5));
      c.globalAlpha = a;
      for (const s of [-1, 1]) {
        const y = q.y + s * (g + 9);
        G.pen(c).ell(q.x, y, q.r, 13, '#0a2a3a');
        G.pen(c).ell(q.x, y, q.r - 2, 11, '#1f8a8a');
        for (let i = -4; i <= 4; i++) {
          c.fillStyle = '#fffbe8';
          for (let j = 0; j < 8; j++) {
            c.fillRect(round(q.x + i * 6 - 2 + (j >> 2)), round(y - s * (6 + j)), 4 - (j >> 2) * 2, 1);
          }
        }
      }
      c.globalAlpha = 1;
    },
  };
  const lLunge = function* (e) {
    const n = 3 + e.data.ph;
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const a = G.ang(e.x, e.y, t.x, t.y);
      const L = 200 + min(140, G.dist(e.x, e.y, t.x, t.y));
      G.setAnim(e, 2);
      e.face = cos(a) > 0 ? 1 : -1;
      lane(e, a, L, 26, i ? 0.5 : 0.68);
      yield i ? 0.52 : 0.7;
      G.setAnim(e, 5);
      G.castSfx('heavySlash', e.x, e.y);
      let g = 0;
      yield* rush(e, a, L, 400, d => {
        if ((g += 400 * d) > 46) {
          g = 0;
          for (const s of [-1, 1]) {
            G.shoot({
              k: 'abyss_bub',
              x: e.x,
              y: e.y,
              a: a + (s * PI) / 2,
              s: 8,
              acc: 60,
              max: 90,
              delay: 0.25,
              src: "a sea serpent's wake",
            });
          }
        }
      });
      stomp(e, 4);
      G.setAnim(e, 0);
      yield 0.16;
    }
  };
  const lSpit = function* (e) {
    const D = e.data;
    const A = area(e);
    yield* glide(e, A.cx, A.cy, 0.6);
    G.setAnim(e, 2);
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.55;
    const w = G.R.pick([1, -1]);
    pat('sunflower', {
      n: 150 + 40 * D.ph,
      dt: 0.026,
      lanes: 3,
      gw: 0.3,
      rot: 0.95 * w,
      a: G.ai.aim(e),
      x: e.x,
      y: e.y,
      k: 'abyss_pearl',
      s: 98,
      sfx: 'eshoot2',
      src: 'Vhorrax',
    });
    yield 1.7;
    for (let i = 0; i < 2 + D.ph; i++) {
      const t = someone(e);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(t.x),
        y: round(t.y),
        r: 32,
        delay: 0.75,
        active: 0.14,
        dmg: 1,
        style: 'blast',
        color: '#6af0e0',
        src: 'a spat boulder',
        sfx: 'stomp',
      });
      yield 0.7;
    }
    G.setAnim(e, 0);
    yield 1;
  };
  const lTail = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    G.setAnim(e, 1);
    G.castSfx('crumble', e.x, e.y);
    for (let i = 0; i < n; i++) {
      const v = i % 2;
      const t = someone(e);
      const f = G.R.chance(0.5);
      const a = v ? (f ? PI / 2 : -PI / 2) : f ? 0 : PI;
      const x = v ? G.clamp(t.x, A.x0 + 50, A.x1 - 50) : f ? A.x0 - 10 : A.x1 + 10;
      const y = v ? (f ? A.y0 - 10 : A.y1 + 10) : G.clamp(t.y, A.y0 + 40, A.y1 - 40);
      const L = (v ? A.h : A.w) + 20;
      put('worm', {
        x,
        y,
        a,
        L,
        s: 250,
        amp: 34 + G.R.range(0, 16),
        f: L / 46,
        p: G.R.range(0, TAU),
        wait: 0.9,
        life: 0.9 + (L + 200) / 250,
        src: "the serpent's coils",
      });
      yield 0.62;
    }
    G.setAnim(e, 0);
    yield* stroll(e, 1.4, 60);
  };
  /** SIGNATURE. She breathes in. Swim against it, thread the flotsam, and feed her a mine */
  const lGulp = function* (e) {
    const D = e.data;
    const A = area(e);
    const L = live();
    const mx = L.reduce((s, p) => s + p.x, 0) / (L.length || 1);
    const d = mx > A.cx ? 1 : -1;
    yield* glide(e, d > 0 ? A.x0 + 40 : A.x1 - 40, A.cy, 0.8);
    e.face = d;
    G.setAnim(e, 3);
    G.castSfx('bossRoar', e.x, e.y);
    const T0 = 5.4 + D.ph * 0.4;
    put('gulp', { x: e.x + d * 16, y: e.y, d, wait: 0.95, life: T0, src: "Vhorrax's throat" });
    for (let i = 0; i < 2 + (G.players.length > 2); i++) {
      const [x, y] = inA(A, A.cx - d * 10 + G.R.range(-46, 46), A.cy + (i - 0.5) * 84 + G.R.range(-14, 14), 30);
      const m = G.spawnEnemy('abyss_mine', x, y, { room: e.room });
      if (m) m.spawnT = 0.3;
    }
    yield 1;
    const n = 14;
    const sp = A.h / n;
    let g = G.R.i(2, n - 5);
    for (let u = 1, i = 0; u < T0 - 0.4; i++) {
      g = G.clamp(g + G.R.pick([-4, -3, 3, 4]), 0, n - 4);
      G.pat('wall', {
        n,
        sp,
        k: i % 2 ? 'abyss_pearl' : 'abyss_bub',
        x: d > 0 ? A.x1 - 6 : A.x0 + 6,
        y: A.cy,
        a: d > 0 ? PI : 0,
        s: 84 + D.ph * 8,
        gapI: [g, g + 3 - (D.ph > 1 ? 1 : 0)],
        life: 5,
        sfx: 'wind',
        src: 'flotsam',
      });
      const w = 0.95 - D.ph * 0.08;
      yield w;
      u += w;
    }
    G.setAnim(e, 5);
    G.castSfx('heavySlash', e.x, e.y);
    yield 0.2;
    G.setAnim(e, 0);
    yield 0.5;
  };
  const lWaves = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    G.setAnim(e, 1);
    roar(e, '#6af0e0', 120);
    let g = G.R.range(A.y0 + 50, A.y1 - 50);
    for (let i = 0; i < n; i++) {
      const d = i % 2 ? -1 : 1;
      const gs = [round(g)];
      if (D.ph < 2) gs.push(round(g > A.cy ? g - A.h * 0.45 : g + A.h * 0.45));
      put('wave', {
        x0: A.x0,
        x1: A.x1,
        y0: A.y0,
        y1: A.y1,
        d,
        s: 150 + 12 * D.ph,
        wait: i ? 0.8 : 1.1,
        g: gs,
        gw: 24,
        life: 0.8 + A.w / 150 + 0.4,
        src: 'the tide',
      });
      G.castSfx('wind', e.x, e.y);
      g = G.clamp(g + G.R.pick([-1, 1]) * G.R.range(60, 120), A.y0 + 40, A.y1 - 40);
      yield* stroll(e, i ? 1.25 : 1.5, 50, 110, 180);
    }
    G.setAnim(e, 0);
    yield 1.2;
  };
  const lLures = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 6 + 2 * D.ph;
    G.setAnim(e, 6);
    G.castSfx('wind', e.x, e.y);
    yield 0.7;
    e.flags |= HID;
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const k = i % 3 === 2 ? 60 : 0;
      const a = G.R.range(0, TAU);
      const [x, y] = inA(A, t.x + (t.vx || 0) * 0.35 + cos(a) * k, t.y + (t.vy || 0) * 0.35 + sin(a) * k, 22);
      put('bite', { x, y, r: 31, wait: 0.85, life: 1.35, src: 'the wrong light' });
      G.castSfx('note' + (1 + (i % 7)), x, y);
      yield 0.5 - D.ph * 0.05;
    }
    yield 0.6;
    const t = nearest(e);
    const [x, y] = inA(A, t.x, t.y, 40);
    e.x = x;
    e.y = y;
    put('bite', { x, y, r: 48, wait: 0.95, life: 1.4, src: 'Vhorrax' });
    yield 0.97;
    e.flags &= ~HID;
    G.setAnim(e, 5);
    stomp(e, 9);
    G.pat('ring', { n: 22, k: 'abyss_spine', x: e.x, y: e.y, a: 0, s: 104, sfx: 'eshoot2', src: 'Vhorrax' });
    yield 0.5;
    G.setAnim(e, 0);
    yield 0.9;
  };
  const trail = new Map();
  G.on('floor', () => trail.clear());
  /** body segments lie along the path the head swam (drawn only) */
  const bodyOf = e => {
    let t = trail.get(e.id);
    if (!t) {
      t = [];
      for (let i = 0; i < 40; i++) t.push([e.x - e.face * i * 4, e.y + sin(i * 0.3) * 10]);
      trail.set(e.id, t);
    }
    const h = t[0];
    const d = hypot(e.x - h[0], e.y - h[1]);
    if (d > 90) {
      trail.delete(e.id);
      return bodyOf(e);
    }
    for (let k = 4; k <= d; k += 4) {
      t.unshift([h[0] + ((e.x - h[0]) * k) / d, h[1] + ((e.y - h[1]) * k) / d]);
    }
    if (t.length > 44) t.length = 44;
    return t;
  };
  boss('abyss_leviathan', {
    floor: 5,
    name: 'Vhorrax',
    title: 'The Drowning Deep',
    hp: 1600,
    speed: 60,
    r: 18,
    color: '#6ae0c8',
    sh: 16,
    sayY: 34,
    light: 90,
    kids: ['abyss_mine'],
    *prowl(e, t) {
      yield* during(e, t, (e, d) => {
        e.data.w = (e.data.w || 0) + d;
        const q = nearest(e);
        const a = G.ang(e.x, e.y, q.x, q.y) + 1.25 * (sin(e.data.w * 0.4) > 0 ? 1 : -1) + sin(e.data.w * 3) * 0.5;
        G.ai.go(e, a, 88, d);
        e.face = q.x > e.x ? 1 : -1;
      });
    },
    draw(c, e, o) {
      const t = bodyOf(e);
      const n = 12;
      const dive = e.anim === 6 ? max(0, 1 - e.at * 1.6) : 1;
      if (e.flags & HID) return;
      for (let i = n; i > 0; i--) {
        const q = t[min(t.length - 1, i * 3 + 1)];
        G.draw(c, 'abyss_body', i < 5 ? 0 : i < 8 ? 1 : i < 11 ? 2 : 3, q[0], q[1] + 3 + sin(e.t * 4 - i * 0.7) * 2, {
          flash: o.flash,
          alpha: dive,
        });
      }
      const f = e.anim === 9 ? 3 : [2, 3].includes(e.anim) ? 2 : e.anim === 5 ? 1 : floor(e.t * 3) % 2;
      G.glow(c, e.x, e.y, 50, '#2ad0c0', 0.2);
      G.draw(
        c,
        'abyss_levi',
        f,
        e.x + (e.anim === 2 ? sin(e.at * 60) : 0),
        e.y - 4 + (e.anim === 9 ? 5 : sin(e.t * 2) * 2),
        { ...o, alpha: dive, sx: e.anim === 3 ? 1.15 : 1, sy: e.anim === 3 ? 1.15 : 1 },
      );
      dizzy(c, e, 36);
    },
    intro: e => arrive(e, ['#6af0e0', '#ff9ad0', '#fff']),
    shift: e => turn(e, ['#6af0e0', '#ff9ad0', '#fff']),
    phases: [
      [lLunge, lGulp, lTail, lSpit],
      [lGulp, lWaves, lLunge, lLures, lTail],
      [
        function* (e) {
          yield* lLunge(e);
          yield* lSpit(e);
        },
        lGulp,
        function* (e) {
          yield* lTail(e);
          yield* lLunge(e);
        },
        lWaves,
        lLures,
      ],
    ],
  });
}
