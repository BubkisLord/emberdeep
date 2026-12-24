// font.js — hand-drawn 7px pixel font. Canvas text with glyph/colour cache, and the same glyphs built into a real TrueType
// font at load ("EmberPixel") so DOM menus match the game exactly without any download.
'use strict';
{
  // Each block: first line = characters, then rows (7 above baseline + optional 2 below). '|' separates glyphs.
  const ART = [
    `
A|B|C|D|E|F|G|H|I|J|K|L|M
.###.|####.|.###.|####.|#####|#####|.###.|#...#|###|..###|#...#|#....|#...#
#...#|#...#|#...#|#...#|#....|#....|#...#|#...#|.#.|...#.|#..#.|#....|##.##
#...#|#...#|#....|#...#|#....|#....|#....|#...#|.#.|...#.|#.#..|#....|#.#.#
#####|####.|#....|#...#|####.|####.|#.###|#####|.#.|...#.|##...|#....|#.#.#
#...#|#...#|#....|#...#|#....|#....|#...#|#...#|.#.|...#.|#.#..|#....|#...#
#...#|#...#|#...#|#...#|#....|#....|#...#|#...#|.#.|#..#.|#..#.|#....|#...#
#...#|####.|.###.|####.|#####|#....|.###.|#...#|###|.##..|#...#|#####|#...#`,
    `
N|O|P|Q|R|S|T|U|V|W|X|Y|Z
#...#|.###.|####.|.###.|####.|.####|#####|#...#|#...#|#...#|#...#|#...#|#####
##..#|#...#|#...#|#...#|#...#|#....|..#..|#...#|#...#|#...#|#...#|#...#|....#
##..#|#...#|#...#|#...#|#...#|#....|..#..|#...#|#...#|#...#|.#.#.|.#.#.|...#.
#.#.#|#...#|####.|#...#|####.|.###.|..#..|#...#|#...#|#.#.#|..#..|..#..|..#..
#..##|#...#|#....|#.#.#|#.#..|....#|..#..|#...#|.#.#.|#.#.#|.#.#.|..#..|.#...
#..##|#...#|#....|#..#.|#..#.|....#|..#..|#...#|.#.#.|##.##|#...#|..#..|#....
#...#|.###.|#....|.##.#|#...#|####.|..#..|.###.|..#..|#...#|#...#|..#..|#####`,
    `
a|b|c|d|e|f|g|h|i|j|k|l|m
....|#...|....|...#|....|.##|....|#...|#|..#|#...|#.|.....
....|#...|....|...#|....|#..|....|#...|.|...|#...|#.|.....
.##.|###.|.###|.###|.##.|###|.###|###.|#|..#|#..#|#.|####.
...#|#..#|#...|#..#|#..#|#..|#..#|#..#|#|..#|#.#.|#.|#.#.#
.###|#..#|#...|#..#|####|#..|#..#|#..#|#|..#|##..|#.|#.#.#
#..#|#..#|#...|#..#|#...|#..|#..#|#..#|#|..#|#.#.|#.|#.#.#
.###|###.|.###|.###|.###|#..|.###|#..#|#|..#|#..#|.#|#.#.#
....|....|....|....|....|...|...#|....|.|..#|....|..|.....
....|....|....|....|....|...|.##.|....|.|##.|....|..|.....`,
    `
n|o|p|q|r|s|t|u|v|w|x|y|z
....|....|....|....|...|....|.#.|....|.....|.....|.....|....|....
....|....|....|....|...|....|.#.|....|.....|.....|.....|....|....
###.|.##.|###.|.###|#.#|.###|###|#..#|#...#|#...#|#...#|#..#|####
#..#|#..#|#..#|#..#|##.|#...|.#.|#..#|#...#|#.#.#|.#.#.|#..#|...#
#..#|#..#|#..#|#..#|#..|.##.|.#.|#..#|.#.#.|#.#.#|..#..|#..#|.##.
#..#|#..#|#..#|#..#|#..|...#|.#.|#..#|.#.#.|#.#.#|.#.#.|#..#|#...
#..#|.##.|###.|.###|#..|###.|..#|.###|..#..|.#.#.|#...#|.###|####
....|....|#...|...#|...|....|...|....|.....|.....|.....|...#|....
....|....|#...|...#|...|....|...|....|.....|.....|.....|.##.|....`,
    `
0|1|2|3|4|5|6|7|8|9|+|-|=
.###.|.#.|.###.|.###.|...#.|#####|.###.|#####|.###.|.###.|.....|...|....
#...#|##.|#...#|#...#|..##.|#....|#....|....#|#...#|#...#|..#..|...|....
#..##|.#.|....#|....#|.#.#.|####.|#....|...#.|#...#|#...#|..#..|...|####
#.#.#|.#.|...#.|..##.|#..#.|....#|####.|...#.|.###.|.####|#####|###|....
##..#|.#.|..#..|....#|#####|....#|#...#|..#..|#...#|....#|..#..|...|####
#...#|.#.|.#...|#...#|...#.|#...#|#...#|..#..|#...#|....#|..#..|...|....
.###.|###|#####|.###.|...#.|.###.|.###.|..#..|.###.|.###.|.....|...|....`,
    `
.|,|:|;|!|?|'|"|(|)|[|]|/|\\|<|>
.|..|.|..|#|.###.|#|#.#|.#|#.|##|##|...#|#...|...#|#...
.|..|.|..|#|#...#|#|#.#|#.|.#|#.|.#|...#|#...|..#.|.#..
.|..|#|.#|#|....#|.|...|#.|.#|#.|.#|..#.|.#..|.#..|..#.
.|..|.|..|#|...#.|.|...|#.|.#|#.|.#|..#.|.#..|#...|...#
.|..|.|..|#|..#..|.|...|#.|.#|#.|.#|.#..|..#.|.#..|..#.
.|.#|#|.#|.|.....|.|...|#.|.#|#.|.#|#...|...#|..#.|.#..
#|.#|.|.#|#|..#..|.|...|.#|#.|##|##|#...|...#|...#|#...
.|#.|.|#.|.|.....|.|...|..|..|..|..|....|....|....|....`,
    `
%|&|*|#|@|$|^|_|~|{|}|\`
##..#|.##..|.....|.#.#.|.###.|..#..|..#..|....|.....|..#|#..|#.
##..#|#..#.|#.#.#|.#.#.|#...#|.####|.#.#.|....|.....|.#.|.#.|.#
...#.|#..#.|.###.|#####|#.###|#.#..|#...#|....|.#...|.#.|.#.|..
..#..|.##..|#####|.#.#.|#.#.#|.###.|.....|....|#.#.#|#..|..#|..
.#...|#.#.#|.###.|#####|#.###|..#.#|.....|....|...#.|.#.|.#.|..
#..##|#..#.|#.#.#|.#.#.|#....|####.|.....|....|.....|.#.|.#.|..
#..##|.##.#|.....|.#.#.|.###.|..#..|.....|####|.....|..#|#..|..`,
    `
←|→|↑|↓|▶|◀|▲|▼|•|…|—|–|×|·|’|“|”|✓|♥|★|◆|♪
.....|.....|..#..|..#..|#...|...#|.......|.......|...|.....|.....|....|.....|.|#|#.#|#.#|......|.......|...#...|...#...|..##.
..#..|..#..|.###.|..#..|##..|..##|...#...|.......|...|.....|.....|....|.....|.|#|#.#|#.#|.....#|.##.##.|...#...|..###..|..#.#
.##..|..##.|#.#.#|..#..|###.|.###|..###..|#######|.#.|.....|.....|....|#...#|.|.|...|...|....#.|#######|#######|.#####.|..#..
#####|#####|..#..|..#..|####|####|.#####.|.#####.|###|.....|#####|####|.#.#.|#|.|...|...|#..#..|#######|.#####.|#######|..#..
.##..|..##.|..#..|#.#.#|###.|.###|#######|..###..|.#.|.....|.....|....|..#..|.|.|...|...|.##...|.#####.|..###..|.#####.|###..
..#..|..#..|..#..|.###.|##..|..##|.......|...#...|...|.....|.....|....|.#.#.|.|.|...|...|..#...|..###..|.##.##.|..###..|###..
.....|.....|..#..|..#..|#...|...#|.......|.......|...|#.#.#|.....|....|#...#|.|.|...|...|......|...#...|.#...#.|...#...|.#...`,
  ];
  const GL = {}; // char -> {w, rows:[strings]}
  for (const b of ART) {
    const L = b.replace(/^\n/, '').split('\n');
    let ch = L[0].split('|');
    const rows = L.slice(1).map(r => r.split('|'));
    ch.forEach((c, i) => {
      GL[c] = { w: rows[0][i].length, rows: rows.map(r => r[i] || '') };
    });
  }
  GL['|'] = { w: 1, rows: ['#', '#', '#', '#', '#', '#', '#', '#'] };
  GL[' '] = { w: 3, rows: [] };
  GL['\u2019'] = GL["'"];
  GL['\u2018'] = GL["'"];
  GL['\u201c'] = GL['\u201d'] = GL['"'];
  GL['−'] = GL['-'];
  // accented letters fall back to their base letter
  const gl = c => GL[c] || (GL[c] = GL[c.normalize('NFD')[0]] || GL['?']);
  G.glyphs = GL;
  // ---------- atlas per colour ----------
  // Glyph cells are (w+2)x11 with a baked 1px dark outline; letter spacing is 1px, so outlines never overlap neighbours' ink.
  const at = new Map();
  const pos = {};
  let PW = 1;
  for (const c in GL) {
    if (pos[c]) continue;
    pos[c] = PW;
    PW += GL[c].w + 2;
  }
  const dark = col => {
    const m = /^#([0-9a-f]{3,8})$/i.exec(col);
    if (!m) return false;
    let h = m[1];
    if (h.length < 6) h = h.replace(/./g, '$&$&');
    return (
      parseInt(h.slice(0, 2), 16) * 0.3 + parseInt(h.slice(2, 4), 16) * 0.6 + parseInt(h.slice(4, 6), 16) * 0.1 < 62
    );
  };
  let ink = null;
  function inkMask() {
    ink = G.canvas(PW, 11);
    const x = ink.getContext('2d');
    x.fillStyle = '#fff';
    for (const c in pos) {
      GL[c].rows.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) {
          if (r[i] === '#') x.fillRect(pos[c] + 1 + i, 1 + j, 1, 1);
        }
      });
    }
  }
  function atlas(col, plain) {
    const k = (plain ? '!' : '') + col;
    let a = at.get(k);
    if (a) return a;
    if (!ink) inkMask();
    if (at.size > 90) at.delete(at.keys().next().value);
    a = G.canvas(PW, 11);
    const x = a.getContext('2d');
    if (!plain && !dark(col)) {
      for (let j = -1; j < 2; j++) {
        for (let i = -1; i < 2; i++) {
          if (i || j) x.drawImage(ink, i, j);
        }
      }
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#0b0814';
      x.fillRect(0, 0, PW, 11);
      x.globalCompositeOperation = 'source-over';
    }
    const c = G.canvas(PW, 11);
    const y = c.getContext('2d');
    y.drawImage(ink, 0, 0);
    y.globalCompositeOperation = 'source-in';
    y.fillStyle = col;
    y.fillRect(0, 0, PW, 11);
    x.drawImage(c, 0, 0);
    at.set(k, a);
    return a;
  }
  const big = new Map();
  let ink2 = null;
  function bigAtlas(col, plain) {
    const k = (plain ? '!' : '') + col;
    let a = big.get(k);
    if (a) return a;
    if (!ink) inkMask();
    if (!ink2) ink2 = G.twice(ink);
    if (big.size > 40) big.delete(big.keys().next().value);
    a = G.canvas(PW * 2, 22);
    const x = a.getContext('2d');
    const put = (cl, D) => {
      const c = G.canvas(PW * 2, 22);
      const y = c.getContext('2d');
      for (const [i, j] of D) y.drawImage(ink2, i, j);
      y.globalCompositeOperation = 'source-in';
      y.fillStyle = cl;
      y.fillRect(0, 0, PW * 2, 22);
      x.drawImage(c, 0, 0);
    };
    if (!plain && !dark(col)) {
      put('#0b0814', [
        [-1, -1],
        [0, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
        [0, 2],
        [1, 2],
      ]);
    }
    put(col, [[0, 0]]);
    big.set(k, a);
    return a;
  }
  G.textW = (str, scale = 1) => {
    let w = 0;
    for (const c of String(str)) w += gl(c).w + 1;
    return Math.max(0, w - 1) * scale;
  };
  /** Draw text; y is the top of the capitals (7px tall, 2px descenders). align 'l'|'c'|'r'. plain=true omits the dark outline. */
  G.text = (ctx, str, x, y, col = '#fff', align = 'l', scale = 1, plain = false) => {
    str = String(str);
    const a = atlas(col, plain);
    if (align !== 'l') {
      const w = G.textW(str, scale);
      x -= align === 'c' ? w / 2 : w;
    }
    x = Math.round(x);
    y = Math.round(y);
    if (scale !== 1) ctx.imageSmoothingEnabled = false;
    const b2 = scale === 2 && ctx.pix ? bigAtlas(col, plain) : null; // double-size words on the game canvas are drawn with single pixels
    for (const c of str) {
      const g = gl(c);
      const k =
        pos[c] != null
          ? pos[c]
          : (pos[c] = Object.keys(pos).reduce((r, q) => (r != null ? r : GL[q] === g ? pos[q] : null), null));
      if (c !== ' ') {
        if (b2) {
          ctx.drawImage(b2, k * 2, 0, (g.w + 2) * 2, 22, x - 2, y - 2, (g.w + 2) * 2, 22);
        } else {
          ctx.drawImage(a, k, 0, g.w + 2, 11, x - scale, y - scale, (g.w + 2) * scale, 11 * scale);
        }
      }
      x += (g.w + 1) * scale;
    }
  };
  /** word wrap to pixel width → array of lines */
  G.textWrap = (str, w, scale = 1) => {
    const out = [];
    for (const para of String(str).split('\n')) {
      let l = '';
      for (const wd of para.split(' ')) {
        const t = l ? l + ' ' + wd : wd;
        if (l && G.textW(t, scale) > w) {
          out.push(l);
          l = wd;
        } else {
          l = t;
        }
      }
      out.push(l);
    }
    return out;
  };
  // ---------- TrueType builder ----------
  G.buildTTF = buildTTF;
  function buildTTF(GL = G.glyphs, FN = 'EmberPixel', U = 100, BL = 7) {
    const chars = Object.keys(GL)
      .filter(c => c.length === 1 && c.charCodeAt(0) >= 32)
      .sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0));
    const W = () => {
      const b = [];
      const o = {
        b,
        u8: v => (b.push(v & 255), o),
        u16: v => (b.push((v >> 8) & 255, v & 255), o),
        u32: v => (b.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255), o),
        str: s => {
          for (const c of s) b.push(c.charCodeAt(0));
          return o;
        },
        pad: () => {
          while (b.length % 4) b.push(0);
          return o;
        },
      };
      return o;
    };
    const glyf = W();
    const loca = [0];
    const adv = [600];
    let maxPt = 4;
    let maxCt = 1;
    loca.push(0); // glyph 0 = empty .notdef
    for (const c of chars) {
      const g = GL[c];
      const rects = [];
      g.rows.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) {
          if (r[i] === '#') {
            let n = 1;
            while (r[i + n] === '#') n++;
            const dn = g.rows[j + 1] || '';
            let solid = true;
            for (let q = 0; q < n; q++) {
              if (dn[i + q] !== '#') solid = false;
            }
            rects.push([i * U, (BL - 1 - j) * U - (solid ? 6 : 0), (i + n) * U, (BL - j) * U]);
            i += n;
          }
        }
      });
      if (g.rows.length > 12) {
        for (let i = 0; i < g.w; i++) {
          for (let j = 0; j < g.rows.length; j++) {
            if (g.rows[j][i] === '#') {
              let n = 1;
              while (g.rows[j + n] && g.rows[j + n][i] === '#') n++;
              if (n > 1) rects.push([i * U, (BL - j - n) * U, (i + 1) * U, (BL - j) * U]);
              j += n;
            }
          }
        }
      }
      // vertical neighbours overlap slightly so antialiasing never shows seams
      adv.push((g.w + 1) * U);
      if (!rects.length) {
        loca.push(glyf.b.length);
        continue;
      }
      const xs = rects.flatMap(r => [r[0], r[2]]);
      const ys = rects.flatMap(r => [r[1], r[3]]);
      glyf
        .u16(rects.length)
        .u16(Math.min(...xs))
        .u16(Math.min(...ys))
        .u16(Math.max(...xs))
        .u16(Math.max(...ys));
      rects.forEach((r, i) => glyf.u16(i * 4 + 3));
      glyf.u16(0);
      for (let i = 0; i < rects.length * 4; i++) glyf.u8(1);
      const px = [];
      const py = [];
      for (const [a, b, d, e] of rects) {
        px.push(a, a, d, d);
        py.push(b, e, e, b);
      }
      let q = 0;
      for (const v of px) {
        glyf.u16(v - q);
        q = v;
      }
      q = 0;
      for (const v of py) {
        glyf.u16(v - q);
        q = v;
      }
      glyf.pad();
      loca.push(glyf.b.length);
      maxPt = Math.max(maxPt, rects.length * 4);
      maxCt = Math.max(maxCt, rects.length);
    }
    const N = chars.length + 1;
    const segs = [];
    chars.forEach((c, i) => {
      const u = c.charCodeAt(0);
      const s = segs[segs.length - 1];
      if (s && s.e === u - 1) {
        s.e = u;
      } else {
        segs.push({ s: u, e: u, d: i + 1 - u });
      }
    });
    segs.push({ s: 0xffff, e: 0xffff, d: 1 });
    const sc = segs.length;
    const p2 = 2 ** Math.floor(Math.log2(sc));
    const cmap = W()
      .u16(0)
      .u16(1)
      .u16(3)
      .u16(1)
      .u32(12)
      .u16(4)
      .u16(16 + sc * 8)
      .u16(0)
      .u16(sc * 2)
      .u16(p2 * 2)
      .u16(Math.log2(p2))
      .u16(sc * 2 - p2 * 2);
    segs.forEach(s => cmap.u16(s.e));
    cmap.u16(0);
    segs.forEach(s => cmap.u16(s.s));
    segs.forEach(s => cmap.u16(s.d));
    segs.forEach(() => cmap.u16(0));
    const head = W()
      .u32(0x10000)
      .u32(0x10000)
      .u32(0)
      .u32(0x5f0f3cf5)
      .u16(3)
      .u16(1000)
      .u32(0)
      .u32(0)
      .u32(0)
      .u32(0)
      .u16(0)
      .u16(-200)
      .u16(800)
      .u16(800)
      .u16(0)
      .u16(8)
      .u16(2)
      .u16(1)
      .u16(0);
    const hhea = W()
      .u32(0x10000)
      .u16(800)
      .u16(-200)
      .u16(100)
      .u16(800)
      .u16(0)
      .u16(0)
      .u16(800)
      .u16(1)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(N);
    const hmtx = W();
    adv.forEach(a => hmtx.u16(a).u16(0));
    const lo = W();
    loca.forEach(v => lo.u32(v));
    const maxp = W()
      .u32(0x10000)
      .u16(N)
      .u16(maxPt)
      .u16(maxCt)
      .u16(0)
      .u16(0)
      .u16(1)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0)
      .u16(0);
    const nm = [
      [1, FN],
      [2, 'Regular'],
      [3, FN + ' 1'],
      [4, FN],
      [5, 'Version 1.0'],
      [6, FN],
    ];
    const name = W()
      .u16(0)
      .u16(nm.length)
      .u16(6 + nm.length * 12);
    let off = 0;
    for (const [id, s] of nm) {
      name
        .u16(3)
        .u16(1)
        .u16(0x409)
        .u16(id)
        .u16(s.length * 2)
        .u16(off);
      off += s.length * 2;
    }
    for (const [, s] of nm) {
      for (const c of s) name.u16(c.charCodeAt(0));
    }
    const post = W().u32(0x30000).u32(0).u16(-100).u16(80).u32(1).u32(0).u32(0).u32(0).u32(0);
    const os2 = W().u16(3).u16(550).u16(400).u16(5).u16(0);
    for (const v of [500, 500, 0, 100, 500, 500, 0, 350, 80, 300, 0]) os2.u16(v);
    for (let i = 0; i < 10; i++) os2.u8(0);
    os2
      .u32(1)
      .u32(0)
      .u32(0)
      .u32(0)
      .str('EMBR')
      .u16(64)
      .u16(32)
      .u16(0x2665)
      .u16(800)
      .u16(-200)
      .u16(100)
      .u16(800)
      .u16(200)
      .u32(1)
      .u32(0)
      .u16(500)
      .u16(700)
      .u16(0)
      .u16(32)
      .u16(1);
    const tabs = { 'OS/2': os2, cmap, glyf, head, hhea, hmtx, loca: lo, maxp, name, post };
    const keys = Object.keys(tabs).sort((a, b) => (a < b ? -1 : 1));
    const nT = keys.length;
    const e2 = 2 ** Math.floor(Math.log2(nT));
    const sum = b => {
      let s = 0;
      for (let i = 0; i < b.length; i += 4) {
        s = (s + (((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0)) >>> 0;
      }
      return s;
    };
    const out = W()
      .u32(0x10000)
      .u16(nT)
      .u16(e2 * 16)
      .u16(Math.log2(e2))
      .u16(nT * 16 - e2 * 16);
    let o = 12 + nT * 16;
    let headAt = 0;
    for (const k of keys) {
      const len = tabs[k].b.length;
      tabs[k].pad();
      if (k === 'head') headAt = o;
      out.str(k).u32(sum(tabs[k].b)).u32(o).u32(len);
      o += tabs[k].b.length;
    }
    let all = out.b;
    for (const k of keys) all = all.concat(tabs[k].b);
    const adj = (0xb1b0afba - sum(all)) >>> 0;
    for (let i = 0; i < 4; i++) all[headAt + 8 + i] = (adj >>> (24 - i * 8)) & 255;
    return new Uint8Array(all);
  }
  try {
    const ff = new FontFace('EmberPixel', buildTTF().buffer);
    document.fonts.add(ff);
    G.fontReady = ff.load().then(
      () => true,
      e => {
        console.warn('pixel font', e.message);
        return false;
      },
    );
  } catch (e) {
    G.fontReady = Promise.resolve(false);
  }
}
// ================= EmberWood (display) and EmberHand (chalk): drawn as pen strokes on a pixel grid =================
{
  // Each glyph is a list of strokes "x,y x,y …" separated by ';'. WOOD uses a wide chisel nib, HAND a round one with smoothed curves.
  const WOOD = {
    A: '0,11 2.5,0 4.5,0 7,11;1.5,7.4 5.5,7.4',
    B: '0,0 0,11;0,0 4.5,0 6,1.5 6,3.5 4.5,5 0,5;4.5,5 7,7 7,9 5,11 0,11',
    C: '7,2.4 5,0 2,0 0,2 0,9 2,11 5,11 7,8.6',
    D: '0,0 0,11;0,0 4,0 7,3 7,8 4,11 0,11',
    E: '6.4,0 0,0 0,11 6.8,11;0,5.3 4.6,5.3',
    F: '6.6,0 0,0 0,11;0,5.6 4.6,5.6',
    G: '7,2.4 5,0 2,0 0,2 0,9 2,11 5,11 7,9 7,6.2 4.4,6.2',
    H: '0,0 0,11;7,0 7,11;0,5.5 7,5.5',
    I: '0,0 3.4,0;1.7,0 1.7,11;0,11 3.4,11',
    J: '5.4,0 5.4,9 3.6,11 1.6,11 0,8.8',
    K: '0,0 0,11;7,0 1.6,6;2.6,5 7.4,11',
    L: '0,0 0,11 6.2,11',
    M: '0,11 0,0 5.8,7 11.6,0 11.6,11',
    N: '0,11 0,0 8.8,11 8.8,0',
    O: '2,0 5.2,0 7.2,2 7.2,9 5.2,11 2,11 0,9 0,2 2,0',
    P: '0,11 0,0 5,0 7,2 7,4.4 5,6.4 0,6.4',
    Q: '2,0 5.2,0 7.2,2 7.2,9 5.2,11 2,11 0,9 0,2 2,0;4.4,8 8,12.2',
    R: '0,11 0,0 5,0 7,2 7,4 5,6 0,6;3.4,6 7.4,11',
    S: '7,2.2 5.2,0 2,0 0,1.8 0,3.8 7,7 7,9.2 5,11 1.8,11 0,8.8',
    T: '0,0 8.4,0;4.2,0 4.2,11',
    U: '0,0 0,9 2,11 5.2,11 7.2,9 7.2,0',
    V: '0,0 3.7,11 7.4,0',
    W: '0,0 2.6,11 6.8,3 11,11 13.6,0',
    X: '0,0 7.4,11;7.4,0 0,11',
    Y: '0,0 4,5.8 8,0;4,5.8 4,11',
    Z: '0,0 7.2,0 0,11 7.4,11',
    0: '2,0 4.6,0 6.6,2 6.6,9 4.6,11 2,11 0,9 0,2 2,0',
    1: '0,2.6 2.6,0 2.6,11',
    2: '0,2.4 2,0 4.6,0 6.6,2 6.6,4 0,11 7,11',
    3: '0,0 6.4,0 3,4.6 6.6,7 6.6,9 4.6,11 2,11 0,9',
    4: '5.2,11 5.2,0 0,7.4 8,7.4',
    5: '6.6,0 0.4,0 0,5 4.6,4.6 6.6,6.6 6.6,9 4.6,11 0,11',
    6: '6,0 2,2 0,6 0,9 2,11 4.6,11 6.6,9 6.6,7.2 4.6,5.4 0,6.6',
    7: '0,0 7,0 2.6,11',
    8: '3.3,5 0.8,3.4 0.8,1.6 2.4,0 4.4,0 6,1.6 6,3.4 0,7.4 0,9.4 2,11 5,11 7,9.4 7,7.4 3.3,5',
    9: '1,11 4.6,9 6.6,5 6.6,2 4.6,0 2,0 0,2 0,4 2,5.8 6.6,4.4',
    '.': '0,11 0,11',
    ',': '1,10.8 0,13.4',
    '!': '0,0 0,6.4;0,11 0,11',
    '?': '0,2.2 2,0 4.6,0 6.4,2 6.4,4 3.2,6.4 3.2,7.2;3.2,11 3.2,11',
    '-': '0,6 4,6',
    '—': '0,6 8,6',
    "'": '0,0 0,2.4',
    '"': '0,0 0,2.4;4.6,0 4.6,2.4',
    ':': '0,3.4 0,3.4;0,9.6 0,9.6',
    '/': '5.4,0 0,11',
    '+': '0,6 6.4,6;3.2,2.8 3.2,9.2',
    '×': '0,3 5.6,9;5.6,3 0,9',
    '&': '7.4,11 1.4,3.4 1.4,1.4 3,0 4.6,1.4 4.6,3 0,7 0,9.4 2,11 4.4,11 7.4,7',
    '(': '2.4,0 0,3 0,8 2.4,11',
    ')': '0,0 2.4,3 2.4,8 0,11',
    '…': '0,11 0,11;5,11 5,11;10,11 10,11',
    '%': '0,0 0,2;7,0 0,11;7,9 7,11',
    '←': '8,6 0,6;3.4,2.4 0,6 3.4,9.6',
    '→': '0,6 8,6;4.6,2.4 8,6 4.6,9.6',
  };
  const HAND = {
    a: '5.4,8.2 3.5,7 1.1,8.5 .3,11 1.4,13.7 3.4,13.4 5.2,11 5.6,7.6;5.6,7.6 5.3,12 6.4,14',
    b: '.6,0 .3,13.5;.4,10 2,7.5 4.5,7.5 5.6,10.2 4.7,13.2 2.4,14 .4,12.8',
    c: '5,8.4 3.4,7 1.2,8 .3,11 1.2,13.5 3.2,14 5.2,12.6',
    d: '5.4,8.5 3.2,7.2 1,8.5 .3,11 1.3,13.6 3.4,13.6 5.2,11;5.9,0 5.3,11 6.3,14',
    e: '.5,11 5,9.8 4.3,7.5 2.5,7 .8,8.7 .3,11.3 1.5,13.7 3.3,14 5.3,12.5',
    f: '5,1.4 3.6,.2 2.3,1.6 1.9,6 1.7,14;0,7.3 4.3,6.7',
    g: '5.4,8.3 3.4,7 1.1,8.3 .4,10.8 1.6,13 3.6,12.8 5.3,10;5.6,7.3 5.5,15 4.3,18.4 2,18.9 .3,17.2',
    h: '.7,0 .3,14;.4,10.5 2.3,7.5 4.3,7.7 4.9,10 4.8,14',
    i: '.6,7 .4,12 1.2,14;.7,3.4 .8,3.7',
    j: '2.6,7 2.4,15 1.4,18.4 0,17.8;2.7,3.4 2.8,3.7',
    k: '.7,0 .3,14;4.8,7 .6,11;1.8,10 5,14',
    l: '.8,0 .4,12 1.4,14',
    m: '.4,7.2 .3,14;.4,10 2,7.4 3.4,8 3.6,14;3.6,10 5.3,7.4 6.9,8 7,14',
    n: '.4,7.2 .3,14;.4,10 2.3,7.4 4.3,7.9 4.8,10.5 4.8,14',
    o: '3,7 1,8.2 .3,11 1.3,13.5 3.2,14 5,12.3 5.3,9.5 4.2,7.4 2.7,7.1',
    p: '.6,7.2 .3,19;.4,10 2.2,7.4 4.5,7.6 5.5,10 4.7,13 2.5,13.8 .4,12.5',
    q: '5.3,8.3 3.2,7 1,8.4 .4,11 1.5,13.4 3.5,13.2 5.2,10.5;5.6,7.3 5.2,19;5.2,19 6.6,17.3',
    r: '.5,7.2 .3,14;.4,10.6 1.8,7.9 3.6,7.2 4.5,7.9',
    s: '4.5,8.2 2.8,7 .9,7.9 1,9.6 3.8,11 4.3,12.7 2.5,14 .2,13',
    t: '2,2.6 1.6,11.5 2.5,14 4.1,13.2;0,7.1 4.3,6.5',
    u: '.4,7.2 .4,11.5 1.6,13.9 3.4,13.4 4.8,10.5;4.9,7.2 4.8,12.3 5.9,14',
    v: '.3,7.2 2.4,14;2.4,14 5,7',
    w: '.3,7.2 1.8,13.9;1.8,13.9 3.7,8.4;3.7,8.4 5.4,13.9;5.4,13.9 7.4,7',
    x: '.3,7.3 5,14;4.8,7 .2,14',
    y: '.4,7.2 .8,11 2.4,12.8 4.5,10.5;5.3,7 4.6,14 3,18.5 .6,18.3',
    z: '.4,7.5 4.7,7.1;4.7,7.1 .3,13.8;.3,13.8 5.1,13.5',
    A: '0,14 3.2,.5;3.2,.5 6.3,14;1.2,9.3 5.4,8.8',
    B: '.7,.5 .4,14;.5,.8 3.8,.6 5,3 3.5,6.2 .6,6.8;2,6.7 5.5,8 5.6,12 3.2,14 .4,13.8',
    C: '6.2,2.8 4.3,.4 1.6,2 .3,7 1.4,12.4 4,14 6.4,11.8',
    D: '.7,.6 .4,13.9;.3,.8 4,1 6.4,5 6,10.5 3.5,13.6 .3,13.9',
    E: '5.5,.7 .7,.9;.7,.9 .4,13.8;.4,13.8 5.7,13.3;.6,7 4.5,6.6',
    F: '5.7,.7 .7,.9;.7,.9 .3,14;.6,7.1 4.4,6.7',
    G: '6.2,2.8 4.3,.4 1.6,2 .3,7 1.4,12.4 3.8,14 6.2,12 6.3,8.3;6.6,8.1 3.9,8.4',
    H: '.7,.4 .3,14;6.1,.3 5.8,14;.4,7.3 5.9,6.8',
    I: '.7,.4 .4,14',
    J: '4.1,.4 3.9,11 2.4,14 .3,12.2',
    K: '.7,.4 .3,14;5.9,.4 .5,8;2,6.6 6.3,14',
    L: '.7,.4 .3,13.8;.3,13.8 5.4,13.3',
    M: '.2,14 1,.6;1,.6 3.8,9;3.8,9 6.9,.5;6.9,.5 7.7,14',
    N: '.3,14 .6,.6;.6,.6 5.6,13.6;5.6,13.6 6,.3',
    O: '3.7,.5 1.2,2.6 .3,7.4 1.5,12.4 3.8,14 6.3,11.5 6.9,6.5 5.6,1.8 3.2,.4',
    P: '.7,.5 .4,14;.4,.9 4,.5 5.7,3 4.6,6.6 .6,7.7',
    Q: '3.7,.5 1.2,2.6 .3,7.4 1.5,12.4 3.8,14 6.3,11.5 6.9,6.5 5.6,1.8 3.2,.4;4.2,10.5 7.2,15',
    R: '.7,.5 .4,14;.4,.9 4,.5 5.7,3 4.6,6.4 .6,7.4;2.4,7.3 6.1,14',
    S: '5.6,2.4 3.6,.4 1,1.8 1.1,5 4.6,7.6 5.5,11 3.3,14 .1,12.1',
    T: '0,1 6.7,.5;3.4,.7 3,14',
    U: '.5,.4 .3,10 1.8,13.7 4.2,13.4 5.8,10 6,.3',
    V: '.2,.4 3,14;3,14 6.1,.3',
    W: '.2,.5 2,13.8;2,13.8 4.2,5;4.2,5 6.3,13.8;6.3,13.8 8.6,.3',
    X: '.2,.4 6,14;5.9,.4 0,14',
    Y: '.2,.4 3,6.8;6.1,.3 3,6.8;3,6.8 2.7,14',
    Z: '.3,1 5.7,.5;5.7,.5 .2,13.6;.2,13.6 6.1,13.2',
    0: '3,.5 .8,3 .3,7.5 1.5,13 3.3,14 5.2,10.5 5.4,5 4,1 2.6,.6',
    1: '.2,3 2.2,.5;2.2,.5 2,14',
    2: '.4,3 2.4,.5 4.9,2 4.2,6.5 .2,13.7;.2,13.7 5.7,13.3',
    3: '.5,1.6 3.2,.5 4.8,2.6 3.4,5.9 1.8,6.6;1.8,6.6 5,8.5 4.8,12.3 2.6,14 .1,12.5',
    4: '3.8,.5 .2,9.5;.2,9.5 5.9,9;4.2,6 3.9,14',
    5: '5.2,.7 1,.9;1,.9 .7,6;.7,6 3.6,5.6 5.3,8.5 4.5,12.6 2,14 .1,12.6',
    6: '4.6,.6 1.7,4 .4,9 1.4,13.3 3.6,13.9 5.2,11.4 4.3,8.2 2,8.3 .5,10.5',
    7: '.2,1 5.4,.6;5.4,.6 1.8,14;1.4,7.4 4.8,7',
    8: '4.9,2.4 3,.5 .9,2 1.4,5 4.3,7.9 5.2,11 3.3,14 .8,12.6 .8,9.4 4,5.8 4.9,2.4',
    9: '5,3.6 3.3,.6 1,1.8 .5,4.9 2,7.2 4.3,5.9 5.1,3;5.1,3 4.8,8.5 3.4,14',
    '.': '.4,13.3 .6,13.7',
    ',': '.9,13 .1,16',
    '!': '.7,.4 .4,9.5;.4,13.3 .5,13.7',
    '?': '.3,2.8 2.3,.4 4.5,2 3.9,5 2.1,7.5 2,9.8;1.9,13.3 2,13.7',
    "'": '.7,.3 .3,3',
    '"': '.7,.3 .4,3;2.9,.3 2.6,3',
    '-': '.2,9.2 3.7,8.8',
    '—': '0,9.2 8.4,8.7',
    ':': '.5,8.4 .6,8.8;.4,13.2 .5,13.6',
    ';': '.7,8.4 .8,8.8;.8,13 .1,16',
    '(': '2.4,-.4 .5,4 .5,11 2.6,16',
    ')': '.3,-.4 2.3,4 2.3,11 .2,16',
    '/': '4.4,0 .2,15',
    '&': '6.4,13.6 1.4,4 2.2,1 4,1.6 3.6,4.6 .5,9 .9,13 3.4,13.6 5.8,8.6',
    '+': '.2,9 5,8.7;2.7,6.4 2.5,11.4',
    '=': '.2,7.6 4.8,7.3;.2,10.6 4.8,10.3',
    '×': '.4,7.6 4.4,12.4;4.4,7.4 .3,12.4',
    '·': '.5,9 .7,9.2',
    '…': '.4,13.3 .6,13.7;3.4,13.3 3.6,13.7;6.4,13.3 6.6,13.7',
    '%': '1,1 .5,4;5.8,.6 .4,14;5.6,10.5 5.2,13.5',
    '✓': '.2,8.6 2.2,13.6;2.2,13.6 7.4,1.6',
    '✗': '.2,3 5.6,13;5.6,2.4 .2,13.4',
    '←': '8.4,8.8 .4,9;3.6,5.4 .4,9;.4,9 3.8,12.6',
    '→': '.2,9 8.2,8.7;5,5.2 8.2,8.7;8.2,8.7 4.8,12.4',
    '|': '.6,0 .4,15',
    '#': '1.6,2 1,13;4.4,2 3.8,13;0,5.5 5.6,5;-.2,10 5.2,9.6',
  };
  const alias = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '−': '-' };
  const parse = s => s.split(';').map(q => q.split(' ').map(p => p.split(',').map(Number)));
  const curve = P => {
    if (P.length < 3) return P;
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)];
      const b = P[i];
      const c = P[i + 1];
      const d = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < 6; k++) {
        const t = k / 6;
        const f = j =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        o.push([f(0), f(1)]);
      }
    }
    o.push(P[P.length - 1]);
    return o;
  };
  /** wood: 17px capitals cut with a 4×3 slanted chisel, then nicked. alt 0..2 give different cuts, heights and legs */
  function cut(ch, alt) {
    const R = G.rng('wood' + ch + alt);
    const P = parse(WOOD[ch]);
    const sy = 14 / 11;
    const dy = [0, 1, -1][alt];
    const H = 24;
    const W = Math.ceil(Math.max(...P.flat().map(p => p[0]))) + 5;
    const m = Array.from({ length: H }, () => new Uint8Array(W));
    const set = (x, y) => {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && y >= 0 && x < W && y < H) m[y][x] = 1;
    };
    const skew = alt === 1 ? 1 : 0;
    for (const L of P) {
      for (let i = 0; i < Math.max(1, L.length - 1); i++) {
        const a = L[i];
        const b = L[i + 1] || a;
        const n = Math.ceil(Math.hypot(b[0] - a[0], (b[1] - a[1]) * sy) * 3) + 1;
        for (let k = 0; k <= n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n;
          const y = (a[1] + ((b[1] - a[1]) * k) / n) * sy + 2 + dy;
          for (let j = 0; j < 3; j++) {
            for (let q = 0; q < 4; q++) set(x + q + (j === 0 ? skew : 0), y + j);
          }
        }
      }
    }
    const edge = [];
    for (let y = 1; y < H - 1; y++) {
      for (let x = 0; x < W; x++) {
        if (m[y][x] && (!m[y][x - 1] || !m[y][x + 1] || !m[y - 1][x] || !m[y + 1][x])) edge.push([x, y]);
      }
    }
    const corner = ([x, y]) => (!m[y][x - 1] || !m[y][x + 1]) && (!m[y - 1][x] || !m[y + 1][x]);
    for (const e of edge.filter(corner)) {
      if (R.f() < 0.5) m[e[1]][e[0]] = 0;
    } // clipped corners
    for (let i = 0; i < ('.-I!:'.includes(ch) ? 0 : 2 + alt); i++) {
      const [x, y] = edge[Math.floor(R.f() * edge.length)];
      if (!m[y]) continue;
      m[y][x] = 0;
      if (R.f() < 0.55) {
        const d = !m[y][x - 1] ? 1 : -1;
        if (m[y][x + d] && m[y][x + d * 2] && m[y][x + d * 3]) m[y][x + d] = 0;
      }
    } // chisel nicks
    return { w: W - 1, rows: m.map(r => [...r].map(v => (v ? '#' : '.')).join('')) };
  }
  /** hand: x-height 7, round pen, a little wobble */
  function write(ch, alt) {
    const R = G.rng('hand' + ch + alt);
    const P = parse(HAND[ch]);
    const H = 23;
    const W = Math.ceil(Math.max(...P.flat().map(p => p[0]))) + 3;
    const m = Array.from({ length: H }, () => new Uint8Array(W));
    const w0 = alt ? 0.35 : 0;
    for (const L0 of P) {
      const L = curve(L0.map(p => [p[0] + 1 + (R.f() - 0.5) * w0, p[1] + 2 + (R.f() - 0.5) * w0]));
      for (let i = 0; i < Math.max(1, L.length - 1); i++) {
        const a = L[i];
        const b = L[i + 1] || a;
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4) + 1;
        for (let k = 0; k <= n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n;
          const y = a[1] + ((b[1] - a[1]) * k) / n;
          for (let j = Math.floor(y - 1); j <= y + 1; j++) {
            for (let q = Math.floor(x - 1); q <= x + 1; q++) {
              if ((q - x) ** 2 + (j - y) ** 2 < 0.62 && m[j] && q >= 0 && q < W) m[j][q] = 1;
            }
          }
        }
      }
    }
    return { w: W - 1, rows: m.map(r => [...r].map(v => (v ? '#' : '.')).join('')) };
  }
  // ---------- canvas side ----------
  function face(src, make, alts, H, gap, space) {
    const g = {};
    const atl = new Map();
    let ink = null;
    let PW = 1;
    const get = (c, a) => {
      c = alias[c] || c;
      if (!src[c]) {
        const u = src === WOOD ? c.toUpperCase() : c;
        c = src[u] ? u : null;
      }
      if (!c) return null;
      const k = c + (a % alts);
      return g[k] || null;
    };
    const build = () => {
      for (const c in src) {
        for (let a = 0; a < alts; a++) {
          const q = (g[c + a] = make(c, a));
          q.x = PW;
          PW += q.w + 3;
        }
      }
      ink = G.canvas(PW, H + 2);
      const x = ink.getContext('2d');
      x.fillStyle = '#fff';
      for (const k in g) {
        g[k].rows.forEach((r, j) => {
          for (let i = 0; i < r.length; i++) {
            if (r[i] === '#') x.fillRect(g[k].x + 1 + i, 1 + j, 1, 1);
          }
        });
      }
    };
    const F = {
      get glyphs() {
        if (!ink) build();
        return g;
      },
      get,
      gap,
      space,
      H,
      build: () => {
        if (!ink) build();
      },
      atlas(col, out) {
        if (!ink) build();
        const k = col + (out || '');
        let a = atl.get(k);
        if (a) return a;
        if (atl.size > 24) atl.delete(atl.keys().next().value);
        a = G.canvas(PW, H + 2);
        const x = a.getContext('2d');
        if (out) {
          for (let j = -1; j < 2; j++) {
            for (let i = -1; i < 2; i++) x.drawImage(ink, i, j);
          }
          x.globalCompositeOperation = 'source-in';
          x.fillStyle = out;
          x.fillRect(0, 0, PW, H + 2);
          x.globalCompositeOperation = 'source-over';
        }
        const c = G.canvas(PW, H + 2);
        const y = c.getContext('2d');
        y.drawImage(ink, 0, 0);
        y.globalCompositeOperation = 'source-in';
        y.fillStyle = col;
        y.fillRect(0, 0, PW, H + 2);
        x.drawImage(c, 0, 0);
        atl.set(k, a);
        return a;
      },
      width(str, s = 1, tight = 0) {
        if (!ink) build();
        let w = 0;
        let i = 0;
        for (const c of String(str)) {
          const q = c === ' ' ? null : get(c, i);
          w += (q ? q.w : space) + gap - tight;
          i++;
        }
        return Math.max(0, w - gap + tight) * s;
      },
    };
    F.draw = (ctx, str, x, y, col, align = 'l', s = 1, o = {}) => {
      str = String(str);
      const a = F.atlas(col, o.plain ? '' : o.out || '#0b0814');
      if (align !== 'l') {
        const w = F.width(str, s);
        x -= align === 'c' ? w / 2 : w;
      }
      x = Math.round(x);
      y = Math.round(y);
      if (s !== 1) ctx.imageSmoothingEnabled = false;
      let i = o.i || 0;
      for (const c of str) {
        const q = c === ' ' ? null : get(c, i);
        if (q) {
          ctx.drawImage(
            a,
            q.x,
            0,
            q.w + 3,
            H + 2,
            x - s,
            y - s + Math.round(o.slope ? o.slope * (x - (o.x0 == null ? x : o.x0)) : 0),
            (q.w + 3) * s,
            (H + 2) * s,
          );
        }
        x += ((q ? q.w : space) + gap - (o.tight || 0)) * s;
        i++;
      }
    };
    return F;
  }
  /** G.wood / G.hand: {draw(ctx,str,x,y,col,align,scale,{plain,out,slope,x0,i}), width(str,scale)}. y is 2px above the capitals (wood capitals 17px tall, hand x-height 7px) */
  G.wood = face(WOOD, cut, 3, 24, 1, 5);
  G.hand = face(HAND, write, 2, 23, 1, 4);
  // ---------- DOM side: alternates live on lower case (cut 2) and U+E000+code (cut 3) ----------
  /** spells a string so that neighbouring letters use different cuts */
  G.woodText = s =>
    [...String(s)]
      .map((c, i) => {
        c = alias[c] || c;
        const u = c.toUpperCase();
        if (!WOOD[u]) return c;
        const a = (i + (s.length % 3)) % 3;
        return a === 0
          ? u
          : a === 1 && u !== u.toLowerCase()
            ? u.toLowerCase()
            : String.fromCharCode(0xe000 + (u.charCodeAt(0) % 0x800));
      })
      .join('');
  const wmap = () => {
    G.wood.build();
    const m = {};
    for (const c in WOOD) {
      const g = G.wood.glyphs;
      m[c] = g[c + 0];
      const lo = c.toLowerCase();
      if (lo !== c) m[lo] = g[c + 1];
      m[String.fromCharCode(0xe000 + (c.charCodeAt(0) % 0x800))] = g[c + 2];
    }
    m[' '] = { w: 5, rows: [] };
    return m;
  };
  const hmap = () => {
    G.hand.build();
    const m = {};
    for (const c in HAND) m[c] = G.hand.glyphs[c + 0];
    for (const a in alias) m[a] = m[alias[a]];
    m[' '] = { w: 4, rows: [] };
    return m;
  };
  const add = (name, map, base) => {
    try {
      const f = new FontFace(name, G.buildTTF(map(), name, 50, base).buffer);
      document.fonts.add(f);
      return f.load().then(
        () => true,
        e => {
          console.warn(name, e.message);
          return false;
        },
      );
    } catch (e) {
      return Promise.resolve(false);
    }
  };
  G.fontReady = Promise.all([G.fontReady, add('EmberWood', wmap, 19), add('EmberHand', hmap, 16)]).then(a =>
    a.every(Boolean),
  );
}
