// Emberdeep direct play. One server port hosts one party: up to four players and four spectators.
// It first looks for a newer game (server/update.cjs). NO_UPDATE=1 skips that.
const update = require('./server/update.cjs');
(async () => {
  if (process.env.NO_UPDATE || !(await update(__dirname))) return serve();
  // Start over with the new files; this process only waits for the new one.
  const child = require('node:child_process').spawn(process.execPath, [...process.execArgv, __filename], {
    stdio: 'inherit',
    env: { ...process.env, NO_UPDATE: '1' },
  });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => child.kill(signal));
  child.on('exit', code => process.exit(code || 0));
})();

function serve() {
  const http = require('node:http');
  const os = require('node:os');
  const { randomBytes } = require('node:crypto');
  const { WebSocket, WebSocketServer } = require('./server/ws');

  const Relay = require('./js/relay');
  const publicIP = require('./server/public-ip.cjs');
  const port = Number(process.env.PORT || Relay.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT must be between 1 and 65535.');
  let bind = process.env.BIND || '0.0.0.0';
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .filter(i => i.family === 'IPv4' && !i.internal && (bind === '0.0.0.0' || i.address === bind))
    .map(i => i.address);
  const server = http.createServer(require('./server/files.cjs'));

  const sockets = new WebSocketServer({ server, path: '/relay', maxPayload: 20000 });
  const SEATS = 8; // the host's game decides who of them plays and who watches
  const party = new Map(); // socket -> { peer, address, token }
  let host = null;

  // People the host sent home stay out until the host closes the party. They are
  // recognised by the random token their browser keeps in localStorage, or by
  // their address if they come back without a proper token. This is NOT strong
  // security: clearing the site data or using another browser gives a new token.
  // Blocking the bare address instead would also lock out everybody else in the
  // same house, or all players if the server sits behind a TLS proxy. To keep a
  // determined person out, restrict access to the server or change the tunnel address.
  let sentHome = [];
  const isToken = t => /^[a-f0-9]{32}$/.test(t || '');
  const isSentHome = (address, token) =>
    sentHome.some(k => (isToken(token) ? k.token === token : k.address === address));
  function broadcast(sender, data) {
    for (const peer of party.keys()) {
      if (peer !== sender) send(peer, data);
    }
  }
  function send(socket, data) {
    if (socket && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 200000) {
      socket.send(data);
    }
  }
  const socketOf = peer => [...party].find(([, who]) => who.peer === peer)?.[0];
  /** forget a guest at once, tell the others, then close the connection */
  function remove(socket, code, reason) {
    const who = party.get(socket);
    if (!who) return;
    party.delete(socket);
    broadcast(socket, JSON.stringify({ k: 'b', f: who.peer }));
    if (!code) return;
    socket.close(code, reason);
    setTimeout(() => socket.terminate(), 2000).unref(); // in case it ignores the close
  }
  function kick(peer) {
    const socket = socketOf(peer);
    if (!socket || socket === host) return;
    const { address, token } = party.get(socket);
    sentHome.push({ address, token });
    remove(socket, 4005, 'The host sent you home.');
  }
  sockets.on('connection', (socket, req) => {
    socket.on('error', () => socket.terminate());
    const query = new URLSearchParams(req.url.split('?')[1]);
    const role = query.get('role');
    const token = query.get('token');
    const address = req.socket.remoteAddress;
    if (role !== 'host' && role !== 'guest') return socket.close(4000, 'Choose Host or Join.');
    if (role === 'host' && host) {
      return socket.close(4001, 'Already hosting on this server. Choose Join.');
    }
    if (role === 'guest' && !host) {
      return socket.close(4002, 'No host yet. Have one player choose Host first.');
    }
    if (role === 'guest' && isSentHome(address, token)) {
      return socket.close(4005, 'The host sent you home.');
    }
    if (party.size >= SEATS) {
      return socket.close(4003, 'This game is full (4 players and 4 spectators).');
    }

    if (role === 'host') host = socket;
    const peer = randomBytes(6).toString('hex');
    party.set(socket, { peer, address, token });
    socket.send(JSON.stringify({ welcome: peer }));
    // The host can play immediately, even if internet discovery is slow or offline.
    if (socket === host) {
      publicIP(req.socket.localAddress)
        .catch(() => {
          console.warn('Public IP unavailable. Set PUBLIC_IPV4 manually or retry hosting.');
          return null;
        })
        .then(ip => {
          if (socket !== host || socket.readyState !== WebSocket.OPEN) return;
          if (ip) console.log('Public address   ' + ip + ':' + port);
          socket.send(JSON.stringify({ publicIP: ip, port }));
        });
    }
    socket.on('message', (data, binary) => {
      if (binary || !party.has(socket)) return;
      let packet;
      try {
        packet = JSON.parse(data);
      } catch {
        return;
      }
      if (!packet || packet.f !== peer) return;
      if (packet.k === 'b') return socket.close();
      // Only the host may publish the roster, reject a join or send somebody home.
      if (socket === host) {
        if (packet.k === 'k') return kick(packet.to);
        if (packet.k === 'x') return send(socketOf(packet.to), JSON.stringify(packet));
        if (packet.k !== 'g' && packet.k !== 'l' && packet.k !== 't') return;
      } else {
        if (packet.k === 'j') return send(host, JSON.stringify(packet)); // hellos only concern the host
        if (packet.k !== 'g' && packet.k !== 't') return; // t: where they stand in the tavern
      }
      broadcast(socket, JSON.stringify(packet));
    });
    socket.on('close', () => {
      if (socket !== host) return remove(socket);
      host = null;
      sentHome = [];
      party.delete(socket);
      for (const guest of party.keys()) guest.close(4004, 'The host left the game.');
      party.clear();
    });
    socket.alive = true;
    socket.on('pong', () => {
      socket.alive = true;
    });
  });
  setInterval(() => {
    for (const socket of party.keys()) {
      if (!socket.alive) {
        socket.terminate();
      } else {
        socket.alive = false;
        socket.ping();
      }
    }
  }, 10000).unref();

  sockets.on('error', error => {
    // On macOS a system service can reserve the wildcard port while a
    // specific interface is still available. Never substitute another port.
    if (error.code === 'EADDRINUSE' && !process.env.BIND && bind === '0.0.0.0') {
      bind = lan[0] || '127.0.0.1';
      console.log('Port ' + port + ' is busy on the wildcard address. Trying ' + bind + ' only.');
      return server.listen(port, bind);
    }
    console.error(
      error.code === 'EADDRINUSE'
        ? 'Port ' + port + ' is in use. Choose another PORT or set BIND to a local IPv4 address.'
        : error.message,
    );
    process.exit(1);
  });
  server.on('listening', () => {
    console.log('Emberdeep is running. Open the game and choose Online co-op, then Host.');
    if (bind === '0.0.0.0' || bind === '127.0.0.1') {
      console.log('This computer    http://127.0.0.1:' + port);
    }
    for (const ip of lan) {
      if (bind === '0.0.0.0' || ip === bind) {
        console.log('On this network  http://' + ip + ':' + port);
      }
    }
    if (!process.env.PUBLIC_IPV4) {
      console.log('Hosting automatically looks up the public IPv4 via ipify when needed.');
    }
    const target = bind === '0.0.0.0' || bind === '127.0.0.1' ? port : 'http://' + bind + ':' + port;
    console.log('For an HTTP tunnel, run ngrok http ' + target + ' and share its HTTPS link.');
    console.log('Keep this window open while playing. Press Ctrl+C to stop.');
  });
  server.listen(port, bind);
}
