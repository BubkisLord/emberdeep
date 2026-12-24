// dungeon.js — deterministic floor generation. G.generateFloor, G.validateFloor, G.populateFloor. Room behaviour lives in rooms.js.
// Only R (seeded) randomness and plain arithmetic here: every machine must build the identical floor.
'use strict';
{
  const T = G.T;
  const SZ = 132;
  const DX = [1, 0, -1, 0];
  const DY = [0, 1, 0, -1];
  const FIGHT = { combat: 1, elite: 1, miniboss: 1 };

  // ---------- interior layouts ----------
  // c: {w,h,R,hs,dir(spec dirs?),set(x,y,t,meta),rect(x,y,w,h,t,meta),s4(x,y,w,h,t) mirrored in 4 corners,get}
  const { WALL, PIT, HAZ, LOW, SPEC, FLOOR } = T;
  const mid = v => v >> 1;
  const LAY = {
    open: {
      w: 0.7,
      f(c) {
        c.s4(0, 0, 2, 2, WALL);
      },
    },
    pillars: {
      w: 1,
      f(c) {
        const x = c.R.i(4, 5);
        c.s4(x, 3, 2, 2, WALL);
      },
    },
    grid: {
      w: 1,
      f(c) {
        for (let x = 4; x < c.w - 5; x += 5) {
          for (let y = 3; y < c.h - 4; y += 5) c.rect(x, y, 2, 2, WALL);
        }
      },
    },
    ring: {
      w: 1,
      need: 'low',
      f(c) {
        const x0 = 5;
        const y0 = 3;
        const x1 = c.w - 6;
        const y1 = c.h - 4;
        const mx = mid(c.w);
        const my = mid(c.h);
        for (let x = x0; x <= x1; x++) {
          if (Math.abs(x - mx) > 2) {
            c.set(x, y0, LOW);
            c.set(x, y1, LOW);
          }
        }
        for (let y = y0; y <= y1; y++) {
          if (Math.abs(y - my) > 1) {
            c.set(x0, y, LOW);
            c.set(x1, y, LOW);
          }
        }
      },
    },
    cross: {
      w: 1,
      f(c) {
        c.s4(0, 0, c.R.i(4, mid(c.w) - 5), c.R.i(3, 4), WALL);
      },
    },
    lcut: {
      w: 1,
      f(c) {
        const cw = mid(c.w) - 1;
        const ch = mid(c.h) - 1;
        const r = c.R.chance(0.5);
        const b = c.R.chance(0.5);
        c.rect(r ? c.w - cw : 0, b ? c.h - ch : 0, cw, ch, WALL);
        c.rect(r ? 4 : c.w - 6, b ? 3 : c.h - 5, 2, 2, WALL);
      },
    },
    zcut: {
      w: 1,
      f(c) {
        const cw = mid(c.w) - 3;
        const ch = mid(c.h) - 2;
        const r = c.R.chance(0.5);
        c.rect(r ? c.w - cw : 0, 0, cw, ch, WALL);
        c.rect(r ? 0 : c.w - cw, c.h - ch, cw, ch, WALL);
      },
    },
    donut: {
      w: 1,
      f(c) {
        const bw = c.w - 12;
        const bh = c.h - 9;
        c.rect(6, 4, bw, Math.max(2, bh), WALL);
      },
    },
    pitDonut: {
      w: 1.3,
      need: 'pit',
      f(c) {
        const bw = c.w - 12;
        const bh = Math.max(2, c.h - 9);
        c.rect(6, 4, bw, bh, PIT);
        if (c.R.chance(0.5)) c.rect(mid(c.w) - 1, 4, 2, bh, FLOOR);
      },
    },
    pitIslands: {
      w: 1.4,
      need: 'pit',
      f(c) {
        const mx = mid(c.w);
        const my = mid(c.h);
        c.rect(3, 2, c.w - 6, c.h - 4, PIT);
        c.rect(mx - 1, 0, 3, c.h, FLOOR);
        c.rect(0, my - 1, c.w, 3, FLOOR);
        c.rect(mx - 4, my - 3, 9, 7, FLOOR);
        c.s4(5, 3, 3, 2, FLOOR);
        c.s4(6, 2, 2, my - 2, FLOOR);
      },
    },
    pitChannels: {
      w: 1.2,
      need: 'pit',
      f(c) {
        const y1 = Math.max(3, Math.floor(c.h / 3) - 1);
        const y2 = c.h - 2 - y1;
        c.rect(2, y1, c.w - 4, 2, PIT);
        c.rect(2, y2, c.w - 4, 2, PIT);
        const a = c.R.i(4, mid(c.w) - 2);
        c.rect(a, y1, 3, 2, FLOOR);
        c.rect(c.w - 3 - a, y2, 3, 2, FLOOR);
        c.rect(mid(c.w) - 1, c.R.chance(0.5) ? y1 : y2, 3, 2, FLOOR);
      },
    },
    pitCorners: {
      w: 1,
      need: 'pit',
      f(c) {
        c.s4(2, 2, c.R.i(3, 5), c.R.i(2, 3), PIT);
      },
    },
    pitSlash: {
      w: 0.9,
      need: 'pit',
      f(c) {
        const n = c.h - 6;
        const f = c.R.chance(0.5);
        const sx = mid(c.w) - mid(n);
        for (let i = 0; i < n; i++) {
          if (Math.abs(i - mid(n)) > 1) c.rect(f ? sx + i : c.w - 3 - sx - i, 3 + i, 3, 1, PIT);
        }
        c.s4(3, 3, 2, 2, LOW);
      },
    },
    choke: {
      w: 1,
      f(c) {
        const x = mid(c.w) - 1;
        const g = c.R.i(3, 4);
        const t = c.R.i(3, c.h - g - 3);
        c.rect(x, 0, 2, t, WALL);
        c.rect(x, t + g, 2, c.h - t - g, WALL);
        c.rect(5, mid(c.h) - 1, 1, 3, LOW);
        c.rect(c.w - 6, mid(c.h) - 1, 1, 3, LOW);
      },
    },
    triple: {
      w: 0.8,
      f(c) {
        const a = Math.floor(c.w / 3) - 1;
        const b = c.w - a - 2;
        const m = mid(c.h);
        for (const [x, t] of [
          [a, c.R.chance(0.5)],
          [b, c.R.chance(0.5)],
        ]) {
          c.rect(x, t ? 0 : m - 2, 2, c.h - m + 2, WALL);
        }
      },
    },
    colonnade: {
      w: 1,
      f(c) {
        for (let x = 3; x < c.w - 3; x += 4) {
          c.rect(x, 3, 1, 2, WALL);
          c.rect(x, c.h - 5, 1, 2, WALL);
        }
      },
    },
    aisles: {
      w: 0.8,
      f(c) {
        for (let x = 4; x < c.w - 5; x += 6) {
          c.rect(x, 3, 2, 2, WALL);
          c.rect(x, c.h - 5, 2, 2, WALL);
          c.rect(x, mid(c.h), 2, 1, LOW);
        }
      },
    },
    scatter: {
      w: 1.1,
      need: 'low',
      f(c) {
        const n = 8 + mid(c.w);
        for (let i = 0; i < n; i++) {
          const x = c.R.i(2, c.w - 4);
          const y = c.R.i(2, c.h - 3);
          c.set(x, y, LOW);
          if (c.R.chance(0.5)) c.set(x + 1, y, LOW);
        }
      },
    },
    trenches: {
      w: 1,
      need: 'low',
      f(c) {
        for (let x = 4, k = 0; x < c.w - 4; x += 4, k++) {
          c.rect(x, k % 2 ? 2 : c.h - 2 - (c.h >> 1), 1, c.h >> 1, LOW);
        }
      },
    },
    bastion: {
      w: 1,
      need: 'low',
      f(c) {
        const mx = mid(c.w);
        const my = mid(c.h);
        for (let i = -4; i <= 4; i++) {
          if (Math.abs(i) > 1) {
            c.set(mx + i, my - 3, LOW);
            c.set(mx + i, my + 3, LOW);
          }
        }
        for (let j = -3; j <= 3; j++) {
          if (Math.abs(j) > 1) {
            c.set(mx - 4, my + j, LOW);
            c.set(mx + 4, my + j, LOW);
          }
        }
        c.s4(2, 2, 2, 2, WALL);
      },
    },
    checker: {
      w: 0.8,
      need: 'low',
      f(c) {
        for (let y = 2, k = 0; y < c.h - 2; y += 3, k++) {
          for (let x = 3 + (k % 2) * 2; x < c.w - 3; x += 4) c.set(x, y, LOW);
        }
      },
    },
    hazLanes: {
      w: 1.3,
      need: 'haz',
      f(c) {
        for (let x = 4, k = 0; x < c.w - 4; x += 5, k++) {
          c.rect(x, 1, 2, c.h - 2, HAZ);
          const g = c.R.i(2, c.h - 6);
          c.rect(x, g, 2, 4, FLOOR);
        }
      },
    },
    hazMoat: {
      w: 1.1,
      need: 'haz',
      f(c) {
        const mx = mid(c.w);
        const my = mid(c.h);
        c.rect(5, 3, c.w - 10, c.h - 6, HAZ);
        c.rect(7, 5, c.w - 14, Math.max(2, c.h - 10), FLOOR);
        c.rect(mx - 1, 3, 3, c.h - 6, FLOOR);
        c.rect(5, my - 1, c.w - 10, 3, FLOOR);
      },
    },
    hazPools: {
      w: 1,
      need: 'haz',
      f(c) {
        const n = c.R.i(3, 5);
        for (let i = 0; i < n; i++) c.blob(c.R.i(4, c.w - 5), c.R.i(3, c.h - 4), c.R.i(1, 2), HAZ);
        c.s4(3, 3, 1, 1, LOW);
      },
    },
    belts: {
      w: 1.4,
      need: 'spec',
      f(c) {
        for (let y = 2, k = 0; y < c.h - 3; y += 4, k++) c.rect(1, y, c.w - 2, 2, SPEC, k % 2 ? 0 : 2);
        for (let y = 4; y < c.h - 3; y += 4) {
          for (let x = 5; x < c.w - 4; x += 6) c.set(x, y, LOW);
        }
      },
    },
    beltRing: {
      w: 1.3,
      need: 'spec',
      f(c) {
        const x0 = 3;
        const y0 = 2;
        const x1 = c.w - 4;
        const y1 = c.h - 3;
        for (let x = x0; x <= x1; x++) {
          for (let k = 0; k < 2; k++) {
            c.set(x, y0 + k, SPEC, 0);
            c.set(x, y1 - k, SPEC, 2);
          }
        }
        for (let y = y0 + 1; y < y1; y++) {
          for (let k = 0; k < 2; k++) {
            c.set(x1 - k, y, SPEC, 1);
            c.set(x0 + k, y, SPEC, 3);
          }
        }
        c.set(x0, y0, SPEC, 0);
        c.rect(mid(c.w) - 1, mid(c.h) - 1, 2, 2, c.hs.pit > 0.3 ? PIT : WALL);
      },
    },
    specPools: {
      w: 1.1,
      need: 'spec',
      f(c) {
        const n = c.R.i(2, 4);
        for (let i = 0; i < n; i++) {
          c.blob(c.R.i(4, c.w - 5), c.R.i(3, c.h - 4), c.R.i(2, 4), SPEC, c.R.i(0, 3));
        }
        c.s4(4, 3, 2, 2, c.R.chance(0.5) ? WALL : LOW);
      },
    },
    halls: {
      w: 1,
      f(c) {
        const nw = c.R.i(5, 7);
        const x = mid(c.w - nw);
        const nh = Math.min(4, mid(c.h) - 3);
        c.rect(x, 0, nw, nh, WALL);
        c.rect(x, c.h - nh, nw, nh, WALL);
      },
    },
    octagon: {
      w: 1,
      f(c) {
        c.s4(0, 0, 4, 1, WALL);
        c.s4(0, 1, 2, 2, WALL);
        c.rect(mid(c.w) - 1, mid(c.h) - 1, 2, 2, c.R.pick([WALL, LOW, FLOOR]));
      },
    },
    stubs: {
      w: 1,
      f(c) {
        for (let x = 4, k = c.R.i(0, 1); x < c.w - 4; x += 5, k++) {
          c.rect(x, k % 2 ? 0 : c.h - 4, 2, 4, WALL);
        }
        c.rect(3, mid(c.h), 1, 1, LOW);
        c.rect(c.w - 4, mid(c.h), 1, 1, LOW);
      },
    },
    cavern: {
      w: 1.1,
      f(c) {
        for (let i = 0; i < 12; i++) {
          const s = c.R.i(0, 3);
          const r = c.R.i(1, 3);
          if (s < 2) {
            c.blob(c.R.i(0, c.w - 1), s ? c.h : -1, r, WALL);
          } else {
            c.blob(s === 2 ? -1 : c.w, c.R.i(0, c.h - 1), r, WALL);
          }
        }
        c.blob(c.R.i(6, c.w - 7), c.R.i(4, c.h - 5), 1, WALL);
        c.blob(c.R.i(6, c.w - 7), c.R.i(4, c.h - 5), 1, LOW);
      },
    },
    diagonal: {
      w: 0.9,
      f(c) {
        const n = 4;
        const f = c.R.chance(0.5);
        for (let i = 0; i < n; i++) {
          const x = 3 + Math.floor((i * (c.w - 8)) / (n - 1));
          const y = 2 + Math.floor((i * (c.h - 6)) / (n - 1));
          c.rect(f ? x : c.w - 2 - x, y, 2, 2, WALL);
        }
      },
    },
  };
  G.roomLayouts = LAY;
  const ELITE_LAY = [
    'open',
    'pillars',
    'ring',
    'pitDonut',
    'octagon',
    'cross',
    'pitCorners',
    'bastion',
    'colonnade',
    'hazMoat',
    'beltRing',
    'diagonal',
  ];

  function inside(R, w, h, hs, dirs) {
    // tiny canvas for one room
    const t = new Uint8Array(w * h).fill(1);
    const m = new Uint8Array(w * h);
    const c = {
      w,
      h,
      R,
      hs,
      dirs,
      t,
      m,
      marks: [],
      mark(t, x, y, s) {
        c.marks.push([{ t, x, y, s }]);
      },
      group(L) {
        c.marks.push(L);
      },
      /* biome objects a layout asks for (biomes.js) */ get: (x, y) =>
        x < 0 || y < 0 || x >= w || y >= h ? WALL : t[y * w + x],
      set(x, y, v, d = 0) {
        if (x >= 0 && y >= 0 && x < w && y < h) {
          t[y * w + x] = v;
          m[y * w + x] = v === SPEC && dirs ? d : 0;
        }
      },
      rect(x, y, a, b, v, d) {
        for (let j = 0; j < b; j++) {
          for (let i = 0; i < a; i++) c.set(x + i, y + j, v, d);
        }
      },
      s4(x, y, a, b, v) {
        for (const X of [x, w - x - a]) {
          for (const Y of [y, h - y - b]) c.rect(X, Y, a, b, v);
        }
      },
      blob(x, y, r, v, d) {
        for (let j = -r; j <= r; j++) {
          for (let i = -r - 1; i <= r + 1; i++) {
            if (i * i + j * j * 1.4 <= (r + 0.6) * (r + 0.6)) c.set(x + i, y + j, v, d);
          }
        }
      },
    };
    return c;
  }
  const pass = v => v === FLOOR || v === SPEC;
  function comps(c) {
    // label connected passable areas (hazards count as blocked: there is always a safe way)
    const { w, h, t } = c;
    const L = new Int16Array(w * h).fill(-1);
    const sizes = [];
    for (let s = 0; s < w * h; s++) {
      if (L[s] >= 0 || !pass(t[s])) continue;
      const id = sizes.length;
      const q = [s];
      L[s] = id;
      for (let i = 0; i < q.length; i++) {
        const x = q[i] % w;
        const y = (q[i] / w) | 0;
        for (let d = 0; d < 4; d++) {
          const X = x + DX[d];
          const Y = y + DY[d];
          const k = Y * w + X;
          if (X < 0 || Y < 0 || X >= w || Y >= h || L[k] >= 0 || !pass(t[k])) continue;
          L[k] = id;
          q.push(k);
        }
      }
      sizes.push(q.length);
    }
    return { L, sizes };
  }
  function join(c) {
    // carve until everything passable is one area
    const { w, h } = c;
    for (let g = 0; g < 40; g++) {
      const { L, sizes } = comps(c);
      if (sizes.length < 2) return;
      let main = 0;
      sizes.forEach((s, i) => {
        if (s > sizes[main]) main = i;
      });
      const src = L.findIndex(v => v >= 0 && v !== main);
      const id = L[src];
      const prev = new Int32Array(w * h).fill(-2);
      const q = [];
      L.forEach((v, i) => {
        if (v === id) {
          q.push(i);
          prev[i] = -1;
        }
      });
      for (let i = 0, end = false; i < q.length && !end; i++) {
        const x = q[i] % w;
        const y = (q[i] / w) | 0;
        for (let d = 0; d < 4; d++) {
          const X = x + DX[d];
          const Y = y + DY[d];
          const k = Y * w + X;
          if (X < 0 || Y < 0 || X >= w || Y >= h || prev[k] !== -2) continue;
          prev[k] = q[i];
          if (L[k] === main) {
            for (let p = q[i]; p >= 0 && L[p] !== id; p = prev[p]) {
              c.set(p % w, (p / w) | 0, FLOOR);
              if (d % 2) {
                c.set((p % w) + 1, (p / w) | 0, FLOOR);
              } else {
                c.set(p % w, ((p / w) | 0) + 1, FLOOR);
              }
            }
            end = true;
            break;
          }
          q.push(k);
        }
      }
    }
  }
  const thin = c => {
    for (let y = 0; y < c.h; y++) {
      for (let x = 0; x < c.w; x++) {
        if (c.get(x, y) === WALL && y > 0 && y < c.h - 1 && c.get(x, y - 1) !== WALL && c.get(x, y + 1) !== WALL) {
          c.set(x, y, LOW);
        }
      }
    }
  };
  function mouths(c, r) {
    for (const d of r.doors) {
      const x = d.x - r.x;
      const y = d.y - r.y;
      if (d.dir === 0) {
        c.rect(c.w - 3, y - 1, 3, 4, FLOOR);
      } else if (d.dir === 2) {
        c.rect(0, y - 1, 3, 4, FLOOR);
      } else if (d.dir === 1) {
        c.rect(x - 1, c.h - 3, 4, 3, FLOOR);
      } else {
        c.rect(x - 1, 0, 4, 3, FLOOR);
      }
    }
  }

  function furnish(r, R, hs, dirs, used, theme) {
    const c = inside(R, r.w, r.h, hs, dirs);
    if (r.type === 'combat' || r.type === 'elite') {
      const names = Object.keys(LAY).filter(
        k =>
          (LAY[k].theme
            ? LAY[k].theme === theme && (r.type !== 'elite' || LAY[k].elite)
            : r.type !== 'elite' || ELITE_LAY.includes(k)) &&
          (!LAY[k].need || hs[LAY[k].need] > 0),
      );
      const W = k => {
        const L = LAY[k];
        return L.w * (L.need ? 0.15 + 1.5 * hs[L.need] : 0.75) * (used[k] ? 0.02 : 1);
      };
      const k = (r.data.sig && names.find(q => LAY[q].theme)) || R.weighted(names, W);
      used[k] = 1;
      r.data.layout = k;
      LAY[k].f(c);
      // garnish
      const open = () => [R.i(3, r.w - 4), R.i(3, r.h - 4)];
      if (LAY[k].need !== 'haz' && R.chance(hs.haz * 0.7)) {
        for (let i = R.i(1, 3); i > 0; i--) {
          const [x, y] = open();
          for (let j = -1; j < 2; j++) {
            for (let q = -1; q < 2; q++) {
              if (c.get(x + q, y + j) === FLOOR && R.chance(0.75)) c.set(x + q, y + j, HAZ);
            }
          }
        }
      }
      if (LAY[k].need !== 'spec' && R.chance(hs.spec * 0.7)) {
        const v = R.chance(0.5);
        const d = R.i(0, 1) * 2 + (v ? 1 : 0);
        const p = v ? R.i(3, r.w - 5) : R.i(3, r.h - 5);
        for (let i = 1; i < (v ? r.h : r.w) - 1; i++) {
          for (let j = 0; j < 2; j++) {
            const x = v ? p + j : i;
            const y = v ? i : p + j;
            if (c.get(x, y) === FLOOR) c.set(x, y, SPEC, d);
          }
        }
      }
      if (LAY[k].need !== 'low' && R.chance(hs.low * 0.6)) {
        for (let i = R.i(2, 5); i > 0; i--) {
          const [x, y] = open();
          if (c.get(x, y) === FLOOR) c.set(x, y, LOW);
        }
      }
      if (LAY[k].need !== 'pit' && R.chance(hs.pit * 0.35)) {
        const [x, y] = open();
        for (let j = 0; j < 2; j++) {
          for (let q = 0; q < 3; q++) {
            if (c.get(x + q, y + j) === FLOOR && x + q < r.w - 2 && y + j < r.h - 2) c.set(x + q, y + j, PIT);
          }
        }
      }
      if (G.biomePrep) G.biomePrep(c, r, theme, R);
      r.data.marks = c.marks;
    } else if (r.type === 'miniboss') {
      if (R.chance(0.5)) {
        c.s4(4, 3, 2, 2, WALL);
      } else {
        c.s4(0, 0, 3, 2, WALL);
      }
    } else if (r.type === 'boss') {
      c.s4(0, 0, 3, 2, WALL);
    } else if (r.type === 'start') {
      if (R.chance(0.6)) {
        c.s4(0, 0, 2, 2, WALL);
      } else {
        c.s4(3, 2, 1, 2, WALL);
      }
    } else if (r.type === 'treasure' || r.type === 'shrine' || r.type === 'rest') {
      if (R.chance(0.7)) c.s4(0, 0, R.i(1, 2), 2, WALL);
    } else if (r.type === 'supersecret') c.s4(0, 0, 1, 1, WALL);
    if (r.type !== 'puzzle') {
      thin(c);
      mouths(c, r);
      join(c);
      thin(c);
    }
    return c;
  }

  // ---------- floor plan ----------
  function overlap(a, b, mx, my) {
    return a.x < b.x + b.w + mx && b.x < a.x + a.w + mx && a.y < b.y + b.h + my && b.y < a.y + a.h + my;
  }
  function plan(n, R, theme, puzzleSize) {
    const rooms = [];
    const roomB = new Uint8Array(SZ * SZ);
    const corrB = new Uint8Array(SZ * SZ);
    const corr = new Uint8Array(SZ * SZ);
    const at = (x, y) => y * SZ + x;
    const fit = (x, y, w, h) => x >= 4 && y >= 5 && x + w <= SZ - 4 && y + h <= SZ - 4;
    const add = (type, x, y, w, h, depth) => {
      const r = { id: rooms.length, type, x, y, w, h, doors: [], state: 'idle', depth, data: {} };
      rooms.push(r);
      for (let j = y - 2; j < y + h + 2; j++) {
        for (let i = x - 1; i <= x + w; i++) roomB[at(i, j)] = 1;
      }
      return r;
    };
    const clearOf = (x, y, w, h) => {
      for (let j = y - 3; j < y + h + 3; j++) {
        for (let i = x - 2; i < x + w + 2; i++) {
          if (corr[at(i, j)]) return false;
        }
      }
      return true;
    };
    const size = t =>
      ({
        start: () => [15, 11],
        combat: () => [R.i(18, 26), R.i(13, 17)],
        elite: () => [R.i(22, 26), R.i(14, 17)],
        miniboss: () => [24, 16],
        boss: () => [28, 20],
        treasure: () => [13, 9],
        shop: () => [17, 11],
        shrine: () => [13, 9],
        rest: () => [13, 9],
        secret: () => [R.i(7, 9), R.i(5, 7)],
        supersecret: () => [7, 6],
        puzzle: () => puzzleSize(rooms.filter(r => r.type === 'puzzle').length),
      })[t]();
    const doorSpot = (r, dir, want) => {
      // position along the side; at least 2 from the corner and 5 from other doors
      const v = dir % 2 === 0;
      const lo = (v ? r.y : r.x) + 2;
      const hi = (v ? r.y + r.h : r.x + r.w) - 4;
      const ok = p => p >= lo && p <= hi && !r.doors.some(d => d.dir === dir && Math.abs((v ? d.y : d.x) - p) < 5);
      if (want != null) return ok(want) ? want : null;
      for (let i = 0; i < 12; i++) {
        const p = R.i(lo, hi);
        if (ok(p)) return p;
      }
      return null;
    };
    const mkDoor = (r, dir, p) =>
      dir === 0
        ? { x: r.x + r.w, y: p, dir }
        : dir === 2
          ? { x: r.x - 1, y: p, dir }
          : dir === 1
            ? { x: p, y: r.y + r.h, dir }
            : { x: p, y: r.y - 1, dir };
    const mouth = d =>
      d.dir === 0 ? [d.x + 1, d.y] : d.dir === 2 ? [d.x - 2, d.y] : d.dir === 1 ? [d.x, d.y + 2] : [d.x, d.y - 3];
    const stub = d =>
      d.dir % 2 === 0
        ? [
            [d.x, d.y],
            [d.x, d.y + 1],
          ]
        : [0, DY[d.dir]].flatMap(k => [
            [d.x, d.y + k],
            [d.x + 1, d.y + k],
          ]);
    const free = (x, y) => {
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const X = x + i;
          const Y = y + j;
          if (X < 2 || Y < 3 || X >= SZ - 2 || Y >= SZ - 2 || roomB[at(X, Y)] || corrB[at(X, Y)]) {
            return false;
          }
        }
      }
      return true;
    };
    function route(a, b, maxLen) {
      // 2x2 brush, A* with turn penalty
      const [sx, sy] = mouth(a);
      const [gx, gy] = mouth(b);
      if (!free(sx, sy) || !free(gx, gy)) return null;
      for (const [x, y] of [...stub(a), ...stub(b)]) {
        if (corrB[at(x, y)]) return null;
      }
      const x0 = Math.min(sx, gx) - 12;
      const x1 = Math.max(sx, gx) + 12;
      const y0 = Math.min(sy, gy) - 12;
      const y1 = Math.max(sy, gy) + 12;
      const best = new Map();
      const heap = [];
      const from = new Map();
      const push = (f, g, x, y, d, k) => {
        let i = heap.length;
        heap.push([f, g, x, y, d, k]);
        while (i) {
          const p = (i - 1) >> 1;
          if (heap[p][0] <= heap[i][0]) break;
          [heap[p], heap[i]] = [heap[i], heap[p]];
          i = p;
        }
      };
      const pop = () => {
        const top = heap[0];
        const l = heap.pop();
        if (heap.length) {
          heap[0] = l;
          let i = 0;
          for (;;) {
            let c = i * 2 + 1;
            if (c >= heap.length) break;
            if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
            if (heap[i][0] <= heap[c][0]) break;
            [heap[c], heap[i]] = [heap[i], heap[c]];
            i = c;
          }
        }
        return top;
      };
      const key = (x, y, d) => (y * SZ + x) * 4 + d;
      const k0 = key(sx, sy, a.dir);
      best.set(k0, 0);
      push(0, 0, sx, sy, a.dir, k0);
      while (heap.length) {
        const [, g, x, y, d, k] = pop();
        if (g > best.get(k)) continue;
        if (x === gx && y === gy) {
          const path = [];
          for (let q = k; q !== undefined; q = from.get(q)) {
            const c = q >> 2;
            path.push([c % SZ, (c / SZ) | 0]);
          }
          return path;
        }
        for (let e = 0; e < 4; e++) {
          if (e === (d + 2) % 4) continue;
          const X = x + DX[e];
          const Y = y + DY[e];
          if (X < x0 || X > x1 || Y < y0 || Y > y1 || !free(X, Y)) continue;
          const G2 = g + 1 + (e !== d ? 4 : 0);
          if (G2 > maxLen) continue;
          const K = key(X, Y, e);
          if (best.has(K) && best.get(K) <= G2) continue;
          best.set(K, G2);
          from.set(K, k);
          push(G2 + Math.abs(X - gx) + Math.abs(Y - gy), G2, X, Y, e, K);
        }
      }
      return null;
    }
    const corridors = [];
    function link(a, b, da, db, path) {
      a.doors.push({ ...da, to: b.id });
      b.doors.push({ ...db, to: a.id });
      const cells = new Set();
      for (const [x, y] of path) {
        for (let j = 0; j < 2; j++) {
          for (let i = 0; i < 2; i++) cells.add(at(x + i, y + j));
        }
      }
      for (const [x, y] of [...stub(da), ...stub(db)]) cells.add(at(x, y));
      corridors.push(cells);
      for (const c of cells) {
        corr[c] = 1;
        const x = c % SZ;
        const y = (c / SZ) | 0;
        for (let j = -2; j < 3; j++) {
          for (let i = -1; i < 2; i++) corrB[at(x + i, y + j)] = 1;
        }
      }
    }
    function connect(a, b, dir, maxLen, tries = 5) {
      const v = dir % 2 === 0;
      const back = (dir + 2) % 4;
      for (let t = 0; t < tries; t++) {
        const p = doorSpot(a, dir);
        if (p == null) return false;
        let q = t < 3 && R.chance(0.75) ? doorSpot(b, back, p) : null;
        if (q == null) q = doorSpot(b, back);
        if (q == null) return false;
        const da = mkDoor(a, dir, p);
        const db = mkDoor(b, back, q);
        const path = route(da, db, maxLen);
        if (path) {
          link(a, b, da, db, path);
          return true;
        }
      }
      return false;
    }
    function grow(type, parents, dirBias) {
      for (let t = 0; t < 26; t++) {
        const p = R.pick(parents);
        const [w, h] = size(type);
        const dir = dirBias != null && R.chance(0.5) ? dirBias : R.i(0, 3);
        let x, y;
        if (dir % 2 === 0) {
          const g = R.i(4, 8);
          x = dir === 0 ? p.x + p.w + g : p.x - g - w;
          y = p.y + R.i(5 - h, p.h - 5);
        } else {
          const g = R.i(6, 9);
          y = dir === 1 ? p.y + p.h + g : p.y - g - h;
          x = p.x + R.i(6 - w, p.w - 6);
        }
        const q = { x, y, w, h };
        if (!fit(x, y, w, h) || rooms.some(o => overlap(q, o, 3, 5)) || !clearOf(x, y, w, h)) continue;
        // tentatively add; undo if no corridor fits
        const keep = roomB.slice();
        const r = add(type, x, y, w, h, p.depth + 1);
        if (connect(p, r, dir, 34)) return r;
        rooms.pop();
        roomB.set(keep);
      }
      return null;
    }
    // composition
    const combats = 5 + (n >= 3 ? 1 : 0) + (R.chance(n * 0.2) ? 1 : 0);
    const elites = 1 + (R.chance((n - 1) * 0.3) ? 1 : 0);
    const puzzles = 1 + (R.chance(0.35 + n * 0.1) ? 1 : 0);
    const mini = R.chance(0.3 + n * 0.08) ? 1 : 0;
    const mainN = 4 + (n >= 2 ? 1 : 0);
    const main = ['combat', 'combat', ...(R.chance(0.5) ? ['elite', 'combat'] : ['combat', 'elite'])];
    while (main.length < mainN) main.splice(2, 0, 'combat');
    if (mini) {
      if (main[main.length - 1] === 'elite') {
        main.push('miniboss');
      } else {
        main[main.length - 1] = 'miniboss';
      }
    }
    const side = [];
    for (let i = main.filter(t => t === 'combat').length; i < combats; i++) side.push('combat');
    for (let i = 1; i < elites; i++) side.push('elite');
    for (let i = 0; i < puzzles; i++) side.push('puzzle');
    const special = ['treasure', 'shop', R.chance(0.65) ? 'shrine' : 'rest'];
    const [sw, sh] = size('start');
    const sx = R.i(30, SZ - 45);
    const sy = R.i(30, SZ - 41);
    const start = add('start', sx, sy, sw, sh, 0);
    let cur = start;
    const bias = R.i(0, 3);
    for (const t of main) {
      cur = grow(t, [cur], bias);
      if (!cur) return null;
    }
    const boss = grow('boss', [cur], bias);
    if (!boss) return null;
    const cap = boss.depth - 2;
    for (const t of side) {
      if (
        !grow(
          t,
          rooms.filter(r => r.depth <= cap && (FIGHT[r.type] || (r === start && r.doors.length < 2))),
        )
      ) {
        return null;
      }
    }
    for (const t of special) {
      if (
        !grow(
          t,
          rooms.filter(r => r.depth >= 1 && r.depth <= cap && (r.type === 'combat' || r.type === 'elite')),
        )
      ) {
        return null;
      }
    }
    // loops: shortcuts that never make the boss closer than anything else
    const depths = () => {
      rooms.forEach(r => (r.depth = -1));
      start.depth = 0;
      const q = [start];
      for (const r of q) {
        for (const d of r.doors) {
          if (rooms[d.to].depth < 0) {
            rooms[d.to].depth = r.depth + 1;
            q.push(rooms[d.to]);
          }
        }
      }
      return Math.max(...rooms.map(r => r.depth));
    };
    const pairs = [];
    for (const a of rooms) {
      for (const b of rooms) {
        if (
          a.id < b.id &&
          (a.type === 'combat' || a.type === 'elite' || a.type === 'puzzle') &&
          (b.type === 'combat' || b.type === 'elite' || b.type === 'puzzle') &&
          !a.doors.some(d => d.to === b.id)
        ) {
          pairs.push([a, b]);
        }
      }
    }
    let loops = R.i(1, 2) + (n > 2 ? 1 : 0);
    for (const [a, b] of R.shuffle(pairs)) {
      if (!loops) break;
      const gx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w);
      const gy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
      let dir = null;
      if (gx >= 4 && gx < 22 && gy < 4) {
        dir = b.x > a.x ? 0 : 2;
      } else if (gy >= 6 && gy < 22 && gx < 4) dir = b.y > a.y ? 1 : 3;
      if (dir == null) continue; // would it spoil the boss distance?
      a.doors.push({ to: b.id, dir: 9 });
      b.doors.push({ to: a.id, dir: 9 });
      const mx = depths();
      const bad = boss.depth < mx || boss.depth < 4;
      a.doors.pop();
      b.doors.pop();
      if (bad) continue;
      if (connect(a, b, dir, 46, 4)) loops--;
    }
    if (depths() > boss.depth) return null;
    // secrets
    const cracks = [];
    const hide = (type, hosts, tile) => {
      for (let t = 0; t < 90; t++) {
        const p = R.pick(hosts);
        const [w, h] = size(type);
        const dir = R.i(0, 3);
        const v = dir % 2 === 0;
        const s = doorSpot(p, dir);
        if (s == null) continue;
        const g = 2;
        let x, y;
        if (v) {
          x = dir === 0 ? p.x + p.w + g : p.x - g - w;
          y = s - R.i(1, h - 3);
        } else {
          y = dir === 1 ? p.y + p.h + g : p.y - g - h;
          x = s - R.i(1, w - 3);
        }
        const q = { x, y, w, h };
        if (!fit(x, y, w, h) || rooms.some(o => o !== p && overlap(q, o, 2, 3)) || !clearOf(x, y, w, h)) {
          continue;
        }
        const r = add(type, x, y, w, h, p.depth + 1);
        const a = mkDoor(p, dir, s);
        const b = mkDoor(r, (dir + 2) % 4, s);
        p.doors.push({ ...a, to: r.id, secret: true });
        r.doors.push({ ...b, to: p.id, secret: true });
        for (let k = 0; k < g; k++) {
          for (let i = 0; i < 2; i++) {
            const X = v ? a.x + DX[dir] * k : s + i;
            const Y = v ? s + i : a.y + DY[dir] * k;
            cracks.push([at(X, Y), tile]);
          }
        }
        return r;
      }
      return null;
    };
    const hosts = rooms.filter(r => !['boss', 'puzzle', 'miniboss'].includes(r.type));
    const ns = 1 + (R.chance(0.45) ? 1 : 0);
    let first = null;
    for (let i = 0; i < ns; i++) {
      const s = hide('secret', hosts, T.CRACK);
      if (!s && !first) return null;
      first = first || s;
    }
    if (R.chance(0.35 + n * 0.06)) hide('supersecret', R.chance(0.35) ? [first] : hosts, T.ILLUS);
    return { rooms, corr, cracks, start, boss };
  }

  // ---------- puzzle bag: same order on every machine, no repeats while unused ones remain ----------
  function puzzleBag(run) {
    const ids = Object.keys(G.puzzles || {}).sort();
    if (!ids.length) return null;
    const R = G.rng(run.seed + ':puzzles');
    const bag = [];
    const left = ids.slice();
    while (left.length) {
      const k = R.weighted(left, id => G.puzzles[id].weight || 1);
      left.splice(left.indexOf(k), 1);
      bag.push(k);
    }
    return bag;
  }

  G.generateFloor = ({ n, theme, rng, run }) => {
    const R = rng;
    const bag = puzzleBag(run);
    const ts = theme.tiles || {};
    const h0 = theme.hazardStyle || {};
    const def = (k, v) => (h0[k] == null ? v : h0[k]);
    const hs = {
      haz: ts.haz ? def('haz', 0.3) : 0,
      spec: ts.spec ? def('spec', 0.3) : 0,
      pit: def('pit', 0.3),
      low: def('low', 0.5),
    };
    let floor = null;
    // next two puzzles from the run's bag (start a fresh bag, minus the latest, once every puzzle has been seen)
    let used = (run.usedPuzzles || []).slice();
    const ids = [];
    if (bag) {
      for (let i = 0; i < 2; i++) {
        let id = bag.find(k => !used.includes(k));
        if (!id) {
          used = used.slice(-1);
          id = bag.find(k => !used.includes(k)) || bag[0];
        }
        used.push(id);
        ids.push(id);
      }
    }
    const size = i => {
      const z = ids.length && G.puzzles[ids[i % 2]];
      return [Math.max(17, (z && z.w) || 0), Math.max(11, (z && z.h) || 0)];
    };
    for (let a = 0; a < 400 && !floor; a++) {
      const P = plan(n, R, theme, size);
      if (!P) continue;
      P.rooms.filter(r => r.type === 'puzzle').forEach((r, i) => (r.data.puzzle = ids.length ? ids[i] : null));
      floor = build(n, theme, P, R, hs);
      if (validate(floor).length) floor = null;
    }
    if (!floor) throw new Error('floor generation failed');
    if (bag && run.usedPuzzles) {
      if (floor.rooms.filter(r => r.type === 'puzzle').length < 2) used.pop();
      run.usedPuzzles = used;
    }
    return floor;
  };

  function build(n, theme, P, R, hs) {
    // crop
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = 0;
    let y1 = 0;
    for (let i = 0; i < SZ * SZ; i++) {
      if (P.corr[i]) {
        const x = i % SZ;
        const y = (i / SZ) | 0;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
    for (const r of P.rooms) {
      x0 = Math.min(x0, r.x);
      y0 = Math.min(y0, r.y);
      x1 = Math.max(x1, r.x + r.w);
      y1 = Math.max(y1, r.y + r.h);
    }
    const ox = x0 - 3;
    const oy = y0 - 4;
    const w = x1 - x0 + 7;
    const h = y1 - y0 + 8;
    const tiles = new Uint8Array(w * h);
    const meta = new Uint8Array(w * h);
    const roomAt = new Int16Array(w * h).fill(-1);
    const at = (x, y) => y * w + x;
    const floor = { n, theme, w, h, tiles, meta, roomAt, rooms: P.rooms, start: P.start.id, data: {} };
    for (let i = 0; i < SZ * SZ; i++) {
      if (P.corr[i]) tiles[at((i % SZ) - ox, ((i / SZ) | 0) - oy)] = T.FLOOR;
    }
    const usedL = {};
    const sig = P.rooms.filter(r => r.type === 'combat');
    if (sig.length) R.pick(sig).data.sig = 1;
    for (const r of P.rooms) {
      r.x -= ox;
      r.y -= oy;
      for (const d of r.doors) {
        d.x -= ox;
        d.y -= oy;
      }
    }
    for (const r of P.rooms) {
      const c = furnish(r, R, hs, !!theme.specDir, usedL, theme.id);
      for (let y = 0; y < r.h; y++) {
        for (let x = 0; x < r.w; x++) {
          const k = at(r.x + x, r.y + y);
          tiles[k] = c.t[y * r.w + x];
          meta[k] = c.m[y * r.w + x];
          roomAt[k] = r.id;
        }
      }
      for (const d of r.doors) {
        if (!d.secret) {
          for (const [x, y] of doorTiles(d)) tiles[at(x, y)] = T.DOOR;
        }
      }
    }
    for (const [c, t] of P.cracks) tiles[at((c % SZ) - ox, ((c / SZ) | 0) - oy)] = t;
    const solid = t => t === T.VOID;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const t = tiles[at(x, y)];
        if (t === T.VOID || t === T.WALL) continue;
        for (let j = -2; j < 2; j++) {
          for (let i = -1; i < 2; i++) {
            const X = x + i;
            const Y = y + j;
            if (X >= 0 && Y >= 0 && X < w && Y < h && solid(tiles[at(X, Y)])) tiles[at(X, Y)] = T.WALL;
          }
        }
      }
    }
    for (const r of P.rooms) {
      for (let y = r.y - 2; y <= r.y + r.h; y++) {
        for (let x = r.x - 1; x <= r.x + r.w; x++) {
          if (tiles[at(x, y)] === T.VOID) tiles[at(x, y)] = T.WALL;
        }
      }
    }
    P.rooms[P.start.id].state = 'clear';
    scatter(floor, R);
    if (G.biomeFurnish) {
      for (const r of P.rooms) G.biomeFurnish(floor, r, R);
    }
    variants(floor, R);
    return floor;
  }
  const doorTiles = (G.doorTiles = d =>
    d.dir % 2 === 0
      ? [
          [d.x, d.y],
          [d.x, d.y + 1],
        ]
      : [
          [d.x, d.y],
          [d.x + 1, d.y],
        ]);

  /** props: against walls, never near doors, never splitting the walkable area */
  const N_PROPS = {
    start: [2, 4],
    combat: [4, 8],
    elite: [3, 5],
    treasure: [2, 4],
    shop: [1, 3],
    shrine: [2, 3],
    rest: [2, 4],
    secret: [1, 3],
    miniboss: [2, 4],
  };
  function scatter(f, R) {
    const { w, tiles } = f;
    const at = (x, y) => y * w + x;
    const theme = f.theme.props && f.theme.props.length ? f.theme.props : null;
    for (const r of f.rooms) {
      const P = (r.data.props = []);
      const q = N_PROPS[r.type];
      if (!q) continue;
      const want = R.i(q[0], q[1]);
      const block = new Set();
      const pas = (x, y) =>
        x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h && pass(tiles[at(x, y)]) && !block.has(at(x, y));
      const count = () => {
        let s = -1;
        let tot = 0;
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            if (pas(x, y)) {
              tot++;
              if (s < 0) s = at(x, y);
            }
          }
        }
        if (s < 0) return false;
        const seen = new Set([s]);
        const Q = [s];
        for (const c of Q) {
          for (let d = 0; d < 4; d++) {
            const x = (c % w) + DX[d];
            const y = ((c / w) | 0) + DY[d];
            const k = at(x, y);
            if (pas(x, y) && !seen.has(k)) {
              seen.add(k);
              Q.push(k);
            }
          }
        }
        return Q.length === tot;
      };
      for (let t = 0; t < 70 && P.length < want; t++) {
        const x = R.i(r.x, r.x + r.w - 1);
        const y = R.i(r.y, r.y + r.h - 1);
        const k = at(x, y);
        if (tiles[k] !== T.FLOOR || block.has(k)) continue;
        let wall = 0;
        for (let d = 0; d < 4; d++) {
          if (tiles[at(x + DX[d], y + DY[d])] === T.WALL) wall++;
        }
        if (!wall) continue;
        if (r.doors.some(d => Math.abs(d.x - x) < 5 && Math.abs(d.y - y) < 5)) continue;
        if (
          (r.type === 'treasure' || r.type === 'shop' || r.type === 'shrine' || r.type === 'rest') &&
          y < r.y + r.h - 3 &&
          Math.abs(x - r.x - r.w / 2) < 5
        ) {
          continue;
        }
        if (theme && P.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) === 1) && R.chance(0.5)) continue;
        block.add(k);
        if (!count()) {
          block.delete(k);
          continue;
        }
        const own = !theme || r.type === 'secret' || R.chance(0.45);
        P.push({ type: own ? 'd_pot' : R.weighted(theme).type, x, y, v: own ? R.i(0, 3) : 0 });
      }
    }
  }
  /** a special rule for some combat rooms, each at most once per floor */
  function variants(f, R) {
    const C = R.shuffle(f.rooms.filter(r => r.type === 'combat' && r.depth > 1));
    const V = R.shuffle(['survive', 'brazier', 'dark', 'goldrush', 'horde', 'bombard', 'captain']);
    const k = Math.min(C.length, 2 + (R.chance(0.5) ? 1 : 0));
    for (let i = 0; i < k; i++) C[i].data.variant = V[i];
  }

  /** returns a list of problems (empty = good). Also used by tests. */
  const validate = (G.validateFloor = f => {
    const E = [];
    const { w, h, tiles, rooms } = f;
    const at = (x, y) => y * w + x;
    const ok = t => t === T.FLOOR || t === T.SPEC || t === T.DOOR;
    if (w > 132 || h > 132) E.push('too big');
    const cnt = {};
    rooms.forEach(r => (cnt[r.type] = (cnt[r.type] || 0) + 1));
    for (const [t, a, b] of [
      ['start', 1, 1],
      ['combat', 5, 7],
      ['elite', 1, 2],
      ['puzzle', 1, 2],
      ['treasure', 1, 1],
      ['shop', 1, 1],
      ['boss', 1, 1],
      ['secret', 1, 2],
    ]) {
      if (!((cnt[t] || 0) >= a && (cnt[t] || 0) <= b)) E.push(t + ' count ' + cnt[t]);
    }
    if (!cnt.shrine && !cnt.rest) E.push('no shrine/rest');
    const s = rooms[f.start];
    const c = [s.x + (s.w >> 1), s.y + (s.h >> 1)];
    const seen = new Uint8Array(w * h);
    const Q = [at(...c)];
    seen[Q[0]] = 1;
    for (const k of Q) {
      for (let d = 0; d < 4; d++) {
        const q = k + DX[d] + DY[d] * w;
        if (!seen[q] && ok(tiles[q])) {
          seen[q] = 1;
          Q.push(q);
        }
      }
    }
    for (const r of rooms) {
      const sec = r.type === 'secret' || r.type === 'supersecret';
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          const k = at(x, y);
          if (ok(tiles[k]) && !sec && !seen[k]) {
            E.push('unreachable ' + r.type);
            y = 1e9;
            break;
          }
          if (sec && seen[k]) {
            E.push('leaky ' + r.type);
            y = 1e9;
            break;
          }
        }
      }
      for (const o of rooms) {
        if (o.id > r.id && overlap(r, o, 1, 1)) E.push('overlap');
      }
      if (!r.doors.length) E.push('no doors');
      for (const d of r.doors) {
        for (const [x, y] of doorTiles(d)) {
          if (!d.secret && tiles[at(x, y)] !== T.DOOR) E.push('door tile');
          const ix = tiles[at(x - DX[d.dir], y - DY[d.dir])];
          const out = tiles[at(x + DX[d.dir], y + DY[d.dir])];
          if (!ok(ix)) E.push('door blocked in ' + r.type + ' ' + ix);
          if (!d.secret && !ok(out)) E.push('door blocked out');
          if (r.data.props && r.data.props.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < 2)) {
            E.push('prop at door');
          }
        }
      }
    }
    const clear = (r, m) => {
      const X = r.x + (r.w >> 1);
      const Y = r.y + (r.h >> 1);
      for (let j = -m; j <= m; j++) {
        for (let i = -m; i <= m; i++) {
          if (tiles[at(X + i, Y + j)] !== T.FLOOR) return false;
        }
      }
      return true;
    };
    if (!clear(s, 2)) E.push('start centre');
    const b = rooms.find(r => r.type === 'boss');
    if (b && !clear(b, 6)) E.push('boss centre');
    if (b && rooms.some(r => r.depth > b.depth && !/secret/.test(r.type))) E.push('boss not far');
    for (const r of rooms) {
      if (r.type === 'puzzle') {
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            if (tiles[at(x, y)] !== T.FLOOR) {
              E.push('puzzle not empty');
              y = 1e9;
              break;
            }
          }
        }
      }
    }
    if (G.biomeCheck) E.push(...G.biomeCheck(f));
    return E;
  });

  /** host: place objects for every room (rooms.js supplies G.roomSetup[type]) */
  G.populateFloor = f => {
    for (const r of f.rooms) {
      for (const p of r.data.props || []) {
        const t = G.objTypes[p.type] ? p.type : 'd_pot';
        if (G.objTypes[t]) G.addObj(t, p.x * 16 + 8, p.y * 16 + 8, t === 'd_pot' ? { v: p.v } : {}, r);
      }
      if (G.biomePopulate) G.biomePopulate(r);
      const s = G.roomSetup && G.roomSetup[r.type];
      if (s) {
        try {
          s(r);
        } catch (e) {
          G.err('setup.' + r.type, e);
        }
      }
    }
  };
}
