/* ═══════════════ ניהול האפליקציה: מצב, מסכים, מפת הרמות, הגדרות, PWA ═══════════════ */

const App = (() => {
  const STORAGE_KEY = 'kidsgames-progress-v1';
  const BEFORE_KEY = 'kidsgames-progress-before'; // עותק של ההתקדמות מלפני שהרמות הסתדרו מחדש
  const $ = id => document.getElementById(id);

  /* כל המשחקים. key הוא גם שם הפרוסה ב-state, גם data-theme (הצבעים ב-style.css).
     title הוא השם שהילד קורא, עם ניקוד. name הוא מה שנאמר (כך הוא מוקלט) ומה שמופיע להורים בהגדרות */
  const GAMES = {
    count: { name: 'חשבון ראשון', title: 'חֶשְׁבּוֹן רִאשׁוֹן', icon: Friends.ICONS.count, badge: '1 2 3', engine: () => NewGames.count },
    sounds: { name: 'צלילים ואותיות', title: 'צְלִילִים וְאוֹתִיּוֹת', icon: Friends.ICONS.sounds, badge: 'א ב ג', engine: () => NewGames.sounds },
    thinking: { name: 'משחקי חשיבה', title: 'מִשְׂחֲקֵי חֲשִׁיבָה', icon: Friends.ICONS.thinking, badge: '🧩', engine: () => ThinkingGame },
    nikud: { name: 'ניקוד וקריאה', title: 'נִקּוּד וּקְרִיאָה', icon: Friends.ICONS.nikud, badge: 'בָּ', engine: () => NewGames.nikud },
    grade1: { name: "חשבון לכיתה\u00a0א'", title: "חֶשְׁבּוֹן לְכִתָּה\u00a0א'", icon: Friends.ICONS.grade1, badge: '5+3', engine: () => NewGames.grade1 },
    letters: { name: 'אותיות ומילים', title: 'אוֹתִיּוֹת וּמִלִּים', icon: Friends.ICONS.letters, badge: 'אבג', engine: () => LettersGame },
    math: { name: 'משחק החשבון', title: 'מִשְׂחַק הַחֶשְׁבּוֹן', icon: Friends.ICONS.math, badge: '7−2', engine: () => MathGame }
  };

  /* שני ילדים. בוחרים ילד במסך הראשון; ההתקדמות של כל משחק נשמרת בנפרד ממילא */
  const CHILDREN = {
    3: { icon: '🧸', label: 'גיל 3', title: 'גִּיל 3', games: ['count', 'sounds', 'thinking'] },
    6: { icon: '🎒', label: 'גיל 6', title: 'גִּיל 6', games: ['nikud', 'grade1', 'letters', 'math'] }
  };

  /* מה שנאמר מחוץ למשחקים. הכול מוקלט (tools/voice), אז שינוי כאן דורש הקלטה חדשה */
  const SAY = {
    BACK: 'איזה כיף שחזרת!',
    WHAT: 'מה נשחק היום?',
    GAME: key => GAMES[key].name + '!',
    LEVEL: n => `רמה ${n}!`
  };

  const GAME_SLICE = () => ({
    maxLevel: 1,       // הרמה הגבוהה שנפתחה (חלון הרמות נגזר ממנה)
    stars: 0,          // התקדמות לרמה הבאה
    explainedUpTo: 0,  // עד איזו רמה כבר הוצג הסבר
    totalStars: 0,
    answered: 0,
    firstTry: 0,
    medals: [],        // רמות שהמבחן אחריהן עבר (5, 10, ...) - מדליות במפה
    pendingTest: false, // הגיע הזמן למבחן ועוד לא נעשה (נשמר גם אם יצאו באמצע)
    redo: [],          // תרגילים שטעו בהם ועוד יחזרו (ראה engine.js)
    album: [],         // מדבקות ומדליות שאסף ברמות שכבר אין במפה
    curriculum: Progress.CURRICULUM // איזו תוכנית רמות השמירה הזאת מכירה (progress.js)
  });

  const DEFAULT_STATE = () => {
    const st = { v: 2, soundOn: true, speechOn: true, fullscreenOn: false };
    Object.keys(GAMES).forEach(k => { st[k] = GAME_SLICE(); });
    return st;
  };

  let state = load();
  let child = null;          // 3 או 6 - הילד שנבחר במסך הראשון
  let deferredInstall = null;
  let activeEngine = null;
  let mapGame = null;        // המשחק שהמפה שלו פתוחה
  const greeted = {};        // למי כבר אמרנו "איזה כיף שחזרת" מאז שהדף נפתח
  let wiped = false;         // אחרי איפוס לא שומרים יותר (אחרת הטעינה מחדש מחזירה הכול)

  /* ─── שמירה, טעינה ומיגרציה ─── */

  function migrate(raw) {
    if (!raw.v || raw.v === 1) {
      // גרסה 1: התקדמות החשבון ישבה בשורש - מעבירים לפרוסה, שומרים הכול
      raw = {
        v: 2,
        soundOn: raw.soundOn !== false,
        speechOn: raw.speechOn !== false,
        fullscreenOn: false,
        math: {
          maxLevel: raw.maxLevel || 1,
          stars: raw.stars || 0,
          explainedUpTo: raw.explainedUpTo || 0,
          totalStars: raw.totalStars || 0,
          answered: raw.answered || 0,
          firstTry: raw.firstTry || 0
        }
      };
    }
    // משחקים חדשים מתחילים מהתחלה, ושדות חסרים מושלמים. ואם הרמות הסתדרו מחדש
    // מאז השמירה - ההתקדמות עוברת למספרים של היום
    const st = Object.assign(DEFAULT_STATE(), raw);
    Object.keys(GAMES).forEach(k => {
      st[k] = Object.assign(GAME_SLICE(), raw[k]);
      if (raw[k]) Progress.upgrade(k, st[k], raw[k].curriculum);
    });
    return st;
  }

  /* אם משהו ישתבש במעבר, יש ממה לשחזר */
  function keepCopy(raw) {
    try { localStorage.setItem(BEFORE_KEY, raw); } catch (e) { /* אין מקום - ממשיכים בלי */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        if (raw.indexOf('"curriculum":' + Progress.CURRICULUM) < 0) keepCopy(raw);
        return migrate(JSON.parse(raw));
      }
    } catch (e) { /* אחסון חסום - משחקים בלי שמירה */ }
    return DEFAULT_STATE();
  }

  function save() {
    if (wiped) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* לא נורא */ }
  }

  /* ─── מסכים ─── */

  const SCREENS = ['screen-who', 'screen-home', 'screen-map', 'screen-game'];

  function show(screenId, theme) {
    SCREENS.forEach(id => $(id).classList.toggle('hidden', id !== screenId));
    document.body.dataset.screen = screenId;
    document.body.dataset.theme = theme || 'home';
    // שורת המצב של הטלפון בצבע השמיים של העולם
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = getComputedStyle(document.body).getPropertyValue('--sky1').trim();
  }

  function goHome() {
    if (activeEngine) activeEngine.stop();
    else Speech.stop();
    activeEngine = null;
    mapGame = null;
    if (!child) { show('screen-who'); return; }
    show('screen-home');
    refreshHome();
  }

  /* שתי הדמויות הגדולות על הכרטיסים, ומי שלא מצויר שם עומד על הדשא. נוגעים בו - והוא קופץ ומשמיע קול */
  function gatherFriends() {
    Object.keys(CHILDREN).forEach(age => Friends.fill($('who-' + age).querySelector('.who-pic'), 'child-' + age, 'hi', ['hi']));
    Object.keys(Friends.CRY).forEach(key => {
      const b = el('button', 'who-friend');
      b.appendChild(Friends.fill(el('span'), key, 'hi', ['hi', 'yay']));
      b.addEventListener('click', () => {
        Sounds.ensure();
        Friends.cheer(b.firstChild);
        Speech.speak(Friends.CRY[key]);
      });
      $('who-friends').appendChild(b);
    });
  }

  /* בחירת ילד: מסך הבית מציג רק את המשחקים שלו */
  function chooseChild(age) {
    child = age;
    document.body.dataset.child = String(age);
    Friends.fill($('switch-icon'), 'child-' + age, 'hi', ['hi']);
    $('switch-text').textContent = CHILDREN[age].title;
    Sounds.ensure();
    Sounds.click();
    show('screen-home');
    refreshHome();
    // בפעם הראשונה היום, למי שכבר שיחק: "איזה כיף שחזרת!"
    const games = CHILDREN[age].games, back = !greeted[age] && games.some(k => state[k].answered > 0);
    greeted[age] = true;
    Speech.speak((back ? SAY.BACK + ' ' : '') + SAY.WHAT);
    // ובינתיים מביאים את התמונות של המשחקים שלו, ואת ההקלטות של הרמה הנוכחית בכל משחק
    setTimeout(() => {
      Friends.preload(games);
      try { Voice.preload([].concat(...games.map(k => GAMES[k].engine().voiceTexts(true)))); } catch (e) { console.error(e); }
    }, 300);
  }

  function openGame(engine, opts) {
    Sounds.ensure();
    Sounds.click();
    // הלחיצה על הכרטיס היא מחוות משתמש - מותר לבקש כאן מסך מלא
    if (state.fullscreenOn && fsSupported() && !fsElement()) enterFullscreen();
    activeEngine = engine;
    mapGame = null;
    Friends.fill($('mascot'), engine.key, 'hmm');
    Friends.fill($('think-face'), engine.key, 'hmm', ['hmm']);
    Friends.fill($('explain-friend'), engine.key);
    $('screen-game').dataset.game = engine.key;
    show('screen-game', engine.key);
    $('screen-game').scrollTop = 0;
    engine.open(opts);
  }

  /* ─── מסך מלא (עם קידומות webkit/moz/ms לאנדרואיד ודפדפנים ישנים) ─── */

  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement ||
      document.mozFullScreenElement || document.msFullscreenElement || null;
  }

  function fsSupported() {
    const d = document.documentElement;
    return !!(d.requestFullscreen || d.webkitRequestFullscreen ||
      d.mozRequestFullScreen || d.msRequestFullscreen);
  }

  function enterFullscreen() {
    const d = document.documentElement;
    const fn = d.requestFullscreen || d.webkitRequestFullscreen ||
      d.mozRequestFullScreen || d.msRequestFullscreen;
    if (!fn) return;
    try {
      const p = fn.call(d);
      if (p && p.catch) p.catch(() => { });
    } catch (e) { }
    // נעילת המסך לאורך - עובדת רק בתוך מסך מלא, ולא בכל הדפדפנים
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('portrait').catch(() => { });
      }
    } catch (e) { }
  }

  function exitFullscreen() {
    const fn = document.exitFullscreen || document.webkitExitFullscreen ||
      document.webkitCancelFullScreen || document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (!fn) return;
    try {
      const p = fn.call(document);
      if (p && p.catch) p.catch(() => { });
    } catch (e) { }
  }

  /* הדמות עומדת בפינה, גדולה ככל שמתאפשר בלי להסתיר תשובה, והטבעת של זמן החשיבה היא בועת
     המחשבה שלה (roomy). אין מקום לשתיהן? הטבעת חוזרת אל מתחת לתשובות, והדמות מתכווצת או נעלמת.
     offsetTop ולא getBoundingClientRect: אנימציות של כניסה לא מזיזות אותו */
  const BUBBLE = 206; // רוחב בועת המחשבה
  function tuckMascot() {
    const game = $('screen-game');
    if (game.classList.contains('hidden')) return;
    const boxes = Array.from(document.querySelectorAll('#question-area, #options > *')).map(x => {
      let left = game.offsetLeft, top = game.offsetTop - game.scrollTop;
      for (let p = x; p && p !== game; p = p.offsetParent) { left += p.offsetLeft; top += p.offsetTop; }
      return { left, top, right: left + x.offsetWidth, bottom: top + x.offsetHeight };
    });
    const H = window.innerHeight;
    // האם פינה ברוחב w ובגובה h פנויה
    const free = (w, h) => !boxes.some(c => c.right > c.left && c.left < w && c.bottom > H - h);
    const size = [150, 128, 106, 88].find(m => m <= H * 0.2 && free(m + BUBBLE, m + 18));
    const small = size || [84, 68, 54].find(m => free(m, m + 10));
    game.classList.toggle('roomy', !!size);
    game.classList.toggle('alone', !small);
    // גם לטבעת אין מקום מתחת לתשובות: היא יושבת עליהן, ממילא הן נעולות באותו זמן
    game.classList.toggle('over', !size && Math.max(...boxes.map(c => c.bottom)) + game.scrollTop > H - 54);
    $('mascot').classList.toggle('away', !small);
    if (small) document.body.style.setProperty('--m', small + 'px'); // על כל הדף: גם ההודעות נעזרות בו
  }
  function watchMascot() {
    let t = null;
    const soon = () => { tuckMascot(); clearTimeout(t); t = setTimeout(tuckMascot, 150); };
    const eye = new MutationObserver(soon);
    ['question-area', 'options'].forEach(id => eye.observe($(id), { childList: true, subtree: true }));
    window.addEventListener('resize', soon);
    $('screen-game').addEventListener('scroll', soon);
  }

  function setupFullscreen() {
    const btn = $('btn-fullscreen');
    if (!fsSupported()) return; // הכפתור נשאר מוסתר (למשל באייפון)
    btn.classList.remove('hidden');

    const sync = () => {
      const on = !!fsElement();
      $('fs-icon-expand').classList.toggle('hidden', on);
      $('fs-icon-compress').classList.toggle('hidden', !on);
    };
    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange']
      .forEach(ev => document.addEventListener(ev, sync));

    btn.addEventListener('click', () => {
      Sounds.click();
      if (fsElement()) {
        state.fullscreenOn = false;
        exitFullscreen();
      } else {
        state.fullscreenOn = true;
        enterFullscreen();
      }
      save();
    });

    // מצב דביק: אם הילד יצא בטעות (מחוות "אחורה" באנדרואיד יוצאת ממסך מלא),
    // הלחיצה הבאה מחזירה אותו. כיבוי אמיתי - דרך הכפתור. click ולא pointerdown:
    // במגע, הדפדפן מרשה מסך מלא רק כשהאצבע כבר התרוממה.
    document.addEventListener('click', ev => {
      if (ev.target.closest && ev.target.closest('#btn-fullscreen')) return;
      if (state.fullscreenOn && !fsElement()) enterFullscreen();
    });
  }

  /* ─── מסך הבית: כרטיס לכל משחק ─── */

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function cardFor(key) {
    const g = GAMES[key], slice = state[key], engine = g.engine();
    const total = engine.LEVELS.length;
    const card = el('div', 'game-card');
    card.dataset.game = key;

    const main = el('button', 'card-main');
    main.id = 'card-' + key;
    const friend = Friends.fill(el('span', 'card-friend'), key, 'hi', ['hi', 'yay']);
    friend.appendChild(el('span', 'card-badge', g.badge));
    const body = el('span', 'card-body');
    body.appendChild(el('span', 'card-name', g.title));
    body.appendChild(el('span', 'card-info', `רָמָה ${slice.maxLevel} מִתּוֹךְ ${total}`));
    const bar = el('span', 'card-bar'), fill = el('i');
    // המד מתקדם גם בתוך הרמה, כדי שכל כוכב ייראה
    const part = (slice.maxLevel - 1 + Math.min(1, slice.stars / engine.STARS_PER_LEVEL)) / total;
    fill.style.width = Math.max(3, Math.round(part * 100)) + '%';
    bar.appendChild(fill);
    body.appendChild(bar);
    main.append(friend, body);
    main.addEventListener('click', () => openGame(engine));

    const map = el('button', 'card-map', '🗺️');
    map.title = 'המפה והמדבקות';
    map.addEventListener('click', () => openMap(key));
    card.append(main, map);
    return card;
  }

  function refreshHome() {
    // מוקשח: תקלה קוסמטית כאן לא תפיל את שאר האפליקציה
    if (!child) return;
    const box = $('cards');
    box.innerHTML = '';
    CHILDREN[child].games.forEach(key => {
      try { box.appendChild(cardFor(key)); } catch (e) { console.error(e); }
    });
    const total = CHILDREN[child].games.reduce((sum, k) => sum + state[k].totalStars, 0);
    $('total-stars').textContent = total > 0 ? `⭐ ${total}` : '';
  }

  /* ─── מפת הרמות: שביל מתפתל עם מדבקה לכל רמה ─── */

  const STEP_Y = 104;

  function openMap(key) {
    mapGame = key;
    Sounds.click();
    const g = GAMES[key];
    $('map-title').textContent = g.title;
    show('screen-map', key);
    drawMap(key);
    Speech.speak(SAY.GAME(key));
  }

  function drawMap(key) {
    const box = $('map-path'), engine = GAMES[key].engine(), slice = state[key];
    const every = engine.TEST_EVERY || 0;
    box.innerHTML = '';
    drawAlbum(slice.album);

    // כל תחנה: רמה, או מדליה שאחרי כל בלוק
    const stops = [];
    engine.LEVELS.forEach(L => {
      stops.push({ L });
      if (every && L.id % every === 0) stops.push({ medal: L.id });
    });

    const w = box.clientWidth || 340, h = 80 + stops.length * STEP_Y;
    box.style.height = h + 'px';
    const pos = i => ({ x: w / 2 + Math.sin(i * 0.95) * (w / 2 - 58), y: 110 + i * STEP_Y });
    const curve = (a, b) => {
      let d = '';
      for (let i = a; i <= b; i++) {
        const p = pos(i);
        if (i === a) { d = `M${p.x} ${p.y}`; continue; }
        const q = pos(i - 1), my = (p.y + q.y) / 2;
        d += ` C${q.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`;
      }
      return d;
    };
    let here = stops.findIndex(s => s.L && s.L.id === slice.maxLevel);
    if (slice.pendingTest && stops[here + 1] && stops[here + 1].medal) here++;
    const all = curve(0, stops.length - 1);
    const road = el('div');
    road.innerHTML = `<svg class="road" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">` +
      `<path class="road-bed" d="${all}"/><path class="road-line" d="${all}"/>` +
      (here > 0 ? `<path class="road-done" d="${curve(0, here)}"/>` : '') + '</svg>';
    box.appendChild(road.firstChild);

    stops.forEach((s, i) => {
      const b = s.L ? stickerFor(s.L, slice, engine) : medalFor(s.medal, every, slice, engine);
      const p = pos(i);
      b.style.left = p.x + 'px';
      b.style.top = p.y + 'px';
      box.appendChild(b);
      if (i === here) {
        // הדמות עומדת ליד התחנה, בצד שיש בו יותר מקום
        const me = Friends.fill(el('div', 'map-me'), key, 'hi', ['hi']);
        me.style.left = p.x + (p.x > w / 2 ? -100 : 100) + 'px';
        me.style.top = p.y + 'px';
        box.appendChild(me);
      }
    });
    const y = box.offsetTop + pos(Math.max(0, here)).y; // המסלול מתחיל מתחת לפס המדבקות, אם יש
    $('screen-map').scrollTop = Math.max(0, y - window.innerHeight * 0.45);
  }

  /* מעל המפה: מה שאסף ברמות שירדו ממנה */
  function drawAlbum(album) {
    const box = $('map-album');
    box.innerHTML = '';
    box.classList.toggle('hidden', !album.length);
    if (!album.length) return;
    box.appendChild(el('h3', '', 'מַדְבֵּקוֹת שֶׁכְּבָר אָסַפְתָּ'));
    album.forEach(icon => {
      const b = el('button', 'stkr earned', icon);
      b.addEventListener('click', () => { pressed(b); Sounds.sticker(); });
      box.appendChild(b);
    });
  }

  function pressed(b) {
    b.classList.remove('boing');
    void b.offsetWidth;
    b.classList.add('boing');
  }

  function stickerFor(L, slice, engine) {
    const earned = L.id < slice.maxLevel, current = L.id === slice.maxLevel;
    const b = el('button', 'stkr ' + (earned ? 'earned' : current ? 'current' : 'locked'), L.icon);
    b.appendChild(el('span', 'num', String(L.id)));
    b.title = earned || current ? `רָמָה ${L.id}: ${L.name}` : 'מדבקה נעולה';
    b.addEventListener('click', () => {
      pressed(b);
      if (current) { openGame(engine); return; }
      if (earned) {
        Sounds.sticker();
        Speech.speak(SAY.LEVEL(L.id), { lead: 500 });
        toastHint(`רָמָה ${L.id}: ${L.name}`);
      } else Sounds.tick();
    });
    return b;
  }

  /* מדליית מבחן. מדליה שלא נאספה אבל הרמות שלה כבר מאחורינו (למשל ילד שהתקדם
     לפני שהמבחנים היו קיימים) נשארת פתוחה: לוחצים עליה ונכנסים ישר לאותו מבחן. */
  function medalFor(levelId, testEvery, slice, engine) {
    const got = (slice.medals || []).includes(levelId);
    const avail = !got && engine.testAvailable && engine.testAvailable(levelId);
    const lo = levelId - testEvery + 1;
    const m = el('button', 'stkr medal ' + (got ? 'earned' : avail ? 'ready' : 'locked'), '🏅');
    m.title = got ? `מדליה: עברת את המבחן על רמות ${lo}-${levelId}`
      : avail ? `לחץ כדי לעשות את המבחן על רמות ${lo}-${levelId} ולקבל מדליה`
        : `מדליה נעולה: עוברים את המבחן של רמות ${lo}-${levelId}`;
    m.addEventListener('click', () => {
      pressed(m);
      if (got) {
        Sounds.sticker();
        toastHint(`🏅 עָבַרְתָּ אֶת הַמִּבְחָן עַל רָמוֹת ${lo}-${levelId}`);
      } else if (avail) {
        openGame(engine, { testFor: levelId });
      } else {
        Sounds.tick();
        toastHint(`מֶדַלְיָה לְמִי שֶׁעוֹבֵר אֶת הַמִּבְחָן עַל רָמוֹת ${lo}-${levelId}`);
      }
    });
    return m;
  }

  /* ─── אזור הורים (לחיצה ארוכה על גלגל השיניים) ─── */

  function setupParentGate() {
    const gear = $('btn-settings');
    let holdTimer = null;

    const start = () => {
      gear.classList.add('holding');
      holdTimer = setTimeout(() => {
        gear.classList.remove('holding');
        holdTimer = null;
        openSettings();
      }, 1500);
    };
    const cancel = (showHint) => {
      gear.classList.remove('holding');
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
        if (showHint) toastHint('להורים: החזיקו את הכפתור לחוץ 🔒');
      }
    };

    gear.addEventListener('pointerdown', ev => { ev.preventDefault(); start(); });
    gear.addEventListener('pointerup', () => cancel(true));
    gear.addEventListener('pointerleave', () => cancel(false));
    gear.addEventListener('pointercancel', () => cancel(false));
    gear.addEventListener('contextmenu', ev => ev.preventDefault());
  }

  let hintTimer = null;
  function toastHint(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => t.classList.add('hidden'), 1800);
  }

  function openSettings() {
    Sounds.click();
    updateSettingsUI();
    $('overlay-settings').classList.remove('hidden');
  }

  function updateSettingsUI() {
    const sSound = $('set-sound'), sSpeech = $('set-speech');
    sSound.textContent = state.soundOn ? 'פועל 🔔' : 'כבוי 🔕';
    sSound.classList.toggle('off', !state.soundOn);
    sSpeech.textContent = state.speechOn ? 'פועל 🗣️' : 'כבוי 🤐';
    sSpeech.classList.toggle('off', !state.speechOn);

    Object.keys(GAMES).forEach(k => { $('set-val-' + k).textContent = String(state[k].maxLevel); });

    // נתונים לכל ילד בנפרד
    const lines = Object.keys(CHILDREN).map(age => {
      const ks = CHILDREN[age].games;
      const ans = ks.reduce((s, k) => s + state[k].answered, 0);
      const first = ks.reduce((s, k) => s + state[k].firstTry, 0);
      const redo = ks.reduce((s, k) => s + (state[k].redo || []).length, 0);
      return `${CHILDREN[age].label}: ${ans} תרגילים` +
        (ans ? ` · ${Math.round(100 * first / ans)}% נכון בניסיון ראשון` : '') +
        (redo ? ` · ${redo} תרגילים שטעה בהם עוד יחזרו` : '');
    });
    const box = $('set-stats');
    box.innerHTML = '';
    lines.forEach(t => box.appendChild(el('div', '', t)));
  }

  /* שורת התאמת רמה לכל משחק, לפי ילד */
  function buildLevelAdjusters() {
    const box = $('set-levels');
    Object.keys(CHILDREN).forEach(age => {
      box.appendChild(el('div', 'set-child', `${CHILDREN[age].icon} ${CHILDREN[age].label}: באיזו רמה מתחילים?`));
      CHILDREN[age].games.forEach(k => {
        const row = el('div', 'set-row');
        const adj = el('div', 'level-adjust');
        const down = el('button', 'btn small', '−'), up = el('button', 'btn small', '+');
        const val = el('span', 'lvl-val', '1');
        val.id = 'set-val-' + k;
        down.id = 'set-down-' + k;
        up.id = 'set-up-' + k;
        const move = d => {
          const next = state[k].maxLevel + d;
          if (next < 1 || next > GAMES[k].engine().LEVELS.length) return;
          state[k].maxLevel = next;
          GAMES[k].engine().applyLevelChange();
          updateSettingsUI();
        };
        down.addEventListener('click', () => move(-1));
        up.addEventListener('click', () => move(1));
        adj.append(down, val, up);
        row.append(el('span', '', `${GAMES[k].icon} ${GAMES[k].name}`), adj);
        box.appendChild(row);
      });
    });
  }

  function setupSettings() {
    buildLevelAdjusters();

    $('set-close').addEventListener('click', () => {
      $('overlay-settings').classList.add('hidden');
      refreshHome();
    });

    $('set-sound').addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      Sounds.setEnabled(state.soundOn);
      save();
      updateSettingsUI();
      if (state.soundOn) Sounds.correct();
    });

    $('set-speech').addEventListener('click', () => {
      state.speechOn = !state.speechOn;
      Speech.setEnabled(state.speechOn);
      save();
      updateSettingsUI();
      if (state.speechOn) Speech.speak('כל הכבוד!');
    });

    $('set-test-voice').addEventListener('click', () => {
      Speech.speak('כל הכבוד! 1, 2, 3. כמה יש?');
    });

    $('set-reset').addEventListener('click', () => {
      $('overlay-confirm').classList.remove('hidden');
    });

    $('confirm-no').addEventListener('click', () => {
      $('overlay-confirm').classList.add('hidden');
    });

    $('confirm-yes').addEventListener('click', () => {
      wiped = true;
      try { [STORAGE_KEY, BEFORE_KEY].forEach(k => localStorage.removeItem(k)); } catch (e) { }
      location.reload();
    });
  }

  /* ─── התקנה כאפליקציה ─── */

  function setupInstall() {
    window.addEventListener('beforeinstallprompt', ev => {
      ev.preventDefault();
      deferredInstall = ev;
      $('btn-install').classList.remove('hidden');
    });

    $('btn-install').addEventListener('click', async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      $('btn-install').classList.add('hidden');
    });

    window.addEventListener('appinstalled', () => {
      $('btn-install').classList.add('hidden');
    });
  }

  function registerSW() {
    const sw = navigator.serviceWorker;
    if (!sw || location.protocol.indexOf('http') !== 0) return;
    sw.register('./sw.js').catch(() => { });
    // כשהדף כבר עלה ונרגע: לבקש ממנו להביא ברקע את כל התמונות וההקלטות, למשחק בלי אינטרנט
    const fetchMedia = () => setTimeout(() => {
      if (sw.controller && !(navigator.connection && navigator.connection.saveData)) {
        sw.controller.postMessage({ type: 'media', urls: Friends.files().concat(Art.files(), Voice.files()) });
      }
    }, 6000);
    fetchMedia();
    sw.addEventListener('controllerchange', fetchMedia); // גרסה חדשה נכנסה לפעולה
  }

  /* ─── אתחול ─── */

  function init() {
    // קודם כל מחווטים את הכפתורים החיוניים - שום שגיאה בהמשך האתחול
    // לא תשאיר מסך שאי אפשר ללחוץ עליו (לקח מתקלת גרסאות אמיתית!)
    $('who-3').addEventListener('click', () => chooseChild(3));
    $('who-6').addEventListener('click', () => chooseChild(6));
    $('btn-switch').addEventListener('click', () => { Sounds.click(); child = null; show('screen-who'); });
    $('map-back').addEventListener('click', () => { Sounds.click(); goHome(); });
    $('map-play').addEventListener('click', () => { if (mapGame) openGame(GAMES[mapGame].engine()); });
    $('btn-back').addEventListener('click', () => { Sounds.click(); goHome(); });
    $('btn-say').addEventListener('click', () => { Sounds.click(); if (activeEngine) activeEngine.sayQuestion(); });
    $('btn-help').addEventListener('click', () => { Sounds.click(); if (activeEngine) activeEngine.showHelp(); });
    $('btn-explain-replay').addEventListener('click', () => { Sounds.click(); if (activeEngine) activeEngine.replayExplain(); });
    $('btn-explain-start').addEventListener('click', () => { Sounds.click(); if (activeEngine) activeEngine.closeExplain(); });
    $('btn-explain-cancel').addEventListener('click', () => { Sounds.click(); if (activeEngine) activeEngine.cancelExplain(); });
    show('screen-who');

    try { gatherFriends(); } catch (e) { console.error(e); }
    try { Art.start(); } catch (e) { console.error(e); } // בלי תמונות יש פשוט אמוג'י רגיל
    // רמה שמורה שכבר לא קיימת (אם תוכנית הרמות תתקצר) חוזרת לגבולות
    Object.keys(GAMES).forEach(k => {
      try {
        const n = GAMES[k].engine().LEVELS.length;
        state[k].maxLevel = Math.min(n, Math.max(1, state[k].maxLevel));
      } catch (e) { console.error(e); }
    });

    Speech.init();
    Sounds.setEnabled(state.soundOn);
    Speech.setEnabled(state.speechOn);
    Speech.setTalkListener(talking => {
      ['mascot', 'explain-friend', 'btn-say'].forEach(id => $(id).classList.toggle('talking', talking));
    });
    watchMascot();

    setupParentGate();
    setupSettings();
    setupInstall();
    setupFullscreen();
    registerSW();
    MathGame.init();

    // מה שכל המשחקים אומרים מגיע עוד לפני הנגיעה הראשונה. השמע עצמו מתעורר רק בנגיעה
    setTimeout(() => {
      const S = createEngine.SAY;
      Voice.preload([SAY.BACK, SAY.WHAT, '1, 2, 3, 4, 5', S.REVEAL].concat(S.PRAISE, S.PRAISE, S.ENCOURAGE, S.REDO_PRAISE,
        Object.keys(Friends.CRY).map(k => Friends.CRY[k])));
    }, 700);
    document.addEventListener('click', () => { Sounds.ensure(); Voice.warm(); }, { once: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { save(); Speech.stop(); }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    get state() { return state; },
    get activeEngine() { return activeEngine; },
    get child() { return child; },
    GAMES,
    CHILDREN,
    SAY,
    chooseChild,
    openMap,
    openGame,
    save,
    refreshHome,
    goHome
  };
})();

/* חשיפה לבדיקות אוטומטיות */
window.__KG = {
  App, NewGames, Widgets,
  get Game() { return MathGame; },
  get LettersGame() { return LettersGame; },
  get ThinkingGame() { return ThinkingGame; },
  Levels,
  get LettersLevels() { return LettersLevels; },
  get ThinkingLevels() { return ThinkingLevels; }
};
