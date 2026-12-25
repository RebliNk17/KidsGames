/* אורז לאתר רק את תמונות האמוג'י שהמשחקים באמת משתמשים בהן.
 *
 *   node tools/pack-art.js <תיקיית assets של @lobehub/fluent-emoji-3d>
 *
 * סורק את index.html ואת js/*.js, מעתיק כל תמונה ל-img/e/ (שם הקובץ = קודי התווים,
 * בלי fe0f), מוחק תמונות שכבר לא בשימוש, וכותב את js/art-index.js.
 * התמונות: Fluent Emoji של Microsoft, רישיון MIT (ראה img/e/LICENSE.txt). */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'img', 'e');
const src = process.argv[2];
if (!src || !fs.existsSync(src)) {
  console.error('שימוש: node tools/pack-art.js <assets dir>');
  process.exit(1);
}

/* סימנים שנשארים טקסט: חיצים וסימני כפתורים, שהתמונה שלהם היא ריבוע כחול */
const KEEP_TEXT = new Set(['25b6', '2716', '2194', '2190', '2192', '25cf', 'a9', 'ae', '2122']);

const files = fs.readdirSync(path.join(ROOT, 'js'))
  .filter(f => f.endsWith('.js') && f !== 'art-index.js')
  .map(f => path.join(ROOT, 'js', f))
  .concat(path.join(ROOT, 'index.html'));

const RE = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)/gu;
const hex = s => Array.from(s).map(c => c.codePointAt(0).toString(16));

const have = new Map();
fs.readdirSync(src).filter(f => f.endsWith('.webp')).forEach(f => {
  have.set(f.slice(0, -5).split('-').filter(h => h !== 'fe0f').join('-'), f);
});

const used = new Map(), missing = new Map();
files.forEach(f => {
  (fs.readFileSync(f, 'utf8').match(RE) || []).forEach(e => {
    const code = hex(e).filter(h => h !== 'fe0f').join('-');
    if (KEEP_TEXT.has(code)) return;
    if (have.has(code)) used.set(code, have.get(code));
    else missing.set(code, e + ' (' + path.basename(f) + ')');
  });
});

fs.mkdirSync(OUT, { recursive: true });
fs.readdirSync(OUT).filter(f => f.endsWith('.webp') && !used.has(f.slice(0, -5))).forEach(f => fs.unlinkSync(path.join(OUT, f)));
let bytes = 0;
used.forEach((file, code) => {
  const buf = fs.readFileSync(path.join(src, file));
  bytes += buf.length;
  fs.writeFileSync(path.join(OUT, code + '.webp'), buf);
});

const codes = [...used.keys()].sort();
const lines = [];
for (let i = 0; i < codes.length; i += 14) lines.push("  '" + codes.slice(i, i + 14).join(' ') + "'");
fs.writeFileSync(path.join(ROOT, 'js', 'art-index.js'),
  '/* נוצר אוטומטית על ידי tools/pack-art.js - לא לערוך ביד */\n' +
  'const ART_INDEX = [\n' + lines.join(',\n') + '\n].join(\' \').split(\' \');\n\n' +
  "if (typeof module !== 'undefined') module.exports = ART_INDEX;\n");

console.log(`${used.size} תמונות, ${(bytes / 1048576).toFixed(2)}MB`);
if (missing.size) console.log('בלי תמונה (יוצגו כטקסט):', [...missing.values()].join(', '));
