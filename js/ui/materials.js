// Interface — what every menu is made of, painted once at load; shared pieces.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, clamp, DIFF, calm, shards, rgb, BAY, vn, dom, h, btn, pic, draw } = shared;

  // ================= materials: everything a menu is made of, painted once at load =================
  const wt = s => h('span.wt', { 'aria-hidden': 'true' }, G.woodText(String(s).toUpperCase()));
  const rot = (k, lo = -4, hi = 3) => (lo + ((G.hash('r' + k) % 1000) / 1000) * (hi - lo)).toFixed(2) + 'deg';
  /** ragged outline for paper, as a clip-path */
  const torn = (seed, a = 3, n = 9) => {
    const R = G.rng('torn' + seed);
    const P = [];
    const j = () => (R.f() * a).toFixed(1) + 'px';
    const far = () => 'calc(100% - ' + j() + ')';
    for (let i = 0; i <= n; i++) P.push(((i / n) * 100).toFixed(1) + '% ' + j());
    for (let i = 1; i <= n; i++) P.push(far() + ' ' + ((i / n) * 100).toFixed(1) + '%');
    for (let i = n - 1; i >= 0; i--) P.push(((i / n) * 100).toFixed(1) + '% ' + far());
    for (let i = n - 1; i > 0; i--) P.push(j() + ' ' + ((i / n) * 100).toFixed(1) + '%');
    return 'clip-path:polygon(' + P.join(',') + ')';
  };
  const scrap = (k, cls, ...ch) =>
    h(
      'div.scrapw',
      { style: `--r:${rot(k, -1.6, 1.2)}` },
      h('div.scrap' + (cls ? '.' + cls : ''), { style: torn(k) }, ch),
    );
  function materials() {
    const put = (n, w, hh, fn) => {
      const c = G.canvas(w, hh);
      const x = c.getContext('2d');
      fn(G.pen(x), x, w, hh);
      try {
        document.documentElement.style.setProperty('--tx-' + n, `url(${c.toDataURL()})`);
      } catch (e) {}
      return c;
    };
    const R = G.rng('mats');
    const hx3 = a => a.map(rgb);
    const field = (n, w, hh, cols, f) =>
      put(n, w, hh, (p, x) => {
        const im = x.createImageData(w, hh);
        const C3 = hx3(cols);
        for (let y = 0; y < hh; y++) {
          for (let X = 0; X < w; X++) {
            const v = clamp(Math.floor(f(X, y) * (cols.length - 1) + BAY[(y & 3) * 4 + (X & 3)]), 0, cols.length - 1);
            const c = C3[v];
            const k = (y * w + X) * 4;
            im.data[k] = c[0];
            im.data[k + 1] = c[1];
            im.data[k + 2] = c[2];
            im.data[k + 3] = 255;
          }
        }
        x.putImageData(im, 0, 0);
      });
    const wrapN = (X, Y, w, hh, sx, sy, s) => {
      const a = X / w;
      const b = Y / hh;
      return G.lerp(
        G.lerp(vn(X / sx, Y / sy, s), vn((X - w) / sx + 99, Y / sy, s), a > 0.8 ? (a - 0.8) * 5 : 0),
        vn(X / sx, (Y - hh) / sy + 99, s),
        b > 0.8 ? (b - 0.8) * 5 : 0,
      );
    };
    field(
      'paper',
      220,
      200,
      ['#c2a97c', '#d2bc8e', '#dfcb9f', '#e8d7ae', '#eedfba'],
      (x, y) =>
        0.66 +
        (wrapN(x, y, 220, 200, 37, 23, 3) - 0.5) * 0.42 +
        (wrapN(x, y, 220, 200, 3, 2, 5) - 0.5) * 0.3 -
        (wrapN(x, y, 220, 200, 41, 31, 9) > 0.86 ? 0.22 : 0),
    );
    field('wood', 192, 96, ['#120b12', '#1d1219', '#2a1a20', '#3a2427', '#4c302e'], (x, y) => {
      const row = Math.floor(y / 24);
      const ly = y % 24;
      const jt = (x + row * 71) % 96;
      return ly === 0 || jt < 1
        ? 0
        : ly === 1
          ? 0.8
          : 0.42 +
            (vn(x / 26, y / 2.2, row + 3) - 0.5) * 0.75 +
            (vn(row * 7, Math.floor((x + row * 71) / 96) * 5, 8) - 0.5) * 0.3;
    });
    field('brass', 96, 96, ['#5a3a1c', '#8a6428', '#b98c36', '#d9ae4e', '#f6dc8c'], (x, y) => {
      const d = (x + y) % 96;
      return (
        0.5 +
        (d > 30 && d < 42 ? 0.3 : d > 48 && d < 52 ? 0.2 : 0) +
        (wrapN(x, y, 96, 96, 17, 15, 2) - 0.5) * 0.4 -
        (vn(x / 7, y / 5, 4) > 0.88 ? 0.3 : 0)
      );
    });
    field(
      'slate',
      128,
      128,
      ['#0d0d18', '#141524', '#1c1e30', '#272a40', '#343850'],
      (x, y) => 0.36 + (wrapN(x, y, 128, 128, 34, 21, 6) - 0.5) * 0.4 + (wrapN(x, y, 128, 128, 4, 3, 7) - 0.5) * 0.25,
    );
    const brush = (cols, seed) => (p, x, w, hh) => {
      for (let y = 0; y < hh; y++) {
        const e = Math.sin(((y + 0.5) / hh) * 3.14);
        const a = Math.round((1 - e) * w * 0.09 + vn(y / 2.4, seed, 3) * w * 0.07);
        const b = Math.round(w - (1 - e) * w * 0.1 - vn(y / 2, seed, 4) * w * 0.13);
        if (vn(y / 1.3, seed, 11) > 0.9 && y > 2) continue;
        for (let X = a; X < b; X++) {
          const v = vn(X / 22, y / 1.6, seed) + (X / w) * 0.22;
          const dry = X > w * 0.62 && vn(X / 15, y / 1.1, seed + 5) > 0.92 - (X / w - 0.62) * 1.1;
          if (dry || (y < 1 && v > 0.5)) continue;
          p(
            X,
            y,
            1,
            1,
            cols[clamp(Math.floor(v * cols.length + (BAY[(y & 3) * 4 + (X & 3)] - 0.5)), 0, cols.length - 1)],
          );
        }
      }
    };
    put('brush', 200, 26, brush(['#7f2c20', '#b8481f', '#e0651f', '#f58a2c', '#ffc861'], 21));
    put('slab', 260, 60, brush(['#fff', '#fff', '#fff', '#fff'], 33));
    put('smear', 200, 22, brush(['#2a1620', '#3a2028', '#50281f'], 44));
    put('ring', 120, 44, p => {
      for (let t = -0.3; t < 6.5; t += 0.012) {
        const q = 1 + (t > 5.9 ? 0.09 : 0) + Math.sin(t * 2.3) * 0.03;
        const x = 60 + Math.cos(t - 2) * 55 * q;
        const y = 22 + Math.sin(t - 2) * 18.5 * q;
        p(x, y, 2, 2, t % 0.5 < 0.34 || t > 1 ? '#c4431f' : '#8a2a1c');
      }
    });
    put('tape', 48, 18, p => {
      for (let y = 0; y < 18; y++) {
        p(
          [1, 0, 2, 1, 0][y % 5],
          y,
          46 - [0, 2, 1, 0, 1][y % 5],
          1,
          y % 7 === 3 ? 'rgba(214,190,130,.62)' : 'rgba(232,210,150,.58)',
        );
      }
    });
    put('stain', 90, 90, p => {
      for (let t = 0; t < 6.3; t += 0.01) {
        const q = vn(t * 2, 1, 71);
        const r0 = 38 + q * 2;
        if (vn(t * 3, 4, 72) > 0.3) {
          p(45 + Math.cos(t) * r0, 45 + Math.sin(t) * r0, 1 + (q > 0.5), 1, 'rgba(120,70,40,.42)');
        }
        if (vn(t * 5, 6, 73) > 0.72) {
          p(45 + Math.cos(t) * (r0 - 3), 45 + Math.sin(t) * (r0 - 3), 2, 1, 'rgba(120,70,40,.25)');
        }
      }
    });
    put('nail', 12, 12, p => {
      p.disc(6, 7, 4, 'rgba(0,0,0,.5)');
      p.disc(6, 5, 4, '#3a3444');
      p.disc(6, 5, 3, '#8a8296');
      p(4, 3, 2, 2, '#d8d0e0');
    });
    put('canring', 50, 50, p => {
      for (let t = 0; t < 6.283; t += 0.01) {
        const g = Math.floor((t * 8) / 3.1416) % 2;
        const r = 22 + Math.sin(t * 8) * 1.2;
        if (!g) {
          p(25 + Math.cos(t) * r - 1.5, 25 + Math.sin(t) * r - 1.5, 4, 4, '#07060b');
        }
      }
      for (let t = 0; t < 6.283; t += 0.01) {
        const g = Math.floor((t * 8) / 3.1416) % 2;
        const r = 22 + Math.sin(t * 8) * 1.2;
        if (!g) p(25 + Math.cos(t) * r - 0.5, 25 + Math.sin(t) * r - 0.5, 2, 2, '#ffe2a0');
      }
    });
    put('pick', 58, 52, p => {
      for (const [c1, q] of [
        ['#07060b', 1],
        ['#fff6e4', 0],
      ]) {
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          const X = i ? 56 : 1;
          const Y = j ? 50 : 1;
          const s = i ? -1 : 1;
          const z = j ? -1 : 1;
          for (let k = 0; k < 11; k++) {
            p(X + s * k - q, Y - q, 1 + q * 2, 2 + q, c1);
            p(X - q, Y + z * k - q, 2 + q, 1 + q * 2, c1);
          }
        }
      }
    });
    put('lock', 14, 16, p => {
      p(3, 1, 8, 8, '#07060b');
      p(4, 2, 6, 6, '#a79fc0');
      p(5, 4, 4, 5, '#07060b');
      p(1, 6, 12, 10, '#07060b');
      p(2, 7, 10, 8, '#8a6428');
      p(2, 7, 10, 2, '#d9ae4e');
      p(6, 10, 2, 3, '#2a1620');
    });
    put('pin', 12, 14, p => {
      p(5, 8, 2, 5, '#5a5068');
      p.disc(6, 5, 4, '#6a1c22');
      p.disc(6, 5, 3, '#c4431f');
      p(4, 3, 2, 1, '#ffb08a');
    });
    put('jar', 34, 40, p => {
      p(8, 1, 18, 5, '#6a4430');
      p(8, 1, 18, 1, '#a8744a');
      p(9, 5, 16, 1, '#3a2228');
      p(6, 6, 22, 2, '#5a6a88');
      p(3, 9, 28, 29, '#0b0f1e');
      p(2, 11, 30, 25, '#0b0f1e');
      p(4, 9, 26, 1, '#6a7a9c');
      p(2, 12, 1, 23, '#4a5878');
      p(31, 12, 1, 23, '#2c3650');
      p(4, 38, 26, 1, '#38445f');
      p(5, 13, 2, 14, 'rgba(190,214,240,.5)');
      p(5, 29, 2, 3, 'rgba(190,214,240,.35)');
      p(4, 31, 26, 6, 'rgba(120,150,110,.16)');
    });
    put('log', 44, 44, p => {
      p.disc(22, 23, 21, '#0b0711');
      p.disc(22, 22, 20, '#3a2222');
      p.disc(22, 22, 18, '#8a5a38');
      p.disc(22, 22, 15, '#a8744a');
      p.disc(22, 22, 13, '#8a5a38');
      p.disc(22, 22, 12, '#b98452');
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39;
        const r = 16 + (i % 3);
        p(22 + Math.cos(a) * r, 22 + Math.sin(a) * r, 2, 1, '#5a3628');
      }
    });
    put('loglit', 44, 44, p => {
      p.disc(22, 23, 21, '#0b0711');
      p.disc(22, 22, 20, '#50191f');
      p.disc(22, 22, 18, '#b8481f');
      p.disc(22, 22, 15, '#ee7d2a');
      p.disc(22, 22, 13, '#c4511f');
      p.disc(22, 22, 12, '#f5a04a');
      for (let i = 0; i < 18; i++) {
        const a = i * 2.39;
        const r = 15 + (i % 4);
        p(22 + Math.cos(a) * r, 22 + Math.sin(a) * r, 2, 1, '#ffd98a');
      }
    });
    put('grate', 240, 260, (p, x, w, hh) => {
      p(0, 0, w, hh, '#0a0710');
      const br = (a, b, c1, d, i) => {
        const q = vn(i * 3.1, 2, 81);
        p(a, b, c1, d, '#0b0711');
        p(a, b, c1 - 1, d - 1, q > 0.6 ? '#4a3234' : q > 0.3 ? '#3c282c' : '#30202a');
        p(a, b, c1 - 1, 1, '#7a5244');
      };
      let i = 0;
      for (let y = 0; y < hh; y += 15) {
        for (const s of [0, w - 24]) br(s, y, 24, 15, i++);
      }
      for (let a = 0; a < 15; a++) {
        const t = (Math.PI * (a + 0.5)) / 15;
        const X = w / 2 - Math.cos(t) * 106;
        const Y = 44 - Math.sin(t) * 38;
        br(X - 13, Y - 10, 26, 20, i++);
      }
      for (let y = 0; y < hh; y++) {
        for (let X = 24; X < w - 24; X += 1) {
          const k = Math.max(0, (y - hh * 0.35) / (hh * 0.65)) * (1 - Math.abs(X - w / 2) / 150) * 0.62;
          if (k > BAY[(y & 3) * 4 + (X & 3)] && y > 40) p(X, y, 1, 1, k > 0.45 ? '#6a2a1c' : '#3a1618');
        }
      }
      for (let X = 32; X < w - 24; X += 22) {
        p(X, hh - 30, 5, 30, '#1a1622');
        p(X, hh - 30, 1, 30, '#4a4458');
      }
      p(24, hh - 34, w - 48, 6, '#2a2434');
      p(24, hh - 34, w - 48, 1, '#6a6078');
    });
    // three matches: unlit, lit, roaring
    G.paint(
      'u_match',
      26,
      34,
      3,
      (p, f) => {
        p.line(8, 32, 15, 14, '#c9a878', 2);
        p.line(9, 32, 16, 14, '#8a6a48', 1);
        if (f === 0) {
          p.ell(16, 11, 2.4, 3.4, '#7a2430');
          p(15, 9, 1, 2, '#b8485a');
        } else {
          p.ell(16, 12, 2, 3, '#1c1218');
          const s = f === 1 ? 1 : 1.75;
          const b = 13;
          p.ell(16, b - 4 * s, 3 * s, 5.4 * s, '#b8481f');
          p.ell(16, b - 3 * s, 2.3 * s, 4 * s, '#ee7d2a');
          p.ell(16, b - 2 * s, 1.4 * s, 2.6 * s, '#ffc861');
          p(15, b - 2, 2, 2, '#fff4d0');
          if (f === 2) {
            p(7, 4, 2, 2, '#ee7d2a');
            p(24, 7, 1, 2, '#ffc861');
            p(9, 9, 1, 1, '#ffc861');
            p(22, 1, 2, 2, '#b8481f');
          }
        }
      },
      { outline: false },
    );
  }
  /** a big bare hand-cut word you can press */
  const word = (txt, fn, o = {}) => {
    const b = btn([h('i.br'), wt(txt), o.sub ? h('small.ws', o.sub) : null], fn, {
      ...o,
      cls: 'w' + (o.cls ? ' ' + o.cls : ''),
      k: o.k || txt,
      label: o.label || txt + (o.sub ? ' ' + o.sub : ''),
    });
    b.style.cssText += `;--z:${o.z || 40};--r:${o.r == null ? rot(txt) : o.r + 'deg'};--in:${o.i || 0}`;
    return b;
  };
  const inkBtn = (txt, fn, o = {}) => btn(txt, fn, { ...o, cls: 'ink' + (o.cls ? ' ' + o.cls : '') });
  /** tally strokes: the only way anyone in Mantel ever counted anything */
  const ticks = (n, max) =>
    h(
      'span.ticks',
      { 'aria-hidden': 'true' },
      Array.from({ length: max }, (_, i) => h('i' + (i < n ? '.on' : '') + ((i + 1) % 5 === 0 ? '.x' : ''))),
    );
  const matchesUi = () =>
    h(
      'div.matches',
      { role: 'group', 'aria-label': 'Difficulty' },
      DIFF.map((d, i) =>
        btn(
          [pic('u_match', 1, { f: i }), h('span', d)],
          () => {
            shared.setup.diff = G.save.diff = i;
            G.persist();
            if (i) G.sfx('fire');
            draw();
          },
          {
            cls: 'match',
            on: shared.setup.diff === i,
            k: 'd' + i,
            label: d + '. ' + DBLURB[i],
            sfx: i ? 'page' : 'uiMove',
            title: DBLURB[i],
          },
        ),
      ),
    );
  let soot = 0;
  dom.addEventListener('focusin', e => lurch(e.target));
  dom.addEventListener('pointerover', e => {
    const b = e.target.closest && e.target.closest('.w');
    if (b && b !== soot) lurch(b);
  });
  /** soot kicked off a word as it catches */
  function lurch(b) {
    b = b.closest && b.closest('.w');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    soot = b;
    if (G.floor || calm()) return;
    const r = b.getBoundingClientRect();
    const q = G.view.scale;
    shards(r.left / q + 6, (r.bottom - r.height * 0.3) / q, 9, ['#ffc861', '#ee7d2a', '#4a3a40', '#2a1c24'], 70, {
      a: -0.6,
      arc: 1.8,
      h: (r.height / q) * 0.5,
      w: 14,
      life: 0.6,
    });
  }
  // ---------- shared pieces ----------
  const frame = (title, body, foot, o = {}) =>
    h(
      'div.screen.m-' + shared.cur + (o.cls ? '.' + o.cls.replace(' ', '.') : ''),
      title ? h('div.diag', { 'aria-hidden': 'true' }) : null,
      h(
        'header',
        o.noBack
          ? null
          : btn(
              '←',
              () => {
                G.sfx('uiBack');
                ui.back();
              },
              { cls: 'back', label: 'Back', sfx: 'uiBack', k: 'back' },
            ),
        title ? h('h1', { 'aria-label': title }, wt(title)) : null,
        h('div.xtra', o.extra),
      ),
      h('div.body', o.body || {}, body),
      foot ? h('footer', foot) : null,
    );
  const emberChip = () => h('span.chip', { title: 'Embers' }, pic('u_ember', 1.5), wt(String(G.save.embers)));
  const seg = (opts, val, fn, o = {}) =>
    h(
      'div.seg',
      { role: 'group', 'aria-label': o.label },
      opts.map(([v, t]) =>
        btn(
          t,
          () => {
            fn(v);
            draw();
          },
          { on: v === val, k: (o.k || '') + v, sfx: 'uiMove' },
        ),
      ),
    );
  const plainInput = (o, fn, enter) => {
    const e = h('input', {
      type: 'text',
      autocomplete: 'off',
      autocapitalize: o.caps ? 'characters' : 'off',
      spellcheck: 'false',
      maxlength: o.max || 12,
      placeholder: o.ph,
      value: o.val,
      'data-k': o.k,
      'aria-label': o.label,
      cls: o.cls || '',
      oninput: ev => fn(ev.target.value, ev.target),
    });
    e.onenter = () => {
      e.blur();
      if (enter) enter();
    };
    return e;
  };
  const DBLURB = [
    'Gentler foes, slower shots, fewer embers.',
    'The descent as intended.',
    'Fast shots, double damage, more embers.',
  ];

  // used by the other files of this group
  Object.assign(shared, { wt, rot, torn, scrap, materials, word, ticks, matchesUi, frame, emberChip, seg, plainInput });
}
