// node tools/scoretest.mjs [ids|all] [--sec 24] [--out dir] [--full] — renders tracks offline, checks loudness, clipping and that every attack lands on its hit; --out writes wavs.
import { createRequire } from 'module'; const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const A = {}, pos = []; process.argv.slice(2).forEach((a, i, L) => { if (a.startsWith('--')) A[a.slice(2)] = L[i + 1] && !L[i + 1].startsWith('--') ? L[i + 1] : true; else if (!(L[i - 1] || '').startsWith('--')) pos.push(a); });
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' }, sec = +A.sec || 24;
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] }); let bad = 0;
const wav = (L, R, sr) => { const n = L.length, o = Buffer.alloc(44 + n * 4); o.write('RIFF', 0); o.writeUInt32LE(36 + n * 4, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22); o.writeUInt32LE(sr, 24); o.writeUInt32LE(sr * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { o.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767 | 0, 44 + i * 4); o.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767 | 0, 46 + i * 4); } return o; };
try {
  const p = await b.newPage(); p.on('pageerror', e => { bad++; console.log('PAGEERROR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) { bad++; console.log('CONSOLE', m.text()); } }); await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' }); await p.waitForTimeout(300);
  const all = await p.evaluate(() => Object.keys(G.scores)), ids = !pos.length || pos[0] === 'all' ? all : pos.flatMap(x => x.split(','));
  for (const id of ids) {
    const r = await p.evaluate(async ([id, sec, keep]) => {
      const boss = !!(G.enemies[id] && G.enemies[id].boss), e = { maxHp: 100, hp: 100, aux: .6 }, t0 = performance.now(), exp = []; let n = 0;
      // a scripted fight: small blows, then the signature, a new phase, a daze, and the end
      const at = {}, once = (t, k, T, f) => { if (t >= T && !at[k]) { at[k] = 1; f(); } };
      const R = await G.audioRender(id, sec, { boss: e, inten: 0, script(t, q) {
        if (!boss) { once(t, 'c', sec * .3, () => q.set(1)); once(t, 'm', sec * .7, () => q.set(2)); return; }
        const h = (l, w) => { q.hit(l, w); exp.push([t + l, w]); }; once(t, 'a', 5, () => h(.8, 1)); once(t, 'b', 6.2, () => h(.85, 2));
        once(t, 's', sec * .33, () => { if (id === 'foundry_boss') { const P = 1.25, T = [1.7, 2.95, 4.2, 5.45, 6.7, 7.95]; q.signature('hands', 1.7, { dur: 7.5, every: 8, hits: T.slice(1).map(x => x - 1.7) }); for (const x of T) exp.push([t + x, 3]); } else { q.signature('test', 1.7, {}); exp.push([t + 1.7, 3]); } });
        once(t, 'p', sec * .66, () => { e.hp = 20; exp.push([t + .95, 3]); }); once(t, 'z', sec - 5.5, () => q.finish(q.c)); } });
      const L = R.L, N = L.length; let pk = 0, sq = 0, clip = 0, nan = 0; for (let i = 0; i < N; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R.R[i])); if (a !== a) nan++; if (a > pk) pk = a; if (a > .999) clip++; sq += (L[i] ** 2 + R.R[i] ** 2) / 2; }
      const seg = (a, b) => { let q = 0, k = 0; for (let i = Math.floor(a * R.rate); i < Math.min(N, b * R.rate); i++) { q += L[i] ** 2; k++; } return Math.sqrt(q / Math.max(1, k)); }, low = (a, b) => { let y = 0, q = 0, k = 0; for (let i = Math.floor((a - .05) * R.rate); i < b * R.rate; i++) { y += (L[i] - y) * .02; if (i >= a * R.rate) { q += y * y; k++; } } return Math.sqrt(q / k); };
      const miss = [], hits = R.log.filter(x => x[0] === 'hit'); let err = 0, gain = 0, c3 = 0; for (const [t, w] of exp) { const h = hits.reduce((b, x) => Math.abs(x[1] - t) < Math.abs(b - t) ? x[1] : b, 99); err = Math.max(err, Math.abs(h - t)); if (Math.abs(h - t) > .02) miss.push([+t.toFixed(2), +h.toFixed(2)]); if (w > 2) { gain += low(t, t + .15) / (low(t - .2, t - .03) + 1e-4); c3++; } }
      const sig = R.log.filter(x => x[0] === 'sig').map(x => +x[1].toFixed(3)); return { boss, bpm: R.bpm, notes: R.notes, pk, clip, nan, rms: Math.sqrt(sq / N), q: boss ? [seg(8, 11)] : [seg(1, sec * .3), seg(sec * .4, sec * .7), seg(sec * .78, sec)], miss, err, gain: c3 ? gain / c3 : 0, sig, ms: performance.now() - t0, L: keep ? Array.from(L, x => Math.round(x * 1e4) / 1e4) : 0, R: keep ? Array.from(R.R, x => Math.round(x * 1e4) / 1e4) : 0, rate: R.rate, errs: G.errors.splice(0) };
    }, [id, sec, !!A.out]);
    const why = []; if (r.nan) why.push('NaN'); if (r.clip > 20) why.push('clips ' + r.clip); if (r.rms < .035 || r.rms > .2) why.push('loudness'); if (r.miss.length) why.push('missed ' + JSON.stringify(r.miss)); if (r.boss && !r.sig.length) why.push('no climax'); if (r.errs.length) why.push(JSON.stringify(r.errs)); if (why.length) bad++;
    console.log(id.padEnd(20), String(r.bpm.toFixed(0)).padStart(3) + 'bpm', 'rms', r.rms.toFixed(3), 'pk', r.pk.toFixed(2), 'n/s', (r.notes / sec).toFixed(0).padStart(3), r.boss ? `hit err ${(r.err * 1000).toFixed(0)}ms bass x${r.gain.toFixed(1)}` : 'levels ' + r.q.map(x => x.toFixed(3)).join(' '), (r.ms / 1000).toFixed(1) + 's', why.length ? 'BAD ' + why.join('; ') : 'ok');
    if (A.out) { fs.mkdirSync(A.out, { recursive: true }); fs.writeFileSync(path.join(A.out, id + '.wav'), wav(r.L, r.R, r.rate)); }
  }
} finally { await b.close(); srv.close(); } console.log(bad ? bad + ' problems' : 'ALL OK'); process.exit(bad ? 1 : 0);
