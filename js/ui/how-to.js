// Interface — how to play.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, inp, h, btn, screens, frame, seg } = shared;

  // ---------- how to play ----------
  let howT = null;
  screens.how = {
    view() {
      const t = howT || (inp.scheme === 'touch' ? 'touch' : inp.scheme);
      const K1 = (a, q = t) => inp.names(a, q).join(' or ') || '(no key)';
      const mv = q => {
        const L = ['up', 'lf', 'dn', 'rt'].map(a => inp.names(a, q)[0] || '?');
        return L.every(x => x.length === 1) ? L.join('') : L.join() === 'Up,Left,Down,Right' ? 'Arrows' : L.join(' ');
      };
      const put =
        {
          confirm: 'Shows where it will land. Click or press again to place it',
          release: 'Hold to aim, let go to place it',
          quick: 'Goes off where you aim',
        }[G.settings.cast] || '';
      const act = (q, x = {}) =>
        [
          ['fire', x.fire || 'Attack'],
          ['alt', 'Second attack. Some want holding: let go to strike'],
          ['a1', 'First ability. ' + put],
          ['a2', 'Second ability'],
          ['ult', 'Ultimate, when the meter is full'],
          ['dash', 'Dash through danger and over pits'],
          ['use', 'Interact, or hold to revive'],
          ['map', 'Map and travel. Pick a room to go there'],
          ['pause', 'Pause, and what everyone carries'],
        ]
          .filter(([a]) => inp.binds[q][a])
          .map(([a, d]) => [K1(a, q), d]);
      const S = {
        kbm: [
          [mv('kbm'), 'Move'],
          ['Mouse', 'Aim'],
          ...act('kbm'),
          ...(G.settings.cast === 'quick' || inp.binds.kbm.fire.includes('Mouse2')
            ? []
            : [['Right click', 'While placing an ability: never mind']]),
        ],
        kb2: [[mv('kb2'), 'Move'], ...act('kb2', { fire: 'Attack, aims itself' })],
        pad: [
          ['Left stick', 'Move'],
          ['Right stick', 'Aim and attack'],
          ...act('pad', { fire: 'Attack, aims itself' }),
        ],
        touch: [
          ['Left thumb', 'Move. The stick appears where you touch'],
          ['Right thumb', 'Hold to fire at the nearest foe. Drag to aim yourself'],
          ['Buttons', 'Dash, second attack, two abilities and the ultimate, around the fire stick'],
          ['Abilities', 'Pull the button towards where it should land and let go. Back to the middle calls it off'],
          ['Hand button', 'Appears near things you can use. Hold it to revive a friend'],
          ['Minimap', 'Tap it for the full map. Pick a room to travel there'],
        ],
      };
      return frame('How it goes', [
        seg(
          [
            ['kbm', 'Mouse'],
            ['kb2', 'Arrows'],
            ['pad', 'Gamepad'],
            ['touch', 'Touch'],
          ],
          t,
          v => {
            howT = v;
          },
          { label: 'Controls for', k: 't' },
        ),
        t !== 'touch'
          ? btn(
              'Change these',
              () => {
                shared.kT = t;
                ui.show('keys');
              },
              { cls: 'chalkb', k: 'chg' },
            )
          : null,
        h(
          'dl.keys',
          S[t].map(([a, b]) => [h('dt', a), h('dd', b)]),
        ),
        h('h2', 'Staying alive'),
        h(
          'ul.tips',
          [
            'Only the white dot on your hero can be hit. Squeeze through gaps.',
            'Dashing makes you untouchable for a moment.',
            'Red ground marks where a blow will land. Leave before it fills.',
            'Doors lock when a fight starts and open when it ends.',
            'Playing alone, your last spark revives you once per run.',
            'With friends, stand by a fallen ally and hold interact.',
          ].map(x => h('li', x)),
        ),
        h('h2', 'Going deeper'),
        h(
          'ul.tips',
          [
            'Four floors, each with a guardian. Themes change every run.',
            'Cracked walls break if you hit them. Some walls are not walls.',
            'Embers from every run buy permanent upgrades at the Hearth.',
            'Bosses may talk first. Answer with 1 or 2, or tap a reply. Attack to skip.',
          ].map(x => h('li', x)),
        ),
      ]);
    },
  };
}
