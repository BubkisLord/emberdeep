// Interface — the pause menu.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, inp, fmt, spect, H, h, btn, screens, setPause, draw, word, frame, partyView, fullscreenButton } = shared;

  // ---------- pause ----------
  const resume = () => {
    ui.hideAll();
  };
  ui.pause = () => {
    if (shared.cur || G.state !== 'play' || !G.floor) return;
    G.sfx('uiBack');
    ui.show('pause');
    setPause(true);
  };
  ui.autoPause = () => {
    if (!shared.cur && G.state === 'play' && G.floor && !G.online() && !G.manual) ui.pause();
  };
  function toMenu() {
    shared.E = null;
    try {
      if (G.net && G.net.role) G.net.leave();
    } catch (e) {}
    G.state = 'menu';
    G.floor = null;
    G.run = null;
    G.players = [];
    G.enemyList = [];
    G.bullets = [];
    G.objs = [];
    G.strikes = [];
    G.minions = [];
    G.coros = [];
    H.title = null;
    H.toasts = [];
    inp.setMap({});
    ui.hideAll();
    G.music('menu');
  }
  ui.toTitle = () => {
    toMenu();
    ui.show('title');
  };
  screens.pause = {
    view(a) {
      const on = G.online();
      const host = G.isHost();
      const run = G.run;
      return frame(
        'Paused',
        [
          h(
            'div.pbtn',
            word('Resume', resume, { cls: 'go', k: 'resume', z: 58, r: -4 }),
            word('Change keys', () => ui.show('keys'), { k: 'keys', z: 34, r: -2, i: 1 }),
            word('How to play', () => ui.show('how'), { k: 'how', z: 28, r: 1.5, i: 2 }),
            word('Settings', () => ui.show('settings'), { k: 'settings', z: 28, r: -1.5, i: 3 }),
            fullscreenButton(),
            btn(
              a === 'sure'
                ? host
                  ? 'Really end it?'
                  : 'Really leave?'
                : on
                  ? host
                    ? 'End the run for everybody'
                    : 'Leave the room'
                  : 'Give up this run',
              () => {
                if (shared.arg !== 'sure') {
                  shared.arg = 'sure';
                  draw();
                  return;
                }
                if (host) {
                  setPause(false);
                  G.endRun(false);
                } else {
                  shared.settle(false);
                  ui.toHome();
                }
              },
              { cls: 'warn chalkb', k: 'quit' },
            ),
            h('p.chalk.dim', `Floor ${run.floorN}, ${G.floor.theme.name}. ${fmt(run.time)}. Seed ${run.seed}`),
            on
              ? h(
                  'p.chalk.warnt',
                  spect()
                    ? 'You are watching. You join on the next run.'
                    : 'The dungeon does not wait. Friends are still fighting.',
                )
              : null,
          ),
          h('div', h('h2.chalk.ph', G.players.length > 1 || spect() ? 'The party' : 'What you carry'), partyView()),
        ],
        null,
        { cls: 'two' },
      );
    },
    back() {},
  };

  // used by the other files of this group
  Object.assign(shared, { resume, toMenu });
}
