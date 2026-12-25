/* ═══════════════ משחק הניקוד - 50 רמות לכיתה א' ═══════════════
 * לילד שכבר מכיר קמץ, פתח, חיריק, חולם ושווא. הסדר:
 *   1-5    חזרה קצרה על מה שהוא יודע
 *   6-15   דגש, לאט ועם הרבה תרגול: בּ/ב, כּ/כ, פּ/פ, בהברות ואז במילים
 *   16-20  סגול וצירי              21-25  שורוק וקובוץ
 *   26-30  שׁ/שׂ והברות סגורות       31-35  חטף ומילים ארוכות
 *   36-40  לדייק: רק הניקוד שונה    41-45  צירופים ומשפטים
 *   46-50  חידות, סיפורים קצרים, ואלוף הניקוד
 * אחרי כל 5 רמות יש מבחן קטן ומדליה.
 *
 * עקרונות:
 * - בתרגילי קריאה לא אומרים את המילה. רק אחרי תשובה נכונה שומעים אותה (sayRight).
 * - בכל רמה מופיעות רק מילים שכל הסימנים שלהן כבר נלמדו (ראה signsOf ו-wordsFor).
 * - שתי תשובות שנשמעות אותו דבר (קמץ/פתח, כ/ח, ט/ת...) לא מופיעות יחד.
 * - הכתיב הוא הכתיב המנוקד (דֹּב, צִפּוֹר), ולכן לפעמים בלי האות שיש בכתיב מלא. */

