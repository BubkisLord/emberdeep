// node tools/levels.mjs [--part 0/2] [--ids a,b] [--out levels.json] — measures how loud every track is, to the ear, at each intensity, and works out the gains that make them all the same (JSON lines: id, gains, dB now).
// Run after mixdown.mjs, and put the results into scores.js with tools/mixpaste.mjs. Gains already in place are taken into account, so a second pass refines the first.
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
      const n0 = !!G.themes[id] && !T.full ? 3 : 1;
      const W = (G.levels || {})[id] || {};
      const c = G.band.compose(id);
      const gain = boss ? {} : [];
      const now = [];
      // a boss: every section on every rung it can meet there. One short render each: long ones slow down badly, because every note stays in the graph
      const Q = boss
        ? [0, 1, 2, 3, 4, 5].flatMap(L => [...new Set(c.form[L >> 1])].map(k => [k, L]))
        : Array.from({ length: n0 }, (_, k) => ['', k]);
      for (const [sec, L] of Q) {
        let at = 0;
        const r = await G.audioRender(id, 13, {
          boss: { maxHp: 100, hp: 100, aux: 0.6 },
          inten: L,
          script(t, q) {
            if (at) return;
            at = 1;
            if (!T.full) q.force(L, sec);
          },
        });
        const F = r.rate;
        const a = 1 - Math.exp((-6.283 * 60) / F);
        const b = 1 - Math.exp((-6.283 * 1500) / F);
        let s = 0;
        let n = 0;
        for (const X of [r.L, r.R]) {
          let lo = 0;
          let mid = 0;
          for (let i = 0; i < X.length; i++) {
            lo += (X[i] - lo) * a;
            const h = X[i] - lo;
            mid += (h - mid) * b;
            if (i > (boss ? 1 : 2.5) * F) {
              s += (h + 0.58 * (h - mid)) ** 2 / 2;
              n += 0.5;
            }
          }
        } // roughly what K-weighting does: less rumble, more presence
        const db = 10 * Math.log10(s / n + 1e-12);
        const was = boss ? (W[sec] || [])[L] || 1 : W[L] || 1;
        now.push(+db.toFixed(1));
        const v = +Math.max(0.2, Math.min(9, was * Math.pow(10, (-20 - db) / 20))).toFixed(2);
        if (boss) {
          (gain[sec] = gain[sec] || [0, 0, 0, 0, 0, 0])[L] = v;
        } else {
          gain.push(v);
        }
      }
      return [gain, now];
    }, id);
    keep[id] = r[0];
    console.log(JSON.stringify([id, ...r]));
    if (out) fs.writeFileSync(out, JSON.stringify(keep));
  }
} finally {
  await b.close();
  srv.close();
}
