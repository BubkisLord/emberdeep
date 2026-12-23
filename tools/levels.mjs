// node tools/levels.mjs [--part 0/4] [--only bosses|rest] — measures how loud every track is, to the ear, at each intensity, and prints the gains that make them all the same (JSON lines: id, gains, dB now).
// Run after mixdown.mjs, collect all parts and paste as G.levels at the end of js/scores.js. Gains already in place are taken into account, so a second pass refines the first.
import { createRequire } from 'module'; const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), i = process.argv.indexOf('--part'), [part, of] = (i > 0 ? process.argv[i + 1] : '0/1').split('/').map(Number), mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] });
try { const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' }); await p.waitForTimeout(300); const bossIds = new Set(await p.evaluate(() => Object.keys(G.scores).filter(k => G.enemies[k] && G.enemies[k].boss))), ids = (await p.evaluate(() => Object.keys(G.scores))).filter(id => !process.argv.includes('--only') || process.argv.includes('bosses') === bossIds.has(id)).filter((_, k) => k % of === part);
  for (const id of ids) console.log(JSON.stringify([id, ...await p.evaluate(async id => {
    const T = G.scores[id], boss = !!(G.enemies[id] && G.enemies[id].boss), n0 = !!G.themes[id] && !T.full ? 3 : 1, D = boss ? 10 : 14, W = (G.levels || {})[id] || {}, e = { maxHp: 100, hp: 100, aux: .6 };
    // a boss: every rung with every section it can meet there
    const Q = boss ? [...[0, 1, 2, 3].map(L => ['A', L, L]), ...[0, 1, 2, 3, 4, 5].map(L => ['B', L, L]), ['X', 4, 0], ['X', 5, 1], ['L', 4, 0], ['L', 5, 1]] : Array.from({ length: n0 }, (_, k) => ['', k, k]), gain = boss ? { A: [], B: [], X: [], L: [] } : [], now = [];
    // one short render each: long ones slow down badly, because every note stays in the graph
    for (const [sec, L, x] of Q) { let at = 0; const r = await G.audioRender(id, D, { boss: e, inten: L, script(t, q) { if (at || t < .3) return; at = 1; if (boss) q.force(L, sec); } }), F = r.rate, a = 1 - Math.exp(-6.283 * 60 / F), b = 1 - Math.exp(-6.283 * 1500 / F); let s = 0, n = 0;
      for (const X of [r.L, r.R]) { let lo = 0, mid = 0; for (let i = 0; i < X.length; i++) { lo += (X[i] - lo) * a; const h = X[i] - lo; mid += (h - mid) * b; if (i > (boss ? 1.4 : 5) * F) { s += (h + .58 * (h - mid)) ** 2 / 2; n += .5; } } }   // roughly what K-weighting does: less rumble, more presence
      const db = 10 * Math.log10(s / n + 1e-12), was = ((boss ? W[sec] : W) || [])[x] || 1; now.push(+db.toFixed(1)); (boss ? gain[sec] : gain).push(+(was * Math.pow(10, (-20 - db) / 20)).toFixed(2)); }
    return [gain, now]; }, id)])); } finally { await b.close(); srv.close(); }
