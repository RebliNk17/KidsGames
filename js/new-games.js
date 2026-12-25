/* ═══════════════ המשחקים שמצוירים ב-Widgets: חיבור למנוע המשותף ═══════════════
 * כל משחק כאן הוא רק הגדרות: הרמות באות מקובץ ה-levels שלו, והציור מ-js/widgets.js. */

const NewGames = (() => {
  /* לגיל 3-4: רמות קצרות יותר, חלון קטן, ומעט זמן נעילה */
  const LITTLE = {
    starsPerLevel: 8,
    windowSize: 4,
    thinkMs: 1500,
    retryMs: 2500,
    recentMax: 6,
    streaks: false
  };

  /* לכיתה א': עשרה כוכבים לרמה, ומבחן קטן אחרי כל חמש רמות */
  const BIG = {
    starsPerLevel: 10,
    windowSize: 5,
    thinkMs: 2200,
    retryMs: 3200,
    testEvery: 5,
    testLength: 10,
    testPass: 7
  };

  const make = (key, levels, base) => createEngine(Object.assign({ key, levels }, Widgets.engine, base));

  return {
    count: make('count', CountLevels.LEVELS, LITTLE),
    sounds: make('sounds', SoundsLevels.LEVELS, LITTLE),
    grade1: make('grade1', Grade1Levels.LEVELS, BIG),
    nikud: make('nikud', NikudLevels.LEVELS, BIG)
  };
})();
