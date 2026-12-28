// The Sleeping Court — bullets, props and the colours the other files share.
'use strict';
{
  const { sin } = Math;
  const kit = G.kits.floor6;
  const { kind, prop, paint, TILE } = kit;
  const shared = (G.kits.court = {});

  // ====================================================================== THE SLEEPING COURT — a palace that fell asleep at its own feast and never woke

  const N = {
    k: '#100a10',
    vel: '#5a1a3a',
    vl: '#8a2a5a',
    gd: '#c49a44',
    gl: '#f0d07a',
    du: '#8a7e74',
    dl: '#d8ccbc',
    sh: '#ece4d4',
    wax: '#f0e0b0',
    fl: '#ffb040',
    eye: '#ffb02a',
    pale: '#c8b8b0',
    st: '#4a4458',
    sl: '#8a84a0',
    milk: '#cfe0f0',
  };
  kind(
    'court_pin',
    11,
    3,
    1,
    px => {
      px(0, 1, 8, 1, N.gd);
      px(1, 0, 6, 1, N.gl);
      px(8, 0, 3, 3, N.vl);
    },
    { r: 2.2, orient: true },
  );
  kind(
    'court_plate',
    9,
    9,
    4,
    (px, f) => {
      const w = [4, 2, 4, 1][f];
      px.ell(4.5, 4.5, w, 4, N.sh);
      px.ell(4.5, 4.5, Math.max(1, w - 1.5), 2.5, '#fff');
      px(4, 4, 1, 1, N.gd);
    },
    { r: 4, fps: 16 },
  );
  kind(
    'court_wax',
    5,
    5,
    2,
    (px, f) => {
      px.disc(2.5, 2.5, 2, N.wax);
      px(1 + f, 1, 1, 1, '#fff');
    },
    { r: 2, fps: 6 },
  );
  kind(
    'court_bead',
    5,
    5,
    2,
    (px, f) => {
      px.disc(2.5, 2.5, 2.2, f ? N.milk : '#f0a0c0');
      px(1, 1, 1, 1, '#fff');
    },
    { r: 2.3, fps: 8 },
  );
  paint('court_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#07050a'), TILE);
  // ---------- props
  prop('court_cand', {
    sprite: 'court_cand',
    hp: 2,
    fps: 4,
    light: 26,
    cols: [N.gd, N.wax, N.fl],
    sfx: 'clink',
    over: (c, q) => G.glow(c, q.dx, q.dy - 18, 16, N.fl, 0.12 + 0.05 * sin(q.t * 7)),
  });
  prop('court_chair', { sprite: 'court_chair', hp: 2, cols: [N.vel, N.gd, N.vl] });
  prop('court_vase', { sprite: 'court_vase', hp: 1, cols: [N.milk, N.sl, N.gd], sfx: 'shatter' });

  // used by the other files of this group
  Object.assign(shared, { N });
}
