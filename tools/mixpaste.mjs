// node tools/mixpaste.mjs mixdown|levels a.json [b.json …] — merges what mixdown.mjs or levels.mjs wrote with --out into the tables at the end of js/scores.js.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
const file = path.join(path.dirname(new URL(import.meta.url).pathname), '../js/scores.js');
const [what, ...fs_] = process.argv.slice(2);
const src = fs.readFileSync(file, 'utf8');
const G = {};
vm.runInNewContext(src, { G });
if (!G[what]) throw Error('mixdown or levels?');
const all = Object.assign({}, G[what], ...fs_.map(f => JSON.parse(fs.readFileSync(f))));
const show = v =>
  Array.isArray(v)
    ? '[' + v.map(show).join(', ') + ']'
    : typeof v === 'object'
      ? '{ ' +
        Object.entries(v)
          .map(([k, x]) => k + ': ' + show(x))
          .join(', ') +
        ' }'
      : String(v).replace(/^0\./, '.');
const txt =
  'G.' +
  what +
  ' = {\n' +
  Object.keys(G.scores)
    .filter(k => all[k])
    .map(k => k + ': ' + show(all[k]) + ',')
    .join('\n') +
  '\n};';
const a = src.indexOf('G.' + what + ' = {');
const e = src.indexOf('};', a) + 2;
fs.writeFileSync(file, src.slice(0, a) + txt + src.slice(e));
console.log(what, Object.keys(all).length, 'tracks');
