// Interface — settings.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, inp, CCOL, cross, crossUnit, dom, h, btn, screens, draw, scrap, ticks, frame, seg } = shared;

  // ---------- settings ----------
  let sayT = 0;
  ui.say = t => {
    let e = document.getElementById('say');
    if (!e) {
      e = h('div');
      e.id = 'say';
      e.setAttribute('role', 'status');
      dom.append(e);
    }
    e.textContent = t;
    e.className = 'on';
    clearTimeout(sayT);
    sayT = setTimeout(() => {
      e.className = '';
    }, 2600);
  };
  /** the crosshair as it will look, over the brightest and the darkest thing you will meet */
  const crossPrev = () => {
    const c = G.canvas(76, 38);
    const x = c.getContext('2d');
    const p = G.pen(x);
    p(0, 0, 38, 38, '#e8e4d0');
    p(38, 0, 38, 38, '#14101e');
    for (const X of [19, 57]) cross(p, X, 19, 0, G.settings.crossCol, 0);
    c.className = 'px';
    const u = crossUnit() / ui.zoom();
    c.style.width = 76 * u + 'px';
    c.style.height = 38 * u + 'px';
    return h('span.cprev', c);
  };
  screens.settings = {
    view() {
      const S = G.settings;
      const set = (k, v) => {
        S[k] = v;
        G.persist();
        if (G.setVolumes) G.setVolumes();
        if (k === 'zoom') G.resize();
        if (k === 'dev') G.dev.sync();
        inp.layout();
        draw();
      };
      const step = (nm, k, lo, hi, st, show) =>
        h(
          'div.row',
          h('span', nm),
          h(
            'div.step',
            btn('−', () => set(k, Math.max(lo, Math.round((S[k] - st) * 100) / 100)), {
              cls: 'mini',
              k: k + '-',
              label: nm + ' down',
              off: S[k] <= lo + 0.001,
              sfx: 'uiMove',
            }),
            h(
              'span.val',
              ticks(Math.round((S[k] - lo) / st), Math.round((hi - lo) / st)),
              show ? h('small', show(S[k])) : null,
            ),
            btn('+', () => set(k, Math.min(hi, Math.round((S[k] + st) * 100) / 100)), {
              cls: 'mini',
              k: k + '+',
              label: nm + ' up',
              off: S[k] >= hi - 0.001,
              sfx: 'uiMove',
            }),
          ),
        );
      const tog = (nm, k, sub) =>
        h(
          'div.row',
          h('span', nm, sub ? h('small', sub) : null),
          btn(S[k] ? '✓ yes' : 'no', () => set(k, !S[k]), {
            cls: 'tog',
            on: S[k],
            k,
            label: nm + ': ' + (S[k] ? 'on' : 'off'),
          }),
        );
      return frame(
        'Settings',
        scrap('ration', 'paper card2', h('p.stamp', 'Mantel Colliery · Ration Card · back'), [
          h('h2', 'Sound'),
          step('Music', 'music', 0, 1, 0.1),
          step('Effects', 'sfx', 0, 1, 0.1),
          h('h2', 'Picture'),
          step('Zoom', 'zoom', 0.8, 1.6, 0.2, v => Math.round(v * 100) + '%'),
          step('Screen shake', 'shake', 0, 1.5, 0.25),
          tog('Show hit dot', 'hitbox', 'Only this white dot can be hit'),
          tog('Minimap', 'minimap'),
          h('h2', 'Aiming'),
          h(
            'div.row',
            h('span', 'Crosshair', h('small', 'Size')),
            seg(
              [
                ['s', 'S'],
                ['m', 'M'],
                ['l', 'L'],
                ['xl', 'XL'],
              ],
              S.cross || 'l',
              v => {
                S.cross = v;
                G.persist();
              },
              { label: 'Crosshair size', k: 'cr_' },
            ),
          ),
          h(
            'div.row',
            h('span', 'Crosshair colour'),
            crossPrev(),
            h(
              'div.swat',
              { role: 'group', 'aria-label': 'Crosshair colour' },
              CCOL.map(([v, n]) =>
                btn(
                  h('i', { style: `background:${v}` }),
                  () => {
                    S.crossCol = v;
                    G.persist();
                    draw();
                  },
                  { cls: 'sw1', on: S.crossCol === v, k: 'cc' + v, label: n, sfx: 'uiMove', title: n },
                ),
              ),
            ),
          ),
          h(
            'div.row.tall',
            h(
              'span',
              'Placing abilities',
              h(
                'small',
                {
                  confirm: 'Press the key to aim, then click or press it again',
                  release: 'Hold the key to aim, let go to place',
                  quick: 'Goes off at once where you are aiming',
                }[S.cast || 'confirm'],
              ),
            ),
            seg(
              [
                ['confirm', 'Confirm'],
                ['release', 'Hold and release'],
                ['quick', 'Instant'],
              ],
              S.cast || 'confirm',
              v => {
                S.cast = v;
                G.persist();
              },
              { label: 'Placing abilities', k: 'cast_' },
            ),
          ),
          tog('Auto-aim', 'autoaim', 'For touch, gamepad and arrow keys'),
          tog('Auto-fire on touch', 'autofire', 'Shoots whenever a foe is in sight'),
          h('h2', 'Touch controls'),
          tog('Swap sides', 'swap', 'Move with the right thumb'),
          step('Button size', 'touchSize', 0.8, 1.3, 0.1, v => Math.round(v * 100) + '%'),
          h('h2', 'Developer'),
          tog(
            'Developer mode',
            'dev',
            `Press ${inp.label('dmgUp', 'kbm') || '?'} for more damage, ${inp.label('dmgDn', 'kbm') || '?'} for less. The map shows every room; click one to go there. Solo or host only`,
          ),
          h('h2', 'Saved progress'),
          h(
            'div.row',
            h('span', 'Erase embers, upgrades, codex and ledger'),
            btn(
              shared.arg === 'sure' ? 'Really erase?' : 'Erase',
              () => {
                if (shared.arg !== 'sure') {
                  shared.arg = 'sure';
                  draw();
                  return;
                }
                shared.arg = null;
                Object.assign(G.save, {
                  embers: 0,
                  hearth: {},
                  tree: {},
                  load: {},
                  pacts: {},
                  codex: { relics: {}, enemies: {} },
                  stats: { runs: 0, wins: 0, best: 0, kills: 0 },
                  seen: {},
                });
                G.persist();
                ui.say('Progress erased.');
                draw();
              },
              { cls: 'warn', k: 'erase' },
            ),
          ),
        ]),
      );
    },
  };
}
