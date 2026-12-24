// eslint: only what finds real mistakes. How the code looks is prettier's business.
const browser = 'window document localStorage navigator location performance requestAnimationFrame setTimeout clearTimeout setInterval clearInterval console Image Path2D OffscreenCanvas AudioContext webkitAudioContext OfflineAudioContext RTCPeerConnection WebSocket Worker Blob URL URLSearchParams fetch crypto TextEncoder TextDecoder addEventListener removeEventListener getComputedStyle innerWidth innerHeight HTMLElement Element Event KeyboardEvent MouseEvent matchMedia self btoa atob history alert module require structuredClone AbortSignal queueMicrotask CSS postMessage FontFace ImageData';
const globals = Object.fromEntries(browser.split(' ').map(name => [name, 'readonly']));

module.exports = [
  {
    files: ['js/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals, G: 'writable', TAU: 'readonly', T: 'readonly', JoinCode: 'readonly' } },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^(G|JoinCode)$' }],
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-const-assign': 'error',
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-unreachable': 'error',
      'no-self-assign': 'error',
      'no-dupe-else-if': 'error',
      'no-duplicate-case': 'error',
      'use-isnan': 'error',
    },
  },
];
