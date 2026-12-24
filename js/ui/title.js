// Interface — the title screen.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, h, btn, screens, word } = shared;

  // ---------- title ----------
  screens.title = {
    view() {
      const go = (f, home) => () => {
        if (home) shared.atHome = true;
        f();
      };
      return h(
        'div.tmenu',
        h('h1.sr', 'Emberdeep'),
        h(
          'div.tb',
          h('p.tagline', 'The Last Ember has gone out. Climb down and relight it.'),
          word('Play', () => ui.show('home'), { cls: 'go', k: 'play', z: 92, r: -5, i: 0 }),
          word(
            'Online co-op',
            go(() => ui.show('online'), 1),
            { k: 'online', z: 38, r: -3, i: 1 },
          ),
          word(
            'Couch co-op',
            go(() => ui.show('couch'), 1),
            { k: 'couch', z: 38, r: -2, i: 2 },
          ),
          h(
            'div.pair',
            btn('How to play', () => ui.show('how'), { k: 'how', cls: 'chalkb', style: '--r:1.5deg' }),
            btn('Settings', () => ui.show('settings'), { k: 'settings', cls: 'chalkb', style: '--r:-2deg' }),
          ),
        ),
      );
    },
  };
}
