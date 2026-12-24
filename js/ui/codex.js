// Interface — the codex.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, clamp, FLOORS, h, btn, pic, screens, draw, wt, scrap, frame, seg } = shared;

  // ---------- codex ----------
  let cxT = 'relics';
  let cxS = null;
  const mobC = {};
  /** creature picture: drawn once on a big canvas, then cropped to its ink */
  function mob(id, max = 36) {
    let k = mobC[id];
    if (!k) {
      const d = G.enemies[id];
      const Z = 128;
      const c = G.canvas(Z, Z);
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingEnabled = false;
      const fake = {
        id: 1,
        type: id,
        x: Z / 2,
        y: Z / 2 + 12,
        dx: 0,
        dy: 0,
        hp: d.hp,
        maxHp: d.hp,
        r: d.r || 7,
        face: 1,
        anim: 0,
        at: 0.2,
        t: 0.5,
        aux: 0,
        aux2: 0,
        flags: 0,
        flash: 0,
        spawnT: 0,
        data: {},
        status: {},
      };
      try {
        if (d.draw) {
          x.save();
          d.draw(x, fake, {});
          x.restore();
        }
      } catch (e) {
        x.restore();
      }
      const box = () => {
        const q = x.getImageData(0, 0, Z, Z).data;
        let x0 = Z;
        let y0 = Z;
        let x1 = -1;
        let y1 = -1;
        let ink = 0;
        for (let i = 3, n = 0; i < q.length; i += 4, n++) {
          if (q[i] > 110) {
            ink++;
            const X = n % Z;
            const Y = (n / Z) | 0;
            if (X < x0) x0 = X;
            if (X > x1) x1 = X;
            if (Y < y0) y0 = Y;
            if (Y > y1) y1 = Y;
          }
        }
        return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1, ink / ((x1 - x0 + 1) * (y1 - y0 + 1))];
      };
      const fine = b => b && b[2] > 6 && b[3] > 9 && b[3] < 124 && b[4] > 0.25;
      let b = d.draw ? box() : null;
      if (d.boss && b) {
        let best = [b[4] > 0.28 ? b[2] * b[3] * b[4] : 0, 0, 0.2];
        for (let a = 1; a < 16; a++) {
          x.clearRect(0, 0, Z, Z);
          Object.assign(fake, { anim: a & 7, at: 0.6, t: 2, aux: a >> 3 });
          try {
            x.save();
            d.draw(x, fake, {});
          } catch (e) {}
          x.restore();
          const q = box();
          if (!q) continue;
          const ink = q[2] * q[3] * q[4];
          if (q[4] > 0.28 && q[2] < 112 && q[3] < 104 && ink > best[0] * 1.35) best = [ink, a, 0.6];
        }
        x.clearRect(0, 0, Z, Z);
        Object.assign(fake, { anim: best[1] & 7, at: best[2], t: 2, aux: best[1] >> 3 });
        try {
          x.save();
          d.draw(x, fake, {});
        } catch (e) {}
        x.restore();
        b = box();
        const sp = G.sprites[id];
        if (sp && (!b || sp.h > b[3] * 1.2) && sp.h < Z) {
          x.clearRect(0, 0, Z, Z);
          x.drawImage(sp.frames[0], 2, 2);
          b = box();
        }
      }
      for (let a = 1; a < 5 && d.draw && !fine(b); a++) {
        x.clearRect(0, 0, Z, Z);
        Object.assign(fake, { anim: a, at: 0.6, t: 2, aux: 1 });
        try {
          x.save();
          d.draw(x, fake, {});
        } catch (e) {}
        x.restore();
        b = box();
      }
      if (!b || b[2] < 5) {
        const a = d.anims && d.anims[0];
        if (a || d.sprite) {
          x.clearRect(0, 0, Z, Z);
          G.draw(x, a ? a.spr : d.sprite, 0, Z / 2, Z / 2);
          b = box();
        }
      }
      if (!b) return h('span', (d.name || '?')[0]);
      k = mobC[id] = G.canvas(b[2], b[3]);
      const im = x.getImageData(b[0], b[1], b[2], b[3]);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0;
      k.getContext('2d').putImageData(im, 0, 0);
    }
    const m = Math.max(k.width, k.height);
    const s = m > max ? max / m : 1;
    const o = G.canvas(k.width, k.height);
    o.getContext('2d').drawImage(k, 0, 0);
    o.className = 'px';
    o.style.width = `calc(var(--u)*${k.width * s})`;
    o.style.height = `calc(var(--u)*${k.height * s})`;
    return o;
  }
  /** 30x24 head-and-shoulders cut from a creature's picture, for speech plates */
  const busts = {};
  ui.bust = id => {
    if (busts[id] !== undefined) return busts[id];
    if (!mobC[id]) mob(id);
    const k = mobC[id];
    if (!k) return (busts[id] = null);
    const W = 28;
    const Hh = 24;
    const q = k.getContext('2d').getImageData(0, 0, k.width, k.height).data;
    const row = y => {
      let q0 = 0;
      for (let x = 0; x < k.width; x++) {
        if (q[(y * k.width + x) * 4 + 3] > 0) q0++;
      }
      return q0;
    };
    let y0 = 0;
    while (y0 < k.height - Hh && row(y0) < Math.min(21, k.width * 0.34)) y0++;
    y0 = Math.max(0, y0 - (y0 > 12 ? 2 : y0));
    const lim = Math.min(k.height, y0 + 26);
    let sx = 0;
    let n = 0;
    for (let y = y0; y < lim; y++) {
      for (let x = 0; x < k.width; x++) {
        if (q[(y * k.width + x) * 4 + 3] > 0) {
          sx += x;
          n++;
        }
      }
    }
    const cx = n ? sx / n : k.width / 2;
    const c = G.canvas(W, Hh);
    c.getContext('2d').drawImage(
      k,
      Math.round(clamp(cx - W / 2, Math.min(0, (k.width - W) / 2), Math.max(0, k.width - W))) * -1,
      k.height < Hh ? Hh - k.height : 1 - y0,
    );
    return (busts[id] = c);
  };
  screens.codex = {
    view() {
      const cx = G.save.codex;
      const rel = Object.keys(G.relics).sort(
        (a, b) =>
          ['common', 'rare', 'epic', 'cursed', 'fused'].indexOf(G.relics[a].rarity) -
          ['common', 'rare', 'epic', 'cursed', 'fused'].indexOf(G.relics[b].rarity),
      );
      const en = Object.keys(G.enemies)
        .filter(k => !G.enemies[k].hideCodex)
        .sort(
          (a, b) =>
            (G.enemies[a].floor || 9) - (G.enemies[b].floor || 9) ||
            (G.enemies[a].boss ? 1 : 0) - (G.enemies[b].boss ? 1 : 0),
        );
      const th = Object.values(G.themes).sort((a, b) => a.floor - b.floor);
      let grid;
      let det = null;
      let n, tot;
      if (cxT === 'relics') {
        n = rel.filter(i => cx.relics[i]).length;
        tot = rel.length;
        const s = cx.relics[cxS] && G.relics[cxS];
        grid = h(
          'div.cx',
          rel.map(i =>
            btn(
              pic(G.relics[i].icon, 1.5, { dark: !cx.relics[i] }),
              () => {
                cxS = i;
                draw();
              },
              {
                cls: 'cell pinned' + (cx.relics[i] ? ' r-' + G.relics[i].rarity : ' unk'),
                on: cxS === i,
                k: 'r_' + i,
                sfx: 'uiMove',
                label: cx.relics[i] ? G.relics[i].name : 'Undiscovered relic',
              },
            ),
          ),
        );
        det = s
          ? [
              h(
                'div',
                h('h2.nm', wt(s.name)),
                h('p', s.desc),
                (s.stars || []).map((q, i) => h('p', h('b', '★'.repeat(i + 2) + ' '), q.desc)),
                s.from
                  ? h('p.dim', s.from.map(q => G.relics[q].name).join(' + '))
                  : shared.known(cxS)
                    ? h('p.dim', 'Fuses with ' + G.relics[G.partnerOf(cxS)].name + ' at the forge')
                    : null,
                h('p.dim', (s.rarity || '') + ' · found ' + cx.relics[cxS] + '×'),
              ),
            ]
          : h(
              'p.dim',
              cxS && G.relics[cxS]
                ? G.relics[cxS].from && shared.known(G.relics[cxS].from[0])
                  ? 'A fusion you have not forged yet: ' +
                    G.relics[cxS].from.map(q => G.relics[q].name).join(' + ') +
                    '.'
                  : G.relics[cxS].from
                    ? "A fusion nobody has shown you yet. Mossop's forge makes one relic out of two that belong together."
                    : 'Not found yet.'
                : 'Pick a relic to read about it.',
            );
      } else if (cxT === 'mobs') {
        n = en.filter(i => cx.enemies[i]).length;
        tot = en.length;
        const s = cx.enemies[cxS] && G.enemies[cxS];
        grid = h(
          'div.cx',
          en.map(i =>
            btn(
              cx.enemies[i] ? mob(i) : '?',
              () => {
                cxS = i;
                draw();
              },
              {
                cls: 'cell big jar' + (cx.enemies[i] ? '' : ' unk') + (G.enemies[i].boss ? ' boss' : ''),
                on: cxS === i,
                k: 'e_' + i,
                sfx: 'uiMove',
                label: cx.enemies[i] ? G.enemies[i].name : 'Unknown creature',
              },
            ),
          ),
        );
        det = s
          ? [
              h(
                'div',
                h('h2.nm', wt(s.name)),
                s.title ? h('p', s.title) : null,
                h('p.dim', `Floor ${s.floor || '?'} · bested ${cx.enemies[cxS]}×`),
              ),
            ]
          : h('p.dim', 'Defeat a creature to record it here.');
      } else {
        n = th.filter(t => G.save.seen['t_' + t.id]).length;
        tot = th.length;
        grid = h(
          'div.places',
          [1, 2, 3, 4, 5, 6].map(f => [
            h('h2', FLOORS[f]),
            th
              .filter(t => t.floor === f)
              .map(t =>
                G.save.seen['t_' + t.id]
                  ? h('p', h('b', t.name), h('small', t.subtitle || ''))
                  : h('p.dim', 'Undiscovered'),
              ),
          ]),
        );
      }
      const st = G.save.stats;
      return frame(
        'Specimens',
        [
          seg(
            [
              ['relics', 'Relics'],
              ['mobs', 'Creatures'],
              ['places', 'Places'],
            ],
            cxT,
            v => {
              cxT = v;
              cxS = null;
            },
            { label: 'Codex section', k: 't' },
          ),
          h('p.dim', `${n} of ${tot} discovered`),
          grid,
          cxT === 'places'
            ? h(
                'p.dim',
                `${st.runs} descent${st.runs === 1 ? '' : 's'} · ${st.wins} relit · deepest floor ${st.best || 0} · ${st.kills || 0} foes`,
              )
            : null,
        ],
        det ? scrap('cxd', 'detail', det) : null,
      );
    },
  };

  // used by the other files of this group
  Object.assign(shared, { mobC, mob });
}
