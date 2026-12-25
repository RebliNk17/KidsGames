/* ═══════════════ הקול המוקלט ═══════════════
 * כל מה שהמשחקים אומרים מורכב מהקלטות קצרות (מילים, מספרים, הברות ומשפטים) של אותה
 * קריינית. ההקלטות ארוזות בכמה קבצים בתיקייה audio/, וב-js/voice-index.js רשום לכל
 * הקלטה באיזה קובץ היא, מאיפה עד איפה, וכמה היא נמשכת.
 *
 * plan(text) מפרק משפט להקלטות: מנרמל (בלי ניקוד ופיסוק, ספרות הופכות למילים) ומחפש
 * את החלוקה עם הכי מעט חתיכות. אם אפילו מילה אחת לא מוקלטת - ok=false, ו-Speech
 * מקריא את כל המשפט בקול הדפדפן. אף פעם לא מערבבים שני קולות באותו משפט.
 *
 * סוגריים מסולסלים בתוך טקסט ({ba}, {אות ב}) מצביעים על הקלטה מסוימת - ראה tokenText.
 * סוגריים מרובעים ([כלב!]) הם תוספת: היא נאמרת רק אם היא מוקלטת, ואם לא - מוותרים
 * עליה, כדי שמילה אחת חסרה לא תעביר את כל המשפט לקול הדפדפן - ראה fit. */

