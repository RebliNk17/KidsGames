/* הטקסט ששולחים לקריינית: node tools/voice/batch.js <תיקיית הקלטות> <שם> <קובץ[:מ-עד]> [...]
 * לדוגמה: node tools/voice/batch.js ../raw n1 numbers praise:0-12
 * all = כל מה שעוד לא מוקלט. max:1150 = לעצור לפני 1150 תווים, ואת ההמשך להריץ בשם אחר.
 * כדי להקליט מחדש קטע שיצא לא טוב: =מפתח,מפתח (למשל =פיל,תוכי)
 * הפריט הראשון בהקלטה יוצא לפעמים קטוע, ולכן כל הקלטה מתחילה ב"מתחילים." שנזרק בחיתוך.
 * מדלג על מה שכבר מוקלט, מדפיס את הטקסט ואת מספר התווים, ושומר ליד ההקלטה את רשימת הפריטים
 * (<שם>.items.json) - לפיה build.py יודע לחתוך.
 *
 * פריט נגמר תמיד בסימן פיסוק אחד ובשורה חדשה. בלי השורה החדשה הקריינית התחילה פעם באמצע הקלטה
 * לקרוא את הסימן בקול ("שש ועוד עשר נקודה"). כל תו עולה כסף, אז לא מוסיפים יותר מזה.
 * TAGS: הוראות משחק לקריינית לפני פריט מסוים ([excited]) - הן לא נאמרות. */

const fs = require('fs'), path = require('path');
const V = require('../../js/voice.js');
const groups = require('./clips.js').filter(g => !g.effects);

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
  'קובוץ': '/kuˈbuts/', 'תקרא': 'תקרא…', 'שווא הוא שתי נקודות זו מעל זו': 'שְׁוָא הוא שתי נקודות, זו מעל זו.',
  'קובוץ הוא שלוש נקודות באלכסון': '/kuˈbuts/ הוא שלוש נקודות באלכסון.',
  'פחות שמונה': 'פחות /ʃmoˈne/.', 'שמונה פחות כמה': '/ʃmoˈne/ פחות כמה…', 'תמצא זוגות שהם ביחד שמונה': 'תמצא זוגות שהם ביחד /ʃmoˈne/.',
  'איפה המספר תשע עשרה': 'איפה המספר /tʃa esˈʁe/?'
};
/* שמות הסימנים, בכל מקום שהם מופיעים. בלי זה הקריינית בחרה מילה אחרת עם אותן אותיות:
 * "קמץ" יצא kametz, "דגש" יצא degesh (כמו הדגשה), ו"פתח" יצא ptach (כמו: פתח את הדלת) */
const SIGNS = { 'קמץ': '/kaˈmats/', 'פתח': '/paˈtaχ/', 'דגש': '/daˈɡeʃ/' };
const signs = t => t.replace(/(^| )(קמץ|פתח|דגש)(?=[ ,.!?…]|$)/g, (m, sp, w) => sp + SIGNS[w]);
/* מספרים במילים, וניקוד רק במה שאפשר לקרוא אחרת: שמונֶה ולא שמונָה, עֶשר ולא עָשָׂר.
 * המקף ב"שלוש־עשרה" מונע הפסקה באמצע המספר ("ועוד שלוש... עשרה") */
const numbers = t => t.replace(/\d+/g, n => V.numWords(Number(n))
  .replace(/שמונה/, 'שמונֶה').replace(/(^| )עשר$/, '$1עֶשר').replace(/ עשרה$/, '־עֶשרֵה'));
const saidText = t => SAY[V.keyOf(t)] || (/^\{([vfpj][aeiou]|yi)\}$/.test(t) ? `/${IPA[t[1]]}${t[2]}/` : signs(numbers(V.plain(t))));

const [dir, name, ...want] = process.argv.slice(2);
const have = new Set(Object.keys(V.CLIPS));
fs.readdirSync(dir).filter(f => /\.items\.json$/.test(f) && f !== name + '.items.json')
  .forEach(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).forEach(x => have.add(x.key)));

const items = [{ pack: '', key: '-', say: 'מתחילים.' }];
const limit = want.find(w => /^max:/.test(w)), max = limit ? Number(limit.slice(4)) : Infinity;
const size = () => items.reduce((a, x) => a + x.say.length, 0);
const add = (pack, t) => {
  const key = V.keyOf(t), said = saidText(t);
  items.push({ pack, key, say: (TAGS[key] ? TAGS[key] : '') + (/[.!?…:,]$/.test(said) ? said.replace(/[:,]$/, '…') : said + '.') });
};
want.forEach(w => {
  if (/^max:/.test(w)) return;
  if (w[0] === '=') {
    w.slice(1).split(',').forEach(k => {
      const g = groups.find(x => x.texts.some(t => V.keyOf(t) === k));
      if (!g) throw new Error('אין הקלטה כזאת: ' + k);
      add(g.pack, g.texts.find(t => V.keyOf(t) === k));
    });
    return;
  }
  const [pack, r] = w.split(':');
  const all = [];
  groups.forEach(g => { if (pack === 'all' || g.pack === pack) g.texts.forEach(t => all.push([g.pack, t])); });
  const [from, to] = r ? r.split('-').map(Number) : [0, all.length];
  all.slice(from, to).forEach(([p, t]) => {
    const key = V.keyOf(t);
    if (have.has(key) || size() > max) return;
    have.add(key);
    add(p, t);
    if (size() > max) items.pop();
  });
});
fs.writeFileSync(path.join(dir, name + '.items.json'), JSON.stringify(items, null, 0));
const text = items.map(x => x.say).join('\n');
console.log(text);
console.log(`\n${items.length} פריטים, ${text.length} תווים`);
