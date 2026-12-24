// node tools/similarity.mjs --feat f.json [--ids a,b] [--part 0/2] [--root dir] — renders each track in a fight and measures what the ear goes by (tone colour, movement, rhythm, notes, density) into f.json.
// node tools/similarity.mjs --table f.json[,f2.json] [--top 20] — compares every pair: 1 = the same track, 0 = nothing in common. Prints each track's nearest neighbour and the closest pairs.
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i > 0 ? process.argv[i + 1] : d;
};
const root = path.resolve(arg('root', path.join(path.dirname(new URL(import.meta.url).pathname), '..')));
if (arg('table')) {
  const F = Object.assign(
    {},
    ...arg('table')
      .split(',')
      .map(f => JSON.parse(fs.readFileSync(f))),
  );
  const K = Object.keys(F).filter(k => k !== 'cradle');
  const rmsd = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / a.length);
  const corr = (a, b) => {
    const m = a.reduce((s, x) => s + x, 0) / a.length;
    const n = b.reduce((s, x) => s + x, 0) / b.length;
    let p = 0;
    let q = 0;
    let r = 0;
    a.forEach((x, i) => {
      p += (x - m) * (b[i] - n);
      q += (x - m) ** 2;
      r += (b[i] - n) ** 2;
    });
    return Math.max(0, p / (Math.sqrt(q * r) || 1));
  };
  const part = (a, b) => [
    Math.exp(-rmsd(a.sp, b.sp) / 6),
    Math.exp(-rmsd(a.sv, b.sv) / 3),
    corr(a.rh, b.rh),
    corr(a.ch, b.ch),
    Math.exp(-Math.abs(Math.log2((a.od + 0.3) / (b.od + 0.3))) / 0.6),
    a.use.filter(x => b.use.includes(x)).length / new Set([...a.use, ...b.use]).size,
  ];
  const W = [0.35, 0.1, 0.25, 0.15, 0.15];
  const sim = p => W.reduce((s, w, i) => s + w * p[i], 0);
  const P = [];
  K.forEach((a, i) =>
    K.slice(i + 1).forEach(b => {
      const p = part(F[a], F[b]);
      P.push({ a, b, p, s: sim(p) });
    }),
  );
  P.sort((x, y) => y.s - x.s);
  const avg = L => L.reduce((s, x) => s + x, 0) / L.length;
  const near = K.map(k => {
    const q = P.find(x => x.a === k || x.b === k);
    return [k, q.a === k ? q.b : q.a, q.s];
  });
  for (const [k, n, s] of near) {
    const f = F[k];
    console.log(
      k.padEnd(22),
      'nearest',
      n.padEnd(22),
      s.toFixed(2),
      '  centre',
      String(Math.round(f.cen)).padStart(5) + 'Hz',
      'flat',
      f.fl.toFixed(2),
      'onsets/s',
      f.od.toFixed(1).padStart(4),
      'swing',
      f.dyn.toFixed(1).padStart(4) + 'dB',
      f.bpm.toFixed(0) + 'bpm',
      f.m + '/16',
    );
  }
  console.log('\nclosest pairs (tone, movement, rhythm, notes, density | shared sounds)');
  for (const x of P.slice(0, +arg('top', 20))) {
    console.log(
      x.s.toFixed(2),
      x.a,
      '~',
      x.b,
      x.p
        .slice(0, 5)
        .map(v => v.toFixed(2))
        .join(' '),
      '|',
      x.p[5].toFixed(2),
    );
  }
  console.log(
    `\n${K.length} tracks, ${P.length} pairs · mean ${avg(P.map(x => x.s)).toFixed(3)} · mean nearest ${avg(near.map(x => x[2])).toFixed(3)} · worst ${P[0].s.toFixed(3)} · pairs over .6: ${P.filter(x => x.s > 0.6).length}, over .7: ${P.filter(x => x.s > 0.7).length} · by part ${['tone', 'movement', 'rhythm', 'notes', 'density', 'shared sounds'].map((n, i) => n + ' ' + avg(P.map(x => x.p[i])).toFixed(2)).join(', ')}`,
  );
  process.exit(0);
}
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const [part, of] = arg('part', '0/1').split('/').map(Number);
const want = arg('ids') && arg('ids').split(',');
const out = arg('feat', 'feat.json');
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http
  .createServer((q, r) => {
    const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html'));
    if (!fs.existsSync(f)) {
      r.writeHead(404);
      return r.end();
    }
    r.writeHead(200, { 'content-type': mime[f.split('.').pop()] || 'application/octet-stream' });
    r.end(fs.readFileSync(f));
  })
  .listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] });
