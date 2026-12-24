// Interface — the online lobby, and the stairs: who is going, how hard.
'use strict';
{
  const shared = G.kits.ui;
  const {
    ui,
    inp,
    hero,
    col,
    spect,
    h,
    btn,
    portrait,
    T,
    screens,
    draw,
    scrap,
    matchesUi,
    frame,
    plainInput,
    setup,
    pickDefault,
    nick,
    newSeed,
    soloGo,
    couch,
    couchGo,
  } = shared;

  // ---------- online ----------
  const served = !!document.querySelector('meta[name="ember-server"]');
  const net = { busy: '', err: '', code: '', st: '', ready: false, attempt: 0 };
  const myName = () => (G.save.name || '').trim() || 'Wanderer';
  const pushMe = () => {
    if (G.net && G.net.setMe) {
      G.net.setMe({ name: myName(), cls: pickDefault(), ready: net.ready, meta: ui.meta() });
    }
  };
  /** the typed code, or the server this page came from */
  const joinCode = () => net.code.trim() || (served && JoinCode.encode(location.hostname));
  async function doNet(role) {
    if (net.busy) return;
    const attempt = ++net.attempt;
    net.busy = role;
    net.err = net.st = '';
    draw();
    try {
      await G.net[role]({ code: joinCode(), name: myName() });
      if (attempt !== net.attempt) return;
      net.busy = '';
      net.ready = false;
      net.publicIP = '';
      couch.on = false;
      pushMe();
      ui.show('home');
    } catch (e) {
      if (attempt !== net.attempt) return;
      net.busy = '';
      net.err = e.message || 'Could not connect. Check the join code.';
      G.sfx('deny');
      G.net.leave();
      draw();
    }
  }
  screens.online = {
    view() {
      const secure = location.protocol === 'https:';
      const input = plainInput(
        { ph: '7 characters', val: net.code, max: 32, caps: true, k: 'code', label: 'Join code', cls: 'joinCode' },
        v => {
          net.code = v;
        },
        () => doNet('join'),
      );
      input.disabled = !!net.busy;
      input.setAttribute('autocorrect', 'off');
      return frame('Direct connect', [
        h(
          'label.field',
          'Your name',
          plainInput({ ph: 'Wanderer', val: G.save.name, max: 12, k: 'name', label: 'Your name' }, v => {
            G.save.name = v;
            G.persist();
          }),
        ),
        h('label.server', h('span.chalk', 'Join code'), input),
        h(
          'div.connectButtons',
          btn('Host', () => doNet('host'), { cls: 'go', off: !!net.busy, k: 'host' }),
          btn('Join', () => doNet('join'), { cls: 'go', off: !!net.busy, k: 'join' }),
        ),
        net.err ? h('p.err', { role: 'alert' }, net.err) : net.busy ? h('p.dim', { role: 'status' }, net.st) : null,
        h(
          'p.chalk',
          'Choose Host to get a code for your public IP. Friends enter the code and choose Join. If the game is already running they watch, and join on the next run. Whoever drops out of a run gets their hero back by joining again.',
        ),
        served
          ? null
          : h(
              'p.chalk.dim',
              secure
                ? 'Codes use a secure server on port 5000. For LAN play, open the HTTP address printed by the game server.'
                : 'Hosting here? Run node server.cjs in the game folder and leave the code blank. The server uses port 5000.',
            ),
      ]);
    },
    back() {
      net.attempt++;
      net.err = net.busy = '';
      G.net.leave();
    },
  };
  function serverPlate(code) {
    if (code === null) return h('p.chalk.dim', { role: 'status' }, 'Finding the server’s public IP…');
    if (!code) {
      const apply = () => {
        if (!G.net.setPublicIP((net.publicIP || '').trim())) ui.say('Enter a public IPv4 address.');
      };
      const ip = plainInput(
        { ph: 'Public IPv4', val: net.publicIP || '', max: 32, k: 'publicIP', label: 'Public IPv4' },
        v => {
          net.publicIP = v;
        },
        apply,
      );
      return h(
        'div',
        h('p.chalk.dim', 'Enter the server’s public IPv4 to make a code.'),
        h('div.serverPlate', ip, btn('Create', apply, { cls: 'mini', k: 'makeCode' })),
      );
    }
    const value = h('input.joinCode', {
      readonly: true,
      value: code,
      'aria-label': 'Join code',
      onclick: e => e.target.select(),
    });
    return h(
      'div.serverPlate',
      value,
      btn(
        net.copied ? 'Copied' : 'Copy',
        async () => {
          try {
            if (navigator.clipboard) {
              await navigator.clipboard.writeText(code);
            } else {
              value.select();
              if (!document.execCommand('copy')) throw Error();
            }
            net.copied = true;
            if (shared.cur === 'door') draw();
            setTimeout(() => {
              net.copied = false;
              if (shared.cur === 'door') draw();
            }, 1600);
          } catch {
            value.select();
            ui.say('Copy the selected code to share it.');
          }
        },
        { cls: 'mini wide', k: 'copy' },
      ),
    );
  }
  // ---------- the stairs: who is going, and how hard it should be ----------
  screens.door = {
    view() {
      const L = G.online() && G.net.lobby;
      const ps = L
        ? L.players.slice().sort((a, b) => a.slot - b.slot)
        : couch.on
          ? couch.s.filter(Boolean).map((s, i) => ({ slot: i, name: 'P' + (i + 1), cls: s.cls, isMe: false }))
          : [{ slot: 0, name: nick(pickDefault()), cls: pickDefault(), isMe: true }];
      const me = ps.find(p => p.isMe) || {};
      const host = !L || me.isHost;
      const play = ps.filter(p => p.slot < 4);
      const waiting = L ? play.filter(p => !p.isHost && !p.ready).length : 0;
      const row = p =>
        h(
          'li' + (p.isMe ? '.me' : ''),
          { style: `--pc:${col(p.slot)}` },
          h('span.pf', p.cls && G.classes[p.cls] ? portrait(p.cls, 1) : h('span.nopic', '?')),
          h(
            'div',
            h('b', p.name || 'Wanderer'),
            h(
              'small',
              (p.slot > 3 ? 'On the bench' : (L || couch.on ? nick(p.cls) + ', ' : '') + (hero(p.cls).name || '')) +
                (p.isHost ? ' · Host' : p.spectating && p.slot < 4 ? ' · Watching' : '') +
                (L && p.isMe ? ' · You' : ''),
            ),
          ),
          L
            ? h(
                'span.st' + (p.ready || p.isHost ? '.ok' : ''),
                p.isHost ? 'Host' : p.slot > 3 ? 'Watches' : p.ready ? 'Ready' : 'Not yet',
              )
            : null,
          !L || p.isMe || p.isHost ? null : shared.kickBtn(p.peer, p.name || 'Wanderer'),
        );
      const go = () => {
        if (!L) return couch.on ? couchGo() : soloGo();
        inp.setMap({});
        G.net.start({ seed: setup.seed.trim().toUpperCase() || newSeed(), diff: setup.diff });
      };
      return frame(
        L ? 'The party' : 'The stairs',
        h(
          'div.lob',
          L
            ? [
                L.playing && !host
                  ? scrap('below', 'paper note', h('p', 'They are already on the way down. You join on the next run.'))
                  : me.slot > 3
                    ? h(
                        'p.chalk.warnt',
                        'Four are going already. You watch this one, and take the first seat that opens.',
                      )
                    : null,
                h('p.chalk', host ? 'Public join code' : 'Join code'),
                serverPlate(L.code),
              ]
            : null,
          h(
            'ul.plist',
            ps.map(row),
            L
              ? Array.from({ length: Math.max(0, 4 - play.length) }, () => h('li.free', h('span', 'Empty seat')))
              : null,
          ),
          L && net.st ? h('p.dim', net.st) : null,
          L || couch.on
            ? null
            : btn('Somebody else', () => ui.show('solo'), { k: 'who', cls: 'chalkb', label: 'Choose another hero' }),
        ),
        host
          ? [
              h(
                'div.opts',
                matchesUi(),
                plainInput({ ph: 'Seed', val: setup.seed, k: 'seed', label: 'Seed', caps: true, cls: 'seed' }, v => {
                  setup.seed = v;
                }),
              ),
              btn(waiting ? `Wait for ${waiting}` : 'Descend', go, { cls: 'go', off: waiting > 0, k: 'go' }),
            ]
          : me.slot > 3
            ? null
            : [
                btn(
                  net.ready ? 'Ready!' : 'Ready?',
                  () => {
                    net.ready = !net.ready;
                    pushMe();
                    draw();
                  },
                  { cls: 'go', on: net.ready, k: 'go' },
                ),
              ],
        { cls: 'stairs' },
      );
    },
  };
  /** the host has the last word on who is whom: if somebody was quicker, take the boots we were given */
  let netSig = '';
  G.on('net:lobby', L => {
    const me = L && L.players.find(p => p.isMe);
    if (shared.atHome && me && me.slot < 4 && me.cls && me.cls !== pickDefault()) {
      const w = setup.cls;
      setup.cls = me.cls;
      ui.say(nick(w) + ' is taken. You are ' + nick(me.cls) + '.');
      pushMe();
      return;
    }
    if (!shared.atHome || G.floor) return;
    const sig = JSON.stringify([L.code, L.playing, me && [me.slot, me.ready, me.cls]]);
    if (
      shared.cur === 'door' ||
      shared.cur === 'solo' ||
      shared.cur === 'hall' ||
      (sig !== netSig && shared.cur === 'home')
    ) {
      draw();
    } else {
      shared.crowd();
    }
    netSig = sig;
  });
  G.on('net:here', (peer, d) => T.recv(peer, d));
  G.on('net:status', t => {
    net.st = String(t || '');
    if (shared.cur === 'door' || shared.cur === 'online') {
      draw();
    } else if (shared.cur === 'home' && net.st) {
      ui.say(net.st);
    } else if (!shared.cur && net.st) ui.toast(net.st);
  });
  G.on('net:closed', (why, lost) => {
    net.busy = '';
    net.ready = false;
    if (shared.cur === 'online' || shared.cur === 'title') {
      if (why) net.err = String(why);
      draw();
      return;
    }
    if (G.floor || shared.atHome) {
      const inRun = !!(G.floor && G.run);
      if (inRun) shared.settle(false);
      shared.toMenu();
      rope.on = lost && inRun;
      if (rope.on) reconnect();
      ui.show('closed', String(why || 'The connection to the room was lost.'));
    }
  });
  G.on('runEnd', () => {
    if (G.online() && !G.isHost() && !spect()) {
      net.ready = false;
      pushMe();
    }
  });
  G.on('floor', () => {
    if (
      shared.cur &&
      shared.atHome &&
      G.state === 'play' &&
      shared.cur !== 'end' &&
      shared.cur !== 'pause' &&
      shared.cur !== 'map'
    ) {
      ui.hideAll();
    }
  });
  /** Lost the connection in the middle of a run: the host keeps the hero, so try again by ourselves for a while. */
  const rope = { on: false, tries: 0, busy: false, timer: 0 };
  const TRIES = 10;
  async function tryAgain() {
    if (!rope.on || rope.busy || shared.cur !== 'closed') return;
    rope.busy = true;
    rope.tries++;
    draw();
    const attempt = ++net.attempt;
    await doNetQuietly(attempt);
    rope.busy = false;
    if (!rope.on || shared.cur !== 'closed') return;
    if (rope.tries < TRIES) rope.timer = setTimeout(tryAgain, 2500);
    draw();
  }
  async function doNetQuietly(attempt) {
    try {
      await G.net.join({ code: joinCode(), name: myName() });
    } catch (e) {
      return;
    }
    if (attempt !== net.attempt) return G.net.leave();
    rope.on = false;
    net.ready = false;
    pushMe();
    // the host sends the run next, and its first floor closes the menus
    ui.show('home');
  }
  function reconnect() {
    clearTimeout(rope.timer);
    rope.tries = 0;
    rope.timer = setTimeout(tryAgain, 600);
  }
  function giveUp() {
    clearTimeout(rope.timer);
    if (rope.busy) {
      net.attempt++;
      G.net.leave();
    }
    rope.on = false;
    ui.show('home');
  }
  screens.closed = {
    view(why) {
      const trying = rope.on && (rope.busy || rope.tries < TRIES);
      const again = () => {
        reconnect();
        draw();
      };
      return frame(
        'The rope snapped',
        scrap(
          'rope',
          'paper note',
          h('p', why),
          rope.on
            ? h(
                'p',
                { role: 'status' },
                trying
                  ? 'Tying a new one. Your hero is waiting.'
                  : 'Still no answer. Your hero waits until the run ends.',
              )
            : null,
          h('p.dim', 'Embers you earned this run are kept.'),
        ),
        [
          rope.on && !trying ? btn('Try again', again, { cls: 'go', k: 'again' }) : null,
          btn('Go home', giveUp, { cls: rope.on ? '' : 'go', k: 'go' }),
        ],
        { noBack: true, cls: 'small fit' },
      );
    },
    back() {
      giveUp();
      return false;
    },
  };

  // used by the other files of this group
  Object.assign(shared, { net, pushMe });
}
