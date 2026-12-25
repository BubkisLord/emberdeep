// usage: node tools/taverntest.mjs [shot.png]   — the tavern online: server.cjs on 127.0.0.1:5000, three real pages, no internet.
//  Everybody sees everybody walk · no two players are ever the same hero, also when two ask at once · ready at the stairs · a run · everybody comes back up with the room intact · the bench.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { WebSocket } = createRequire(import.meta.url)('../server/ws');
const Relay = createRequire(import.meta.url)('../js/relay.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'embertav-'));
const off = path.join(dir, 'offline.cjs');
fs.writeFileSync(off, 'globalThis.fetch = async () => { throw Error("offline"); };');
let fails = 0;
const ok = (c, m) => {
  if (!c) fails++;
  console.log((c ? '  ok   ' : '  FAIL ') + m);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const env = { ...process.env, BIND: '127.0.0.1', PORT: String(Relay.port), NO_UPDATE: '1' };
delete env.PUBLIC_IPV4;
const srv = spawn(process.execPath, ['--require', off, path.join(root, 'server.cjs')], {
  env,
  stdio: ['ignore', 'pipe', 'inherit'],
});
await new Promise((r, no) => {
  srv.stdout.once('data', r);
  srv.once('exit', () => no(Error('server did not start (is port 5000 free?)')));
});
const URL0 = 'http://127.0.0.1:' + Relay.port;
let b;
const until = async (p, f, ms = 5000, a) => {
  for (const t = Date.now(); Date.now() - t < ms; await sleep(50)) {
    if (await p.evaluate(f, a)) return true;
  }
  return false;
};
try {
  b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: [
      '--no-sandbox',
      '--disable-gpu',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
  const page = async (name, role, address = '') => {
    const p = await (await b.newContext({ viewport: { width: 720, height: 405 } })).newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', e => {
      fails++;
      console.log('  FAIL page error ' + e.message);
    });
    await p.goto(URL0);
    await p.evaluate(n => {
      G.save.name = n;
      G.ui.show('online');
    }, name);
    await p.fill('[data-k=address]', address);
    await p.click(`[data-k=${role}]`);
    ok(await until(p, () => G.ui.current() === 'home' && !!G.net.lobby), name + ' walks in');
    return p;
  };
  const H = await page('Hal', 'host', '127.0.0.1:' + Relay.port);
  const A = await page('Anna', 'join');
  const B = await page('Bo', 'join', URL0.replace('http:', 'ws:') + '/relay');
  const all = [H, A, B];
  const who = p => p.evaluate(() => G.net.lobby.players.map(q => q.cls).join());
  const me = p =>
    p.evaluate(() => {
      const a = G.tavern.locals()[0];
      return { key: a.key, cls: a.cls, x: Math.round(a.x), y: Math.round(a.y) };
    });
  const uniq = async m => {
    await sleep(700);
    const L = await Promise.all(all.map(who));
    const mine = await Promise.all(all.map(me));
    ok(
      L.every(x => x === L[0]) && new Set(L[0].split(',')).size === 3 && new Set(mine.map(x => x.cls)).size === 3,
      m + ': ' + L[0],
    );
  };
  await uniq('three different heroes although all three came as the same one');
  // walking is seen by the others
  await A.keyboard.down('KeyD');
  await sleep(500);
  await A.keyboard.up('KeyD');
  await sleep(500);
  const a = await me(A);
  for (const [n, p] of [
    ['Hal', H],
    ['Bo', B],
  ]) {
    ok(
      await p.evaluate(a => {
        const q = G.tavern.men().find(m => m.key === a.key);
        return q && Math.hypot(q.x - a.x, q.y - a.y) < 3 && !q.away;
      }, a),
      n + ' sees Anna where they stand',
    );
  }
  // behind the bar: round the left end, along the back, out by the stairs; the counter itself stays solid, and Nan answers from that side too
  {
    const at = (x, y) =>
      A.evaluate(
        ([x, y]) => {
          const a = G.tavern.locals()[0];
          a.x = x;
          a.y = y;
          a.path = a.goal = null;
        },
        [x, y],
      );
    const hold = async (k, ms) => {
      await A.keyboard.down(k);
      await sleep(ms);
      await A.keyboard.up(k);
      await sleep(60);
    };
    await at(262, 118);
    await hold('KeyD', 1250);
    const m = await me(A);
    ok(m.x > 340 && m.x < 400 && m.y < 125, 'Anna walks behind the bar: ' + m.x + ',' + m.y);
    ok(
      await until(
        H,
        a => {
          const q = G.tavern.men().find(o => o.key === a.key);
          return q && Math.hypot(q.x - a.x, q.y - a.y) < 3;
        },
        2000,
        m,
      ),
      'Hal sees them there',
    );
    await at(378, 118);
    await sleep(100);
    ok((await A.evaluate(() => (G.tavern.locals()[0].near || {}).id)) === 'nan', 'Nan can be talked to from behind');
    await hold('KeyS', 500);
    ok((await me(A)).y < 126, 'nobody walks through the counter');
    await at(378, 118);
    await hold('KeyD', 900);
    ok((await me(A)).x > 430, 'and out at the other end');
    await at(a.x, a.y);
    await sleep(300);
  }
  // heroes
  const use = (p, id) => p.evaluate(id => G.tavern.onUse(G.tavern.thing(id), G.tavern.locals()[0]), id);
  const hc = (await me(H)).cls;
  await use(A, 'coats');
  ok(
    (await A.evaluate(c => document.querySelector(`[data-k=h_${c}]`).getAttribute('aria-disabled'), hc)) === 'true',
    'the host’s hero cannot be picked',
  );
  await A.evaluate(c => document.querySelector(`[data-k=h_${c}]`).click(), hc);
  ok((await me(A)).cls !== hc, 'pressing it changes nothing');
  await A.keyboard.press('Escape');
  await A.evaluate(c => G.net.setMe({ cls: c }), hc);
  await uniq('a page that asks anyway is refused');
  const free = await H.evaluate(() => Object.keys(G.classes).filter(c => !G.net.lobby.players.some(p => p.cls === c)));
  await Promise.all(
    [A, B].map(async p => {
      await use(p, free[0]);
      await p.click('[data-k=t_swap]');
    }),
  );
  await uniq(`two ask for ${free[0]} at once`);
  ok((await who(H)).includes(free[0]), 'one of them got it');
  // the stairs
  await use(H, 'door');
  ok(
    (await H.evaluate(() => document.querySelector('[data-k=go]').getAttribute('aria-disabled'))) === 'true',
    'the host waits',
  );
  await use(A, 'door');
  await use(B, 'door');
  ok(
    await until(H, () => !document.querySelector('[data-k=go]').getAttribute('aria-disabled')),
    'everybody ready at the stairs',
  );
  if (process.argv[2]) await A.screenshot({ path: process.argv[2] });
  await H.click('[data-k=go]');
  ok(
    (await Promise.all(all.map(p => until(p, () => G.state === 'play' && G.locals().length === 1)))).every(Boolean),
    'down they go',
  );
  ok((await H.evaluate(() => new Set(G.players.map(p => p.cls)).size)) === 3, 'as three different heroes');
  await sleep(500);
  await H.evaluate(() => G.endRun(false));
  ok((await Promise.all(all.map(p => until(p, () => G.ui.seq())))).every(Boolean), 'the run ends');
  await sleep(500);
  for (const p of all) {
    await p.keyboard.press('KeyX');
    await until(p, () => G.ui.current() === 'end');
    await sleep(450);
    await p.keyboard.press('KeyX');
  }
  ok(
    (
      await Promise.all(all.map(p => until(p, () => G.ui.current() === 'home' && G.net.lobby.players.length === 3)))
    ).every(Boolean),
    'all back in the tavern, room intact',
  );
  await sleep(600);
  ok(
    await until(B, () => G.tavern.men().length === 3 && G.tavern.men().every(m => m.local || !m.away)),
    'and they can see each other',
  );
  ok(await H.evaluate(() => G.net.lobby.players.every(p => p.isHost || !p.ready)), 'nobody is ready yet');
  ok(await A.evaluate(() => !!G.people.news()), 'Nan wants a word');
  // a full house: the fifth holds no hero until a seat opens
  const raw = () =>
    new Promise(r => {
      const w = new WebSocket(
        `ws://127.0.0.1:${Relay.port}/relay?role=guest&token=${Math.random().toString(16).slice(2).padEnd(32, '0').slice(0, 32)}`,
      );
      w.on('message', d => {
        const m = JSON.parse(d);
        if (m.welcome) r({ w, id: m.welcome });
      });
    });
  const v = await H.evaluate(
    () =>
      new Promise(r => {
        const s = WebSocket.prototype.send;
        WebSocket.prototype.send = function (d) {
          const m = JSON.parse(d);
          if (m.k === 'l') {
            WebSocket.prototype.send = s;
            r(m.v);
          }
          return s.call(this, d);
        };
      }),
  );
  const four = await raw();
  const five = await raw();
  const hi = (o, n, c) => o.w.send(JSON.stringify({ k: 'j', f: o.id, v, n, c, r: 1, m: {}, q: 1 }));
  hi(four, 'Four', hc);
  await sleep(200);
  hi(five, 'Five', hc);
  await sleep(400);
  let L = await H.evaluate(() => G.net.lobby.players.map(p => p.cls));
  ok(L.length === 5 && L[4] === null && new Set(L.slice(0, 4)).size === 4, 'the bench has no hero: ' + L);
  five.w.send(JSON.stringify({ k: 't', f: five.id, d: [250, 200, 1, 0, 0, 0] }));
  four.w.send(JSON.stringify({ k: 't', f: four.id, d: ['x', {}, 1] }));
  await sleep(300);
  ok(
    await H.evaluate(k => {
      const m = G.tavern.men().find(m => m.key === k);
      return m.cls === null && Math.abs(m.x - 250) < 4;
    }, five.id),
    'but walks about all the same',
  );
  four.w.close();
  await sleep(400);
  L = await H.evaluate(() => G.net.lobby.players.map(p => p.cls));
  ok(L.length === 4 && L.every(Boolean) && new Set(L).size === 4, 'and gets one when a seat opens: ' + L);
  five.w.close();
  await B.evaluate(() => G.ui.show('hall'));
  await B.click('[data-k=leave]');
  ok(
    await until(B, () => !G.net.role && G.ui.current() === 'home' && G.tavern.men().length === 1),
    'Bo leaves and is alone in their own tavern',
  );
  await H.evaluate(() => G.net.leave());
  ok(await until(A, () => G.ui.current() === 'closed'), 'host gone: Anna is told');
  await A.click('[data-k=go]');
  ok(await until(A, () => G.ui.walking()), 'and carries on alone');
  for (const p of all) {
    const e = await p.evaluate(() => [...new Set(G.errors)]);
    ok(!e.length, 'no errors ' + e.slice(0, 4).join(' | '));
  }
} catch (e) {
  fails++;
  console.log('  FAIL exception ' + e.stack.split('\n').slice(0, 3).join(' '));
} finally {
  if (b) await b.close();
  srv.kill();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} FAILED` : 'ALL OK');
process.exit(fails ? 1 : 0);
