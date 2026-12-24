// usage: node tools/shot.mjs out.png "<js expression evaluated in page; may be async>" [w h]
// Prints the expression's result + page errors, saves a screenshot. Kills its own browser.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [out, expr = '1', w = 960, h = 540] = process.argv.slice(2);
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
try {
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  p.on('console', m => {
    if (m.type() === 'error' && !/404/.test(m.text())) console.log('CONSOLE', m.text());
  });
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  await p.evaluate(() => G.artReady && G.artReady.then(() => 0));
  const res = await p.evaluate(`(async()=>{${/\breturn\b/.test(expr) ? expr : 'return (' + expr + ')'}})()`);
  console.log(JSON.stringify(res));
  if (out && out !== '-') await p.screenshot({ path: out });
} finally {
  await b.close();
  srv.close();
}
