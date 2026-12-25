/* בדיקת המנוע (js/engine.js) בלי דפדפן: דף מזויף קטן, ושעון שמקדמים ביד.
 * בודק את מה שקל לקלקל בלי לשים לב: תרגיל שטעו בו חוזר, חזרה לפני עליית רמה, חלון הרמות,
 * מבחנים, ונעילה בין תרגיל לתרגיל.
 * הרצה:  node tests/engine.test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SRC = ['kit', 'engine'].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8')).join('\n');

let fails = 0;
const err = msg => { fails++; if (fails < 25) console.error('  ✗ ' + msg); };

/* ─── דף מזויף: רק מה שהמנוע משתמש בו ─── */
class Node {
  constructor() { this.children = []; this.dataset = {}; this.style = {}; this.on = {}; this.set = new Set(); this.text = ''; }
  get classList() {
    const s = this.set;
    return { add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c), toggle: (c, f) => { if (f === undefined ? !s.has(c) : f) s.add(c); else s.delete(c); } };
  }
  set className(v) { this.set.clear(); String(v).split(/\s+/).filter(Boolean).forEach(c => this.set.add(c)); }
  set textContent(v) { this.text = String(v); this.children = []; }
  get textContent() { return this.text; }
  set innerHTML(v) { this.children = []; }
  append(...x) { this.children.push(...x); }
  appendChild(x) { this.children.push(x); return x; }
  addEventListener(t, f) { this.on[t] = f; }
  click() { if (this.on.click) this.on.click(); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 10, height: 10 }; }
}

/* ─── משחק שלם על הדף המזויף ─── */
function world(seed, config = {}, state = {}) {
  let s = seed * 7919 + 1;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const ids = {}, $ = id => ids[id] || (ids[id] = new Node());
  let now = 0, timers = [], tid = 0;
  const said = [], sounds = [];
  const quiet = names => new Proxy({}, { get: (_, k) => (...a) => { names.push(String(k)); return false; } });
  const ctx = vm.createContext({
    console,
    document: {
      createElement: () => new Node(),
      getElementById: $,
      querySelectorAll: sel => [].concat(...sel.split(',').map(part => {
        const m = part.trim().match(/^#(\S+) \.([\w-]+)(?::not\(\.([\w-]+)\))?$/);
        return $(m[1]).children.filter(c => c.set.has(m[2]) && !(m[3] && c.set.has(m[3])));
      }))
    },
    setTimeout: (f, ms = 0) => { timers.push({ id: ++tid, at: now + ms, f }); return tid; },
    clearTimeout: id => { timers = timers.filter(t => t.id !== id); },
    Confetti: { burst() { }, rain() { }, flyStar: (a, b, done) => done() },
    Sounds: quiet(sounds),
    Speech: { speak: t => said.push(t), stop: () => said.push(null), estimate: t => String(t).length * 60 },
    Voice: { preload() { }, plain: t => t },
    App: { state: { g: Object.assign({ maxLevel: 1, stars: 0, answered: 0, firstTry: 0, totalStars: 0, explainedUpTo: 9, redo: [], medals: [] }, state) }, save() { }, refreshHome() { }, goHome() { } }
  });
  ctx.seeded = rand;
  vm.runInContext('Math.random = seeded', ctx);
  let made = 0;
  const TYPES = ['plus', 'minus', 'count'];
  const levels = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1, name: 'ר' + (i + 1), icon: '⭐', explain: 'הסבר ' + (i + 1),
    demo: () => ({ speech: 'demo', options: [], answer: 0 }),
    gen: () => { const n = ++made; return { kind: 'mc', type: TYPES[Math.floor(rand() * 3)], key: 'k' + n, speech: 'שאלה ' + n, hint: 'רמז', answer: n, options: [n, n + 1, n + 2, n + 3] }; }
  }));
  vm.runInContext(SRC + '\n;this.createEngine = createEngine;', ctx);
  const engine = ctx.createEngine(Object.assign({
    key: 'g', levels, thinkMs: 1000, retryMs: 1500, repeatChance: 0,
    renderQuestion() { }, revealAnswer() { }, optionClass: () => '', optionContent: (q, v) => String(v), optionColumns: () => ''
  }, config));
  const w = {
    engine, $, said, sounds, st: ctx.App.state.g, SAY: ctx.createEngine.SAY,
    q: () => engine.current(),
    dialog: () => !$('overlay-explain').set.has('hidden'),
    tick(ms) {
      const end = now + ms;
      for (; ;) {
        const t = timers.filter(x => x.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!t) break;
        timers = timers.filter(x => x !== t);
        now = t.at;
        t.f();
      }
      now = end;
    },
    press(right) {
      const a = String(w.q().answer), b = $('options').children.find(x => (x.dataset.value === a) === right && !x.set.has('spent'));
      if (b) b.click();
      return !!b;
    },
    /* עונה על התרגיל שעל המסך, עם מספר טעויות, וממשיך לתרגיל הבא */
    play(wrongs = 0) {
      w.tick(1200);
      for (let i = 0; i < wrongs; i++) { w.press(false); w.tick(12000); }
      const before = w.st.answered;
      w.press(true);
      if (w.st.answered !== before + 1) err(`[${seed}] תשובה נכונה לא נספרה`);
      w.tick(9000);
    }
  };
  $('overlay-explain').classList.add('hidden');
  return w;
}

