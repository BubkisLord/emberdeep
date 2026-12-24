// Frostbound Vault — boss: frost_halloran.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const {
    rnd,
    hs,
    pg,
    art,
    box,
    smooth,
    P,
    SK,
    near,
    hang,
    glide,
    during,
    wind,
    boom,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    wipe,
    bossOf,
    seat,
    HK,
    GOT,
    haz,
    hzDel,
    segD,
    drawHaz,
    glowLine,
    HOLD,
    hold,
    ray,
    tell,
  } = kit;
  const H = 'frost_halloran';

  // ############ FROST, second boss: Halloran, Last of the Lamplighters ############

  const S = G.draw;
  const CT = ['#14122e', '#25234c', '#3b3a6c', '#5a5c94'];
  const SN = ['#a9c6ea', '#d3e8f8', '#ffffff'];
  const BR = ['#5a3a1c', '#9a6a2a', '#d8a848', '#ffe6a0'];

  art(
    'frost_lamp',
    17,
    48,
    4,
    (px, f, x) => {
      px(7, 14, 3, 30, CT[2]);
      px(7, 14, 1, 30, CT[3]);
      px(4, 42, 9, 4, CT[1]);
      px(4, 42, 9, 1, CT[3]);
      px(5, 26, 7, 2, CT[2]);
      pg(
        x,
        [
          [3, 3],
          [14, 3],
          [12, 14],
          [5, 14],
        ],
        f ? ['#d8902a', '#ffd35a', '#fff0b0'] : ['#1c1a40', '#2c2c5e', '#46488a'],
      );
      if (f) {
        px(7, 5 + (f % 2), 3, 7, '#fff');
        px(8, 4, 1, 2, '#ffd35a');
      } else {
        px(8, 10, 1, 2, '#6a5a7a');
        px(5, 4, 1, 6, '#7a80c0');
      }
      px(2, 1, 13, 2, CT[1]);
      px(5, -1, 7, 2, CT[2]);
      px(3, 0, 10, 1, SN[2]);
      px(5, 14, 7, 1, CT[2]);
    },
    { ox: 9, oy: 43 },
  );
  art(
    'frost_print',
    13,
    8,
    1,
    (px, f, x) => {
      px.ell(4, 4, 4, 2.4, '#14124a');
      px.ell(10, 4, 2, 1.8, '#14124a');
      px(2, 3, 3, 1, '#2f3a86');
    },
    { rim: false, outline: '#dff4ff' },
  );
  const L4 = () => G.objs.filter(o => o.type === 'frost_lamp');
  const litN = () => L4().filter(o => o.s.lit).length;
  G.objTypes.frost_lamp = {
    r: 6,
    solid: true,
    blockShot: true,
    light(o) {
      return o.s.lit ? 104 : 0;
    },
    onShot(o) {
      if (o.s.lit || !G.isHost()) return;
      const e = bossOf('frost_halloran');
      if (e && (!e.data.go || e.data.stag)) return;
      o.hits = (o.hits || 0) + 1;
      G.castFx('spark', o.x, o.y - 34, { color: '#ffd35a' });
      G.castSfx('clink', o.x, o.y);
      if (o.hits < 3) return;
      o.hits = 0;
      G.setObj(o, { lit: 1 });
      G.castSfx('fire', o.x, o.y);
      G.castSfx('note' + Math.min(8, 1 + litN() * 2), o.x, o.y);
      G.castFx('f3_ring', o.x, o.y - 34, { b: 60, c: '#ffd35a', l: 0.5 });
    },
    draw(c, o) {
      const n = o.s.lit ? 1 + (((G.time * 7 + o.id) | 0) % 3) : 0;
      S(c, 'frost_lamp', n, o.dx, o.dy);
      if (o.s.lit) {
        G.glow(c, o.dx, o.dy - 34, 40, '#ffb52a', 0.4);
        if (G.frame % 12 === 0) {
          G.part({ x: o.dx + rnd(-4, 4), y: o.dy - 36, vy: -14, life: 0.8, col: '#ffe6a0' });
        }
      } else if (G.time % 2.6 < 0.5) {
        c.fillStyle = '#ff9a4a';
        G.dot(c, o.dx - 1, o.dy - 34, 2);
      }
    },
  };
  /** how far out of anyone's light he is: 0 lit … 1 lost in the dark */
  const shade = e => {
    let k = 1;
    for (const p of G.players) {
      if (!p.dead) k = Math.min(k, (G.dist(p.x, p.y, e.x, e.y) - 62) / 50);
    }
    for (const o of G.objs) {
      if (o.type === 'frost_lamp' && o.s.lit) k = Math.min(k, (G.dist(o.x, o.y, e.x, e.y) - 72) / 44);
    }
    return e.anim === 6 || e.anim === 7 ? 0 : G.clamp(k, 0, 1);
  };
  // core always lights a boss: this top layer gives him his darkness back, leaving two eyes and a wick
  const gloomA = D =>
    [0.25, 0.475, 0.685, 1].map((q, i, A) => {
      const t = v => (D * v) / (1 - D * (1 - v));
      return i ? 1 - (1 - t(q)) / (1 - t(A[i - 1])) : t(q);
    });
  G.objTypes.frost_gloom = {
    r: 1,
    top: true,
    draw(c) {
      const e = bossOf('frost_halloran');
      const D = G.themes.frost.dark;
      if (!e || D < 0.45) return;
      const k = shade(e);
      if (k <= 0.02) return;
      const A = gloomA(D);
      const x = Math.round(e.x);
      const y = Math.round(e.y);
      c.save();
      [88, 72, 55, 37].forEach((r, i) => {
        c.globalAlpha = A[i] * k;
        G.pen(c).disc(x, y, r, G.themes.frost.darkCol);
      });
      c.globalAlpha = k;
      const bx = x + e.face * 3;
      const by = y - 62;
      c.fillStyle = '#bff0ff';
      if (G.time % 3.4 > 0.14) {
        G.dot(c, bx, by, 2);
        G.dot(c, bx + e.face * 4, by, 2);
      }
      c.globalAlpha = k * 0.5;
      c.fillStyle = '#ff9a4a';
      G.dot(c, x + e.face * 14, y - 76, 2);
      c.restore();
    },
  };
  boom.step = s => {
    G.burst(s.x, s.y, 10, ['#fff', '#bfeaff', '#ff8ab8'], 70, 0.4);
    G.sfx('ice', s.x, s.y);
  };
  const Q = { src: 'The Lamplighter' };
  G.enemies[H] = {
    name: 'The Lamplighter',
    title: 'Lost in the Whiteout',
    floor: 3,
    boss: true,
    hp: 920,
    speed: 62,
    r: 13,
    color: '#ffd35a',
    heavy: true,
    anchored: true,
    fly: true,
    sh: 8,
    immune: ['slow'],
    onHurt: boostHurt,
    init(e) {
      e.anim = 7;
      e.flags |= 16;
    },
    think(e, dt) {
      phase(e, [0.67, 0.34], nightfall);
      e.data.gt = (e.data.gt || 0) - dt;
      if (e.data.gt <= 0) {
        e.data.gt = 0.25;
        const g = G.objs.find(o => o.type === 'frost_gloom');
        if (g) G.setObj(g, { x: Math.round(e.x), y: Math.round(e.y) });
      }
      const L = L4();
      if (e.data.go && !e.data.busy && !e.data.round && L.length && L.every(o => o.s.lit)) {
        G.setBrain(e, staggered(e, 6, 3.2, rounds));
      }
    },
    draw(c, e, o) {
      const A = e.anim;
      const t = e.at;
      const F = { flash: o.flash };
      const walk = A === 1;
      const s = walk ? sin(e.t * 5) : 0;
      const m = e.face;
      const br = sin(e.t * 1.6);
      let lean = 0.06 + br * 0.012;
      let dy = walk ? -Math.abs(cos(e.t * 5)) * 3 : 0;
      let head = br * 0.04;
      let pole = 0.12;
      let arm = -0.5;
      let hf = 0;
      let hx = 9;
      let hy = -34;
      let lit = 0;
      if (walk) {
        lean = 0.16;
        pole = 0.3 + s * 0.05;
      } else if (A === 2) {
        const k = smooth(Math.min(1, t / 0.5));
        const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
        pole = G.lerp(0.12, a - 1.5 * (e.aux2 || 1) * m, k);
        lean = 0.02;
        arm = -1.2;
      } else if (A === 3) {
        const k = Math.min(1, t / 0.16);
        const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
        pole = a + G.lerp(-1.5, 1.4, k) * (e.aux2 || 1) * m;
        lean = 0.22;
        arm = -1.4;
      } else if (A === 4) {
        const k = smooth(Math.min(1, t / 0.35));
        hy = -34 - k * 16;
        pole = 0.3 * k;
        arm = -2.5 * k;
        head = -0.3 * k;
      } else if (A === 5) {
        pole = 0;
        hy = -30 + (t < 0.1 ? -8 : 0);
        arm = -0.9;
        head = 0.2;
        lean = 0.1;
      } else if (A === 6) {
        const k = smooth(Math.min(1, t / 0.4));
        dy = 15 * k;
        lean = 0.3 * k;
        head = -0.5 * k + sin(t * 1.4) * 0.05;
        pole = 1.45 * k;
        hy = -34 + 26 * k;
        arm = -2.3 * k;
        hf = t > 0.5 ? 2 : 1;
      } // kneels, and shades his eyes from it
      else if (A === 8) {
        const k = Math.min(1, t / 0.74);
        const z = sin(k * PI);
        dy = -z * 58;
        lean = G.lerp(-0.55, 0.5, k);
        pole = G.lerp(-0.5, 1.1, k);
        hy = -24;
        hx = 12;
        arm = -1.5;
      } else if (A === 9) {
        const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
        const k = smooth(Math.min(1, t / 0.5));
        pole = t < 0.72 ? G.lerp(0.12, a - 0.15, k) : a;
        hx = 9 - k * 12 + (t > 0.72 ? 18 : 0);
        lean = t < 0.72 ? -0.16 * k : 0.3;
        arm = -1.4;
      } else if (A === 10) {
        const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
        pole = a + sin(t * 20) * 0.03;
        hx = 12 + sin(t * 14) * 3;
        hy = -28;
        lean = -0.2 + sin(t * 14) * 0.06;
        arm = -1.2;
      } else if (A === 11) {
        const k = Math.min(1, t / 0.75);
        lean = t < 0.8 ? -0.26 * k : 0.3;
        head = t < 0.8 ? -0.3 * k : 0.15;
        hf = t < 0.8 ? 0 : 1;
        arm = -0.9;
      } else if (A === 12) {
        lean = 0.08 + sin(t * 3) * 0.06;
        arm = -2.7 + sin(t * 6) * 0.15;
        pole = -0.35;
        hx = -7;
        hy = -26;
      } else if (A === 7) {
        pole = 0.1;
        arm = -1.9;
        hy = -44;
        head = -0.35;
        hf = 2;
        lit = 1;
      }
      c.save();
      c.translate(Math.round(e.x), Math.round(e.y));
      c.scale(m, 1);
      if (A !== 6) {
        const v = A === 8 ? 1.1 * sin(Math.min(1, t / 0.74) * PI) : 0;
        S(c, 'frost_hleg', 0, -3, -13 + dy, { ...F, rot: -s * 0.5 + v });
        S(c, 'frost_hleg', 0, 4, -13 + dy, { ...F, rot: s * 0.5 + v * 0.5 });
      }
      c.translate(0, -8 + dy);
      c.rotate(lean);
      if (A !== 6) S(c, 'frost_pole', lit, hx, hy, { ...F, rot: pole - lean });
      S(c, 'frost_hscarf', e.t * 5, -4, -50, { ...F, rot: 0.25 + sin(e.t * 3) * 0.12 });
      S(c, 'frost_hcoat', 0, 0, 2, { ...F, sx: 1, sy: 1 });
      S(c, 'frost_hhead', hf || (e.t % 4 < 0.15 ? 1 : 0), 2, -48, { ...F, rot: head });
      S(c, 'frost_harm', 0, 5, -46, { ...F, rot: arm });
      c.restore();
      if (A === 6) {
        S(c, 'frost_pole', 0, e.x + 24 * m, e.y + 9, { ...F, rot: 1.5 * m });
        dazed(c, e, e.y - 66);
      }
      if (G.frame % 26 === 0) {
        G.part({ x: e.x + m * 14, y: e.y - 58, vx: m * 8, vy: -5, life: 1, col: '#dff4ff', size: 2 });
      }
      if (G.frame % 9 === 0) {
        G.part({ x: e.x + rnd(-9, 9), y: e.y - rnd(10, 50), vy: 26, life: 0.6, col: '#fff' });
      }
    },
    *brain(e) {
      if (!e.data.go) {
        const b = box(e);
        G.addObj('frost_gloom', e.x, e.y);
        const L = [];
        for (const [u, v] of [
          [-0.33, -0.27],
          [0.33, -0.27],
          [0.33, 0.3],
          [-0.33, 0.3],
        ]) {
          const p = seat(b, b.cx + u * b.w, b.cy + v * b.h, 7);
          L.push(G.addObj('frost_lamp', p.x, p.y, { lit: 1 }, e.room && e.room.w ? e.room : null));
        }
        yield 1.1;
        G.setAnim(e, 4);
        for (const o of L) {
          G.setObj(o, { lit: 0 });
          G.castSfx('click', o.x, o.y);
          G.castFx('smoke', o.x, o.y - 34, { n: 6 });
          yield 0.42;
        }
        G.setAnim(e, 5);
        G.castSfx('bell', e.x, e.y);
        yield 0.8;
        e.flags &= ~16;
        G.setAnim(e, 0);
        e.data.go = true;
      }
      while (true) {
        const ph = e.data.ph || 0;
        const L =
          ph === 0
            ? [sweeps, hookem, vault, prints, swing]
            : ph === 1
              ? [hookem, vault, prints, swing, blow, dusk]
              : [hurry, hookem, vault, swing, blow, dusk];
        yield* pickAtk(e, L)(e);
        yield* stalk(e, ph ? 0.7 : 1.1);
        const lit = L4().filter(o => o.s.lit);
        if (lit.length && lit.length < 4) {
          yield* snuff(e, lit.sort((a, c) => G.dist(a.x, a.y, e.x, e.y) - G.dist(c.x, c.y, e.x, e.y))[0]);
        }
      }
    },
    onDeath(e) {
      wipe('frost_gloom');
      bossEnd(e);
      for (const o of L4()) {
        if (!o.s.lit) G.setObj(o, { lit: 1 });
      }
    },
  }; // the lamps stay lit after him
  /** never still: he comes round the edge of the light toward you */
  function* stalk(e, d) {
    G.setAnim(e, 1);
    const w = G.R.pick([-1, 1]);
    yield* during(d, dt => {
      const p = near(e);
      const a = G.ang(e.x, e.y, p.x, p.y);
      const D = G.dist(e.x, e.y, p.x, p.y);
      const q = a + w * (D < 70 ? 1.9 : D < 120 ? 1.2 : 0.3);
      const b = box(e);
      e.face = p.x > e.x ? 1 : -1;
      e.x = G.clamp(e.x + cos(q) * 66 * dt, b.x0 + 18, b.x1 - 18);
      e.y = G.clamp(e.y + sin(q) * 66 * dt, b.y0 + 34, b.y1 - 16);
    });
    G.setAnim(e, 0);
  }
  function* stride(e, x, y, v = 92) {
    const d = G.dist(e.x, e.y, x, y);
    if (d < 8) return;
    G.setAnim(e, 1);
    yield* glide(e, x, y, Math.max(0.3, d / v), 18);
    G.setAnim(e, 0);
  }
  /** he cannot leave one burning */
  function* snuff(e, o) {
    yield* stride(e, o.x - Math.sign(o.x - e.x || 1) * 16, o.y + 6, 120);
    if (!o.s.lit) return;
    e.face = o.x > e.x ? 1 : -1;
    G.setAnim(e, 4);
    yield 0.6;
    if (o.s.lit) {
      G.setObj(o, { lit: 0 });
      G.castSfx('click', o.x, o.y);
      G.castFx('smoke', o.x, o.y - 34, { n: 8 });
      P(e, 'ring', { x: o.x, y: o.y - 4, k: 'frost_shard', n: 9, a: rnd(0, 1), s: 62, ...Q });
    }
    yield 0.25;
    G.setAnim(e, 0);
  }
  function* rounds(e) {
    e.data.round = true;
    for (let i = 0; i < 4; i++) {
      const lit = L4()
        .filter(o => o.s.lit)
        .sort((a, c) => G.dist(a.x, a.y, e.x, e.y) - G.dist(c.x, c.y, e.x, e.y));
      if (!lit.length) break;
      yield* snuff(e, lit[0]);
    }
    e.data.round = false;
  }
  /** pole sweep: a wide cone, and a curtain of shards left hanging where the hook passed */
  function* sweep1(e, dl) {
    const a = G.ai.aim(e, 0.3);
    const d = (e.data.sd = -(e.data.sd || 1));
    e.face = cos(a) > 0 ? 1 : -1;
    e.aux = G.r2(a);
    e.aux2 = d;
    G.setAnim(e, 2);
    SK(e, { shape: 'cone', ang: a, arc: 2.3, len: 86, delay: dl, style: 'slash', kb: 120, sfx: 'heavySlash' });
    yield dl;
    G.setAnim(e, 3);
    const L = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const q = a + (i / (n - 1) - 0.5) * 2.3 * d;
      for (const r of [78, 92]) {
        const x = e.x + cos(q) * r;
        const y = e.y + sin(q) * r;
        if (G.shootable(G.tileAt(x, y))) L.push(x, y, q + (r > 80 ? 0.12 : -0.12) * d, 0.35 + i * 0.06);
      }
    }
    hang(L, { k: 'frost_held', s: 98, life: 4, ...Q });
    yield 0.3;
  }
  function* sweeps(e) {
    for (let i = 0; i < 3 + (e.data.ph ? 1 : 0); i++) {
      const t = near(e);
      const a = G.ang(t.x, t.y, e.x, e.y);
      yield* stride(e, t.x + cos(a) * 58, t.y + sin(a) * 50, 130);
      yield* sweep1(e, 0.68);
      yield 0.3;
    }
  }
  /** the hook: a line on the snow, then twelve feet of pole. Caught, you are reeled in out of the light. Missed, it sticks in the ground and he has to tug */
  HK.hook = {
    step(h) {
      const e = G.enemy(h.eid);
      const q = h.t - h.arm;
      h.x0 = e.x + cos(h.a) * 12;
      h.y0 = e.y - 8 + sin(h.a) * 8;
      h.d = q < 0 ? 0 : q < h.T ? h.len * (q / h.T) : h.len;
      h.x = h.x0 + cos(h.a) * h.d;
      h.y = h.y0 + sin(h.a) * h.d;
    },
    hit(h, p) {
      return (
        h.t - h.arm < h.T + 0.06 &&
        (G.dist(p.x, p.y - 4, h.x, h.y) < 10 || segD(p.x, p.y - 4, h.x0, h.y0, h.x, h.y) < 4)
      );
    },
    on(h, p) {
      if (h.got) return;
      h.got = 1;
      G.toHost('f3_got', h.id, p.id);
    },
    draw(h, c, L) {
      if (!L || h.t < h.arm) return;
      c.beginPath();
      c.moveTo(h.x0, h.y0);
      c.lineTo(h.x, h.y);
      glowLine(c, '#8a6a48', 3, '#d8a848');
      const a = h.a;
      c.beginPath();
      c.moveTo(h.x, h.y);
      c.lineTo(h.x + cos(a) * 7, h.y + sin(a) * 7);
      c.lineTo(h.x + cos(a + 1.1) * 12, h.y + sin(a + 1.1) * 12);
      c.lineTo(h.x + cos(a + 2) * 9, h.y + sin(a + 2) * 9);
      glowLine(c, '#ffd35a', 3, '#fff');
    },
  };
  function* hookem(e) {
    const ph = e.data.ph || 0;
    for (let j = 0; j < 1 + (ph > 0); j++) {
      const t0 = near(e);
      const g = G.ang(t0.x, t0.y, e.x, e.y);
      yield* stride(e, t0.x + cos(g) * 100, t0.y + sin(g) * 80, 130);
      const a = G.ai.aim(e, 0.35);
      e.face = cos(a) > 0 ? 1 : -1;
      e.aux = G.r2(a);
      G.setAnim(e, 9);
      const len = Math.min(170, ray(box(e), e.x, e.y, a, 6).d);
      tell(e, e.x + cos(a) * 12, e.y - 8 + sin(a) * 8, a, len, 14, 0.72, '#ffd35a');
      G.castSfx('whisper', e.x, e.y);
      const id = haz('hook', { eid: e.id, a, len, arm: 0.72, T: len / 430, life: 1.7, src: 'a lamp-pole' });
      GOT[id] = 0;
      yield 0.72;
      G.castSfx('heavySlash', e.x, e.y);
      let v = 0;
      yield* during(len / 430 + 0.12, () => {
        if (GOT[id]) {
          v = GOT[id];
          return 'stop';
        }
      });
      const p = v && G.player(v);
      if (p && !p.downed) {
        hzDel(id);
        hold(p, e, 'reel', 1.15, 2);
        G.setAnim(e, 10);
        G.castSfx('dash', e.x, e.y);
        let tm = 0;
        while (tm < 1.2 && HOLD[p.id]) {
          tm += (yield 0) || G.DT;
        }
        G.setAnim(e, 3);
        e.aux2 = 1;
        G.castSfx('heavySlash', e.x, e.y);
        yield 0.5;
      } else {
        G.setAnim(e, 10);
        G.castSfx('clink', e.x + cos(a) * len, e.y + sin(a) * len);
        yield 0.95;
      }
      G.setAnim(e, 0);
    }
  }
  /** pole vaults: he plants it where the shadow is not */
  function* vault(e) {
    const ph = e.data.ph || 0;
    for (let i = 0; i < 3 + (ph > 1); i++) {
      const t = near(e);
      const b = box(e);
      const x = G.clamp(t.x + (t.vx || 0) * 0.4, b.x0 + 24, b.x1 - 24);
      const y = G.clamp(t.y + (t.vy || 0) * 0.4, b.y0 + 30, b.y1 - 18);
      e.face = x > e.x ? 1 : -1;
      G.setAnim(e, 4);
      yield i ? 0.16 : 0.35;
      G.setAnim(e, 8);
      G.castSfx('dash', e.x, e.y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 27,
        delay: 0.76,
        dmg: 1,
        kb: 130,
        style: 'ice',
        sfx: 'stomp',
        ...Q,
      });
      yield* glide(e, x, y, 0.74, 18);
      G.castFx('f3_puff', x, y + 6, { n: 26, c: ['#fff', '#d3e8f8'], s: 80 });
      G.shake(3);
      P(e, 'fan', { k: 'frost_shard', n: 5, arc: 1.7, a: G.ai.aim(e), s: 92 });
      if (ph) {
        const g = G.ai.aim(e) + G.R.pick([-0.8, 0.8]);
        haz('wave', { x, y: y + 6, v: 120, max: 120, g, gw: 0.4, c: '#8ad8ff', c2: '#3a4aa0', src: 'an avalanche' });
      }
      G.setAnim(e, 5);
      yield 0.28;
    }
    yield 0.55;
    G.setAnim(e, 0);
  }
  /** something with his stride, and nobody in it, comes after you. It turns badly */
  function walker(e, x, y, D, v) {
    let a = G.ang(x, y, near(e).x, near(e).y);
    let s = 1;
    G.start(
      (function* () {
        for (let t = 0; t < D; t += 0.16) {
          if (e.dead || e.data.stag) return;
          const p = G.ai.target({ x, y }) || near(e);
          a = G.turn(a, G.ang(x, y, p.x, p.y), 2.5 * 0.16);
          const b = box(e);
          x = G.clamp(x + cos(a) * v * 0.16, b.x0 + 8, b.x1 - 8);
          y = G.clamp(y + sin(a) * v * 0.16, b.y0 + 8, b.y1 - 8);
          s = -s;
          G.strike({
            team: 'e',
            shape: 'circle',
            x: x - sin(a) * 5 * s,
            y: y + cos(a) * 5 * s,
            r: 11,
            delay: 0.5,
            dmg: 1,
            style: 'ice',
            look: 'step',
            src: 'unseen footsteps',
          });
          yield 0.16;
        }
      })(),
    );
  }
  function* prints(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    G.setAnim(e, 5);
    G.castSfx('stomp', e.x, e.y);
    yield 0.5;
    walker(e, e.x, e.y + 6, 4.6, 112);
    if (ph) walker(e, b.cx * 2 - e.x, b.cy * 2 - e.y, 4.6, 104);
    for (let i = 0; i < 3; i++) {
      const t = near(e);
      const q = G.ang(t.x, t.y, e.x, e.y) + G.R.pick([-1, 1]) * 1.1;
      yield* stride(e, t.x + cos(q) * 90, t.y + sin(q) * 74, 105);
      yield* sweep1(e, 0.72);
      yield 0.15;
    }
  }
  /** a lamp on a long chain: round and wider and round and wider, and then back in. The inside of the circle is safe until it isn't */
  HK.flail = {
    step(h) {
      const e = G.enemy(h.eid);
      const k = Math.max(0, h.t - h.arm) / (h.life - h.arm);
      h.R = h.t < h.arm ? 20 : 20 + (h.r1 - 20) * sin(Math.min(1, k * 1.04) * PI);
      h.q = h.q == null ? h.a : h.q + h.w * (h.t < h.arm ? 0.6 : 1) * (h.R < 40 ? 1.35 : 1) * G.DT;
      h.x0 = e.x;
      h.y0 = e.y - 10;
      h.x = h.x0 + cos(h.q) * h.R;
      h.y = h.y0 + sin(h.q) * h.R * 0.92;
    },
    hit(h, p) {
      return G.dist(p.x, p.y - 4, h.x, h.y) < 11;
    },
    draw(h, c, L) {
      if (h.x == null) return;
      if (!L) {
        c.strokeStyle = '#ffd35a';
        c.globalAlpha = 0.32;
        c.setLineDash([4, 5]);
        c.beginPath();
        c.ellipse(h.x0, h.y0, Math.max(1, h.R), Math.max(1, h.R * 0.92), 0, 0, TAU);
        c.stroke();
        return;
      }
      const s = Math.sign(h.w);
      for (let i = 1; i < 5; i++) {
        c.globalAlpha = 0.3 - i * 0.06;
        c.fillStyle = '#ffb52a';
        const q = h.q - s * i * 0.13;
        G.dot(c, h.x0 + cos(q) * h.R - 3, h.y0 + sin(q) * h.R * 0.92 - 3, 6);
      }
      c.globalAlpha = 1;
      const n = Math.ceil(h.R / 6);
      for (let i = 1; i < n; i++) {
        const q = i / n;
        const X = G.lerp(h.x0, h.x, q) | 0;
        const Y = G.lerp(h.y0 - 14 * (1 - q), h.y, q) | 0;
        c.fillStyle = '#17061c';
        G.dot(c, X - 2, Y - 2, 4);
        c.fillStyle = i % 2 ? '#aca4bc' : '#716888';
        G.dot(c, X - 1, Y - 1, 2);
      }
      G.glow(c, h.x, h.y, 34, '#ffb52a', 0.45);
      S(c, 'frost_hlamp', G.time * 8, h.x, h.y);
    },
  };
  art('frost_hlamp', 14, 16, 2, (px, f) => {
    px(5, 0, 4, 2, BR[2]);
    px(1, 2, 12, 2, BR[1]);
    px(2, 4, 10, 9, f ? '#ffd35a' : '#ffb52a');
    px(4, 5, 6, 7, '#fff0b0');
    px(6, 6, 2, 5, '#fff');
    px(1, 13, 12, 2, BR[1]);
    px(4, 4, 1, 9, BR[0]);
    px(9, 4, 1, 9, BR[0]);
  });
  function* swing(e) {
    const ph = e.data.ph || 0;
    const d = G.R.pick([-1, 1]);
    const D = 5.2;
    G.setAnim(e, 12);
    G.castSfx('heavySlash', e.x, e.y);
    const a = rnd(0, TAU);
    for (let i = 0; i < 1 + (ph > 0); i++) {
      haz('flail', {
        eid: e.id,
        a: a + i * PI,
        w: d * (3 + ph * 0.15),
        r1: 118 + ph * 8,
        arm: 0.8,
        life: D,
        dmg: 1,
        src: 'a lamp on a chain',
      });
    }
    let n = 0;
    yield* during(D, (dt, t) => {
      const p = near(e);
      const D1 = G.dist(e.x, e.y, p.x, p.y);
      const g = G.ang(e.x, e.y, p.x, p.y);
      if (D1 > 40) {
        const b = box(e);
        e.x = G.clamp(e.x + cos(g) * 44 * dt, b.x0 + 20, b.x1 - 20);
        e.y = G.clamp(e.y + sin(g) * 44 * dt, b.y0 + 36, b.y1 - 16);
      }
      if (t > n * 0.5) {
        n++;
        G.castSfx('dash', e.x, e.y);
      }
    });
    G.setAnim(e, 5);
    G.castFx('f3_puff', e.x, e.y, { n: 16 });
    yield 0.7;
    G.setAnim(e, 0);
  }
  /** he breathes in, and blows: lamps go out, people go backwards, and there are icicles behind them */
  HK.blow = {
    step(h, dt) {
      if (h.t < h.arm) return;
      const e = G.enemy(h.eid);
      for (const p of G.locals()) {
        if (
          !p.downed &&
          !p.dead &&
          !(p.dashT > 0) &&
          G.dist(p.x, p.y, h.x, h.y) < h.len &&
          Math.abs(G.angDiff(h.a, G.ang(h.x, h.y, p.x, p.y))) < h.arc / 2
        ) {
          G.move(p, cos(h.a) * h.pow * dt, sin(h.a) * h.pow * dt, 4, false);
        }
      }
    },
    draw(h, c, L) {
      if (!L) return;
      const on = h.t >= h.arm;
      c.fillStyle = '#fff';
      for (let i = 0; i < (on ? 40 : 16); i++) {
        const q = hs(i + 3, 11);
        const u = ((q % 100) / 100 - 0.5) * h.arc;
        const v = ((on ? 1 : -1) * G.time * (on ? 300 : 90) + ((q >>> 8) % 400)) % h.len;
        const r = v < 0 ? v + h.len : v;
        c.globalAlpha = (on ? 0.75 : 0.35) * (1 - (r / h.len) * 0.6);
        const X = h.x + cos(h.a + u) * r;
        const Y = h.y + sin(h.a + u) * r;
        for (let k = 0; k < (on ? 6 : 2); k++) {
          c.fillRect((X + cos(h.a + u) * k * 2) | 0, (Y + sin(h.a + u) * k * 2) | 0, 2, 1);
        }
      }
      c.globalAlpha = on ? 0.5 : 0.3;
      c.strokeStyle = '#bff0ff';
      c.beginPath();
      c.moveTo(h.x, h.y);
      c.arc(h.x, h.y, h.len, h.a - h.arc / 2, h.a + h.arc / 2);
      c.closePath();
      c.stroke();
    },
  };
  function* blow(e) {
    const b = box(e);
    const L = L4().filter(o => o.s.lit);
    const t = near(e);
    const g0 = G.ang(t.x, t.y, e.x, e.y);
    yield* stride(e, t.x + cos(g0) * 74, t.y + sin(g0) * 60, 150);
    const a = G.ai.aim(e);
    e.face = cos(a) > 0 ? 1 : -1;
    e.aux = G.r2(a);
    G.setAnim(e, 11);
    G.castSfx('wind', e.x, e.y);
    const y = e.y - 30;
    const len = 230;
    haz('blow', { eid: e.id, x: e.x, y: e.y - 12, a, arc: 1.25, len, arm: 0.8, life: 2.5, pow: 78 });
    for (let i = 0; i < 9; i++) {
      const q = a + (i / 8 - 0.5) * 1.5;
      const R = ray(b, e.x, e.y, q, 18);
      const r = Math.min(R.d, 176);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x + cos(q) * r,
        y: e.y + sin(q) * r,
        r: 14,
        delay: 1.35 + (i % 3) * 0.3,
        dmg: 1,
        style: 'ice',
        look: 'icicle',
        src: 'an icicle, with a push',
      });
    }
    yield 0.8;
    for (const o of L) {
      if (G.dist(o.x, o.y, e.x, e.y) < len && Math.abs(G.angDiff(a, G.ang(e.x, e.y, o.x, o.y))) < 0.7) {
        G.setObj(o, { lit: 0 });
        G.castFx('smoke', o.x, o.y - 34, { n: 8 });
        G.castSfx('click', o.x, o.y);
      }
    }
    yield 1.7;
    G.setAnim(e, 0);
    yield 0.4;
  }
  /** cold light runs lamp to lamp: the square, then the cross */
  function* dusk(e) {
    const b = box(e);
    yield* stride(e, b.cx, b.cy - 10);
    G.setAnim(e, 5);
    const L = L4();
    if (L.length === 4) {
      for (const S1 of e.data.ph
        ? [
            [
              [0, 1],
              [2, 3],
            ],
            [
              [1, 2],
              [3, 0],
            ],
            [
              [0, 2],
              [1, 3],
            ],
          ]
        : [
            [
              [0, 1],
              [2, 3],
              [1, 2],
              [3, 0],
            ],
            [
              [0, 2],
              [1, 3],
            ],
          ]) {
        for (const [i, j] of S1) {
          const p = L[i];
          const q = L[j];
          const a = G.ang(p.x, p.y, q.x, q.y);
          G.strike({
            team: 'e',
            shape: 'line',
            x: p.x,
            y: p.y,
            ang: a,
            len: G.dist(p.x, p.y, q.x, q.y),
            w: 14,
            delay: 0.95,
            active: 1,
            tick: 0.9,
            dmg: 1,
            style: 'beam',
            color: '#8ad8ff',
            sfx: 'laser',
            ...Q,
          });
        }
        yield 0.25;
        yield* sweep1(e, 0.72);
        yield* stalk(e, 0.75);
      }
    }
    yield 0.4;
  }
  /** best get on, best get on */
  function* hurry(e) {
    for (let i = 0; i < 4; i++) {
      const t = near(e);
      const a = G.R.range(0, TAU);
      const b = box(e);
      G.castSfx('teleport', e.x, e.y);
      G.castFx('f3_puff', e.x, e.y - 20, { n: 20, c: ['#fff', '#d3e8f8'] });
      e.x = G.clamp(t.x + cos(a) * 62, b.x0 + 20, b.x1 - 20);
      e.y = G.clamp(t.y + sin(a) * 52, b.y0 + 30, b.y1 - 16);
      G.castFx('f3_puff', e.x, e.y - 20, { n: 20, c: ['#fff', '#d3e8f8'] });
      yield* sweep1(e, 0.72);
      const g = G.ai.aim(e) + G.R.pick([-0.7, 0.7]);
      P(e, 'ring', { k: 'frost_shard', n: 24, a: g, gap: [g, 0.4], s: 80 });
      yield 0.35;
    }
    yield 0.5;
  }
  function* nightfall(e, ph) {
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    e.flags |= 16;
    const b = box(e);
    yield* stride(e, b.cx, b.cy - 10, 170);
    G.setAnim(e, 5);
    G.castSfx('bell', e.x, e.y);
    yield 0.5;
    wind(0, G.R.pick([0, PI]), 0, 30, 0.3, 1.4);
    for (const o of L4()) {
      if (o.s.lit) {
        G.setObj(o, { lit: 0 });
        G.castFx('smoke', o.x, o.y - 34, { n: 8 });
      }
    }
    G.castSfx('wind', e.x, e.y);
    G.castFx('f3_ring', e.x, e.y, { b: 180, c: '#bff0ff', l: 0.8 });
    yield 0.9;
    e.flags &= ~16;
    e.data.busy = false;
    G.setAnim(e, 0);
  }
  G.f3.atk.halloran = {
    sweeps,
    hookem,
    vault,
    prints,
    swing,
    blow,
    dusk,
    hurry,
    stag: e => staggered(e, 6, 3.2, rounds),
  };
  G.themes.frost.lights = () =>
    kit.HZ.filter(h => h.k === 'flail' && h.x != null).map(h => ({ x: h.x, y: h.y, r: 46 }));
  const th = G.themes.frost;
  const up = th.update;
  const un = th.drawUnder;
  th.bosses = ['frost_sisters', H];
  const D0 = th.dark;
  const S0 = th.sight;
  G.on('floor', () => {
    th.dark = D0;
    th.sight = S0;
  });
  th.update = dt => {
    up(dt);
    const e = bossOf(H);
    const on = e && e.anim !== 7;
    const n = on ? litN() : 0;
    const D = on ? [0.9, 0.8, 0.68, 0.54, 0.2][n] : D0;
    th.dark += (D - th.dark) * Math.min(1, dt * 3);
    if (Math.abs(D - th.dark) < 0.004) th.dark = D;
    th.sight = on ? 104 : S0;
  };
  th.drawUnder = c => {
    if (un) un(c);
    drawHaz(c, 0);
    for (const s of G.strikes) {
      if (s.look === 'step' && s.t < s.delay) S(c, 'frost_print', 0, s.x, s.y);
    }
  };
}
