/* ═══════════════ חשבון לכיתה א' - 60 רמות ═══════════════
 *   1-5    המספרים עד 10: סימנים, סדר, בית המספרים, כמה מתחבאים, השלמה ל-10
 *   6-13   חיבור וחיסור עד 10: סיפורים, כפולים, זוגי ואי זוגי
 *   14-23  עד 20: עשר ועוד, קו המספרים, שכנים, מה חסר, שלושה מספרים, צורות, קפיצות של 2
 *   24-33  לעבור את העשר, שעון, כסף, מאזניים, מכונת המספרים
 *   34-45  עד 100: עשרות ואחדות, לוח המאה, שכנים, חצי וחלוקה שווה, חצי שעה, עוד עשר
 *   46-60  חיבור וחיסור בעשרות, סדרות, קבוצות שוות, חידות, תרשים, אלוף
 * אחרי כל 5 רמות יש מבחן קטן ומדליה.
 * ספירה, מי בא אחרי, קפיצות הצפרדע והשלמה ל-5 הם במשחק של גיל 3 (count-levels.js).
 *
 * עקרונות:
 * - הרבה תרגילים עונים במקלדת מספרים (pad) ולא מתוך תשובות מוכנות: אי אפשר לנחש.
 * - בחיבור ובחיסור הציורים מוסתרים (hideVisual) ומגיעים רק אחרי שתי טעויות: קודם מחשבים.
 * - אחרי טעות ראשונה שומעים איך פותרים את התרגיל הזה בדיוק (strategy).
 * - המספרים בדיבור בנקבה ("שלוש ועוד ארבע"), ולכן גם כל מה שסופרים בסיפורים בנקבה.
 *   במקום "5 שקלים" (זכר) המחיר כתוב על תווית, והשאלה היא "כמה כסף יש כאן?". */

