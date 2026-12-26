/* בדיקת הקול והתמונות: כל משפט שמישהו מהמשחקים אומר מוקלט במלואו, וכל אמוג'י שמופיע על
 * המסך יש לו תמונה באתר.
 * הרצה:  node tests/voice.test.js [כמה תרגילים לכל רמה]
 */
const fs = require('fs'), path = require('path');
const V = require('../js/voice.js'), INDEX = require('../js/voice-index.js');
const ART = new Set(require('../js/art-index.js'));
const { collect, games } = require('../tools/voice/corpus.js');
const N = Number(process.argv[2]) || 120;

let fails = 0;
const shown = {};
const err = (kind, msg) => { fails++; shown[kind] = (shown[kind] || 0) + 1; if (shown[kind] <= 6) console.error(`  ✗ ${kind}: ${msg}`); };
const eq = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) err(what, `קיבלנו ${JSON.stringify(a)} במקום ${JSON.stringify(b)}`); };

/* ─── ההקלטות עצמן: כל אחת יושבת בתוך הקובץ שלה ─── */
const sizes = INDEX.packs.map(p => fs.statSync(path.join(__dirname, '../audio', p)).size);
Object.keys(INDEX.clips).forEach(k => {
  const [p, off, len, ms] = INDEX.clips[k];
  if (!(p in sizes) || off < 0 || len < 200 || off + len > sizes[p]) err('הקלטה מחוץ לקובץ', k);
  if (!(ms > 60 && ms < 12000)) err('אורך לא סביר', `${k} ${ms}`);
});

/* ─── כל מה שנאמר מוקלט, כולל התוספות שבסוגריים מרובעים ─── */
const rows = collect(N);
rows.forEach(r => {
  if (!V.fit(r.text).plan.ok) err('לא מוקלט', `${r.game} רמה ${r.levels.join(',')}: ${r.text}`);
  else if (!V.has(r.text.replace(/[\[\]]/g, ''))) err('תוספת לא מוקלטת', `${r.game} רמה ${r.levels.join(',')}: ${r.text}`);
});

/* ─── צלילי המשחק ─── */
(fs.readFileSync(path.join(__dirname, '../js/sounds.js'), 'utf8').match(/recorded\('(\w+)'/g) || []).map(x => x.slice(10, -1)).forEach(n => {
  if (!Object.keys(V.CLIPS).some(k => k === `{${n}}` || (n === 'good' && /^\{good\d\}$/.test(k)))) err('אין צליל', n);
});

/* ─── כל אמוג'י שמופיע במשחק הוא תמונה ─── */
const EMOJI = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\u{FE0F}|[\u{1F3FB}-\u{1F3FF}])?(?:\u{200D}\p{Extended_Pictographic}\u{FE0F}?)*)/gu;
const code = s => Array.from(s).map(c => c.codePointAt(0).toString(16)).filter(h => h !== 'fe0f').join('-');
const TEXT = new Set(['2b1b', '2b1c', 'a9', 'ae']); // סימנים שמציירים כטקסט
const seen = new Map();
const look = (where, s) => (s.match(EMOJI) || []).forEach(e => { if (!seen.has(e)) seen.set(e, where); });
const G = games();
Object.keys(G).forEach(g => G[g].forEach(L => {
  look(`${g} רמה ${L.id}`, `${L.icon} ${L.name}`);
  for (let i = 0; i < N; i++) look(`${g} רמה ${L.id}`, JSON.stringify(L.gen()));
}));
['app', 'engine', 'widgets', 'widgets-math', 'widgets-think', 'game', 'letters-game', 'thinking-game', 'new-games', 'progress'].forEach(f =>
  look(`js/${f}.js`, fs.readFileSync(path.join(__dirname, `../js/${f}.js`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')));
look('index.html', fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').replace(/<title>.*<\/title>/, ''));
seen.forEach((where, e) => { if (!ART.has(code(e)) && !TEXT.has(code(e))) err('אין תמונה', `${e} (${code(e)}) ${where}`); });

/* ─── פירוק משפטים להקלטות, על מילון קטן ומומצא ─── */
{
  const save = Object.assign({}, V.CLIPS);
  Object.keys(V.CLIPS).forEach(k => delete V.CLIPS[k]);
  const put = (k, br) => { V.CLIPS[k] = br ? [0, 0, 0, 500, br] : [0, 0, 0, 500]; };
  ['שלוש', 'ועוד', 'ארבע', 'זה', 'שבע', 'שלוש ועוד ארבע', 'כל הכבוד', '{ba}', 'עשרים', 'ושתיים', 'מה', 'מה זה', 'זה שבע', '{dog}'].forEach(k => put(k));
  const keys = t => { const p = V.fit(t).plan; return p.ok ? p.clips.map(c => c.key) : null; };
  eq('משפט ארוך עדיף על מילים', keys('3 ועוד 4 זה 7'), ['שלוש ועוד ארבע', 'זה שבע']);
  eq('סימן שאלה מפריד', keys('מה זה? שבע!'), ['מה זה', 'שבע']);
  eq('לא מחברים דרך סימן שאלה', keys('מה? זה שבע'), ['מה', 'זה שבע']);
  eq('ניקוד לא משנה', keys('שָׁלוֹשׁ'), ['שלוש']);
  eq('מספר דו-ספרתי', keys('22'), ['עשרים', 'ושתיים']);
  eq('הברה', keys('{ba}'), ['{ba}']);
  eq('צליל אמיתי', keys('{dog|הב הב}'), ['{dog}']);
  eq('תוספת שמוקלטת נאמרת', keys('7! [כל הכבוד!]'), ['שבע', 'כל הכבוד']);
  eq('תוספת שלא מוקלטת נופלת', keys('7! [מצוין!]'), ['שבע']);
  eq('מילה חסרה מעבירה הכול לקול הדפדפן', keys('3 ועוד ציפור'), null);
  eq('מה הדפדפן מקריא', V.plain('{dog|הב הב} {ba} [כן]').normalize('NFD'), 'הב הב בָּה כן'.normalize('NFD'));
  eq('הפסקה בסוף משפט', V.plan('שלוש. ארבע').clips.map(c => c.gap), [330, 0]);
  // הקלטה שיש בה הפסקה אחרי המילה הראשונה מתאימה בדיוק למשפט עם נקודה שם
  put('שבע ארבע', [1]);
  eq('הפסקה מוקלטת', keys('7. 4'), ['שבע ארבע']);
  Object.keys(V.CLIPS).forEach(k => delete V.CLIPS[k]);
  Object.assign(V.CLIPS, save);
}

if (fails) { console.error(`✗ ${fails} שגיאות`); process.exit(1); }
console.log(`✓ כל ${rows.length} המשפטים מוקלטים, ו-${seen.size} סוגי אמוג'י עם תמונה`);
