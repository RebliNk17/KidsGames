/* ═══════════════ משחק החשיבה: עוד 20 רמות, והסדר של כולן ═══════════════
 * ממשיך את thinking-levels.js, לאותו גיל (3 עד 5), עם הרבה יותר דברים שעושים ביד:
 *
 *   מי מתחבא (חלק מתמונה), תמצא את כולם, מיון לסלים, מי מצטרף, "מי לא?",
 *   תעשה כמוני (רצף של אורות וצלילים), לוח צורות וצבעים
 *   לאן החוט מגיע, איפה הכדור, מעתיקים ציור, מה השתנה
 *   מי כבד יותר, קודם ואז (הוראה כפולה), רובוט ומכשולים, פאזל
 *   ציור במראה, מי אני לפי מה שהוא לא, זוגות של חשיבה, זיכרון של חברים, ערבוב
 *
 * בסוף הקובץ הן משתלבות עם הרמות הראשונות למשחק אחד של 37 רמות.
 *
 * התרגילים כאן מצוירים ב-Widgets (q.w = 1) - ראה js/widgets.js ו-js/widgets-think.js.
 * הדיבור קצר ומורכב ממשפטים קבועים, כדי שאפשר יהיה להקליט אותו. */

const ThinkingMore = (() => {
  const { ri, pick, range, shuffle, scramble, take, decks, mix, levels, talk } = typeof Kit !== 'undefined' ? Kit : require('./kit.js');
  const TL = typeof ThinkingLevels !== 'undefined' ? ThinkingLevels : require('./thinking-levels.js');
  const draw = decks();
  const REVEAL = 'הנה התשובה! תלחץ עליה.';
  const Q = q => Object.assign({ w: 1, kind: 'pick', optStyle: 'emoji', mix: true, revealSpeech: REVEAL }, q);
  const B = q => Object.assign({ w: 1, kind: 'build', options: [], revealSpeech: '' }, q);

  /* ─── מאגרים ─── */
  const FACES = ['🐶', '🐱', '🐰', '🦁', '🐸', '🐵', '🐼', '🐷', '🐮', '🐻', '🦊', '🐔', '🐧', '🦉', '🐘', '🐢', '🐟', '🦋', '🐙', '🦒'];
  const STUFF = ['🚗', '🚌', '🚂', '✈️', '⛵', '🚲', '🍎', '🍌', '🍓', '🍉', '🍕', '🎂', '🌸', '🌳', '🎁', '⚽', '👟', '☂️', '🔑', '🎈', '🧸', '🥁'];
  const ANY = FACES.concat(STUFF);

  /* כל מה שבאותה שורה דומה קצת - לחיפוש */
  const ALIKE = [
    ['🐶', '🐺', '🦊', '🐻'], ['🍎', '🍅', '🍒', '🍓'], ['🚗', '🚌', '🚕', '🚓'], ['🐸', '🐢', '🐍', '🐊'], ['🌸', '🌻', '🌷', '🌹'],
    ['⚽', '🏀', '🎾', '🏐'], ['🐰', '🐭', '🐹', '🐱'], ['🐟', '🐠', '🐳', '🐬'], ['🍊', '🍋', '🍑', '🍌'], ['🐝', '🐞', '🦋', '🐜']
  ];

  /* שאלות של כן ולא. yes: מתאים, no: לא מתאים */
  const ASKS = [
    { q: 'מי עף?', n: 'מי לא עף?', yes: ['🦋', '🐦', '🐝', '🦉', '🦆'], no: ['🐶', '🐘', '🐢', '🐟', '🐱', '🦁'] },
    { q: 'מי גר במים?', n: 'מי לא גר במים?', yes: ['🐟', '🐳', '🐙', '🦈', '🐠'], no: ['🐶', '🐱', '🐰', '🦁', '🐔', '🐴'] },
    { q: 'מה אוכלים?', n: 'מה לא אוכלים?', yes: ['🍎', '🍌', '🍞', '🥕', '🧀', '🍕'], no: ['⚽', '🚗', '👟', '🔑', '🧦', '📖'] },
    { q: 'מה נוסע?', n: 'מה לא נוסע?', yes: ['🚗', '🚌', '🚂', '🚲', '🚒'], no: ['🏠', '🌳', '🪑', '🛏️', '🎂', '👟'] },
    { q: 'מה לובשים?', n: 'מה לא לובשים?', yes: ['👕', '🧦', '👖', '🧥', '👗'], no: ['🍎', '🚗', '📖', '🥄', '⚽', '🌳'] }
  ];

  /* מיון לשני סלים: [תווית, תמונה על הסל, מה נכנס אליו] */
  const BINS = [
    [['חיות', '🐶', ['🐱', '🐮', '🐸', '🦁', '🐰', '🐔']], ['אוכל', '🍎', ['🍌', '🍕', '🥕', '🧀', '🍓', '🍞']]],
    [['עף', '🦋', ['🐦', '🐝', '✈️', '🚁', '🦉', '🎈']], ['נוסע', '🚗', ['🚌', '🚂', '🚲', '🚒', '🚜', '🚕']]],
    [['לובשים', '👕', ['🧦', '👖', '🧥', '👗', '👟', '🧢']], ['אוכלים', '🍪', ['🍎', '🍇', '🥚', '🍞', '🍉', '🧀']]],
    [['במים', '🐟', ['🐳', '🐙', '🦈', '🐠', '🐬', '⛵']], ['ביבשה', '🐘', ['🐶', '🦒', '🐴', '🐰', '🦁', '🚗']]]
  ];

  /* "קודם משהו שאוכלים, ואז משהו שעף" - בכל קבוצה דברים שלא שייכים לשום קבוצה אחרת */
  const WAYS = [
    ['משהו שאוכלים', ['🍎', '🍌', '🍕', '🍪', '🧀']],
    ['משהו שעף', ['✈️', '🚁', '🎈', '🪁']],
    ['משהו שנוסע', ['🚗', '🚌', '🚂', '🚲']],
    ['משהו שלובשים', ['👕', '🧦', '👖', '🧥']],
    ['חיה', ['🐶', '🐱', '🐮', '🦁', '🐸']]
  ];

  /* חידות של "מה הוא לא" */
  const NOTS = [
    ['אני לא עף', ['🦋', '🐦', '🐝', '🦉']],
    ['אני לא גר במים', ['🐟', '🐳', '🐙', '🦈']],
    ['אני לא גדול', ['🐘', '🦒', '🦏', '🦛']]
  ];
  const PLAIN_ANIMALS = ['🐱', '🐰', '🐭', '🐹', '🦔', '🐿️'];

  /* זוגות של חשיבה: הראשון לשני, כמו שהשלישי ל... */
  const LIKE = [
    { a: '🐶', b: '🦴', c: '🐰', d: '🥕', no: ['🚗', '🎈'], s: 'כלב, עצם! ארנב, מה?' },
    { a: '🐵', b: '🍌', c: '🐭', d: '🧀', no: ['🌳', '👟'], s: 'קוף, בננה! עכבר, מה?' },
    { a: '✋', b: '🧤', c: '🦶', d: '🧦', no: ['🧢', '🍎'], s: 'יד, כפפה! רגל, מה?' },
    { a: '🚗', b: '🛣️', c: '⛵', d: '🌊', no: ['🏠', '🌳'], s: 'מכונית, כביש! סירה, מה?' },
    { a: '☀️', b: '🧢', c: '🌧️', d: '☂️', no: ['🍦', '⚽'], s: 'שמש, כובע! גשם, מה?' },
    { a: '🐄', b: '🥛', c: '🐔', d: '🥚', no: ['🍯', '🍎'], s: 'פרה, חלב! תרנגולת, מה?' },
    { a: '🧒', b: '🏠', c: '🐟', d: '🌊', no: ['🌳', '🚗'], s: 'ילד, בית! דג, מה?' },
    { a: '📖', b: '👀', c: '🎵', d: '👂', no: ['👃', '🦶'], s: 'ספר, עיניים! שיר, מה?' }
  ];

  const COLORS = ['red', 'blue', 'yellow', 'green', 'purple'];
  const FORMS = ['circ', 'sq', 'tri', 'star', 'heart'];

  /* ─── מחוללים ─── */

  /* רואים רק חלק מהתמונה */
  function qPeek(modes, count) {
    const e = draw('peek', ANY), mode = draw('pm' + modes.join(''), modes);
    const from = FACES.includes(e) ? FACES : STUFF;
    return Q({
      type: 'peek', mode, key: `pk:${mode}:${e}`, prompt: 'מי מתחבא כאן?', speech: 'מי מתחבא כאן?', hint: 'תסתכל על הצבע. תסתכל על הצורה.',
      answer: e, options: shuffle([e, ...take(from, count - 1, [e])]), visual: { t: 'peek', e, mode, at: [ri(0, 2), ri(0, 1)] }
    });
  }

  function qHunt(size) {
    const row = shuffle(draw('alike', ALIKE)), target = row[0], n = ri(3, size > 9 ? 5 : 4);
    const rest = row.slice(1);
    const cells = shuffle(range(1, size).map((_, i) => (i < n ? target : rest[i % rest.length])));
    return B({
      type: 'hunt', key: `hu:${target}:${cells.join('')}`, prompt: 'תמצא את כולם!', speech: 'תמצא את כל אלה!', hint: 'תעבור שורה אחרי שורה.', answer: target, hunt: { target, n, cells }
    });
  }

  function qSortBins(n) {
    const two = shuffle(draw('bins', BINS));
    const items = shuffle(two.reduce((a, b, i) => a.concat(take(b[2], Math.ceil(n / 2)).map(v => ({ s: 'emoji', v, bin: i }))), [])).slice(0, n);
    return B({
      type: 'sortBins', key: `bn:${two.map(b => b[0]).join()}:${items.map(x => x.v).join('')}`, prompt: 'שים כל דבר בסל שלו', speech: 'שים כל דבר בסל שלו.', hint: 'תסתכל על הסל.',
      answer: 'done', sort: { bins: two.map(b => ({ s: 'emoji', v: b[1], label: b[0] })), items }
    });
  }

  /* מיון לפי צבע או לפי צורה */
  function qSortShapes(n) {
    const by = draw('sby', ['c', 'f']), cs = take(COLORS, 2), fs = take(FORMS, 2);
    const items = range(1, n).map((_, i) => { const a = i % 2, b = ri(0, 1), f = by === 'f' ? a : b, c = by === 'f' ? b : a; return { s: 'cshape', v: `${fs[f]}:${cs[c]}`, bin: a }; });
    return B({
      type: 'sortShapes', key: `ss:${by}:${items.map(x => x.v).join()}`, prompt: 'שים כל דבר בסל שלו', speech: 'שים כל דבר בסל שלו.', hint: by === 'c' ? 'תסתכל על הצבע.' : 'תסתכל על הצורה.',
      answer: 'done', sort: { bins: [0, 1].map(i => ({ s: 'cshape', v: by === 'f' ? `${fs[i]}:gray` : `blob:${cs[i]}`, label: '' })), items: shuffle(items) }
    });
  }

  /* מי מצטרף לקבוצה */
  const GROUPS = ['animal', 'food', 'vehicle', 'clothes', 'fly', 'water'];
  function qJoinGroup(count) {
    const key = draw('jg', GROUPS), cat = TL.CATS.find(c => c.key === key);
    const four = take(cat.items.map(x => x.e), 4), a = four[3];
    const no = take(cat.odds.map(x => x.e), count - 1);
    return Q({
      type: 'joinGroup', key: `jg:${four.join('')}`, prompt: 'מי מצטרף לקבוצה?', speech: 'מי מצטרף לקבוצה?', hint: 'מה אותו דבר אצל שלושתם?', answer: a, options: shuffle([a, ...no]), visual: { t: 'club', items: four.slice(0, 3) }
    });
  }

  /* "מי לא עף?" - וגם "מי עף?", כדי שיהיה צריך להקשיב למילה "לא" */
  function qNot(count, notChance = 0.7) {
    const g = draw('asks', ASKS), not = Math.random() < notChance;
    const a = pick(not ? g.no : g.yes), others = take(not ? g.yes : g.no, count - 1);
    const text = not ? g.n : g.q;
    return Q({ type: 'not', mode: not ? 'not' : 'yes', key: `nt:${text}:${a}${others.slice().sort().join('')}`, listen: true, prompt: text, speech: text, hint: 'תקשיב טוב! ' + text, answer: a, options: shuffle([a, ...others]), visual: { t: 'ear' } });
  }

  function qSimon(len) {
    const seq = [ri(0, 3)];
    while (seq.length < len) { const x = ri(0, 3); if (x !== seq[seq.length - 1] || Math.random() < 0.15) seq.push(x); }
    return B({ type: 'simon', key: `sm:${seq.join('')}`, listen: len * 750 + 500, prompt: 'תסתכל, ותעשה כמוני', speech: 'תסתכל טוב! תעשה כמוני!', hint: 'הנה עוד פעם.', answer: seq.join(), simon: { seq } });
  }

  /* לוח של צורות וצבעים: בכל שורה אותה צורה, ובכל עמודה אותו צבע */
  function qMatrix(rows, cols) {
    const fs = take(FORMS, rows), cs = take(COLORS, cols), r = ri(0, rows - 1), c = ri(0, cols - 1), a = `${fs[r]}:${cs[c]}`;
    const other = (arr, x) => pick(arr.filter(y => y !== x));
    const opts = [a, `${other(fs, fs[r])}:${cs[c]}`, `${fs[r]}:${other(cs, cs[c])}`, `${other(fs, fs[r])}:${other(cs, cs[c])}`];
    return Q({ type: 'matrix', key: `mx:${fs.join()}:${cs.join()}:${r}${c}`, optStyle: 'cshape', prompt: 'מה חסר בלוח?', speech: 'מה חסר?', hint: 'תסתכל על הצבע. תסתכל על הצורה.', answer: a, options: shuffle(opts), visual: { t: 'matrix', fs, cs, r, c } });
  }

  /* השאלה אומרת של מי החוט. "לאן החוט מגיע?" לבד לא ברור: יש שלושה או ארבעה חוטים */
  const OWNER = { '🐶': 'הכלב', '🐱': 'החתול', '🐰': 'הארנב', '🐵': 'הקוף', '🐭': 'העכבר', '🐻': 'הדוב' };
  function qTangle(n) {
    const from = take(Object.keys(OWNER), n), to = take(['🍎', '🍌', '🧀', '🥕', '🍯', '🦴', '🐟'], n), perm = scramble(range(0, n - 1)), ask = ri(0, n - 1);
    return Q({ type: 'tangle', key: `tg:${from.join('')}${to.join('')}${perm.join('')}${ask}`, prompt: `לאן מגיע החוט של ${OWNER[from[ask]]}?`, speech: `לאן מגיע החוט של ${OWNER[from[ask]]}?`, hint: 'תעבור עם האצבע על החוט, לאט.', answer: to[perm[ask]], options: shuffle(to), visual: { t: 'tangle', from, to, perm, ask, seed: ri(1, 999) } });
  }

  function qCups(cups, swaps) {
    let at = ri(0, cups - 1);
    const start = at, moves = [];
    while (moves.length < swaps) {
      const [a, b] = take(range(0, cups - 1), 2);
      const last = moves[moves.length - 1];
      if (last && last.includes(a) && last.includes(b)) continue;
      moves.push([a, b]);
      if (a === at) at = b; else if (b === at) at = a;
    }
    // שהכדור באמת יזוז לפחות פעם אחת
    if (!moves.some(m => m.includes(start))) return qCups(cups, swaps);
    return B({ type: 'cups', key: `cp:${start}:${moves.join('|')}`, prompt: 'איפה הכדור?', speech: 'תסתכל טוב! איפה הכדור?', hint: 'הוא נשאר מתחת לכוס.', answer: at, cups: { n: cups, start, moves, end: at } });
  }

  /* מעתיקים ציור של משבצות. mirror: כמו במראה */
  function qCopy(size, n, mirror) {
    const color = pick(COLORS), cells = take(range(0, size * size - 1), n).sort((a, b) => a - b);
    const flip = i => Math.floor(i / size) * size + (size - 1 - i % size);
    const want = mirror ? cells.map(flip) : cells;
    if (mirror && cells.every(i => cells.includes(flip(i)))) return qCopy(size, n, mirror);
    return B({ type: mirror ? 'mirror' : 'copy', key: `cy:${!!mirror}:${size}:${cells.join()}`, prompt: mirror ? 'תצבע כמו במראה' : 'תצבע בדיוק אותו דבר', speech: mirror ? 'תצבע את הצד השני, כמו במראה.' : 'תצבע בדיוק אותו דבר.', hint: 'תעבור שורה אחרי שורה.', answer: want.join(), copy: { size, cells, want, color, mirror: !!mirror } });
  }

  function qChanged(n) {
    const items = take(ANY, n + 1), i = ri(0, n - 1), to = items.pop();
    return B({ type: 'changed', key: `ch:${items.join('')}:${i}:${to}`, prompt: 'מה השתנה?', speech: 'תסתכל טוב! עוד רגע משהו ישתנה.', hint: 'תסתכל טוב! מה השתנה?', answer: to, changed: { items, i, to } });
  }

  const LIGHT = ['🍎', '🍋', '🍐', '🧸', '⚽', '🎁', '📖', '👟', '🥁', '🧀', '🍍', '🎩'];
  function qHeavy(three) {
    const mode = draw('hv' + three, ['heavy', 'heavy', 'light']);
    const text = mode === 'heavy' ? 'מי הכי כבד?' : 'מי הכי קל?';
    const it = take(LIGHT, three ? 3 : 2); // מהכבד לקל
    const pairs = three ? shuffle([[it[0], it[1]], [it[1], it[2]]]) : [[it[0], it[1]]];
    return Q({ type: three ? 'heavy3' : 'heavy', mode, key: `hv:${mode}:${it.join('')}`, prompt: text, speech: text, hint: 'הצד הכבד יורד למטה.', answer: mode === 'heavy' ? it[0] : it[it.length - 1], options: shuffle(it), visual: { t: 'seesaws', pairs: pairs.map(p => ({ down: p[0], up: p[1], flip: Math.random() < 0.5 })) } });
  }

  /* "קודם משהו שאוכלים, ואז משהו שעף" */
  function qFirstThen(n) {
    const ws = take(WAYS, Math.min(5, n + 2)), tiles = ws.map(w => pick(w[1])), seq = tiles.slice(0, n);
    const speech = n === 2 ? `קודם ${ws[0][0]}, ואז ${ws[1][0]}.` : `קודם ${ws[0][0]}, ואז ${ws[1][0]}, ואז ${ws[2][0]}.`;
    return B({ type: 'firstThen', key: `ft:${ws.slice(0, n).map(w => w[0]).join()}:${tiles.join('')}`, listen: true, prompt: 'קודם... ואז...', speech, hint: 'לחץ על האוזן, ותקשיב שוב.', answer: seq.join(), visual: { t: 'ear' }, order: { style: 'emoji', seq, tiles: shuffle(tiles) } });
  }

  /* הרובוט הולך לכוכב, מסביב לסלעים. battery: קודם אוספים סוללה */
  function qRobot(w, h, rocks, battery) {
    for (;;) {
      const all = shuffle(range(0, w * h - 1)), start = all[0], goal = all[1], bat = battery ? all[2] : -1, rs = all.slice(3, 3 + rocks);
      const d1 = steps(w, h, start, battery ? bat : goal, rs), d2 = battery ? steps(w, h, bat, goal, rs) : 0;
      if (d1 < 2 || d2 < 0 || (battery && d2 < 2) || d1 + d2 > 9) continue;
      return B({ type: battery ? 'robot2' : 'robot', key: `rb:${start}:${goal}:${bat}:${rs.join()}`, prompt: battery ? 'קודם הסוללה, ואז הכוכב' : 'תעזור לרובוט להגיע לכוכב', speech: battery ? 'קודם הסוללה, ואז הכוכב!' : 'תעזור לרובוט להגיע לכוכב!', hint: 'בסלע אי אפשר לעבור.', answer: goal, robot: { w, h, start, goal, bat, rocks: rs } });
    }
  }
  /* אורך הדרך הקצרה ביותר, או 1- אם אין דרך */
  function steps(w, h, a, b, rocks) {
    const dist = {}; dist[a] = 0;
    const queue = [a];
    while (queue.length) {
      const x = queue.shift();
      if (x === b) return dist[x];
      const r = Math.floor(x / w), c = x % w;
      [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([i, j]) => {
        const y = i * w + j;
        if (i < 0 || j < 0 || i >= h || j >= w || rocks.includes(y) || dist[y] !== undefined) return;
        dist[y] = dist[x] + 1;
        queue.push(y);
      });
    }
    return -1;
  }

  function qPuzzle(rows, cols) {
    const e = draw('pz', FACES.concat(['🚗', '🚂', '🍓', '🍕', '🎂', '🌸', '🧸', '⛵']));
    return B({ type: 'puzzle', key: `pz:${rows}${cols}:${e}`, prompt: 'תסדר את הפאזל', speech: 'תסדר את הפאזל!', hint: 'תלחץ על שני חלקים, והם יתחלפו.', answer: e, puzzle: { e, rows, cols, from: scramble(range(0, rows * cols - 1)) } });
  }

  function qNotMe(count) {
    const rows = take(NOTS, count - 1), a = draw('plain', PLAIN_ANIMALS), others = rows.map(r => pick(r[1]));
    return Q({ type: 'notMe', key: `nm:${a}${others.slice().sort().join('')}`, listen: true, prompt: 'מי אני?', speech: rows.map(r => r[0]).join('. ') + '. מי אני?', hint: 'תקשיב טוב! ' + rows.map(r => r[0]).join('. ') + '.', answer: a, options: shuffle([a, ...others]), visual: { t: 'ear' } });
  }

  function qLike() {
    const p = draw('like', LIKE);
    return Q({ type: 'like', key: `lk:${p.a}${p.c}`, listen: true, prompt: 'מה הולך ביחד?', speech: p.s, hint: 'מה הולך ביחד?', answer: p.d, options: shuffle([p.d, ...p.no]), visual: { t: 'like', a: p.a, b: p.b, c: p.c } });
  }

  /* זיכרון שבו הזוג הוא שני חברים: כלב ועצם */
  function qFriends(n, open) {
    const ps = [];
    shuffle(TL.PAIRS).forEach(p => { if (ps.length < n && !ps.some(x => x.a.e === p.a.e || x.b.e === p.b.e)) ps.push(p); });
    const cards = shuffle(ps.reduce((a, p, i) => a.concat([{ k: i, s: 'emoji', v: p.a.e }, { k: i, s: 'emoji', v: p.b.e }]), []));
    return B({ type: 'friends', key: `fr:${ps.map(p => p.a.e).sort().join('')}`, prompt: 'תמצא מי הולך עם מי', speech: 'תמצא את הזוגות! מה הולך ביחד?', hint: 'תזכור מה ראית, ואיפה.', answer: n, memory: { cards, pairs: n, open } });
  }

  const M = rows => () => mix(rows);

  const MORE = levels([
    ['מִי מִתְחַבֵּא?', '🫣', 'מי מתחבא כאן? תסתכל על הצבע. תסתכל על הצורה.', M([[1, () => qPeek(['half', 'fence', 'hole'], 3)]])],
    ['תִּמְצָא אֶת כֻּלָּם', '🔎', 'תמצא את כל אלה! תעבור שורה אחרי שורה.', M([[3, () => qHunt(9)], [1, () => qPeek(['half', 'fence'], 4)]])],
    ['סַלִּים', '🧺', 'שים כל דבר בסל שלו. תסתכל על הסל.', M([[2, () => qSortBins(5)], [1, () => qSortShapes(5)], [1, () => qHunt(9)]])],
    ['מִי מִצְטָרֵף?', '🎪', 'מי מצטרף לקבוצה? מה אותו דבר אצל שלושתם?', M([[3, () => qJoinGroup(3)], [1, () => qSortBins(6)]])],
    ['תַּקְשִׁיב לְ"לֹא"', '🙅', q => 'תקשיב טוב! ' + q.speech, M([[4, () => qNot(3)], [1, () => qJoinGroup(4)]])],

    ['תַּעֲשֶׂה כָּמוֹנִי', '🎹', 'תסתכל טוב! תעשה כמוני!', M([[4, () => qSimon(ri(2, 3))], [1, () => qNot(4)]])],
    ['לוּחַ הַצּוּרוֹת', '🟦', 'מה חסר? תסתכל על הצבע. תסתכל על הצורה.', M([[3, () => qMatrix(2, 2)], [2, () => qMatrix(2, 3)], [1, () => qSimon(3)]])],
    ['לְאָן הַחוּט מַגִּיעַ?', '🧶', 'לאן החוט מגיע? תעבור עם האצבע על החוט, לאט.', M([[4, () => qTangle(3)], [1, () => qMatrix(2, 3)]])],
    ['אֵיפֹה הַכַּדּוּר?', '🥤', 'תסתכל טוב! איפה הכדור? הוא נשאר מתחת לכוס.', M([[3, () => qCups(3, ri(2, 3))], [1, () => qTangle(3)]])],
    ['מַעְתִּיקִים צִיּוּר', '🖍️', 'תצבע בדיוק אותו דבר. תעבור שורה אחרי שורה.', M([[3, () => qCopy(3, ri(3, 4))], [1, () => qCups(3, 3)]])],

    ['מָה הִשְׁתַּנָּה?', '🪄', 'תסתכל טוב! עוד רגע משהו ישתנה. מה השתנה?', M([[3, () => qChanged(4)], [1, () => qCopy(3, 4)]])],
    ['מִי כָּבֵד יוֹתֵר?', '🐘', talk, M([[3, () => qHeavy(false)], [1, () => qChanged(4)], [1, () => qPeek(['zoom', 'hole'], 4)]])],
    ['קֹדֶם וְאָז', '👣', q => 'תקשיב טוב! ' + q.speech, M([[4, () => qFirstThen(2)], [1, () => qHeavy(false)]])],
    ['הָרוֹבּוֹט וְהַכּוֹכָב', '🤖', 'תעזור לרובוט להגיע לכוכב! בסלע אי אפשר לעבור.', M([[3, () => qRobot(4, 3, 3)], [1, () => qFirstThen(2)]])],
    ['פָּאזֶל', '🧩', 'תסדר את הפאזל! תלחץ על שני חלקים, והם יתחלפו.', M([[3, () => qPuzzle(2, 2)], [1, () => qRobot(4, 3, 4)]])],

    ['צִיּוּר בַּמַּרְאָה', '🪞', 'תצבע את הצד השני, כמו במראה.', M([[3, () => qCopy(3, 3, true)], [1, () => qPuzzle(2, 3)]])],
    ['מִי אֲנִי?', '❓', q => 'תקשיב טוב! ' + q.speech, M([[3, () => qNotMe(ri(3, 4))], [1, () => qHeavy(true)], [1, () => qHunt(12)]])],
    ['אוֹתוֹ רַעְיוֹן', '💡', q => q.speech + ' מה הולך ביחד?', M([[3, qLike], [1, () => qNotMe(4)], [1, () => qMatrix(3, 3)]])],
    ['זִכָּרוֹן שֶׁל חֲבֵרִים', '🤝', 'תמצא את הזוגות! מה הולך ביחד? תזכור מה ראית, ואיפה.', M([[3, () => qFriends(ri(3, 4), true)], [1, qLike]])],
    ['אַלּוּף הָאַלּוּפִים', '👑', 'הכול בערבוב! בוא נראה מה אתה יודע.', M([
      [1, () => qSimon(4)], [1, () => qCups(3, 5)], [1, () => qChanged(6)], [1, () => qMatrix(3, 3)], [1, () => qRobot(4, 4, 4, true)], [1, () => qCopy(3, 4, true)], [1, () => qHeavy(true)],
      [1, () => qFirstThen(3)], [1, () => qPuzzle(2, 3)], [1, () => qFriends(5, true)], [1, () => qTangle(4)], [1, () => qNotMe(4)], [1, () => qHunt(12)]
    ])]
  ]);

  /* הסדר של כל המשחק: 13 הרמות הראשונות, ואז אלה שכאן. הקשות של thinking-levels.js
     (סדרות קשות, מה נעלם עם שש, זיכרון גדול, ואלוף החשיבה) מפוזרות ביניהן, מהקל לקשה */
  const old = TL.LEVELS.splice(0);
  TL.LEVELS.push(...old.slice(0, 13), ...MORE.slice(0, 7), old[13], ...MORE.slice(7, 11), old[15], ...MORE.slice(11, 15), old[14], ...MORE.slice(15, 19), old[16], MORE[19]);
  TL.LEVELS.forEach((L, i) => { L.id = i + 1; });

  return { MORE, ALIKE, ASKS, BINS, WAYS, NOTS, LIKE, COLORS, FORMS, steps };
})();

if (typeof module !== 'undefined') module.exports = ThinkingMore;