const Grade1Levels = (() => {
  const { ri, pick, range, shuffle, scramble, take, decks, mix, numOptions, levels, addHow, subHow, talk } =
    typeof Kit !== 'undefined' ? Kit : require('./kit.js');
  const draw = decks();
  const Q = q => Object.assign({ w: 1, kind: 'pick', replayRate: 0.85 }, q);
  const REVEAL = 'הנה התשובה! תלחץ עליה.';
  const many = n => (n === 2 ? 'שתי' : String(n));
  const reveal = n => `${n}! לחץ על ${n}.`;

  /* התשובה במקלדת מספרים, או בבחירה מתוך כמה */
  const byPad = q => Q(Object.assign({ options: [], revealSpeech: '' }, q, { kind: 'build', pad: { answer: q.answer } }));
  const byPick = (q, o) => Q(Object.assign({ optStyle: 'num', options: numOptions(q.answer, Object.assign({ count: 4, min: 0, max: 100 }, o)), revealSpeech: reveal(q.answer) }, q));
  const ask = (q, padChance, o) => (Math.random() < padChance ? byPad(q) : byPick(q, o));

  /* ─── סדר המספרים ─── */
  function qNext(lo, hi, modes = ['after', 'before', 'between']) {
    const mode = draw('nx' + lo + hi, modes);
    const n = draw(`nn${lo}${hi}${mode}`, range(lo + (mode === 'after' ? 1 : mode === 'between' ? 1 : 0), hi - (mode === 'after' ? 0 : 1)));
    const seq = mode === 'after' ? [n - 1, null] : mode === 'before' ? [null, n + 1] : [n - 1, null, n + 1];
    const speech = mode === 'after' ? `איזה מספר בא אחרי ${n - 1}?` : mode === 'before' ? `איזה מספר בא לפני ${n + 1}?` : 'איזה מספר חסר?';
    const hint = mode === 'before' ? `${n + 1} פחות 1. כמה זה?` : `${n - 1} ועוד 1. כמה זה?`; // עד מאה כבר לא סופרים מההתחלה
    return byPick({
      type: 'next', mode, key: `nx:${mode}:${n}`, prompt: speech, speech, hint, answer: n, sayRight: `${n}!`, visual: { t: 'seq', seq }
    }, hi > 20 ? { count: 4, min: lo, max: hi, prefer: [n + 10, n - 10, n + 2, n - 2] } : { count: 3, min: lo, max: hi, prefer: [n - 2, n + 2] });
  }

  function qSign(hi, near) {
    let a = ri(1, hi), b = Math.random() < 0.18 ? a : near && Math.random() < 0.6 ? Math.max(1, Math.min(hi, a + pick([-10, -9, -1, 1, 9, 10]))) : ri(1, hi);
    if (hi > 20 && a > 10 && Math.random() < 0.3 && a % 11) b = Number(String(a).split('').reverse().join('')) || b; // 35 מול 53
    if (b > hi) b = a;
    const answer = a > b ? '>' : a < b ? '<' : '=';
    return Q({
      type: 'sign', key: `sg:${a}:${b}`, optStyle: 'sign', keepOrder: true, prompt: 'איזה סימן מתאים?', speech: `${a}, ${b}. איזה סימן מתאים?`,
      hint: 'התנין פותח את הפה למספר הגדול.', aidAfter: 1, aid: { t: 'croc', a, b }, revealSpeech: REVEAL,
      sayRight: a === b ? `${a} שווה ${b}!` : a > b ? `${a} גדול יותר!` : `${b} גדול יותר!`,
      answer, options: ['>', '=', '<'], visual: { t: 'pairSign', a, b }
    });
  }

  function qOrder(lo, hi, count) {
    const up = Math.random() < 0.65;
    const nums = take(range(lo, hi), count).sort((a, b) => a - b);
    const seq = (up ? nums : nums.slice().reverse());
    return Q({
      kind: 'build', type: 'order', key: `ord:${seq.join('-')}`, prompt: up ? 'מהקטן לגדול' : 'מהגדול לקטן', speech: up ? 'תסדר מהקטן לגדול.' : 'תסדר מהגדול לקטן.',
      hint: up ? 'מי הכי קטן? הוא ראשון.' : 'מי הכי גדול? הוא ראשון.', revealSpeech: '', answer: seq.join(), options: [], order: { style: 'num', seq, tiles: scramble(seq) }
    });
  }

  function qHear(lo, hi) {
    const n = draw(`hr${lo}${hi}`, range(lo, hi));
    const twin = n >= 12 && n % 10 ? Number(String(n).split('').reverse().join('')) : 0;
    return byPick({
      type: 'hearNum', key: `hr:${n}`, listen: true, prompt: 'איזה מספר שמעת?', speech: `איפה המספר ${n}?`, hint: n > 20 ? 'כמה עשרות? וכמה אחדות?' : 'לחץ על האוזן, ותקשיב שוב.',
      answer: n, sayRight: `${n}!`, visual: { t: 'ear' }
    }, { count: 4, min: lo, max: Math.max(hi, twin), prefer: twin ? [twin, n + 10, n - 10] : [n + 10, n - 10] });
  }

  /* ─── חיבור וחיסור ─── */
  const THINGS = ['🍎', '⭐', '🐟', '🎈', '🍓', '🌸', '⚽', '🍪', '🐞', '🚗'];

  function sumVisual(a, b) {
    if (a > 10 || b > 10 || a + b > 20) return { t: 'blocks', parts: [a, b], op: '+' };
    return a + b > 10 ? { t: 'frames', ns: [Math.max(a, b), Math.min(a, b)] } : { t: 'groups', groups: [{ e: draw('g1', THINGS), n: a }, { e: draw('g1', THINGS), n: b }] };
  }
  function qAdd(a, b, pad = 0.6, o) {
    return ask({
      type: 'add', key: `${a}+${b}`, prompt: 'כמה זה?', speech: `${a} ועוד ${b}. כמה זה?`, tokens: [a, '+', b, '=', '?'], answer: a + b,
      strategy: addHow(a, b), hint: a + b <= 20 ? 'הנה הציור. ספור את כולם.' : 'הנה הציור. ספור עשרות, ואז אחדות.',
      hideVisual: true, aidAfter: 2, visual: sumVisual(a, b), sayRight: `${a} ועוד ${b} זה ${a + b}!`
    }, pad, Object.assign({ prefer: [a + b - 1, a + b + 1, Math.abs(a - b)] }, o));
  }
  function qSub(a, b, pad = 0.6, o) {
    return ask({
      type: 'sub', key: `${a}-${b}`, prompt: 'כמה זה?', speech: `${a} פחות ${b}. כמה זה?`, tokens: [a, '−', b, '=', '?'], answer: a - b,
      strategy: subHow(a, b), hint: 'הנה הציור. ספור מה שנשאר.',
      hideVisual: true, aidAfter: 2, visual: a > 20 ? { t: 'blocks', parts: [a], minus: b } : { t: 'cross', e: draw('g1', THINGS), n: a, b }, sayRight: `${a} פחות ${b} זה ${a - b}!`
    }, pad, Object.assign({ prefer: [a - b - 1, a - b + 1] }, o));
  }

  const addTo = (lo, hi) => { const n = draw(`at${lo}${hi}`, range(lo, hi)), a = ri(1, n - 1); return [a, n - a]; };
  const add10 = (lo = 3, hi = 10, pad) => () => { const [a, b] = addTo(lo, hi); return qAdd(a, b, pad); };
  const sub10 = (hi = 10, pad) => () => { const a = draw(`sf${hi}`, range(3, hi)); return qSub(a, ri(1, a - 1), pad); };

  function qHouse(lo, hi) {
    const total = draw(`hs${lo}${hi}`, range(lo, hi)), a = ri(0, total), n = total - a;
    return ask({
      type: 'house', key: `hs:${total}:${a}`, prompt: 'מי גר בדירה השנייה?', speech: `${a} ועוד כמה זה ${total}?`, hint: `ספור כמה חסר, עד ${total}.`,
      answer: n, sayRight: `${a} ועוד ${n} זה ${total}!`, visual: { t: 'house', total, a }
    }, 0.4, { count: 3, max: total, prefer: [a] });
  }

  /* היו n, וכמה מהם נכנסו לקופסה. מתחבאים לפחות שניים, ונשארים בחוץ לפחות שניים */
  function qHidden(lo, hi) {
    const n = draw(`hi${lo}${hi}`, range(lo, hi)), k = ri(2, n - 2), out = n - k;
    return ask({
      type: 'hidden', key: `hi:${n}:${k}`, listen: true, prompt: 'כמה מתחבאים בקופסה?', speech: `היו ${n}. כמה מתחבאים בקופסה?`, strategy: `${out} ועוד כמה זה ${n}?`, hint: `ספור כמה חסר, עד ${n}.`,
      answer: k, sayRight: `${out} ועוד ${k} זה ${n}!`, visual: { t: 'hide', e: draw('hie', THINGS), n, k }, aid: { t: 'frames', ns: [out], total: n }, aidAfter: 2
    }, 0.5, { count: 4, min: 1, max: n, prefer: [out, k + 1, k - 1] });
  }

  /* השלמה ל-10, עם מסגרת */
  function qFill(pad = 0.4, hidden) {
    const n = draw('fl' + !!hidden, range(2, 9)), miss = 10 - n;
    return ask({
      type: 'fill', key: `fl:${n}:${!!hidden}`, prompt: 'כמה חסר עד 10?', speech: `${n} ועוד כמה זה 10?`, tokens: [n, '+', '?', '=', 10],
      hint: 'ספור את המקומות הריקים.', answer: miss, sayRight: `${n} ועוד ${miss} זה 10!`, visual: { t: 'frame', n, size: 10, e: hidden ? null : draw('fe', THINGS) },
      hideVisual: !!hidden, aidAfter: hidden ? 1 : 0
    }, pad, { count: 3, min: 0, max: 10, prefer: [n] });
  }

  /* ─── סיפורים ─── */
  const ADD_TALES = [
    { e: '🐦', t: (a, b) => `על העץ היו ${a} ציפורים. באו עוד ${b}. כמה יש עכשיו?` },
    { e: '⭐', t: (a, b) => `לנועה היו ${a} מדבקות. היא קיבלה עוד ${b}. כמה יש עכשיו?` },
    { e: '🚗', t: (a, b) => `בחניה היו ${a} מכוניות. באו עוד ${b}. כמה יש עכשיו?` },
    { e: '🍅', t: (a, b) => `קטפנו ${a} עגבניות, ואז עוד ${b}. כמה יש עכשיו?` },
    { e: '🎁', t: (a, b) => `קיבלנו ${a} מתנות, ואז עוד ${b}. כמה יש עכשיו?` }
  ];
  const SUB_TALES = [
    { e: '🐦', t: (a, b) => `על העץ היו ${a} ציפורים. ${b} עפו. כמה נשארו?` },
    { e: '🍪', t: (a, b) => `בקופסה היו ${a} עוגיות. אכלנו ${b}. כמה נשארו?` },
    { e: '🚗', t: (a, b) => `בחניה היו ${a} מכוניות. ${b} נסעו. כמה נשארו?` },
    { e: '🍌', t: (a, b) => `לקוף היו ${a} בננות. הוא אכל ${b}. כמה נשארו?` },
    { e: '🎈', t: (a, b) => `בחדר היו ${a} מתנות. פתחנו ${b}. כמה נשארו?`, e2: '🎁' }
  ];
  function qTale(kind, hi, lo = 4) {
    const s = draw('tale' + kind, kind === 'add' ? ADD_TALES : SUB_TALES), e = s.e2 || s.e;
    let a, b, n;
    if (kind === 'add') { n = ri(lo, hi); b = ri(2, Math.min(n - 2, 6)); a = n - b; } else { a = ri(lo, hi); b = ri(2, Math.min(a - 1, 6)); n = a - b; }
    return ask({
      type: 'tale' + kind, key: `tale:${e}:${kind}:${a}:${b}`, listen: true, prompt: kind === 'add' ? 'כמה יש עכשיו?' : 'כמה נשארו?', speech: s.t(many(a), b),
      hint: kind === 'add' ? 'כאן מחברים!' : 'כאן מחסרים!', aidAfter: 2, aid: kind === 'add' ? { t: 'groups', groups: [{ e, n: a }, { e, n: b }] } : { t: 'cross', e, n: a, b },
      answer: n, sayRight: kind === 'add' ? `${a} ועוד ${b} זה ${n}!` : `${a} פחות ${b} זה ${n}!`, visual: { t: 'scene', e, a, b, op: kind === 'add' ? '+' : '−' }
    }, 0.5, { prefer: kind === 'add' ? [a, n - 1, n + 1] : [a, n - 1, n + 1], max: hi + 3 });
  }
  /* שני צעדים */
  const TWO = [
    { e: '🐦', t: (a, b, c) => `על העץ היו ${a} ציפורים. באו עוד ${b}, ואז ${c} עפו. כמה נשארו?` },
    { e: '🚗', t: (a, b, c) => `בחניה היו ${a} מכוניות. באו עוד ${b}, ואז ${c} נסעו. כמה נשארו?` },
    { e: '🍪', t: (a, b, c) => `בקופסה היו ${a} עוגיות. שמנו עוד ${b}, ואז אכלנו ${c}. כמה נשארו?` }
  ];
  function qTwoStep() {
    const s = draw('two', TWO), a = ri(4, 12), b = ri(2, 6), c = ri(2, Math.min(8, a + b - 2)), n = a + b - c;
    return ask({
      type: 'twoStep', key: `two:${s.e}:${a}:${b}:${c}`, listen: true, prompt: 'כמה נשארו בסוף?', speech: s.t(a, b, c), hint: 'קודם מחברים, ואז מחסרים.', strategy: `${a} ועוד ${b} זה ${a + b}. ${a + b} פחות ${c}. כמה זה?`,
      answer: n, sayRight: `${n}!`, visual: { t: 'steps', e: s.e, parts: [a, '+' + b, '−' + c] }, aid: { t: 'steps', e: s.e, parts: [a, '+' + b, '−' + c] }, aidAfter: 1
    }, 0.6, { max: 24, prefer: [a + b, n + 1, n - 1] });
  }

  /* ─── כפולים, זוגיות, צירופים ─── */
  function qDouble(lo, hi) {
    const n = draw(`db${lo}${hi}`, range(lo, hi));
    return ask({
      type: 'double', key: `db:${n}`, prompt: 'כפולים!', speech: `${n} ועוד ${n}. כמה זה?`, tokens: [n, '+', n, '=', '?'], hint: 'ספור את כולם.',
      answer: 2 * n, sayRight: `${n} ועוד ${n} זה ${2 * n}!`, hideVisual: n > 5, aidAfter: n > 5 ? 2 : 0, visual: { t: 'domino', a: n, b: n }
    }, 0.5, { prefer: [2 * n - 1, 2 * n + 1, 2 * n - 2], max: 22 });
  }
  function qEven(hi) {
    const n = draw('ev' + hi, range(2, hi)), even = n % 2 === 0;
    return Q({
      type: 'even', key: `ev:${n}`, optStyle: 'parity', keepOrder: true, prompt: 'זוגי או אי זוגי?', speech: `${n}. זוגי, או אי זוגי?`, hint: 'נשאר אחד לבד? אי זוגי!',
      aidAfter: 1, aid: { t: 'pairs', n }, revealSpeech: REVEAL, sayRight: even ? `${n} זה זוגי!` : `${n} זה אי זוגי!`, answer: even ? 'even' : 'odd', options: ['even', 'odd'], visual: { t: 'bigNum', n }
    });
  }
  function qPairs(target) {
    const as = take(range(target === 10 ? 1 : 2, Math.floor((target - 1) / 2)), 3);
    const cards = scramble(as.concat(as.map(a => target - a)));
    return Q({
      kind: 'build', type: 'pairs', key: `pr:${target}:${as.slice().sort().join('')}`, prompt: `תמצא זוגות שהם ביחד ${target}`, speech: `תמצא זוגות שהם ביחד ${target}.`, hint: `ספור כמה חסר, עד ${target}.`,
      revealSpeech: '', answer: target, options: [], sumPairs: { target, cards }
    });
  }
  function qSameAs(hi) {
    const n = draw('sa' + hi, range(5, hi)), a = ri(1, n - 1);
    const right = `${a} + ${n - a}`, opts = [right];
    while (opts.length < 3) {
      const m = n + pick([-2, -1, 1, 2]), x = ri(1, m - 1), t = `${x} + ${m - x}`;
      if (!opts.includes(t)) opts.push(t);
    }
    return Q({
      type: 'sameAs', key: `sa:${n}:${a}`, optStyle: 'expr', mix: true, prompt: `איזה תרגיל שווה ${n}?`, speech: `איזה תרגיל שווה ${n}?`, hint: 'תפתור לבד, ואז תבחר.', revealSpeech: REVEAL,
      sayRight: `${a} ועוד ${n - a} זה ${n}!`, answer: right, options: shuffle(opts), visual: { t: 'bigNum', n }
    });
  }

  /* ─── עשרות ואחדות ─── */
  function qBlocks(lo, hi) {
    const n = draw(`bl${lo}${hi}`, range(lo, hi)), t = Math.floor(n / 10), u = n % 10;
    const twin = u && t !== u ? u * 10 + t : n + 10;
    return ask({
      type: 'blocks', key: `bl:${n}`, prompt: 'איזה מספר זה?', speech: 'איזה מספר זה?', hint: 'ספור עשרות, ואז אחדות.', answer: n, sayRight: `${n}!`, visual: { t: 'blocks', parts: [n] }
    }, 0.4, { max: 100, prefer: [twin, n + 10, n - 10, n + 1] });
  }
  function qMakeNum(lo, hi) {
    const n = draw(`mk${lo}${hi}`, range(lo, hi));
    return Q({
      kind: 'build', type: 'makeNum', key: `mk:${n}`, prompt: `תבנה את המספר ${n}`, speech: `תבנה את המספר ${n}.`, hint: 'כמה עשרות? וכמה אחדות?', revealSpeech: '', answer: n, options: [], tens: { n }
    });
  }
  function qTeen() {
    const u = draw('teen', range(1, 9)), n = 10 + u;
    const flip = Math.random() < 0.35;
    return ask({
      type: 'teen', key: `tn:${u}:${flip}`, prompt: 'עשר ועוד', speech: flip ? `10 ועוד כמה זה ${n}?` : `10 ועוד ${u}. כמה זה?`, tokens: flip ? [10, '+', '?', '=', n] : [10, '+', u, '=', '?'], hint: 'ספור עשרות, ואז אחדות.',
      answer: flip ? u : n, sayRight: `10 ועוד ${u} זה ${n}!`, visual: { t: 'blocks', parts: [n] }
    }, 0.5, flip ? { max: 10, prefer: [n] } : { min: 10, max: 20, prefer: [u] });
  }

  /* קו מספרים: חלון של 11 מספרים, עם קפיצות */
  function qRuler(hi, back) {
    const lo = ri(0, hi - 10), n = ri(2, 5), from = back ? ri(lo + n, lo + 10) : ri(lo, lo + 10 - n), to = back ? from - n : from + n;
    return ask({
      type: 'ruler', key: `rl:${from}:${to}`, prompt: 'לאן הגענו?', speech: `מתחילים במספר ${from}, וקופצים ${many(n)} קפיצות${back ? ' אחורה' : ''}. לאן הגענו?`, hint: 'ספור כל קפיצה.',
      answer: to, sayRight: back ? `${from} פחות ${n} זה ${to}!` : `${from} ועוד ${n} זה ${to}!`, visual: { t: 'ruler', lo, hi: lo + 10, from, to }, aid: { t: 'ruler', lo, hi: lo + 10, from, to }, aidAfter: 2
    }, 0.4, { max: hi + 2, prefer: [to - 1, to + 1] });
  }

  /* ─── מה חסר ─── */
  function qMissAdd(hi, round) {
    let a, n;
    if (round) { a = draw('mr', range(11, 89).filter(x => x % 10 > 0)); n = Math.ceil(a / 10) * 10; } else { n = draw('ma' + hi, range(4, hi)); a = ri(1, n - 1); }
    const b = n - a, first = !round && Math.random() < 0.3;
    return ask({
      type: 'missAdd', key: `ma:${a}:${n}:${first}`, prompt: 'איזה מספר חסר?', speech: first ? 'איזה מספר חסר?' : `${a} ועוד כמה זה ${n}?`, tokens: first ? ['?', '+', a, '=', n] : [a, '+', '?', '=', n],
      hint: `ספור כמה חסר, עד ${n}.`, answer: b, sayRight: `${a} ועוד ${b} זה ${n}!`, hideVisual: true, aidAfter: 2, visual: round ? { t: 'blocks', parts: [a] } : { t: 'frames', ns: [a], total: n }
    }, 0.6, { max: Math.max(10, hi), prefer: [n, b + 1, b - 1] });
  }
  function qMissSub(hi) {
    const a = draw('ms' + hi, range(4, hi)), b = ri(1, a - 1), c = a - b, first = Math.random() < 0.4;
    return ask({
      type: 'missSub', key: `ms:${a}:${b}:${first}`, prompt: 'איזה מספר חסר?', speech: first ? 'איזה מספר חסר?' : `${a} פחות כמה זה ${c}?`, tokens: first ? ['?', '−', b, '=', c] : [a, '−', '?', '=', c],
      strategy: first ? `${c} ועוד ${b}. כמה זה?` : `ספור אחורה, עד ${c}.`, hint: first ? 'כאן מחברים!' : `${c} ועוד כמה זה ${a}?`, answer: first ? a : b, sayRight: `${a} פחות ${b} זה ${c}!`
    }, 0.6, { max: hi + 2, prefer: first ? [c, a - 1, a + 1] : [c, b - 1, b + 1] });
  }
  function qThree(hi) {
    let a, b, c;
    do { a = ri(1, 9); b = ri(1, 9); c = ri(1, 9); } while (a + b + c > hi || (hi > 12 && a + b !== 10 && a + c !== 10 && b + c !== 10 && Math.random() < 0.6));
    const n = a + b + c, ten = a + b === 10 ? [a, b, c] : a + c === 10 ? [a, c, b] : b + c === 10 ? [b, c, a] : null;
    return ask({
      type: 'three', key: `th:${a}:${b}:${c}`, prompt: 'שלושה מספרים', speech: `${a} ועוד ${b} ועוד ${c}. כמה זה?`, tokens: [a, '+', b, '+', c, '=', '?'],
      strategy: ten ? `${ten[0]} ועוד ${ten[1]} זה 10. ועוד ${ten[2]}. כמה זה?` : `${a} ועוד ${b} זה ${a + b}. ועוד ${c}. כמה זה?`, hint: 'קודם מחברים שניים.', answer: n, sayRight: `${n}!`,
      hideVisual: true, aidAfter: 2, visual: { t: 'frames', ns: ten || [a, b, c] }
    }, 0.6, { max: hi + 2, prefer: [a + b, n - 1, n + 1] });
  }

  /* ─── צורות ───
     עיגול ומשולש כבר מכירים. שואלים על השאר, ותמיד יש בין התשובות אחת שקל להתבלבל בה.
     ריבוע הוא גם מלבן, אז כששואלים איפה יש מלבן אין ריבוע */
  const SHAPES = { tri: ['משולש', 3], sq: ['ריבוע', 4], rect: ['מלבן', 4], circ: ['עיגול', 0], pent: ['מחומש', 5], hex: ['משושה', 6] };
  const LOOKS_LIKE = { sq: 'rect', rect: 'tri', pent: 'hex', hex: 'pent' };
  function qShape() {
    if (Math.random() < 0.5) {
      const s = draw('sides', Object.keys(SHAPES).filter(x => SHAPES[x][1])), [name, sides] = SHAPES[s];
      return byPick({
        type: 'sides', key: `sd:${s}`, prompt: 'כמה צלעות יש לצורה?', speech: 'כמה צלעות יש לצורה?', hint: 'ספור כל קו.', answer: sides, sayRight: `${name}! ${sides} צלעות.`, visual: { t: 'shape', s }
      }, { count: 3, min: 3, max: 7 });
    }
    const s = draw('shape', Object.keys(LOOKS_LIKE)), name = SHAPES[s][0], like = LOOKS_LIKE[s];
    return Q({
      type: 'shape', key: `sh:${s}`, optStyle: 'shape', mix: true, prompt: `איפה יש ${name}?`, speech: `איפה יש ${name}?`, hint: 'ספור כל קו.', revealSpeech: REVEAL, sayRight: `${name}!`,
      answer: s, options: shuffle([s, like, ...take(Object.keys(SHAPES), 2, s === 'rect' ? [s, like, 'sq'] : [s, like])]), visual: { t: 'ear' }
    });
  }

  /* סדרות: בקפיצות קבועות, קדימה או אחורה */
  function qSkip(by, hi, back) {
    const len = 5, down = back && Math.random() < 0.5, base = by === 2 || by === 1 ? ri(0, hi - by * (len - 1)) : by * ri(0, Math.floor(hi / by) - (len - 1));
    const start = by === 2 && Math.random() < 0.7 ? base - base % 2 : base;
    let seq = range(0, len - 1).map(i => start + i * by);
    if (down) seq = seq.reverse();
    const hole = ri(1, len - 1), n = seq[hole];
    return ask({
      type: 'skip' + by, key: `sk:${by}:${seq[0]}:${hole}:${!!down}`, prompt: 'איזה מספר חסר?', speech: 'איזה מספר חסר?', strategy: down ? `כל פעם יורדים ${by}.` : `כל פעם מוסיפים ${by}.`, hint: 'ספור לאט מההתחלה.',
      answer: n, sayRight: `${n}!`, visual: { t: 'seq', seq: seq.map((x, i) => (i === hole ? null : x)) }
    }, 0.4, { count: 4, max: Math.max(100, hi), prefer: [n + 1, n - 1, n + by, n - by].filter(x => !seq.includes(x)) });
  }

  /* ─── שעון וכסף ─── */
  const timeText = m => `${Math.floor(m / 60)}:${m % 60 ? '30' : '00'}`;
  const timeSay = m => (m % 60 ? `${Math.floor(m / 60)} וחצי` : String(Math.floor(m / 60)));
  function qClock(half) {
    const m = draw('clk' + half, range(1, 12).reduce((a, h) => a.concat(half ? [h * 60, h * 60 + 30, h * 60 + 30] : [h * 60]), []));
    const pool = range(1, 12).map(h => h * 60 + (m % 60)).concat(half ? range(1, 12).map(h => h * 60 + (m % 60 ? 0 : 30)) : []);
    const opts = shuffle([m, ...take(pool, 3, [m])]);
    const hint = m % 60 ? 'המחוג הגדול למטה? זה וחצי!' : 'המחוג הקטן מראה את השעה.';
    return Math.random() < 0.55 ? Q({
      type: 'clock', key: `ck:${m}`, optStyle: 'time', mix: true, prompt: 'מה השעה?', speech: 'מה השעה?', hint, revealSpeech: REVEAL, sayRight: `השעה ${timeSay(m)}!`, answer: timeText(m), options: opts.map(timeText), visual: { t: 'clock', m }
    }) : Q({
      type: 'clockFind', key: `cf:${m}`, listen: true, optStyle: 'clock', mix: true, prompt: `איזה שעון מראה ${timeText(m)}?`, speech: `איזה שעון מראה ${timeSay(m)}?`, hint, revealSpeech: REVEAL, sayRight: `השעה ${timeSay(m)}!`,
      answer: String(m), options: opts.map(String), visual: { t: 'digital', text: timeText(m) }
    });
  }

  function coinsFor(n) {
    const out = [];
    let left = n;
    while (left) { const c = pick([10, 5, 2, 1].filter(x => x <= left && (out.length < 3 || x >= Math.min(left, 5) || x === left || x <= 2))); out.push(c); left -= c; }
    return out.length > 6 ? coinsFor(n) : out.sort((a, b) => b - a);
  }
  function qMoney(lo, hi) {
    const n = draw(`mn${lo}${hi}`, range(lo, hi));
    if (Math.random() < 0.5) {
      const coins = coinsFor(n);
      return ask({
        type: 'money', key: `mn:${coins.join('')}`, prompt: 'כמה כסף יש כאן?', speech: 'כמה כסף יש כאן?', strategy: 'על כל מטבע כתוב כמה הוא שווה.', hint: 'תתחיל מהמטבע הגדול.', answer: n, sayRight: `${n}!`, visual: { t: 'coins', coins }
      }, 0.5, { max: hi + 3, prefer: [coins.length, n - 1, n + 1] });
    }
    return Q({
      kind: 'build', type: 'pay', key: `py:${n}`, prompt: 'תשלם בדיוק כמו שכתוב', speech: 'תשלם בדיוק כמו שכתוב.', hint: 'תתחיל מהמטבע הגדול.', revealSpeech: '', answer: n, options: [],
      pay: { n, e: draw('shop', ['🧸', '⚽', '📖', '🚗', '🎁', '🍦', '🧩', '🪁']), coins: hi > 10 ? [10, 5, 2, 1] : [5, 2, 1] }
    });
  }

  /* ─── מאזניים ומכונה ─── */
  function qBalance(hi) {
    const n = draw('ba' + hi, range(4, hi)), a = ri(1, n - 1), b = n - a;
    return ask({
      type: 'balance', key: `ba:${n}:${a}`, prompt: 'מה חסר כדי שיהיה שווה?', speech: 'מה חסר, כדי שיהיה שווה?', strategy: `${a} ועוד כמה זה ${n}?`, hint: `ספור כמה חסר, עד ${n}.`,
      answer: b, sayRight: `${a} ועוד ${b} זה ${n}!`, visual: { t: 'balance', left: [n], right: [a, null] }
    }, 0.6, { max: hi, prefer: [n, b + 1, b - 1] });
  }
  function qMachine(hi) {
    const plus = Math.random() < 0.6, k = ri(1, Math.min(6, hi - 3)), x = plus ? ri(1, hi - k) : ri(k + 1, hi), y = plus ? x + k : x - k, back = Math.random() < 0.3;
    return ask({
      type: 'machine', key: `mc:${x}:${plus}:${k}:${back}`, prompt: back ? 'מה נכנס למכונה?' : 'מה יוצא מהמכונה?', speech: (plus ? `המכונה מוסיפה ${k}.` : `המכונה מורידה ${k}.`) + (back ? ' מה נכנס?' : ' מה יוצא?'),
      hint: `${back ? y : x} ${plus === back ? 'פחות' : 'ועוד'} ${k}. כמה זה?`, answer: back ? x : y, sayRight: plus ? `${x} ועוד ${k} זה ${y}!` : `${x} פחות ${k} זה ${y}!`,
      visual: { t: 'machine', op: (plus ? '+' : '−') + k, x: back ? null : x, y: back ? y : null }
    }, 0.6, { max: hi + 2, prefer: back ? [y, x + 1, x - 1] : [x, y + 1, y - 1] });
  }

  /* ─── עד 100 ─── */
  function qHundred() {
    const n = draw('hd', range(12, 89).filter(x => x % 10 > 1 && x % 10 < 10));
    return ask({
      type: 'hundred', key: `hd:${n}`, prompt: 'איזה מספר מתחבא?', speech: 'איזה מספר חסר?', hint: 'ימינה מוסיפים 1. למטה מוסיפים 10.', answer: n, sayRight: `${n}!`, visual: { t: 'hundred', n }
    }, 0.5, { max: 100, prefer: [n + 10, n - 10, n + 1, n - 1] });
  }
  function qTenMore() {
    const less = Math.random() < 0.45, a = draw('tm' + less, range(11, 89)), n = less ? a - 10 : a + 10;
    return ask({
      type: 'tenMore', key: `tm:${a}:${less}`, prompt: less ? 'עשר פחות' : 'עוד עשר', speech: less ? `${a} פחות 10. כמה זה?` : `${a} ועוד 10. כמה זה?`, tokens: [a, less ? '−' : '+', 10, '=', '?'],
      strategy: 'רק העשרות משתנות.', hint: 'הנה הציור. ספור עשרות, ואז אחדות.', hideVisual: true, aidAfter: 2, visual: { t: 'blocks', parts: [a] }, answer: n, sayRight: `${n}!`
    }, 0.6, { prefer: [less ? a - 1 : a + 1, a, n + 10, n - 10].filter(x => x >= 0) });
  }
  function qTens() {
    const plus = Math.random() < 0.65, a = 10 * ri(plus ? 1 : 3, plus ? 7 : 9), b = 10 * (plus ? ri(1, 9 - a / 10) : ri(1, a / 10 - 1)), n = plus ? a + b : a - b;
    return ask({
      type: 'tens', key: `ts:${a}:${plus}:${b}`, prompt: 'עשרות', speech: plus ? `${a} ועוד ${b}. כמה זה?` : `${a} פחות ${b}. כמה זה?`, tokens: [a, plus ? '+' : '−', b, '=', '?'],
      strategy: plus ? `${a / 10} ועוד ${b / 10} זה ${n / 10}. כמה עשרות?` : `${a / 10} פחות ${b / 10} זה ${n / 10}. כמה עשרות?`, hint: 'הנה הציור. ספור עשרות, ואז אחדות.', hideVisual: true, aidAfter: 2,
      visual: plus ? { t: 'blocks', parts: [a, b], op: '+' } : { t: 'blocks', parts: [a], minus: b }, answer: n, sayRight: `${n}!`
    }, 0.6, { prefer: [n + 10, n - 10, n / 10] });
  }
  const units = plus => () => {
    const t = 10 * ri(1, 8), x = plus ? ri(1, 7) : ri(3, 9), y = plus ? ri(1, 9 - x) : ri(1, x - 1);
    return plus ? qAdd(t + x, y, 0.6, { prefer: [t + x + y + 10, t + x + y - 1, t + x + y + 1] }) : qSub(t + x, y, 0.6, { prefer: [t + x - y - 10, t + x - y - 1, t + x - y + 1] });
  };
  const cross = () => { const t = 10 * ri(1, 7), x = ri(4, 9), y = ri(11 - x, 9); return qAdd2(t + x, y); };
  function qAdd2(a, b) {
    const x = 10 - a % 10;
    return Object.assign(qAdd(a, b, 0.6), { strategy: `${a} ועוד ${x} זה ${a + x}. ועוד ${b - x}. כמה זה?` });
  }
  const big = plus => () => {
    if (plus) { const a = ri(11, 58), b = 10 * ri(1, 3) + ri(1, Math.max(1, 9 - a % 10)); return a % 10 + b % 10 > 9 ? big(true)() : Object.assign(qAdd(a, b, 0.7), { strategy: `ספור עשרות, ואז אחדות. ${a - a % 10} ועוד ${b - b % 10} זה ${a - a % 10 + b - b % 10}.` }); }
    // האחדות של השני קטנות יותר: בלי פריטה, וגם העשרות לבד הן עוד לא התשובה
    const t = ri(3, 9), u = ri(1, 9), a = 10 * t + u, b = 10 * ri(1, t - 1) + ri(0, u - 1);
    return Object.assign(qSub(a, b, 0.7), { strategy: `ספור עשרות, ואז אחדות. ${a - a % 10} פחות ${b - b % 10} זה ${a - a % 10 - (b - b % 10)}.` });
  };

  /* ─── חצי, קבוצות שוות, משפחות, נכון או לא ─── */
  function qHalf() {
    if (Math.random() < 0.4) {
      const s = draw('hv', ['circ', 'sq', 'rect', 'heart']);
      return Q({
        type: 'halfShape', key: `hf:${s}`, optStyle: 'half', mix: true, prompt: 'איפה צבוע חצי?', speech: 'איפה צבוע חצי?', hint: 'חצי זה שני חלקים שווים.', revealSpeech: REVEAL,
        answer: `${s}:50`, options: shuffle([`${s}:50`, `${s}:25`, `${s}:75`]), visual: { t: 'ear' }
      });
    }
    const n = 2 * draw('hn', range(2, 10));
    return ask({
      type: 'half', key: `hn:${n}`, prompt: 'כמה מקבל כל ילד?', speech: 'מחלקים שווה בשווה. כמה מקבל כל ילד?', hint: 'אחת לכל ילד, עד שנגמר.', answer: n / 2, sayRight: `${n / 2} ועוד ${n / 2} זה ${n}!`,
      visual: { t: 'halve', n, e: draw('he', ['🍪', '🍓', '🍬', '⭐']) }
    }, 0.5, { max: 14, prefer: [n, n / 2 + 1, n / 2 - 1] });
  }
  /* מחלקים לשלושה או לארבעה ילדים */
  function qShare() {
    const kids = draw('shk', [3, 3, 4]), each = draw('she' + kids, range(2, kids === 3 ? 6 : 5)), n = kids * each;
    return ask({
      type: 'share', key: `shr:${kids}:${each}`, prompt: 'כמה מקבל כל ילד?', speech: 'מחלקים שווה בשווה. כמה מקבל כל ילד?', hint: 'אחת לכל ילד, עד שנגמר.', answer: each, sayRight: `${range(1, kids).map(() => each).join(' ועוד ')} זה ${n}!`,
      visual: { t: 'halve', kids, n, e: draw('he', ['🍪', '🍓', '🍬', '⭐']) }
    }, 0.5, { min: 1, max: 14, prefer: [kids, each + 1, each - 1] });
  }
  function qGroups() {
    const each = draw('ge', [2, 2, 3, 4, 5, 5, 10]), k = ri(2, each === 10 ? 5 : each > 3 ? 4 : 5), n = k * each;
    return ask({
      type: 'groups', key: `gr:${k}:${each}`, prompt: 'כמה יש ביחד?', speech: `בכל צלחת יש ${each}. כמה יש ביחד?`, strategy: `כל פעם מוסיפים ${each}.`, hint: 'ספור את כולם.', answer: n, sayRight: `${n}!`,
      tokens: k <= 4 ? range(1, k).reduce((a, i) => a.concat(i > 1 ? ['+', each] : [each]), []).concat('=', '?') : undefined, visual: { t: 'plates', k, each, e: draw('gp', ['🍓', '🍪', '🥚', '🍒', '🍅']) }
    }, 0.6, { max: 55, prefer: [n - each, n + each, k + each] });
  }
  function qFamily(hi) {
    const n = draw('fm' + hi, range(5, hi)), a = ri(1, n - 1), b = n - a, m = pick([0, 1, 2]);
    const T = [[n, '−', a, '=', '?', b], [n, '−', b, '=', '?', a], [b, '+', a, '=', '?', n]][m], answer = T[5];
    return ask({
      type: 'family', key: `fm:${a}:${b}:${m}`, prompt: 'אותם שלושה מספרים', speech: `${a} ועוד ${b} זה ${n}. אז כמה זה ${T[0]} ${T[1] === '+' ? 'ועוד' : 'פחות'} ${T[2]}?`, tokens: T.slice(0, 5), hint: `שלושה מספרים: ${a}, ${b}, ${n}.`,
      answer, sayRight: `${T[0]} ${T[1] === '+' ? 'ועוד' : 'פחות'} ${T[2]} זה ${answer}!`, visual: { t: 'fact', tokens: [a, '+', b, '=', n] }
    }, 0.4, { max: hi, prefer: [a, b, n].filter(x => x !== answer) });
  }
  function qTrueMath(hi) {
    const plus = Math.random() < 0.55, a = plus ? ri(1, hi - 2) : ri(4, hi), b = plus ? ri(1, hi - a) : ri(1, a - 1), n = plus ? a + b : a - b, ok = Math.random() < 0.5, shown = ok ? n : Math.max(0, n + pick([-2, -1, 1, 2]));
    const right = shown === n;
    return Q({
      type: 'trueMath', key: `tr:${a}:${plus}:${b}:${shown}`, optStyle: 'yesno', keepOrder: true, prompt: 'נכון או לא?', speech: `${a} ${plus ? 'ועוד' : 'פחות'} ${b} זה ${shown}. נכון?`, tokens: [a, plus ? '+' : '−', b, '=', shown], hint: 'תפתור לבד, ואז תבחר.',
      revealSpeech: REVEAL, sayRight: `${a} ${plus ? 'ועוד' : 'פחות'} ${b} זה ${n}!`, answer: right ? 'yes' : 'no', options: ['yes', 'no']
    });
  }

  /* ─── חידות ותרשים ─── */
  function qNumRiddle() {
    const m = draw('nr', ['between', 'plus', 'double', 'minus']);
    let n, text, how;
    if (m === 'between') { n = ri(3, 60); text = `אני אחרי ${n - 1}, ולפני ${n + 1}.`; how = 'ספור לאט מההתחלה.'; }
    if (m === 'plus') { const k = ri(2, 6); n = ri(2, 14); text = `אם תוסיף לי ${k}, תקבל ${n + k}.`; how = `${n + k} פחות ${k}. כמה זה?`; }
    if (m === 'minus') { const k = ri(2, 6); n = ri(k + 2, 18); text = `אם תוריד ממני ${k}, יישאר ${n - k}.`; how = `${n - k} ועוד ${k}. כמה זה?`; }
    if (m === 'double') { n = ri(2, 10); text = `אני ועוד אני זה ${2 * n}.`; how = 'מחלקים שווה בשווה.'; }
    return ask({
      type: 'numRiddle', key: `nr:${m}:${text}`, listen: true, prompt: 'איזה מספר אני?', speech: `${text} איזה מספר אני?`, hint: how, answer: n, sayRight: `${n}!`, visual: { t: 'riddle', text }
    }, 0.6, { max: 70, prefer: [n + 1, n - 1, n + 2] });
  }
  function qGraph() {
    const items = take(['🍎', '🍌', '🍓', '🍊', '🍇', '🍉'], 4), ns = take(range(1, 7), 4), m = draw('gq', ['how', 'most', 'least', 'sum']);
    const visual = { t: 'graph', bars: items.map((e, i) => ({ e, n: ns[i] })) };
    if (m === 'most' || m === 'least') {
      const x = m === 'most' ? Math.max(...ns) : Math.min(...ns), a = items[ns.indexOf(x)];
      return Q({ type: 'graph', mode: m, key: `gh:${m}:${ns.join('')}`, optStyle: 'emoji', mix: true, prompt: m === 'most' ? 'ממה יש הכי הרבה?' : 'ממה יש הכי מעט?', speech: m === 'most' ? 'ממה יש הכי הרבה?' : 'ממה יש הכי מעט?', hint: m === 'most' ? 'מי הכי גבוה?' : 'מי הכי נמוך?', revealSpeech: REVEAL, answer: a, options: shuffle(items), visual });
    }
    const i = ri(0, 3), j = (i + 1) % 4;
    return m === 'how'
      ? byPick({ type: 'graph', mode: m, key: `gh:${items[i]}:${ns.join('')}`, prompt: `כמה ${items[i]} יש?`, speech: 'כמה כאלה יש?', hint: 'ספור לאט, ותיגע בכל אחד.', answer: ns[i], sayRight: `${ns[i]}!`, visual }, { count: 4, min: 1, max: 9, prefer: ns.filter(x => x !== ns[i]) })
      : byPad({ type: 'graph', mode: m, key: `gs:${items[i]}${items[j]}:${ns.join('')}`, prompt: `כמה ${items[i]} ו-${items[j]} ביחד?`, speech: 'כמה יש ביחד?', hint: `${ns[i]} ועוד ${ns[j]}. כמה זה?`, answer: ns[i] + ns[j], sayRight: `${ns[i]} ועוד ${ns[j]} זה ${ns[i] + ns[j]}!`, visual });
  }

  /* ─── חיבור וחיסור עד 20 ─── */
  const bridge = () => { const a = ri(6, 9), b = ri(11 - a, 9); return Math.random() < 0.5 ? qAdd(a, b) : qAdd(b, a); };
  const add20 = () => mix([[2, bridge], [1, () => { const a = ri(11, 17); return qAdd(a, ri(1, 20 - a - 1)); }], [1, add10(6, 10)]]);
  const sub20 = () => { const a = ri(12, 19); return qSub(a, ri(1, a - 10)); };
  const subBridge = () => { const a = ri(11, 17); return qSub(a, ri(a - 9, 9)); };
  const M = rows => () => mix(rows);

  const LEVELS = levels([
    ['גָּדוֹל, קָטָן, שָׁוֶה', '🐊', talk, M([[3, () => qSign(10)], [1, () => qOrder(1, 10, 4)]])],
    ['מְסַדְּרִים מִסְפָּרִים', '🪜', talk, M([[3, () => qOrder(1, 10, ri(4, 5))], [2, () => qSign(10)]])],
    ['בֵּית הַמִּסְפָּרִים', '🏠', talk, M([[4, () => qHouse(4, 8)], [1, () => qOrder(1, 10, 5)]])],
    ['כַּמָּה מִתְחַבְּאִים?', '🎁', talk, M([[4, () => qHidden(5, 10)], [1, () => qHouse(5, 8)]])],
    ['מַשְׁלִימִים לְעֶשֶׂר', '🎳', talk, M([[4, () => qFill()], [1, () => qHouse(6, 9)]])],

    ['חִבּוּר עַד עֶשֶׂר', '🍎', talk, M([[4, add10(3, 9)], [1, () => qFill()]])],
    ['חִסּוּר עַד עֶשֶׂר', '🍂', talk, M([[4, sub10(9)], [1, add10(4, 10)]])],
    ['סִפּוּרֵי חִבּוּר', '🐦', talk, M([[3, () => qTale('add', 10)], [1, sub10(10)], [1, add10(5, 10)]])],
    ['סִפּוּרֵי חִסּוּר', '🍌', talk, M([[3, () => qTale('sub', 10)], [1, () => qTale('add', 10)], [1, sub10(10)]])],
    ['כְּפוּלִים', '🦋', q => 'כפולים! ' + talk(q), M([[4, () => qDouble(1, 5)], [1, add10(5, 10, 0.8)]])],

    ['זוּגִי וְאִי זוּגִי', '🧦', talk, M([[4, () => qEven(10)], [1, () => qDouble(2, 5)]])],
    ['זוּגוֹת שֶׁל עֶשֶׂר', '🤝', talk, M([[3, () => qPairs(10)], [1, () => qFill(0.6, true)], [1, () => qEven(10)]])],
    ['מִי שָׁוֶה?', '🎯', talk, M([[3, () => qSameAs(10)], [1, () => qPairs(pick([8, 9, 10]))], [1, sub10(10, 0.8)]])],
    ['עֶשֶׂר וְעוֹד', '🧱', talk, M([[4, qTeen], [1, () => qBlocks(11, 19)]])],
    ['שׁוֹמְעִים מִסְפָּר', '🎧', talk, M([[3, () => qHear(9, 20)], [2, qTeen]])],

    ['קַו הַמִּסְפָּרִים', '🐇', talk, M([[4, () => qRuler(20, Math.random() < 0.4)], [1, () => qHear(11, 20)]])],
    ['שְׁכֵנִים עַד עֶשְׂרִים', '🚂', talk, M([[3, () => qNext(9, 20)], [1, () => qOrder(8, 20, 5)], [1, () => qRuler(20)]])],
    ['סִימָנִים עַד עֶשְׂרִים', '🐍', talk, M([[3, () => qSign(20, true)], [1, () => qOrder(8, 20, 5)], [1, () => qBlocks(11, 20)]])],
    ['מָה חָסֵר בַּחִבּוּר?', '🕵️', talk, M([[4, () => qMissAdd(10)], [1, () => qHouse(7, 10)]])],
    ['מָה חָסֵר בַּחִסּוּר?', '🔍', talk, M([[3, () => qMissSub(10)], [1, () => qMissAdd(10)], [1, sub10(10, 0.8)]])],

    ['שְׁלוֹשָׁה מִסְפָּרִים', '🚦', talk, M([[4, () => qThree(12)], [1, () => qPairs(10)]])],
    ['צוּרוֹת', '🔺', talk, M([[4, qShape], [1, () => qThree(12)]])],
    ['קְפִיצוֹת שֶׁל שְׁתַּיִם', '🐰', talk, M([[4, () => qSkip(2, 20)], [1, () => qEven(20)]])],
    ['עוֹבְרִים אֶת הָעֶשֶׂר', '🌉', q => 'קודם משלימים לעשר. ' + talk(q), M([[4, bridge], [1, () => qFill(0.8, true)]])],
    ['חִבּוּר עַד עֶשְׂרִים', '🎢', talk, M([[4, add20], [1, () => qThree(18)]])],

    ['חִסּוּר עַד עֶשְׂרִים', '🪁', talk, M([[4, sub20], [1, bridge]])],
    ['חִסּוּר דֶּרֶךְ הָעֶשֶׂר', '⛷️', q => 'קודם יורדים לעשר. ' + talk(q), M([[3, subBridge], [1, sub20], [1, bridge]])],
    ['סִפּוּרִים עַד עֶשְׂרִים', '🎪', talk, M([[2, () => qTale('add', 18, 9)], [2, () => qTale('sub', 18, 9)], [1, subBridge]])],
    ['מָה הַשָּׁעָה?', '🕒', talk, M([[4, () => qClock(false)], [1, add20]])],
    ['בַּחֲנוּת', '🛒', talk, M([[4, () => qMoney(3, 10)], [1, () => qClock(false)]])],

    ['מֹאזְנַיִם', '⚖️', talk, M([[4, () => qBalance(12)], [1, () => qMoney(4, 10)]])],
    ['מְכוֹנַת הַמִּסְפָּרִים', '🤖', talk, M([[4, () => qMachine(12)], [1, () => qBalance(12)]])],
    ['כְּפוּלִים גְּדוֹלִים', '👯', q => 'כפולים! ' + talk(q), M([[3, () => qDouble(5, 10)], [1, () => qMachine(20)], [1, () => qMissAdd(20)]])],
    ['עֲשָׂרוֹת', '📦', talk, M([[3, () => qSkip(10, 100)], [2, () => qBlocks(20, 60)]])],
    ['עֲשָׂרוֹת וַאֲחָדוֹת', '🏗️', talk, M([[3, () => qMakeNum(12, 59)], [2, () => qBlocks(21, 69)], [1, () => qHear(21, 69)]])],

    ['לוּחַ הַמֵּאָה', '🗺️', talk, M([[4, qHundred], [1, () => qHear(21, 99)]])],
    ['שְׁכֵנִים עַד מֵאָה', '🚃', talk, M([[4, () => qNext(20, 100)], [1, qHundred]])],
    ['קְפִיצוֹת שֶׁל חָמֵשׁ', '🦘', talk, M([[3, () => qSkip(5, 60)], [1, () => qSkip(10, 100, true)], [1, qHundred]])],
    ['מַשְׁוִים עַד מֵאָה', '🏔️', talk, M([[3, () => qSign(99, true)], [1, () => qOrder(11, 99, 5)], [1, () => qMakeNum(21, 99)]])],
    ['חֲצִי', '🍕', talk, M([[4, qHalf], [1, () => qSign(99, true)]])],

    ['חֲלֻקָּה שָׁוָה', '🍬', talk, M([[4, qShare], [1, qHalf]])],
    ['וָחֵצִי', '⏰', talk, M([[4, () => qClock(true)], [1, qHalf]])],
    ['קוֹנִים עוֹד', '💰', talk, M([[4, () => qMoney(9, 20)], [1, () => qClock(true)]])],
    ['עֶשֶׂר יוֹתֵר, עֶשֶׂר פָּחוֹת', '🛗', talk, M([[4, qTenMore], [1, qHundred]])],
    ['מְחַבְּרִים עֲשָׂרוֹת', '🚚', talk, M([[4, qTens], [1, qTenMore]])],

    ['מוֹסִיפִים אֲחָדוֹת', '🐝', talk, M([[4, units(true)], [1, qTens]])],
    ['מוֹרִידִים אֲחָדוֹת', '🐢', talk, M([[4, units(false)], [1, units(true)]])],
    ['מִשְׁפַּחַת תַּרְגִּילִים', '🏡', talk, M([[4, () => qFamily(18)], [1, () => qMissSub(18)]])],
    ['נָכוֹן אוֹ לֹא?', '🧐', talk, M([[4, () => qTrueMath(20)], [1, () => qFamily(18)]])],
    ['סִפּוּר בִּשְׁנֵי צְעָדִים', '👣', talk, M([[4, qTwoStep], [1, () => qTrueMath(20)]])],

    ['סְדָרוֹת', '🎼', talk, M([[2, () => qSkip(2, 40, true)], [1, () => qSkip(3, 30, true)], [1, () => qSkip(5, 80, true)], [1, () => qSkip(10, 100, true)]])],
    ['מַשְׁלִימִים לַעֲשֶׂרֶת', '🧩', talk, M([[4, () => qMissAdd(100, true)], [1, () => qPairs(10)]])],
    ['קְבוּצוֹת שָׁווֹת', '🍓', talk, M([[4, qGroups], [1, () => qSkip(3, 30)]])],
    ['קוֹפְצִים מֵעַל הָעֲשֶׂרֶת', '🚀', q => 'קודם משלימים לעשר. ' + talk(q), M([[4, cross], [1, () => qMissAdd(100, true)]])],
    ['חִידוֹת מִסְפָּרִים', '🤔', talk, M([[4, qNumRiddle], [1, qGroups]])],

    ['חִבּוּר גָּדוֹל', '🐘', talk, M([[4, big(true)], [1, cross]])],
    ['חִסּוּר גָּדוֹל', '🐳', talk, M([[4, big(false)], [1, big(true)]])],
    ['קוֹרְאִים תַּרְשִׁים', '📊', talk, M([[4, qGraph], [1, qNumRiddle]])],
    ['הַכֹּל בְּעִרְבּוּב', '🎲', 'הכול בערבוב! בוא נראה מה אתה יודע.', M([[1, qTwoStep], [1, () => qClock(true)], [1, () => qMoney(9, 20)], [1, qGroups], [1, () => qMachine(20)], [1, () => qBalance(20)], [1, big(true)], [1, () => qMissSub(18)], [1, qHalf]])],
    ['אַלּוּף הַחֶשְׁבּוֹן', '👑', 'הכול בערבוב! בוא נראה מה אתה יודע.', M([
      [1, qTwoStep], [1, qNumRiddle], [1, big(true)], [1, big(false)], [1, cross], [1, qGraph], [1, () => qMoney(12, 20)], [1, () => qSkip(3, 40, true)], [1, () => qTrueMath(20)], [1, () => qFamily(20)], [1, () => qClock(true)], [1, () => qPairs(10)]
    ])]
  ]);

  return { LEVELS, ADD_TALES, SUB_TALES, TWO, SHAPES };
})();

if (typeof module !== 'undefined') module.exports = Grade1Levels;
