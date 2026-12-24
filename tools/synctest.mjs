// node tools/synctest.mjs [ids|all] [--sec 45] [--part 0/4] — plays real boss fights in real time with real audio: the music must climb with the boss's health, and the heavy notes fall when attacks land.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const A = {};
const pos = [];
process.argv.slice(2).forEach((a, i, L) => {
  if (a.startsWith('--')) {
    A[a.slice(2)] = L[i + 1];
  } else if (!(L[i - 1] || '').startsWith('--')) pos.push(a);
});
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
const sec = +A.sec || 45;
const [part, of] = (A.part || '0/1').split('/').map(Number);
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
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--disable-gpu',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
});
let bad = 0;
const open = async () => {
  const c = await b.newContext({ viewport: { width: 640, height: 360 } });
  const p = await c.newPage();
  p.on('pageerror', e => {
    bad++;
    console.log('PAGEERROR', e.message);
  });
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  await p.evaluate(() => G.artReady && G.artReady.then(() => 0));
  return p;
};
try {
  const p0 = await open();
  const all = await p0.evaluate(() => Object.values(G.themes).flatMap(t => (t.bosses || []).map(x => [x, t.id])));
  await p0.close();
  let list = !pos.length || pos[0] === 'all' ? all : all.filter(x => pos.flatMap(y => y.split(',')).includes(x[0]));
  list = list.filter((_, i) => i % of === part);
  await Promise.all(
    list.map(async ([id, theme]) => {
      const p = await open();
      const r = await p.evaluate(
        async ([id, theme, sec]) => {
          G.settings.music = 1;
          G.audioBoot();
          G.render = () => {};
          G.debug.start({ theme, seed: 5 });
          G.run.forceBoss = id;
          G.debug.room('boss');
          const land = [];
          const t0 = G.time;
          let e = null;
          let beats = [];
          let jumps = 0;
          let lb = 0;
          let back = 0;
          let worst = 0;
          const s0 = G.step;
          G.step = dt => {
            const a = performance.now();
            const due = G.strikes.filter(
              s => s.team === 'e' && s.dmg !== 0 && s.t < s.delay && s.delay > 0.15 && s.delay <= 6,
            );
            s0(dt);
            worst = Math.max(worst, performance.now() - a);
            const n = G.band.now();
            for (const s of due) {
              if (s.t >= s.delay && G.strikes.includes(s)) land.push([n, s.dmg]);
            }
          };
          const log = [];
          const seen = new Set();
          const keep = () => {
            const d = G.band.dbg();
            for (const x of d.log || []) {
              if (!seen.has(x)) {
                seen.add(x);
                log.push(x);
              }
            }
            return d;
          };
          while (G.time - t0 < sec) {
            await new Promise(r => setTimeout(r, 100));
            for (const q of G.players) {
              q.hp = q.maxHp;
              q.dead = q.downed = false;
            }
            e = e || G.enemyList.find(x => x.type === id);
            const T = G.time - t0;
            if (e && !e.dead) {
              if (T > sec * 0.4 && e.hp > e.maxHp * 0.6) e.hp = e.maxHp * 0.6;
              if (T > sec * 0.7 && e.hp > e.maxHp * 0.3) e.hp = e.maxHp * 0.3;
            }
            const c = G.clock.get();
            if (c.beat < lb - 0.01 && c.name === 'boss' && T > 4) back++;
            lb = c.beat;
            keep();
          }
          const d = keep();
          const hits = log.filter(x => x[0] === 'hit').map(x => x[1]);
          const er = [];
          let far = 0;
          for (const [t, dmg] of land) {
            const h = hits.reduce((b, x) => (Math.abs(x - t) < Math.abs(b - t) ? x : b), 1e9);
            const q = Math.abs(h - t);
            if (q < 0.13) {
              er.push(q);
            } else if (dmg > 1) far++;
          }
          er.sort((a, b) => a - b);
          return {
            d: { ...d, log: 0 },
            land: land.length,
            hits: hits.length,
            med: er[er.length >> 1],
            p90: er[Math.floor(er.length * 0.9)],
            far,
            sigs: log.filter(x => x[0] === 'rise').map(x => x[2]),
            back,
            worst,
            errs: G.errors.slice(0, 4),
            live: G.clock.live(),
          };
        },
        [id, theme, sec],
      );
      await p.close();
      const why = [];
      if (r.errs.length) why.push(JSON.stringify(r.errs));
      if (!r.live) why.push('no audio');
      if (r.d.id !== id) why.push('playing ' + r.d.id);
      if (r.d.ph !== 2) why.push('phase ' + r.d.ph);
      if (r.sigs.some((x, i) => i && x <= r.sigs[i - 1])) why.push('went down');
      if (r.med > 0.035) why.push('late');
      if (r.back) why.push('clock ran backwards ' + r.back);
      if (why.length) bad++;
      console.log(
        id.padEnd(20),
        'attacks',
        String(r.land).padStart(3),
        'hits',
        String(r.hits).padStart(3),
        'off by',
        r.med == null ? '-' : `${(r.med * 1000).toFixed(0)}/${(r.p90 * 1000).toFixed(0)}ms`,
        'rungs',
        r.sigs.join(',') || 'NONE',
        why.length ? 'BAD ' + why.join('; ') : 'ok',
      );
    }),
  );
} finally {
  await b.close();
  srv.close();
}
console.log(bad ? bad + ' problems' : 'ALL OK');
process.exit(bad ? 1 : 0);
