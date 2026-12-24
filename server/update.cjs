'use strict';
// Fetches the newest game from GitHub before the server starts. Whatever goes
// wrong (offline, GitHub down, a read-only folder, a broken download), the game
// that is already here is left as it was and simply starts.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');

const REPO = 'BubkisLord/emberdeep';
const BRANCH = 'main';
const WANTED = /^(index\.html|server\.cjs|README\.md|HOSTING\.txt|(css|js|server)(\/[\w-][\w.-]*)+)$/; // nothing else is ever written
const NEEDED = ['index.html', 'server.cjs', 'server/update.cjs', 'js/main.js', 'css/ui.css'];

/** the regular files of a tar archive, without its top folder: Map of path -> Buffer */
function untar(tar) {
  const files = new Map();
  const str = (at, n) => tar.toString('utf8', at, at + n).split('\0')[0];
  let long = null;
  for (let at = 0; at + 512 <= tar.length && tar[at]; ) {
    const size = parseInt(str(at + 124, 12).trim() || '0', 8);
    const type = str(at + 156, 1) || '0';
    const prefix = str(at + 345, 155);
    if (!(size >= 0) || at + 512 + size > tar.length) throw Error('The download is damaged.');
    const body = tar.subarray(at + 512, at + 512 + size);
    if (type === 'x') {
      long = (/\d+ path=(.*)\n/.exec(body.toString('utf8')) || [])[1] || null;
    } else if (type === 'L') {
      long = body.toString('utf8').split('\0')[0];
    } else if (type !== 'g') {
      const name = (long || (prefix ? prefix + '/' : '') + str(at, 100)).split('/').slice(1).join('/');
      if (type === '0' && WANTED.test(name)) files.set(name, body);
      long = null;
    }
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}
/** never swap a working game for one that cannot even be read */
function check(files) {
  for (const name of NEEDED) {
    if (!files.has(name)) throw Error('The download is incomplete (' + name + ').');
  }
  for (const [name, body] of files) {
    if (/^js\/.*\.js$/.test(name)) new vm.Script(body.toString('utf8'), { filename: name });
    if (/\.cjs$/.test(name)) {
      new vm.Script('(function(){' + body.toString('utf8') + '\n})', { filename: name });
    }
  }
}
/** everything is written beside the old files first, then moved into place */
function install(root, files) {
  const moves = [];
  try {
    for (const [name, body] of files) {
      const to = path.join(root, name);
      if (fs.existsSync(to) && fs.readFileSync(to).equals(body)) continue;
      fs.mkdirSync(path.dirname(to), { recursive: true });
      moves.push([to + '.new', to]);
      fs.writeFileSync(to + '.new', body);
    }
    for (const [from, to] of moves) fs.renameSync(from, to);
  } finally {
    for (const [from] of moves) fs.rmSync(from, { force: true });
  }
  return moves.length;
}
/** a git checkout looks after itself: only a clean copy of the main branch is moved forward */
function pull(root, log) {
  const git = (...a) =>
    execFileSync('git', ['-C', root, ...a], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 30000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).trim();
  if (git('rev-parse', '--abbrev-ref', 'HEAD') !== BRANCH || git('status', '--porcelain')) {
    log('This is a git checkout with work of its own, so it was not updated.');
    return false;
  }
  const was = git('rev-parse', 'HEAD');
  git('pull', '--ff-only', '--quiet');
  return git('rev-parse', 'HEAD') !== was;
}
/** returns true if anything changed, and the server should start over */
module.exports = async function update(root, { log = console.log, get = fetch } = {}) {
  try {
    if (fs.existsSync(path.join(root, '.git'))) return pull(root, log);
    const mark = path.join(root, 'server', '.version');
    const have = fs.existsSync(mark) ? fs.readFileSync(mark, 'utf8').trim() : '';
    const load = async (url, ms, headers) => {
      const r = await get(url, {
        headers: { 'User-Agent': 'emberdeep-updater', ...headers },
        signal: AbortSignal.timeout(ms),
      });
      if (!r.ok) throw Error('GitHub answered ' + r.status + '.');
      return Buffer.from(await r.arrayBuffer());
    };
    const sha = (
      await load(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`, 5000, {
        Accept: 'application/vnd.github.sha',
      })
    )
      .toString('utf8')
      .trim();
    if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('Unexpected answer from GitHub.');
    if (sha === have) {
      log('Emberdeep is up to date.');
      return false;
    }
    log('Downloading the newest version of Emberdeep...');
    const files = untar(
      zlib.gunzipSync(await load(`https://codeload.github.com/${REPO}/tar.gz/${sha}`, 60000), { maxOutputLength: 2e8 }),
    );
    check(files);
    const n = install(root, files);
    fs.writeFileSync(mark, sha + '\n'); // last, so that an interrupted update is done again next time
    log(n ? 'Updated.' : 'Emberdeep is up to date.');
    return n > 0;
  } catch (error) {
    log(
      'No update this time (' +
        (error.name === 'TimeoutError'
          ? 'GitHub took too long'
          : (error.cause && error.cause.code) || error.message.split('\n')[0]) +
        '). Starting the version you have.',
    );
    return false;
  }
};
