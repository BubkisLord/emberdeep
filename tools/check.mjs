// Runs the checks. Do this before every push:  node tools/check.mjs
//   node tools/check.mjs quick      layout, mistakes in the code, developer mode (about 20 s)
//   node tools/check.mjs            all of it
// Fights and balance have their own tools (playtest, dps), and fingerprint.mjs proves that a clean-up changed nothing.
import { spawn } from 'child_process';
import path from 'path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const quick = process.argv.includes('quick');
const run = (name, command, ...args) => ({ name, command, args });
const tool = (file, ...args) => run([file, ...args].join(' '), process.execPath, `tools/${file}.mjs`, ...args);

// each lane runs from left to right, the lanes at the same time. The two online tests share port 5000, so they share a lane
const lanes = quick
  ? [
      [run('prettier', 'prettier', '--check', '--log-level', 'warn', 'js', 'css', 'tools', 'server', 'server.cjs')],
      [run('eslint', 'eslint', 'js')],
      [tool('relaytest'), tool('devtest')],
    ]
  : [
      [
        run('prettier', 'prettier', '--check', '--log-level', 'warn', 'js', 'css', 'tools', 'server', 'server.cjs'),
        run('eslint', 'eslint', 'js'),
        tool('updatetest'),
        tool('devtest'),
      ],
      [tool('relaytest'), tool('nettest'), tool('taverntest')],
      [1, 2, 3, 4, 5, 6].map(floor => tool('reach', String(floor))),
      [tool('relictest', 'all', '--cls', 'warden')],
    ];

const start = job =>
  new Promise(done => {
    const began = Date.now();
    let output = '';
    const child = spawn(job.command, job.args, { cwd: root });
    child.stdout.on('data', d => (output += d));
    child.stderr.on('data', d => (output += d));
    const finish = (code, skipped) => {
      const seconds = ((Date.now() - began) / 1000).toFixed(0) + ' s';
      const failed = !skipped && (code !== 0 || /^(FAIL|PAGEERROR)\b|[1-9]\d* bad\b/m.test(output));
      console.log(`${skipped ? 'not installed' : failed ? 'FAILED' : 'ok'}  ${job.name}  (${seconds})`);
      if (failed) {
        const lines = output.trim().split('\n');
        const bad = lines.filter(line => /FAIL|ERROR|bad\b/.test(line));
        console.log([...(bad.length ? bad : lines)].slice(-25).join('\n'));
      }
      done(!failed);
    };
    child.on('error', () => finish(0, true));
    child.on('close', code => code !== null && finish(code, false));
  });

const results = await Promise.all(
  lanes.map(async lane => {
    let good = true;
    for (const job of lane) good = (await start(job)) && good;
    return good;
  }),
);
const good = results.every(Boolean);
console.log(good ? 'ALL OK' : 'SOMETHING FAILED');
process.exit(good ? 0 : 1);