const NikudLevels = (() => {
  const { ri, pick, range, shuffle, scramble, take, decks, mix, inDemo, levels, talk } =
    typeof Kit !== 'undefined' ? Kit : require('./kit.js');
  const draw = decks();
  const Q = q => Object.assign({ w: 1, kind: 'pick', replayRate: 0.85 }, q);
  const REVEAL = 'הנה התשובה! תלחץ עליה.';

  /* ─── הסימנים ─── */
  const M = {
    kamatz: '\u05B8', patah: '\u05B7', hiriq: '\u05B4', holam: '\u05B9', shva: '\u05B0', segol: '\u05B6', tsere: '\u05B5',
    kubutz: '\u05BB', dagesh: '\u05BC', shin: '\u05C1', sin: '\u05C2', hpatah: '\u05B2', hsegol: '\u05B1', hkamatz: '\u05B3'
  };
  /* n - השם, s - הצליל, desc - איך הוא נראה (משפט מוקלט) */
  const SIGNS = {
    kamatz: { n: 'קמץ', s: 'a', desc: 'קמץ הוא קו עם רגל קטנה.' },
    patah: { n: 'פתח', s: 'a', desc: 'פתח הוא קו ישר.' },
    hiriq: { n: 'חיריק', s: 'i', desc: 'חיריק הוא נקודה אחת למטה.' },
    holam: { n: 'חולם', s: 'o', desc: 'חולם הוא נקודה למעלה.' },
    shva: { n: 'שווא', s: '', desc: 'שווא הוא שתי נקודות, זו מעל זו.' },
    segol: { n: 'סגול', s: 'e', desc: 'סגול הוא משולש של נקודות.' },
    tsere: { n: 'צירי', s: 'e', desc: 'צירי הוא שתי נקודות, זו ליד זו.' },
    shuruk: { n: 'שורוק', s: 'u', desc: 'שורוק הוא וָאו עם נקודה באמצע.' },
    kubutz: { n: 'קובוץ', s: 'u', desc: 'קובוץ הוא שלוש נקודות באלכסון.' }
  };

  /* ─── הברות ─── */
  /* d - איך האות נראית, s - הצליל שלה, fam - אותיות שנשמעות או נראות כמוה */
  const C = (d, s) => ({ d, s });
  const PLAIN = [
    C('מ', 'm'), C('ל', 'l'), C('נ', 'n'), C('ר', 'r'), C('ס', 's'), C('ד', 'd'), C('ג', 'g'), C('ט', 't'), C('ק', 'k'),
    C('ח', 'x'), C('ז', 'z'), C('י', 'y'), C('צ', 'c'), C('א', 'q')
  ];
  const SOFT = { b: C('ב', 'v'), k: C('כ', 'x'), p: C('פ', 'f') };
  const HARD = { b: C('ב' + M.dagesh, 'b'), k: C('כ' + M.dagesh, 'k'), p: C('פ' + M.dagesh, 'p') };
  const SH = C('ש' + M.shin, 'j'), SS = C('ש' + M.sin, 's');
  const TWINS = [HARD.b, SOFT.b, HARD.k, SOFT.k, HARD.p, SOFT.p];

  /* הברה: טקסט מנוקד + הצליל שלה. חולם לפעמים עם ואו ולפעמים בלי */
  function syl(c, sign, forceVav) {
    let t;
    if (sign === 'shuruk') t = c.d + 'ו' + M.dagesh;
    else if (sign === 'holam') t = (forceVav === undefined ? Math.random() < 0.6 : forceVav) ? c.d + 'ו' + M.holam : c.d + M.holam;
    else t = c.d + M[sign];
    return { t, s: c.s + SIGNS[sign].s, sign };
  }

  /* ─── מאגר המילים ─── */
  /* W(מנוקד עם | בין הברות, השם שמוקלט, תמונה) */
  const W = (nik, n, e) => ({ nik, n, e });
  const WORDS = [
    // בלי דגש
    W('יָד', 'יד', '✋'), W('הַר', 'הר', '⛰️'), W('צָב', 'צב', '🐢'), W('אַף', 'אף', '👃'), W('סַל', 'סל', '🧺'), W('קוֹף', 'קוף', '🐵'),
    W('לִי|מוֹן', 'לימון', '🍋'), W('מָ|טוֹס', 'מטוס', '✈️'), W('עָ|נָן', 'ענן', '☁️'), W('חָ|לָב', 'חלב', '🥛'), W('נְ|מָ|לָה', 'נמלה', '🐜'),
    W('סִי|רָה', 'סירה', '⛵'), W('רַמְ|זוֹר', 'רמזור', '🚦'), W('אַרְ|נָב', 'ארנב', '🐰'), W('זָ|קָן', 'זקן', '🧔'), W('חָ|צִיל', 'חציל', '🍆'),
    W('יוֹ|נָה', 'יונה', '🕊️'),
    // עם דגש, וסימנים שהוא מכיר
    W('דָּג', 'דג', '🐟'), W('פִּיל', 'פיל', '🐘'), W('תִּיק', 'תיק', '🎒'), W('כּוֹס', 'כוס', '🥤'), W('דֹּב', 'דוב', '🐻'), W('כַּף', 'כף', '🥄'),
    W('תֹּף', 'תוף', '🥁'), W('גַּל', 'גל', '🌊'), W('דְּלִי', 'דלי', '🪣'), W('פָּ|רָה', 'פרה', '🐮'), W('בָּ|נָ|נָה', 'בננה', '🍌'), W('בַּ|לּוֹן', 'בלון', '🎈'),
    W('גָּ|מָל', 'גמל', '🐫'), W('פַּרְ|פַּר', 'פרפר', '🦋'), W('כּוֹ|כָב', 'כוכב', '⭐'), W('כּוֹ|בַע', 'כובע', '🧢'), W('צִ|פּוֹר', 'ציפור', '🐦'),
    W('גְּ|לִי|דָה', 'גלידה', '🍦'), W('גְּ|בִי|נָה', 'גבינה', '🧀'), W('פִּי|צָה', 'פיצה', '🍕'), W('מִ|טָּה', 'מיטה', '🛏️'), W('מַ|תָּ|נָה', 'מתנה', '🎁'),
    W('תַּ|נִּין', 'תנין', '🐊'), W('קִ|פּוֹד', 'קיפוד', '🦔'), W('עַכְ|בָּר', 'עכבר', '🐭'), W('מַלְ|כָּה', 'מלכה', '👸'), W('מִגְ|דָּל', 'מגדל', '🗼'),
    W('גִּי|טָ|רָה', 'גיטרה', '🎸'), W('תִּי|נוֹק', 'תינוק', '👶'), W('תִּי|רָס', 'תירס', '🌽'), W('רוֹ|בּוֹט', 'רובוט', '🤖'), W('בַּרְ|וָז', 'ברווז', '🦆'),
    W('דְּ|בוֹ|רָה', 'דבורה', '🐝'), W('אַ|גָּס', 'אגס', '🍐'), W('כָּ|רִית', 'כרית', '🛌'), W('קַ|פִּית', 'כפית', '🥄'), W('זָ|נָב', 'זנב', '🦊'),
    // סגול וצירי
    W('לֵב', 'לב', '❤️'), W('עֵץ', 'עץ', '🌳'), W('נֵר', 'נר', '🕯️'), W('פֶּה', 'פה', '👄'), W('תֵּה', 'תה', '🍵'), W('זֵר', 'זר', '💐'), W('עֵט', 'עט', '🖊️'),
    W('כֶּ|לֶב', 'כלב', '🐶'), W('יֶ|לֶד', 'ילד', '👦'), W('יַלְ|דָּה', 'ילדה', '👧'), W('גֶּ|זֶר', 'גזר', '🥕'), W('לֶ|חֶם', 'לחם', '🍞'), W('סֵ|פֶר', 'ספר', '📖'),
    W('רֶ|גֶל', 'רגל', '🦵'), W('כֶּ|תֶר', 'כתר', '👑'), W('דֶּ|לֶת', 'דלת', '🚪'), W('דֶּ|גֶל', 'דגל', '🚩'), W('פֶּ|רַח', 'פרח', '🌸'), W('קֶ|רַח', 'קרח', '🧊'),
    W('נַ|עַל', 'נעל', '👟'), W('גֶּ|רֶב', 'גרב', '🧦'), W('זְ|אֵב', 'זאב', '🐺'), W('נָ|מֵר', 'נמר', '🐯'), W('בֵּי|צָה', 'ביצה', '🥚'), W('כִּ|סֵּא', 'כיסא', '🪑'),
    W('רַ|כֶּ|בֶת', 'רכבת', '🚂'), W('מַזְ|לֵג', 'מזלג', '🍴'), W('עָ|לֶה', 'עלה', '🍃'), W('אַרְ|יֵה', 'אריה', '🦁'), W('מַצְ|לֵ|מָה', 'מצלמה', '📷'), W('בַּ|יִת', 'בית', '🏠'),
    W('עַ|יִן', 'עין', '👁️'), W('מַ|יִם', 'מים', '💧'),
    // שורוק וקובוץ
    W('סוּס', 'סוס', '🐴'), W('תּוּת', 'תות', '🍓'), W('חָ|תוּל', 'חתול', '🐱'), W('כַּ|דּוּר', 'כדור', '⚽'), W('תַּ|פּוּז', 'תפוז', '🍊'), W('עוּ|גָה', 'עוגה', '🎂'),
    W('תֻּ|כִּי', 'תוכי', '🦜'), W('דֻּ|בִּי', 'דובי', '🧸'), W('חֻלְ|צָה', 'חולצה', '👕'), W('סֻ|כָּ|רִ|יָּה', 'סוכרייה', '🍬'), W('בֻּ|בָּה', 'בובה', '🪆'), W('יַלְ|קוּט', 'ילקוט', '🎒'),
    // שׁ ושׂ
    W('אֵשׁ', 'אש', '🔥'), W('שֵׁן', 'שן', '🦷'), W('שֶׁ|מֶשׁ', 'שמש', '☀️'), W('שָׁ|עוֹן', 'שעון', '⏰'), W('גֶּ|שֶׁם', 'גשם', '🌧️'), W('שֶׁ|לֶג', 'שלג', '❄️'), W('קֶ|שֶׁת', 'קשת', '🌈'),
    W('נָ|חָשׁ', 'נחש', '🐍'), W('שׁוֹ|קוֹ|לָד', 'שוקולד', '🍫'), W('עַ|כָּ|בִישׁ', 'עכביש', '🕷️'), W('יַנְ|שׁוּף', 'ינשוף', '🦉'), W('שִׂמְ|לָה', 'שמלה', '👗'), W('כִּבְ|שָׂה', 'כבשה', '🐑'),
    W('כָּ|רִישׁ', 'כריש', '🦈'), W('שׁוּ|עָל', 'שועל', '🦊'), W('שַׂ|קִּית', 'שקית', '🛍️'),
    // חטף ומילים ארוכות
    W('חֲ|זִיר', 'חזיר', '🐷'), W('עֲ|נָ|בִים', 'ענבים', '🍇'), W('אֲ|נָ|נָס', 'אננס', '🍍'), W('אֲ|פַרְ|סֵק', 'אפרסק', '🍑'), W('פַּ|עֲ|מוֹן', 'פעמון', '🔔'), W('חֲ|לָ|לִית', 'חללית', '🛸'),
    W('מִטְ|רִ|יָּה', 'מטרייה', '☂️'), W('פִּטְ|רִ|יָּה', 'פטרייה', '🍄'), W('עַגְ|בָ|נִ|יָּה', 'עגבנייה', '🍅'), W('מְ|כוֹ|נִית', 'מכונית', '🚗'), W('אוֹ|טוֹ|בּוּס', 'אוטובוס', '🚌'),
    W('תַּרְ|נְ|גוֹל', 'תרנגול', '🐓'), W('חִ|לָּ|זוֹן', 'חילזון', '🐌'), W('מִסְ|פָּ|רַ|יִם', 'מספריים', '✂️'), W('עִ|פָּ|רוֹן', 'עיפרון', '✏️'), W('מִשְׁ|קָ|פַ|יִם', 'משקפיים', '👓'),
    W('טֶ|לֶ|פוֹן', 'טלפון', '📱'), W('מְ|לָ|פְ|פוֹן', 'מלפפון', '🥒'), W('אוֹ|פַ|נַּ|יִם', 'אופניים', '🚲'), W('מַ|סּוֹק', 'מסוק', '🚁'), W('טְ|רַקְ|טוֹר', 'טרקטור', '🚜')
  ].filter(w => w.n !== 'כרית' && w.n !== 'כפית' && w.n !== 'זנב' && w.n !== 'ילקוט');

  /* אילו סימנים יש במילה */
  function signsOf(nik) {
    const out = {};
    const s = nik.replace(/\|/g, '');
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === M.dagesh) {
        // נקודה בתוך ו' בלי תנועה משלה = שורוק, אחרת דגש
        if (s[i - 1] === 'ו' && !/[\u05B0-\u05BB]/.test(s[i + 1] || '')) out.shuruk = 1;
        else out.dagesh = 1;
      } else Object.keys(M).forEach(k => { if (M[k] === c) out[k] = 1; });
    }
    if (/י[\u05B8\u05B7]?\u05BC/.test(s)) out.yod = 1;
    return Object.keys(out);
  }
  WORDS.forEach(w => {
    w.syl = w.nik.split('|');
    w.t = w.syl.join('');
    w.signs = signsOf(w.nik);
    w.first = w.syl[0];
  });

  const KNOWN = ['kamatz', 'patah', 'hiriq', 'holam', 'shva'];
  const ALLOW = {
    base: KNOWN,
    dagesh: KNOWN.concat('dagesh'),
    e: KNOWN.concat('dagesh', 'segol', 'tsere'),
    u: KNOWN.concat('dagesh', 'segol', 'tsere', 'shuruk', 'kubutz', 'yod'),
    all: KNOWN.concat('dagesh', 'segol', 'tsere', 'shuruk', 'kubutz', 'shin', 'sin', 'hpatah', 'hsegol', 'hkamatz', 'yod')
  };
  const wordsFor = allow => WORDS.filter(w => w.signs.every(s => ALLOW[allow].includes(s)));
  const withSign = (allow, ...signs) => wordsFor(allow).filter(w => signs.some(s => w.signs.includes(s)));
  const SETS = {
    base: wordsFor('base'), dagesh: withSign('dagesh', 'dagesh'), e: withSign('e', 'segol', 'tsere'), u: withSign('u', 'shuruk', 'kubutz'),
    shin: withSign('all', 'shin', 'sin'), hataf: withSign('all', 'hpatah', 'hsegol', 'hkamatz'), all: wordsFor('all')
  };
  SETS.known = SETS.all.filter(w => SETS.hataf.indexOf(w) < 0); // הכול, לפני שלומדים חטף
  SETS.one = SETS.all.filter(w => w.syl.length === 1);
  SETS.two = SETS.all.filter(w => w.syl.length === 2);
  SETS.long = SETS.all.filter(w => w.syl.length >= 3);
  SETS.shva = SETS.all.filter(w => w.signs.includes('shva') && !w.signs.includes('hpatah'));

  const namesOf = arr => arr.map(x => x.n).join(', ');
  const uniq = (pool, n, not) => {
    const out = [];
    shuffle(pool).forEach(x => {
      if (out.length < n && !not.concat(out).some(y => y.e === x.e || y.n === x.n || y.t === x.t)) out.push(x);
    });
    return out;
  };

  /* הסימן שנלמד ברמה כתוב ראשון ברשימה: בחלון ההסבר רואים אותו, ובתרגול הוא מופיע
     יותר מהאחרים (הוא כתוב ברשימה פעמיים) */
  const newest = (name, signs) => (inDemo() ? signs[0] : draw(name + signs.join(''), signs));

  /* ─── תרגילי הברות ─── */
  /* שומעים הברה ומוצאים אותה. vary: 'vowel' - אותה אות, ניקוד אחר; 'letter' - אותו ניקוד, אות אחרת */
  function qHear(cons, signs, { vary, count = 3 } = {}) {
    const how = vary || pick(['vowel', 'vowel', 'letter']);
    const c = draw('hc' + cons.map(x => x.d).join(''), cons), sign = newest('hs', signs);
    const a = syl(c, sign);
    const opts = [a];
    const add = x => { if (opts.length < count && !opts.some(y => y.s === x.s)) opts.push(x); };
    if (how === 'vowel') shuffle(signs).forEach(s => add(syl(c, s)));
    shuffle(cons).forEach(x => add(syl(x, how === 'letter' ? sign : pick(signs))));
    return Q({
      type: 'hear', key: `hear:${a.t}`, listen: true, optStyle: 'text', mix: true, prompt: 'איפה כתוב מה ששמעת?', speech: `איפה כתוב {${a.s}}?`,
      hint: SIGNS[sign].desc, revealSpeech: `{${a.s}}! ${REVEAL}`, sayRight: `{${a.s}}!`,
      answer: a.t, options: shuffle(opts).map(x => x.t), visual: { t: 'ear' }, sounds: opts.map(x => x.s)
    });
  }

  /* בּ או ב: אותה אות ואותו ניקוד, רק הדגש שונה */
  function qTwins(keys, signs) {
    const k = draw('tw' + keys.join(''), keys), sign = draw('ts' + signs.join(''), signs);
    const hard = Math.random() < 0.5;
    const vav = Math.random() < 0.6;
    const opts = [syl(HARD[k], sign, vav), syl(SOFT[k], sign, vav)];
    const other = pick(keys.length > 1 ? keys.filter(x => x !== k) : ['b', 'k', 'p'].filter(x => x !== k));
    if (keys.length > 1) opts.push(syl(Math.random() < 0.5 ? HARD[other] : SOFT[other], sign, vav));
    const a = opts[hard ? 0 : 1];
    return Q({
      type: 'twins', key: `tw:${a.t}`, listen: true, optStyle: 'text', mix: true, prompt: 'עם דגש או בלי?', speech: `איפה כתוב {${a.s}}?`,
      hint: `עם דגש אומרים {${HARD[k].s}a}. בלי דגש אומרים {${SOFT[k].s}a}.`, revealSpeech: `{${a.s}}! ${REVEAL}`, sayRight: `{${a.s}}!`,
      answer: a.t, options: shuffle(opts).map(x => x.t), visual: { t: 'ear' }, sounds: opts.map(x => x.s)
    });
  }

  /* איפה יש קמץ? */
  function qSign(target, others, count = 4) {
    const sign = newest('sg', target);
    const list = [sign, ...take(others.filter(s => s !== sign), count - 1)];
    const cs = take(PLAIN, list.length);
    const opts = list.map((s, i) => syl(cs[i], s, s === 'holam' ? Math.random() < 0.5 : undefined).t);
    return Q({
      type: 'sign', key: `sign:${sign}:${cs[0].d}`, optStyle: 'text', mix: true, prompt: `איפה יש ${SIGNS[sign].n}?`, speech: `איפה יש ${SIGNS[sign].n}?`,
      hint: SIGNS[sign].desc, revealSpeech: SIGNS[sign].desc, answer: opts[0], options: shuffle(opts), visual: { t: 'ear' }, sign
    });
  }

  /* איפה יש דגש? */
  function qDagesh(count = 4) {
    const pool = ['ב', 'כ', 'פ', 'ג', 'ד', 'ת', 'ל', 'מ'];
    const ls = take(pool, count), v = pick(['kamatz', 'patah', 'hiriq']);
    const opts = ls.map((c, i) => c + (i === 0 ? M.dagesh : '') + M[v]);
    return Q({
      type: 'dagesh', key: `dg:${opts[0]}`, optStyle: 'text', mix: true, prompt: 'איפה יש דגש?', speech: 'איפה יש דגש?',
      hint: 'דגש הוא נקודה בתוך האות.', revealSpeech: 'דגש הוא נקודה בתוך האות.', answer: opts[0], options: shuffle(opts), visual: { t: 'ear' }
    });
  }

  /* מיון לשני סלים: עם דגש / בלי דגש, או לפי הצליל */
  function qSortDagesh() {
    const hard = take(['b', 'k', 'p', 'b', 'k', 'p'], 3).map((k, i) => syl(HARD[k], ['kamatz', 'hiriq', 'holam'][i], true).t);
    const soft = take(['b', 'k', 'p'], 3).map((k, i) => syl(SOFT[k], ['patah', 'hiriq', 'holam'][i], true).t);
    const items = shuffle([...hard.map(t => ({ v: t, s: 'text', bin: 0 })), ...soft.map(t => ({ v: t, s: 'text', bin: 1 }))]);
    return Q({
      kind: 'build', type: 'sort', key: `sortd:${hard.join('')}`, prompt: 'עם דגש או בלי דגש?', speech: 'מי עם דגש, ומי בלי דגש?',
      hint: 'דגש הוא נקודה בתוך האות.', revealSpeech: '', answer: '', options: [],
      sort: { bins: [{ label: 'עם דגש', v: '\u25CF', s: 'text' }, { label: 'בלי דגש', v: '\u25CB', s: 'text' }], items }
    });
  }

  /* שני סימנים, אותו צליל: קמץ-פתח, סגול-צירי, שורוק-קובוץ, שתי הצורות של חולם */
  const SAME = { a: ['kamatz', 'patah'], e: ['segol', 'tsere'], u: ['shuruk', 'kubutz'] };
  function qSame(vowels, signs) {
    const v = draw('same' + vowels.join(''), vowels), [s1, s2] = shuffle(SAME[v]);
    const c = draw('samec', PLAIN);
    const others = take(signs.filter(s => SIGNS[s].s !== v && s !== 'shva'), 2);
    const opts = [syl(c, s2), ...others.map(s => syl(c, s))];
    return Q({
      type: 'same', key: `same:${c.d}:${s1}`, optStyle: 'text', mix: true, prompt: 'מה נשמע אותו דבר?', speech: 'מה נשמע אותו דבר?',
      hint: `${SIGNS[s1].n} ו${SIGNS[s2].n} אומרים אותו דבר.`.replace(' ו', ', '), revealSpeech: `{${opts[0].s}}! ${REVEAL}`, sayRight: `{${opts[0].s}}!`,
      answer: opts[0].t, options: shuffle(opts).map(x => x.t), visual: { t: 'text', text: syl(c, s1).t }, sounds: opts.map(x => x.s)
    });
  }

  /* שומעים שלוש הברות ולוחצים לפי הסדר */
  function qDictate(cons, signs, n = 3) {
    const seen = [];
    const items = [];
    for (let guard = 0; items.length < n + 1 && guard < 200; guard++) {
      const x = syl(pick(cons), pick(signs));
      if (!seen.includes(x.s)) { seen.push(x.s); items.push(x); }
    }
    const seq = items.slice(0, n);
    return Q({
      kind: 'build', type: 'recall', key: `dict:${seq.map(x => x.s).join('')}`, listen: true, prompt: 'לפי הסדר ששמעת',
      speech: `לחץ לפי הסדר: ${seq.map(x => `{${x.s}}`).join(', ')}.`, hint: 'לחץ על האוזן, ותקשיב שוב.', revealSpeech: '',
      answer: seq.map(x => x.t).join(), options: [], order: { style: 'text', seq: seq.map(x => x.t), tiles: shuffle(items).map(x => x.t), says: seq.map(x => `{${x.s}}`) }, visual: { t: 'ear' }
    });
  }

  /* ─── תרגילי מילים ─── */
  /* קוראים מילה ומוצאים את הציור. את המילה שומעים רק אחרי התשובה */
  function qRead(set, { count = 3, split = false } = {}) {
    const pool = SETS[set], w = draw('read' + set, pool);
    // מסיח אחד לפחות שמתחיל באותה אות, כדי שלא יספיק לקרוא רק את ההתחלה
    const near = uniq(SETS.all.filter(x => x.t[0] === w.t[0]), 1, [w]);
    const opts = shuffle([w, ...near, ...uniq(pool.length > 6 ? pool : SETS.all, count - 1 - near.length, [w, ...near])]);
    return Q({
      type: 'read', key: `read:${w.t}`, optStyle: 'emoji', mix: true, prompt: 'תקרא את המילה, ותמצא את הציור', speech: 'תקרא את המילה, ותמצא את הציור.',
      hint: 'תקרא לאט, הברה אחרי הברה.', aidAfter: 1, aid: { t: 'word', syl: w.syl, split: true }, revealSpeech: `${w.n}!`, sayRight: `${w.n}!`,
      answer: w.e, options: opts.map(x => x.e), visual: { t: 'word', syl: w.syl, split }, word: w.t, wsigns: w.signs
    });
  }

  /* רואים ציור ומוצאים את המילה הכתובה */
  function qWrite(set, count = 3) {
    const pool = SETS[set], w = draw('write' + set, pool);
    const near = uniq(pool.filter(x => x.t[0] === w.t[0] || x.syl.length === w.syl.length), count - 1, [w]);
    const opts = shuffle([w, ...near, ...uniq(pool, count - 1 - near.length, [w, ...near])]);
    return Q({
      type: 'write', key: `write:${w.t}`, optStyle: 'word', mix: true, prompt: 'איפה המילה הזאת כתובה?', speech: `איפה כתוב ${w.n}?`,
      hint: 'תקרא לאט, הברה אחרי הברה.', revealSpeech: REVEAL, sayRight: `${w.n}!`,
      answer: w.t, options: opts.map(x => x.t), visual: { t: 'emoji', e: w.e }, word: w.t
    });
  }

  /* אותה מילה, אבל רק ניקוד אחד נכון */
  const VOWEL_RE = /[\u05B4-\u05BB]/;
  const SOUND_OF = { '\u05B8': 'a', '\u05B7': 'a', '\u05B4': 'i', '\u05B9': 'o', '\u05B6': 'e', '\u05B5': 'e', '\u05BB': 'u' };
  /* המקומות במילה שאפשר להחליף בהם תנועה (לא לפני ו/י שהן חלק מהתנועה, ולא מתחת לאות אחרונה) */
  function spots(t) {
    const out = [];
    for (let i = 0; i < t.length; i++) {
      if (!VOWEL_RE.test(t[i])) continue;
      const next = t.slice(i + 1).replace(/^[\u05B0-\u05C7]+/, '')[0];
      if (t[i] === M.holam && t[i - 1] === 'ו') continue;
      if (t[i] === M.hiriq && next === 'י') continue;
      if (t[i] === M.tsere && next === 'י') continue;
      out.push(i);
    }
    return out;
  }
  function wrongVowels(t, i, n, allowed) {
    const right = SOUND_OF[t[i]];
    const cand = shuffle(allowed.filter(m => SOUND_OF[m] !== right));
    const used = [], out = [];
    cand.forEach(m => { if (out.length < n && !used.includes(SOUND_OF[m])) { used.push(SOUND_OF[m]); out.push(m); } });
    return out;
  }
  const VOWELS_FOR = { dagesh: ['\u05B8', '\u05B4', '\u05B9'], e: ['\u05B8', '\u05B4', '\u05B6', '\u05B9'], all: ['\u05B8', '\u05B4', '\u05B6', '\u05B9', '\u05BB'] };

  function qRightNikud(set, vowels = 'all', count = 3) {
    const w = draw('rn' + set, SETS[set].filter(x => spots(x.t).length));
    const i = pick(spots(w.t));
    const wrong = wrongVowels(w.t, i, count - 1, VOWELS_FOR[vowels]).map(m => w.t.slice(0, i) + m + w.t.slice(i + 1));
    return Q({
      type: 'rightNikud', key: `rn:${w.t}:${i}`, optStyle: 'word', mix: true, prompt: 'איזו מילה מנוקדת נכון?', speech: `איפה כתוב ${w.n}?`,
      hint: 'רק הניקוד שונה. תקרא לאט, הברה אחרי הברה.', revealSpeech: REVEAL, sayRight: `${w.n}!`,
      answer: w.t, options: shuffle([w.t, ...wrong]), visual: { t: 'emoji', e: w.e }, word: w.t
    });
  }

  /* איזה ניקוד חסר? */
  function qPlace(set, vowels = 'all', count = 3) {
    const w = draw('pl' + set, SETS[set].filter(x => spots(x.t).length));
    const i = pick(spots(w.t));
    const opts = shuffle([w.t[i], ...wrongVowels(w.t, i, count - 1, VOWELS_FOR[vowels])]);
    return Q({
      type: 'place', key: `pl:${w.t}:${i}`, optStyle: 'mark', mix: true, prompt: 'איזה ניקוד חסר?', speech: `איזה ניקוד חסר במילה ${w.n}?`,
      hint: 'תגיד את המילה לאט. איזה צליל חסר?', revealSpeech: REVEAL, sayRight: `${w.n}!`,
      answer: w.t[i], options: opts, visual: { t: 'gap', text: w.t, i, e: w.e }, word: w.t
    });
  }

  /* עם דגש או בלי, במילה שלמה */
  function qDageshWord() {
    const pool = SETS.dagesh.filter(w => /^[בכפ]\u05BC/.test(w.t));
    const w = draw('dw', pool);
    const wrong = w.t.replace('\u05BC', '');
    return Q({
      type: 'dageshWord', key: `dw:${w.t}`, optStyle: 'word', mix: true, prompt: 'עם דגש או בלי?', speech: `איפה כתוב ${w.n}?`,
      hint: 'מי עם דגש, ומי בלי דגש?', revealSpeech: REVEAL, sayRight: `${w.n}!`,
      answer: w.t, options: shuffle([w.t, wrong]), visual: { t: 'emoji', e: w.e }, word: w.t
    });
  }

  /* קוראים הברה, ומוצאים מילה שמתחילה בה */
  function qStart(set) {
    const pool = SETS[set].filter(w => w.syl.length > 1 && !/\u05B0/.test(w.first));
    const w = draw('start' + set, pool);
    // לפי הצליל ולא לפי האות: קיפוד וכיסא מתחילים אותו דבר
    const opens = x => (/^ש[\u05B0-\u05BC]*\u05C2/.test(x.t) ? 'ס' : { 'ק': 'כ', 'ט': 'ת' }[x.t[0]] || x.t[0]);
    const opts = shuffle([w, ...uniq(SETS.all.filter(x => opens(x) !== opens(w) && !'אעהח'.includes(x.t[0])), 2, [w])]);
    return Q({
      type: 'start', key: `st:${w.t}`, optStyle: 'emoji', keepOrder: true, prompt: 'תקרא את ההברה. מה מתחיל ככה?',
      speech: `תקרא את ההברה. מה מתחיל ככה? ${namesOf(opts)}.`, hint: 'תגיד את המילה לאט. מה שומעים קודם?', revealSpeech: `${w.n}!`, sayRight: `${w.n}!`,
      answer: w.e, options: opts.map(x => x.e), visual: { t: 'text', text: w.first }, word: w.t, names: opts.map(x => x.n)
    });
  }

  /* בונים מילה מהברות */
  function qBuild(set, extra = 1) {
    const w = draw('bd' + set, SETS[set].filter(x => x.syl.length > 1 && x.syl.length <= 4 && new Set(x.syl).size === x.syl.length));
    const wrong = [];
    shuffle(SETS[set]).forEach(x => x.syl.forEach(s => {
      if (wrong.length < extra && !w.syl.includes(s) && !wrong.includes(s)) wrong.push(s);
    }));
    return Q({
      kind: 'build', type: 'word', key: `bd:${w.t}`, prompt: 'בונים מילה מהברות', speech: `תבנה את המילה ${w.n}.`,
      hint: 'תגיד את המילה לאט. מה שומעים קודם?', revealSpeech: '', sayRight: `${w.n}!`, answer: w.t, options: [], visual: { t: 'emoji', e: w.e },
      order: { style: 'syl', seq: w.syl, tiles: shuffle(w.syl.concat(wrong)), joined: true }, word: w.t
    });
  }

  /* זיכרון: מילה וציור */
  function qMemory(set, pairs) {
    const ws = uniq(SETS[set], pairs, []);
    const cards = [];
    ws.forEach(w => { cards.push({ k: w.t, s: 'word', v: w.t }, { k: w.t, s: 'emoji', v: w.e }); });
    return Q({
      kind: 'build', type: 'memory', key: `mem:${ws.map(w => w.n).sort().join()}`, prompt: 'תמצא לכל מילה את הציור שלה', speech: 'תמצא את הזוגות!',
      hint: 'תזכור מה ראית, ואיפה.', revealSpeech: '', answer: '', options: [], memory: { pairs, cards: shuffle(cards), open: true }
    });
  }

  /* ציור ומילה: נכון או לא? */
  function qTrue(set) {
    const w = draw('tf' + set, SETS[set]), ok = Math.random() < 0.5;
    const other = ok ? w : (uniq(SETS.all.filter(x => x.t[0] === w.t[0]), 1, [w])[0] || uniq(SETS.all, 1, [w])[0]);
    return Q({
      type: 'true', key: `tf:${w.t}:${other.e}`, optStyle: 'yesno', keepOrder: true, prompt: 'תקרא. זה נכון?', speech: 'תקרא את המילה. זה נכון?',
      hint: 'תקרא לאט, הברה אחרי הברה.', revealSpeech: REVEAL, sayRight: `${w.n}!`,
      answer: ok ? 'yes' : 'no', options: ['yes', 'no'], visual: { t: 'wordPic', syl: w.syl, e: other.e }, word: w.t
    });
  }

  /* ─── צירופים ומשפטים ─── */
  /* שני דברים: דֹּב וְדָג. לפני ב/כ/פ/מ/ו אומרים וּ, ולכן אותן שמים ראשונות */
  function qAnd() {
    const good = SETS.all.filter(w => w.syl.length <= 2);
    const second = good.filter(w => !/^[בכפמו]/.test(w.t) && !/^.\u05C1?\u05BC?\u05B0/.test(w.t) && !/[\u05B1-\u05B3]/.test(w.first) && w.t[0] !== 'י');
    const b = draw('and2', second), a = uniq(good, 1, [b])[0];
    const [x, y] = uniq(good, 2, [a, b]);
    const t = b.t.replace(/^([^\u05B0-\u05BC\u05C1\u05C2]\u05C1?\u05C2?)\u05BC(?=[\u05B4-\u05BB])/, (m, c) => ('דגת'.includes(c[0]) ? c : m));
    const pair = p => p.map(w => w.e).join(' ');
    return Q({
      type: 'phrase', key: `and:${a.t}:${b.t}`, optStyle: 'emojis', mix: true, prompt: 'תקרא, ותמצא את הציור', speech: 'תקרא, ותמצא את הציור.',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: pair([a, b]), options: shuffle([pair([a, b]), pair([a, x]), pair([y, b])]),
      visual: { t: 'sentence', text: `${a.t} וְ${t}` }
    });
  }

  /* S(משפט, תמונות, מסיחים...) - משפטים עם תמונה אחת נכונה */
  const COLORS = [['אָדֹם', '❤️'], ['כָּחֹל', '💙'], ['יָרֹק', '💚'], ['צָהֹב', '💛'], ['סָגֹל', '💜'], ['שָׁחֹר', '🖤'], ['כָּתֹם', '🧡'], ['לָבָן', '🤍']];
  const DOTS = [['אָדֹם', '🔴'], ['כָּחֹל', '🔵'], ['יָרֹק', '🟢'], ['צָהֹב', '🟡'], ['סָגֹל', '🟣'], ['שָׁחֹר', '⚫'], ['כָּתֹם', '🟠'], ['לָבָן', '⚪']];
  function qColor() {
    const [noun, set] = pick([['לֵב', COLORS], ['עִגּוּל', DOTS]]);
    const a = draw('col' + noun, set), wrong = take(set, 2, [a]);
    return Q({
      type: 'phrase', key: `col:${noun}:${a[0]}`, optStyle: 'emoji', mix: true, prompt: 'תקרא, ותמצא את הציור', speech: 'תקרא, ותמצא את הציור.',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: a[1], options: shuffle([a[1], ...wrong.map(x => x[1])]), visual: { t: 'sentence', text: `${noun} ${a[0]}` }
    });
  }

  const NUM_M = ['', 'אֶחָד', 'שְׁנֵי', 'שְׁלוֹשָׁה', 'אַרְבָּעָה', 'חֲמִשָּׁה'], NUM_F = ['', 'אַחַת', 'שְׁתֵּי', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ'];
  const MANY = [
    ['דָּג', 'דָּגִים', 'm', '🐟'], ['דֻּבִּים', 'דֻּבִּים', 'm', '🐻'], ['כּוֹכָב', 'כּוֹכָבִים', 'm', '⭐'], ['פֶּרַח', 'פְּרָחִים', 'm', '🌸'], ['בַּלּוֹן', 'בַּלּוֹנִים', 'm', '🎈'],
    ['בָּנָנָה', 'בָּנָנוֹת', 'f', '🍌'], ['בֵּיצָה', 'בֵּיצִים', 'f', '🥚'], ['עוּגָה', 'עוּגוֹת', 'f', '🎂'], ['פָּרָה', 'פָּרוֹת', 'f', '🐮']
  ];
  function qMany() {
    const it = draw('many', MANY), n = ri(2, 5);
    const rep = k => range(1, k).map(() => it[3]).join('');
    const wrong = take([2, 3, 4, 5], 2, [n]);
    return Q({
      type: 'phrase', key: `many:${it[3]}:${n}`, optStyle: 'emojis', mix: true, prompt: 'תקרא, ותמצא את הציור', speech: 'תקרא, ותמצא את הציור.',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: rep(n), options: shuffle([n, ...wrong].map(rep)), visual: { t: 'sentence', text: `${(it[2] === 'f' ? NUM_F : NUM_M)[n]} ${it[1]}` }
    });
  }

  const DOING = [
    ['הַיֶּלֶד יָשֵׁן.', '😴'], ['הַתִּינוֹק בּוֹכֶה.', '😭'], ['הַיַּלְדָּה רוֹקֶדֶת.', '💃'], ['הוּא רָץ מַהֵר.', '🏃'], ['הוּא שׂוֹחֶה בַּיָּם.', '🏊'], ['הוּא רוֹכֵב עַל סוּס.', '🏇'],
    ['הוּא רוֹכֵב עַל אוֹפַנַּיִם.', '🚴'], ['הִיא מְצַיֶּרֶת.', '🎨'], ['הֵם לוֹמְדִים לִקְרֹא.', '📖'], ['הוּא מְבַשֵּׁל מָרָק.', '🍲'], ['הִיא מְנַגֶּנֶת בְּגִיטָרָה.', '🎸'], ['הֵם מְשַׂחֲקִים בְּכַדּוּר.', '⚽'],
    ['הִיא שׁוֹתָה מִיץ.', '🧃'], ['הוּא אוֹכֵל גְּלִידָה.', '🍦'], ['הֵם נוֹסְעִים בָּרַכֶּבֶת.', '🚂'], ['הִיא מְצַלֶּמֶת.', '📷'], ['הוּא מְתוֹפֵף.', '🥁'], ['הַשֶּׁמֶשׁ זוֹרַחַת.', '☀️'],
    ['יוֹרֵד גֶּשֶׁם.', '🌧️'], ['יוֹרֵד שֶׁלֶג.', '❄️'], ['יֵשׁ קֶשֶׁת בֶּעָנָן.', '🌈'], ['הַכֶּלֶב נוֹבֵחַ.', '🐶'], ['הֶחָתוּל אוֹמֵר מְיָאוּ.', '🐱'], ['הַדָּג שׂוֹחֶה.', '🐟'], ['הַצִּפּוֹר עָפָה.', '🐦']
  ].map(([t, e]) => ({ t, e }));
  function qSentence(count = 3) {
    const a = draw('doing', DOING), wrong = take(DOING, count - 1, [a]);
    return Q({
      type: 'sentence', key: `sen:${a.e}`, optStyle: 'emoji', mix: true, prompt: 'תקרא את המשפט, ותמצא את הציור', speech: 'תקרא, ותמצא את הציור.',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: a.e, options: shuffle([a, ...wrong]).map(x => x.e), visual: { t: 'sentence', text: a.t }
    });
  }
  function qSentenceTrue() {
    const a = draw('doingTf', DOING), ok = Math.random() < 0.5, o = ok ? a : take(DOING, 1, [a])[0];
    return Q({
      type: 'true', key: `stf:${a.e}:${o.e}`, optStyle: 'yesno', keepOrder: true, prompt: 'תקרא. זה נכון?', speech: 'תקרא את המשפט. זה נכון?',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: ok ? 'yes' : 'no', options: ['yes', 'no'], visual: { t: 'sentence', text: a.t, e: o.e }
    });
  }

  /* הוראה כתובה: עושים מה שכתוב */
  const TELL = [
    ['לְחַץ עַל הַכּוֹכָב.', '⭐'], ['לְחַץ עַל הַלֵּב.', '❤️'], ['לְחַץ עַל הַבַּלּוֹן.', '🎈'], ['לְחַץ עַל הַכַּדּוּר.', '⚽'], ['לְחַץ עַל הַפֶּרַח.', '🌸'], ['לְחַץ עַל הַיָּרֵחַ.', '🌙'], ['לְחַץ עַל הַבַּיִת.', '🏠'],
    ['לְחַץ עַל הַמַּתָּנָה.', '🎁'], ['לְחַץ עַל הַכֶּתֶר.', '👑'], ['לְחַץ עַל הַסֵּפֶר.', '📖'], ['לְחַץ עַל הַמַּפְתֵּחַ.', '🔑'], ['לְחַץ עַל הַשָּׁעוֹן.', '⏰'], ['לְחַץ עַל הַתַּפּוּחַ.', '🍎'], ['לְחַץ עַל הָעֵץ.', '🌳']
  ].map(([t, e]) => ({ t, e }));
  function qTell(count = 4) {
    const a = draw('tell', TELL), wrong = take(TELL, count - 1, [a]);
    return Q({
      type: 'tell', key: `tell:${a.e}`, optStyle: 'emoji', mix: true, prompt: 'תקרא, ותעשה מה שכתוב', speech: 'תקרא, ותעשה מה שכתוב.',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: a.e, options: shuffle([a, ...wrong]).map(x => x.e), visual: { t: 'sentence', text: a.t }
    });
  }

  /* אותן אותיות, ניקוד אחר - ומשמעות אחרת. {מפתח|מנוקד} = הקלטה נפרדת */
  const HOMO = [
    [{ t: 'סֵפֶר', e: '📖', say: 'ספר' }, { t: 'סַפָּר', e: '💈', say: '{sapar|סַפָּר}' }],
    [{ t: 'בֹּקֶר', e: '🌅', say: 'בוקר' }, { t: 'בָּקָר', e: '🐄', say: '{bakar|בָּקָר}' }],
    [{ t: 'צֶבַע', e: '🎨', say: '{tseva|צֶבַע}' }, { t: 'צַבָּע', e: '🧑‍🎨', say: '{tsaba|צַבָּע}' }],
    [{ t: 'שֶׁמֶשׁ', e: '☀️', say: 'שמש' }, { t: 'שַׁמָּשׁ', e: '🕎', say: '{shamash|שַׁמָּשׁ}' }],
    [{ t: 'גֶּזֶר', e: '🥕', say: 'גזר' }, { t: 'גָּזַר', e: '✂️', say: '{gazar|גָּזַר}' }]
  ];
  function qHomo() {
    const pair = draw('homo', HOMO), i = ri(0, 1), a = pair[i], b = pair[1 - i];
    return Math.random() < 0.5 ? Q({
      type: 'homo', key: `ho:${a.t}`, optStyle: 'word', mix: true, prompt: 'איזו מילה מתאימה לציור?', speech: `איפה כתוב ${a.say}?`,
      hint: 'רק הניקוד שונה. תקרא לאט, הברה אחרי הברה.', revealSpeech: REVEAL, sayRight: `${a.say}!`,
      answer: a.t, options: shuffle([a.t, b.t]), visual: { t: 'emoji', e: a.e }
    }) : Q({
      type: 'homo', key: `hp:${a.t}`, optStyle: 'emoji', mix: true, prompt: 'תקרא את המילה, ותמצא את הציור', speech: 'תקרא את המילה, ותמצא את הציור.',
      hint: 'רק הניקוד שונה. תקרא לאט, הברה אחרי הברה.', revealSpeech: `${a.say}!`, sayRight: `${a.say}!`,
      answer: a.e, options: shuffle([a.e, b.e]), visual: { t: 'text', text: a.t }
    });
  }

  /* חידות וסיפורים קצרים לקריאה */
  const RIDDLES = [
    ['אֲנִי אוֹמֵר הַב הַב. מִי אֲנִי?', '🐶', ['🐱', '🐮', '🐟']], ['יֵשׁ לִי חֶדֶק אָרֹךְ. מִי אֲנִי?', '🐘', ['🐭', '🐰', '🐢']], ['אֲנִי אוֹהֵב גֶּזֶר וְקוֹפֵץ. מִי אֲנִי?', '🐰', ['🐘', '🐟', '🐍']],
    ['אֲנִי צָהֹב, וְקוֹף אוֹהֵב אוֹתִי. מָה אֲנִי?', '🍌', ['🍎', '🍇', '🥕']], ['אֲנִי קַר וּמָתוֹק. מָה אֲנִי?', '🍦', ['🍞', '🥕', '🍵']], ['אֲנִי מֵאִיר בַּלַּיְלָה. מָה אֲנִי?', '🌙', ['🌳', '🎈', '🌸']],
    ['יֵשׁ לִי בַּיִת עַל הַגַּב. מִי אֲנִי?', '🐢', ['🐶', '🐦', '🐴']], ['אֲנִי נוֹסֵעַ עַל פַּסִּים. מָה אֲנִי?', '🚂', ['✈️', '⛵', '🚲']], ['אֲנִי עָגֹל, וּבוֹעֲטִים בִּי. מָה אֲנִי?', '⚽', ['📖', '🎁', '👟']],
    ['פּוֹתְחִים אוֹתִי בַּגֶּשֶׁם. מָה אֲנִי?', '☂️', ['🔑', '👑', '🧢']], ['אֲנִי מֶלֶךְ הַחַיּוֹת. מִי אֲנִי?', '🦁', ['🐭', '🐸', '🐔']], ['אֲנִי עוֹשָׂה דְּבַשׁ. מִי אֲנִי?', '🐝', ['🐮', '🐘', '🐍']]
  ].map(([t, e, no]) => ({ t, e, no }));
  function qRiddle() {
    const r = draw('rid', RIDDLES);
    return Q({
      type: 'riddle', key: `rid:${r.e}`, optStyle: 'emoji', mix: true, prompt: 'חידה לקריאה', speech: 'תקרא את החידה. מה התשובה?',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: r.e, options: shuffle([r.e, ...shuffle(r.no).slice(0, 2)]), visual: { t: 'sentence', text: r.t }
    });
  }
  const TALES = [
    { t: 'דָּנִי הָלַךְ לַיָּם. הוּא רָאָה דָּג גָּדוֹל.', ask: 'מָה דָּנִי רָאָה?', e: '🐟', no: ['🐶', '🚗', '🌳'] },
    { t: 'לְנֹעָה יֵשׁ יוֹם הֻלֶּדֶת. אִמָּא אָפְתָה עוּגָה.', ask: 'מָה אִמָּא אָפְתָה?', e: '🎂', no: ['🍕', '🍞', '🍪'] },
    { t: 'יָרַד גֶּשֶׁם. רוֹן פָּתַח מִטְרִיָּה.', ask: 'מָה רוֹן פָּתַח?', e: '☂️', no: ['📖', '🎁', '🚪'] },
    { t: 'הֶחָתוּל רָעֵב. הוּא שׁוֹתֶה חָלָב.', ask: 'מָה הֶחָתוּל שׁוֹתֶה?', e: '🥛', no: ['🍵', '💧', '🧃'] },
    { t: 'גִּיל בָּנָה מִגְדָּל. הַכֶּלֶב הִפִּיל אוֹתוֹ.', ask: 'מִי הִפִּיל אֶת הַמִּגְדָּל?', e: '🐶', no: ['🐱', '🐮', '🐰'] },
    { t: 'בַּלַּיְלָה הָיָה חֹשֶׁךְ. מָאיָה הִדְלִיקָה נֵר.', ask: 'מָה מָאיָה הִדְלִיקָה?', e: '🕯️', no: ['📱', '⭐', '🎈'] },
    { t: 'סַבָּא קָנָה כּוֹבַע. הָרוּחַ לָקְחָה אוֹתוֹ.', ask: 'מָה סַבָּא קָנָה?', e: '🧢', no: ['👟', '🧦', '👕'] },
    { t: 'תָּמָר שָׂמָה זֶרַע בָּאֲדָמָה. אַחֲרֵי שָׁבוּעַ צָמַח פֶּרַח.', ask: 'מָה צָמַח?', e: '🌸', no: ['🌳', '🍎', '🍄'] }
  ];
  function qTale() {
    const s = draw('tale', TALES);
    return Q({
      type: 'tale', key: `tale:${s.e}`, optStyle: 'emoji', mix: true, prompt: s.ask, speech: 'תקרא את הסיפור, ותענה על השאלה.',
      hint: 'תקרא מילה אחרי מילה.', revealSpeech: REVEAL, answer: s.e, options: shuffle([s.e, ...take(s.no, 2)]), visual: { t: 'sentence', text: s.t, ask: s.ask }
    });
  }

  const A = ['kamatz', 'patah'], AI = A.concat('hiriq'), AIO = AI.concat('holam'), AIOE = AIO.concat('segol', 'tsere'), ALLV = AIOE.concat('shuruk', 'kubutz');
  const DUO = ['kamatz', 'hiriq', 'holam', 'patah'];

  const LEVELS = levels([
    ['קָמָץ וּפַתָּח', '🦁', SIGNS.kamatz.desc + ' ' + SIGNS.patah.desc + ' קמץ, פתח אומרים אותו דבר. {qa}!', () => mix([[3, () => qHear(PLAIN, A, { vary: 'letter' })], [2, () => qSign(A, AIO.concat('shva'))], [1, () => qSame(['a'], AIO)]])],
    ['חִירִיק', '🐘', SIGNS.hiriq.desc + ' הוא אומר {qi}.', () => mix([[4, () => qHear(PLAIN, ['hiriq', 'hiriq'].concat(A))], [1, () => qSign(['hiriq'], AIO.concat('shva'))]])],
    ['חוֹלָם', '🐵', SIGNS.holam.desc + ' הוא אומר {qo}.', () => mix([[4, () => qHear(PLAIN, ['holam', 'holam'].concat(AI))], [1, () => qSign(['holam'], AI.concat('shva'))]])],
    ['שְׁוָא', '🤫', SIGNS.shva.desc + ' בדרך כלל הוא שקט.', () => mix([[2, () => qSign(['shva', 'shva', 'hiriq'], AIO.concat('shva'))], [3, () => qRead('base', { split: true })]])],
    ['כָּל הַחֲמִשָּׁה', '🎯', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[3, () => qHear(PLAIN, AIO, { count: 4 })], [1, () => qSign(AIO.concat('shva'), AIO.concat('shva'))], [2, () => qRead('base')], [1, () => qDictate(PLAIN, AIO)]])],

    ['מָה זֶה דָּגֵשׁ?', '🔵', 'דגש הוא נקודה בתוך האות. איפה יש דגש?', () => mix([[3, () => qDagesh()], [2, qSortDagesh]])],
    ['בֵּית עִם דָּגֵשׁ', '🎈', 'עם דגש אומרים {ba}. בלי דגש אומרים {va}.', () => mix([[5, () => qTwins(['b'], DUO)], [1, () => qDagesh()]])],
    ['כָּף עִם דָּגֵשׁ', '🥄', 'עם דגש אומרים {ka}. בלי דגש אומרים {xa}.', () => mix([[4, () => qTwins(['k'], DUO)], [1, () => qTwins(['b'], DUO)]])],
    ['פֵּא עִם דָּגֵשׁ', '🦋', 'עם דגש אומרים {pa}. בלי דגש אומרים {fa}.', () => mix([[4, () => qTwins(['p'], DUO)], [1, () => qTwins(['k'], DUO)]])],
    ['עִם דָּגֵשׁ וּבְלִי', '🥁', 'עם דגש אומרים {ba}, {ka}, {pa}. בלי דגש אומרים {va}, {xa}, {fa}.', () => mix([[4, () => qTwins(['b', 'k', 'p'], DUO)], [1, qSortDagesh], [1, () => qHear(TWINS, AIO, { vary: 'letter' })]])],

    ['דָּגֵשׁ בַּהַתְחָלָה', '🐻', 'בתחילת מילה, {אות ב}, {אות כ}, {אות פ} תמיד עם דגש.', () => mix([[3, qDageshWord], [2, () => qStart('dagesh')]])],
    ['קוֹרְאִים עִם דָּגֵשׁ', '🍌', talk, () => qRead('dagesh', { split: true })],
    ['בּוֹנִים מֵהֲבָרוֹת', '🧱', talk, () => mix([[4, () => qBuild('dagesh')], [1, () => qRead('dagesh')]])],
    ['מִלִּים כְּתוּבוֹת', '🎁', talk, () => mix([[3, () => qWrite('dagesh')], [1, () => qBuild('dagesh')], [1, () => qTrue('dagesh')]])],
    ['אַלּוּף הַדָּגֵשׁ', '🏅', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[2, () => qTwins(['b', 'k', 'p'], DUO)], [1, qDageshWord], [2, () => qRead('dagesh')], [1, () => qWrite('dagesh')], [1, () => qMemory('dagesh', 3)]])],

    ['סֶגּוֹל', '🍇', SIGNS.segol.desc + ' הוא אומר {qe}.', () => mix([[4, () => qHear(PLAIN, ['segol', 'segol', 'kamatz', 'hiriq', 'holam'])], [1, () => qSign(['segol'], AIO.concat('shva'))]])],
    ['צֵירֵי', '👀', SIGNS.tsere.desc + ' גם הוא אומר {qe}.', () => mix([[3, () => qHear(PLAIN, ['tsere', 'tsere', 'kamatz', 'hiriq', 'holam'])], [2, () => qSign(['tsere', 'segol'], AIOE.concat('shva'))], [1, () => qSame(['e', 'a'], AIOE)]])],
    ['סִימָנִים דּוֹמִים', '🔍', 'תסתכל טוב! ' + [SIGNS.segol, SIGNS.tsere, SIGNS.shva].map(s => s.desc).join(' '), () => mix([[3, () => qSign(['segol', 'tsere', 'shva'], ['segol', 'tsere', 'shva', 'hiriq'])], [2, () => qHear(PLAIN, AIOE)]])],
    ['קוֹרְאִים עִם סֶגּוֹל', '🐶', talk, () => mix([[3, () => qRead('e', { split: true })], [2, () => qRead('e')]])],
    ['בּוֹנִים וּמוֹצְאִים', '🚂', talk, () => mix([[2, () => qBuild('e')], [2, () => qWrite('e')], [1, () => qRead('e')], [1, () => qDictate(PLAIN, AIOE)]])],

    ['שׁוּרוּק', '🐴', SIGNS.shuruk.desc + ' הוא אומר {qu}.', () => mix([[4, () => qHear(PLAIN, ['shuruk', 'shuruk', 'kamatz', 'hiriq', 'segol'])], [1, () => qSign(['shuruk'], AIOE)]])],
    ['לְמַעְלָה אוֹ בָּאֶמְצַע?', '🎡', `${SIGNS.holam.desc} {qo}. ${SIGNS.shuruk.desc} {qu}.`, () => mix([[4, () => qHear(PLAIN, ['shuruk', 'holam'], { vary: 'vowel', count: 3 })], [1, () => qSign(['shuruk', 'holam'], ALLV)]])],
    ['קֻבּוּץ', '🧸', SIGNS.kubutz.desc + ' גם הוא אומר {qu}.', () => mix([[3, () => qHear(PLAIN, ['kubutz', 'kubutz', 'kubutz', 'kamatz', 'hiriq', 'segol', 'holam'])], [2, () => qSign(['kubutz', 'segol', 'shuruk'], ALLV)], [1, () => qSame(['u', 'e'], ALLV)]])],
    ['קוֹרְאִים עִם שׁוּרוּק', '🍓', talk, () => mix([[3, () => qRead('u', { split: true })], [2, () => qRead('u')], [1, () => qWrite('u')]])],
    ['כָּל הַתְּנוּעוֹת', '🌈', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[3, () => qHear(PLAIN, ALLV, { count: 4 })], [1, () => qDictate(PLAIN, ALLV)], [1, () => qBuild('u')], [1, () => qSame(['a', 'e', 'u'], ALLV)], [1, () => qRead('u')]])],

    ['שִׁין יְמָנִית וּשְׂמָאלִית', '☀️', 'נקודה מימין אומרת {ja}. נקודה משמאל אומרת {sa}.', () => mix([[3, () => qHear([SH, SS], ['kamatz', 'hiriq', 'holam', 'segol'], { vary: 'letter' })], [2, () => qRead('shin', { split: true })]])],
    ['מִלִּים עִם שִׁין', '👗', 'נקודה מימין אומרת {ja}. נקודה משמאל אומרת {sa}. תקרא לאט, הברה אחרי הברה.', () => mix([[3, () => qRead('shin')], [2, () => qWrite('shin')], [1, () => qBuild('shin')]])],
    ['קוֹרְאִים עַד הַסּוֹף', '🧺', talk, () => mix([[3, () => qRead('one', { count: 4 })], [2, () => qWrite('one')]])],
    ['שְׁוָא בְּאֶמְצַע מִלָּה', '👸', SIGNS.shva.desc + ' בדרך כלל הוא שקט. תקרא לאט, הברה אחרי הברה.', () => mix([[3, () => qRead('shva', { split: true })], [2, () => qWrite('shva')]])],
    ['קוֹרְאִים הַכֹּל', '🏰', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[3, () => qRead('known', { count: 4 })], [1, () => qBuild('known')], [1, () => qMemory('known', 4)], [1, () => qTrue('known')]])],

    ['חֲטָף', '🐷', 'לחטף יש שווא לידו. קוראים אותו מהר.', () => mix([[3, () => qRead('hataf', { split: true })], [1, () => qWrite('hataf')], [1, () => qBuild('hataf')]])],
    ['שְׁתֵּי הֲבָרוֹת', '🐢', talk, () => mix([[3, () => qRead('two', { count: 4 })], [1, () => qTrue('two')], [1, () => qWrite('two')]])],
    ['מִלִּים אֲרֻכּוֹת', '🚲', talk, () => mix([[3, () => qRead('long', { split: true })], [1, () => qBuild('long')]])],
    ['אֵיזֶה נִקּוּד חָסֵר?', '🕵️', talk, () => qPlace('two')],
    ['זִכְרוֹן מִלִּים', '🧠', 'תמצא את הזוגות! תזכור מה ראית, ואיפה.', () => mix([[2, () => qMemory('all', 4)], [2, () => qPlace('all')], [1, () => qRead('long')]])],

    ['בּוֹנִים מִלִּים אֲרֻכּוֹת', '🦖', talk, () => mix([[4, () => qBuild('long', 2)], [1, () => qBuild('two', 2)]])],
    ['מִי מְנֻקָּד נָכוֹן?', '🦉', talk, () => qRightNikud('two')],
    ['רַק הַנִּקּוּד שׁוֹנֶה', '🎭', talk, () => mix([[3, qHomo], [2, () => qRightNikud('all')]])],
    ['נָכוֹן אוֹ לֹא?', '🧐', talk, () => mix([[3, () => qTrue('all')], [1, () => qPlace('all')]])],
    ['מְדַיְּקִים', '💎', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[1, () => qRightNikud('all')], [1, () => qPlace('all')], [1, () => qHomo()], [1, () => qBuild('long', 2)], [1, () => qRead('long', { count: 4 })], [1, () => qMemory('all', 4)]])],

    ['שְׁתֵּי מִלִּים', '🐟', talk, () => qAnd()],
    ['צְבָעִים', '🎨', talk, () => mix([[4, qColor], [1, qAnd]])],
    ['כַּמָּה יֵשׁ?', '🌸', talk, () => mix([[4, qMany], [1, qColor]])],
    ['מִשְׁפָּטִים', '🏃', talk, () => qSentence()],
    ['עוֹשִׂים מָה שֶׁכָּתוּב', '⭐', talk, () => mix([[3, () => qTell()], [1, () => qSentence()], [1, qMany]])],

    ['חִידוֹת לִקְרִיאָה', '🤔', talk, () => mix([[4, qRiddle], [1, () => qTell()]])],
    ['מִשְׁפָּט נָכוֹן?', '✅', talk, () => mix([[3, qSentenceTrue], [1, qRiddle]])],
    ['סִפּוּרִים קְצָרִים', '📖', talk, () => mix([[4, qTale], [1, () => qSentence(4)]])],
    ['אֶתְגַּר הַקְּרִיאָה', '🚀', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([[1, qTale], [1, qRiddle], [1, () => qRightNikud('long')], [1, () => qSentence(4)], [1, () => qPlace('long')], [1, qHomo], [1, () => qBuild('long', 2)]])],
    ['אַלּוּף הַנִּקּוּד', '👑', 'הכול בערבוב! בוא נראה מה אתה יודע.', () => mix([
      [1, qTale], [1, qRiddle], [1, qSentenceTrue], [1, () => qTell(5)], [1, qMany], [1, qAnd], [1, () => qRead('long', { count: 4 })], [1, () => qRightNikud('all', 'all', 4)],
      [1, () => qDictate(PLAIN.concat(TWINS), ALLV)], [1, () => qMemory('all', 5)], [1, () => qBuild('long', 2)]
    ])]
  ]);

  return { LEVELS, WORDS, SETS, SIGNS, M, HOMO, RIDDLES, TALES, DOING, TELL, MANY, signsOf, spots, SOUND_OF, ALLOW };
})();

if (typeof module !== 'undefined') module.exports = NikudLevels;
