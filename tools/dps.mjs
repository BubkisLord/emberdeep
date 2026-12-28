// node tools/dps.mjs [heroes|all] [--sec 40] [--kits] — damage a second and healing a minute for every hero with no relics or perks, against 1, 4 and 8 practice foes that stand still. --kits also tries every ability variant.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const V = process.argv.slice(2);
const iS = V.indexOf('--sec');
const sec = iS >= 0 ? +V[iS + 1] : 40;
const kits = V.includes('--kits');
const pick = V[0] && !V[0].startsWith('--') && V[0] !== 'all' ? V[0].split(',') : null;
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
  const list = await p.evaluate(
    ([pick, kits]) => {
      const L = [];
      for (const id of pick || Object.keys(G.classes)) {
        L.push([id, {}]);
        if (kits) {
          for (const s of ['fire', 'a1', 'a2', 'ult']) {
            for (const v in (G.classes[id].variants || {})[s] || {}) L.push([id, { [s]: v }]);
          }
        }
      }
      return L;
    },
    [pick, kits],
  );
  console.log('hero                      primary 1/4/8 foes  both attacks       whole kit 1/4/8 foes   heals/min');
  for (const [id, load] of list) {
    const r = await p.evaluate(
      async ([id, load, sec]) => {
        G.manual = true;
        G.settings.music = 0;
        const RG = { warden: 24, shade: 24, gravedigger: 26, werewolf: 24 };
        const one = (n, kit, hurt) => {
          G.debug.start({ cls: id, theme: 'sewers', seed: 3 });
          const q = G.players[0];
          q.meta = { ...(q.meta || {}), load };
          const room = G.floor.rooms.find(r => r.type === 'boss');
          const c = G.roomCenter(room);
          for (const r of G.floor.rooms) r.entered = true;
          for (const o of G.objs.slice()) {
            if (o.room === room) G.delObj(o);
          }
          const px = c.x - (RG[id] || G.classes[id].botRange || 90) / 2 - 10;
          const D = [];
          for (let i = 0; i < n; i++) {
            const e = G.spawnEnemy('foundry_boss', c.x, c.y);
            if (!e) continue;
            e.type = Object.keys(G.enemies).find(
              k => !G.enemies[k].boss && !G.enemies[k].onHurt && !G.enemies[k].heavy,
            );
            e.r = 8;
            e.maxHp = e.hp = 1e7;
            e.room = room;
            D.push(e);
          }
          const at = i => {
            const k = RG[id] ? 13 : 24;
            return [
              px +
                (RG[id] || (G.classes[id].botRange || 90) * 0.75) +
                (i % 2) * k +
                ((i >> 2) & 1) * k * 2 * (n > 4 ? 0.5 : 1),
              c.y + (((i >> 1) & 1) * 2 - 1) * (n > 1 ? k * 0.5 : 0) + (i >> 2) * k * (i & 2 ? 1 : -1) * 0.8,
            ];
          };
          let heal = 0;
          let last = 0;
          q.maxHp = 9;
          q.hp = hurt ? 3 : 9;
          last = q.hp;
          const bot = z => {
            const I = z.input;
            z.x = px;
            z.y = c.y;
            I.mx = I.my = 0;
            I.dash = I.use = false;
            I.aim = G.ang(z.x, z.y - 4, at(0)[0] + (n > 1 ? 8 : 0), c.y - 4);
            const far = G.dist(z.x, z.y, ...at(0)) - 5;
            I.alt = kit > 0 && G.wantAlt(z, far);
            I.fire = !(id === 'falconer' && z.data.draw >= 0.46);
            const K = G.classes[id];
            const may = k => !K.botOk || K.botOk(z, k);
            I.a1 = kit > 1 && may('a1') && z.cd.a1 <= 0 && G.frame % 6 < 3;
            I.a2 = kit > 1 && may('a2') && z.cd.a2 <= 0 && G.frame % 6 >= 3;
            I.ult = kit > 1 && z.ult >= 100 && G.frame % 4 < 2;
          };
          const B = G.bot;
          G.bot = bot;
          q.dealt = 0;
          for (let f = 0; f < sec * 60; f++) {
            D.forEach((e, i) => {
              const [x, y] = at(i);
              e.x = x;
              e.y = y;
              e.hp = 1e7;
              e.kbx = e.kby = 0;
              e.spawnT = 0;
              e.t = 0;
              e.stunOk = 0;
              e.flags &= ~48;
              e.status.stun = 1;
            });
            G.bullets = G.bullets.filter(u => u.team !== 'e');
            G.strikes = G.strikes.filter(u => u.team !== 'e');
            G.update(G.DT);
            if (q.hp > last) heal += q.hp - last;
            if (hurt) q.hp = 3;
            last = q.hp;
            q.downed = q.dead = false;
          }
          G.bot = B;
          return [q.dealt / sec, (heal * 60) / sec];
        };
        const out = {
          a: [1, 4, 8].map(n => Math.round(one(n, 0)[0])),
          b: [1, 4, 8].map(n => Math.round(one(n, 1)[0])),
          k: [1, 4, 8].map(n => Math.round(one(n, 2)[0])),
          h: [1, 4].map(n => +one(n, 2, 1)[1].toFixed(1)),
        };
        return { ...out, err: G.errors.splice(0).slice(0, 2) };
      },
      [id, load, sec],
    );
    if (r.err.length) bad++;
    console.log(
      (id + ' ' + Object.values(load).join('')).padEnd(24),
      r.a.join(' / ').padStart(18),
      r.b.join(' / ').padStart(18),
      r.k.join(' / ').padStart(22),
      '    ',
      r.h.join(' / '),
      r.err.length ? JSON.stringify(r.err) : '',
    );
  }
} finally {
  await b.close();
  srv.close();
}
process.exit(bad ? 1 : 0);
