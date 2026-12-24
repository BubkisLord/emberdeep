// node tools/scoretest.mjs [ids|all] [--sec 48] [--out dir] — renders tracks offline, checks loudness and clipping, that a boss's music climbs all its rungs at a steady volume, and that heavy attacks land on their note; --out writes wavs.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const A = {};
const pos = [];
process.argv.slice(2).forEach((a, i, L) => {
  if (a.startsWith('--')) {
    A[a.slice(2)] = L[i + 1] && !L[i + 1].startsWith('--') ? L[i + 1] : true;
  } else if (!(L[i - 1] || '').startsWith('--')) pos.push(a);
});
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const sec = +A.sec || 48;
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
let bad = 0;
const wav = (L, R, sr) => {
  const n = L.length;
  const o = Buffer.alloc(44 + n * 4);
  o.write('RIFF', 0);
  o.writeUInt32LE(36 + n * 4, 4);
  o.write('WAVEfmt ', 8);
  o.writeUInt32LE(16, 16);
  o.writeUInt16LE(1, 20);
  o.writeUInt16LE(2, 22);
  o.writeUInt32LE(sr, 24);
  o.writeUInt32LE(sr * 4, 28);
  o.writeUInt16LE(4, 32);
  o.writeUInt16LE(16, 34);
  o.write('data', 36);
  o.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    o.writeInt16LE((Math.max(-1, Math.min(1, L[i])) * 32767) | 0, 44 + i * 4);
    o.writeInt16LE((Math.max(-1, Math.min(1, R[i])) * 32767) | 0, 46 + i * 4);
  }
  return o;
};
try {
  const p = await b.newPage();
  p.on('pageerror', e => {
    bad++;
    console.log('PAGEERROR', e.message);
  });
  p.on('console', m => {
    if (m.type() === 'error' && !/404/.test(m.text())) {
      bad++;
      console.log('CONSOLE', m.text());
    }
  });
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  const all = await p.evaluate(() => Object.keys(G.scores));
  const ids = !pos.length || pos[0] === 'all' ? all : pos.flatMap(x => x.split(','));
  for (const id of ids) {
    const r = await p.evaluate(
      async ([id, sec, keep]) => {
        const boss = !!(G.enemies[id] && G.enemies[id].boss);
        const e = { maxHp: 100, hp: 100, aux: 0.6 };
        const t0 = performance.now();
        const exp = [];
        let was = -1;
        const mark = [];
        // a scripted fight: small blows, then the signature, a new phase, a daze, and the end
        const at = {};
        const once = (t, k, T, f) => {
          if (t >= T && !at[k]) {
            at[k] = 1;
            f();
          }
        };
        const end = sec - 5.5;
        const R = await G.audioRender(id, sec, {
          boss: e,
          inten: 0,
          script(t, q) {
            if (!boss) {
              once(t, 'c', sec * 0.2, () => q.set(1));
              once(t, 'm', sec * 0.5, () => q.set(2));
              return;
            }
            if (q.c.L !== was) {
              was = q.c.L;
              mark.push([t, q.c.n]);
            }
            e.hp = 100 * Math.max(0.02, 1 - Math.max(0, t - 2) / (end - 2));
            for (let k = 0; k < 6; k++) {
              once(t, k, 5 + k * 5, () => {
                if (5 + k * 5 + 1 < end) {
                  q.hit(0.8 + k * 0.07);
                  exp.push([t + 0.8 + k * 0.07]);
                }
              });
            }
            once(t, 'z', end, () => q.finish(q.c));
          },
        });
        const L = R.L;
        const N = L.length;
        let pk = 0;
        let sq = 0;
        let clip = 0;
        let nan = 0;
        for (let i = 0; i < N; i++) {
          const a = Math.max(Math.abs(L[i]), Math.abs(R.R[i]));
          if (a !== a) nan++;
          if (a > pk) pk = a;
          if (a > 0.999) clip++;
          sq += (L[i] ** 2 + R.R[i] ** 2) / 2;
        }
        const kw = new Float64Array(N);
        for (const X of [L, R.R]) {
          const a = 1 - Math.exp((-6.283 * 60) / R.rate);
          const b = 1 - Math.exp((-6.283 * 1500) / R.rate);
          let lo = 0;
          let mid = 0;
          for (let i = 0; i < N; i++) {
            lo += (X[i] - lo) * a;
            const h = X[i] - lo;
            mid += (h - mid) * b;
            kw[i] += (h + 0.58 * (h - mid)) ** 2 / 2;
          }
        } // loudness to the ear
        const seg = (a, b) => {
          let q = 0;
          let k = 0;
          for (let i = Math.floor(a * R.rate); i < Math.min(N, b * R.rate); i++) {
            q += kw[i];
            k++;
          }
          return Math.sqrt(q / Math.max(1, k));
        };
        const low = (a, b) => {
          let y = 0;
          let q = 0;
          let k = 0;
          for (let i = Math.floor((a - 0.05) * R.rate); i < b * R.rate; i++) {
            y += (L[i] - y) * 0.02;
            if (i >= a * R.rate) {
              q += y * y;
              k++;
            }
          }
          return Math.sqrt(q / k);
        };
        const miss = [];
        const hits = R.log.filter(x => x[0] === 'hit');
        let err = 0;
        for (const [t] of exp) {
          const h = hits.reduce((b, x) => (Math.abs(x[1] - t) < Math.abs(b - t) ? x[1] : b), 99);
          err = Math.max(err, Math.abs(h - t));
          if (Math.abs(h - t) > 0.02) miss.push([+t.toFixed(2), +h.toFixed(2)]);
        }
        const rises = R.log.filter(x => x[0] === 'rise');
        const T = [2.5, ...rises.map(x => x[1] + 0.3), end];
        const db = (a, b) => 20 * Math.log10(seg(a, b) + 1e-6);
        const rung = T.slice(1).map((b, i) => +db(T[i], b - 0.3).toFixed(1));
        let dip = 0;
        if (boss) {
          for (let t = 4.5; t + 1.5 < end; t += 0.5) dip = Math.max(dip, db(t - 2, t) - db(t, t + 1.5));
        }
        return {
          boss,
          bpm: R.bpm,
          notes: R.notes,
          pk,
          clip,
          nan,
          rms: Math.sqrt(sq / N),
          q: boss ? [seg(8, 11)] : [seg(1, sec * 0.3), seg(sec * 0.4, sec * 0.7), seg(sec * 0.78, sec)],
          miss,
          err,
          rung,
          nps:
            boss && mark.length > 2
              ? [mark[1][1] / mark[1][0], (R.notes - mark.at(-1)[1]) / (end - mark.at(-1)[0])]
              : [1, 2],
          dip,
          rises: rises.map(x => x[2]),
          ms: performance.now() - t0,
          L: keep ? Array.from(L, x => Math.round(x * 1e4) / 1e4) : 0,
          R: keep ? Array.from(R.R, x => Math.round(x * 1e4) / 1e4) : 0,
          rate: R.rate,
          errs: G.errors.splice(0),
        };
      },
      [id, sec, !!A.out],
    );
    const why = [];
    if (r.nan) why.push('NaN');
    if (r.clip > 20) why.push('clips ' + r.clip);
    if (r.rms < 0.035 || r.rms > 0.2) why.push('loudness');
    if (r.miss.length) why.push('missed ' + JSON.stringify(r.miss));
    if (r.boss) {
      if (r.rises.at(-1) !== 5) why.push('never reached the top: ' + r.rises);
      if (Math.max(...r.rung) - Math.min(...r.rung) > 4) why.push('volume wanders');
      if (r.nps[1] < r.nps[0] * 1.3) why.push('does not build');
      if (r.dip > 5) why.push('sudden drop');
    }
    if (r.errs.length) why.push(JSON.stringify(r.errs));
    if (why.length) bad++;
    console.log(
      id.padEnd(20),
      String(r.bpm.toFixed(0)).padStart(3) + 'bpm',
      'rms',
      r.rms.toFixed(3),
      'pk',
      r.pk.toFixed(2),
      'n/s',
      (r.notes / sec).toFixed(0).padStart(3),
      r.boss
        ? `rungs ${r.rung.join(' ')} dB, notes/s ${r.nps.map(x => x.toFixed(0)).join('→')}, worst drop ${r.dip.toFixed(1)}, hits ${(r.err * 1000).toFixed(0)}ms`
        : 'levels ' + r.q.map(x => x.toFixed(3)).join(' '),
      (r.ms / 1000).toFixed(1) + 's',
      why.length ? 'BAD ' + why.join('; ') : 'ok',
    );
    if (A.out) {
      fs.mkdirSync(A.out, { recursive: true });
      fs.writeFileSync(path.join(A.out, id + '.wav'), wav(r.L, r.R, r.rate));
    }
  }
} finally {
  await b.close();
  srv.close();
}
console.log(bad ? bad + ' problems' : 'ALL OK');
process.exit(bad ? 1 : 0);
