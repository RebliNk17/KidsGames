/* ═══════════════ החברים והעולמות ═══════════════
 * לכל משחק יש חיה שמלווה אותו, ועולם משלו ברקע (img/worlds, הצבעים והתמונה ב-css/style.css).
 * לכל חיה שלוש תנוחות:
 *   hi  עומדת ומנופפת     hmm  חושבת יחד עם הילד (בזמן הנעילה)     yay  קופצת משמחה
 * כל התנוחות נמצאות בדף יחד ורק אחת נראית (לפי data-mood), כדי שההחלפה תהיה מיידית.
 *
 * תמונה שלא נטענה מתחלפת באמוג'י של המשחק.
 * הדפדפן שומר תמונות לתמיד לפי השם שלהן, אז תמונה חדשה צריכה גם שם חדש. */

const Friends = (() => {
  const ICONS = { count: '🐸', sounds: '🦜', thinking: '🐻', nikud: '🦁', grade1: '🐵', letters: '🦉', math: '🦊' };
  /* הקול של מי שעומד במסך הראשון. מוקלט, חבילת friends ב-tools/voice/clips.js */
  const CRY = { count: '{frog|קווה קווה}', sounds: '{parrot|קרקר}', grade1: '{monkey|הו הו הא הא}', letters: '{owl|הו הו}', math: '{fox|יאפ יאפ}' };
  const POSES = ['hi', 'hmm', 'yay'];
  const KEYS = Object.keys(ICONS);

  const url = (key, pose) => `./img/friends/${key}-${pose}.webp`;
  const world = key => `./img/worlds/${key}.webp`;
  const files = () => [].concat(...KEYS.map(k => POSES.map(p => url(k, p))), KEYS.concat('home').map(world),
    ['./img/friends/child-3.webp', './img/friends/child-6.webp']);

  function img(key, pose) {
    const i = document.createElement('img');
    i.className = 'pose ' + pose;
    i.alt = '';
    i.draggable = false;
    i.onerror = () => {
      const s = document.createElement('span');
      s.className = i.className + ' plain';
      s.textContent = ICONS[key];
      if (i.parentNode) i.parentNode.replaceChild(s, i);
    };
    i.src = url(key, pose);
    return i;
  }

  /* שמה בתוך box את החיה של המשחק */
  function fill(box, key, mood, poses) {
    box.dataset.mood = mood || 'hi';
    if (box.dataset.friend === key) return box;
    box.dataset.friend = key;
    box.innerHTML = '';
    box.classList.add('friend');
    (poses || POSES).forEach(p => box.appendChild(img(key, p)));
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
