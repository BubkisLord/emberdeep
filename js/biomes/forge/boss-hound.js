// Emberforge — boss: forge_hound.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const {
    rnd,
    art,
    box,
    inB,
    P,
    SK,
    near,
    hang,
    glide,
    during,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    wipe,
    bossOf,
    seat,
    haz,
    hzSet,
    steer,
  } = kit;
  const H = 'forge_hound';

  // ############ FORGE, second boss: The Hound ############

  const S = G.draw;
  const IR = ['#241f2e', '#453d55', '#716888', '#aca4bc', '#ebe7f2'];

  // the collar, and two links of a chain

  art(
    'forge_trough',
    54,
    28,
    2,
    (px, f, x) => {
      px(0, 5, 54, 21, '#4a2822');
      px(0, 5, 54, 3, '#8a5a3a');
      px(0, 23, 54, 3, '#2c1618');
      px(3, 8, 48, 14, '#0f2a40');
      if (!f) {
        px(3, 9, 48, 13, '#2a6a8a');
        px(3, 9, 48, 2, '#17405c');
        for (const [a, b, w] of [
          [7, 13, 9],
          [22, 16, 12],
          [38, 12, 8],
          [12, 19, 7],
          [35, 19, 11],
        ]) {
          px(a, b, w, 1, '#8fdcf0');
        }
      } else {
        px(8, 19, 12, 2, '#2a6a8a');
        px(30, 20, 9, 1, '#2a6a8a');
      }
      for (const X of [9, 42]) {
        px(X, 4, 4, 23, IR[2]);
        px(X, 4, 1, 23, IR[3]);
      }
    },
    { ox: 28, oy: 16 },
  );
  const Q = { src: 'The Hound' };
  const ham = () => G.objs.find(o => o.type === 'forge_fetch');
  G.objTypes.forge_trough = {
    r: 22,
    flat: true,
    draw(c, o) {
      S(c, 'forge_trough', o.s.dry ? 1 : 0, o.dx, o.dy);
      if (!o.s.dry && G.frame % 16 === 0) {
        G.part({ x: o.dx + rnd(-20, 20), y: o.dy - 4, vy: -12, life: 0.9, col: '#8fdcf0', size: 1 });
      }
    },
    update(o, dt) {
      if (o.s.dry) {
        o.dt = (o.dt || 0) + dt;
        if (o.dt > 14) {
          o.dt = 0;
          G.setObj(o, { dry: 0 });
          G.castSfx('splash', o.x, o.y);
        }
      }
    },
  };
  G.objTypes.forge_fetch = {
    r: 9,
    light(o) {
      return o.s.cd ? 20 : 48;
    },
    label(o, p) {
      return o.s.fl || o.s.dog || o.s.cd ? false : o.s.by ? (o.s.by === p.id ? 'Throw' : false) : 'Pick up the hammer';
    },
    use(o, p) {
      if (o.s.fl || o.s.dog || o.s.cd) return;
      if (!o.s.by) {
        G.setObj(o, { by: p.id });
        G.castSfx('clink', o.x, o.y);
        return;
      }
      if (o.s.by !== p.id) return;
      let tx = p.x;
      let ty = p.y;
      for (let d = 6; d <= 176; d += 6) {
        const x = p.x + cos(p.aim) * d;
        const y = p.y + sin(p.aim) * d;
        if (!G.shootable(G.tileAt(x, y)) || (o.room && !G.inRoom(o.room, x, y, 10))) break;
        tx = x;
        ty = y;
      }
      o.from = p.id;
      G.setObj(o, { by: 0, fl: 1, sx: Math.round(p.x), sy: Math.round(p.y), tx: Math.round(tx), ty: Math.round(ty) });
      G.castSfx('heavySlash', p.x, p.y);
    },
    onState(o, q) {
      if (q.fl) o.ft = 0;
    },
    tick(o, dt) {
      if (o.s.by) {
        const p = G.player(o.s.by);
        if (p) {
          o.x = o.dx = p.x;
          o.y = o.dy = p.y;
        }
      } else if (o.s.dog) {
        const e = bossOf(H);
        if (e) {
          o.x = o.dx = e.x + e.face * 38;
          o.y = o.dy = e.y;
        }
      } else if (o.s.fl) {
        o.ft = Math.min(0.6, (o.ft || 0) + dt);
        const k = o.ft / 0.6;
        o.x = o.dx = G.lerp(o.s.sx, o.s.tx, k);
        o.y = o.dy = G.lerp(o.s.sy, o.s.ty, k);
      }
    },
    update(o, dt) {
      if (o.s.by) {
        const p = G.player(o.s.by);
        if (!p || p.downed || p.dead) G.setObj(o, { by: 0, x: o.x, y: o.y });
      }
      if (o.s.fl && o.ft >= 0.6) {
        G.setObj(o, { fl: 0, x: o.s.tx, y: o.s.ty });
        G.castSfx('clink', o.x, o.y);
        G.castFx('dust', o.x, o.y);
        const e = bossOf(H);
        if (e) e.data.want = o.from || 1;
      }
      if (o.s.cd) {
        o.c = (o.c || 0) + dt;
        if (o.c > 7) {
          o.c = 0;
          G.setObj(o, { cd: 0 });
          G.castSfx('chime', o.x, o.y);
          G.castFx('f3_ring', o.x, o.y, { b: 26, c: '#ffd84a' });
        }
      }
    },
    draw(c, o) {
      if (o.s.dog) return;
      const k = o.s.fl ? o.ft / 0.6 : 0;
      const h = o.s.by ? 26 + sin(G.time * 5) : o.s.fl ? sin(k * PI) * 34 + 10 * (1 - k) : 0;
      const hot = !o.s.cd;
      if (h) G.pen(c).ell(o.dx, o.dy + 2, 8, 3, 'rgba(0,0,0,.35)');
      if (hot) G.glow(c, o.dx, o.dy - h, 26, '#ff8a1e', 0.3 + 0.1 * sin(G.time * 5));
      S(c, 'forge_dham', hot ? 1 : 0, o.dx, o.dy - h, { rot: o.s.fl ? k * 13 : o.s.by ? -0.3 : 0.2 });
      if (hot && !o.s.by && !o.s.fl && G.time % 1.6 < 0.8) {
        c.fillStyle = '#fff6c0';
        G.dot(c, (o.dx - 1) | 0, (o.dy - 18 - ((G.time * 6) % 3)) | 0, 3);
      }
    },
  };
  /** draws the whole dog around 0,0 facing right */
  function dog(c, A, t, T0, F) {
    const run = A === 1 || A === 11 || A === 17;
    const g = T0 * 15;
    let y = 0;
    let rot = 0;
    let hx = 25;
    let hy = -16;
    let hr = 0;
    let hf = 0;
    let tail = sin(T0 * 3) * 0.15 + 0.2;
    let L = [0, 0, 0, 0];
    let bx = 1;
    let by = 1;
    let drop = 0;
    if (run) {
      L = [sin(g) * 0.95, sin(g + 0.7) * 0.95, sin(g + PI) * 0.95, sin(g + PI + 0.7) * 0.95];
      y = -Math.abs(sin(g)) * 6;
      rot = sin(g + 0.6) * 0.09;
      bx = 1 + sin(g) * 0.06;
      tail = 0.5 + sin(g) * 0.2;
      hf = A === 1 ? 0 : 3;
      if (A !== 1) tail = sin(T0 * 26) * 0.6;
    } else if (A === 16) {
      const q = T0 * 9;
      L = [sin(q) * 0.5, sin(q + PI) * 0.5, sin(q + PI) * 0.5, sin(q) * 0.5];
      y = -Math.abs(sin(q)) * 2;
      hf = 3;
      tail = 0.3 + sin(T0 * 9) * 0.3;
      hr = sin(q) * 0.05;
    } else if (A === 15) {
      rot = -0.42;
      y = 6;
      hx = 20;
      hy = -21;
      hr = 0.3 + sin(t * 9) * 0.3;
      hf = 4;
      tail = -0.6;
      L = [-0.9, -0.75, 0.42, 0.5];
    } else if (A === 2) {
      rot = 0.13;
      y = 5;
      hy = -9;
      hr = 0.12;
      tail = 0.7 + sin(T0 * 14) * 0.15;
      L = [0.5, 0.4, -0.5, -0.6];
    } else if (A === 3) {
      L = [-1.1, -1, 1.1, 1.2];
      rot = -0.14;
      tail = 0.6;
      bx = 1.08;
    } else if (A === 4) {
      const k = Math.max(0, 1 - (t % 0.62) / 0.16);
      hf = t % 0.62 < 0.26 ? 1 : 0;
      hr = -0.3 - k * 0.25;
      hx = 25 + k * 5;
      y = -k * 3;
      tail = 0.5;
    } else if (A === 5) {
      const w = sin(t * 44);
      rot = w * 0.1;
      bx = 1 + w * 0.05;
      hr = -w * 0.5;
      hf = 4;
      tail = w * 0.9;
    } else if (A === 6) {
      L = [0.2, -0.2, sin(t * 26) * 0.9 - 0.4, sin(t * 26 + PI) * 0.9 - 0.4];
      rot = 0.22;
      hy = -5;
      hx = 27;
      hr = 0.5;
      tail = sin(t * 20) * 0.4 + 0.5;
    } else if (A === 7) {
      rot = -0.42;
      y = 4;
      hx = 21;
      hy = -23;
      hr = -0.95 + sin(t * 3) * 0.06;
      hf = 1;
      tail = -0.5;
      L = [-0.9, -0.75, 0.42, 0.5];
    } else if (A === 8) {
      rot = -0.42;
      y = 6;
      hx = 20;
      hy = -21;
      hr = 0.55 + sin(t * 2) * 0.05;
      hf = 2;
      tail = -0.6;
      L = [-0.9, -0.75, 0.42, 0.5];
    } else if (A === 9 || A === 14) {
      drop = 1;
      hx = 30;
      hy = 2;
      hr = 0.12;
      hf = A === 9 && t > 1.2 ? 2 : 4;
      tail = -0.35;
      by = 1 + sin(T0 * 1.6) * 0.025;
    } else if (A === 10) {
      hf = 3;
      hr = -0.12;
      tail = sin(T0 * 26) * 0.8;
      y = -Math.abs(sin(T0 * 13)) * 2;
    } else if (A === 12) {
      rot = -0.12;
      L = [-0.9, -0.8, -0.8, -0.7];
      y = 3;
      hf = 0;
      tail = 0.8;
    } else if (A === 13) {
      hr = -0.3;
      hy = -21;
      hf = 3;
      tail = sin(T0 * 30) * 0.5;
    } else {
      hf = T0 % 1.2 < 0.6 ? 3 : 0;
      hr = sin(T0 * 5) * 0.03;
      by = 1 + sin(T0 * 5) * 0.02;
    }
    c.save();
    c.translate(0, y + (drop ? 15 : 7));
    const leg = (i, X, Y) =>
      S(c, 'forge_dleg', 0, X, Y - (drop ? 2 : 7), { ...F, rot: drop ? (X > 0 ? -1.45 : 1.3) : L[i] });
    c.rotate(rot);
    S(c, 'forge_dtail', T0 * 8, -28, -10, { ...F, rot: tail });
    leg(0, -18, 2);
    leg(2, 21, 2);
    S(c, 'forge_dbody', T0 * 7, 0, -9, { ...F, sx: bx, sy: by });
    leg(1, -24, 4);
    leg(3, 14, 4);
    c.rotate(-rot);
    S(c, 'forge_dcoll', 0, hx - 4, hy + 5, { ...F, rot: 0.15 });
    S(c, 'forge_dhead', hf, hx, hy, { ...F, rot: hr });
    if (A === 17) S(c, 'forge_keg', (G.frame >> 3) & 1, hx + 30, hy + 8, { rot: 0.2 });
    if (A === 11 || (A === 10 && T0 >= 0 && ham() && ham().s.dog)) {
      S(c, 'forge_dham', 1, hx + 22, hy + 7, { rot: hr - 0.1 });
    }
    c.restore();
  }
  G.objTypes.forge_houndrest = {
    r: 1,
    light(o) {
      return Math.max(0, 70 - o.t * 7);
    },
    draw(c, o) {
      c.save();
      c.translate(o.dx, o.dy);
      G.pen(c).ell(0, 10, 34, 8, 'rgba(0,0,0,.35)');
      c.scale(o.s.f || 1, 1);
      S(c, 'forge_dham', 0, 54, 25, { rot: 0.06 });
      dog(c, 14, o.t, o.t < 9 ? o.t : 9, {});
      c.restore();
      if (o.t < 9 && G.frame % 7 === 0) {
        G.part({ x: o.dx + rnd(-26, 26), y: o.dy - 8, vy: -20, life: 1.2, col: '#ffb52a' });
      }
    },
  };
  G.enemies[H] = {
    name: 'The Hound',
    title: 'The Furnace’s Teeth',
    floor: 3,
    boss: true,
    hp: 980,
    speed: 110,
    r: 18,
    color: '#f0902e',
    heavy: true,
    anchored: true,
    fly: true,
    drawHidden: true,
    sh: 14,
    light: 90,
    immune: ['burn'],
    onHurt: boostHurt,
    init(e) {
      e.anim = 9;
      e.flags |= 16;
    },
    think(e) {
      if (e.data.want && e.data.go && !e.data.busy && e.anim !== 3 && e.anim !== 18) {
        const w = e.data.want;
        e.data.want = 0;
        e.data.busy = true;
        G.clearBullets(e.x, e.y, 90);
        G.setBrain(e, fetch(e, w));
        return;
      }
      phase(e, [0.67, 0.34], kindle);
    },
    draw(c, e, o) {
      const A = e.anim;
      if (A === 18) {
        G.pen(c).ell(e.x, e.y + 8, 24 + sin(e.t * 20) * 2, 9, '#3a2d40');
        G.pen(c).ell(e.x - 3, e.y + 5, 17, 6, '#5b485e');
        S(c, 'forge_dtail', e.t * 14, e.x - 6, e.y + 2, { rot: 1.1 + sin(e.t * 22) * 0.35 });
        if (G.frame % 2) {
          G.part({
            x: e.x + rnd(-20, 20),
            y: e.y + 6,
            vy: rnd(-60, -20),
            vx: rnd(-20, 20),
            grav: 160,
            life: 0.5,
            col: ['#5b485e', '#3a2d40', '#ff8a1e'][(Math.random() * 3) | 0],
            size: 2,
          });
        }
        return;
      }
      const h = A === 3 ? sin(Math.min(1, e.at / 0.8) * PI) * 50 : 0;
      c.save();
      c.translate(Math.round(e.x) + (A === 5 ? (G.frame % 4 < 2 ? 1 : -1) : 0), Math.round(e.y - h));
      c.scale(e.face, 1);
      dog(c, A, e.at, e.t, { flash: o.flash });
      c.restore();
      if (G.frame % 3 === 0) {
        G.part({
          x: e.x + rnd(-28, 28),
          y: e.y - 14 - h + rnd(-8, 4),
          vx: A === 1 ? -e.face * 30 : rnd(-6, 6),
          vy: rnd(-36, -14),
          life: 0.7,
          col: ['#ffd070', '#f0902e', '#c4521e'][(Math.random() * 3) | 0],
          size: Math.random() < 0.3 ? 2 : 1,
        });
      }
      if (A === 12 && G.frame % 2) {
        G.part({
          x: e.x + e.face * 20,
          y: e.y + 14,
          vx: e.face * 40 + rnd(-20, 20),
          vy: rnd(-40, -8),
          life: 0.4,
          col: '#8b7290',
          size: 2,
          grav: 80,
        });
      }
      if (A === 15) dazed(c, e, e.y - 52);
      if (A === 8) {
        dazed(c, e, e.y - 52);
        if (G.frame % 2) {
          G.part({
            x: e.x + rnd(-24, 24),
            y: e.y,
            vy: rnd(-50, -20),
            life: 0.9,
            col: Math.random() < 0.5 ? '#fff' : '#cfe6f4',
            size: 3,
          });
        }
      }
      if (A === 13) G.text(c, '!', e.x + e.face * 26, e.y - 62, '#ffd84a', 'c', 2);
      if (A === 9 && e.at < 1.2 && G.frame % 40 === 0) {
        G.float(e.x + 30 * e.face, e.y - 18, 'z', '#ffd070');
      }
    },
    *brain(e) {
      if (!e.data.go) {
        const b = box(e);
        const R = e.room && e.room.w ? e.room : null;
        for (const [u, v] of [
          [-0.32, 0.02],
          [0.32, 0.02],
          [0, 0.33],
        ]) {
          const p = seat(b, b.cx + u * b.w, b.cy + v * b.h, 12);
          G.addObj('forge_trough', p.x, p.y, {}, R);
        }
        const p = seat(b, b.cx + 46, b.cy + 34, 8);
        G.addObj('forge_fetch', p.x, p.y, {}, R);
        yield 1.3;
        G.castSfx('whisper', e.x, e.y);
        yield 0.5;
        G.setAnim(e, 13);
        yield 0.6;
        G.setAnim(e, 4);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f3_ring', e.x, e.y - 10, { b: 140, c: '#ffd070', l: 0.6 });
        yield 0.6;
        e.flags &= ~16;
        G.setAnim(e, 0);
        e.data.go = true;
      }
      while (true) {
        const ph = e.data.ph || 0;
        const L =
          ph === 0
            ? [pounce, drift, gift, bark, laps]
            : ph === 1
              ? [pounce, drift, gift, burrow, shake, laps]
              : [pounce, drift, gift, burrow, howl, laps, bark];
        yield* pickAtk(e, L)(e);
        yield* prowl(e, ph ? 0.9 : 1.4);
      }
    },
    onDeath(e) {
      wipe('forge_fetch');
      bossEnd(e);
      G.addObj('forge_houndrest', e.x, e.y, { f: e.face }, e.room && e.room.w ? e.room : null);
    },
  };
  function* skid(e, a, v, f = 2.6, fn) {
    G.setAnim(e, 12);
    const b = box(e);
    while (v > 24) {
      const d = (yield 0) || G.DT;
      v *= Math.exp(-f * d);
      e.x = G.clamp(e.x + cos(a) * v * d, b.x0 + 26, b.x1 - 26);
      e.y = G.clamp(e.y + sin(a) * v * d, b.y0 + 24, b.y1 - 18);
      if (fn && fn()) return true;
    }
    return false;
  }
  function* runTo(e, x, y, v, an = 1, fn) {
    const b = box(e);
    x = G.clamp(x, b.x0 + 26, b.x1 - 26);
    y = G.clamp(y, b.y0 + 24, b.y1 - 18);
    G.setAnim(e, an);
    let g = 0;
    while (G.dist(e.x, e.y, x, y) > 7 && g < 4) {
      const d = (yield 0) || G.DT;
      g += d;
      const a = G.ang(e.x, e.y, x, y);
      const s = Math.min(v * d, G.dist(e.x, e.y, x, y));
      if (Math.abs(cos(a)) > 0.15) e.face = cos(a) > 0 ? 1 : -1;
      e.x += cos(a) * s;
      e.y += sin(a) * s;
      if (fn && fn()) return true;
    }
    return false;
  }
  /** he cannot help it */
  function* fetch(e, pid) {
    const o = ham();
    if (!o) {
      e.data.busy = false;
      return;
    }
    e.face = o.x > e.x ? 1 : -1;
    G.setAnim(e, 13);
    G.castSfx('chime', e.x, e.y);
    yield 0.4;
    const wet = () =>
      G.objs.find(q => q.type === 'forge_trough' && !q.s.dry && Math.abs(q.x - e.x) < 34 && Math.abs(q.y - e.y) < 24);
    let a = G.ang(e.x, e.y, o.x, o.y);
    let hit = yield* runTo(e, o.x, o.y, 265, 1, () => {
      a = G.dist(e.x, e.y, o.x, o.y) > 16 ? G.ang(e.x, e.y, o.x, o.y) : a;
      return false;
    });
    G.setObj(o, { dog: 1 });
    G.castSfx('clink', e.x, e.y);
    hit = !!wet() || (yield* skid(e, a, 250, 2.7, () => !!wet()));
    if (hit) {
      const w = wet();
      if (w) {
        G.setObj(w, { dry: 1 });
        e.x = w.x;
        e.y = w.y - 6;
      }
      G.castSfx('splash', e.x, e.y);
      G.castSfx('steam', e.x, e.y);
      G.castFx('f3_puff', e.x, e.y - 8, { n: 60, c: ['#fff', '#cfe6f4', '#8fdcf0'], s: 90, l: 1.2 });
      yield* staggered(e, 8, 3.1);
      e.data.busy = true;
    }
    const p = G.player(pid);
    const b = box(e);
    const t = p && !p.downed && !p.dead ? p : near(e);
    const q = G.ang(t.x, t.y, e.x, e.y);
    yield* runTo(e, t.x + cos(q) * 54, t.y + sin(q) * 40, 150, 11);
    e.face = t.x > e.x ? 1 : -1;
    G.setAnim(e, 10);
    yield 1;
    const h = ham();
    if (h) {
      const s = seat(b, e.x + e.face * 40, e.y + 8, 5);
      G.setObj(h, { dog: 0, cd: 1, x: s.x, y: s.y });
      G.castSfx('clink', s.x, s.y);
    }
    G.setAnim(e, 0);
    yield 0.5;
    e.data.busy = false;
  }
  /** between things he trots round you, wide, tongue out */
  function* prowl(e, D) {
    const w = G.R.pick([-1, 1]);
    G.setAnim(e, 16);
    yield* during(D, dt => {
      const p = near(e);
      const b = box(e);
      const a = G.ang(p.x, p.y, e.x, e.y) + w * 0.9;
      steer(
        e,
        dt,
        G.clamp(p.x + cos(a) * 105, b.x0 + 40, b.x1 - 40),
        G.clamp(p.y + sin(a) * 84, b.y0 + 36, b.y1 - 30),
        112,
        420,
        28,
      );
    });
    e.vx = e.vy = 0;
    G.setAnim(e, 0);
  }
  /** play-bow, bound, land, slide */
  function* pounce(e) {
    const ph = e.data.ph || 0;
    for (let i = 0; i < 3 + (ph > 1); i++) {
      const t = near(e);
      const b = box(e);
      e.face = t.x > e.x ? 1 : -1;
      G.setAnim(e, 2);
      yield i ? 0.3 : 0.55;
      const x = G.clamp(t.x + (t.vx || 0) * 0.35, b.x0 + 28, b.x1 - 28);
      const y = G.clamp(t.y + (t.vy || 0) * 0.35, b.y0 + 26, b.y1 - 20);
      const a = G.ang(e.x, e.y, x, y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 34,
        delay: 0.84,
        dmg: 2,
        kb: 160,
        style: 'blast',
        sfx: 'stomp',
        ...Q,
      });
      G.setAnim(e, 3);
      G.castSfx('dash', e.x, e.y);
      yield* glide(e, x, y, 0.8, 24);
      const g = G.ai.aim(e) + G.R.range(-0.6, 0.6);
      P(e, 'ring', { k: 'forge_wave', n: 26, a: g, gap: [g, 0.4], s: 92 });
      if (ph) P(e, 'ring', { k: 'forge_ember', n: 13, a: g, s: 58 });
      let k = 0;
      yield* skid(e, a, 170, 3.4, () => {
        if (++k % 7 === 0) {
          for (const s of [-1, 1]) {
            G.shoot({ k: 'forge_ember', x: e.x, y: e.y + 8, a: a + s * 1.4, s: 48, life: 3, ...Q });
          }
        }
        return false;
      });
    }
    G.setAnim(e, 0);
    yield 0.4;
  }
  /** three arcs per bark, three doors, turning with every bark */
  function* bark(e) {
    const ph = e.data.ph || 0;
    const b = box(e);
    yield* runTo(e, G.lerp(e.x, b.cx, 0.6), G.lerp(e.y, b.cy, 0.6), 170);
    G.setAnim(e, 2);
    yield 0.4;
    G.setAnim(e, 4);
    let a = G.ai.aim(e) + PI / 3;
    const d = G.R.pick([-1, 1]) * 0.34;
    const N = 5 + ph;
    for (let i = 0; i < N; i++) {
      const t = near(e);
      e.face = t.x > e.x ? 1 : -1;
      for (let q = 0; q < 3; q++) {
        P(e, 'fan', {
          x: e.x + e.face * 14,
          y: e.y - 8,
          k: 'forge_wave',
          n: 11,
          arc: 1.42,
          a: a + (q * TAU) / 3,
          s: 96,
          sfx: q ? undefined : 'eshootBig',
        });
      }
      G.castFx('f3_ring', e.x + e.face * 26, e.y - 16, { b: 34, c: '#ffd070' });
      if (ph && i % 2) P(e, 'fan', { k: 'forge_slag', n: 3, arc: 0.6, a: G.ai.aim(e), s: 70 });
      a += d;
      {
        const g = G.ai.aim(e) + (i % 2 ? 0.9 : -0.9);
        const n = G.ai.dist(e) > 70 ? 1 : -0.7;
        yield 0.2;
        yield* glide(e, e.x + cos(g) * 46 * n, e.y + sin(g) * 38 * n, 0.42, 30);
      }
    }
    yield 0.4;
  }
  /** a good shake: embers fly, slow, and settle in the air before they go out */
  function* shake(e) {
    const ph = e.data.ph || 0;
    const t = near(e);
    const q = G.ang(t.x, t.y, e.x, e.y);
    yield* runTo(e, t.x + cos(q) * 90, t.y + sin(q) * 70, 190);
    G.setAnim(e, 2);
    yield 0.45;
    G.setAnim(e, 5);
    G.castSfx('fire', e.x, e.y);
    for (let i = 0; i < 7 + ph * 2; i++) {
      P(e, 'rand', {
        y: e.y - 8,
        k: 'forge_ember',
        n: 9,
        arc: TAU,
        a: 0,
        s: 90,
        s2: 190,
        acc: -88,
        min: 14,
        life: 3.6,
      });
      if (i % 3 === 2) {
        P(e, 'ring', { y: e.y - 8, k: 'forge_slag', n: 9, a: i * 0.3, s: 84, sfx: 'eshoot' });
      }
      yield 0.22;
    }
    G.setAnim(e, 0);
    yield 1;
  }
  /** a run-up with a turning circle: he drifts, and the floor burns where his feet went sideways. Walls are a surprise to him every time */
  function* drift(e) {
    const ph = e.data.ph || 0;
    G.setAnim(e, 2);
    {
      const a = G.ai.aim(e);
      e.face = cos(a) > 0 ? 1 : -1;
    }
    G.castSfx('dash', e.x, e.y);
    yield 0.55;
    G.setAnim(e, 1);
    const D = 4.6 + ph * 0.5;
    haz('trail', {
      eid: e.id,
      dur: D,
      life: D + 3,
      keep: 1.9 + ph * 0.3,
      oy: 14,
      w: 4,
      c: '#ff8a1e',
      c2: '#c4521e',
      src: 'a skid mark, still hot',
    });
    const g = G.ai.aim(e);
    e.vx = cos(g) * 160;
    e.vy = sin(g) * 160;
    let bonk = 0;
    yield* during(D, dt => {
      if (bonk) return;
      const p = near(e);
      const v = steer(e, dt, p.x + (p.vx || 0) * 0.3, p.y + (p.vy || 0) * 0.3, 215 + ph * 14, 330 + ph * 30, 30);
      const q = Math.abs(G.angDiff(Math.atan2(e.vy, e.vx), G.ang(e.x, e.y, p.x, p.y)));
      if (e.anim !== 3) G.setAnim(e, q > 1 && v > 90 ? 12 : 1);
      if (e.hitWall && v > 120) {
        bonk = 1;
        return 'stop';
      }
    });
    if (bonk) {
      G.castSfx('stomp', e.x, e.y);
      G.shake(5);
      G.castFx('f3_puff', e.x, e.y, { n: 24, c: ['#8b7290', '#ffb52a'], s: 80 });
      for (const z of kit.HZ) {
        if (z.k === 'trail' && z.eid === e.id) hzSet(z.id, { stop: 1 });
      }
      G.setAnim(e, 15);
      yield 1.5;
    } else {
      yield* skid(e, Math.atan2(e.vy, e.vx), 200);
    }
    e.vx = e.vy = 0;
    G.setAnim(e, 0);
  }
  /** he has brought you something! It is a powder keg. He is terribly pleased with it. (He can be caught by it too, and is only startled) */
  function* gift(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    for (let j = 0; j < 1 + (ph > 0); j++) {
      const p0 = near(e);
      const X = p0.x < b.cx ? b.x1 - 44 : b.x0 + 44;
      const Y = b.cy + G.R.range(-60, 60);
      yield* runTo(e, X, Y, 235);
      G.setAnim(e, 6);
      for (let i = 0; i < 3; i++) {
        G.castSfx('crumble', e.x, e.y);
        P(e, 'fan', { x: e.x - e.face * 20, k: 'forge_ember', n: 3, arc: 0.9, a: e.face > 0 ? PI : 0, s: 90 });
        yield 0.22;
      }
      let t = near(e);
      const a0 = G.ang(t.x, t.y, e.x, e.y);
      yield* runTo(e, t.x + cos(a0) * 40, t.y + sin(a0) * 30, 215, 17);
      t = near(e);
      e.face = t.x > e.x ? 1 : -1;
      const s = seat(b, e.x + e.face * 34, e.y + 8, 6);
      const o = G.addObj('forge_keg', s.x, s.y, { lit: 1 }, e.room && e.room.w ? e.room : null);
      o.lit = 1;
      G.castSfx('fire', s.x, s.y);
      const R = 52 + ph * 4;
      G.strike({
        team: 'e',
        shape: 'circle',
        x: s.x,
        y: s.y,
        r: R,
        delay: 1.25,
        dmg: 2,
        kb: 170,
        style: 'blast',
        sfx: 'explode',
        src: 'a buried charge',
      });
      G.setAnim(e, 10);
      yield 0.55;
      const a = G.ang(s.x, s.y, e.x, e.y);
      G.start(
        (function* () {
          yield 0.7;
          G.delObj(o);
          G.shake(7);
          P({ x: s.x, y: s.y, type: H }, 'ring', { k: 'forge_slag', n: 12, a: 0, s: 86 });
        })(),
      );
      yield* runTo(e, e.x + cos(a) * 90, e.y + sin(a) * 60, 210);
      G.setAnim(e, 13);
      yield 0.35;
    }
  }
  /** goes under, and comes up where you were going to be */
  function* burrow(e) {
    const ph = e.data.ph || 0;
    for (let j = 0; j < 2 + (ph > 1); j++) {
      G.setAnim(e, 6);
      G.castSfx('crumble', e.x, e.y);
      yield j ? 0.3 : 0.55;
      G.castFx('f3_puff', e.x, e.y + 8, { n: 24, c: ['#5b485e', '#3a2d40', '#ff8a1e'], s: 70 });
      G.setAnim(e, 18);
      e.flags |= 32;
      const b = box(e);
      let a = G.ai.aim(e);
      yield* during(1.5, dt => {
        const p = near(e);
        const q = G.ang(e.x, e.y, p.x + (p.vx || 0) * 0.4, p.y + (p.vy || 0) * 0.4);
        a = G.turn(a, q, 4 * dt);
        if (G.dist(e.x, e.y, p.x, p.y) > 8) {
          e.x = G.clamp(e.x + cos(a) * 138 * dt, b.x0 + 30, b.x1 - 30);
          e.y = G.clamp(e.y + sin(a) * 138 * dt, b.y0 + 28, b.y1 - 22);
        }
      });
      SK(e, { y: e.y + 6, shape: 'circle', r: 34, delay: 0.62, dmg: 2, kb: 170, style: 'blast', sfx: 'explode' });
      yield 0.62;
      e.flags &= ~32;
      e.face = near(e).x > e.x ? 1 : -1;
      G.setAnim(e, 3);
      G.castFx('f3_break', e.x, e.y, { c: ['#5b485e', '#3a2d40', '#ffb52a'] });
      G.shake(5);
      for (let i = 0; i < 5; i++) {
        const q = (i / 5) * TAU + rnd(0, 0.6);
        const d = G.R.range(50, 95);
        const X = e.x + cos(q) * d;
        const Y = e.y + sin(q) * d * 0.8;
        if (inB(b, X, Y, 8)) G.f3.lob(e, X, Y, 0.85 + i * 0.06, { ...Q, active: 1.1 });
      }
      yield 0.8;
      G.setAnim(e, 5);
      yield 0.55;
    }
    G.setAnim(e, 0);
  }
  /** laps of the yard, exactly as he used to; the sparks drift in off his track */
  function* laps(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    const rx = b.w * 0.5 - 40;
    const ry = b.h * 0.5 - 38;
    const d = G.R.pick([-1, 1]);
    let a = Math.atan2((e.y - b.cy) / ry, (e.x - b.cx) / rx);
    yield* runTo(e, b.cx + cos(a) * rx, b.cy + sin(a) * ry, 190);
    G.setAnim(e, 2);
    yield 0.6;
    G.setAnim(e, 1);
    G.castSfx('dash', e.x, e.y);
    let n = 0;
    const T1 = ph ? 5 : 4;
    const w = 240 / ((rx + ry) / 2);
    yield* during(T1, (dt, t) => {
      a += d * w * dt;
      const X = b.cx + cos(a) * rx;
      const Y = b.cy + sin(a) * ry;
      if (Math.abs(X - e.x) > 0.4) e.face = X > e.x ? 1 : -1;
      e.x = X;
      e.y = Y;
      if (t > n * 0.13) {
        n++;
        if (n % 9 < 6) {
          hang([X, Y, G.ang(X, Y, b.cx, b.cy) + (n % 2 ? 0.3 : -0.3), 0.8], { k: 'forge_ember', s: 62, life: 4, ...Q });
        }
      }
    });
    yield* skid(e, a + (d * PI) / 2, 190);
    for (let i = 0; i < 2; i++) {
      P(e, 'fan', { k: 'forge_slag', n: 5, arc: 1.2, a: G.ai.aim(e), s: 88, sfx: 'eshootBig' });
      yield 0.4;
    }
  }
  /** last phase: sits down in the middle and calls back */
  function* howl(e) {
    const b = box(e);
    yield* runTo(e, b.cx, b.cy, 190);
    G.setAnim(e, 7);
    G.castSfx('wind', e.x, e.y);
    G.castSfx('whisper', e.x, e.y);
    yield 0.7;
    for (let i = 0; i < 11; i++) {
      for (const p of G.alive()) {
        G.f3.lob(
          { x: e.x, y: e.y - 20, type: H },
          p.x + (p.vx || 0) * (i % 2) * 0.8,
          p.y + (p.vy || 0) * (i % 2) * 0.8,
          1,
          { ...Q, active: 1.4 },
        );
      }
      if (i % 3 === 1) {
        haz('wave', {
          x: e.x,
          y: e.y,
          v: 112,
          max: 320,
          g: G.ai.aim(e) + G.R.pick([-0.9, 0.9]),
          gw: 0.36,
          src: 'a long, long note',
        });
      }
      yield 0.3;
    }
    yield 0.9;
  }
  function* kindle(e, ph) {
    e.flags &= ~32;
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    e.flags |= 16;
    const b = box(e);
    yield* runTo(e, b.cx, b.cy, 220);
    G.setAnim(e, 5);
    G.castSfx('fireball', e.x, e.y);
    G.castFx('f3_ring', e.x, e.y, { b: 170, c: '#ff8a1e', l: 0.8 });
    yield 0.9;
    G.setAnim(e, 7);
    yield 0.7;
    e.flags &= ~16;
    G.setAnim(e, 0);
    e.data.busy = false;
  }
  G.f3.atk.hound = { pounce, drift, gift, burrow, bark, shake, laps, howl };
  G.themes.forge.bosses = ['forge_smith', H];
}
