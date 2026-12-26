/* בדיקת המעבר של התקדמות שמורה לסדר הרמות של היום (js/progress.js): הילד ממשיך מהמקום שלו,
 * לא מדלג על רמה שלא עשה, ולא מאבד אף כוכב, מדבקה או מדליה.
 * הרצה:  node tests/progress.test.js
 */
const P = require('../js/progress.js');
const { games } = require('../tools/voice/corpus.js');

let fails = 0;
const err = msg => { fails++; if (fails <= 30) console.error('  ✗ ' + msg); };
const eq = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) err(`${what}: קיבלנו ${JSON.stringify(a)} במקום ${JSON.stringify(b)}`); };

const LEVELS = games();
const OLD = { letters: 30, math: 20, grade1: 60, thinking: 40, sounds: 37 }; // כמה רמות היו בתוכנית 2
const TESTS = ['letters', 'math', 'grade1'];                                 // המשחקים שיש בהם מבחנים
const save = o => Object.assign({ maxLevel: 1, stars: 0, explainedUpTo: 0, totalStars: 90, answered: 120, firstTry: 100, medals: [], pendingTest: false, redo: [], album: [], curriculum: 2 }, o);
const go = (key, o, from = 2) => P.upgrade(key, save(o), from);
const place = s => [s.maxLevel, s.stars, s.explainedUpTo];

/* ─── הרשימה מתאימה לרמות שיש היום ─── */
Object.keys(OLD).forEach(k => {
  const o = P.ORDER[k], old = o.filter(Boolean);
  if (o.length !== LEVELS[k].length) err(`${k}: ${o.length} רמות ברשימה, ובמשחק ${LEVELS[k].length}`);
  if (new Set(old).size !== old.length || old.some(l => l < 1 || l > OLD[k])) err(`${k}: מספר כפול או לא קיים ברשימה`);
  // כל רמה שירדה יש לה מדבקה לאלבום
  for (let l = 1; l <= OLD[k]; l++) if (!old.includes(l) && !(P.STICKERS[k] || {})[l]) err(`${k}: לרמה ${l} שירדה אין מדבקה`);
});
['count', 'nikud'].forEach(k => { if (P.ORDER[k]) err(`${k} לא השתנה`); });

/* ─── כל מקום אפשרי בכל משחק ─── */
Object.keys(OLD).forEach(k => {
  const order = P.ORDER[k], block = l => Math.ceil(l / 5) * 5;
  for (let was = 1; was <= OLD[k]; was++) [false, true].forEach(pendingTest => {
    if (pendingTest && !(TESTS.includes(k) && was % 5 === 0)) return;
    const medals = TESTS.includes(k) ? order.concat(was).map(block).concat(5, 10).filter((e, i, a) => e < was && a.indexOf(e) === i).sort((a, b) => a - b) : [];
    const s = go(k, { maxLevel: was, stars: 6, explainedUpTo: was, medals: medals.slice(), pendingTest });
    const at = `${k} מרמה ${was}${pendingTest ? ' שמחכה למבחן' : ''}`, i = s.maxLevel - 1, now = order[i];
    if (!(s.maxLevel >= 1 && s.maxLevel <= order.length)) { err(`${at}: רמה ${s.maxLevel}`); return; }

    // לא מדלגים: כל מה שמאחוריו הוא רמה שעשה, או רמה חדשה שיש אחריה רמה שהגיע אליה
    order.slice(0, i).forEach((l, j) => { if (l > was || (l === was && !pendingTest) || (!l && !order.slice(j).some(x => x && x <= was))) err(`${at}: דילג על רמה ${j + 1}`); });
    // ולא חוזרים על מה שעשה, חוץ מרמות קשות של החשיבה שעברו קדימה
    if (now && now < was) err(`${at}: חזר לרמה שכבר עשה (${now})`);
    // הרמה שלו עדיין קיימת, והוא לא סיים אותה? אותה רמה, אותם כוכבים, בלי הסבר נוסף
    if (now === was && !pendingTest) eq(at, place(s), [s.maxLevel, 6, s.maxLevel]);
    if (now !== was) eq(at, [s.stars, s.explainedUpTo, s.pendingTest], [0, s.maxLevel - 1, false]);
    if (order.includes(was) && k !== 'thinking' && !pendingTest && now !== was) err(`${at}: הרמה שלו קיימת, והוא לא בה`);
    if (s.pendingTest && (s.maxLevel % 5 || s.stars !== 6)) err(`${at}: מבחן מחכה ברמה ${s.maxLevel}`);

    // כל מדבקה שאסף נמצאת מאחוריו במפה או באלבום
    const got = l => order.slice(0, i).includes(l) || s.album.includes((P.STICKERS[k] || {})[l]);
    for (let l = 1; l < was + (pendingTest && now !== was ? 1 : 0); l++) if (!got(l)) err(`${at}: המדבקה של רמה ${l} נעלמה`);
    // ואף מדליה לא נעלמה, ולא ניתנה מדליה על מבחן שעוד לפניו
    if (s.medals.length + s.album.filter(x => x === '🏅').length !== medals.length) err(`${at}: היו ${medals.length} מדליות, ויש ${s.medals} ועוד ${s.album.filter(x => x === '🏅').length}`);
    if (s.medals.some(e => e % 5 || e >= s.maxLevel)) err(`${at}: מדליה ${s.medals} ברמה ${s.maxLevel}`);
    eq(`${at}: הסיכומים`, [s.totalStars, s.answered, s.firstTry, s.curriculum], [90, 120, 100, P.CURRICULUM]);
  });
});

