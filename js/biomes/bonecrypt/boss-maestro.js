// Bonecrypt — the first boss: the Maestro.
'use strict';
{
  const { sin, cos, abs, min, max, floor, PI } = Math;
  const kit = G.kits.floor1;
  const {
    rm,
    keep,
    tgt,
    lookAt,
    st,
    pt,
    bossDef,
    stagger,
    dizzy,
    noise,
    listen,
    goTo,
    AK,
    act,
    quake,
    lane,
    runTo,
    boxOf,
    dropObs,
  } = kit;

  // ============================================================ BOSS: MAESTRO OSSIFER
  // anim: 0 idle, 1/2 conducting beats, 3 both arms up, 4 downbeat, 5 intro tapping, 6 bow. aux2 = phase
  G.objTypes.bonecrypt_player = {
    r: 8,
    light: 44,
    draw(c, o) {
      const p = o.s.on != null && o.t - (o.pt || -9) < 0.28;
      const y = o.dy + sin(o.t * 2 + o.s.k) * 2;
      c.globalAlpha = min(1, o.t * 1.4) * 0.92;
      G.draw(c, 'bonecrypt_orch', o.s.k * 2 + (p ? 1 : 0), o.dx, y - (p ? 2 : 0), { flip: o.s.f < 0 });
      c.globalAlpha = 1;
      if (p && G.frame % 5 === 0) {
        G.part({
          x: o.dx + Math.random() * 16 - 8,
          y: y - 12,
          vy: -26,
          vx: Math.random() * 10 - 5,
          life: 0.7,
          col: '#ffd45a',
          size: 2,
        });
      }
    },
    onState(o, p) {
      if (p.on != null) o.pt = o.t;
    },
  };
  const RP = {
    coat: ['#17112a', '#2a2438', '#403654', '#5c4e74', '#7d6e98'],
    bone: ['#4a3c3a', '#7c6c5c', '#a89a80', '#cfc3a2', '#ece4cc'],
    gown: ['#17131f', '#2a2438', '#3e3456', '#544a70', '#716690'],
    skin: ['#4a3638', '#74584f', '#94766a', '#b59a86', '#cdb8a0'],
    canvas: ['#2f2628', '#574c40', '#7e705a', '#a39272', '#c4b590'],
    lead: ['#1e222a', '#363d47', '#525c66', '#747f88', '#9aa5aa'],
    linen: ['#3c332f', '#6a5c4e', '#96866c', '#bcac88', '#dccfa8'],
    cuff: ['#5a4a3c', '#8c7c64', '#b4a688', '#d2c6a6', '#ece4cc'],
    brass: ['#2c2018', '#5a4222', '#8a6a30', '#b4904a', '#d8bc78'],
    wrap: ['#241a1c', '#3c2c2a', '#584438', '#74604c', '#927e64'],
  };
  const POSE = {
    0: [
      [23, 8, -0.6],
      [-21, 10],
    ],
    1: [
      [29, -16, -1.2],
      [-24, 12],
    ],
    2: [
      [17, 6, 0.5],
      [-29, -14],
    ],
    3: [
      [25, -30, -1.4],
      [-25, -30],
    ],
    4: [
      [25, 16, 0.9],
      [-25, 16],
    ],
    5: [
      [18, 0, 0.3],
      [-16, 8],
    ],
    6: [
      [8, 12, 0.4],
      [-30, 4],
    ],
    7: [
      [20, 14, 0.9],
      [-19, -24],
    ],
    20: [
      [16, 24, 1.3],
      [-14, 24],
    ],
    8: [
      [15, -24, -1.57],
      [-20, 14],
    ],
    9: [
      [27, 0, 0],
      [-26, -10],
    ],
  };
  const PREV = { 0: 0, 1: 2, 2: 1, 3: 0, 4: 3, 5: 0, 6: 0, 7: 0, 20: 0, 8: 0, 9: 8 };
  const drawMaestro = (c, e, o) => {
    const step = e.anim === 1 || e.anim === 2 || !e.anim ? -abs(sin(e.t * 6)) * 5 : 0;
    const by = e.y + sin(e.t * 2.2) * 2 - 4 + step;
    const k = min(1, e.at / 0.16);
    const ez = 1 - (1 - k) * (1 - k);
    const A = POSE[e.anim] || POSE[0];
    const B = POSE[PREV[e.anim]] || POSE[0];
    const mix = (i, j) => G.lerp(B[i][j], A[i][j], ez);
    let rx = mix(0, 0);
    let ry = mix(0, 1);
    let ra = mix(0, 2);
    if (e.anim === 9) {
      rx = cos(e.aux) * 30;
      ry = sin(e.aux) * 24 - 4;
      ra = e.aux;
    }
    if (e.anim === 5) {
      const t = e.at % 0.4;
      ry += t < 0.12 ? -7 : 0;
      ra += t < 0.12 ? -0.5 : 0;
    }
    const bow = e.anim === 20 ? 9 + sin(e.t * 2) : e.anim === 6 ? min(1, e.at * 3) * 6 : 0;
    const lx = mix(1, 0);
    const ly = mix(1, 1);
    c.globalAlpha = 0.22;
    G.pen(c).ell(e.x, e.y + 27, 20 + sin(e.t * 2.2) * 2, 5, '#b48aec');
    c.globalAlpha = 1;
    const lm = (sx, X, Y, side) =>
      G.limb(c, e.x + sx, by - 9, X, Y, RP.coat, RP.bone, {
        w: 8,
        w1: 6,
        hw: 2.6,
        side,
        bend: 6,
        cuff: RP.cuff,
        flash: o.flash,
      });
    lm(-11, e.x + lx, by + ly + bow, -1);
    G.draw(c, 'bonecrypt_maestro', e.t * 4, e.x, by, { flash: o.flash });
    const hd = e.anim === 3 || e.anim === 4 ? 1 : e.aux2 === 2 ? 2 : 0;
    G.draw(
      c,
      'bonecrypt_maestro_head',
      hd,
      e.x + (e.anim === 1 ? 1 : e.anim === 2 ? -1 : 0),
      by - 13 + bow + (e.anim === 1 || e.anim === 2 ? max(0, 2 - e.at * 12) : 0),
      { flash: o.flash },
    );
    lm(11, e.x + rx, by + ry + bow, 1);
    const p = G.pen(c);
    const hx = e.x + rx;
    const hy = by + ry + bow;
    const bl = e.anim === 9 ? 34 : 22;
    const tx = hx + cos(ra) * bl;
    const ty = hy + sin(ra) * bl;
    p.line(hx - cos(ra) * 4, hy - sin(ra) * 4, tx, ty, '#0b0910', 4);
    p.line(hx - cos(ra) * 4, hy - sin(ra) * 4, tx, ty, '#cfc3a2', 2);
    p(tx - 1, ty - 1, 3, 3, '#0b0910');
    p(tx - 1, ty - 1, 2, 2, e.aux2 === 2 ? '#d8502c' : '#d89a3c');
    if (e.anim === 7) {
      const q = floor(e.at * 3) % 4;
      for (let i = 0; i < 3; i++) {
        p(e.x - 10 + i * 8, by - 54, 5, 5, '#0b0910');
        p(e.x - 9 + i * 8, by - 53, 3, 3, i < q ? '#fff6da' : '#6a5a80');
      }
    }
    if (e.anim === 20) dizzy(c, e, by - 36, 20);
    if (e.anim && e.anim !== 7 && G.frame % 3 === 0) {
      G.part({ x: tx, y: ty, life: 0.4, col: '#ffd45a', size: 2 });
    }
  };
  const NOTES = [1, 3, 5, 8, 6, 5, 3, 2];
  const band = (e, i) => {
    const o = G.obj((e.data.band || [])[i % 4]);
    if (o) G.setObj(o, { on: (o.s.on || 0) + 1 });
    return o;
  };
  const tick = e => {
    G.setAnim(e, e.anim === 1 ? 2 : 1);
    e.data.b = (e.data.b || 0) + 1;
    G.castSfx('note' + NOTES[e.data.b % 8], e.x, e.y);
  };
  G.paint(
    'bonecrypt_bignote',
    17,
    23,
    2,
    (px, f) => {
      px.ell(6, 18, 6, 4.4, '#ff3a8a');
      px.ell(5, 17, 4, 2.6, '#ffc0dc');
      px(3, 15, 3, 1, '#fff');
      px(10, 2, 2, 16, '#ff9ac4');
      px(10, 2, 5, 4, '#ff3a8a');
      px(12, 5, 3, 3 + f * 2, '#ff9ac4');
    },
    { outline: '#1a0a14', ox: 8, oy: 18 },
  );
  G.paint(
    'bonecrypt_cymbal',
    20,
    104,
    1,
    px => {
      px.ell(9, 52, 8, 51, '#8a5a1c');
      px.ell(9.5, 52, 7, 49, '#e0a83a');
      px.ell(8, 46, 4, 36, '#ffd86a');
      px.ell(6.6, 36, 1.6, 20, '#fff6c0');
      for (const r of [12, 24, 36]) {
        px(12, 52 - r, 2, 1, '#a8742a');
        px(12, 52 + r, 2, 1, '#a8742a');
      }
      px.ell(11, 52, 5, 9, '#c08a2a');
      px.ell(11, 50, 3, 6, '#ffe89a');
      px(15, 48, 4, 8, '#7a1c3a');
    },
    { ox: 10, oy: 53 },
  );
  G.paint(
    'bonecrypt_chair',
    18,
    25,
    1,
    px => {
      px(2, 0, 14, 13, '#7a1c3a');
      px(2, 0, 14, 1, '#e8708a');
      px(2, 0, 2, 13, '#b83a5a');
      px(4, 2, 10, 9, '#a82a4a');
      for (const [x, y] of [
        [6, 4],
        [11, 4],
        [8, 7],
      ])
        px(x, y, 1, 1, '#ffd45a');
      px(1, 0, 1, 24, '#c89a4a');
      px(16, 0, 1, 24, '#8a6430');
      px(0, 12, 18, 5, '#c83a5a');
      px(0, 12, 18, 1, '#ff9ab0');
      px(0, 17, 18, 2, '#8a6430');
      px(2, 19, 2, 5, '#c89a4a');
      px(14, 19, 2, 5, '#8a6430');
    },
    { oy: 20 },
  );
  G.objTypes.bonecrypt_chair = {
    r: 9,
    solid: true,
    blockShot: true,
    light: 26,
    draw(c, o) {
      const m = abs(o.x - o.dx) + abs(o.y - o.dy);
      G.pen(c).ell(o.dx, o.dy + 4, 11, 4, 'rgba(0,0,0,.4)');
      G.draw(c, 'bonecrypt_chair', 0, o.dx, o.dy, { rot: G.clamp((o.x - o.dx) * 0.03, -0.3, 0.3) || 0.0001 });
      if (m > 4 && G.frame % 2 === 0) {
        G.part({ x: o.dx, y: o.dy + 5, life: 0.4, col: '#a89a88', size: 2 });
      }
    },
  };
  // staff: eight lines slide down (or up) the whole floor; notes ride the lines, spaces are safe
  AK.staff = {
    init(a) {
      const R = G.rng(a.seed);
      a.ns = [];
      for (let l = 0; l < a.n; l++) {
        const dir = l & 1 ? -1 : 1;
        for (let t = R.range(0.3, 0.9); t < a.dur - 0.5; t += R.range(0.85, 1.5) * a.gapT) {
          a.ns.push({ l, t, dir });
        }
      }
    },
    y: (a, l) => a.y + a.v * a.t + l * a.g,
    nx: (a, n) => (n.dir > 0 ? a.box[0] + (a.t - n.t) * a.s : a.box[2] - (a.t - n.t) * a.s),
    hit(a, p) {
      for (const n of a.ns) {
        if (a.t < n.t + 0.25) continue;
        const x = AK.staff.nx(a, n);
        if (x > a.box[0] && x < a.box[2] && abs(p.x - x) < 7.5 && abs(p.y - 3 - AK.staff.y(a, n.l)) < 7) {
          return { ang: n.dir > 0 ? 0 : PI };
        }
      }
    },
    draw(c, a) {
      const f = min(1, a.t * 2, (a.dur - a.t) * 2);
      const [x0, y0, x1, y1] = a.box;
      for (let l = 0; l < a.n; l++) {
        const y = Math.round(AK.staff.y(a, l));
        if (y < y0 + 4 || y > y1 - 4) continue;
        c.globalAlpha = f * 0.9;
        c.fillStyle = '#1a0a14';
        c.fillRect(x0, y - 1, x1 - x0, 4);
        c.fillStyle = '#e0a83a';
        c.fillRect(x0, y, x1 - x0, 2);
        c.fillStyle = '#fff2b0';
        for (let i = 0; i < 9; i++) {
          c.fillRect(x0 + ((((i * 53 + (l & 1 ? -1 : 1) * a.t * a.s) % (x1 - x0)) + (x1 - x0)) % (x1 - x0)), y, 9, 1);
        }
      }
    },
    over(c, a) {
      const [x0, y0, x1, y1] = a.box;
      for (const n of a.ns) {
        const u = a.t - n.t;
        if (u < 0) continue;
        const x = AK.staff.nx(a, n);
        const y = AK.staff.y(a, n.l);
        if (x < x0 + 2 || x > x1 - 2 || y < y0 || y > y1) continue;
        G.draw(c, 'bonecrypt_bignote', a.t * 5 + n.l, x, y, { alpha: min(1, u * 4), rot: sin(a.t * 8 + n.t) * 0.15 });
      }
    },
  };
  // cymbals: two giant discs clap shut along one row
  AK.cymbals = {
    xs(a) {
      const m = (a.x0 + a.x1) / 2;
      const t = a.t - a.tw;
      const k =
        t < 0
          ? sin(a.t * 26) * 0.012 - 0.02 * min(1, a.t * 2)
          : t < 0.3
            ? (t / 0.3) ** 2
            : t < 0.6
              ? 1
              : 1 - (t - 0.6) / 0.5;
      return [G.lerp(a.x0, m - 8, k), G.lerp(a.x1, m + 8, k)];
    },
    tick(a) {
      if (!a.cl && a.t > a.tw + 0.3) {
        a.cl = 1;
        const m = (a.x0 + a.x1) / 2;
        G.fx('f1_quake', m, a.y, { n: 9, c: ['#ffe89a', '#fff'] });
        G.sfx('bell', m, a.y);
        G.part({ x: m, y: a.y, shape: 'ring', r0: 10, r1: 120, life: 0.4, col: '#ffe89a', size: 4 });
      }
    },
    hit(a, p) {
      const t = a.t - a.tw;
      if (t < 0 || t > 0.5 || abs(p.y - 3 - a.y) > 47) return;
      const [l, r] = AK.cymbals.xs(a);
      if (abs(p.x - l) < 11 || abs(p.x - r) < 11) return { ang: p.y > a.y ? PI / 2 : -PI / 2, kb: 190 };
    },
    draw(c, a) {
      const t = a.t - a.tw;
      if (t < 0.3) {
        const k = G.clamp(a.t / a.tw, 0, 1);
        c.globalAlpha = 0.13 + 0.07 * sin(a.t * 20);
        c.fillStyle = '#ff2a4a';
        c.fillRect(a.x0, a.y - 47, a.x1 - a.x0, 94);
        c.globalAlpha = 0.9;
        c.fillStyle = '#ff8a7a';
        c.fillRect(a.x0, a.y - 48, a.x1 - a.x0, 1);
        c.fillRect(a.x0, a.y + 47, a.x1 - a.x0, 1);
        const m = (a.x0 + a.x1) / 2;
        const L = ((a.x1 - a.x0) / 2) * k;
        c.globalAlpha = 0.25;
        c.fillRect(a.x0, a.y - 47, L, 94);
        c.fillRect(a.x1 - L, a.y - 47, L, 94);
      }
    },
    over(c, a) {
      const [l, r] = AK.cymbals.xs(a);
      const f = min(1, a.t * 4, (a.dur - a.t) * 4);
      G.draw(c, 'bonecrypt_cymbal', 0, l, a.y, { flip: true, alpha: f });
      G.draw(c, 'bonecrypt_cymbal', 0, r, a.y, { alpha: f });
    },
  };
  // bow: a violin bow as wide as the hall saws its way across; broken hairs leave one gap that saws with it
  AK.bow = {
    uv(a, p) {
      return a.ax ? [p.y - 3, p.x] : [p.x, p.y - 3];
    },
    pos: a => a.v0 + a.v * max(0, a.t - a.tw),
    saw: a => sin(a.t * 3.2) * 34,
    hit(a, p) {
      if (a.t < a.tw) return;
      const [u, v] = AK.bow.uv(a, p);
      if (abs(v - AK.bow.pos(a)) < 8 && abs(u - a.gu - AK.bow.saw(a)) > 19) {
        return { ang: a.ax ? (a.v > 0 ? 0 : PI) : a.v > 0 ? PI / 2 : -PI / 2, kb: 60 };
      }
    },
    over(c, a) {
      const v = AK.bow.pos(a);
      const s = AK.bow.saw(a);
      const g = a.gu + s;
      const u0 = a.u0 - 30 + s;
      const u1 = a.u1 + 30 + s;
      const d = Math.sign(a.v);
      const R = (u, w, q, h, col) => {
        c.fillStyle = col;
        if (a.ax) {
          c.fillRect(Math.round(q), Math.round(u), h, w);
        } else {
          c.fillRect(Math.round(u), Math.round(q), w, h);
        }
      };
      c.globalAlpha = min(1, a.t * 2) * (a.t < a.tw ? 0.55 : 1);
      c.save();
      c.globalAlpha *= 0.3;
      for (let i = 1; i < 4; i++) R(a.u0, a.u1 - a.u0, v + d * i * 15, 1, '#ff8a7a');
      c.restore();
      for (const [x, w] of [
        [u0, g - 19 - u0],
        [g + 19, u1 - g - 19],
      ]) {
        R(x, w, v - 5, 11, '#1a0a14');
        R(x, w, v - 4, 9, '#cfc2a8');
        R(x, w, v - 3, 2, '#fffdf0');
        R(x, w, v, 1, '#94866e');
        R(x, w, v + 2, 1, '#94866e');
        R(x, w, v + (d > 0 ? 4 : -5), 1, '#ffe07a');
      }
      for (const x of [g - 19, g + 19]) {
        for (let i = 0; i < 4; i++) {
          R(x - (x < g ? 0 : 6), 6, v - 4 + i * 3 + sin(a.t * 20 + i) * 2, 1, '#fffdf0');
        }
      }
      R(u0, u1 - u0, v - d * 13 - 2, 6, '#1a0a14');
      R(u0, u1 - u0, v - d * 13 - 1, 4, '#8a3a1c');
      R(u0, u1 - u0, v - d * 13 - 1, 1, '#e08a4a');
      for (const x of [u0, u1 - 14]) {
        R(x, 14, v - 14, 24, '#1a0a14');
        R(x + 1, 12, v - 13, 22, '#3a2030');
        R(x + 3, 4, v - 3, 6, '#ffe89a');
      }
      if (a.t > a.tw && G.frame % 2 === 0) {
        const u = a.u0 + Math.random() * (a.u1 - a.u0);
        G.part(
          a.ax
            ? { x: v, y: u, vx: -d * 20, life: 0.5, col: '#fff6d0' }
            : { x: u, y: v, vy: -d * 20, life: 0.5, col: '#fff6d0' },
        );
      }
    },
  };
  const MA = {
    // strides about on the beat, never where you left him
    *stride(e, s, sp = 78) {
      const q = rm(e);
      let t = 0;
      while (t < s) {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + G.R.pick([-1, 1]) * G.R.range(0.5, 1.1);
        goTo(e, p.x + cos(a) * 100, p.y + sin(a) * 84, sp);
        for (let i = 0; i < 2 && t < s; i++) {
          tick(e);
          G.castFx('f1_step', e.x, e.y + 24, { c: '#8a7a9a' });
          t += 0.42;
          yield 0.42;
        }
      }
      e.data.tx = null;
    },
    // 1. The staff slides over the whole floor. Stand in the spaces.
    *staff(e, ph) {
      const q = rm(e);
      const up = ph === 2;
      const g = 46;
      const n = 8;
      const v = 34 + ph * 3;
      G.setAnim(e, 3);
      G.castSfx('chime', e.x, e.y);
      act(e, 'staff', {
        box: boxOf(e),
        y: up ? q.y1 - 16 : q.y0 - g * (n - 1) + 16,
        v: up ? -v : v,
        g,
        n,
        s: 108 + ph * 12,
        gapT: 1.05 - ph * 0.12,
        seed: G.R.i(1, 1e6),
        dur: 9.6,
      });
      yield 0.8;
      yield* MA.stride(e, 3);
      yield* MA.thrust(e, 0.85);
      yield* MA.stride(e, 2.4);
      if (ph) {
        yield* MA.thrust(e, 0.75);
      }
      yield* MA.rest(e);
    },
    // the rest. If nobody makes a sound in it, he hears it.
    *rest(e) {
      const k = e.data;
      k.tx = null;
      G.setAnim(e, 7);
      k.rest0 = G.time + 0.4;
      k.rest = G.time + 1.5;
      yield 1.65;
      k.rest = 0;
    },
    // 2. Cymbals: the row you are standing in
    *cymbals(e, ph) {
      const q = rm(e);
      for (let i = 0; i < 2 + ph; i++) {
        G.setAnim(e, 3);
        const t = i % 2 && G.alive().length > 1 ? G.R.pick(G.alive()) : tgt(e);
        act(e, 'cymbals', {
          x0: q.x0 + 4,
          x1: q.x1 - 4,
          y: G.clamp(t.y - 3, q.y0 + 48, q.y1 - 48),
          tw: i ? 0.85 : 1.15,
          dur: 2.2,
          sfx: 'gear',
        });
        yield i ? 0.7 : 1;
        G.setAnim(e, 4);
        band(e, 1);
        yield 0.3;
        yield* MA.stride(e, 0.84, 96);
      }
      yield 0.3;
    },
    // 3. The bow: dash through the hairs, or find the frayed gap
    *bow(e, ph) {
      const q = rm(e);
      const ax = G.R.i(0, 1);
      const f = G.R.chance(0.5) ? 1 : -1;
      const V = 54 + ph * 5;
      const L = ax ? q.w : q.h;
      G.setAnim(e, 3);
      band(e, 0);
      act(e, 'bow', {
        ax,
        u0: ax ? q.y0 : q.x0,
        u1: ax ? q.y1 : q.x1,
        v0: ax ? (f > 0 ? q.x0 + 10 : q.x1 - 10) : f > 0 ? q.y0 + 10 : q.y1 - 10,
        v: V * f,
        gu: (ax ? q.cy : q.cx) + G.R.range(-70, 70),
        tw: 1.1,
        dur: 1.1 + (L - 20) / V,
        sfx: 'whisper',
      });
      yield 0.7;
      const T0 = 1.1 + L / V - 0.9;
      if (ph === 2) {
        yield* MA.stride(e, 1.6);
        yield* MA.thrust(e, 0.75);
        yield* MA.stride(e, max(0.5, T0 - 4.2));
      } else {
        yield* MA.stride(e, T0 * 0.45);
        yield* MA.thrust(e, 0.7);
        yield* MA.stride(e, T0 * 0.3);
      }
      yield 0.5;
    },
    // 4. Fencing: long, short, short. The last one leaves him open.
    *thrust(e, D, L = 135) {
      const a = G.r2(G.ai.aim(e, 0.15));
      const k = e.data;
      k.tx = null;
      lookAt(e);
      G.setAnim(e, 8);
      lane(e, a, L + 34, 20, D, { sfx: 'slash' });
      yield D;
      e.aux = a;
      G.setAnim(e, 9);
      act(e, 'body', { r: 22, dur: 0.24, oy: 4 });
      st(e, {
        shape: 'line',
        x: e.x,
        y: e.y,
        ang: a,
        len: L + 34,
        w: 14,
        delay: 0,
        active: 0.16,
        style: 'slash',
        kb: 120,
      });
      const p = keep(e, e.x + cos(a) * L, e.y + sin(a) * L, 24);
      yield* runTo(e, p.x, p.y, 0.15);
      yield 0.16;
    },
    *lunge(e, ph) {
      const W3 = [0.85, 0.62, 0.62, 0.8, 0.58, 0.58];
      for (let i = 0; i < 3 + (ph ? 3 : 0); i++) {
        yield* MA.thrust(e, W3[i]);
        G.castSfx('note' + NOTES[i], e.x, e.y);
        if (i === 2 && ph) {
          yield* MA.stride(e, 0.84, 110);
        }
      }
      pt(e, 'fan', {
        k: 'bonecrypt_note',
        n: 7,
        arc: 1.6,
        a: e.aux,
        s: 66,
        x: e.x + cos(e.aux) * 40,
        y: e.y + sin(e.aux) * 30,
        sfx: 'eshoot2',
      });
      G.setAnim(e, 6);
      yield 1.35;
    },
    // 5. Tutti: chairs skid in; the whole orchestra plays one chord. Get behind something.
    *tutti(e, ph) {
      const q = rm(e);
      const k = e.data;
      const L = [];
      goTo(e, q.cx, q.cy, 110);
      G.setAnim(e, 3);
      G.castSfx('push', e.x, e.y);
      const spots = G.R.shuffle([
        [-120, -70],
        [120, -70],
        [-130, 60],
        [130, 60],
        [-45, 96],
        [50, -104],
        [0, 78],
      ]).slice(0, 5 + (G.players.length > 2));
      for (const [x, y] of spots) {
        const o = G.addObj(
          'bonecrypt_chair',
          x < 0 ? q.x0 + 12 : q.x1 - 12,
          G.clamp(q.cy + y, q.y0 + 16, q.y1 - 16),
          {},
          e.room,
        );
        L.push([o, q.cx + x * 0.82, q.cy + y * 0.85]);
      }
      k.obs = L.map(l => l[0].id);
      for (let i = 1; i <= 6; i++) {
        for (const [o, x, y] of L) G.setObj(o, { x: G.lerp(o.x, x, i / 6), y: G.lerp(o.y, y, i / 6) });
        yield 0.1;
      }
      k.tx = null;
      for (let i = 0; i < 2 + (ph > 1); i++) {
        G.setAnim(e, 8);
        for (let j = 0; j < 5; j++) {
          G.castSfx('note' + (j + 3), e.x, e.y);
          band(e, j);
          G.castFx('f1_ring', e.x, e.y, { r: 60 - j * 9, a: 70 - j * 9, c: '#ff7ad0', l: 0.3 });
          yield 0.26;
        }
        G.setAnim(e, 4);
        quake(e, { c: ['#ff7ad0', '#fff'] });
        act(e, 'wave', {
          x: e.x,
          y: e.y + 4,
          r0: 16,
          v: 185,
          dur: 1.5,
          gaps: [],
          gw: 0,
          cover: 1,
          skin: 1,
          sfx: 'eshootBig',
        });
        yield 0.5;
        if (i < 1 + (ph > 1)) {
          const b = keep(e, q.cx + G.R.pick([-1, 1]) * 90, q.cy + G.R.range(-50, 50), 40);
          goTo(e, b.x, b.y, 150);
          for (let j = 0; j < 3; j++) {
            tick(e);
            yield 0.4;
          }
          k.tx = null;
        } else {
          yield 1;
        }
      }
      for (const [o, x] of L) {
        G.setObj(o, { x: x < q.cx ? q.x0 + 10 : q.x1 - 10 });
      }
      yield 0.35;
      dropObs(e, ['#c83a5a', '#c89a4a']);
      yield 0.5;
    },
  };
  bossDef('bonecrypt_maestro', {
    name: 'The Ossuary Conductor',
    title: 'Last Hand of the Choir',
    hp: 1300,
    speed: 40,
    r: 19,
    sh: 25,
    color: '#b48aec',
    phases: [0.66, 0.33],
    rest: [1.2, 0.85, 0.8],
    draw: drawMaestro,
    reset(e) {
      e.data.rest = 0;
      dropObs(e, ['#c83a5a', '#c89a4a']);
    },
    prowl: (e, s) => MA.stride(e, s),
    tick(e) {
      const k = e.data;
      if (!k.rest) return;
      listen();
      if (G.time > k.rest0) {
        if (Object.values(noise).some(t => t > k.rest0)) {
          k.rest = 0;
        } else if (G.time > k.rest) {
          k.rest = 0;
          stagger(e, 3.4, '#b48aec');
        }
      }
    },
    attacks: [
      [MA.staff, MA.lunge, MA.cymbals],
      [MA.tutti, MA.bow, MA.lunge, MA.staff, MA.cymbals],
      [MA.bow, MA.tutti, MA.lunge, MA.staff, MA.cymbals],
    ],
    *intro(e) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 26, 40);
      G.setAnim(e, 0);
      yield 0.6;
      G.setAnim(e, 5);
      for (let i = 0; i < 3; i++) {
        G.castSfx('click', e.x, e.y);
        yield 0.4;
      }
      e.data.band = [];
      for (let i = 0; i < 4; i++) {
        const o = G.addObj(
          'bonecrypt_player',
          q.cx + (i < 2 ? -1 : 1) * q.w * (i % 3 ? 0.3 : 0.4),
          q.cy - (i % 3 ? 96 : 44),
          { k: i, f: i < 2 ? 1 : -1 },
          e.room,
        );
        e.data.band.push(o.id);
        G.castFx('f1_puff', o.x, o.y, { c: ['#b48aec', '#fff'] });
        G.castSfx('note' + (i * 2 + 1), o.x, o.y);
        yield 0.25;
      }
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      yield 1;
      G.setAnim(e, 4);
      yield 0.4;
    },
    *trans(e, ph) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 26, 90);
      G.setAnim(e, 6);
      yield 0.8;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      e.aux2 = ph;
      for (let i = 0; i < 4; i++) {
        band(e, i);
        G.castSfx('note' + (i * 2 + 1), e.x, e.y);
        yield 0.25;
      }
      G.setAnim(e, 4);
      quake(e, { c: ['#b48aec', '#fff'] });
      yield 0.4;
    },
    fin(e) {
      dropObs(e, ['#c83a5a']);
      for (const id of e.data.band || []) {
        const o = G.obj(id);
        if (o) {
          G.castFx('f1_puff', o.x, o.y, { c: ['#b48aec', '#fff'] });
          G.delObj(o);
        }
      }
    },
  });

  // used by the other files of this group
  Object.assign(kit, { RP });
}
