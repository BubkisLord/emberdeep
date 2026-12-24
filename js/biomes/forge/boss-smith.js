// Emberforge — boss: forge_smith.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const {
    rnd,
    box,
    inB,
    smooth,
    P,
    SK,
    near,
    hang,
    glide,
    during,
    arena,
    wind,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    wipe,
    seat,
    HK,
    haz,
    hzSet,
    hzDel,
    hzGet,
    segD,
    ray,
    tell,
    speedOf,
  } = kit;
  const shared = G.kits.forge;
  const { E, S } = shared;

  // ---------- BOSS: Old Hephzibrand, the Unpaid Smith

  E.forge_smith = {
    name: 'Hephzibrand',
    title: 'the Unpaid Smith',
    floor: 3,
    boss: true,
    hp: 1020,
    speed: 40,
    r: 19,
    color: '#ff8a1e',
    heavy: true,
    anchored: true,
    fly: true,
    sh: 20,
    light: 90,
    immune: ['burn'],
    init(e) {
      e.anim = 9;
      e.flags |= 16;
    },
    think(e) {
      phase(e, [0.68, 0.34], smithPhase);
    },
    draw(c, e, o) {
      const A = e.anim;
      const t = e.at;
      const m = e.face;
      const F = { flash: o.flash };
      const br = sin(e.t * 2.2);
      let y = e.y;
      let lean = 0;
      let arm = 0.25 + br * 0.06;
      let ham = -0.55;
      let arm2 = 0.2 - br * 0.06;
      let hx = 0;
      let hy = br * 0.8;
      let sw = 1;
      let none = 0;
      let sq = 1;
      let big = 0;
      let dz = 0;
      const mv = speedOf(e);
      if (A === 0 && mv > 14) {
        hy -= Math.abs(sin(e.t * 7)) * 3;
        lean = sin(e.t * 7) * 0.05;
      }
      if (A === 1) {
        const k = smooth(Math.min(1, t / 0.45));
        arm = G.lerp(0.25, -2.7, k);
        ham = G.lerp(-0.55, -0.9, k);
        lean = -0.12 * k;
        arm2 = -0.5 * k;
        if (t > 0.5) hx = G.frame % 4 < 2 ? 1 : 0;
      } else if (A === 2) {
        const k = Math.min(1, t / 0.07);
        arm = G.lerp(-2.7, -1.05, k);
        ham = G.lerp(-0.9, 2.25, k);
        lean = G.lerp(-0.12, 0.2, k);
        hy = 3 * k;
        sq = t < 0.15 ? 0.94 : 1;
        arm2 = 0.7;
      } else if (A === 3) {
        const k = Math.abs(sin((t * PI) / 0.3));
        arm = -1.1 - k * 1.2;
        ham = 1.9 - k * 2.2;
        hy = 2 - k * 2;
        lean = 0.08;
        arm2 = -0.9;
      } else if (A === 4) {
        const k = Math.min(1, t / 1.2);
        sw = 1 + k * 0.16;
        lean = -0.14 * k;
        hy = -4 * k;
        arm = 0.8 * k;
        arm2 = 0.8 * k;
        ham = -0.2;
        hx = k > 0.8 ? (G.frame % 4 < 2 ? 1 : 0) : 0;
      } else if (A === 8) {
        lean = 0.22;
        sw = 0.96;
        hx = 4;
        hy = 2;
        arm = 1;
        arm2 = 1;
        ham = -0.9;
      } else if (A === 5) {
        none = 1;
        arm = sin(t * 6) * 0.7;
        arm2 = -sin(t * 6) * 0.7;
        hy = -Math.abs(cos(t * 6)) * 3;
        lean = 0.1;
      } else if (A === 13) {
        none = 1;
        const k = t < 0.5 ? smooth(t / 0.5) : 0;
        arm = t < 0.5 ? 1.2 * k : -1.7;
        lean = t < 0.5 ? -0.15 : 0.25;
        hx = t < 0.5 ? -2 : 5;
      } else if (A === 10) {
        none = 1;
        arm = -2.8;
        arm2 = 2.8;
        hy = 2;
      } else if (A === 14) {
        dz = 1;
        hy = 9;
        lean = 0.2;
        arm = 0.3;
        arm2 = 0.4;
        ham = 2.6;
        sq = 0.93;
        hx = 3;
      } else if (A === 11) {
        none = 1;
        arm = -1.1;
        lean = t > 0.85 ? 0.24 : -0.1;
        big = 1;
      } else if (A === 6) {
        arm = 2.1;
        arm2 = 2.1;
        ham = -2;
        hy = -3 + (G.frame % 4 < 2 ? 1 : 0);
        sw = 1.06;
      } else if (A === 7) {
        const k = Math.min(1, t / 0.8);
        y -= sin(k * PI) * 64;
        arm = -2.6;
        ham = -0.7;
        arm2 = -0.6;
        sq = 1 + sin(k * PI) * 0.08;
      } else if (A === 9) {
        const k = Math.min(1, Math.max(0, t - 1.1) / 0.5);
        hy = 9 * (1 - k);
        hx = 4 * (1 - k);
        lean = 0.16 * (1 - k);
        sq = 0.9 + 0.1 * k;
        arm = G.lerp(0.1, -1.9, k);
        ham = G.lerp(3, -0.6, k);
        if (t < 1.1 && G.frame % 40 === 0) G.float(e.x + 16, e.y - 44, 'z', '#ffd84a');
      }
      c.save();
      c.translate(Math.round(e.x), Math.round(y));
      c.scale(m, 1);
      c.translate(0, 20);
      c.rotate(lean);
      c.scale(1, sq);
      c.translate(0, -20);
      S(c, 'forge_arm', 0, 21, -16, { ...F, rot: -arm2 });
      if (A === 10) S(c, 'forge_anvil', 0, 0, -78 + sin(t * 20), { sx: 1.75, sy: 1.75 });
      if (A === 3) {
        c.fillStyle = '#fff6c0';
        c.fillRect(22, 0, 22, 3);
        c.fillStyle = '#ff8a1e';
        c.fillRect(22, 3, 22, 1);
      }
      S(c, 'forge_body', 0, 0, 0, { ...F, sx: sw, sy: 1 });
      S(c, 'forge_head', e.t * (A === 6 ? 14 : 7), 2 + hx, -28 + hy, {
        ...F,
        sx: A === 8 ? 1.12 : 1,
        sy: A === 4 ? 0.9 : 1,
      });
      const ax = -20;
      const ay = -16;
      const hxx = ax - sin(arm) * 20;
      const hyy = ay + cos(arm) * 20;
      if (!none) S(c, 'forge_ham', A === 1 || A === 7 ? 1 : 0, hxx, hyy, { ...F, rot: ham });
      if (big) {
        const a = m > 0 ? e.aux : PI - e.aux;
        const q = t > 0.85 ? a + PI - 0.1 : a + PI + 0.5;
        S(c, 'forge_gsword', 0, hxx, hyy + 6, { ...F, rot: q });
      }
      S(c, 'forge_arm', 0, ax, ay, { ...F, rot: arm });
      c.restore();
      if (dz) dazed(c, e, y - 62);
      if (G.frame % 5 === 0) {
        G.part({
          x: e.x + rnd(-10, 10),
          y: y - 30,
          vx: rnd(-8, 8),
          vy: rnd(-44, -20),
          life: 0.9,
          col: ['#ffd84a', '#ff8a1e'][G.frame % 2],
          size: 1,
        });
      }
      if (A === 3 && t % 0.3 < 0.02) {
        G.burst(e.x + 32 * m, e.y, 10, ['#fff', '#ffd84a', '#ff8a1e'], 130, 0.4);
      }
    },
    *brain(e) {
      if (!e.data.go) {
        const r = e.room;
        const L = [];
        if (r && r.w) {
          for (let y = 0; y < r.h; y++) {
            for (let x = 0; x < r.w; x++) {
              if (Math.min(x, r.w - 1 - x) + Math.min(y, r.h - 1 - y) < 3) L.push([x + r.x, y + r.y]);
            }
          }
        }
        arena(e, T.HAZ, L);
        {
          const b = box(e);
          const p = seat(b, b.cx + 70, b.cy + 6, 14);
          G.addObj('forge_bigan', p.x, p.y, {}, r && r.w ? r : null);
        }
        yield 1.5;
        G.castSfx('clink', e.x, e.y);
        yield 0.4;
        G.setAnim(e, 6);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f3_ring', e.x, e.y - 20, { b: 150, c: '#ffb52a', l: 0.7 });
        yield 1;
        G.setAnim(e, 0);
        e.flags &= ~16;
        e.data.go = true;
      }
      while (true) {
        const ph = e.data.ph || 0;
        const L =
          ph === 0
            ? [rhythm, toss, swords, hammerfall]
            : ph === 1
              ? [rhythm, toss, swords, anviltoss, greatsword, bellows]
              : [rhythm, toss, swords, anviltoss, greatsword, hammerfall, bellows];
        yield* pickAtk(e, L)(e);
        G.setAnim(e, 0);
        yield* during(ph ? 0.5 : 0.9, d => {
          const b = box(e);
          const a = G.ai.aim(e);
          e.face = cos(a) > 0 ? 1 : -1;
          e.x = G.clamp(e.x + cos(a) * 58 * d, b.x0 + 34, b.x1 - 34);
          e.y = G.clamp(e.y + sin(a) * 58 * d, b.y0 + 34, b.y1 - 28);
        });
      }
    },
    onHurt(e, dmg) {
      return boostHurt(e, dmg) * (e.data.bare ? 1.25 : 1);
    },
    onDeath(e) {
      wipe('forge_stuck', 'forge_bigan');
      bossEnd(e);
    },
  };
  const SRC = { src: 'Hephzibrand' };
  function* leap(e, x, y) {
    const b = box(e);
    x = G.clamp(x, b.x0 + 36, b.x1 - 36);
    y = G.clamp(y, b.y0 + 40, b.y1 - 30);
    G.setAnim(e, 7);
    G.castSfx('dash', e.x, e.y);
    yield* glide(e, x, y, 0.8, 30);
  }
  /** leaps; the floor rings where he lands. One ring, then two: dash through, or stand where it stayed cold */
  function* hammerfall(e) {
    const ph = e.data.ph || 0;
    for (let j = 0; j < (ph ? 3 : 2); j++) {
      const t = near(e);
      const b = box(e);
      const x = G.clamp(t.x + (t.vx || 0) * 0.3, b.x0 + 36, b.x1 - 36);
      const y = G.clamp(t.y - 8 + (t.vy || 0) * 0.3, b.y0 + 40, b.y1 - 30);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y: y + 8,
        r: 36,
        delay: 0.84,
        dmg: 2,
        kb: 170,
        style: 'blast',
        sfx: 'explode',
        ...SRC,
      });
      yield* leap(e, x, y);
      G.setAnim(e, 2);
      G.shake(6);
      const g = G.ai.aim(e) + G.R.range(-0.9, 0.9);
      haz('wave', { x, y: y + 8, v: 128, max: 300, g, gw: 0.34, src: 'the floor, ringing' });
      yield 0.55;
      if (ph) {
        haz('wave', { x, y: y + 8, v: 128, max: 300, g: g + G.R.pick([-1, 1]), gw: 0.34, src: 'the floor, ringing' });
      }
      yield 0.45;
    }
  }
  const bigAnvil = e => G.objs.find(o => o.type === 'forge_bigan');
  G.objTypes.forge_bigan = {
    r: 13,
    solid(o) {
      return !o.s.up;
    },
    blockShot(o) {
      return !o.s.up;
    },
    light(o) {
      return 30 + (o.s.n || 0) * 22;
    },
    draw(c, o) {
      if (o.s.up) return;
      G.pen(c).ell(o.dx, o.dy + 8, 20, 6, 'rgba(0,0,0,.45)');
      S(c, 'forge_anvil', 0, o.dx, o.dy, { sx: 1.75, sy: 1.75 });
      const n = o.s.n || 0;
      if (n) {
        G.glow(c, o.dx, o.dy - 4, 30, '#ff8a1e', 0.2 + n * 0.12);
        for (let i = 0; i < n; i++) {
          S(c, 'bk_forge_sword', 0, o.dx - 9 + i * 10, o.dy - 17, { rot: PI / 2 - 0.25 + i * 0.25 });
        }
        c.fillStyle = '#ff6a1a';
        for (const [x, y, w, h] of [
          [-6, -10, 2, 9],
          [-4, -2, 6, 2],
          [6, -12, 2, 7],
        ].slice(0, n + 1)) {
          c.fillRect((o.dx + x) | 0, (o.dy + y) | 0, w, h);
        }
      }
    },
  };
  function* walkTo(e, x, y, v, an = 0) {
    const b = box(e);
    x = G.clamp(x, b.x0 + 32, b.x1 - 32);
    y = G.clamp(y, b.y0 + 34, b.y1 - 24);
    let g = 0;
    if (e.anim !== an) G.setAnim(e, an);
    while (G.dist(e.x, e.y, x, y) > 4 && g < 6) {
      const d = (yield 0) || G.DT;
      g += d;
      const a = G.ang(e.x, e.y, x, y);
      const q = Math.min(v * d, G.dist(e.x, e.y, x, y));
      if (Math.abs(cos(a)) > 0.2) e.face = cos(a) > 0 ? 1 : -1;
      e.x += cos(a) * q;
      e.y += sin(a) * q;
    }
  }
  /** work: he goes to his anvil and beats time on it. Every blow is a ring across the shop. Learn the tune */
  function* rhythm(e) {
    const o = bigAnvil(e);
    if (!o || o.s.up) return;
    const ph = e.data.ph || 0;
    const s = e.x < o.x ? -1 : 1;
    yield* walkTo(e, o.x + s * 34, o.y - 12, 120);
    e.face = -s;
    const tune = [
      [1.3, 1.3, 1.3, 0.42, 1.7],
      [1.2, 0.42, 1.5, 1.2, 0.42, 1.7],
      [1.15, 0.42, 1.4, 0.42, 1.4, 1.15, 0.42, 1.7],
    ][ph];
    let g = G.R.range(0, TAU);
    for (const w of tune) {
      G.setAnim(e, 0);
      yield 0.02;
      G.setAnim(e, 1);
      yield Math.min(0.45, w * 0.6);
      G.setAnim(e, 2);
      G.castSfx('clink', o.x, o.y);
      G.castSfx('stomp', o.x, o.y);
      G.shake(3);
      G.castFx('f3_ring', o.x, o.y - 8, { b: 26, c: '#fff6c0', l: 0.2 });
      g += G.R.range(-0.9, 0.9);
      haz('wave', { x: o.x, y: o.y, v: 124, max: 420, g, gw: 0.24, src: 'the anvil' });
      const rest = Math.max(0.05, w - Math.min(0.45, w * 0.6) - 0.02);
      if (w > 1) {
        yield 0.16;
        const q = G.ang(o.x, o.y - 6, e.x, e.y) + (tune.length % 2 ? 1 : -1) * 1.05;
        const X = o.x + cos(q) * 40;
        const Y = o.y - 8 + sin(q) * 26;
        G.setAnim(e, 0);
        yield* glide(e, X, Y, rest - 0.16, 34);
        e.face = o.x > e.x ? 1 : -1;
      } else {
        yield rest;
      }
    }
    G.setAnim(e, 0);
    yield 0.3;
  }
  /** throws the hammer. Then, being a man with no hammer, has to go and get it (+25% damage while he walks) */
  HK.thrown = {
    step(h) {
      const k = Math.min(1, Math.max(0, h.t - h.arm) / h.T);
      h.x = G.lerp(h.x0, h.x1, k);
      h.y = G.lerp(h.y0, h.y1, k);
      h.z = sin(k * PI) * (h.zz || 14);
    },
    hit(h, p) {
      return h.t < h.arm + h.T && G.dist(h.x, h.y, p.x, p.y) < h.r + p.hitR;
    },
    draw(h, c, L) {
      if (!L || h.t < h.arm) return;
      if (h.t < h.arm + h.T) {
        G.draw(c, h.spr, 0, h.x, h.y - h.z, { rot: h.t * 16, sx: h.sx || 1 });
        G.part({ x: h.x + rnd(-6, 6), y: h.y - h.z, life: 0.3, col: '#ff8a1e', size: 3 });
      }
    },
  };
  G.objTypes.forge_stuck = {
    r: 12,
    light: 50,
    draw(c, o) {
      G.pen(c).ell(o.dx, o.dy + 4, 18, 5, 'rgba(0,0,0,.45)');
      S(c, 'forge_ham', 0, o.dx, o.dy - 34 + (o.t < 0.3 ? (G.frame % 4 < 2 ? 1 : -1) : 0), { rot: PI + 0.35 });
      G.glow(c, o.dx, o.dy, 30, '#ff8a1e', 0.25);
    },
  };
  function* toss(e) {
    const ph = e.data.ph || 0;
    const b = box(e);
    G.setAnim(e, 1);
    const a = G.ai.aim(e, 0.45);
    e.face = cos(a) > 0 ? 1 : -1;
    const R = ray(b, e.x, e.y, a, 24);
    const D = Math.min(R.d, G.ai.dist(e) + 90);
    const x = e.x + cos(a) * D;
    const y = e.y + sin(a) * D;
    const T1 = D / 330;
    tell(e, e.x, e.y, a, D, 28, 0.72);
    yield 0.72;
    G.setAnim(e, 5);
    G.castSfx('heavySlash', e.x, e.y);
    haz('thrown', {
      x0: e.x,
      y0: e.y,
      x1: x,
      y1: y,
      T: T1,
      r: 13,
      spr: 'bk_forge_bighammer',
      sx: 1.5,
      dmg: 2,
      life: T1 + 0.05,
      src: 'the great hammer',
    });
    yield T1;
    const o = G.addObj('forge_stuck', x, y, {}, e.room && e.room.w ? e.room : null);
    G.castSfx('explode', x, y);
    G.shake(6);
    haz('wave', {
      x,
      y,
      v: 128,
      max: ph ? 300 : 150,
      g: G.ang(x, y, near(e).x, near(e).y) + G.R.pick([-0.8, 0.8]),
      gw: 0.36,
      src: 'the floor, ringing',
    });
    yield 0.35;
    e.data.bare = true;
    let g = 0;
    while (G.dist(e.x, e.y, x, y - 6) > 16 && g < 7) {
      const d = (yield 0) || G.DT;
      g += d;
      const q = G.ang(e.x, e.y, x, y - 6);
      e.face = cos(q) > 0 ? 1 : -1;
      e.x += cos(q) * 52 * d;
      e.y += sin(q) * 52 * d;
      if (G.ai.dist(e) < 44 && !(e.data.sw > e.t)) {
        e.data.sw = e.t + 1.7;
        const c1 = G.ai.aim(e);
        SK(e, {
          shape: 'cone',
          ang: c1,
          arc: 1.5,
          len: 54,
          delay: 0.55,
          dmg: 1,
          style: 'slash',
          kb: 190,
          sfx: 'slash',
        });
        G.setAnim(e, 13);
        yield 0.75;
        G.setAnim(e, 5);
        g += 0.75;
      }
    }
    e.data.bare = false;
    G.delObj(o);
    G.setAnim(e, 1);
    G.castSfx('clink', x, y);
    yield 0.4;
    G.setAnim(e, 2);
    P(e, 'fan', { y: e.y + 8, k: 'forge_slag', n: 5, arc: 1.3, a: G.ai.aim(e), s: 104, sfx: 'stomp' });
    yield 0.4;
  }
  /** three swords that know your name. They turn badly. Walk them into the anvil: the third one breaks more than the anvil */
  HK.fly = {
    init(h) {
      h.a = h.a || 0;
      h.s = 40;
    },
    step(h, dt) {
      const p = G.player(h.tp);
      if (h.t < h.arm) {
        if (p) h.a = G.turn(h.a, G.ang(h.x, h.y, p.x, p.y), 5 * dt);
        return;
      }
      h.s = Math.min(h.v, h.s + 190 * dt);
      if (p && !p.downed && !p.dead) h.a = G.turn(h.a, G.ang(h.x, h.y, p.x, p.y - 3), h.turn * dt);
      h.x += cos(h.a) * h.s * dt;
      h.y += sin(h.a) * h.s * dt;
      if (h.t > h.arm + 0.5 && !G.shootable(G.tileAt(h.x, h.y))) {
        h.dead = 1;
        G.burst(h.x, h.y, 10, ['#fff', '#ffb52a'], 80, 0.4);
      }
    },
    hit(h, p) {
      return segD(p.x, p.y - 4, h.x - cos(h.a) * 8, h.y - sin(h.a) * 8, h.x + cos(h.a) * 11, h.y + sin(h.a) * 11) < 4;
    },
    on(h, p) {
      G.damagePlayer(p, G.dmgOf(h.dmg), h.src, h.a);
      h.dead = 1;
    },
    draw(h, c, L) {
      if (!L) {
        G.pen(c).ell(h.x, h.y + 8, 10, 3, 'rgba(0,0,0,.4)');
        return;
      }
      S(c, 'bk_forge_sword', h.t < h.arm ? 0 : 9, h.x, h.y - (h.t < h.arm ? 4 + sin(h.t * 9) * 2 : 0), {
        rot: h.a,
        sx: 1.2,
      });
      if (h.t > h.arm) {
        G.part({ x: h.x - cos(h.a) * 12, y: h.y - sin(h.a) * 12, life: 0.35, col: '#ff8a1e', size: 2 });
      }
    },
  };
  function* swords(e) {
    const ph = e.data.ph || 0;
    const o = bigAnvil(e);
    if (o) yield* walkTo(e, o.x + (e.x < o.x ? -40 : 40), o.y - 10, 120);
    G.setAnim(e, 3);
    const T1 = G.alive();
    const ids = [];
    for (let i = 0; i < 3 + (ph > 1) * 1 + Math.min(2, T1.length - 1); i++) {
      yield 0.3;
      G.castSfx('clink', e.x, e.y);
      const p = T1.length ? T1[i % T1.length] : null;
      ids.push(
        haz('fly', {
          x: e.x + (i - 1) * 26,
          y: e.y - 46,
          tp: p ? p.id : 0,
          arm: 1.1 - i * 0.12,
          v: 132 + ph * 8,
          turn: 1.75 + ph * 0.15,
          life: 6.4,
          src: 'a thrown sword',
        }),
      );
    }
    G.setAnim(e, 0);
    let hot = o && !o.s.up;
    yield* during(5.6, dt => {
      const t = near(e);
      const a = G.ang(e.x, e.y, t.x, t.y);
      const D = G.dist(e.x, e.y, t.x, t.y);
      const b = box(e);
      e.face = cos(a) > 0 ? 1 : -1;
      const q = D < 90 ? a + PI : a + 1.3;
      e.x = G.clamp(e.x + cos(q) * 46 * dt, b.x0 + 34, b.x1 - 34);
      e.y = G.clamp(e.y + sin(q) * 46 * dt, b.y0 + 36, b.y1 - 26);
      const A = bigAnvil(e);
      if (!A || A.s.up) return;
      for (const id of ids) {
        const h = hzGet(id);
        if (h && h.t > h.arm && Math.abs(h.x - A.x) < 24 && Math.abs(h.y - A.y) < 17) {
          hzDel(id);
          const n = (A.s.n || 0) + 1;
          G.setObj(A, { n });
          G.castSfx('clink', A.x, A.y);
          G.castFx('blast', A.x, A.y - 8, { r: 20, color: '#ffb52a' });
          if (n >= 3) {
            G.setObj(A, { n: 0 });
            G.castFx('f3_break', A.x, A.y, { c: ['#ffd84a', '#fff', '#716888'] });
            G.setBrain(e, staggered(e, 14, 3.2));
            return;
          }
        }
      }
    });
  }
  /** the anvil goes up. A shadow follows you about, and then it stops following you */
  HK.shadow = {
    step(h, dt) {
      const p = G.player(h.tp);
      if (h.t < h.T && p) {
        const a = G.ang(h.x, h.y, p.x, p.y);
        const d = Math.min(116 * dt, G.dist(h.x, h.y, p.x, p.y));
        h.x += cos(a) * d;
        h.y += sin(a) * d;
      }
    },
    draw(h, c, L) {
      const k = Math.min(1, h.t / (h.T + h.lk));
      if (!L) {
        G.pen(c).ell(h.x, h.y, 12 + k * 22, 6 + k * 11, 'rgba(0,0,0,.6)');
        return;
      }
      const lk = h.t - h.T;
      c.strokeStyle = lk > 0 ? '#ff5a3a' : '#ffb52a';
      c.globalAlpha = 0.8;
      c.beginPath();
      c.ellipse(h.x, h.y, 34 * (1.6 - 0.6 * k), 17 * (1.6 - 0.6 * k), 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
      const f = h.T + h.lk - h.t;
      if (f < 0.28) S(c, 'forge_anvil', 0, h.x, h.y - (f / 0.28) * 190, { sx: 1.75, sy: 1.75 });
    },
  };
  function* anviltoss(e) {
    const o = bigAnvil(e);
    if (!o || o.s.up) return;
    const ph = e.data.ph || 0;
    yield* walkTo(e, o.x + (e.x < o.x ? -20 : 20), o.y - 6, 130);
    G.setAnim(e, 4);
    yield 0.4;
    G.setObj(o, { up: 1 });
    G.setAnim(e, 10);
    G.castSfx('gear', e.x, e.y);
    yield 0.5;
    let sx = e.x;
    let sy = e.y;
    for (let j = 0; j < 1 + (ph > 1); j++) {
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      const p = G.R.pick(G.alive()) || near(e);
      const T1 = 1.35;
      const lk = 0.62;
      const id = haz('shadow', { x: sx, y: sy, tp: p.id || 0, T: T1, lk, life: T1 + lk });
      yield* during(T1, dt => {
        const a = G.ai.aim(e);
        e.face = cos(a) > 0 ? 1 : -1;
        if (G.ai.dist(e) < 80) {
          const b = box(e);
          e.x = G.clamp(e.x - cos(a) * 40 * dt, b.x0 + 34, b.x1 - 34);
          e.y = G.clamp(e.y - sin(a) * 40 * dt, b.y0 + 36, b.y1 - 26);
        }
      });
      const h = hzGet(id);
      const b = box(e);
      sx = G.clamp(h ? h.x : p.x, b.x0 + 26, b.x1 - 26);
      sy = G.clamp(h ? h.y : p.y, b.y0 + 24, b.y1 - 20);
      hzSet(id, { x: Math.round(sx), y: Math.round(sy), T: 0, t: T1 });
      hzSet(id, { T: T1, tp: 0 });
      G.strike({
        team: 'e',
        shape: 'circle',
        x: sx,
        y: sy,
        r: 33,
        delay: lk,
        dmg: 2,
        kb: 180,
        style: 'blast',
        sfx: 'explode',
        src: 'an anvil',
      });
      yield lk;
      G.shake(9);
      haz('wave', {
        x: sx,
        y: sy,
        v: 130,
        max: 340,
        g: G.ang(sx, sy, near(e).x, near(e).y) + G.R.pick([-0.7, 0.7]),
        gw: 0.34,
        src: 'the floor, ringing',
      });
      crater(e, sx, sy);
      if (j < (ph > 1)) {
        G.setAnim(e, 0);
        yield 0.5;
        G.setAnim(e, 1);
        yield 0.3;
      }
    }
    const s = seat(box(e), sx, sy + 26, 13);
    G.setObj(o, { up: 0, x: s.x, y: s.y });
    G.castSfx('stomp', s.x, s.y);
    G.setAnim(e, 0);
    yield 0.4;
  }
  /** craters stay (three at a time) */
  const crater = (e, x, y) => {
    const X = Math.floor(x / 16);
    const Y = Math.floor(y / 16);
    const L = [
      [X, Y],
      [X + 1, Y],
      [X - 1, Y],
      [X, Y + 1],
      [X, Y - 1],
    ].filter(([a, b]) => G.tile(a, b) === T.FLOOR && !(e.data.mem && e.data.mem.has(a + ',' + b)));
    arena(e, T.HAZ, L);
    const C = (e.data.cr = e.data.cr || []);
    C.push(L);
    if (C.length > 3) {
      const old = C.shift();
      if (old.length) G.cast('f3_tiles', T.FLOOR, old.flat());
      for (const [a, b] of old) e.data.mem.delete(a + ',' + b);
    }
  };
  /** the commission nobody collected: he drags it through the floor, and the floor does not close up again for a while */
  HK.trench = {
    step(h) {
      h.pg = G.clamp((h.t - h.arm) / h.T, 0, 1);
    },
    hit(h, p) {
      return h.pg > 0 && segD(p.x, p.y, h.x0, h.y0, G.lerp(h.x0, h.x1, h.pg), G.lerp(h.y0, h.y1, h.pg)) < 7;
    },
    draw(h, c, L) {
      if (!h.pg) return;
      const X = G.lerp(h.x0, h.x1, h.pg);
      const Y = G.lerp(h.y0, h.y1, h.pg);
      const f = Math.min(1, h.life - h.t);
      c.beginPath();
      c.moveTo(h.x0, h.y0);
      c.lineTo(X, Y);
      c.lineCap = 'round';
      if (!L) {
        c.globalAlpha = f;
        for (const [w, col] of [
          [16, '#130e18'],
          [12, '#8a1810'],
          [9, '#ee5a14'],
          [5, '#ff9422'],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.stroke();
        }
      } else {
        c.globalAlpha = f * 0.8;
        c.strokeStyle = '#ffe07a';
        c.lineWidth = 2;
        c.setLineDash([9, 5, 3, 6]);
        c.lineDashOffset = h.t * 14;
        c.stroke();
        const q = Math.random();
        if (G.frame % 2) {
          G.part({
            x: G.lerp(h.x0, X, q),
            y: G.lerp(h.y0, Y, q),
            vy: -34,
            vx: rnd(-8, 8),
            life: 0.6,
            col: '#ffb52a',
            size: 2,
          });
        }
      }
    },
  };

  function* greatsword(e) {
    const ph = e.data.ph || 0;
    G.setAnim(e, 6);
    G.castSfx('steam', e.x, e.y);
    G.castFx('f3_puff', e.x, e.y, { n: 40, c: ['#fff', '#cfe6f4'], s: 80, l: 1 });
    yield 0.6;
    for (let j = 0; j < 2 + (ph > 1); j++) {
      const a = G.ai.aim(e, 0.3);
      const R = ray(box(e), e.x, e.y, a, 34);
      const D = Math.max(60, R.d);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 11);
      e.aux = G.r2(a);
      tell(e, e.x, e.y + 14, a, D, 30, 0.85);
      yield 0.85;
      const T1 = D / 250;
      const x0 = e.x;
      const y0 = e.y;
      haz('trench', {
        x0,
        y0: y0 + 16,
        x1: x0 + cos(a) * D,
        y1: y0 + 16 + sin(a) * D,
        T: T1,
        life: 9,
        dmg: 1,
        src: 'an unfinished sword',
      });
      const bd = haz('body', { eid: e.id, r: 22, life: T1, dmg: 2, src: 'an unfinished sword' });
      G.castSfx('fireball', x0, y0);
      yield* during(T1, (d, t) => {
        const k = Math.min(1, t / T1);
        e.x = x0 + cos(a) * D * k;
        e.y = y0 + sin(a) * D * k;
      });
      hzDel(bd);
      G.shake(6);
      G.castSfx('stomp', e.x, e.y);
      P(e, 'fan', { k: 'forge_ember', n: 7, arc: 2, a: a + PI, s: 86 });
      yield 0.7;
    }
    G.setAnim(e, 8);
    yield 0.9;
    G.setAnim(e, 0);
  }
  /** breathes the whole room in, then returns it */
  function* bellows(e) {
    const b = box(e);
    yield* leap(e, b.cx, b.cy - 12);
    G.setAnim(e, 4);
    wind(1, e.x, e.y, 50, 0.5, 1.5);
    SK(e, { shape: 'circle', r: 50, delay: 2, dmg: 2, style: 'fire', kb: 120, sfx: 'fireball', ...SRC });
    for (let i = 0; i < 3; i++) {
      yield 0.6;
      const n = 9;
      const L = [];
      const a0 = G.R.range(0, 1);
      for (let q = 0; q < n; q++) {
        const a = a0 + (q / n) * TAU;
        const x = e.x + cos(a) * 150;
        const y = e.y + sin(a) * 110;
        if (inB(b, x, y, 6)) L.push(x, y, G.ang(x, y, e.x, e.y), 0.5);
      }
      hang(L, { k: 'forge_ember', s: 70, life: 1.9, ...SRC });
    }
    yield 0.2;
    G.setAnim(e, 8);
    wind(1, e.x, e.y, -46, 0, 1.6);
    const a = G.ai.aim(e);
    for (let i = 0; i < 4; i++) {
      const q = G.ai.aim(e);
      P(e, 'rand', {
        y: e.y - 14,
        k: i % 2 ? 'forge_slag' : 'forge_ember',
        n: 13,
        arc: 1.7,
        a: q,
        s: 60,
        s2: 130,
        sfx: 'fire',
      });
      yield* during(0.3, d => {
        e.x = G.clamp(e.x + cos(q) * 62 * d, b.x0 + 34, b.x1 - 34);
        e.y = G.clamp(e.y + sin(q) * 62 * d, b.y0 + 36, b.y1 - 26);
      });
    }
    G.setAnim(e, 4);
    yield 0.7;
  } // out of breath
  /** the tide: lava eats the corners (phase 2), then the four sides (phase 3) */
  function* smithPhase(e, ph) {
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    wipe('forge_stuck');
    e.data.bare = false;
    {
      const o = bigAnvil(e);
      if (o) G.setObj(o, { up: 0 });
    }
    e.flags |= 16;
    const b = box(e);
    yield* leap(e, b.cx, b.cy - 8);
    G.setAnim(e, 6);
    G.castSfx('bossRoar', e.x, e.y);
    G.castFx('f3_ring', e.x, e.y, { b: 180, c: '#ff8a1e', l: 0.8 });
    const r = e.room;
    const L = [];
    if (r.w) {
      for (let y = 0; y < r.h; y++) {
        for (let x = 0; x < r.w; x++) {
          const cx = Math.min(x, r.w - 1 - x);
          const cy = Math.min(y, r.h - 1 - y);
          const door = (r.doors || []).some(d => Math.abs(d.x - r.x - x) + Math.abs(d.y - r.y - y) < 5);
          if (ph === 1 ? cx + cy < 5 : !door && (cx + cy < 6 || cx < 1 || cy < 1)) {
            L.push([x + r.x, y + r.y]);
          }
        }
      }
      for (const [x, y] of L) {
        if (G.tile(x, y) === T.FLOOR && (x + y) % 2 === 0) {
          G.strike({
            team: 'e',
            shape: 'rect',
            x: x * 16 + 8,
            y: y * 16 + 8,
            len: 32,
            w: 16,
            ang: 0,
            delay: 1.5,
            active: 0.1,
            dmg: 0,
            style: 'fire',
            ...SRC,
          });
        }
      }
      yield 1.5;
      arena(e, T.HAZ, L);
      G.castSfx('fireball', e.x, e.y);
    }
    yield 0.4;
    e.flags &= ~16;
    e.data.busy = false;
    G.setAnim(e, 0);
  }
  G.f3.atk.smith = { rhythm, toss, swords, hammerfall, anviltoss, greatsword, bellows };
}