const F = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {};
try {
  const p = await b.newPage();
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  const ids = (await p.evaluate(() => Object.keys(G.scores)))
    .filter(k => !want || want.includes(k))
    .filter((_, k) => k % of === part);
  for (const id of ids) {
    F[id] = await p.evaluate(async id => {
      const boss = !!(G.enemies[id] && G.enemies[id].boss);
      let at = 0;
      const r = await G.audioRender(id, 14, {
        boss: { maxHp: 100, hp: 100, aux: 0.6 },
        inten: 1,
        script(t, q) {
          if (at || t < 0.3) return;
          at = 1;
          if (boss) q.force(1, 'A');
        },
      });
      const SR = r.rate;
      const N = 2048;
      const H = 512;
      const x = r.L.map((v, i) => (v + r.R[i]) / 2);
      const i0 = Math.floor(2.5 * SR);
      const nf = Math.floor((x.length - i0 - N) / H);
      const NB = 28;
      const mel = f => 2595 * Math.log10(1 + f / 700);
      const lo = mel(45);
      const hi = mel(12000);
      const band = k => Math.floor(((mel((k * SR) / N) - lo) / (hi - lo)) * NB);
      const re = new Float64Array(N);
      const im = new Float64Array(N);
      const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((6.2832 * i) / N));
      const fft = () => {
        for (let i = 1, j = 0; i < N; i++) {
          let b = N >> 1;
          for (; j & b; b >>= 1) j ^= b;
          j ^= b;
          if (i < j) {
            let t = re[i];
            re[i] = re[j];
            re[j] = t;
            t = im[i];
            im[i] = im[j];
            im[j] = t;
          }
        }
        for (let L = 2; L <= N; L <<= 1) {
          const a = -6.283185307 / L;
          for (let k = 0; k < L / 2; k++) {
            const c = Math.cos(a * k);
            const s = Math.sin(a * k);
            for (let i = k; i < N; i += L) {
              const j = i + L / 2;
              const u = re[j] * c - im[j] * s;
              const v = re[j] * s + im[j] * c;
              re[j] = re[i] - u;
              im[j] = im[i] - v;
              re[i] += u;
              im[i] += v;
            }
          }
        }
      };
      const M = [];
      const lv = [];
      const ch = new Array(12).fill(0);
      let cen = 0;
      let tot = 0;
      let fl = 0;
      for (let f = 0; f < nf; f++) {
        for (let i = 0; i < N; i++) {
          re[i] = x[i0 + f * H + i] * win[i];
          im[i] = 0;
        }
        fft();
        const m = new Array(NB).fill(1e-7);
        let e = 0;
        let lg = 0;
        let li = 0;
        for (let k = 3; k < N / 2; k++) {
          const w = re[k] ** 2 + im[k] ** 2;
          const q = band(k);
          if (q >= 0 && q < NB) m[q] += w;
          e += w;
          cen += (w * k * SR) / N;
          tot += w;
          lg += Math.log(w + 1e-9);
          li++;
          const hz = (k * SR) / N;
          if (hz > 150 && hz < 2200) {
            ch[(Math.round(69 + 12 * Math.log2(hz / 440)) - r.root + 1200) % 12] += Math.sqrt(w);
          }
        }
        fl += Math.exp(lg / li) / (e / li + 1e-9);
        lv.push(10 * Math.log10(e + 1e-6));
        M.push(m.map(v => 10 * Math.log10(v)));
      }
      const top = Math.max(...M.map(m => Math.max(...m))) - 70;
      for (const m of M) {
        for (let i = 0; i < NB; i++) m[i] = Math.max(top, m[i]);
      }
      const mean = L => L.reduce((s, v) => s + v, 0) / L.length;
      const sp = Array.from({ length: NB }, (_, i) => mean(M.map(m => m[i])));
      const sv = sp.map((u, i) => Math.sqrt(mean(M.map(m => (m[i] - u) ** 2))));
      const c = mean(sp);
      const on = M.map((m, f) => (f ? m.reduce((s, v, i) => s + Math.max(0, v - M[f - 1][i] - 1.5), 0) : 0));
      const om = mean(on);
      const z = on.map(v => v - om);
      const e0 = mean(z.map(v => v * v)) || 1;
      const rh = Array.from({ length: 48 }, (_, i) => {
        const l = (0.1 * Math.pow(20, i / 47) * SR) / H;
        const a = Math.floor(l);
        const u = l - a;
        let s = 0;
        for (let f = 0; f + a + 1 < z.length; f++) s += z[f] * (z[f + a] * (1 - u) + z[f + a + 1] * u);
        return s / (z.length - a) / e0;
      });
      let od = 0;
      for (let f = 2; f < on.length - 2; f++) {
        if (
          on[f] > om * 1.3 + 12 &&
          on[f] >= on[f - 1] &&
          on[f] > on[f + 1] &&
          on[f] >= on[f - 2] &&
          on[f] >= on[f + 2]
        ) {
          od++;
        }
      }
      const lm = mean(lv);
      const ct = ch.reduce((s, v) => s + v, 0);
      const T = G.scores[id];
      return {
        sp: sp.map(v => +(v - c).toFixed(2)),
        sv: sv.map(v => +v.toFixed(2)),
        rh: rh.map(v => +v.toFixed(3)),
        ch: ch.map(v => +(v / ct).toFixed(4)),
        od: +(od / ((nf * H) / SR)).toFixed(2),
        cen: cen / tot,
        fl: fl / nf,
        dyn: Math.sqrt(mean(lv.map(v => (v - lm) ** 2))),
        bpm: r.bpm,
        m: T.m || 16,
        use: Object.keys(G.band.compose(id).uses),
      };
    }, id);
    fs.writeFileSync(out, JSON.stringify(F));
    console.log(id, F[id].od, Math.round(F[id].cen));
  }
} finally {
  await b.close();
  srv.close();
}
