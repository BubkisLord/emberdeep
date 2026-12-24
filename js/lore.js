// lore.js — ALL story text. Written by the director. Data only; js/story.js runs it.
/* THE TRUTH (spoilers; for implementers)
 The Last Ember burns memory, not wood. The bosses are Stokers: people who fed it until nothing was left but a gesture.
 Nan Tallow raised six foundlings: Bram, Sorrel, Wren, Pim, Oda, Teasel (the six heroes). Nine winters ago the Ember was failing and the six went down
 at night so nobody else would have to give anything. They left a note: "Back by breakfast." There was nobody left to feed the fire, so they knelt
 round it to keep the draught off. It lived. They did not. Nan climbed down with a pot of soup, found them, and carried the Ember home in the pot.
 It is the fire in her Hearth. That is why the world went dark. She feeds it a memory each time one of them dies down there, and it hands them back.
 The first memory she burned was the climb. So she does not know she took it. She believes the Ember "went out", and she is the one who sends them to relight it.
 Every death the PLAYER suffers costs her one memory: the run-end screen says so from the first run, disguised as flavour text; her talk slowly forgets.
 Secret ending: carry the pot back down. The Ember, home in its cradle, gives everything back to its owners. The world is saved.
 Nan remembers all of it at once, that same morning, with six bowls already on the table. The six cannot come home.
 Nobody is a villain. Nobody was misunderstood. Everybody did it for love and the news arrived too late. */
