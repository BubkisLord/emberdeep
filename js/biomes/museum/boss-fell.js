// The Specimen Hall — boss: museum_fell.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const INV = 16;
  const DT = 1 / 60;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor5;
  const {
    area,
    live,
    find,
    during,
    glide,
    phase,
    SET,
    put,
    unput,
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
    stroll,
  } = kit;
  const { N } = G.kits.museum;

  // ---------- BOSS: Ambrose Fell, the Taxidermist. He stuffed everything in the building, and then he started on the visitors.
  // Everything he does is his trade: he sews, he pins, he looks closely, he varnishes. In the end he sews himself to the room.

  const COLS = ['#c42a2a', '#c49a44', '#e8dcc0'];
  const THREAD = '#c42a2a';
  // frames of museum_fell
  const FR = { walk: 0, stitch: 4, lens: 6, spray: 8, pin: 10, yank: 12, stag: 13, roar: 14 };
  // anims: 0 walk, 1 roar, 2 stitching (a dash), 3 yanking the thread, 4 lens raised, 5 spraying, 6 pin raised, 7 pin thrown, 9 staggered

  // ---------- his helpers: the glass case, the burning spot, the pins he ties his thread to

  /** the glass case he drops. It holds whoever was under it until somebody breaks it, or until it is full */
  G.enemies.museum_case = {
    name: 'Glass Case',
    floor: 5,
    hp: 46,
    speed: 0,
    r: 18,
    cost: 99,
    fly: true,
    heavy: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    color: N.gl,
    immune: ['burn', 'poison', 'stun', 'slow'],
    think(e) {
      if (e.t > 3.6 && G.isHost()) G.killEnemy(e, 0);
    },
    draw(c, e) {
      c.globalAlpha = 0.62;
      G.draw(c, 'museum_case', e.hp < e.maxHp * 0.5 || e.t > 2.6 ? 1 : 0, e.x, e.y + 22);
      c.globalAlpha = 1;
      // it fills with fluid as it stands
      const k = min(1, e.t / 3.6);
      c.globalAlpha = 0.35;
      c.fillStyle = N.f2;
      c.fillRect(round(e.x - 18), round(e.y + 18 - 34 * k), 34, round(34 * k));
      c.globalAlpha = 1;
    },
    onDeath(e) {
      G.castSfx('shatter', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y, { n: 22, cols: [N.gl, N.gw, N.f2], sp: 110, size: 2 });
    },
  };
  /** where his lens brings the light to a point. It follows you, and the boards burn where it has been */
  G.enemies.museum_spot = {
    name: 'Burning Glass',
    floor: 5,
    hp: 9999,
    speed: 0,
    r: 6,
    cost: 99,
    fly: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    color: '#ffb02a',
    light: 40,
    init(e) {
      e.flags |= HID | INV;
    },
    onHurt: () => 0,
    *brain(e) {
      const D = e.data;
      let g = 0;
      for (let u = 0; u < D.life;) {
        const d = (yield 0) || DT;
        u += d;
        const t = nearest(e);
        // it is slow while it hunts and quick to catch up once you are far ahead of it
        const s = D.s + min(28, max(0, G.dist(e.x, e.y, t.x, t.y) - 120) * 0.3);
        if (G.dist(e.x, e.y, t.x, t.y) > 3) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), s, d);
        if ((g += d) > 0.3) {
          g = 0;
          put('fellScorch', { x: round(e.x), y: round(e.y), r: 13, wait: 0.55, life: 3.1, src: 'burning glass' });
        }
      }
      G.killEnemy(e, 0, true);
    },
    draw(c, e) {
      const k = 0.8 + sin(e.t * 30) * 0.2;
      G.glow(c, e.x, e.y, 22 * k, '#ffb02a', 0.45);
      G.pen(c).ell(e.x, e.y, 4 * k, 2.4 * k, '#fff2b0');
      ringLine(c, e.x, e.y, 9 + ((e.t * 20) % 6), '#ffb02a', 0.5, 1);
    },
  };
  /** a long pin he drives into the floor, his thread tied to it. Cut all three and he comes apart at the seams */
  G.enemies.museum_anchor = {
    name: 'Tie Pin',
    floor: 5,
    hp: 60,
    speed: 0,
    r: 7,
    cost: 99,
    fly: true,
    heavy: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 30,
    color: THREAD,
    immune: ['burn', 'poison', 'stun', 'slow'],
    draw(c, e) {
      G.pen(c).ell(e.x, e.y + 3, 5, 2, 'rgba(0,0,0,.4)');
      G.draw(c, 'museum_anchor', 0, e.x, e.y);
    },
    onDeath(e) {
      G.castSfx('crack', e.x, e.y);
      const b = find('museum_fell');
      if (b && !G.enemyList.some(a => a.type === 'museum_anchor' && !a.dead && a !== e)) {
        b.data.resew = G.time + 9;
        stagger.museum_fell(b, 3.2);
      }
    },
  };

  // ---------- the set pieces

  /** a stretch of the thread he leaves behind him as he stitches: slack and harmless for now */
  SET.fellSeg = {
    draw(c, q) {
      c.fillStyle = '#7a1a1a';
      dots(c, q.x0, q.y0, q.x1, q.y1, 3, 1);
    },
  };
  /** the whole stitch: it pulls tight, and everything between the zigzag and the straight line is swept */
  const threadAt = (q, i) => {
    const P = q.pts;
    const n = P.length / 2 - 1;
    const x = P[i * 2];
    const y = P[i * 2 + 1];
    if (i === 0 || i === n) return [x, y];
    const k = G.clamp((q.t - q.wait) / q.pull, 0, 1);
    const e = k * k * (3 - 2 * k);
    // where this point lies on the straight line from first to last
    const [ax, ay, bx, by] = [P[0], P[1], P[n * 2], P[n * 2 + 1]];
    const dx = bx - ax;
    const dy = by - ay;
    const u = G.clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return [x + (ax + dx * u - x) * e, y + (ay + dy * u - y) * e];
  };
  SET.fellThread = {
    hit(q, p) {
      if (q.t < q.wait) return 0;
      const n = q.pts.length / 2 - 1;
      for (let i = 0; i < n; i++) {
        const [x0, y0] = threadAt(q, i);
        const [x1, y1] = threadAt(q, i + 1);
        if (segD(p.x, p.y - 3, x0, y0, x1, y1) < 5) return 1;
      }
      return 0;
    },
    draw(c, q) {
      const n = q.pts.length / 2 - 1;
      const hot = q.t > q.wait - 0.5;
      // before it pulls: the straight line it will end on, faint, so you can see what it will sweep
      if (hot && q.t < q.wait) {
        c.globalAlpha = 0.3;
        c.fillStyle = '#ff6a5a';
        dots(c, q.pts[0], q.pts[1], q.pts[n * 2], q.pts[n * 2 + 1], 6, 1, G.time * 20);
        c.globalAlpha = 1;
      }
      for (let i = 0; i < n; i++) {
        const [x0, y0] = threadAt(q, i);
        const [x1, y1] = threadAt(q, i + 1);
        c.fillStyle = q.t >= q.wait ? '#ff6a5a' : hot && G.frame % 6 < 3 ? '#ffe0d0' : THREAD;
        dots(c, x0, y0, x1, y1, 1, q.t >= q.wait ? 2 : 1);
      }
    },
  };
  /** four pins at the corners of where the case will come down, then its shadow, then the case */
  SET.fellFrame = {
    step(q) {
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed) continue;
        if (q.t >= q.drop && q.t - DT * 1.5 < q.drop && !p._cage && !(p.dashT > 0)) {
          if (p.x > q.x0 && p.x < q.x1 && p.y > q.y0 && p.y < q.y1) {
            p._cage = { id: q.id, t: 3.4 };
            G.sfx('shatter', p.x, p.y);
            G.shake(5);
          }
        }
        const cg = p._cage;
        if (!cg || cg.id !== q.id) continue;
        cg.t -= DT;
        const broke =
          q.t > q.drop + 0.3 &&
          !G.enemyList.some(e => e.type === 'museum_case' && !e.dead && abs(e.x - (q.x0 + q.x1) / 2) < 4);
        if (broke || cg.t <= 0 || q.t > q.life - 0.05) {
          p._cage = null;
          if (!broke) G.damagePlayer(p, 1, 'a glass case, filling');
          continue;
        }
        p.x = G.clamp(p.x, q.x0 + 6, q.x1 - 6);
        p.y = G.clamp(p.y, q.y0 + 8, q.y1 - 4);
      }
    },
    draw(c, q) {
      const k = min(1, q.t / (q.drop * 0.6));
      const corners = [
        [q.x0, q.y0],
        [q.x1, q.y0],
        [q.x1, q.y1],
        [q.x0, q.y1],
      ];
      if (q.t < q.drop) {
        c.globalAlpha = 0.25 + 0.5 * k;
        c.fillStyle = '#ff2a4a';
        for (let i = 0; i < 4; i++) {
          const [a, b] = corners[i];
          const [d, e] = corners[(i + 1) % 4];
          dots(c, a, b, d, e, 5, 1, G.time * 14);
        }
        // the shadow of the case, growing as it comes down
        const s = G.clamp((q.t - q.drop * 0.5) / (q.drop * 0.5), 0, 1);
        c.globalAlpha = 0.35 * s;
        c.fillStyle = '#000';
        const w = (q.x1 - q.x0) * s;
        const h = (q.y1 - q.y0) * s;
        c.fillRect(round((q.x0 + q.x1 - w) / 2), round((q.y0 + q.y1 - h) / 2), round(w), round(h));
        c.globalAlpha = 1;
      }
      for (let i = 0; i < 4; i++) {
        if (q.t < (i + 1) * q.drop * 0.15) continue;
        const [a, b] = corners[i];
        G.pen(c).ell(a, b, 2.5, 1.5, '#1a0606');
        c.fillStyle = '#9aa0ac';
        c.fillRect(round(a), round(b) - 7, 1, 7);
        G.pen(c).disc(a, b - 8, 2, N.pin);
      }
    },
  };
  /** a patch of floor the burning glass has been over: an ember first, then flame */
  SET.fellScorch = {
    hit: (q, p) => (q.t >= q.wait && q.t < q.life - 0.3 && hypot(p.x - q.x, p.y - q.y) < q.r ? 1 : 0),
    draw(c, q) {
      if (q.t < q.wait) {
        c.globalAlpha = 0.4 + 0.5 * (q.t / q.wait);
        G.pen(c).ell(q.x, q.y, q.r * 0.6, q.r * 0.35, '#5a1a08');
        c.globalAlpha = 1;
        return;
      }
      const fade = min(1, (q.life - q.t) / 0.4);
      c.globalAlpha = 0.6 * fade;
      G.pen(c).ell(q.x, q.y, q.r, q.r * 0.55, '#3a0c04');
      c.globalAlpha = fade;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3 + q.t * 2;
        const h = 4 + ((q.t * 13 + i * 3) % 5);
        const x = q.x + cos(a) * q.r * 0.55;
        const y = q.y + sin(a) * q.r * 0.3;
        c.fillStyle = i % 2 ? '#ff8a2a' : '#ffd84a';
        c.fillRect(round(x), round(y - h), 2, round(h));
      }
      c.globalAlpha = 1;
    },
    light: q => [q.x, q.y, q.t >= q.wait ? 24 : 0],
  };
  /** varnish: wet and tacky at first, then it sets. Whoever is standing in it then is varnished to the floor */
  const inCone = (q, p) => {
    const d = hypot(p.x - q.x, p.y - q.y);
    return d < q.len && abs(G.angDiff(G.ang(q.x, q.y, p.x, p.y), q.a)) < q.arc / 2;
  };
  SET.fellVarnish = {
    step(q) {
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed) continue;
        if (p._varn > 0) {
          p._varn -= DT;
          p.rooted = p._varn > 0;
        }
        if (q.t < q.wait && inCone(q, p)) p.slowMul = min(p.slowMul == null ? 1 : p.slowMul, 0.62);
        if (q.t >= q.wait && q.t - DT * 1.5 < q.wait && inCone(q, p) && !(p.dashT > 0)) {
          G.damagePlayer(p, 1, 'varnish, setting');
          p._varn = 1.1;
          p.rooted = true;
        }
      }
    },
    draw(c, q) {
      const set = q.t >= q.wait;
      const fade = min(1, (q.life - q.t) / 0.5);
      const k = min(1, q.t / 0.35);
      c.globalAlpha = (set ? 0.5 : 0.3 + 0.2 * sin(q.t * 12)) * fade;
      c.fillStyle = set ? '#b07a2a' : '#d8a84a';
      c.beginPath();
      c.moveTo(q.x, q.y);
      c.arc(q.x, q.y, q.len * k, q.a - q.arc / 2, q.a + q.arc / 2);
      c.closePath();
      c.fill();
      // the gloss: highlights that stop moving when it sets
      c.globalAlpha = 0.7 * fade;
      c.fillStyle = '#fff2c8';
      for (let i = 0; i < 7; i++) {
        const a = q.a + (((i * 0.37) % 1) - 0.5) * q.arc * 0.8;
        const d = q.len * (0.3 + ((i * 0.23) % 0.6)) * k;
        const s = set ? 0 : sin(q.t * 6 + i) * 3;
        c.fillRect(round(q.x + cos(a) * d + s), round(q.y + sin(a) * d), 3, 1);
      }
      c.globalAlpha = 1;
      if (!set && q.t > q.wait - 0.5)
        ringLine(c, q.x + cos(q.a) * q.len * 0.5, q.y + sin(q.a) * q.len * 0.5, 6, '#fff2c8', 0.6);
    },
  };
  /** his threads, from the pins in the floor to his back. Slack while he walks, live while he stitches */
  SET.fellTethers = {
    hit(q, p) {
      const b = G.enemy(q.bid);
      if (!b || ![2, 3].includes(b.anim)) return 0;
      for (const id of q.ids) {
        const a = G.enemy(id);
        if (a && !a.dead && segD(p.x, p.y - 3, a.x, a.y - 22, b.x, b.y - 40) < 4) return 1;
      }
      return 0;
    },
    draw(c, q) {
      const b = G.enemy(q.bid);
      if (!b) return;
      const live = [2, 3].includes(b.anim);
      for (const id of q.ids) {
        const a = G.enemy(id);
        if (!a || a.dead) continue;
        c.fillStyle = live ? (G.frame % 4 < 2 ? '#ff6a5a' : '#ffe0d0') : '#7a1a1a';
        dots(c, a.x, a.y - 22, b.x, b.y - 40, live ? 1 : 2, live ? 2 : 1);
      }
    },
  };

  // ---------- the moves

  /** SIGNATURE. Running stitch: he zigzags across the room, and then pulls the thread tight. The zigzag sweeps flat */
  const fStitch = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    // the stitches run along a line through you, alternating side to side
    const L = min(260, hypot(A.w, A.h) * 0.6);
    const pts = [round(e.x), round(e.y)];
    const segs = [];
    for (let i = 1; i <= n; i++) {
      const u = (i / n) * L;
      const side = (i % 2 ? 1 : -1) * (46 + D.ph * 6);
      const [x, y] = inA(A, e.x + cos(a) * u - sin(a) * side, e.y + sin(a) * u + cos(a) * side, 30);
      const b = G.ang(e.x, e.y, x, y);
      const d = G.dist(e.x, e.y, x, y);
      e.face = cos(b) > 0 ? 1 : -1;
      G.setAnim(e, 0);
      lane(e, b, d, 22, i === 1 ? 0.6 : 0.45);
      yield i === 1 ? 0.6 : 0.45;
      G.setAnim(e, 2);
      G.castSfx('slash', e.x, e.y);
      const [x0, y0] = [round(e.x), round(e.y)];
      yield* rush(e, b, d, 360);
      segs.push(put('fellSeg', { x0, y0, x1: round(e.x), y1: round(e.y), life: 9 }));
      pts.push(round(e.x), round(e.y));
    }
    for (const id of segs) unput(id);
    const wait = 0.75;
    put('fellThread', { pts, wait, pull: 0.5, life: wait + 0.65, src: 'a running stitch' });
    G.setAnim(e, 0);
    yield wait - 0.2;
    G.setAnim(e, 3);
    G.castSfx('sweep', e.x, e.y);
    yield 0.6;
    G.setAnim(e, 0);
  };
  /** SIGNATURE. The pinning board: pins at four corners round you, then a glass case comes down over them */
  const fCase = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = D.ph >= 1 ? 2 : 1;
    G.setAnim(e, 6);
    G.castSfx('laserCharge', e.x, e.y);
    const ps = live().length ? G.R.shuffle(live().slice()) : [nearest(e)];
    for (let i = 0; i < n; i++) {
      const p = ps[i % ps.length];
      // a second case lands a step to the side of the first, so you cannot just stand still for both
      const off = i ? G.R.pick([-1, 1]) * 30 : 0;
      const [x, y] = inA(A, p.x + off, p.y, 34);
      const drop = 1.25;
      put('fellFrame', {
        x0: round(x - 22),
        y0: round(y - 26),
        x1: round(x + 22),
        y1: round(y + 18),
        drop,
        life: drop + 3.7,
      });
      yield 0.35;
      G.setAnim(e, 7);
      yield drop - 0.35;
      G.castSfx('slam', x, y);
      G.castFx('f4_shake', x, y, { n: 5 });
      const k = G.spawnEnemy('museum_case', round(x), round(y - 4), { room: e.room, owner: e.id });
      if (k) k.spawnT = 0;
      G.setAnim(e, 6);
      yield 0.25;
    }
    G.setAnim(e, 0);
    yield 0.6;
  };
  /** SIGNATURE. Burning glass: he holds up his lens and brings the light to a point. It follows you, and where it lingers the floor burns */
  const fLens = function* (e) {
    const D = e.data;
    G.setAnim(e, 4);
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.55;
    const t = nearest(e);
    const s = G.spawnEnemy('museum_spot', round((e.x + t.x) / 2), round((e.y + t.y) / 2), {
      room: e.room,
      owner: e.id,
      data: { s: 56 + D.ph * 10, life: 4.4 + D.ph * 0.6 },
    });
    if (s) s.spawnT = 0;
    // he backs away slowly while he holds it: this is the time to get at him, if you can get past the fire
    yield* during(e, 4.4 + D.ph * 0.6, (e, d) => {
      const p = nearest(e);
      if (G.dist(e.x, e.y, p.x, p.y) < 110) G.ai.go(e, G.ang(p.x, p.y, e.x, e.y), 30, d);
    });
    G.setAnim(e, 0);
    yield 0.3;
  };
  /** SIGNATURE. Varnish: he sprays a fan of it. It is tacky, then it sets, and holds whoever is still standing in it */
  const fVarnish = function* (e) {
    const D = e.data;
    const n = 1 + D.ph;
    for (let i = 0; i < n; i++) {
      const t = G.R.pick(live().length ? live() : [nearest(e)]);
      const a = G.ang(e.x, e.y, t.x, t.y) + (i ? G.R.range(-0.6, 0.6) : 0);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 5);
      G.castSfx('steam', e.x, e.y);
      put('fellVarnish', {
        x: round(e.x),
        y: round(e.y - 4),
        a: G.r2(a),
        len: 128,
        arc: 1.15,
        wait: 1.35,
        life: 1.35 + 2.4,
      });
      yield 0.5;
    }
    // and he comes in while it sets: whoever it holds gets the needle
    yield 0.6;
    G.setAnim(e, 0);
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    const d = min(120, G.dist(e.x, e.y, t.x, t.y) - 20);
    if (d > 20) {
      lane(e, a, d + 30, 18, 0.45);
      yield 0.45;
      G.setAnim(e, 2);
      yield* rush(e, a, d, 300);
    }
    G.strike({
      team: 'e',
      shape: 'cone',
      x: e.x,
      y: e.y - 6,
      ang: a,
      len: 50,
      arc: 0.7,
      delay: 0.45,
      active: 0.1,
      dmg: 1,
      style: 'slash',
      color: '#d8dce4',
      src: "the Taxidermist's needle",
      sfx: 'slash',
    });
    yield 0.6;
    G.setAnim(e, 0);
  };
  /** the third phase: he drives three pins into the floor and ties himself to them. Every stitch drags the threads across the room */
  const sew = function* (e) {
    const A = area(e);
    const spots = [
      [A.x0 + 34, A.cy],
      [A.x1 - 34, A.cy],
      [A.cx, A.y0 + 34],
    ];
    G.setAnim(e, 6);
    const ids = [];
    for (const [x, y] of spots) {
      G.castSfx('stamp', x, y);
      const a = G.spawnEnemy('museum_anchor', round(x), round(y), { room: e.room, owner: e.id });
      if (a) {
        a.spawnT = 0;
        ids.push(a.id);
      }
      yield 0.3;
    }
    e.data.tie = put('fellTethers', { bid: e.id, ids, life: 999, src: 'his thread, pulled tight' });
    G.setAnim(e, 1);
    yield 0.6;
  };

  boss('museum_fell', {
    floor: 5,
    name: 'Ambrose Fell',
    title: 'The Taxidermist',
    hp: 1800,
    speed: 64,
    r: 13,
    color: THREAD,
    sh: 16,
    sayY: 74,
    light: 70,
    gaps: [0.8, 0.6, 0.45],
    kids: ['museum_case', 'museum_spot', 'museum_anchor'],
    touch: e => (e.anim === 2 ? 1 : 0),
    reset(e) {
      for (const p of G.players) {
        p._cage = null;
        if (p._varn > 0) {
          p._varn = 0;
          p.rooted = false;
        }
      }
    },
    *prowl(e, t) {
      const D = e.data;
      // cut loose in the third phase, he sews himself back in after a while
      if (D.ph === 2 && D.resew && G.time > D.resew && !G.enemyList.some(a => a.type === 'museum_anchor' && !a.dead)) {
        D.resew = 0;
        yield* sew(e);
      }
      G.setAnim(e, 0);
      yield* stroll(e, t, 60, 80, 150);
    },
    draw(c, e, o) {
      const ph = phase(e);
      G.pen(c).ell(e.x, e.y + 2, 15, 4, 'rgba(0,0,0,.35)');
      const f =
        e.anim === 2
          ? FR.stitch + (floor(e.t * 10) % 2)
          : e.anim === 3
            ? FR.yank
            : e.anim === 4
              ? FR.lens + (floor(e.t * 8) % 2)
              : e.anim === 5
                ? FR.spray + (floor(e.t * 6) % 2)
                : e.anim === 6
                  ? FR.pin
                  : e.anim === 7
                    ? FR.pin + 1
                    : e.anim === 9
                      ? FR.stag
                      : e.anim === 1
                        ? FR.roar
                        : FR.walk + (floor(e.t * 7) % 4);
      G.draw(c, 'museum_fell', f, e.x, e.y, o);
      // the beam from his lens to the burning spot
      if (e.anim === 4) {
        const s = find('museum_spot');
        const lx = e.x + e.face * 22;
        const ly = e.y - 62;
        G.glow(c, lx, ly, 16, '#ffd84a', 0.4);
        if (s) {
          c.globalAlpha = 0.28;
          c.fillStyle = '#ffd84a';
          dots(c, lx, ly, s.x, s.y, 2, 3);
          c.globalAlpha = 1;
        }
      }
      if (ph >= 2 && G.frame % 7 === 0)
        G.part({ x: e.x + rf(-10, 10), y: e.y - rf(10, 60), vy: 20, life: 0.5, col: THREAD, size: 1 });
      dizzy(c, e, 80);
    },
    intro: e => arrive(e, COLS),
    *shift(e, ph) {
      yield* turn(e, COLS);
      if (ph === 2) yield* sew(e);
    },
    phases: [
      [fStitch, fCase, fLens, fVarnish],
      [fStitch, fCase, fLens, fVarnish],
      [fStitch, fCase, fLens, fVarnish],
    ],
  });
  void [glide, stomp, burst, roar, HID, PI];
}
