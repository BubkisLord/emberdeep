// stubs.js — loaded LAST: placeholder content, only registered when the real module is missing, so each workstream can test alone.
'use strict';
{
  const pal = { a: '#e8c39e', b: '#4a7bd0', c: '#2a3a6a', d: '#fff' };
  if (!Object.keys(G.classes).length) {
    G.sprite('stubhero', {
      pal,
      frames: [
        '..aaaa..\n..aada..\n..aaaa..\n.bbbbbb.\n.bbbbbb.\n..cccc..\n..c..c..',
        '..aaaa..\n..aada..\n..aaaa..\n.bbbbbb.\n.bbbbbb.\n..cccc..\n.c....c.',
      ],
      oy: 8,
    });
    G.classes.stub = {
      name: 'Stub',
      stats: {},
      fire(p) {
        p.cd.fire = 0.22 / p.stats.rate;
        G.fire({ p, k: 'pbolt', x: p.x, y: p.y - 4, a: p.aim, s: 260, dmg: 8 });
        G.sfx('shoot', p.x, p.y);
      },
      a1: {
        name: 'Slam',
        cd: 4,
        use(p) {
          G.strike({ team: 'p', pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 46, dmg: 25, kb: 160, delay: 0.1 });
        },
      },
      a2: {
        name: 'Mend',
        cd: 9,
        use(p) {
          G.strike({
            team: 'a',
            pid: p.id,
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: 40,
            heal: 1,
            tick: 1.5,
            active: 4,
            style: 'holy',
          });
        },
      },
      ult: {
        name: 'Beam',
        use(p) {
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'line',
            x: p.x,
            y: p.y,
            len: 240,
            w: 18,
            ang: p.aim,
            active: 2,
            tick: 0.15,
            dmg: 14,
            style: 'beam',
            follow: 'p' + p.id,
            followAim: 1,
            isUlt: 1,
          });
        },
      },
    };
  }
  const BK = (id, r, cols, o = {}) => {
    if (G.bulletKinds[id]) return;
    const R = Math.ceil(r) + 1;
    G.paint(
      'bk_' + id,
      R * 2,
      R * 2,
      2,
      (px, f) => {
        px.disc(R, R, r + 1, '#1a0a14');
        px.disc(R, R, r + (f ? 0 : 0.3), cols[0]);
        px.disc(R, R, r * 0.65, cols[1]);
        px.disc(R, R, r * 0.35, '#fff');
      },
      { outline: false },
    );
    G.bulletKinds[id] = { sprite: 'bk_' + id, r: r * 0.75, ...o };
  };
  // shared kinds everyone may use (enemy: warm/hot colours; player kinds start with p and are cool/dim)
  BK('orb', 4, ['#ff3a6a', '#ffb0c0']);
  BK('tiny', 2.5, ['#ff6a3a', '#ffe0a0']);
  BK('big', 7, ['#d03aff', '#f0b0ff']);
  BK('huge', 11, ['#ff3a3a', '#ffc090']);
  BK('gold', 4, ['#ffb52a', '#fff0b0']);
  BK('blue', 4, ['#3a8aff', '#c0e4ff']);
  BK('green', 4, ['#5ad03a', '#e0ffb0']);
  BK('violet', 4, ['#8a3aff', '#dcc0ff']);
  BK('ice', 3.5, ['#4ad8ff', '#e6fbff']);
  const nd = (id, c0, c1) => {
    if (G.bulletKinds[id]) return;
    G.paint(
      'bk_' + id,
      13,
      7,
      1,
      px => {
        px(0, 2, 12, 3, '#1a0a14');
        px(1, 1, 10, 5, '#1a0a14');
        px(1, 2, 11, 3, c0);
        px(3, 3, 9, 1, '#fff');
        px(2, 2, 8, 1, c1);
      },
      { outline: false },
    );
    G.bulletKinds[id] = { sprite: 'bk_' + id, r: 2.5, orient: true };
  };
  nd('needle', '#ff3a6a', '#ffb0c0');
  nd('shard', '#4ad8ff', '#e6fbff');
  nd('pbolt', '#4aa8d8', '#b0e8ff');
  if (!Object.keys(G.enemies).length) {
    G.paint('stubmob', 14, 14, 2, (px, f) => {
      px.disc(7, 7 + f, 6, '#7a4ab0');
      px(4, 5 + f, 2, 3, '#fff');
      px(8, 5 + f, 2, 3, '#fff');
    });
    G.enemies.stub = {
      name: 'Blob',
      floor: 1,
      hp: 24,
      speed: 38,
      r: 7,
      cost: 1,
      sprite: 'stubmob',
      color: '#7a4ab0',
      *brain(e) {
        for (let t = 0; t < 1.5; t += G.DT) {
          G.ai.chase(e, G.DT);
          yield 0;
        }
        G.shoot({ k: 'orb', x: e.x, y: e.y, a: G.ai.aim(e), s: 80, sfx: 'eshoot' });
        yield 0.4;
      },
    };
  }
  if (!Object.keys(G.themes).length) {
    G.paint(
      'st_floor',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#3a3648');
        px(0, 0, 16, 1, '#444056');
        px(0, 0, 1, 16, '#444056');
        if (f) px(4 + f * 3, 6, 2, 1, '#2e2a3a');
      },
      { outline: false, ox: 0, oy: 0 },
    );
    G.paint('st_top', 16, 16, 1, px => px(0, 0, 16, 16, '#1c1828'), { outline: false, ox: 0, oy: 0 });
    G.paint(
      'st_face',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#5a5470');
        for (let j = 0; j < 4; j++) {
          px(0, j * 4 + 3, 16, 1, '#3a3650');
          px((j % 2) * 8, j * 4, 1, 4, '#3a3650');
        }
      },
      { outline: false, ox: 0, oy: 0 },
    );
    for (let n = 1; n <= 4; n++) {
      G.themes['stub' + n] = {
        id: 'stub' + n,
        name: 'Stub Halls ' + n,
        floor: n,
        dark: 0.4,
        tiles: { floor: 'st_floor', wallTop: 'st_top', wallFace: 'st_face' },
        enemies: Object.keys(G.enemies),
        boss: null,
      };
    }
  }
  if (!G.generateFloor) {
    G.generateFloor = ({ n, theme }) => {
      const w = 90;
      const h = 30;
      const tiles = new Uint8Array(w * h);
      const roomAt = new Int16Array(w * h).fill(-1);
      const rooms = [];
      const R = (x, y, rw, rh, type) => {
        const r = { id: rooms.length, type, x, y, w: rw, h: rh, doors: [], state: 'idle', data: {} };
        rooms.push(r);
        for (let j = y - 2; j <= y + rh; j++) {
          for (let i = x - 1; i <= x + rw; i++) {
            const k = j * w + i;
            const inn = i >= x && i < x + rw && j >= y && j < y + rh;
            tiles[k] = inn ? 1 : 2;
            if (inn) roomAt[k] = r.id;
          }
        }
      };
      R(4, 6, 20, 14, 'start');
      R(32, 5, 24, 16, 'combat');
      R(64, 6, 20, 14, 'combat');
      for (const [a, b] of [
        [24, 32],
        [56, 64],
      ]) {
        for (let x = a; x < b; x++) {
          for (let y = 10; y < 14; y++) {
            if (!tiles[y * w + x] || y > 11) tiles[y * w + x] = y === 10 || y === 13 || y === 9 ? 2 : 1;
          }
          tiles[11 * w + x] = 1;
          tiles[10 * w + x] = 2;
          tiles[9 * w + x] = 2;
          tiles[12 * w + x] = 1;
          tiles[13 * w + x] = 2;
        }
      }
      return { n, theme, w, h, tiles, meta: new Uint8Array(w * h), roomAt, rooms, start: 0 };
    };
    G.updateRooms = () => {
      for (const p of G.alive()) {
        const r = G.roomAt(p.x, p.y);
        if (r && r.type === 'combat' && r.state === 'idle') {
          r.state = 'active';
          for (let i = 0; i < 6; i++) {
            const s = G.freeSpot(r);
            G.spawnEnemy(G.R.pick(G.floor.theme.enemies), s.x, s.y);
          }
        }
      }
    };
  }
}
