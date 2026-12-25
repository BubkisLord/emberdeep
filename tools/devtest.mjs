// node tools/devtest.mjs [--shots dir] — developer mode: damage keys, whole map, travel into every room of every biome, off by default, nothing for guests.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const i = process.argv.indexOf('--shots');
const dir = i > 0 ? process.argv[i + 1] : '';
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
const ok = (c, m) => {
  if (!c) bad++;
  console.log(c ? '  ok  ' : '  BAD ', m);
};
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => {
    bad++;
    console.log('PAGEERROR', e.message);
  });
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(400);
  const shot = n => dir && p.screenshot({ path: path.join(dir, n + '.png') });
  const hurt = () =>
    p.evaluate(() => {
      const q = G.players[0];
      const e = G.debug.spawn('foundry_boss', 60, 0);
      e.spawnT = 0;
      e.flags = 0;
      const h = e.hp;
      const u = (q.ult = 0);
      G.damageEnemy(e, 10, { p: q, noCrit: true, noHook: true });
      const r = [Math.round(((h - e.hp) / q.stats.dmg) * 100) / 100, Math.round(q.ult * 1000) / 1000];
      G.killEnemy(e, 0, true);
      return r;
    });
  await p.evaluate(() => {
    G.debug.start({ theme: 'sewers', seed: 4 });
  });
  await p.keyboard.press('Equal');
  const plain = await hurt();
  ok(plain[0] === 10, 'off by default, the key does nothing: ' + plain);
  ok(
    await p.evaluate(
      () =>
        G.floor.rooms.some(r => !r.seen) &&
        G.canWarp(
          G.players[0],
          G.floor.rooms.find(r => r.type === 'boss'),
        ) !== true,
    ),
    'off: map hidden, no travel',
  );
  await p.evaluate(() => {
    G.ui.show('settings');
  });
  await p.getByText('Developer mode').scrollIntoViewIfNeeded();
  await shot('settings');
  await p.getByRole('button', { name: /^Developer mode/ }).click();
  ok(
    await p.evaluate(() => G.settings.dev && G.floor.rooms.every(r => r.seen)),
    'switched on mid-run: every room on the map',
  );
  await p.evaluate(() => {
    G.ui.show('keys');
  });
  ok((await p.getByText('Dev: more damage').count()) === 1, 'the keys can be changed');
  await p.evaluate(() => G.ui.hideAll());
  await p.keyboard.press('Equal');
  await p.keyboard.press('NumpadAdd');
  let h = await hurt();
  ok(h[0] === 50, 'two presses up: x5 ' + h);
  ok(h[1] === plain[1], 'the ultimate does not charge faster');
  await p.waitForTimeout(700);
  await shot('hud');
  for (let k = 0; k < 4; k++) await p.keyboard.press('Minus');
  h = await hurt();
  ok(h[0] === 2.5, 'four down: x0.25 ' + h);
  for (let k = 0; k < 2; k++) await p.keyboard.press('Equal');
  await p.keyboard.press('Tab');
  await p.waitForTimeout(300);
  await p.evaluate(() => G.artReady && G.artReady.then(() => 0));
  await shot('map');
  await p.getByRole('button', { name: /^The guardian, travel here/ }).click();
  await p.waitForTimeout(1800);
  ok(
    await p.evaluate(() => {
      const q = G.players[0];
      const r = G.roomAt(q.x, q.y);
      return r && r.type === 'boss' && r.state === 'active';
    }),
    'clicked the boss room: there, and the fight starts',
  );
  await shot('boss');
  await p.keyboard.press('Tab');
  await p.waitForTimeout(300);
  await p
    .getByRole('button', { name: /^Way in, travel here/ })
    .first()
    .click();
  await p.waitForTimeout(800);
  ok(
    await p.evaluate(() => (G.roomAt(G.players[0].x, G.players[0].y) || {}).type === 'start'),
    'and out again mid-fight',
  );
  const dark = await p.evaluate(() => {
    G.manual = true;
    const was = G.updateRooms;
    const dev = G.settings.dev;
    const bad = [];
    const c = document.getElementById('game').getContext('2d');
    G.settings.dev = false;
    G.updateRooms = () => {};
    for (const per of [1, 2, 3, 4]) {
      for (let s = 0; s < 4; s++) {
        G.debug.start({ theme: 'sewers', seed: 5 });
        G.render(c, 0.016);
        G.frame += 4 - (G.frame % 4) + s;
        const r = G.floor.rooms.find(r => r.type === 'combat');
        const m = G.freeSpot(r, 0, 8);
        const q = G.players[0];
        q.x = q.safeX = m.x;
        q.y = q.safeY = m.y;
        for (let i = 0; i < 6; i++) {
          for (let k = 0; k < per; k++) G.update(G.DT);
          G.render(c, per / 60);
        }
        if (!r.seen || !G.floor.seen[(m.y >> 4) * G.floor.w + (m.x >> 4)]) {
          bad.push(60 / per + ' fps +' + s);
        }
      }
    }
    G.updateRooms = was;
    G.settings.dev = dev;
    G.manual = false;
    return bad;
  });
  ok(!dark.length, 'rooms light up at any frame rate ' + dark);
  const T = await p.evaluate(async () => {
    G.manual = true;
    const out = [];
    const n0 = G.errors.length;
    for (const th of Object.keys(G.themes)) {
      G.debug.start({ theme: th, seed: 9 });
      const q = G.players[0];
      if (!G.floor.rooms.every(r => r.seen)) out.push(th + ' not revealed');
      for (const r of G.floor.rooms) {
        q.hp = q.maxHp;
        if (G.roomAt(q.x, q.y) === r) continue;
        G.warp(q, r);
        if (G.roomAt(q.x, q.y) !== r || G.blocked(q.x, q.y, 4, false)) out.push(th + ' ' + r.type);
        G.debug.run(1.2, z => {
          z.hp = z.maxHp;
          z.input.mx = z.input.my = 0;
        });
      }
    }
    G.manual = false;
    return { out, errs: G.errors.slice(n0) };
  });
  ok(!T.out.length && !T.errs.length, 'travel into every room of all biomes ' + JSON.stringify(T));
  ok(
    await p.evaluate(() => {
      const n = G.net.role;
      G.net.role = 'guest';
      const r = !G.dev.on() && G.dev.mult() === 1 && !G.dev.key('Equal');
      G.net.role = n;
      return r;
    }),
    'a guest gets nothing',
  );
  await p.evaluate(() => {
    G.debug.start({ theme: 'sewers', seed: 4 });
    G.settings.dev = false;
    G.dev.sync();
  });
  ok((await hurt())[0] === 10, 'off again: normal damage');
  const E = await p.evaluate(() => G.errors);
  ok(!E.length, 'no errors ' + JSON.stringify(E).slice(0, 400));
  // doors only close on somebody: in, and straight back out before they shut
  const out = await p.evaluate(() => {
    G.manual = true;
    const bad = [];
    for (const n of [1, 2]) {
      for (const ty of ['combat', 'elite', 'boss']) {
        for (const dash of [0, 1]) {
          G.debug.start({ cls: 'warden', floor: 1, seed: 9, n });
          G.god = true;
          const P = G.players;
          const st = k => {
            for (let i = 0; i < k; i++) G.update(G.DT);
          };
          let mv = [0, 0];
          let dd = 0;
          G.bot = q =>
            Object.assign(q.input, { mx: mv[0], my: mv[1], fire: false, a1: false, a2: false, ult: false, dash: !!dd });
          const r = G.floor.rooms.find(q => q.type === ty);
          const T = G.doorTiles(r.doors[0]);
          const cx = (T[0][0] + T[1][0]) * 8 + 8;
          const cy = (T[0][1] + T[1][1]) * 8 + 8;
          const o = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0],
          ].find(v => G.inRoom(r, cx - v[0] * 24, cy - v[1] * 24));
          const shut = () => T.some(([x, y]) => G.tile(x, y) === G.T.SHUT);
          P.forEach((q, i) => {
            q.local = true;
            q.x = cx + o[0] * (22 + i * 12);
            q.y = cy + o[1] * (22 + i * 12);
          });
          mv = [-o[0], -o[1]];
          for (let i = 0; i < 300 && r.state !== 'active'; i++) st(1);
          mv = o;
          dd = dash;
          st(2);
          dd = 0;
          st(60);
          const a = shut();
          mv = [-o[0], -o[1]];
          st(200);
          if (r.state !== 'active' || a || !shut() || !P.every(q => G.inRoom(r, q.x, q.y))) {
            bad.push([n, ty, dash, r.state, a, shut()].join());
          }
        }
      }
    }
    G.bot = null;
    return bad;
  });
  ok(!out.length, 'nobody is locked out of a room they stepped back out of ' + out.join(' | '));

  // the second attack, with a real mouse: every hero has one, and one that charges waits for the button to come up
  const q = await b.newPage();
  q.on('pageerror', e => ok(false, 'second attack: ' + e.message));
  await q.goto(`http://localhost:${srv.address().port}/`);
  await q.waitForTimeout(400);
  await q.mouse.move(700, 300);
  let blasts = 0;
  for (const cls of await q.evaluate(() => Object.keys(G.classes))) {
    await q.evaluate(cls => {
      G.manual = true;
      G.debug.start({ cls, theme: 'sewers', seed: 3 });
      G.god = true;
      G.debug.run(0.5);
    }, cls);
    const step = () =>
      q.evaluate(() => {
        for (let i = 0; i < 20; i++) {
          G.input.poll(G.players[0]);
          G.update(G.DT);
        }
        const p = G.players[0];
        return { wound: p.charge, cd: p.cd.alt, charges: !!G.classes[p.cls].alt.charge };
      });
    await q.mouse.down({ button: 'right' });
    const held = await step();
    await q.mouse.up({ button: 'right' });
    const after = await step();
    ok(
      held.charges ? held.wound > 0.2 && !(held.cd > 0) && !after.wound && after.cd > 0 : held.cd > 0,
      `${cls}: right click ${JSON.stringify([held, after])}`,
    );
    if (cls === 'cinderwitch') {
      await q.mouse.down({ button: 'right' });
      blasts = await q.evaluate(() => {
        let seen = 0;
        for (let i = 0; i < 6; i++) {
          G.input.poll(G.players[0]);
          G.update(G.DT);
          seen += G.strikes.some(s => s.vis === 'fireburst') ? 1 : 0;
        }
        return seen;
      });
      await q.mouse.up({ button: 'right' });
    }
  }
  ok(blasts > 0, 'a second press sets the fireball off');
} finally {
  await b.close();
  srv.close();
}
console.log(bad ? bad + ' problems' : 'ALL OK');
process.exit(bad ? 1 : 0);
