/* בדיקת הקבצים של האתר: הכול קיים, אותה גרסה בכל מקום, ושום דבר שדפדפן ישן לא מכיר.
 * הרצה:  node tests/site.test.js
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const Bump = require('../tools/bump.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const list = d => fs.readdirSync(path.join(ROOT, d));

let fails = 0;
const err = msg => { fails++; console.error('  ✗ ' + msg); };
const same = (what, a, b) => {
  a.filter(x => !b.includes(x)).forEach(x => err(`${what}: ${x} חסר`));
  b.filter(x => !a.includes(x)).forEach(x => err(`${what}: ${x} מיותר`));
};

/* ─── גרסה אחת בכל מקום ─── */
const html = read('index.html'), sw = read('sw.js'), now = Bump.current();
const versions = Array.from(new Set((html.match(/\?v=\d+/g) || []).map(v => Number(v.slice(3)))));
if (versions.length !== 1 || versions[0] !== now.version) err(`ב-index.html גרסה ${versions}, וב-sw.js גרסה ${now.version}`);
if (Bump.hash() !== now.hash) err('קבצים השתנו והגרסה לא עודכנה. להריץ: node tools/bump.js');

/* ─── כל קובץ שנטען קיים, ונשמר לעבודה בלי אינטרנט ─── */
const assets = Bump.assets(), linked = (html.match(/(?:src|href)="(\.\/[^"]+)"/g) || []).map(x => x.replace(/^.*?"|"$/g, '').replace(/\?.*$/, ''));
assets.concat(linked).forEach(f => { if (!fs.existsSync(path.join(ROOT, f))) err(`הקובץ ${f} לא קיים`); });
// התמונות נשמרות בנפרד, לפי הרשימה ב-js/friends.js
linked.forEach(f => { if (!assets.includes(f) && !require('../js/friends.js').files().includes(f)) err(`${f} נטען בדף אבל לא ברשימה של sw.js`); });
const scripts = (html.match(/<script src="\.\/js\/[^"?]+/g) || []).map(x => x.replace(/^.*\//, ''));
same('קבצי js בדף', list('js').filter(f => f.endsWith('.js')), scripts);
same('קבצי css בדף', list('css'), linked.filter(f => f.startsWith('./css/')).map(f => f.slice(6)));
if (/(?:src|href)="(?:https?:)?\/\//.test(html)) err('הדף טוען משהו מאתר אחר');
// האייקונים הגדולים נחוצים רק להתקנה, אז לא שומרים אותם לעבודה בלי אינטרנט
JSON.parse(read('manifest.webmanifest')).icons.forEach(i => { if (!fs.existsSync(path.join(ROOT, i.src))) err(`אייקון ${i.src} לא קיים`); });
list('css').forEach(f => (read('css/' + f).match(/url\([^)]+\)/g) || []).map(u => u.slice(4, -1).replace(/["']/g, '')).filter(u => !/^(data:|#)/.test(u))
  .forEach(u => { if (!fs.existsSync(path.join(ROOT, 'css', u))) err(`${f}: התמונה ${u} לא קיימת`); }));

/* ─── תמונות והקלטות: מה שברשימה הוא בדיוק מה שיש בתיקייה ─── */
const ART = require('../js/art-index.js'), VOICE = require('../js/voice-index.js');
same('תמונות', ART.map(c => c + '.webp'), list('img/e').filter(f => f.endsWith('.webp')));
const FRIENDS = require('../js/friends.js').files().map(f => f.replace('./img/', ''));
same('חברים ועולמות', FRIENDS, [].concat(...['friends', 'worlds'].map(d => list('img/' + d).map(f => d + '/' + f))));
const packs = VOICE.packs.map(p => (Array.isArray(p) ? p[0] : p.f || p)).map(p => String(p).replace(/^.*\//, ''));
same('הקלטות', packs.map(p => (/\.mp3$/.test(p) ? p : p + '.mp3')), list('audio').filter(f => f.endsWith('.mp3')));

/* ─── כל id שהקוד מחפש קיים בדף (או נוצר בקוד) ─── */
const ids = new Set((html.match(/\bid="[^"]+"/g) || []).map(x => x.slice(4, -1)));
const js = list('js').filter(f => !/-index\.js$/.test(f)).map(f => [f, read('js/' + f)]);
js.forEach(([f, s]) => {
  (s.match(/(?:getElementById|\$)\('([a-z][\w-]*)'\)/g) || []).map(x => x.match(/'([^']+)'/)[1]).forEach(id => {
    if (!ids.has(id) && !js.some(([, t]) => t.includes(`.id = '${id}'`) || t.includes(`id="${id}"`))) err(`${f}: אין בדף אלמנט ${id}`);
  });
});

/* ─── מה שדפדפן אנדרואיד ישן לא מבין ─── */
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
const OLD_JS = [[/\?\.(?=[a-zA-Z_[(])/, '?.'], [/\?\?/, '??'], [/\.(flat|flatMap|at|replaceAll|matchAll)\(/, 'פונקציה חדשה מדי'], [/\\p\{/, '\\p{}'], [/\bstructuredClone\b/, 'structuredClone'], [/\(\?<[=!]/, 'lookbehind']];
js.forEach(([f, s]) => OLD_JS.forEach(([re, n]) => { const m = code(s).match(re); if (m) err(`${f}: ${n} לא עובד בדפדפן ישן: ...${code(s).substr(Math.max(0, m.index - 30), 70).replace(/\s+/g, ' ')}...`); }));
list('css').forEach(f => {
  const s = code(read('css/' + f));
  if (/[\s;{]inset\s*:/.test(s)) err(`${f}: inset לא עובד בדפדפן ישן`);
  if (/aspect-ratio\s*:/.test(s)) err(`${f}: aspect-ratio לא עובד בדפדפן ישן`);
  // לפני clamp/min/max חייבת לבוא אותה תכונה עם ערך פשוט
  s.replace(/([a-z-]+)\s*:\s*([^;{}]*\b(?:clamp|min|max)\([^;{}]*)/g, (all, prop, v, at) => {
    const before = s.slice(s.lastIndexOf('{', at), at);
    if (!prop.startsWith('--') && !new RegExp(`[{;\\s]${prop}\\s*:`).test(before)) err(`${f}: אין ערך פשוט לפני ${prop}: ${v.trim()}`);
    return all;
  });
});

/* ─── שמות המשחקים: השם המנוקד הוא השם שנאמר בקול (בכתיב מנוקד חסרות לפעמים י' או ו'), ובכל מילה יש ניקוד ─── */
const app = read('js/app.js');
const names = app.match(/name: (?:'[^']+'|"[^"]+"), title: (?:'[^']+'|"[^"]+")/g) || [];
if (names.length !== (app.match(/engine: \(\) =>/g) || []).length) err('js/app.js: יש משחק בלי שם מנוקד (title)');
names.forEach(line => {
  const [name, title] = line.match(/'[^']+'|"[^"]+"/g).map(x => x.slice(1, -1).replace(/\\u00a0/g, ' '));
  const letters = x => x.replace(/[\u0591-\u05C7יו]/g, '');
  if (letters(title) !== letters(name)) err(`השם המנוקד שונה מהשם שנאמר: ${title} / ${name}`);
  title.split(' ').filter(w => !/'$/.test(w) && !/[\u05B0-\u05BC]/.test(w)).forEach(w => err(`${title}: אין ניקוד במילה ${w}`));
});

/* ─── שמות הרמות, הכותרות והכפתורים של הילדים מנוקדים עד הסוף: אין אות בלי תנועה באמצע מילה, ואין ש בלי נקודה ─── */
const unpointed = text => (text.match(/[א-ת][א-ת\u05B0-\u05C7']*/g) || []).filter(w => {
  const L = w.match(/[א-ת][\u05B0-\u05C7]*/g);
  return L.some((c, i) => {
    if (c[0] === 'ש' && !/[\u05C1\u05C2]/.test(c)) return true;
    if (/[\u05B0-\u05BB\u05C7]/.test(c) || c === 'ו\u05BC') return false;          // יש תנועה, או שורוק
    if (i === L.length - 1) return c[0] === 'ך' || L.length === 1;
    return !/^[איו]$/.test(c) && !/^ו[\u05B9\u05BC]$/.test(L[i + 1]);                // אם קריאה, או שהתנועה כתובה על הו' הבאה
  });
});
const pointed = (where, text) => { const w = unpointed(text); if (w.length) err(`${where}: חסר ניקוד ב: ${w.join(', ')}`); };
const GAMES = require('../tools/voice/corpus.js').games();
let levelNames = 0;
Object.keys(GAMES).forEach(g => GAMES[g].forEach(L => { levelNames++; pointed(`${g} רמה ${L.id}`, L.name); }));
// הדף, עד אזור ההורים, בלי כפתור ההתקנה (הוא להורים)
pointed('index.html', html.slice(html.indexOf('id="screen-who"'), html.indexOf('id="overlay-settings"')).replace(/<!--[\s\S]*?-->|<button id="btn-install"[^>]*>[^<]*|<[^>]*>/g, ' '));
// מה שהקוד כותב על המסך
const shown = (f, re) => (code(read(f)).match(re) || []).filter(s => !/להורים/.test(s)).forEach(s => pointed(f, s));
shown('js/engine.js', /(?:\btoast\(|\.textContent = ).*/g);
shown('js/app.js', /(?:\btoastHint\(|'card-info'|\btitle: 'ג).*/g);

/* ─── הבובות: כל חלק נמצא בתוך התמונה שלו, חלק שזז יודע סביב מה, ולכל סוג של חלק יש עיצוב ב-css ─── */
const RIG = require('../js/friends-rig.js'), style = read('css/style.css');
const STILL = ['body', 'strap'];
Object.keys(RIG.poses).forEach(name => {
  const [W, H, size, parts] = RIG.poses[name], kinds = parts.map(p => p[0]);
  if (!FRIENDS.includes(`friends/${name}-${RIG.version}.webp`)) err(`${name}: יש חיתוך ואין תמונה`);
  if (!kinds.includes('body')) err(`${name}: אין גוף`);
  if (!name.endsWith('-yay') && !/^lids/.test(kinds[kinds.length - 1])) err(`${name}: העפעפיים צריכים להיות השכבה העליונה`);
  parts.forEach(([kind, x, y, w, h, ax, ay, jx, jy, up, down]) => {
    if (x < 0 || y < 0 || x + w > size || y + h > size || ax < 0 || ay < 0 || ax + w > W || ay + h > H) err(`${name}: ${kind} מחוץ לתמונה`);
    if (!STILL.includes(kind) && !new RegExp(`\\.${name.split('-').pop()} \\.${kind.split(' ')[0]}\\b`).test(style)) err(`${name}: אין ב-css תנועה בשביל ${kind}`);
    if (!STILL.includes(kind) && kind !== 'lids' && !(jx >= 0 && jy >= 0 && up !== down && Math.abs(up) < 20 && Math.abs(down) < 20)) err(`${name}: ל-${kind} אין מפרק או זוויות`);
  });
});

if (fails) { console.error(`✗ ${fails} שגיאות`); process.exit(1); }
console.log(`✓ האתר שלם: גרסה ${now.version}, ${assets.length} קבצים, ${levelNames} שמות רמות מנוקדים, ${ART.length + FRIENDS.length} תמונות, ${packs.length} חבילות קול`);
