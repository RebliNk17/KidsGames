/* בדיקת חמשת המשחקים החדשים: חשבון ראשון, צלילים, חשבון לכיתה א', ניקוד, והרמות של thinking-more.js.
 * לכל רמה מייצרים מאות תרגילים, ו"פותר" נפרד (SOLVE) מחשב מה התשובה לפי מה שהילד רואה
 * ושומע בלבד. אם המשחק חושב אחרת, או שיש שתי תשובות נכונות - הבדיקה נכשלת.
 * הרצה:  node tests/new-games.test.js [כמה תרגילים לכל רמה]
 */
const Kit = global.Kit = require('../js/kit.js');
const TL = global.ThinkingLevels = require('../js/thinking-levels.js');
const BASE = TL.LEVELS.slice();
const TM = require('../js/thinking-more.js');
const Count = require('../js/count-levels.js');
const Sounds = require('../js/sounds-levels.js');
const Grade1 = require('../js/grade1-levels.js');
const Nikud = require('../js/nikud-levels.js');

const N = Number(process.argv[2]) || 250;
let fails = 0;
const seenErr = {};
const err = msg => {
  fails++;
  const k = msg.replace(/[\d"{].*/, '');
  seenErr[k] = (seenErr[k] || 0) + 1;
  if (seenErr[k] <= 3) console.error('  ✗ ' + msg);
};
const sum = a => a.reduce((x, y) => x + y, 0);
const same = (a, b) => a.slice().sort().join() === b.slice().sort().join();
const uniq = a => new Set(a.map(String)).size === a.length;
/* המספרים שבמשפט. בשמות של קפיצות ועצמים 1 ו-2 נאמרים במילים */
const nums = t => (t.replace(/(^|\s)(שתי|שתיים|שני)(?=[\s.,!?]|$)/g, ' 2').replace(/(^|\s)(אחת|אחד)(?=[\s.,!?]|$)/g, ' 1').match(/\d+/g) || []).map(Number);
const val = t => t.reduce((s, x, i) => (i === 0 ? Number(x) : t[i - 1] === '+' ? s + Number(x) : t[i - 1] === '−' ? s - Number(x) : s), 0);

/* ─── כל משוואה שנאמרת או נכתבת חייבת להיות נכונה ─── */
function equations(text) {
  const bad = [];
  text.replace(/(\d+)((?: (?:ועוד|פחות) \d+)+) זה (\d+)/g, (all, a, rest, n) => {
    let s = Number(a);
    rest.replace(/(ועוד|פחות) (\d+)/g, (_, op, b) => { s += op === 'ועוד' ? Number(b) : -Number(b); });
    if (s !== Number(n)) bad.push(all);
  });
  return bad;
}

/* ─── ניקוד: איך קוראים טקסט מנוקד. נכתב מחדש כאן, בלי להסתמך על המשחק ─── */
const LETTER = { א: 'q', ע: 'q', ב: 'v', ג: 'g', ד: 'd', ה: 'h', ו: 'v', ז: 'z', ח: 'x', ט: 't', י: 'y', כ: 'x', ך: 'x', ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', פ: 'f', ף: 'f', צ: 'c', ץ: 'c', ק: 'k', ר: 'r', ש: 'j', ת: 't' };
const HARD = { ב: 'b', כ: 'k', פ: 'p' };
const VOWEL = { '\u05B8': 'a', '\u05B7': 'a', '\u05B2': 'a', '\u05B4': 'i', '\u05B9': 'o', '\u05B6': 'e', '\u05B5': 'e', '\u05B1': 'e', '\u05BB': 'u', '\u05B0': '', '\u05B3': 'o' };
function read(text) {
  let out = '', prev = null;
  const parts = text.normalize('NFD').match(/[א-ת][\u05B0-\u05C2]*/g) || [];
  parts.forEach((p, i) => {
    const l = p[0], marks = p.slice(1), dot = marks.includes('\u05BC'), v = marks.replace(/[\u05BC\u05C1\u05C2]/g, '');
    const vowel = v ? VOWEL[v[0]] : null;
    if (l === 'ו' && dot && !v) { out += 'u'; prev = null; return; }
    if (l === 'ו' && v === '\u05B9' && prev !== null) { out += 'o'; prev = null; return; }
    if (l === 'י' && !marks && prev !== null) return;                     // חיריק מלא, צירי מלא
    if (l === 'ה' && !marks && i === parts.length - 1) return;             // ה' שקטה בסוף
    const c = marks.includes('\u05C2') ? 's' : dot && HARD[l] ? HARD[l] : LETTER[l];
    out += c + (vowel || '');
    prev = vowel === null ? '' : vowel;
  });
  return out;
}
const bareWord = t => t.replace(/[\u05B0-\u05C2]/g, '');
const hasDagesh = t => (t.normalize('NFD').match(/[א-ת][\u05B0-\u05C2]*/g) || []).some(p => p.includes('\u05BC') && !(p[0] === 'ו' && !/[\u05B0-\u05BB]/.test(p)));
const SIGN = { קמץ: '\u05B8', פתח: '\u05B7', חיריק: '\u05B4', חולם: '\u05B9', שווא: '\u05B0', סגול: '\u05B6', צירי: '\u05B5', קובוץ: '\u05BB' };
const hasSign = (t, name) => (name === 'שורוק' ? /ו\u05BC(?![\u05B0-\u05BB])/.test(t) : t.includes(SIGN[name]));
const W = {};
Nikud.WORDS.forEach(w => { (W[w.t] = W[w.t] || []).push(w); });
/* באיזו רמה מותר להופיע כל סימן (לפי מה שהוא כבר למד) */
const SINCE = [[/\u05BC/, 6, 'דגש'], [/[\u05B5\u05B6]/, 16, 'צירי או סגול'], [/\u05BB/, 21, 'קובוץ'], [/[\u05C1\u05C2]/, 26, 'שין'], [/[\u05B1-\u05B3]/, 31, 'חטף']];

/* ─── צלילים ─── */
const FX = {};
[].concat(Sounds.ANIMALS, Sounds.NOISES, Sounds.WILD, Sounds.MUSIC, Sounds.RIDES, Sounds.HOME).forEach(x => { FX[x.fx] = x; });
const NAME = {};
Sounds.PICS.concat(...Sounds.CLOSE).forEach(p => { NAME[p.n] = p.e; });
const FAMILY = ['אע', 'בו', 'טת', 'כח', 'כק', 'סש'];
const soundsLike = (a, b) => a === b || FAMILY.some(f => f.includes(a) && f.includes(b));
const fxIn = s => (s.match(/\{([a-z0-9]+)\|/g) || []).map(x => x.slice(1, -1));

/* ─── חשיבה ─── */
function walk(R, from, to) {
  const seen = new Set([from]);
  let edge = [from];
  while (edge.length && !seen.has(to)) {
    const next = [];
    edge.forEach(x => [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
      const r = Math.floor(x / R.w) + dr, c = x % R.w + dc, y = r * R.w + c;
      if (r >= 0 && c >= 0 && r < R.h && c < R.w && !R.rocks.includes(y) && !seen.has(y)) { seen.add(y); next.push(y); }
    }));
    edge = next;
  }
  return seen.has(to);
}

/* כל פונקציה מחזירה את התשובה הנכונה, או true/false אם זה תרגיל שבונים. undefined = אין מה לפתור */
const near = q => { // סדרה עם מספר חסר: הפרש קבוע
  const s = q.visual.seq.map(x => (x === null ? q.answer : x)), d = s[1] - s[0];
  return s.every((x, i) => i === 0 || x - s[i - 1] === d) && d !== 0 ? q.answer : NaN;
};
const tokensOk = q => { const t = q.tokens.map(x => (x === '?' ? q.answer : x)), k = t.indexOf('='); return val(t.slice(0, k)) === Number(t[k + 1]) ? q.answer : NaN; };
const ordered = (seq, up) => seq.every((x, i) => i === 0 || (up ? Number(seq[i - 1]) < Number(x) : Number(seq[i - 1]) > Number(x)));
const objs = q => q.visual.n;

const SOLVE = {
  count: {
    count: objs, dice: objs, fingers: objs, beats: objs, flash: objs, same: objs, frameCount: objs,
    only: q => q.visual.items.filter(e => e === q.visual.e).length,
    find: q => Number(q.speech.match(/\d+/)[0]),
    give: q => q.give.n === nums(q.speech)[0] && q.give.n === q.answer && q.give.tray >= q.give.n && q.give.tray <= 10,
    tower: q => q.tower.n === nums(q.speech)[0] && q.tower.n <= 10,
    match: q => q.match.left.length >= 3 && uniq(q.match.left.map(x => x.k)) && same(q.match.left.map(x => x.k), q.match.right.map(x => x.k)) && q.match.right.every(x => x.v === x.k),
    pop: q => ordered(q.pop.seq, true) && same(q.pop.seq, q.pop.tiles),
    rocket: q => q.pop.seq.every((x, i) => x === q.answer - i) && q.pop.seq[q.pop.seq.length - 1] === 1 && same(q.pop.seq, q.pop.tiles),
    missing: near, dots: q => !!q.dots.pic,
    more: q => Math[q.speech.includes('יותר') ? 'max' : 'min'](...q.options),
    bigger: q => Math[q.speech.includes('גדול') ? 'max' : 'min'](...q.options),
    length: q => String(Math[/ארוך|גבוה/.test(q.speech) ? 'max' : 'min'](...q.options.map(Number))),
    heights: q => ordered(q.order.seq, q.speech.includes('מהנמוך')) && same(q.order.seq, q.order.tiles) && q.order.seq.join() !== q.order.tiles.join(),
    equal: q => (q.visual.a.n === q.visual.b.n ? 'yes' : 'no'),
    enough: q => (q.visual.b.n >= q.visual.a.n ? 'yes' : 'no'),
    plusOne: q => q.visual.a + q.visual.b, minusOne: q => q.visual.n - q.visual.b, take: q => q.visual.n - q.visual.b,
    join: q => sum(q.visual.groups.map(g => g.n)),
    jump: q => { const L = q.line, n = nums(q.speech)[0]; return L.to >= L.min && L.to <= L.max && L.to === L.from + (q.speech.includes('אחורה') ? -n : n); },
    frame: q => q.visual.size - q.visual.n
  },
  grade1: {
    next: near, skip2: near, skip3: near, skip5: near, skip10: near,
    hidden: q => (q.visual.n === nums(q.speech)[0] && q.visual.n - q.visual.k >= 2 && q.aid.ns[0] === q.visual.n - q.visual.k && q.aid.total === q.visual.n ? nums(q.speech)[0] - nums(q.strategy)[0] : NaN),
    share: q => (q.visual.kids >= 3 && q.visual.kids <= 4 ? q.visual.n / q.visual.kids : NaN),
    fill: tokensOk, add: tokensOk, sub: tokensOk, double: tokensOk, missAdd: tokensOk, missSub: tokensOk, three: tokensOk, tenMore: tokensOk, tens: tokensOk, family: tokensOk,
    sign: q => (q.visual.a > q.visual.b ? '>' : q.visual.a < q.visual.b ? '<' : '='),
    order: q => ordered(q.order.seq, q.speech.includes('מהקטן')) && same(q.order.seq, q.order.tiles),
    house: q => q.visual.total - q.visual.a,
    taleadd: q => sum(q.aid.groups.map(g => g.n)), talesub: q => q.aid.n - q.aid.b,
    even: q => (Number(q.speech.match(/\d+/)[0]) % 2 ? 'odd' : 'even'),
    pairs: q => { const c = q.sumPairs.cards; return c.length % 2 === 0 && c.every(x => c.filter(y => y === x).length === c.filter(y => y === q.sumPairs.target - x).length); },
    sameAs: q => { const ok = q.options.filter(o => val(o.replace('-', '−').split(' ')) === q.visual.n); return ok.length === 1 ? ok[0] : ok; },
    teen: q => (sum(q.visual.parts) === val(q.tokens.slice(0, 3).map(x => (x === '?' ? q.answer : x))) ? tokensOk(q) : NaN), blocks: q => sum(q.visual.parts),
    hearNum: q => Number(q.speech.match(/\d+/)[0]),
    ruler: q => { const n = nums(q.speech), v = q.visual; return v.from === n[0] && v.to >= v.lo && v.to <= v.hi ? n[0] + (q.speech.includes('אחורה') ? -n[1] : n[1]) : NaN; },
    sides: q => ({ tri: 3, sq: 4, rect: 4, pent: 5, hex: 6 }[q.visual.s]),
    shape: q => (q.speech.includes('מלבן') && q.options.includes('sq') ? null : { ריבוע: 'sq', משולש: 'tri', מלבן: 'rect', עיגול: 'circ', מחומש: 'pent', משושה: 'hex' }[q.speech.match(/[א-ת]+(?=\?)/)[0]]),
    clock: q => `${Math.floor(q.visual.m / 60) || 12}:${String(q.visual.m % 60).padStart(2, '0')}`,
    clockFind: q => { const [h, m] = q.visual.text.split(':').map(Number); return String(h * 60 + m); },
    money: q => sum(q.visual.coins),
    pay: q => { const c = q.pay.coins, can = n => n === 0 || c.some(x => x <= n && can(n - x)); return can(q.pay.n) && q.pay.n === q.answer; },
    balance: q => { const f = side => sum(q.visual[side].map(x => (x === null ? q.answer : x))); return f('left') === f('right') ? q.answer : NaN; },
    machine: q => { const op = q.visual.op, k = Number(op.slice(1)), f = x => (op[0] === '+' ? x + k : x - k); return q.visual.y === null ? f(q.visual.x) : f(q.answer) === q.visual.y ? q.answer : NaN; },
    makeNum: q => q.tens.n === Number(q.speech.match(/\d+/)[0]) && q.tens.n < 100,
    hundred: q => q.visual.n,
    halfShape: q => { const ok = q.options.filter(o => /:50$/.test(o)); return ok.length === 1 ? ok[0] : ok; },
    half: q => q.visual.n / 2,
    groups: q => q.visual.k * q.visual.each,
    trueMath: q => (val(q.tokens.slice(0, 3)) === q.tokens[4] ? 'yes' : 'no'),
    twoStep: q => sum(q.visual.parts.map(x => Number(String(x).replace('−', '-')))),
    numRiddle: q => {
      const n = (q.speech.match(/\d+/g) || []).map(Number), t = q.speech;
      if (/אחרי/.test(t)) return n[1] - n[0] === 2 ? n[0] + 1 : NaN;
      if (/אני ועוד אני/.test(t)) return n[0] / 2;
      if (/אם תוסיף לי/.test(t)) return n[1] - n[0];
      if (/אם תוריד ממני/.test(t)) return n[1] + n[0];
      return undefined;
    },
    graph: q => {
      const b = q.visual.bars, ns = b.map(x => x.n);
      if (q.mode === 'most' || q.mode === 'least') return b[ns.indexOf(Math[q.mode === 'most' ? 'max' : 'min'](...ns))].e;
      return sum(b.filter(x => q.prompt.includes(x.e)).map(x => x.n));
    }
  },
  nikud: {
    hear: q => { const s = q.speech.match(/\{(\w+)\}/)[1], ok = q.options.filter(o => read(o) === s); return ok.length === 1 ? ok[0] : ok; },
    twins: q => SOLVE.nikud.hear(q),
    sign: q => { const n = q.speech.match(/[א-ת]+(?=\?)/)[0], ok = q.options.filter(o => hasSign(o, n)); return ok.length === 1 ? ok[0] : ok; },
    dagesh: q => { const ok = q.options.filter(hasDagesh); return ok.length === 1 ? ok[0] : ok; },
    sort: q => q.sort.items.every(x => (hasDagesh(x.v) ? 0 : 1) === x.bin) && new Set(q.sort.items.map(x => x.bin)).size === 2,
    same: q => { const ok = q.options.filter(o => read(o) === read(q.visual.text)); return ok.length === 1 ? ok[0] : ok; },
    recall: q => { const s = q.speech.match(/\{(\w+)\}/g).map(x => x.slice(1, -1)); return q.order.seq.map(read).join() === s.join() && uniq(q.order.tiles.map(read)) && q.order.seq.every(x => q.order.tiles.includes(x)); },
    read: q => { const w = W[q.visual.syl.join('')]; return w && w[0].e; },
    write: q => { const ok = q.options.filter(o => (W[o] || []).some(w => w.e === q.visual.e)); return ok.length === 1 && uniq(q.options.map(read)) ? ok[0] : ok; },
    rightNikud: q => (uniq(q.options.map(read)) && new Set(q.options.map(bareWord)).size === 1 && W[q.answer] ? q.answer : NaN),
    homo: q => { // או שקוראים מילה ומוצאים ציור, או להפך. בשני הכיוונים שתי המילים נבדלות רק בניקוד
      const all = [].concat(...Nikud.HOMO), of = t => all.find(w => w.t === t);
      const w = q.optStyle === 'emoji' ? of(q.visual.text || q.visual.syl.join('')) : all.find(x => x.e === q.visual.e && q.options.includes(x.t));
      const ws = q.optStyle === 'emoji' ? q.options.map(e => all.find(x => x.e === e && bareWord(x.t) === bareWord(w.t))) : q.options.map(of);
      return uniq(ws.map(x => read(x.t))) && new Set(ws.map(x => bareWord(x.t))).size === 1 ? (q.optStyle === 'emoji' ? w.e : w.t) : NaN;
    },
    place: q => { const with_ = m => q.visual.text.replace(q.answer, m), all = q.options.map(m => read(with_(m))); return uniq(all) && q.visual.text.includes(q.answer) ? q.answer : NaN; },
    dageshWord: q => { const ok = q.options.filter(o => W[o]); return ok.length === 1 && uniq(q.options.map(read)) ? ok[0] : ok; },
    start: q => { const s = read(q.visual.text), ok = q.options.filter(e => Nikud.WORDS.some(w => w.e === e && q.speech.includes(w.n) && read(w.first) === s)); return ok.length === 1 ? ok[0] : ok; },
    word: q => q.order.seq.join('') === q.answer && q.order.seq.every(x => q.order.tiles.includes(x)) && (W[q.answer] || []).some(w => w.e === q.visual.e),
    memory: q => { const c = q.memory.cards; return c.length === q.memory.pairs * 2 && c.every(x => c.filter(y => y.k === x.k).length === 2); },
    true: q => (q.visual.syl ? (W[q.visual.syl.join('')].some(w => w.e === q.visual.e) ? 'yes' : 'no') : undefined)
  },
  sounds: {
    hear: q => { const x = FX[fxIn(q.speech)[0]]; if (q.options.some(e => e !== x.e && Sounds.ALIKE.some(g => g.includes(e) && g.includes(x.e)))) return NaN; return x.e; },
    who: q => Object.keys(FX).map(k => FX[k]).find(x => q.speech === `מי עושה ${x.s}?`).e,
    where: q => NAME[q.speech.replace('איפה יש ', '').replace('?', '')], close: q => SOLVE.sounds.where(q),
    sameLetter: q => q.visual.text, letter: q => q.speech.match(/\{אות (.)\}/)[1],
    drum: q => q.drum.n >= 1 && q.drum.n <= 5 && q.speech.includes(q.drum.word),
    recall: q => { const f = fxIn(q.speech).map(k => FX[k].e); return (!f.length || f.join() === q.order.seq.join()) && uniq(q.order.tiles) && q.order.seq.every(x => q.order.tiles.includes(x)); },
    memory: q => SOLVE.nikud.memory(q),
    robot: q => { const s = q.speech.match(/\{(\w+)\}/g).map(x => x.slice(1, -1)); return s.join() === q.word.syl.join() ? q.word.e : NaN; },
    rhyme: q => { const names = q.speech.split('? ')[1].replace('.', '').split(', '); return names[q.options.indexOf(q.answer)] === q.pair[1] && uniq(names) ? q.answer : NaN; },
    sameStart: q => { const ok = q.options.filter((_, i) => q.opts[i][0] === q.words[0][0]); return ok.length === 1 && q.opts.filter(o => soundsLike(o[0], q.words[0][0])).length === 1 ? ok[0] : ok; },
    startsWith: q => { const l = q.visual.text, ok = q.options.filter((_, i) => q.opts[i][0] === l); return ok.length === 1 && q.opts.filter(o => soundsLike(o[0], l)).length === 1 ? ok[0] : ok; },
    firstLetter: q => { const w = q.speech.match(/המילה ([א-ת]+)/)[1]; return q.options.filter(o => soundsLike(o, w[0])).length === 1 ? w[0] : NaN; },
    trace: q => q.speech.includes(`{אות ${q.trace.ch}}`)
  },
  thinking: {
    peek: q => q.visual.e,
    hunt: q => q.hunt.cells.filter(e => e === q.hunt.target).length === q.hunt.n && q.hunt.n >= 3,
    sortBins: q => q.sort.items.every(x => TM.BINS.some(b => b.some(g => g[1] === q.sort.bins[x.bin].v && g[2].includes(x.v)))) && new Set(q.sort.items.map(x => x.bin)).size === 2,
    sortShapes: q => q.sort.items.every(x => { const [f, c] = x.v.split(':'), [bf, bc] = q.sort.bins[x.bin].v.split(':'); return bf === 'blob' ? bc === c : bf === f; }),
    joinGroup: q => { const c = TL.CATS.find(k => q.visual.items.every(e => k.items.some(x => x.e === e)) && k.items.some(x => x.e === q.answer) && q.options.every(o => o === q.answer || !k.items.some(x => x.e === o))); return c && q.answer; },
    not: q => { const a = TM.ASKS.find(x => x.q === q.speech || x.n === q.speech), right = a.n === q.speech ? a.no : a.yes, ok = q.options.filter(o => right.includes(o)); return ok.length === 1 ? ok[0] : ok; },
    simon: q => q.simon.seq.length >= 2 && q.simon.seq.length <= 4 && q.simon.seq.every(x => x >= 0 && x <= 3),
    matrix: q => `${q.visual.fs[q.visual.r]}:${q.visual.cs[q.visual.c]}`,
    tangle: q => (same(q.visual.perm, q.visual.perm.map((_, i) => i)) ? q.visual.to[q.visual.perm[q.visual.ask]] : NaN),
    cups: q => { let at = q.cups.start; q.cups.moves.forEach(([a, b]) => { at = a === at ? b : b === at ? a : at; }); return at === q.cups.end; },
    copy: q => q.copy.want.join() === q.copy.cells.join(),
    mirror: q => q.copy.want.every((x, i) => { const c = q.copy.cells[i], s = q.copy.size; return Math.floor(x / s) === Math.floor(c / s) && x % s === s - 1 - c % s; }) && !same(q.copy.want, q.copy.cells),
    changed: q => !q.changed.items.includes(q.changed.to) && q.changed.to === q.answer,
    heavy: q => { const p = q.visual.pairs, all = Kit.shuffle([].concat(...p.map(x => [x.down, x.up]))); return all.find(e => (/כבד/.test(q.speech) ? !p.some(x => x.up === e) : !p.some(x => x.down === e))); },
    heavy3: q => SOLVE.thinking.heavy(q),
    firstThen: q => { const says = q.speech.match(/(?:קודם|ואז) ([^,.]+)/g).map(x => x.replace(/^\S+ /, '')), group = e => TM.WAYS.find(w => w[1].includes(e))[0]; return q.order.seq.map(group).join() === says.join() && uniq(q.order.tiles.map(group)); },
    robot: q => { const R = q.robot, stops = [R.start].concat(R.bat < 0 ? [] : R.bat, R.goal); return uniq(stops.concat(R.rocks)) && stops.every((x, i) => i === 0 || walk(R, stops[i - 1], x)); },
    robot2: q => SOLVE.thinking.robot(q) && q.robot.bat >= 0,
    puzzle: q => same(q.puzzle.from, q.puzzle.from.map((_, i) => i)) && q.puzzle.from.some((x, i) => x !== i),
    notMe: q => { const said = q.speech.split('. ').slice(0, -1), out = e => said.some(s => TM.NOTS.find(n => n[0] === s)[1].includes(e)), ok = q.options.filter(o => !out(o)); return ok.length === 1 ? ok[0] : ok; },
    like: q => { const p = TM.LIKE.find(x => x.a === q.visual.a && x.c === q.visual.c); return p.d; },
    friends: q => { const c = q.memory.cards; return c.length === q.memory.pairs * 2 && c.every(x => c.filter(y => y.k === x.k).length === 2) && uniq(c.map(x => x.v)); }
  }
};

/* ─── מה נכון לכל תרגיל, בלי קשר לסוג שלו ─── */
function general(at, q) {
  if (!['pick', 'build'].includes(q.kind)) err(`${at}: kind לא מוכר ${q.kind}`);
  ['speech', 'hint', 'prompt', 'key'].forEach(k => { if (typeof q[k] !== 'string' || !q[k].trim()) err(`${at}: חסר ${k}`); });
  const json = JSON.stringify(q);
  if (/undefined|NaN|\[object/.test(json)) err(`${at}: ערך שבור ${json.slice(0, 160)}`);
  if (q.prompt.length > 32) err(`${at}: כותרת ארוכה מדי: ${q.prompt}`);
  if (q.kind === 'pick') {
    const o = q.options.map(String);
    if (o.length < 2 || o.length > 6) err(`${at}: ${o.length} תשובות`);
    if (!uniq(o)) err(`${at}: תשובה כפולה ${o}`);
    if (!o.includes(String(q.answer))) err(`${at}: התשובה ${q.answer} לא בין האפשרויות ${o}`);
    if (o.some(x => /^-\d/.test(x))) err(`${at}: מספר שלילי ${o}`);
    if (!q.revealSpeech) err(`${at}: אין מה לומר כשחושפים את התשובה`);
  }
  if (q.pad && Number(q.pad.answer) !== Number(q.answer)) err(`${at}: מקלדת עם תשובה אחרת`);
  if (q.type !== 'trueMath') ['speech', 'sayRight', 'hint', 'strategy', 'revealSpeech'].forEach(k => { if (q[k]) equations(q[k]).forEach(e => err(`${at}: משוואה לא נכונה ב-${k}: ${e}`)); });
  // העזרה לא אומרת את התשובה עצמה
  if (q.type !== 'trueMath') ['strategy', 'hint'].forEach(k => { if (q[k] && new RegExp(`זה ${q.answer}(\\D|$)`).test(q[k])) err(`${at}: ה-${k} אומר את התשובה: ${q[k]}`); });
  // "3 ועוד 4. כמה זה?" בדיבור = התשובה
  const m = q.speech.match(/^(\d+)((?: (?:ועוד|פחות) \d+)+)\. כמה/);
  if (m) { let s = Number(m[1]); m[2].replace(/(ועוד|פחות) (\d+)/g, (_, op, b) => { s += op === 'ועוד' ? Number(b) : -Number(b); }); if (s !== q.answer) err(`${at}: נאמר "${q.speech}" והתשובה ${q.answer}`); }
}

const GAMES = {
  count: { name: 'חשבון ראשון', levels: Count.LEVELS, n: 40, max: 10 },
  sounds: { name: 'צלילים', levels: Sounds.LEVELS, n: 38 },
  grade1: { name: "כיתה א'", levels: Grade1.LEVELS, n: 60, max: 100 },
  nikud: { name: 'ניקוד', levels: Nikud.LEVELS, n: 50 },
  thinking: { name: 'חשיבה', levels: TL.LEVELS.filter(L => TM.MORE.includes(L)), n: 20 }
};

Object.keys(GAMES).forEach(key => {
  const G = GAMES[key], types = new Set(), names = new Set(), few = [];
  if (G.levels.length !== G.n) err(`${G.name}: ${G.levels.length} רמות במקום ${G.n}`);
  const window = [];
  G.levels.forEach((L, i) => {
    const id = L.id;
    if (key !== 'thinking' && id !== i + 1) err(`${G.name}: רמה ${i + 1} עם מספר ${id}`);
    if (!L.name || !L.icon) err(`${G.name} רמה ${id}: חסר שם או אייקון`);
    if (names.has(L.name) || names.has(L.icon)) err(`${G.name}: שתי רמות בשם "${L.name}" או עם המדבקה ${L.icon}`);
    names.add(L.name).add(L.icon);
    for (let j = 0; j < 20; j++) { const d = L.demo(), t = typeof L.explain === 'function' ? L.explain(d) : L.explain; if (!t || /undefined|NaN/.test(t)) err(`${G.name} רמה ${id}: הסבר שבור`); }
    const keys = new Set(), mine = new Set();
    for (let j = 0; j < N; j++) {
      const q = L.gen(), at = `${G.name} רמה ${id} ${q.type}`;
      general(at, q);
      keys.add(q.key); mine.add(q.type); types.add(q.type);
      if (G.max && typeof q.answer === 'number' && (q.answer > G.max || q.answer < 0)) err(`${at}: תשובה מחוץ לתחום: ${q.answer}`);
      const f = SOLVE[key][q.type];
      if (!f) { if (!['phrase', 'sentence', 'tell', 'riddle', 'tale'].includes(q.type)) err(`${at}: אין לסוג הזה פותר בבדיקה`); continue; }
      let r;
      try { r = f(q); } catch (e) { err(`${at}: הפותר נכשל (${e.message}) ${JSON.stringify(q).slice(0, 200)}`); continue; }
      if (r === undefined && q.type !== 'true') err(`${at}: לא הצלחתי לפתור: ${q.speech}`);
      if (q.kind === 'pick' || typeof r !== 'boolean') { if (r !== undefined && String(r) !== String(q.answer)) err(`${at}: לפי מה שרואים התשובה היא ${r}, ובמשחק ${q.answer} ← ${q.speech} ${JSON.stringify(q.options)}`); }
      else if (!r) err(`${at}: תרגיל לא תקין ${JSON.stringify(q).slice(0, 260)}`);
      if (key === 'nikud') {
        const c = Object.assign({}, q);
        ['speech', 'hint', 'sayRight', 'strategy', 'revealSpeech', 'word', 'key'].forEach(k => delete c[k]);
        const shown = JSON.stringify(c);
        SINCE.forEach(([re, from, n]) => { if (id < from && re.test(shown)) err(`${at}: מופיע ${n} לפני רמה ${from}`); });
        if (q.type === 'read' && q.speech.includes(Nikud.WORDS.find(w => w.t === q.visual.syl.join('')).n)) err(`${at}: המילה נאמרת לפני שקראו אותה`);
      }
    }
    if (keys.size < 6) few.push(`${id}(${keys.size})`);
    window.push(mine);
  });
  if (few.length) err(`${G.name}: מעט מדי תרגילים שונים ברמות ${few.join(', ')}`);
  // בכל חלון של חמש רמות יש מגוון
  window.forEach((_, i) => { if (i >= 4) { const t = new Set([].concat(...window.slice(i - 4, i + 1).map(s => [...s]))); if (t.size < 3) err(`${G.name} רמות ${i - 3}-${i + 1}: רק ${t.size} סוגי תרגילים`); } });
  console.log(`  ${G.name}: ${G.levels.length} רמות, ${types.size} סוגי תרגילים`);
});

/* ─── משחק החשיבה הוא שני קבצים שהשתלבו: כל רמה פעם אחת, במספר של המקום שלה ─── */
if (TL.LEVELS.length !== 37 || new Set(TL.LEVELS).size !== 37 || BASE.concat(TM.MORE).some(L => !TL.LEVELS.includes(L))) err(`חשיבה: חסרה או כפולה רמה (${TL.LEVELS.length})`);
TL.LEVELS.forEach((L, i) => { if (L.id !== i + 1) err(`חשיבה: רמה ${i + 1} עם מספר ${L.id}`); });

/* ─── המילים עצמן ─── */
Nikud.WORDS.forEach(w => {
  if (read(w.t) !== w.syl.map(read).join('') && !/יּ/.test(w.t)) err(`ניקוד: ההברות של ${w.t} לא מתחברות למילה`);
  // בכתיב המנוקד חסרות לפעמים אותיות שיש בכתיב הרגיל (דֹּב/דוב), אבל אף פעם אין בו אות אחרת
  let i = 0;
  bareWord(w.t).split('').forEach(ch => { while (i < w.n.length && w.n[i] !== ch) i++; i++; });
  if (i > w.n.length) err(`ניקוד: ${w.t} לא מתאים למילה ${w.n}`);
});

if (fails) { console.error(`✗ ${fails} שגיאות`); process.exit(1); }
console.log('✓ כל התרגילים במשחקים החדשים נכונים');
