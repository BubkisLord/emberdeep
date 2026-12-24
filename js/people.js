// people.js — the tavern's company: names, what they have to say, and Nan, who remembers how the last run went.
'use strict';
{
  const P = (G.people = {});
  P.heroes = {
    warden: 'Bram',
    cinderwitch: 'Sorrel',
    falconer: 'Wren',
    shade: 'Pim',
    tinker: 'Oda',
    chorister: 'Teasel',
    gambler: 'Fitch',
    angler: 'Gil',
    gravedigger: 'Hob',
  };
  P.tavern = 'The Sixth Bowl';
  /** what each hero says about their own trade */
  P.says = {
    warden: [
      'I stand in front. Raise the shield early and let them come to you.',
      'Slow, yes. But I am still standing when they are not.',
      'Watch their feet, not their weapon. Everything big shifts its weight first.',
    ],
    cinderwitch: [
      'Set them alight, then keep moving. The fire does the rest.',
      'I break easily. I try not to be there when it lands.',
      'Pull them into one corner. Then burn the corner.',
    ],
    falconer: [
      'Distance is the whole trick. If I can see its eyes, I am too close.',
      'The bird picks its own targets. Shoot at the same one and it falls twice as fast.',
      'Never back into a wall. You always run out of room before arrows.',
    ],
    shade: [
      'Get behind it. Everything down there guards its front.',
      'A dash through the blow is safer than a step away from it.',
      'I hit hard and I die quickly. Mostly in that order.',
    ],
    tinker: [
      'Set the machines up first, then start the fight.',
      'My turrets do the shooting. I do the running about.',
      'Choose your ground. A turret behind a pillar is scrap.',
    ],
    chorister: [
      'Stay near me and you will last longer. Alone, I hit like a feather.',
      'I can keep three of you alive. I cannot kill anything quickly.',
      'Save the big song for when it all goes wrong. It will.',
    ],
    gambler: [
      'Hit, or stand. Greedy hands go over twenty-one.',
      'Some nights the cards love me. Plan for the other nights.',
      'Stand on nineteen. Trust me.',
    ],
    angler: [
      'Hook the small ones and swing them into the big ones.',
      'Reel in what you want near you. Think before you want it.',
      'Patience. Let it come out of the corner first.',
    ],
    gravedigger: [
      'Dig in when it swings. You cannot hit a man who is under the floor.',
      'Everything I bury gets up again and works for me.',
      'I am slow with the shovel. I only need to be right once.',
    ],
  };
  P.folk = {
    pell: {
      name: 'Mrs. Pell',
      says: [
        'Shrines down there always want something back. Read before you touch.',
        'A cursed relic is still a relic. Just know the price of it.',
        'If a room has a puzzle in it, do the puzzle. The chest is worth it.',
      ],
    },
    baker: {
      name: 'The baker',
      says: [
        'Two relics that belong together can be made into one at the forge.',
        'Do not hold on to your gold. You cannot spend it up here.',
        'Stars on a relic mean it stacks. Two weak ones can beat one good one.',
      ],
    },
    council: {
      name: 'The councillor',
      says: [
        'Six floors, and a guardian at the foot of every one.',
        'The elites glow. Leave them until you know the floor.',
        'The way down opens when all of you stand in it. Nobody goes alone.',
      ],
    },
    mossop: {
      name: 'Mossop',
      says: [
        'I keep a shop on every floor. Look for the lantern on your map.',
        'Buy the healing before the boss. Nobody ever does.',
        'I sell to anybody. I do not take sides, and I do not give refunds.',
      ],
    },
  };
  P.call = {
    first: 'Over here. Sit down a minute.',
    lose: 'You are back. Come to the bar.',
    win: 'You did it. Come and sit down.',
  };
  const TIPS = [
    'The red on the floor is where it lands. Be somewhere else.',
    'A dash carries you straight through a blow. Do not waste it on walking.',
    'Every guardian tires after its worst attack. That is when you hit it.',
    'Spend your embers at the hearth before you go down again.',
    'Learn one attack at a time. There are only a few, and they repeat.',
    'Clear the small ones first. It is never the big one that corners you.',
    'If you are hurt, look for the shop before you look for the guardian.',
    'Try another hero now and then. Some of them suit you better than you think.',
  ];
  const WON = [
    'You went all the way down and came back. Not many do.',
    'Sit. Eat. The next floor down will be worse, and you will go anyway.',
    'That was well fought. Rest before you do it again.',
  ];
  const NEW =
    'So you are going down. Six floors, and something waiting at the end of each. Come back and tell me how far you got.';
  const mem = () => G.save.nan || (G.save.nan = { n: {}, last: null });
  const next = (tag, list) => {
    const n = mem().n;
    const i = (n[tag] || 0) % list.length;
    n[tag] = i + 1;
    G.persist();
    return list[i];
  };
  /** the next thing somebody says; goes round their lines in order */
  P.line = id => next(id, P.folk[id] ? P.folk[id].says : P.says[id] || ['…']);
  /** has Nan something to say about the last run? '' | 'win' | 'lose' */
  P.news = () => (mem().last || {}).k || '';
  P.nan = more => {
    const m = mem();
    const q = m.last;
    if (more || !q) return !more && !G.save.stats.runs ? NEW : next('tips', TIPS);
    m.last = null;
    G.persist();
    if (q.k === 'win') return next('won', WON);
    const at = q.src
      ? `${q.src} got you${q.where ? ' in ' + q.where : ''}.`
      : `You fell${q.where ? ' in ' + q.where : ''}.`;
    return at + ' ' + next('tips', TIPS);
  };
  P.ended = (win, src) => {
    mem().last = { k: win ? 'win' : 'lose', src: src || '', where: G.floor ? G.floor.theme.name : '' };
    G.persist();
  };
  // ================= Nan, painted =================
  {
    const P = {
      w: '#fbf6ec',
      W: '#cbbfd0',
      s: '#eab88e',
      S: '#c08562',
      k: '#241626',
      p: '#e58b78',
      d: '#6a5690',
      D: '#443564',
      a: '#f2e6c8',
      A: '#c8b086',
      b: '#2c1a26',
      g: '#b98a4a',
    };
    const top = [
      '....ww......',
      '...wwWw.....',
      '....ww......',
      '..wwwwwww...',
      '.wwwsssww...',
      '.wwsskssk...',
      '.wWspssps...',
      '..WsssssS...',
    ];
    const body = [
      '..ddaadd....',
      '.dddaaadd...',
      '.ddsaaads...',
      '.dddaaadd...',
      '.dDdaaadd...',
      '..DdaaAd....',
      '..DdaaAd....',
      '..DDdAdD....',
    ];
    const stir = [
      '..ddaadd....',
      '.dddaaassggg',
      '.dddaaadd..g',
      '.dddaaadd..g',
      '.dDdaaadd...',
      '..DdaaAd....',
      '..DdaaAd....',
      '..DDdAdD....',
    ];
    G.sprite('s_nan', {
      pal: P,
      frames: [
        [...top, ...body, '...bb.bb....'],
        ['............', ...top, ...body.slice(1), '...bb.bb....'],
        [...top, ...body, '..bb...bb...'],
        ['............', ...top, ...body.slice(1), '....bbb.....'],
        [...top, ...stir, '...bb.bb....'],
        ['............', ...top, ...stir.slice(0, 7), '...bb.bb....'],
      ],
      ox: 7,
      oy: 17,
    });
  }
  // ================= brushes the tavern (js/tavern.js) paints with =================
  const RAMP = {
    night: ['#0d0914', '#17101d', '#241727', '#372330', '#523535', '#75503d', '#a07148', '#cd9a5e'],
    moon: ['#0d0914', '#131022', '#1c1a34', '#2a2a4c', '#3e4168', '#59608a', '#7f8bb0', '#aab8d4'],
  };
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  for (const k in RAMP) RAMP[k] = RAMP[k].map(hx);
  const nz = (x, y, s) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const f = (a, b) => ((((a * 374761393 + b * 668265263 + s * 1442695) ^ (a * b * 1274126177)) >>> 0) % 1000) / 1000;
    const u = x - xi;
    const v = y - yi;
    return G.lerp(G.lerp(f(xi, yi), f(xi + 1, yi), u), G.lerp(f(xi, yi + 1), f(xi + 1, yi + 1), u), v);
  };
  const mix = (a, b, k) => {
    const p = hx(a);
    const q = hx(b);
    return (
      '#' +
      p
        .map((v, i) =>
          Math.round(v + (q[i] - v) * k)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  };
  let TREE;
  function outside() {
    if (TREE) return TREE;
    const c = G.canvas(40, 36);
    const p = G.pen(c.getContext('2d'));
    const sky = ['#0b1028', '#101634', '#161e44', '#1e2852', '#27325e'];
    for (let y = 0; y < 36; y++) {
      for (let x = 0; x < 40; x++) {
        p(x, y, 1, 1, sky[G.clamp(Math.floor((y / 36) * 4.4 + B4[(y & 3) * 4 + (x & 3)] * 0.9), 0, 4)]);
      }
    }
    const t = '#060814';
    p.ell(24, 34, 26, 6, '#8a9cc8');
    p.ell(24, 35, 26, 5, '#b4c4e4');
    p.line(27, 31, 27, 14, t, 3);
    p.line(27, 18, 18, 8, t, 2);
    p.line(27, 16, 35, 6, t, 2);
    p.line(27, 15, 26, 3, t);
    p.line(21, 11, 14, 9, t);
    p.line(20, 10, 19, 3, t);
    p.line(32, 9, 38, 10, t);
    p.line(33, 8, 32, 2, t);
    p.line(23, 13, 17, 15, t);
    p(18, 7, 3, 1, '#b4c4e4');
    p(33, 5, 3, 1, '#b4c4e4');
    p(14, 8, 3, 1, '#b4c4e4');
    return (TREE = c);
  }
  P.kit = { RAMP, B4, nz, mix, outside };
}
