// Crimson Cathedral — boss: crimson_confessor.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const HID = 32;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    paint,
    kind,
    area,
    live,
    someone,
    during,
    SET,
    put,
    unput,
    dots,
    upright,
    grab,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    boss,
  } = kit;
  const ASK = 6;
  const shared = G.kits.crimson;
  const { C, pool } = shared;

  // ---------- SECOND BOSS: The Confessor, Who Already Knows
  // COUNTER: answer its yes/no questions truthfully by standing on the right panel. Its candle leans toward the truth.
  kind(
    'crimson_bead',
    9,
    9,
    1,
    px => {
      px.disc(4.5, 4.5, 4, '#e01838');
      px.disc(4.2, 4, 3, '#ff6a6a');
      px(2, 2, 2, 2, '#fff');
      px(6, 6, 1, 1, '#ffd86a');
    },
    { r: 3 },
  );
  kind(
    'crimson_bigbead',
    13,
    13,
    1,
    px => {
      px.disc(6.5, 6.5, 6, '#c8801e');
      px.disc(6, 6, 5, '#ffcf5a');
      px.disc(5.4, 5.2, 2.6, '#fffbe0');
    },
    { r: 4.6 },
  );

  paint(
    'crimson_sconce',
    12,
    16,
    1,
    px => {
      px(0, 12, 8, 2, C.g1);
      px(0, 12, 8, 1, C.g3);
      px(4, 3, 4, 9, C.w2);
      px(4, 3, 1, 9, C.w3);
      px(7, 4, 1, 6, C.w1);
      px(3, 9, 1, 3, C.w2);
    },
    { ox: 1, oy: 13 },
  );
  // ---- what it knows: read on the host from replicated state and events that fire there
  const know = { hurt: 0, fell: 0, hp: new Map() };
  G.on('runStart', () => {
    know.fell = 0;
  });
  G.on('floor', () => {
    know.hurt = 0;
    know.hp.clear();
  });
  G.on('down', () => {
    know.fell++;
  });
  G.on('phoenix', () => {
    know.fell++;
  });
  const watch = () => {
    for (const p of G.players) {
      const h = (p.hp || 0) + (p.shield || 0);
      const o = know.hp.get(p.id);
      if (o != null && h < o - 0.01) know.hurt++;
      know.hp.set(p.id, h);
    }
  };
  const about = v => {
    const k = G.R.pick([0.5, 0.7, 1.4, 1.8]);
    return max(5, round((v * k + 5) / 5) * 5);
  };
  const many = () => G.players.length > 1;
  const QUEST = [
    () => ({ q: `Have ${many() ? 'any of ' : ''}you been struck since you came to this floor?`, a: know.hurt > 0 }),
    () => ({
      q: `Do ${many() ? 'any of ' : ''}you carry a cursed thing?`,
      a: G.players.some(p => p.relics.some(id => (G.relics[id] || {}).rarity === 'cursed')),
    }),
    () => {
      const g = G.players.reduce((s, p) => s + p.gold, 0);
      const n = about(g);
      return { q: `Do you carry more than ${n} gold${many() ? ' between you' : ''}?`, a: g > n };
    },
    () => ({ q: `Did ${many() ? 'one of ' : ''}you fall on the way down here?`, a: know.fell > 0 }),
    () => {
      const n = about(G.run.kills);
      return { q: `Have you put out more than ${n} lights to get here?`, a: G.run.kills > n };
    },
    () => ({ q: 'Is there a key left in your pocket?', a: G.run.keys > 0 }),
    () => {
      const r = G.players.reduce((s, p) => s + G.shown(p).length, 0);
      const n = max(1, r + G.R.pick([-3, -2, 1, 2]));
      return { q: `Do you carry more than ${n} relics${many() ? ' between you' : ''}?`, a: r > n };
    },
  ];
  const onPanel = (p, o) => !p.dead && !p.downed && abs(p.x - o.x) < 32 && abs(p.y - o.y) < 24;
  G.objTypes.crimson_panel = {
    r: 1,
    flat: true,
    light: 56,
    draw(c, o) {
      const X = round(o.x);
      const Y = round(o.y);
      const y = o.s.v;
      const k = min(1, o.t * 3);
      const w = round(32 * k);
      const h = round(24 * k);
      const on = G.players.some(p => onPanel(p, o));
      const col = o.s.r ? (o.s.r > 0 ? '#ffe97a' : '#4a2a34') : y ? '#ffd06a' : '#e0608a';
      c.globalAlpha = o.s.r > 0 ? 0.8 : on ? 0.6 : 0.3;
      c.fillStyle = col;
      c.fillRect(X - w, Y - h, w * 2, h * 2);
      c.globalAlpha = 1;
      c.fillStyle = on ? C.g3 : C.g1;
      c.fillRect(X - w, Y - h, w * 2, 2);
      c.fillRect(X - w, Y + h - 2, w * 2, 2);
      c.fillRect(X - w, Y - h, 2, h * 2);
      c.fillRect(X + w - 2, Y - h, 2, h * 2);
      c.fillStyle = C.g3;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        G.dot(c, X + a * (w - 2) - 2, Y + b * (h - 2) - 2, 4);
      }
      if (k >= 1) G.text(c, y ? 'YES' : 'NO', X, Y - 8, '#fff', 'c', 2);
      if (!o.s.r) {
        c.fillStyle = '#fff';
        c.fillRect(X - w + 4, Y + h - 7, round((w * 2 - 8) * (1 - min(1, o.t / ASK))), 2);
      }
    },
  };
  const clearPanels = () => {
    for (const o of G.objs.filter(o => o.type === 'crimson_panel')) G.delObj(o);
  };
  /** it walks: short planted lurches, never a glide */
  const lurch = function* (e, x, y, n) {
    G.setAnim(e, 2);
    for (let i = 0; i < n; i++) {
      const a = G.ang(e.x, e.y, x, y);
      const D = G.dist(e.x, e.y, x, y);
      if (D < 8) break;
      const L = min(38, D);
      yield* during(e, 0.22, (e, d) => {
        G.ai.go(e, a, L / 0.22, d);
      });
      G.castSfx('stomp', e.x, e.y);
      G.castFx('dust', e.x, e.y + 26);
      yield 0.07;
    }
    G.setAnim(e, 0);
  };
  const trot = function* (e, t, sp = 86) {
    G.setAnim(e, 2);
    yield* during(e, t, (e, d) => G.ai.strafe(e, d, 95, 150, sp));
    G.setAnim(e, 0);
  };
  // moves: gallops into walls, throws its door open and breathes you in, rolls portcullises across the nave, rears up and kneels on you, swings a rosary like a flail.
  /** gulp: a cone of indrawn breath from the open door; e.aux2 is the way it faces */
  SET.gulp = {
    step(q, dt) {
      const e = G.enemy(q.eid);
      if (!e || q.t < q.wait) return;
      for (const p of G.players) {
        if (!upright(p) || p._held || p.dashT > 0) continue;
        const d = G.dist(p.x, p.y, e.x, e.y);
        const a = G.ang(e.x, e.y, p.x, p.y);
        if (d < q.r && abs(G.angDiff(e.aux2, a)) < q.arc / 2) {
          const k = q.s * (1.12 - (0.45 * d) / q.r);
          G.move(p, -cos(a) * k * dt, -sin(a) * k * dt, 4, false);
        }
      }
    },
    draw(c, q) {
      const e = G.enemy(q.eid);
      if (!e) return;
      const on = q.t > q.wait;
      c.beginPath();
      c.moveTo(e.x, e.y);
      c.arc(e.x, e.y, q.r, e.aux2 - q.arc / 2, e.aux2 + q.arc / 2);
      c.closePath();
      c.fillStyle = on ? '#ffb0a0' : '#ff2a4a';
      c.globalAlpha = on ? 0.13 : 0.08 + (0.16 * q.t) / q.wait;
      c.fill();
      c.globalAlpha = 0.7;
      c.strokeStyle = '#ff7a7a';
      c.stroke();
      if (on) {
        c.fillStyle = '#ffe8d8';
        for (let i = 0; i < 26; i++) {
          const a = e.aux2 + (((i * 0.618) % 1) - 0.5) * q.arc * 0.94;
          const u = 1 - ((q.t * 1.5 + i * 0.37) % 1);
          const r = 14 + u * (q.r - 14);
          c.globalAlpha = 0.75 * (1 - u) + 0.1;
          G.dot(c, round(e.x + cos(a) * r), round(e.y + sin(a) * r), 2);
          c.fillRect(round(e.x + cos(a) * (r + 5)), round(e.y + sin(a) * (r + 5)), 1, 1);
        }
      }
    },
  };
  /** portcullis: a row of brass bars crossing the room; the doorway in it slides up and down */
  SET.bars = {
    at(q) {
      const u = max(0, q.t - q.wait) * q.s;
      const m = q.mid + sin(q.t * q.f + q.p) * q.amp;
      return q.v ? { y: q.d > 0 ? q.A[1] + u : q.A[3] - u, g: m } : { x: q.d > 0 ? q.A[0] + u : q.A[2] - u, g: m };
    },
    hit(q, p) {
      if (q.t < q.wait) return 0;
      const s = SET.bars.at(q);
      return q.v
        ? abs(p.y - 2 - s.y) < 7 && abs(p.x - s.g) > q.gap / 2
          ? 1
          : 0
        : abs(p.x - s.x) < 6 && abs(p.y - 2 - s.g) > q.gap / 2
          ? 1
          : 0;
    },
    draw(c, q) {
      const s = SET.bars.at(q);
      const [x0, y0, x1, y1] = q.A;
      const a = q.t < q.wait ? 0.3 + 0.5 * (q.t / q.wait) : 1;
      const lo = q.v ? x0 : y0;
      const hi = q.v ? x1 : y1;
      const P2 = (v, w, col, t) => {
        c.fillStyle = col;
        if (q.v) {
          c.fillRect(round(v), round(s.y + t), w, 2);
        } else {
          c.fillRect(round(s.x + t), round(v), 2, w);
        }
      };
      c.globalAlpha = a;
      for (let v = lo; v < hi; v += 13) {
        const m = v + 6;
        if (abs(m - s.g) < q.gap / 2 + 3) continue;
        c.fillStyle = '#2a1008';
        if (q.v) {
          c.fillRect(round(v) + 2, round(s.y) - 24, 7, 30);
          c.fillStyle = C.g1;
          c.fillRect(round(v) + 3, round(s.y) - 23, 5, 28);
          c.fillStyle = C.g3;
          c.fillRect(round(v) + 3, round(s.y) - 23, 1, 28);
        } else {
          c.fillRect(round(s.x) - 4, round(v) - 18, 8, 26);
          c.fillStyle = C.g1;
          c.fillRect(round(s.x) - 3, round(v) - 17, 6, 24);
          c.fillStyle = C.g3;
          c.fillRect(round(s.x) - 3, round(v) - 17, 1, 24);
        }
      }
      c.globalAlpha = a * 0.85;
      c.fillStyle = '#ff4a5a';
      for (const [u, w] of [
        [lo, s.g - q.gap / 2 - lo],
        [s.g + q.gap / 2, hi - s.g - q.gap / 2],
      ]) {
        if (w > 0) {
          if (q.v) {
            c.fillRect(round(u), round(s.y) + 2, round(w), 3);
          } else {
            c.fillRect(round(s.x) - 1, round(u), 3, round(w));
          }
        }
      }
      c.globalAlpha = a;
      for (const g of [-1, 1]) {
        const v = s.g + (g * q.gap) / 2;
        if (q.v) {
          G.pen(c).disc(v, s.y - 2, 4, C.r3);
        } else {
          G.pen(c).disc(s.x, v, 4, C.r3);
        }
      }
    },
    over(c, q) {
      const s = SET.bars.at(q);
      c.globalAlpha = 0.9;
      c.fillStyle = '#7dffe0';
      for (const g of [-1, 1]) {
        if (q.v) {
          c.fillRect(round(s.g + g * (q.gap / 2 - 4)) - 1, round(s.y) - 5, 3, 8);
        } else {
          c.fillRect(round(s.x) - 4, round(s.g + g * (q.gap / 2 - 4)) - 1, 8, 3);
        }
      }
      if (q.t < q.wait) {
        c.fillStyle = '#ff5a6a';
        c.globalAlpha = 0.5 + 0.4 * sin(q.t * 16);
        const [x0, y0, x1, y1] = q.A;
        if (q.v) {
          c.fillRect(x0, round(s.y), x1 - x0, 2);
        } else {
          c.fillRect(round(s.x), y0, 2, y1 - y0);
        }
      }
    },
  };
  /** flail: the rosary swings round the booth. One bead is missing, and there is room under its arm */
  const chainA = q =>
    q.a + q.w * G.clamp(q.t - q.wait, 0, q.dur) * (q.t < q.wait + 0.3 ? min(1, (q.t - q.wait) / 0.3) : 1);
  SET.flail = {
    beads: q => {
      const L = [];
      for (let r = 36; r <= q.len; r += 13) {
        if (abs(r - q.miss) > 15) L.push(r);
      }
      return L;
    },
    hit(q, p) {
      const e = G.enemy(q.eid);
      if (!e || q.t < q.wait || q.t > q.wait + q.dur) return 0;
      const a = chainA(q);
      return SET.flail.beads(q).some(r => hypot(p.x - e.x - cos(a) * r, p.y - 3 - e.y - sin(a) * r) < 8) ? 1 : 0;
    },
    draw(c, q) {
      const e = G.enemy(q.eid);
      if (!e) return;
      const a = chainA(q);
      if (q.t < q.wait) {
        c.beginPath();
        c.moveTo(e.x, e.y);
        c.arc(e.x, e.y, q.len + 6, q.w > 0 ? a : a - 1.5, q.w > 0 ? a + 1.5 : a);
        c.closePath();
        c.fillStyle = '#ff2a4a';
        c.globalAlpha = 0.12 + (0.16 * q.t) / q.wait;
        c.fill();
      }
      c.fillStyle = '#7dffe0';
      c.globalAlpha = 0.4;
      for (let i = 0; i < 40; i++) {
        const b = (i / 40) * TAU;
        c.fillRect(round(e.x + cos(b) * q.miss), round(e.y + sin(b) * q.miss), 2, 1);
      }
    },
    over(c, q) {
      const e = G.enemy(q.eid);
      if (!e) return;
      const a = chainA(q);
      const k = min(1, q.t / q.wait);
      for (let g = 3; g >= 0; g--) {
        const b = a - q.w * g * 0.035;
        c.globalAlpha = g ? 0.16 : 1;
        if (g && q.t < q.wait) continue;
        if (!g) {
          c.fillStyle = C.g2;
          dots(c, e.x, e.y, e.x + cos(b) * q.len * k, e.y + sin(b) * q.len * k, 5, 1);
        }
        for (const r of SET.flail.beads(q)) {
          if (r < q.len * k + 1) {
            G.draw(
              c,
              r + 13 > q.len ? 'bk_crimson_bigbead' : 'bk_crimson_bead',
              0,
              e.x + cos(b) * r,
              e.y + sin(b) * r,
              { sx: 1.35 },
            );
          }
        }
      }
    },
  };
  const kGallop = function* (e) {
    const D = e.data;
    const n = 2 + D.ph;
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      let a = G.ang(e.x, e.y, t.x, t.y);
      G.setAnim(e, 3);
      e.face = cos(a) > 0 ? 1 : -1;
      lane(e, a, 420, 36, i ? 0.5 : 0.75);
      G.castSfx('stomp', e.x, e.y);
      yield (i ? 0.5 : 0.75) / 2;
      G.castSfx('stomp', e.x, e.y);
      yield (i ? 0.5 : 0.75) / 2;
      G.setAnim(e, 6);
      let c = 0;
      const hit = yield* rush(e, a, 460, 275 + D.ph * 15, d => {
        a = G.turn(a, G.ai.aim(e), 0.25 * d);
        if ((c += d) > 0.13) {
          c = 0;
          G.castFx('dust', e.x, e.y + 26);
          G.castSfx('stomp', e.x, e.y);
        }
      });
      if (hit) {
        stomp(e, 9);
        G.pat('fan', {
          n: 7 + D.ph * 2,
          arc: 2.2,
          k: 'crimson_bead',
          x: e.x,
          y: e.y - 6,
          a: a + PI,
          s: 84,
          src: 'a broken rosary',
        });
      }
      G.setAnim(e, 5);
      yield i === n - 1 ? 1.25 : 0.4;
    }
    G.setAnim(e, 0);
  };
  const kInhale = function* (e) {
    const D = e.data;
    const A = area(e);
    let t = nearest(e);
    if (G.dist(e.x, e.y, t.x, t.y) > 190) yield* lurch(e, t.x, t.y, 4);
    e.aux2 = G.r2(G.ai.aim(e));
    G.setAnim(e, 8);
    G.castSfx('door', e.x, e.y);
    const dur = 2.6 + D.ph * 0.3;
    const id = put('gulp', {
      eid: e.id,
      r: 215,
      arc: 1.05 + D.ph * 0.12,
      s: 84 + D.ph * 5,
      wait: 0.75,
      life: 0.75 + dur,
    });
    G.castSfx('wind', e.x, e.y);
    let u = 0;
    let cd = 0;
    let d = DT;
    let got = 0;
    for (; u < 0.75 + dur && !got; u += d) {
      e.aux2 = G.r2(G.turn(e.aux2, G.ai.aim(e), (u < 0.75 ? 1.4 : 0.5 + 0.12 * D.ph) * d));
      if (u > 0.75 && (cd -= d) < 0) {
        for (const p of live()) {
          if (G.dist(p.x, p.y, e.x, e.y) < 25) {
            cd = 0.3;
            got = yield* grab(e, {
              p,
              x: e.x,
              y: e.y - 3,
              r: 32,
              secs: 1.6,
              ox: -10,
              oy: 4,
              src: 'the inside of the box',
              hint: 'SHUT IN! Hit it to break free',
              vx: cos(e.aux2) * 330,
              vy: sin(e.aux2) * 330,
              caught: () => {
                unput(id);
                G.setAnim(e, 7);
                G.castSfx('door', e.x, e.y);
              },
            });
            if (got) break;
          }
        }
      }
      d = (yield 0) || DT;
    }
    unput(id);
    G.setAnim(e, 5);
    G.castSfx('steam', e.x, e.y);
    yield 1.3;
    G.setAnim(e, 0);
  };
  const kGate = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 2 + D.ph;
    const box = [A.x0, A.y0, A.x1, A.y1];
    G.setAnim(e, 3);
    G.castSfx('bell', e.x, e.y);
    yield 0.4;
    let d0 = G.R.pick([1, -1]);
    for (let i = 0; i < n; i++) {
      const v = D.ph > 0 && i % 2 === 1;
      const L = v ? A.w : A.h;
      const gap = 58 - D.ph * 4;
      put('bars', {
        v: v ? 1 : 0,
        d: d0,
        A: box,
        s: v ? 58 : 82,
        mid: (v ? A.cx : A.cy) + G.R.range(-0.12, 0.12) * L,
        amp: L * (0.16 + 0.04 * D.ph),
        f: 0.9,
        p: G.R.range(0, 6),
        gap,
        wait: 0.9,
        life: 0.9 + (v ? A.h / 58 : A.w / 82),
        src: 'a falling gate',
      });
      G.castSfx('gear', e.x, e.y);
      yield* trot(e, 1.75 - 0.15 * D.ph, 74);
      d0 = -d0;
    }
    yield* trot(e, 1.4, 70);
  };
  const kKneel = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 2 + (D.ph > 0);
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      G.setAnim(e, 3);
      yield 0.28;
      G.setAnim(e, 4);
      G.castSfx('dash', e.x, e.y);
      e.flags |= HID;
      yield* during(e, 0.6, (e, d) => {
        const [x, y] = inA(A, t.x, t.y - 14, 30);
        const k = min(1, d * 6.5);
        e.x += (x - e.x) * k;
        e.y += (y - e.y) * k;
      });
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y + 16,
        r: 42,
        delay: 0.5,
        style: 'blast',
        color: C.g2,
        src: 'the Burning Saint',
        sfx: 'stomp',
      });
      const { x, y } = e;
      for (let k = 0; k < 1 + D.ph; k++) {
        G.strike({
          team: 'e',
          shape: 'ring',
          x,
          y: y + 16,
          r: 78 + k * 38,
          r2: 50 + k * 38,
          delay: 0.95 + k * 0.36,
          active: 0.14,
          style: 'shock',
          color: C.g2,
          quiet: 1,
          src: 'the Confessor',
        });
      }
      yield 0.5;
      e.flags &= ~HID;
      G.setAnim(e, 5);
      stomp(e, 10);
      yield 0.42 + D.ph * 0.36;
    }
    yield 0.8;
    G.setAnim(e, 0);
  };
  const kFlail = function* (e) {
    const D = e.data;
    for (let i = 0; i < 1 + (D.ph > 0); i++) {
      const w = (G.R.chance(0.5) ? 1 : -1) * (2.5 + 0.25 * D.ph);
      const a = G.ai.aim(e) - Math.sign(w) * 1.1;
      const dur = (i ? 4.4 : 7.4) / abs(w);
      G.setAnim(e, 3);
      put('flail', {
        eid: e.id,
        a,
        w,
        len: 142,
        miss: [88, 75, 101][D.ph],
        wait: 0.85,
        dur,
        life: 0.9 + dur,
        src: 'a rosary',
      });
      G.castSfx('gear', e.x, e.y);
      yield 0.85;
      G.setAnim(e, 2);
      G.castSfx('wind', e.x, e.y);
      yield* during(e, dur, (e, d) => {
        if (G.ai.dist(e) > 60) G.ai.chase(e, d, 46 + D.ph * 6);
      });
      const b = a + w * dur;
      for (const o of [-0.3, 0, 0.3]) {
        G.pat('line', {
          n: 5,
          k: 'crimson_bead',
          x: e.x + cos(b) * 60,
          y: e.y + sin(b) * 60,
          a: b + Math.sign(w) * 1.2 + o,
          s: 90,
          s2: 150,
          src: 'a broken rosary',
        });
      }
      yield 0.35;
    }
    G.setAnim(e, 5);
    yield 0.9;
    G.setAnim(e, 0);
  };
  const ask = function* (e) {
    const A = area(e);
    const D = e.data;
    yield* lurch(e, A.cx, max(A.y0 + 62, A.cy - 62), 9);
    if (!D.qs || !D.qs.length) D.qs = G.R.shuffle(QUEST.map((_, i) => i));
    const { q, a } = QUEST[D.qs.pop()]();
    const dx = min(92, A.w * 0.26);
    const y = A.cy + 34;
    const side = G.R.chance(0.5) ? 1 : -1;
    G.setAnim(e, 1);
    G.castSfx('bell', e.x, e.y);
    G.castFx('f4_say', A.cx, y, { id: 0, txt: q, life: ASK });
    e.aux = (a ? -1 : 1) * side;
    const Y = G.addObj('crimson_panel', A.cx - dx * side, y, { v: 1 }, e.room);
    const Z = G.addObj('crimson_panel', A.cx + dx * side, y, { v: 0 }, e.room);
    const right = a ? Y : Z;
    const wrong = a ? Z : Y;
    for (let i = 0; i < ASK - 1; i++) {
      yield* during(e, 1, (e, d, u) => {
        e.x = A.cx + sin((i + u) * 1.3) * 26;
      });
      G.castSfx('clink', e.x, e.y);
    }
    yield 1;
    e.aux = 0;
    const L = live();
    const t = L.filter(p => onPanel(p, right)).length;
    const l = L.filter(p => onPanel(p, wrong)).length;
    G.setObj(right, { r: 1 });
    G.setObj(wrong, { r: -1 });
    G.start(
      (function* () {
        yield 1.1;
        G.delObj(right);
        G.delObj(wrong);
      })(),
    );
    if (t > l) {
      G.castSfx('solve', e.x, e.y);
      stagger.crimson_confessor(e, 3.4);
      yield 0;
      return;
    }
    if (!l) {
      yield 0.8;
      return;
    }
    G.castSfx('wrong', e.x, e.y);
    for (const p of live()) pool(p.x, p.y, 30, 0.9, 2.4);
    yield 0.5;
    yield* kGallop(e);
    yield* kFlail(e);
  };
  boss('crimson_confessor', {
    name: 'The Confessor',
    title: 'Who Already Knows',
    hp: 1200,
    speed: 40,
    r: 20,
    color: C.g2,
    sh: 30,
    zoff: 20,
    sayY: 62,
    drawHidden: true,
    reset(e) {
      e.aux = 0;
      clearPanels();
    },
    *prowl(e, t) {
      yield* trot(e, t + 0.2, 88);
    },
    end: clearPanels,
    draw(c, e, o) {
      const A = e.anim;
      const st = A === 9;
      const run = A === 6;
      const mv = A === 2 || run;
      const sp = run ? 17 : 10;
      const up = A === 4 ? sin(min(1, e.at / 1.1) * PI) * 74 : 0;
      const y = e.y - up;
      const open = st || A === 8;
      const rock = st
        ? 0.07 + sin(e.at * 2.4) * 0.02
        : A === 7
          ? sin(e.at * 38) * 0.07
          : A === 3
            ? -e.face * min(0.2, e.at * 0.5)
            : run
              ? e.face * 0.12 + sin(e.t * sp) * 0.06
              : mv
                ? sin(e.t * sp) * 0.05
                : A === 5
                  ? sin(e.at * 3) * 0.03
                  : 0;
      const l = e.aux || 0;
      if (up > 2) G.pen(c).ell(e.x, e.y + 30, 24 - up * 0.1, 8, 'rgba(0,0,0,.4)');
      G.glow(c, e.x + 30, y - 22, 40, '#ff9a3a', 0.4);
      G.draw(
        c,
        'crimson_booth',
        (open ? 8 : A === 1 || A === 3 || run ? 4 : 0) + (mv || A === 3 ? floor(e.t * (run ? 13 : 7)) % 4 : 0),
        e.x,
        y - (mv ? abs(sin(e.t * sp)) * (run ? 6 : 3) : 0) + (A === 5 ? 3 : 0),
        { flash: o.flash, rot: rock, sx: 1 + up * 0.003, sy: A === 5 && e.at < 0.15 ? 0.86 : 1 },
      );
      if (A === 8) {
        G.glow(c, e.x - 10, y - 8, 30, '#ff5a3a', 0.5 + 0.2 * sin(e.t * 20));
      }
      const X = e.x + 26;
      const Y = y - 14 + (st ? 5 : 0);
      G.draw(c, 'crimson_sconce', 0, X, Y, { flash: o.flash });
      G.draw(c, 'crimson_fire', e.t * 9, X + 5 + l * 2, Y - 10, {
        rot: l * 0.8 + sin(e.t * 5) * 0.08,
        sx: A === 1 ? 1.35 : st ? 0.7 : 1,
      });
      if (l && G.frame % 4 === 0) {
        G.part({ x: X + 6 + l * 5, y: Y - 16, vx: l * 30, vy: -10, life: 0.7, col: C.amb });
      }
      if (st && G.frame % 14 === 0) {
        G.part({ x: e.x - 10, y: y - 26, vy: -10, life: 1.2, col: '#e8d8d0', size: 2 });
      }
      dizzy(c, e, 64);
    },
    *intro(e) {
      G.castFx('f4_cam', e.x, e.y, { t: 3.2 });
      yield 0.5;
      for (let i = 0; i < 3; i++) {
        G.castSfx('stomp', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 5 });
        yield 0.45;
      }
      G.setAnim(e, 1);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y - 20, { n: 30, cols: [C.amb, C.g2, C.r2], sp: 110, size: 2 });
      yield 1.1;
      G.setAnim(e, 0);
    },
    *shift(e, p) {
      clearPanels();
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 9 });
      yield 0.9;
      G.castFx('f4_ring', e.x, e.y, { b: 180, col: p === 1 ? C.r3 : C.g2, size: 4, life: 0.7 });
      const A = area(e);
      yield* lurch(e, A.cx, A.cy - 30, 8);
      yield* ask(e);
    },
    phases: [
      [kGallop, kFlail, kKneel, kInhale],
      [kGallop, kGate, kInhale, kKneel, kFlail],
      [
        function* (e) {
          yield* kKneel(e);
          yield* kGallop(e);
        },
        kGate,
        kInhale,
        kFlail,
        kGallop,
      ],
    ],
  });

  // used by the other files of this group
  Object.assign(shared, { watch });
}
