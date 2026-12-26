/* ═══════════════ כשהרמות מסתדרות מחדש, ההתקדמות עוברת עם הילד ═══════════════
 * ההתקדמות נשמרת לפי מספר רמה. כשרמות יורדות, נוספות או עוברות מקום, המספרים משתנים. לכן כל
 * שמירה זוכרת איזו תוכנית רמות היא מכירה (curriculum), ו-upgrade מעביר אותה לתוכנית של היום:
 *
 * - הילד ממשיך מאותה רמה, עם אותם כוכבים. אם הרמה שלו ירדה - מהרמה הראשונה שעוד לא עשה.
 * - רמה חדשה שנוספה לפני המקום שלו נחשבת מאחוריו. הוא לא חוזר בשבילה.
 * - מדבקה או מדליה שאסף, והרמה שלה כבר לא מאחוריו במפה, עוברת ל-album ומוצגת מעל המפה.
 *
 * תוכנית 3: חומר של גיל 3 ירד מהמשחקים של גיל 6, וחשבון של כיתה א' ירד ממשחק החשיבה.
 * בשינוי הבא: מעלים את CURRICULUM, ומעבירים קודם שמירה של 2 ל-3 ואז של 3 ל-4.
 *
 * הקובץ טהור (בלי DOM ובלי אחסון) ונבדק ב-tests/progress.test.js. */

const Progress = (() => {
  const CURRICULUM = 3;
  const BLOCK = 5; // מבחן ומדליה אחרי כל 5 רמות (testEvery במשחקים של גיל 6)

  const to = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  /* הרמות של היום לפי הסדר, וכל אחת במספר שהיה לה בתוכנית 2. 0 = רמה חדשה.
     משחק שלא מופיע כאן לא השתנה */
  const ORDER = {
    letters: [8, 9, 11, 13].concat(to(15, 30)),
    math: [6].concat(to(8, 19), 0, 20),
    grade1: [3, 4, 6, 0].concat(to(7, 38), 0, 39, 40, 41, 0, to(42, 60)),
    thinking: to(1, 13).concat(to(21, 27), 16, to(28, 31), 19, to(32, 35), 18, to(36, 39), 20, 40),
    sounds: to(1, 32).concat(0, to(33, 37))
  };

  /* המדבקות של הרמות שירדו או שעברו קדימה, לפי המספר שהיה להן */
  const STICKERS = {
    letters: { 1: '🦁', 2: '🌹', 3: '⚽', 4: '🍎', 5: '🎨', 6: '👀', 7: '📣', 10: '🎶', 12: '🔎', 14: '🥁' },
    math: { 1: '🐥', 2: '🍓', 3: '⭐', 4: '🐘', 5: '🦆', 7: '🎈' },
    grade1: { 1: '🐥', 2: '🐸', 5: '✋' },
    thinking: { 14: '🔢', 15: '📦', 16: '🎼', 17: '🍬', 18: '🃏', 19: '🔦', 20: '🏆' }
  };

  /* תרגילים שאולי עוד מחכים לחזור (redo), ואין מי שיצייר אותם */
  const GONE = ['frog', 'beforeAfter', 'hidden', 'share'];

  function move(s, order, icons) {
    const was = s.maxLevel, at = order.indexOf(was), had = s.medals || [];
    /* כל הכוכבים של הרמה נאספו, והמבחן שאחריה מחכה. אם גם היום יש אחריה מבחן -
       הוא ימשיך לחכות. אם לא, הרמה הזאת מאחוריו */
    const finished = !!s.pendingTest && (at < 0 || (at + 1) % BLOCK !== 0);
    const done = l => l < was || (l === was && finished);
    let i = order.findIndex((l, k) => (l ? !done(l) : !order.slice(k + 1).some(x => x && x <= was)));
    if (i < 0) i = order.length - 1;
    const level = i + 1, same = order[i] === was && !finished;

    /* מדליה: כל הרמות של החמישייה שכבר היו במבחן - היו במבחן שהוא עבר */
    const passed = l => had.includes(Math.ceil(l / BLOCK) * BLOCK);
    const medals = [];
    for (let end = BLOCK; end <= level; end += BLOCK) {
      const tested = order.slice(end - BLOCK, end).filter(l => l && (Math.ceil(l / BLOCK) * BLOCK < was || passed(l)));
      if (tested.length && tested.every(passed) && (end < level || passed(was))) medals.push(end);
    }

    const behind = order.slice(0, i);
    const album = Object.keys(icons).map(Number)
      .filter(l => (l < was || (l === was && s.pendingTest)) && !behind.includes(l)).map(l => icons[l]);
    for (let k = medals.length; k < had.length; k++) album.push('🏅');

    s.redo = (s.redo || []).filter(r => r && r.q && !GONE.includes(r.q.type));
    s.redo.forEach(r => { r.q.levelId = order.indexOf(r.q.levelId) + 1; });
    s.redo = s.redo.filter(r => r.q.levelId > 0 && r.q.levelId <= level);

    s.explainedUpTo = same && s.explainedUpTo >= was ? level : level - 1;
    if (!same) { s.stars = 0; s.pendingTest = false; }
    s.maxLevel = level;
    s.medals = medals;
    s.album = (s.album || []).concat(album);
  }

  /* key - שם המשחק, s - ההתקדמות שלו (משתנה במקום), from - התוכנית שהשמירה מכירה */
  function upgrade(key, s, from) {
    if (from >= CURRICULUM) return s;
    if (key === 'letters' && !from) {
      /* שמירה מהתוכנית הראשונה של משחק האותיות: רק 10 הרמות הראשונות בה היו אותו דבר */
      if (s.maxLevel > 10) { s.maxLevel = 10; s.stars = 0; s.pendingTest = false; }
      s.explainedUpTo = Math.min(s.explainedUpTo, s.maxLevel - 1);
    }
    if (ORDER[key]) move(s, ORDER[key], STICKERS[key] || {});
    s.curriculum = CURRICULUM;
    return s;
  }

  return { CURRICULUM, ORDER, STICKERS, upgrade };
})();

if (typeof module !== 'undefined') module.exports = Progress;
