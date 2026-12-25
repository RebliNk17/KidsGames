/* מעלה גרסה אחרי שינוי באתר:  node tools/bump.js
 *
 * מעדכן ביחד את VERSION ב-sw.js ואת כל ה-?v= ב-index.html, ורושם ב-HASH טביעת אצבע של כל
 * הקבצים שהדפדפן שומר. אם שום קובץ לא השתנה - לא עושה כלום.
 * node tools/bump.js --keep  מעדכן רק את HASH, בלי להעלות מספר (לגרסה שעוד לא פורסמה). */

const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* רשימת הקבצים כפי ש-sw.js רואה אותה, בלי ?v= */
function assets(sw = read('sw.js')) {
  const list = sw.match(/const ASSETS = (\[[\s\S]*?\]);/)[1];
  return new Function('V', 'return ' + list)('').filter(f => f !== './');
}

function hash() {
  const h = crypto.createHash('sha256');
  assets().forEach(f => {
    const data = fs.readFileSync(path.join(ROOT, f));
    // את מספר הגרסה עצמו לא מחשבים, אחרת כל העלאה משנה גם את טביעת האצבע
    h.update(f).update(f === './index.html' ? data.toString('utf8').replace(/\?v=\d+/g, '') : data);
  });
  return h.digest('hex').slice(0, 12);
}

const current = () => {
  const sw = read('sw.js');
  return { version: Number(sw.match(/const VERSION = (\d+);/)[1]), hash: sw.match(/const HASH = '([^']*)';/)[1] };
};

module.exports = { assets, hash, current };

if (require.main === module) {
  const now = current(), h = hash();
  if (h === now.hash) {
    console.log(`אין שינוי. הגרסה נשארת ${now.version}`);
  } else {
    const v = process.argv.includes('--keep') ? now.version : now.version + 1;
    fs.writeFileSync(path.join(ROOT, 'sw.js'), read('sw.js')
      .replace(/const VERSION = \d+;/, `const VERSION = ${v};`).replace(/const HASH = '[^']*';/, `const HASH = '${h}';`));
    fs.writeFileSync(path.join(ROOT, 'index.html'), read('index.html').replace(/\?v=\d+/g, '?v=' + v));
    console.log(`גרסה ${v}`);
  }
}
