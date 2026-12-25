/* ═══════════════ חשבון ראשון - 40 רמות לגיל 3-4 ═══════════════
 * לילד שסופר בקול עד עשר ועוד לא מחבר בין המספר לכמות. עולים לאט:
 *   1-10   עד שלוש, ואז עד חמש: סופרים, נותנים, מוצאים מספר, תוף, קובייה, אצבעות, זוגות
 *   11-20  פחות, אותו מספר, ארוך וקצר, רכבת, ספירה לאחור, עוד אחת, המספרים עד עשר
 *   21-30  מגדל, קפיצות, הבזק, אחת הלכה, נקודות לציור, גדול וקטן, ביחד, מסגרת של חמש
 *   31-40  אותם רעיונות עד עשר, יש לכולם, שווה או לא, ואלוף המספרים
 *
 * עקרונות:
 * - הילד לא קורא: הכול בקול, במשפטים קצרים (הם מוקלטים - ראה tools/voice).
 * - הספירה בנקבה (אחת, שתיים, שלוש), כמו שסופרים. לכן גם מה שהדוב מבקש בנקבה.
 * - בהתחלה מתחת לכל מספר יש נקודות (numDots). אחר כך הן באות רק כעזרה.
 * - q.w: 1 - התרגיל מצויר ב-js/widgets.js. */

