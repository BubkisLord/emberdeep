'use strict';
// Sends the game's files to browsers. Only what the game itself asks for is ever served.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');
const bundle = require('./bundle.cjs');

const root = path.join(__dirname, '..');
const ALLOWED = /^(index\.html|css\/ui\.css|js\/([\w-]+\/)*[\w-]+\.js|js\/art\/\w+\.(png|webmanifest))$/; // no dots in folders: nothing outside
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const FOREVER = 'public, max-age=31536000, immutable';
const ASK_FIRST = 'no-cache'; // the browser keeps it, but asks whether it is still the newest

/** a third of the size: friends load the game through the host's upload */
function send(req, res, type, data, { zipped, cache = ASK_FIRST } = {}) {
  const tag = '"' + createHash('sha256').update(data).digest('hex').slice(0, 24) + '"';
  const head = { 'Content-Type': type, 'Cache-Control': cache, ETag: tag };
  if (req.headers['if-none-match'] === tag) return res.writeHead(304, head).end();
  if (type === TYPES['.png']) return res.writeHead(200, head).end(data);
  head.Vary = 'Accept-Encoding';
  if (!/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return res.writeHead(200, head).end(data);
  if (zipped) return res.writeHead(200, { ...head, 'Content-Encoding': 'gzip' }).end(zipped);
  zlib.gzip(data, (bad, small) => {
    if (bad) return res.writeHead(200, head).end(data);
    res.writeHead(200, { ...head, 'Content-Encoding': 'gzip' }).end(small);
  });
}

module.exports = function serve(req, res) {
  const [name, query = ''] = req.url.slice(1).split('?');
  const file = name || 'index.html';
  if (file === 'favicon.ico') return res.writeHead(204).end();
  try {
    if (file === 'js/game.js') {
      const { js, zipped, version } = bundle();
      const cache = query === 'v=' + version ? FOREVER : ASK_FIRST;
      return send(req, res, TYPES['.js'], js, { zipped, cache });
    }
  } catch (error) {
    console.warn('Could not join the scripts: ' + error.message);
    return res.writeHead(404).end();
  }
  if (!ALLOWED.test(file)) return res.writeHead(404).end();
  fs.readFile(path.join(root, file), (err, data) => {
    if (err) return res.writeHead(404).end();
    if (file === 'index.html') {
      let html = data.toString('utf8');
      try {
        if (!/^files\b/.test(query)) html = bundle().html;
      } catch (error) {
        console.warn('Sending the scripts one by one: ' + error.message);
      }
      data = html.replace('<head>', '<head><meta name="ember-server">');
    }
    send(req, res, TYPES[path.extname(file)], data);
  });
};
