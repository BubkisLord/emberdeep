// Heroes — what every hero is built from: helpers, visuals, drawing, buffs, minions, def / VI (a variant).
// Extra hooks beyond the engine contract, available to relics (owner machine only):
//   onFire(p,info)      after every primary attack      rateMod(p,mul)->mul   attack-speed multiplier
// Helpers exported for relics.js: G.later(p,sec,fn), G.aimPoint(p,max,def), G.heroVolley(p,opts), G.nova(p,x,y,r,dmg,o)
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const FULL = 0.62;
  const PERF = 0.44;
  const kit = G.kits.heroes;
  const { COL, bk } = kit;

  const sg = v => (v < 0 ? -1 : 1);

  // ═════════ shared helpers ═════════
  const atk = {}; // playerId -> {t: G.time of last attack, n: count, heavy}
  const mark = (pid, h) => {
    const a = atk[pid] || (atk[pid] = { t: -9, n: 0 });
    if (G.time - a.t > 0.02) a.n++;
    a.t = G.time;
    a.h = h || 0;
  };
  const VIS = {}; // local visuals attached to strikes via spec field `vis` (no extra network messages)
  {
    const os = G.rpc.strike;
    const ob = G.rpc.shot;
    G.rpc.strike = s => {
      os(s);
      if (s.vis && VIS[s.vis]) {
        if (s.team === 'p' && /slash/.test(s.vis)) mark(s.pid, s.big);
        VIS[s.vis](s);
      }
    };
    G.rpc.shot = (t, b) => {
      G.songQuiet = t === 'p';
      ob(t, b);
      G.songQuiet = false;
      if (t === 'p') mark(b.pid);
    };
  }
  /** run fn after sec on the owner's machine (dropped on floor change) */
  G.later = (p, sec, fn) => {
    (p.data.q = p.data.q || []).push({ t: G.time + sec, fn });
  };
  G.on('floor', () => {
    for (const p of G.players) {
      p.data.q = [];
      p.data.chain = null;
      p.data.charge = 0;
      p.data.dome = null;
      if (p.stealth && p.local) p.stealth = false;
    }
  });
  const rate = p => {
    const r = p.stats.rate * G.hook(p, 'rateMod', 1);
    return r > 1.6 ? 1.6 + (r - 1.6) * 0.5 : r;
  }; // attack speed: diminishing returns past +60%
  /** extra projectiles thin the volley: each adds 55% of a shot's damage, not 100% */
  const thin = (n, x) => (x > 0 ? (n + 0.55 * x) / (n + x) : 1);
  /** what extra shots are worth to something that is not a shot */
  const more = p => 1 + 0.55 * Math.min(6, Math.round(p.stats.extraShots || 0));
  const reach = p => 1 + (p.stats.range - 1) * 0.5 + (p.stats.size - 1) * 0.5;
  const fired = (p, info = {}) => {
    G.hook(p, 'onFire', info);
  };
  /** best aimed-at enemy: {x,y,e}. Without one: a point `def` px along the aim that is not inside a wall */
  G.aimPoint = (p, max = 140, def = 80, arc = 0.5) => {
    if (p.aimPt) return p.aimPt; // the player confirmed a target
    let b = null;
    let bs = 1e9;
    for (const e of G.enemyList) {
      if (e.dead || e.flags & 32 || e.spawnT > 0) continue;
      const d = G.dist(p.x, p.y, e.x, e.y);
      if (d > max + e.r) continue;
      const q = abs(G.angDiff(p.aim, G.ang(p.x, p.y, e.x, e.y)));
      if (q > arc + e.r / Math.max(d, 10)) continue;
      const s = d * (1 + q * 2);
      if (s < bs && G.los(p.x, p.y, e.x, e.y)) {
        bs = s;
        b = e;
      }
    }
    if (b) return { x: b.x, y: b.y, e: b };
    let d = 8;
    for (; d < def; d += 6) {
      if (!G.shootable(G.tileAt(p.x + cos(p.aim) * (d + 6), p.y + sin(p.aim) * (d + 6)))) break;
    }
    return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d, e: null };
  };
  /** hook-free area damage + ring visual. o:{style colour, status, kb, ult} */
  G.nova = (p, x, y, r, dmg, o = {}) => {
    G.castFx(o.fx || 'blast', x, y, { r, color: o.color });
    if (o.sfx) G.castSfx(o.sfx, x, y);
    for (const e of G.enemiesIn(x, y, r)) {
      if (e !== o.skip) {
        G.damageEnemy(e, dmg, {
          p,
          noHook: true,
          kb: o.kb || 0,
          ang: G.ang(x, y, e.x, e.y),
          status: o.status,
          ult: o.ult,
        });
      }
    }
  };
  /** primary volley of n (+extraShots) bullets */
  const volley = (p, b, o = {}, cb = o.cb) => {
    const xs = Math.min(6, Math.round(p.stats.extraShots || 0));
    const n = (o.n || 1) + xs;
    const tm = thin(o.n || 1, xs);
    const sp = o.spread || 0.15;
    const a0 = p.aim + (o.off || 0);
    const ox = o.x == null ? p.x : o.x;
    const oy = o.y == null ? p.y - 5 : o.y;
    const m = o.m == null ? 9 : o.m;
    let first = null;
    for (let i = 0; i < n; i++) {
      const a = a0 + (n > 1 ? (i - (n - 1) / 2) * sp : 0);
      const q = G.fire(
        {
          ...b,
          p,
          x: ox + cos(a0) * m,
          y: oy + sin(a0) * m,
          a,
          dmg: b.dmg * (o.mul || 1) * tm,
          home: (b.home || 0) + (p.stats.home || 0),
          sfx: i ? undefined : b.sfx,
        },
        cb,
      );
      if (q && o.mul && o.mul !== 1) q.echo = true;
      first = first || q;
    }
    return first;
  };
  /** repeat the hero's basic attack without costing anything. o:{mul,x,y} (used by echo-style relics) */
  G.heroVolley = (p, o = {}) => {
    const d = G.classes[p.cls];
    const K = d && G.kit(p, 'fire');
    if (!d || p.downed || p.dead) return;
    if (K.volley) {
      K.volley(p, { mul: 1, ...o });
    } else if (d.volley) d.volley(p, { mul: 1, ...o });
  };
  const R_ = (p, id) => G.rank(p, id);
  const has = (p, r) => p.relics.includes(r);
  const mine = (p, t) => G.minions.filter(m => m.type === t && m.pid === p.id);
  /** the last safe spot on the way to (x,y): somewhere you can actually stand */
  const landing = (p, x, y) => {
    const d = G.dist(p.x, p.y, x, y);
    const a = G.ang(p.x, p.y, x, y);
    for (let q = d; q > 0; q -= 4) {
      const X = p.x + cos(a) * q;
      const Y = p.y + sin(a) * q;
      if (!G.blocked(X, Y, 4, false)) return { x: X, y: Y };
    }
    return { x: p.x, y: p.y };
  };
  /** hop through the air to a point, untouchable, then run fn */
  const leap = (p, x, y, t, fn) => {
    const q = landing(p, x, y);
    p.iframes = Math.max(p.iframes, t + 0.2);
    p.slide = { x: q.x, y: q.y, t };
    G.later(p, t, fn);
    return q;
  };
  /** where a movement ability goes: the confirmed point, else the mouse (quick cast), else ahead (d>0) or away (d<0) */
  const dest = (p, R, d) => {
    if (p.aimPt) return p.aimPt;
    const I = p.input;
    if (I.tx != null && !G.bot) {
      const q = Math.min(R, G.dist(p.x, p.y, I.tx, I.ty));
      const a = G.ang(p.x, p.y, I.tx, I.ty);
      return { x: p.x + cos(a) * q, y: p.y + sin(a) * q };
    }
    return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d };
  };
  const self = r => p => ({ shape: 'circle', r: r * reach(p), range: 0 });
  const spot = (r, range, o) => p => ({ shape: 'circle', r: r * reach(p), range, ...o });
  const ps = (p, s) => G.strike({ team: 'p', pid: p.id, style: 'none', ...s });
  /** seconds between this hero's primary attacks before attack speed: relics that count attacks use it to stay fair */
  G.pace = p => G.kit(p, 'fire').pace || { tinker: 0.1, falconer: 0.65, chorister: 0.4 }[p.cls] || 0.36;
  const ultLock = (p, sec) => {
    p.data.ultLock = sec;
  };
  const common = (p, dt) => {
    const D = p.data;
    if (D.q && D.q.length) {
      const now = D.q.filter(q => q.t <= G.time);
      if (now.length) {
        D.q = D.q.filter(q => q.t > G.time);
        for (const q of now) {
          try {
            q.fn();
          } catch (e) {
            G.err('later.' + p.cls, e);
          }
        }
      }
    }
    if (D.ultLock > 0) {
      D.ultLock -= dt;
      p.ult = 0;
    }
    // co-op synergy: any hero's shots catch fire when they cross a hero's fire zone
    if (G.frame % 3 === 0) {
      let Z = null;
      for (const s of G.strikes) {
        if (s.team === 'p' && s.style === 'fire' && s.active > 0.5 && s.shape === 'circle' && s.t > s.delay) {
          (Z = Z || []).push(s);
        }
      }
      if (Z) {
        for (const b of G.bullets) {
          if (b.p === p && b.mine && !b.lit && !(b.status && b.status.burn)) {
            for (const s of Z) {
              if (G.dist(b.x, b.y, s.x, s.y) < s.r) {
                b.lit = true;
                b.status = { ...(b.status || {}), burn: 3 };
                b.dmg *= 1.2;
                break;
              }
            }
          }
        }
      }
    }
  };
  const FX = G.fxTypes;
  const fnPart = (life, fn, o = {}) => G.part({ x: 0, y: 0, life, shape: 'fn', fn, ...o });
  const plot = G.dot;
  /** a ring of whole pixels: th thick, squashed by sq, optionally dashed */
  const hoop = (c, x, y, r, col, th = 1, sq = 1, dash, off = 0) => {
    if (r < 1) return;
    c.strokeStyle = col;
    c.lineWidth = th;
    if (dash) {
      c.setLineDash(dash);
      c.lineDashOffset = off;
    }
    c.beginPath();
    c.ellipse(x, y, r, r * sq, 0, 0, TAU);
    c.stroke();
    if (dash) c.setLineDash([]);
    c.lineWidth = 1;
  };
  /** something long drawn straight in a strip, then laid down at an angle: every pixel in it stays a pixel */
  let strip = null;
  const along = (c, x, y, a, len, h, fn) => {
    len = Math.ceil(len);
    h = Math.ceil(h);
    if (len < 1 || h < 1) return;
    if (!strip) strip = G.canvas(8, 8);
    if (strip.width < len || strip.height < h) {
      strip.width = Math.max(strip.width, len);
      strip.height = Math.max(strip.height, h);
    }
    const z = strip.getContext('2d');
    z.clearRect(0, 0, len, h);
    fn(z, G.pen(z), h / 2);
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(Math.round(x), Math.round(y));
    c.rotate(a);
    c.drawImage(strip, 0, 0, len, h, 0, -h / 2, len, h);
    c.restore();
  };
  // ═════════ visuals ═════════
  VIS.slash = s => {
    const { x, y, len, ang, arc, big } = s;
    const dir = s.dir || 1;
    const cols = big ? ['#fff', '#ffe9a0', '#f0a83c'] : ['#fff', '#d6e8f8', '#7f9cc0'];
    fnPart(big ? 0.26 : 0.19, (c, q) => {
      const k = q.t / q.life;
      const head = Math.min(1, k * 2.4);
      const tail = Math.max(0, k * 1.7 - 0.7);
      const N = Math.ceil(arc * len * 1.3);
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        if (u > head || u < tail) continue;
        const a = ang + (u - 0.5) * arc * dir;
        const th = (big ? 13 : 9) * sin(u * Math.PI * 0.92 + 0.1) * (1 - k * 0.5);
        for (let r = 0; r < th; r++) {
          plot(
            c,
            x + cos(a) * (len - r),
            y + sin(a) * (len - r),
            1,
            r < 2 ? cols[0] : r < th * 0.55 ? cols[1] : cols[2],
          );
        }
      }
    });
  };
  /** Pim's knives, drawn as three smear frames: a fat blur behind the blade, the full stroke, then what is left of it. s.big: 1 and 2 cut across, 3 stabs */
  VIS.smearslash = s => {
    const { x, y, len, ang, arc } = s;
    const cols = s.color ? ['#fff', '#ffc4e2', '#ee4ca4', '#8a2468'] : ['#fff', '#d9d3ea', '#8f86b8', '#4a4170'];
    const shade4 = d => cols[d < 0.14 ? 0 : d < 0.5 ? 1 : d < 0.8 ? 2 : 3];
    const FRAME = 0.05;
    if (s.big === 3) {
      fnPart(FRAME * 3, (c, q) => {
        const f = Math.min(2, Math.floor(q.t / FRAME));
        const from = [6, 10, len * 0.45][f];
        const to = [len * 0.75, len + 4, len + 6][f];
        const wide = [9, 7, 3][f];
        along(c, x, y, ang, to, 14, (z, p, mid) => {
          for (let d = Math.ceil(from); d < to; d++) {
            const u = (d - from) / (to - from);
            const h = Math.round(wide * Math.min(1, u * 2.2) * Math.min(1, (1 - u) * 3));
            if (f === 2) {
              if (d % 9 < 6) p(d, mid - 3, 1, 1, cols[2]);
              if ((d + 4) % 11 < 7) p(d, mid + 2, 1, 1, cols[3]);
            }
            if (h < 1) continue;
            p(d, mid - Math.ceil(h / 2), 1, h, cols[2]);
            p(d, mid - Math.ceil(h / 2), 1, Math.ceil(h * 0.6), cols[1]);
            p(d, mid - 1, 1, 1, cols[0]);
          }
        });
      });
      return;
    }
    const dir = s.big === 2 ? -1 : 1;
    fnPart(FRAME * 3, (c, q) => {
      const f = Math.min(2, Math.floor(q.t / FRAME));
      const from = [0, 0.18, 0.5][f];
      const to = [0.7, 1, 1][f];
      const N = Math.ceil(arc * len * 1.3);
      for (let i = Math.ceil(from * N); i <= to * N; i++) {
        const u = (i / N - from) / (to - from);
        const thick = [15 * u ** 1.3, 15 * sin(Math.PI * Math.min(1, u * 0.86 + 0.1)), 6 * sin(Math.PI * u)][f];
        const a = ang + (i / N - 0.5) * arc * dir;
        for (let r = 0; r < thick; r++) {
          // the tail comes apart into streaks
          if (u < 0.3 + 0.25 * f && (r * 7) % 5 < 2 + f) continue;
          plot(c, x + cos(a) * (len - r), y + sin(a) * (len - r) * 0.94, 1, shade4(r / 15));
        }
      }
    });
  };
  /** the maul coming down out of the air: a smear, then cracks running out from where it lands */
  VIS.mauldownslash = s => {
    const full = s.r > 40;
    const R = G.rng(Math.round(s.x * 7 + s.y * 3));
    const cracks = [];
    const n = full ? 9 : 5;
    for (let i = 0; i < n; i++) {
      let a = (i / n) * TAU + R.range(-0.25, 0.25);
      const pts = [[s.x, s.y]];
      for (let d = 0; d < s.r * R.range(0.7, 1); d += 7) {
        a += R.range(-0.5, 0.5);
        const [X, Y] = pts[pts.length - 1];
        pts.push([X + cos(a) * 7, Y + sin(a) * 5.6]);
      }
      cracks.push(pts);
    }
    let landed = false;
    // the head falling, in the air: a smear from over the shoulder to the ground
    fnPart(s.delay, (c, q) => {
      const p = G.pen(c);
      const u = q.t / s.delay;
      const side = cos(s.ang || 0) < 0 ? -1 : 1;
      for (let i = 0; i < 60; i++) {
        const v = i / 59;
        if (v > u + 0.25) break;
        const a = -Math.PI * 0.62 + v * Math.PI * 0.62;
        const h = Math.round(4 + 8 * v);
        const X = s.x - side * 24 + side * cos(a) * 24;
        const Y = s.y - 2 + sin(a) * 34;
        p(X - h / 2, Y - h / 2, h, h, v > u ? '#fff' : v > u - 0.4 ? '#ffe9a0' : '#a87838');
      }
    });
    // what it does to the floor
    const onFloor = (c, q) => {
      if (q.t < s.delay) return;
      const p = G.pen(c);
      if (!landed) {
        landed = true;
        for (let i = 0; i < (full ? 22 : 9); i++) {
          const a = Math.random() * TAU;
          const v = 30 + Math.random() * s.r * 1.6;
          G.part({
            x: s.x + cos(a) * 6,
            y: s.y + sin(a) * 4,
            vx: cos(a) * v,
            vy: sin(a) * v * 0.7 - 50,
            grav: 260,
            life: 0.55,
            size: 2 + (i % 2),
            col: ['#6b6474', '#8f8798', '#454050'][i % 3],
          });
        }
      }
      const t = q.t - s.delay;
      const k = t / (q.life - s.delay);
      // two frames of a ragged burst, then a wall of dust running outwards
      if (t < 0.09) {
        const big = t < 0.045 ? 0.42 : 0.62;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + 0.2;
          const far = s.r * big * (i % 2 ? 1 : 0.62);
          for (let d = 4; d < far; d += 2) {
            const h = Math.max(1, Math.round(7 * (1 - d / far)));
            p(s.x + cos(a) * d - h / 2, s.y + sin(a) * d * 0.8 - h / 2, h, h, d < far * 0.45 ? '#fff' : '#ffe9a0');
          }
        }
      }
      if (t < 0.3) {
        const out = s.r * Math.min(1, 0.35 + t * 3.2);
        const m = Math.ceil(out * 0.9);
        for (let i = 0; i < m; i++) {
          const a = (i / m) * TAU;
          const h = Math.max(1, Math.round((3 + ((i * 7) % 5)) * (1 - t / 0.3)));
          p(s.x + cos(a) * out - 1, s.y + sin(a) * out * 0.8 - h, 3, h, i % 3 ? '#8f8798' : '#c9c2d0');
        }
      }
      c.globalAlpha = Math.min(1, (1 - k) * 2);
      const grown = Math.min(1, t / 0.1);
      for (const pts of cracks) {
        for (let i = 1; i < pts.length * grown; i++) {
          p.line(pts[i - 1][0], pts[i - 1][1] + 1, pts[i][0], pts[i][1] + 1, '#17121f', i < 3 ? 3 : 2);
          p.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], k < 0.35 ? '#ffe9a0' : '#a86a30', 1);
        }
      }
      c.globalAlpha = 1;
    };
    fnPart(s.delay + (full ? 0.75 : 0.4), onFloor, { ground: true });
  };
  VIS.cut = s => {
    const { x, y, len, ang } = s;
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      along(c, x, y, ang, len, 14, (z, p, m) => {
        for (let d = 0; d < len; d++) {
          const w = sin((d / len) * Math.PI) * 5 * (1 - k);
          const g = Math.max(1, Math.round(w));
          p(d, m - g / 2, 1, g, k < 0.35 ? '#fff' : '#ee4ca4');
          if (w > 2) p(d, m - g / 2 - 2, 1, 1, '#9e2874');
        }
      });
    });
    for (let i = 0; i < 6; i++) {
      G.part({
        x: x + (cos(ang) * len * i) / 6,
        y: y + (sin(ang) * len * i) / 6,
        vy: -10,
        life: 0.5,
        col: '#463d78',
        size: 3,
      });
    }
  };
  VIS.flameSlash = s => {
    const { x, y, len, ang, arc } = s;
    for (let i = 0; i < 46; i++) {
      const a = ang + (Math.random() - 0.5) * arc;
      const v = len * (1.6 + Math.random() * 1.6);
      G.part({
        x: x + cos(a) * 8,
        y: y + sin(a) * 8,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 2.2,
        life: 0.3 + Math.random() * 0.3,
        size: 2 + ((Math.random() * 2) | 0),
        col: ['#ffe08a', '#ff9a3c', '#c8602c', '#8c3a44'][i & 3],
      });
    }
  };
  /** loose puffs of steam blown out of the gun. s.big: how hot it was, 0..1: more of them, thrown harder and further */
  VIS.steamcone = s => {
    const hot = s.big || 0;
    const count = Math.round(s.len * (0.9 + 0.8 * hot));
    for (let i = 0; i < count; i++) {
      const a = s.ang + (Math.random() - 0.5) * s.arc;
      const v = s.len * (0.7 + Math.random() * (2.4 + 2.2 * hot));
      G.part({
        x: s.x + cos(a) * 14,
        y: s.y + sin(a) * 12,
        vx: cos(a) * v,
        vy: sin(a) * v - 8,
        drag: 2.8,
        life: 0.35 + Math.random() * (0.25 + 0.2 * hot),
        size: 2 + (i % 4),
        col: ['#ffffff', '#e8eef4', '#b8c4d0', '#8a93a4'][i % 4],
      });
    }
  };
  /** a ball of fire rolling outwards: billows that start white hot, redden and go to smoke, leaving the middle first */
  VIS.fireburst = s => {
    const R = G.rng(Math.round(s.x * 5 + s.y * 3));
    const puffs = [];
    const count = Math.round(s.r * 0.75);
    for (let i = 0; i < count; i++) {
      const far = Math.sqrt((i + 0.5) / count);
      puffs.push({ a: i * 2.4 + R.range(-0.3, 0.3), far, size: R.range(0.15, 0.24) * s.r, late: R.range(0, 0.05) });
    }
    const heat = ['#fff6d0', '#ffe08a', '#ff9a3c', '#d8602a', '#8c3a2c', '#3f2a30'];
    fnPart(0.5, (c, q) => {
      const p = G.pen(c);
      const out = 1 - (1 - Math.min(1, q.t / 0.13)) ** 2;
      for (const layer of [0, 1]) {
        for (const f of puffs) {
          const age = q.t - f.late + (1 - f.far) * 0.07;
          const k = age / 0.45;
          if (k < 0 || k >= 1) continue;
          const size = f.size * (k < 0.25 ? 0.7 + k * 1.2 : 1.25 * (1 - k)) * (layer ? 0.6 : 1);
          if (size < 1) continue;
          const tone = Math.min(5, Math.floor(k * 6) + (layer ? 0 : 1));
          const d = f.far * (s.r - f.size * 0.6) * out;
          p.disc(
            Math.round(s.x + cos(f.a) * d),
            Math.round(s.y + sin(f.a) * d * 0.9 - k * 7),
            Math.round(size),
            heat[tone],
          );
        }
      }
    });
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * TAU;
      const v = s.r * (2 + Math.random() * 2.5);
      G.part({
        x: s.x,
        y: s.y,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 3,
        life: 0.6,
        size: 1 + (i % 2),
        col: heat[1 + (i % 3)],
      });
    }
  };
  VIS.meteor = s => {
    fnPart(s.delay, (c, q) => {
      const k = 1 - q.t / q.life;
      const h = k * 170;
      G.draw(c, 'h_meteor', q.t * 12, s.x + h * 0.55, s.y - h, null);
      if (Math.random() < 0.6) {
        G.part({
          x: s.x + h * 0.55 + 4,
          y: s.y - h - 4,
          vy: -20,
          life: 0.4,
          col: Math.random() < 0.5 ? '#ff9a3c' : '#8c3a44',
          size: 2,
        });
      }
    });
  };
  G.paint(
    'h_flame',
    9,
    14,
    4,
    (px, f) => {
      const h = [11, 13, 10, 12][f];
      const l = [0, 1, 0, -1][f];
      for (let i = 0; i < h; i++) {
        const u = i / h;
        const w = Math.round(8 * Math.pow(1 - u, 0.7) * (i < 2 ? 0.75 : 1));
        const x = 4.5 - w / 2 + l * u * 3;
        px(x, 13 - i, Math.max(1, w), 1, '#b4482c');
        if (w > 3 && u < 0.7) px(x + 1.5, 13 - i, w - 3, 1, '#ff9a3c');
        if (w > 5 && u < 0.4) px(x + 2.5, 13 - i, w - 5, 1, '#ffe08a');
      }
      px(f & 1 ? 1 : 7, 2 + f, 1, 2, '#ff9a3c');
    },
    { outline: false, oy: 13 },
  );
  VIS.inferno = s => {
    fnPart(s.active, (c, q) => {
      const k = q.t;
      const R = s.r * Math.min(1, k * 4);
      const out = Math.min(1, (q.life - q.t) * 3);
      const L = [];
      for (let j = 0; j < 2; j++) {
        const n = j ? 7 : 15;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + k * (j ? -2.2 : 1.6);
          const r = R * (j ? 0.55 : 0.95) + sin(k * 9 + i * 2) * 3;
          L.push([s.x + cos(a) * r, s.y + sin(a) * r * 0.94, i + j]);
        }
      }
      L.sort((a, b) => a[1] - b[1]);
      for (const [x, y, i] of L) {
        G.draw(c, 'h_flame', k * 12 + i * 1.7, x, y, { sx: 1, sy: (0.75 + (i % 3) * 0.2) * out || 0.01 });
      }
    });
  };
  VIS.dome = s => {
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 6);
      const R = s.r * k;
      c.globalAlpha = 0.1;
      G.pen(c).disc(s.x, s.y, R, '#ffe9a0');
      c.globalAlpha = 1;
      const end = q.life - q.t < 1 && (q.t * 10) & 1;
      if (end) return;
      hoop(c, s.x, s.y, R, '#8fb4d8');
      hoop(c, s.x, s.y, R, '#ffe9a0', 2, 1, [22, 14], -q.t * 60);
      c.globalAlpha = 0.5;
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(s.x, s.y, Math.max(1, R - 7), -2.4, -1.2);
      c.stroke();
      c.lineWidth = 1;
      c.globalAlpha = 1;
    });
  };
  VIS.caltrops = s => {
    const R = G.rng(Math.round(s.x * 7 + s.y));
    const P = [];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const r = s.r * 0.92 * Math.sqrt((i + 0.5) / 13);
      P.push([cos(a) * r + R.range(-2, 2), sin(a) * r + R.range(-2, 2)]);
    }
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5);
      if (q.life - q.t < 0.8 && (q.t * 12) & 1) return;
      for (const [a, b] of P) {
        G.draw(c, 'h_caltrop', 0, s.x + a * k, s.y + b * k - sin(k * Math.PI) * 12, null);
      }
    });
  };
  G.paint(
    'h_smoke',
    104,
    92,
    2,
    (px, f) => {
      const D = [];
      for (let i = 0; i < 26; i++) {
        const q = Math.sqrt((i + 0.5) / 26) * 36;
        const a = i * 2.4 + f * 0.5;
        D.push([52 + cos(a) * q, 48 + sin(a) * q * 0.82, 9 + ((i * 5 + f * 2) % 6)]);
      }
      for (const [x, y, r] of D) px.disc(x, y, r, '#241d46');
      for (const [x, y, r] of D) px.disc(x - 1, y - 2, r - 3, '#3a3168');
      D.forEach(([x, y, r], i) => {
        if (i % 2) px.disc(x - 2, y - 4, r - 7, '#584c92');
      });
      for (let i = 0; i < 5; i++) px(30 + i * 11, 30 + ((i * 17 + f * 5) % 34), 2, 1, '#8f86d0');
    },
    { outline: false },
  );
  VIS.smoke = s => {
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5, (q.life - q.t) * 2.5);
      G.draw(c, 'h_smoke', q.t * 2.5, s.x, s.y + sin(q.t * 2) * 1.5, {
        alpha: 0.62 * k,
        sx: ((0.5 + 0.5 * k) * s.r) / 44,
      });
      if (G.frame % 6 === 0) {
        const a = Math.random() * TAU;
        G.part({
          x: s.x + cos(a) * s.r,
          y: s.y + sin(a) * s.r * 0.85,
          vx: cos(a) * 8,
          vy: -8,
          life: 0.7,
          size: 3,
          col: '#3a3168',
        });
      }
    });
  };
  VIS.rain = s => {
    fnPart(s.active, (c, q) => {
      for (let i = 0; i < 26; i++) {
        const T = 0.34;
        const u = (q.t / T + i * 0.618) % 1;
        const seed = Math.floor(q.t / T + i * 0.618) * 37 + i * 91;
        const a = (seed % 628) / 100;
        const r = s.r * Math.sqrt(((seed * 13) % 100) / 100);
        const X = s.x + cos(a) * r;
        const Y = s.y + sin(a) * r;
        if (u < 0.75) {
          const h = (1 - u / 0.75) * 120;
          const ax = Math.round(X + h * 0.2);
          const ay = Math.round(Y - h);
          c.fillStyle = '#c9b083';
          c.fillRect(ax, ay - 11, 1, 10);
          c.fillStyle = '#ea5140';
          c.fillRect(ax - 1, ay - 12, 3, 3);
          c.fillStyle = '#e8f0f4';
          c.fillRect(ax - 1, ay - 2, 3, 2);
          c.fillRect(ax, ay, 1, 1);
        } else {
          c.fillStyle = '#c9b083';
          c.fillRect(Math.round(X), Math.round(Y - 5), 1, 5);
          c.fillStyle = '#ea5140';
          c.fillRect(Math.round(X) - 1, Math.round(Y - 6), 3, 1);
        }
      }
    });
  };
  VIS.field = s => {
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5);
      const beat = (q.t / 0.4) % 1;
      for (let j = 0; j < 5; j++) {
        const y = s.y - 16 + j * 8;
        const w = Math.sqrt(Math.max(0, s.r * s.r - (y - s.y) * (y - s.y))) * k;
        c.globalAlpha = 0.4;
        c.fillStyle = '#62dfe4';
        for (let x = -w; x < w; x += 3) {
          c.fillRect(Math.round(s.x + x), Math.round(y + sin(x * 0.09 + q.t * 4) * 2), 2, 1);
        }
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 7; i++) {
        const u = (i / 7 + q.t * 0.14) % 1;
        const x = (u - 0.5) * 1.7 * s.r;
        G.draw(
          c,
          'h_b_note',
          i,
          s.x + x,
          s.y - 14 + ((i * 3) % 5) * 7 + sin(x * 0.09 + q.t * 4) * 2 - (beat < 0.25 ? 2 : 0),
          { alpha: Math.min(1, sin(u * Math.PI) * 2) },
        );
      }
    });
  };
  FX.h_bolt = (x, y, o) => {
    const P = [[x, y]];
    const n = Math.max(2, Math.ceil(G.dist(x, y, o.x, o.y) / 9));
    for (let i = 1; i < n; i++) {
      P.push([G.lerp(x, o.x, i / n) + (Math.random() - 0.5) * 9, G.lerp(y, o.y, i / n) + (Math.random() - 0.5) * 9]);
    }
    P.push([o.x, o.y]);
    fnPart(0.16, (c, q) => {
      const pen = G.pen(c);
      for (let i = 1; i < P.length; i++) {
        pen.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], o.color || '#5ab8e8', 3);
      }
      for (let i = 1; i < P.length; i++) pen.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], '#fff', 1);
    });
  };
  FX.h_erupt = (x, y, o) => {
    const r = o.r || 26;
    G.part({ x, y, shape: 'ring', r0: 4, r1: r, life: 0.25, col: '#ff9a3c', size: 3 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      G.part({
        x,
        y,
        vx: cos(a) * r * 4,
        vy: sin(a) * r * 4 - 20,
        drag: 4,
        life: 0.4,
        size: 3,
        col: ['#ffe08a', '#ff9a3c', '#c8602c'][i % 3],
      });
    }
  };
  FX.h_steam = (x, y, o) => {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU;
      G.part({
        x: x + cos(a) * 5,
        y: y + sin(a) * 4,
        vx: cos(a) * 70,
        vy: sin(a) * 50 - 14,
        drag: 3,
        life: 0.6,
        size: 3,
        col: ['#e8eef4', '#b8c4d0', '#8a93a4'][i % 3],
      });
    }
  };
  FX.h_notes = (x, y, o) => {
    for (let i = 0; i < (o.n || 8); i++) {
      const a = (i / (o.n || 8)) * TAU;
      G.part({ x, y, vx: cos(a) * 80, vy: sin(a) * 80, drag: 2, life: 0.8, shape: 'spr', spr: 'h_b_note', f: i });
    }
    G.part({ x, y, shape: 'ring', r0: 6, r1: o.r || 50, life: 0.45, col: o.color || '#62dfe4', size: 2 });
  };
  /** a note on its way to a friend, and the light it leaves on them */
  FX.h_grace = (x, y, o) => {
    const T = 0.22;
    const far = G.dist(x, y, o.x, o.y) > 6;
    fnPart(T + 0.5, (c, q) => {
      if (far && q.t < T) {
        const u = q.t / T;
        for (let i = 3; i >= 0; i--) {
          const v = Math.max(0, u - i * 0.09);
          const X = x + (o.x - x) * v;
          const Y = y + (o.y - y) * v - sin(v * Math.PI) * 16;
          if (i) plot(c, X - 1, Y - 1, 4 - i, '#ffe9a0');
          else G.draw(c, 'h_b_chord', 0, X, Y, null);
        }
        return;
      }
      const k = far ? (q.t - T) / 0.5 : q.t / (T + 0.5);
      c.globalAlpha = Math.min(1, (1 - k) * 2);
      for (let i = 0; i < 3; i++) hoop(c, o.x, o.y + 8 - k * 22 - i * 5, 11 - i * 2, i ? '#e8b850' : '#fff6d0', 1, 0.4);
      c.globalAlpha = 1;
    });
  };
  FX.h_discord = (x, y, o) => {
    fnPart(0.4, (c, q) => {
      const k = q.t / q.life;
      for (let j = 0; j < 3; j++) {
        const R = o.r * Math.min(1, k * 1.5) * (1 - j * 0.22);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU;
          const z = R + (i % 4 < 2 ? 4 : -4);
          plot(c, x + cos(a) * z, y + sin(a) * z, 2, ['#fff', '#ff9fc4', '#cb5f96'][j]);
        }
      }
    });
  };
  FX.h_thud = (x, y) => {
    G.part({ x, y, shape: 'ring', r0: 4, r1: 24, life: 0.22, col: '#c6d4e0', size: 2 });
    G.burst(x, y + 2, 8, ['#aab', '#887'], 60, 0.4);
  };
  FX.h_puff = (x, y, o) => G.burst(x, y - 6, 12, o.cols || ['#463d78', '#7166b8', '#ee4ca4'], 60, 0.45, { size: 3 });
  FX.h_perfect = (x, y) => {
    G.part({ x, y, shape: 'ring', r0: 12, r1: 4, life: 0.16, col: '#e6ffd0', size: 1 });
  };
  // ═════════ drawing heroes ═════════
  const wpn = (c, n, f, x, y, a, o) =>
    G.draw(c, 'h_w_' + n, f, x, y, { rot: a || 0.0001, sy: cos(a) < 0 ? -1 : 1, sx: 1, ...o });
  const heroDraw =
    (id, weapon) =>
    (c, p, x, y, o = {}) => {
      const b = p.buffs || {};
      const face = p.face || 1;
      const age = G.time - ((atk[p.id] || 0).t || -9);
      const at = p.at || 0;
      const aim = p.aim || 0;
      const op = { flip: face < 0, flash: o.flash };
      if (o.alpha != null) op.alpha = o.alpha;
      if (o.rot) {
        G.draw(c, 'h_' + id + '_idle', 0, x, y - 4, { ...op, rot: o.rot });
        return;
      }
      if (o.dash) {
        const da = p.dashAng;
        op.flip = p.local && da != null ? cos(da) < 0 : face < 0;
      }
      const back = sin(aim) < -0.35;
      const wound = o.alpha == null && !o.ghost ? G.chargeOf(p) : 0;
      const w = s => {
        if (weapon) {
          const oa = c.globalAlpha;
          if (o.alpha != null) c.globalAlpha *= o.alpha;
          weapon(c, p, x, y - 6, aim, s, age, o, at);
          c.globalAlpha = oa;
        }
      };
      w(back ? 'behind' : 'under');
      if (b.mech) {
        G.draw(c, 'h_mech', p.moving ? at * 8 : 1, x, y + 2, op);
        if (G.frame % 9 === 0 && !o.alpha) {
          G.part({ x: x - face * 13, y: y - 24, vy: -22, life: 0.5, size: 2, col: '#889' });
        }
      } else if (o.dash) {
        if (id === 'falconer') {
          G.draw(c, 'h_falconer_roll', G.time * 22, x, y, op);
        } else if (id === 'shade') {
          for (let i = 3; i > 0; i--) {
            G.draw(c, 'h_shade_dash', 0, x - (op.flip ? -1 : 1) * i * 5, y, { ...op, alpha: (0.25 / i) * 2 });
          }
          G.draw(c, 'h_shade_dash', G.time * 20, x, y, op);
        } else {
          G.draw(c, 'h_' + id + '_dash', G.time * 14, x, y - (id === 'chorister' ? 2 + sin(G.time * 20) : 0), op);
        }
      } else {
        G.draw(c, 'h_' + id + (p.moving ? '_run' : '_idle'), p.moving ? at * 12 : at * 2, x, y, op);
      }
      if (!back) w('front');
      if (wound > 0 && !C[id].alt.timed) {
        const X = Math.round(x) - 9;
        const Y = Math.round(y) + 4;
        const lit = wound < 1 ? '#f0a83c' : G.frame & 4 ? '#fff' : '#ffe9a0';
        G.pen(c)(X, Y, 18, 4, '#0b0910');
        G.pen(c)(X + 1, Y + 1, Math.round(16 * wound), 2, lit);
      }
    };
  const W = {
    warden(c, p, x, y, a, s, age, o) {
      const b = p.buffs || {};
      const up = b.bulwark;
      const A = atk[p.id] || { n: 0 };
      const dir = A.n & 1 ? 1 : -1;
      const dur = A.h ? 0.24 : 0.17;
      const k = Math.min(1, age / dur);
      const ease = 1 - (1 - k) * (1 - k);
      const f = o.flash;
      const door = () => {
        if (G.minions.some(m => m.pid === p.id && (m.type === 'h_doorfly' || m.type === 'h_doorstop'))) {
          return;
        }
        const sy = Math.abs(sin(a));
        if (up) {
          G.draw(c, 'h_w_door', 0, x + cos(a) * 12, y + 1 + sin(a) * 9, { sx: 0.6 + 0.5 * sy, sy: 1.1, flash: f });
        } else {
          G.draw(c, 'h_w_door', 0, x - (p.face || 1) * 7, y + 2, { sx: 0.62, sy: 0.8, flash: f });
        }
      };
      if (s === 'under' && !up) {
        door();
        return;
      }
      if (s === 'behind' && up) door();
      if (!(s === 'under')) {
        const sw = age < dur + 0.12 ? (A.h ? 1.7 : 1.15) * dir * (ease * 2 - 1) : (p.face || 1) * -0.55;
        let ra = a + sw;
        const wound = o.alpha == null ? G.chargeOf(p) : 0;
        const side = cos(a) < 0 ? -1 : 1;
        const over = -Math.PI / 2 - side * 0.75; // hauled back over the shoulder
        if (wound > 0) {
          const shake = wound >= 1 ? sin(G.time * 60) * 0.06 : 0;
          ra = -Math.PI / 2 + side * 0.5 + (over + Math.PI / 2 - side * 0.5) * Math.min(1, wound * 2.5) + shake;
        } else if (A.h === 2 && age < 0.4) {
          const fall = Math.min(1, age / 0.09);
          ra = over + G.angDiff(over, a) * fall * fall;
        }
        wpn(
          c,
          ((p.meta && p.meta.load) || {}).fire === 'bell' ? 'bell' : 'maul',
          0,
          x + cos(ra) * 5,
          y + 1 + sin(ra) * 4,
          ra,
          { flash: f },
        );
      }
      if (s === 'behind' && !up) door();
      if (s === 'front' && up) door();
    },
    cinderwitch(c, p, x, y, a, s, age, o) {
      if (s === 'under') return;
      const k = Math.max(0, 1 - age / 0.16);
      const up = p.casting > 0 ? -1.2 * sg(cos(a)) : 0;
      const ra = a + up - k * 0.5 * sg(cos(a));
      wpn(c, 'match', G.time * 9, x + cos(a) * (6 + k * 3), y + 1 + sin(a) * 4, ra, { flash: o.flash });
      if (G.frame % 10 === 0 && !o.alpha) {
        G.part({ x: x + cos(ra) * 20, y: y + sin(ra) * 18, vy: -18, life: 0.4, col: '#ff9a3c' });
      }
    },
    falconer(c, p, x, y, a, s, age, o) {
      if (s === 'under' || o.dash) return;
      if (((p.meta && p.meta.load) || {}).fire === 'crossbow') {
        const k = Math.max(0, 1 - age / 0.1) * 2;
        wpn(c, 'xbow', 0, x + cos(a) * (6 - k), y + 1 + sin(a) * (5 - k), a, { flash: o.flash });
        return;
      }
      const D = p.data || {};
      const wound = o.alpha == null ? G.chargeOf(p) : 0;
      const dr = wound > 0 ? Math.max(0.2, wound) : p.local ? (D.draw || 0) / FULL : age < 0.75 ? age / 0.7 : 0;
      const X = x + cos(a) * 6;
      const Y = y + 1 + sin(a) * 5;
      wpn(c, 'bow', dr > 0.55 ? 2 : dr > 0.12 ? 1 : 0, X, Y, a, { flash: o.flash });
      if (p.local && D.draw >= (G.rank(p, 'f_steady') ? 0.34 : PERF)) {
        const q = 12;
        c.fillStyle = '#fff';
        const tx = Math.round(X + cos(a) * q);
        const ty = Math.round(Y + sin(a) * q);
        c.fillRect(tx - 3, ty, 7, 1);
        c.fillRect(tx, ty - 3, 1, 7);
      }
    },
    shade(c, p, x, y, a, s, age, o) {
      if (o.dash) return;
      const k = Math.max(0, 1 - age / 0.16);
      const A = atk[p.id] || { n: 0 };
      const l = A.n & 1;
      if (A.h && age < 0.2) {
        // a knife across, the other across, then both forward
        const u = Math.min(1, age / 0.1);
        const knife = (r, d) => wpn(c, 'dagger', 0, x + cos(r) * d, y + 2 + sin(r) * d * 0.85, r, { flash: o.flash });
        if (A.h === 3) {
          if (s !== 'under') {
            knife(a - 0.12, 7 + 9 * sin(u * Math.PI * 0.75));
            knife(a + 0.3, 6 + 6 * sin(u * Math.PI * 0.75));
          }
          return;
        }
        const dir = A.h === 2 ? -1 : 1;
        if (s === 'under') knife(a - dir * 0.9, 5);
        else knife(a + dir * (u * 2.3 - 1.15), 10);
        return;
      }
      const one = (q, z) =>
        wpn(
          c,
          'dagger',
          0,
          x + cos(a) * (5 + z * 6) - sin(a) * q,
          y + 2 + sin(a) * (4 + z * 5) + cos(a) * q * 0.7,
          a + (z ? 0 : q * 0.06),
          { flash: o.flash },
        );
      if (s === 'under') {
        one(-5, l ? k : 0);
      } else {
        one(5, l ? 0 : k);
        if (s === 'behind') one(-5, l ? k : 0);
      }
    },
    tinker(c, p, x, y, a, s, age, o) {
      const m = p.buffs && p.buffs.mech;
      const k = Math.max(0, 1 - age / 0.08) * 2;
      if (m) {
        const q = 9;
        if (s === 'under') {
          wpn(c, 'nailgun', 0, x + sin(a) * q + cos(a) * 9, y - 5 - cos(a) * q * 0.4 + sin(a) * 6, a, {
            flash: o.flash,
          });
        } else {
          wpn(c, 'nailgun', 0, x - sin(a) * q + cos(a) * 9, y - 2 + cos(a) * q * 0.4 + sin(a) * 6, a, {
            flash: o.flash,
          });
        }
        if (s !== 'under' && age < 0.05) {
          c.fillStyle = '#ffe9a0';
          G.dot(c, Math.round(x + cos(a) * 24) - 2, Math.round(y - 3 + sin(a) * 20) - 2, 4);
        }
        return;
      }
      if (s === 'under') return;
      const h = (p.data && p.data.heat) || 0;
      const hot = (p.data && p.data.over > 0) || h > 0.62;
      wpn(c, 'nailgun', hot ? 1 : 0, x + cos(a) * (6 - k), y + 2 + sin(a) * (5 - k), a, { flash: o.flash });
      if (age < 0.05) {
        c.fillStyle = '#ffe9a0';
        G.dot(c, Math.round(x + cos(a) * 20) - 1, Math.round(y + 1 + sin(a) * 19) - 1, 3);
      }
      if (p.local && h > 0.02 && !o.alpha) {
        c.fillStyle = '#0b0910';
        c.fillRect(x - 9, y - 21, 18, 4);
        c.fillStyle = p.data.over > 0 ? (G.frame & 4 ? '#fff' : '#ff5a4a') : h > 0.62 ? '#ff8a4a' : '#74e6f0';
        c.fillRect(x - 8, y - 20, Math.round(16 * h), 2);
        c.fillStyle = '#fff';
        c.fillRect(x + 2, y - 20, 1, 2);
      }
    },
    chorister(c, p, x, y, a, s, age, o) {
      if (s === 'under') return;
      const k = Math.max(0, 1 - age / 0.22);
      const z = k > 0 ? sin(G.time * 90) * k * 1.5 : 0;
      wpn(c, 'fork', 0, x + cos(a) * (6 + k * 2) + z, y + 2 + sin(a) * 5, a - 0.25 * sg(cos(a)) * (1 - k), {
        flash: o.flash,
      });
      const D = p.data;
      if (p.local && D && D.harm != null && !o.alpha && !o.dash) {
        for (let i = 0; i < (G.rank(p, 'o_fourth') ? 4 : 3); i++) {
          c.fillStyle = '#0b0910';
          c.fillRect(x - 7 + i * 5, y - 23, 4, 4);
          c.fillStyle = D.harm >= i + 1 ? '#7dff9a' : '#3c4454';
          c.fillRect(x - 6 + i * 5, y - 22, 2, 2);
        }
      }
    },
  };
  // ═════════ player buffs (generic ones usable by every module) ═════════
  Object.assign(G.buffs, {
    chill: { name: 'Chilled', mul: { speed: 0.6 }, color: '#8ae6ff', debuff: true },
    weak: { name: 'Weakened', mul: { dmg: 0.7 }, color: '#a07aa8', debuff: true },
    haste: { name: 'Haste', mul: { speed: 1.22, rate: 1.15 }, color: '#8dff7a' },
    might: { name: 'Might', mul: { dmg: 1.3 }, color: '#ff8a5a' },
    guard: { name: 'Guard', stats: { armor: 0.6 }, color: '#8fb4d8' },
    veil: {
      name: 'Veiled',
      color: '#7166b8',
      tick(p) {
        p.stealth = true;
      },
      end(p) {
        p.stealth = false;
      },
    },
    overtime: { name: 'Overtime', stats: { armor: 0.4 }, mul: { rate: 1.3 }, color: '#ffe9a0' },
    lightsout: {
      name: 'Lights Out',
      mul: { speed: 1.15 },
      color: '#463d78',
      tick(p) {
        p.stealth = true;
      },
      end(p) {
        p.stealth = false;
      },
    },
    encore: {
      name: 'Encore',
      color: '#ffd860',
      mul: { cdr: 0.6, dmg: 1.2 },
      tick(p) {
        if (!p.data.enc) {
          p.data.enc = true;
          for (const k in p.cd) p.cd[k] = 0;
          p.dashCdT = 0;
        }
      },
      end(p) {
        p.data.enc = false;
      },
    },
    grace: { name: 'Grace Note', mul: { dmg: 1.2, speed: 1.1 }, color: '#ffe9a0' },
    harmony: { name: 'Harmony', mul: { rate: 1.2 }, color: '#62dfe4' },
    bulwark: { name: 'Bulwark', mul: { speed: 0.72 }, color: '#8fb4d8' },
    mech: {
      name: 'Overdrive',
      stats: { armor: 0.6, knock: 0.5 },
      mul: { speed: 0.95 },
      color: '#f2c044',
      end(p) {
        G.castFx('h_steam', p.x, p.y - 6);
        p.shield = Math.min(p.shield, 2);
      },
    },
  });
  // ═════════ minions ═════════
  const M = G.minionTypes;
  M.h_falcon = {
    update(m, p, dt) {
      if (!p) return;
      const i = m.data.i || 0;
      if (p.dead) return;
      m.life = 99;
      let tx, ty;
      let sp = 150;
      const T = m.tgt && G.enemy(m.tgt);
      const hb = R_(p, 'f_hungry');
      m.cd = (m.cd || 0) - dt;
      const J = p.data.bis;
      if (J && G.time > J.t) {
        p.data.bis = null;
      } else if (J && !i) {
        const a = G.time * 5;
        const R = J.r ? J.r * 0.8 : 13;
        m.x += ((J.p ? p.x : J.x) + cos(a) * R - m.x) * Math.min(1, 9 * dt);
        m.y += ((J.p ? p.y - 6 : J.y) + sin(a) * R * 0.8 - m.y) * Math.min(1, 9 * dt);
        m.aim = a + 1.57;
        m.tgt = 0;
        return;
      }
      if (T && !T.dead && !(T.flags & 32)) {
        tx = T.x;
        ty = T.y;
        sp = 380;
        if (G.dist(m.x, m.y, tx, ty) < T.r + 8) {
          m.tgt = 0;
          m.cd = 0.5;
          if (m.dive) {
            G.damageEnemy(T, 18 * (hb ? 2 : 1), { p, status: { mark: 5, stun: 0.35 }, kb: 60, ang: m.aim });
            G.castFx('blast', T.x, T.y, { r: 12, color: '#f0e4ba' });
            G.castSfx('slash', T.x, T.y);
          } else {
            G.damageEnemy(T, 8 * (hb ? 2 : 1), { p, noHook: true, kb: 10, ang: m.aim });
            m.cd = 1.1;
          }
          m.dive = false;
        }
      } else {
        m.tgt = 0;
        const a = G.time * 1.7 + i * Math.PI;
        tx = p.x + cos(a) * 24;
        ty = p.y - 4 + sin(a) * 13;
        if (m.cd <= 0) {
          let b = null;
          let bd = 150;
          for (const e of G.enemyList) {
            if ((hb || e.flags & 64) && !e.dead && !(e.spawnT > 0)) {
              const d = G.dist(p.x, p.y, e.x, e.y);
              if (d < bd) {
                bd = d;
                b = e;
              }
            }
          }
          if (b) {
            m.tgt = b.id;
          } else {
            m.cd = 0.2;
          }
        }
      }
      const d = G.dist(m.x, m.y, tx, ty);
      if (d > 300) {
        m.x = p.x;
        m.y = p.y;
        return;
      }
      const v = Math.min(sp, d * 7);
      const a = G.ang(m.x, m.y, tx, ty);
      if (d > 2) {
        m.x += cos(a) * v * dt;
        m.y += sin(a) * v * dt;
        m.aim = a;
      }
    },
    draw(c, m) {
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.fillRect(Math.round(m.x) - 4, Math.round(m.y) + 1, 8, 2);
      G.draw(c, 'h_falcon', m.t * 10, m.x, m.y - 15 + sin(m.t * 3) * 2, { flip: cos(m.aim) < 0 });
    },
  };
  M.h_turret = {
    r: 7,
    update(m, p, dt) {
      if (!p) return;
      const e = G.nearEnemy(m.x, m.y, 135);
      m.cd = (m.cd == null ? 0.5 : m.cd) - dt;
      if (!e) return;
      const a = G.ang(m.x, m.y - 6, e.x, e.y);
      m.aim = G.turn(m.aim, a, 9 * dt);
      if (m.cd > 0 || abs(G.angDiff(m.aim, a)) > 0.3 || !G.los(m.x, m.y, e.x, e.y)) return;
      const od = p.buffs.mech ? 0.5 : 1;
      m.cd = (0.5 * od) / p.stats.rate;
      const q = G.fire({
        p,
        k: 'h_nail',
        x: m.x + cos(m.aim) * 9,
        y: m.y - 6 + sin(m.aim) * 9,
        a: m.aim,
        s: 260,
        dmg: 5,
        life: 0.7,
        status: m.data.shock && (m.n = (m.n || 0) + 1) % 5 === 0 ? { stun: 0.6 } : null,
        sfx: 'click',
      });
      if (q) q.noProc = true;
    },
    draw(c, m) {
      const pop = Math.min(1, m.t * 6);
      const low = m.life < 2 && (m.t * 8) & 1;
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(Math.round(m.x) - 6, Math.round(m.y) + 1, 12, 2);
      if (low) c.globalAlpha = 0.5;
      const y = m.y - (1 - pop) * 18;
      G.draw(c, 'h_turret', m.t * 2, m.x, y, null);
      G.draw(c, 'h_w_barrel', 0, m.x, y - 6, { rot: m.aim || 0.001 });
    },
    end(m, p) {
      G.castFx('smoke', m.x, m.y - 4, { n: 5 });
      if (p && R_(p, 't_bearing')) {
        G.nova(p, m.x, m.y, 36, 14, { color: '#f2c044', sfx: 'explode', kb: 100 });
      }
    },
  };
  const zapFrom = (p, m) => {
    const r = 46;
    const L = G.enemiesIn(m.x, m.y, r);
    G.castFx('blast', m.x, m.y, { r, color: '#5ab8e8' });
    G.castSfx('zap', m.x, m.y);
    L.slice(0, 5).forEach(e => G.castFx('h_bolt', m.x, m.y - 3, { x: Math.round(e.x), y: Math.round(e.y) }));
    for (const e of L) {
      G.damageEnemy(e, m.data.twin ? 10 : 32, { p, kb: 30, ang: G.ang(m.x, m.y, e.x, e.y), status: { stun: 1.4 } });
    }
  };
  M.h_mine = {
    r: 6,
    update(m, p) {
      if (p && m.t > 0.45 && G.enemiesIn(m.x, m.y, 20).length) {
        zapFrom(p, m);
        m.life = 0;
      }
    },
    draw(c, m) {
      const k = Math.min(1, m.t / 0.3);
      if (m.t > 0.45 && G.frame % 30 < 2) {
        G.part({ x: m.x, y: m.y, shape: 'ring', r0: 4, r1: 20, life: 0.4, col: '#2c7f9e' });
      }
      G.draw(c, 'h_mine', m.t * (m.t > 0.45 ? 4 : 0), m.x, m.y - 2 - sin(k * Math.PI) * 14, null);
    },
  };
  // ═════════ classes ═════════
  const C = G.classes;
  const def = (id, d) => {
    const up = d.update;
    C[id] = {
      id,
      color: COL[id],
      portrait: 'h_' + id + '_portrait',
      draw: heroDraw(id, W[id]),
      ...d,
      update(p, dt) {
        common(p, dt);
        if (up) up.call(C[id], p, dt);
      },
    };
    for (const k of ['primary', 'alt', 'a1', 'a2', 'ult']) C[id][k].icon = 'h_' + id + '_' + k;
  };
  FX.h_cut = (x, y, o) => VIS.cut({ x, y, len: Math.max(6, G.dist(x, y, o.x, o.y)), ang: G.ang(x, y, o.x, o.y) });

  /** nail heat. at the top it vents: a scalding ring and a second of silence */
  const heatUp = (p, n) => {
    const D = p.data;
    D.cool = 0.25;
    D.heat = (D.heat || 0) + n * (R_(p, 't_cool') ? 0.85 : 1) * (R_(p, 't_catch') ? 1.6 : 1);
    if (D.heat < 1) return;
    D.heat = 1;
    D.over = 0.95;
    p.cd.alt = 0; // the valve always answers an overheat
    p.cd.fire = 0.95;
    const w = R_(p, 't_vent') ? 54 : 36;
    G.castFx('h_steam', p.x, p.y - 6);
    G.castSfx('steam', p.x, p.y);
    G.nova(p, p.x, p.y, w, 16, { fx: 'h_thud', kb: 180, status: { burn: 2 } });
    if (w > 36) G.clearBullets(p.x, p.y, w);
    G.hook(p, 'onOverheat');
  };
  // ═════════ ability variants (unlocked in the tree, equipped before a run) ═════════
  // class.variants[slot][id] = {name, desc, icon, cd, aim, use(p)} or for the primary {name, desc, icon, fire(p), volley(p,o)}. Overlay sizes in `aim` are the real hit areas.
  const VI = (id, slot, vid, o) => {
    const v = (C[id].variants = C[id].variants || { fire: {}, a1: {}, a2: {}, ult: {} });

    v[slot][vid] = { ...o, id: vid, icon: 'h_' + id + '_' + slot + '_' + vid };
  };
  /** a primary with its own rhythm: cd seconds, volley(p,{mul,x,y}) */
  const prim = (cd, volley, after) => ({
    pace: cd,
    volley,
    fire(p) {
      p.cd.fire = cd / rate(p);
      volley(p, { mul: 1 });
      if (after) after(p);
      fired(p);
    },
  });
  const at = (p, o, up = 4) => ({ x: o.x == null ? p.x : o.x, y: o.y == null ? p.y - up : o.y });
  const beam = (s, cols, w) =>
    fnPart(Math.max(0.2, s.active), (c, q) => {
      const f = s.follow ? G.player(+String(s.follow).slice(1)) : null;
      const X = f ? f.x : s.x;
      const Y = (f ? f.y : s.y) - 4;
      const a = f && s.followAim ? f.aim : s.ang;
      const k = q.t / q.life;
      const W = (w || s.w) * (s.active > 0.3 ? Math.min(1, q.t * 8, (q.life - q.t) * 6) : 1 - k);
      along(c, X, Y, a, s.len, W + 4, (z, p, m) => {
        for (let d = 9; d < s.len; d++) {
          const h = W * 0.5 * (0.75 + 0.25 * sin(d * 0.22 - q.t * 26)) * Math.min(1, (d - 7) / 9, (s.len - d) / 7);
          for (let i = 0; i < 3; i++) {
            const g = Math.round(h * [1, 0.62, 0.26][i] + sin(d * (0.9 + i) + q.t * 40) * 0.6);
            if (g > 0) p(d, m - g, 1, g * 2, cols[i]);
          }
        }
      });
    });
  VIS.toll = s => {
    fnPart(0.32, (c, q) => {
      const k = q.t / q.life;
      for (let j = 0; j < 2; j++) {
        const R = s.r * Math.min(1, k * 1.7 - j * 0.25);
        if (R <= 2) continue;
        c.globalAlpha = 1 - k;
        hoop(c, s.x, s.y, R, j ? '#a8762a' : '#ffe9a0', j ? 1 : 3, 0.96);
        if (!j) hoop(c, s.x, s.y, R - 3, '#f0a83c', 1, 0.96, [5, 4]);
      }
      c.globalAlpha = 1;
    });
  };
  VIS.slashpoke = s =>
    fnPart(0.2, (c, q) => {
      const k = q.t / q.life;
      const L = s.len * Math.min(1, k * 3);
      const pen = G.pen(c);
      along(c, s.x, s.y, s.ang, L, 7, (z, p) => {
        for (let d = 8, i = 0; d < L; d += 5, i++) {
          if (i & 1) {
            p(d, 3, 6, 1, '#c6d4e0');
            p(d, 4, 6, 1, '#5e6778');
          } else {
            p(d + 1, 1, 4, 1, '#a4adba');
            p(d + 1, 5, 4, 1, '#5e6778');
            p(d, 2, 1, 3, '#a4adba');
            p(d + 5, 2, 1, 3, '#5e6778');
          }
        }
      });
      if (k < 0.8) {
        const X = s.x + cos(s.ang) * L;
        const Y = s.y + sin(s.ang) * L;
        pen.disc(X, Y, 6, '#2c3654');
        pen.disc(X - 1, Y - 1, 4, s.big ? '#ffe9a0' : '#c6d4e0');
      }
    });
  VIS.chains = s => {
    for (let i = -2; i <= 2; i++) VIS.slashpoke({ ...s, ang: s.ang + (i * s.arc) / 5 });
  };
  VIS.gates = s =>
    fnPart(s.delay + 0.5, (c, q) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const d = ((i + 0.6) / n) * s.len;
        const up = q.t - s.delay * (0.35 + (0.65 * i) / n);
        if (up < 0) continue;
        const h = Math.max(0, 1 - up * 7) * 60;
        const a = Math.min(1, (q.life - q.t) * 5);
        const X = s.x + cos(s.ang) * d;
        const Y = s.y + sin(s.ang) * d;
        for (const o of [-0.3, 0.3]) {
          G.draw(c, 'h_w_door', 0, X - sin(s.ang) * s.w * o, Y + cos(s.ang) * s.w * o - h, { sx: 1.5, alpha: a });
        }
      }
    });
  VIS.fuse = s =>
    fnPart(s.active, (c, q) => {
      const L = s.len * Math.min(1, q.t * 3.2);
      const out = Math.min(1, (q.life - q.t) * 3);
      for (let d = 8, i = 0; d < L; d += 9, i++) {
        G.draw(
          c,
          'h_flame',
          q.t * 11 + i * 1.7,
          s.x + cos(s.ang) * d + ((i % 3) - 1) * 2,
          s.y + sin(s.ang) * d + (i % 2) * 5,
          { sx: 0.9, sy: (0.7 + (i % 3) * 0.2) * out || 0.01 },
        );
      }
    });
  VIS.firebeam = s => beam(s, ['#c8602c', '#ff9a3c', '#ffe08a']);
  VIS.longshot = s => {
    const D = s.delay;
    if (G.later) {
      fnPart(D, (c, q) => {
        const k = q.t / q.life;
        c.globalAlpha = 0.3 + 0.5 * k;
        for (let d = 14; d < s.len; d += 8) {
          plot(c, s.x + cos(s.ang) * d, s.y + sin(s.ang) * d, 2, '#e6ffd0');
        }
        c.globalAlpha = 1;
      });
    }
    fnPart(D + 0.3, (c, q) => {
      if (q.t < D) return;
      const k = (q.t - D) / 0.3;
      for (let d = 0; d < s.len; d += 3) {
        const w = Math.max(1, s.w * 0.5 * (1 - k));
        c.fillStyle = k < 0.4 ? '#fff' : '#93c95f';
        c.save();
        c.translate(s.x + cos(s.ang) * d, s.y + sin(s.ang) * d);
        c.rotate(s.ang);
        c.fillRect(-2, -w / 2, 4, w);
        c.restore();
      }
    });
  };
  VIS.wire = s =>
    fnPart(s.active, (c, q) => {
      const pen = G.pen(c);
      const z = q.life - q.t < 1 && (q.t * 10) & 1;
      if (z) return;
      pen.line(s.x, s.y, s.x + cos(s.ang) * s.len, s.y + sin(s.ang) * s.len, '#6e4528', 1);
      for (let d = 6; d < s.len; d += 14) {
        const X = s.x + cos(s.ang) * d;
        const Y = s.y + sin(s.ang) * d + 2;
        pen(X, Y, 3, 3, '#c9b083');
        pen(X + 1, Y + 3, 1, 1, '#ea5140');
      }
    });
  VIS.birdring = s =>
    fnPart(s.active, (c, q) => {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + q.t * 1.2;
        if (i % 3) plot(c, s.x + cos(a) * s.r, s.y + sin(a) * s.r, 1, '#f0e4ba');
      }
    });
  VIS.puddle = s =>
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 6, (q.life - q.t) * 3);
      const pen = G.pen(c);
      c.globalAlpha = 0.55 * k;
      pen.ell(s.x, s.y, s.r * k, s.r * 0.8 * k, '#4a2a5c');
      pen.ell(s.x - 2, s.y - 2, s.r * 0.75 * k, s.r * 0.55 * k, '#7a3a7a');
      c.globalAlpha = k;
      for (let i = 0; i < 5; i++) {
        const u = (q.t * 0.9 + i * 0.37) % 1;
        plot(c, s.x + cos(i * 2.4) * s.r * 0.6, s.y + sin(i * 2.4) * s.r * 0.4 - u * 7, u > 0.7 ? 1 : 2, '#c8f08a');
      }
      c.globalAlpha = 1;
    });
  VIS.knives = s =>
    fnPart(s.active, (c, q) => {
      const n = 18;
      for (let i = 0; i < n; i++) {
        const u = (q.t * 1.7 + (i / n) * 3) % 1;
        const a = (i / n) * TAU + q.t * 2;
        const R = s.r * (1.15 - u * 1.05);
        G.draw(c, 'h_b_dagger', 0, s.x + cos(a) * R, s.y + sin(a) * R, { rot: a + Math.PI });
      }
    });
  VIS.magnet = s =>
    fnPart(s.active, (c, q) => {
      for (let j = 0; j < 3; j++) {
        const u = 1 - ((q.t * 1.4 + j / 3) % 1);
        const R = s.r * u;
        c.globalAlpha = (1 - u) * 0.8 + 0.1;
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * TAU;
          plot(c, s.x + cos(a) * R, s.y + sin(a) * R, 2, j & 1 ? '#d0523e' : '#74e6f0');
        }
      }
      c.globalAlpha = 1;
      G.pen(c)(s.x - 5, s.y - 6, 3, 9, '#d0404a');
      G.pen(c)(s.x + 2, s.y - 6, 3, 9, '#d0404a');
      G.pen(c)(s.x - 5, s.y + 1, 10, 4, '#9c2c38');
    });
  VIS.clock = s =>
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 5);
      const pen = G.pen(c);
      const R = s.r * k;
      c.globalAlpha = 0.13;
      pen.disc(s.x, s.y, R, '#74e6f0');
      c.globalAlpha = 0.9;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        plot(c, s.x + cos(a) * (R - 5), s.y + sin(a) * (R - 5), i % 3 ? 2 : 4, '#f2c044');
      }
      c.globalAlpha = 0.6;
      pen.line(s.x, s.y, s.x + cos(-1.57) * R * 0.5, s.y + sin(-1.57) * R * 0.5, '#f8f0de', 2);
      const a = Math.floor(q.t * 2) * 0.52;
      pen.line(s.x, s.y, s.x + cos(a) * R * 0.75, s.y + sin(a) * R * 0.75, '#f8f0de', 1);
      c.globalAlpha = 1;
    });
  VIS.hum = s =>
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      c.globalAlpha = 1 - k;
      for (let j = 0; j < 3; j++) {
        const R = s.len * Math.min(1, k * 1.5 + 0.2) * (1 - j * 0.22);
        const n = Math.ceil((R * s.arc) / 3);
        for (let i = 0; i <= n; i++) {
          const a = s.ang + (i / n - 0.5) * s.arc;
          plot(c, s.x + cos(a) * R, s.y + sin(a) * R, j ? 1 : 2, s.big ? '#ffd860' : j ? '#2c9ab4' : '#c8fff4');
        }
      }
      c.globalAlpha = 1;
    });
  VIS.highc = s => beam({ ...s, active: 0.35 }, ['#cb5f96', '#ff9fc4', '#fff']);
  VIS.sleep = s =>
    fnPart(1.6, (c, q) => {
      const k = q.t / q.life;
      for (let i = 0; i < 6; i++) {
        const u = (k * 1.4 + i / 6) % 1;
        G.draw(c, 'h_b_note', i, s.x + cos(i * 1.1) * s.r * 0.6, s.y + sin(i * 1.9) * s.r * 0.5 - u * 16, {
          alpha: (1 - u) * (1 - k) || 0.01,
        });
      }
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        if (i % 4) plot(c, s.x + cos(a) * s.r, s.y + sin(a) * s.r, 1, '#8088c8');
      }
    });
  VIS.requiem = s =>
    fnPart(s.active, (c, q) => {
      const f = G.player(+String(s.follow).slice(1));
      if (!f) return;
      const out = Math.min(1, (q.life - q.t) * 3);
      for (let j = 0; j < 2; j++) {
        const u = (q.t / 0.8 + j * 0.5) % 1;
        const R = s.r * (0.25 + 0.75 * u);
        c.globalAlpha = (1 - u) * 0.8 * out;
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * TAU + j;
          plot(c, f.x + cos(a) * R, f.y + sin(a) * R, 2, j ? '#ffd860' : '#62dfe4');
        }
      }
      c.globalAlpha = 1;
    });
  bk(
    'coal',
    14,
    14,
    3,
    (px, f) => {
      px.disc(7, 7, 6, '#8c3a34');
      px.disc(7, 7, 4.8, '#c8602c');
      px.disc(6 + (f % 2), 6, 3, '#ff9a3c');
      px(5, 5, 2, 2, '#ffe08a');
      px(1 + f * 5, 2, 2, 2, '#ff9a3c');
    },
    { r: 6, trail: '#c8602c', fps: 12 },
  );
  bk(
    'quarrel',
    9,
    5,
    1,
    px => {
      px(0, 1, 2, 1, '#c9b083');
      px(0, 3, 2, 1, '#c9b083');
      px(0, 2, 6, 1, '#8a5c36');
      px(6, 1, 2, 3, '#a5b6c4');
      px(8, 2, 1, 1, '#fff');
    },
    { r: 3, orient: true },
  );
  bk(
    'bird',
    13,
    9,
    2,
    (px, f) => {
      px(3, 4, 7, 2, '#a87444');
      px(9, 3, 3, 3, '#f0e4ba');
      px(12, 4, 1, 1, '#f2c044');
      px(0, 4, 3, 1, '#6e4528');
      px(4, f ? 1 : 5, 4, 3, '#6e4528');
    },
    { r: 4, orient: true, fps: 10 },
  );
  bk(
    'card',
    8,
    6,
    2,
    (px, f) => {
      if (f) {
        px(0, 2, 8, 2, '#dfe4ff');
      } else {
        px(0, 0, 8, 6, '#dfe4ff');
        px(1, 1, 6, 4, '#463d78');
        px(3, 2, 2, 2, '#ee4ca4');
      }
    },
    { r: 4, fps: 16, trail: '#463d78' },
  );
  bk(
    'rivet',
    11,
    5,
    1,
    px => {
      px(0, 1, 7, 3, '#8a93a4');
      px(0, 1, 7, 1, '#c2cad6');
      px(7, 0, 3, 5, '#5e6778');
      px(7, 0, 2, 2, '#eef2f6');
    },
    { r: 4, orient: true, trail: '#5e6778' },
  );
  bk(
    'solo',
    13,
    13,
    2,
    (px, f) => {
      px.disc(6, 6, 5.4, '#2c5a80');
      px.disc(6, 6, 4 + f * 0.4, '#62dfe4');
      px(7, 2, 1, 6, '#f8f6ff');
      px(8, 3, 2, 2, '#f8f6ff');
      px(4, 7, 4, 3, '#f8f6ff');
    },
    { r: 6, trail: '#62dfe4', fps: 4 },
  );
  const shade = (c, m, w = 12) => {
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.fillRect(Math.round(m.x - w / 2), Math.round(m.y) + 1, w, 2);
  };
  const eat = (m, r) => {
    if (G.time < (m.eatT || 0)) return;
    if (G.bullets.some(b => b.team === 'e' && b.life > 0 && G.dist(b.x, b.y, m.x, m.y) < r)) {
      m.eatT = G.time + 0.06;
      G.clearBullets(m.x, m.y, r);
    }
  };

  // ───────── Warden ─────────
  M.h_doorfly = {
    update(m, p, dt) {
      if (!p) return;
      const T = 0.42;
      const L = m.data.len;
      const a = m.data.a;
      m.aim += 14 * dt;
      eat(m, 16);
      if (m.t < T && !m.back) {
        const d = L * sin((m.t / T) * 1.57);
        const x = m.data.x + cos(a) * d;
        const y = m.data.y + sin(a) * d;
        if (!G.shootable(G.tileAt(x, y))) {
          m.back = true;
        } else {
          m.x = x;
          m.y = y;
        }
      } else {
        if (!m.back || !m.turned) {
          m.back = m.turned = true;
          m.hits = null;
        }
        const q = G.ang(m.x, m.y, p.x, p.y);
        const v = 330 * dt;
        if (G.dist(m.x, m.y, p.x, p.y) < v + 8) {
          m.life = 0;
          p.cd.a1 = Math.min(p.cd.a1, p.cd.a1 * 0.75);
          return;
        }
        m.x += cos(q) * v;
        m.y += sin(q) * v;
      }
      m.hits = m.hits || new Set();
      for (const e of G.enemiesIn(m.x, m.y, 12)) {
        if (!m.hits.has(e.id)) {
          m.hits.add(e.id);
          G.damageEnemy(e, 20, { p, kb: 130, ang: m.turned ? G.ang(m.x, m.y, p.x, p.y) : a, status: { stun: 0.4 } });
        }
      }
    },
    draw(c, m) {
      shade(c, m);
      G.draw(c, 'h_w_door', 0, m.x, m.y - 8, { rot: m.t * 14, sx: 1.1 });
    },
  };
  M.h_doorstop = {
    taunt: true,
    r: 8,
    update(m) {
      eat(m, 22);
    },
    draw(c, m) {
      const k = Math.min(1, m.t * 7);
      if (m.life < 1.2 && (m.t * 10) & 1) c.globalAlpha = 0.5;
      shade(c, m, 26);
      G.draw(c, 'h_w_door', 0, m.x, m.y - 9 - (1 - k) * 24, { sx: 1.9, sy: 1.25 });
      c.globalAlpha = 0.25;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU + m.t;
        plot(c, m.x + cos(a) * 22, m.y + sin(a) * 22, 1, '#8fb4d8');
      }
      c.globalAlpha = 1;
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 4, { n: 6 });
    },
  };

  // ───────── Cinderwitch ─────────
  VIS.puffcone = s => {
    for (let i = 0; i < 7; i++) {
      const a = s.ang + (Math.random() - 0.5) * s.arc;
      const v = s.len * (3 + Math.random());
      G.part({
        x: s.x + cos(a) * 9,
        y: s.y + sin(a) * 9,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 3,
        life: 0.3,
        size: 2 + (i & 1),
        col: ['#ffe08a', '#ff9a3c', '#c8602c'][i % 3],
      });
    }
  };
  M.h_cat = {
    update(m, p, dt) {
      if (!p) return;
      let e = m.tg && G.enemy(m.tg);
      m.cd = (m.cd || 0) - dt;
      if (!e || e.dead || e.flags & 32) {
        e = G.nearEnemy(m.x, m.y, 170, m.last ? new Set([m.last]) : null) || G.nearEnemy(m.x, m.y, 170);
        m.tg = e ? e.id : 0;
      }
      const x = e ? e.x : p.x - p.face * 16;
      const y = e ? e.y : p.y;
      const a = G.ang(m.x, m.y, x, y);
      const d = G.dist(m.x, m.y, x, y);
      if (d > 6) {
        G.move(m, cos(a) * Math.min(160, d * 8) * dt, sin(a) * Math.min(160, d * 8) * dt, 4, true);
        m.aim = a;
      }
      if (e && d < e.r + 9 && m.cd <= 0) {
        m.cd = 0.55;
        m.last = e.id;
        m.tg = 0;
        G.damageEnemy(e, 8, { p, ult: true, noHook: true, kb: 20, ang: a, status: { burn: 3 } });
        kit.kindle(p, e, 1);
        G.castFx('spark', e.x, e.y, { color: '#ff9a3c' });
      }
    },
    draw(c, m) {
      shade(c, m, 10);
      G.draw(c, 'h_cat', m.t * 10, m.x, m.y, { flip: cos(m.aim) < 0, alpha: m.life < 1 ? 0.5 : 1 });
      if (G.frame % 8 === 0) G.part({ x: m.x, y: m.y - 4, vy: -14, life: 0.4, col: '#ff9a3c' });
    },
    end(m) {
      G.castFx('smoke', m.x, m.y - 4, { n: 5 });
    },
  };
  // used by the other files of this group
  Object.assign(kit, {
    atk,
    mark,
    VIS,
    rate,
    thin,
    more,
    reach,
    fired,
    volley,
    R_,
    has,
    mine,
    landing,
    leap,
    dest,
    self,
    spot,
    ps,
    ultLock,
    FX,
    fnPart,
    plot,
    hoop,
    along,
    wpn,
    W,
    M,
    C,
    def,
    heatUp,
    VI,
    prim,
    at,
    shade,
    eat,
  });
}
