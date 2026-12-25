/* ═══════════════ מנוע המשחקים המשותף ═══════════════
 * כל משחק (חשבון, אותיות...) הוא קונפיגורציה של המנוע הזה.
 * המנוע מנהל: חלון רמות מתגלגל, כוכבים ועליית רמה, נעילת "זמן חשיבה",
 * סולם רמזים אחרי טעויות, חלון הסבר קולי, מניעת חזרה על אותו תרגיל,
 * מבחן אחרי כל כמה רמות (אופציונלי), ושמירת התקדמות.
 *
 * config = {
 *   key            'math' | 'letters' - שם פרוסת המצב ב-App.state
 *   levels         מערך רמות: {id, name, icon, explain, demo(), gen()}
 *   renderQuestion (q, els, reveal) - מציירת את השאלה. els={promptEl, visualEl, exprEl}
 *   revealAnswer   (q, els) - עדכון עדין של התצוגה כשנענתה נכון (בלי רינדור מלא)
 *   revealAid      (q, els) - אופציונלי: מציירת עזר ויזואלי דחוי (ראה q.aidAfter למטה)
 *   optionClass    (q) - מחלקת CSS לכפתורי התשובה
 *   optionContent  (q, value) - תוכן כפתור תשובה (Node או string)
 *   optionColumns  (q) - ערך grid-template-columns
 *   build          {render(q, els, api)} - אינטראקציית בנייה (לא כפתורי בחירה), אופציונלי
 *   defaultRevealSpeech (q) - מה מקריאים כשחושפים את התשובה (אם אין q.revealSpeech)
 *   testEvery      מבחן אחרי כל כמה רמות (0/חסר = בלי מבחנים)
 *   testLength     כמה שאלות במבחן (ברירת מחדל 10)
 *   testPass       כמה תשובות נכונות בניסיון ראשון כדי לעבור (ברירת מחדל 7)
 *   redoAfter      אחרי כמה הצלחות חוזר תרגיל שנכשלו בו (ברירת מחדל 3)
 *   repeatChance   הסיכוי שיחזור תרגיל שכבר נפתר (ברירת מחדל 1/8)
 *   streaks        false = לא להגיד "חמש ברצף!" (לקטנים זה מתבלבל עם התשובה)
 * }
 *
 * סולם העזרה אחרי טעות (לא במבחן): טעות ראשונה - עידוד, ואם לתרגיל יש q.strategy
 * ("איך פותרים") - גם הוא, והנעילה נמשכת עד שההסבר נגמר בערך. טעות שנייה - "הנה
 * רמז" + q.hint. שלישית (או כשנשארת אפשרות אחת) - התשובה מהבהבת ומקריאים את
 * q.revealSpeech (או defaultRevealSpeech). תרגיל עם q.aidAfter = n מגיע בלי העזר
 * הוויזואלי שלו (למשל ציורים לספירה בחיבור - איתם הילד סופר במקום לחשב), והמנוע
 * קורא ל-config.revealAid בטעות ה-n, וגם כשהתשובה נחשפת: קודם מחשבים, הציורים
 * באים לעזור רק אחר כך.
 *
 * מניעת חזרות: לכל תרגיל יש מפתח (q.key, ואם אין - טקסט ההקראה). המנוע זוכר
 * את המפתחות של התרגילים האחרונים ומבקש מהמחולל תרגיל אחר אם יצא אחד מהם.
 * חוץ מזה, אותו סוג תרגיל לא מופיע יותר מפעמיים ברצף (כשיש בחלון עוד סוגים).
 *
 * תרגיל שטעו בו חוזר: בטעות הראשונה התרגיל עצמו (אותם מספרים, אותן תמונות) נכנס
 * לתור השמור st.redo, ואחרי REDO_AFTER תשובות נכונות בניסיון ראשון הוא מופיע שוב,
 * עם התווית "ננסה שוב". הצליח - הוא יוצא מהתור. טעה שוב - הוא מחכה עוד קצת וחוזר.
 * לפני שעולים רמה עוברים על מה שנשאר בתור (פעם אחת לכל תרגיל, בלי לתקוע את הילד).
 * התור נשמר יחד עם ההתקדמות, אז גם יציאה מהמשחק לא מוחקת אותו. שלושה תרגילים
 * ומעלה בתור = קשה לו עכשיו, והתרגילים החדשים נבחרים בעיקר מהרמות הקלות בחלון.
 *
 * חזרה מכוונת: מדי פעם (repeatChance) חוזר תרגיל שכבר נפתר נכון, מהרמות שבחלון.
 *
 * שדות רשות בתרגיל: q.listen - תרגיל שמיעה, הנעילה נמשכת עד סוף ההקראה;
 * q.sayRight - מה אומרים אחרי תשובה נכונה (למשל המילה שקראו); q.keepOrder - לא
 * לערבב מחדש את התשובות כשהתרגיל חוזר (בגלל שההקראה מונה אותן לפי הסדר).
 *
 * מבחן: כשמסיימים רמה שמספרה מתחלק ב-testEvery, במקום לעלות רמה מיד יש מבחן
 * קצר על הרמות של הבלוק (למשל 1-5). בכל שאלה ניסיון אחד בלבד. עוברים - מדליה
 * ועולים רמה; לא עוברים - הכוכבים מתאפסים, מתאמנים עוד קצת, ומנסים שוב.
 * הדגל pendingTest נשמר, כך שיציאה באמצע לא מוותרת על המבחן.
 *
 * מבחן חוזר (retro): מדליה שלא נאספה - למשל של ילד שכבר עבר את הרמות האלה
 * לפני שהמבחנים היו קיימים - נשארת פתוחה לאיסוף. לוחצים עליה באלבום ונכנסים
 * לאותו מבחן בדיוק. הוא לא מעלה רמה ולא מאפס כוכבים: רק אוסף את המדליה.
 */

