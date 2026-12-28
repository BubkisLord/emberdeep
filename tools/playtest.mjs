// Whole-run playtest bot. node tools/playtest.mjs [--cls warden,shade|all] [--n 1] [--diff 1] [--seeds 1-6] [--skill novice|decent|good] [--theme id] [--boss id|all --relics 11] [--budget 220] [--out file.jsonl] [--v] [--fx]
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const A = {};
process.argv.slice(2).forEach((a, i, L) => {
  if (a.startsWith('--')) A[a.slice(2)] = L[i + 1] && !L[i + 1].startsWith('--') ? L[i + 1] : true;
});
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const t0 = Date.now();
const budget = (+A.budget || 220) * 1000;
const left = () => budget - (Date.now() - t0);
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
const list = s =>
  String(s)
    .split(',')
    .flatMap(x => {
      const m = x.match(/^(\d+)-(\d+)$/);
      return m ? Array.from({ length: m[2] - m[1] + 1 }, (_, i) => +m[1] + i) : [isNaN(+x) ? x : +x];
    });
const ALL = [
  'warden',
  'cinderwitch',
  'falconer',
  'shade',
  'tinker',
  'chorister',
  'gambler',
  'angler',
  'gravedigger',
  'lamplighter',
  'werewolf',
  'vampire',
  'pirate',
];
const cls = !A.cls || A.cls === 'all' ? ALL : list(A.cls);
const seeds = list(A.seeds || '1');
const BF = {
  bonecrypt_maestro: 'bonecrypt',
  bonecrypt_ottoline: 'bonecrypt',
  sewers_toadking: 'sewers',
  sewers_sluice: 'sewers',
  rootruin_oakenhart: 'rootruin',
  rootruin_quill: 'rootruin',
};
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] });
const done = [];
const jobs = [];
try {
  let p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const load = async () => {
    await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
    await p.waitForTimeout(250);
    await p.evaluate(() => G.artReady && G.artReady.then(() => 0));
    await p.addScriptTag({ path: path.join(root, 'tools/playbot.js') });
  };
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await load();
  if (A.boss) {
    const bs = await p.evaluate(() =>
      Object.values(G.themes).flatMap(t =>
        (t.bosses || [t.boss]).filter(b => G.enemies[b] && t.floor <= 6).map(b => [b, t.id, t.floor]),
      ),
    );
    const want =
      A.boss === 'all'
        ? bs
        : /^\d$/.test(A.boss)
          ? bs.filter(x => x[2] === +A.boss)
          : bs.filter(x => list(A.boss).includes(x[0]));
    const rel = String(A.relics || '5,12,19,26,33,40')
      .split(',')
      .map(Number);
    for (const s of seeds) {
      for (const x of want) {
        for (const c of cls) {
          jobs.push({ cls: c, seed: s, boss: x[0], theme: x[1], relicsN: rel[x[2] - 1] ?? rel[0], max: 400 });
        }
      }
    }
  } else {
    for (const s of seeds) {
      for (const c of cls) {
        jobs.push({
          cls: c,
          seed: s,
          theme: A.theme,
          max: +A.max || 5400,
          floors: +A.floors || 0,
          ...(A.relics ? { relicsN: +A.relics } : {}),
        });
      }
    }
  }
  for (const j of jobs) {
    if (left() < 3000) {
      console.log('budget over, not run:', jobs.length - done.length);
      break;
    }
    await load();
    const cfg = {
      ...j,
      n: +A.n || 1,
      diff: A.diff == null ? 1 : +A.diff,
      skill: A.skill || 'decent',
      fx: !!A.fx,
      trace: !!A.trace,
      puzzle: +A.puzzle || 25,
    };
    await p.evaluate(c => BOT.start(c), cfg);
    const t1 = Date.now();
    let r;
    do {
      r = await p.evaluate(() => BOT.step(1500));
    } while (!r.over && left() > 0);
    const L = await p.evaluate(() => BOT.result());
    L.end = L.end || 'cut';
    L.real = Date.now() - t1;
    done.push(L);
    if (A.out) fs.appendFileSync(A.out, JSON.stringify(L) + '\n');
    const mm = t => (t / 60).toFixed(1) + 'm';
    if (A.boss) {
      const f = L.floors[0];
      console.log(
        `${f.boss.padEnd(20)} ${j.cls.padEnd(12)} s${j.seed} ${L.end.padEnd(9)} ${String(f.bossT || L.time).padStart(4)}s hp ${f.bossHp} taken ${f.taken} dps ${Math.round(L.dealt.reduce((a, b) => a + b, 0) / Math.max(1, f.bossT || L.time))} maxB ${f.maxB} ${L.end === 'dead' ? 'by ' + L.lastSrc : ''} ${JSON.stringify(f.dmg)}`,
      );
    } else {
      console.log(
        `== ${j.cls} s${j.seed} n${cfg.n} d${cfg.diff} ${cfg.skill}: ${L.end} f${L.floorN} ${mm(L.time)} ${L.end === 'dead' ? '(by ' + L.lastSrc + ')' : ''} dealt ${L.dealt} real ${(L.real / 1000).toFixed(0)}s`,
      );
      for (const f of L.floors) {
        console.log(
          `  f${f.n} ${f.theme.padEnd(9)} ${mm(f.t)} taken ${f.taken} rel ${f.relics} gold ${f.gold}/${f.earned} phx ${f.phx} dn ${f.down} maxB ${f.maxB} boss ${f.boss || '-'} ${f.bossT}s (hp ${f.bossHp}, in ${f.hpIn || '-'} r${f.relicsIn || ''}, took ${f.bossDmg ?? '-'}) rooms ${Object.entries(
            f.rooms,
          )
            .map(([k, v]) => k + ':' + v.join(','))
            .join(' ')}`,
        );
        if (A.v) {
          console.log(
            '     src',
            JSON.stringify(f.src || {}),
            'dmg',
            JSON.stringify(
              Object.fromEntries(
                Object.entries(f.dmg)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 9),
              ),
            ),
          );
        }
      }
      if (A.v) L.log.slice(0, A.trace ? 200 : 20).forEach(x => console.log('    ', x));
    }
    for (const s of L.stuck) {
      const { map, ...i } = s;
      console.log('  STUCK', JSON.stringify(i));
      if (s === L.stuck[0] || A.maps) console.log(map);
    }
    if (L.errors.length) console.log('  ERRORS', L.errors.slice(0, 8), JSON.stringify(L.stacks));
  }
} finally {
  await b.close();
  srv.close();
}