const CountLevels = (() => {
  const { ri, pick, range, shuffle, scramble, take, decks, mix, inDemo, numOptions, levels, talk } =
    typeof Kit !== 'undefined' ? Kit : require('./kit.js');
  const draw = decks();

  const THINGS = ['🍎', '🍌', '⭐', '🐟', '🎈', '🍓', '🐥', '🌸', '⚽', '🦋', '🐢', '🍪', '🚗', '🐸', '🍊', '🐝',
    '🐞', '🧁', '🐠', '🍄', '🐧', '🍬', '🌻', '🐌'];
  /* מה שהדוב מבקש: רבים בנקבה */
  const FOODS = [
    { e: '🍪', p: 'עוגיות' }, { e: '🍌', p: 'בננות' }, { e: '🍬', p: 'סוכריות' },
    { e: '🥚', p: 'ביצים' }, { e: '🍅', p: 'עגבניות' }, { e: '🧁', p: 'עוגות' }
  ];
  const thing = () => draw('thing', THINGS);
  /* "שתי עוגיות" ולא "שתיים עוגיות" */
  const many = n => (n === 2 ? 'שתי' : String(n));

  const Q = q => Object.assign({ w: 1, kind: 'pick', replayRate: 0.85 }, q);
  const reveal = n => `${n}! לחץ על ${n}.`;
  const COUNT_HINT = 'ספור לאט, ותיגע בכל אחד.';
  const REVEAL = 'הנה התשובה! תלחץ עליה.';

  /* מספר שונה מהקודם, בתוך טווח */
  const num = (lo, hi) => draw(`n${lo}-${hi}`, range(lo, hi));

  /* ─── סופרים ─── */
  function qCount(lo, hi, style = 'num') {
    const n = num(lo, hi), e = thing();
    return Q({
      type: 'count', key: `count:${e}:${n}`, optStyle: style, prompt: 'כמה יש?', speech: 'כמה יש?',
      hint: COUNT_HINT, revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: Math.max(hi, 3) }),
      visual: { t: 'objs', e, n, scatter: n <= 7 && Math.random() < 0.5 }
    });
  }

  function qDice(hi = 6) {
    const n = num(1, hi);
    return Q({
      type: 'dice', key: `dice:${n}`, optStyle: 'num', prompt: 'כמה נקודות יש?', speech: 'כמה נקודות יש?',
      hint: COUNT_HINT, revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: 6 }), visual: { t: 'dice', n }
    });
  }

  function qFingers(lo = 1, hi = 5) {
    const n = num(lo, hi);
    return Q({
      type: 'fingers', key: `fing:${n}`, optStyle: 'num', prompt: 'כמה אצבעות?', speech: 'כמה אצבעות?',
      hint: COUNT_HINT, revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: Math.max(5, hi) }), visual: { t: 'fingers', n }
    });
  }

  /* כמה פעמים התוף מתופף: סופרים בשמיעה */
  function qBeats(lo, hi) {
    const n = num(lo, hi);
    return Q({
      type: 'beats', key: `beats:${n}`, listen: n * 620 + 300, optStyle: 'num', prompt: 'כמה תיפופים שמעת?', speech: 'כמה פעמים התוף מתופף?',
      hint: 'לחץ על התוף, ותקשיב שוב.', revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: hi + 1 }), visual: { t: 'beats', n }
    });
  }

  /* הבזק: הנקודות נעלמות אחרי רגע */
  function qFlash(lo, hi) {
    const n = num(lo, hi);
    return Q({
      type: 'flash', key: `flash:${n}:${ri(1, 3)}`, listen: 1900, optStyle: 'num', prompt: 'כמה נקודות ראית?', speech: 'תסתכל מהר! כמה נקודות יש?',
      hint: COUNT_HINT, aidAfter: 2, revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 4, min: 1, max: hi + 1 }), visual: { t: 'flash', n, ms: 1700 }
    });
  }

  /* סופרים רק סוג אחד מתוך תערובת */
  function qOnly(hi) {
    const n = num(2, hi), [e, x, y] = take(THINGS, 3);
    const rest = ri(2, 4);
    const items = shuffle([...range(1, n).map(() => e), ...range(1, rest).map(i => (i % 2 ? x : y))]);
    return Q({
      type: 'only', key: `only:${e}:${n}:${rest}`, optStyle: 'num', prompt: 'כמה כאלה יש?', speech: 'כמה כאלה יש?',
      hint: 'ספור רק כאלה.', revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: 8, prefer: [n + rest] }), visual: { t: 'only', e, items }
    });
  }

  /* ─── נותנים ובונים בדיוק כמה שמבקשים ─── */
  function qGive(lo, hi, aloud = true) {
    const n = num(lo, hi), f = draw('food', FOODS);
    return Q({
      kind: 'build', type: 'give', key: `give:${f.e}:${n}`, prompt: `הדוב רוצה ${n}`,
      speech: `הדוב רוצה ${many(n)} ${f.p}.`, hint: 'ספור בקול, לאט.', revealSpeech: '',
      answer: n, options: [], give: { e: f.e, n, tray: Math.min(10, n + ri(2, 3)), aloud }
    });
  }

  function qTower(lo, hi) {
    const n = num(lo, hi);
    return Q({
      kind: 'build', type: 'tower', key: `tower:${n}`, prompt: `מגדל של ${n} קוביות`,
      speech: `בנה מגדל של ${many(n)} קוביות.`, hint: 'ספור בקול, לאט.', revealSpeech: '',
      answer: n, options: [], tower: { n }
    });
  }

  /* ─── מכירים את המספרים ─── */
  function qFind(lo, hi, count = 3) {
    const n = num(lo, hi);
    return Q({
      type: 'find', key: `find:${n}`, listen: true, optStyle: 'num', prompt: `איפה ${n}?`, speech: `איפה המספר ${n}?`,
      hint: 'ספור את הנקודות.', aidAfter: 2, revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count, min: lo, max: hi }), visual: { t: 'ear' }
    });
  }

  function qMatch(lo, hi, pairs) {
    const ns = take(range(lo, hi), pairs), es = take(THINGS, pairs);
    return Q({
      kind: 'build', type: 'match', key: `match:${ns.slice().sort((a, b) => a - b).join('-')}`,
      prompt: 'תמצא את הזוגות', speech: 'תחבר כל מספר לציור שלו.', hint: 'ספור כמה יש בכל ציור.', revealSpeech: '',
      answer: ns.join(), options: [], match: { left: ns.map(n => ({ k: n, s: 'num', v: n })), right: scramble(ns.map((n, i) => ({ k: n, s: 'qty', v: n, e: es[i] }))) }
    });
  }

  function qPop(hi) {
    return Q({
      kind: 'build', type: 'pop', key: `pop:${hi}:${ri(1, 6)}`, prompt: `לפי הסדר: 1 עד ${hi}`,
      speech: 'לחץ לפי הסדר.', hint: 'ספור לאט מההתחלה.', revealSpeech: '',
      answer: hi, options: [], pop: { seq: range(1, hi), tiles: scramble(range(1, hi)) }
    });
  }

  function qRocket(from) {
    const seq = range(1, from).reverse();
    return Q({
      kind: 'build', type: 'rocket', key: `rocket:${from}`, prompt: `סופרים אחורה: ${from}, ${from - 1}, ${from - 2}...`,
      speech: `סופרים אחורה! לחץ על ${from}.`, hint: 'ספור אחורה, עד 1.', revealSpeech: '',
      answer: from, options: [], pop: { seq, tiles: scramble(seq) }
    });
  }

  function qMissing(hi, len) {
    const start = ri(1, hi - len + 1), hole = ri(1, len - 1);
    const seq = range(start, start + len - 1), n = seq[hole];
    return Q({
      type: 'missing', key: `miss:${start}:${hole}:${len}`, optStyle: 'num', prompt: 'איזה מספר חסר ברכבת?', speech: 'איזה מספר חסר?',
      hint: 'ספור לאט מההתחלה.', revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: 10 }), visual: { t: 'train', seq: seq.map((x, i) => (i === hole ? null : x)) }
    });
  }

  function qDots(size) {
    const pic = draw('dots' + size, size <= 6 ? ['star5', 'house', 'kite'] : ['fish', 'boat', 'heart', 'crown']);
    return Q({
      kind: 'build', type: 'dots', key: `dots:${pic}`, prompt: 'תחבר את הנקודות לפי הסדר',
      speech: 'לחץ לפי הסדר.', hint: 'ספור לאט מההתחלה.', revealSpeech: '',
      answer: pic, options: [], dots: { pic }
    });
  }

  /* ─── משווים ─── */
  function qMore(mode, hi, gap) {
    const e = thing();
    let a, b;
    do { a = ri(1, hi); b = ri(1, hi); } while (Math.abs(a - b) < gap);
    const answer = mode === 'more' ? Math.max(a, b) : Math.min(a, b);
    const word = mode === 'more' ? 'יותר' : 'פחות';
    return Q({
      type: 'more', mode, key: `more:${mode}:${e}:${a}:${b}`, optStyle: 'qty', item: e, prompt: `איפה יש ${word}?`, speech: `איפה יש ${word}?`,
      hint: 'ספור בכל צד.', revealSpeech: REVEAL, answer, options: [a, b], visual: { t: 'ear' }
    });
  }

  function qSame(hi) {
    const n = num(2, hi), [e, x] = take(THINGS, 2);
    return Q({
      type: 'same', key: `same:${e}:${n}`, optStyle: 'qty', item: x, prompt: 'איפה יש אותו מספר?', speech: 'איפה יש אותו מספר?',
      hint: 'ספור כמה יש בכל ציור.', revealSpeech: REVEAL, sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: hi + 1 }), visual: { t: 'objs', e, n }
    });
  }

  function qBigger(hi, mode) {
    let a, b;
    do { a = ri(1, hi); b = ri(1, hi); } while (a === b);
    const answer = mode === 'big' ? Math.max(a, b) : Math.min(a, b);
    const word = mode === 'big' ? 'גדול יותר' : 'קטן יותר';
    return Q({
      type: 'bigger', mode, key: `big:${mode}:${Math.min(a, b)}:${Math.max(a, b)}`, optStyle: 'num', prompt: `איזה מספר ${word}?`, speech: `איזה מספר ${word}?`,
      hint: 'ספור את הנקודות.', aidAfter: 1, revealSpeech: reveal(answer), sayRight: `${answer}!`,
      answer, options: [a, b], visual: { t: 'ear' }
    });
  }

  const LENGTH_ASK = { long: 'מי הכי ארוך?', short: 'מי הכי קצר?', tall: 'מי הכי גבוה?', low: 'מי הכי נמוך?' };
  function qLength(modes, count = 3) {
    const mode = pick(modes);
    const sizes = take([2, 3, 4, 5, 6], count);
    const answer = mode === 'long' || mode === 'tall' ? Math.max(...sizes) : Math.min(...sizes);
    return Q({
      type: 'length', mode, key: `len:${mode}:${sizes.join('')}`, optStyle: mode === 'long' || mode === 'short' ? 'bar' : 'towerOpt', mix: true,
      prompt: LENGTH_ASK[mode], speech: LENGTH_ASK[mode], hint: 'תסתכל טוב! ' + LENGTH_ASK[mode], revealSpeech: REVEAL,
      answer: String(answer), options: sizes.map(String), visual: { t: 'ear' }
    });
  }

  function qHeights(count) {
    const sizes = take([1, 2, 3, 4, 5, 6], count).sort((a, b) => a - b);
    const up = Math.random() < 0.6;
    const seq = (up ? sizes : sizes.slice().reverse()).map(String);
    return Q({
      kind: 'build', type: 'heights', key: `hgt:${seq.join('')}`, prompt: up ? 'מהנמוך לגבוה' : 'מהגבוה לנמוך',
      speech: up ? 'תסדר מהנמוך לגבוה.' : 'תסדר מהגבוה לנמוך.', hint: up ? 'מי הכי נמוך? הוא ראשון.' : 'מי הכי גבוה? הוא ראשון.', revealSpeech: '',
      answer: seq.join(), options: [], order: { style: 'towerOpt', seq, tiles: scramble(seq) }
    });
  }

  function qEqual(hi) {
    const [e, x] = take(THINGS, 2), a = ri(2, hi);
    const same = Math.random() < 0.5;
    const b = same ? a : (a > 2 && Math.random() < 0.5 ? a - 1 : a + 1);
    return Q({
      type: 'equal', key: `eq:${e}:${a}:${b}`, optStyle: 'yesno', keepOrder: true, prompt: 'זה אותו מספר?', speech: 'זה אותו מספר?',
      hint: 'ספור בכל צד.', revealSpeech: REVEAL, sayRight: `${a}, ${b}!`,
      answer: same ? 'yes' : 'no', options: ['yes', 'no'], visual: { t: 'sides', a: { e, n: a }, b: { e: x, n: b } }
    });
  }

  function qEnough(hi) {
    const n = ri(2, hi), ok = Math.random() < 0.5;
    return Q({
      type: 'enough', key: `enough:${n}:${ok}`, optStyle: 'yesno', keepOrder: true, prompt: 'יש גזר לכל ארנב?', speech: 'יש גזר לכל ארנב?',
      hint: 'תן לכל ארנב גזר אחד.', revealSpeech: REVEAL,
      answer: ok ? 'yes' : 'no', options: ['yes', 'no'], visual: { t: 'sides', a: { e: '🐰', n }, b: { e: '🥕', n: ok ? n : n - 1 }, rows: true }
    });
  }

  /* ─── חיבור וחיסור ראשונים, עם סיפור שרואים ─── */
  function qPlusOne(lo, hi) {
    const a = num(lo, hi - 1), e = thing(), n = a + 1;
    return Q({
      type: 'plusOne', key: `plus1:${e}:${a}`, optStyle: 'num', prompt: 'הגיעה עוד אחת. כמה עכשיו?', speech: 'הגיעה עוד אחת! כמה יש עכשיו?',
      hint: COUNT_HINT, revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: 10, prefer: [a] }), visual: { t: 'join', e, a, b: 1 }
    });
  }

  function qTake(hi, one) {
    const total = num(3, hi), b = one ? 1 : ri(1, Math.min(3, total - 1)), e = thing(), n = total - b;
    return Q({
      type: one ? 'minusOne' : 'take', key: `take:${e}:${total}:${b}`, optStyle: 'num', prompt: b === 1 ? 'אחת הלכה. כמה נשארו?' : `${b} הלכו. כמה נשארו?`,
      speech: b === 1 ? 'אחת הלכה! כמה נשארו?' : `${b} הלכו! כמה נשארו?`,
      hint: 'ספור מה שנשאר.', revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 0, max: 10, prefer: [total] }), visual: { t: 'leave', e, n: total, b }
    });
  }

  function qJoin(hi) {
    const n = num(3, hi), a = ri(1, n - 1), b = n - a, e = thing();
    return Q({
      type: 'join', key: `join:${e}:${a}:${b}`, optStyle: 'num', prompt: 'כמה ביחד?', speech: `${a} ועוד ${b}. כמה יש ביחד?`,
      hint: 'ספור את כולם.', revealSpeech: reveal(n), sayRight: `${a} ועוד ${b} זה ${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 1, max: 10, prefer: [a, b] }), visual: { t: 'groups', groups: [{ e, n: a }, { e, n: b }] }
    });
  }

  function qJump(len, maxJump, back) {
    const n = ri(2, maxJump);
    const from = back ? ri(n + 1, len) : ri(1, len - n);
    const to = back ? from - n : from + n;
    return Q({
      kind: 'build', type: 'jump', key: `jump:${from}:${to}`, prompt: back ? `${n} קפיצות אחורה` : `${n} קפיצות`,
      speech: back ? `הצפרדע קופצת ${many(n)} קפיצות אחורה. איפה היא תנחת?` : `הצפרדע קופצת ${many(n)} קפיצות. איפה היא תנחת?`,
      hint: 'ספור כל קפיצה.', revealSpeech: '',
      answer: to, options: [], line: { min: 1, max: len, from, to, e: '🐸', stones: true }
    });
  }

  function qFrame(size, hi) {
    const n = ri(1, hi), miss = size - n;
    return Q({
      type: 'frame', key: `frame:${size}:${n}`, optStyle: 'num', prompt: 'כמה מקומות ריקים?', speech: 'כמה מקומות ריקים יש?',
      hint: 'ספור את המקומות הריקים.', revealSpeech: reveal(miss), sayRight: `${n} ועוד ${miss} זה ${size}!`,
      answer: miss, options: numOptions(miss, { count: 3, min: 1, max: size, prefer: [n] }), visual: { t: 'frame', n, size, e: draw('frameE', ['🍎', '🐥', '🌸', '🍪', '🐞']) }
    });
  }

  function qFrameCount() {
    const n = num(4, 10);
    return Q({
      type: 'frameCount', key: `frameC:${n}`, optStyle: 'num', prompt: 'כמה יש במסגרת?', speech: 'כמה יש?',
      hint: 'שורה מלאה זה חמש.', revealSpeech: reveal(n), sayRight: `${n}!`,
      answer: n, options: numOptions(n, { count: 3, min: 2, max: 10 }), visual: { t: 'frame', n, size: 10, e: draw('frameE', ['🍎', '🐥', '🌸', '🍪', '🐞']) }
    });
  }

  const mode = (key, arr) => draw('m:' + key, arr);

  const LEVELS = levels([
    ['כַּמָּה יֵשׁ?', '🐣', talk, () => qCount(1, 3, 'numDots')],
    ['הַדֹּב רָעֵב', '🍪', q => 'הדוב רעב! ' + talk(q), () => qGive(2, 3)],
    ['מְצָא אֶת הַמִּסְפָּר', '🔎', talk, () => mix([[3, () => qFind(1, 3)], [1, () => qDice(3)], [1, () => qGive(2, 3)]])],
    ['אֵיפֹה יֵשׁ יוֹתֵר?', '🍓', talk, () => qMore('more', 5, 2)],
    ['סוֹפְרִים עַד חָמֵשׁ', '🐥', talk, () => qCount(2, 5, 'numDots')],
    ['הַתֹּף מְתוֹפֵף', '🥁', talk, () => mix([[4, () => qBeats(1, 4)], [1, () => qFind(1, 4)], [1, () => qDice(4)]])],
    ['קֻבִּיּוֹת', '🎲', talk, () => mix([[4, () => qDice(5)], [1, () => qDice(6)]])],
    ['בָּלוֹנִים לְפִי הַסֵּדֶר', '🎈', talk, () => qPop(pick([3, 4, 5, 5]))],
    ['כַּמָּה אֶצְבָּעוֹת?', '✋', talk, () => mix([[3, () => qFingers()], [1, () => qFind(1, 5)]])],
    ['זוּגוֹת', '🧩', talk, () => qMatch(1, 5, 3)],

    ['אֵיפֹה יֵשׁ פָּחוֹת?', '🐜', talk, () => qMore(mode('more', ['less', 'less', 'more']), 6, 2)],
    ['אוֹתוֹ מִסְפָּר', '🐞', talk, () => qSame(5)],
    ['אָרֹךְ וְקָצָר', '🐍', q => q.speech + ' תסתכל טוב!', () => qLength(['long', 'long', 'short'])],
    ['הַדֹּב רוֹצֶה עוֹד', '🍌', q => 'הדוב רעב! ' + talk(q), () => qGive(3, 6)],
    ['הַמִּסְפָּר שֶׁחָסֵר', '🚂', talk, () => qMissing(6, 5)],
    ['הַטִּיל מַמְרִיא', '🚀', talk, () => mix([[3, () => qRocket(pick([3, 4, 5, 5]))], [1, () => qPop(pick([5, 6]))], [1, () => qSame(6)]])],
    ['סוֹפְרִים עַד שֶׁבַע', '🐢', talk, () => mix([[4, () => qCount(4, 7)], [1, () => qDice(6)]])],
    ['עוֹד אַחַת', '🐦', talk, () => qPlusOne(2, 6)],
    ['מִסְפָּרִים עַד עֶשֶׂר', '🦒', talk, () => mix([[3, () => qFind(5, 10)], [1, () => qFind(1, 10)]])],
    ['סוֹפְרִים רַק כָּאֵלֶּה', '🦋', talk, () => qOnly(5)],

    ['בּוֹנִים מִגְדָּל', '🧱', talk, () => mix([[4, () => qTower(3, 7)], [1, () => qGive(4, 7)], [1, () => qPlusOne(3, 7)]])],
    ['הַצְּפַרְדֵּעַ קוֹפֶצֶת', '🐸', talk, () => qJump(7, 3)],
    ['מַהֵר מַהֵר!', '⚡', talk, () => qFlash(1, 4)],
    ['אַחַת הָלְכָה', '🐑', talk, () => qTake(6, true)],
    ['מִנְּקֻדָּה לִנְקֻדָּה', '✏️', talk, () => mix([[2, () => qDots(6)], [1, () => qPop(6)]])],
    ['סוֹפְרִים עַד עֶשֶׂר', '🐙', talk, () => mix([[3, () => qCount(6, 10)], [1, () => qFingers(5, 9)]])],
    ['מִי גָּדוֹל יוֹתֵר?', '🐘', talk, () => qBigger(6, mode('big', ['big', 'big', 'small']))],
    ['בְּיַחַד', '🐶', talk, () => qJoin(5)],
    ['גָּבוֹהַּ וְנָמוּךְ', '🦕', talk, () => mix([[3, () => qHeights(3)], [1, () => qLength(['tall', 'low'], 4)]])],
    ['מְקוֹמוֹת רֵיקִים', '🌸', talk, () => mix([[3, () => qFrame(5, 4)], [1, () => qJoin(5)], [1, () => qFlash(2, 5)]])],

    ['הַטִּיל הַגָּדוֹל', '🛸', talk, () => mix([[3, () => qRocket(pick([6, 7, 8, 10]))], [1, () => qPop(8)], [1, () => qOnly(6)]])],
    ['רַכֶּבֶת אֲרֻכָּה', '🚃', talk, () => qMissing(10, 6)],
    ['הָלְכוּ הַבַּיְתָה', '🏠', talk, () => qTake(7, false)],
    ['יֵשׁ לְכֻלָּם?', '🥕', talk, () => qEnough(6)],
    ['צִיּוּר גָּדוֹל', '⛵', talk, () => mix([[2, () => qDots(10)], [1, () => qPop(10)]])],
    ['שָׁוֶה אוֹ לֹא?', '⚖️', talk, () => qEqual(6)],
    ['מִסְגֶּרֶת שֶׁל עֶשֶׂר', '🍀', talk, () => mix([[3, qFrameCount], [2, () => qFrame(10, 9)]])],
    ['בְּיַחַד, עַד שְׁמוֹנֶה', '🐝', talk, () => qJoin(8)],
    ['קוֹפְצִים אָחוֹרָה', '🦘', talk, () => qJump(10, 4, inDemo() || Math.random() < 0.6)],
    ['אַלּוּף הַמִּסְפָּרִים', '🏆', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([
      [1, () => qCount(5, 10)], [1, () => qGive(4, 8, false)], [1, () => qFlash(2, 6)], [1, () => qMissing(10, 6)], [1, () => qJoin(9)],
      [1, () => qTake(9, false)], [1, () => qBigger(10, 'big')], [1, () => qJump(10, 4, Math.random() < 0.5)], [1, () => qFrame(10, 9)],
      [1, () => qMatch(4, 9, 4)], [1, () => qHeights(4)], [1, () => qBeats(3, 6)], [1, () => qOnly(7)], [1, () => qEqual(8)], [1, () => qPlusOne(6, 10)]
    ])]
  ]);

  return { LEVELS, THINGS, FOODS };
})();

if (typeof module !== 'undefined') module.exports = CountLevels;