function createEngine(config) {
  const LEVELS = config.levels;

  /* ─── כוונון ─── */
  const STARS_PER_LEVEL = config.starsPerLevel || 10;
  const WINDOW_SIZE = config.windowSize || 5;
  const THINK_MS = config.thinkMs || 3000;
  const RETRY_MS = config.retryMs || 4000;
  const RECENT_MAX = config.recentMax || 8;      // כמה תרגילים אחרונים לא חוזרים
  const GEN_TRIES = 12;                            // כמה פעמים לנסות תרגיל שלא הופיע לאחרונה
  const TYPE_TRIES = 8;                            // כמה פעמים לנסות סוג תרגיל אחר
  const REDO_AFTER = config.redoAfter || 3;        // אחרי כמה הצלחות תרגיל שנכשלו בו חוזר
  const REDO_MAX = 12;                             // כמה תרגילים כאלה נשמרים
  const FLUSH_MAX = 3;                             // כמה מהם עוברים לפני עליית רמה
  const REPEAT_CHANCE = config.repeatChance === undefined ? 1 / 8 : config.repeatChance;
  const SOLVED_MAX = 30;
  const TEST_EVERY = config.testEvery || 0;
  const TEST_LEN = config.testLength || 10;
  const TEST_PASS = config.testPass || 7;
  const RING_LEN = 276.5;
  const LEAD = 350;                                // הדיבור מתחיל אחרי תחילת הצליל, כדי שלא יסתירו זה את זה

  const SAY = createEngine.SAY;
  const anyOf = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ─── מצב פנימי ─── */
  let q = null;
  let pristine = null;      // עותק נקי של התרגיל, מלפני שהוצג (הרנדור עלול לשנות את q)
  let redoEntry = null;     // הרשומה בתור, כשהתרגיל הנוכחי הוא כזה שחוזר אחרי טעות
  let flush = null;         // מפתחות התרגילים שעוברים עליהם לפני עליית רמה
  let solved = [];          // תרגילים שנפתרו בניסיון ראשון, לחזרה מכוונת
  let lastTypes = [];       // שני סוגי התרגילים האחרונים
  let streak = 0;           // כמה תשובות נכונות ברצף, בניסיון ראשון
  let attempts = 0;
  let locked = true;
  let resolving = false;
  let revealMode = false;
  let aidShown = false;     // העזר הוויזואלי הדחוי (q.aidAfter) כבר הוצג בתרגיל הזה
  let freshLeft = 0;
  let explainCtx = null;
  let recent = [];          // מפתחות התרגילים האחרונים
  let test = null;          // {levels, blockEnd, retro, queue, idx, score, results} בזמן מבחן
  let pendingIntro = null;  // {blockEnd, retro} - איזה מבחן ייפתח כשסוגרים את חלון הפתיחה
  let introText = '';       // טקסט פתיחת המבחן, נשמר כדי שהקראה מושהית לא תיפול אם כבר התחלנו
  let lastResult = null;    // תוצאת המבחן האחרון (לחלון התוצאה)
  let lockTimer = null, nextTimer = null, flyTimer = null, toastTimer = null;

  const $ = id => document.getElementById(id);
  const S = () => App.state[config.key];

  const els = () => ({
    promptEl: $('q-prompt'),
    visualEl: $('q-visual'),
    exprEl: $('q-expr')
  });

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ─── חלון הרמות המתגלגל ─── */
  function windowLevels() {
    const hi = S().maxLevel;
    const lo = Math.max(1, hi - (WINDOW_SIZE - 1));
    const arr = [];
    for (let l = lo; l <= hi; l++) arr.push(l);
    return arr;
  }

  function pickLevel() {
    const win = windowLevels();
    let weights = win.map((_, i) => i + 1 + (i === win.length - 1 ? 2 : 0));
    // הצטברו טעויות? קודם קצת הצלחות ברמות הקלות יותר
    if ((S().redo || []).length >= 3) weights = weights.reverse();
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < win.length; i++) {
      r -= weights[i];
      if (r <= 0) return win[i];
    }
    return win[win.length - 1];
  }

  /* ─── בחירת התרגיל הבא ─── */
  const keyOf = qq => qq.key || qq.speech || '';
  const typeOf = qq => qq.type || `${qq.kind}${qq.levelId}`;
  const clone = qq => JSON.parse(JSON.stringify(qq));

  function genFresh(lvl, seen) {
    let cand = null;
    for (let i = 0; i < GEN_TRIES; i++) {
      cand = LEVELS[lvl - 1].gen();
      if (!seen.includes(keyOf(cand))) break;
    }
    cand.levelId = lvl;
    return cand;
  }

  /* תרגיל חדש מהחלון, ובלי שלושה מאותו סוג ברצף */
  function nextFresh() {
    let cand = null;
    for (let i = 0; i < TYPE_TRIES; i++) {
      cand = genFresh(pickLevel(), recent);
      const t = typeOf(cand);
      if (lastTypes.length < 2 || lastTypes.some(x => x !== t)) break;
    }
    return cand;
  }

  function remember(qq) {
    recent.push(keyOf(qq));
    if (recent.length > RECENT_MAX) recent.shift();
    lastTypes.push(typeOf(qq));
    if (lastTypes.length > 2) lastTypes.shift();
  }

  /* ─── תרגילים שחוזרים אחרי טעות ─── */
  const redoList = () => S().redo || (S().redo = []);

  function noteMistake() {
    const list = redoList();
    if (redoEntry) {
      redoEntry.n++;
      redoEntry.wait = REDO_AFTER + Math.min(redoEntry.n - 1, 3);
      return;
    }
    if (!pristine || list.some(r => keyOf(r.q) === keyOf(pristine))) return;
    redoEntry = { q: pristine, wait: REDO_AFTER, n: 1 };
    list.push(redoEntry);
    if (list.length > REDO_MAX) list.shift();
  }

  /* הצלחה בניסיון ראשון: מקרבת את כל מי שמחכה, ומוציאה מהתור את התרגיל שהצליח */
  function noteSuccess() {
    const st = S();
    st.redo = redoList().filter(r => r !== redoEntry);
    st.redo.forEach(r => { r.wait = Math.max(0, r.wait - 1); });
    if (pristine && !redoEntry) {
      solved = solved.filter(x => keyOf(x) !== keyOf(pristine));
      solved.push(pristine);
      if (solved.length > SOLVED_MAX) solved.shift();
    }
  }

  /* מערבבים מחדש רק כשזה בטוח: תשובות שההקראה מונה לפי הסדר נשארות במקומן */
  function reviveQuestion(saved) {
    const qq = clone(saved);
    const nums = Array.isArray(qq.options) && qq.options.length && qq.options.every(o => typeof o === 'number');
    if ((nums || qq.mix) && !qq.keepOrder) qq.options = shuffle(qq.options);
    return qq;
  }

  function dueRedo() {
    if (q && q.redo) return null; // לא שניים ברצף: ביניהם תמיד תרגיל רגיל
    return redoList().find(r => r.wait <= 0) || null;
  }

  function repeatSolved() {
    if (Math.random() >= REPEAT_CHANCE) return null;
    const win = windowLevels();
    const pool = solved.filter(x => win.includes(x.levelId) && !recent.includes(keyOf(x)));
    return pool.length ? reviveQuestion(anyOf(pool)) : null;
  }

  /* ─── נעילת זמן חשיבה ─── */
  function lock(ms) {
    locked = true;
    mood('hmm');
    clearTimeout(lockTimer);
    $('options').classList.add('locked');
    const tl = $('think-lock');
    tl.classList.remove('hidden');
    const ring = $('ring-fg');
    ring.style.transition = 'none';
    ring.style.strokeDashoffset = '0';
    void ring.getBoundingClientRect();
    ring.style.transition = `stroke-dashoffset ${ms}ms linear`;
    ring.style.strokeDashoffset = String(RING_LEN);
    lockTimer = setTimeout(unlock, ms);
  }

  function unlock() {
    locked = false;
    mood('hi');
    $('options').classList.remove('locked');
    $('think-lock').classList.add('hidden');
    Sounds.unlock();
    document.querySelectorAll('#options .opt:not(.spent), #options .tile:not(.used)').forEach(b => {
      b.classList.add('unlock-bounce');
      setTimeout(() => b.classList.remove('unlock-bounce'), 450);
    });
  }

  function toast(msg, ms = 1500) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }

  function lockedFeedback(elm) {
    if (resolving) return; // כבר ענה נכון, והתרגיל הבא בדרך
    elm.classList.add('wobble');
    setTimeout(() => elm.classList.remove('wobble'), 380);
    Sounds.tick();
    toast('רֶגַע... קֹדֶם חוֹשְׁבִים 🤔');
  }

  /* הדמות של המשחק: hi עומדת, hmm חושבת עם הילד בזמן הנעילה, yay חוגגת (ראה friends.js) */
  function mood(m) { $('mascot').dataset.mood = m; }

  function mascotHappy() {
    mood('yay');
    const m = $('mascot');
    m.classList.remove('happy');
    void m.offsetWidth;
    m.classList.add('happy');
  }

  /* ─── תשובות: מסלול כפתורי בחירה ─── */
  function renderOptions(qq) {
    const box = $('options');
    box.innerHTML = '';
    box.style.gridTemplateColumns = config.optionColumns(qq);
    qq.options.forEach(val => {
      const b = el('button', 'opt ' + (config.optionClass(qq) || ''));
      b.dataset.value = String(val);
      const content = config.optionContent(qq, val);
      if (typeof content === 'string') b.textContent = content;
      else b.appendChild(content);
      b.addEventListener('click', () => selectOption(b, val));
      box.appendChild(b);
    });
  }

  function selectOption(btn, val) {
    if (resolving) return;
    if (locked && !revealMode) { lockedFeedback(btn); return; }
    if (revealMode && String(val) !== String(q.answer)) return;
    Sounds.click();
    if (String(val) === String(q.answer)) onCorrect(btn);
    else onWrong(btn);
  }

  function onCorrect(anchorEl) {
    resolving = true;
    clearTimeout(lockTimer);
    $('think-lock').classList.add('hidden');
    $('options').classList.remove('locked');

    const st = S();
    const firstTry = attempts === 0 && !revealMode;

    if (anchorEl && anchorEl.classList.contains('opt')) anchorEl.classList.add('good');
    const r = (anchorEl || $('question-area')).getBoundingClientRect();
    Confetti.burst(r.left + r.width / 2, r.top + r.height / 2);
    Sounds.correct();
    mascotHappy();

    config.revealAnswer(q, els());

    st.answered++;
    if (firstTry) { st.firstTry++; noteSuccess(); }
    streak = firstTry ? streak + 1 : 0;

    const say = [q.sayRight, praise(firstTry)].filter(Boolean).join(' ');
    if (say) Speech.speak(say, { lead: LEAD });
    const wait = Math.max(test ? 1700 : 1900, say ? Math.min(6500, LEAD + Speech.estimate(say) + 400) : 0);

    /* במבחן: נקודה רק על תשובה נכונה בניסיון ראשון, ובלי כוכבים */
    if (test) {
      if (firstTry) {
        test.score++;
        markTestSlot(test.idx, true);
      }
      App.save();
      nextTimer = setTimeout(() => { test.idx++; nextQuestion(); }, wait);
      return;
    }

    if (firstTry) {
      if (st.stars < STARS_PER_LEVEL) st.stars++;
      st.totalStars++;
      const slot = $('star-meter').children[st.stars - 1];
      if (slot) {
        flyTimer = setTimeout(() => {
          Confetti.flyStar(r, slot.getBoundingClientRect(), () => {
            slot.classList.add('full');
            Sounds.star();
          });
        }, 350);
      }
    }
    App.save();
    nextTimer = setTimeout(afterAnswer, wait);
  }

  /* שבח, ולא תמיד: אחרי תרגיל שחזר, אחרי 5 ו-10 ברצף, ומדי פעם. כשיש לתרגיל מה להגיד
     (q.sayRight, מה שהוא מלמד) השבח בא אחריו, ולעיתים רחוקות יותר */
  function praise(firstTry) {
    if (!firstTry) return '';
    if (q.redo) return anyOf(SAY.REDO_PRAISE);
    if (!test && config.streaks !== false && streak && streak % 5 === 0) return SAY.STREAK[streak % 10 ? 0 : 1];
    return Math.random() < (q.sayRight ? 0.25 : 0.5) ? anyOf(SAY.PRAISE) : '';
  }

  /* מד הכוכבים מלא? לפני שעולים רמה חוזרים על מה שנשאר בתור הטעויות */
  function afterAnswer() {
    if (!flush && S().stars >= STARS_PER_LEVEL) {
      flush = redoList().slice(0, FLUSH_MAX).map(r => keyOf(r.q));
      if (flush.length) toast('עוֹד קְצָת וְעוֹלִים רָמָה! 🌟', 2200);
    }
    nextQuestion();
  }

  function onWrong(btn) {
    attempts++;
    if (attempts === 1) { noteMistake(); App.save(); }
    Sounds.wrong();
    btn.classList.add('bad');
    setTimeout(() => { btn.classList.remove('bad'); btn.classList.add('spent'); }, 550);

    /* במבחן יש ניסיון אחד: מסמנים טעות וחושפים את התשובה */
    if (test) {
      markTestSlot(test.idx, false);
      revealAnswerBtn();
      return;
    }

    const remaining = [...document.querySelectorAll('#options .opt')]
      .filter(b => !b.classList.contains('spent') && b !== btn).length;

    if (remaining <= 1 || attempts >= 3) {
      revealAnswerBtn();
      return;
    }
    const said = speakWrongLadder();
    // תרגיל עם "איך פותרים": הנעילה נמשכת עד שההסבר נגמר בערך, כדי שישמעו אותו עד הסוף
    lock(q.strategy ? Math.max(RETRY_MS, speechMs(said)) : RETRY_MS);
  }

  /* טעות ראשונה - עידוד (ואיך פותרים, אם לתרגיל יש), שנייה - רמז אמיתי.
     העזר הוויזואלי הדחוי מופיע כשמגיעים לטעות מספר q.aidAfter. מחזירה מה נאמר. */
  function speakWrongLadder() {
    if (q.aidAfter && attempts >= q.aidAfter) showAid();
    let text;
    if (attempts === 1) {
      text = anyOf(SAY.ENCOURAGE);
      if (q.strategy) text += ' ' + q.strategy;
    } else {
      text = 'הנה רמז: ' + q.hint;
    }
    Speech.speak(text, { lead: LEAD });
    return text;
  }

  const speechMs = text => Math.min(9000, LEAD + Speech.estimate(text));

  /* הצגת העזר הוויזואלי הדחוי - פעם אחת לתרגיל, ואף פעם לא במבחן */
  function showAid() {
    if (aidShown || test || !q.aidAfter || !config.revealAid) return;
    aidShown = true;
    config.revealAid(q, els());
  }

  function revealAnswerBtn() {
    showAid();
    revealMode = true;
    locked = false;
    mood('hi');
    clearTimeout(lockTimer);
    $('think-lock').classList.add('hidden');
    $('options').classList.remove('locked');
    document.querySelectorAll('#options .opt').forEach(b => {
      if (b.dataset.value === String(q.answer)) b.classList.add('reveal');
      else b.classList.add('spent');
    });
    Speech.speak(q.revealSpeech || (config.defaultRevealSpeech ? config.defaultRevealSpeech(q) : SAY.REVEAL), { lead: LEAD });
  }

  /* ─── תשובות: מסלול בנייה (למשל הרכבת מילה מאותיות) ─── */
  const buildApi = {
    isLocked: () => locked || resolving,
    isTest: () => !!test,
    lockedFeedback,
    miss(elm, { lockMs = 2000 } = {}) {
      attempts++;
      if (attempts === 1) { noteMistake(); App.save(); }
      Sounds.wrong();
      if (elm) {
        elm.classList.add('bad');
        setTimeout(() => elm.classList.remove('bad'), 550);
      }
      if (test) {
        // במבחן: הטעות נרשמת, והמפעיל מדגיש את הצעד הבא כדי שיסיים את המילה
        markTestSlot(test.idx, false);
        Speech.speak(SAY.TEST_MISS, { lead: LEAD });
        lock(900);
        return attempts;
      }
      speakWrongLadder();
      lock(lockMs);
      return attempts; // המפעיל מחליט אם להדגיש את הצעד הבא
    },
    stepSound(n) { Sounds.count(n); },
    /* התרגיל נפתר. delay: כמה לחכות (עד שהאנימציה נגמרת) לפני הקונפטי. מרגע הקריאה
       אי אפשר ללחוץ יותר על התרגיל, כך שלחיצה כפולה לא נספרת פעמיים */
    done(anchorEl, delay = 0) {
      if (resolving) return;
      resolving = true;
      clearTimeout(lockTimer);
      if (delay) nextTimer = setTimeout(() => onCorrect(anchorEl), delay);
      else onCorrect(anchorEl);
    },
    question: () => q
  };

  /* ─── זרימת תרגילים ─── */
  function nextQuestion() {
    redoEntry = null;
    attempts = 0;
    revealMode = false;
    aidShown = false;

    if (test) {
      if (test.idx >= test.queue.length) { finishTest(); return; }
      q = test.queue[test.idx];
    } else {
      let entry = null;
      while (flush && flush.length && !entry) {
        const key = flush.shift();
        entry = redoList().find(r => keyOf(r.q) === key) || null;
      }
      if (flush && !entry) { flush = null; levelUp(); return; }
      if (!entry && freshLeft === 0) entry = dueRedo();
      if (entry) {
        q = reviveQuestion(entry.q);
        q.redo = true;
        redoEntry = entry;
      } else if (freshLeft > 0) {
        freshLeft--;
        q = genFresh(S().maxLevel, recent);
      } else {
        q = repeatSolved() || nextFresh();
      }
    }
    resolving = false; // רק כאן, כשיש שאלה חדשה: עד אז התרגיל הקודם עוד על המסך, ואסור ללחוץ עליו שוב
    pristine = redoEntry ? redoEntry.q : clone(q);
    remember(q);
    $('redo-tag').classList.toggle('hidden', !q.redo);

    createEngine.round++;
    const area = $('question-area');
    area.classList.remove('slim');
    area.style.animation = 'none';
    void area.offsetHeight;
    area.style.animation = '';

    $('screen-game').scrollTop = 0;
    config.renderQuestion(q, els(), false);

    const box = $('options');
    box.className = 'options';
    if (q.kind === 'build' && config.build) {
      box.innerHTML = '';
      box.style.gridTemplateColumns = '';
      config.build.render(q, { ...els(), optionsEl: box }, buildApi);
    } else {
      renderOptions(q);
    }

    updateTopbar();
    Speech.speak(q.speech);
    // q.listen: true - עד סוף ההקראה. מספר - ועוד כל כך הרבה מילישניות (תיפופים, הבזק...)
    lock(q.listen ? Math.max(THINK_MS, Math.min(12000, Speech.estimate(q.speech) + 250 + (Number(q.listen) > 1 ? q.listen : 0))) : THINK_MS);
  }

  function updateTopbar() {
    const st = S();
    const meter = $('star-meter');
    meter.innerHTML = '';
    $('screen-game').classList.toggle('test-mode', !!test);

    if (test) {
      $('level-badge').textContent = '🏅 מִבְחָן';
      test.queue.forEach((_, i) => {
        const r = test.results[i];
        meter.appendChild(el('span', 'test-slot' + (r === undefined ? '' : ' done'),
          r === undefined ? '⚪' : (r ? '✅' : '❌')));
      });
      return;
    }

    const L = LEVELS[st.maxLevel - 1];
    $('level-badge').textContent = `רָמָה ${st.maxLevel} ${L.icon}`;
    for (let i = 0; i < STARS_PER_LEVEL; i++) {
      meter.appendChild(el('span', 'star-slot' + (i < st.stars ? ' full' : ''), '⭐'));
    }
  }

  /* ─── עליית רמה ─── */
  function levelUp() {
    const st = S();
    Sounds.levelup();
    Confetti.rain();
    mascotHappy();

    /* סוף בלוק של רמות? קודם מבחן, ורק אחרי שעוברים אותו עולים רמה */
    if (TEST_EVERY && st.maxLevel % TEST_EVERY === 0) {
      st.pendingTest = true;
      App.save();
      nextTimer = setTimeout(() => showTestIntro(st.maxLevel), 1500);
      return;
    }
    advanceLevel();
  }

  function advanceLevel() {
    const st = S();
    if (st.maxLevel < LEVELS.length) {
      st.maxLevel++;
      st.stars = 0;
      App.save();
      updateTopbar();
      App.refreshHome();
      preloadVoice();
      nextTimer = setTimeout(() => showExplain(st.maxLevel, 'intro'), 1500);
    } else {
      st.stars = 0;
      flush = null;
      App.save();
      updateTopbar();
      Speech.speak(SAY.CHAMP);
      toast('🏆 אַלּוּף עָל! 🏆', 2600);
      nextTimer = setTimeout(nextQuestion, 3000);
    }
  }

  /* ─── מבחן ─── */
  /* הרמות שהמבחן שסוגר את blockEnd בודק (למשל 5 ← [1,2,3,4,5]) */
  function testBlock(blockEnd) {
    const lo = Math.max(1, blockEnd - TEST_EVERY + 1);
    const ids = [];
    for (let l = lo; l <= blockEnd; l++) ids.push(l);
    return ids;
  }

  /* שאלות המבחן: מספר שווה מכל רמה בבלוק, בערבוב, בלי חזרות */
  function buildTestQueue(ids) {
    const queue = [];
    const seen = [];
    let order = [];
    while (queue.length < TEST_LEN) {
      if (!order.length) order = shuffle(ids);
      const lvl = order.pop();
      const cand = genFresh(lvl, seen);
      seen.push(keyOf(cand));
      queue.push(cand);
    }
    return queue;
  }

  function showTestIntro(blockEnd, retro = false) {
    explainCtx = 'test-intro';
    pendingIntro = { blockEnd, retro };
    const ids = testBlock(blockEnd);
    const banner = $('explain-banner');
    banner.textContent = retro ? '🏅 מִבְחָן לְמֶדַלְיָה! 🏅' : '🏅 מִבְחָן! 🏅';
    banner.classList.remove('hidden');
    $('explain-icon').textContent = '📝';
    $('explain-name').textContent = `מִבְחָן עַל רָמוֹת ${ids[0]} עַד ${ids[ids.length - 1]}`;
    introText = SAY.TEST_INTRO(TEST_LEN);
    $('explain-text').textContent = introText;

    // הרמות שבמבחן - כרטיסים לחיצים שמזכירים מה למדנו
    const demoBox = $('explain-demo');
    demoBox.innerHTML = '';
    const row = el('div', 'level-list');
    ids.forEach(id => {
      const L = LEVELS[id - 1];
      const c = el('button', 'demo-card');
      c.appendChild(el('span', 'demo-main', L.icon));
      c.appendChild(el('span', 'demo-sub', L.name));
      c.addEventListener('click', () => { Sounds.click(); Speech.speak(`רמה ${id}!`); });
      row.appendChild(c);
    });
    demoBox.appendChild(row);

    $('btn-explain-start').textContent = 'מַתְחִילִים!';
    // מבחן חוזר נבחר מרצון מהאלבום - חייבת להיות דרך לצאת בלי לעשות אותו
    $('btn-explain-cancel').classList.toggle('hidden', !retro);
    openDialog('hmm');
    speakSoon(introText, retro ? 350 : 800);
  }

  function beginTest() {
    const { blockEnd, retro } = pendingIntro;
    const ids = testBlock(blockEnd);
    test = { levels: ids, blockEnd, retro, queue: buildTestQueue(ids), idx: 0, score: 0, results: [] };
    pendingIntro = null;
    recent = [];
    updateTopbar();
    nextQuestion();
  }

  /* התוצאה הראשונה של כל שאלה קובעת (טעות ואז לחיצה על התשובה החשופה = טעות) */
  function markTestSlot(i, ok) {
    if (!test) return;
    if (test.results[i] === undefined) test.results[i] = ok;
    const slot = $('star-meter').children[i];
    if (slot) {
      slot.textContent = test.results[i] ? '✅' : '❌';
      slot.classList.add('done');
    }
  }

  function finishTest() {
    const st = S();
    const total = test.queue.length;
    const passed = test.score >= TEST_PASS;
    const retro = test.retro;
    lastResult = { score: test.score, total, passed, retro, levels: test.levels, results: test.results.slice() };
    const blockEnd = test.blockEnd;
    test = null;
    if (!retro) st.pendingTest = false;
    st.medals = st.medals || [];
    if (passed) {
      if (!st.medals.includes(blockEnd)) st.medals.push(blockEnd);
      Sounds.party();
      Confetti.rain();
      mascotHappy();
    } else if (!retro) {
      // כישלון במבחן ההתקדמות מחזיר לתרגול; מבחן חוזר לא עולה כלום
      st.stars = 0;
    }
    App.save();
    App.refreshHome();
    updateTopbar();
    nextTimer = setTimeout(() => showTestResult(lastResult), 500);
  }

  function showTestResult(res) {
    explainCtx = 'test-result';
    const banner = $('explain-banner');
    banner.textContent = res.passed ? '🏅 קִבַּלְתָּ מֶדַלְיָה! 🏅' : '💪 עוֹד קְצָת אִמּוּן';
    banner.classList.remove('hidden');
    $('explain-icon').textContent = res.passed ? '🏆' : '🤗';
    $('explain-name').textContent = `${res.score} מִתּוֹךְ ${res.total} נָכוֹן!`;
    const text = res.passed ? SAY.TEST_PASSED : SAY.TEST_FAILED;
    $('explain-text').textContent = text;

    const demoBox = $('explain-demo');
    demoBox.innerHTML = '';
    const row = el('div', 'test-summary');
    for (let i = 0; i < res.total; i++) row.appendChild(el('span', 'test-slot done', res.results[i] ? '✅' : '❌'));
    demoBox.appendChild(row);

    $('btn-explain-start').textContent = res.passed ? 'מַמְשִׁיכִים!' : 'מִתְאַמְּנִים עוֹד!';
    $('btn-explain-cancel').classList.add('hidden');
    openDialog(res.passed ? 'yay' : 'hi');
    speakSoon(text, res.passed ? 900 : 350);
  }

  /* פתיחת החלון. m = התנוחה של הדמות שמציצה מעליו */
  function openDialog(m) {
    $('explain-friend').dataset.mood = m;
    $('overlay-explain').classList.remove('hidden');
  }

  /* הדיבור של חלון שנפתח מתחיל קצת אחריו, ומתבטל אם החלון נסגר קודם */
  let dialogTimer = null;
  function speakSoon(text, ms) {
    clearTimeout(dialogTimer);
    dialogTimer = setTimeout(() => Speech.speak(text), ms);
  }

  /* ─── חלון הסבר ─── */
  let explainText = ''; // מה שנאמר בחלון הפתוח (כפתור ההשמעה חוזר על אותו דבר בדיוק)

  function showExplain(levelId, ctx) {
    explainCtx = ctx;
    const L = LEVELS[levelId - 1];
    const banner = $('explain-banner');
    banner.textContent = '🎉 רָמָה חֲדָשָׁה! 🎉';
    banner.classList.toggle('hidden', !(ctx === 'intro' && levelId > 1));
    $('explain-icon').textContent = L.icon;
    // אין מקום לשורה אחת? השם יורד שלם לשורה הבאה, ולא נשבר באמצע
    $('explain-name').textContent = `רָמָה ${levelId}: `;
    $('explain-name').appendChild(el('span', 'whole', L.name));
    $('btn-explain-start').textContent = ctx === 'help' ? 'מַמְשִׁיכִים!' : 'מַתְחִילִים!';
    $('btn-explain-cancel').classList.add('hidden');

    const demoBox = $('explain-demo');
    demoBox.innerHTML = '';
    let dq = null;
    if (L.demoRender) {
      // דוגמה מיוחדת לרמה (למשל כרטיסי אותיות שאפשר ללחוץ ולשמוע)
      L.demoRender(demoBox);
    } else {
      const p = el('div', 'q-prompt'), v = el('div', 'q-visual'), x = el('div', 'q-expr ltr');
      demoBox.append(p, v, x);
      dq = L.demo();
      dq.levelId = levelId;
      config.renderQuestion(dq, { promptEl: p, visualEl: v, exprEl: x }, true);
    }

    // הסבר יכול להיבנות מהדוגמה שמוצגת כרגע, כדי שהמילים והציור יתאימו
    const text = typeof L.explain === 'function' ? L.explain(dq) : L.explain;
    $('explain-text').textContent = Voice.plain(text);
    explainText = (ctx === 'intro' && levelId > 1 ? 'רמה חדשה! ' : '') + text;

    const fresh = ctx === 'intro' && levelId > 1;
    openDialog(fresh ? 'yay' : 'hi');
    speakSoon(explainText, fresh ? 800 : 350); // עליית רמה: אחרי התרועה
  }

  function replayExplain() {
    if (explainCtx === 'test-intro') { Speech.speak(introText); return; }
    if (explainCtx === 'test-result' && lastResult) { Speech.speak(lastResult.passed ? SAY.TEST_PASSED : SAY.TEST_FAILED); return; }
    Speech.speak(explainText);
  }

  function closeExplain() {
    $('overlay-explain').classList.add('hidden');
    clearTimeout(dialogTimer);
    Speech.stop();
    Sounds.hush();
    const ctx = explainCtx;
    explainCtx = null;
    if (ctx === 'intro') {
      const st = S();
      st.explainedUpTo = Math.max(st.explainedUpTo, st.maxLevel);
      App.save();
      freshLeft = 2;
      flush = null;
      nextQuestion();
    } else if (ctx === 'test-intro') {
      beginTest();
    } else if (ctx === 'test-result') {
      // רק מבחן ההתקדמות מעלה רמה. אחרי מבחן חוזר חוזרים לתרגול הרגיל
      if (lastResult && lastResult.passed && !lastResult.retro) advanceLevel();
      else { updateTopbar(); nextQuestion(); }
    } else if (q) {
      Speech.speak(q.speech);
    }
  }

  /* ─── ההקלטות ───
     מביאים מראש את הקבצים שהרמות שבחלון (והרמה הבאה) צריכות: מגרילים מכל רמה כמה תרגילים
     ואוספים את מה שנאמר בהם. הרמה הנוכחית ראשונה */
  const SPOKEN = ['speech', 'sayRight', 'strategy', 'hint', 'revealSpeech', 'doneSpeech', 'afterSpeech', 'say', 'says'];
  function spokenIn(x, out) {
    Object.keys(x).forEach(k => {
      const v = x[k];
      if (v && typeof v === 'object') { if (k === 'says') v.forEach(t => out.push(t)); else spokenIn(v, out); }
      else if (typeof v === 'string' && SPOKEN.indexOf(k) >= 0) out.push(v);
    });
    return out;
  }
  function voiceTexts(few) {
    const hi = S().maxLevel, lo = Math.max(1, hi - (few ? 0 : WINDOW_SIZE - 1)), out = [];
    for (let l = few ? hi : Math.min(LEVELS.length, hi + 1); l >= lo; l--) {
      for (let i = 0; i < 8; i++) spokenIn(LEVELS[l - 1].gen(), out);
    }
    return out;
  }
  const preloadVoice = () => setTimeout(() => { try { Voice.preload(voiceTexts()); } catch (e) { console.error(e); } }, 50);

  /* ─── API ─── */
  return {
    voiceTexts,

    /* opts.testFor - להיכנס ישר למבחן חוזר של הבלוק שנסגר ברמה הזאת */
    open(opts = {}) {
      test = null;
      flush = null;
      q = null;
      streak = 0;
      preloadVoice();
      // תרגילים שמורים מתוכנית רמות ישנה (contentVersion השתנה) או מרמה שלא קיימת
      const ver = config.contentVersion || 1;
      if (S().redoVer !== ver) { S().redo = []; S().redoVer = ver; }
      S().redo = redoList().filter(r => r && r.q && r.q.levelId <= S().maxLevel);
      updateTopbar();
      const st = S();
      if (TEST_EVERY && opts.testFor) showTestIntro(opts.testFor, true);
      else if (TEST_EVERY && st.pendingTest) showTestIntro(st.maxLevel);
      else if (st.explainedUpTo < st.maxLevel) showExplain(st.maxLevel, 'intro');
      else nextQuestion();
    },

    /* האם אפשר לגשת עכשיו למבחן החוזר של הבלוק הזה (עברנו את הרמות, אין מדליה) */
    testAvailable(blockEnd) {
      const st = S();
      return !!TEST_EVERY && blockEnd % TEST_EVERY === 0 &&
        st.maxLevel > blockEnd && !(st.medals || []).includes(blockEnd);
    },

    stop() {
      createEngine.round++;
      clearTimeout(lockTimer);
      clearTimeout(nextTimer);
      clearTimeout(flyTimer);
      clearTimeout(dialogTimer);
      Speech.stop();
      Sounds.hush();
      test = null; // יציאה באמצע מבחן: המבחן יתחיל מחדש בכניסה הבאה (pendingTest נשמר)
      flush = null;
      pendingIntro = null;
      $('screen-game').classList.remove('test-mode');
    },

    sayQuestion() {
      if (q) Speech.speak(q.speech, { rate: q.replayRate || 0.92 });
    },

    showHelp() {
      if (q && !resolving) showExplain(q.levelId, 'help');
    },

    replayExplain,
    closeExplain,

    /* "לא עכשיו" בחלון של מבחן חוזר - סוגרים וחוזרים הביתה */
    cancelExplain() {
      $('overlay-explain').classList.add('hidden');
      $('btn-explain-cancel').classList.add('hidden');
      clearTimeout(dialogTimer);
      Speech.stop();
      explainCtx = null;
      pendingIntro = null;
      App.goHome();
    },

    applyLevelChange() {
      const st = S();
      st.stars = 0;
      st.explainedUpTo = st.maxLevel;
      st.pendingTest = false;
      test = null;
      pendingIntro = null;
      recent = [];
      solved = [];
      flush = null;
      st.redo = redoList().filter(r => r.q.levelId <= st.maxLevel);
      freshLeft = 0;
      App.save();
      if (!$('screen-game').classList.contains('hidden') && App.activeEngine === this) {
        updateTopbar();
        nextQuestion();
      }
    },

    current() { return q; },
    key: config.key,
    LEVELS,
    STARS_PER_LEVEL,
    TEST_EVERY,
    REDO_AFTER
  };
}

