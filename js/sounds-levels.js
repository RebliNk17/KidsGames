/* ═══════════════ צלילים ואותיות ראשונות - 38 רמות לגיל 3-4 ═══════════════
 * לפני שקוראים, שומעים: קולות, חרוזים, חלקי מילה והצליל הראשון. ותוך כדי, לאט,
 * שלוש אותיות בכל פעם: מוצאים, זוכרים וכותבים אותן באצבע.
 *
 * עקרונות:
 * - הכול בקול. בתרגילי תמונות מקריאים את שמות התמונות בסדר שבו הן על המסך.
 * - אותיות ומילים שנשמעות אותו דבר (א/ע/ה, כ/ק/ח, ט/ת, ס/ש, ב/ו) לא מסיחות זו לזו.
 * - {ba} ו-{אות ב} הן הקלטות, ו-{dog|הב הב} הוא כלב אמיתי שנובח (ראה js/voice.js). */

const SoundsLevels = (() => {
  const { ri, pick, range, shuffle, scramble, take, decks, mix, levels, talk, qa } =
    typeof Kit !== 'undefined' ? Kit : require('./kit.js');
  const LL = typeof LettersLevels !== 'undefined' ? LettersLevels : require('./letters-levels.js');
  const draw = decks();
  const Q = q => Object.assign({ w: 1, kind: 'pick', replayRate: 0.85 }, q);

  const REVEAL = 'הנה התשובה! תלחץ עליה.';
  const SLOW = 'תגיד את המילה לאט. מה שומעים קודם?';

  /* ─── קולות ───
     e תמונה, n שם, s איך אומרים את הקול, fx ההקלטה של הקול האמיתי */
  const V = (e, n, s, fx) => ({ e, n, s, fx });
  /* הקול של אלה מוקלט גם בפי הקריינית ("הב הב") */
  const ANIMALS = [
    V('🐶', 'כלב', 'הב הב', 'dog'), V('🐱', 'חתול', 'מיאו', 'cat'), V('🐮', 'פרה', 'מוּ', 'cow'), V('🐑', 'כבשה', 'מֶה מֶה', 'sheep'),
    V('🐸', 'צפרדע', 'קווה קווה', 'frog'), V('🦆', 'ברווז', 'געגע', 'duck'), V('🐓', 'תרנגול', 'קוקוריקו', 'rooster'),
    V('🐦', 'ציפור', 'ציף ציף', 'bird'), V('🐝', 'דבורה', 'בזזז', 'bee'), V('🦉', 'ינשוף', 'הוּ הוּ', 'owl')
  ];
  const NOISES = [
    V('🚂', 'רכבת', 'טוּ טוּ', 'train'), V('🚗', 'מכונית', 'ביפ ביפ', 'car'), V('⏰', 'שעון', 'תיק תק', 'clock'), V('🔔', 'פעמון', 'דינג דונג', 'bell'),
    V('🥁', 'תוף', 'בום בום', 'drum'), V('🚒', 'כבאית', 'ניו ניו', 'firetruck'), V('🌧️', 'גשם', 'טיף טף', 'rain'), V('📱', 'טלפון', 'דרינג', 'phone')
  ];
  /* ואלה רק בקול אמיתי. s נאמר בקול הדפדפן, אם ההקלטות לא נטענו */
  const WILD = [
    V('🦁', 'אריה', 'ררררר', 'lion'), V('🐘', 'פיל', 'פררררו', 'elephant'), V('🐵', 'קוף', 'הוּ הוּ הָא הָא', 'monkey'), V('🐍', 'נחש', 'סססס', 'snake'),
    V('🐺', 'זאב', 'אָאוּ', 'wolf'), V('🐴', 'סוס', 'אִיהָהָה', 'horse'), V('🐔', 'תרנגולת', 'קוּ קוּ קוּ', 'hen')
  ];
  const MUSIC = [
    V('🎸', 'גיטרה', 'דרינג דרנג', 'guitar'), V('🎹', 'פסנתר', 'פלינג פלינג', 'piano'), V('🎺', 'חצוצרה', 'טרוּ טוּ טוּ', 'trumpet'),
    V('🎻', 'כינור', 'זים זים', 'violin'), V('🥁', 'תוף', 'בום בום', 'drum'), V('🔔', 'פעמון', 'דינג דונג', 'bell')
  ];
  const RIDES = [
    V('🏍️', 'אופנוע', 'ברררום', 'motorcycle'), V('🚁', 'מסוק', 'טק טק טק', 'helicopter'), V('✈️', 'מטוס', 'ווווּם', 'plane'), V('🚢', 'ספינה', 'טוּוּ', 'ship'),
    V('🚜', 'טרקטור', 'טוק טוק טוק', 'tractor'), V('🚲', 'אופניים', 'דינג דינג', 'bikebell'), NOISES[0], NOISES[1], NOISES[5]
  ];
  const HOME = [V('🚪', 'דלת', 'טוק טוק', 'knock'), V('📷', 'מצלמה', 'קליק', 'camera'), V('👶', 'תינוק', 'הָא הָא הָא', 'baby'), NOISES[2], NOISES[7], NOISES[3], NOISES[6]];
  const LIVING = ANIMALS.concat(WILD, HOME[2]);
  const ALL = ANIMALS.concat(WILD, NOISES, MUSIC.slice(0, 4), RIDES.slice(0, 6), HOME.slice(0, 3));
  const real = x => `{${x.fx}|${bare(x.s)}}`;
  /* קולות שקל לבלבל ביניהם לא מופיעים יחד באותה שאלה */
  const ALIKE = ['🐓🐔🦆🐸', '🐶🐺', '🦉🐦', '🏍️🚜✈️🚁', '🚢✈️🚂', '🔔🚲📱⏰', '🐘🎺', '🎸🎹'];
  const alike = (a, b) => ALIKE.some(g => g.indexOf(a.e) >= 0 && g.indexOf(b.e) >= 0);

  /* ─── מילים ─── */
  const T = (e, n) => ({ e, n });
  const PICS = [
    T('🐶', 'כלב'), T('🐱', 'חתול'), T('🐮', 'פרה'), T('🦁', 'אריה'), T('🐘', 'פיל'), T('🐟', 'דג'), T('🐢', 'צב'), T('🦋', 'פרפר'),
    T('🍎', 'תפוח'), T('🍌', 'בננה'), T('🥕', 'גזר'), T('🍓', 'תות'), T('🍉', 'אבטיח'), T('🍦', 'גלידה'), T('🎂', 'עוגה'), T('🍕', 'פיצה'),
    T('🚗', 'מכונית'), T('🚌', 'אוטובוס'), T('✈️', 'מטוס'), T('🚂', 'רכבת'), T('⛵', 'סירה'), T('🎈', 'בלון'), T('⚽', 'כדור'), T('🧸', 'דובי'),
    T('🌸', 'פרח'), T('🌳', 'עץ'), T('☀️', 'שמש'), T('🌙', 'ירח'), T('⭐', 'כוכב'), T('🏠', 'בית'), T('👟', 'נעל'), T('🧢', 'כובע')
  ];
  /* זוגות שנשמעים דומה - לרמה שבה צריך להקשיב באמת */
  const CLOSE = [
    [T('🐟', 'דג'), T('🐢', 'צב')], [T('🐘', 'פיל'), T('🎒', 'תיק')], [T('🐵', 'קוף'), T('🥁', 'תוף')], [T('🐴', 'סוס'), T('🍓', 'תות')],
    [T('❤️', 'לב'), T('🦷', 'שן')], [T('👃', 'אף'), T('🥄', 'כף')], [T('🎈', 'בלון'), T('🍋', 'לימון')], [T('🛏️', 'מיטה'), T('🎂', 'עוגה')],
    [T('☂️', 'מטרייה'), T('🍄', 'פטרייה')], [T('🐭', 'עכבר'), T('🦋', 'פרפר')], [T('🐮', 'פרה'), T('🐝', 'דבורה')], [T('🍊', 'תפוז'), T('🍎', 'תפוח')],
    [T('🚗', 'מכונית'), T('🚚', 'משאית')], [T('🕷️', 'עכביש'), T('🔨', 'פטיש')], [T('🧀', 'גבינה'), T('🍦', 'גלידה')], [T('🐻', 'דוב'), T('🐺', 'זאב')]
  ];
  const RHYMES = [
    [T('🎈', 'בלון'), T('🍋', 'לימון'), T('✏️', 'עיפרון'), T('⏰', 'שעון'), T('🐌', 'חילזון')],
    [T('🐴', 'סוס'), T('🚌', 'אוטובוס')], [T('🕷️', 'עכביש'), T('🔨', 'פטיש')], [T('🐝', 'דבורה'), T('💡', 'מנורה')],
    [T('☂️', 'מטרייה'), T('🍄', 'פטרייה'), T('🍪', 'עוגייה'), T('🍬', 'סוכרייה')], [T('🚗', 'מכונית'), T('🚚', 'משאית'), T('🛸', 'חללית')],
    [T('🐵', 'קוף'), T('🥁', 'תוף')], [T('👃', 'אף'), T('🥄', 'כף')], [T('🐫', 'גמל'), T('🧺', 'סל')], [T('❤️', 'לב'), T('🐺', 'זאב')],
    [T('🦋', 'פרפר'), T('🐭', 'עכבר')], [T('👓', 'משקפיים'), T('🚲', 'אופניים'), T('👖', 'מכנסיים'), T('✂️', 'מספריים')],
    [T('🍊', 'תפוז'), T('🥜', 'אגוז')], [T('🧀', 'גבינה'), T('🚢', 'ספינה')]
  ];
  /* מילים שמתפרקות בדיוק להברות שמוקלטות: ככה הרובוט מדבר */
  const B = (e, n, ...syl) => ({ e, n, syl });
  const ROBOT = [
    B('🍌', 'בננה', 'ba', 'na', 'na'), B('🍕', 'פיצה', 'pi', 'ca'), B('🐮', 'פרה', 'pa', 'ra'), B('🛏️', 'מיטה', 'mi', 'ta'), B('🎂', 'עוגה', 'qu', 'ga'),
    B('🥚', 'ביצה', 'be', 'ca'), B('🎸', 'גיטרה', 'gi', 'ta', 'ra'), B('🐨', 'קואלה', 'ko', 'qa', 'la'), B('⛵', 'סירה', 'si', 'ra'), B('🗺️', 'מפה', 'ma', 'pa'),
    B('🦜', 'תוכי', 'tu', 'ki'), B('🚀', 'רקטה', 'ra', 'ke', 'ta'), B('🐜', 'נמלה', 'ne', 'ma', 'la'), B('🎁', 'מתנה', 'ma', 'ta', 'na'), B('🧸', 'דובי', 'du', 'bi'),
    B('🪑', 'כיסא', 'ki', 'se'), B('🧚', 'פיה', 'fe', 'ya')
  ];

  const namesOf = arr => arr.map(x => x.n).join(', ');
  const emojis = arr => arr.map(x => x.e);
  const bare = s => s.replace(/[\u0591-\u05C7]/g, '');
  /* n מסיחים: תמונה אחרת ושם אחר */
  const others = (pool, n, not) => take(pool.filter(x => !not.some(y => y.e === x.e || y.n === x.n)), n);

  /* n קולות שאפשר להבדיל ביניהם בקלות */
  function apart(pool, n, first) {
    const out = first ? [first] : [];
    shuffle(pool).forEach(x => { if (out.length < n && !out.some(y => y.e === x.e || alike(x, y))) out.push(x); });
    return out;
  }

  /* מי עושה הב הב? */
  function qWho(pool, count = 3) {
    const a = draw('who' + pool.length, pool);
    const opts = shuffle([a, ...others(pool, count - 1, [a])]);
    return Q({
      type: 'who', key: `who:${a.e}`, listen: true, optStyle: 'emoji', mix: true, prompt: `מי עושה ${bare(a.s)}?`, speech: `מי עושה ${a.s}?`,
      hint: `${a.s}! מי עושה ${a.s}?`, revealSpeech: `${a.n}!`, sayRight: `${a.n}! ${real(a)}!`,
      answer: a.e, options: emojis(opts), visual: { t: 'ear' }
    });
  }

  /* שומעים קול אמיתי: מי עושה ככה? */
  function qHear(name, pool, count = 3) {
    const a = draw('hear' + name, pool), all = name === 'all';
    const ask = all ? 'איזה קול שמעת?' : LIVING.indexOf(a) >= 0 ? 'מי עושה ככה?' : 'מה עושה ככה?';
    return Q({
      type: 'hear', key: `hear:${a.e}`, listen: true, optStyle: 'emoji', mix: true, prompt: ask,
      speech: all ? `תקשיב טוב! ${real(a)}. ${ask}` : `${ask} ${real(a)}.`,
      hint: `תקשיב עוד פעם: ${real(a)}.`, revealSpeech: `${a.n}!`, sayRight: `${a.n}!`,
      answer: a.e, options: emojis(shuffle(apart(pool, count, a))), visual: { t: 'ear' }
    });
  }

  /* שניים או שלושה קולות: לוחצים לפי הסדר. פעם הקול האמיתי, ופעם הקריינית אומרת אותו */
  function qRecall(n) {
    const truly = Math.random() < 0.5;
    const pool = truly ? pick([ANIMALS.concat(WILD), NOISES.concat(RIDES.slice(0, 6))]) : pick([ANIMALS, ANIMALS, NOISES]);
    const items = apart(pool, 3), seq = take(items, n), say = x => (truly ? real(x) : x.s);
    return Q({
      kind: 'build', type: 'recall', key: `rec:${emojis(seq).join('')}`, listen: true, prompt: 'לפי הסדר ששמעת',
      speech: `לחץ לפי הסדר: ${seq.map(say).join(', ')}.`, hint: 'לחץ על האוזן, ותקשיב שוב.', revealSpeech: '',
      answer: emojis(seq).join(), options: [], order: { style: 'emoji', seq: emojis(seq), tiles: emojis(shuffle(items)), says: seq.map(say) }, visual: { t: 'ear' }
    });
  }

  /* זיכרון: כל קלף משמיע את הקול שלו */
  function qSoundMemory(pool, pairs) {
    const set = apart(pool, pairs);
    return Q({
      kind: 'build', type: 'memory', key: `sm:${emojis(set).sort().join('')}`, prompt: `זיכרון: ${set.length} זוגות`, speech: 'תמצא את הזוגות!',
      hint: 'תזכור מה ראית, ואיפה.', revealSpeech: '', answer: emojis(set).join(), options: [],
      memory: { pairs: set.length, cards: shuffle(set.concat(set)).map(x => ({ k: x.e, s: 'emoji', v: x.e, say: real(x) })) }
    });
  }

  /* איפה יש כלב? */
  function qWhere(count) {
    const a = draw('where', PICS);
    const opts = shuffle([a, ...others(PICS, count - 1, [a])]);
    return Q({
      type: 'where', key: `where:${a.n}`, listen: true, optStyle: 'emoji', mix: true, prompt: `איפה יש ${a.n}?`, speech: `איפה יש ${a.n}?`,
      hint: `${a.n}. ${a.n}.`, revealSpeech: REVEAL, sayRight: `${a.n}!`, answer: a.e, options: emojis(opts), visual: { t: 'ear' }
    });
  }
  function qClose() {
    const pair = draw('close', CLOSE), a = pick(pair);
    const opts = shuffle([...pair, ...others(PICS, 1, pair)]);
    return Q({
      type: 'close', key: `close:${a.n}`, listen: true, optStyle: 'emoji', mix: true, prompt: `איפה יש ${a.n}?`, speech: `איפה יש ${a.n}?`,
      hint: `תקשיב טוב! ${a.n}.`, revealSpeech: REVEAL, sayRight: `${a.n}!`, answer: a.e, options: emojis(opts), visual: { t: 'ear' }
    });
  }

  /* מה מתחרז עם בלון? */
  function qRhyme(count) {
    const g = draw('rhyme', RHYMES), [a, b] = take(g, 2);
    const wrong = take(RHYMES.filter(x => x !== g), count - 1).map(x => pick(x));
    const opts = shuffle([b, ...wrong]);
    return Q({
      type: 'rhyme', key: `rhy:${a.n}:${b.n}`, optStyle: 'emoji', keepOrder: true, prompt: `מה מתחרז עם ${a.n}?`,
      speech: `מה מתחרז עם ${a.n}? ${namesOf(opts)}.`, hint: `תקשיב לסוף המילה: ${a.n}.`, revealSpeech: `${a.n}, ${b.n}!`, sayRight: `${a.n}, ${b.n}!`,
      answer: b.e, options: emojis(opts), visual: { t: 'emoji', e: a.e }, pair: [a.n, b.n]
    });
  }

  /* הרובוט אומר מילה בחלקים */
  function qRobot(count) {
    const a = draw('robot', ROBOT);
    const parts = a.syl.map(s => `{${s}}`).join(', ');
    const opts = shuffle([a, ...others(ROBOT, count - 1, [a])]);
    return Q({
      type: 'robot', key: `rob:${a.n}`, listen: true, optStyle: 'emoji', mix: true, prompt: 'מה הרובוט אומר?', speech: `הרובוט אומר: ${parts}. מה זה?`,
      hint: `תגיד מהר, ביחד: ${parts}.`, revealSpeech: `${a.n}!`, sayRight: `${a.n}!`, answer: a.e, options: emojis(opts), visual: { t: 'emoji', e: '🤖' }, word: a
    });
  }

  /* מתופפים פעם אחת על כל הברה */
  const DRUM = LL.WORDS.filter(w => w.syl && w.w.length <= 6);
  function qDrum(lo, hi) {
    const w = draw(`drum${lo}${hi}`, DRUM.filter(x => x.syl >= lo && x.syl <= hi));
    return Q({
      kind: 'build', type: 'drum', key: `drum:${w.w}`, prompt: 'מתופפים את המילה', speech: `תופף את המילה: ${w.w}.`,
      hint: `${w.w}. תופף על כל חלק.`, revealSpeech: '', answer: w.syl, options: [], drum: { n: w.syl, e: w.e, word: w.w }
    });
  }

  /* מה מתחיל כמו בלון? */
  /* בלי אותיות גרוניות, ובלי שמלה: היא נכתבת ב-ש אבל נשמעת כמו ס */
  const startsOk = LL.WORDS.filter(w => w.len <= 5 && !'אעהוח'.includes(w.first) && w.w !== 'שמלה');
  function qSameStart(count) {
    const a = draw('start', startsOk.filter(w => startsOk.some(x => x !== w && x.first === w.first)));
    const b = pick(startsOk.filter(x => x !== a && x.first === a.first));
    const wrong = [];
    shuffle(startsOk).forEach(x => {
      if (wrong.length < count - 1 && !LL.sameSound(x.first, a.first) && !wrong.some(y => y.first === x.first)) wrong.push(x);
    });
    const opts = shuffle([b, ...wrong]);
    return Q({
      type: 'sameStart', key: `ss:${a.w}:${b.w}`, optStyle: 'emoji', keepOrder: true, prompt: `מה מתחיל כמו ${a.w}?`,
      speech: `מה מתחיל כמו ${a.w}? ${opts.map(x => x.w).join(', ')}.`, hint: SLOW, revealSpeech: `${a.w}, ${b.w}!`, sayRight: `${a.w}, ${b.w}!`,
      answer: b.e, options: opts.map(x => x.e), visual: { t: 'emoji', e: a.e }, words: [a.w, b.w], opts: opts.map(x => x.w)
    });
  }

  /* ─── אותיות ─── */
  const NAME = ch => `{אות ${ch}}`;
  const GROUPS = ['אבג', 'דהו', 'זחט', 'יכל', 'מנס', 'עפצ', 'קרשת'].map(s => s.split(''));
  const upTo = g => GROUPS.slice(0, g + 1).reduce((a, b) => a.concat(b), []);
  /* שלוש אפשרויות: האות, ועוד שתיים מהקבוצה או מאלה שכבר למדנו */
  function letterOpts(ch, pool, count) {
    const calm = pool.filter(x => x !== ch && !LL.sameSound(x, ch));
    return shuffle([ch, ...take(calm.length >= count - 1 ? calm : LL.LETTERS.map(x => x.ch).filter(x => x !== ch && !LL.sameSound(x, ch)), count - 1)]);
  }

  function qSameLetter(set, pool, count = 3) {
    const ch = draw('sl' + set.join(''), set);
    return Q({
      type: 'sameLetter', key: `sl:${ch}`, optStyle: 'letter', mix: true, prompt: 'מצא את אותה האות', speech: `${NAME(ch)}. מצא את אותה האות.`,
      hint: 'תסתכל על הצורה.', revealSpeech: `${NAME(ch)}!`, sayRight: `${NAME(ch)}!`,
      answer: ch, options: letterOpts(ch, pool, count), visual: { t: 'glyph', text: ch }
    });
  }
  function qLetter(set, pool, count = 3) {
    const ch = draw('fl' + set.join(''), set);
    return Q({
      type: 'letter', key: `fl:${ch}`, listen: true, optStyle: 'letter', mix: true, prompt: 'איפה האות?', speech: `איפה האות ${NAME(ch)}?`,
      hint: 'מצא את אותה האות.', aidAfter: 2, aid: { t: 'glyph', text: ch }, revealSpeech: `${NAME(ch)}!`, sayRight: `${NAME(ch)}!`,
      answer: ch, options: letterOpts(ch, pool, count), visual: { t: 'ear' }
    });
  }
  /* בין התשובות יש רק אותיות שדומות לה בצורה (ד, ר, ה) */
  const TWINS = Object.keys(LL.LOOKALIKE);
  const amongTwins = q => Object.assign(q, { options: shuffle([q.answer].concat(LL.LOOKALIKE[q.answer])) });
  function qLetterMemory(pool, pairs) {
    const set = take(pool, pairs);
    return Q({
      kind: 'build', type: 'memory', key: `lm:${set.slice().sort().join('')}`, prompt: `זיכרון אותיות: ${pairs} זוגות`, speech: 'תמצא את הזוגות!',
      hint: 'תזכור מה ראית, ואיפה.', revealSpeech: '', answer: set.join(), options: [],
      memory: { pairs, cards: shuffle(set.concat(set)).map(ch => ({ k: ch, s: 'letter', v: ch, say: NAME(ch) })) }
    });
  }
  function qTrace(set) {
    const ch = draw('tr' + set.join(''), set);
    return Q({
      kind: 'build', type: 'trace', key: `tr:${ch}`, prompt: 'תכתוב באצבע', speech: `תכתוב באצבע את האות ${NAME(ch)}.`,
      hint: 'מתחילים מהעיגול הירוק.', revealSpeech: '', answer: ch, options: [], trace: { ch }, sayRight: `${NAME(ch)}!`
    });
  }
  /* באיזו אות מתחיל? / מי מתחיל באות? - רק מילות המפתח של כל אות */
  const keyWord = ch => draw('kw' + ch, LL.byChar[ch].kws);
  function qFirstLetter(set, count) {
    const ch = draw('ff' + set.length, set), w = keyWord(ch);
    return Q({
      type: 'firstLetter', key: `ff:${w.w}`, optStyle: 'letter', mix: true, prompt: 'באיזו אות מתחילה המילה?', speech: `באיזו אות מתחילה המילה ${w.w}?`,
      hint: SLOW, revealSpeech: `${NAME(ch)}! ${w.w}.`, sayRight: `${NAME(ch)}! ${w.w}!`,
      answer: ch, options: letterOpts(ch, set, count), visual: { t: 'emoji', e: w.e }
    });
  }
  function qStartsWith(set) {
    const ch = draw('sw' + set.length, set), w = keyWord(ch);
    const wrong = take(LL.LETTERS.map(x => x.ch).filter(x => !LL.sameSound(x, ch)), 2).map(keyWord);
    const opts = shuffle([w, ...wrong]);
    return Q({
      type: 'startsWith', key: `sw:${ch}:${w.w}`, optStyle: 'emoji', keepOrder: true, prompt: 'מה מתחיל באות הזאת?',
      speech: `מה מתחיל באות ${NAME(ch)}? ${opts.map(x => x.w).join(', ')}.`, hint: SLOW, revealSpeech: `${w.w}!`, sayRight: `${NAME(ch)}! ${w.w}!`,
      answer: w.e, options: opts.map(x => x.e), visual: { t: 'glyph', text: ch }, opts: opts.map(x => x.w)
    });
  }

  /* רמה של שלוש אותיות חדשות: רואים, שומעים, ולפעמים גם מהישנות */
  const newLetters = g => () => mix([
    [3, () => qSameLetter(GROUPS[g], upTo(g))], [4, () => qLetter(GROUPS[g], upTo(g))], [g ? 1 : 0, () => qLetter(upTo(g), upTo(g))]
  ]);
  const say = g => GROUPS[g].map(NAME).join(', ');

  const LEVELS = levels([
    ['קוֹלוֹת שֶׁל חַיּוֹת', '🐶', qa, () => mix([[3, () => qHear('farm', ANIMALS)], [2, () => qWho(ANIMALS)]])],
    ['אֵיפֹה יֵשׁ?', '🍎', q => 'תקשיב טוב! ' + qa(q), () => qWhere(3)],
    ['עוֹד קוֹלוֹת', '🚒', qa, () => mix([[3, () => qHear('noise', NOISES)], [2, () => qWho(NOISES)], [1, () => qWho(ANIMALS, 4)]])],
    ['אוֹתִיּוֹת רִאשׁוֹנוֹת', '🦁', `אותיות חדשות: ${say(0)}.`, newLetters(0)],
    ['מְתוֹפְפִים מִלִּים', '🥁', q => q.speech + ' תופף על כל חלק.', () => qDrum(1, 2)],
    ['זוֹכְרִים קוֹלוֹת', '🐸', q => 'תקשיב טוב! ' + qa(q), () => qRecall(2)],
    ['מִלִּים דּוֹמוֹת', '🍄', q => 'תקשיב טוב! ' + qa(q), () => mix([[3, qClose], [1, () => qWhere(4)]])],
    ['עוֹד שָׁלוֹשׁ אוֹתִיּוֹת', '🐠', `אותיות חדשות: ${say(1)}.`, newLetters(1)],
    ['חַיּוֹת הַגּ\'וּנְגֶּל', '🐯', qa, () => mix([[4, () => qHear('wild', WILD)], [1, () => qHear('zoo', ANIMALS.concat(WILD), 4)], [1, () => qSoundMemory(ANIMALS.concat(WILD), 3)]])],

    ['חֲרוּזִים', '🎵', qa, () => qRhyme(3)],
    ['כּוֹתְבִים בָּאֶצְבַּע', '👆', talk, () => mix([[3, () => qTrace(upTo(1))], [1, () => qLetter(upTo(1), upTo(1))]])],
    ['הָרוֹבּוֹט מְדַבֵּר', '🤖', qa, () => qRobot(3)],
    ['זִכְרוֹן אוֹתִיּוֹת', '🧠', 'תמצא את הזוגות! תזכור מה ראית, ואיפה.', () => mix([[3, () => qLetterMemory(upTo(1), 3)], [1, () => qSameLetter(upTo(1), upTo(1), 4)]])],
    ['אוֹתִיּוֹת חֲדָשׁוֹת', '🦓', `אותיות חדשות: ${say(2)}.`, newLetters(2)],
    ['מַתְחִיל אוֹתוֹ דָּבָר', '🍌', qa, () => qSameStart(3)],
    ['אוֹתִיּוֹת בְּעִרְבּוּב', '🎪', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[3, () => qLetter(upTo(2), upTo(2), 4)], [1, () => qTrace(GROUPS[2])], [1, () => qLetterMemory(upTo(2), 3)]])],
    ['כְּלֵי נְגִינָה', '🎸', qa, () => mix([[4, () => qHear('music', MUSIC)], [1, () => qSoundMemory(MUSIC, 3)]])],
    ['שְׁלוֹשָׁה קוֹלוֹת', '🐦', q => 'תקשיב טוב! ' + qa(q), () => mix([[3, () => qRecall(3)], [1, () => qRecall(2)]])],

    ['עוֹד אוֹתִיּוֹת', '🍋', `אותיות חדשות: ${say(3)}.`, newLetters(3)],
    ['מְתוֹפְפִים מִלִּים אֲרֻכּוֹת', '🎺', q => q.speech + ' תופף על כל חלק.', () => mix([[3, () => qDrum(2, 3)], [1, () => qDrum(1, 3)]])],
    ['כּוֹתְבִים עוֹד', '✏️', talk, () => mix([[4, () => qTrace(GROUPS[2].concat(GROUPS[3]))], [1, () => qLetter(upTo(3), upTo(3), 4)]])],
    ['אוֹתִיּוֹת חֲדָשׁוֹת בֶּאֱמֶת', '🐴', `אותיות חדשות: ${say(4)}.`, newLetters(4)],
    ['נוֹסְעִים!', '🏍️', qa, () => mix([[4, () => qHear('rides', RIDES)], [1, () => qSoundMemory(RIDES, 3)]])],
    ['חֲרוּזִים קָשִׁים', '🎶', talk, () => qRhyme(4)],
    ['עוֹד קְצָת אוֹתִיּוֹת', '🐘', `אותיות חדשות: ${say(5)}.`, newLetters(5)],
    ['אוֹתִיּוֹת וְקוֹלוֹת', '🎠', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[3, () => qLetter(upTo(5), upTo(5), 4)], [1, () => qLetterMemory(upTo(5), 4)], [1, () => qTrace(GROUPS[4].concat(GROUPS[5]))]])],
    ['אוֹתִיּוֹת אַחֲרוֹנוֹת', '🐵', `אותיות חדשות: ${say(6)}.`, newLetters(6)],

    ['קוֹלוֹת בַּבַּיִת', '🏠', qa, () => mix([[4, () => qHear('home', HOME)], [1, () => qHear('all', ALL, 4)], [1, () => qSoundMemory(ALL, 4)]])],
    ['הָרוֹבּוֹט חָזַר', '👾', talk, () => qRobot(4)],
    ['בְּאֵיזוֹ אוֹת מַתְחִיל?', '🦆', talk, () => qFirstLetter(LL.LETTERS.map(x => x.ch), 3)],
    ['כּוֹתְבִים הַכֹּל', '🖍️', talk, () => mix([[4, () => qTrace(LL.LETTERS.map(x => x.ch))], [1, () => qFirstLetter(LL.LETTERS.map(x => x.ch), 3)]])],
    ['כָּל הָאוֹתִיּוֹת', '🌈', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => qLetter(upTo(6), upTo(6), 4)],
    ['אוֹתִיּוֹת דּוֹמוֹת', '👀', 'תסתכל טוב! תסתכל על הצורה.', () => amongTwins(mix([[2, () => qSameLetter(TWINS, TWINS)], [3, () => qLetter(TWINS, TWINS)]]))],
    ['מָה מַתְחִיל בָּאוֹת?', '🐰', talk, () => qStartsWith(LL.LETTERS.map(x => x.ch))],
    ['זִכָּרוֹן גָּדוֹל', '🃏', 'תמצא את הזוגות! תזכור מה ראית, ואיפה.', () => mix([[2, () => qLetterMemory(upTo(6), 5)], [2, () => qSameStart(4)]])],
    ['אֵיזֶה קוֹל שָׁמַעְתָּ?', '👂', qa, () => mix([[4, () => qHear('all', ALL, 4)], [2, () => qRecall(3)], [1, () => qSoundMemory(ALL, 5)]])],
    ['מַקְשִׁיבִים טוֹב', '🦜', q => 'תקשיב טוב! ' + qa(q), () => mix([[2, qClose], [2, () => qSameStart(4)], [1, () => qRecall(3)], [1, () => qRhyme(4)]])],
    ['אַלּוּף הַצְּלִילִים', '👑', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([
      [1, () => qRobot(4)], [1, () => qRhyme(4)], [1, () => qSameStart(4)], [2, () => qFirstLetter(LL.LETTERS.map(x => x.ch), 4)], [1, () => qStartsWith(LL.LETTERS.map(x => x.ch))],
      [1, () => qTrace(LL.LETTERS.map(x => x.ch))], [1, () => qLetterMemory(upTo(6), 5)], [1, () => qRecall(3)], [1, () => qHear('all', ALL, 4)], [1, () => qDrum(1, 3)], [2, () => qLetter(upTo(6), upTo(6), 4)]
    ])]
  ]);

  return { LEVELS, ANIMALS, NOISES, WILD, MUSIC, RIDES, HOME, ALL, ALIKE, PICS, CLOSE, RHYMES, ROBOT, GROUPS, DRUM };
})();

if (typeof module !== 'undefined') module.exports = SoundsLevels;
