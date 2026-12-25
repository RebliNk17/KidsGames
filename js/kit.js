/* ═══════════════ עזרים משותפים לקובצי הרמות ═══════════════
 * הכול טהור (בלי DOM), כדי שאפשר לבדוק את המחוללים ב-node. */

const Kit = (() => {
  const ri = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = arr => arr[ri(0, arr.length - 1)];
  const range = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = ri(0, i);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ערבוב שלא יוצא בדיוק הסדר המקורי (לתרגילי סידור) */
  function scramble(arr) {
    if (arr.length < 2) return arr.slice();
    let a = shuffle(arr);
    for (let i = 0; i < 30 && a.every((x, k) => x === arr[k]); i++) a = shuffle(arr);
    return a;
  }

  /* n פריטים שונים מתוך מאגר, בלי אלה שב-exclude */
  function take(pool, n, exclude = []) {
    const out = [];
    const list = shuffle(pool);
    for (let i = 0; i < list.length && out.length < n; i++) {
      if (exclude.indexOf(list[i]) < 0 && out.indexOf(list[i]) < 0) out.push(list[i]);
    }
    return out;
  }

  /* חפיסה: לא חוזרים על פריט עד שכל החפיסה נגמרה, ואף פעם לא פעמיים ברצף */
  function makeDeck(items) {
    let queue = [], last = null;
    return () => {
      if (!queue.length) {
        queue = shuffle(items);
        if (queue.length > 1 && queue[queue.length - 1] === last) queue.unshift(queue.pop());
      }
      last = queue.pop();
      return last;
    };
  }

  /* const draw = decks(); draw('fruit', FRUIT) - חפיסה נפרדת לכל שם */
  function decks() {
    const d = {};
    return (key, items) => (d[key] || (d[key] = makeDeck(items)))();
  }

  /* בחירה לפי משקלים: mix([[3, fnA], [1, fnB]]) - fnA נבחרת פי 3 יותר.
     השורה הראשונה היא מה שחדש ברמה, ולכן בחלון ההסבר (demo) מוצגת תמיד היא */
  let showNew = false;
  const inDemo = () => showNew;
  function mix(entries) {
    if (showNew) return entries[0][1]();
    const total = entries.reduce((s, e) => s + e[0], 0);
    let r = Math.random() * total;
    for (let i = 0; i < entries.length; i++) {
      r -= entries[i][0];
      if (r < 0) return entries[i][1]();
    }
    return entries[entries.length - 1][1]();
  }

  /* אפשרויות מספריות: התשובה, מסיחים מועדפים, ואם צריך - שכנים */
  function numOptions(answer, { count = 3, min = 0, max = 100, prefer = [] } = {}) {
    const set = [answer];
    const add = v => {
      if (set.length < count && Number.isInteger(v) && v >= min && v <= max && set.indexOf(v) < 0) set.push(v);
    };
    shuffle(prefer).forEach(add);
    for (let d = 1; set.length < count && d < 100; d++) shuffle([answer + d, answer - d]).forEach(add);
    return shuffle(set);
  }

  /* איך פותרים חיבור וחיסור, בלי להגיד את התשובה: השלמה לעשר, רק האחדות, או ספירה */
  function addHow(a, b) {
    const big = Math.max(a, b), small = Math.min(a, b), x = 10 - big;
    if (big < 10 && a + b > 10) return `${big} ועוד ${x} זה 10. ועוד ${small - x}. כמה זה?`;
    if (big > 10 && small < 10 && big % 10 && big % 10 + small <= 9) return `${big % 10} ועוד ${small} זה ${big % 10 + small}. העשרות נשארות.`;
    return `תתחיל מהמספר ${a === b ? 'הראשון' : 'הגדול'}, וספור הלאה.`;
  }
  function subHow(a, b) {
    const x = a - 10;
    if (a > 10 && a < 20 && b > x) return `${a} פחות ${x} זה 10. 10 פחות ${b - x}. כמה זה?`;
    if (a > 10 && b < 10 && a % 10 >= b) return `${a % 10} פחות ${b} זה ${a % 10 - b}. העשרות נשארות.`;
    if (a - b <= 3 && b > 3) return `${b} ועוד כמה זה ${a}?`;
    return 'תתחיל מהמספר הראשון, וספור אחורה.';
  }

  /* הסבר שנבנה מהדוגמה שעל המסך (התרגיל עם התשובה), ולכן תמיד מתאים לה.
     talk: השאלה, איך פותרים, והתשובה. qa: רק השאלה והתשובה.
     מה שבסוגריים מרובעים נאמר רק אם הוא מוקלט (ראה Voice.fit) */
  const answerOf = q => (q.sayRight ? `[${q.sayRight.replace(/[\[\]]/g, '')}]` : '');
  const talk = q => [q.speech, q.strategy || q.hint, answerOf(q)].filter(Boolean).join(' ');
  const qa = q => [q.speech, answerOf(q)].filter(Boolean).join(' ');

  /* LEVELS מתוך רשימה קצרה: [שם, אייקון, הסבר, מחולל, עוד שדות].
     הסבר הוא משפט קבוע, או פונקציה שמקבלת את תרגיל הדוגמה (talk, qa, או אחרת) */
  const levels = rows => rows.map(([name, icon, explain, gen, more], i) =>
    Object.assign({ id: i + 1, name, icon, explain, gen, demo: () => { showNew = true; try { return gen(); } finally { showNew = false; } } }, more || {}));

  return { ri, pick, range, shuffle, scramble, take, makeDeck, decks, mix, inDemo, numOptions, levels, addHow, subHow, talk, qa };
})();

if (typeof module !== 'undefined') module.exports = Kit;
