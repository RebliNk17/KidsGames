/* בדיקת כל מחוללי הרמות: מריצים כל מחולל מאות פעמים ומוודאים תקינות.
 * הרצה:  node tests/levels.test.js
 */
const { LEVELS } = require('../js/levels.js');

let fails = 0;
const err = msg => { fails++; console.error('  ✗ ' + msg); };

/* רמות החיבור והחיסור: הציורים לא מוצגים עם התרגיל אלא רק אחרי טעויות (aidAfter),
 * עם הסבר "איך פותרים" (strategy) ופתרון מוקרא (revealSpeech). בספירה (1-3) ובקבוצות
 * השוות (17) הציורים הם עצם התרגיל ומוצגים מיד. */
const DEFERRED_AID = new Set([5, 6, 7, 8, 11, 12, 14, 15, 16, 19, 20]);

function checkQuestion(L, q, i) {
  const tag = `רמה ${L.id} (${L.name}) #${i}`;

  if (!Number.isInteger(q.answer)) err(`${tag}: answer לא מספר שלם: ${q.answer}`);
  if (q.answer < 0) err(`${tag}: answer שלילי: ${q.answer}`);

  if (!Array.isArray(q.options) || q.options.length < 2) {
    err(`${tag}: options חסרות`);
    return;
  }
  if (!q.options.includes(q.answer)) {
    err(`${tag}: התשובה ${q.answer} לא בין האפשרויות ${q.options}`);
  }
  if (new Set(q.options).size !== q.options.length) {
    err(`${tag}: אפשרויות כפולות: ${q.options}`);
  }
  if (q.options.some(o => !Number.isInteger(o) || o < 0)) {
    err(`${tag}: אפשרות לא חוקית: ${q.options}`);
  }
  if (!q.speech) err(`${tag}: חסר טקסט הקראה`);
  if (!q.hint) err(`${tag}: חסר רמז`);

  // סולם העזרה של החיבור והחיסור
  const deferred = DEFERRED_AID.has(L.id);
  if (deferred !== !!q.aidAfter) {
    err(`${tag}: aidAfter=${q.aidAfter} - צפוי ${deferred ? 'ציורים דחויים' : 'ציורים מיד'}`);
  }
  if (q.aidAfter) {
    if (!q.visual) err(`${tag}: ציורים דחויים בלי visual`);
    if (!q.strategy) err(`${tag}: חסר strategy (איך פותרים אחרי הטעות הראשונה)`);
    if (!q.revealSpeech) err(`${tag}: חסר revealSpeech (הפתרון צעד אחרי צעד)`);
    else if (!q.revealSpeech.includes(String(q.answer))) err(`${tag}: הפתרון המוקרא לא מזכיר את התשובה ${q.answer}`);
    // ההסבר מלמד את הדרך - הוא לא אומר את התשובה
    if (q.strategy && new RegExp('(זה|=) ' + q.answer + '(\\D|$)').test(q.strategy)) {
      err(`${tag}: ה-strategy מגלה את התשובה: ${q.strategy}`);
    }
    // התשובה נחשפת כשנשארת אפשרות אחת - צריך מספיק אפשרויות כדי שהציורים יספיקו להגיע
    if (q.options.length < q.aidAfter + 2) {
      err(`${tag}: רק ${q.options.length} אפשרויות - התשובה תיחשף לפני שהציורים יגיעו`);
    }
  }
  if (q.speech.includes('מהמסך')) err(`${tag}: ההקראה מתייחסת לציורים שעוד לא על המסך`);

  // בדיקות לפי סוג
  if (q.kind === 'count') {
    if (q.visual.count !== q.answer) err(`${tag}: ספירה - visual ${q.visual.count} != answer ${q.answer}`);
    if (q.answer < 1 || q.answer > 10) err(`${tag}: ספירה מחוץ לטווח: ${q.answer}`);
  }

  if (q.kind === 'expr') {
    const t = q.tokens;
    if (!t || t.length < 5) err(`${tag}: tokens חסרים`);
    // חישוב הביטוי המלא אחרי הצבת התשובה
    const solved = t.map(x => (x === '?' ? q.answer : x));
    const eq = solved.indexOf('=');
    const left = solved.slice(0, eq);
    const right = solved[eq + 1];
    let val = left[0];
    for (let k = 1; k < left.length; k += 2) {
      const op = left[k], num = left[k + 1];
      if (op === '+') val += num;
      else if (op === '−') val -= num;
      else if (op === '×') val *= num;
      else err(`${tag}: אופרטור לא מוכר ${op}`);
    }
    if (val !== right) err(`${tag}: הביטוי לא מסתדר: ${solved.join(' ')} (יצא ${val})`);
  }

  if (q.kind === 'compare') {
    const { a, b, mode } = q.compare;
    const expected = mode === 'big' ? Math.max(a, b) : Math.min(a, b);
    if (q.answer !== expected) err(`${tag}: השוואה שגויה a=${a} b=${b} mode=${mode} answer=${q.answer}`);
    if (a === b) err(`${tag}: השוואה עם מספרים שווים`);
  }

  if (q.kind === 'seq') {
    const idx = q.seq.indexOf(null);
    if (idx === -1) err(`${tag}: אין חור בסדרה`);
    const known = q.seq.find(x => x !== null);
    const knownIdx = q.seq.indexOf(known);
    if (known - knownIdx + idx !== q.answer) err(`${tag}: סדרה שגויה ${q.seq} answer=${q.answer}`);
  }

  // ויזואל של חיסור חייב להתאים לתרגיל
  if (q.visual && q.visual.type === 'sub') {
    if (q.visual.total - q.visual.take !== q.answer) {
      err(`${tag}: ויזואל חיסור לא תואם: ${q.visual.total}-${q.visual.take} != ${q.answer}`);
    }
  }

  if (q.visual && q.visual.type === 'groups') {
    const sum = q.visual.groups.reduce((s, g) => s + g.count, 0);
    if (sum !== q.answer) err(`${tag}: ויזואל קבוצות לא תואם: סכום ${sum} != ${q.answer}`);
    if (q.visual.groups.some(g => g.count > 20)) err(`${tag}: קבוצה גדולה מדי`);
  }

  if (q.visual && q.visual.type === 'blocks') {
    q.visual.parts.forEach(p => {
      if (p.tens < 0 || p.tens > 9 || p.units < 0 || p.units > 9) {
        err(`${tag}: בלוקים מחוץ לטווח: ${JSON.stringify(p)}`);
      }
    });
  }
}

console.log(`בודק ${LEVELS.length} רמות, 400 תרגילים לכל רמה...`);
if (LEVELS.length !== 20) err(`מספר רמות לא צפוי: ${LEVELS.length}`);

for (const L of LEVELS) {
  if (!L.name || !L.icon || !L.explain) err(`רמה ${L.id}: חסרים שם/אייקון/הסבר`);
  const d = L.demo();
  checkQuestion(L, d, 'demo');
  for (let i = 0; i < 400; i++) checkQuestion(L, L.gen(), i);
}

if (fails === 0) {
  console.log('✓ כל הבדיקות עברו!');
  process.exit(0);
} else {
  console.error(`✗ ${fails} כשלונות`);
  process.exit(1);
}
