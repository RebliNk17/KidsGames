/* ═══════════════ כל מה שהמשחקים אומרים ═══════════════
 * מריץ את המחוללים של כל המשחקים הרבה פעמים ואוסף כל משפט שנאמר: שאלה, רמז, הסבר,
 * תשובה... לכל משפט: {game, levels, kind, text, w} - w הוא כמה פעמים שומעים אותו, בערך.
 * coverage.js והבדיקות משתמשים בזה כדי לדעת מה מוקלט ומה עדיין לא. */

const JS = '../../js/';

function games() {
  global.Kit = global.Kit || require(JS + 'kit.js');
  const TL = global.ThinkingLevels = global.ThinkingLevels || require(JS + 'thinking-levels.js');
  require(JS + 'thinking-more.js');
  return {
    count: require(JS + 'count-levels.js').LEVELS,
    sounds: require(JS + 'sounds-levels.js').LEVELS,
    thinking: TL.LEVELS,
    nikud: require(JS + 'nikud-levels.js').LEVELS,
    grade1: require(JS + 'grade1-levels.js').LEVELS,
    letters: require(JS + 'letters-levels.js').LEVELS,
    math: require(JS + 'levels.js').LEVELS
  };
}

/* המשפטים המשותפים יושבים במנוע (createEngine.SAY), והמנוע עצמו צריך דפדפן - קוראים רק אותם */
function engineLines() {
  const src = require('fs').readFileSync(require.resolve(JS + 'engine.js'), 'utf8');
  const say = new Function(src.match(/createEngine\.SAY = \{[\s\S]*?\n\};/)[0].replace('createEngine.SAY =', 'return'))();
  const out = [];
  Object.keys(say).forEach(k => [].concat(typeof say[k] === 'function' ? say[k](10) : say[k]).forEach(t => out.push([k, t])));
  return out;
}

/* מה שנאמר במסך הבית ובמפה (SAY ב-app.js, ושמות המשחקים), והקולות של החברים במסך הראשון */
function appLines() {
  const src = require('fs').readFileSync(require.resolve(JS + 'app.js'), 'utf8');
  const Friends = require(JS + 'friends.js');
  const GAMES = new Function('Friends', src.match(/const GAMES = \{[\s\S]*?\n  \};/)[0] + ' return GAMES;')(Friends);
  const SAY = new Function('GAMES', src.match(/const SAY = \{[\s\S]*?\n  \};/)[0] + ' return SAY;')(GAMES);
  return [SAY.WHAT, `${SAY.BACK} ${SAY.WHAT}`].concat(Object.keys(GAMES).map(SAY.GAME), Object.keys(Friends.CRY).map(k => Friends.CRY[k]));
}

/* שדות say ו-says בתוך תרגיל: מה שנאמר כשנוגעים בכרטיס או בחלק */
function taps(o, add, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 6) return;
  Object.keys(o).forEach(k => {
    if (k === 'say' && typeof o[k] === 'string') add(o[k]);
    else if (k === 'says' && Array.isArray(o[k])) o[k].forEach(add);
    else taps(o[k], add, depth + 1);
  });
}

function collect(n = 200) {
  const map = new Map();
  const add = (game, level, kind, text, w) => {
    if (typeof text !== 'string' || !/[א-ת\d{]/.test(text)) return;
    const id = `${game}|${kind}|${text}`, x = map.get(id);
    if (x) { x.w += w; if (x.levels.indexOf(level) < 0) x.levels.push(level); }
    else map.set(id, { game, levels: [level], kind, text, w });
  };
  const G = games();
  Object.keys(G).forEach(game => G[game].forEach(L => {
    for (let i = 0; i < n; i++) {
      const q = L.gen(), w = 1 / n;
      add(game, L.id, 'speech', q.speech, w);
      add(game, L.id, 'hint', q.hint, w * 0.15);
      add(game, L.id, 'strategy', q.strategy, w * 0.25);
      add(game, L.id, 'right', q.sayRight, w);
      add(game, L.id, 'reveal', q.revealSpeech, w * 0.08);
      add(game, L.id, 'after', q.afterSpeech, w);
      add(game, L.id, 'done', q.doneSpeech, w);
      if (q.kind === 'build' && q.word) add(game, L.id, 'done', q.word.w || q.word.n, w);
      if (q.item && q.item.n && game === 'thinking') add(game, L.id, 'tap', q.item.n, w);
      taps(q, t => add(game, L.id, 'tap', t, w));
    }
    for (let i = 0; i < 25; i++) add(game, L.id, 'explain', typeof L.explain === 'function' ? L.explain(L.demo()) : L.explain, 1 / 25);
  }));
  engineLines().forEach(([k, t]) => add('engine', 0, k, t, 5));
  ['הנה רמז:', 'רמה חדשה!', 'מה השתנה?'].forEach(t => add('engine', 0, 'misc', t, 2));
  for (let i = 1; i <= 60; i++) add('engine', 0, 'misc', `רמה ${i}!`, 0.02);
  appLines().forEach(t => add('app', 0, 'misc', t, 1));
  for (let i = 0; i <= 20; i++) add('engine', 0, 'tap', String(i), 3);
  return Array.from(map.values());
}

module.exports = { collect, games };
