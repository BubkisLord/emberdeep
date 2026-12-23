// Emberdeep direct play. One server port hosts one four-player party.
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { WebSocket, WebSocketServer } = require('./server/ws');

const JoinCode = require('./js/join-code');
const port = JoinCode.port;
const publicIP = require('./server/public-ip.cjs');
let bind = process.env.BIND || '0.0.0.0';
const lan = Object.values(os.networkInterfaces()).flat()
  .filter(i => i.family === 'IPv4' && !i.internal && (bind === '0.0.0.0' || i.address === bind))
  .map(i => i.address);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if (file === 'favicon.ico') return res.writeHead(204).end();
  if (!/^(index\.html|css\/ui\.css|js\/(floors\/)?[\w-]+\.js)$/.test(file)) {
    return res.writeHead(404).end();
  }
  fs.readFile(path.join(__dirname, file), 'utf8', (err, data) => {
    if (err) return res.writeHead(404).end();
    if (file === 'index.html') data = data.replace('<head>', '<head><meta name="ember-server">');
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] + '; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const sockets = new WebSocketServer({ server, path: '/relay', maxPayload: 20000 });
const party = new Set();
let host = null;
function broadcast(sender, data) {
  for (const peer of party) {
    if (peer !== sender && peer.readyState === WebSocket.OPEN && peer.bufferedAmount < 200000) peer.send(data);
  }
}
sockets.on('connection', (socket, req) => {
  socket.on('error', () => socket.terminate());
  const role = new URLSearchParams(req.url.split('?')[1]).get('role');
  if (role !== 'host' && role !== 'guest') return socket.close(4000, 'Choose Host or Join.');
  if (role === 'host' && host) return socket.close(4001, 'Already hosting on this server. Choose Join.');
  if (role === 'guest' && !host) return socket.close(4002, 'No host yet. Have one player choose Host first.');
  if (party.size >= 4) return socket.close(4003, 'This game is full (4 players).');

  if (role === 'host') host = socket;
  party.add(socket);
  const peer = randomBytes(6).toString('hex');
  socket.send(JSON.stringify({ welcome: peer }));
  // The host can play immediately, even if internet discovery is slow or offline.
  if (socket === host) {
    publicIP(req.socket.localAddress).then(ip => ip && JoinCode.encode(ip)).catch(() => {
      console.warn('Public IP unavailable. Set PUBLIC_IPV4 manually or retry hosting.');
      return null;
    }).then(publicCode => {
      if (socket !== host || socket.readyState !== WebSocket.OPEN) return;
      if (publicCode) console.log('Public join code ' + publicCode);
      socket.send(JSON.stringify({ publicCode }));
    });
  }
  socket.on('message', (data, binary) => {
    if (binary || !party.has(socket)) return;
    let packet;
    try { packet = JSON.parse(data); } catch { return; }
    if (!packet || packet.f !== peer) return;
    if (packet.k === 'b') return socket.close();
    // Only the host may publish the roster or reject a join.
    if (packet.k !== 'g' && !(socket === host ? ['l', 'x'].includes(packet.k) : packet.k === 'j')) return;
    broadcast(socket, JSON.stringify(packet));
  });
  socket.on('close', () => {
    if (!party.delete(socket)) return;
    if (socket === host) {
      host = null;
      for (const guest of party) guest.close(4004, 'The host left the game.');
      party.clear();
    } else {
      broadcast(socket, JSON.stringify({ k: 'b', f: peer }));
    }
  });
  socket.alive = true;
  socket.on('pong', () => { socket.alive = true; });
});
setInterval(() => {
  for (const socket of party) {
    if (!socket.alive) socket.terminate();
    else { socket.alive = false; socket.ping(); }
  }
}, 10000).unref();

sockets.on('error', error => {
  // On macOS a system service can reserve the wildcard port while a
  // specific interface is still available. Never substitute another port.
  if (error.code === 'EADDRINUSE' && !process.env.BIND && bind === '0.0.0.0') {
    bind = lan[0] || '127.0.0.1';
    console.log('Port 5000 is busy on the wildcard address. Trying ' + bind + ' only.');
    return server.listen(port, bind);
  }
  console.error(error.code === 'EADDRINUSE' ? 'Port 5000 is in use. Free it or set BIND to another local IPv4 address.' : error.message);
  process.exit(1);
});
server.on('listening', () => {
  console.log('Emberdeep is running. Open the game and choose Online co-op, then Host.');
  if (bind === '0.0.0.0' || bind === '127.0.0.1') console.log('This computer    http://127.0.0.1:' + port);
  for (const ip of lan) {
    if (bind === '0.0.0.0' || ip === bind) console.log('On this network  http://' + ip + ':' + port + '    LAN only ' + JoinCode.encode(ip));
  }
  if (!process.env.PUBLIC_IPV4) console.log('Hosting automatically looks up the public IPv4 via ipify when needed.');
  console.log('Keep this window open while playing. Press Ctrl+C to stop.');
});
server.listen(port, bind);
