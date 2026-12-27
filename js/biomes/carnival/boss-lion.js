// The Last Carnival — boss: carnival_lion.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const { sin, cos, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor6;
  const {
    kind,
    area,
    live,
    during,
    glide,
    phase,
    SET,
    put,
    dots,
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
    stroll,
  } = kit;

  // ---------- BOSS: Sawdust, the lion that ate its tamer. It still knows the act: the pounce, the hoops, the roar.
  // Nobody tells it when to stop any more. Later the hoops catch, and then the tent does.

  const COLS = ['#ff7a1a', '#ffc83a', '#d8303a'];
  const FIRE = ['#7a1a10', '#c8381a', '#ff7a1a', '#ffc83a', '#fff0a0'];
  // anims: 0 prowl, 1 roar, 2 crouched to spring, 4 roar (turning), 5 in the air (aux = seconds aloft), 9 staggered
  kind(
    'carnival_ember',
    7,
    7,
    2,
    (px, f) => {
      px.disc(3.5, 3.5, 3, '#c8381a');
      px.disc(3.5, 3.5, 2, '#ffc83a');
      px(3, 2 + f, 1, 1, '#fff0a0');
    },
    { r: 2.6, fps: 8 },
  );

  /** a hoop on its stand. It lasts the whole fight; struck or rolled, it is only ever moved */
  G.enemies.carnival_hoop = {
    name: 'Burning Hoop',
    floor: 6,
    hp: 9999,
    speed: 0,
    r: 12,
    cost: 99,
    fly: true,
    heavy: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    color: '#ffc83a',
    immune: ['burn', 'poison', 'stun', 'slow'],
    init(e) {
      e.flags |= HID;
    },
    onHurt: () => 0,
    think() {},
    draw(c, e) {
      if (kit.sets.some(q => q.k === 'lionRoll' && q.hid === e.id)) return;
      G.pen(c).ell(e.x, e.y + 7, 9, 3, 'rgba(0,0,0,.35)');
      if (e.anim) G.glow(c, e.x, e.y - 14, 34, '#ff7a1a', 0.22);
      G.draw(c, 'carnival_hoop', e.anim ? 1 + (floor(e.t * 10) % 3) : 0, e.x, e.y);
    },
  };
  const HOOP = 'carnival_hoop';
  /** the three hoops, set out the first time they are needed */
  const hoopsOf = e => {
    const D = e.data;
    let L = (D.hoops || []).map(id => G.enemy(id)).filter(h => h && !h.dead);
    if (L.length === 3) return L;
    for (const h of L) G.killEnemy(h, 0, true);
    const A = area(e);
    L = [
      [A.cx - A.w * 0.28, A.cy - A.h * 0.2],
      [A.cx + A.w * 0.28, A.cy - A.h * 0.2],
      [A.cx, A.cy + A.h * 0.26],
    ]
      .map(([x, y]) => G.spawnEnemy(HOOP, round(x), round(y), { room: e.room }))
      .filter(Boolean);
    for (const h of L) {
      h.spawnT = 0;
      if (D.ph > 0) G.setAnim(h, 1);
    }
    D.hoops = L.map(h => h.id);
    return L;
  };

  /** a patch of burning sawdust */
  SET.lionFire = {
    hit: (q, p) => (q.t >= q.wait && hypot(p.x - q.x, p.y - q.y) < q.r ? 1 : 0),
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      const fade = min(1, (q.life - q.t) / 0.5);
      if (q.t < q.wait) {
        c.globalAlpha = 0.3 + 0.4 * k;
        G.pen(c).ell(q.x, q.y, q.r * k, q.r * 0.5 * k, '#5a1a10');
        c.globalAlpha = 1;
        return;
      }
      c.globalAlpha = 0.55 * fade;
      G.pen(c).ell(q.x, q.y, q.r, q.r * 0.5, '#3a0c08');
      c.globalAlpha = fade;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + q.t * 0.7;
        const d = q.r * (0.35 + ((i * 37) % 10) / 16);
        const x = round(q.x + cos(a) * d);
        const y = round(q.y + sin(a) * d * 0.5);
        const h = 3 + ((i + floor(q.t * 12)) % 4);
        for (let j = 0; j < h; j++) {
          c.fillStyle = FIRE[min(4, 1 + j)];
          c.fillRect(x, y - j * 2, 2, 2);
        }
      }
      c.globalAlpha = 1;
    },
    light: q => [q.x, q.y, q.t >= q.wait ? q.r + 14 : 6],
  };
  /** the route it is about to run through its hoops: dotted, getting brighter */
  SET.lionPath = {
    draw(c, q) {
      c.fillStyle = '#ffc83a';
      for (let i = 0; i + 1 < q.pts.length; i++) {
        c.globalAlpha = q.t < q.at[i] ? 0.18 : max(0, 0.75 - (q.t - q.at[i]) * 2);
        const [x0, y0] = q.pts[i];
        const [x1, y1] = q.pts[i + 1];
        dots(c, x0, y0, x1, y1, 7, 2, G.time * 40);
      }
      c.globalAlpha = 1;
    },
  };
  /** a burning hoop bowled across the ring, bouncing off the walls. The path is worked out on the host and sent once */
  const rollAt = (q, d) => {
    let left = d;
    for (let i = 0; i + 1 < q.pts.length; i++) {
      const [x0, y0] = q.pts[i];
      const [x1, y1] = q.pts[i + 1];
      const L = hypot(x1 - x0, y1 - y0);
      if (left <= L || i + 2 === q.pts.length) {
        const u = L ? min(1, left / L) : 1;
        return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
      }
      left -= L;
    }
    return q.pts[0];
  };
  const pathLen = pts => pts.slice(1).reduce((s, [x, y], i) => s + hypot(x - pts[i][0], y - pts[i][1]), 0);
  SET.lionRoll = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const [x, y] = rollAt(q, (q.t - q.wait) * q.s);
      return hypot(p.x - x, p.y - 3 - y) < q.r ? 1 : 0;
    },
    draw(c, q) {
      const d = max(0, q.t - q.wait) * q.s;
      if (q.t < q.wait) {
        c.fillStyle = '#ff7a1a';
        c.globalAlpha = 0.2 + 0.5 * (q.t / q.wait);
        for (let s = 0; s < pathLen(q.pts); s += 9) {
          const [x, y] = rollAt(q, s);
          G.dot(c, round(x) - 1, round(y) - 1, 3);
        }
        c.globalAlpha = 1;
      }
      const [x, y] = rollAt(q, d);
      G.pen(c).ell(x, y + 14, 10, 3, 'rgba(0,0,0,.35)');
      G.glow(c, x, y, 34, '#ff7a1a', 0.25);
      G.draw(c, 'carnival_hoop_roll', floor(q.t * 10) % 2, x, y);
      if (q.t > q.wait && G.frame % 2 === 0) {
        G.part({ x: x + rf(-6, 6), y: y + 12, vy: -30, life: 0.4, col: G.R.pick(FIRE.slice(1)), size: 2 });
      }
    },
    light: q => {
      const [x, y] = rollAt(q, max(0, q.t - q.wait) * q.s);
      return [x, y, 40];
    },
  };
  /** the big top burns: a ring of fire closes in from the walls, then holds */
  const wallR = (q, t) => {
    const u = G.clamp((t - q.wait) / q.close, 0, 1);
    return q.R0 + (q.R1 - q.R0) * u * u * (3 - 2 * u);
  };
  SET.lionWall = {
    hit: (q, p) => (q.t >= q.wait && hypot(p.x - q.x, p.y - 3 - q.y) > wallR(q, q.t) - 4 ? 1 : 0),
    draw(c, q) {
      const R = wallR(q, q.t);
      const fade = min(1, (q.life - q.t) / 0.6);
      if (q.t < q.wait) {
        // where it will stop, then where it starts
        c.globalAlpha = 0.25 + 0.4 * (q.t / q.wait);
        c.fillStyle = '#ffc83a';
        for (let i = 0; i < 90; i++) {
          const a = (i / 90) * TAU + q.t * 0.4;
          G.dot(c, round(q.x + cos(a) * q.R1), round(q.y + sin(a) * q.R1), 2);
        }
        c.globalAlpha = 1;
      }
      const n = max(40, floor((R * TAU) / 7));
      c.globalAlpha = (q.t < q.wait ? 0.35 : 1) * fade;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const x = round(q.x + cos(a) * R);
        const y = round(q.y + sin(a) * R);
        const h = 2 + ((i * 7 + floor(q.t * 14)) % 5);
        for (let j = 0; j < h; j++) {
          c.fillStyle = FIRE[min(4, j)];
          c.fillRect(x, y - j * 2, 2, 2);
        }
        // the far side of the flames: smoke and char
        c.fillStyle = '#2a0c08';
        c.fillRect(round(q.x + cos(a) * (R + 6)), round(q.y + sin(a) * (R + 6)), 3, 3);
      }
      c.globalAlpha = 1;
    },
  };

  const fire = (x, y, r, life = 3) =>
    put('lionFire', { x: round(x), y: round(y), r, wait: 0.5, life, src: 'burning sawdust' });
  const embers = (x, y, n, a, s = 70, gap = null) =>
    G.pat('ring', { n, k: 'carnival_ember', x, y, a, s, gap, sfx: 'fire', src: 'flying embers' });
  /** a leap at speed s to (x,y). It cannot be steered once it is off the ground */
  const leap = function* (e, x, y, s, each) {
    const a = G.ang(e.x, e.y, x, y);
    const L = hypot(x - e.x, y - e.y);
    e.face = cos(a) > 0 ? 1 : -1;
    e.aux = max(0.2, L / s);
    G.setAnim(e, 5);
    G.castSfx('dash', e.x, e.y);
    yield* rush(e, a, L, s, each);
  };

  /** SIGNATURE. It flattens itself, rump up, and springs: all its weight along one line */
  const sPounce = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = [2, 3, 4][D.ph];
    for (let i = 0; i < n; i++) {
      const t = nearest(e);
      const [tx, ty] = inA(A, t.x, t.y, 26);
      const a = G.ang(e.x, e.y, tx, ty);
      const L = min(240, G.dist(e.x, e.y, tx, ty) + 24);
      const [x, y] = inA(A, e.x + cos(a) * L, e.y + sin(a) * L, 26);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 2);
      lane(e, a, hypot(x - e.x, y - e.y), 34, i ? 0.5 : 0.65);
      yield i ? 0.5 : 0.65;
      yield* leap(e, x, y, 430);
      G.setAnim(e, 0);
      stomp(e, 5);
      if (D.ph >= 1) fire(e.x, e.y, 24);
      yield 0.3;
    }
    // winded: it stands and pants a moment
    yield 0.7;
  };
  /** close in, then two swipes of a paw the size of a shovel */
  const sSwipe = function* (e) {
    const D = e.data;
    yield* during(e, 0.9, (e, d) => G.ai.chase(e, d, 120 + D.ph * 15));
    for (let i = 0; i < 2 + (D.ph > 1 ? 1 : 0); i++) {
      const t = nearest(e);
      const a = G.ang(e.x, e.y, t.x, t.y);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 2);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 66,
        arc: 1.5,
        delay: 0.5,
        active: 0.12,
        dmg: 1,
        style: 'slash',
        color: '#ff7a1a',
        src: 'a paw like a shovel',
        sfx: 'heavySlash',
      });
      yield 0.5;
      G.setAnim(e, 0);
      yield* rush(e, a, 26, 260);
      yield 0.25;
    }
  };
  /** SIGNATURE. The old act: it runs the hoops, one after another. Each hoop it goes through flares out.
   *  Its route is set before it starts: stand off the line and hurt it while it runs, and it clips a hoop and goes down */
  const sHoops = function* (e) {
    const D = e.data;
    const A = area(e);
    const L = G.R.shuffle(hoopsOf(e).slice());
    if (!L.length) return yield* sPounce(e);
    // through each hoop and 46 px out the other side
    const pts = [[round(e.x), round(e.y)]];
    let [x, y] = [e.x, e.y];
    for (const h of L) {
      const a = G.ang(x, y, h.x, h.y - 10);
      [x, y] = inA(A, h.x + cos(a) * 46, h.y - 10 + sin(a) * 46, 26);
      pts.push([round(x), round(y)]);
    }
    const s = 360 + D.ph * 30;
    const at = [];
    let t = 1;
    for (let i = 0; i + 1 < pts.length; i++) {
      at.push(round(t * 100) / 100);
      t += hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / s + 0.55;
    }
    put('lionPath', { pts, at, life: t + 0.4 });
    G.setAnim(e, 1);
    G.castSfx('bossRoar', e.x, e.y);
    yield 0.45;
    D.wound = 0;
    for (let i = 0; i < L.length; i++) {
      const h = L[i];
      const [nx, ny] = pts[i + 1];
      G.setAnim(e, 2);
      lane(e, G.ang(e.x, e.y, nx, ny), hypot(nx - e.x, ny - e.y), 30, 0.55);
      yield 0.55;
      let flared = false;
      yield* leap(e, nx, ny, s, () => {
        if (!flared && G.dist(e.x, e.y, h.x, h.y - 10) < 14) {
          flared = true;
          G.setAnim(h, 1);
          G.castFx('f4_burst', h.x, h.y - 14, { n: 20, cols: FIRE, sp: 110, size: 2 });
          embers(h.x, h.y - 10, 10 + D.ph * 3, rf(0, 1), 64 + D.ph * 8);
        }
      });
      G.setAnim(e, 0);
      stomp(e, 4);
      if (D.ph >= 1) fire(e.x, e.y, 22, 2.4);
      // hurt it badly enough while it runs the act, and it misses its footing
      if (D.wound > e.maxHp * 0.045) {
        G.castSfx('clink', e.x, e.y);
        stagger.carnival_lion(e, 2.8);
        yield 0;
        return;
      }
    }
    G.setAnim(e, 0);
    yield 0.5;
  };
  /** SIGNATURE. It rears and roars: a spray of sparks, and the rigging overhead lets go of its sandbags */
  const sRoar = function* (e) {
    const D = e.data;
    const A = area(e);
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    e.face = cos(a) > 0 ? 1 : -1;
    G.setAnim(e, 2);
    yield 0.4;
    G.setAnim(e, 1);
    roar(e, '#ff7a1a', 160);
    for (let w = 0; w < 3; w++) {
      G.pat('fan', {
        n: 7 + D.ph,
        arc: 1.3,
        k: 'carnival_ember',
        x: e.x + e.face * 20,
        y: e.y - 10,
        a: a + (w - 1) * 0.12,
        s: 110 + w * 15,
        sfx: 'fireball',
        src: 'a roar full of sparks',
      });
      yield 0.25;
    }
    // things fall: a sandbag over each of you, and more besides
    const spots = live().map(p => inA(A, p.x, p.y, 22));
    for (let i = 0; i < 4 + D.ph * 2; i++) spots.push([rf(A.x0 + 30, A.x1 - 30), rf(A.y0 + 30, A.y1 - 30)]);
    for (const [x, y] of spots) {
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(x),
        y: round(y),
        r: 22,
        delay: 0.85 + rf(0, 0.4),
        active: 0.12,
        dmg: 1,
        style: 'blast',
        color: D.ph >= 2 ? '#ff7a1a' : '#c8a070',
        src: D.ph >= 2 ? 'burning rigging' : 'a falling sandbag',
        sfx: 'stomp',
      });
    }
    yield 1.4;
    G.setAnim(e, 0);
  };
  /** SIGNATURE. It bats a burning hoop off its stand, and the hoop goes rolling round the ring, bouncing off the walls */
  const sRoll = function* (e) {
    const D = e.data;
    const A = area(e);
    const H = hoopsOf(e);
    if (!H.length) return yield* sPounce(e);
    const h = H.reduce((b, q) => (G.dist(e.x, e.y, q.x, q.y) < G.dist(e.x, e.y, b.x, b.y) ? q : b));
    const t = nearest(e);
    let a = G.ang(h.x, h.y, t.x, t.y);
    yield* glide(e, h.x - cos(a) * 34, h.y - sin(a) * 22, 0.6);
    e.face = h.x > e.x ? 1 : -1;
    G.setAnim(e, 2);
    yield 0.3;
    a = G.ang(h.x, h.y, t.x, t.y);
    const m = 20;
    const pts = [[round(h.x), round(h.y - 12)]];
    let [x, y] = [h.x, h.y - 12];
    let vx = cos(a);
    let vy = sin(a);
    let left = 600 + D.ph * 120;
    for (let k = 0; k < 5 && left > 0; k++) {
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
    const s = 230 + D.ph * 20;
    const wait = 0.7;
    const life = wait + pathLen(pts) / s + 0.05;
    G.setAnim(h, 1);
    put('lionRoll', { pts, s, wait, r: 14, hid: h.id, life, src: 'a rolling hoop of fire' });
    G.setAnim(e, 0);
    G.castSfx('push', e.x, e.y);
    yield* during(e, life, (e, d) => G.ai.strafe(e, d, 100, 170, 100));
    // the hoop comes to rest where it stopped, still burning
    const [ex, ey] = pts[pts.length - 1];
    h.x = ex;
    h.y = ey + 12;
    if (D.ph >= 2) fire(h.x, h.y, 26, 2.6);
  };
  /** SIGNATURE (third phase). The tent is on fire: a ring of flame closes in from the walls and holds, and it hunts you inside it */
  const sBigTop = function* (e) {
    const A = area(e);
    G.setAnim(e, 8);
    yield* glide(e, A.cx, A.cy, 0.6);
    G.setAnim(e, 1);
    roar(e, '#ff7a1a', 220);
    const wait = 1.1;
    const close = 3;
    const hold = 5;
    put('lionWall', {
      x: round(A.cx),
      y: round(A.cy),
      R0: round(hypot(A.w, A.h) / 2),
      R1: round(min(A.w, A.h) * 0.42),
      wait,
      close,
      life: wait + close + hold,
      src: 'the burning tent',
    });
    yield wait + 0.4;
    G.setAnim(e, 0);
    yield* stroll(e, close - 0.4, 110, 90, 150);
    // inside the ring it pounces, as it always has
    for (let i = 0; i < 3; i++) {
      const t = nearest(e);
      const R = min(A.w, A.h) * 0.42 - 26;
      const a0 = G.ang(A.cx, A.cy, t.x, t.y);
      const d0 = min(R, G.dist(A.cx, A.cy, t.x, t.y));
      const [x, y] = [A.cx + cos(a0) * d0, A.cy + sin(a0) * d0];
      G.setAnim(e, 2);
      lane(e, G.ang(e.x, e.y, x, y), hypot(x - e.x, y - e.y), 34, 0.55);
      yield 0.55;
      yield* leap(e, x, y, 420);
      G.setAnim(e, 0);
      stomp(e, 5);
      fire(e.x, e.y, 22, 2);
      yield 0.6;
    }
    yield 0.8;
  };

  boss('carnival_lion', {
    floor: 6,
    name: 'Sawdust',
    title: 'The Cat That Ate Its Tamer',
    hp: 2300,
    speed: 90,
    r: 20,
    color: '#ff7a1a',
    sh: 22,
    sayY: 40,
    light: 70,
    kids: [HOOP],
    touch: e => ([0, 5].includes(e.anim) ? 1 : 0),
    *prowl(e, t) {
      G.setAnim(e, 0);
      yield* stroll(e, t, 100 + e.data.ph * 15, 90, 160);
    },
    draw(c, e, o) {
      const ph = phase(e);
      let lift = 0;
      if (e.anim === 5) lift = sin(min(1, e.at / (e.aux || 0.5)) * PI) * 20;
      G.pen(c).ell(e.x, e.y + 17, 24 - lift * 0.3, 5, 'rgba(0,0,0,.35)');
      if (ph >= 1) G.glow(c, e.x, e.y, 54, '#ff7a1a', 0.06 + ph * 0.05);
      const spr =
        e.anim === 5
          ? 'carnival_lion_pounce'
          : e.anim === 2
            ? 'carnival_lion_crouch'
            : [1, 4, 8].includes(e.anim)
              ? 'carnival_lion_roar'
              : 'carnival_lion';
      const f = e.anim === 9 ? 0 : spr === 'carnival_lion' ? floor(e.t * 8) % 4 : floor(e.t * 8) % 2;
      G.draw(c, spr, f, e.x, e.y - lift, o);
      // scorched: its mane smoulders
      if (ph >= 1 && G.frame % (ph >= 2 ? 2 : 5) === 0) {
        G.part({
          x: e.x + e.face * 18 + rf(-8, 8),
          y: e.y - lift - 16,
          vy: -26,
          life: 0.5,
          col: G.R.pick(ph >= 2 ? FIRE.slice(2) : ['#5a4a4a', '#3a2a2a']),
          size: 2,
        });
      }
      dizzy(c, e, 40);
    },
    *intro(e) {
      hoopsOf(e);
      yield* arrive(e, COLS);
    },
    *shift(e, ph) {
      yield* turn(e, COLS);
      const H = hoopsOf(e);
      if (ph === 1) {
        // it sets the hoops alight with a swipe through each
        for (const h of H) {
          G.setAnim(h, 1);
          G.castFx('f4_burst', h.x, h.y - 14, { n: 24, cols: FIRE, sp: 120, size: 2 });
        }
        G.castSfx('fire', e.x, e.y);
        yield 0.6;
        return;
      }
      // the canvas overhead has caught: from now on the sky drips fire
      burst(e, FIRE, 50, 190);
      G.castSfx('explode', e.x, e.y);
      roar(e, '#ff7a1a', 220);
      const A = area(e);
      for (let i = 0; i < 6; i++) fire(rf(A.x0 + 40, A.x1 - 40), rf(A.y0 + 40, A.y1 - 40), 20, 2.2);
      yield 0.8;
    },
    tick(e, dt) {
      // third phase: burning scraps of tent come down now and then
      const D = e.data;
      if (D.ph < 2 || D.on !== 2 || D.stag) return;
      D.drip = (D.drip || 0) - dt;
      if (D.drip > 0) return;
      D.drip = 1.6;
      const A = area(e);
      const t = G.R.pick(live().length ? live() : [nearest(e)]);
      const [x, y] = inA(A, t.x + rf(-60, 60), t.y + rf(-60, 60), 24);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(x),
        y: round(y),
        r: 18,
        delay: 0.9,
        active: 0.12,
        dmg: 1,
        style: 'blast',
        color: '#ff7a1a',
        src: 'burning canvas',
        sfx: 'fire',
      });
    },
    phases: [
      [sPounce, sHoops, sRoar, sSwipe],
      [sPounce, sHoops, sRoll, sRoar, sSwipe],
      [sBigTop, sPounce, sHoops, sRoll, sRoar],
    ],
  });
}
