'use strict';
// The page as the server sends it: all scripts of index.html joined into one file, so that friends make one request
// instead of two hundred. Opened from disk, index.html loads the separate files.
//   node server/bundle.cjs 12345     which file and line is line 12345 of js/game.js? (for error reports)
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');

const root = path.join(__dirname, '..');
const TAG = /<script src="(js\/[\w/-]+\.js)"><\/script>\n?/g;
let made = null;

/** the scripts index.html names, in order */
function scripts() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  return { html, files: [...html.matchAll(TAG)].map(m => m[1]) };
}
/** { html, js, zipped, version }, made again whenever a file has changed */
function bundle() {
  const { html, files } = scripts();
  const stamp = html + files.map(f => fs.statSync(path.join(root, f)).mtimeMs).join();
  if (made && made.stamp === stamp) return made;
  const js = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const version = createHash('sha256').update(js).digest('hex').slice(0, 16);
  // a browser that cannot run one of the files would lose them all: it gets them one by one instead
  const fallback =
    "<script>if (!window.G || !G.debug) location.replace('?files&' + location.search.slice(1));</script>";
  const page = html
    .replace(TAG, '')
    .replace(/<!-- [^>]* -->\n/g, '')
    .replace('</body>', () => `<script src="js/game.js?v=${version}"></script>${fallback}\n</body>`);
  made = { stamp, html: page, js, zipped: zlib.gzipSync(js, { level: 9 }), version };
  return made;
}
module.exports = bundle;

if (require.main === module) {
  let line = Number(process.argv[2]);
  for (const f of scripts().files) {
    const length = fs.readFileSync(path.join(root, f), 'utf8').split('\n').length;
    if (line <= length) {
      console.log(f + ':' + line);
      break;
    }
    line -= length;
  }
}
