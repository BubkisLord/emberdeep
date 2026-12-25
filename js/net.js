// net.js — online co-op. Host-authoritative enemies/objects, owner-authoritative players, bullets simulated everywhere from spawn messages.
// Direct play uses one WebSocket server per party. The server assigns peer IDs and forwards packets.
// UI API: host({name,code}), join({name,code}), setMe({name,cls,ready,meta}), start({seed,diff}), leave()
//  Modules: p.net = {small scalars} on a local player is mirrored to p.net on every machine (draw code may read it).
//  Spectators: whoever joins during a run watches it. They have no entry in G.players and send nothing but acknowledgements.
//           G.net.spectating (true while the watched run is on screen), G.net.spectate = {target, next(), prev()}, event 'net:spectate' (playerId).
//           Rows of G.net.lobby.players carry spectating:true. Seats 0-3 play, seats 4-7 are the bench and watch the next run too unless a seat frees up.
//           Whoever drops out of a run gets their hero back: the host keeps it (see "away"), and gives it to the same browser when it joins again.
//           Event 'net:closed' (why, lost): lost is true if trying again makes sense. G.net.join() is all it takes.
//  Tavern: G.net.here([x,y,face,moving,dashing,busy]) tells everybody where I stand; event 'net:here' (peer, d). No two players in seats 0-3 hold the same hero: the host grants or refuses what setMe asks for.
//  Kick: G.net.kick(peer), host only.
//           A custom rpc that a GUEST may originate must be opted in: G.rpc.foo.guest = true, or = (args, pid) => boolean (validator).
'use strict';
{
  const PROTO = 5;
  const PERIOD = 55;
  const MAXB = 3850;
  const SNAP_RAW = 1950;
  const MAXP = 4;
  const MAXW = 4;
  const SEATS = MAXP + MAXW;
  const MAXMETA = 14000;
  const now = () => performance.now();
  const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
  const isO = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const num = v => typeof v === 'number' && isFinite(v);
  const int = v => Number.isInteger(v);
  const str = v => typeof v === 'string';
  const emit = (e, ...a) => G.emit('net:' + e, ...a);
  const status = t => {
    N.status = t;
    emit('status', t);
  };
  const bytes = s => {
    let n = s.length;
    for (let i = 0; i < s.length; i++) {
      if (s.charCodeAt(i) > 127) n += 2;
    }
    return n;
  };
  const text = (s, n) =>
    String(s == null ? '' : s)
      .replace(/[\u0000-\u001f<>&"'`\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '')
      .trim()
      .slice(0, n);
  /** deep-copies untrusted JSON: finite clamped numbers, bounded strings/arrays/depth, no prototype keys */
  function clean(v, sl = 400, d = 0) {
    if (typeof v === 'number') return isFinite(v) ? G.clamp(v, -1e12, 1e12) : 0;
    if (typeof v === 'string') return v.length > sl ? v.slice(0, sl) : v;
    if (typeof v === 'boolean') return v;
    if (v == null || d > 7) return null;
    if (Array.isArray(v)) {
      const o = [];
      const n = Math.min(v.length, 3000);
      for (let i = 0; i < n; i++) o.push(clean(v[i], sl, d + 1));
      return o;
    }
    if (typeof v !== 'object') return null;
    const o = {};
    let n = 0;
    for (const k of Object.keys(v)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype' || k.length > 48) continue;
      if (n++ > 400) break;
      o[k] = clean(v[k], sl, d + 1);
    }
    return o;
  }
  /** A player's permanent upgrades {stats, load, perks, + a few scalars}. Runs on the sender, on the host and again on every machine that receives the run:
   *  it must stay deterministic and idempotent, so that all of them compute the same hero. Unknown perks and abilities are dropped (equal versions know equal ids). */
  const WORD = /^[a-z]\w{0,23}$/i;
  const okWord = k => WORD.test(k) && !(k in Object.prototype);
  const SLOT4 = ['fire', 'a1', 'a2', 'ult'];
  function okMeta(m) {
    const o = {};
    if (!isO(m)) return { stats: {} };
    let n = 0;
    for (const k of Object.keys(m)) {
      const v = m[k];
      if (!okWord(k) || k === 'stats' || k === 'load' || k === 'perks') continue;
      if (n++ >= 24) break;
      if (num(v)) {
        o[k] = G.clamp(v, -1e6, 1e6);
      } else if (typeof v === 'boolean' || (str(v) && /^[\w:.-]{1,60}$/.test(v))) o[k] = v;
    }
    o.stats = {};
    n = 0;
    if (isO(m.stats)) {
      for (const k of Object.keys(m.stats)) {
        if (okWord(k) && num(m.stats[k]) && n++ < 60) o.stats[k] = G.clamp(m.stats[k], -1000, 1000);
      }
    }
    if (isO(m.load)) {
      for (const k of SLOT4) {
        const v = m.load[k];
        if (own(m.load, k) && str(v) && Object.values(G.classes).some(c => c.variants && own(c.variants[k], v))) {
          (o.load = o.load || {})[k] = v;
        }
      }
    }
    n = 0;
    if (isO(m.perks)) {
      for (const k of Object.keys(m.perks)) {
        const P = own(G.perks, k) && G.perks[k];
        const v = m.perks[k];
        if (P && num(v) && v >= 1 && n++ < 250) {
          (o.perks = o.perks || {})[k] = Math.min(Math.floor(v), num(P.max) ? Math.max(1, P.max) : 99);
        }
      }
    }
    return JSON.stringify(o).length <= MAXMETA ? o : { stats: o.stats };
  }
  /** random id of this browser, so that the server can recognise somebody the host sent home (see server.cjs: a courtesy lock, not security) */
  let tokenMemo = '';
  function token() {
    const ok = t => /^[a-f0-9]{32}$/.test(t || '');
    if (ok(tokenMemo)) return tokenMemo;
    try {
      tokenMemo = localStorage.getItem('emberdeep.token');
    } catch (e) {}
    if (!ok(tokenMemo)) {
      tokenMemo = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
      try {
        localStorage.setItem('emberdeep.token', tokenMemo);
      } catch (e) {}
    }
    return tokenMemo;
  }
  const b64e = (u, n = u.length) => {
    let s = '';
    for (let i = 0; i < n; i += 4096) {
      s += String.fromCharCode.apply(null, u.subarray(i, Math.min(n, i + 4096)));
    }
    return btoa(s);
  };
  const b64d = s => {
    try {
      const b = atob(s);
      const u = new Uint8Array(b.length);
      for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
      return u;
    } catch (e) {
      return null;
    }
  };

  // ================= direct connection =================
  function connect(role, { code, name } = {}) {
    if (tp) N.leave();
    const input = String(code || '').trim();
    const ip = !input && role === 'host' ? '127.0.0.1' : JoinCode.decode(input);
    if (!ip) throw Error('Enter a valid seven-character join code.');
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    const url = new URL(scheme + '://' + ip + ':' + JoinCode.port + '/relay');
    tables();
    reset();
    if (name != null) N.setMe({ name });
    mine.ready = false;
    myRev++;
    url.searchParams.set('role', role);
    url.searchParams.set('token', token());
    status('Connecting…');
    return new Promise((ok, no) => {
      let socket;
      try {
        socket = new WebSocket(url.href);
      } catch {
        return no(Error('The browser blocked this connection. Check the join code.'));
      }
      const timer = setTimeout(
        () => closed('Connection timed out. Check the code and make sure port 5000 is reachable.'),
        10000,
      );
      joinWait = {
        ok() {
          clearTimeout(timer);
          joinWait = null;
          ok(N.lobby);
        },
        no(error) {
          clearTimeout(timer);
          shut();
          no(error);
        },
      };
      tp = {
        rate: 60,
        burst: 80,
        send(o) {
          if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 200000) {
            socket.send(JSON.stringify(o));
          }
        },
        close() {
          socket.onmessage = socket.onclose = null;
          socket.close();
        },
      };
      socket.onclose = e =>
        closed(
          e.code >= 4000 && e.reason
            ? text(e.reason, 120)
            : N.role
              ? 'Lost the connection to the server.'
              : 'Cannot reach the server. Check the code and make sure the server is running on port 5000.',
          e.code < 4000,
        );
      socket.onmessage = e => {
        if (typeof e.data !== 'string' || e.data.length > 20000) return;
        let packet;
        try {
          packet = JSON.parse(e.data);
        } catch {
          return;
        }
        if (N.role === 'host' && isO(packet) && !packet.f && own(packet, 'publicCode')) {
          const publicIP = JoinCode.decode(packet.publicCode);
          N.code = JoinCode.isPublic(publicIP) ? packet.publicCode : JoinCode.isPublic(ip) ? JoinCode.encode(ip) : '';
          return publicLobby(lob);
        }
        if (N.role) {
          try {
            onMsg(packet);
          } catch (err) {
            G.err('net.msg', err);
          }
          return;
        }
        if (!packet || !str(packet.welcome) || !/^[a-f0-9]{12}$/.test(packet.welcome)) {
          return closed('This is not an Emberdeep server.');
        }
        N.myPeer = me = packet.welcome;
        N.role = role;
        N.code = role === 'guest' ? JoinCode.encode(ip) : null;
        startTimer();
        if (role === 'guest') return sendHello();
        hostPeer = me;
        lob = [{ peer: me, slot: 0, ...mine, want: mine.cls, rev: 0 }];
        lobbyChanged();
        status('Waiting for players…');
        joinWait.ok();
      };
    });
  }

  // ================= session state =================
  let tp = null;
  let me = 'local';
  let hostPeer = null;
  let ver = '';
  let epoch = 0;
  let playing = false;
  let participant = false;
  let peers = new Map(); // other players in the lobby: peer id -> state
  let lob = []; // host's authoritative lobby rows {peer,slot,name,cls,ready,rev,meta}
  let seats = new Set();
  let away = []; // host: heroes of this run whose player dropped out, see keepHero
  let kicked = new Set();
  let hostBusy = false; // host: peers who play the current run / were sent home. guest: is a run on?
  let spec = false;
  let syncing = false;
  let watchId = 0;
  let floorPre = null;
  const camAt = { x: 0, y: 0 }; // I am watching this run / its state is still arriving / whom the camera follows
  let lobQ = 0;
  let lobSeen = -1;
  let joinWait = null;
  let killedSid = new Set();
  let deadIds = new Set();
  let warned = new Set();
  let mine = { name: 'Player', cls: null, ready: false, meta: {} };
  let myRev = 1;
  let Q = [];
  let nextSeq = 1;
  let UQ = [];
  let pktN = 0;
  let lastMain = 0;
  let lastExtra = 0;
  let lastLob = 0;
  let tokens = 40;
  let tokT = 0;
  let lastAudit = 0;
  let needResync = 0;
  let badResync = 0;
  let lastTick = 0;
  let lastSim = 0;
  let lastNet = 0;
  let roster = [];
  let rpcNames = [];
  let rpcIdx = new Map();
  let eKeys = [];
  let eIdx = new Map();
  const C = { NOOP: 0, FRAG: 1, EP: 2, SPAWN: 3, AUDIT: 4, RSQ: 5, FULL: 6, LEFT: 7, JOIN: 8, BACK: 9 };
  const BASE_T = 16;
  const UNORD = new Set(['shot', 'pat', 'strike', 'clr', 'clrc']);
  const UNREL = new Set(['fx', 'sfx', 'dotn']);
  const HOSTRUN = new Set(['use', 'dmg', 'crack', 'objshot', 'r_status', 'r_gold', 'warp']);
  const EXPIRE = { shot: 1500, pat: 1500, strike: 2500, clr: 800, clrc: 800 };
  function tables() {
    rpcNames = Object.keys(G.rpc).sort();
    rpcIdx = new Map(rpcNames.map((n, i) => [n, i + BASE_T]));
    eKeys = Object.keys(G.enemies).sort();
    eIdx = new Map(eKeys.map((n, i) => [n, i]));
    ver =
      PROTO +
      '-' +
      G.hash(
        [
          rpcNames,
          eKeys,
          ...[G.objTypes, G.relics, G.themes, G.classes, G.puzzles, G.bulletKinds, G.perks].map(o =>
            Object.keys(o).sort(),
          ),
          ...Object.keys(G.classes)
            .sort()
            .map(c => SLOT4.map(k => Object.keys((G.classes[c].variants || {})[k] || {}).sort())),
        ].join('|'),
      ).toString(36);
  }
  const newPeer = (peer, slot) => ({
    peer,
    slot,
    key: '', // host: which browser this is
    heard: now(),
    warn: false,
    spec: false,
    joined: false,
    joinAt: now() + 400,
    lost: false,
    ack: nextSeq - 1,
    acks: new Set(),
    newest: 0,
    rtt: 200,
    rx: {
      cum: 0,
      pos: 0,
      buf: new Map(),
      ep: 0,
      skip: 0,
      frag: '',
      n: 0,
      seen: new Set(),
      snap: 0,
      off: null,
      jit: 20,
    },
  });
  function reset() {
    if (G.camLock === camAt) G.camLock = null;
    spec = syncing = hostBusy = false;
    watchId = 0;
    floorPre = null;
    seats.clear();
    away = [];
    kicked.clear();
    peers = new Map();
    lob = [];
    lobQ = 0;
    lobSeen = -1;
    Q = [];
    UQ = [];
    nextSeq = 1;
    pktN = 0;
    epoch = 0;
    playing = participant = false;
    killedSid.clear();
    deadIds.clear();
    needResync = badResync = 0;
    hostPeer = null;
    tokens = 40;
    tokT = lastNet = now();
    lastMain = lastLob = lastAudit = 0;
  }
  const inProgress = () => playing && G.run && !G.run.over;

  // ================= sending =================
  const jstr = v => {
    try {
      return JSON.stringify(v);
    } catch (e) {
      return JSON.stringify(v, (k, x) =>
        k === 'p' || typeof x === 'function' ? undefined : x && x.getContext ? undefined : x,
      );
    }
  };
  /** serialise NOW: callers mutate their argument objects right after casting */
  function enc(a) {
    let n = a.length;
    while (n && a[n - 1] === undefined) n--;
    const s = jstr(n === a.length ? a : a.slice(0, n));
    return { a: JSON.parse(s), len: bytes(s) };
  }
  const depth = v => {
    let d = 0;
    if (v && typeof v === 'object') {
      for (const k in v) d = Math.max(d, depth(v[k]));
    }
    return v && typeof v === 'object' ? d + 1 : 0;
  };
  function rel(tid, a, to, name) {
    if (!peers.size) return;
    let m;
    try {
      m = enc(a);
    } catch (e) {
      return G.err('net.enc.' + (name || tid), e);
    }
    if (m.len > 2600 || depth(m.a) > 3) {
      // big or deeply nested: travels as string pieces
      const s = JSON.stringify([tid, m.a, to || 0]);
      for (let i = 0; i < s.length; i += 900) {
        push(C.FRAG, [i + 900 < s.length ? 1 : 0, s.slice(i, i + 900)], bytes(jstr(s.slice(i, i + 900))) + 6, 0, 0);
      }
      return;
    }
    push(tid, m.a, m.len, to, name && EXPIRE[name] ? now() + EXPIRE[name] : 0);
  }
  function push(t, a, len, to, exp) {
    Q.push({ q: nextSeq++, t, a, len: len + 18 + (to ? 11 : 0), to: to || 0, exp, sent: 0, at: 0, fast: false });
  }
  const drop = m => {
    m.t = 0;
    m.a = null;
    m.len = 10;
    m.to = 0;
    m.exp = 0;
  };
  function game(t, a, to) {
    if (!playing && t !== 'run') return;
    const id = rpcIdx.has(t) ? rpcIdx.get(t) : t;
    if (UNREL.has(t)) {
      if (UQ.length > 90) return;
      try {
        const m = enc(a);
        if (m.len > 900) return;
        if (t === 'sfx' && UQ.some(u => u[0] === id && u[1][0] === a[0])) return;
        UQ.push([id, m.a, m.len + 6, now()]);
      } catch (e) {
        G.err('net.enc.' + t, e);
      }
      return;
    }
    if (t === 'unstrike') {
      for (const m of Q) {
        if (m.t === rpcIdx.get('strike') && m.a[0] && m.a[0].sid === a[0] && !m.sent) drop(m);
      }
    }
    rel(id, a, to, t);
  }
  function flushOld() {
    for (const m of Q) {
      if (m.exp) drop(m);
    }
    UQ = [];
  }
  function out(o) {
    const t = now();
    tokens = Math.min(tp.burst, tokens + ((t - tokT) / 1000) * tp.rate);
    tokT = t;
    tokens--;
    N.stats.tx++;
    o.f = me;
    tp.send(o);
  }
  const ctl = o => {
    if (tp) out(o);
  };
  function prune() {
    const t = now();
    for (const m of Q) {
      if (m.exp && t > m.exp) drop(m);
    }
    let lo = nextSeq - 1;
    for (const p of peers.values()) {
      if (p.spec && t - p.heard > 4000) {
        if (N.role === 'host') p.lost = true;
      } /* never let a stuck spectator clog the queue: they get a fresh copy when they are back */ else if (
        t - p.heard < 12000 ||
        N.role === 'host'
      )
        lo = Math.min(lo, p.ack);
    }
    let i = 0;
    while (i < Q.length && Q[i].q <= lo) i++;
    if (i) Q.splice(0, i);
  }
  /** who still lacks a message: 2 a player, 1 only spectators (repeated lazily, it is not urgent), 0 nobody */
  const lacking = m => {
    let w = 0;
    for (const p of peers.values()) {
      if (p.lost || m.q <= p.ack || p.acks.has(m.q)) continue;
      if (!p.spec) return 2;
      w = 1;
    }
    return w;
  };
  function buildAndSend(main) {
    const t = now();
    const pk = { k: 'g', n: ++pktN, t: Math.round(t), e: epoch, b: Q.length ? Q[0].q : nextSeq, a: {} };
    let size = 150;
    for (const p of peers.values()) {
      const x = p.rx;
      const L = [x.cum];
      if (x.buf.size) {
        for (let w = 0; w < 8; w++) {
          let b = 0;
          for (let i = 0; i < 30; i++) {
            if (x.buf.has(x.cum + 1 + w * 30 + i)) b |= 1 << i;
          }
          L.push(b);
        }
      }
      while (L.length > 1 && !L[L.length - 1]) L.pop();
      pk.a[p.peer] = L;
      size += 16 + L.length * 11;
    }
    if (main && participant && G.run && G.floor) {
      const L = [];
      for (const p of G.players) {
        if (p.local) L.push(packPlayer(p));
      }
      if (L.length) {
        pk.p = L;
        size += bytes(JSON.stringify(L)) + 6;
      }
    }
    // due reliable messages first; the enemy snapshot keeps its place unless a huge backlog is waiting
    let snap = null;
    if (main && N.role === 'host' && participant && G.floor) {
      snap = packEnemies(Q.length > 150 ? 900 : SNAP_RAW);
      size += snap.length + 8;
    }
    const M = [];
    let left = false;
    const add = m => {
      M.push(m.to ? [m.q, m.t, m.a, m.to] : m.t ? [m.q, m.t, m.a] : [m.q, 0]);
      size += m.len;
      if (m.sent) N.stats.resent++;
      m.sent++;
      m.at = t;
      m.fast = false;
    };
    let rto = 0;
    const crew = [...peers.values()].some(p => !p.spec);
    for (const p of peers.values()) {
      if (t - p.heard < 3000 && !(crew && p.spec)) rto = Math.max(rto, p.rtt * 1.5 + 70);
    }
    rto = G.clamp(rto || 700, 180, 900);
    const again = [];
    for (const m of Q) {
      const due = !m.sent || (m.fast && t - m.at > 60) || t - m.at > rto * Math.min(4, 1 + m.sent * 0.5);
      if (!due) {
        if (m.sent === 1 && m.len < 420 && t - m.at >= 30 && again.length < 60) again.push(m);
        continue;
      }
      if (m.sent) {
        const w = lacking(m);
        if (!w || (w === 1 && t - m.at < 1200)) continue;
      }
      if (size + m.len > MAXB) {
        left = true;
        if (size > MAXB - 80) break;
        continue;
      }
      add(m);
    }
    // spare room: send recent small messages a second time, so one lost packet costs ~55 ms rather than a round trip
    if (!left) {
      for (const m of again) {
        if (size + m.len > 2500) break;
        if (lacking(m) === 2) add(m);
      }
    }
    if (M.length) pk.m = M;
    if (snap) pk.w = snap;
    if (main && UQ.length) {
      const U = [];
      for (const u of UQ) {
        if (t - u[3] > 500) continue;
        if (size + u[2] > MAXB) break;
        U.push([u[0], u[1]]);
        size += u[2];
      }
      UQ = [];
      if (U.length) pk.u = U;
    }
    N.stats.bytes += size;
    N.stats.maxPacket = Math.max(N.stats.maxPacket, size);
    out(pk);
    return left;
  }
  let backlog = false;
  function pumpNet() {
    if (!tp) return;
    const t = now();
    const gap = t - lastNet;
    lastNet = t;
    if (gap > 1000) {
      for (const p of peers.values()) p.heard += gap;
    } // we were suspended, not they
    watch(t);
    if (!tp) return;
    tokens = Math.min(tp.burst, tokens + ((t - tokT) / 1000) * tp.rate);
    tokT = t;
    if (N.role === 'host' && t - lastLob > (inProgress() ? 3000 : 1000)) {
      sendLobby();
    } else if (N.role === 'guest' && !participant && t - lastLob > 1400) sendHello();
    if (needResync && t > needResync) {
      needResync = t + 5000;
      rel(C.RSQ, [epoch], hostPeer);
    }
    if (N.role === 'host') admit(t);
    if (!peers.size || !(participant || Q.length || (N.role === 'guest' && hostBusy))) return;
    const per = N.role === 'guest' && (spec || !participant) ? PERIOD * 2 : PERIOD; // spectators only send acknowledgements
    if (t - lastMain >= per - 4 && tokens >= 1) {
      lastMain = t - lastMain > per * 2 ? t : lastMain + per;
      prune();
      if (N.role === 'host' && inProgress() && G.floor && t - lastAudit > 2500) {
        lastAudit = t;
        rel(C.AUDIT, audit());
      }
      backlog = buildAndSend(true);
      lastExtra = t;
    } else if (backlog && t - lastExtra > 24 && tokens > 6) {
      lastExtra = t;
      backlog = buildAndSend(false);
    }
  }
  // ================= snapshots =================
  const q4 = v => Math.round(v * 4);
  const r2 = G.r2;
  const n0 = v => (num(v) ? v : 0);
  function packPlayer(p) {
    const I = p.input || {};
    const bits =
      (p.face > 0 ? 1 : 0) |
      (p.moving ? 2 : 0) |
      (p.flash > 0 ? 4 : 0) |
      (p.downed ? 8 : 0) |
      (I.use ? 16 : 0) |
      (I.fire ? 32 : 0) |
      (p.dead ? 64 : 0) |
      (p.iframes > 0 ? 128 : 0) |
      (p.rooted ? 256 : 0);
    const bf = [];
    for (const k in p.buffs) bf.push([k, r2(p.buffs[k])]);
    const mn = [];
    for (const m of G.minions) {
      if (m.pid === p.id && mn.length < 16) mn.push([m.id, q4(m.x), q4(m.y), r2(m.aim || 0)]);
    }
    let ex = 0;
    if (isO(p.net)) {
      ex = {};
      let n = 0;
      for (const k in p.net) {
        const v = p.net[k];
        if (n++ > 24) break;
        if (typeof v === 'number') {
          ex[k] = r2(v);
        } else if (typeof v === 'boolean' || str(v)) {
          ex[k] = v;
        } else if (Array.isArray(v) && v.length < 24) ex[k] = v.map(x => (typeof x === 'number' ? r2(x) : x));
      }
      if (!n || JSON.stringify(ex).length > 700) ex = 0;
    }
    return [
      p.id,
      q4(p.x),
      q4(p.y),
      r2(p.aim),
      bits,
      r2(p.hp),
      p.maxHp,
      r2(p.shield),
      Math.round(p.ult),
      r2(+p.stealth || 0),
      r2(Math.max(0, p.casting || 0)),
      r2(p.dashT),
      r2(p.dashAng || 0),
      r2(+p.anim || 0),
      Math.round(p.dealt),
      bf,
      mn,
      ex,
    ];
  }
  const EREC = 24;
  const eBuf = new Uint8Array(4096);
  const eDV = new DataView(eBuf.buffer);
  let rot = 0;
  /** 24-byte record (+8 when aux used). Everything every time: lost packets never leave stale state behind. Overflow rotates. */
  function packEnemies(cap) {
    const L = G.enemyList;
    let o = 3;
    let n = 0;
    let i = 0;
    const N_ = L.length;
    const st = N_ ? rot % N_ : 0;
    for (; i < N_ && n < 250; i++) {
      const e = L[(st + i) % N_];
      if (e.dead) continue;
      const aux = !!(e.aux || e.aux2);
      if (o + EREC + (aux ? 8 : 0) > cap) break;
      const ti = eIdx.get(e.type);
      if (ti == null) continue;
      n++;
      eDV.setUint32(o, e.id >>> 0);
      eBuf[o + 4] = ti & 255;
      eDV.setUint16(o + 5, G.clamp(Math.round(e.x * 8), 0, 65535));
      eDV.setUint16(o + 7, G.clamp(Math.round(e.y * 8), 0, 65535));
      eBuf[o + 9] = (e.face > 0 ? 1 : 0) | (aux ? 2 : 0) | (e.flash > 0 ? 4 : 0);
      eBuf[o + 10] = e.anim;
      eDV.setUint16(o + 11, e.flags & 65535);
      eBuf[o + 13] = G.clamp(Math.round(e.r * 4), 0, 255);
      eBuf[o + 14] = G.clamp(Math.ceil(e.spawnT * 50), 0, 255);
      eDV.setFloat32(o + 15, e.hp);
      eBuf[o + 19] = 0;
      eDV.setUint32(o + 20, G.clamp(Math.round(e.maxHp), 1, 4e9));
      o += EREC;
      if (aux) {
        eDV.setFloat32(o, n0(+e.aux));
        eDV.setFloat32(o + 4, n0(+e.aux2));
        o += 8;
      }
    }
    const full = i >= N_;
    rot = full ? 0 : st + i;
    eBuf[0] = full ? 1 : 0;
    eBuf[1] = n;
    eBuf[2] = 0;
    return b64e(eBuf, o);
  }
  const mkEnemy = (id, type, x, y) => {
    const d = G.enemies[type];
    const e = {
      id,
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      r: d.r || 7,
      face: 1,
      anim: 0,
      at: 0,
      t: 0,
      aux: 0,
      aux2: 0,
      flags: 0,
      flash: 0,
      status: {},
      room: G.roomAt(x, y),
      kbx: 0,
      kby: 0,
      spawnT: 0,
      data: {},
      elite: null,
      parent: 0,
      hp: 1,
      maxHp: 1,
      speed: d.speed || 40,
      sm: 1,
      wait: 0,
      _s: [],
      _seen: now(),
      _cnt: 0,
      _fl: 0,
    };
    G.enemyList.push(e);
    return e;
  };
  function sample(o, t, x, y, aim) {
    const s = o._s || (o._s = []);
    if (s.length && t <= s[s.length - 1].t) return;
    s.push({ t, x, y, aim });
    if (s.length > 8) s.shift();
  }
  function readEnemies(P, pk) {
    const u = b64d(pk.w);
    if (!u || u.length < 3) return;
    const v = new DataView(u.buffer);
    const full = u[0] & 1;
    const n = u[1];
    const seen = now();
    const f = G.floor;
    let o = 3;
    const got = new Set();
    for (let i = 0; i < n; i++) {
      if (o + EREC > u.length) return;
      const id = v.getUint32(o);
      const type = eKeys[u[o + 4]];
      const x = v.getUint16(o + 5) / 8;
      const y = v.getUint16(o + 7) / 8;
      const m = u[o + 9];
      const a = u[o + 10];
      const fl = v.getUint16(o + 11);
      const r = u[o + 13] / 4;
      const sp = u[o + 14] / 50;
      const hp = v.getFloat32(o + 15);
      const mh = v.getUint32(o + 20);
      o += EREC;
      let ax = 0;
      let ay = 0;
      if (m & 2) {
        if (o + 8 > u.length) return;
        ax = n0(v.getFloat32(o));
        ay = n0(v.getFloat32(o + 4));
        o += 8;
      }
      if (!type || !isFinite(hp) || deadIds.has(id) || x > f.w * 16 || y > f.h * 16) continue;
      let e = G.enemy(id);
      if (e && e.type !== type) continue;
      if (!e) {
        if (G.enemyList.length > 300) continue;
        e = mkEnemy(id, type, x, y);
      }
      got.add(id);
      e._seen = seen;
      e._cnt = 0;
      sample(e, pk.t, x, y);
      e.face = m & 1 ? 1 : -1;
      if (e.anim !== a) {
        e.anim = a;
        e.at = 0;
      }
      if ((hp < e.hp - 0.01 || m & 4) && seen - e._fl > 300) {
        e.flash = Math.max(e.flash, 0.07);
        e._fl = seen;
      }
      e.flags = fl;
      e.r = r;
      e.spawnT = sp;
      e.hp = hp;
      e.maxHp = Math.max(1, mh);
      e.aux = r2(ax);
      e.aux2 = r2(ay);
    }
    if (full) {
      for (const e of G.enemyList) {
        if (!got.has(e.id)) e._cnt = (e._cnt || 0) + 1;
      }
    }
  }
  function readPlayer(P, t, a) {
    if (!Array.isArray(a) || a.length < 17) return;
    const p = G.player(a[0]);
    if (!p || p.local || p.peer !== P.peer) return;
    for (let i = 0; i < 15; i++) {
      if (!num(a[i])) return;
    }
    const T = now();
    const f = G.floor;
    const x = G.clamp(a[1] / 4, 0, f.w * 16);
    const y = G.clamp(a[2] / 4, 0, f.h * 16);
    const b = a[4];
    sample(p, t, x, y, a[3]);
    p.face = b & 1 ? 1 : -1;
    p.moving = !!(b & 2);
    if (b & 4 && !p._hurt) {
      p.flash = 0.15;
      G.fx('hurt', p.x, p.y);
      G.sfx('hurt', p.x, p.y);
    }
    p._hurt = !!(b & 4);
    p.input.use = !!(b & 16);
    p.input.fire = !!(b & 32);
    p.rooted = !!(b & 256);
    p.iframes = b & 128 ? 0.1 : 0;
    if (!!(b & 8) !== p.downed) {
      p._dm = p._dm || T;
      if (T - p._dm > 2500) {
        p.downed = !!(b & 8);
        p.revive = 0;
        p._dm = 0;
      }
    } else {
      p._dm = 0;
    }
    const names = Array.isArray(a[15])
      ? a[15].filter(q => Array.isArray(q) && str(q[0]) && num(q[1]) && own(G.buffs, q[0])).slice(0, 40)
      : [];
    const nb = {};
    let ch = false;
    for (const [k, v] of names) {
      nb[k] = G.clamp(v, 0.01, 999);
      if (!own(p.buffs, k)) ch = true;
    }
    for (const k in p.buffs) {
      if (!own(nb, k)) ch = true;
    }
    p.buffs = nb;
    if (ch) G.recalc(p);
    p.maxHp = G.clamp(a[6], 1, 99);
    p.hp = G.clamp(a[5], 0, p.maxHp);
    p.shield = G.clamp(a[7], 0, 99);
    p.ult = G.clamp(a[8], 0, 100);
    p.stealth = a[9];
    p.casting = a[10];
    if (a[11] > 0 && !(p.dashT > 0)) G.sfx('dash', p.x, p.y);
    p.dashT = Math.max(0, a[11]);
    p.dashAng = a[12];
    p.anim = a[13];
    p.dealt = Math.max(p.dealt, a[14]);
    p.net = isO(a[17]) ? clean(a[17], 60, 4) : {};
    if (Array.isArray(a[16])) {
      for (const m of a[16].slice(0, 20)) {
        if (!Array.isArray(m) || !num(m[1]) || !num(m[2])) continue;
        const k = G.minions.find(q => q.id === m[0]);
        if (k && k.pid === p.id) {
          sample(k, t, m[1] / 4, m[2] / 4, n0(m[3]));
        }
      }
    }
  }
  /** place a remote entity on its interpolated track at sender-time rt */
  function glide(o, rt) {
    const s = o._s;
    if (!s || !s.length) return;
    while (s.length > 2 && s[1].t <= rt) s.shift();
    const a = s[0];
    const b = s[1];
    if (!b || rt <= a.t) {
      o.x = a.x;
      o.y = a.y;
      if (a.aim != null) o.aim = a.aim;
      return;
    }
    const D = b.t - a.t;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    let k = (rt - a.t) / D;
    if (d > 24 && d / D > 0.75) {
      k = k >= 1 ? 1 : 0;
    } else {
      k = Math.min(k, 1 + 70 / D);
    } // teleports snap; small extrapolation hides one late packet
    o.x = a.x + (b.x - a.x) * k;
    o.y = a.y + (b.y - a.y) * k;
    if (b.aim != null) o.aim = a.aim + G.angDiff(a.aim, b.aim) * Math.min(1, k);
    o._vx = d / D > 0.75 ? 0 : ((b.x - a.x) / D) * 1000;
    o._vy = d / D > 0.75 ? 0 : ((b.y - a.y) / D) * 1000;
  }
  const rtime = P => now() - P.rx.off - G.clamp(72 + P.rx.jit * 1.4, 90, 210);
  function interpolate(el) {
    if (!participant || !G.floor) return;
    const t = now();
    let dirty = false;
    if (N.role === 'guest') {
      const H = peers.get(hostPeer);
      if (H && H.rx.off != null) {
        const rt = rtime(H);
        for (const e of G.enemyList) {
          glide(e, rt);
          if (e.flash > 0) e._fl = t;
          if (e.spawnT > 0) e.spawnT = Math.max(0, e.spawnT - el);
          if (e._cnt >= 8 || (t - e._seen > 4000 && t - H.heard < 500)) dirty = true;
        }
        if (dirty) G.enemyList = G.enemyList.filter(e => !(e._cnt >= 8 || t - e._seen > 4000));
      }
    }
    for (const p of G.players) {
      if (p.local) continue;
      const P = peers.get(p.peer);
      if (!P || P.rx.off == null) continue;
      const rt = rtime(P);
      glide(p, rt);
      if (p._s && p._s.length > 1) {
        p.vx = p.moving ? p._vx || 0 : 0;
        p.vy = p.moving ? p._vy || 0 : 0;
      }
      if (p.dashT > 0) {
        p.dashT -= el;
        if (G.frame % 3 === 0) G.fx('ghost', p.x, p.y, { p });
      }
      for (const m of G.minions) {
        if (m.pid === p.id) glide(m, rt);
      }
    }
  }
  // ================= state audit & resync. The audit travels inside the ordered stream, so both sides compare the very same moment. =================
  const hObjs = () => {
    let h = 0;
    for (const o of G.objs) h = ((h + Math.imul(o.id, 2654435761)) ^ G.hash(o.type)) >>> 0;
    return h;
  };
  const hTiles = () => {
    const t = G.floor.tiles;
    const m = G.floor.meta;
    let h = 5381;
    for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) + t[i] * 7 + (m ? m[i] : 0)) | 0;
    return h >>> 0;
  };
  const purses = () =>
    G.players
      .map(p => p.id + ':' + p.gold)
      .sort()
      .join();
  const audit = () => [G.objs.length, hObjs(), hTiles(), purses(), G.run.keys];
  const rle = u => {
    const o = [];
    for (let i = 0; i < u.length; ) {
      let n = 1;
      while (n < 255 && u[i + n] === u[i]) n++;
      o.push(u[i], n);
      i += n;
    }
    return b64e(Uint8Array.from(o));
  };
  const unrle = (s, n) => {
    const u = b64d(s);
    if (!u) return null;
    const o = new Uint8Array(n);
    let k = 0;
    for (let i = 0; i + 1 < u.length; i += 2) {
      for (let j = 0; j < u[i + 1] && k < n; j++) o[k++] = u[i];
    }
    return k === n ? o : null;
  };
  function onAudit(a) {
    if (!G.floor || !G.run) return;
    const b = audit();
    const bad = a.some((v, i) => v !== b[i]);
    if (!bad) {
      needResync = 0;
      badResync = 0;
      return;
    }
    N.stats.mismatch++;
    if (badResync < 3 && !needResync) {
      badResync++;
      needResync = now();
    } else if (badResync >= 3 && !warned.has('aud' + epoch)) {
      warned.add('aud' + epoch);
      console.warn('[net] state still differs after resync', a, b);
    }
  }
  function sendFull(P, join) {
    const f = G.floor;
    const objs = [];
    for (const o of G.objs) {
      let s = {};
      try {
        s = JSON.parse(JSON.stringify(o.s));
      } catch (e) {}
      objs.push([o.id, o.type, r2(o.x), r2(o.y), s, o.room ? o.room.id : -1]);
    }
    for (let i = 0; i < objs.length; i += 120) {
      rel(C.FULL, [1, objs.slice(i, i + 120), i === 0 ? 1 : 0], P.peer);
    }
    rel(
      C.FULL,
      [
        2,
        {
          w: f.w,
          h: f.h,
          t: rle(f.tiles),
          m: f.meta ? rle(f.meta) : '',
          g: G.players.map(p => [p.id, p.gold]),
          k: G.run.keys,
          u: G.run.kills,
          rs: f.rooms.map(r => r.state),
          rf: f.rooms.map(r => (r.seen ? 1 : 0) | (r.visited ? 2 : 0) | (r.entered ? 4 : 0)),
          rl: G.players.map(p => [p.id, p.relics, p.infuse]),
        },
      ],
      P.peer,
    );
    if (!join) return;
    const st = [];
    for (const s of G.strikes) {
      if (s.dead || s.t > s.delay + s.active) continue;
      const { p, mine, done, objs, fired, dead, t, ...o } = s;
      st.push([o, r2(t)]);
    }
    const mn = G.minions.map(m => [m.id, m.type, m.pid, r2(m.x), r2(m.y), r2(m.life), m.data || {}, r2(m.t)]);
    for (const [k, L] of [
      ['st', st],
      ['mn', mn],
    ]) {
      for (const q of L) {
        try {
          rel(C.FULL, [3, { [k]: [JSON.parse(JSON.stringify(q))] }], P.peer);
        } catch (e) {
          G.err('net.join.' + k, e);
        }
      }
    }
    rel(
      C.FULL,
      [
        3,
        {
          sn: f.seen ? rle(f.seen) : '',
          pl: G.players.map(p => [p.id, p.downed ? 1 : 0, p.kills, p.perfects || 0, p.grazes || 0, r2(p.hp)]),
        },
      ],
      P.peer,
    );
  }
  // ================= spectators: joining a run that is already going =================
  const rowSpec = r => r.slot >= MAXP || (!!inProgress() && !seats.has(r.peer));
  /** host: hand the running game to waiting spectators. The short wait lets every guest learn about the newcomer first, so that they keep their messages for them. Not during the finale, whose scene lives outside the floor. */
  function admit(t) {
    if (!inProgress() || !G.floor || G.state !== 'play') return;
    dropGhosts(t);
    for (const P of peers.values()) {
      if (!P.spec) continue;
      const hero = t >= P.joinAt && t - P.heard < 1000 && takeHero(P);
      if (hero) {
        giveBack(P, hero);
        continue;
      }
      if (P.lost && t - P.heard < 1000) {
        P.joined = false;
        P.joinAt = t;
      }
      if (!P.joined && t >= P.joinAt && t - P.heard < 4000) sendJoin(P);
    }
  }
  // ----------------- coming back to a run after dropping out -----------------
  /** host: remember the hero of somebody who dropped out, for as long as this run lasts */
  function keepHero(p, P) {
    if (!P || !P.key || !inProgress() || !G.floor) return;
    away.push({
      key: P.key,
      seat: { id: p.id, slot: p.slot, name: p.name, cls: p.cls, meta: okMeta(p.meta) },
      relics: p.relics.slice(),
      infuse: { ...p.infuse },
      state: {
        hp: p.hp,
        shield: p.shield,
        ult: p.ult,
        gold: p.gold,
        kills: p.kills,
        dealt: p.dealt,
        perfects: p.perfects || 0,
        grazes: p.grazes || 0,
        downed: !!p.downed,
      },
      place: { floor: epoch, x: p.x, y: p.y },
    });
  }
  function takeHero(P) {
    const i = P.key ? away.findIndex(hero => hero.key === P.key && !G.player(hero.seat.id)) : -1;
    return i < 0 ? null : away.splice(i, 1)[0];
  }
  /** host: a player can be back before their old connection has timed out. Then the old one goes at once. */
  function dropGhosts(t) {
    for (const P of [...peers.values()]) {
      if (P.spec || !P.key || t - P.heard < 3500) continue;
      if ([...peers.values()].some(Q => Q.spec && Q.key === P.key && t - Q.heard < 1000)) {
        dropPeer(P.peer, 'is reconnecting');
      }
    }
  }
  /** where a returning hero can stand without being dropped into a locked fight */
  function safePlace(hero) {
    const spots = hero.place.floor === epoch ? [hero.place] : [];
    for (const p of G.players) {
      if (!p.dead && !p.downed) spots.push(p);
    }
    const free = spots.find(q => !G.heldIn(q) && G.tileAt(q.x, q.y) === G.T.FLOOR);
    const start = G.roomCenter(G.floor.rooms[G.floor.start]);
    return free ? { x: free.x, y: free.y } : { x: start.x, y: start.y + 10 };
  }
  /** host: put the hero back into the run, tell the others, then hand the whole game over */
  function giveBack(P, hero) {
    const row = lob.find(q => q.peer === P.peer);
    const sitter = lob.find(q => q.slot === hero.seat.slot && q !== row);
    if (sitter) sitter.slot = row.slot;
    row.slot = hero.seat.slot;
    for (const q of sitter ? [row, sitter] : [row]) {
      if (peers.has(q.peer)) peers.get(q.peer).slot = q.slot;
    }
    row.want = hero.seat.cls;
    seats.add(P.peer);
    P.spec = false;
    const state = { ...hero.state, ...safePlace(hero) };
    // carried off the floor by the others, like everybody who is down when a floor ends
    if (state.downed && hero.place.floor !== epoch) {
      state.downed = false;
      state.hp = 0;
    }
    const seat = { ...hero.seat, peer: P.peer };
    const news = [seat, state, hero.relics, hero.infuse];
    addHero(news);
    rel(C.BACK, news);
    sendJoin(P, state);
    lobbyChanged();
    status(seat.name + ' is back in the run');
  }
  /** every machine that was here all along: the hero walks in again */
  function addHero([seat, state, relics, infuse]) {
    if (G.player(seat.id)) return;
    const p = G.makePlayer({ ...seat, local: false });
    p.net = {};
    G.players = [...G.players, p].sort((a, b) => a.slot - b.slot);
    roster = G.players;
    p.relics = relics.filter(id => own(G.relics, id));
    for (const slot in infuse) G.rpc.infuse(p.id, slot, infuse[slot], 1);
    applyState(p, state);
    G.fx('revive', p.x, p.y);
  }
  function applyState(p, d) {
    G.recalc(p);
    p.x = p.safeX = n0(d.x);
    p.y = p.safeY = n0(d.y);
    p.hp = G.clamp(n0(d.hp) || (d.downed ? 0 : Math.ceil(p.maxHp / 2)), 0, p.maxHp);
    p.shield = G.clamp(n0(d.shield), 0, 99);
    p.ult = G.clamp(n0(d.ult), 0, 100);
    for (const k of ['gold', 'kills', 'dealt', 'perfects', 'grazes']) p[k] = Math.max(0, n0(d[k]));
    p.downed = !!d.downed;
    p.iframes = 2.5;
  }
  function onBack(c) {
    const [seat, state, relics, infuse] = c;
    if (!isO(seat) || !isO(state) || !Array.isArray(relics) || !isO(infuse)) return bad('back');
    if (seat.peer === me || !okCfg({ players: [seat] })) return;
    addHero(c);
    status(seat.name + ' is back in the run');
  }
  /** Everything below goes into the ordered stream in one go, so it describes one exact moment; what follows in the stream continues from there.
   *  cut = how far the host had processed each guest's own stream at that moment: the newcomer skips up to there and applies the rest. */
  function sendJoin(P, back) {
    const R = G.run;
    const pre = floorPre || {};
    P.joined = true;
    P.lost = false;
    if (P.ack < nextSeq - 1) P.ack = nextSeq - 1;
    const cfg = {
      seed: R.seed,
      diff: R.diff,
      players: G.players.map(p => ({
        id: p.id,
        peer: p.peer,
        slot: p.slot,
        name: p.name,
        cls: p.cls,
        meta: okMeta(p.meta),
      })),
    };
    rel(
      C.JOIN,
      [
        0,
        {
          cfg,
          e: epoch,
          n: R.floorN,
          th: pre.th || null,
          loop: R.loop,
          time: r2(R.time),
          up: pre.up || [],
          themes: pre.themes || [],
          cut: [...peers.values()].filter(q => q !== P).map(q => [q.peer, q.rx.pos, q.rx.ep]),
          back: back || null, // the newcomer gets their own hero back: its state
        },
      ],
      P.peer,
    );
    sendFull(P, true);
    for (const e of G.enemyList) {
      if (!e.dead) rel(C.SPAWN, spawnMsg(e), P.peer);
    }
    rel(C.JOIN, [1], P.peer);
  }
  /** watching must neither pay embers nor count as a descent: keep the save's tallies as they were */
  function unpaid(f) {
    const S = G.save;
    if (!S) return f();
    const keep = JSON.stringify([S.embers, S.stats || {}, S.story || {}]);
    try {
      f();
    } finally {
      const [e, a, b] = JSON.parse(keep);
      S.embers = e;
      if (S.stats) Object.assign(S.stats, a);
      if (S.story) Object.assign(S.story, b);
      if (G.persist) G.persist();
    }
  }
  /** js/ui pays out (earned - run.paid) and counts (kills - run.killsPaid): for a watcher both are always settled */
  function asWatcher(cfg) {
    spec = true;
    watchId = 0;
    unpaid(() => G.recv('run', [cfg]));
    if (!G.run) return;
    G.run.watched = G.run.metaDone = true;
    const R = G.run;
    R.paid = 1e9;
    Object.defineProperty(R, 'killsPaid', { get: () => R.kills, set() {}, configurable: true });
  }
  /** my own hero again. The run was counted when it began, and what I earned before I dropped out is paid (see settle in js/ui/results.js) */
  function asReturning(cfg) {
    spec = false;
    watchId = 0;
    unpaid(() => G.recv('run', [cfg]));
    const R = G.run;
    if (!R) return;
    R.metaDone = true;
    const had = G.save && G.save.lastRun;
    if (!isO(had) || had.seed !== R.seed) return;
    R.paid = n0(had.paid);
    R.killsPaid = n0(had.kills);
    R.embers = n0(had.embers);
  }
  function onJoin(c) {
    if (c[0] === 1) {
      syncing = false;
      if (!spec) tellEp();
      for (const P of [...peers.values()]) {
        if (P.peer !== hostPeer) {
          drain(P);
          if (!tp) return;
        }
      }
      return;
    }
    const d = c[1];
    if (c[0] !== 0 || !isO(d) || !okCfg(d.cfg) || !int(d.n) || !int(d.e)) return bad('join');
    const mineBack = isO(d.back) && d.cfg.players.some(p => p.peer === me);
    if (!mineBack && d.cfg.players.some(p => p.peer === me)) return bad('join');
    epoch = d.e;
    playing = participant = syncing = true;
    killedSid.clear();
    if (mineBack) {
      asReturning(d.cfg);
    } else {
      asWatcher(d.cfg);
    }
    roster = G.players;
    const R = G.run;
    if (!R) return;
    R.loop = d.loop | 0;
    R.time = n0(d.time);
    if (Array.isArray(d.up)) R.usedPuzzles = d.up.filter(str);
    if (Array.isArray(d.themes)) R.themes = d.themes.filter(str);

    // only if it was forced: picking the theme moves the generator's dice on
    R.forceTheme = own(G.themes, d.th) ? d.th : null;
    const embers = R.embers;
    G.recv('floor', [d.n]);
    R.embers = embers;
    R.forceTheme = null;
    if (mineBack) {
      const p = G.players.find(q => q.local);
      applyState(p, d.back);
      G.cam.x = p.x;
      G.cam.y = p.y;
    }
    if (Array.isArray(d.cut)) {
      for (const q of d.cut) {
        const P = Array.isArray(q) && peers.get(q[0]);
        if (P && int(q[1]) && int(q[2])) {
          P.rx.skip = q[1];
          P.rx.ep = Math.max(P.rx.ep, q[2]);
        }
      }
    }
  }
  const live = () => G.players.filter(p => !p.dead).sort((a, b) => a.slot - b.slot);
  function setWatch(p) {
    if (p.id === watchId) return;
    watchId = p.id;
    if (G.dist(p.x, p.y, G.cam.x, G.cam.y) > 320) {
      G.cam.x = p.x;
      G.cam.y = p.y;
    }
    emit('spectate', p.id);
  }
  function hop(d) {
    if (!N.spectating) return 0;
    const L = live();
    const i = L.findIndex(p => p.id === watchId);
    if (L.length) setWatch(L[i < 0 ? 0 : (i + d + L.length) % L.length]);
    return watchId;
  }
  /** every frame: the camera has no hero of its own here, so point G.camLock at the watched one. Locks set by bosses and story scenes win. */
  function stepWatch() {
    if (!N.spectating) {
      if (G.camLock === camAt) G.camLock = null;
      return;
    }
    let p = G.player(watchId);
    if (!p || p.dead) {
      const L = live();
      const h = L.filter(q => q.peer === hostPeer);
      p = h.find(q => !q.downed) || L.find(q => !q.downed) || h[0] || L[0];
      if (!p) return;
      setWatch(p);
    }
    if (!G.camLock || G.camLock === camAt) {
      camAt.x = p.x + Math.cos(p.aim) * 18;
      camAt.y = p.y + Math.sin(p.aim) * 14;
      G.camLock = camAt;
    }
  }
  let fullIds = new Set();
  function onFull(a) {
    const f = G.floor;
    if (!f) return;
    if (!syncing) N.stats.resync++;
    if (a[0] === 1 && Array.isArray(a[1])) {
      if (a[2]) fullIds = new Set();
      for (const q of a[1]) {
        if (!Array.isArray(q) || !own(G.objTypes, q[1])) continue;
        const [id, type, x, y, s, r] = q;
        fullIds.add(id);
        const o = G.obj(id);
        if (o) {
          G.rpc.obj(id, { ...s, x, y });
        } else {
          G.rpc['obj+'](id, type, x, y, s || {}, f.rooms[r] ? r : -1);
        }
      }
      return;
    }
    const d = a[1];
    if (!isO(d)) return;
    if (a[0] === 3) {
      if (!syncing) return; // only for newcomers
      if (Array.isArray(d.st)) {
        for (const q of d.st) {
          if (Array.isArray(q) && HOSTV.strike(q) && !G.strikes.some(s => s.sid === q[0].sid)) {
            const s = q[0];
            G.recv('strike', [s]);
            s.t = n0(q[1]);
            s.fired = s.t >= s.delay;
          }
        }
      }
      if (Array.isArray(d.mn)) {
        for (const q of d.mn) {
          if (Array.isArray(q) && okMin(q)) {
            G.recv('min+', q.slice(0, 7));
            const m = G.minions[G.minions.length - 1];
            if (m && m.id === q[0]) m.t = n0(q[7]);
          }
        }
      }
      if (Array.isArray(d.pl)) {
        for (const q of d.pl) {
          const p = Array.isArray(q) && G.player(q[0]);
          if (p) {
            p.downed = !!q[1];
            p.kills = n0(q[2]);
            p.perfects = n0(q[3]);
            p.grazes = n0(q[4]);
            p.hp = n0(q[5]);
          }
        }
      }
      if (d.sn && G.revealTile) {
        const u = unrle(d.sn, f.w * f.h);
        if (u) {
          for (let i = 0; i < u.length; i++) {
            if (u[i]) G.revealTile(i % f.w, (i / f.w) | 0);
          }
        }
      }
      return;
    }
    if (a[0] !== 2) return;
    G.objs = G.objs.filter(o => fullIds.has(o.id));
    if (d.w !== f.w || d.h !== f.h) return G.err('net', Error('floor layout differs from host'));
    const t = unrle(d.t, f.w * f.h);
    const m = d.m ? unrle(d.m, f.w * f.h) : null;
    if (t) {
      for (let i = 0; i < t.length; i++) {
        if (t[i] !== f.tiles[i] || (m && m[i] !== f.meta[i])) {
          G.rpc.tile(i % f.w, (i / f.w) | 0, t[i], m ? m[i] : null);
        }
      }
    }
    if (Array.isArray(d.g)) {
      for (const q of d.g) {
        const p = Array.isArray(q) && G.player(q[0]);
        if (p) p.gold = n0(q[1]);
      }
    }
    G.run.keys = d.k;
    G.run.kills = d.u;
    if (Array.isArray(d.rs)) {
      d.rs.forEach((s, i) => {
        if (f.rooms[i] && str(s)) f.rooms[i].state = s;
      });
    }
    if (Array.isArray(d.rf)) {
      d.rf.forEach((b, i) => {
        const q = f.rooms[i];
        if (!q || !int(b)) return;
        if (b & 1) G.revealRoom(q);
        if (b & 2) q.visited = true;
        if (b & 4) q.entered = true;
      });
    }
    if (Array.isArray(d.rl)) {
      for (const q of d.rl) {
        if (isO(q[2])) {
          for (const k in q[2]) G.rpc.infuse(q[0], k, q[2][k], 1);
        }
      }
    }
    if (syncing && Array.isArray(d.rl)) {
      for (const [id, L] of d.rl) {
        const p = G.player(id);
        if (p && Array.isArray(L)) {
          p.relics = L.filter(q => own(G.relics, q));
          G.recalc(p);
        }
      }
    } // same order as on the host: it matters for the sums
    if (Array.isArray(d.rl)) {
      for (const [id, L] of d.rl) {
        const p = G.player(id);
        if (p && Array.isArray(L)) {
          for (const r of new Set(L)) {
            for (let n = L.filter(q => q === r).length - p.relics.filter(q => q === r).length; n > 0; n--) {
              if (own(G.relics, r)) G.rpc.relic(id, r);
            }
          }
        }
      }
    }
    needResync = 0;
  }
  // ================= rpc validation =================
  const lim = (a, i, lo, hi) => {
    a[i] = num(a[i]) ? G.clamp(a[i], lo, hi) : 0;
    return true;
  };
  const okShot = b =>
    isO(b) &&
    own(G.bulletKinds, b.k) &&
    num(b.x) &&
    num(b.y) &&
    num(b.a) &&
    num(b.s) &&
    (b.sine == null || Array.isArray(b.sine)) &&
    (b.end == null || /^[a-z]{0,8}\d{0,2}$/i.test(b.end)) &&
    ((b.life = G.clamp(b.life || 6, 0, 30)), (b.s = G.clamp(b.s, -2000, 2000)), true);
  const okStrike = s =>
    isO(s) &&
    (str(s.sid) || num(s.sid)) &&
    ['circle', 'ring', 'line', 'cone', 'rect'].includes(s.shape) &&
    num(s.x) &&
    num(s.y) &&
    (s.buff == null || (Array.isArray(s.buff) && own(G.buffs, s.buff[0]))) &&
    ((s.active = Math.min(s.active || 0.12, 60)), true);
  const okFx = a =>
    str(a[0]) &&
    num(a[1]) &&
    num(a[2]) &&
    (a[3] == null || isO(a[3])) &&
    own(G.fxTypes, a[0]) &&
    (a[3] == null && a.length > 3 ? ((a.length = 3), true) : true);
  const okTile = a =>
    int(a[0]) &&
    int(a[1]) &&
    int(a[2]) &&
    G.floor &&
    a[0] >= 0 &&
    a[1] >= 0 &&
    a[0] < G.floor.w &&
    a[1] < G.floor.h &&
    a[2] >= 0 &&
    a[2] < 16;
  const okMin = a =>
    str(a[0]) &&
    own(G.minionTypes, a[1]) &&
    !!G.player(a[2]) &&
    num(a[3]) &&
    num(a[4]) &&
    num(a[5]) &&
    (isO(a[6]) || ((a[6] = {}), true)) &&
    G.minions.length < 120 &&
    !G.minions.some(m => m.id === a[0]);
  const okPat = a =>
    str(a[0]) &&
    okShot(a[1]) &&
    (a[1].n == null || num(a[1].n)) &&
    ((a[1].n = Math.min(a[1].n == null ? 8 : a[1].n, 220)),
    (a[1].arms = Math.min(a[1].arms || 1, 24)),
    a[1].gap == null || Array.isArray(a[1].gap)) &&
    (a[1].gapI == null || Array.isArray(a[1].gapI));
  const okSpot = a =>
    !!G.player(a[0]) &&
    num(a[1]) &&
    num(a[2]) &&
    a[1] >= 0 &&
    a[2] >= 0 &&
    a[1] <= G.floor.w * 16 &&
    a[2] <= G.floor.h * 16;
  const HOSTV = {
    shot: a => (a[0] === 'e' || a[0] === 'p') && okShot(a[1]),
    pat: okPat,
    strike: a => okStrike(a[0]),
    fx: okFx,
    sfx: a => str(a[0]),
    tile: okTile,
    'obj+': a =>
      int(a[0]) &&
      own(G.objTypes, a[1]) &&
      num(a[2]) &&
      num(a[3]) &&
      isO(a[4]) &&
      G.objs.length < 3000 &&
      (G.floor.rooms[a[5]] || (a[5] = -1)),
    obj: a => int(a[0]) && isO(a[1]),
    edie: a => int(a[0]) && own(G.enemies, a[1]) && num(a[2]) && num(a[3]),
    relic: a => !!G.player(a[0]) && own(G.relics, a[1]),
    gold: a => num(a[0]) && !!G.player(a[1]),
    keys: a => num(a[0]),
    'min+': okMin,
    stagger: a => str(a[0]) && own(G.enemies, a[0]),
    d_slide: a => okSpot(a),
    d_tp: a => okSpot(a),
  };
  /** what a guest may originate. pid = the sender's own player id */
  const GUESTV = {
    shot: (a, pid) => a[0] === 'p' && okShot(a[1]) && a[1].pid === pid,
    strike: (a, pid) => okStrike(a[0]) && (a[0].team === 'p' || a[0].team === 'a') && a[0].pid === pid,
    unstrike: (a, pid, peer) => str(a[0]) && a[0].endsWith('-' + peer),
    clr: a => num(a[0]) && num(a[1]) && lim(a, 2, 0, 600),
    clrc: a => num(a[0]) && num(a[1]) && lim(a, 2, 0, 400) && num(a[3]) && num(a[4]),
    fx: okFx,
    sfx: a => str(a[0]),
    down: (a, pid) => a[0] === pid && ((a[1] = text(a[1], 60)), true),
    revive: a => !!G.player(a[0]),
    relic: (a, pid) => a[0] === pid && own(G.relics, a[1]) && G.player(pid).relics.length < 80,
    'min+': (a, pid) => okMin(a) && a[2] === pid && a[0].endsWith('.' + pid),
    'min-': (a, pid) => str(a[0]) && a[0].endsWith('.' + pid),
    use: (a, pid) => int(a[0]) && a[1] === pid,
    crack: a => int(a[0]) && int(a[1]) && lim(a, 2, 0, 1e4),
    objshot: (a, pid) => int(a[0]) && lim(a, 1, 0, 1e5) && lim(a, 2, -100, 100) && (a[3] === pid || !a[3]),
    r_status: a =>
      int(a[0]) &&
      isO(a[1]) &&
      Object.keys(a[1]).every(k => ['burn', 'poison', 'slow', 'stun', 'mark'].includes(k) && num(a[1][k])) &&
      (Object.keys(a[1]).forEach(k => {
        a[1][k] = G.clamp(a[1][k], 0, 60);
      }),
      true),
    r_gold: (a, pid) => a[1] === pid && lim(a, 0, -1e5, 100),
    warp: (a, pid) => a.length === 2 && a[0] === pid && int(a[1]) && !!G.floor.rooms[a[1]], // js/rooms decides on the host whether the trip is allowed
    dmg: (a, pid) => {
      if (!int(a[0]) || !(a[5] === pid || !a[5])) return false;
      lim(a, 1, 0, 1e5);
      lim(a, 2, -2000, 2000);
      lim(a, 3, -100, 100);
      if (a[4] && !isO(a[4])) a[4] = 0;
      if (a[4]) {
        for (const k in a[4]) a[4][k] = num(a[4][k]) ? G.clamp(a[4][k], 0, 60) : 0;
      }
      return true;
    },
    heal: a => !!G.player(a[0]) && lim(a, 1, 0, 20),
    shield: a => !!G.player(a[0]) && lim(a, 1, 0, 20) && lim(a, 2, 0, 20),
    buff: a => !!G.player(a[0]) && own(G.buffs, a[1]) && lim(a, 2, 0, 120),
  };
  function guestMay(t, a, pid, peer) {
    if (own(GUESTV, t)) return !!GUESTV[t](a, pid, peer);
    const g = G.rpc[t].guest;
    return g === true || (typeof g === 'function' && !!g(a, pid, peer));
  }
  /** checks and normalises a run's roster in place */
  function okCfg(cfg) {
    if (!isO(cfg) || !Array.isArray(cfg.players)) return false;
    cfg.players = cfg.players.filter(p => isO(p) && int(p.id) && str(p.peer) && int(p.slot)).slice(0, MAXP);
    for (const p of cfg.players) {
      p.name = text(p.name, 16);
      if (!own(G.classes, p.cls)) p.cls = Object.keys(G.classes)[0];
      p.meta = okMeta(p.meta);
    }
    return cfg.players.length > 0;
  }
  function runRpc(P, tid, args) {
    const t = str(tid) ? tid : rpcNames[tid - BASE_T];
    if (!t || !own(G.rpc, t) || !Array.isArray(args)) return bad('type ' + tid);
    const a = clean(args);
    const fromHost = P.peer === hostPeer;
    if (HOSTRUN.has(t) && N.role !== 'host') return bad(t);
    if (t === 'run') {
      const cfg = a[0];
      if (!fromHost || !okCfg(cfg)) return bad(t);
      epoch = a[1] | 0;
      playing = participant = true;
      spec = syncing = false;
      if (cfg.players.some(p => p.peer === me)) {
        G.recv('run', [cfg]);
      } else {
        asWatcher(cfg);
      }
      // on the bench: watch from the start
      roster = G.players;
      return tellEp();
    }
    if (!participant || !G.run) return;
    if (t === 'floor') {
      if (!fromHost || !int(a[0])) return bad(t);
      epoch = a[1] | 0;
      G.run.forceTheme = own(G.themes, a[2]) ? a[2] : null;
      G.run.loop = a[3] | 0;
      G.run.over = G.run.win = false;
      if (!G.players.length) G.players = roster;
      // was back in the lobby when the host went deeper
      if (G.state !== 'play' && G.ui && G.ui.hideAll) G.ui.hideAll();
      G.recv('floor', [a[0]]);
      G.run.forceTheme = null;
      return tellEp();
    }
    if (!G.floor) return;
    if (fromHost) {
      if (own(HOSTV, t) && !HOSTV[t](a)) return bad(t);
    } else {
      const pl = G.players.find(p => p.peer === P.peer);
      if (!pl || !guestMay(t, a, pl.id, P.peer)) return bad(t + ' from guest');
    }
    if (t === 'strike' && killedSid.has(a[0].sid)) return;
    if (t === 'unstrike') {
      killedSid.add(a[0]);
      if (killedSid.size > 400) killedSid = new Set([...killedSid].slice(-200));
    }
    if (t === 'edie') deadIds.add(a[0]);
    N.stats.rpc[t] = (N.stats.rpc[t] || 0) + 1;
    if (spec && t === 'end') {
      unpaid(() => G.recv(t, a));
    } else {
      G.recv(t, a);
    }
  }
  const bad = w => {
    N.stats.rejected++;
    if (!warned.has(w)) {
      warned.add(w);
      console.warn('[net] rejected', w);
    }
  };
  const tellEp = () => {
    if (!spec) rel(C.EP, [epoch]);
  };
  // ================= receiving =================
  function process(P, m, direct) {
    // m: [tid, args, to]
    const x = P.rx;
    const t = m[0];
    const a = m[1];
    if (t === C.NOOP) return true;
    if (t === C.EP) {
      x.ep = a && int(a[0]) ? a[0] : 0;
      return true;
    }
    if (t === C.FRAG) {
      if (Array.isArray(a) && str(a[1])) {
        x.frag += a[1];
        if (x.frag.length > 400000) x.frag = '';
        if (!a[0]) {
          let q = null;
          try {
            q = JSON.parse(x.frag);
          } catch (e) {}
          x.frag = '';
          if (Array.isArray(q) && q[0] !== C.FRAG) return process(P, q, true);
        }
      }
      return true;
    }
    if (m[2] && m[2] !== me) return true;
    const fromHost = P.peer === hostPeer;
    if (typeof t === 'number' && t < BASE_T) {
      const c = clean(a, 60000);
      if (!Array.isArray(c)) return true;
      if (t === C.RSQ) {
        if (N.role === 'host' && c[0] === epoch && now() - (P.fullAt || -1e9) > 3000) {
          P.fullAt = now();
          sendFull(P);
        }
        return true;
      }
      if (t === C.JOIN) {
        if (fromHost && N.role === 'guest' && (!participant || spec)) onJoin(c);
        return true;
      }
      if (!fromHost || !participant || (!G.floor && t !== C.LEFT)) return true;
      if (t === C.SPAWN) {
        const [id, ti, X, Y, hp, mh, fl, r, el, sp, an] = c;
        const type = eKeys[ti];
        if (!type || deadIds.has(id) || !num(X) || !num(Y)) return true;
        const e = G.enemy(id) || mkEnemy(id, type, X, Y);
        if (!e._s.length) {
          e.hp = n0(hp);
          e.maxHp = n0(mh) || 1;
          e.flags = fl | 0;
          e.r = n0(r) || e.r;
          e.spawnT = n0(sp);
          e.anim = an | 0;
        }
        e._seen = now();
        if (Array.isArray(el)) {
          const A = el.filter(k => own(G.affixes, k));
          if (A.length) e.elite = A;
        }
      } else if (t === C.AUDIT) {
        onAudit(c);
      } else if (t === C.FULL) {
        onFull(c);
      } else if (t === C.BACK) {
        onBack(c);
      } else if (t === C.LEFT) removePlayer(c[0]);
      return true;
    }
    runRpc(P, t, a);
    return true;
  }
  const held = P => P.peer !== hostPeer && ((N.role === 'guest' && (!participant || syncing)) || P.rx.ep > epoch);
  const stale = P => P.peer !== hostPeer && P.rx.ep < epoch;
  function drain(P, upto = 0) {
    const x = P.rx;
    while (true) {
      const q = x.pos + 1;
      const m = x.buf.get(q);
      if (!m) {
        if (q <= upto) {
          x.pos = q;
          continue;
        }
        break;
      }
      const ctlm = typeof m[0] === 'number' && m[0] < BASE_T;
      if (!ctlm && !upto && held(P)) break;
      x.buf.delete(q);
      x.pos = q;
      if (q <= x.skip) {
        if (m[0] === C.FRAG && Array.isArray(m[1])) x.frag = m[1][0] ? x.frag + m[1][1] : '';
        continue;
      }
      if (ctlm || !stale(P) || rpcNames[m[0] - BASE_T] === 'relic') process(P, m);
      if (!tp) return;
    }
    if (x.cum < x.pos) x.cum = x.pos;
    while (x.buf.has(x.cum + 1)) x.cum++;
  }
  function onGame(P, k) {
    const x = P.rx;
    const t = now();
    if (!int(k.n) || !num(k.t) || !int(k.e) || !int(k.b)) return bad('packet');
    if (x.seen.has(k.n) || k.n < x.n - 200) return;
    x.seen.add(k.n);
    if (x.seen.size > 400) x.seen = new Set([...x.seen].filter(n => n > x.n - 200));
    const fresh = k.n > x.n;
    if (fresh) x.n = k.n;
    N.stats.rx++;
    const est = t - k.t;
    if (x.off == null || Math.abs(est - x.off) > 4000) {
      x.off = est;
    } else if (est < x.off) {
      x.off += (est - x.off) * 0.4;
    } else {
      x.off += (est - x.off) * 0.004;
      x.jit += (Math.min(200, est - x.off) - x.jit) * 0.05;
    }
    // acks for my stream
    const A = isO(k.a) && own(k.a, me) ? k.a[me] : null;
    if (Array.isArray(A) && int(A[0]) && A[0] < nextSeq) {
      const was = P.ack;
      if (A[0] > P.ack) P.ack = A[0];
      const ackd = new Set();
      for (let w = 1; w < A.length && w < 9; w++) {
        for (let i = 0; i < 30; i++) {
          if ((A[w] >> i) & 1) ackd.add(A[0] + 1 + (w - 1) * 30 + i);
        }
      }
      for (const q of P.acks) {
        if (q <= P.ack) P.acks.delete(q);
      }
      for (const m of Q) {
        if (m.q <= was) continue;
        const hit = m.q <= P.ack || ackd.has(m.q);
        if (hit) {
          if (m.q > P.ack && !P.acks.has(m.q)) P.acks.add(m.q);
          if (m.at && m.at > P.newest) P.newest = m.at;
          if (m.sent === 1 && !m.rtt) {
            m.rtt = 1;
            P.rtt = P.rtt * 0.85 + G.clamp(t - m.at, 5, 1500) * 0.15;
          }
        } else if (m.sent && m.at + 35 < P.newest && !P.acks.has(m.q)) m.fast = true;
      }
    }
    if (k.b - 1 > x.cum) {
      drain(P, k.b - 1);
      if (!tp) return;
    }
    const same = k.e === epoch && participant && G.run && G.floor;
    if (Array.isArray(k.m)) {
      for (const m of k.m) {
        if (!Array.isArray(m) || !int(m[0]) || m[0] <= x.pos || m[0] > x.cum + 6000 || x.buf.has(m[0])) {
          continue;
        }
        const nm = typeof m[1] === 'number' ? rpcNames[m[1] - BASE_T] : m[1];
        if (same && UNORD.has(nm)) {
          x.buf.set(m[0], [C.NOOP]);
          if (m[0] > x.skip && (!m[3] || m[3] === me)) runRpc(P, m[1], m[2]);
          if (!tp) return;
        } else {
          x.buf.set(m[0], [m[1], m[2], m[3]]);
        }
      }
    }
    drain(P);
    if (!tp) return;
    if (k.e !== epoch || !participant || !G.floor || !G.run) return;
    if (Array.isArray(k.u) && k.n > x.n - 12) {
      for (const u of k.u.slice(0, 100)) {
        if (Array.isArray(u) && UNREL.has(rpcNames[u[0] - BASE_T])) runRpc(P, u[0], u[1]);
      }
    }
    if (fresh) {
      if (Array.isArray(k.p)) {
        for (const a of k.p.slice(0, 4)) readPlayer(P, k.t, a);
      }
      if (str(k.w) && P.peer === hostPeer && N.role === 'guest' && k.w.length < 6000) readEnemies(P, k);
    }
  }
  function onMsg(o) {
    if (!tp || !isO(o) || !str(o.f) || o.f === me || o.f.length > 12) return;
    const f = o.f;
    const P = peers.get(f);
    const t = now();
    if (P) {
      P.heard = t;
      if (P.warn) {
        P.warn = false;
        status(nameOf(f) + ' is back');
      }
    }
    if (o.k === 'g') {
      if (P && N.role) onGame(P, o);
      pump();
    } else if (o.k === 'j') {
      if (N.role === 'host') onHello(o);
    } else if (o.k === 'l') {
      onLobby(o);
    } else if (o.k === 't') {
      if (P && Array.isArray(o.d) && o.d.length <= 8 && o.d.every(num)) emit('here', f, o.d);
    } else if (o.k === 'x') {
      if (o.to === me && N.role !== 'host') {
        const why = text(o.y, 120) || 'The host refused.';
        if (joinWait) {
          joinWait.no(Error(why));
        } else if (P && f === hostPeer) closed(why);
      }
    } else if (o.k === 'b' && P) {
      if (N.role === 'host') {
        dropPeer(f, 'left');
      } else if (f === hostPeer) closed('The host left the game.');
    }
  }
  function watch(t) {
    for (const P of [...peers.values()]) {
      const s = t - P.heard;
      const isH = P.peer === hostPeer;
      if (N.role === 'guest' && !isH) continue;
      if (s > 3500 && !P.warn && (participant || isH)) {
        P.warn = true;
        status(isH ? 'Waiting for the host…' : nameOf(P.peer) + ' is having connection trouble');
      }
      if (s > 20000) {
        if (N.role === 'host') {
          dropPeer(P.peer, 'lost connection');
        } else {
          return closed('Lost the connection to the host.', true);
        }
      }
    }
  }
  // ================= lobby =================
  const nameOf = f => {
    const r = N.lobby && N.lobby.players.find(p => p.peer === f);
    return r ? r.name : 'A player';
  };
  const SLOT_OF = L => {
    for (let i = 0; i < SEATS; i++) {
      if (!L.some(r => r.slot === i)) return i;
    }
    return -1;
  };
  const publicLobby = rows => {
    rows = rows.slice().sort((a, b) => a.slot - b.slot);
    N.lobby = {
      code: N.code,
      playing: N.role === 'host' ? !!inProgress() : hostBusy,
      players: rows.map(r => ({
        peer: r.peer,
        id: r.slot + 1,
        slot: r.slot,
        name: r.name,
        cls: r.cls,
        ready: !!r.ready,
        isMe: r.peer === me,
        isHost: r.peer === hostPeer,
        spectating: N.role === 'host' ? rowSpec(r) : !!r.spectating,
      })),
    };
    emit('lobby', N.lobby);
  };
  /** between runs the bench moves up into free seats */
  function promote() {
    if (inProgress()) return;
    for (const r of lob.slice().sort((a, b) => a.slot - b.slot)) {
      const s = SLOT_OF(lob);
      if (r.slot >= MAXP && s >= 0 && s < MAXP) {
        r.slot = s;
        const P = peers.get(r.peer);
        if (P) P.slot = s;
      }
    }
  }
  /** no two players hold the same hero. Whoever has one keeps it; r.want is what they asked for, r.cls what they got. The bench holds nobody until it moves up */
  function settleHeroes() {
    const L = lob.filter(r => r.slot < MAXP).sort((a, b) => a.slot - b.slot);
    const used = new Set();
    for (const r of lob) {
      if (r.slot >= MAXP) r.cls = null;
    }
    for (const r of L) {
      if (r.cls && used.has(r.cls)) {
        r.cls = null;
      } else if (r.cls) used.add(r.cls);
    }
    for (const r of L) {
      if (r.want && r.want !== r.cls && !used.has(r.want)) {
        used.delete(r.cls);
        r.cls = r.want;
        used.add(r.cls);
      } else if (!r.cls) {
        r.cls = Object.keys(G.classes).find(c => !used.has(c)) || null;
        used.add(r.cls);
      }
      r.want = r.cls;
    }
  }
  function sendLobby() {
    lastLob = now();
    promote();
    settleHeroes();
    for (const r of lob) {
      const P = peers.get(r.peer);
      if (P) P.spec = rowSpec(r);
    }
    ctl({
      k: 'l',
      v: ver,
      q: ++lobQ,
      g: inProgress() ? 1 : 0,
      p: lob.map(r => [r.peer, r.slot, r.name, r.cls, r.ready ? 1 : 0, r.rev, rowSpec(r) ? 1 : 0]),
    });
  }
  function lobbyChanged() {
    promote();
    settleHeroes();
    publicLobby(lob);
    sendLobby();
  }
  let ackRev = 0; // newest of my changes the host has: the bulky meta is only sent with news
  function sendHello() {
    lastLob = now();
    ctl({
      k: 'j',
      v: ver,
      n: mine.name,
      c: mine.cls,
      r: mine.ready ? 1 : 0,
      w: token().slice(16), // the host knows me by this if I drop out and come back
      m: ackRev < myRev ? mine.meta : undefined,
      q: myRev,
    });
  }
  const okCls = c => (str(c) && own(G.classes, c) ? c : null);
  function onHello(o) {
    let r = lob.find(q => q.peer === o.f);
    const no = y => ctl({ k: 'x', to: o.f, y });
    if (kicked.has(o.f)) return ctl({ k: 'k', to: o.f }); // an old hello was still on its way
    if (o.v !== ver) {
      return no('Different game version. Everyone should restart node server.cjs to update.');
    }
    if (!r) {
      if (inProgress() ? lob.filter(rowSpec).length >= MAXW || lob.length >= SEATS : lob.length >= SEATS) {
        return no('That game is full (4 players and 4 spectators).');
      }
      r = { peer: o.f, slot: SLOT_OF(lob), rev: -1 };
      const P = newPeer(o.f, r.slot);
      P.key = str(o.w) && /^[a-f0-9]{16}$/.test(o.w) ? o.w : '';
      peers.set(o.f, P);
      lob.push(r);
    }
    if (num(o.q) && o.q > r.rev) {
      const fresh = r.rev < 0;
      r.rev = o.q;
      let nm = text(o.n, 16) || 'Player ' + (r.slot + 1);
      r.name = nm;
      r.want = okCls(o.c);
      r.ready = !!o.r;
      r.meta = okMeta(isO(o.m) ? clean(o.m, 60) : {});
      lobbyChanged();
      if (fresh) status(r.name + (rowSpec(r) ? ' is watching' : ' joined'));
    } else if (!playing) sendLobby();
  }
  function onLobby(o) {
    if (N.role !== 'guest' || !num(o.q) || !Array.isArray(o.p)) return;
    if (hostPeer && o.f !== hostPeer) return;
    if (o.v !== ver) {
      if (joinWait) {
        joinWait.no(Error('Different game version. Everyone should restart node server.cjs to update.'));
      }
      return;
    }
    if (o.q <= lobSeen) return;
    const rows = o.p
      .filter(r => Array.isArray(r) && str(r[0]) && r[0].length <= 12 && int(r[1]) && r[1] >= 0 && r[1] < SEATS)
      .slice(0, SEATS)
      .map(r => ({
        peer: r[0],
        slot: r[1],
        name: text(r[2], 16) || 'Player',
        cls: okCls(r[3]),
        ready: !!r[4],
        rev: r[5],
        spectating: !!r[6],
      }));
    const inIt = rows.find(r => r.peer === me);
    if (!hostPeer) {
      if (!inIt) {
        if (now() - lastLob > 300) sendHello();
        return;
      }
      if (!rows.some(r => r.peer === o.f)) return;
      hostPeer = o.f;
    }
    lobSeen = o.q;
    if (!inIt) return closed('You were disconnected from the game.', true);
    hostBusy = !!o.g;
    ackRev = num(inIt.rev) ? inIt.rev : 0;
    N.slot = inIt.slot;
    for (const r of rows) {
      if (r.peer !== me && !peers.has(r.peer)) {
        const P = newPeer(r.peer, r.slot);
        peers.set(r.peer, P);
      }
    }
    for (const f of [...peers.keys()]) {
      const r = rows.find(r => r.peer === f);
      if (r) {
        peers.get(f).spec = r.spectating;
      } else {
        peers.delete(f);
      }
    }
    if (inIt.rev < myRev && now() - lastLob > 250) sendHello(); // host missed my last change; keep showing my own choice meanwhile
    if (inIt.rev < myRev) {
      inIt.name = mine.name;
      inIt.cls = mine.cls;
      inIt.ready = mine.ready;
    }
    const sig = JSON.stringify([rows, o.g]);
    if (sig !== N._sig) {
      N._sig = sig;
      publicLobby(rows);
    }
    if (joinWait) joinWait.ok();
  }
  function dropPeer(f, why) {
    const r = lob.find(q => q.peer === f);
    if (!r) return;
    const nm = r.name;
    const P = peers.get(f);
    lob = lob.filter(q => q !== r);
    peers.delete(f);
    if (playing && G.run) {
      const p = G.players.find(q => q.peer === f);
      if (p) {
        if (!kicked.has(f)) keepHero(p, P);
        rel(C.LEFT, [p.id]);
        removePlayer(p.id);
      }
    }
    lobbyChanged();
    status(nm + ' ' + why);
  }
  function removePlayer(id) {
    roster = roster.filter(p => p.id !== id);
    const p = G.player(id);
    if (!p || p.local) return;
    p.dead = true;
    p.downed = false;
    p.hp = 0;
    G.fx('ghost', p.x, p.y, { p });
    G.players = G.players.filter(q => q !== p);
    G.minions = G.minions.filter(m => m.pid !== id);
    G.emit('playerLeft', p);
    if (N.role === 'host' && G.run && !G.run.over && G.players.length && !G.alive().length) {
      setTimeout(() => {
        if (G.run && !G.run.over && !G.alive().length) G.endRun(false);
      }, 1600);
    }
  }
  function shut() {
    ackRev = 0;
    if (tp) tp.close();
    tp = null;
    stopTimer();
    joinWait = null;
    const was = N.role;
    N.role = null;
    N.myPeer = me = 'local';
    N.lobby = null;
    N.code = null;
    N._sig = null;
    N.slot = 0;
    reset();
    return was;
  }
  /** lost: the connection broke, nobody ended anything, so trying again makes sense */
  function closed(why, lost = false) {
    if (joinWait) return joinWait.no(Error(why));
    const run = participant && G.run;
    const wasSpec = spec;
    shut();
    if (run) {
      G.state = 'menu';
      if (G.run) G.run.over = true;
    }
    status(why);
    if (wasSpec) {
      unpaid(() => emit('closed', why, lost));
    } else {
      emit('closed', why, lost);
    }
  }
  // ================= public object =================
  const N = (G.net = {
    role: null,
    myPeer: 'local',
    lobby: null,
    code: null,
    slot: 0,
    status: '',
    stats: { tx: 0, rx: 0, bytes: 0, maxPacket: 0, resent: 0, resync: 0, mismatch: 0, rejected: 0, rpc: {} },
    // --- core routing ---
    /** true while the run on this screen is one I only watch */
    get spectating() {
      return spec && participant && !syncing && !!G.run && !!G.floor;
    },
    spectate: {
      get target() {
        return N.spectating ? watchId : 0;
      },
      next: () => hop(1),
      prev: () => hop(-1),
    },
    broadcast(t, a) {
      if (!tp || !N.role || spec) return; // spectators never touch the game (every machine would refuse it anyway: they have no player)
      if (N.role === 'host' && t === 'floor') {
        floorPre = {
          up: (G.run.usedPuzzles || []).slice(),
          themes: (G.run.themes || []).slice(),
          th: G.run.forceTheme || null,
        };
      } // what generateFloor is about to read
      if (N.role === 'host' && t === 'run') {
        seats = new Set(a[0].players.map(p => p.peer));
        away = [];
        for (const P of peers.values()) {
          P.joined = true;
          P.lost = false;
        }
      }
      if (N.role === 'host' && (t === 'run' || t === 'floor')) {
        flushOld();
        epoch++;
        killedSid.clear();
        if (t === 'run') {
          playing = participant = true;
          return rel(rpcIdx.get('run'), [a[0], epoch]);
        }
        return rel(rpcIdx.get('floor'), [a[0], epoch, G.run.forceTheme || null, G.run.loop]);
      }
      if (N.role === 'guest' && !own(GUESTV, t) && !(G.rpc[t] && G.rpc[t].guest)) {
        return G.err('net', Error('guest cast host-only rpc "' + t + '" (set G.rpc[...].guest to allow)'));
      }
      game(t, a, 0);
    },
    sendHost(t, a) {
      if (!spec && N.role === 'guest' && hostPeer) game(t, a, hostPeer);
    },
    sendPeer(peer, t, a) {
      if (peer === me) return G.recv(t, a);
      if (!spec && peers.has(peer)) game(t, a, peer);
    },
    tick(el) {
      lastTick = lastSim = now();
      if (!N.role) return;
      interpolate(el);
      pumpNet();
      stepWatch();
    },
    // --- UI ---
    setPublicIP(ip) {
      if (N.role !== 'host' || !JoinCode.isPublic(ip)) return false;
      N.code = JoinCode.encode(ip);
      publicLobby(lob);
      return true;
    },
    host(options) {
      return connect('host', options);
    },
    async join(options) {
      const lobby = await connect('guest', options);
      status('Joined the game');
      return lobby;
    },
    setMe(o = {}) {
      if (o.name != null) mine.name = text(o.name, 16) || 'Player';
      if (o.cls !== undefined) mine.cls = okCls(o.cls);
      if (o.ready != null) mine.ready = !!o.ready;
      if (isO(o.meta)) {
        try {
          mine.meta = okMeta(JSON.parse(JSON.stringify(o.meta)));
        } catch (e) {
          G.err('net', e);
        }
      }
      myRev++;
      if (N.role === 'host' && lob.length) {
        Object.assign(lob[0], { name: mine.name, want: mine.cls, ready: mine.ready, meta: mine.meta });
        lobbyChanged();
      } else if (N.role === 'guest' && tp && N.lobby) {
        const r = N.lobby.players.find(p => p.isMe);
        if (r) {
          r.name = mine.name;
          r.cls = mine.cls;
          r.ready = mine.ready;
          N._sig = null;
          emit('lobby', N.lobby);
        }
        if (tokens > 4) sendHello();
      }
    },
    /** where I stand in the tavern, to everybody: [x, y, face, moving, dashing, busy] */
    here(d) {
      if (tp && N.role && tokens > 8) ctl({ k: 't', d });
    },
    start({ seed, diff = 1, ...more } = {}) {
      if (N.role !== 'host') return false;
      if (G.run) G.run.over = true;
      promote();
      settleHeroes();
      const ids = Object.keys(G.classes);
      if (seed == null) seed = (Math.random() * 4294967296) >>> 0;
      const players = lob
        .filter(r => r.slot < MAXP)
        .sort((a, b) => a.slot - b.slot)
        .map(r => ({
          id: r.slot + 1,
          peer: r.peer,
          slot: r.slot,
          name: r.name,
          cls: r.cls || ids[r.slot % ids.length],
          meta: okMeta(r.meta),
        }));
      G.startRun({ ...more, seed, diff, players });
      lobbyChanged();
      return true;
    },
    /** host: send somebody home, in the lobby or mid-run. The server closes their connection and keeps them out until this party ends. */
    kick(peer) {
      if (N.role !== 'host' || peer === me || !lob.some(r => r.peer === peer)) return false;
      kicked.add(peer);
      ctl({ k: 'k', to: peer });
      dropPeer(peer, 'was sent home');
      return true;
    },
    leave() {
      if (joinWait) return joinWait.no(Error('Cancelled.'));
      if (!N.role) return;
      const g = N.role === 'guest' && participant && G.run;
      if (tp) {
        for (let i = 0; i < 2; i++) ctl({ k: 'b' });
      }
      if (N.role === 'host' && G.run) G.players = G.players.filter(p => p.local);
      shut();
      if (g) {
        G.state = 'menu';
        G.run.over = true;
      }
    },
    /** diagnostics */
    info() {
      return {
        role: N.role,
        epoch,
        queue: Q.length,
        peers: [...peers.values()].map(p => ({
          peer: p.peer,
          rtt: Math.round(p.rtt),
          jit: Math.round(p.rx.jit),
          silent: Math.round(now() - p.heard),
        })),
        ...N.stats,
      };
    },
  });
  // ids made on different machines never collide
  const newId = G.newId;
  G.newId = () => (N.role === 'guest' ? (N.slot + 1) * 1e9 + newId() : newId());
  const spawnMsg = e => [
    e.id,
    eIdx.get(e.type),
    r2(e.x),
    r2(e.y),
    e.hp,
    e.maxHp,
    e.flags,
    e.r,
    e.elite || 0,
    r2(e.spawnT),
    e.anim,
  ];
  G.on('spawn', e => {
    if (N.role === 'host' && playing) rel(C.SPAWN, spawnMsg(e));
  });
  G.on('runEnd', () => {
    if (N.role === 'host') lobbyChanged();
  });
  G.on('floor', () => {
    deadIds.clear();
    needResync = badResync = 0;
    for (const p of G.players) {
      p._s = null;
      p._dm = 0;
      p.net = p.net || {};
    }
    if (N.role === 'host') lobbyChanged();
  });
  G.on('runStart', () => {
    for (const p of G.players) p.net = p.net || {};
  });
  // ================= keep going when the tab is hidden (requestAnimationFrame stops) =================
  let worker = null;
  let iv = 0;
  let pumping = false;
  const still = p => {
    const I = p.input;
    I.mx = I.my = 0;
    I.fire = I.alt = I.a1 = I.a2 = I.ult = I.dash = I.use = false;
  };
  function pump() {
    // called by a worker timer, a plain interval and every incoming packet; does nothing while the normal loop is alive
    if (pumping || !N.role) return;
    const t = now();
    const idle = t - lastTick;
    if (idle < (document.hidden ? 60 : 300)) return;
    pumping = true;
    try {
      if (playing && !G.manual && G.run && G.floor) {
        let n = Math.min(90, Math.floor((t - lastSim) / 1000 / G.DT));
        if (n > 0) {
          lastSim = n === 90 ? t : lastSim + n * G.DT * 1000;
          const b = G.bot;
          if (!b) G.bot = still;
          try {
            while (n-- > 0) G.update(G.DT);
          } finally {
            G.bot = b;
          }
        }
      } else {
        lastSim = t;
      }
      interpolate(0.016);
      pumpNet();
    } catch (e) {
      G.err('net.pump', e);
    }
    pumping = false;
  }
  function startTimer() {
    stopTimer();
    lastTick = lastSim = now();
    iv = setInterval(pump, 100);
    try {
      const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),30)'], { type: 'text/javascript' }));
      worker = new Worker(u);
      worker.onmessage = pump;
      worker.onerror = e => {
        if (e.preventDefault) e.preventDefault();
        worker = null;
      };
      setTimeout(() => URL.revokeObjectURL(u), 3000);
    } catch (e) {
      worker = null;
    }
  }
  function stopTimer() {
    clearInterval(iv);
    if (worker) {
      worker.terminate();
      worker = null;
    }
  }
  addEventListener('pagehide', e => {
    if (N.role && !e.persisted) {
      try {
        ctl({ k: 'b' });
      } catch (x) {}
    }
  });
}
