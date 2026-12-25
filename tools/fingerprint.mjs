// Proves that a clean-up changed nothing: plays every boss, biome and hero on fixed seeds and hashes what happens.
//   node tools/fingerprint.mjs save.json [--root dir] [--part i/n] [--only text]     write the fingerprints of a copy of the game
//   node tools/fingerprint.mjs old.json new.json                        compare two of them
import { createRequire } from 'module';
import fs from 'fs';
import http from 'http';
import path from 'path';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes('--' + name) ? args[args.indexOf('--' + name) + 1] : fallback);

if (args[1] && args[1].endsWith('.json')) {
  const [was, now] = [args[0], args[1]].map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
  const changed = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(k => was[k] !== now[k]);
  for (const k of changed.slice(0, 40)) console.log('CHANGED', k, was[k], '>', now[k]);
  console.log(
    changed.length
      ? `${changed.length} of ${Object.keys(was).length} CHANGED`
      : `ALL ${Object.keys(was).length} THE SAME`,
  );
  process.exit(changed.length ? 1 : 0);
}

const root = path.resolve(option('root', path.join(path.dirname(new URL(import.meta.url).pathname), '..')));
const [part, parts] = option('part', '1/1').split('/').map(Number);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
const server = http
  .createServer((req, res) => {
    const file = path.join(root, req.url.split('?')[0].replace(/\/$/, '/index.html'));
    if (!fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  })
  .listen(0);
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-gpu'],
});
const out = {};
try {
  const page = await browser.newPage({ viewport: { width: 854, height: 480 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  // no clock and no luck: everything that could differ between two runs is fixed
  await page.addInitScript(() => {
    let seed = 1;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let now = 1.7e12;
    Date.now = () => now;
    performance.now = () => now - 1.7e12;
    window.requestAnimationFrame = () => 0;
    window.resetLuck = s => {
      seed = s;
      now = 1.7e12;
    };
  });
  const load = async () => {
    await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'load' });
    await page.evaluate(() => G.artReady && G.artReady.then(() => 0));
    await page.evaluate(() => {
      G.manual = true;
    });
  };
  await load();
  const jobs = await page.evaluate(() => {
    const themes = Object.values(G.themes);
    return [
      ['content'],
      ...themes.flatMap(t => (t.bosses || [t.boss]).map(b => ['boss', t.id, b])),
      ...themes.map(t => ['rooms', t.id]),
      ...Object.keys(G.classes).flatMap(c => ['fire', 'alt', 'a1', 'a2', 'ult'].map(k => ['hero', c, k])),
    ];
  });
  const only = option('only', '');
  for (const job of jobs.filter((job, i) => i % parts === part - 1 && job.join(' ').includes(only))) {
    await load();
    out[job.join(' ')] = await page.evaluate(([kind, a, b]) => {
      const ctx = document.getElementById('game').getContext('2d');
      const log = [];
      let look = 0;
      const say = v => log.push(typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
      const pixels = c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let h = 0;
        for (let i = 0; i < d.length; i += 4) {
          h = (Math.imul(h, 31) + d[i] + d[i + 1] * 7 + d[i + 2] * 13 + d[i + 3]) | 0;
        }
        return h;
      };
      if (kind === 'content') {
        // what is registered, with its plain values; and every picture
        const plain = (o, depth = 0) => {
          if (typeof o === 'function') return 'fn';
          if (!o || typeof o !== 'object' || depth > 5) return o;
          if (o instanceof HTMLElement || ArrayBuffer.isView(o)) return 'x';
          return Array.isArray(o)
            ? o.map(v => plain(v, depth + 1))
            : Object.keys(o).map(k => [k, plain(o[k], depth + 1)]);
        };
        for (const k of [
          'enemies',
          'objTypes',
          'classes',
          'relics',
          'themes',
          'puzzles',
          'affixes',
          'bulletKinds',
          'minionTypes',
          'buffs',
          'fxTypes',
          'perks',
          'infusions',
          'fusions',
        ]) {
          {
            const all = G[k] || {};
            for (const id of Object.keys(all).sort()) say(k + id + G.hash(JSON.stringify(plain(all[id]))));
          }
        }
        say(Object.keys(G.rpc).sort().join());
        for (const n of Object.keys(G.sprites).sort()) say(n + G.sprites[n].frames.map(pixels).join());
        return G.hash(log.join('|')) + ' ' + Object.keys(G.sprites).length;
      }
      resetLuck(7);
      G.R = G.rng(5);
      const theme = kind === 'hero' ? 'sewers' : a;
      G.debug.start({ cls: kind === 'hero' ? a : 'shade', theme, n: kind === 'hero' ? 1 : 2, seed: 11 });
      G.god = true;
      if (kind === 'boss') G.run.forceBoss = G.floor.boss = b;
      if (kind === 'boss') {
        G.debug.room('boss');
      } else {
        G.debug.room('combat');
      }
      // two players on one screen are kept in view, so the camera has to be there before them
      G.cam.x = G.players[0].x;
      G.cam.y = G.players[0].y;
      G.bot = p => {
        G.debug.bot(p);
        if (kind === 'hero') {
          for (const k of ['a1', 'a2', 'ult']) p.input[k] = k === b && G.frame % 40 < 2;
          p.input.alt = b === 'alt' && G.frame % 80 < 60;
        }
        if (kind === 'hero') p.ult = 100;
      };
      for (let f = 0; f < (kind === 'boss' ? 2400 : 1200); f++) {
        G.update(G.DT);
        if (f % 4 === 0) G.render(ctx, 1 / 15);
        const boss = kind === 'boss' && G.enemyList.find(e => e.type === b);
        if (boss && f === 1100) boss.hp = boss.maxHp * 0.6;
        if (boss && f === 1700) boss.hp = boss.maxHp * 0.25;
        if (f % 120 === 0) {
          for (const p of G.players) {
            say(p.x);
            say(p.y);
            say(p.dealt);
            say(p.ult);
          }
          for (const e of G.enemyList) {
            say(e.type);
            say(e.x);
            say(e.y);
            say(e.hp);
            say(e.anim);
          }
          say(G.bullets.length);
          say(G.strikes.length);
          say(G.objs.length);
          look = (Math.imul(look, 31) + pixels(ctx.canvas)) | 0;
        }
      }
      if (kind === 'boss' && !log.includes(b)) return 'the boss never came';
      // a hero's picture is not quite the same twice, so only what happens is kept
      return [G.hash(log.join('|')), kind === 'hero' ? '-' : look, G.errors.length].join(' ');
    }, job);
  }
  fs.writeFileSync(args[0], JSON.stringify(out, null, 1));
  console.log(Object.keys(out).length, 'fingerprints saved');
} finally {
  await browser.close();
  server.close();
}
