/* Service Worker - המשחק עובד גם בלי אינטרנט, ואפשר להתקין אותו כאפליקציה.
 *
 * שני מטמונים:
 *   CACHE   הדף, הקוד, העיצוב והגופנים של גרסה אחת. בכל עדכון הוא מתחלף כולו.
 *   MEDIA   התמונות (img) וההקלטות (audio). הוא נשאר בין גרסאות, כדי לא להוריד הכול שוב.
 *           לכן תמונה חדשה צריכה גם שם חדש.
 *
 * אחרי כל שינוי באתר מריצים:  node tools/bump.js
 * הוא מעלה את VERSION כאן ואת ה-?v= ב-index.html ביחד, ומעדכן את HASH. ככה ה-HTML מקבל תמיד
 * קבצים מאותה גרסה בדיוק, ודפדפן עם מטמון ישן לא מערבב קוד ישן עם HTML חדש.
 * tests/site.test.js נכשל אם שכחו. */

const VERSION = 19;
const HASH = 'f277e3388f9a';                      // טביעת אצבע של הקבצים שברשימה למטה
const CACHE = 'kidsgames-v' + VERSION;
const MEDIA = 'kidsgames-media-1';
const V = '?v=' + VERSION;

const ASSETS = [
  './',
  './index.html',
  './css/style.css' + V,
  './css/play.css' + V,
  './css/math.css' + V,
  './css/think.css' + V,
  './css/short.css' + V,
  './js/art-index.js' + V,
  './js/art.js' + V,
  './js/friends-rig.js' + V,
  './js/friends.js' + V,
  './js/sounds.js' + V,
  './js/voice-index.js' + V,
  './js/voice.js' + V,
  './js/speech.js' + V,
  './js/confetti.js' + V,
  './js/kit.js' + V,
  './js/levels.js' + V,
  './js/letters-levels.js' + V,
  './js/thinking-levels.js' + V,
  './js/thinking-more.js' + V,
  './js/count-levels.js' + V,
  './js/sounds-levels.js' + V,
  './js/grade1-levels.js' + V,
  './js/nikud-levels.js' + V,
  './js/engine.js' + V,
  './js/widgets.js' + V,
  './js/widgets-math.js' + V,
  './js/widgets-think.js' + V,
  './js/game.js' + V,
  './js/letters-game.js' + V,
  './js/thinking-game.js' + V,
  './js/new-games.js' + V,
  './js/progress.js' + V,
  './js/app.js' + V,
  './fonts/fredoka-hebrew-500-normal.woff2',
  './fonts/fredoka-hebrew-700-normal.woff2',
  './fonts/fredoka-latin-500-normal.woff2',
  './fonts/fredoka-latin-700-normal.woff2',
  './manifest.webmanifest',
  './icons/favicon.png',
  './icons/icon-192.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', ev => {
  // reload = ישר מהשרת. אחרת אפשר לקבל מהמטמון של הדפדפן index.html ישן יחד עם קוד חדש
  ev.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const saved = url => caches.open(CACHE).then(c => c.match(url));

/* הדף עצמו: מהרשת, כדי לקבל עדכונים. אין רשת, השרת החזיר שגיאה או שהוא לא עונה - הדף השמור.
 * את מה שהגיע מהרשת לא שומרים כאן: הדף השמור חייב להיות מאותה גרסה כמו הקוד השמור. */
function page(req) {
  const net = fetch(req);
  const good = net.then(res => (res.ok || res.type === 'opaqueredirect' ? res : saved('./index.html').then(s => s || res)));
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => saved('./index.html')).then(s => s || good);
  return Promise.race([good, slow]).catch(() => saved('./index.html').then(s => s || Response.error()));
}

/* קוד, עיצוב וגופנים: מהמטמון. קובץ עם אותו ?v= אף פעם לא משתנה, אז אין מה לרענן */
const asset = req => caches.open(CACHE).then(c => c.match(req)).then(hit => hit || fetch(req));

/* תמונות והקלטות: פעם אחת מהרשת, ומאז מהמטמון */
const media = req => caches.open(MEDIA).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
  if (res.status === 200) c.put(req, res.clone()).catch(() => { });
  return res;
})));

self.addEventListener('fetch', ev => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') ev.respondWith(page(req));
  else if (/\/(img|audio)\//.test(url.pathname)) ev.respondWith(media(req));
  else ev.respondWith(asset(req));
});

/* הדף שולח את הרשימה של כל התמונות וההקלטות. מביאים ברקע את מה שחסר, כדי שהכול יעבוד גם
 * בלי אינטרנט, ומוחקים את מה שכבר לא בשימוש. אם אין רשת - ננסה שוב בכניסה הבאה. */
let warming = null;
function warm(urls) {
  const want = new Set(urls.map(u => new URL(u, self.registration.scope).href));
  return caches.open(MEDIA).then(c => c.keys().then(keys => {
    const have = new Set(keys.map(k => k.url));
    const queue = Array.from(want).filter(u => !have.has(u));
    const next = () => {
      if (!queue.length) return null;
      const u = queue.shift();
      return fetch(u).then(res => (res.status === 200 ? c.put(u, res) : null)).catch(() => { queue.length = 0; }).then(next);
    };
    return Promise.all(keys.filter(k => !want.has(k.url)).map(k => c.delete(k)).concat(next(), next(), next()));
  }));
}

self.addEventListener('message', ev => {
  const d = ev.data;
  if (!d || d.type !== 'media' || !Array.isArray(d.urls) || !d.urls.length || warming) return;
  warming = warm(d.urls).catch(() => { }).then(() => { warming = null; });
  if (ev.waitUntil) ev.waitUntil(warming);
});