/* ─── מקרים שקל לבדוק בעין ─── */
const g1 = (o, from) => go('grade1', o, from);
eq('התחלה', place(g1({})), [1, 0, 0]);
eq('רמה שירדה, מהתחלה', place(g1({ maxLevel: 2, stars: 7, explainedUpTo: 2 })), [1, 0, 0]);
eq('ממשיך מאותה רמה', place(g1({ maxLevel: 9, stars: 4, explainedUpTo: 9 })), [7, 4, 7]);
eq('עוד לא שמע את ההסבר', place(g1({ maxLevel: 9, explainedUpTo: 8 })), [7, 0, 6]);
eq('המדבקות שירדו', g1({ maxLevel: 9 }).album, ['🐥', '🐸', '✋']);
eq('המבחן מחכה, והיום אין שם מבחן', place(g1({ maxLevel: 10, stars: 10, explainedUpTo: 10, pendingTest: true })), [9, 0, 8]);
eq('המבחן מחכה, וגם היום יש שם מבחן', [g1({ maxLevel: 45, stars: 10, explainedUpTo: 45, pendingTest: true })].map(s => place(s).concat(s.pendingTest))[0], [45, 10, 45, true]);
const all = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
eq('סיים הכול', [g1({ maxLevel: 60, stars: 3, explainedUpTo: 60, medals: all.slice() })].map(s => [s.maxLevel, s.stars, s.medals])[0], [60, 3, all]);
eq('מדליה שלא קיבל נשארת פתוחה למבחן חוזר', g1({ maxLevel: 23, medals: [5, 15] }).medals, []);
eq('חשיבה: הרמה הקשה עברה קדימה', [go('thinking', { maxLevel: 18, stars: 5, explainedUpTo: 18 })].map(s => [place(s), s.album])[0], [[14, 0, 13], ['🔢', '📦', '🎼', '🍬']]);
eq('חשיבה: מי שבאמצע ממשיך', [go('thinking', { maxLevel: 29, stars: 5, explainedUpTo: 29 })].map(s => [place(s), s.album])[0], [[23, 5, 23], ['🔢', '📦', '🍬', '🃏', '🔦', '🏆']]);
eq('צלילים: לפני הרמה החדשה', place(go('sounds', { maxLevel: 32, stars: 7, explainedUpTo: 32 })), [32, 7, 32]);
eq('צלילים: אחרי הרמה החדשה', place(go('sounds', { maxLevel: 33, stars: 7, explainedUpTo: 33 })), [34, 7, 34]);
eq('חשבון', [go('math', { maxLevel: 7, stars: 4, explainedUpTo: 7, medals: [5] })].map(s => [place(s), s.medals, s.album])[0], [[2, 0, 1], [], ['🐥', '🍓', '⭐', '🐘', '🦆', '🏅']]);
eq('משחק שלא השתנה', place(go('count', { maxLevel: 14, stars: 5, explainedUpTo: 14 })), [14, 5, 14]);

/* שמירה מהתוכנית הראשונה של האותיות חוזרת קודם לרמה 10, כמו תמיד */
eq('אותיות מהתוכנית הראשונה', place(go('letters', { maxLevel: 17, stars: 6, explainedUpTo: 17 }, null)), [3, 0, 2]);
eq('אותיות מהתוכנית השנייה', place(go('letters', { maxLevel: 17, stars: 6, explainedUpTo: 17 })), [7, 6, 7]);

/* תרגילים שמחכים לחזור */
{
  const r = (levelId, type) => ({ q: { levelId, type, key: levelId + type }, wait: 2, n: 1 });
  const s = g1({ maxLevel: 12, redo: [r(2, 'next'), r(6, 'house'), r(6, 'frog'), r(10, 'add'), r(12, 'double'), null] });
  eq('התור של מה שטעה בו', s.redo.map(x => [x.q.levelId, x.q.type, x.wait, x.n]), [[3, 'house', 2, 1], [8, 'add', 2, 1], [10, 'double', 2, 1]]);
  eq('ערבוב ישן של החשיבה', go('thinking', { maxLevel: 40, redo: [r(20, 'hidden'), r(20, 'share'), r(20, 'beforeAfter'), r(20, 'riddle')] }).redo.map(x => [x.q.levelId, x.q.type]), [[36, 'riddle']]);
}

/* מי שכבר עבר לא עובר שוב */
{
  const s = g1({ maxLevel: 9, stars: 4, explainedUpTo: 9 }), copy = JSON.stringify(s);
  eq('מעבר שני', JSON.stringify(P.upgrade('grade1', s, s.curriculum)), copy);
}

if (fails) { console.error(`✗ ${fails} שגיאות`); process.exit(1); }
console.log('✓ ההתקדמות עוברת לסדר החדש בלי לאבד כלום');
