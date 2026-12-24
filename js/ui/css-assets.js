// Interface — pictures for the style sheet.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, materials } = shared;

  // ---------- css assets drawn here so no files are needed ----------
  {
    materials();
    const nine = (n, f) => {
      const c = G.canvas(12, 12);
      const x = c.getContext('2d');
      f(G.pen(x), x);
      const b = G.canvas(96, 96);
      const y = b.getContext('2d');
      y.imageSmoothingEnabled = false;
      y.drawImage(c, 0, 0, 96, 96);
      try {
        document.documentElement.style.setProperty('--9-' + n, `url(${b.toDataURL()})`);
      } catch (e) {}
    };
    const slab =
      (hi, face, lo, edge = '#07060b', groove) =>
      p => {
        p(1, 0, 10, 12, edge);
        p(0, 1, 12, 10, edge);
        p(1, 1, 10, 10, face);
        p(1, 1, 10, 1, hi);
        p(1, 1, 1, 9, hi);
        p(1, 10, 10, 1, lo);
        p(10, 2, 1, 9, lo);
        if (groove) {
          p(3, 3, 6, 6, groove[0]);
          p(3, 3, 6, 1, groove[1]);
          p(3, 3, 1, 6, groove[1]);
          p(4, 4, 5, 5, groove[2]);
        }
      };
    nine('panel', p => {
      slab('#5a5390', '#2c2650', '#15112a', '#07060b', ['#3f3869', '#0b0814', '#1a1532'])(p);
      p(2, 2, 1, 1, '#8a83bf');
      p(9, 2, 1, 1, '#8a83bf');
      p(2, 9, 1, 1, '#5a5390');
      p(9, 9, 1, 1, '#5a5390');
    });
    nine('btn', slab('#6a639f', '#37305f', '#1d1838'));
    nine('hot', slab('#ffd98a', '#a8431f', '#5a1f1e'));
    nine('go', slab('#ffc861', '#c4511f', '#6a2320'));
    nine('goh', slab('#fff0c0', '#e87428', '#8f3420'));
    nine('on', slab('#1d1838', '#6a3020', '#ff9a3c'));
    nine('off', slab('#2c2650', '#1f1a3a', '#15112a'));
    nine('page', slab('#fff0cc', '#ecd9ac', '#c0a472'));
    nine('in', slab('#07060b', '#0f0b1e', '#3f3869'));
  }
  G.on('boot', () => {
    if (G.state === 'menu' && !G.floor && !shared.cur) ui.show('title');
  });
}
