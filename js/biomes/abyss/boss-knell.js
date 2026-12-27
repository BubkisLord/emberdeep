// Sunken Trench — boss: abyss_knell.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const INV = 16;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor5;
  const {
    kind,
    area,
    live,
    during,
    glide,
    SET,
    put,
    ringLine,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    boss,
    rf,
    burst,
    roar,
    arrive,
    turn,
    grab,
    stroll,
  } = kit;

  // ---------- BOSS: Old Knell, a hermit crab grown huge inside a drowned church bell.
  // While it wears the bell it is slow, armoured and loud. Knock it out of the bell and it is soft, quick and desperate.

  const COLS = ['#6af0e0', '#d8945a', '#fff'];
  // anims: 0 scuttle, 1 roar, 2 claw raised, 3 shut in the bell, 5 snap, 6 buried, 7 in the air, 9 staggered. aux2 > .5: out of its bell
  kind(
    'abyss_grit',
    7,
    7,
    2,
    (px, f) => {
      px.disc(3.5, 3.5, 3, '#8a7a5a');
      px.disc(3.2, 3.2, 2.2, '#d8c49a');
      px(2, 2, 1, 1, '#fff4dc');
      px(4 - f, 4, 1, 1, '#5a4a34');
    },
    { r: 2.6, fps: 6 },
  );

  /** the bell it left behind: a prop that survives staggers. Shots pass through it; rolled, it is a set piece */
  G.enemies.abyss_knell_bell = {
    name: 'The Bell',
    floor: 5,
    hp: 9999,
    speed: 0,
    r: 18,
    cost: 99,
    fly: true,
    heavy: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    light: 30,
    color: '#3f6f61',
    immune: ['burn', 'poison', 'stun', 'slow'],
    init(e) {
      e.flags |= HID;
    },
    onHurt: () => 0,
    think() {},
    draw(c, e) {
      // while it rolls, the set piece draws it exactly where it hits
      if (kit.sets.some(q => q.k === 'knellRoll' && q.bid === e.id)) return;
      G.pen(c).ell(e.x, e.y + 14, 22, 5, 'rgba(0,0,0,.35)');
      G.draw(c, 'abyss_knell_bell', e.anim ? 1 : 0, e.x, e.y, { flip: e.face < 0 });
    },
  };
  const bellOf = e => G.enemy(e.data.bell);

  /** a toll: a ring of sound with one dead wedge, centred on gap. Dash through it, or stand in the wedge */
  const inGap = (q, x, y) => abs(G.angDiff(q.gap, G.ang(q.x, q.y, x, y))) < q.gw;
  SET.knellToll = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const r = (q.t - q.wait) * q.s;
      const d = hypot(p.x - q.x, p.y - 3 - q.y);
      return abs(d - r) < q.w / 2 + 3 && !inGap(q, p.x, p.y) ? 1 : 0;
    },
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      // the dead wedge: two faint rays out from the bell
      c.fillStyle = '#6af0e0';
      for (const s of [-1, 1]) {
        const a = q.gap + s * q.gw;
        for (let d = 20; d < 380; d += 5) {
          c.globalAlpha = (q.t < q.wait ? 0.35 + 0.5 * k : 0.3) * (1 - d / 420);
          G.dot(c, round(q.x + cos(a) * d), round(q.y + sin(a) * d), 2);
        }
      }
      // and a sparse speckle inside it while the stroke is coming
      if (q.t < q.wait) {
        c.globalAlpha = 0.18 + 0.25 * k;
        for (let d = 30; d < 300; d += 14) {
          for (let j = -2; j <= 2; j++) {
            const a = q.gap + (j / 2.5) * q.gw;
            G.dot(c, round(q.x + cos(a) * d), round(q.y + sin(a) * d), 1);
          }
        }
      }
      if (q.t < q.wait) {
        c.globalAlpha = 0.35 + 0.5 * k;
        ringLine(c, q.x, q.y, 10 + 16 * k + sin(q.t * 30) * 1.5, '#ffd08a', 0.9, 2);
        c.globalAlpha = 1;
        return;
      }
      const r = (q.t - q.wait) * q.s;
      const n = max(24, floor((r * TAU) / 2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        if (abs(G.angDiff(q.gap, a)) < q.gw) continue;
        const ca = cos(a);
        const sa = sin(a);
        c.globalAlpha = 0.4;
        c.fillStyle = '#8a4a2a';
        G.dot(c, round(q.x + ca * (r - 5)), round(q.y + sa * (r - 5)), 2);
        c.globalAlpha = 0.9;
        c.fillStyle = '#ffb45a';
        G.dot(c, round(q.x + ca * (r - 2)), round(q.y + sa * (r - 2)), 2);
        c.globalAlpha = 1;
        c.fillStyle = i % 4 ? '#ffe0a8' : '#fff';
        G.dot(c, round(q.x + ca * r), round(q.y + sa * r), 2);
      }
      c.globalAlpha = 1;
    },
  };
  /** the bell rolled along a path of wall bounces, worked out on the host and sent once */
  const rollAt = (q, d) => {
    let left = d;
    for (let i = 0; i + 1 < q.pts.length; i++) {
      const [x0, y0] = q.pts[i];
      const [x1, y1] = q.pts[i + 1];
      const L = hypot(x1 - x0, y1 - y0);
      if (left <= L || i + 2 === q.pts.length) {
        const u = L ? min(1, left / L) : 1;
        return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, x1 > x0 ? 1 : -1];
      }
      left -= L;
    }
    return [q.pts[0][0], q.pts[0][1], 1];
  };
  const rollLen = pts => pts.slice(1).reduce((s, [x, y], i) => s + hypot(x - pts[i][0], y - pts[i][1]), 0);
  SET.knellRoll = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const [x, y] = rollAt(q, (q.t - q.wait) * q.s);
      return hypot(p.x - x, p.y - 3 - y) < q.r ? 1 : 0;
    },
    draw(c, q) {
      const d = max(0, q.t - q.wait) * q.s;
      if (q.t < q.wait) {
        // its path, drawn ahead, brightening
        c.fillStyle = '#ff7a5a';
        c.globalAlpha = 0.2 + 0.5 * (q.t / q.wait);
        for (let s = 0; s < rollLen(q.pts); s += 9) {
          const [x, y] = rollAt(q, s);
          G.dot(c, round(x) - 1, round(y) - 1, 3);
        }
        c.globalAlpha = 1;
      }
      const [x, y, f] = rollAt(q, d);
      G.pen(c).ell(x, y + 14, 22, 5, 'rgba(0,0,0,.35)');
      G.draw(c, 'abyss_knell_bell', q.crack ? 1 : 0, x, y, { rot: (d / 18) * f, flip: f < 0 });
      if (q.t > q.wait && G.frame % 2 === 0) {
        G.part({ x: x + rf(-10, 10), y: y + 12, vy: -16, vx: -f * 20, life: 0.5, col: '#5a6a5a', size: 2 });
      }
    },
  };

  const soft = e => e.aux2 > 0.5;
  /** out of the bell: soft, so it hurts more */
  const hurt = (e, dmg) => (soft(e) ? dmg * 1.25 : e.anim === 3 ? dmg * 0.35 : dmg);
  const toll = (x, y, gap, gw, wait, D) =>
    put('knellToll', { x, y, gap, gw, w: 9, s: 118 + D.ph * 8, wait, life: wait + 4.2, src: 'the knell' });

  /** while it still has its bell, a move that starts with the crab outside it first sends it home */
  const home = function* (e) {
    if (!soft(e) || e.data.ph >= 2) return;
    const b = bellOf(e);
    if (b) {
      yield* glide(e, b.x + 6, b.y, 0.6);
      G.killEnemy(b, 0, true);
    }
    e.data.bell = 0;
    e.aux2 = 0;
    G.setAnim(e, 3);
    G.castSfx('clink', e.x, e.y);
    yield 0.35;
    G.setAnim(e, 0);
  };

  /** SIGNATURE. A crab only goes sideways: it lines up on your row, then crosses the whole arena */
  const kSidle = function* (e) {
    yield* home(e);
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    for (let i = 0; i < n; i++) {
      const t = nearest(e);
      const left = i % 2 ? e.x > A.cx : t.x > A.cx;
      const y = G.clamp(t.y, A.y0 + 30, A.y1 - 30);
      yield* glide(e, left ? A.x0 + 34 : A.x1 - 34, y, i ? 0.45 : 0.6);
      const a = left ? 0 : PI;
      e.face = left ? 1 : -1;
      G.setAnim(e, 2);
      lane(e, a, A.w - 50, 40, 0.62);
      G.castSfx('crumble', e.x, e.y);
      yield 0.62;
      G.setAnim(e, 0);
      let g = 0;
      yield* rush(e, a, A.w - 68, 330 + D.ph * 20, d => {
        if (D.ph < 1 || (g += 330 * d) < 44) return;
        g = 0;
        // its legs kick silt up and down behind it
        for (const s of [-1, 1]) {
          G.shoot({
            k: 'abyss_grit',
            x: e.x,
            y: e.y + 10,
            a: (s * PI) / 2,
            s: 34,
            acc: 50,
            max: 96,
            src: 'kicked-up silt',
          });
        }
      });
      G.setAnim(e, 5);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 62,
        arc: 1.2,
        delay: 0.45,
        active: 0.12,
        dmg: 1,
        style: 'slash',
        color: '#ff7a5a',
        src: 'a crusher claw',
        sfx: 'heavySlash',
      });
      stomp(e, 5);
      yield 0.55;
      G.setAnim(e, 0);
    }
  };
  /** SIGNATURE. It shuts itself in and rings. The bell's mouth leaves one silent wedge, and it turns between strokes */
  const kToll = function* (e) {
    yield* home(e);
    const D = e.data;
    const A = area(e);
    yield* glide(e, G.clamp(e.x, A.x0 + 70, A.x1 - 70), G.clamp(e.y, A.y0 + 60, A.y1 - 60), 0.4);
    G.setAnim(e, 3);
    G.castSfx('bell', e.x, e.y);
    yield 0.4;
    const n = 3 + D.ph;
    const gw = [0.62, 0.5][D.ph] || 0.5;
    let gap = G.ang(e.x, e.y, nearest(e).x, nearest(e).y) + G.R.pick([-1, 1]) * 1.2;
    for (let i = 0; i < n; i++) {
      toll(e.x, e.y - 6, gap, gw, i ? 0.7 : 0.95, D);
      G.castSfx('bell', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 3 });
      yield i ? 0.7 : 0.95;
      gap += G.R.pick([-1, 1]) * G.R.range(0.9, 1.6);
    }
    yield 0.6;
    // it peeks out, ears ringing: hit it now
    G.setAnim(e, 1);
    yield 1;
    G.setAnim(e, 0);
  };
  /** the crusher: a long reach, a held victim, and anybody can pry it open */
  const kGrab = function* (e) {
    yield* home(e);
    const D = e.data;
    yield* during(e, 0.8, (e, d) => G.ai.chase(e, d, soft(e) ? 112 : 70));
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    const L = min(128, G.dist(e.x, e.y, t.x, t.y) + 14);
    e.face = cos(a) > 0 ? 1 : -1;
    G.setAnim(e, 2);
    lane(e, a, L, 30, 0.62);
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.62;
    yield* rush(e, a, L, 380);
    G.setAnim(e, 5);
    const f = e.face;
    const r = yield* grab(e, {
      p: nearest(e),
      x: e.x + f * 22,
      y: e.y,
      r: 26,
      secs: 2.1,
      need: 0.02,
      ox: f * 26,
      oy: -2,
      src: "Old Knell's crusher",
      hint: 'CRUSHED! Hit it to break free',
      vx: f * 170,
    });
    if (r < 0) {
      // pried open: the claw is jammed and it sags
      stagger.abyss_knell(e, 2.6);
      yield 0;
      return;
    }
    yield r ? 0.5 : 0.8;
    G.setAnim(e, 0);
    if (!r && D.ph < 2) yield* stroll(e, 0.6, 60);
  };
  /** it digs into the silt and comes for you under the floor: slower than you walk, but it bursts up where you stood */
  const kBurrow = function* (e) {
    yield* home(e);
    const D = e.data;
    const A = area(e);
    G.setAnim(e, 3);
    G.castSfx('crumble', e.x, e.y);
    burst(e, ['#8a7a5a', '#5a4a34', '#d8c49a'], 20, 80);
    yield 0.5;
    e.flags |= HID | INV;
    G.setAnim(e, 6);
    const n = 2 + (D.ph > 0 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const t = G.R.pick(live().length ? live() : [nearest(e)]);
      yield* during(e, 1.7, (e, d) => {
        const a = G.ang(e.x, e.y, t.x, t.y);
        if (G.dist(e.x, e.y, t.x, t.y) > 6) G.ai.go(e, a, 80, d);
      });
      const [x, y] = inA(A, e.x, e.y, 28);
      e.x = x;
      e.y = y;
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(x),
        y: round(y),
        r: 40,
        delay: 0.7,
        active: 0.14,
        dmg: 1,
        style: 'blast',
        color: '#d8945a',
        src: 'Old Knell, from below',
        sfx: 'stomp',
      });
      yield 0.7;
      e.flags &= ~(HID | INV);
      G.setAnim(e, 5);
      burst(e, ['#8a7a5a', '#5a4a34', '#d8c49a'], 26, 110);
      const gapA = G.ang(e.x, e.y, nearest(e).x, nearest(e).y) + PI;
      G.pat('ring', {
        n: 14 + 2 * D.ph,
        k: 'abyss_grit',
        x: e.x,
        y: e.y,
        a: gapA,
        s: 80,
        gap: [gapA, 0.5],
        sfx: 'eshoot2',
        src: 'flung grit',
      });
      yield 0.6;
      if (i + 1 < n) {
        G.setAnim(e, 3);
        yield 0.3;
        e.flags |= HID | INV;
        G.setAnim(e, 6);
      }
    }
    G.setAnim(e, 0);
    yield 0.4;
  };
  /** SIGNATURE. It jumps, bell and all, and comes down on you. The landing shakes it out of its shell: hit the soft thing before it gets back */
  const kDrop = function* (e) {
    yield* home(e);
    const D = e.data;
    const A = area(e);
    G.setAnim(e, 2);
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.45;
    const t = nearest(e);
    const [lx, ly] = inA(A, t.x, t.y, 40);
    const air = 1.05;
    G.strike({
      team: 'e',
      shape: 'circle',
      x: round(lx),
      y: round(ly),
      r: 38,
      delay: air,
      active: 0.14,
      dmg: 2,
      style: 'blast',
      color: '#d8945a',
      src: 'a falling bell',
    });
    e.flags |= INV;
    e.aux = air;
    G.setAnim(e, 7);
    yield* glide(e, lx, ly, air);
    e.flags &= ~INV;
    e.aux = 0;
    stomp(e, 12);
    G.castSfx('bell', e.x, e.y);
    G.pat('ring', { n: 18, k: 'abyss_grit', x: e.x, y: e.y, a: rf(0, 1), s: 70, sfx: 'eshoot2', src: 'flung grit' });
    // the crab spills out beside its bell
    const b = G.spawnEnemy('abyss_knell_bell', e.x, e.y, { room: e.room });
    if (b) {
      b.face = e.face;
      b.spawnT = 0;
      D.bell = b.id;
    }
    e.aux2 = 1;
    G.setAnim(e, 0);
    e.x += e.face * 26;
    D.wound = 0;
    const win = 4.4 - D.ph * 0.3;
    let rang = false;
    yield* during(e, win, (e, d, u) => {
      G.ai.strafe(e, d, 120, 210, 130);
      if (!rang && u > 1.6 && b) {
        rang = true;
        toll(b.x, b.y - 6, G.R.range(0, TAU), 0.7, 0.8, D);
        G.castSfx('bell', b.x, b.y);
      }
    });
    // hurt it badly enough while it is out, and it trips scrambling home
    if (D.wound > e.maxHp * 0.05) {
      stagger.abyss_knell(e, 3);
      yield 0;
      return;
    }
    yield* home(e);
  };

  /** phase three: the bell is broken off for good and the crab is quick */
  const sScuttle = function* (e) {
    const D = e.data;
    for (let i = 0; i < 4; i++) {
      const t = nearest(e);
      const a = G.ang(e.x, e.y, t.x, t.y) + G.R.range(-0.25, 0.25);
      const L = min(170, G.dist(e.x, e.y, t.x, t.y) + 30);
      e.face = cos(a) > 0 ? 1 : -1;
      lane(e, a, L, 24, i ? 0.42 : 0.55);
      yield i ? 0.42 : 0.55;
      yield* rush(e, a, L, 340 + D.ph * 10);
      G.setAnim(e, 5);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 50,
        arc: 1.3,
        delay: 0.45,
        active: 0.12,
        dmg: 1,
        style: 'slash',
        color: '#ff7a5a',
        src: 'a snapping claw',
        sfx: 'slash',
      });
      yield 0.5;
      G.setAnim(e, 0);
    }
  };
  /** SIGNATURE. It shoves its old bell at you, and the bell bounces off the walls */
  const sRoll = function* (e) {
    const D = e.data;
    const A = area(e);
    const b = bellOf(e);
    if (!b) return yield* sScuttle(e);
    const t = nearest(e);
    let a = G.ang(b.x, b.y, t.x, t.y);
    yield* glide(e, b.x - cos(a) * 26, b.y - sin(a) * 18, 0.6);
    G.setAnim(e, 2);
    G.castSfx('push', e.x, e.y);
    yield 0.35;
    a = G.ang(b.x, b.y, t.x, t.y);
    // walk the path, bouncing off the arena edge
    const m = 22;
    const pts = [[round(b.x), round(b.y)]];
    let [x, y] = [b.x, b.y];
    let vx = cos(a);
    let vy = sin(a);
    let left = 520 + D.ph * 80;
    for (let k = 0; k < 4 && left > 0; k++) {
      const tx = vx > 0 ? (A.x1 - m - x) / vx : vx < 0 ? (A.x0 + m - x) / vx : 1e9;
      const ty = vy > 0 ? (A.y1 - m - y) / vy : vy < 0 ? (A.y0 + m - y) / vy : 1e9;
      const s = min(tx, ty, left);
      x += vx * s;
      y += vy * s;
      left -= s;
      pts.push([round(x), round(y)]);
      if (s === tx) vx = -vx;
      if (s === ty) vy = -vy;
    }
    const s = 210 + D.ph * 15;
    const wait = 0.75;
    const life = wait + rollLen(pts) / s + 0.05;
    put('knellRoll', { pts, s, wait, r: 18, bid: b.id, crack: b.anim, life, src: 'a rolling bell' });
    G.setAnim(e, 5);
    let bounced = 0;
    yield* during(e, life, (e, d, u) => {
      const q = { pts };
      const [bx, by, f] = rollAt(q, max(0, u - wait) * s);
      b.x = bx;
      b.y = by;
      b.face = f;
      // each bounce off a wall rings it
      const k = pts.findIndex((p, i) => i && max(0, u - wait) * s < rollLen(pts.slice(0, i + 1)));
      if (k > 1 && k - 1 > bounced) {
        bounced = k - 1;
        G.castSfx('bell', bx, by);
        G.castFx('f4_shake', bx, by, { n: 4 });
      }
      if (u > 0.5) G.ai.strafe(e, d, 90, 160, 90);
    });
    G.setAnim(e, 0);
  };
  /** SIGNATURE. It hammers the bell with its claw: now the rings come from the bell, not from the crab */
  const sHammer = function* (e) {
    const D = e.data;
    const b = bellOf(e);
    if (!b) return yield* sScuttle(e);
    const side = e.x < b.x ? -1 : 1;
    yield* glide(e, b.x + side * 30, b.y, 0.55);
    e.face = -side;
    let gap = G.ang(b.x, b.y, nearest(e).x, nearest(e).y) + PI * 0.75;
    for (let i = 0; i < 4; i++) {
      G.setAnim(e, 2);
      yield 0.3;
      G.setAnim(e, 5);
      toll(b.x, b.y - 6, gap, 0.48, 0.6, D);
      G.castSfx('bell', b.x, b.y);
      G.castFx('f4_shake', b.x, b.y, { n: 4 });
      yield 0.45;
      gap += G.R.pick([-1, 1]) * G.R.range(1, 1.8);
    }
    G.setAnim(e, 0);
    yield 0.6;
  };

  boss('abyss_knell', {
    floor: 5,
    name: 'Old Knell',
    title: 'The Bell Beneath',
    hp: 1600,
    speed: 56,
    r: 20,
    color: '#d8945a',
    sh: 22,
    sayY: 34,
    light: 80,
    kids: ['abyss_knell_bell'],
    touch: e => ([1, 3, 6, 7, 9].includes(e.anim) ? 0 : 1),
    hurt,
    *prowl(e, t) {
      // sideways, always: it keeps you on its flank
      yield* during(e, t, (e, d) => {
        const q = nearest(e);
        const dx = q.x - e.x;
        const want = abs(dx) < 110 ? -Math.sign(dx || 1) : abs(dx) > 170 ? Math.sign(dx) : 0;
        G.ai.go(e, want ? (want > 0 ? 0 : PI) : q.y > e.y ? PI / 2 : -PI / 2, soft(e) ? 120 : 64, d);
        e.face = dx > 0 ? 1 : -1;
      });
    },
    draw(c, e, o) {
      if (e.anim === 6) {
        // a mound of silt moving under the floor
        const w = sin(e.t * 14);
        G.pen(c).ell(e.x, e.y + 6, 18, 6, 'rgba(0,0,0,.3)');
        G.pen(c).ell(e.x, e.y + 3, 15 + w, 6, '#3a3424');
        G.pen(c).ell(e.x - 2, e.y + 1, 10, 4, '#5a4a34');
        if (G.frame % 3 === 0) G.part({ x: e.x + rf(-12, 12), y: e.y, vy: -24, life: 0.4, col: '#8a7a5a', size: 2 });
        return;
      }
      let lift = 0;
      if (e.anim === 7) {
        const u = min(1, e.at / (e.aux || 1));
        lift = sin(u * PI) * 64;
        G.pen(c).ell(e.x, e.y + 14, 14 + u * 10, 4 + u * 2, 'rgba(0,0,0,.4)');
      }
      if (soft(e)) {
        G.draw(c, 'abyss_knell_soft', floor(e.t * 12) % 4, e.x, e.y - lift, o);
        dizzy(c, e, 26);
        return;
      }
      // every state has its own frames: the walk, the bell rocking shut, the claw shaking as it winds up, the snap and its follow-through
      let spr = 'abyss_knell';
      let f = floor(e.t * 8) % 4;
      if (e.anim === 3) {
        spr = 'abyss_knell_shut';
        f = floor(e.t * 5) % 2;
      } else if (e.anim === 2 || e.anim === 1) {
        spr = 'abyss_knell_wind';
        f = e.anim === 1 ? floor(e.t * 10) % 2 : min(1, floor(e.at * 3));
      } else if (e.anim === 5) {
        spr = 'abyss_knell_snap';
        f = e.at < 0.14 ? 0 : 1;
      } else if (e.anim === 7) {
        spr = 'abyss_knell_jump';
        f = 0;
      } else if (e.anim === 9) {
        spr = 'abyss_knell_daze';
        f = floor(e.t * 3) % 2;
      }
      G.glow(c, e.x, e.y, 46, '#6af0e0', 0.12);
      G.draw(c, spr, f, e.x + (e.anim === 3 ? sin(e.at * 70) * (e.at < 0.3) : 0), e.y - lift, o);
      if (e.anim === 1) ringLine(c, e.x, e.y - 10, 14 + ((e.at * 30) % 12), '#ffd08a', 0.6);
      dizzy(c, e, 36);
    },
    intro: e => arrive(e, COLS),
    *shift(e, ph) {
      yield* turn(e, COLS);
      if (ph < 2) return;
      // the bell splits off: from here the crab runs naked and the bell is a weapon
      let b = bellOf(e);
      if (!b) {
        b = G.spawnEnemy('abyss_knell_bell', e.x - e.face * 8, e.y, { room: e.room });
        if (b) b.spawnT = 0;
      }
      if (b) {
        G.setAnim(b, 1);
        b.face = e.face;
        e.data.bell = b.id;
      }
      e.aux2 = 1;
      e.x += e.face * 30;
      burst(e, ['#6af0e0', '#3f6f61', '#ffd08a'], 40, 160);
      G.castSfx('shatter', e.x, e.y);
      roar(e, '#ff9a6a', 180);
      yield 0.8;
    },
    phases: [
      [kSidle, kToll, kGrab, kBurrow],
      [kSidle, kToll, kDrop, kGrab, kBurrow],
      [sScuttle, sRoll, sHammer, kGrab, sRoll],
    ],
  });
}