/* מספר התרגיל שעל המסך, משותף לכל המשחקים. פעולה מתוזמנת (Widgets.later) שנקבעה
   בתרגיל קודם מזהה לפיו שכבר עברו הלאה */
createEngine.round = 0;

/* המשפטים המשותפים לכל המשחקים. כולם מוקלטים (tools/voice), אז שינוי כאן דורש הקלטה חדשה */
createEngine.SAY = {
  PRAISE: ['כל הכבוד!', 'מעולה!', 'איזה יופי!', 'נכון מאוד!', 'אלוף!', 'מדהים!', 'וואו, נכון!', 'נהדר!', 'בדיוק!', 'מצוין!', 'איזה ראש!',
    'יופי של תשובה!', 'כן! נכון!'],
  STREAK: ['חמש ברצף! איזה אלוף!', 'עשר ברצף! וואו!'],
  ENCOURAGE: ['אופס, בוא ננסה שוב!', 'לא נורא, נסה עוד פעם!', 'כמעט! עוד ניסיון!', 'תחשוב עוד רגע, ותנסה שוב.', 'זה קצת קשה, אבל אתה יכול!'],
  REDO_PRAISE: ['כל הכבוד! הפעם הצלחת!', 'הצלחת! איזה יופי!', 'ידעתי שתצליח!'],
  REVEAL: 'הנה התשובה! תלחץ עליה.',
  CHAMP: 'סיימת את כל הרמות! אלוף!',
  TEST_INTRO: n => `מבחן קטן! ${n} שאלות, וניסיון אחד לכל שאלה. תחשוב טוב! בהצלחה!`,
  TEST_MISS: 'לא נורא! ממשיכים.',
  TEST_PASSED: 'עברת את המבחן! קיבלת מדליה!',
  TEST_FAILED: 'כמעט! נתאמן עוד קצת, וננסה שוב.'
};
