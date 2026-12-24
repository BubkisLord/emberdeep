// Interface — talking to Nan and the others in the tavern.
'use strict';
{
  const shared = G.kits.ui;
  const {
    PE,
    ui,
    inp,
    calm,
    H,
    dom,
    scr,
    h,
    btn,
    portrait,
    T,
    screens,
    draw,
    torn,
    emberChip,
    pickDefault,
    nick,
    setHero,
    couch,
    net,
    pushMe,
  } = shared;

  // ---------- Hearthside: Nan's kitchen, between runs ----------
  shared.atHome = false;
  let tallySeen = false;
  let nanShown = '';
  /** gentle reveal, word by word */
  function nanWords(line) {
    if (nanShown === line || calm()) {
      nanShown = line;
      return line;
    }
    nanShown = line;
    let t = 0.25;
    return line.split(' ').map((w, i) => {
      if (shared.talk) shared.talk.until = performance.now() + t * 1000 + 250;
      const e = h('span.nw', { style: `animation-delay:${t.toFixed(2)}s` }, w + ' ');
      t += 0.07 + w.length * 0.009 + (/[.?!…]$/.test(w) ? 0.32 : /,$/.test(w) ? 0.14 : 0);
      return e;
    });
  }
  // The room itself is js/tavern.js. Here: who is in it, and what they say.
  /** tell the tavern who is about */
  function crowd() {
    const L = G.online() && G.net.lobby;
    const first = !T.men().length;
    T.sync(
      L
        ? L.players.map(p => ({
            key: p.peer,
            cls: p.slot < 4 ? p.cls : null,
            slot: p.slot,
            name: p.name || 'Wanderer',
            local: p.isMe,
            ready: p.ready && !p.isHost && !L.playing,
          }))
        : couch.on
          ? couch.s
              .filter(Boolean)
              .map((s, i) => ({ key: 'c' + i, cls: s.cls, slot: i, name: 'P' + (i + 1), local: true, dev: s.dev }))
          : [{ key: 'me', cls: pickDefault(), slot: 0, name: '', local: true }],
    );
    if (first) {
      T.enter(fromRun ? 'hearth' : 'table');
      fromRun = false;
      H.bloom = 0;
    }
  }
  let fromRun = false;
  G.on('runStart', () => {
    fromRun = true;
    shared.talk = null;
    T.talking = null;
  });
  /** after a run: up the chimney, with the same people */
  function toTavern() {
    if (!G.online() || !G.net.lobby) return ui.toHome();
    shared.E = null;
    G.floor = null;
    G.state = 'menu';
    G.players = [];
    H.title = null;
    net.ready = false;
    pushMe();
    ui.hideAll();
    ui.show('home');
  }
  const hush = () => {
    shared.talk = null;
    T.talking = null;
  };
  /** opts: [label, fn, key, primary?]. A null fn just ends the conversation */
  function speak(who, name, line, opts) {
    shared.talk = { who, name, line, opts, until: 0 };
    T.talking = who;
    inp.release();
    G.sfx('page');
    G.save.seen.tavern = 1;
    if (shared.cur === 'home') {
      draw();
    } else {
      ui.show('home');
    }
  }
  const endTalk = () => {
    if (!shared.talk) return;
    hush();
    inp.release();
    G.sfx('uiBack');
    draw();
  };
  const goTo = (n, a) => () => {
    hush();
    ui.show(n, a);
  };
  /** half-length picture of whoever is talking */
  function face(who) {
    if (G.classes[who]) return portrait(who, 1.5);
    const n = who === 'nan' ? 's_nan' : who === 'mossop' ? 'd_keeper' : 'tv_' + who;
    const s = G.sprites[n];
    if (!s) return null;
    const c = G.canvas(24, 24);
    const x = c.getContext('2d');
    const p = G.pen(x);
    p(0, 0, 24, 24, '#3a2430');
    p.disc(12, 11, 10, '#6a4038');
    x.drawImage(s.frames[0], who === 'mossop' ? 1 : Math.round(12 - s.w / 2), who === 'mossop' ? 2 : 4);
    c.className = 'px';
    c.style.width = c.style.height = 'calc(var(--u)*48)';
    return c;
  }
  function talkNan(more) {
    const l = PE.nan(more);
    T.heardNews();
    speak('nan', 'Nan', l, [
      ['Go on', () => talkNan(true), 'more', 1],
      ['The Hearth', goTo('hearth'), 'hearth'],
      ['Later, Nan', null, 'bye'],
    ]);
  }
  function talkTo(id, seat) {
    const f = PE.folk[id];
    const me = T.locals().find(a => a.slot === seat);
    const by = me && me.cls;
    const l = PE.line(id);
    const more = ['Go on', () => talkTo(id, seat), 'more', 1];
    const bye = ['Never mind', null, 'bye'];
    speak(
      id,
      f ? f.name : nick(id),
      l,
      f
        ? [more, bye]
        : [
            more,
            by
              ? [
                  'Play as ' + nick(id),
                  () => {
                    hush();
                    if (setHero(id, seat)) G.sfx('ribbon');
                    inp.release();
                    draw();
                  },
                  'swap',
                ]
              : null,
            bye,
          ],
    );
  }
  T.doorLabel = () => {
    const L = G.online() && G.net.lobby;
    const me = L && L.players.find(p => p.isMe);
    return me && !me.isHost
      ? me.slot > 3 || L.playing
        ? 'The stairs'
        : net.ready
          ? 'Not ready after all'
          : 'Ready to go down'
      : 'Descend';
  };
  /** somebody (a) used something (o) */
  T.onUse = (o, a) => {
    if (!ui.walking()) return;
    const L = G.online() && G.net.lobby;
    const me = L && L.players.find(p => p.isMe);
    const guest = me && !me.isHost;
    inp.release();
    if (!G.save.seen.tavern) {
      G.save.seen.tavern = 1;
      G.persist();
    }
    if (o.who) return talkTo(o.who, a.slot);
    if (o.id === 'nan') return talkNan();
    if (o.id === 'hearth') return ui.show('hearth');
    if (o.id === 'board') {
      return L
        ? ui.show('door')
        : speak('board', 'The notice board', 'WANTED: company on the stairs. Up to four at a time.', [
            ['Online co-op', goTo('online'), 'online', 1],
            ['Couch co-op', goTo('couch'), 'couch'],
            ['Never mind', null, 'bye'],
          ]);
    }
    if (o.id === 'coats') {
      return a.cls ? ui.show('solo', { seat: a.slot }) : ui.say('You get a coat when a seat opens.');
    }
    if (o.id === 'door') {
      if (!guest || me.slot > 3 || L.playing) {
        G.sfx('door');
        return ui.show('door');
      }
      net.ready = !net.ready;
      G.sfx(net.ready ? 'uiOk' : 'uiBack');
      T.say(a.key, net.ready ? 'Ready!' : 'Wait.', 1.6);
      pushMe();
      draw();
      return;
    }
    ui.show(o.id);
  };
  /** thumb button for whatever is in reach; the label follows you about */
  let actEl = null;
  function actBtn() {
    if (!actEl || !actEl.isConnected) return;
    const s = ui.walking() && inp.scheme === 'touch' ? T.nearLabel() : '';
    if (actEl.dataset.s !== s) {
      actEl.dataset.s = s;
      actEl.textContent = s;
      actEl.style.display = s ? '' : 'none';
    }
  }
  const walkHint = () =>
    inp.scheme === 'touch'
      ? 'Drag to walk. Tap people and things.'
      : inp.scheme === 'pad'
        ? `Stick to walk, ${inp.label('use', 'pad')} to use, ${inp.label('dash', 'pad')} to dash.`
        : `${['up', 'lf', 'dn', 'rt'].map(k => inp.label(k, 'kbm')).join(' ')} to walk, ${inp.label('use', 'kbm')} to use. Or click.`;
  const pickOpt = i => {
    const q = shared.talk && shared.talk.opts.filter(Boolean)[i];
    if (!q) return;
    if (q[3] && performance.now() < shared.talk.until) {
      shared.talk.until = 0;
      draw();
      return;
    }
    if (q[1]) {
      q[1]();
    } else {
      endTalk();
    }
  };
  const advance = () => {
    const a = document.activeElement;
    const i = dom.classList.contains('nav') && scr.contains(a) && a.dataset.o != null ? +a.dataset.o : 0;
    pickOpt(i);
  };
  screens.home = {
    view() {
      const L = G.online() && G.net.lobby;
      const q = shared.talk;
      actEl = h('button.b.tact', { type: 'button', 'data-k': 'act', style: 'display:none', onclick: () => T.act() });
      return h(
        'div.home',
        h(
          'div.htop',
          btn('Menu', () => ui.show('hall'), { cls: 'chalkb', k: 'menu', sfx: 'page', style: '--r:-2deg' }),
          L
            ? btn(L.code ? 'Code ' + L.code : 'The party', () => ui.show('door'), {
                cls: 'chalkb',
                k: 'party',
                sfx: 'page',
                label: 'The party and the join code',
              })
            : null,
          emberChip(),
        ),
        q
          ? h(
              'div.talkw',
              h(
                'div.scrapw.talk',
                { style: '--r:-.5deg' },
                h(
                  'div.scrap',
                  { style: torn('talk', 4, 9) },
                  h('div.tface', { 'aria-hidden': 'true' }, face(q.who)),
                  h(
                    'div.tbody',
                    h('h2.tname', q.name),
                    h('p.sr', { role: 'status' }, q.line),
                    h('p.tline', { 'aria-hidden': 'true' }, nanWords(q.line)),
                    h(
                      'div.topt',
                      q.opts.filter(Boolean).map((o, i) => {
                        const b = btn(o[0], () => pickOpt(i), {
                          k: 't_' + o[2],
                          cls: o[3] ? 'main' : null,
                          sfx: 'uiMove',
                        });
                        b.dataset.o = i;
                        return b;
                      }),
                    ),
                  ),
                ),
              ),
            )
          : [G.save.seen.tavern ? null : h('p.whint.chalk', walkHint()), actEl],
      );
    },
    key(c) {
      if (!shared.talk) return false;
      if (c === 'Escape' || c === 'Backspace') {
        endTalk();
        return true;
      }
      if (inp.isKey('use', c) || c === 'Enter' || c === 'Space') {
        advance();
        return true;
      }
      const d = /^(?:Digit|Numpad)([1-4])$/.exec(c);
      if (d) {
        pickOpt(+d[1] - 1);
        return true;
      }
      return false;
    },
    pad(id, k) {
      if (k === 'start') {
        hush();
        ui.show('hall');
        return true;
      }
      if (!shared.talk) return true;
      if (k === 'ok' || k === 'x') {
        advance();
        return true;
      }
      if (k === 'back') {
        endTalk();
        return true;
      }
      return false;
    },
    back() {
      if (shared.talk) {
        endTalk();
      } else {
        ui.show('hall');
      }
      return false;
    },
  };

  // used by the other files of this group
  Object.assign(shared, { crowd, toTavern, hush, talkNan, actBtn });
}
