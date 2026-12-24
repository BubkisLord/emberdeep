// Rootbound Ruins — the second boss: Abel Quill.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, floor, PI } = Math;
  const INV = 16;
  const HID = 32;
  const kit = G.kits.floor1;
  const {
    enemyBullet,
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
    noise,
    listen,
    E,
    AK,
    HOLDS,
    act,
    grab,
    catchBy,
    runTo,
    boxOf,
    RP,
    patch,
    ease,
    dropObs,
    shape,
  } = kit;

  // ============================================================ BOSS: ABEL QUILL
  // anim: 0 drifting, stoops to tell the bees, 1 lantern raised, 2 waggle dance, 3 arms wide, 5 intro, 20 staggered. aux2 = phase
  // COUNTER: the swarm hunts whoever last made a noise. Stay quiet and it calms; lead it back through him and it staggers him.
  enemyBullet(
    'rootruin_honey',
    9,
    9,
    2,
    (px, f) => {
      for (let y = 0; y < 9; y++) {
        const w = [2, 3, 4, 4, 4, 4, 4, 3, 2][y];
        px(4.5 - w, y, w * 2, 1, '#f08a1a');
      }
      px(2, 2, 5, 5, '#ffc83a');
      px(2, 2, 3, 2, '#fff6c0');
      if (f) px(5, 5, 1, 1, '#fff6c0');
    },
    { r: 3 },
  );
  enemyBullet(
    'rootruin_puff',
    13,
    13,
    3,
    (px, f) => {
      px.disc(6, 6, 6, '#b88a6a');
      px.disc(5.6, 5.4, 4.8, '#ecd4b8');
      px.disc(6, 6, 2.6 + f * 0.3, '#ff8a3a');
      px(5, 5, 2, 2, '#fff2c0');
    },
    { r: 4.4, fps: 6 },
  );
  enemyBullet(
    'rootruin_sting',
    11,
    7,
    2,
    (px, f) => {
      px(2, 2, 6, 4, '#ffc83a');
      px(4, 2, 1, 4, '#3a1c10');
      px(6, 2, 1, 4, '#3a1c10');
      px(8, 3, 3, 2, '#ff6a3a');
      px(3, f ? 0 : 1, 3, 2, '#ffffff');
    },
    { r: 2.8, orient: true, fps: 16 },
  );
  G.paint(
    'rootruin_bee',
    5,
    5,
    4,
    (px, f) => {
      px(1, 2, 3, 2, f > 1 ? '#ff7a2a' : '#ffc83a');
      px(2, 2, 1, 2, '#2a140c');
      px(1, f & 1 ? 0 : 1, 2, 1, '#fff');
    },
    { outline: '#2a140c' },
  );

  const drawAbel = (c, e, o) => {
    const a = e.anim;
    const ph = e.aux2 | 0;
    const k = ease(min(1, e.at / 0.25));
    const fl = o.flash ? { flash: true } : {};
    const fc = e.face;
    const arm = (X, Y, side) =>
      G.limb(c, x + side * 7, y - 22, X, Y, RP.linen, RP.wrap, {
        w: 7,
        w1: 5.6,
        hw: 2.4,
        side,
        bend: 5,
        cuff: RP.wrap,
        flash: o.flash,
      });
    let x = e.x;
    let y = e.y + sin(e.t * 1.6) * 2;
    let L = [-13, 12];
    let Rr = [15, 6];
    let hd = 0;
    let lean = 0;
    let hy = 0;
    let near = null;
    let nd = 80;
    for (const q of G.enemyList) {
      if (q.type === 'rootruin_swarm' && q.aux === 1) {
        const D = G.dist(q.x, q.y, x, y);
        if (D < nd) {
          nd = D;
          near = q;
        }
      }
    }
    if (near && a !== 20) {
      lean = (x > near.x ? 1 : -1) * (1 - nd / 80) * 0.22;
      hd = 2;
      L = [-16, -18];
    } // he flinches from an angry swarm: the tell
    if (a === 0 && !near) {
      const q = e.t % 6;
      if (q > 2 && q < 5) {
        const u = min(1, (q - 2) * 2, (5 - q) * 2);
        lean = fc * 0.22 * u;
        hy = 5 * u;
        L = [-6 + fc * 10 * u, 4 - 14 * u];
        hd = 1;
      }
    }
    if (a === 1) Rr = [14, -30 * k];
    if (a === 3 || a === 5) {
      L = [-24, -12 * k];
      Rr = [24, -12 * k];
    }
    if (a === 2) {
      lean = sin(e.at * 9) * 0.2;
      L = [-20, -6 + sin(e.at * 9) * 10];
      Rr = [20, -6 - sin(e.at * 9) * 10];
    }
    if (a === 6) {
      Rr = [cos(e.aux) * 26, sin(e.aux) * 20 - 4];
      lean = cos(e.aux) * 0.15;
      hd = 2;
    }
    if (a === 7) {
      L = [-18, -20 * k];
      Rr = [18, 4];
      hd = 2;
    }
    if (a === 20) {
      y += 8;
      lean = -0.3 + sin(e.t * 2) * 0.05;
      hy = 6;
      L = [-14, 20];
      Rr = [16, 22];
      hd = 1;
    }
    if (a === 3 || a === 1) hd = 2;
    arm(x + L[0], y + L[1], -1);
    G.draw(c, 'rootruin_abel', e.t * 3, x, y, {
      ...fl,
      rot: lean * 0.4 || 0.0001,
      sy: a === 20 ? 0.9 : 0,
      sx: a === 20 ? 1 : 0,
    });
    G.draw(c, 'rootruin_abel_hat', hd, x + lean * 40, y - 37 + hy, { ...fl, rot: lean || 0.0001 });
    arm(x + Rr[0], y + Rr[1], 1);
    const lx = x + Rr[0];
    const ly = y + Rr[1] + 8;
    const p = G.pen(c);
    const hot = ph === 2 || a === 1;
    p.line(lx, ly - 7, lx, ly - 3, '#0b0910', 3);
    p(lx - 6, ly - 4, 12, 14, '#0b0910');
    p(lx - 5, ly - 3, 10, 12, '#3a3d44');
    p(lx - 5, ly - 3, 10, 2, '#5c5f66');
    p(lx - 5, ly + 7, 10, 2, '#262a33');
    p(lx - 5, ly - 3, 1, 11, '#8e9299');
    p(lx - 3, ly, 6, 6, '#7a2f1a');
    p(lx - 2, ly + 1, 4, 5, hot ? '#f0b850' : '#d8702c');
    p(lx - 1, ly + 3, 2, 2, '#f0d8a0');
    p(lx - 3, ly - 6, 5, 3, '#5c5f66');
    p(lx - 3, ly - 6, 1, 3, '#8e9299');
    G.glow(c, lx, ly + 3, hot ? 40 : 26, '#ff9a3c', 0.5);
    if (G.frame % (hot ? 4 : 9) === 0) {
      G.part({
        x: lx - 2,
        y: ly - 8,
        vx: Math.random() * 12 - 6,
        vy: -18,
        life: 1.3,
        col: '#d8ccbc',
        size: 3,
        drag: 0.6,
      });
    }
    if (a === 20) dizzy(c, e, y - 54, 18);
  };
  const HEX = (R, per) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      const b = a + PI / 3;
      for (let j = 0; j < per; j++) {
        pts.push([G.lerp(cos(a), cos(b), j / per) * R, G.lerp(sin(a), sin(b), j / per) * R]);
      }
    }
    return pts;
  };
  /** hexagonal wavefront: speeds vary so the ring stays a perfect hexagon; sides skip/skip2 are left open */
  G.rpc.f1_hexring = b => {
    const { per, skip, skip2, ...B } = b;
    for (let i = 0; i < 6 * per; i++) {
      const s = floor(i / per);
      const u = ((i % per) + 0.5) / per;
      if (s === skip || s === skip2) continue;
      const X = 1 - u * 0.5;
      const Y = sin(PI / 3) * u;
      G.rpc.shot('e', { ...B, a: b.a + (s * PI) / 3 + Math.atan2(Y, X), s: b.s * Math.hypot(X, Y) });
    }
  };

  // anim (new): 6 swinging the lantern (aux angle), 7 directing the swarm
  // the swarm: one unhittable enemy drawn as many bees. aux 0 calm, 1 angry, 2 scattered, 3 open hand, 4 closing hand, 5 spear (aux2 angle)
  const HAND = [
    [-12, 6],
    [-6, 10],
    [0, 12],
    [6, 10],
    [12, 5],
    [-10, 0],
    [0, 4],
    [10, 0],
    [-15, -8],
    [-17, -15],
    [-18, -21],
    [-6, -10],
    [-7, -18],
    [-8, -26],
    [2, -11],
    [2, -20],
    [2, -29],
    [10, -9],
    [11, -17],
    [13, -25],
    [18, 0],
    [23, -5],
    [27, -11],
    [-4, 0],
    [5, -2],
    [0, -4],
  ];
  const handBees = (c, x, y, t, k, ang) => {
    c.globalAlpha = 0.3;
    HAND.forEach(([a, b]) => {
      const q = k ? 0.62 : 1;
      const cy = k ? (b < -8 ? b * -0.25 + 2 : b * 0.8) : b;
      G.pen(c).disc(x + a * q * 1.25 + 2, y + cy * q * 1.25 + 1, 5, '#7a2410');
    });
    c.globalAlpha = 1;
    HAND.forEach(([a, b], i) => {
      const q = k ? 0.62 : 1;
      const cy = k ? (b < -8 ? b * -0.25 + 2 : b * 0.8) : b;
      const X = x + a * q * 1.25 + sin(t * 13 + i) * 1.6;
      const Y = y + cy * q * 1.25 + cos(t * 11 + i * 2) * 1.6;
      for (const d of [0, 1]) {
        G.draw(c, 'rootruin_bee', (ang ? 2 : 0) + (((G.frame + i) >> 1) & 1), X + d * 4, Y + d * 3, { sx: 1.3 });
      }
    });
  };
  E('rootruin_swarm', {
    name: 'The Swarm',
    hp: 999,
    r: 9,
    speed: 60,
    cost: 0,
    minor: true,
    fly: true,
    touch: 0,
    heavy: true,
    noShadow: true,
    drawHidden: true,
    light: 40,
    color: '#ffc83a',
    immune: ['stun', 'slow', 'burn', 'poison'],
    init(e) {
      e.flags |= HID | INV;
      e.va = G.R.range(0, TAU);
    },
    draw(c, e) {
      const m = e.aux | 0;
      const P = G.pen(c);
      if (m === 3 || m === 4) {
        P.ell(e.x, e.y + 26, 20, 8, 'rgba(0,0,0,.4)');
        if (!Object.values(HOLDS).some(h => h.e === e.id)) handBees(c, e.x, e.y, e.t, m === 4, 1);
        return;
      }
      if (m === 5) {
        const a = e.aux2;
        const cs = cos(a);
        const sn = sin(a);
        for (let i = 0; i < 30; i++) {
          const u = i / 30;
          const w = u > 0.7 ? (1 - u) * 26 : 3;
          const d = (u - 0.5) * 74;
          const o = ((((i * 7) % 5) - 2) / 2) * w + sin(e.t * 20 + i);
          G.draw(c, 'rootruin_bee', 2 + (((G.frame + i) >> 1) & 1), e.x + cs * d - sn * o, e.y + sn * d + cs * o, {
            sx: u > 0.7 ? 1.4 : 1.15,
          });
        }
        return;
      }
      const R = [15, 11, 30][m];
      const sp = [2.2, 6, 3][m];
      const n = 26;
      P.ell(e.x, e.y + 12, 12, 4, 'rgba(0,0,0,.25)');
      if (m === 1) {
        c.globalAlpha = 0.16;
        P.disc(e.x, e.y, 14, '#ff5a2a');
        c.globalAlpha = 1;
      }
      for (let i = 0; i < n; i++) {
        const a = e.t * sp * (0.7 + (i % 5) * 0.13) + i * 2.4;
        const r = R * (0.35 + 0.65 * abs(sin(i * 1.7 + e.t * (1 + (i % 3) * 0.4))));
        G.draw(
          c,
          'rootruin_bee',
          (m === 1 ? 2 : 0) + (((G.frame + i) >> 1) & 1),
          e.x + cos(a) * r * 1.15,
          e.y + sin(a * 1.13) * r * 0.85,
        );
      }
      if (m === 1 && G.frame % 20 < 10) G.text(c, '!', e.x, e.y - 26, '#ff8a4a', 'c');
    },
    think(e, dt) {
      listen();
      const k = e.data;
      const b = G.enemy(e.parent);
      if (!b || b.dead) return;
      if (k.form) return;
      k.daze = max(0, (k.daze || 0) - dt);
      let who = null;
      let bt = G.time - 1.3;
      if (!k.daze) {
        for (const p of G.alive()) {
          if (noise[p.id] > bt && !p.stealth && !HOLDS[p.id]) {
            bt = noise[p.id];
            who = p;
          }
        }
      }
      if (who && who.id !== k.who) {
        const old = G.player(k.who);
        if (old && G.alive().includes(old) && G.time - k.sw < 0.6) {
          who = old;
        } else {
          k.sw = G.time;
          k.who = who.id;
        }
      }
      if (!who) k.who = 0;
      const mode = k.daze ? 2 : who ? 1 : 0;
      if (mode === 1 && e.aux !== 1) G.castSfx('whisper', e.x, e.y);
      e.aux = mode;
      const D = G.dist(e.x, e.y, b.x, b.y - 10);
      const i = k.i || 0;
      let tx, ty, sp, tr;
      if (mode === 1) {
        tx = who.x;
        ty = who.y - 3;
        sp = 54 + b.data.phase * 5;
        tr = 2.9;
      } else {
        const a = e.t * 0.8 + i * PI;
        tx = b.x + cos(a) * 54;
        ty = b.y - 6 + sin(a) * 34;
        sp = 66;
        tr = 4;
        if (D < 70) k.armed = false;
      }
      e.va = G.turn(e.va, G.ang(e.x, e.y, tx, ty), tr * dt);
      const s = sp * min(1, 0.25 + G.dist(e.x, e.y, tx, ty) / 16);
      e.x += cos(e.va) * s * dt;
      e.y += sin(e.va) * s * dt;
      G.clampRoom(e);
      if (mode !== 1) return;
      if (D > 78) k.armed = true;
      if (k.armed && D < 26 && !(b.flags & HID) && stagger(b, 3.4, '#ffc83a')) {
        G.castSfx('hurt', b.x, b.y);
        for (const q of swarms(b)) {
          q.data.daze = 4.6;
          q.data.armed = false;
        }
        return;
      }
      const nr = G.alive().find(p => G.dist(p.x, p.y - 3, e.x, e.y) < 11 && !(p.dashT > 0));
      if (!nr) {
        k.nt = 0;
      } else if (!k.nt) k.nt = G.time;
      // a brush is forgiven; settling on you is not
      for (const p of nr && G.time - k.nt > 0.15 ? [nr] : []) {
        k.nt = 0;
        k.daze = 2.4;
        k.armed = false;
        G.damagePlayer(p, 1, 'the choir', e.va);
        return;
      }
    },
  });
  const swarms = e => kidsOf(e).filter(k => k.type === 'rootruin_swarm');
  E('rootruin_bumble', {
    name: 'Hive Wasp',
    hp: 6,
    speed: 58,
    r: 5,
    cost: 0,
    minor: true,
    fly: true,
    sh: 9,
    color: '#ffc83a',
    draw(c, e, o) {
      G.draw(c, 'rootruin_bumble', G.frame >> 1, e.x, e.y - 2 + sin(e.t * 9) * 2, o);
    },
    think(e, dt) {
      const p = tgt(e);
      G.ai.go(e, G.ang(e.x, e.y, p.x, p.y - 3) + sin(e.t * 4 + e.id) * 0.8, e.speed, dt);
    },
  });

  G.paint(
    'rootruin_hive',
    27,
    28,
    2,
    (px, f) => {
      for (let y = 0; y < 27; y++) {
        const w = 12.6 * Math.sqrt(max(0, 1 - ((y - 14) / 13.6) ** 2));
        const b = floor(y / 4) & 1;
        px(13.5 - w, y, w * 2, 1, b ? '#c8862a' : '#e0a43c');
        px(13.5 - w, y, w * 0.6, 1, b ? '#e8ac4a' : '#ffd070');
        px(13.5 + w * 0.5, y, w * 0.5, 1, b ? '#8a5418' : '#a86c22');
      }
      px.ell(14, 17, 4.6, 4, '#3a1c10');
      px.ell(14, 18, 3, 2.4, '#ffb52a');
      px(11, 0, 5, 2, '#5a4022');
      if (f) {
        px.line(5, 8, 10, 14, '#4a2810');
        px.line(10, 14, 7, 20, '#4a2810');
        px.line(20, 7, 18, 13, '#4a2810');
      }
    },
    { oy: 21 },
  );
  G.objTypes.rootruin_hive = {
    r: 11,
    solid: true,
    blockShot: true,
    light: 48,
    init(o) {
      o.hp = 7;
    },
    draw(c, o) {
      G.pen(c).ell(o.dx, o.dy + 5, 14, 5, 'rgba(0,0,0,.4)');
      const j = o.t - (o.kt == null ? -9 : o.kt);
      G.draw(c, 'rootruin_hive', o.s.b ? 1 : 0, o.dx + (j < 0.2 ? sin(j * 90) * 2 : 0), o.dy, {
        sx: 1 + sin(o.t * 6) * 0.03,
        sy: 1 - sin(o.t * 6) * 0.03,
      });
      if (G.frame % 9 === 0) {
        G.part({
          x: o.dx + Math.random() * 20 - 10,
          y: o.dy - 14,
          vx: Math.random() * 30 - 15,
          vy: -14,
          life: 0.7,
          col: '#ffd45a',
        });
      }
    },
    onState(o, p) {
      if (p.h != null) o.kt = o.t;
    },
    onShot(o) {
      if (G.time < (o.cd || 0) || o.dead) return;
      o.cd = G.time + 0.1;
      if (--o.hp <= 0) {
        o.dead = true;
        G.castFx('f1_bits', o.x, o.y - 6, { c: ['#ffd070', '#c8862a', '#8a5418'] });
        G.castSfx('crumble', o.x, o.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: o.x,
          y: o.y,
          r: 26,
          delay: 0.3,
          active: 5,
          dmg: 0,
          slowMul: 0.55,
          style: 'poison',
          color: '#ffb52a',
          src: 'a hive',
        });
        G.delObj(o);
      } else {
        G.setObj(o, { h: o.hp, b: o.hp < 4 ? 1 : 0 });
      }
    },
    update(o, dt) {
      const e = o.own;
      if (!e || e.dead) return;
      o.sp = (o.sp == null ? 1 : o.sp) - dt;
      if (o.sp <= 0) {
        o.sp = 2.1;
        if (G.enemyList.filter(q => q.type === 'rootruin_bumble').length < 6) {
          const b = G.spawnEnemy('rootruin_bumble', o.x, o.y + 15, { room: e.room, owner: e.id });
          if (b) b.spawnT = 0.25;
        }
      }
    },
  };
  AK.lob = {
    tick(a) {
      if (!a.ld && a.t >= a.tf) {
        a.ld = 1;
        G.fx('f1_quake', a.x1, a.y1, { n: 5 });
        G.sfx('stomp', a.x1, a.y1);
      }
    },
    hit(a, p) {
      if (a.t >= a.tf && a.t < a.tf + 0.1 && G.dist(p.x, p.y, a.x1, a.y1) < 21) {
        return { ang: G.ang(a.x1, a.y1, p.x, p.y), kb: 130 };
      }
    },
    draw(c, a) {
      if (a.t > a.tf) return;
      const k = a.t / a.tf;
      c.globalAlpha = 0.4;
      G.pen(c).ell(a.x1, a.y1, 21, 14, '#ff2a4a');
      G.pen(c).ell(a.x1, a.y1, 21 * k, 14 * k, '#000');
    },
    over(c, a) {
      if (a.t > a.tf) return;
      const k = a.t / a.tf;
      G.draw(c, a.spr, 0, G.lerp(a.x, a.x1, k), G.lerp(a.y, a.y1, k) - sin(k * PI) * 60, { rot: a.t * 7 });
    },
  };
  AK.snag = {
    hit(a, p) {
      if (G.dist(p.x, p.y - 3, a.x, a.y) < a.r) return { grab: 1 };
    },
  };
  const AQ = {
    // backs away, always facing you, trailing smoke
    *back(e, s, want = 128) {
      G.setAnim(e, 0);
      let c = 0;
      let d = G.R.pick([-1, 1]);
      yield* hold(s, dt => {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y);
        const D = G.dist(e.x, e.y, p.x, p.y);
        const b = D < want - 15 ? a + d * 0.7 : D > want + 40 ? a + PI : a + d * 1.57;
        const v = D < want - 15 ? 74 : 44;
        const x = e.x;
        const y = e.y;
        e.x += cos(b) * v * dt;
        e.y += sin(b) * v * dt;
        const q = keep(e, e.x, e.y, 30);
        if (abs(q.x - e.x) + abs(q.y - e.y) > 0.2) d = -d;
        e.x = q.x;
        e.y = q.y;
        e.face = p.x > e.x ? 1 : -1;
        c += dt;
        if (c > 0.3) {
          c = 0;
          G.castFx('smoke', e.x - 6, e.y + 12, { n: 5, color: '#b8a898' });
        }
      });
    },
    form(s, m, a = 0) {
      s.data.form = m;
      s.aux = m;
      s.aux2 = G.r2(a);
      s.data.armed = false;
    },
    free(s, daze = 1.6) {
      if (!s) return;
      s.data.form = 0;
      s.data.daze = daze;
      s.aux = 2;
      s.aux2 = 0;
    },
    // 1. The hand: hangs over you, then closes
    *hand(e, ph) {
      const s = swarms(e)[0];
      if (!s) return;
      for (let i = 0; i < 1 + (ph > 0); i++) {
        G.setAnim(e, 7);
        AQ.form(s, 3);
        G.castSfx('whisper', s.x, s.y);
        let c = 0;
        yield* hold(i ? 1.15 : 1.6, (dt, t) => {
          const p = tgt(s);
          const D = G.dist(s.x, s.y, p.x, p.y - 26);
          const a = G.ang(s.x, s.y, p.x, p.y - 26);
          const v = min(D, (128 + ph * 10) * dt);
          s.x += cos(a) * v;
          s.y += sin(a) * v;
        });
        const x = s.x;
        const y = s.y + 24;
        st(e, { shape: 'circle', x, y, r: 23, delay: 0.5, active: 0.01, dmg: 0, style: 'slash' });
        yield 0.5;
        s.aux = 4;
        s.y = y - 4;
        G.castSfx('stomp', x, y);
        G.castFx('f1_quake', x, y, { n: 4, c: ['#ffc83a', '#ff7a2a'] });
        const id = act(e, 'snag', { x, y, r: 22, dur: 0.15 });
        const pid = yield* catchBy(id, 0.4);
        if (pid != null) {
          const w = grab(e, pid, { e: s.id, b: e.id, k: 'hand', dur: 1.9, dmg: 2 }, 30);
          let r;
          while (!(r = w.next()).done) {
            const a = G.ang(s.x, s.y, e.x, e.y - 30);
            s.x += cos(a) * 46 * G.DT;
            s.y += sin(a) * 46 * G.DT;
            yield 0;
          }
          AQ.free(s, 2.2);
          if (r.value !== 'end') {
            G.setAnim(e, 20);
            yield 1.6;
          } else {
            yield 0.5;
          }
          return;
        }
      }
      AQ.free(s);
      yield* AQ.back(e, 0.8);
    },
    // 2. The spear: lines up, goes through
    *spear(e, ph) {
      const S = swarms(e);
      if (!S.length) return;
      G.setAnim(e, 7);
      for (let i = 0; i < 3 + ph; i++) {
        const s = S[i % S.length];
        const p = tgt(e);
        const a = G.r2(i ? G.ang(s.x, s.y, p.x, p.y - 3) : G.ang(e.x, e.y, p.x, p.y));
        const z = keep(e, p.x - cos(a) * 118, p.y - sin(a) * 118, 12);
        AQ.form(s, 5, a);
        G.castSfx('whisper', s.x, s.y);
        yield* runTo(s, z.x, z.y, 0.32);
        const p2 = tgt(e);
        const b = G.r2(G.ang(s.x, s.y, p2.x, p2.y - 3));
        s.aux2 = b;
        const D = i ? 0.52 : 0.75;
        st(e, {
          shape: 'line',
          x: s.x,
          y: s.y,
          ang: b,
          len: 270,
          w: 14,
          delay: D + 0.06,
          active: 0.14,
          style: 'slash',
          kb: 120,
          sfx: 'arrow',
        });
        yield D;
        const q = keep(e, s.x + cos(b) * 236, s.y + sin(b) * 236, 6);
        yield* runTo(s, q.x, q.y, 0.2);
        G.castFx('dust', s.x, s.y);
        yield 0.12;
        if (i % 2) yield* AQ.back(e, 0.3);
        G.setAnim(e, 7);
      }
      for (const s of S) AQ.free(s);
      yield* AQ.back(e, 0.9);
    },
    // 3. The wall: they go round by the edges and come back as one thing with two holes
    *wall(e, ph) {
      const q = rm(e);
      const S = swarms(e);
      G.setAnim(e, 7);
      G.castSfx('summon', e.x, e.y);
      for (const s of S) AQ.free(s, 5);
      for (let i = 0; i < 2 + (ph > 1); i++) {
        const d = i ? G.R.i(0, 3) : G.R.i(0, 1) * 2;
        const h = d % 2 === 0;
        const lo = h ? q.y0 : q.x0;
        const hi = h ? q.y1 : q.x1;
        const v = 84 + ph * 6;
        const g = G.R.range(lo + 40, (lo + hi) / 2 - 34);
        act(e, 'tide', {
          skin: 1,
          d,
          box: boxOf(e),
          v,
          gaps: [g, g + (hi - lo) / 2],
          gw: 21,
          tw: 1.1,
          dur: 1.1 + (h ? q.w : q.h) / v,
          sfx: 'whisper',
        });
        yield 0.6;
        yield* AQ.back(e, 1.5);
        yield* AQ.swing(e, 0.7);
        yield* AQ.back(e, 0.6);
      }
      yield 1;
    },
    // 4. The hive: break it or live with it
    *hive(e, ph) {
      G.setAnim(e, 1);
      yield 0.6;
      const L = G.objs.filter(o => o.type === 'rootruin_hive');
      if (L.length > 1) return yield* AQ.spear(e, ph);
      for (let i = 0; i < 1 + (ph > 1); i++) {
        const p = tgt(e);
        const a = G.R.range(0, TAU);
        const z = keep(e, p.x + cos(a) * 44, p.y + sin(a) * 40, 26);
        G.setAnim(e, 3);
        act(e, 'lob', { spr: 'rootruin_hive', x: e.x, y: e.y - 30, x1: z.x, y1: z.y, tf: 0.95, dur: 1.1, sfx: 'dash' });
        yield 0.97;
        const o = G.addObj('rootruin_hive', z.x, z.y, {}, e.room);
        o.own = e;
        (e.data.obs = e.data.obs || []).push(o.id);
      }
      yield* AQ.back(e, 1.2);
      yield* AQ.comb(e, ph);
    },
    // 5. Gone. Three clouds; the one with a light in it has him
    *vanish(e, ph) {
      const q = rm(e);
      for (let r = 0; r < 1 + (ph > 1); r++) {
        G.setAnim(e, 1);
        act(e, 'smoke', { x: e.x, y: e.y, r: 34, dur: 1.3 });
        G.castSfx('steam', e.x, e.y);
        yield 0.45;
        e.flags |= HID;
        yield 0.45;
        const p = tgt(e);
        const a0 = G.R.range(0, TAU);
        const n = 3;
        const me = G.R.i(0, n - 1);
        const P = [];
        for (let i = 0; i < n; i++) {
          const a = a0 + (i * TAU) / n;
          P.push(keep(e, p.x + cos(a) * 62, p.y + sin(a) * 56, 28));
          act(e, 'smoke', { x: P[i].x, y: P[i].y, r: 26, dur: 1.9, lit: i === me ? 1 : undefined });
        }
        e.x = P[me].x;
        e.y = P[me].y;
        yield 1.15;
        e.flags &= ~HID;
        yield* AQ.swing(e, 0.6, 1);
        yield* AQ.back(e, 0.5);
      }
      yield 0.8;
    },
    *swing(e, D, fire) {
      const a = G.r2(G.ai.aim(e));
      lookAt(e);
      G.setAnim(e, 1);
      st(e, {
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 62,
        arc: 1.9,
        delay: D,
        style: 'fire',
        color: '#ff9a3c',
        sfx: 'fire',
        kb: 130,
      });
      yield D;
      e.aux = a;
      G.setAnim(e, 6);
      pt(e, 'fan', {
        k: 'rootruin_puff',
        x: e.x + cos(a) * 30,
        y: e.y + sin(a) * 26,
        n: 5,
        arc: 1.5,
        a,
        s: 92,
        acc: -46,
        min: 10,
        life: 3,
        sfx: 'eshoot',
      });
      yield 0.4;
    },
    // 6. The honeycomb he keeps under his coat, thrown as he goes
    *comb(e, ph) {
      for (let i = 0; i < 2 + (ph > 1); i++) {
        G.setAnim(e, 3);
        yield 0.4;
        const a = G.ai.aim(e);
        const n = 3;
        for (let j = 0; j < n; j++) {
          const b = a + (j - 1) * 0.72;
          shape(
            e,
            HEX(21, 3).map(([x, y]) => [x, y, b]),
            { k: 'rootruin_honey', x: e.x + cos(b) * 26, y: e.y - 8 + sin(b) * 26, s: 64, life: 7 },
          );
        }
        G.castSfx('eshootBig', e.x, e.y);
        yield* AQ.back(e, 0.9);
      }
    },
  };
  bossDef('rootruin_quill', {
    name: 'The Beekeeper',
    title: 'Whose Swarm Hears You',
    hp: 1250,
    speed: 34,
    r: 14,
    sh: 19,
    color: '#ffc83a',
    phases: [0.64, 0.32],
    rest: [1.6, 1.2, 0.9],
    draw: drawAbel,
    prowl: (e, s) => AQ.back(e, s),
    attacks: [
      [AQ.hand, AQ.spear, AQ.vanish, AQ.comb],
      [AQ.hive, AQ.wall, AQ.hand, AQ.spear, AQ.vanish],
      [AQ.wall, AQ.spear, AQ.hive, AQ.hand, AQ.vanish],
    ],
    tick(e, dt) {
      if (e.anim === 7) {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + 0.9 * sin(e.t * 0.5);
        const q = keep(e, e.x + cos(a) * 42 * dt, e.y + sin(a) * 42 * dt, 30);
        e.x = q.x;
        e.y = q.y;
        e.face = p.x > e.x ? 1 : -1;
      }
    },
    setup(e) {
      e.anim = 5;
    },
    reset(e) {
      for (const s of swarms(e)) {
        if (s.data.form) AQ.free(s, 2);
      }
    },
    *intro(e) {
      G.setAnim(e, 0);
      yield 1.8;
      const s = G.spawnEnemy('rootruin_swarm', e.x + 30, e.y, { room: e.room, owner: e.id, data: { i: 0 } });
      if (s) s.spawnT = 0.3;
      G.setAnim(e, 1);
      G.castSfx('whisper', e.x, e.y);
      yield 0.9;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f1_ring', e.x, e.y, { r: 140, l: 0.7, c: '#ffc83a', w: 3 });
      yield 0.7;
    },
    *trans(e, ph) {
      const q = rm(e);
      act(e, 'smoke', { x: e.x, y: e.y, r: 34, dur: 1.2 });
      G.setAnim(e, 1);
      yield 0.5;
      e.flags |= HID;
      yield 0.5;
      e.x = q.cx;
      e.y = q.cy - 14;
      act(e, 'smoke', { x: e.x, y: e.y, r: 30, dur: 1 });
      yield 0.4;
      e.flags &= ~HID;
      e.aux2 = ph;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f1_ring', e.x, e.y, { r: 180, l: 0.7, c: '#ffc83a', w: 3 });
      arena.undo(e);
      arena.set(
        e,
        patch(
          q,
          ph === 1
            ? [
                [0.16, 0.26],
                [0.84, 0.26],
                [0.16, 0.76],
                [0.84, 0.76],
              ]
            : [
                [0.12, 0.5],
                [0.88, 0.5],
              ],
          3,
          2,
        ),
        ph === 1 ? G.T.SPEC : G.T.HAZ,
      );
      if ((ph === 2 || G.players.length > 2) && swarms(e).length < 2) {
        G.spawnEnemy('rootruin_swarm', e.x - 30, e.y, { room: e.room, owner: e.id, data: { i: 1 } });
      }
      yield 0.8;
    },
    fin(e) {
      dropObs(e, ['#ffd070', '#c8862a']);
    },
  });

  // used by the other files of this group
  Object.assign(kit, { handBees });
}
