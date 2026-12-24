// Interface — what is painted behind the menus.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, clamp, calm, seg01, stepShards, H } = shared;

  // ================= menu scene: the shaft, the bridge, the six, and the dead ember =================
  const scene = { key: '', bg: null, em: [], logo: null, sparks: [], motes: [], t: 0 };
  const rgb = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const COOL = ['#07060b', '#0c0917', '#141026', '#1d1838', '#2a2450', '#3b356a', '#565089', '#7d78b0'].map(rgb);
  const WARM = ['#07060b', '#170a14', '#2d101b', '#50191f', '#7f2c20', '#b8481f', '#ee7d2a', '#ffc861'].map(rgb);
  const vn = (x, y, s) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const f = (a, b) => ((((a * 374761393 + b * 668265263 + s * 1442695) ^ (a * b * 1274126177)) >>> 0) % 1000) / 1000;
    const u = x - xi;
    const v = y - yi;
    const q = t => t * t * (3 - 2 * t);
    return G.lerp(G.lerp(f(xi, yi), f(xi + 1, yi), q(u)), G.lerp(f(xi, yi + 1), f(xi + 1, yi + 1), q(u)), q(v));
  };
  const SIL = {
    // six silhouettes, back-lit
    warden: [
      '......###.......',
      '.....#####......',
      '.....#####......',
      '......###.......',
      '....#######.....',
      '.##.########....',
      '####.#######....',
      '####.######.#...',
      '####.######.#...',
      '####.######.....',
      '####.######.....',
      '.##..######.....',
      '.....######.....',
      '.....##.###.....',
      '.....##..##.....',
      '.....##..##.....',
      '.....##..###....',
    ],
    cinderwitch: [
      '.......##.......',
      '......###....o..',
      '......####..ooo.',
      '.....#####...#..',
      '...#########.#..',
      '.....####....#..',
      '.....####....#..',
      '......##.....#..',
      '....#######..#..',
      '....########.#..',
      '....######.###..',
      '....######...#..',
      '...#######...#..',
      '...########..#..',
      '...########..#..',
      '..##########.#..',
      '..##########.#..',
    ],
    falconer: [
      '..............#.',
      '......###....###',
      '.....#####..####',
      '.....#####..###.',
      '......###....#..',
      '....#######.##..',
      '...###########..',
      '...#########....',
      '...#######......',
      '...#######......',
      '...#######......',
      '..########......',
      '..########......',
      '..###.###.......',
      '.###..###.......',
      '......#.##......',
      '.....##.##......',
    ],
    shade: [
      '................',
      '......###.......',
      '.....#####......',
      '....######......',
      '....######......',
      '.....####.......',
      '....#######.....',
      '...########.....',
      '...########.....',
      '..##.#####.#....',
      '..##.#####.##...',
      '.#...#####..#...',
      '.....#####...#..',
      '....######......',
      '....###.##......',
      '....##..##......',
      '...###..##......',
    ],
    tinker: [
      '................',
      '................',
      '..........##.#..',
      '..####.....###..',
      '.######.....#...',
      '.######....##...',
      '..####....##....',
      '.######..##.....',
      '##########......',
      '#########.......',
      '##########......',
      '##########......',
      '.#########......',
      '..#######.......',
      '..##..##........',
      '..##..##........',
      '..##..###.......',
    ],
    chorister: [
      '............#...',
      '.....###...###..',
      '....#####...#...',
      '....#####...#...',
      '.....###...###..',
      '....#####..#.#..',
      '...#######.###..',
      '...###########..',
      '...########.#...',
      '...#######..#...',
      '...#######..#...',
      '...#######......',
      '..########......',
      '..#########.....',
      '..#########.....',
      '.##########.....',
      '.###########....',
    ],
  };
  function buildScene() {
    const w = G.view.w;
    const h = G.view.h;
    const port = h > w * 1.05;
    const S = scene;
    S.key = w + 'x' + h + G.view.scale;
    S.port = port;
    S.cx = port ? Math.round(w / 2) : Math.round(w * 0.7);
    S.half = port ? w * 0.5 : Math.min(w * 0.29, 170);
    S.r = Math.round(port ? Math.min(w * 0.27, h * 0.13) : Math.min(h * 0.27, w * 0.13));
    S.ey = Math.round(port ? h * 0.555 : h * 0.8);
    S.by = Math.round(port ? h * 0.4 : h * 0.46);
    S.bg = G.canvas(w, h);
    const x = S.bg.getContext('2d');
    const im = x.createImageData(w, h);
    const D = im.data;
    const cx = S.cx;
    const hf = S.half;
    const R = S.r;
    for (let y = 0; y < h; y++) {
      for (let X = 0; X < w; X++) {
        const dx = X - cx;
        const u = Math.abs(dx) / hf;
        const sd = dx < 0 ? 1 : 2;
        const yy = y / h;
        let v = 0;
        let wm = 0;
        const eb = Math.max(0, 1 - Math.hypot(dx, (y - S.ey) * 1.05) / (R * 3.1));
        const e1 = 0.5 + vn(y / 26, sd, 3) * 0.16 + vn(y / 7, sd, 4) * 0.05;
        const e2 = 0.72 + vn(y / 30, sd, 7) * 0.2 + (Math.floor(y / 22 + sd * 0.4) % 3 === 0 ? -0.05 : 0);
        const e3 = 1.0 + vn(y / 40, sd, 11) * 0.3 - yy * 0.1;
        const top = Math.pow(Math.max(0, 1 - yy * 1.35), 1.3);
        const beam = Math.max(0, 1 - u / (0.36 + yy * 0.3)) * top;
        if (u < e1) {
          v = 0.06 + beam * 0.52 + top * 0.12;
          const back = vn(X / 9, y / 13, 5);
          v += (back - 0.5) * 0.07;
          const ms = (y - S.by + 14) / (h * 0.085);
          v += Math.exp(-ms * ms) * (0.34 + (vn(X / 14, y / 5, 6) - 0.5) * 0.2) * (1 - u * 0.8);
          wm = eb * eb * 0.72;
        } // open shaft
        else {
          const L = u < e2 ? 0 : u < e3 ? 1 : 2;
          const bh = [7, 9, 12][L];
          const bw = [13, 17, 24][L];
          const row = Math.floor(y / bh);
          const off = ((row % 2) * bw) / 2;
          const ly = y % bh;
          const lx = (((X + off + (sd === 1 ? 5 : 0)) % bw) + bw) % bw;
          const id = vn(Math.floor((X + off) / bw) * 3.7, row * 2.3, 9 + L);
          const edge = L === 0 ? (u - e1) * hf : L === 1 ? (u - e2) * hf : (u - e3) * hf;
          v = [0.2, 0.165, 0.1][L] + top * [0.3, 0.22, 0.15][L] + (id - 0.5) * 0.13;
          if (ly === 0 || lx < 1) {
            v -= 0.13;
          } else if (ly === 1) v += 0.05;
          if (id > 0.86) v -= 0.1;
          if (edge < 2.2) {
            v += 0.16 + top * 0.12;
          } else if ((L === 1 && edge < 5) || (L === 2 && edge < 7)) v -= 0.02;
          const mo = vn(X / 11, y / 6, 21);
          if (ly < 3 && mo > 0.72 && L < 2) v += 0.1;
          v -= yy * [0.12, 0.1, 0.06][L];
          wm = eb * [0.62, 0.5, 0.28][L] * (edge < 2.2 ? 1.6 : ly === 0 || lx < 1 ? 0.4 : 0.9 + (id - 0.5) * 0.5);
        }
        const b = BAY[(y & 3) * 4 + (X & 3)];
        const cl = wm > v * 0.82 ? WARM : COOL;
        const q = clamp(Math.floor((cl === WARM ? wm : clamp(v, 0, 1)) * 7.2 + b * 0.95), 0, 7);
        const c = cl[q];
        const k = (y * w + X) * 4;
        D[k] = c[0];
        D[k + 1] = c[1];
        D[k + 2] = c[2];
        D[k + 3] = 255;
      }
    }

    x.putImageData(im, 0, 0);
    const p = G.pen(x);
    const R1 = G.rng(7);
    // chains hanging into the dark
    const chain = (X, y0, y1, c1, c2) => {
      for (let y = y0; y < y1; y += 7) {
        p(X - 2, y, 1, 4, c1);
        p(X + 1, y, 1, 4, c2);
        p(X - 1, y - 1, 2, 1, c1);
        p(X - 1, y + 4, 2, 1, c2);
        p(X - 1, y + 3, 1, 4, c2);
      }
    };
    chain(cx - Math.round(hf * 0.34), 0, S.ey - Math.round(R * 0.6), '#3b356a', '#1d1838');
    chain(cx + Math.round(hf * 0.37), 0, S.ey - Math.round(R * 0.5), '#3b356a', '#1d1838');
    chain(cx + Math.round(hf * 0.17), 0, S.by - 34, '#2a2450', '#141026');
    // rubble cradle under the ember
    const ry = S.ey + R;
    for (let i = 0; i < 90; i++) {
      const a = R1.range(-1, 1);
      const X = cx + a * R * 1.75;
      const H1 = R1.i(3, 9);
      const Y = ry - R * 0.24 + Math.abs(a) * 4 + R1.range(0, R * 0.55);
      const hot = Math.abs(a) < 0.75 && Y < ry + R * 0.1;
      p(X, Y, R1.i(5, 14), H1, hot ? '#1a0c18' : '#0c0917');
      p(X, Y, R1.i(4, 9), 1, hot ? R1.pick(['#7f2c20', '#50191f', '#2a2450']) : '#1d1838');
    }
    const g0 = Math.round(ry + R * 0.42);
    for (let y = g0; y < h; y++) {
      const k = Math.min(1, (y - g0) / 26);
      for (let X = 0; X < w; X++) {
        if (BAY[(y & 3) * 4 + (X & 3)] < k) {
          x.fillStyle = '#07060b';
          x.fillRect(X, y, 1, 1);
        }
      }
    }
    // bridge
    const bl = Math.round(cx - hf * 1.05);
    const br = Math.round(cx + hf * 1.05);
    const by = S.by;
    for (let X = bl; X < br; X++) {
      const t = (X - cx) / hf;
      const th = 6 + Math.round(t * t * 20 + vn(X / 5, 1, 31) * 3);
      const up = Math.round(-3 * (1 - t * t));
      p(X, by + up, 1, th, '#171230');
      p(X, by + up, 1, 1, vn(X / 3, 2, 32) > 0.3 ? '#7d78b0' : '#565089');
      p(X, by + up + 1, 1, 1, '#3b356a');
      if ((X + 400) % 9 === 0) p(X, by + up + 1, 1, th - 2, '#0c0917');
      if (vn(X / 4, 3, 33) > 0.35) p(X, by + up + th - 1, 1, 1, Math.abs(t) < 0.6 ? '#b8481f' : '#50191f');
      if (Math.abs(t) < 0.5) p(X, by + up + th, 1, 1, '#2d101b');
    }
    for (const X of [cx - hf * 0.86, cx + hf * 0.84]) {
      p(X - 3, by - 24, 7, 24, '#141026');
      p(X - 4, by - 26, 9, 3, '#2a2450');
      p(X - 4, by - 26, 9, 1, '#7d78b0');
      p(X - 3, by - 23, 1, 22, '#3b356a');
    }
    // silhouettes
    const ids = Object.keys(SIL);
    const step = Math.min(24, (hf * 1.3) / 6);
    S.fig = ids.map((id, i) => {
      const c = G.canvas(18, 19);
      const y = c.getContext('2d');
      const rows = SIL[id];
      const at = (a, b) => (rows[b] || '')[a] && rows[b][a] !== '.';
      rows.forEach((r, j) => {
        for (let q = 0; q < 16; q++) {
          if (at(q, j)) {
            const o = r[q] === 'o';
            y.fillStyle = o
              ? '#ee7d2a'
              : !at(q, j - 1)
                ? '#a9a4d8'
                : !at(q, j + 1) && j > 5
                  ? '#b8481f'
                  : !at(q - 1, j)
                    ? '#1d1838'
                    : '#0a0714';
            y.fillRect(q + 1, j + 1, 1, 1);
          }
        }
      });
      const X = Math.round(cx + (i - 2.5) * step);
      const t = (X - cx) / hf;
      return { c, x: X - 8, y: by - 18 + Math.round(-3 * (1 - t * t)), id };
    });
    // ember: a cracked sphere, crust plates from a voronoi, a few pulse levels
    const n = 34;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.acos(1 - (2 * (i + 0.5)) / n);
      const b = Math.PI * (1 + Math.sqrt(5)) * i;
      pts.push([
        Math.sin(a) * Math.cos(b) + R1.range(-0.18, 0.18),
        Math.cos(a) + R1.range(-0.18, 0.18),
        Math.sin(a) * Math.sin(b),
      ]);
    }
    const z = R * 2 + 2;
    const dat = [];
    for (let y = 0; y < z; y++) {
      for (let X = 0; X < z; X++) {
        const a = (X - R - 0.5) / R;
        const b = (y - R - 0.5) / R;
        const q = a * a + b * b;
        if (q > 1) {
          dat.push(null);
          continue;
        }
        const c = Math.sqrt(1 - q);
        let d1 = 9;
        let d2 = 9;
        let id = 0;
        for (let i = 0; i < n; i++) {
          const P = pts[i];
          const d = (P[0] - a) ** 2 + (P[1] - b) ** 2 + (P[2] - c) ** 2;
          if (d < d1) {
            d2 = d1;
            d1 = d;
            id = i;
          } else if (d < d2) d2 = d;
        }
        dat.push([a, b, c, Math.sqrt(d2) - Math.sqrt(d1), id, vn(X / 4, y / 4, 41)]);
      }
    }
    S.em = [];
    for (let f = 0; f < 7; f++) {
      const c = G.canvas(z, z);
      const y = c.getContext('2d');
      const m = y.createImageData(z, z);
      const pw = f / 6;
      dat.forEach((d, i) => {
        if (!d) return;
        const [a, b, cc, e, id, no] = d;
        const X = i % z;
        const Y = (i / z) | 0;
        const bb = BAY[(Y & 3) * 4 + (X & 3)];
        const deep = 0.5 + 0.5 * Math.sin(id * 2.4);
        const cw = 0.05 + 0.055 * deep;
        const heat =
          e < cw
            ? (1 - e / cw) * (0.42 + pw * 0.5) * (0.55 + 0.5 * deep) * (0.5 + 0.5 * cc) + 0.12
            : e < cw * 2.2
              ? 0.1 + pw * 0.12
              : 0;
        let cl, v;
        if (heat > 0.11) {
          cl = WARM;
          v = heat;
        } else {
          const li = -b * 0.55 - a * 0.25 + cc * 0.28;
          cl = COOL;
          v = 0.1 + Math.max(0, li) * 0.5 + (no - 0.5) * 0.13 + (e < cw * 3.4 ? 0.05 : 0);
          if (b > 0.35 && e > cw * 2) {
            const u2 = (b - 0.35) * 0.5;
            if (u2 * (0.6 + pw * 0.5) > v * 0.6) {
              cl = WARM;
              v = u2 * (0.7 + pw * 0.5);
            }
          }
        }
        const c1 = cl[clamp(Math.floor(v * 7.2 + bb * 0.9), 0, 7)];
        const k = i * 4;
        m.data[k] = c1[0];
        m.data[k + 1] = c1[1];
        m.data[k + 2] = c1[2];
        m.data[k + 3] = 255;
      });
      y.putImageData(m, 0, 0);
      S.em.push(c);
    }
    // glow disc, dithered
    const gr = Math.round(R * 1.9);
    S.gl = G.canvas(gr * 2, gr * 2);
    const gx = S.gl.getContext('2d');
    gx.fillStyle = '#c4431f';
    for (let y = 0; y < gr * 2; y++) {
      for (let X = 0; X < gr * 2; X++) {
        const d = Math.hypot(X - gr, y - gr) / gr;
        if ((1 - d) * 0.55 > BAY[(y & 3) * 4 + (X & 3)]) gx.fillRect(X, y, 1, 1);
      }
    }
    // logo: two words gouged out of the wall, climbing to the right; one letter is on its way out
    {
      const F = G.wood;
      const maxW = port ? w - 14 : w * 0.47;
      const maxH = port ? h * 0.27 : h * 0.37;
      F.build();
      let k2 = 5;
      let k1 = 4;
      while (k2 > 1 && (F.width('DEEP', k2) > maxW || F.width('EMBER', k1) > maxW || 17 * (k1 + k2) + 12 > maxH)) {
        if (k1 >= k2) {
          k1--;
        } else {
          k2--;
        }
        if (k1 < 1) k1 = 1;
      }
      const gap = 5;
      const LW = Math.max(F.width('EMBER', k1), F.width('DEEP', k2)) + 14;
      const slope = -0.085;
      const up = Math.ceil(LW * -slope);
      const LH = 17 * (k1 + k2) + gap + 22;
      const flat = [0, 1].map(() => G.canvas(LW, LH));
      const R2 = G.rng('logo');
      const line = (str, y0, k, off0, die) => {
        let X = off0;
        [...str].forEach((ch, i) => {
          const g = F.get(ch, i);
          const gw = g.w * k;
          const gh = 24 * k;
          const m = new Uint8Array((gw + 2) * (gh + 2));
          const at = (a, b) => a >= 0 && b >= 0 && a < gw && b < gh && m[b * (gw + 2) + a];
          for (let b = 0; b < gh; b++) {
            for (let a = 0; a < gw; a++) {
              if ((g.rows[(b / k) | 0] || '')[(a / k) | 0] === '#') m[b * (gw + 2) + a] = 1;
            }
          }
          const M2 = m.slice();
          for (let b = 0; b < gh; b++) {
            for (let a = 0; a < gw; a++) {
              if (at(a, b)) {
                const ed = !at(a - 1, b) || !at(a + 1, b) || !at(a, b - 1) || !at(a, b + 1);
                if (ed && vn((X + a) / 2.2, (y0 + b) / 2.2, 91) > 0.7) M2[b * (gw + 2) + a] = 0;
              }
            }
          }
          m.set(M2);
          for (const [cv, live] of [
            [flat[0], i !== die],
            [flat[1], true],
          ]) {
            if (cv === flat[1] && i !== die) continue;
            const q = cv.getContext('2d');
            const dot = (a, b, c) => {
              q.fillStyle = c;
              q.fillRect(X + a, y0 + b, 1, 1);
            };
            for (let b = 0; b < gh; b++) {
              for (let a = 0; a < gw; a++) {
                if (at(a, b)) {
                  for (let j = -2; j <= 5; j++) {
                    for (let e = -2; e <= 2; e++) {
                      if (Math.abs(e) + Math.max(0, Math.abs(j - 1.5) - 2) < 3 && !at(a + e, b + j)) {
                        q.fillStyle = '#07060b';
                        q.fillRect(X + a + e, y0 + b + j, 1, 1);
                      }
                    }
                  }
                }
              }
            }
            for (let b = 0; b < gh; b++) {
              for (let a = 0; a < gw; a++) {
                if (at(a, b)) {
                  for (let j = 1; j <= 3; j++) {
                    if (!at(a, b + j)) {
                      dot(
                        a,
                        b + j,
                        live ? ['', '#8f3420', '#50191f', '#2d101b'][j] : ['', '#1d1838', '#141026', '#0c0917'][j],
                      );
                    }
                  }
                }
              }
            }
            const HOT = ['#fff0c0', '#ffd98a', '#ffb84a', '#f58a2c', '#dc6424', '#b8481f', '#8f3420'];
            const COLD = ['#8a83bf', '#6a639f', '#4a4478', '#3b356a', '#2a2450', '#1d1838', '#141026'];
            for (let b = 0; b < gh; b++) {
              for (let a = 0; a < gw; a++) {
                if (at(a, b)) {
                  let v = ((b - 2 * k) / (17 * k)) * 5.6 + (vn((X + a) / 7, (y0 + b) / 5, 51) - 0.5) * 2.2;
                  if (!at(a, b - 1) || !at(a - 1, b)) {
                    v -= 1.8;
                  } else if (!at(a, b + 1) || !at(a + 1, b)) v += 1.8;
                  const cr = Math.abs(vn((X + a) / 11, (y0 + b) / 13, 61) - 0.5) < 0.028;
                  const gr = vn((X + a) / 9, (y0 + b) / 1.3, 77) > 0.86;
                  dot(
                    a,
                    b,
                    cr
                      ? live
                        ? '#6a2320'
                        : '#07060b'
                      : (live ? HOT : COLD)[clamp(Math.floor(v + (gr ? 1 : 0) + BAY[(b & 3) * 4 + (a & 3)]), 0, 6)],
                  );
                }
              }
            }
          }
          X += (g.w + 1) * k;
        });
      };
      line('EMBER', 2, k1, 4, -1);
      line('DEEP', 17 * k1 + gap, k2, Math.max(4, Math.round(port ? LW - F.width('DEEP', k2) - 8 : 14)), 2);
      const tilt = im => {
        const o = G.canvas(LW, LH + up + 2);
        for (let i = 0; i < LW; i++) {
          o.getContext('2d').drawImage(im, i, 0, 1, LH, i, Math.round(up + i * slope), 1, LH);
        }
        return o;
      };
      S.logo = tilt(flat[0]);
      S.logoHot = tilt(flat[1]);
      S.lx = port ? Math.round((w - LW) / 2) : Math.round(Math.max(8, w * 0.04));
      S.ly = port ? Math.round(h * 0.035) : Math.round(Math.max(4, h * 0.035));
      var HH = LH + up - 24;
    }
    S.sparks = [];
    S.motes = Array.from({ length: 26 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.3 + Math.random(),
      p: Math.random() * 6,
    }));
    document.documentElement.style.setProperty(
      '--logo-b',
      Math.round(((S.ly + HH + 20) * G.view.scale) / ui.zoom()) + 'px',
    );
    document.documentElement.style.setProperty(
      '--menu-top',
      Math.round(((S.ey + S.r + 8) * G.view.scale) / ui.zoom()) + 'px',
    );
    if (shared.dom) shared.dom.classList.toggle('land', !port);
  }
  ui.drawMenu = (c, dt) => {
    drawMenu0(c, dt);
    stepShards(c, dt);
  };
  const drawMenu0 = (c, dt) => {
    if (shared.atHome) {
      const V = G.view;
      if (H.bloomK !== shared.atHome) {
        H.bloomK = shared.atHome;
        H.bloom = 0;
      }
      if (!shared.T.men().length) shared.crowd();
      shared.T.step(Math.min(dt, 0.05), ui.walking());
      if (G.online()) {
        const d = shared.T.packet(!ui.walking());
        if (d) G.net.here(d);
      }
      shared.T.draw(c, dt, { dim: shared.cur === 'home' ? 0 : 0.66, talk: !!shared.talk });
      shared.actBtn();
      H.bloom += dt;
      const k = seg01(H.bloom, 0.05, 1.5);
      if (k < 1) {
        const [hx2, hy2] = shared.T.hearthAt();
        const R = Math.pow(k, 1.7) * Math.hypot(V.w, V.h) + 4;
        if (calm()) {
          c.globalAlpha = 1 - k;
          c.fillStyle = '#07060b';
          c.fillRect(0, 0, V.w, V.h);
        } else {
          for (const [m, a] of [
            [1.7, 0.5],
            [1.35, 0.5],
            [1, 0.9],
          ]) {
            c.globalAlpha = a * (1 - k * k);
            c.fillStyle = '#07060b';
            c.beginPath();
            c.rect(0, 0, V.w, V.h);
            c.moveTo(hx2 + R * m, hy2);
            c.arc(hx2, hy2, R * m, 0, 6.29, true);
            c.fill('evenodd');
          }
        }
        c.globalAlpha = 1;
      }
      return;
    }
    H.bloomK = false;
    const S = scene;
    const V = G.view;
    if (S.key !== V.w + 'x' + V.h + V.scale) buildScene();
    S.t += dt;
    H.ph += dt;
    const t = S.t;
    const beat = Math.max(0, Math.sin(t * 1.55)) ** 3 * 0.8 + Math.max(0, Math.sin(t * 1.55 - 0.7)) ** 6 * 0.45;
    const titled = shared.cur === 'title';
    c.drawImage(S.bg, 0, 0);
    c.globalAlpha = 0.1 + beat * 0.2;
    c.drawImage(S.gl, S.cx - S.gl.width / 2, S.ey - S.gl.height / 2);
    c.globalAlpha = 1;
    c.drawImage(S.em[clamp(Math.round(beat * 5.4 + Math.sin(t * 7) * 0.3), 0, 6)], S.cx - S.r - 1, S.ey - S.r - 1);
    for (const m of S.motes) {
      m.y += dt * 0.018 * m.s;
      if (m.y > 0.62) {
        m.y = 0;
        m.x = Math.random();
      }
      c.globalAlpha = 0.25 + 0.3 * Math.sin(t * 1.3 + m.p);
      if (c.globalAlpha > 0.06) {
        c.fillStyle = '#a9a4d8';
        c.fillRect(
          Math.round(S.cx + (m.x - 0.5) * S.half * 0.8 + Math.sin(t * 0.4 + m.p) * 5),
          Math.round(m.y * V.h),
          1,
          1,
        );
      }
    }
    c.globalAlpha = 1;
    if (Math.random() < dt * (3 + beat * 16)) {
      S.sparks.push({
        x: S.cx + (Math.random() - 0.5) * S.r * 1.5,
        y: S.ey - S.r * 0.55 + Math.random() * 10,
        v: 9 + Math.random() * 20,
        t: 0,
        l: 2 + Math.random() * 3,
        p: Math.random() * 6,
      });
    }
    S.sparks = S.sparks.filter(s => (s.t += dt) < s.l);
    for (const s of S.sparks) {
      const k = s.t / s.l;
      c.fillStyle = k < 0.3 ? '#ffc861' : k < 0.6 ? '#ee7d2a' : '#7f2c20';
      c.fillRect(Math.round(s.x + Math.sin(s.t * 2 + s.p) * 5), Math.round(s.y - s.v * s.t), k < 0.15 ? 2 : 1, 1);
    }
    S.fig.forEach((f, i) => {
      const br = Math.sin(t * 1.4 + i * 1.9) > 0.55 ? 1 : 0;
      c.drawImage(f.c, 0, 0, 18, 9, f.x, f.y + br, 18, 9);
      c.drawImage(f.c, 0, 9, 18, 10, f.x, f.y + 9, 18, 10);
      if (f.id === 'cinderwitch') {
        c.fillStyle = Math.sin(t * 13) > 0 ? '#ffc861' : '#ee7d2a';
        c.fillRect(f.x + 14, f.y + 2 + br, 1, 2);
      }
    });
    if (titled) {
      c.drawImage(S.logo, S.lx, S.ly);
      const g = Math.sin(t * 1.1) + Math.sin(t * 2.7) * 0.6 + Math.sin(t * 23) * 0.35;
      c.globalAlpha = calm() ? 0.5 : g > 0.1 ? 0.95 : g > -0.5 ? 0.55 : g > -0.9 ? 0.2 : 0;
      c.drawImage(S.logoHot, S.lx, S.ly);
      c.globalAlpha = 1;
    } else {
      c.fillStyle = 'rgba(9,6,20,.62)';
      c.fillRect(0, 0, V.w, V.h);
    }
  };

  // used by the other files of this group
  Object.assign(shared, { rgb, BAY, vn });
}