const Voice = (() => {
  const IDX = typeof VOICE_INDEX !== 'undefined' ? VOICE_INDEX
    : (typeof require !== 'undefined' ? require('./voice-index.js') : { packs: [], clips: {} });
  const CLIPS = IDX.clips;

  /* ─── מספרים במילים (נקבה: ככה סופרים) ─── */
  const UNITS = ['אפס', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר',
    'אחת עשרה', 'שתים עשרה', 'שלוש עשרה', 'ארבע עשרה', 'חמש עשרה', 'שש עשרה', 'שבע עשרה', 'שמונה עשרה', 'תשע עשרה'];
  const TENS = ['', '', 'עשרים', 'שלושים', 'ארבעים', 'חמישים', 'שישים', 'שבעים', 'שמונים', 'תשעים'];
  const VAV = ['', 'ואחת', 'ושתיים', 'ושלוש', 'וארבע', 'וחמש', 'ושש', 'ושבע', 'ושמונה', 'ותשע'];
  function numWords(n) {
    if (n < 20) return UNITS[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + VAV[n % 10] : '');
    if (n === 100) return 'מאה';
    return String(n);
  }

  /* ─── מה שבסוגריים מסולסלים ───
     {ba}          הברה: לדפדפן מוגש בָּה. סדר התנועות a e i o u
     {אות ב}       שם של אות: בֵּית (ולא "בית" שגרים בו)
     {sapar|סַפָּר}  מילה שנכתבת כמו מילה אחרת: מפתח להקלטה | מה קול הדפדפן יקריא */
  const CONS = {
    b: 'בּ', v: 'ב', g: 'ג', d: 'ד', h: 'ה', z: 'ז', x: 'ח', t: 'ט', y: 'י', k: 'ק', l: 'ל', m: 'מ',
    n: 'נ', s: 'ס', q: 'א', p: 'פּ', f: 'פ', c: 'צ', r: 'ר', j: 'שׁ'
  };
  const VOW = { a: c => c + 'ָה', e: c => c + 'ֶה', i: c => c + 'ִי', o: c => c + 'וֹ', u: c => c + 'וּ' };
  const LETTER_NAMES = {
    א: 'אָלֶף', ב: 'בֵּית', ג: 'גִימֶל', ד: 'דָלֶת', ה: 'הֵא', ו: 'וָאו', ז: 'זַיִן', ח: 'חֵית', ט: 'טֵית', י: 'יוֹד', כ: 'כָּף',
    ל: 'לָמֶד', מ: 'מֵם', נ: 'נוּן', ס: 'סָמֶך', ע: 'עַיִן', פ: 'פֵּא', צ: 'צָדִי', ק: 'קוֹף', ר: 'רֵישׁ', ש: 'שִׁין', ת: 'תָּיו'
  };
  function tokenText(id) {
    if (id.indexOf('|') >= 0) return id.split('|')[1];
    if (id.indexOf('אות ') === 0) return LETTER_NAMES[id[4]] || id[4];
    if (/^[bvgdhzxtyklmnsqpfcrj][aeiou]$/.test(id)) return VOW[id[1]](CONS[id[0]]);
    return id;
  }
  /* הטקסט כפי שקול הדפדפן צריך לקבל אותו (וכך גם מציגים אותו על המסך) */
  const plain = text => String(text).replace(/[\[\]]/g, '').replace(/\{([^}]+)\}/g, (_, id) => tokenText(id));

  /* ─── פירוק לאסימונים ─── */
  const PAUSE = { '.': 330, '!': 330, '?': 380, ',': 170, ':': 230, ';': 230, '…': 330, '-': 150, '–': 150 };

  function tokens(text) {
    const out = [];
    const s = String(text).replace(/\{[^}|]+\|/g, m => m.replace('|', '}')+'\u0001').replace(/\u0001[^}]*\}/g, '')
      .replace(/\.\.\./g, '…').replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '').replace(/\u05BE/g, ' ');
    const re = /\{[^}]+\}|\d+|[א-ת]+(?:['׳"״][א-ת]+)*['׳]?|\s-\s|[.!?,:;…–]/g;
    let m;
    while ((m = re.exec(s))) {
      const t = m[0].trim();
      if (PAUSE[t]) { if (out.length) out[out.length - 1].pause = Math.max(out[out.length - 1].pause, PAUSE[t]); continue; }
      if (/^\d+$/.test(t)) numWords(Number(t)).split(' ').forEach(w => out.push({ t: w, pause: 0 }));
      else if (t[0] === '{') out.push({ t: t.split('|')[0].replace('}', '') + '}', pause: 0 });
      else out.push({ t: t.replace(/׳/g, "'").replace(/״/g, '"'), pause: 0 });
    }
    return out;
  }

  const keyOf = text => tokens(text).map(x => x.t).join(' ');

  let maxLen = 1;
  Object.keys(CLIPS).forEach(k => { maxLen = Math.max(maxLen, k.split(' ').length); });

  /* החלוקה עם הכי מעט חתיכות (תכנון דינמי מהסוף להתחלה) */
  function plan(text) {
    const tk = tokens(text);
    const n = tk.length;
    const best = new Array(n + 1).fill(null);
    best[n] = { cost: 0, len: 0 };
    for (let i = n - 1; i >= 0; i--) {
      let key = '';
      for (let L = 1; L <= maxLen && i + L <= n; L++) {
        key = L === 1 ? tk[i].t : key + ' ' + tk[i + L - 1].t;
        const rest = best[i + L];
        if (rest && Object.prototype.hasOwnProperty.call(CLIPS, key) && (!best[i] || rest.cost + 1 < best[i].cost)) {
          best[i] = { cost: rest.cost + 1, len: L, key };
        }
      }
    }
    if (!n || !best[0]) return { ok: false, clips: [], tokens: tk };
    const clips = [];
    for (let i = 0; i < n; i += best[i].len) {
      clips.push({ key: best[i].key, gap: tk[i + best[i].len - 1].pause || 20 });
    }
    clips[clips.length - 1].gap = 0;
    return { ok: true, clips, tokens: tk };
  }

  /* מה בדיוק אומרים: {text, plan}. קודם עם התוספות שבסוגריים מרובעים, ואם אי אפשר - בלעדיהן */
  function fit(text) {
    const s = String(text), full = s.replace(/[\[\]]/g, '');
    const all = plan(full);
    if (all.ok || full === s) return { text: full, plan: all };
    const short = s.replace(/\[([^\]]*)\]/g, (_, x) => (plan(x).ok ? x : ''));
    const some = plan(short);
    return some.ok ? { text: short, plan: some } : { text: full, plan: all };
  }

  const durationOf = p => p.clips.reduce((s, c) => s + CLIPS[c.key][3] + c.gap, 0);

  /* ─── טעינה ופענוח ─── */
  const packs = {};       // מספר קובץ ← Promise<ArrayBuffer>
  const decoded = new Map();
  const DECODED_MAX = 90;

  function loadPack(i) {
    if (!packs[i]) {
      packs[i] = fetch('./audio/' + IDX.packs[i]).then(r => {
        if (!r.ok) throw new Error('audio ' + r.status);
        return r.arrayBuffer();
      });
      packs[i].catch(() => { packs[i] = null; }); // ננסה שוב בפעם הבאה
    }
    return packs[i];
  }

  function decode(ctx, key) {
    if (decoded.has(key)) {
      const v = decoded.get(key);
      decoded.delete(key);
      decoded.set(key, v);
      return Promise.resolve(v);
    }
    const [pi, off, len] = CLIPS[key];
    return loadPack(pi).then(buf => new Promise((ok, no) => {
      ctx.decodeAudioData(buf.slice(off, off + len), ok, no);
    })).then(raw => {
      const ab = trim(ctx, raw);
      decoded.set(key, ab);
      if (decoded.size > DECODED_MAX) decoded.delete(decoded.keys().next().value);
      return ab;
    });
  }

  /* mp3 מתחיל ונגמר בשקט קצר, ובכל דפדפן באורך אחר. בלי לחתוך אותו יש חורים בין המילים */
  function trim(ctx, ab) {
    const x = ab.getChannelData(0), n = x.length, sr = ab.sampleRate, QUIET = 0.002;
    let a = 0, b = n - 1;
    while (a < n && Math.abs(x[a]) < QUIET) a++;
    while (b > a && Math.abs(x[b]) < QUIET) b--;
    a = Math.max(0, a - Math.round(sr * 0.008));
    b = Math.min(n, b + Math.round(sr * 0.02));
    if (b - a < sr * 0.05 || n - (b - a) < sr * 0.005) return ab;
    const out = ctx.createBuffer(1, b - a, sr);
    out.getChannelData(0).set(x.subarray(a, b));
    return out;
  }

  /* האטה בלי לשנות את גובה הקול (WSOLA): חותכים לחלונות חופפים ומרווחים אותם */
  function stretch(ctx, ab, rate) {
    const x = ab.getChannelData(0), sr = ab.sampleRate;
    const W = Math.round(sr * 0.03) & ~1, H = W / 2, R = Math.round(sr * 0.008);
    const outLen = Math.ceil(x.length / rate) + W;
    const y = new Float32Array(outLen);
    const win = new Float32Array(W);
    for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W);
    let prev = 0;
    for (let k = 0; k * H + W < outLen; k++) {
      let a = Math.round(k * H * rate);
      if (k > 0) {
        const want = prev + H; // ההמשך הטבעי של החלון הקודם - מחפשים את המקום הכי דומה לו
        let bestC = -Infinity, bestA = a;
        for (let d = -R; d <= R; d += 4) {
          const s = a + d;
          if (s < 0 || s + H >= x.length || want + H >= x.length) continue;
          let c = 0;
          for (let j = 0; j < H; j += 6) c += x[want + j] * x[s + j];
          if (c > bestC) { bestC = c; bestA = s; }
        }
        a = bestA;
      }
      if (a + W >= x.length) break;
      for (let j = 0; j < W; j++) y[k * H + j] += x[a + j] * win[j];
      prev = a;
    }
    const out = ctx.createBuffer(1, outLen, sr);
    out.getChannelData(0).set(y);
    return out;
  }

  /* ─── ניגון ─── */
  let current = null;

  function stop() {
    if (!current) return;
    const c = current;
    current = null;
    clearTimeout(c.timer);
    c.sources.forEach(s => { try { s.stop(); } catch (e) { } });
    if (c.onstop) c.onstop();
  }

  /* מנגן את התוכנית. מחזיר Promise שנכשל אם אי אפשר לנגן (ואז Speech עובר לקול הדפדפן) */
  function play(p, { rate = 1, onstart, onend, onstop } = {}) {
    const ctx = Sounds.ensure();
    if (!ctx) return Promise.reject(new Error('no audio'));
    stop();
    const me = current = { sources: [], timer: null, onstop };
    const timeout = new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000));
    const wake = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
    return Promise.race([
      Promise.all([Promise.all(p.clips.map(c => decode(ctx, c.key))), wake]),
      timeout
    ]).then(([bufs]) => {
      if (current !== me) return; // בינתיים התחיל דיבור אחר
      let t = ctx.currentTime + 0.03;
      const t0 = t;
      bufs.forEach((b, i) => {
        const buf = rate < 0.88 ? stretch(ctx, b, rate) : b;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(t);
        me.sources.push(src);
        t += (rate < 0.88 ? b.duration / rate : b.duration) + p.clips[i].gap / 1000;
      });
      if (onstart) onstart();
      me.timer = setTimeout(() => {
        if (current !== me) return;
        current = null;
        if (onend) onend();
      }, (t - t0) * 1000 + 60);
    }).catch(e => {
      if (current !== me) return;
      current = null;
      throw e;
    });
  }

  /* להביא מראש את קובצי הקול לפי שמות (אחרי הנגיעה הראשונה, ברקע) */
  function preload(names) {
    IDX.packs.forEach((f, i) => {
      if (!names || names.some(n => f.indexOf(n) === 0)) loadPack(i).catch(() => { });
    });
  }

  const files = () => IDX.packs.map(f => './audio/' + f);

  return {
    plan, fit, play, stop, preload, files, tokens, keyOf, plain, numWords, durationOf, LETTER_NAMES,
    get playing() { return !!current; },
    has: text => plan(text).ok,
    CLIPS
  };
})();

if (typeof module !== 'undefined') module.exports = Voice;
