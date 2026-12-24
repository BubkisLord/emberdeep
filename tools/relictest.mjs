// node tools/relictest.mjs [ids|all] [--cls warden] [--sec 20] [--part i/n] — every relic at ★, ★★, ★★★ and every fusion, in a staged fight (four practice foes that die and come back, dashes, abilities, perfect dodges, near misses, wounds).
// Prints damage against the same fight with no relics, and fails on any error or missing text.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const V = process.argv.slice(2);
const opt = (k, d) => {
  const i = V.indexOf('--' + k);
  return i >= 0 ? V[i + 1] : d;
};
const want = V[0] && !V[0].startsWith('--') && V[0] !== 'all' ? V[0].split(',') : null;
const cls = opt('cls', 'warden');
const sec = +opt('sec', 20);
const [pi, pn] = opt('part', '1/1').split('/').map(Number);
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
try {
  const p = await b.newPage();
  p.on('pageerror', e => {
    bad++;
    console.log('PAGEERROR', e.message);
  });
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  await p.evaluate(() => G.artReady && G.artReady.then(() => 0));
  const list = (
    await p.evaluate(
      want =>
        Object.values(G.relics)
          .filter(r => !want || want.includes(r.id))
          .map(r => [
            r.id,
            r.name,
            r.rarity,
            r.from || null,
            !!r.desc && !!G.sprites[r.icon] && (!r.stars || r.stars.every(s => s.desc)),
          ]),
      want,
    )
  ).filter((x, i) => i % pn === pi - 1);
  await p.evaluate(
    ([cls, sec]) => {
      G.manual = true;
      G.settings.music = 0;
      window.fight = rel => {
        G.debug.start({ cls, theme: 'sewers', seed: 3 });
        const q = G.players[0];
        const room = G.floor.rooms.find(r => r.type === 'boss');
        const c = G.roomCenter(room);
        for (const r of G.floor.rooms) r.entered = true;
        for (const o of G.objs.slice()) {
          if (o.room === room) G.delObj(o);
        }
        for (const id of rel) G.giveRelic(q, id);
        q.x = c.x - 20;
        q.y = c.y;
        const type = Object.keys(G.enemies).find(
          k => !G.enemies[k].boss && !G.enemies[k].onHurt && !G.enemies[k].heavy,
        );
        const D = [];
        const at = i => [c.x + 14 + (i & 1) * 26 + (i > 2) * 60, c.y + ((i >> 1) * 2 - 1) * 14];
        let seen = 0;
        const B = G.bot;
        G.bot = z => {
          const I = z.input;
          const f = G.frame;
          I.mx = I.my = 0;
          I.use = false;
          I.aim = 0;
          I.fire = true;
          I.dash = f % 150 < 3;
          I.a1 = f % 200 === 50;
          I.a2 = f % 200 === 120;
          I.ult = f % 60 === 20;
        };
        G.hook(q, 'onLock');
        for (let f = 0; f < sec * 60; f++) {
          for (let i = 0; i < 4; i++) {
            if (!D[i] || D[i].dead) {
              const e = (D[i] = G.spawnEnemy(type, ...at(i)));
              e.maxHp = e.hp = 700;
              e.spawnT = 0;
              e.room = room;
              G.setBrain(
                e,
                (function* () {
                  for (;;) yield 1;
                })(),
              );
            }
            [D[i].x, D[i].y] = at(i);
            D[i].kbx = D[i].kby = 0;
          }
          if (f % 240 === 200) {
            q.iframes = 0;
            G.damagePlayer(q, 1, 'practice');
          }
          if (f % 300 === 100) G.hook(q, 'onPerfect');
          if (f % 20 === 0) G.emit('graze', q);
          if (f % 600 === 599) {
            G.hook(q, 'onClear');
            G.hook(q, 'onLock');
          }
          if (f === 700) G.hook(q, 'onFloor');
          if (q.hp < 3 && f % 240 > 60 && f % 480 < 240) q.hp = q.maxHp;
          q.phoenix = 1;
          G.update(G.DT);
          q.x = c.x - 20;
          q.y = c.y;
          q.downed = q.dead = false;
          seen = Math.max(seen, G.bullets.length);
        }
        G.bot = B;
        const E = G.errors.splice(0).slice(0, 2);
        return [Math.round(q.dealt / sec), seen, E, q.shield];
      };
    },
    [cls, sec],
  );
  const base = (await p.evaluate(() => fight([])))[0];
  console.log(`${cls} alone ${base} dps`);
  for (const [id, name, rar, from, ok] of list) {
    const sets = from ? [from, [...from, id]] : [[id], [id, id], [id, id, id]];
    const out = [];
    let err = ok ? [] : ['missing text or icon'];
    for (const s of sets) {
      const r = await p.evaluate(s => fight(s), s);
      out.push('x' + (r[0] / base).toFixed(2));
      err.push(...r[2]);
    }
    if (err.length) bad++;
    console.log(
      `${rar.padEnd(7)} ${name.padEnd(24)} ${out.join('  ')}${err.length ? '  ERROR ' + JSON.stringify(err).slice(0, 300) : ''}`,
    );
  }
} finally {
  await b.close();
  srv.close();
}
console.log(bad ? bad + ' FAILED' : 'ALL OK');
process.exit(bad ? 1 : 0);
