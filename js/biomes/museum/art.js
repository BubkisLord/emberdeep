// The Specimen Hall — bullets, props and the colours the other files share.
'use strict';
{
  const { sin } = Math;
  const kit = G.kits.floor5;
  const { kind, prop, paint, TILE } = kit;
  const shared = (G.kits.museum = {});

  // ====================================================================== THE SPECIMEN HALL — a museum that kept collecting after its curators died

  const N = {
    k: '#120a08',
    wd: '#4a2a1a',
    wl: '#7a4a2c',
    br: '#c49a44',
    bl: '#f0d07a',
    gl: '#9cc4c8',
    gw: '#e4f6f2',
    f1: '#3a4410',
    f2: '#8c9a2e',
    f3: '#c8d466',
    pin: '#d8283a',
    bone: '#d8ccae',
    vel: '#7a2236',
    eye: '#ffb02a',
  };
  kind(
    'museum_pin',
    13,
    5,
    1,
    px => {
      px(0, 2, 10, 1, '#d8dce4');
      px(1, 1, 8, 1, '#9aa0ac');
      px(9, 1, 3, 3, N.pin);
      px(10, 1, 1, 1, '#ff9a9a');
    },
    { r: 2.4, orient: true },
  );
  kind(
    'museum_shard',
    9,
    5,
    2,
    (px, f) => {
      px(0, 2, 7, 1, N.gl);
      px(2, 1, 5, 1, f ? N.gw : '#5a7e88');
      px(6, 2, 3, 1, N.gw);
    },
    { r: 2.2, orient: true, fps: 12 },
  );
  kind(
    'museum_drop',
    7,
    7,
    2,
    (px, f) => {
      px.disc(3.5, 3.5, 3, N.f1);
      px.disc(3.2, 3.2, 2.2, N.f2);
      px(2, 2, 1, 1, f ? '#fff' : N.f3);
    },
    { r: 2.6, fps: 6 },
  );
  paint('museum_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#080506'), TILE);
  // ---------- props
  prop('museum_jarp', {
    sprite: 'museum_jarp',
    hp: 2,
    fps: 2,
    light: 18,
    cols: [N.f2, N.f3, N.gl],
    sfx: 'shatter',
    over: (c, q) => G.glow(c, q.dx, q.dy - 6, 12, N.f3, 0.08 + 0.04 * sin(q.t * 2)),
  });
  prop('museum_dome', { sprite: 'museum_dome', hp: 1, cols: [N.gl, N.bone, N.gw], sfx: 'shatter' });
  prop('museum_crate', { sprite: 'museum_crate', hp: 2, cols: [N.wl, N.wd] });

  // used by the other files of this group
  Object.assign(shared, { N });
}
