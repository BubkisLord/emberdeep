// scores.js — the written music: 12 biomes, 24 bosses, and the quiet rooms in between. Played by music.js.
//
// A score: n title · bpm (one, or one per boss phase) · m sixteenths per bar (16 = 4/4, 12 = 3/4 or 6/8, 14 = 7/8, 20 = 5/4) · root midi · sc scale · rv room · g level
//   ch {A,B,X}: chords as scale degrees, spread evenly over the section.   A, B: tunes. X: the climax, saved for the boss's last phase.
//   notes: degree, optional # or b, then w h q e s (whole…sixteenth), '.' = dotted, r = rest.   0 is the key note, 7 the octave (scales have seven notes)
//   ld/ld2/lx lead, second singer, climax singer [instrument, octave, volume, length?] · ct inner voice · can: canon, n bars behind
//   bs/bx bass [instrument, octave, pattern, volume, longest note]: x root, o octave, 5 fifth, 3 third, 7 seventh, - fourth below
//   ar/ax arpeggio [instrument, octave, pattern, volume, plays-while-calm, length]: digits climb the chord · pd pad [instrument, volume, chord tones]
//   d0 calm drums, d1 fight, d2 + d3 pile on, dx climax: x hit, o soft, X hard · fl fill drums · hs stab instrument, hd drum for attack hits · form sections for phase 1 and 2 (the last phase is always X B X lullaby)
'use strict';
G.scores = {
// ------------------------------------------------------------ BIOMES
bonecrypt: { n: 'Everyone Who Is Left', bpm: 104, root: 45, sc: 'harmonic', rv: 'nave', g: .95, sw: .14, form: ['AABA'],   // a danse macabre played on the residents
  ch: { A: '0 3 4 0 0 5 4 0', B: '5 5 0 0 3 3 4 4' },
  A: '0q. 2e 4q 2q | 3q. 5e 7q 5q | 6e 7e 6e 4e 1q 4q | 0h. rq | 0q. 2e 4q 7q | 9q. 8e 7q 5q | 6e 8e 7e 6e 4q 1q | 0h. rq',
  B: '5e 7e 9e 7e 5e 7e 9q | 9q 8e 7e 5h | 4e 7e 9e 7e 4e 7e 9q | 9q 8e 7e 4h | 3e 5e 7e 5e 10q 9q | 8q 7q 5q 3q | 4e 6e 8e 6e 11q 10q | 8h 6h',
  ld: ['bones', 2, .8], ld2: ['viol', 1, .5], ct: ['low', 1, .4], bs: ['ubass', -1, 'x.....5.x...5...', .9, 4], b0: 1, ar: ['harpsi', 1, '..0.2.1...0.3.2.', .42, 1], pd: ['mchoir', .3],
  d0: { ratl: '......x.......o.', rim: '....o.......o...' }, d1: { kick: 'x.......x.x.....', rim: '....x.......x..x', cast: 'x.xxx.x.x.xxx.x.', ratl: '......x.......x.' }, d2: { toml: '..x..x....x..x.x', tamb: '....x.......x...' }, fl: ['ratl', 'tom', 'toml'] },
sewers: { n: 'Under the Bridge', bpm: 104, root: 43, sc: 'dorian', rv: 'cave', ec: .6, form: ['AABA'],   // dub, because of the echo
  ch: { A: '0 0 3 3 0 0 6 0', B: '2 3 0 0 2 3 4 4' },
  A: 'rq 4e 6e 7q. 6e | 4h. rq | 5e 7e 8e 7e 5q 3q | 5h. rq | rq 4e 6e 7q. 8e | 9q 8e 7e 4h | 6e 5e 3e 1e 6q 5q | 4h. rq',
  B: '9q. 8e 6q 4q | 7h 5h | 4q. 6e 7q 4q | 2h. rq | 9q. 8e 6q 9q | 10h 9e 8e 7q | 8e 6e 4e 6e 8q 10q | 8h. rq',
  ld: ['reed', 1, .62], ld2: ['acc', 1, .5], ct: ['clar', 1, .4], bs: ['sub', -1, '..x.x..x..5.7...', 1, 3], b0: 1, ar: ['organ', 1, '....0.......0...', .4, 0, .9], pd: ['ther', .16, [0, 4]],
  d0: { drip: 'x..........o....', rim: '........x.......' }, d1: { kick: '........x.......', snare: '........x......o', hat: 'x.x.x.xxx.x.x.x.', drip: '...x.........x..', bub: '.....o....x....o' }, d2: { rim: '..x..x....x..x..', kick: 'x.....x.........', shak: 'xxxxxxxxxxxxxxxx' }, fl: ['rim', 'tom', 'toml'] },
rootruin: { n: 'The Same Afternoon', bpm: 120, m: 12, root: 50, sc: 'lydian', rv: 'room', form: ['AABB'],   // a jig from a village fête nobody has gone home from
  ch: { A: '0 0 1 1 0 4 1 0', B: '5 5 2 2 1 1 4 4' },
  A: '4q 2e 4e 5e 6e | 7q. 4q. | 5q 3e 5e 7e 8e | 8q. 5q. | 9e 8e 7e 6e 5e 4e | 6q 4e 1q. | 3e 4e 5e 8q 5e | 7h.',
  B: '9q. 7q 5e | 7q. 5q. | 6q. 4q 2e | 4h. | 5e 7e 8e 10q 8e | 8q 7e 5q. | 6e 8e 11e 11q 10e | 8h.',
  ld: ['whist', 1, .75], ld2: ['viol', 1, .55], ct: ['horn', 0, .4], bs: ['ubass', -1, 'x...5.x...5.', .85, 4], b0: 1, ar: ['harp', 0, '0.1.2.3.2.1.', .6, 1], pd: ['str', .2],
  d0: { bodh: 'x.....o.....' }, d1: { bodh: 'X.o.xoX.o.xo', tamb: '....x.....x.', wood: 'x.....x.x...' }, d2: { stomp: 'x.....x.....', clap: '......x.....', shak: 'x.x.x.x.x.x.' }, fl: ['bodh', 'tom', 'toml'] },
foundry: { n: 'Meridian Mean Time', bpm: 120, root: 45, sc: 'minor', rv: 'room', form: ['AABA'],   // everything in the building is a drum
  ch: { A: '0 0 0 5 0 0 6 4', B: '5 6 0 0 5 6 4 4' },
  A: '0q 0e 2e 4q 3e 2e | 0q. -1e 0h | 0q 0e 2e 4q 6e 7e | 5h 4h | 0q 0e 2e 4q 3e 2e | 4q. 3e 2q 0q | 1e 3e 6e 3e 1e 3e 6q | 4h. rq',
  B: '9q. 7e 5h | 8q. 6e 10h | 9e 8e 7e 4e 2h | 4h. rq | 9q. 7e 5q 9q | 10q. 8e 6q 10q | 11q 8q 6q 8q | 11h. rq',
  ld: ['brass', 0, .6], ld2: ['pls', 1, .5], ct: ['saw', 1, .3], bs: ['ebass', -1, 'x.xxo.x.x.xx5.7x', .7, 2], ar: ['syn', 1, '0010200100102030', .42, 1], pd: ['low', .28],
  d0: { clank: 'x.......x.....o.', gear: '....x.......x...', tick: 'x...x...x...x...' }, d1: { kick: 'x...x...x...x...', snare: '....x.......x...', anvil: '..x...x...x..x..', gear: 'x.xx..x.x.xx..x.', hat: 'xxxxxxxxxxxxxxxx' }, d2: { clank: '...x..x....x..x.', steam: 'x...............', toml: 'x.....x...x.....' }, fl: ['snare', 'clank', 'toml'] },
fungal: { n: 'Soft Underfoot', bpm: 86, root: 50, sc: 'lydian', rv: 'cave', ec: .45, sw: .3, form: ['AAB'],   // something very large, humming
  ch: { A: '0 1 0 1 5 1 0 0', B: '2 5 1 4 2 5 1 0' },
  A: '2q. 4e 6h | 5q. 3e 1h | 2q. 4e 7q 6e 4e | 5h. rq | 7q. 9e 7q 5q | 8q. 7e 5h | 4e 6e 4e 2e 3e 4e 6q | 4h. rq',
  B: '6h 4q 8q | 9h. 7q | 8q. 7e 5q 3q | 6h. rq | 6h 8q 11q | 9q. 8e 7h | 5e 7e 8e 10e 8q 7q | 7h. rq',
  ld: ['ther', 1, .7], ld2: ['clar', 1, .6], ct: ['choir', 0, .35], bs: ['sub', -1, 'x..x....5.x..7..', 1, 4], b0: 1, ar: ['kalim', 1, '0..12..3..21..0.', .55, 1], pd: ['choir', .24],
  d0: { bub: '......x.....o...' }, d1: { kick: 'x.....x..x......', snare: '....x.......x...', shak: 'x.xxx.xxx.xxx.xx', bub: '..x..x..x..x..x.' }, d2: { bodh: '..x..x.x..x..x.x', clap: '....x.......x...' }, fl: ['bub', 'tom', 'toml'] },
library: { n: 'Shelf Life', bpm: 126, m: 12, root: 47, sc: 'harmonic', rv: 'hall', g: 1.35, form: ['AABA'],   // a waltz, on tiptoe
  ch: { A: '0 0 3 3 4 4 0 4', B: '5 5 0 0 3 3 4 4' },
  A: '4h 2q | 0h 2q | 5h 3q | 0h. | 6h 4q | 3q 1q -1q | 0h 2q | 4h.', B: '9q 7q 5q | 9h 8q | 7q 4q 2q | 7h. | 10q 7q 5q | 10h 9q | 8q 6q 4q | 11h 8q',
  ld: ['celes', 2, .75], ld2: ['viol', 1, .5], ct: ['clar', 1, .4], bs: ['pizz', -1, 'x...........', 1, 4], b0: 1, ar: ['pizz', 1, '....1.....2.', .55, 1], pd: ['str', .2],
  d0: { tick: 'x...o...o...', type: '..........o.' }, d1: { kick: 'x...........', rim: '....x...x...', type: 'x.xx..x.x.xx', shak: '....x...x...' }, d2: { thud: 'x.......x...', tamb: '....x...x...', tock: '..x...x...x.' }, fl: ['type', 'wood', 'woodl'] },
frost: { n: 'Late for Supper', bpm: 96, root: 45, sc: 'lydian', rv: 'vast', ec: .5, form: ['AAB'],   // breath on a window
  ch: { A: '0 4 5 1 0 4 1 0', B: '5 4 1 0 5 4 1 1' },
  A: '4h 2h | 6h. 4q | 7h 5h | 3h. rq | 4h 7h | 8q 7q 6q 4q | 5h 3h | 4h. rq', B: '9h. 7q | 8h 6h | 5q 7q 8q 10q | 9h. rq | 9h. 12q | 11h 8h | 10q 8q 7q 5q | 8h. rq',
  ld: ['glass', 1, .8], ld2: ['flute', 1, .65], ct: ['str', 0, .4], bs: ['sub', -1, 'x...............', .8, 14], b0: 1, ar: ['celes', 1, '3.2.1.0.3.2.1.4.', .5, 1], pd: ['glass', .2],
  d0: { chime: 0, tamb: '........o.......' }, d1: { kick: 'x.....x.x.......', snare: '........x.....o.', tamb: 'x.x.x.x.x.x.x.x.', cast: '....x.....x..x..' }, d2: { taiko: 'x.....x...x.....', hat: 'xxxxxxxxxxxxxxxx' }, fl: ['tamb', 'tom', 'toml'] },
forge: { n: 'On Credit', bpm: 132, root: 40, sc: 'phrygian', rv: 'hall', g: .66, form: ['AABA'],   // hot iron, hit in time
  ch: { A: '0 0 1 1 0 0 6 1', B: '5 5 6 6 3 3 1 1' },
  A: '0e 0e 3e 0e 1e 0e 4e 3e | 0e 0e 3e 0e 4h | 1e 1e 4e 1e 3e 1e 5e 4e | 3q 1q 1h | 7q. 8e 7q 4q | 3q. 4e 3h | 6e 5e 4e 3e 4e 3e 1e -1e | 1h. rq',
  B: '9h 7q 5q | 7q. 5e 9h | 10h 8q 6q | 8h. rq | 7q. 5e 3q 5q | 10q 9q 7q 5q | 8q. 5e 3q 1q | 8h 5h',
  ld: ['brass', 1, .62], ld2: ['dist', 1, .42], ct: ['horn', 1, .4], bs: ['ebass', 0, 'x.x.xx.xx.x.xx5.', .62, 2], b0: 0, ar: ['syn', 1, '0123012301230123', .3], pd: ['low', .32],
  d0: { taiko: 'x.......x..x....', anvil: '....o...........' }, d1: { taiko: 'x..x..x.x..x..xx', anvil: '....x.......x...', kick: 'x...x...x...x...', shak: 'x.xxx.xxx.xxx.xx' }, d2: { toml: 'x.xx.xx.x.xx.xxx', snare: '....x..o....x..o', clank: '..x.....x.x.....' }, fl: ['tom', 'toml', 'taiko'] },
sands: { n: 'Half Past Yesterday', bpm: 108, root: 45, sc: 'hijaz', rv: 'cave', ec: .3, sw: .06, form: ['AABA'],
  ch: { A: '0 0 1 1 0 0 6 0', B: '3 3 0 0 1 1 6 0' },
  A: '4q. 3e 2e 3e 2e 1e | 0q. 2e 4h | 5q. 4e 3e 4e 3e 1e | 1q. 3e 5h | 7q. 8e 7e 5e 4e 2e | 4q. 5e 4q 2q | 6e 5e 4e 3e 3e 1e 1e -1e | 0h. rq',
  B: '7e 5e 7e 8e 10q. 9e | 8e 7e 5e 3e 5h | 7q. 9e 11q 9q | 7h. rq | 8q. 10e 8e 7e 5e 3e | 5h 8h | 6e 8e 10e 8e 6e 5e 3e 1e | 0h. rq',
  ld: ['oud', 1, .85], ld2: ['flute', 1, .75], ct: ['viol', 0, .35], bs: ['ubass', -1, 'x.....x.5.......', .9, 4], b0: 1, ar: ['oud', 0, '0.011.022.011.02', .4, 1], pd: ['mchoir', .2, [0, 4]],
  d0: { dum: 'x.......x.......', tek: '....o.....o.....' }, d1: { dum: 'X.....x.X.......', tek: '...x.x....x.xx.x', tamb: '..x...x...x...x.', shak: 'xxxxxxxxxxxxxxxx' }, d2: { taiko: 'x.......x.x.....', clap: '....x.......x...', cast: '..xx..x...xx..xx' }, fl: ['tek', 'dum', 'taiko'] },
void: { n: 'Lost Count', bpm: 108, m: 20, root: 50, sc: 'lydian', rv: 'vast', ec: .6, form: ['AAB'],   // five in a bar, so you do lose it
  ch: { A: '0 1 5 4 0 1 4 0', B: '2 5 1 4 2 5 1 1' },
  A: '4h 6h 8q | 8h. 5h | 5h 2h 7q | 8h. rh | 9h 8h 6q | 10h. 8h | 4q 6q 8q 10q 11q | 9h. rh', B: '11h 9h 8q | 9h. 7h | 8h 5h 7q | 6h. 8h | 13h 11h 9q | 12h. 9h | 10q 8q 7q 5q 3q | 5h. rh',
  ld: ['ther', 1, .62], ld2: ['glass', 1, .8], ct: ['choir', 0, .4], bs: ['sub', -1, 'x...........5.......', .9, 8], b0: 1, ar: ['syn', 1, '0.1.2.3.4.3.2.1.2.1.', .36, 1], pd: ['choir', .24, [0, 2, 4, 6]],
  d0: { tick: 'x...............o...' }, d1: { kick: 'x.....x.....x.......', snare: '........x.......x...', glit: '..xx..x...xx..x...xx', hat: 'x.x.x.x.x.x.x.x.x.x.' }, d2: { tom: 'x..x..x..x..x..x..x.', ride: 'x...x...x...x...x...' }, fl: ['glit', 'tom', 'toml'] },
crimson: { n: 'Kept Burning', bpm: 96, root: 45, sc: 'harmonic', rv: 'nave', form: ['AABA'],
  ch: { A: '0 5 3 4 0 5 3 4', B: '5 0 3 4 5 0 4 0' },
  A: '0h 2h | 2h. 0q | 3h 5h | 4h. rq | 7h 4h | 5h. 7q | 5q 3q 3q 5q | 4h 6h', B: '9q. 8e 7q 5q | 7h. 4q | 10q. 9e 7q 5q | 8h. rq | 9q. 10e 12q 9q | 11h. 9q | 8q 6q 4q 6q | 7h. rq',
  ld: ['organ', 1, .62], ld2: ['choir', 1, .8], ct: ['mchoir', 0, .45], bs: ['organ', -1, 'x.......x...5...', .7, 7], b0: 1, ar: ['harpsi', 1, '0...1...2...1...', .36, 1], pd: ['mchoir', .34],
  d0: { bell: 0, timp: 'o...............' }, d1: { kick: 'x.......x.......', msnr: 'x..xx.x.x..xx.xx', timp: 'x.......x.....x.', tamb: '....x.......x...' }, d2: { crash: 'x...............', toml: '......x.......x.', clap: '....x.......x...' }, fl: ['msnr', 'tom', 'timp'] },
crystal: { n: 'Do Not Wake', bpm: 160, root: 45, sc: 'major', rv: 'vast', ec: .35, form: ['AAB'],   // a dream at twice the speed of the dreamer
  ch: { A: '3 4 2 5 3 4 0 0', B: '1 4 0 5 1 4 3 3' },
  A: '5h 7h | 8q. 7e 6q 4q | 6h 4h | 5h. rq | 7h 10h | 8q. 9e 8q 6q | 7h. 4q | 4h. rq', B: '10h. 8q | 11h 8h | 9q. 8e 7q 4q | 7h. rq | 10q 12q 10q 8q | 13h 11h | 12h. 10q | 10h. rq',
  ld: ['pls', 1, .5], ld2: ['choir', 1, .8], ct: ['glass', 1, .45], bs: ['sub', -1, 'x.........x.5...', 1, 7], b0: 1, ar: ['box', 2, '3210321043213210', .45, 1], pd: ['choir', .24, [0, 2, 4, 6]],
  d0: { shak: 'x.o.x.o.x.o.x.o.' }, d1: { kick: 'x.........x.....', snare: '....x..o.o..x..o', hat: 'x.x.x.x.x.x.x.x.', cast: '..o...o...o...o.' }, d2: { kick: '..x....x........', ride: 'x...x...x...x...', glit: '......x......x..' }, fl: ['snare', 'glit', 'tom'] },
// ------------------------------------------------------------ QUIET ROOMS
menu: { n: 'Embers', bpm: 74, m: 12, root: 50, sc: 'major', rv: 'vast', full: 1, form: ['AB'],   // the lullaby, from the top
  ch: { A: '0 5 3 4 0 5 1 0', B: '3 0 4 5 3 1 4 4' }, A: '7h 4q | 5h 2q | 3q 4q 5q | 4h. | 7h 4q | 5h 2q | 3q 2q 1q | 0h.', B: '3h 5q | 4h 2q | 1q 2q 3q | 4q 5h | 3h 5q | 5q 3q 1q | 4q 5h | 6h.',
  ld: ['celes', 1, .8], ld2: ['flute', 1, .5], ar: ['harp', 0, '0.1.2.3.2.1.', .6, 1], pd: ['str', .26], bs: ['sub', -1, 'x...........', .55, 11], d1: { heart: 'x...........' } },
tavern: { n: 'Nan’s Kitchen', bpm: 132, m: 12, root: 50, sc: 'major', rv: 'room', full: 1, g: 2, form: ['AABB'],   // the same tune with its boots on
  ch: { A: '0 5 3 4 0 5 4 0', B: '3 0 4 0 3 0 1 4' }, A: '7q. 6e 4q | 5q. 4e 2q | 3e 4e 5q 3q | 4h. | 7q. 6e 4q | 5e 6e 7q 5q | 4q 3q 1q | 0h.', B: '10q 9q 7q | 9q. 8e 7q | 8q 6q 4q | 7h. | 10q 9e 10e 12q | 11q 9q 7q | 8q 7q 5q | 6h rq',
  ld: ['acc', 1, .52], ld2: ['viol', 1, .46], ar: ['guit', 1, '....0...1...', .4, 1], pd: null, bs: ['ubass', -1, 'x...........', .8, 5], ct: ['clar', 0, .3], d1: { stomp: 'o...........', tamb: '....o...o...', wood: '..........o.' } },
victory: { n: 'Back by Breakfast', bpm: 112, root: 50, sc: 'major', rv: 'hall', full: 3, form: ['AB'],
  ch: { A: '0 5 3 0 0 5 3 4', B: '3 4 5 5 3 4 0 0' }, A: '7h. 4q | 5h. 2q | 3q 4q 5h | 4h. rq | 7h. 4q | 5h. 7q | 10q 9q 8q 7q | 8h. rq', B: '10q. 9e 8q 7q | 8q. 6e 4h | 9q. 8e 7q 5q | 7h. rq | 10q. 9e 8q 10q | 11q 8q 10q 11q | 11h 9h | 7h. rq',
  ld: ['brass', 1, .6], ld2: ['horn', 1, .7], ct: ['choir', 0, .45], ar: ['box', 1, '0.1.2.3.2.1.2.3.', .4, 1], pd: ['str', .3], bs: ['tuba', -1, 'x...5...x...5...', .7, 3], d1: { kick: 'x.......x.......', msnr: 'x..xx.x.x..xx.x.', crash: 0 }, d2: { timp: 'x.......x.......', tamb: '..x...x...x...x.' }, fl: ['msnr', 'tom', 'timp'] },
gameover: { n: 'Kettle', bpm: 60, m: 12, root: 45, sc: 'minor', rv: 'vast', full: 1, form: ['A'], ch: { A: '0 5 3 0 0 5 3 4' }, A: '7h 4q | 5h 2q | 3q 4q 5q | 4h. | 7h 4q | 5h 2q | 3q 2q 1q | rh.', ld: ['box', 2, .7], pd: ['glass', .3], bs: ['sub', -1, 'x...........', .5, 11], d1: {} },
cradle: { n: 'One Listener', bpm: 72, m: 12, root: 50, sc: 'dorian', rv: 'nave', form: ['AB'], ch: { A: '0 3 6 0 0 3 4 4', B: '2 3 0 0 2 3 4 4' }, A: '7h 4q | 5h 3q | 3q 4q 5q | 4h. | 7h 4q | 5h 3q | 3q 2q 1q | rh.', B: '4h 6q | 5h 3q | 4q 2q 0q | 4h. | 9h 8q | 7q 5q 3q | 4q 6q 8q | rh.',
  ld: ['box', 1, .8], ld2: ['choir', 1, .7], ct: ['mchoir', 0, .4], ar: ['harp', 0, '0...1...2...', .5, 1], pd: ['mchoir', .3], bs: ['sub', -1, 'x...........', .9, 11], b0: 1, d1: { heart: 'x...........', taiko: 'x.......x...' }, d2: { timp: 'x.....x.x...' } },
// ------------------------------------------------------------ BOSSES, floor 1
bonecrypt_maestro: { n: 'The Final Movement', bpm: 142.857, root: 50, sc: 'harmonic', rv: 'hall', form: ['AAB', 'ABAB'],   // .42 s a beat: he strides in tempo, so the floor does too
  ch: { A: '0 0 5 4 0 3 4 0', B: '3 3 0 0 3 3 4 4', X: '0 5 3 4' },
  A: '0q 0e 0e 2q 4q | 7h 4h | 5q 5e 5e 7q 9q | 8h 6h | 7e 8e 9e 7e 4q 7q | 5e 7e 10e 7e 5q 3q | 4e 6e 8e 6e 4e 3e 1e -1e | 0h. rq', B: '5h. 4q | 3h 5h | 4h. 2q | 0h. rq | 10h. 9q | 8q 7q 5q 3q | 6h 8h | 11h. rq', X: '7q. 7e 9q 8e 7e | 9q. 9e 12q 11e 9e | 10q. 10e 12q 10q | 11q 8q 6q 4q',
  ld: ['str', 1, .72], ld2: ['brass', 1, .52], lx: ['brass', 1, .62], ct: ['horn', 0, .5], bs: ['low', -1, 'x.x.x.x.x.x.5.7.', .85, 2], bx: ['tuba', -1, 'x.xxx.x.x.xxx.5.', .9, 2], ar: ['spic', 1, '0.0010200.001020', .5], ax: ['spic', 1, '0123210101232101', .6], pd: ['str', .2],
  d1: { timp: 'x.......x.....x.', msnr: '....x..o....x.oo', cast: 'x...x...x...x...' }, d2: { kick: 'x.....x.x.......', tamb: '..x...x...x...x.', ratl: '....x.......x...' }, d3: { toml: '..x..x....x..x.x', crash: 'x...............' }, dx: { timp: 'x.xxx.x.x.xxx.xx', crash: 'x.......x.......', msnr: 'xxxxx.xxxxxxx.xx' }, fl: ['msnr', 'timp', 'toml'], hd: 'timp' },
bonecrypt_ottoline: { n: 'Measured Twice', bpm: [118, 126, 136], root: 43, sc: 'harmonic', rv: 'room', sw: .2,   // a tango for hammer, saw and six lids
  ch: { A: '0 0 3 3 4 4 0 0', B: '5 5 0 0 1 1 4 4', X: '0 3 4 0' },
  A: '0e 2e 4e 2e 0q rq | 4e 3e 2e 1e 0q rq | 3e 5e 7e 5e 3q rq | 7e 8e 7e 5e 3q rq | 6e 8e 6e 4e 6q rq | 11q. 10e 8q 6q | 7q 4q 2q 4q | 0h. rq', B: '9q. 8e 7q 5q | 7h. rq | 7q. 5e 4q 2q | 4h. rq | 8q. 7e 5q 3q | 5q 3q 1h | 4q 6q 8q 10q | 11h. rq', X: '7e 9e 11e 9e 7e 9e 11q | 10e 12e 14e 12e 10e 12e 14q | 13e 11e 10e 8e 6e 8e 10e 11e | 7q 11q 7q rq',
  ld: ['banjo', 1, 1.28], ld2: ['viol', 1, .6], lx: ['viol', 1, .7], ct: ['clar', 1, .45], bs: ['ubass', -1, 'x.....x.5...7...', 1, 3], bx: ['ubass', -1, 'x...5...x.5.7.o.', 1.05, 3], ar: ['harpsi', 1, '..0...1...2...1.', .4], pd: ['low', .22],
  d1: { wood: 'x...x.x...x.....', woodl: '............x.xx', stomp: 'x.......x.......', shak: '..x...x...x...x.' }, d2: { bonk: '....x.......x...', kick: 'x.....x...x.....', cast: 'x.xx..x.x.xx..x.' }, d3: { snare: '....x.......x..x', anvil: '..x.......x.....' }, dx: { bonk: 'x.x.x.xxx.x.x.xx', stomp: 'x...x...x...x...', clap: '....x.......x...' }, fl: ['wood', 'bonk', 'woodl'], hs: 'low', ho: 1, hd: 'bonk' },
sewers_toadking: { n: 'Is That Supper?', bpm: [134, 146, 160], root: 41, sc: 'major', rv: 'cave',   // an oompah band, half submerged
  ch: { A: '0 0 4 4 4 4 0 0', B: '3 3 0 0 1 1 4 4', X: '0 5 3 4' },
  A: '4q 2e 4e 7q 4q | 2q 4e 2e 0h | 3q 1e 3e 6q 3q | 1q 3e 1e -1h | 8e 8e 6e 8e 10q 8q | 6q 8e 6e 4h | 7e 9e 7e 4e 2e 4e 2e 1e | 0q 4q 0q rq', B: '5q. 7e 10h | 10e 9e 7e 5e 3h | 4q. 7e 9h | 9e 7e 4e 2e 0h | 8q. 10e 8h | 8e 5e 3e 1e 5h | 6q 6q 8q 8q | 11h 8h', X: '7q 7e 9e 11q 9q | 9q 9e 12e 14q 12q | 10q 10e 12e 14q 12q | 13q 11q 10q 8q',
  ld: ['clar', 1, .85], ld2: ['acc', 1, .6], lx: ['brass', 1, .6], ct: ['acc', 0, .4], bs: ['tuba', -1, 'x...5...x...5.7.', 1, 3], bx: ['tuba', -1, 'x.x.5.5.x.x.5.7.', 1.1, 2], ar: ['acc', 1, '..0...0...0...0.', .5, 0, 1], pd: null,
  d1: { thud: 'x...x...x...x...', clap: '..x...x...x...x.', bub: '......x......x.x' }, d2: { msnr: '..x...x...x.x.x.', drip: 'x..x..x...x..x..', cow: 'x...x...x...x.x.' }, d3: { toml: 'x..x..x.x..x..x.', crash: '........x.......' }, dx: { stomp: 'x...x...x...x...', msnr: '..x...x...x...xx', crash: 'x.......x.......', cow: 'x.x.x.x.x.x.x.x.' }, fl: ['bub', 'tom', 'toml'], hs: 'tuba', ho: 0, hd: 'stomp' },
sewers_sluice: { n: 'Floodgate', bpm: [150, 159, 171], m: 12, root: 40, sc: 'minor', rv: 'cave',   // a shanty with the sea on the wrong side of the door
  ch: { A: '0 0 6 6 0 6 4 0', B: '5 6 0 0 5 6 4 4', X: '0 5 2 6' },
  A: '0q 0e 2q 3e | 4q 4e 4q. | 6q 5e 3q 1e | 1q. rq. | 7q 7e 7q 6e | 6q 8e 10q. | 8q 6e 4q 1e | 0h.', B: '9q. 7q 5e | 8q. 6q. | 7q 6e 4q 2e | 4h. | 9q. 9q 7e | 10q. 8q. | 8q 9e 8q 6e | 8h.', X: '7q. 9q. | 9q 8e 7q. | 9q. 11q. | 13q 11e 10q.',
  ld: ['mchoir', 1, .95], ld2: ['acc', 1, .6], lx: ['mchoir', 1, 1], ct: ['reed', 0, .4], bs: ['tuba', 0, 'x...x.5...x.', .8, 3], bx: ['ebass', 0, 'x.x.x.x.x.5.', .8, 2], ar: ['acc', 1, '0.0.1.0.0.2.', .3], pd: ['low', .25],
  d1: { stomp: 'x.....x.....', chain: '......x.....', bodh: 'x.x.oox.x.oo' }, d2: { clank: '......x.....', toml: 'x...x.x...x.', steam: 'x...........' }, d3: { taiko: 'x.....x..x..', msnr: 'x.xxx.x.xxx.' }, dx: { taiko: 'x..x..x..x..', crash: 'x.....x.....', chain: '......x.....', stomp: 'x.....x.....' }, fl: ['bodh', 'toml', 'taiko'], hs: 'mchoir', ho: 1, hd: 'chain' },
rootruin_oakenhart: { n: 'It Was Spring', bpm: [168, 174, 186], m: 12, root: 50, sc: 'dorian', rv: 'hall',   // the hunt, from the stag's side
  ch: { A: '0 0 3 0 0 6 3 4', B: '2 6 3 0 2 6 4 4', X: '0 6 3 4' },
  A: '0q 4e 4q 4e | 7q. 4q. | 5q 7e 5q 3e | 4h. | 7q 7e 9q 8e | 8q. 6q. | 5q 7e 10q 7e | 8h.', B: '9q. 6q 4e | 8q. 6q. | 7q 5e 3q 5e | 4h. | 9q. 11q 9e | 10q. 8q. | 8q 11e 13q 11e | 11h.', X: '7q 11e 11q 11e | 13q. 10q. | 12q 14e 12q 10e | 11q. 8q.',
  ld: ['horn', 1, .95], ld2: ['viol', 1, .55], lx: ['brass', 1, .66], ct: ['str', 0, .5], bs: ['low', -1, 'x...x.x...x.', .8, 3], bx: ['tuba', -1, 'x.x.x.x.x.x.', .9, 2], ar: ['harp', 1, '0.1.2.3.2.1.', .4], ax: ['whist', 2, '3.2.1.0.1.2.', .4], pd: ['str', .2],
  d1: { bodh: 'X.o.x.X.o.x.', taiko: 'x...........', wood: '....x.....x.' }, d2: { toml: 'x...x.x...x.', tamb: '......x.....' }, d3: { taiko: 'x.....x...x.', msnr: 'x.oox.x.oox.' }, dx: { taiko: 'x...x.x...x.', crash: 'x...........', bodh: 'xxxxxxxxxxxx' }, fl: ['bodh', 'toml', 'taiko'], hs: 'horn', ho: 0, hd: 'taiko' },
rootruin_quill: { n: 'Tell the Bees', bpm: [156, 164, 174], root: 47, sc: 'minor', rv: 'room',   // the fiddles are the swarm
  ch: { A: '0 0 3 3 0 0 4 4', B: '5 2 6 0 5 2 4 4', X: '0 5 3 4' },
  A: '7s 6#s 6s 5#s 5s 4s 3#s 3s 2#s 3s 3#s 4s 5s 5#s 6s 6#s | 7e 4e 2e 4e 7q rq | 10s 9#s 9s 8s 7#s 7s 6#s 6s 5#s 6s 6#s 7s 7#s 8s 9s 9#s | 10e 7e 5e 7e 10q rq | 7s 6#s 7s 8s 9s 8s 7s 6#s 7s 6#s 7s 8s 9s 8s 9s 10s | 11e 9e 7e 9e 11q rq | 8s 7s 8s 9s 8s 7s 6s 5s 4s 5s 6s 7s 8s 9s 10s 10#s | 11q 8q 4q rq', B: '9h. 7q | 9h 4h | 8h. 6q | 7h. rq | 9h. 12q | 11h 9h | 8q 9q 8q 6q | 8h. rq', X: '7s 9s 11s 9s 7s 9s 11s 9s 14q 11q | 12s 9s 7s 9s 12s 9s 7s 9s 14q 12q | 10s 12s 14s 12s 10s 12s 14s 12s 17q 14q | 15s 13s 11s 13s 15s 13s 11s 13s 11q 8q',
  ld: ['viol', 1, .62], ld2: ['clar', 1, .62], lx: ['viol', 1, .7], ct: ['low', 1, .5], bs: ['ubass', -1, 'x.......x...5...', .9, 4], bx: ['low', -1, 'xxxxxxxxxxxxxxxx', .7, 1], ar: ['spic', 1, '0101010112121212', .34], pd: ['str', .24],
  d1: { shak: 'xoxoxoxoxoxoxoxo', kick: 'x.......x.......', rim: '....x.......x...' }, d2: { bodh: 'x.xxx.x.x.xxx.x.', tamb: '..x...x...x...x.' }, d3: { snare: '....x.......x.oo', toml: 'x..x..x...x..x..' }, dx: { snare: 'xxxxxxxxxxxxxxxx', kick: 'x...x...x...x...', crash: 'x...............' }, fl: ['shak', 'tom', 'toml'], hs: 'spic', ho: 1, hd: 'toml' },
// ------------------------------------------------------------ BOSSES, floor 2
foundry_boss: { n: 'Ten to Five', bpm: [96, 107.143, 117.647], root: 45, sc: 'minor', rv: 'hall', up: [0, 0, 0],   // two beats = one tick of the hands, in every phase. X is the hour bell
  form: ['ABAB', 'BAAB'], ch: { A: '0 4 5 6 0 4 5 4', B: '0 0 5 5 3 3 4 4', X: '0 4 2 5' },
  A: '2q 0q 1q -3q | -3q 1q 2q 1q | 5q. 4e 2q 0q | 1h. rq | 9q 7q 8q 4q | 4q 8q 9q 8q | 7e 9e 12e 9e 7e 5e 4e 2e | 4h. rq', B: '0s 2s 4s 2s 7s 4s 2s 4s 0s 2s 4s 2s 7s 4s 9s 7s | 8e 7e 4e 2e 4q rq | 0s 2s 5s 2s 7s 5s 2s 5s 0s 2s 5s 2s 9s 7s 12s 9s | 11e 9e 7e 5e 7q rq | 3s 5s 7s 5s 10s 7s 5s 7s 3s 5s 7s 5s 12s 10s 7s 5s | 7e 5e 3e 5e 10q rq | 4s 6s 8s 6s 11s 8s 6s 8s 4s 6s 8s 6s 13s 11s 8s 6s | 8q 11q 4q rq',
  X: '9h 7h | 8h 4h | 4h 8h | 9h 7h', ld: ['bell', 1, .8], ld2: ['brass', 0, .62], lx: ['organ', 1, .8], ct: ['horn', 0, .5], bs: ['ebass', -1, 'x.xxx.xxx.xxx.xo', .72, 2], bx: ['ebass', -1, 'x...x.x.x...x.xx', .85, 4], ar: ['harpsi', 1, '0.2.1.2.0.3.1.2.', .4], ax: ['harpsi', 1, '0123210101232101', .5], pd: ['low', .3],
  d1: { tick: 'x...x...x...x...', tock: '..x...x...x...x.', kick: 'x.....x.x.......', snare: '....x.......x...', gear: 'xx.x..xxxx.x..xx' }, d2: { anvil: '......x.......x.', hat: 'xxxxxxxxxxxxxxxx', toml: 'x..x......x.....' }, d3: { kick: '..x.......x.x...', clank: '....x.......x..x' }, dx: { tick: 'x...x...x...x...', tock: '..x...x...x...x.', timp: 'x.......x.......', toml: '....x.xx....x.xx', gear: 'xxxxxxxxxxxxxxxx' }, fl: ['snare', 'clank', 'toml'], hs: 'brass', ho: 0, hd: 'clank' },
foundry_nine: { n: 'All Aboard', bpm: [126, 138, 152], root: 40, sc: 'dorian', rv: 'dry',   // a railway blues that does not stop at your station
  ch: { A: '0 0 0 0 3 3 0 4', B: '3 3 0 0 6 6 4 4', X: '0 2 3 4' },
  A: '0e 2e 3e 4e 6q 4q | 3e 2e 0e -1e 0h | 0e 2e 3e 4e 7q 6q | 4h. rq | 5e 4e 3e 5e 7q 5q | 8e 7e 5e 3e 5h | 7e 6e 4e 3e 2e 3e 2e 0e | 1q 4q 1q rq', B: '10h. 9e 7e | 10e 9e 7e 5e 3h | 9h. 7e 6e | 7h. rq | 8h. 6e 8e | 10q 8q 6h | 8e 9e 8e 6e 4q 1q | 4h. rq', X: '7e 7e 9e 7e 11q 9q | 11e 11e 13e 11e 9q 6q | 10e 10e 12e 10e 14q 12q | 11e 13e 11e 10e 8q 4q',
  ld: ['reed', 1, .8], ld2: ['banjo', 1, .85], lx: ['brass', 1, .66], ct: ['horn', 1, .4], bs: ['ebass', 0, 'x.x.3.5.7.5.3.x.', .7, 2], bx: ['ebass', 0, 'xxxxxxxxxxxxxxxx', .72, 1], ar: ['guit', 1, '..0...1...0...2.', .5], pd: null,
  d1: { snare: 'ooxoooxoooxoooxo', kick: 'x...x...x...x...', steam: '............x...' }, d2: { shak: 'xxxxxxxxxxxxxxxx', anvil: 'x.......x.......', clank: '..x...x...x...x.' }, d3: { toml: 'x.xxx.xxx.xxx.xx', cow: '....x.......x...' }, dx: { kick: 'x.x.x.x.x.x.x.x.', snare: 'xoxxxoxxxoxxxoxx', crash: 'x.......x.......', steam: '....x.......x...' }, fl: ['snare', 'clank', 'toml'], hs: 'reed', ho: 1, hd: 'clank' },
fungal_boss: { n: 'Every First Cry', bpm: [138, 147, 159], m: 12, root: 48, sc: 'harmonic', rv: 'cave', ec: .35,   // a waltz for a very large midwife
  ch: { A: '0 0 3 4 0 5 4 4', B: '5 5 0 0 3 3 4 4', X: '0 5 3 4' },
  A: '4h. | 5q 4q 2q | 3h. | 4q 3q 1q | 0h 2q | 5h 7q | 6h. | 4h.', B: '9h 7q | 5h 7q | 9q 8q 7q | 4h. | 10h 7q | 5h 10q | 11q 10q 8q | 6h.', X: '7q 11q 9q | 12h 9q | 10q 14q 12q | 13h 11q',
  ld: ['choir', 1, 1], ld2: ['ther', 1, .7], lx: ['choir', 1, 1.1], ct: ['low', 1, .5], bs: ['sub', -1, 'x...........', 1, 9], bx: ['low', -1, 'x.x.x.x.x.x.', .9, 2], ar: ['harp', 1, '0.1.2.3.4.3.', .5], ax: ['harp', 1, '012343210123', .6], pd: ['mchoir', .3],
  d1: { taiko: 'x...........', bub: '....x...x...', shak: '....x...x...', heart: 'x...........' }, d2: { bodh: 'x.xx..x.xx..', clap: '....x...x...' }, d3: { toml: 'x..x..x..x..', tamb: '..x...x...x.' }, dx: { taiko: 'x...x...x...', crash: 'x...........', bodh: 'xxxxxxxxxxxx' }, fl: ['bub', 'tom', 'toml'], hs: 'mchoir', ho: 0, hd: 'taiko' },
fungal_morel: { n: 'Where Does It Hurt?', bpm: [104, 112, 122], root: 44, sc: 'harmonic', rv: 'room', sw: .3,   // house-call swing, with something wrong in the left hand
  ch: { A: '0 0 1 4 0 0 1 4', B: '3 3 0 0 5 5 4 4', X: '0 3 1 4' },
  A: '0e re 2e re 4e 3#e 4q | 7e 6e 4e 2e 0q rq | 1e re 3e re 5e 4#e 5q | 6e 4e 3e 1e -1q rq | 0e re 2e re 4e 3#e 4q | 9e 8e 7e 4e 7q rq | 8e 7e 5e 3e 1e 3e 5q | 4q 6q 8q rq', B: '10q. 9e 7q 5q | 7q. 5e 3h | 9q. 7e 4q 2q | 4h. rq | 9q. 8e 7q 5q | 7q 5q 2h | 6q 6e 8e 11q 8q | 10q 8q 6q rq', X: '7q 7e 9e 11q 10#e 11e | 12q 10e 7e 10h | 8q 8e 10e 12q 11#e 12e | 13q 11e 8e 6h',
  ld: ['clar', 1, .9], ld2: ['glass', 1, .9], lx: ['brass', 1, .6], ct: ['reed', 0, .4], bs: ['ubass', -1, 'x...3...5...7...', 1.05, 4], bx: ['ubass', -1, 'x.x.3.3.5.5.7.7.', 1.05, 2], ar: ['harpsi', 1, '......1.......2.', .5], pd: ['low', .18, [0, 3]],
  d1: { ride: 'x...x.x.x...x.x.', kick: 'x.........x.....', rim: '....x.......x...', clik: '..............x.' }, d2: { snare: '......o.....o..o', bonk: '..x.......x.....', heart: 'x.......x.......' }, d3: { toml: 'x..x..x...x..x..', clap: '....x.......x...' }, dx: { kick: 'x...x...x...x...', snare: '..x...x...x...x.', crash: 'x.......x.......', ride: 'x.x.x.x.x.x.x.x.' }, fl: ['snare', 'bonk', 'toml'], hs: 'clar', ho: 1, hd: 'gong' },
library_boss: { n: 'Shhh', bpm: [132, 142, 154], root: 43, sc: 'harmonic', rv: 'hall',   // everybody creeps. She does not
  ch: { A: '0 0 4 4 0 3 4 0', B: '5 5 0 0 1 1 4 4', X: '0 5 3 4' },
  A: '0e re 2e re 4e re 2e re | 7e 6e 4e 3e 2q rq | 1e re 3e re 4e re 6e re | 8e 6e 4e 3e 1q rq | 0e 2e 4e 7e 9q 7q | 10e 9e 7e 5e 3q 5q | 6e 8e 6e 4e 3e 1e -1e 1e | 0q rq 0q rq', B: '9q. 8e 9q 7q | 5h. rq | 7q. 6#e 7q 4q | 2h. rq | 8q. 7e 8q 5q | 3h 1h | 4e 6e 8e 11e 10q 8q | 6h. rq', X: '7e 9e 11e 14e 13e 11e 9e 7e | 9e 12e 14e 16e 14e 12e 9e 7e | 10e 12e 14e 17e 14e 12e 10e 9e | 8e 11e 13e 15e 13q 11q',
  ld: ['pizz', 2, 1.6], ld2: ['celes', 2, .8], lx: ['str', 1, .85], ct: ['clar', 1, .4], bs: ['pizz', -1, 'x.......5.......', 1.2, 4], bx: ['low', -1, 'x.xxx.xxx.xxx.xx', .85, 1], ar: ['harpsi', 1, '..0...1...2...1.', .38], ax: ['harpsi', 2, '0123210101232101', .5], pd: ['str', .14],
  d1: { tick: 'x...x...x...x...', type: '..xx..x...xx.xx.', kick: 'x.......x.......', rim: '....x.......x...' }, d2: { cast: 'x.x.x.x.x.x.x.x.', thud: 'x.....x...x.....', tamb: '....x.......x...' }, d3: { snare: '....x..o....x.oo', toml: 'x..x..x..x..x...' }, dx: { timp: 'x...x...x...x...', msnr: 'x.xxx.xxx.xxx.xx', crash: 'x.......x.......' }, fl: ['type', 'wood', 'thud'], hs: 'str', ho: 0, hd: 'thud' },
library_errata: { n: 'Stet', bpm: [150, 160, 172], m: 14, root: 45, sc: 'minor', rv: 'dry', ec: .3,   // seven-eight. Every phrase plays a wrong note, then goes back and corrects it
  ch: { A: '0 0 5 5 3 3 4 4', B: '5 6 0 0 5 6 4 4', X: '0 5 2 6' },
  A: '0e 2e 4e 3#e 4q. | 0e 2e 4e 4e 7q. | 5e 7e 9e 8be 9q. | 5e 7e 9e 9e 12q. | 3e 5e 7e 6#e 7q. | 3e 5e 7e 7e 10q. | 4e 6e 8e 7#e 8q. | 11e 8e 6e 4e 1q.', B: '9q 7q 5q. | 10q 8q 6q. | 9e 8e 7e 4e 2q. | 4h rq. | 9q 12q 9q. | 10q 13q 10q. | 11e 10e 8e 6e 4q. | 8h rq.', X: '7e 7e 9e 7e 11q. | 12e 12e 9e 7e 12q. | 11e 11e 13e 11e 9q. | 13e 13e 10e 8e 6q.',
  ld: ['pls', 1, .6], ld2: ['sq', 1, .5], lx: ['saw', 1, .55], ct: ['glass', 1, .5], bs: ['ebass', -1, 'x...x...x.x.5.', .78, 3], bx: ['ebass', -1, 'xxxxxxxxxxxxxx', .7, 1], ar: ['syn', 1, '0120120120123.', .36], ax: ['syn', 1, '01230123012343', .5], pd: ['choir', .22],
  d1: { type: 'xx.xx.xx.x.xxx', kick: 'x...x...x.....', snare: '..........x...', glit: '......x......x' }, d2: { hat: 'x.x.x.x.x.x.x.', clik: '...x...x....x.', toml: 'x.......x.....' }, d3: { snare: '..o...o...x..x', glit: 'xx......xx....' }, dx: { kick: 'x.x.x.x.x.x.x.', snare: '....x.....x.xx', crash: 'x.............', glit: 'x..x..x..x..x.' }, fl: ['type', 'glit', 'snare'], hs: 'sq', ho: 1, hd: 'whip' },
// ------------------------------------------------------------ BOSSES, floor 3
frost_sisters: { n: 'No, She Goes First', bpm: [150, 160, 172], m: 12, root: 45, sc: 'minor', rv: 'vast',   // a strict canon: one sister sings, the other follows four bars behind
  ch: { A: '0 5 3 4 0 5 3 4', B: '2 6 5 4 2 6 5 4', X: '0 5 2 6' }, can: 4,
  A: '7q 4e 2q 4e | 5q. 7q. | 7q 5e 3q 5e | 4q. 8q. | 9q 7e 4q 7e | 9q 7e 5q. | 10q 7e 5q 3e | 6q 4e 1q.', B: '6q. 9q 8e | 8q 6e 3q. | 7q 9e 12q 9e | 8q. 4q. | 11q. 9q 6e | 10q 8e 6q. | 5q 7e 9q 7e | 8h.', X: '7e 9e 11e 14q 11e | 12e 9e 12e 14q 12e | 11e 13e 16e 13q 11e | 13e 10e 8e 10q 8e',
  ld: ['viol', 1, .66], ld2: ['flute', 1, .8], lx: ['choir', 1, 1], ct: ['flute', 1, .6], pan: { ld: -.45, ct: .45 }, bs: ['sub', -1, 'x.....5.....', .9, 5], bx: ['low', -1, 'x.x.x.x.x.x.', .85, 2], ar: ['celes', 1, '0.1.2.3.2.1.', .5], ax: ['celes', 2, '012321012321', .6], pd: ['glass', .22],
  d1: { tamb: 'x..x..x..x..', kick: 'x.....x.....', cast: '....x.....x.' }, d2: { snare: '......x.....', shak: 'xxxxxxxxxxxx' }, d3: { taiko: 'x.....x..x..', ride: 'x..x..x..x..' }, dx: { taiko: 'x..x..x..x..', crash: 'x...........', tamb: 'xxxxxxxxxxxx' }, fl: ['tamb', 'tom', 'toml'], hs: 'choir', ho: 0, hd: 'tamb' },
frost_halloran: { n: 'Leave That One Lit', bpm: [92, 99, 108], root: 38, sc: 'minor', rv: 'vast', ec: .4,   // boots in snow, one small light
  ch: { A: '0 0 5 5 3 3 4 4', B: '2 6 0 5 2 6 4 4', X: '0 5 2 6' },
  A: '0q. 2e 4h | 3q 2q 1q 0q | 5q. 7e 9h | 8q 7q 5h | 7q. 5e 3h | 5q 7q 10h | 8q. 9e 8q 6q | 4h. rq', B: '9q. 11e 9h | 8q 6q 8h | 7q. 9e 11h | 9q 7q 5h | 9q. 11e 13h | 13q 10q 8h | 8q 6q 4q 6q | 8h. rq', X: '7q. 9e 11h | 12q. 11e 9q 7q | 11q. 13e 16h | 15q 13q 10q 8q',
  ld: ['horn', 1, .95], ld2: ['mchoir', 2, .7], lx: ['brass', 2, .6], ct: ['low', 1, .5], bs: ['low', 0, 'x.......x.....7.', .85, 7], bx: ['ebass', 0, 'x..x..x.x..x..x.', .8, 3], ar: ['box', 2, '....0...2...1...', .55], ax: ['box', 3, '0.2.1.3.2.1.2.3.', .5], pd: ['mchoir', .26],
  d1: { stomp: 'x.......x.......', taiko: '......o.x.......', chain: '....x.......x...', snare: '........x.......' }, d2: { toml: 'x..x..x...x..x..', msnr: '........x..xx.xx' }, d3: { taiko: 'x..x..x.x..x..x.', timp: 'x.......x.......' }, dx: { taiko: 'x..xx..xx..xx.xx', crash: 'x.......x.......', stomp: 'x...x...x...x...' }, fl: ['msnr', 'toml', 'taiko'], hs: 'brass', ho: 1, hd: 'taiko' },
forge_smith: { n: 'Somebody Owes Me', bpm: [140, 148, 160], root: 40, sc: 'phrygian', rv: 'hall', g: .7,   // heavy metal, literally
  ch: { A: '0 0 0 1 0 0 6 1', B: '5 5 3 3 1 1 0 0', X: '0 5 6 1' },
  A: '0e 0s 0s 1e 0e 3e 0e 1q | 0e 0s 0s 4e 0e 3e 1e 0q | 0e 0s 0s 1e 0e 3e 0e 5q | 5e 4e 3e 1e 3q 1q | 7q. 8e 7q 4q | 7q 10q 8q 7q | 6e 8e 10e 8e 6e 5e 3e 1e | 1q 3q 5q rq', B: '9h. 7q | 5q 7q 9h | 10h. 9q | 7h. rq | 8h. 7q | 5q 3q 1h | 4q 7q 9q 8q | 7h. rq', X: '7q. 8e 11h | 12q. 11e 9h | 13q. 12e 10h | 12q 10q 8q 5q',
  ld: ['dist', 1, .5], ld2: ['brass', 1, .6], lx: ['brass', 1, .72], ct: ['dist', 0, .3], bs: ['ebass', 0, 'x.xxx.x.x.xxx.x.', .75, 2], bx: ['dist', 0, 'x.xxx.xxx.xxx.xx', .5, 2], ar: ['dist', 0, '0.000.0.0.000.0.', .22, 0, .9], pd: ['low', .25],
  d1: { anvil: 'x...x...x...x...', kick: 'x.xx..x.x.xx..x.', snare: '....x.......x...' }, d2: { taiko: 'x.....x.x.....x.', hat: 'x.x.x.x.x.x.x.x.', clank: '..............x.' }, d3: { kick: 'xxxxxxxxxxxxxxxx', crash: 'x.......x.......' }, dx: { taiko: 'x..x..x.x..x..x.', anvil: 'x...x...x...x...', kick: 'xxxxxxxxxxxxxxxx', crash: 'x.......x.......', snare: '....x.......x..x' }, fl: ['snare', 'toml', 'anvil'], hs: 'dist', ho: 0, hd: 'anvil' },
forge_hound: { n: 'Good Boy', bpm: [168, 178, 190], root: 43, sc: 'mixo', rv: 'room',   // he hears a whistle. He has always heard a whistle
  ch: { A: '0 0 3 0 0 0 4 4', B: '6 3 0 0 6 3 4 4', X: '0 6 3 4' },
  A: '4e 5e 7q 7e 5e 4e 2e | 4q 7q 4h | 5e 7e 10q 10e 8e 7e 5e | 7q. 4e 2h | 4e 5e 7q 7e 9e 7e 5e | 4e 2e 1e 2e 0h | 6e 8e 11e 8e 6e 4e 3e 1e | 4q 8q 4q rq', B: '8q 10q 13q 10q | 12h 10h | 9e 8e 7e 8e 9q 11q | 9h. rq | 8q 10q 13q 15q | 14h 12h | 11e 10e 8e 6e 8q 10q | 11h. rq', X: '14q 11e 9e 11q 9q | 13q 10e 8e 10q 8q | 12q 10e 7e 10q 12q | 13e 11e 8e 11e 13q 15q',
  ld: ['whist', 1, .9], ld2: ['viol', 1, .62], lx: ['whist', 1, 1], ct: ['banjo', 1, .5], bs: ['ubass', -1, 'x...5...x...5.7.', 1.1, 3], bx: ['ebass', -1, 'x.x.5.5.x.x.7.7.', .8, 2], ar: ['banjo', 1, '0.1.2.1.0.2.1.2.', .5], pd: null,
  d1: { kick: 'x...x...x...x...', snare: '..x...x...x...xo', clap: '....x.......x...' }, d2: { tamb: 'x.x.x.x.x.x.x.x.', cow: 'x..x..x...x.....', stomp: 'x.......x.......' }, d3: { snare: '..xo..xo..xo..xx', toml: 'x.....x.x.....x.' }, dx: { kick: 'x...x...x...x...', snare: '..x...x...x...xx', crash: 'x.......x.......', stomp: 'x...x...x...x...' }, fl: ['snare', 'tom', 'toml'], hs: 'brass', ho: 0, hd: 'taiko' },
sands_sphinx: { n: 'One Question Left', bpm: [118, 126, 136], root: 47, sc: 'hijaz', rv: 'cave', ec: .25,   // the tune asks, and stops, and nobody knows
  ch: { A: '0 0 1 1 6 6 1 0', B: '3 3 0 0 1 1 6 6', X: '0 1 3 1' },
  A: '0e 1e 2e 4e 5e 4e 2q | 4e 5e 7e 5e 4q rq | 5e 3e 1e 3e 5e 7e 8q | 7e 5e 3e 1e 3q rq | 6e 8e 10e 8e 6q 3q | 1e 3e 6e 8e 10q rq | 8e 7e 5e 4e 3e 1e 3q | 2q 4q 7q rq', B: '7q. 5e 7q 10q | 10q. 8e 7h | 9q. 7e 9q 11q | 11h. rq | 12q. 10e 8q 5q | 8h 10h | 10e 8e 6e 8e 10e 11e 13q | 13h. rq', X: '7e 8e 9e 11e 14q 11q | 12e 10e 8e 10e 12q 15q | 14e 12e 10e 12e 14q 17q | 15e 14e 12e 10e 8q 5q',
  ld: ['oud', 1, .95], ld2: ['reed', 1, .7], lx: ['choir', 1, 1], ct: ['mchoir', 0, .5], bs: ['ubass', -1, 'x..x..x.5...x...', 1, 3], bx: ['low', -1, 'x..x..x.x..x..x.', .9, 3], ar: ['oud', 0, '0.0010020.001002', .42], ax: ['oud', 1, '0121012101210121', .5], pd: ['mchoir', .24, [0, 4]],
  d1: { dum: 'X..x..x.X.......', tek: '..x..x.x..x.xx.x', tamb: '....x.......x...' }, d2: { taiko: 'x.....x.x.......', clap: '....x.......x...', shak: 'xxxxxxxxxxxxxxxx' }, d3: { toml: 'x..x..x.x..x..x.', cast: '..xx..xx..xx..xx' }, dx: { taiko: 'x..x..x.x..x..xx', crash: 'x.......x.......', dum: 'x.x.x.x.x.x.x.x.' }, fl: ['tek', 'dum', 'taiko'], hs: 'mchoir', ho: 0, hd: 'gong' },
sands_ibbet: { n: 'Hold It', bpm: [122, 131, 142], root: 45, sc: 'harmonic', rv: 'dry', ec: .3, sw: .1,   // reads the same backwards. Sooner or later it does
  ch: { A: '0 3 4 0 0 4 3 0', B: '5 0 3 4 4 3 0 5', X: '0 3 3 0' },
  A: '0e 2e 4e 2e 7q 4q | 3e 5e 7e 5e 10q 7q | 6e 8e 11e 8e 6q 4q | 7q 4q 2q rq | rq 2q 4q 7q | 4q 6q 8e 11e 8e 6e | 7q 10q 5e 7e 5e 3e | 4q 7q 2e 4e 2e 0e', B: '9q. 7e 5h | 7q. 4e 2h | 5q. 7e 10h | 8h. rq | rq 8h. | 10h 7e 5q. | 2h 4e 7q. | 5h 7e 9q.', X: '7e 9e 11e 9e 14q 11q | 10e 12e 14e 12e 17q 14q | 14q 17q 12e 14e 12e 10e | 11q 14q 9e 11e 9e 7e',
  ld: ['harpsi', 1, .9], ld2: ['clar', 1, .75], lx: ['harpsi', 2, 1], ct: ['ther', 1, .4], bs: ['ubass', -1, 'x...5...x...5...', 1, 3], bx: ['low', -1, 'x.x.5.5.5.5.x.x.', .85, 2], ar: ['pizz', 1, '..0...1...2...1.', .5], ax: ['marimba', 1, '0123210001232100', .6], pd: ['glass', .2],
  d1: { clik: 'x.......x.......', dum: 'x.....x.........', tek: '....x.......x.x.', tock: '..x...x...x...x.' }, d2: { kick: 'x...x...x...x...', shak: 'x.xxx.xxx.xxx.xx', cast: '....x.......x...' }, d3: { snare: '....x.......x..o', toml: 'x..x..x...x..x..' }, dx: { swell: '........x.......', kick: 'x...x...x...x...', clik: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', crash: 'x...............' }, fl: ['clik', 'tek', 'dum'], hs: 'harpsi', ho: 1, hd: 'clik' },
// ------------------------------------------------------------ BOSSES, floor 4
void_astronomer: { n: 'One Thousand and Eleven', bpm: [144, 152, 164], root: 50, sc: 'lydian', rv: 'vast', ec: .4,   // counting, faster
  ch: { A: '0 0 1 1 5 5 1 4', B: '2 5 1 4 2 5 1 1', X: '0 1 5 1' },
  A: '4q. 7e 8q 7q | 6h 4h | 5q. 8e 10q 8q | 7h 5h | 9q. 7e 5q 7q | 12h 9h | 10q 8q 7q 5q | 6q 8q 11q rq', B: '11q. 9e 6h | 9q. 7e 5h | 8q. 10e 12h | 11h. rq | 13q. 11e 9h | 12q. 9e 7h | 8e 10e 12e 14e 15q 12q | 15h. rq', X: '14h. 11q | 15h. 12q | 16h 14q 12q | 15h 12h',
  ld: ['syn', 1, .85], ld2: ['ther', 1, .7], lx: ['choir', 1, 1.15], ct: ['choir', 0, .5], bs: ['syn', -1, 'x..x..x.x..x..5.', .95, 3], bx: ['organ', -1, 'x.......x.......', .9, 8], ar: ['box', 2, '0123012301240123', .42], ax: ['syn', 1, '0123432101234321', .5], pd: ['choir', .28, [0, 2, 4, 6]],
  d1: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tick: 'x...x...x...x...' }, d2: { ride: 'x...x...x...x...', tom: '..x..x....x..x..' }, d3: { glit: '.x..x.x..x..x.x.', taiko: 'x.......x..x....' }, dx: { taiko: 'x.....x.x.....x.', crash: 'x.......x.......', timp: 'x.......x.......', ride: 'x.x.x.x.x.x.x.x.' }, fl: ['snare', 'tom', 'toml'], hs: 'choir', ho: 0, hd: 'gong' },
void_parallax: { n: 'Good Night, Good Night', bpm: [140, 148, 160], root: 47, sc: 'dorian', rv: 'vast', ec: .5,   // two towers, left and right. The high notes are B-A-C-K B-Y in Morse
  ch: { A: '0 6 3 3 0 6 4 4', B: '2 6 0 3 2 6 4 4', X: '0 2 6 3' }, can: 1, pan: { ld: -.75, ct: .75, ar: 0 },
  A: '7q. 8e 7q 4q | 6h. rq | 5q. 7e 10q 7q | 5h. rq | 9q. 8e 7q 4q | 8h. rq | 8q. 6e 4q 6q | 8h. rq', B: '9h 11q 9q | 8h 6h | 7h 9q 7q | 5h. rq | 9h 11q 13q | 13h 10h | 11q 8q 6q 8q | 8h. rq', X: '7q 9q 11q 14q | 13q 11q 9q 11q | 13q 10q 8q 13q | 12q 14q 10q 12q',
  ld: ['syn', 1, .9], ld2: ['glass', 1, 1], lx: ['saw', 1, .6], ct: ['syn', 1, .6], bs: ['syn', -1, 'x.x.x.x.x.x.x.5.', .85, 2], bx: ['ebass', -1, 'x.xxx.xxx.xxx.xx', .75, 2], ar: ['pls', 3, '4...4.4.4.....4.4.......4...4.4...............4...4.4...4.......4...4.4.4.....4...4.4...4.......', .4, 1, 1.2], pd: ['choir', .24],
  d1: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', glit: '.......x......x.' }, d2: { clap: '....x.......x...', tom: 'x..x..x..x..x...', ride: 'x.x.x.x.x.x.x.x.' }, d3: { kick: '..x....x..x....x', taiko: 'x.......x.......' }, dx: { kick: 'x...x...x...x...', snare: '....x..x....x.xx', crash: 'x.......x.......', tom: 'x..x..x..x..x.x.' }, fl: ['snare', 'glit', 'tom'], hs: 'saw', ho: 0, hd: 'taiko' },
crimson_saint: { n: 'Let It Go Out, Child', bpm: [117.073, 126.316, 137.143], root: 45, sc: 'harmonic', rv: 'nave', up: [0, 0, 0],   // one bar = one turn of the rose window
  ch: { A: '0 0 4 4 0 3 4 0', B: '5 5 0 0 3 3 4 4', X: '0 5 3 4' },
  A: '7s 6s 7s re. 4s 2s 0s 2s 4s 7s 4s 2s 4s 0s | 7q 9q 7h | 8s 7s 8s re. 6s 4s 3s 4s 6s 8s 6s 4s 6s 1s | 8q 6q 4h | 7s 9s 7s 4s 9s 7s 4s 2s 7s 4s 2s 0s 4s 2s 0s 2s | 3s 5s 7s 5s 10s 7s 5s 7s 12s 10s 7s 5s 10s 7s 5s 3s | 4s 6s 8s 6s 11s 8s 6s 8s 13s 11s 8s 6s 11s 8s 6s 4s | 7h. rq', B: '9h. 7q | 9q 8q 7q 5q | 7h. 4q | 7h. rq | 10h. 12q | 10q 9q 7q 5q | 8h 11h | 10q 8q 6h', X: '7h 11h | 12h 9h | 10h 14h | 13h 11q 8q',
  ld: ['organ', 1, 1.15], ld2: ['choir', 1, .95], lx: ['choir', 1, 1.2], ct: ['mchoir', 0, .5], bs: ['organ', -1, 'x...x...x...5...', .8, 4], bx: ['organ', -1, 'x.......5.......', 1, 8], ar: ['harpsi', 1, '0.1.2.1.0.1.2.3.', .34], ax: ['organ', 1, '0121012101210123', .42], pd: ['mchoir', .3],
  d1: { timp: 'x.......x.....x.', kick: 'x.......x.......', msnr: '....x.......x...' }, d2: { taiko: 'x.....x...x.....', tamb: '....x.......x...', bell: 0 }, d3: { msnr: 'x.xxx.x.x.xxx.xx', toml: 'x..x..x...x..x..' }, dx: { taiko: 'x.......x...x.xx', timp: 'x...............', crash: 'x...............', msnr: '....x..xx...x.xx' }, fl: ['msnr', 'timp', 'taiko'], hs: 'organ', ho: 0, hd: 'gong' },
crimson_confessor: { n: 'Through One Small Window', bpm: [160, 170, 182], m: 12, root: 42, sc: 'minor', rv: 'nave',   // the Dies Irae, at a gallop, on furniture
  ch: { A: '0 4 0 0 5 6 4 0', B: '5 5 2 2 3 3 4 4', X: '0 5 6 4' },
  A: '9q. 8q. | 9q. 7q. | 8q. 6q. | 7q. 7q. | 9q. 9q 11e | 10q 9e 8q. | 6q. 8q. | 7h.', B: '12q 11e 9q. | 7q 9e 12q. | 11q 10e 9q. | 6h. | 10q 9e 7q. | 5q 7e 10q. | 8q 9e 8q 6e | 4h.', X: '14q. 13q. | 14q. 12q. | 13q. 10q. | 11q 13e 15q.',
  ld: ['mchoir', 1, 1], ld2: ['bell', 1, .7], lx: ['mchoir', 1, 1.1], ct: ['low', 1, .5], bs: ['low', 0, 'x..xx.x..xx.', .85, 2], bx: ['ebass', 0, 'x.xx.xx.xx.x', .8, 2], ar: ['harpsi', 1, '0..12.0..21.', .42], pd: ['mchoir', .24],
  d1: { stomp: 'x..xx.x..xx.', timp: 'x...........', chain: '......x.....' }, d2: { msnr: '......x..ooo', wood: 'x..xx.x..xx.' }, d3: { taiko: 'x.....x.....', toml: '...xx....xx.' }, dx: { taiko: 'x..xx.x..xx.', crash: 'x...........', msnr: 'xxxxxxxxxxxx' }, fl: ['wood', 'toml', 'taiko'], hs: 'mchoir', ho: 1, hd: 'stomp' },
crystal_oneira: { n: 'You Are In It Too', bpm: [164, 172, 182], root: 45, sc: 'minor', rv: 'vast', ec: .35,   // drum and bass for a sleeping girl
  ch: { A: '5 6 4 0 5 6 0 0', B: '3 6 2 5 3 4 0 0', X: '5 6 0 2' },
  A: '9h 7h | 8q. 10e 8q 6q | 8h 6h | 7h. rq | 9h 12h | 13q. 12e 10q 8q | 11h. 9q | 7h. rq', B: '10q. 9e 7q 5q | 8h 10h | 9q. 8e 6q 4q | 7h. rq | 10q. 12e 14q 12q | 11h 13h | 14h. 11q | 9h. rq', X: '14q. 12e 9q 12q | 15q. 13e 10q 13q | 16q. 14e 11q 14q | 13q 11q 9q 6q',
  ld: ['choir', 1, 1], ld2: ['pls', 1, .55], lx: ['choir', 1, 1.15], ct: ['glass', 1, .5], bs: ['sub', -1, 'x.....x...x.5...', 1.05, 4], bx: ['ebass', -1, 'x..x..x...x.5.7.', .85, 3], ar: ['box', 2, '3210321043213210', .42], ax: ['box', 2, '0123432101234321', .55], pd: ['choir', .22, [0, 2, 4, 6]],
  d1: { kick: 'x.........x.....', snare: '....x..o.o..x..o', hat: 'x.x.x.x.x.x.x.x.' }, d2: { glit: '..x...x..x.....x', ride: 'x...x...x...x...', kick: '..x.............' }, d3: { snare: '..o...o.....o.x.', tom: 'x..x..x.........' }, dx: { kick: 'x.x.......x..x..', snare: '....x..o.x..x.xx', crash: 'x.......x.......', glit: 'x..x..x..x..x..x' }, fl: ['snare', 'glit', 'tom'], hs: 'glass', ho: 1, hd: 'cast' },
crystal_adagio: { n: 'Would Somebody', bpm: [212, 226, 242], m: 12, root: 50, sc: 'major', rv: 'hall', wind: e => .95 + .1 * Math.max(0, Math.min(1, e.aux || 0)),   // it has the breakfast song in it. It runs down as she does
  form: ['AAB', 'ABA'], ch: { A: '0 5 3 4 0 5 1 4', B: '3 0 4 5 3 1 4 4', X: '0 5 3 4' },
  A: '7h 4q | 5h 2q | 3q 4q 5q | 4h. | 7h 4q | 5h 2q | 3q 2q 1q | rh.', B: '3h 5q | 4h 2q | 1q 2q 3q | 5h. | 10h 12q | 10q 8q 5q | 11q 8q 6q | 4h.', X: '7q 9q 11q | 12h 9q | 10q 12q 14q | 13h 11q',
  ld: ['box', 1, .9], ld2: ['celes', 1, .85], lx: ['str', 1, .85], ct: ['flute', 0, .5], bs: ['pizz', -1, 'x...........', 1.1, 4], bx: ['tuba', -1, 'x...5...5...', .85, 3], ar: ['box', 1, '....1...2...', .5], ax: ['celes', 2, '0.1.2.3.2.1.', .5], pd: ['str', .16],
  d1: { gear: 'x.x.x.x.x.x.', kick: 'x...........', tamb: '....o...o...' }, d2: { cast: '....x...x...', timp: 'x...........' }, d3: { snare: '....x...x...', msnr: 'x...o.o.o.o.' }, dx: { timp: 'x...........', crash: 'x...........', msnr: '....x...x.x.', tamb: '....x...x...' }, fl: ['tick', 'wood', 'woodl'], hs: 'celes', ho: 1, hd: 'timp' },
};
for (const k in G.scores) for (const q of ['d0', 'd1', 'd2', 'd3', 'dx']) { const D = G.scores[k][q]; for (const n in D || {}) if (!D[n]) delete D[n]; }
// measured by tools/mixdown.mjs: how far each layer of each track is turned up or down so the tune sits on top
G.mixdown = {
bonecrypt: { dr: .81, bs: .73, pd: .63, ar: 1.54, ld: 1.33, ct: 1.22 },
sewers: { dr: .95, bs: .79, pd: 2.35, ar: 4, ld: 1.93, ct: 1.48 },
rootruin: { dr: .81, bs: .64, pd: 1.12, ar: .68, ld: 1.68, ct: 1.87 },
foundry: { dr: .61, bs: .4, pd: .78, ar: 3.06, ld: 1.92, ct: 2.48 },
fungal: { dr: .87, bs: .7, pd: .87, ar: .66, ld: 1.52, ct: 1.29 },
library: { dr: .77, bs: 1.05, pd: .84, ar: 1.02, ld: .55, ct: .98 },
frost: { dr: .6, bs: .92, pd: 1.64, ar: .4, ld: 1.48, ct: 1.38 },
forge: { dr: .5, bs: .46, pd: 1.15, ar: 4, ld: 2.64, ct: 3.23 },
sands: { dr: .66, bs: .76, pd: 1.09, ar: .99, ld: 1.68, ct: 2.02 },
void: { dr: .74, bs: .78, pd: .71, ar: 2.46, ld: 1.42, ct: 1.07 },
crimson: { dr: .65, bs: 1.58, pd: .53, ar: 1.74, ld: 1.71, ct: .99 },
crystal: { dr: .7, bs: .75, pd: .7, ar: .5, ld: 2.96, ct: 1.61 },
menu: { dr: 2.79, bs: 1.21, pd: .77, ar: .93, ld: .9 },
tavern: { dr: 2.26, bs: .63, ar: 1.03, ld: 1.15 },
victory: { dr: .85, bs: .99, pd: .74, ar: .82, ld: 1.57, ct: .93 },
gameover: { bs: 1.51, pd: 1.09, ld: 1.61 },
cradle: { dr: .73, bs: .77, pd: .61, ar: 1.18, ld: 1.31, ct: 1.04 },
bonecrypt_maestro: { dr: .88, bs: 1.95, pd: 1.46, ar: 2.4, ld: 1.88, ct: 1.97 },
bonecrypt_ottoline: { dr: 1.07, bs: .78, pd: 1.47, ar: 2.25, ld: 3.84, ct: 1.79 },
sewers_toadking: { dr: 1, bs: 1.03, ar: 4, ld: 1.87, ct: 2.88 },
sewers_sluice: { dr: .7, bs: 1.08, pd: 1.34, ar: 4, ld: 1.52, ct: 2.93 },
rootruin_oakenhart: { dr: .55, bs: 2.28, pd: 1.49, ar: 1.9, ld: 1.58, ct: 1.55 },
rootruin_quill: { dr: .86, bs: .89, pd: 1.4, ar: 3.82, ld: 2.35, ct: 1.43 },
foundry_boss: { dr: 1.03, bs: .4, pd: .94, ar: 1.82, ld: .95, ct: 2.14 },
foundry_nine: { dr: .88, bs: .4, ar: 2.07, ld: 2.38, ct: 2.22 },
fungal_boss: { dr: .84, bs: 1.1, pd: .87, ar: 1.33, ld: 1.05, ct: .94 },
fungal_morel: { dr: 1.21, bs: .78, pd: 2.09, ar: 2.62, ld: 1.89, ct: 2.79 },
library_boss: { dr: 1.13, bs: 1.25, pd: 2.36, ar: 2.24, ld: 1.71, ct: 1.66 },
library_errata: { dr: .91, bs: .4, pd: 1.32, ar: 4, ld: 4, ct: 2.12 },
frost_sisters: { dr: 1.15, bs: 1.16, pd: 2, ar: .49, ld: 1.89, ct: 2.69 },
frost_halloran: { dr: 1.05, bs: 1.47, pd: .93, ar: 1.4, ld: 2.37, ct: 1.4 },
forge_smith: { dr: .75, bs: .48, pd: 1.94, ar: 4, ld: 4, ct: 4 },
forge_hound: { dr: .84, bs: .53, ar: 2.25, ld: 2.57, ct: 2.22 },
sands_sphinx: { dr: .83, bs: .69, pd: 1.36, ar: 1.33, ld: 1.89, ct: 1.23 },
sands_ibbet: { dr: .96, bs: .78, pd: 2.68, ar: 2.22, ld: 2.02, ct: 2.35 },
void_astronomer: { dr: .78, bs: 2.16, pd: .84, ar: .72, ld: 2.14, ct: 1.13 },
void_parallax: { dr: .77, bs: 2.52, pd: 1.1, ar: 3.37, ld: 1.39, ct: 4 },
crimson_saint: { dr: .73, bs: 2.11, pd: .83, ar: 2.01, ld: 3.33, ct: 1.18 },
crimson_confessor: { dr: .88, bs: 2.28, pd: 1.1, ar: 1.34, ld: 1.26, ct: 1.46 },
crystal_oneira: { dr: 1.04, bs: .97, pd: 1.1, ar: .78, ld: 1.18, ct: 1.17 },
crystal_adagio: { dr: 1, bs: 1.43, pd: 1.87, ar: 1.07, ld: .92, ct: 2.04 },
};
// measured by tools/levels.mjs, so more players never means louder. Biomes: calm, fight, elite. Bosses: each section on each rung (X and L only on the last two)
G.levels = {
bonecrypt: [2.44, 1.54, 1.21],
sewers: [1.62, 1.28, 1.02],
rootruin: [2.06, 1.19, 1.12],
foundry: [2.03, 1.26, 1.06],
fungal: [1.67, 1.15, 1.01],
library: [2.77, 1.57, 1.22],
frost: [1.79, 1.21, 1.05],
forge: [1.92, 1.41, 1.14],
sands: [1.99, 1.43, 1.23],
void: [1.8, 1.23, 1.06],
crimson: [1.86, 0.99, 0.98],
crystal: [1.9, 0.85, 1.08],
menu: [1.16],
tavern: [0.93],
victory: [1.05],
gameover: [1.65],
cradle: [1.95, 1.25, 1.09],
bonecrypt_ottoline: { A: [1.3, 1.12, 1.1, 1.08], B: [1.22, 1.05, 1.04, 1.02, 0.93, 0.84], X: [0.78, 0.78], L: [0.93, 0.85] },
rootruin_oakenhart: { A: [1.36, 1.12, 1.1, 0.92], B: [1.32, 1.11, 1.08, 0.91, 0.87, 0.64], X: [0.53, 0.53], L: [0.86, 0.64] },
foundry_nine: { A: [1.53, 1.45, 1.39, 1.08], B: [1.61, 1.51, 1.45, 1.11, 0.99, 0.73], X: [0.82, 0.82], L: [0.98, 0.73] },
library_boss: { A: [1, 0.96, 0.93, 0.84], B: [1.16, 1.09, 1.09, 0.95, 0.9, 0.75], X: [0.76, 0.76], L: [0.93, 0.77] },
frost_halloran: { A: [1.03, 0.94, 0.92, 0.7], B: [0.99, 0.91, 0.9, 0.69, 0.64, 0.49], X: [0.5, 0.5], L: [0.66, 0.5] },
sands_sphinx: { A: [1.52, 1.2, 1.2, 0.99], B: [1.48, 1.18, 1.19, 0.98, 0.9, 0.63], X: [0.58, 0.58], L: [0.92, 0.64] },
void_parallax: { A: [1.24, 1.05, 1.05, 0.88], B: [1.19, 0.98, 0.98, 0.85, 0.78, 0.62], X: [0.37, 0.37], L: [0.75, 0.61] },
crystal_oneira: { A: [1.2, 1.11, 1.15, 1.06], B: [1.23, 1.14, 1.13, 1.04, 1, 0.71], X: [0.63, 0.63], L: [1.01, 0.71] },
sewers_toadking: { A: [1.28, 1.21, 1.18, 1], B: [1.24, 1.16, 1.13, 0.97, 0.9, 0.75], X: [0.77, 0.77], L: [0.86, 0.73] },
rootruin_quill: { A: [1.41, 1.15, 1.12, 0.95], B: [1.36, 1.13, 1.11, 0.94, 0.85, 0.71], X: [0.75, 0.75], L: [0.84, 0.7] },
fungal_boss: { A: [1.24, 1.12, 1.09, 0.95], B: [1.22, 1.11, 1.09, 0.95, 0.84, 0.6], X: [0.64, 0.64], L: [0.84, 0.6] },
library_errata: { A: [1.28, 1.19, 1.17, 1.13], B: [1.28, 1.19, 1.18, 1.14, 1.03, 0.71], X: [0.79, 0.79], L: [1.06, 0.72] },
forge_smith: { A: [1.42, 1.19, 1.2, 0.87], B: [1.27, 1.1, 1.1, 0.84, 0.8, 0.54], X: [0.6, 0.6], L: [0.75, 0.53] },
sands_ibbet: { A: [1.52, 1.19, 1.17, 0.99], B: [1.47, 1.16, 1.14, 0.97, 0.92, 0.72], X: [0.75, 0.75], L: [0.89, 0.7] },
crimson_saint: { A: [0.79, 0.75, 0.76, 0.73], B: [0.74, 0.71, 0.71, 0.69, 0.62, 0.57], X: [0.46, 0.46], L: [0.57, 0.53] },
crystal_adagio: { A: [1.48, 1.25, 1.22, 1.16], B: [1.42, 1.22, 1.22, 1.13, 1.06, 0.82], X: [0.75, 0.75], L: [1.09, 0.83] },
bonecrypt_maestro: { A: [1.28, 1.12, 1.12, 1.02], B: [1.28, 1.12, 1.12, 1.02, 0.96, 0.71], X: [0.59, 0.59], L: [0.93, 0.7] },
sewers_sluice: { A: [1.29, 1.07, 1.05, 0.92], B: [1.28, 1.06, 1.03, 0.91, 0.86, 0.68], X: [0.57, 0.57], L: [0.84, 0.67] },
foundry_boss: { A: [1.59, 1.39, 1.36, 1.2], B: [1.6, 1.4, 1.37, 1.21, 1.12, 0.92], X: [0.98, 0.98], L: [1.09, 0.9] },
fungal_morel: { A: [1.64, 1.39, 1.37, 1.19], B: [1.47, 1.28, 1.26, 1.11, 1, 0.79], X: [0.84, 0.84], L: [0.96, 0.77] },
frost_sisters: { A: [1.04, 0.96, 0.97, 0.72], B: [0.99, 0.91, 0.93, 0.71, 0.66, 0.49], X: [0.49, 0.49], L: [0.66, 0.48] },
forge_hound: { A: [1.23, 1.21, 1.18, 1.05], B: [1.23, 1.21, 1.18, 1.04, 0.97, 0.71], X: [0.76, 0.76], L: [0.99, 0.72] },
void_astronomer: { A: [1.1, 1.03, 1.03, 0.87], B: [1.1, 1.03, 1.04, 0.88, 0.83, 0.67], X: [0.54, 0.54], L: [0.81, 0.65] },
crimson_confessor: { A: [1.24, 1.16, 1.16, 0.91], B: [1.21, 1.15, 1.14, 0.9, 0.83, 0.6], X: [0.37, 0.37], L: [0.83, 0.6] },
};
