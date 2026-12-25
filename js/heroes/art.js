// Heroes — palettes, bullets and gadgets. The heroes themselves, their weapons and helpers are pictures: js/art/heroes.png.
'use strict';
{
  const kit = (G.kits.heroes = {});

  // ═════════ each hero's colour ═════════
  const COL = {
    warden: '#8fb4d8',
    cinderwitch: '#ff8a3c',
    falconer: '#8ccf5a',
    shade: '#ee4ca4',
    tinker: '#f2c044',
    chorister: '#62dfe4',
  };
  // ═════════ bullets, pets, gadgets ═════════
  const bk = (id, w, h, n, fn, o) => {
    G.paint('h_b_' + id, w, h, n, fn, { outline: false, ...(o.so || {}) });
    delete o.so;
    G.bulletKinds['h_' + id] = { sprite: 'h_b_' + id, ...o };
  };
  bk(
    'bolt',
    11,
    7,
    3,
    (px, f) => {
      px(0, 3, 4, 1, '#66357a');
      px(1 + (f % 2), 2, 5, 3, '#8c3a44');
      px(4, 1, 5, 5, '#b4522c');
      px(5, 2, 4, 3, '#e08a44');
      px(6, 3, 3, 1, '#f6cf90');
      px(2, f === 1 ? 1 : 5, 2, 1, '#8c3a44');
    },
    { r: 3.5, orient: true, trail: '#8c3a44', fps: 14 },
  );
  bk(
    'flare',
    17,
    17,
    4,
    (px, f) => {
      px.disc(8, 8, 8, '#8c3a44');
      px.disc(8, 8, 7, '#b4522c');
      px.disc(8, 8, 5, '#e08a44');
      px.disc(8 + (f === 1 ? 1 : f === 3 ? -1 : 0), 8 + (f === 0 ? 1 : f === 2 ? -1 : 0), 3, '#f6cf90');
      for (let i = 0; i < 4; i++) {
        const a = ((i + f / 4) / 4) * Math.PI * 2;
        px(Math.round(7 + Math.cos(a) * 7), Math.round(7 + Math.sin(a) * 7), 2, 2, i & 1 ? '#e08a44' : '#b4522c');
      }
    },
    { r: 8, trail: '#b4522c', light: '#ff9a3c', fps: 12 },
  );
  bk(
    'arrow',
    13,
    5,
    1,
    px => {
      px(1, 2, 9, 1, '#c9b083');
      px(0, 1, 3, 1, '#569447');
      px(0, 3, 3, 1, '#326039');
      px(9, 1, 2, 3, '#a5b6c4');
      px(11, 2, 2, 1, '#dfe8f0');
    },
    { r: 3, orient: true },
  );
  bk(
    'arrow2',
    17,
    7,
    2,
    (px, f) => {
      px(0, 3, 5, 1, '#4f9a7a');
      px(3, 3, 10, 1, '#d8f0b0');
      px(2 - f, 2, 4, 1, '#93c95f');
      px(2 - f, 4, 4, 1, '#569447');
      px(11, 1, 3, 5, '#6ac08a');
      px(12, 2, 3, 3, '#e6ffd0');
      px(15, 3, 2, 1, '#fff');
    },
    { r: 4, orient: true, trail: '#6ac08a' },
  );
  bk(
    'dagger',
    10,
    5,
    1,
    px => {
      px(0, 2, 3, 1, '#9e2874');
      px(3, 1, 1, 3, '#ee4ca4');
      px(4, 1, 4, 3, '#7f86b8');
      px(4, 2, 6, 1, '#dfe4ff');
    },
    { r: 3, orient: true },
  );
  bk(
    'nail',
    8,
    3,
    1,
    px => {
      px(0, 0, 1, 3, '#8a93a4');
      px(1, 1, 5, 1, '#c2cad6');
      px(6, 1, 2, 1, '#eef2f6');
    },
    { r: 2.5, orient: true },
  );
  bk(
    'nailwarm',
    9,
    3,
    1,
    px => {
      px(0, 0, 1, 3, '#b8862c');
      px(1, 1, 5, 1, '#f0c24a');
      px(5, 1, 4, 1, '#fff0a0');
    },
    { r: 2.5, orient: true },
  );
  bk(
    'nailhot',
    13,
    5,
    2,
    (px, f) => {
      px(0, 2, 4, 1, '#c8401c');
      px(1 + f, 1 + f * 2, 3, 1, '#c8401c');
      px(3, 1, 8, 3, '#ff8a2a');
      px(5, 2, 7, 1, '#ffe08a');
      px(10, 2, 3, 1, '#ffffff');
    },
    { r: 2.5, orient: true, trail: '#ff8a2a', light: '#ff9a3c', fps: 16 },
  );
  bk(
    'rocket',
    12,
    7,
    2,
    (px, f) => {
      px(0, 2 + f, 3, 2, '#c8602c');
      px(2, 1, 2, 5, '#5e6778');
      px(4, 2, 5, 3, '#a4adba');
      px(4, 4, 5, 1, '#5e6778');
      px(9, 2, 2, 3, '#d0523e');
      px(11, 3, 1, 1, '#ff9a8a');
    },
    { r: 4, orient: true, trail: '#889' },
  );
  const NOTE = (px, c, d, two) => {
    if (two) {
      px(2, 1, 7, 2, c);
      px(2, 1, 1, 7, c);
      px(8, 1, 1, 6, c);
      px(0, 6, 3, 3, d);
      px(1, 6, 2, 2, c);
      px(6, 5, 3, 3, d);
      px(7, 5, 2, 2, c);
    } else {
      px(5, 0, 1, 7, c);
      px(6, 1, 2, 2, c);
      px(7, 3, 1, 1, d);
      px(2, 6, 4, 3, d);
      px(3, 6, 3, 2, c);
    }
  };
  bk(
    'note',
    10,
    10,
    2,
    (px, f) => {
      NOTE(px, '#62dfe4', '#2c7f9e', f);
    },
    { r: 4, trail: '#2c7f9e', fps: 3 },
  );
  bk(
    'chord',
    14,
    14,
    2,
    (px, f) => {
      px.disc(7, 7, 6.4, '#3a4a90');
      px.disc(7, 7, 5.2 + f * 0.3, '#6a78c8');
      px(4, 3, 7, 2, '#f8f6ff');
      px(4, 3, 1, 6, '#f8f6ff');
      px(10, 3, 1, 5, '#f8f6ff');
      px(2, 8, 3, 3, '#f8f6ff');
      px(8, 7, 3, 3, '#f8f6ff');
    },
    { r: 6, trail: '#8088c8', fps: 6 },
  );
  bk(
    'wave',
    9,
    21,
    2,
    (px, f) => {
      for (let i = -10; i <= 10; i++) {
        const u = 1 - (i * i) / 100;
        const x = 7 * Math.sqrt(Math.max(0, u));
        const t = 1 + u * 3;
        px(x - t + 1, 10 + i, t, 1, '#5f7fa8');
        px(x, 10 + i, 1, 1, f ? '#dff0ff' : '#a8cbe8');
      }
    },
    { r: 8, orient: true },
  );
  G.paint(
    'h_meteor',
    18,
    18,
    2,
    (px, f) => {
      px.line(17, 0, 9, 9, '#c8602c', 6 - f);
      px.line(16, 2, 9, 9, '#ff9a3c', 4);
      px.disc(7, 11, 6, '#40204f');
      px.disc(6, 10, 4.5, '#8c3a44');
      px(4, 8, 3, 2, '#ffae45');
      px(7, 12, 3, 2, '#ff9a3c');
      px(3, 12, 2, 1, '#ffe08a');
    },
    { ox: 7, oy: 12 },
  );

  // used by the other files of this group
  Object.assign(kit, { COL, bk });
}
