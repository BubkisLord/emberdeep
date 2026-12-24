// Interface — changing the controls.
'use strict';
{
  const shared = G.kits.ui;
  const { inp, h, btn, screens, draw, frame, seg } = shared;

  // ---------- keys ----------
  shared.kT = null;
  let kWait = null;
  let kSay = '';
  let kReset = false;
  screens.keys = {
    view() {
      const t = shared.kT || (inp.scheme === 'kb2' || inp.scheme === 'pad' ? inp.scheme : 'kbm');
      const wait = (a, i) => {
        kWait = [t, a, i];
        kReset = false;
        kSay = '';
        inp.capture(
          t === 'pad' ? 'pad' : 'key',
          code => {
            const nm = Object.fromEntries(inp.ACTS);
            const w = kWait;
            kWait = null;
            if (!code) {
              draw();
              return;
            }
            if (code === '!mod' || code === '!fn') {
              kSay =
                code === '!mod'
                  ? 'Ctrl, Alt and the system key belong to the browser. Pick another.'
                  : 'That key belongs to the browser. Pick another.';
              G.sfx('deny');
              draw();
              return;
            }
            const hit = inp.bind(w[0], w[1], w[2], code);
            const left = hit && inp.binds[hit.scheme][hit.act];
            kSay = hit
              ? `${inp.keyName(code, true)} was ${nm[hit.act]}${hit.scheme !== w[0] ? ' for the arrow player' : ''}. ${nm[hit.act]} is now ${left.length ? left.map(q => inp.keyName(q, true)).join(' or ') : 'without a key'}.`
              : `${nm[w[1]]} is now ${inp.binds[w[0]][w[1]].map(q => inp.keyName(q, true)).join(' or ')}.`;
            G.sfx('stamp');
            draw();
          },
          a === 'pause',
        );
        draw();
      };
      const cap = (a, i, c) => {
        const w = kWait && kWait[1] === a && kWait[2] === i;
        return h(
          'span.capw',
          btn(
            w ? 'Press…' : c ? inp.keyName(c, true) : '+',
            () => {
              if (w) {
                kWait = null;
                inp.capture(null);
                draw();
              } else {
                wait(a, i);
              }
            },
            {
              cls: 'cap' + (w ? ' wait' : '') + (c ? '' : ' none'),
              k: 'k' + a + i,
              sfx: 'uiMove',
              label: Object.fromEntries(inp.ACTS)[a] + ': ' + (c ? inp.keyName(c, true) + '. Change' : 'add a key'),
            },
          ),
          c && inp.binds[t][a].length > 1 && !w
            ? btn(
                '×',
                () => {
                  inp.unbind(t, a, i);
                  kSay = '';
                  draw();
                },
                { cls: 'capx', k: 'x' + a + i, label: 'Remove ' + inp.keyName(c, true), sfx: 'uiBack' },
              )
            : null,
        );
      };
      const rows = inp.ACTS.filter(([a]) => inp.binds[t][a] && (G.settings.dev || !/^dmg/.test(a))).map(([a, nm]) => {
        const L = inp.binds[t][a];
        return h(
          'div.krow' + (kWait && kWait[1] === a ? '.on' : '') + (L.length ? '' : '.bare'),
          h('span', nm),
          h(
            'div',
            L.map((c, i) => cap(a, i, c)),
            L.length < 2 ? cap(a, L.length, null) : null,
          ),
        );
      });
      const msg = kWait
        ? (t === 'pad'
            ? inp.pads.length
              ? 'Press a button on the gamepad.'
              : 'No gamepad found yet. Press any button on it.'
            : 'Press a key, a mouse button, or turn the wheel.') +
          (kWait[1] === 'pause' && t !== 'pad' ? '' : ' Esc to leave it.')
        : kSay ||
          (t === 'pad'
            ? 'The left stick always moves, the right stick always aims and attacks.'
            : t === 'kb2'
              ? 'A second player on the same keyboard. Aims by itself.'
              : 'Right click also calls off an ability you are placing.');
      return frame(
        'Keys',
        [
          seg(
            [
              ['kbm', 'Mouse + keys'],
              ['kb2', 'Arrow player'],
              ['pad', 'Gamepad'],
            ],
            t,
            v => {
              shared.kT = v;
              kWait = null;
              kSay = '';
              kReset = false;
              inp.capture(null);
            },
            { label: 'Controls for', k: 'kt' },
          ),
          h('p.ksay' + (kWait ? '.wait' : ''), { role: 'status' }, msg),
          h('div.krows', rows),
        ],
        [
          btn(
            kReset ? 'Really put them all back?' : 'Back to the usual keys',
            () => {
              if (!kReset) {
                kReset = true;
                draw();
                return;
              }
              kReset = false;
              inp.resetBinds(t);
              kSay = 'All as it was.';
              draw();
            },
            { cls: 'chalkb', k: 'kreset', off: inp.isDefault(t) },
          ),
        ],
      );
    },
    back() {
      inp.capture(null);
      kWait = null;
    },
    pad(id, k) {
      if (kWait && k === 'back') {
        inp.capture(null);
        kWait = null;
        draw();
        return true;
      }
      return false;
    },
  };
}
