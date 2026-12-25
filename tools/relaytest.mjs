// node tools/relaytest.mjs — no browser or network needed
import assert from 'node:assert/strict';
import Relay from '../js/relay.js';

for (const [input, secure, expected] of [
  [' 192.168.1.42 ', false, 'ws://192.168.1.42:5000/relay'],
  ['192.168.1.42:7000/', false, 'ws://192.168.1.42:7000/relay'],
  ['https://192.168.1.42:8443/', true, 'wss://192.168.1.42:8443/relay'],
  ['localhost', false, 'ws://localhost:5000/relay'],
  ['game.local:6000', true, 'wss://game.local:6000/relay'],
  ['[::1]:5001', false, 'ws://[::1]:5001/relay'],
  ['https://party.ngrok-free.app', false, 'wss://party.ngrok-free.app/relay'],
  ['HTTPS://party.ngrok-free.app/', true, 'wss://party.ngrok-free.app/relay'],
  ['http://game.test:8080', false, 'ws://game.test:8080/relay'],
  ['ws://game.test/relay/', false, 'ws://game.test/relay'],
  ['wss://game.test/relay', true, 'wss://game.test/relay'],
]) {
  assert.equal(Relay.resolve(input, secure).href, expected, input);
}
for (const input of [
  '',
  '3ZJ2223',
  '300.1.0.1',
  '127.1',
  'localhost:',
  'localhost:0',
  'localhost:65536',
  'https://',
  'ftp://game.test',
  'ws://user@game.test',
  'ws://game.test/other',
  'ws://game.test/relay?role=host',
  'ws://game.test#x',
]) {
  assert.throws(() => Relay.resolve(input, false), /Enter/, input);
}
for (const input of ['http://game.test', 'ws://game.test']) {
  assert.throws(() => Relay.resolve(input, true), /secure page/, input);
}
console.log('Server addresses OK');
