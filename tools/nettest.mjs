// usage: node tools/nettest.mjs [theme]   — direct play end to end: server.cjs on 127.0.0.1:5000, real pages in headless Chrome, no internet.
//  1 raw sockets: seats, who may kick, who is let back in · 2 two players run, a late spectator watches, switches target, a kick, a refused return, then the spectator plays · 3 a cut line: the hero waits and comes back.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const theme = process.argv[2] || '';
const { WebSocket } = createRequire(import.meta.url)('../server/ws');
const Relay = createRequire(import.meta.url)('../js/relay.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'embernet-'));
for (const f of ['index.html', 'js', 'css', 'server', 'server.cjs']) {
  fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
} // frozen copy: files may change while we test
fs.writeFileSync(path.join(dir, 'offline.cjs'), 'globalThis.fetch = async () => { throw Error("offline"); };');
let fails = 0;
const ok = (c, m) => {
  if (!c) fails++;
  console.log((c ? '  ok   ' : '  FAIL ') + m);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL0 = 'http://127.0.0.1:' + Relay.port;
async function serve() {
  const env = { ...process.env, BIND: '127.0.0.1', PORT: String(Relay.port), PUBLIC_IPV4: '1.1.1.1', NO_UPDATE: '1' };
  const s = spawn(process.execPath, ['--require', path.join(dir, 'offline.cjs'), path.join(dir, 'server.cjs')], {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  s.stderr.on('data', d => {
    log += d;
  });
  await new Promise((r, no) => {
    s.stdout.once('data', r);
    s.once('exit', () => no(Error('server did not start: ' + log.trim())));
  });
  return s;
}
let srv = await serve();
let b = null;
try {
  console.log('== server');
  {
    const open = (role, token) =>
      new Promise(r => {
        const w = new WebSocket(`ws://127.0.0.1:${Relay.port}/relay?role=${role}${token ? '&token=' + token : ''}`);
        const o = { w, got: [], code: 0, why: '', say: m => w.send(JSON.stringify({ f: o.id, ...m })) };
        w.on('message', d => {
          const m = JSON.parse(d);
          if (m.welcome) {
            o.id = m.welcome;
            r(o);
          } else {
            o.got.push(m);
          }
        });
        w.on('close', (c, y) => {
          o.code = c;
          o.why = String(y);
          r(o);
        });
        w.on('error', () => {});
      });
    const T = n => String(n).repeat(32);
    const h = await open('host', T(0));
    const g = [];
    for (let i = 1; i < 8; i++) g.push(await open('guest', T(i)));
    ok(
      g.every(x => x.id),
      'seven guests fit',
    );
    const late = await open('guest', T(9));
    ok(
      h.got.some(m => m.publicIP === '1.1.1.1' && m.port === Relay.port),
      'host sees public IP and port',
    );
    ok(
      g.every(guest => guest.got.every(m => !('publicIP' in m))),
      'guests do not receive the public IP lookup',
    );
    ok(late.code === 4003, 'ninth person: ' + late.why);
    g[0].say({ k: 'k', to: g[1].id });
    g[0].say({ k: 'j', n: 'x' });
    await sleep(150);
    ok(!g[1].code, 'a guest cannot kick');
    ok(h.got.some(m => m.k === 'j') && !g[2].got.some(m => m.k === 'j'), 'hellos reach only the host');
    h.say({ k: 'k', to: h.id });
    h.say({ k: 'k', to: g[1].id });
    await sleep(150);
    ok(!h.code && g[1].code === 4005 && /sent you home/.test(g[1].why), 'host kicks: ' + g[1].why);
    ok(
      g[2].got.some(m => m.k === 'b' && m.f === g[1].id),
      'the others hear that they left',
    );
    ok(
      (await open('guest', T(2))).code === 4005 && (await open('guest')).code === 4005,
      'same browser, or same address without a token: refused',
    );
    const other = await open('guest', T(8));
    ok(other.id, 'somebody else at that address may still join');
    h.w.close();
    await sleep(150);
    ok(g[0].code === 4004, 'host left → ' + g[0].why);
    const h2 = await open('host', T(0));
    const again = await open('guest', T(2));
    ok(again.id, 'a new party starts with a clean slate');
    h2.w.close();
    await sleep(100);
  }
  console.log('== game');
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
  const address = '127.0.0.1';
  const page = async name => {
    const c = await b.newContext({ viewport: { width: 480, height: 270 } });
    const p = await c.newPage();
    p.on('pageerror', e => {
      fails++;
      console.log('  PAGEERROR', name, e.message);
    });
    p.on('console', m => {
      if (/^\[/.test(m.text())) console.log(`  ${name}: ${m.text().slice(0, 260)}`);
    });
    // so that a test can cut the line
    await p.addInitScript(() => {
      const Real = window.WebSocket;
      window.WebSocket = class extends Real {
        constructor(...a) {
          super(...a);
          window.__line = this;
        }
      };
    });
    await p.goto(URL0, { waitUntil: 'load' });
    await p.evaluate(() => {
      window.__ev = [];
      G.on('net:closed', r => __ev.push(r));
      for (let i = 0; i < 200; i++) {
        G.perks['test_perk_' + i] = {
          name: 'T' + i,
          stats: { dmg: 0.001 * (i + 1) },
          ...(i % 9 ? {} : { mul: { speed: 1.001 } }),
        };
      }
    });
    return p;
  };
  const until = async (p, f, ms, a) => {
    try {
      await p.waitForFunction(f, a, { timeout: ms, polling: 50 });
      return true;
    } catch (e) {
      return false;
    }
  };
  // the peer behind a name, found and read in one step: on a busy machine a guest can drop and return between two
  const peerOf = async name => {
    const found = await H.waitForFunction(n => (G.net.lobby.players.find(p => p.name === n) || {}).peer, name, {
      timeout: 20000,
      polling: 50,
    });
    return found.jsonValue();
  };
  const world = () => ({
    n: G.floor.n,
    th: G.floor.theme.id,
    state: G.state,
    objs: G.objs.length,
    objH: G.objs
      .map(o => o.id + o.type + JSON.stringify(Object.entries(o.s).sort()))
      .sort()
      .join(),
    objPos: G.objs.map(o => [o.id, o.x, o.y]),
    tiles: G.hash(Array.from(G.floor.tiles).join() + Array.from(G.floor.meta).join()),
    rooms: G.floor.rooms.map(r => r.state + (r.seen ? '+' : '-')).join(),
    money: [G.players.map(p => p.gold).join('/'), G.run.keys, G.run.kills].join(),
    enemies: G.enemyList
      .map(e => e.id + e.type + (e.elite || ''))
      .sort()
      .join(),
    foes: G.enemyList.length,
    pos: G.enemyList.map(e => [e.id, e.x, e.y]),
    strikes: G.strikes
      .map(s => s.sid)
      .sort()
      .join(),
    players: G.players.map(p => ({
      id: p.id,
      name: p.name,
      cls: p.cls,
      maxHp: p.maxHp,
      meta: JSON.stringify(p.meta),
      stats: JSON.stringify(p.stats),
      relics: p.relics.join(),
      infuse: JSON.stringify(p.infuse),
      x: p.x,
      y: p.y,
    })),
  });
  // the entries of one list that the other lacks
  const only = (one, other) => {
    const entries = list => String(list).split(/,(?=\d+[a-z])/);
    const known = new Set(entries(other));
    return entries(one)
      .filter(entry => !known.has(entry))
      .join(' ')
      .slice(0, 300);
  };
  // how far apart the same things stand on two machines at most
  const apart = (one, other) =>
    Math.max(
      0,
      ...one.map(([id, x, y]) => {
        const twin = other.find(q => q[0] === id);
        return twin ? Math.hypot(twin[1] - x, twin[2] - y) : 0;
      }),
    );
  // some objects never stop drifting, and the machines are not looked at in the same instant
  const OBJECT_SLACK = 4;
  const agree = async (what, P, strikes) => {
    let W; // biome objects keep moving, so machines sampled mid-change get a few chances to agree; print only what still differs
    for (let k = 0; k < 6; k++) {
      W = await Promise.all(P.map(p => p.evaluate(world)));
      if (
        W.every(
          w =>
            apart(w.objPos, W[0].objPos) <= OBJECT_SLACK &&
            ['tiles', 'objH', 'rooms', 'money', 'enemies', ...(strikes ? ['strikes'] : [])].every(
              q => w[q] === W[0][q],
            ),
        )
      ) {
        break;
      }
      const sp = t => String(t).split(/,(?=\d+[a-z])/);
      const A = new Set(sp(W[0].objH));
      const Z = W.slice(1).flatMap(w => sp(w.objH).filter(q => !A.has(q)));
      if (Z.length) {
        console.log('       (settling ' + k + ': ' + Z.slice(0, 3).join(' ').slice(0, 200) + ')');
      }
      await new Promise(r => setTimeout(r, 450));
    }
    const H = W[0];
    W.slice(1).forEach((w, i) => {
      const d = [
        'n',
        'th',
        'state',
        'tiles',
        'objH',
        'rooms',
        'money',
        'enemies',
        ...(strikes ? ['strikes'] : []),
      ].filter(k => w[k] !== H[k]);
      ok(
        !d.length,
        `${what} #${i + 1}: same world (${H.th}, ${H.objs} objects, ${H.foes} foes, gold,keys,kills ${H.money})${d.length ? ' DIFFERS ' + d.map(k => k + ' ' + only(H[k], w[k]) + ' | ' + only(w[k], H[k])) : ''}`,
      );
      const far = apart(w.pos, H.pos);
      const drift = apart(w.objPos, H.objPos);
      ok(drift <= OBJECT_SLACK, `${what} #${i + 1}: objects within ${drift.toFixed(1)} px`);
      const bad =
        H.players.length !== w.players.length ||
        w.players.some(p => {
          const q = H.players.find(z => z.id === p.id);
          return (
            !q ||
            ['name', 'cls', 'maxHp', 'meta', 'stats', 'relics', 'infuse'].some(k => p[k] !== q[k]) ||
            Math.hypot(p.x - q.x, p.y - q.y) > 12
          );
        });
      ok(
        !bad && far < 24,
        `${what} #${i + 1}: same ${H.players.length} player(s) with equal meta, stats and relics; foes within ${far.toFixed(1)} px`,
      );
    });
    return W;
  };
  const calm = P =>
    Promise.all(
      P.map(p =>
        p.evaluate(() => {
          G.god = true;
          G.bot = q => {
            const I = q.input;
            I.mx = I.my = 0;
            I.fire = I.alt = I.a1 = I.a2 = I.ult = I.dash = I.use = false;
          };
        }),
      ),
    );
  const freeze = p =>
    p.evaluate(() => {
      G.realRooms = G.realRooms || G.updateRooms;
      G.updateRooms = () => {};
      G.coros = [];
      for (const e of G.enemyList) {
        e.co = null;
        e.status = {};
        G.enemies[e.type] = { ...G.enemies[e.type], think: null, brain: null };
      }
    });
  const H = await page('host');
  const A = await page('guest');
  const S = await page('spectator');
  const meta = {
    stats: { maxHp: 2, luck: 0.5 },
    load: { a1: 'nope', ult: '__proto__' },
    perks: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['test_perk_' + i, 1 + (i % 3)])),
    ec: 3,
    evil: { a: 1 },
  };
  await H.evaluate(m => {
    G.net.setMe({ cls: 'warden', meta: m });
    return G.net.host({ name: 'Host<b>' });
  }, meta);
  await A.evaluate(() => {
    G.save.name = 'Anna';
  });
  await A.evaluate(
    ([c, m]) =>
      G.net
        .join({ address: c, name: 'Anna' })
        .then(() =>
          G.net.setMe({
            cls: 'shade',
            ready: true,
            meta: { ...m, perks: { ...m.perks, unknown: 5, test_perk_3: 'x', test_perk_4: 1e9, test_perk_5: -2 } },
          }),
        ),
    [address, meta],
  );
  ok(await until(H, () => G.net.lobby.players.length === 2 && G.net.lobby.players[1].ready, 4000), 'lobby of two');
  await H.evaluate(t => {
    G.net.start({ seed: 77, diff: 0 });
    if (t && G.themes[t]) {
      G.run.forceTheme = t;
      G.cast('floor', G.themes[t].floor);
      G.run.forceTheme = null;
    }
  }, theme);
  ok(await until(A, () => G.state === 'play' && G.locals().length === 1, 5000), 'both in the run');
  ok(
    await A.evaluate(() => {
      const m = G.locals()[0].meta;
      return (
        Object.keys(m.perks).length === 198 &&
        !m.perks.unknown &&
        m.perks.test_perk_4 === 99 &&
        !m.load &&
        !m.evil &&
        m.ec === 3
      );
    }),
    'meta sanitised, 198 perks kept',
  );
  // fight a little, then somebody comes late
  for (const p of [H, A]) {
    await p.evaluate(() => {
      const r = G.floor.rooms.find(r => r.type === 'combat');
      const c = G.roomCenter(r);
      G.god = true;
      for (const q of G.locals()) {
        q.x = c.x + q.slot * 14;
        q.y = c.y + 16;
      }
      G.bot = G.debug.bot;
    });
  }
  await until(H, () => G.enemyList.length > 0, 5000);
  await sleep(2500);
  await calm([H, A]);
  await H.evaluate(() => {
    G.addGold(17, G.players[1]);
    G.giveRelic(G.players[1], Object.keys(G.relics)[0]);
    G.giveRelic(G.players[1], Object.keys(G.relics)[3]);
    for (const id of ['matchbox', 'matchbox', 'coldsnap', 'f_steam']) G.giveRelic(G.players[1], id);
    G.cast('infuse', G.players[1].id, 'a1', 'ember');
    G.cast('infuse', G.players[0].id, 'ult', 'storm');
    if (!G.enemyList.length) {
      G.spawnEnemy(Object.keys(G.enemies)[0], G.players[0].x + 70, G.players[0].y, { hpMul: 30 });
    }
    G.strike({ team: 'e', shape: 'circle', x: 40, y: 40, r: 20, delay: 1, active: 40, dmg: 1 });
  });
  const saved = await S.evaluate(() => JSON.stringify([G.save.stats, G.save.embers]));
  ok(await until(A, () => G.locals()[0].gold >= 17, 2000), 'gold reaches one purse');
  {
    await H.evaluate(() => {
      for (const o of G.objs.slice()) {
        if (o.type === 'd_coin') G.delObj(o);
      }
    });
    await sleep(400);
    // nobody picks up a stray coin while we count
    const was = await H.evaluate(() => G.players.map(p => p.gold));
    await A.evaluate(() => {
      G.toHost('r_gold', 5, G.locals()[0].id);
      G.toHost('r_gold', -9, G.players.find(p => !p.local).id);
    });
    await sleep(500);
    const L = await Promise.all([H, A].map(p => p.evaluate(() => G.players.map(q => q.gold).join())));
    ok(
      L[0] === [was[0], was[1] + 5].join() && L[1] === L[0],
      'own purses: a guest earns for themselves and cannot touch the host\u2019s ' + was + ' > ' + L.join(' | '),
    );
  }
  const said = await S.evaluate(
    ([c, m]) => {
      G.net.setMe({ cls: 'tinker', meta: m });
      return G.net.join({ address: c, name: 'Late' }).then(
        l => 'in',
        e => e.message,
      );
    },
    [address, meta],
  );
  ok(said === 'in', 'late joiner admitted: ' + said);
  ok(await until(S, () => G.net.spectating && G.state === 'play', 6000), 'watching the run');
  ok(await S.evaluate(() => G.locals().length === 0 && G.players.length === 2), 'no hero of their own');
  await freeze(H);
  await sleep(1500);
  await agree('late joiner', [H, S, A], true);
  ok(
    (
      await Promise.all(
        [H, A, S].map(p =>
          p.evaluate(() =>
            [
              G.lvOf(G.players[1], 'matchbox'),
              G.shown(G.players[1]).includes('f_steam'),
              G.players[1].infuse.a1,
              G.players[0].infuse.ult,
            ].join(),
          ),
        ),
      )
    ).every(x => x === '2,true,ember,storm'),
    'stars, fusions and infusions are the same everywhere, late joiner included',
  );
  ok(
    (await Promise.all([H, A, S].map(p => p.evaluate(() => G.net.lobby.players.map(q => +q.spectating).join())))).every(
      x => x === '0,0,1',
    ),
    'lobby rows show who is watching',
  );
  // whom the camera follows
  await A.evaluate(() => {
    const p = G.locals()[0];
    p.x += 0;
  });
  const cam = () =>
    S.evaluate(() => {
      const p = G.player(G.net.spectate.target);
      return [p && p.name, p ? Math.round(G.dist(p.x, p.y, G.cam.x, G.cam.y)) : 999];
    });
  let c = await cam();
  ok(/^Host/.test(c[0]) && c[1] < 40, 'camera on the host: ' + c);
  await S.evaluate(() => G.net.spectate.next());
  await sleep(900);
  c = await cam();
  ok(c[0] === 'Anna' && c[1] < 40, 'next(): ' + c);
  await S.evaluate(() => {
    G.net.spectate.prev();
    G.net.spectate.next();
  });
  // whatever a spectator's page tries stays there
  const gold = await H.evaluate(() =>
    [G.players.map(p => p.gold).join('/'), G.net.stats.rejected, G.enemyList.length].join(),
  );
  await S.evaluate(() => {
    G.net.broadcast('fx', ['hurt', 1, 1]);
    G.net.broadcast('relic', [1, Object.keys(G.relics)[1]]);
    G.toHost('r_gold', 50, 1);
    G.toHost('dmg', G.enemyList[0] ? G.enemyList[0].id : 1, 9999, 0, 0, 0, 1);
    G.toHost('warp', 1, 0);
  });
  await sleep(500);
  ok(
    (await H.evaluate(() =>
      [G.players.map(p => p.gold).join('/'), G.net.stats.rejected, G.enemyList.length].join(),
    )) === gold,
    'a spectator cannot touch the game',
  );
  // next floor, then quick travel by the guest
  await H.evaluate(() => {
    G.enemyList.slice().forEach(e => G.killEnemy(e, 0, true));
    G.nextFloor();
  });
  ok((await until(S, () => G.floor.n === 2, 4000)) && (await until(A, () => G.floor.n === 2, 4000)), 'next floor');
  await sleep(1500);
  await agree('floor 2', [H, A, S]);
  const rid = await H.evaluate(() => {
    const r = G.floor.rooms.find(
      r => !['start', 'combat', 'elite', 'miniboss', 'boss', 'puzzle', 'secret', 'supersecret'].includes(r.type),
    );
    const c = G.roomCenter(r);
    G.emit('roomEnter', r);
    G.cast('d_state', r.id, 'clear', 'roomEnter');
    return r.id;
  });
  await sleep(300);
  await A.evaluate(id => {
    G.revealRoom(G.floor.rooms[id]);
    G.warp(G.locals()[0], G.floor.rooms[id]);
  }, rid);
  await H.evaluate(id => G.revealRoom(G.floor.rooms[id]), rid);
  await sleep(300);
  await A.evaluate(id => G.warp(G.locals()[0], G.floor.rooms[id]), rid);
  await sleep(600);
  const at = await Promise.all(
    [H, A, S].map(p =>
      p.evaluate(() => {
        const q = G.players.find(q => q.name === 'Anna');
        const r = G.roomAt(q.x, q.y);
        return r && r.id;
      }),
    ),
  );
  ok(
    at.every(x => x === rid),
    `guest warped to room ${rid}, seen at ${at}`,
  );
  // one-way doors: the host walks into a fight alone, the guest stays outside until they choose to follow
  const way = await H.evaluate(() => {
    G.god = true;
    const r = G.floor.rooms.find(q => q.type === 'combat' && !q.entered);
    const d = r.doors[0];
    const [t, u] = G.doorTiles(d);
    const x = (t[0] + u[0]) * 8 + 8;
    const y = (t[1] + u[1]) * 8 + 8;
    const v = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ].find(q => G.inRoom(r, x - q[0] * 24, y - q[1] * 24));
    return { id: r.id, x, y, v };
  });
  const at2 = k => [way.x + way.v[0] * k, way.y + way.v[1] * k];
  await A.evaluate(([x, y]) => {
    G.god = true;
    G.bot = q => {
      q.input.mx = q.input.my = 0;
      q.input.fire = false;
    };
    const p = G.locals()[0];
    p.x = p.safeX = x;
    p.y = p.safeY = y;
  }, at2(24));
  await H.evaluate(([x, y]) => {
    G.updateRooms = G.realRooms || G.updateRooms;
    G.bot = q => {
      q.input.mx = q.input.my = 0;
      q.input.fire = false;
    };
    const p = G.locals()[0];
    p.x = x;
    p.y = y;
  }, at2(-50));
  await sleep(2500);
  const o1 = await A.evaluate(
    ([id, x, y]) => {
      const p = G.locals()[0];
      const r = G.floor.rooms[id];
      const h = G.players.find(q => !q.local);
      return [r.state, Math.round(G.dist(p.x, p.y, x, y)), !!G.heldIn(p), G.heldIn(h) === r];
    },
    [way.id, ...at2(24)],
  );
  ok(o1.join() === 'active,0,false,true', 'host locked in, guest left outside: ' + o1);
  const sp = await A.evaluate(id => {
    const p = G.locals()[0];
    const r = G.floor.rooms[id];
    G.ui.show('map');
    const b = document.querySelector('[data-k="m' + id + '"]');
    const t = b ? b.getAttribute('aria-label') : '';
    G.ui.hideAll();
    const v = G.canWarp(p, r);
    G.warp(p, r);
    return [v, t].join();
  }, way.id);
  await sleep(700);
  const o3 = await Promise.all(
    [A, H, S].map(p =>
      p.evaluate(id => {
        const q = G.players.find(q => q.name === 'Anna');
        const h = G.players.find(q => q.name !== 'Anna');
        const r = G.floor.rooms[id];
        return [G.heldIn(q) === r, Math.round(G.dist(q.x, q.y, h.x, h.y)), G.canWarp(q, G.floor.rooms[G.floor.start])];
      }, way.id),
    ),
  );
  ok(
    /^true/.test(sp) && o3.every(o => o[0] && o[1] < 80 && o[2] === 'Not during a fight'),
    'guest travels to the friend in the fight, and is held there: ' + sp + ' ' + JSON.stringify(o3),
  );
  await A.evaluate(([x, y]) => {
    const p = G.locals()[0];
    p.x = p.safeX = x;
    p.y = p.safeY = y;
  }, at2(24));
  await sleep(500);
  await A.evaluate(v => {
    G.bot = q => {
      q.input.mx = -v[0];
      q.input.my = -v[1];
      q.input.fire = false;
    };
  }, way.v);
  await sleep(1200);
  const o2 = await Promise.all(
    [A, H].map(p =>
      p.evaluate(id => {
        const q = G.players.find(q => q.name === 'Anna');
        const r = G.floor.rooms[id];
        return r.state === 'clear' || G.heldIn(q) === r;
      }, way.id),
    ),
  );
  ok(o2.every(Boolean), 'guest walks in through the shut door: ' + o2);
  // sent home mid-run
  // on a busy machine somebody can be on their way back in at this moment
  const who = await peerOf('Anna');
  ok(!(await A.evaluate(() => G.net.kick(G.net.lobby.players[0].peer))), 'a guest has no kick');
  ok(await H.evaluate(w => G.net.kick(w), who), 'host kicks Anna');
  ok(await until(A, () => __ev.length && !G.net.role, 3000), 'told: ' + (await A.evaluate(() => __ev.join())));
  ok(await A.evaluate(() => __ev[0] === 'The host sent you home.'), 'the right words');
  ok(
    (await until(H, () => G.players.length === 1, 2000)) && (await until(S, () => G.players.length === 1, 2000)),
    'their hero is gone everywhere',
  );
  await sleep(300);
  c = await cam();
  ok(/^Host/.test(c[0]), 'camera moved on: ' + c);
  const back = await A.evaluate(
    c =>
      G.net.join({ address: c, name: 'Anna' }).then(
        () => 'joined',
        e => e.message,
      ),
    address,
  );
  ok(/sent you home/.test(back), 'coming back: ' + back);
  await sleep(500);
  await agree('after the kick', [H, S]);
  // the run ends; the spectator plays the next one
  await S.evaluate(() => G.net.setMe({ cls: 'falconer', ready: true }));
  await H.evaluate(() => G.endRun(false));
  ok(
    await until(
      S,
      () => G.state === 'gameover' && !G.net.lobby.playing && G.net.lobby.players.every(p => !p.spectating),
      3000,
    ),
    'run over: a normal member of the lobby',
  );
  ok(
    await H.evaluate(() => {
      const p = G.net.lobby.players[1];
      return p.cls === 'falconer' && p.ready;
    }),
    'hero and ready picked while watching',
  );
  ok(
    (await S.evaluate(() => JSON.stringify([G.save.stats, G.save.embers]))) === saved,
    'watching paid nothing and counted as no run',
  );
  await H.evaluate(() => {
    G.net.start({ seed: 'ABC', diff: 1 });
  });
  ok(
    await until(S, () => G.state === 'play' && G.locals().length === 1 && !G.net.spectating && !G.camLock, 4000),
    'the spectator plays the next run',
  );
  await sleep(1500);
  await calm([H, S]);
  await agree('second run', [H, S]);
  const x0 = await S.evaluate(() => {
    const p = G.locals()[0];
    G.bot = q => {
      q.input.mx = 1;
    };
    return p.x;
  });
  await sleep(500);
  ok((await S.evaluate(() => G.locals()[0].x)) !== x0, 'and can move');
  console.log('== dropping out and coming back');
  const D = await page('third');
  await D.evaluate(
    c => G.net.join({ address: c, name: 'Dora' }).then(() => G.net.setMe({ cls: 'angler', ready: true })),
    address,
  );
  await until(D, () => G.net.spectating, 6000);
  await H.evaluate(() => G.endRun(false));
  await until(D, () => !G.net.lobby.playing, 3000);
  await H.evaluate(() => G.net.start({ seed: 'ROPE', diff: 1 }));
  const inRun = n => G.state === 'play' && G.players.length === n && G.locals().length === 1 && !G.net.spectating;
  for (const p of [H, S, D]) ok(await until(p, inRun, 5000, 3), 'three in the run');
  await calm([H, S, D]);
  const heroId = await S.evaluate(() => G.locals()[0].id);
  await H.evaluate(id => {
    const p = G.player(id);
    G.giveRelic(p, 'grubbybandage');
    G.giveRelic(p, 'flattonic');
    G.cast('infuse', p.id, 'a1', Object.keys(G.infusions)[0]);
    G.addGold(123, p);
    G.addGold(45);
  }, heroId);
  await sleep(600);
  const hero = () => {
    const p = G.locals()[0];
    return JSON.stringify([
      p.id,
      p.slot,
      p.cls,
      p.relics,
      p.infuse,
      p.gold,
      p.hp,
      p.maxHp,
      p.ult,
      p.kills,
      p.meta,
      p.stats,
    ]);
  };
  await S.evaluate(() => {
    const p = G.locals()[0];
    G.god = false;
    p.hp = 3;
    p.ult = 64;
    p.kills = 0;
  });
  await sleep(500);
  const before = await S.evaluate(hero);
  const embers = await S.evaluate(() => G.save.stats.runs);
  await S.evaluate(() => __line.close());
  ok(await until(H, () => G.players.length === 2, 3000), 'line cut: the hero leaves the run');
  ok(await until(D, () => G.players.length === 2, 3000), '… on the other guest too');
  ok(await until(S, () => G.ui.cur === 'closed' || !G.floor, 3000), 'the page says so');
  // no help from here on: the page finds its own way back
  ok(await until(S, inRun, 12000, 3), 'back in the run by itself, playing');
  for (const p of [H, D]) ok(await until(p, () => G.players.length === 3, 3000), 'the others see them again');
  await sleep(900);
  const after = await S.evaluate(hero);
  ok(
    after === before,
    'same hero, relics, infusion, gold, health and ultimate' + (after === before ? '' : before + ' → ' + after),
  );
  ok((await S.evaluate(() => G.save.stats.runs)) === embers, 'counted as one run');
  ok(
    await S.evaluate(() => {
      const L = G.save.lastRun;
      return G.run.paid === L.paid && L.paid > 0;
    }),
    'and what was paid stays paid',
  );
  await calm([S]);
  await agree('after the return', [H, S, D]);
  // the returned player's own actions reach everybody
  await S.evaluate(() => {
    G.bot = q => {
      q.input.mx = 1;
      q.input.fire = true;
    };
  });
  await sleep(700);
  await calm([S]);
  await sleep(500);
  await agree('and plays on', [H, S, D]);
  // the hero waits through a floor, and is back on a fresh page (same browser) while somebody else took the seat
  await S.evaluate(() => G.net.leave());
  await until(H, () => G.players.length === 2, 3000);
  await H.evaluate(() => G.cast('floor', 2));
  const E = await page('fourth');
  await E.evaluate(c => G.net.join({ address: c, name: 'Eve' }), address);
  ok(await until(E, () => G.net.spectating, 6000), 'a stranger only watches');
  // after a lost connection the page comes back by itself, under the saved name
  await S.evaluate(c => {
    G.save.name = 'Late';
    return G.net.join({ address: c, name: 'Late' });
  }, address);
  ok(await until(S, inRun, 6000, 3), 'back on the next floor');
  ok(await until(E, () => G.net.spectating && G.players.length === 3, 3000), 'the stranger still watches');
  ok(
    await until(S, () => G.locals()[0].relics.length === 2 && G.run.floorN === 2 && !G.heldIn(G.locals()[0]), 2000),
    'with their relics, not inside a locked room: ' +
      (await S.evaluate(() => {
        const p = G.locals()[0];
        const held = p && G.heldIn(p);
        return JSON.stringify([p && p.relics, G.run.floorN, held && held.type]);
      })),
  );
  await calm([S]);
  await sleep(1200);
  await agree('on floor two', [H, S, D, E]);
  // sent home means home: nothing is kept
  // on a busy machine somebody can be on their way back in at this moment
  const late = await peerOf('Late');
  await H.evaluate(w => G.net.kick(w), late);
  ok(await until(S, () => !G.net.role, 3000), 'sent home');
  await sleep(1500);
  ok(await S.evaluate(() => !G.net.role), 'and does not try to come back');
  for (const [n, p] of [
    ['host', H],
    ['guest', A],
    ['spectator', S],
    ['third', D],
    ['fourth', E],
  ]) {
    const e = await p.evaluate(() => [...new Set(G.errors)]);
    const i = await p.evaluate(() => G.net.stats);
    ok(!e.length, `${n}: no errors ${e.slice(0, 5).join(' | ')}`);
    console.log(
      `       tx ${i.tx} rx ${i.rx} avg ${Math.round(i.bytes / Math.max(1, i.tx))} B max ${i.maxPacket} resent ${i.resent} rejected ${i.rejected} mismatch ${i.mismatch} resync ${i.resync}`,
    );
  }
  await H.evaluate(() => G.net.leave());
  ok(await until(D, () => __ev.includes('The host left the game.') && !G.camLock, 3000), 'host left → spectator told');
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
