// node tools/reach.mjs [seedFrom-seedTo] [theme] — builds floors and floods each with a player-sized body, solid objects included, after a reward has dropped in every fight room: every ordinary room must be reachable on foot. Prints what stands in the way otherwise.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const [a = 1, z = a] = (process.argv[2] || '1-20').split('-').map(Number);
const only = process.argv[3] || null;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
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
let n = 0;
let ms = 0;
try {
  const p = await b.newPage();
  p.on('pageerror', e => {
    bad++;
    console.log('PAGEERROR', e.message);
  });
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  await p.evaluate(() => G.artReady && G.artReady.then(() => 0));
  const themes = await p.evaluate(() =>
    Object.values(G.themes)
      .filter(t => t.floor >= 1 && t.floor <= 6)
      .map(t => [t.id, t.floor]),
  );
  for (let s = a; s <= z; s++) {
    for (const [t, fl] of themes) {
      if (only && t !== only) continue;
      n++;
      const r = await p.evaluate(
        ([s, t, fl]) => {
          G.manual = true;
          G.rpc.run({ seed: s, diff: 1, players: [{ id: 1, peer: 'local', slot: 0, name: 'P1', cls: 'warden' }] });
          G.run.forceTheme = t;
          G.rpc.floor(fl);
          {
            const p = G.players[0];
            const sx = p.x;
            const sy = p.y;
            let ms = 0;
            for (const r of G.floor.rooms) {
              if (!/combat|elite|puzzle|miniboss/.test(r.type)) continue;
              for (let i = 0; i < 40; i++) {
                const q = G.freeSpot(r, 0, 5);
                p.x = q.x;
                p.y = q.y;
                if (!G.blocked(q.x, q.y, 5, false)) break;
              }
              const t = performance.now();
              G.spawnReward(r, p.x + 20, p.y, 1);
              ms = Math.max(ms, performance.now() - t);
            }
            p.x = sx;
            p.y = sy;
            window.MS = Math.max(window.MS || 0, ms);
          } // a reward in every fight room, wherever the last player happened to stand
          const f = G.floor;
          const P = G.players[0];
          const ST = 4;
          const W = f.w * 4;
          const H = f.h * 4;
          const can = Uint8Array.from({ length: W * H }, (_, i) => {
            const x = (i % W) * ST;
            const y = ((i / W) | 0) * ST;
            for (const Y of [y - 4, y + 4]) {
              for (const X of [x - 4, x + 4]) {
                if (!G.walkable(G.tileAt(X, Y))) return 0;
              }
            }
            return 1;
          });
          const block = new Map();
          for (const o of G.objs) {
            const d = G.objTypes[o.type];
            if (!d || !d.solid || (typeof d.solid === 'function' && !d.solid(o))) continue;
            const q = (d.r || 8) + 4;
            for (let y = Math.ceil((o.y - q + 0.01) / ST); y * ST < o.y + q; y++) {
              for (let x = Math.ceil((o.x - q + 0.01) / ST); x * ST < o.x + q; x++) {
                if (can[y * W + x]) block.set(y * W + x, o);
              }
            }
          }
          const flood = all => {
            const D = new Uint8Array(W * H);
            const Q = [Math.round(P.y / ST) * W + Math.round(P.x / ST)];
            const hit = new Set();
            D[Q[0]] = 1;
            for (let i = 0; i < Q.length; i++) {
              for (const d of [1, -1, W, -W]) {
                const k = Q[i] + d;
                if (D[k] || !can[k]) continue;
                const o = block.get(k);
                if (o && !all) {
                  hit.add(o);
                  continue;
                }
                D[k] = 1;
                Q.push(k);
              }
            }
            return { D, hit };
          };
          const seen = D =>
            new Set(
              f.rooms
                .filter(r => {
                  let n = 0;
                  for (let y = r.y * 4; y < (r.y + r.h) * 4; y++) {
                    for (let x = r.x * 4; x < (r.x + r.w) * 4; x++) n += D[y * W + x];
                  }
                  return n > 60;
                })
                .map(r => r.id),
            );
          const A = flood(0);
          const S1 = seen(A.D);
          const S2 = seen(flood(1).D);
          const F = f.rooms.filter(r => !/secret/.test(r.type));
          const lost = F.filter(r => S2.has(r.id) && !S1.has(r.id));
          const bare = F.filter(r => !S2.has(r.id));
          const wall = [...A.hit].filter(o => {
            const k = [...block].filter(q => q[1] === o).map(q => q[0]);
            return k.some(i => [1, -1, W, -W].some(d => can[i + d] && !A.D[i + d] && !block.has(i + d)));
          });
          return {
            lost: lost.map(r => r.id + r.type),
            bare: bare.map(r => r.id + r.type),
            wall: lost.length
              ? wall.map(o => {
                  const r = G.roomAt(o.x, o.y);
                  return (
                    o.type +
                    '@' +
                    ((o.x / 16) | 0) +
                    ',' +
                    ((o.y / 16) | 0) +
                    (r ? ' room ' + r.id + ' ' + r.type : ' corridor')
                  );
                })
              : [],
            err: G.errors.splice(0).slice(0, 2),
          };
        },
        [s, t, fl],
      );
      if (r.lost.length || r.bare.length || r.err.length) {
        bad++;
        console.log(
          `seed ${s} ${t}: ${r.lost.length ? 'cut off by objects ' + r.lost + ' <- ' + r.wall.join('; ') : ''} ${r.bare.length ? 'no floor route to ' + r.bare : ''} ${r.err.length ? JSON.stringify(r.err) : ''}`,
        );
      }
    }
  }
  ms = await p.evaluate(() => window.MS || 0);
} finally {
  await b.close();
  srv.close();
}
console.log(n + ' floors, ' + bad + ' bad, slowest reward ' + ms.toFixed(1) + 'ms');
process.exit(bad ? 1 : 0);
