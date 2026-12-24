// usage: node tools/updatetest.mjs   — the self-updater against a pretend GitHub: updates, leaves things alone, survives bad downloads.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const update = createRequire(import.meta.url)('../server/update.cjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'emberup-'));
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  console.log(c ? '  ok  ' : '  FAIL', m);
};
const SHIP = ['index.html', 'server.cjs', 'README.md', 'HOSTING.txt', 'css', 'js', 'server'];
const copy = n => {
  const d = path.join(tmp, n);
  for (const f of SHIP) fs.cpSync(path.join(root, f), path.join(d, f), { recursive: true });
  fs.rmSync(path.join(d, 'server/.version'), { force: true });
  return d;
};
const pack = (n, f) => {
  const d = path.join(tmp, 'src' + n, 'emberdeep-x');
  for (const q of SHIP) fs.cpSync(path.join(root, q), path.join(d, q), { recursive: true });
  f(d);
  const t = path.join(tmp, n + '.tgz');
  execFileSync('tar', ['-czf', t, '-C', path.dirname(d), 'emberdeep-x']);
  return fs.readFileSync(t);
};
const hub = (sha, tgz) => async url => {
  hub.n++;
  if (url.includes('api.')) return new Response(sha);
  return tgz ? new Response(tgz) : new Response('', { status: 500 });
};
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const run = async (d, get) => {
  const L = [];
  const r = await update(d, { get, log: s => L.push(s) });
  return [r, L.join(' | ')];
};
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const litter = d => fs.readdirSync(d, { recursive: true }).filter(f => /\.new$/.test(f)).length;
try {
  const good = pack('good', d => {
    fs.appendFileSync(path.join(d, 'js/main.js'), '\n// newer\n');
    fs.writeFileSync(path.join(d, 'js/biomes/' + 'long-name-'.repeat(9) + '.js'), '1;');
    fs.writeFileSync(path.join(d, 'evil.sh'), 'no');
    fs.symlinkSync('/etc/passwd', path.join(d, 'js/link.js'));
  });
  const d = copy('one');
  fs.writeFileSync(path.join(d, 'mine.txt'), 'mine');
  let [r, l] = await run(d, hub(A, good));
  ok(r && /newer/.test(read(d, 'js/main.js')), 'installs a new version: ' + l);
  ok(fs.existsSync(path.join(d, 'js/biomes/' + 'long-name-'.repeat(9) + '.js')), 'long file names');
  ok(
    !fs.existsSync(path.join(d, 'evil.sh')) &&
      !fs.existsSync(path.join(d, 'js/link.js')) &&
      read(d, 'mine.txt') === 'mine',
    'writes only game files, keeps yours',
  );
  ok(!litter(d), 'nothing left lying about');
  hub.n = 0;
  [r, l] = await run(d, hub(A, good));
  ok(!r && hub.n === 1, 'same version: one question, no download: ' + l);
  for (const [n, get] of [
    [
      'offline',
      async () => {
        throw Object.assign(TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } });
      },
    ],
    ['server error', hub(B, null)],
    ['nonsense answer', hub('<html>', good)],
    ['cut short', hub(B, good.subarray(0, (good.length / 2) | 0))],
    [
      'a file that does not parse',
      hub(
        B,
        pack('broken', q => fs.writeFileSync(path.join(q, 'js/world.js'), 'const = ;')),
      ),
    ],
    [
      'a file missing',
      hub(
        B,
        pack('short', q => fs.rmSync(path.join(q, 'js/main.js'))),
      ),
    ],
  ]) {
    const was = read(d, 'js/world.js') + read(d, 'js/main.js');
    [r, l] = await run(d, get);
    ok(
      !r &&
        was === read(d, 'js/world.js') + read(d, 'js/main.js') &&
        read(d, 'server/.version').trim() === A &&
        !litter(d),
      n + ' leaves the game as it was: ' + l,
    );
  }
  const g = copy('clone');
  const git = (...a) =>
    execFileSync('git', ['-C', g, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'x');
  fs.appendFileSync(path.join(g, 'js/main.js'), '// mine\n');
  [r, l] = await run(g, hub(A, good));
  ok(!r && /mine/.test(read(g, 'js/main.js')), 'a checkout with changes is not touched: ' + l);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(bad ? bad + ' FAILED' : 'ALL OK');
process.exit(bad ? 1 : 0);
