/* ═══════════════ החברים והעולמות ═══════════════
 * לכל משחק יש חיה שמלווה אותו, ועולם משלו ברקע (img/worlds, הצבעים והתמונה ב-css/style.css).
 * לכל חיה שלוש תנוחות:
 *   hi  עומדת ומנופפת     hmm  חושבת יחד עם הילד (בזמן הנעילה)     yay  קופצת משמחה
 * כל התנוחות נמצאות בדף יחד ורק אחת נראית (לפי data-mood), כדי שההחלפה תהיה מיידית.
 * ויש גם שתי דמויות גדולות לבחירת הילד במסך הראשון (KIDS).
 *
 * כל תנוחה היא בובה: גוף, ידיים, רגליים, זנב ועפעפיים, שכולם באים מתמונה אחת.
 * js/friends-rig.js אומר איפה כל חלק ומה המפרק שלו, וב-css/style.css התנועות (limbWave ואחרות).
 * איך חותכים את החלקים: tools/friends/build.py.
 *
 * תמונה שלא נטענה מתחלפת באמוג'י של המשחק.
 * הדפדפן שומר תמונות לתמיד לפי השם שלהן, אז חיתוך חדש צריך גם מספר גרסה חדש (הוא חלק מהשם). */

const Friends = (() => {
  const ICONS = { count: '🐸', sounds: '🦜', thinking: '🐻', nikud: '🦁', grade1: '🐵', letters: '🦉', math: '🦊' };
  /* הקול של מי שעומד במסך הראשון. מוקלט, חבילת friends ב-tools/voice/clips.js */
  const CRY = { count: '{frog|קווה קווה}', sounds: '{parrot|קרקר}', grade1: '{monkey|הו הו הא הא}', letters: '{owl|הו הו}', math: '{fox|יאפ יאפ}' };
  const POSES = ['hi', 'hmm', 'yay'];
  const KEYS = Object.keys(ICONS);
  const KIDS = { 'child-3': '🧸', 'child-6': '🎒' };
  const RIG = typeof FRIENDS_RIG !== 'undefined' ? FRIENDS_RIG : require('./friends-rig.js');

  const url = (key, pose) => `./img/friends/${key}-${pose}-${RIG.version}.webp`;
  const world = key => `./img/worlds/${key}.webp`;
  const files = () => [].concat(...KEYS.map(k => POSES.map(p => url(k, p))), Object.keys(KIDS).map(k => url(k, 'hi')),
    KEYS.concat('home').map(world));

  const pc = v => Math.round(v * 100) / 100 + '%';

  /* תנוחה אחת: כל החלקים מהאחורי לקדמי, כל אחד במקום שלו ועם המפרק שסביבו הוא מסתובב. הכול באחוזים, אז הגודל חופשי */
  function puppet(key, pose) {
    const box = document.createElement('span'), src = url(key, pose);
    const [W, H, size, parts] = RIG.poses[`${key}-${pose}`], unit = size / 100;
    box.className = 'pose ' + pose;
    parts.forEach(([kind, x, y, w, h, ax, ay, jx, jy, up, down]) => {
      const i = document.createElement('i'), s = i.style;
      i.className = kind;
      s.left = pc(x / unit); s.top = pc(y / unit); s.width = pc(w / unit); s.height = pc(h / unit);
      s.backgroundImage = `url(${src})`;
      s.backgroundSize = `${pc(W / w * 100)} ${pc(H / h * 100)}`;
      s.backgroundPosition = `${pc(W > w ? ax / (W - w) * 100 : 0)} ${pc(H > h ? ay / (H - h) * 100 : 0)}`;
      if (jx !== undefined) {
        s.transformOrigin = `${pc((jx - x) / w * 100)} ${pc((jy - y) / h * 100)}`;
        s.setProperty('--u', up + 'deg');
        s.setProperty('--d', down + 'deg');
      }
      box.appendChild(i);
    });
    const probe = new Image();
    probe.onerror = () => { box.className = `pose ${pose} plain`; box.textContent = ICONS[key] || KIDS[key]; };
    probe.src = src;
    return box;
  }

  /* שמה בתוך box את החיה של המשחק */
  function fill(box, key, mood, poses) {
    box.dataset.mood = mood || 'hi';
    if (box.dataset.friend === key) return box;
    box.dataset.friend = key;
    box.innerHTML = '';
    box.classList.add('friend');
    box.style.setProperty('--t', -KEYS.indexOf(key) * 0.86 - 0.9 + 's'); // כל אחד מתחיל בנקודה אחרת, ולא כולם מנופפים יחד
    (poses || POSES).forEach(p => box.appendChild(puppet(key, p)));
    return box;
  }

  /* קפיצת שמחה קצרה, ובחזרה לעמידה */
  function cheer(box) {
    clearTimeout(box.cheering);
    box.dataset.mood = 'yay';
    box.classList.remove('happy');
    void box.offsetWidth;
    box.classList.add('happy');
    box.cheering = setTimeout(() => { box.dataset.mood = 'hi'; }, 1300);
  }

  /* מביאה מראש את מה שהילד עומד לראות: התנוחות והעולמות של המשחקים שלו */
  function preload(keys) {
    keys.forEach(k => POSES.map(p => url(k, p)).concat(world(k)).forEach(u => { new Image().src = u; }));
  }

  return { ICONS, CRY, POSES, KEYS, url, world, files, fill, cheer, preload };
})();

if (typeof module !== 'undefined') module.exports = Friends;
