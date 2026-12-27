// The Thunderhead — boss: storm_bird.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const INV = 16;
  const { sin, cos, abs, floor, round, min, max, hypot, atan2 } = Math;
  const kit = G.kits.floor5;
  const {
    kind,
    area,
    live,
    during,
    glide,
    phase,
    SET,
    put,
    segD,
    dots,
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
  const { rodsOf } = G.kits.storm;

  // ---------- BOSS: The Thunderbird. It nested in the rods when the storm was buried, and it has been hungry ever since.
  // On the ground it is a stalking heron. In the air it is a falling knife. Struck by its own lightning, it is both at once.

  const COLS = ['#ffe45a', '#5a4c8e', '#fff8d0'];
  // anims: 0 stalk, 1 roar, 2 wings raised, 3 talons stuck, 4 wings beat, 5 diving (aux = heading), 6 high above (shadow only),
  // 8 circling aloft, 9 staggered. aux2 > .5: in the air
  kind(
    'storm_quill',
    11,
    5,
    2,
    (px, f) => {
      px(0, 2, 9, 1, '#5a4c8e');
      px(1, 1, 7, 1, '#33295a');
      px(1, 3, 7, 1, '#261e44');
      px(0, 1, 1, 1, '#1b1530');
      px(8, 2, 3, 1, f ? '#fff8d0' : '#ffe45a');
      px(9, 1 + f, 1, 1, '#ffe45a');
    },
    { r: 2.4, orient: true, fps: 10 },
  );

  /** a lightning bolt drawn between two points, jittering every few frames */
  const bolt = (c, x0, y0, x1, y1, w, seed) => {
    const n = max(3, round(hypot(x1 - x0, y1 - y0) / 16));
    const a = atan2(y1 - y0, x1 - x0);
    const P = [[x0, y0]];
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const o = i === n ? 0 : ((G.hash(i + ':' + seed + ':' + floor(G.frame / 3)) % 100) / 100 - 0.5) * 16;
      P.push([x0 + (x1 - x0) * k - sin(a) * o, y0 + (y1 - y0) * k + cos(a) * o]);
    }
    for (const [col, sz, al] of [
      ['#ffb02a', w + 3, 0.3],
      ['#ffe45a', w, 1],
      ['#fff', max(1, w - 3), 1],
    ]) {
      c.globalAlpha = al;
      c.fillStyle = col;
      for (let i = 1; i < P.length; i++) dots(c, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 2, sz);
    }
    c.globalAlpha = 1;
  };
  /** an arc of lightning between two points: dotted while it gathers, then a live bolt */
  SET.birdArc = {
    hit: (q, p) => (q.t >= q.wait && segD(p.x, p.y - 3, q.x0, q.y0, q.x1, q.y1) < q.w / 2 + 3 ? 1 : 0),
    draw(c, q) {
      if (q.t < q.wait) {
        const k = q.t / q.wait;
        c.globalAlpha = 0.25 + 0.6 * k;
        c.fillStyle = k > 0.7 && G.frame % 4 < 2 ? '#fff8d0' : '#ffe45a';
        dots(c, q.x0, q.y0, q.x1, q.y1, 8 - floor(k * 3), 2, G.time * 30);
        c.globalAlpha = 1;
        return;
      }
      bolt(c, q.x0, q.y0, q.x1, q.y1, q.w, q.seed);
    },
    light: q => [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, q.t >= q.wait ? 40 : 12],
  };
  /** a wheel of lightning spokes around the bird. They turn one way, slow, stop, and turn back */
  const spokeA = (q, i) => {
    const u = max(0, q.t - q.wait);
    const turned = u < q.flip ? u : q.flip - (u - q.flip);
    return q.a0 + (i / q.n) * TAU + q.spin * turned;
  };
  SET.birdSpokes = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const dx = p.x - q.x;
      const dy = p.y - 3 - q.y;
      const d = hypot(dx, dy);
      if (d < 20 || d > q.R) return 0;
      const a = atan2(dy, dx);
      for (let i = 0; i < q.n; i++) if (abs(G.angDiff(spokeA(q, i), a)) * d < q.w / 2 + 3) return 1;
      return 0;
    },
    draw(c, q) {
      for (let i = 0; i < q.n; i++) {
        const a = spokeA(q, i);
        const [x0, y0] = [q.x + cos(a) * 20, q.y + sin(a) * 20];
        const [x1, y1] = [q.x + cos(a) * q.R, q.y + sin(a) * q.R];
        if (q.t < q.wait) {
          const k = q.t / q.wait;
          c.globalAlpha = 0.25 + 0.6 * k;
          c.fillStyle = '#ffe45a';
          dots(c, x0, y0, x1, y1, 8 - floor(k * 3), 2, G.time * 30);
          c.globalAlpha = 1;
        } else bolt(c, x0, y0, x1, y1, q.w, i);
      }
      // the turn back: the wheel slows and its hub flickers white
      const u = q.t - q.wait;
      if (u > q.flip - 0.6 && u < q.flip + 0.3) ringLine(c, q.x, q.y, 18 + sin(q.t * 40) * 2, '#fff8d0', 0.8, 2);
    },
    light: q => [q.x, q.y, 70],
  };

  // feathers flung out around it: they hang in the air for a breath, then all fly at once
  const quills = (L, b) => {
    const k = G.scale().shotSpeed;
    G.cast('storm_quills', { ...b, s: G.r2(b.s * k), max: G.r2(b.max * k) }, L.map(G.r2));
  };
  G.rpc.storm_quills = (b, L) => {
    if (b.sfx) G.sfx(b.sfx, L[0], L[1]);
    for (let i = 0; i + 2 < L.length; i += 3) G.rpc.shot('e', { ...b, sfx: null, x: L[i], y: L[i + 1], a: L[i + 2] });
  };
  const quillBase = { k: 'storm_quill', s: 50, acc: 280, min: 50, max: 230, dmg: 1, src: 'a storm-feather' };

  const aloft = e => e.aux2 > 0.5;
  /** when it is struck (phase three) every time it hits the floor the charge goes out of it as a ring of bolts */
  const discharge = (e, D) => {
    if (D.ph < 2) return;
    const gapA = G.ang(e.x, e.y, nearest(e).x, nearest(e).y) + PI;
    G.pat('ring', {
      n: 16,
      k: 'storm_bolt',
      x: e.x,
      y: e.y,
      a: rf(0, 1),
      s: 90,
      gap: [gapA, 0.45],
      sfx: 'zap',
      src: 'its spent charge',
    });
  };
  const rise = function* (e) {
    if (aloft(e)) return;
    G.setAnim(e, 2);
    G.castSfx('wind', e.x, e.y);
    yield 0.35;
    e.aux2 = 1;
    G.setAnim(e, 8);
  };
  const land = function* (e) {
    if (!aloft(e)) return;
    e.aux2 = 0;
    G.setAnim(e, 0);
    stomp(e, 4);
    yield 0.25;
  };
  /** from the edge, through you, to the far edge */
  const edgeFrom = (A, x, y, a, m = 28) => {
    const vx = cos(a);
    const vy = sin(a);
    const tx = vx > 0 ? (A.x1 - m - x) / vx : vx < 0 ? (A.x0 + m - x) / vx : 1e9;
    const ty = vy > 0 ? (A.y1 - m - y) / vy : vy < 0 ? (A.y0 + m - y) / vy : 1e9;
    const s = max(0, min(tx, ty));
    return [x + vx * s, y + vy * s];
  };

  /** on the ground: three long-legged lunges, each ending in a stab of the copper beak */
  const tStalk = function* (e) {
    yield* land(e);
    const D = e.data;
    for (let i = 0; i < 3; i++) {
      const t = nearest(e);
      const a = G.ang(e.x, e.y, t.x, t.y);
      const L = min(150, G.dist(e.x, e.y, t.x, t.y));
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 0);
      lane(e, a, L + 30, 26, i ? 0.45 : 0.6);
      yield i ? 0.45 : 0.6;
      yield* rush(e, a, max(10, L - 34), 310 + D.ph * 20);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 58,
        arc: 0.9,
        delay: 0.45,
        active: 0.12,
        dmg: 1,
        style: 'slash',
        color: '#ffe45a',
        src: 'a copper beak',
        sfx: 'slash',
      });
      yield 0.6;
    }
  };
  /** SIGNATURE. It climbs out of sight, then falls along a line through you. The air it tore keeps crackling behind it */
  const tDive = function* (e) {
    const D = e.data;
    const A = area(e);
    yield* rise(e);
    const n = [1, 2, 3][D.ph];
    for (let i = 0; i < n; i++) {
      G.castSfx('wind', e.x, e.y);
      e.flags |= HID | INV;
      G.setAnim(e, 6);
      yield i ? 0.25 : 0.45;
      const t = G.R.pick(live().length ? live() : [nearest(e)]);
      const a = G.R.pick([0, PI]) + G.R.range(-0.55, 0.55);
      const [sx, sy] = edgeFrom(A, t.x, t.y, a + PI);
      const [ex, ey] = edgeFrom(A, t.x, t.y, a);
      const L = hypot(ex - sx, ey - sy);
      e.x = sx;
      e.y = sy;
      e.face = cos(a) > 0 ? 1 : -1;
      lane(e, a, L, 32, 0.75);
      G.castSfx('laserCharge', sx, sy);
      yield 0.75;
      e.flags &= ~(HID | INV);
      e.aux = a;
      G.setAnim(e, 5);
      let g = 0;
      const pts = [];
      yield* rush(e, a, L, 560, (d, gone) => {
        if (gone - g > 34) {
          g = gone;
          pts.push([round(e.x), round(e.y)]);
        }
      });
      pts.forEach(([x, y], j) =>
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 15 + D.ph * 2,
          delay: 0.5 + j * 0.04,
          active: 0.12,
          dmg: 1,
          style: 'blast',
          color: '#ffe45a',
          src: 'torn air',
          sfx: j % 3 ? null : 'zap',
        }),
      );
      // struck: the line it fell along stays live a while
      if (D.ph >= 2) {
        put('birdArc', {
          x0: round(sx),
          y0: round(sy),
          x1: round(e.x),
          y1: round(e.y),
          w: 7,
          wait: 0.9,
          life: 3.1,
          seed: i,
          src: 'a scar of lightning',
        });
      }
    }
    // in the first phase it skids to a stop and stands blown, wings out: that is the time to hit it
    if (D.ph === 0) {
      e.aux2 = 0;
      G.setAnim(e, 4);
      stomp(e, 5);
      yield 1.1;
      G.setAnim(e, 0);
    } else {
      G.setAnim(e, 8);
      yield 0.4;
    }
  };
  /** SIGNATURE. Wingbeats: each one throws out a fan of feathers that hang in the air, then all of them fly at once */
  const tGust = function* (e) {
    const D = e.data;
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    e.face = cos(a) > 0 ? 1 : -1;
    const waves = 2 + D.ph;
    const n = 7 + D.ph * 2;
    const arc = 1.5;
    for (let w = 0; w < waves; w++) {
      G.setAnim(e, 2);
      G.castSfx('wind', e.x, e.y);
      yield 0.3;
      G.setAnim(e, 4);
      const off = w % 2 ? arc / (2 * (n - 1)) : 0;
      const one = [];
      for (let i = 0; i < n; i++) {
        const b = a - arc / 2 + (arc * i) / (n - 1) + off;
        const r = 30 + w * 12;
        one.push(e.x + cos(b) * r, e.y - 6 + sin(b) * r, b);
      }
      // all the waves let go together, a beat after the last one lands
      quills(one, { ...quillBase, delay: 0.75 + (waves - 1 - w) * 0.35, sfx: 'eshoot2' });
      yield 0.35;
    }
    yield 0.6;
    G.setAnim(e, aloft(e) ? 8 : 0);
    yield 0.3;
  };
  /** SIGNATURE. It calls the lightning down where you are going, and the bolts remember each other: they arc, one to the next */
  const tCall = function* (e) {
    const D = e.data;
    const A = area(e);
    G.setAnim(e, 2);
    G.castSfx('laserCharge', e.x, e.y);
    G.castFx('f4_ring', e.x, e.y, { b: 60, col: '#ffe45a', size: 2 });
    yield 0.45;
    const ps = live().length ? live() : [nearest(e)];
    const hits = [];
    const waves = 4 + D.ph;
    for (let w = 0; w < waves; w++) {
      const p = ps[w % ps.length];
      const [x, y] = inA(A, p.x + (p.vx || 0) * 0.3, p.y + (p.vy || 0) * 0.3, 22);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(x),
        y: round(y),
        r: 26,
        delay: 0.7,
        active: 0.12,
        dmg: 1,
        style: 'blast',
        color: '#ffe45a',
        src: 'a called bolt',
        sfx: 'zap',
      });
      hits.push([round(x), round(y)]);
      G.setAnim(e, w % 2 ? 2 : 4);
      yield 0.5;
    }
    yield 0.25;
    // the chain: each struck spot arcs to the next
    for (let i = 0; i + 1 < hits.length; i++) {
      const [x0, y0] = hits[i];
      const [x1, y1] = hits[i + 1];
      if (hypot(x1 - x0, y1 - y0) < 20) continue;
      put('birdArc', { x0, y0, x1, y1, w: 7, wait: 0.75, life: 1.1, seed: i, src: 'arcing lightning' });
    }
    // later, the rods in the corners join in: two live wires across the room
    if (D.ph >= 1) {
      const R = rodsOf(A).map(([x, y]) => [x, y - 22]);
      const pairs = G.R.pick([
        [
          [0, 1],
          [3, 2],
        ],
        [
          [0, 3],
          [1, 2],
        ],
      ]);
      for (const [i, j] of pairs) {
        put('birdArc', {
          x0: R[i][0],
          y0: R[i][1],
          x1: R[j][0],
          y1: R[j][1],
          w: 8,
          wait: 1,
          life: 2.6,
          seed: 10 + i,
          src: 'a live rod',
        });
      }
      G.castSfx('laserCharge', A.cx, A.cy);
    }
    G.setAnim(e, 1);
    yield 0.9;
    G.setAnim(e, aloft(e) ? 8 : 0);
  };
  /** SIGNATURE. Its shadow hunts you from high up, then it drops straight down. Its talons bite into the grating and stick */
  const tStoop = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = D.ph >= 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      yield* rise(e);
      G.castSfx('wind', e.x, e.y);
      e.flags |= HID | INV;
      G.setAnim(e, 6);
      const t = G.R.pick(live().length ? live() : [nearest(e)]);
      yield* during(e, 1.05, (e, d) => {
        if (G.dist(e.x, e.y, t.x, t.y) > 4) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), 200, d);
      });
      const [x, y] = inA(A, e.x, e.y, 30);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(x),
        y: round(y),
        r: 36,
        delay: 0.65,
        active: 0.14,
        dmg: 2,
        style: 'blast',
        color: '#ffe45a',
        src: 'the Thunderbird, from above',
        sfx: 'explode',
      });
      yield 0.5;
      e.x = x;
      e.y = y;
      e.flags &= ~(HID | INV);
      e.aux = PI / 2;
      G.setAnim(e, 5);
      yield 0.15;
      e.aux2 = 0;
      stomp(e, 10);
      discharge(e, D);
      G.setAnim(e, 3);
      D.stuck = 1;
      yield 1.7 - D.ph * 0.25;
      D.stuck = 0;
    }
    G.setAnim(e, 0);
  };
  /** SIGNATURE. A low pass at whoever is closest. Caught, you are carried off across the room until somebody makes it let go */
  const tSnatch = function* (e) {
    const D = e.data;
    const A = area(e);
    yield* rise(e);
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    const L = min(280, G.dist(e.x, e.y, t.x, t.y) + 20);
    e.face = cos(a) > 0 ? 1 : -1;
    lane(e, a, L, 30, 0.65);
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.65;
    e.aux = a;
    G.setAnim(e, 5);
    yield* rush(e, a, L, 430);
    G.setAnim(e, 8);
    // carried toward the far side of the room, over the gratings
    D.carry = [A.cx * 2 - e.x, A.cy * 2 - e.y];
    const r = yield* grab(e, {
      p: nearest(e),
      x: e.x,
      y: e.y + 6,
      r: 30,
      secs: 2.3,
      need: 0.02,
      ox: 0,
      oy: 18,
      src: "the Thunderbird's talons",
      hint: 'SNATCHED! Hit it to break free',
    });
    D.carry = null;
    if (r < 0) {
      // made to let go: it tumbles out of the air
      e.aux2 = 0;
      stagger.storm_bird(e, 2.6);
      yield 0;
      return;
    }
    yield r ? 0.4 : 0.2;
  };
  /** SIGNATURE (struck). It lands in the middle and turns a wheel of lightning around itself, flinging feathers between the spokes */
  const tSpokes = function* (e) {
    const A = area(e);
    if (!aloft(e)) yield* rise(e);
    yield* glide(e, A.cx, A.cy, 0.7);
    e.aux2 = 0;
    stomp(e, 6);
    G.setAnim(e, 4);
    const wait = 0.95;
    const flip = 2.2;
    put('birdSpokes', {
      x: round(e.x),
      y: round(e.y - 6),
      n: 4,
      a0: G.R.range(0, TAU),
      spin: G.R.pick([-1, 1]) * 0.62,
      R: round(hypot(A.w, A.h) / 2 + 20),
      w: 9,
      wait,
      flip,
      life: wait + flip * 2,
      src: 'the wheel of lightning',
    });
    G.castSfx('laserCharge', e.x, e.y);
    yield wait;
    for (let k = 0; k < 3; k++) {
      G.setAnim(e, k % 2 ? 2 : 4);
      const one = [];
      const a0 = rf(0, TAU);
      for (let i = 0; i < 10; i++) {
        const b = a0 + (i / 10) * TAU;
        one.push(e.x + cos(b) * 34, e.y - 6 + sin(b) * 34, b);
      }
      quills(one, { ...quillBase, delay: 0.6, sfx: 'eshoot2' });
      yield 1.35;
    }
    yield 0.2;
    G.setAnim(e, 1);
    yield 0.6;
  };

  boss('storm_bird', {
    floor: 5,
    name: 'The Thunderbird',
    title: 'Wings of the Buried Storm',
    hp: 1650,
    speed: 70,
    r: 18,
    color: '#ffe45a',
    sh: 22,
    sayY: 44,
    light: 90,
    touch: e => ([0, 5].includes(e.anim) ? 1 : 0),
    hurt: (e, dmg) => (e.data.stuck ? dmg * 1.35 : aloft(e) ? dmg * 0.8 : dmg),
    reset(e) {
      e.aux2 = 0;
      e.data.stuck = 0;
      e.data.carry = null;
    },
    tick(e, dt) {
      // with somebody in its talons it makes for the far side of the room
      const D = e.data;
      if (D.carry && D.holding) {
        const [x, y] = D.carry;
        if (G.dist(e.x, e.y, x, y) > 8) G.ai.go(e, G.ang(e.x, e.y, x, y), 120, dt);
      }
    },
    *prowl(e, t) {
      if (e.data.ph === 0) {
        yield* land(e);
        G.setAnim(e, 0);
        yield* stroll(e, t, 70, 90, 160);
        return;
      }
      // from the second phase on it lives in the air, circling
      if (!aloft(e)) yield* rise(e);
      G.setAnim(e, 8);
      yield* stroll(e, t, 130, 110, 190);
    },
    draw(c, e, o) {
      const ph = phase(e);
      if (e.anim === 6) {
        // high above: only its shadow, wings and all
        const p = G.pen(c);
        const k = 0.9 + sin(e.t * 6) * 0.1;
        p.ell(e.x, e.y + 8, 10, 5, 'rgba(0,0,0,.4)');
        p.ell(e.x - 18 * k, e.y + 6, 15 * k, 4, 'rgba(0,0,0,.32)');
        p.ell(e.x + 18 * k, e.y + 6, 15 * k, 4, 'rgba(0,0,0,.32)');
        return;
      }
      const air = aloft(e) || e.anim === 5 || e.anim === 8;
      G.pen(c).ell(e.x, e.y + (air ? 30 : 17), air ? 20 : 17, air ? 5 : 4, 'rgba(0,0,0,.33)');
      G.glow(c, e.x, e.y, 54, '#ffe45a', ph >= 2 ? 0.2 : 0.1);
      if (e.anim === 5) {
        const a = e.aux;
        const left = cos(a) < 0;
        G.draw(c, 'storm_bird_dive', floor(e.t * 12) % 2, e.x, e.y, { rot: left ? a - PI : a, flip: left });
      } else if (e.anim === 8) {
        G.draw(c, 'storm_bird_fly', floor(e.t * 9) % 4, e.x, e.y, o);
      } else if ([1, 2, 3, 4].includes(e.anim)) {
        const f = e.anim === 3 ? floor(e.t * 16) % 2 : e.anim === 4 ? 1 : 0;
        G.draw(c, 'storm_bird_up', f, e.x, e.y, o);
        if (e.anim === 3 && G.frame % 3 === 0) {
          G.part({ x: e.x + rf(-10, 10), y: e.y + 16, vy: -30, life: 0.35, col: '#ffa86a', size: 2 });
        }
      } else {
        G.draw(c, 'storm_bird', e.anim === 9 ? 0 : floor(e.t * 7) % 4, e.x, e.y, o);
      }
      if (e.anim === 1) ringLine(c, e.x, e.y - 12, 16 + ((e.at * 30) % 14), '#fff8d0', 0.6);
      // struck: the charge crawls over it
      if (ph >= 2 && G.frame % 3 === 0) {
        G.part({ x: e.x + rf(-26, 26), y: e.y + rf(-24, 10), vy: -20, life: 0.25, col: G.R.pick(COLS), size: 2 });
      }
      dizzy(c, e, 44);
    },
    intro: e => arrive(e, COLS),
    *shift(e, ph) {
      yield* turn(e, COLS);
      if (ph === 1) {
        // it takes to the air, and the rods in the corners wake
        G.castSfx('wind', e.x, e.y);
        e.aux2 = 1;
        G.setAnim(e, 8);
        yield 0.5;
        return;
      }
      // its own lightning finds it: from here it is charged, and everything it does leaves some behind
      const A = area(e);
      put('birdArc', {
        x0: round(e.x),
        y0: round(A.y0),
        x1: round(e.x),
        y1: round(e.y - 10),
        w: 10,
        wait: 0.6,
        life: 0.9,
        seed: 99,
        src: 'its own lightning',
      });
      yield 0.6;
      G.castSfx('explode', e.x, e.y);
      burst(e, COLS, 50, 190);
      roar(e, '#ffe45a', 220);
      yield 0.8;
    },
    phases: [
      [tStalk, tDive, tGust, tCall],
      [tDive, tStoop, tSnatch, tCall, tGust],
      [tDive, tStoop, tSpokes, tCall, tSnatch],
    ],
  });
}
