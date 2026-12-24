// node tools/mixdown.mjs [--part 0/2] [--ids a,b] [--out mix.json] — solos every player of every track where it first joins, measures it, and works out the trims that put each in its place (JSON lines: id, {player: trim}, dB heard).
// Put the results into scores.js with tools/mixpaste.mjs. A player's own volume (v) is respected, and trims already in place are taken into account. Run levels.mjs afterwards.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i > 0 ? process.argv[i + 1] : d;
};
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [part, of] = arg('part', '0/1').split('/').map(Number);
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const want = arg('ids') && arg('ids').split(',');
const out = arg('out');
const keep = {};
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
try {
  const p = await b.newPage();
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  const ids = (await p.evaluate(() => Object.keys(G.scores)))
    .filter(k => !want || want.includes(k))
    .filter((_, k) => k % of === part);
  for (const id of ids) {
    const r = await p.evaluate(async id => {
      const T = G.scores[id];
      const boss = !!(G.enemies[id] && G.enemies[id].boss);
      const M = (G.mixdown || {})[id] || {};
      const trim = {};
      const now = {};
      const c = G.band.compose(id);
      const lv = G.levels[id];
      delete G.levels[id];
      let drums = 0;
      try {
        for (const P of c.parts) {
          const secs = Object.keys(c.sec).filter(
            k =>
              (!P.in || P.in.includes(k)) &&
              (P.tune ? P.T[k] : P.b === 'dr' ? P.kit || P[k] : typeof P.p === 'object' ? P.p[k] : 1),
          );
          const k = secs[0];
          const L = Math.min(P.hi, Math.max(P.lo, boss && k === 'X' ? 4 : 0));
          const sec = Math.min(24, Math.max(8, c.sec[k].bars * c.m * c.st * (P.rp === 0 ? 2 : 1) + 1.5));
          const r = await G.audioRender(id, sec, {
            boss: { maxHp: 100, hp: 100, aux: 0.6 },
            inten: L,
            script(t, q) {
              if (!q.c.solo) {
                q.solo(P.key);
                q.force(L, k);
              }
            },
          });
          // loudness to the ear of the moments when it is playing: the loudest third of the tenths of a second
          const F = r.rate;
          const a = 1 - Math.exp((-6.283 * 60) / F);
          const b = 1 - Math.exp((-6.283 * 1500) / F);
          const W = Math.floor(F / 10);
          const E = [];
          for (const X of [r.L, r.R]) {
            let lo = 0;
            let mid = 0;
            let q = 0;
            for (let i = 0; i < X.length; i++) {
              lo += (X[i] - lo) * a;
              const h = X[i] - lo;
              mid += (h - mid) * b;
              q += (h + 0.58 * (h - mid)) ** 2;
              if (i % W === W - 1) {
                E[(i / W) | 0] = (E[(i / W) | 0] || 0) + q / W / 2;
                q = 0;
              }
            }
          }
          E.sort((x, y) => y - x);
          const top = E.slice(0, Math.ceil(E.length * 0.33));
          const db = 10 * Math.log10(top.reduce((s, v) => s + v, 0) / top.length + 1e-12);
          const aim =
            { ld: -25, ct: -32, ar: -32.5, bs: -28, pd: -35, dr: drums ? -30 : -28 }[P.b] +
            (P.key === 'ld' || P.b !== 'ld' ? 0 : -2) +
            20 * Math.log10(P.v == null ? 1 : P.v);
          if (P.b === 'dr') drums++;
          now[P.key] = Math.round(db);
          trim[P.key] =
            db < -90 ? 1 : +Math.max(0.05, Math.min(12, (M[P.key] || 1) * Math.pow(10, (aim - db) / 20))).toFixed(2);
        }
      } finally {
        if (lv) G.levels[id] = lv;
      }
      return [trim, now];
    }, id);
    keep[id] = r[0];
    console.log(JSON.stringify([id, ...r]));
    if (out) fs.writeFileSync(out, JSON.stringify(keep));
  }
} finally {
  await b.close();
  srv.close();
}