const SEEDS = 40;
console.log(`בודק את המנוע, ${SEEDS} משחקים מכל סוג...`);

for (let seed = 1; seed <= SEEDS; seed++) {
  /* תרגיל שטעו בו חוזר, אותו תרגיל בדיוק, אחרי שלוש הצלחות. טעו שוב - חוזר שוב. הצליחו - יוצא */
  {
    const w = world(seed, { starsPerLevel: 50 });
    w.engine.open();
    for (let i = 0; i < seed % 4; i++) w.play();
    const missed = w.q().key, ans = w.q().answer;
    w.play(1);
    for (let i = 0; i < 3; i++) { if (w.q().redo) err(`[${seed}] חזר מוקדם מדי, אחרי ${i} הצלחות`); w.play(); }
    if (!w.q().redo || w.q().key !== missed || w.q().answer !== ans) err(`[${seed}] התרגיל שטעו בו לא חזר אחרי 3 הצלחות`);
    if (w.$('redo-tag').set.has('hidden')) err(`[${seed}] חסרה התווית "ננסה שוב"`);
    w.play(1);
    let gap = 0;
    while (!w.q().redo && gap < 12) { w.play(); gap++; }
    if (w.q().key !== missed || gap < 3) err(`[${seed}] אחרי טעות שנייה התרגיל חזר אחרי ${gap}`);
    w.play();
    if (w.st.redo.length) err(`[${seed}] תרגיל שהצליח נשאר בתור`);
    if (!w.said.some(t => t && w.SAY.REDO_PRAISE.some(p => t.includes(p)))) err(`[${seed}] אין שבח מיוחד על תרגיל שחזר והצליח`);
  }

  /* עליית רמה: קודם עוברים על הטעויות שנשארו. אחר כך אי אפשר ללחוץ שוב על התרגיל האחרון */
  {
    const w = world(seed, { starsPerLevel: 5 });
    w.engine.open();
    for (let i = 0; i < 4; i++) w.play();
    const missed = w.q().key;
    w.play(1);
    let reviewed = false;
    for (let i = 0; i < 8 && w.st.maxLevel === 1; i++) {
      if (w.st.stars >= 5 && w.q().key === missed) reviewed = true;
      w.tick(1200);
      w.press(true);
      const n = w.st.answered;
      for (let t = 0; t < 40 && w.st.maxLevel === 1 && w.st.answered === n; t++) { w.tick(250); if (w.sounds.includes('levelup')) w.press(true); }
      if (w.sounds.includes('levelup') && w.st.answered !== n) err(`[${seed}] התרגיל האחרון נספר פעמיים ברגע של עליית רמה`);
      if (w.st.maxLevel === 1) w.tick(9000);
    }
    if (!reviewed) err(`[${seed}] עלה רמה בלי לחזור על הטעות`);
    if (w.st.maxLevel !== 2) err(`[${seed}] לא עלה לרמה 2`);
    const n = w.st.answered;
    for (let i = 0; i < 12; i++) { w.press(true); w.tick(250); }
    if (w.st.answered !== n || w.st.stars) err(`[${seed}] לחיצות בזמן ההסבר על הרמה החדשה נספרו`);
    if (!w.dialog()) err(`[${seed}] אין הסבר לרמה החדשה`);
    // סוגרים את ההסבר ופותחים מיד: מהרגע הזה מדברים רק על השאלה
    w.said.length = 0;
    w.engine.closeExplain();
    w.tick(5000);
    if (w.said.some(t => t && t.includes('הסבר'))) err(`[${seed}] ההסבר נאמר אחרי שהחלון נסגר`);
    if (w.q().levelId !== 2) err(`[${seed}] התרגיל הראשון אחרי עליית רמה הוא לא מהרמה החדשה`);
  }

  /* חלון של 5 רמות: הקלה יורדת. ואותו סוג תרגיל לא מופיע שלוש פעמים ברצף */
  {
    const w = world(seed, { starsPerLevel: 999 }, { maxLevel: 8 });
    w.engine.open();
    const seen = new Set();
    let types = [];
    for (let i = 0; i < 40; i++) { seen.add(w.q().levelId); types.push(w.q().type); w.play(); }
    if ([...seen].some(l => l < 4 || l > 8)) err(`[${seed}] רמה מחוץ לחלון: ${[...seen].sort()}`);
    if (seen.size < 4) err(`[${seed}] רק ${seen.size} רמות ב-40 תרגילים`);
    const triple = types.filter((t, i) => i > 1 && t === types[i - 1] && t === types[i - 2]).length;
    if (triple > 1) err(`[${seed}] ${triple} פעמים אותו סוג שלוש פעמים ברצף`);
    if (!w.said.some(t => t && t.includes(w.SAY.STREAK[0])) || !w.said.some(t => t && t.includes(w.SAY.STREAK[1]))) err(`[${seed}] אין "חמש ברצף" או "עשר ברצף"`);
  }

  /* לפני שעבר זמן החשיבה לא עונים. אחרי יציאה מהמשחק שקט */
  {
    const w = world(seed);
    w.engine.open();
    w.tick(500);
    w.press(true);
    if (w.st.answered) err(`[${seed}] ענה לפני שנגמר זמן החשיבה`);
    w.tick(600);
    w.press(true);
    w.engine.stop();
    w.said.length = 0;
    w.tick(30000);
    if (w.said.some(Boolean)) err(`[${seed}] המשחק מדבר אחרי שיצאו ממנו`);
  }

  /* מבחן אחרי רמה 5: ניסיון אחד לשאלה. עובר = מדליה ורמה 6, נכשל = עוד אימון */
  [[0, true], [3, true], [4, false]].forEach(([mistakes, pass]) => {
    const w = world(seed, { testEvery: 5, testLength: 10, testPass: 7, starsPerLevel: 2 }, { maxLevel: 5 });
    w.engine.open();
    w.play();
    w.play();
    if (!w.st.pendingTest || !w.dialog()) { err(`[${seed}] אין מבחן בסוף רמה 5`); return; }
    w.engine.closeExplain();
    const levels = new Set();
    for (let i = 0; i < 10; i++) {
      levels.add(w.q().levelId);
      if (w.q().redo) err(`[${seed}] תרגיל חוזר באמצע מבחן`);
      w.tick(1200);
      if (i < mistakes) { w.press(false); w.tick(1200); }
      w.press(true);
      const n = w.st.answered;
      w.tick(1900);                 // השאלה הבאה, או (אחרי האחרונה) הרגע שלפני חלון התוצאה
      if (i === 9) { w.press(true); if (w.st.answered !== n) err(`[${seed}] השאלה האחרונה במבחן נספרה פעמיים`); }
    }
    w.tick(3000);
    if (levels.size !== 5) err(`[${seed}] המבחן בדק רק ${levels.size} רמות`);
    if (!w.dialog()) err(`[${seed}] אין חלון תוצאה אחרי המבחן`);
    if (w.st.medals.includes(5) !== pass) err(`[${seed}] ${mistakes} טעויות: מדליה=${w.st.medals.includes(5)}`);
    w.engine.closeExplain();
    w.tick(3000);
    if (w.st.maxLevel !== (pass ? 6 : 5)) err(`[${seed}] אחרי מבחן עם ${mistakes} טעויות הרמה היא ${w.st.maxLevel}`);
    // טעות במבחן חוזרת אחר כך, באימון הרגיל
    if (w.st.redo.length !== mistakes) err(`[${seed}] ${mistakes} טעויות במבחן, ובתור מחכים ${w.st.redo.length}`);
    if (mistakes) {
      const keys = w.st.redo.map(r => r.q.key);
      if (w.dialog()) w.engine.closeExplain();
      let back = false;
      for (let i = 0; i < 6; i++) { if (w.q().redo && keys.includes(w.q().key)) back = true; w.play(); if (w.dialog()) w.engine.closeExplain(); }
      if (!back) err(`[${seed}] תרגיל שנכשל במבחן לא חזר באימון`);
    }
  });
}

if (fails) { console.error(`✗ ${fails} שגיאות`); process.exit(1); }
console.log('✓ המנוע תקין');
