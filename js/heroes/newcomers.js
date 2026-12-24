// The heroes at the bar (Gambler, Angler, Gravedigger) — what they share: weapons, bullets, looks.
// A class may set botOk(p, slot) to tell the practice bots when an ability is worth pressing. An ability with `minor: true` does not count as using an ability for relics and perks.
'use strict';
{
  const { COL, BACK, bk } = G.forge;
  const kit = (G.kits.newcomers = {});

  const more = p => 1 + 0.55 * Math.min(6, Math.round(p.stats.extraShots || 0)); // what extra shots are worth to something that is not a shot

  // ═════════ looks ═════════
  Object.assign(COL, { gambler: '#46c98a', angler: '#ff7d6e', gravedigger: '#d6bc8c' });
  Object.assign(BACK, {
    gambler: ['#12342a', '#2f7a56'],
    angler: ['#14304a', '#2f6a8a'],
    gravedigger: ['#2a241c', '#665640'],
  });
  bk(
    'gcard',
    9,
    6,
    2,
    (px, f) => {
      px(0, 0, 9, 6, '#f6f2e6');
      px(0, 5, 9, 1, '#c2baac');
      if (f) {
        px(1, 1, 7, 4, '#35a06a');
        px(3, 2, 3, 2, '#f6f2e6');
      } else {
        px(3, 1, 3, 2, '#d8405a');
        px(4, 3, 1, 1, '#d8405a');
        px(1, 1, 1, 1, '#1c1630');
      }
    },
    { r: 3.5, orient: true, fps: 10, trail: '#35a06a' },
  );
  bk(
    'die',
    9,
    9,
    3,
    (px, f) => {
      px(0, 0, 9, 9, '#c2baac');
      px(0, 0, 8, 8, '#f6f2e6');
      for (const [x, y] of [
        [
          [1, 1],
          [6, 6],
          [4, 4],
        ],
        [
          [1, 1],
          [6, 1],
          [1, 6],
          [6, 6],
        ],
        [[4, 4]],
      ][f]) {
        px(x, y, 2, 2, '#d8405a');
      }
    },
    { r: 5, fps: 9, trail: '#c2baac' },
  );
  bk(
    'coin',
    10,
    10,
    4,
    (px, f) => {
      const w = [9, 6, 2, 6][f];
      px.ell(5, 5, w / 2, 4.6, '#a8762a');
      px.ell(4.6, 4.6, w / 2 - 0.4, 4, '#ffd860');
      if (w > 4) px(4, 3, 1, 4, '#fff2b0');
    },
    { r: 5, fps: 18, trail: '#ffd860' },
  );
  bk(
    'harpoon',
    19,
    7,
    1,
    px => {
      px(0, 3, 14, 1, '#a87444');
      px(0, 2, 2, 3, '#ff6a5a');
      px(12, 2, 4, 3, '#a4adba');
      px(12, 0, 2, 2, '#8a93a4');
      px(12, 5, 2, 2, '#8a93a4');
      px(15, 3, 4, 1, '#fff');
    },
    { r: 5, orient: true, trail: '#c4c0c4' },
  );
  bk(
    'fly',
    9,
    7,
    2,
    (px, f) => {
      px(2, 3, 5, 2, '#57b0a8');
      px(0, 2, 3, 1, '#ff6a5a');
      px(0, 4, 3, 1, '#ff6a5a');
      px(3, f ? 0 : 1, 3, 3, '#ffd84a');
      px(7, 3, 2, 1, '#dfe6f0');
    },
    { r: 3.5, orient: true, fps: 16, trail: '#57b0a8' },
  );
  bk(
    'wisp',
    11,
    11,
    3,
    (px, f) => {
      px.disc(5, 6, 4, '#1f7a62');
      px.disc(5, 6, 2.8, '#8dffcf');
      px(4, 5, 2, 3, '#fff');
      px(4 + (f - 1) * 2, 0 + (f % 2), 2, 3, '#4acfa4');
    },
    { r: 5, fps: 8, trail: '#4acfa4' },
  );

  // used by the other files of this group
  Object.assign(kit, { more });
}
