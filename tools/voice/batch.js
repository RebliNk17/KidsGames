/* הטקסט ששולחים לקריינית: node tools/voice/batch.js <תיקיית הקלטות> <שם> <קובץ[:מ-עד]> [...]
 * לדוגמה: node tools/voice/batch.js ../raw n1 numbers praise:0-12
 * כדי להקליט מחדש קטע שיצא לא טוב: =מפתח,מפתח (למשל =פיל,תוכי)
 * מדלג על מה שכבר מוקלט, מדפיס את הטקסט ואת מספר התווים, ושומר ליד ההקלטה את רשימת הפריטים
 * (<שם>.items.json) - לפיה build.py יודע לחתוך.
 *
 * פריט נגמר תמיד בסימן פיסוק אחד, בלי רווח אחריו: זה מספיק כדי שתהיה הפסקה, וכל תו עולה כסף.
 * TAGS: הוראות משחק לקריינית לפני פריט מסוים ([excited]) - הן לא נאמרות. */

const fs = require('fs'), path = require('path');
const V = require('../../js/voice.js');
const groups = require('./clips.js');

const TAGS = {
  'כל הכבוד': '[excited]', 'אופס בוא ננסה שוב': '[warmly]', 'הב הב': '[playful]', 'אותיות חדשות': '[warmly]'
};

/* את רוב ההברות הקריינית קוראת נכון מהניקוד, אבל פָה בלי דגש היא קוראת "פָּה".
 * לכן ב/פ/ש כתובות לה בכתב פונטי, בין לוכסנים */
const IPA = { v: 'v', f: 'f', p: 'p', j: 'ʃ', y: 'j' };
/* מילים שהקריינית טעתה בהן: היא מתעלמת מדגש (סַפָּר יצא "ספר"), ולפעמים בוחרת מילה אחרת */
const SAY = {
  'קווה קווה': '/kva/ /kva/!', 'געגע': 'גָה גָה!', 'פיל': '/pil/', 'תוכי': '/ˈtuki/', '{sapar}': '/saˈpaʁ/', '{tsaba}': '/tsaˈba/',
  '{אות פ}': '/pe/', 'נבט': 'נֶבֶט', 'שינה': 'שֵׁנָה', 'שווא': 'שְׁוָא', 'לחטף יש שווא לידו': 'לחטף יש שְׁוָא לידו.',
  'קובוץ': '/kuˈbuts/', 'תקרא': 'תקרא…'
};
const saidText = t => SAY[V.keyOf(t)] || (/^\{([vfpj][aeiou]|yi)\}$/.test(t) ? `/${IPA[t[1]]}${t[2]}/` : V.plain(t));

const [dir, name, ...want] = process.argv.slice(2);
const have = new Set(Object.keys(V.CLIPS));
fs.readdirSync(dir).filter(f => /\.items\.json$/.test(f) && f !== name + '.items.json')
  .forEach(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).forEach(x => have.add(x.key)));

const items = [];
const add = (pack, t) => {
  const key = V.keyOf(t), said = saidText(t);
  items.push({ pack, key, say: (TAGS[key] ? TAGS[key] : '') + (/[.!?…:,]$/.test(said) ? said.replace(/[:,]$/, '…') : said + '.') });
};
want.forEach(w => {
  if (w[0] === '=') {
    w.slice(1).split(',').forEach(k => {
      const g = groups.find(x => x.texts.some(t => V.keyOf(t) === k));
      if (!g) throw new Error('אין הקלטה כזאת: ' + k);
      add(g.pack, g.texts.find(t => V.keyOf(t) === k));
    });
    return;
  }
  const [pack, r] = w.split(':');
  const all = groups.filter(g => g.pack === pack).reduce((a, g) => a.concat(g.texts), []);
  const [from, to] = r ? r.split('-').map(Number) : [0, all.length];
  all.slice(from, to).forEach(t => {
    const key = V.keyOf(t);
    if (have.has(key)) return;
    have.add(key);
    add(pack, t);
  });
});
fs.writeFileSync(path.join(dir, name + '.items.json'), JSON.stringify(items, null, 0));
const text = items.map(x => x.say).join('');
console.log(text);
console.log(`\n${items.length} פריטים, ${text.length} תווים`);