'use strict';
{
const L = G.lore = {};
L.heroes = {
  warden: { name: 'Bram', half: 'You have carried this shield for years and cannot find the dent from any particular day.', nan: 'Bram, you great lump' },
  cinderwitch: { name: 'Sorrel', half: 'You set fires for a living. It strikes you that you have not felt warm in some time. Or cold.', nan: 'Sorrel, mind the curtains' },
  falconer: { name: 'Wren', half: 'The falcon will not land on your left arm. It lands on it very carefully, as if the arm might not be there.', nan: 'Wren, feet off the table, and the bird' },
  shade: { name: 'Pim', half: 'You are good at not being noticed. In town, lately, you do not even have to try.', nan: 'Pim, I can see you, you know' },
  tinker: { name: 'Oda', half: 'You wind your watch every night. It has said ten to five for as long as you can remember.', nan: 'Oda, that had better not be my good colander' },
  chorister: { name: 'Teasel', half: 'You know a song for six voices. You have only ever heard it with one missing: the one listening.', nan: 'Teasel, love, sing something cheerful' },
  // three who are not hers. They came in out of the snow, long after, and were each given a bowl. guest: not one of the six
  gambler: { name: 'Fitch', guest: 1, half: 'You are sure you walked here. You remember the snow. You do not remember which side of the door you started from.', nan: 'Fitch, no cards on my table. Oh, go on then' },
  puppeteer: { name: 'Perdy', guest: 1, half: 'You were on your way to a town called Mantel to put on a show. That was a while ago. The dolls think it was a long while ago.', nan: 'Perdy, wipe your feet, and theirs' },
  gravedigger: { name: 'Hob', guest: 1, half: 'You keep a list of everyone you have buried. There are six you were paid for and never met.', nan: 'Hob, love, leave the shovel outside' },
};
// ---------------------------------------------------------------- NAN AT THE HEARTH
// stage = how much she has lost. {n} = that hero's greeting, {h} = hero's name, {w} = another of the six (a wrong name)
L.nan = [
  { upTo: 1, lines: [
    '{n}. Soup is on. The Ember has gone out at the bottom of the world, and somebody has to see to it. Eat first.',
    '{n}. Six bowls, look at that. I always put out six. You would think I would learn, living on my own.',
    'Back already? You look peaky. The Hearth spat you out again, did it. Good. That is what it is for.' ] },
  { upTo: 4, lines: [
    '{n}. Did I salt this? Taste it. I had a way of remembering whether I had salted it, and it has gone.',
    'You will want your scarf, {h}. The blue one. Or was it Pim who had the blue. One of you had a blue one.',
    'I made plum something. I used to know the word for it. You put it on bread.',
    'I was crying when I woke up. Not sad. Just crying, like a tap. Isn’t that funny. Sit down, sit down.' ] },
  { upTo: 9, lines: [
    'There you are, {w}. No. {h}. I know that. I know that perfectly well.',
    'I keep a little book. Somebody told me to write things down before I put them on the fire. I think it was me.',
    'Which of you was it that was frightened of geese? I have been trying to get it back all morning.',
    'The neighbours are being very kind. They stop talking when I come in. They ask who the bowls are for.' ] },
  { upTo: 16, lines: [
    'Hello, dear. One of mine, are you? You stand like one of mine.',
    'I had a tune I hummed when I fed the fire. It wanted that as well.',
    'I put out six again this morning. My hands do it. I have asked them why.',
    'You have a kind face. Has anybody told you that? Somebody ought to have. Somebody ought to have said it every day.' ] },
  { upTo: 1e9, lines: [
    'Oh! You gave me a start. Are you here about the fire? People say it has gone out. Somebody ought to see to it.',
    'There is soup if you want it, dear. I always seem to make too much.',
    'I do hope whoever you belong to knows where you are.',
    'I am sorry, I do not know your name. I feel I should be embarrassed. Six bowls, look. Help yourself.' ] },
];
/** first thing Nan says at the bar after a run that went badly, by stage. {K}/{k} what did it, {f} where */
L.nanBack = [
  [ 'There you are. {K}, was it? I heard it from here. Sit by the fire until you have stopped steaming.',
    '{n}. Out of the chimney again, and soot to the ears. {K}, I suppose. It is always something.',
    'You went down with both boots and you came back with both boots. I call that a success. I put a bit of something on the fire for you, and we shall say no more about it.' ],
  [ 'Back up the chimney, {h}. Good. {K}, you say. I put something on the fire for you. I forget what. It went up lovely.',
    'Come here, you have ash on your nose. {f}, was it? I had a story about that place. It will come to me.',
    'That is you home, then. I was half way through telling somebody something. It cannot have mattered.' ],
  [ 'You again. No, that came out wrong. I am glad. I am nearly sure that I am glad. {K}, was it?',
    'The fire wanted feeding before it would give you back. I gave it a good one. I watched it go and I thought, that was a good one.',
    'Sit, {w}. {h}. Sit. One of you was always falling off things.' ],
  [ 'There is a draught in that chimney, and then there is a person. It is the oddest thing. Are you hurt, dear?',
    'Somebody should tell your mother that you go down there. Is that me? I do hope that somebody tells her.',
    'I gave it something just now so that you could come up. My hands knew what to do. They did not tell me.' ],
  [ 'Oh! Out of the fireplace. Well, you had better come in, then. There is soup.',
    'You look as though you have been somewhere dreadful. I would ask, but I should only lose it.',
    'Are you the one for the fire? It burned very bright a minute ago. I clapped.' ] ];
L.nanWin = [
  'Did you see it? SUN. A whole day of it. Mrs. Pell hung her washing out. It had gone out again by supper, but still. A whole day.',
  'It held until morning this time. Everybody took their gloves off in the road and stood about, showing each other their hands.',
  'You lit it and it would not stay lit. It wants something it is used to, I expect. Fires are like cats.',
];
L.nanReady = 'You are looking at my pot, dear. It is only the soup pot. It has always been warm; I never have to light under it. Take it, if it would help. I cannot think what I was keeping it for.';
L.nanAfterFail = 'Somebody left my pot on the stairs. I have put it back on the hearth and given it a little something to cheer it up. I forget what.';
// ---------------------------------------------------------------- WHAT SHE PAYS. One per death, in order. Shown at run end, later in the Ledger beside the death that cost it.
L.memories = [
  'the smell of plum jam', 'where she put the good scissors', 'the name of the dog next door', 'whether she likes thunderstorms', 'the way to salt a soup without tasting it',
  'a joke about a bishop and a goose', 'the colour of her mother’s front door', 'how to whistle', 'the winter the river froze and everyone walked to church on it', 'a birthday; hers, probably',
  'the words to the second verse', 'who gave her the blue plate', 'the first time she saw the sea', 'the only time she saw the sea', 'what the sea was',
  'her sister’s handwriting', 'the dance she was good at', 'the man who asked her to it', 'why she said no', 'a small boot drying by a fire',
  'who the boot belonged to', 'six coats on five hooks, and the argument about it', 'the day Oda took the clock apart', 'the day Oda put it back together and it ran backwards', 'Wren, asleep standing up, with a bird asleep on top',
  'Bram carrying all the shopping so nobody else had to, and dropping it', 'Sorrel’s eyebrows, and the week she did not have any', 'Pim being frightened of geese', 'Teasel singing under the table during a storm so the others would think it was a game', 'the sound of six people pretending to be asleep',
  'the weight of the smallest one', 'which was the smallest one', 'six heights marked on a doorframe in pencil', 'what the pencil marks are for', 'being called something other than Mrs. Tallow',
  'what it was they called her', 'the tune she hums when she feeds the fire', 'why she feeds the fire', 'a note on the kitchen table', 'the handwriting on the note',
  'that there was a note', 'the feeling of listening for the door', 'Bram’s laugh', 'Sorrel’s cough', 'Wren’s step on the stair', 'Pim’s cold hands', 'Oda’s questions', 'Teasel’s voice',
];
L.memoryAfter = 'nothing. She holds out her hands to the fire, and has nothing in them, and it takes that';
L.runEnd = 'Far above, something goes out: {m}.';          // shown small and plain on every defeat, never explained there
L.runEndPhoenix = 'Far above, something goes out: {m}.';   // the solo "last spark" also costs one
L.runEndWin = 'The cradle takes your embers. It burns all day, and people come out to look. By supper it is cold again.';
// ---------------------------------------------------------------- ECHOES. Found in this order inside each tier. {tier 0: always; 1: 4 different Stokers beaten; 2: a win; 3: a win and 10 different Stokers beaten}
L.echoes = [
  { t: 0, title: 'A notice, nailed up', text: 'THE LAST EMBER HAS GONE OUT. The council asks for calm, for firewood, and for volunteers, in that order.' },
  { t: 0, title: 'Scratched by the first stair', text: 'It does not burn wood. We tried wood. We tried coal and oil and the mayor’s piano. Ask the Stokers what it burns. If you can find one who remembers.' },
  { t: 0, title: 'Stoker’s Rule, first', text: 'Give it something you will not miss. A Tuesday. A bad dinner. The fire is not fussy. You will be warm all winter and none the poorer.' },
  { t: 0, title: 'Stoker’s Rule, second', text: 'When you run out of things you will not miss, stop. Go home. Let the next one take a turn.' },
  { t: 0, title: 'Stoker’s Rule, third', text: 'There is no third rule. Somebody has written here, very small: there is no next one.' },
  { t: 0, title: 'A letter never sent', text: 'Dear all, the work is steady and the company is good. I am writing to ask whose house this address is.' },
  { t: 0, title: 'Mossop’s slate', text: 'Customers this year: six. Customers this year who were the same six: six. Customers who remembered me: none. Lovely manners though.' },
  { t: 0, title: 'Chalk on a wall', text: 'It did NOT go out. Fires that go out leave ash. The cradle is clean. Somebody lifted it out. Somebody TOOK it.' },
  { t: 1, title: 'Watchman’s report', text: 'Seen on the stairs, the night it went dark: one figure, going up. Bent over. Coat wrapped round something that glowed. I called out. It did not run. It was being careful.' },
  { t: 1, title: 'Watchman’s report, amended', text: 'I should add that it was crying. I should add that I let it pass. I have two of my own.' },
  { t: 1, title: 'Wanted', text: 'THE THIEF OF THE LAST EMBER. Description: small. Older. An apron. The reward has been scratched out and somebody has written LEAVE HER BE.' },
  { t: 1, title: 'A child’s lantern', text: 'Six of these on hooks at the head of the shaft, all sizes. Each has a name inked on the base. The ink has run. The last letter of one of them might be M.' },
  { t: 1, title: 'The coffin-wright’s order book', text: 'Six, assorted lengths, paid in full by a Mrs. T. Collected: none. Note says: customer returned next morning, very cheerful, and asked what she had come in for.' },
  { t: 1, title: 'Overheard in the bakery', text: '“Six loaves. Every day. For who? You go and ask her then.” “I did. She said they had only popped out.”' },
  { t: 1, title: 'What the fire gives back', text: 'It is a trade, not a theft. Feed it what you love and ask, and it will hand you something you have lost. Not the thing. The warmth of the thing. It will eat soup if you put soup in front of it.' },
  { t: 1, title: 'The same hand, underneath', text: 'It does not last. It goes out like any other flame, if you take it somewhere cold enough. But you can always light it again. You only have to pay again.' },
  { t: 2, title: 'The clean cradle', text: 'You have lit it now and watched it die. Look closer. Six smooth places worn in the soot around it, in a ring, close together. Somebody knelt here. Several somebodies. For a long time.' },
  { t: 2, title: 'In the ring, third from the left', text: 'A watch, stopped at ten to five.' },
  { t: 2, title: 'In the ring, first from the left', text: 'A shield, set on its edge against the draught. The frost is all on the outside of it.' },
  { t: 2, title: 'In the ring, the smallest place', text: 'A blue scarf, folded, the way you fold a thing you have been told not to lose.' },
  { t: 2, title: 'Stoker’s Rule, a different hand', text: 'We did not know how to feed it. Nobody was left to show us. So we just kept the wind off. Taking turns at first. Then not taking turns.' },
  { t: 2, title: 'Same hand, smaller', text: 'It is still going. Teasel is singing it the breakfast song. We think it likes the breakfast song.' },
  { t: 3, title: 'A soup pot’s lid', text: 'On the bottom stair, with a wooden spoon beside it. She had carried soup all the way down. It would have been for six.' },
  { t: 3, title: 'What the watchman did not write', text: 'I went down after, to see. I carried them up myself, one at a time. It took all week. They are under the ash tree behind her house. She waves to me. She asks what I planted.' },
  { t: 3, title: 'Mrs. Tallow’s Tally, first page', text: 'So I do not lose track. One each time. Today I gave it the climb down, and what I found there. It is better that way. I could not have looked at them and known. They were on the step this morning, asking what was for breakfast.' },
  { t: 3, title: 'Mrs. Tallow’s Tally, later', text: 'They keep going down there. I do not know why I keep sending them. Somebody has to see to the fire, I say, and off they go, good as gold. And then I have to pay again.' },
  { t: 3, title: 'Mrs. Tallow’s Tally, last page', text: 'If I ever forget what the pot is, somebody please put it back. The whole world is cold. I know. I knew it when I took it. I only wanted one more breakfast.' },
  { t: 3, title: 'A note, folded very small', text: 'Dear Nan, gone down to see to the Ember so you don’t have to. Don’t wait up. Back by breakfast. (Six names. You know the handwriting. One of them is yours.)' },
];
// ---------------------------------------------------------------- STOKERS. page 1: on meeting. page 2: on first defeat. page 3: on exploiting its counter, or a second defeat.
const B = (intro, defeat, ...pages) => ({ intro, defeat, pages });
L.bosses = {
  bonecrypt_maestro: B('From the top. Everyone. Everyone who is left.', 'Ah. There. That was the note.', 'Conducted the town orchestra for thirty years, and the fire for ten.', 'He gave it the players one at a time, second violins first. He kept the baton, because he could not remember what else it might be for.', 'The piece is a lullaby. It is written for one listener. He leaves a rest, every night, exactly as long as a child saying “again”.'),
  bonecrypt_ottoline: B('Hold still, love. Arms by your sides.', 'Too long. I cut them all too long. I kept hoping.', 'Measured everybody in Mantel, twice: once for the wedding, once for the other thing.', 'She gave the fire every face she had ever boxed, and slept well for the first time in years.', 'The six standing coffins were ordered on a Thursday and never collected. She has kept the lids polished. She does not know who for. She says they were very polite boys and girls.'),
  sewers_toadking: B('Is it supper? Is that supper? Are you supper?', 'Oh. I was only ever cold.', 'There was a Bulgor who kept the soup kitchen under the bridge. He was not a toad.', 'He gave the fire every meal he ever enjoyed. He has been trying to have one since.', 'An old woman used to come down with a pot and fill his. One night she passed him going up, and her pot was shining, and she did not stop. He remembers because it is the only time anyone did not stop.'),
  sewers_sluice: B('Gate’s shut. Nobody through. That is the whole job.', 'Is he… did he get out the other side?', 'Held the flood gate the night the lower town went under. One hundred and four people lived.', 'She gave the fire the face of the one who was still knocking.', 'It was her brother. She knows she had a brother because there are two beds in the lock-house. She lets the water in every night, a little, in case someone is still on the wrong side.'),
  rootruin_oakenhart: B('It was spring. I am almost sure that it was spring.', 'Leave the leaves. They are not for tidying.', 'The forester. He went down with a pocketful of acorns, for luck, and stayed.', 'He gave the fire every season but one, so that it is always the same afternoon.', 'In the afternoon, six children are building a den in him. One of them is up too high. He has been holding that branch still for nine years.'),
  rootruin_quill: B('Hush now. They do not like shouting. Nor do I.', 'Listen. No, listen. That is what quiet sounds like.', 'Abel Quill sold honey, candles, and advice nobody had asked for.', 'He gave the fire the smell of summer. The bees went looking for it, and came back angry.', 'Tell the bees, people say, when somebody dies; you have to go and tell them. Nine years ago somebody came and told them six names. They have not settled since.'),
  foundry_boss: B('You are late. You are all so very late.', 'Ten to five. Thank you. I could not get past it on my own.', 'He kept the town clock. Mantel ran on Meridian’s minute.', 'He gave the fire his mornings, then his evenings, until all that was left was an hour in the middle.', 'It stopped at ten to five, the morning the cold came. Everything stopped then. He has been pushing at that minute with his whole weight, because he thinks that somebody’s breakfast is on the other side of it.'),
  foundry_nine: B('ALL ABOARD. ALL ABOARD. ANYONE. ABOARD.', 'TERMINUS. PLEASE TAKE. YOUR BELONGINGS. WITH YOU.', 'The ore train. It never had a driver on paper; on paper it was a train.', 'The driver gave the fire himself, a shift at a time, and the engine carried on out of courtesy.', 'It still stops for exactly the time it takes six people with lanterns to get on. They only had singles. It has been meaning to ask somebody about that.'),
  fungal_boss: B('Every footstep. I hear every footstep. Yours stop.', 'It is so quiet up there. Do walk about sometimes.', 'She was the midwife. She knew everybody in Mantel by their kick.', 'She gave the fire all the first cries. What grew in the gap has been listening ever since.', 'She counts who walks over her. There is a set of six that comes down light and never, ever goes back up. The same six. Forty times. She supposes that she has miscounted.'),
  fungal_morel: B('Now then. Where does it hurt? Do not say everywhere.', 'Bed rest. Fluids. And somebody to sit with you.', 'Doctor Morel buried a great many patients, and was himself buried once by mistake.', 'He had found the cure for the cough. He gave it to the fire by accident, along with the Wednesday he found it on.', 'His last house call was to Mrs. Tallow’s. He wrote: “Patient in good health. Talks to six empty chairs. Would not dream of treating it.”'),
  library_boss: B('Shhh. Somebody is reading.', 'You may talk now. I find that I was only lonely.', 'The librarian. She knew where everything was, which is not the same as knowing it.', 'She fed the fire the endings first. She could never bear them.', 'One book is still out. It is a cookery book, nine years overdue, borrowed by a Mrs. Tallow. She has written the fine on a card and then, underneath, “waived”.'),
  library_errata: B('ONE. OF. YOU. IS. A. MISPRINT.', 'stet.', 'What is left of the town clerk, who only ever wanted the records to be right.', 'He gave the fire his mistakes. It turned out that was most of him.', 'In the parish register, nine winters ago, six names have been entered under Deaths. In another ink, in another hand, they are crossed out. He has corrected it back a hundred times. She has very neat handwriting, and she always comes back.'),
  frost_sisters: B('She goes first. No, she goes first.', 'You go. I will be right behind you. I promise.', 'Two sisters who skated messages between the high farms, and raced each other home.', 'Each of them gave the fire the same thing, on the same night, in secret: which one of them had gone through the ice.', 'Neither has told the other what she gave. Each thinks that it must have been her, and is being very kind about it.'),
  frost_halloran: B('Dark by four. Best get on. Best get on.', 'Leave that one lit, would you. Somebody might be late.', 'Lit every lamp from Mantel to the shaft head, dusk after dusk.', 'He gave the fire the way home, and has been walking since to see if he can find it by accident.', 'He was the watchman on the stairs that night. He left the last lamp lit for her to climb by. It is why he puts them out now. He has worked out what it cost, letting her go past. He would do it again.'),
  forge_smith: B('Somebody owes me for this. Somebody owes me.', 'Paid. Ah, look at that. Paid in full.', 'Shod every horse and mended every pot in Mantel, on credit.', 'He gave the fire the names of everyone who owed him. It took the names of everyone who had thanked him as well; he had kept them on the same page.', 'The last thing he made was a lid. For a soup pot; thick, tight, made to keep a thing alive and out of the wind. He asked her what for. She paid, that one. She paid far too much.'),
  forge_hound: B('(He has been waiting. He is so pleased that you came.)', '(He puts it down at your feet, and lies down beside it, and does not mind.)', 'The forge dog. Slept against the furnace door. Good with children.', 'A dog has very little to give a fire. He gave the word that meant come here.', 'He followed six lanterns down, once, as far as he was allowed. Someone small told him stay. He knows that he is a good dog, because he has stayed.'),
  sands_sphinx: B('I have one question left, and I have forgotten the answer.', 'Oh. It was “yesterday”. It is always yesterday.', 'The schoolteacher. Three generations of Mantel can still do long division because they were afraid of her.', 'She gave the fire the answers and kept the questions. She had thought that it would be the other way round.', 'On the board, in chalk: IF SIX GO DOWN AND ONE COMES UP, HOW MANY SIT DOWN TO BREAKFAST? No one has ever got it right.'),
  sands_ibbet: B('Keep still. I am trying to keep you.', 'You cannot keep them. You can only have had them.', 'The photographer. Weddings, christenings, and school groups; hold it, hold it.', 'Ibbet gave the fire every minute that was not in a picture. There were more of those than you would think.', 'The last plate in the box: an old woman outside a cottage, laughing, with both arms round nothing at all. Six blurs. Ibbet has labelled it “They would not keep still”.'),
  void_astronomer: B('One thousand and eleven. One thousand and… you have made me lose count.', 'It was never going to be all of them. Somebody might have said.', 'She mapped the sky from the roof of the chapel, in mittens.', 'She gave the fire one star at a time. There were so many. Who would notice?', 'It was not the Ember going out that took the sun. The sky was lit from down here, the whole time. All of it, off one small fire. She did the sum too late to tell anybody what it would cost to move it.'),
  void_parallax: B('We are nearer than we were. / We are further than we were.', 'There you are. / There you are.', 'A married couple, who kept the signal towers on either side of the valley and flashed good night to each other for forty years.', 'He gave the distance. She gave the light. Neither one thought to mention it.', 'From one place on the hill, if you stand just so, you can still see that it was only ever one signal: B-A-C-K B-Y B-R-E-A-K-F-A-S-T. They were passing on a message for some children. They have not been able to stop.'),
  crimson_saint: B('Bring me your candles. I shall not be long. I shall not last long.', 'Let it go out, child. It was only ever for seeing by.', 'The chandler, who made all the candles for the cathedral, and stayed to mind them.', 'She gave the fire everyone she had lit one for.', 'Six candles in the side chapel relight themselves. Every time. She has tried snuffing them, and she has tried praying. Some nights only one goes out, and then somewhere above there is a smell of soup, and it is burning again.'),
  crimson_confessor: B('Before we begin. You will want to tell me yourself.', 'Then I absolve you. I should have led with that.', 'Heard every sin in Mantel through one small window, and never once used a name.', 'He gave the fire his own, to see what it was like to have none. It was like being furniture.', 'Mrs. Tallow’s confession, entire: “I have done a dreadful thing, Father, and I would do it again tomorrow, and I am going to go home now and forget that it was me.” He gave no penance. He could not think of one she was not already doing.'),
  crystal_oneira: B('Do not wake me. You are in it too.', 'Is it morning? Oh, let it be morning.', 'Oneira was a girl who fell asleep by the fire while her mother worked the late shift. She was never given to it. It only listened to her dream.', 'The fire kept the dream and lost the girl. It has not dreamed about anything else since.', 'She has seen how it ends. A table, a window with the sun in it, and somebody sitting down very slowly. She will not say who. She keeps breaking it into pieces so it will not finish.'),
  crystal_adagio: B('♪ … ♪ … would somebody … ♪', '♪ …………………………… thank you.', 'A music box. The toymaker’s best, and his last.', 'He gave the fire the girl it was made for, and afterwards could not think why he had made a thing so small.', 'It has the breakfast song in it. Any child in Mantel could sing you the breakfast song. It goes round, and round, and the last line only sounds finished if there is somebody there to come in.'),
};
// spoken by bosses instead of `intro` on a run where the pot is being carried
L.bossPot = ['Oh. You have brought it back.', 'Is it morning, then?', 'Careful on the stairs with that.', 'Does she know?', 'I will still have to… my hands, you see. I am sorry. Hold it tight.'];
// ---------------------------------------------------------------- THE LAST DESCENT
L.pot = { button: 'Lift the pot from the hearth', confirm: 'It is heavier than soup. It has never once gone cold. If you carry it down, there will be nothing here to call you back.', yes: 'Carry it down', no: 'Put it back', floorIn: ['It is warm through your sleeves.', 'You keep the draught off it with your body. You find that you already know how.', 'Something in the pot is humming. It is the breakfast song.', 'The last stair. There is a wooden spoon on it.'] };
// The Vigil: no enemy. Hold the ember in the cradle while everything it ever took goes home, up past you. Captions, in order. {pay:n} = n of the player's own ledger lines, newest first.
L.vigil = {
  enter: ['The cradle is clean. There are six smooth places around it.', 'You set the pot down in the middle, and take off the lid.', 'It does not need feeding. It only needs to give everything back. Keep the wind off it.'],
  waves: [
    { say: 'The Stokers’ things go first. Mornings. Endings. The way home.', kinds: ['v_note', 'v_page', 'v_leaf'] },
    { say: 'A hundred and four people, knocking, and the gate opening.', kinds: ['v_drop', 'v_key'] },
    { say: 'Then hers. They come off the fire like sparks. You try not to read them.', kinds: ['v_spoon', 'v_button'] },
    { pay: 6, kinds: ['v_button', 'v_plum', 'v_boot'] },
    { say: 'Every time you were careless on the stairs. Every time you were sure that you could make it.', kinds: ['v_boot', 'v_bowl'] },
    { pay: 8, kinds: ['v_bowl', 'v_boat', 'v_candle'] },
    { say: 'The climb. The bottom stair. What she found there, in a ring, still warm in the middle.', kinds: ['v_lantern', 'v_snow'] },
    { say: 'And the names. It kept the names until last. It has been so careful with them.', kinds: ['v_candle'] },
  ],
  names: ['Bram.', 'Sorrel.', 'Wren.', 'Pim.', 'Oda.', 'Teasel.'],   // one at a time, long pauses; the hero with that name goes still and becomes light as it is said, the player's own hero(es) last
  out: 'You are not cold. You were never cold. You were only late.',
};
// The Morning. Cards on a slowly brightening scene. `hold` seconds. No music until `song`.
L.ending = [
  { say: 'In the morning, there was a sun.', hold: 5 },
  { say: 'It stayed. People stood in the road with their gloves off and did not trust it. By noon they had begun to be rude about the heat.', hold: 7 },
  { say: 'Bulgor’s kitchen lit its stove. Somewhere, a clock said nine minutes to five.', hold: 6 },
  { say: 'At the edge of town, an old woman put six bowls on the table. She did it every morning. She had never known why.', hold: 7 },
  { say: 'The light came in at the window.', hold: 4.5 },
  { say: 'And then she knew why.', hold: 8 },
  { say: '', hold: 7, table: true },            // only the picture: Nan, very still, six bowls steaming, a pencil-marked doorframe in the sun, the ash tree in the window
  { say: 'EMBERDEEP', hold: 6, title: true, song: true },
  { say: 'Back by breakfast.', hold: 6 },
];
// afterwards, the hearth screen: dawn, empty hearth, Nan at the table. She remembers everything and tells it.
L.nanAfter = [
  'Bram dropped all the shopping, you know. Every time. He would not let anybody help.',
  'Pim was frightened of geese. Geese! Down there in the dark with all that, and it was geese.',
  'I have put the bowls away. All but one. Then I got them out again.',
  'They kept it going, you see. All six of them. I took it off them and they went and carried it back.',
  'Tell me about the stairs again. Tell me one where they win.',
];
L.afterStart = 'Tell her one where they win';   // replaces "Descend" once the ending is seen
// ================= The Sixth Bowl: Nan's tavern, between runs =================
/* The six sit at three of the tables. The town sits at the others and talks past them: it cannot see them, and nobody says so.
   Mossop can, because he is a toad and has manners. {h} is whoever is listening. */
L.tavern = {
  name: 'The Sixth Bowl',
  /** called across the room when you come out of the chimney, by stage */
  call: [ 'There you are! Over here, love.', 'Is that you? Come to the bar.', 'Come here. Let me look at you.', 'Somebody has come up the chimney.', 'Oh! Hello, dear. Are you lost?' ],
  callWin: 'Did you SEE it? Come here!', callPot: '…', callDawn: 'Come and sit. Tell me one.',
  more: 'Go on', bye: 'Later, Nan', leave: 'Never mind',
  heroes: {
    warden: [ 'Sit if you like. Mind the stool, it has a short leg. It has always had a short leg. I keep meaning to.', 'I counted the stairs once. I got to six hundred, and then I was counting something else.', 'If you are going down, go in front of me. No. Behind. Behind me is better.', 'I dreamed that I was cold. Then I woke up, and I could not tell which part had been the dream.' ],
    cinderwitch: [ 'Everybody says I did the curtains. There were two of us there, and one of us was Pim.', 'It is not that I like burning things. It is that things are so pleased about it.', 'She is always feeding that fire. Have you ever seen her put any wood on it?', 'I held my hand in the candle just now. Nothing. Do not tell Nan, she will say that I am showing off.' ],
    falconer: [ 'The bird would like to know if you are eating that. The bird has decided that you are not.', 'I can hit a coin at a hundred paces. I cannot get anybody at the next table to pass the salt.', 'He goes out of the window every morning and has a look at the town. I have stopped asking him about it. He goes quiet.', 'Somebody sang, the other night. Five parts of it, anyway.' ],
    shade: [ 'I took the councillor’s hat off and put it back on. He told the toad that there was a draught.', 'I am not hiding. I am sitting on a chair in the middle of a room. You would think somebody would say good evening.', 'We do not talk about the geese.', 'I know every way out of this building. I have never once got further than the gate. Funny, that.' ],
    tinker: [ 'Ten to five. It is always ten to five. That is not a broken watch. That is a watch with an opinion.', 'There are six coats and five hooks. I have raised it. I have been told that it is character.', 'I mended the pump, the bellows and the back door. Nobody has said thank you. The back door nearly did.', 'That pot has never once gone cold. I would like a look inside. She hits me with the spoon.' ],
    chorister: [ 'I am trying to remember the sixth part. It is somebody’s. It is not mine.', 'When you come back up the chimney you make a note. It is very nearly a B.', 'Nan says to sing something cheerful. I only know the one song, and it has a stair in it.', 'Mrs. Pell cried when I sang. I was very pleased, until I saw that she was looking at the empty chair.' ],
    gambler: [ 'I asked the old lady for a hand of cards. She dealt six. There were two of us.', 'Funny crowd at those tables. Lovely manners. None of them has ever once asked me for the time.', 'I have bet on everything there is. I would not bet on what is in that pot.', 'You can always tell when somebody is bluffing. She is not. She really does not know.' ],
    puppeteer: [ 'That little one at the end table can hold a door open without touching it. I have been doing this for thirty years and I cannot see the strings.', 'The dolls will not go near the hearth. I have told them that it is only a hearth.', 'I did my show in here once. The town laughed in all the right places. The three tables clapped, and the town looked round to see where it was coming from.', 'She asked if I had come far. I said yes. She said, are you stopping? I said I had not decided. She gave me a bowl.' ],
    gravedigger: [ 'I know those six. No, I do not. I know the measurements.', 'You would be surprised how many people ask me to do it quietly. Nobody ever asks me to do it slowly.', 'Six boxes, paid for in advance, never collected. I have been wondering who to give the money back to. I think it might be her.', 'I do not mind the dead. They say what they mean. It is only that lately they keep coming up the chimney.' ],
  },
  /** said when they get up and you sit down: the hero you take over */
  swap: { warden: 'Right. Boots.', cinderwitch: 'Finally.', falconer: 'Come on, bird.', shade: 'I was never here.', tinker: 'Ten to five. Good.', chorister: 'From the top, then.', gambler: 'Deal me in.', puppeteer: 'Places, everyone.', gravedigger: 'I will get my shovel.' },
  folk: {
    pell: { name: 'Mrs. Pell', says: [ 'Six bowls again. I counted them while she had her back turned. Poor Mrs. Tallow.', 'I could have sworn that there was somebody standing there. Is that window shut?', 'You must not ask her about the coats. My sister asked her about the coats.', 'I hung the washing out in the dark on Tuesday. One gets used to it. One gets used to anything, that is what is so horrible.' ],
      dawn: [ 'She told me about them this morning, all six. She had every birthday.', 'It is still up. I have been outside four times to check, and it is still up.' ] },
    baker: { name: 'The baker', says: [ 'Six loaves, every day. I stopped charging her for one of them. Then I stopped charging her for the others.', 'It is cold on this side. There is a draught that comes over and sits down.', 'You can bake in the dark. You just cannot tell when it is done.', 'They stole buns. They were very fair about it, though. They always left one.' ],
      dawn: [ 'I did six loaves this morning. Nobody had asked me to.', 'I left the shop door open all day. In case of buns.' ] },
    council: { name: 'The councillor', says: [ 'The council has asked for volunteers. The council has looked at its boots. The council has gone for a drink.', 'Somebody keeps moving my hat.', 'It cannot be helped. That was the motion. It was carried.', 'We are drafting a notice. It will say that the sun is expected.' ],
      dawn: [ 'There are to be six names cut at the head of the shaft. It was carried. I could not read the motion out.', 'I wear my hat a little loose, these days. One never knows.' ] },
    mossop: { name: 'Mossop', says: [ 'Ah! My customers. All six of you. You tip terribly.', 'They cannot hear you, no. They cannot hear me either, but with me it is manners.', 'I come up on Tuesdays. The old lady calls me “dear”. Nobody calls me “dear” in the sewers.', 'I do not ask why you keep coming down my stairs in the same boots. A shopkeeper does not ask that. Ribbit.' ],
      dawn: [ 'It is quiet, below. Terrible for business. I went and sat with them a while. They were good customers.', 'I still set the stall out. Habit. Six of everything.' ] },
  },
  board: 'WANTED: company on the stairs. Must have own boots. Up to four at a time, the stair is old.',
  hearth: 'It is warm all the way through. It leans toward you a little when you come near.',
  hearthPot: 'You have the pot under your arm. The fire has gone down to nothing much, and it is watching you.',
  hearthDawn: 'Swept bare. The bricks are still warm, but only from the sun.',
};
}
