// Interface — the button that fills the screen with the game. iPhones have no such thing for pages: there it is opened from the home screen.
'use strict';
{
  const shared = G.kits.ui;
  const { btn, draw } = shared;

  const page = document.documentElement;
  const asApp = () =>
    navigator.standalone || ['fullscreen', 'standalone'].some(mode => matchMedia(`(display-mode: ${mode})`).matches);

  async function switchOver() {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await page.requestFullscreen({ navigationUI: 'hide' });
      // so that Escape still pauses; holding it leaves full screen
      if (navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(['Escape']);
    } catch (e) {
      // the browser said no: the game goes on as it was
    }
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
    if (shared.cur === 'pause' || shared.cur === 'hall') draw();
  });

  /** the button for a menu, or null where the browser cannot do it or the game already runs as an app */
  function fullscreenButton() {
    const on = !!document.fullscreenElement;
    if (!on && (!document.fullscreenEnabled || asApp())) return null;
    return btn(on ? 'Leave full screen' : 'Full screen', switchOver, { cls: 'chalkb', k: 'fullscreen' });
  }

  // used by the other files of this group
  Object.assign(shared, { fullscreenButton });
}
