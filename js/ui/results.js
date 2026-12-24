// Interface — the results of a run.
'use strict';
{
  const shared = G.kits.ui;
  const { PE, ui, fmt, iconOf, J, beginEnd, H, h, btn, screens, toTavern } = shared;

  // ---------- end of run ----------
  /** embers this machine has earned so far this run (minus what was already paid out) */
  function settle(win) {
    const r = G.run;
    if (!r || r.watched) return 0;
    const fl = r.loop * G.FLOORS + (win ? G.FLOORS : r.floorN - 1);
    const tot = Math.round(
      (fl * 14 +
        Math.min(120, r.kills * 0.22) * (1 + r.loop * 0.3) +
        (win ? 40 * (r.loop + 1) : 0) +
        (r.embers || 0) +
        3) *
        [0.75, 1, 1.4][r.diff || 0],
    );
    const got = Math.max(0, tot - (r.paid || 0));
    r.paid = Math.max(tot, r.paid || 0);
    G.save.embers += got;
    const s = G.save.stats;
    s.best = Math.max(s.best, win ? r.loop * 4 + 4 : r.loop * 4 + r.floorN);
    if (win) s.wins++;
    s.kills = (s.kills || 0) + r.kills - (r.killsPaid || 0);
    r.killsPaid = r.kills;
    // for somebody who drops out and comes back to the same run: nothing is paid twice
    G.save.lastRun = { seed: r.seed, paid: r.paid, kills: r.killsPaid, embers: r.embers || 0 };
    G.persist();
    return got;
  }
  G.on('runEnd', win => {
    const got = settle(win);
    const r = G.run;
    const P = G.players;
    const src = P.map(p => p.lastSrc)
      .filter(Boolean)
      .pop();
    const sum = k => P.reduce((n, p) => n + (p[k] || 0), 0);
    const want = shared.E && shared.E.want;
    if (shared.cur) ui.hideAll();
    if (win) shared.E = null;
    if (!shared.E) beginEnd(win);
    if (!shared.E) return;
    PE.ended(win, src);
    shared.E.end = {
      win,
      got,
      say: win
        ? 'You relit the Last Ember.'
        : src
          ? 'Felled by ' + src + ' in ' + G.floor.theme.name + '.'
          : 'Lost in ' + G.floor.theme.name + '.',
      tiles: [
        ['Floor', (r.loop ? r.loop + 1 + '-' : '') + r.floorN],
        ['Time', fmt(r.time)],
        ['Foes', String(r.kills)],
        ['Perfect', String(sum('perfects'))],
        ['Grazes', String(sum('grazes'))],
      ],
      rows: P.map(p => ({
        slot: p.slot,
        name: String(p.name),
        s: `${p.kills} foe${p.kills === 1 ? '' : 's'} · ${p.perfects || 0} perfect · ${p.grazes || 0} grazed`,
      })),
      relics:
        P.length === 1
          ? G.shown(P[0])
              .map(id => iconOf((G.relics[id] || {}).icon))
              .filter(Boolean)
          : [],
    };
    if (want) {
      shared.E.at = -1e9;
      ui.endPress();
    }
  });
  screens.end = {
    view(a) {
      const on = G.online() && G.net.lobby;
      return h(
        'div.endui' + (a.win ? '.win' : ''),
        h(
          'p.sr',
          { role: 'status' },
          [a.say, a.tiles.map(q => q.join(' ')).join(', '), a.got + ' embers earned', a.cost]
            .filter(Boolean)
            .join('. '),
        ),
        h(
          'div.endb',
          a.win
            ? G.isHost()
              ? btn(
                  'Go deeper',
                  () => {
                    shared.E = null;
                    ui.hideAll();
                    G.cast('loop');
                  },
                  { cls: 'go', k: 'loop' },
                )
              : h('p.dim', 'The host can lead you deeper.')
            : null,
          btn('Back to the tavern', toTavern, { cls: a.win ? '' : 'go', k: 'home' }),
          on ? btn('Leave', () => ui.toHome(), { k: 'title' }) : null,
        ),
      );
    },
    back() {
      return false;
    },
  };
  G.on('runStart', () => {
    shared.E = null;
    shared.lastHit = null;
    J.combo.n = 0;
    J.hpv = {};
    J.pop = {};
    G.save.stats.runs++;
    G.persist();
    ui.hideAll();
    H.title = null;
  });

  // used by the other files of this group
  Object.assign(shared, { settle });
}
