/* ═══════════════ הציורים והפעולות של המשחקים ═══════════════
 * תרגיל עם q.w = 1 מצויר כאן. לכל תרגיל יש:
 *   q.visual {t: סוג, ...}   מה רואים למעלה              ← visual[סוג]
 *   q.optStyle               איך נראות התשובות            ← option[סגנון]
 *   q.kind 'build'           תרגיל שעושים בו משהו ביד    ← build[סוג], לפי השדה שלו
 *                            (give, tower, match, pop, dots, order, line, drum, memory,
 *                            trace, sort). הסוג הוא השדה שקיים בתרגיל, לא q.type.
 *
 * מוסיפים ציור חדש: רושמים פונקציה ב-visual / option / build (ראה widgets-math.js
 * ו-widgets-think.js). כל פונקציה מקבלת גם o.reveal: true = דוגמה פתורה לחלון ההסבר,
 * בלי אנימציות ובלי לחיצות.
 *
 * later() ולא setTimeout: פעולה מתוזמנת מתבטלת לבד כשעוברים לתרגיל הבא או יוצאים. */

const Widgets = (() => {
  const { ri, shuffle, range } = Kit;
  const $ = id => document.getElementById(id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function svg(viewBox, inner, cls = '') {
    const d = document.createElement('div');
    d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" class="${cls}">${inner}</svg>`;
    return d.firstChild;
  }

  /* ─── תזמון שקשור לתרגיל הנוכחי ─── */
  function later(ms, fn) {
    const r = createEngine.round;
    setTimeout(() => {
      if (r === createEngine.round && !$('screen-game').classList.contains('hidden')) fn();
    }, ms);
  }
  /* אחרי שההקראה של השאלה נגמרת בערך */
  const afterSpeech = (q, fn, extra = 150) => later(Speech.estimate(q.speech) + extra, fn);

  const wobble = e => { e.classList.remove('wobble'); void e.offsetWidth; e.classList.add('wobble'); };
  const once = (e, cls, ms) => { e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); };

  /* ═══════════ אבני בניין ═══════════ */

  /* חפץ שסופרים בנגיעה (.obj - ראה setupCounting ב-game.js) */
  function obj(e, delay = 0, cls = '') {
    const o = el('span', 'obj' + (cls ? ' ' + cls : ''), e);
    if (delay) o.style.animationDelay = delay + 'ms';
    return o;
  }
  const colsFor = n => (n <= 3 ? n : n === 4 ? 2 : n === 6 ? 3 : 5);

  function objGrid(e, n, { cols = colsFor(n), delay = 0, cls = '' } = {}) {
    const g = el('div', 'obj-grid ' + cls);
    g.style.gridTemplateColumns = `repeat(${Math.max(1, cols)}, auto)`;
    range(1, n).forEach(i => g.appendChild(obj(e, delay + i * 70)));
    return g;
  }

  /* אותם חפצים, מפוזרים */
  function scattered(nodes) {
    const box = el('div', 'scatter');
    nodes.forEach(n => {
      const w = el('span', 'scat');
      w.style.transform = `translate(${ri(-7, 7)}px, ${ri(-9, 9)}px) rotate(${ri(-15, 15)}deg)`;
      w.appendChild(n);
      box.appendChild(w);
    });
    return box;
  }

  const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  function die(n) {
    const d = el('div', 'die');
    for (let i = 0; i < 9; i++) d.appendChild(PIPS[n].includes(i) ? el('span', 'obj pip') : el('span', 'nopip'));
    return d;
  }

  /* יד עם n אצבעות זקופות: [בסיס, קצה, עובי], והאגודל אחרון.
     כל החלקים מצוירים פעמיים - קודם קו מתאר עבה לכולם, ואז צבע העור מעליו - ולכן היד
     יוצאת גוף אחד, בלי קו בין האצבע לכף. אצבע מקופלת מצוירת מעל כף היד. */
  const FINGERS = [[[40, 92], [33, 26], 19], [[58, 90], [57, 14], 19.5], [[76, 91], [81, 21], 19], [[92, 96], [102, 42], 17], [[46, 126], [11, 88], 20]];
  const FOLDED = [[[40, 78], [41, 101], 18.5], [[58, 75], [58, 101], 19], [[76, 77], [75, 101], 18.5], [[92, 84], [90, 104], 16.5], [[45, 124], [72, 113], 19]];
  const PALM = 'M30 88L46 70L88 78Q101.5 80 101 93Q100 112 96.5 127Q92 150 71 151L60 151Q41 150 36.5 132Q34 112 30.5 92Z';
  function hand(n, flip) {
    const up = i => i < n;
    const seg = (f, cls, extra) => `<path class="${cls}" d="M${f[0]}L${f[1]}" stroke-width="${f[2] + extra}"/>`;
    const five = [0, 1, 2, 3, 4];
    // החלק העליון של האצבע: נצבע בירוק כשסופרים אותה
    const cap = ([a, b, w]) => [[b[0] + (a[0] - b[0]) * 0.55, b[1] + (a[1] - b[1]) * 0.55], b, w];
    const art = five.filter(up).map(i => seg(FINGERS[i], 'h-out', 6)).join('') + `<path class="h-out palm" d="${PALM}" stroke-width="6"/>` +
      `<path class="h-skin palm" d="${PALM}"/>` + five.filter(up).map(i => seg(FINGERS[i], 'h-skin', 0) + seg(cap(FINGERS[i]), 'h-cap hf' + i, 0)).join('') +
      '<path class="h-line" d="M50 122Q66 108 90 112M47 108Q60 100 68 100"/>' +
      five.filter(i => !up(i)).map(i => seg(FOLDED[i], 'h-out', 5) + seg(FOLDED[i], 'h-skin fold', 0)).join('');
    const h = el('div', 'hand' + (flip ? ' flip-hand' : ''));
    // מה שנוגעים בו כדי לספור: משבצת שקופה מעל כל אצבע זקופה
    five.filter(up).forEach(i => {
      const [x, y] = FINGERS[i][1], t = el('span', 'obj f-hit t' + i);
      t.style.left = (flip ? 120 - x : x) + 'px';
      t.style.top = y + 'px';
      h.appendChild(t);
    });
    h.appendChild(svg('0 0 120 156', art, 'hand-art'));
    return h;
  }

  /* ענן נקודות בלי חפיפה, בסידור אקראי */
  function dotCloud(n) {
    const box = el('div', 'dot-cloud');
    const cells = shuffle(range(0, n <= 5 ? 8 : 11)).slice(0, n);
    const cols = n <= 5 ? 3 : 4;
    cells.forEach(c => {
      const d = el('span', 'dot-big');
      const cw = 100 / cols, ch = 100 / 3;
      d.style.left = (c % cols + 0.5) * cw + ri(-4, 4) + '%';
      d.style.top = (Math.floor(c / cols) + 0.5) * ch + ri(-5, 5) + '%';
      box.appendChild(d);
    });
    return box;
  }

  const BLOCKS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac', '#38d9a9', '#ff922b', '#748ffc'];
  function blockTower(n, small) {
    const t = el('div', 'blk-tower' + (small ? ' small' : ''));
    range(0, n - 1).forEach(i => {
      const b = el('span', 'blk');
      b.style.background = BLOCKS[i % BLOCKS.length];
      t.appendChild(b);
    });
    return t;
  }

  /* זחל באורך n: "מי הכי ארוך" */
  function caterpillar(n, hue) {
    const c = el('span', 'cater');
    c.style.setProperty('--cat', hue);
    c.appendChild(el('span', 'cat-head'));
    range(1, n).forEach(() => c.appendChild(el('span', 'cat-seg')));
    return c;
  }

  function qty(e, n) {
    const box = el('div', 'qty q' + n);
    range(1, n).forEach(() => box.appendChild(el('span', 'qty-e', e)));
    return box;
  }

  function miniDots(n) {
    const d = el('span', 'mini-dots');
    range(1, n).forEach(() => d.appendChild(el('i')));
    return d;
  }

  /* מסגרת של חמש / עשר. target: מה סופרים בנגיעה - 'full' את המלאים, 'empty' את הריקים */
  function frame(n, size, e, target = 'full') {
    const f = el('div', 'tenframe' + (size <= 5 ? ' five' : ''));
    range(1, size).forEach(i => {
      const full = i <= n;
      const c = el('span', 'tf-cell' + (full ? ' full' : ''));
      if (full) {
        if (e) c.appendChild(target === 'full' ? obj(e, i * 50) : el('span', 'tf-e', e));
        else c.appendChild(el('span', 'tf-dot' + (target === 'full' ? ' obj' : '')));
      } else if (target === 'empty') c.classList.add('obj', 'blank');
      f.appendChild(c);
    });
    return f;
  }

  /* ─── טקסט מנוקד ─── */
  const MARK = /[\u0591-\u05C7]/;
  /* אות + כל הסימנים שלה */
  function clusters(t) {
    const out = [];
    Array.from(t).forEach((ch, i) => {
      if (MARK.test(ch) && out.length) { out[out.length - 1].s += ch; out[out.length - 1].to = i; }
      else out.push({ s: ch, from: i, to: i });
    });
    return out;
  }

  function nikWord(syl, split) {
    const w = el('div', 'nik-word' + (split ? ' split' : ''));
    if (split && syl.length > 1) syl.forEach(s => w.appendChild(el('span', 'nik-syl', s)));
    else w.textContent = syl.join('');
    if (syl.join('').replace(/[\u0591-\u05C7]/g, '').length > 6) w.classList.add('long');
    return w;
  }

  /* מילה שחסר בה סימן ניקוד אחד */
  function gapWord(t, i, reveal) {
    const w = el('div', 'nik-word');
    clusters(t).forEach(c => {
      if (i < c.from || i > c.to) { w.appendChild(document.createTextNode(c.s)); return; }
      const s = el('span', 'gap-l' + (reveal ? ' revealed' : ''), reveal ? c.s : c.s.replace(t[i], ''));
      s.dataset.full = c.s;
      w.appendChild(s);
    });
    return w;
  }

  /* ═══════════ מה רואים בשאלה ═══════════ */
  const visual = {
    /* שאלה שכולה בשמיעה: לחיצה על האוזן משמיעה שוב */
    ear() {
      const b = el('button', 'ear-btn');
      b.appendChild(el('span', 'ear-face', '👂'));
      b.appendChild(svg('0 0 40 60', '<path d="M6 20a14 14 0 0 1 0 20M16 12a26 26 0 0 1 0 36M26 4a40 40 0 0 1 0 52"/>', 'ear-waves'));
      b.addEventListener('click', () => { if (App.activeEngine) App.activeEngine.sayQuestion(); });
      return b;
    },

    emoji: v => el('div', 'vis-emoji pop-in', v.e),
    glyph: v => el('div', 'vis-glyph pop-in', v.text),
    text: v => el('div', 'nik-word pop-in', v.text),
    word: v => nikWord(v.syl, v.split),

    wordPic(v) {
      const w = el('div', 'word-pic');
      w.append(nikWord(v.syl), el('div', 'vis-emoji', v.e));
      return w;
    },

    gap(v, q, o) {
      const w = el('div', 'word-pic');
      w.append(gapWord(v.text, v.i, o.reveal), el('div', 'vis-emoji', v.e));
      return w;
    },

    sentence(v) {
      const w = el('div', 'nik-text');
      w.appendChild(el('p', 'nik-sentence', v.text));
      if (v.e) w.appendChild(el('div', 'vis-emoji', v.e));
      return w;
    },

    objs: v => (v.scatter ? scattered(range(1, v.n).map(i => obj(v.e, i * 70))) : objGrid(v.e, v.n)),
    dice: v => die(v.n),

    fingers(v) {
      const w = el('div', 'hands');
      w.appendChild(hand(Math.min(5, v.n)));
      if (v.n > 5) w.appendChild(hand(v.n - 5, true));
      return w;
    },

    /* התוף מתופף n פעמים אחרי השאלה, ושוב בכל לחיצה עליו */
    beats(v, q, o) {
      const w = el('div', 'drum-box');
      const b = el('button', 'drum-btn', '🥁');
      w.appendChild(b);
      if (o.reveal) { w.appendChild(miniDots(v.n)); return w; }
      let busy = false;
      const play = () => {
        if (busy) return;
        busy = true;
        range(0, v.n - 1).forEach(i => later(i * 620, () => { Sounds.drum(); once(b, 'hit', 200); }));
        later(v.n * 620, () => { busy = false; });
      };
      b.addEventListener('click', play);
      afterSpeech(q, play, 250);
      return w;
    },

    /* נקודות שמופיעות לרגע. לחיצה מראה אותן שוב */
    flash(v, q, o) {
      const c = el('button', 'flash-card' + (o.reveal ? ' open' : ''));
      c.appendChild(dotCloud(v.n));
      c.appendChild(el('span', 'flash-lid', '👀'));
      if (o.reveal) return c;
      const show = () => {
        if (c.classList.contains('open')) return;
        c.classList.add('open');
        Sounds.pop();
        later(v.ms, () => { if (!c.dataset.stay) c.classList.remove('open'); });
      };
      c.addEventListener('click', show);
      afterSpeech(q, show, 100);
      return c;
    },

    /* סופרים רק סוג אחד מתוך תערובת */
    only(v) {
      const w = el('div', 'only-box');
      const ask = el('div', 'only-ask');
      ask.append(el('span', '', 'רַק'), el('span', 'only-e', v.e));
      const g = scattered(v.items.map((e, i) => {
        if (e === v.e) return obj(e, i * 50);
        const x = el('span', 'not-it', e);
        x.addEventListener('click', () => { wobble(x); Sounds.tick(); });
        return x;
      }));
      w.append(ask, g);
      return w;
    },

    /* רכבת של מספרים עם קרון חסר */
    train(v, q, o) {
      const t = el('div', 'train' + (v.seq.length > 5 ? ' long' : ''));
      t.appendChild(el('span', 'loco', '🚂'));
      v.seq.forEach((n, i) => {
        const w = el('span', 'wagon' + (n === null ? ' missing' : ''), n === null ? (o.reveal ? String(q.answer) : '?') : String(n));
        if (n === null && o.reveal) w.classList.add('revealed');
        w.style.setProperty('--wc', BLOCKS[(i * 3 + 4) % BLOCKS.length]);
        w.style.animationDelay = i * 80 + 'ms';
        t.appendChild(w);
      });
      return t;
    },

    /* שני צדדים. rows: "יש גזר לכל ארנב?" - לחיצה על גזר נותנת אותו לארנב הבא */
    sides(v, q, o) {
      if (v.rows) return shareOut(v, o);
      const row = el('div', 'sides');
      [v.a, v.b].forEach((s, i) => {
        const b = el('div', 'side-box cgroup');
        b.appendChild(objGrid(s.e, s.n, { cols: s.n <= 4 ? 2 : 3 }));
        if (i) row.appendChild(el('span', 'side-sign', o.reveal ? (v.a.n === v.b.n ? '=' : '≠') : '?'));
        row.appendChild(b);
      });
      return row;
    },

    /* הגיעו עוד b */
    join(v, q, o) {
      const g = objGrid(v.e, v.a, { cols: Math.min(5, v.a + v.b) });
      const add = () => range(1, v.b).forEach(i => {
        const x = obj(v.e, 0, 'hop-in');
        x.style.animationDelay = i * 160 + 'ms';
        g.appendChild(x);
      });
      if (o.reveal) add();
      else later(1000, () => { Sounds.jump(); add(); });
      return g;
    },

    /* b הלכו: עפים ונעלמים (במחלקה flyaway הם גם לא נספרים בנגיעה) */
    leave(v, q, o) {
      const g = objGrid(v.e, v.n);
      const go = () => Array.from(g.children).slice(v.n - v.b).forEach((x, i) => {
        if (o.reveal) x.classList.add('ghost');
        else setTimeout(() => x.classList.add('flyaway', 'far'), i * 160);
      });
      if (o.reveal) go();
      else later(1500, () => { Sounds.whoosh(); go(); });
      return g;
    },

    groups(v) {
      const many = v.groups.reduce((s, g) => s + g.n, 0) > 9;
      const row = el('div', 'groups-row' + (many ? ' many' : ''));
      v.groups.forEach((g, i) => {
        if (i) row.appendChild(el('span', 'group-op', v.op || '+'));
        const b = el('div', 'group-box');
        b.appendChild(objGrid(g.e, g.n, { delay: i * 200, cols: g.n <= 4 ? 2 : g.n <= 9 || !many ? 3 : 4 }));
        row.appendChild(b);
      });
      return row;
    },

    frame: (v, q) => frame(v.n, v.size, v.e, q.type === 'frame' ? 'empty' : 'full')
  };

  /* "יש לכולם?": שורה של ארנבים, וערמת גזרים. כל נגיעה בגזר נותנת אותו לארנב הבא */
  function shareOut(v, o) {
    const w = el('div', 'share-out');
    const top = el('div', 'so-row'), pile = el('div', 'so-pile');
    const spots = range(1, v.a.n).map(() => {
      const c = el('div', 'so-col');
      const s = el('span', 'so-spot');
      c.append(el('span', 'so-who', v.a.e), s);
      top.appendChild(c);
      return s;
    });
    let k = 0;
    const give = x => {
      if (x) x.remove();
      if (k >= spots.length) return;
      spots[k].textContent = v.b.e;
      spots[k].classList.add('got');
      k++;
    };
    w.appendChild(top);
    if (o.reveal) { range(1, v.b.n).forEach(() => give()); return w; }
    range(1, v.b.n).forEach(() => {
      const x = el('button', 'so-item', v.b.e);
      x.addEventListener('click', () => { Sounds.count(k + 1); give(x); });
      pile.appendChild(x);
    });
    w.appendChild(pile);
    return w;
  }

  /* מה משתנה בציור כשנענתה תשובה נכונה */
  const solve = {
    /* הקרון החסר התמלא, והרכבת צופרת ויוצאת לדרך */
    train(root, q) {
      fill(root.querySelector('.wagon.missing'), q.answer);
      const t = root.querySelector('.train');
      if (t) t.classList.add('go');
      Sounds.train();
    },
    gap(root) { const g = root.querySelector('.gap-l'); if (g) fill(g, g.dataset.full); },
    flash(root) { const c = root.querySelector('.flash-card'); if (c) { c.dataset.stay = 1; c.classList.add('open'); } },
    sides(root, q) { const s = root.querySelector('.side-sign'); if (s) s.textContent = q.answer === 'yes' ? '=' : '≠'; }
  };
  function fill(node, text) {
    if (!node) return;
    node.textContent = String(text);
    node.classList.remove('missing', 'typing', 'has');
    node.classList.add('revealed');
  }

  /* ═══════════ איך נראית תשובה ═══════════ */
  const YES = { yes: ['👍', 'כֵּן'], no: ['👎', 'לֹא'] };
  const CAT_HUES = ['#7bd66b', '#ffb04d', '#6bc3ff', '#ff8fc0'];

  const option = {
    num: val => el('span', 'o-num', String(val)),
    numDots(val) {
      const w = el('span', 'o-numdots');
      w.append(el('span', 'o-num', String(val)), miniDots(Number(val)));
      return w;
    },
    qty: (val, q) => qty(q.item, Number(val)),
    bar: (val, q) => caterpillar(Number(val), CAT_HUES[q.options.indexOf(String(val)) % CAT_HUES.length]),
    towerOpt: val => blockTower(Number(val), true),
    yesno(val) {
      const w = el('span', 'o-yesno');
      w.append(el('span', 'yn-face', YES[val][0]), el('span', 'yn-word', YES[val][1]));
      return w;
    },
    emoji: val => el('span', 'o-emoji', String(val)),
    emojis: val => el('span', 'o-emojis', String(val)),
    letter: val => el('span', 'o-letter', String(val)),
    text: val => el('span', 'o-text', String(val)),
    word: val => el('span', 'o-word', String(val)),
    syl: val => el('span', 'o-text', String(val)),
    mark: val => el('span', 'o-mark', '\u25CC' + val)
  };

  const columns = {
    bar: () => '1fr',
    emojis: () => '1fr',
    word: n => (n === 4 ? 'repeat(2, 1fr)' : n === 2 ? 'repeat(2, 1fr)' : '1fr'),
    qty: n => (n === 3 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)'),
    towerOpt: n => `repeat(${n}, 1fr)`
  };

  /* צומת לפי סגנון: לאריחים, קלפים ומשבצות */
  const node = (style, val, q) => (option[style] || option.num)(val, q || { item: val, options: [] });

  /* ═══════════ תרגילים שעושים ביד ═══════════ */

  /* כפתור "סיימתי" של תרגילים שמחליטים בהם כמה */
  function doneBtn(onClick) {
    const b = el('button', 'done-btn');
    b.append(svg('0 0 24 24', '<path d="M4 13l5 5L20 6"/>', 'check'), el('span', '', 'סִיַּמְתִּי'));
    b.addEventListener('click', () => onClick(b));
    return b;
  }

  /* שומר על הנעילה: פעולה רק כשמותר, אחרת "רגע... קודם חושבים" */
  const guard = (api, e, fn) => { if (api.isLocked()) api.lockedFeedback(e); else fn(); };

  const build = {
    /* הדוב רוצה n עוגיות: נוגעים בעוגייה והיא עוברת לצלחת. נגיעה בצלחת מחזירה */
    give(q, { visualEl, optionsEl }, api) {
      const { e, n, tray, aloud } = q.give;
      const scene = giveScene(e, n, 0);
      const plate = scene.querySelector('.give-plate');
      visualEl.appendChild(scene);
      optionsEl.style.gridTemplateColumns = '1fr';
      const trayEl = el('div', 'give-tray');
      const items = range(1, tray).map(() => {
        const b = el('button', 'give-item', e);
        b.addEventListener('click', () => guard(api, b, () => {
          if (b.classList.contains('gone')) return;
          b.classList.add('gone');
          const p = el('button', 'give-got', e);
          p.addEventListener('click', () => { p.remove(); b.classList.remove('gone'); Sounds.click(); });
          plate.appendChild(p);
          const k = plate.querySelectorAll('.give-got').length;
          Sounds.count(k);
          if (aloud !== false) Speech.speak(String(k), { rate: 1.1 });
        }));
        trayEl.appendChild(b);
        return b;
      });
      optionsEl.append(trayEl, doneBtn(b => guard(api, b, () => {
        const k = plate.querySelectorAll('.give-got').length;
        if (k === n) {
          items.forEach(x => { x.style.pointerEvents = 'none'; });
          once(scene.querySelector('.give-who'), 'yum', 1200);
          api.done(plate);
          return;
        }
        // אחרי טעות שנייה הצלחת מראה כמה מקומות צריך
        if (api.miss(b, { lockMs: 2000 }) >= 2 || api.isTest()) plate.classList.add('guided');
      })));
    },

    /* מגדל של n קוביות */
    tower(q, { visualEl, optionsEl }, api) {
      const n = q.tower.n;
      const scene = el('div', 'tower-scene');
      const t = blockTower(0);
      const goal = el('div', 'tower-goal', String(n));
      scene.append(goal, t);
      visualEl.appendChild(scene);
      optionsEl.style.gridTemplateColumns = '1fr 1fr';
      const add = el('button', 'blk-add');
      const face = el('span', 'blk');
      add.append(el('span', 'plus', '+'), face);
      const paintNext = () => { face.style.background = BLOCKS[t.children.length % BLOCKS.length]; };
      paintNext();
      add.addEventListener('click', () => guard(api, add, () => {
        if (t.children.length >= 10) return;
        const b = el('span', 'blk drop');
        b.style.background = BLOCKS[t.children.length % BLOCKS.length];
        t.appendChild(b);
        paintNext();
        const k = t.children.length;
        Sounds.count(k);
        Speech.speak(String(k), { rate: 1.1 });
      }));
      t.addEventListener('click', () => guard(api, t, () => {
        if (t.lastChild) { t.lastChild.remove(); Sounds.click(); paintNext(); }
      }));
      optionsEl.append(add, doneBtn(b => guard(api, b, () => {
        if (t.children.length === n) { once(t, 'proud', 900); api.done(t); return; }
        if (api.miss(b, { lockMs: 2000 }) >= 2 || api.isTest()) {
          scene.style.setProperty('--goal', n);
          scene.classList.add('guided');
        }
      })));
    },

    /* תחבר כל מספר לציור: לוחצים על אחד מכל צד */
    match(q, { optionsEl }, api) {
      const { left, right } = q.match;
      optionsEl.style.gridTemplateColumns = '1fr';
      const box = el('div', 'match');
      const lines = svg('0 0 100 100', '', 'match-lines');
      lines.setAttribute('preserveAspectRatio', 'none');
      const colA = el('div', 'match-col'), colB = el('div', 'match-col');
      box.append(colA, colB, lines);
      optionsEl.appendChild(box);
      let sel = null, done = 0;
      const make = (it, col) => {
        const b = el('button', 'match-item s-' + it.s);
        b.dataset.k = it.k;
        b.appendChild(node(it.s, it.v, { item: it.e, options: [] }));
        b.addEventListener('click', () => {
          if (b.classList.contains('paired')) return;
          guard(api, b, () => {
            Sounds.click();
            if (it.s === 'num') Speech.speak(String(it.v), { rate: 1.1 });
            if (!sel || sel.col === col) {
              if (sel) sel.b.classList.remove('sel');
              sel = { b, col };
              b.classList.add('sel');
              return;
            }
            const a = sel.b;
            sel = null;
            a.classList.remove('sel');
            if (a.dataset.k !== b.dataset.k) {
              const tries = api.miss(b, { lockMs: 1800 });
              if (tries >= 3 || api.isTest()) glow();
              return;
            }
            const color = BLOCKS[(done * 3 + 4) % BLOCKS.length];
            [a, b].forEach(x => { x.classList.add('paired'); x.classList.remove('guide'); x.style.setProperty('--pc', color); });
            drawLink(box, lines, a, b, color);
            done++;
            api.stepSound(done);
            if (done === left.length) api.done(box, 400);
          });
        });
        col.appendChild(b);
        return b;
      };
      const as = left.map(it => make(it, colA)), bs = right.map(it => make(it, colB));
      const glow = () => {
        const a = as.find(x => !x.classList.contains('paired'));
        const b = a && bs.find(x => x.dataset.k === a.dataset.k);
        [a, b].forEach(x => x && x.classList.add('guide'));
      };
    },

    /* בלונים לפי הסדר, או ספירה לאחור עד שהטיל ממריא (q.type === 'rocket') */
    pop(q, { visualEl, optionsEl }, api) {
      const { seq, tiles } = q.pop, rocket = q.type === 'rocket';
      let scene = null;
      if (rocket) {
        scene = el('div', 'rocket-scene');
        scene.append(el('span', 'rocket', '🚀'), el('span', 'rocket-count', ''), el('span', 'rocket-pad'));
        visualEl.appendChild(scene);
      }
      optionsEl.style.gridTemplateColumns = '1fr';
      const box = el('div', rocket ? 'num-keys' : 'balloons');
      optionsEl.appendChild(box);
      let k = 0, guide = false;
      const next = () => btns.forEach(b => b.classList.toggle('guide', guide && Number(b.dataset.n) === seq[k]));
      const btns = tiles.map((n, i) => {
        const b = el('button', rocket ? 'num-key' : 'balloon', String(n));
        b.dataset.n = n;
        b.style.setProperty('--bc', BLOCKS[(i * 3 + n) % BLOCKS.length]);
        if (!rocket) b.style.marginTop = ri(0, 26) + 'px';
        b.addEventListener('click', () => {
          if (b.classList.contains('popped')) return;
          guard(api, b, () => {
            if (n !== seq[k]) {
              if (api.miss(b, { lockMs: 1800 }) >= 3 || api.isTest()) { guide = true; next(); }
              return;
            }
            k++;
            b.classList.add('popped');
            if (rocket) { api.stepSound(seq.length - k + 1); scene.querySelector('.rocket-count').textContent = String(n); }
            else Sounds.pop();
            Speech.speak(String(n), { rate: 1.1 });
            next();
            if (k < seq.length) return;
            if (rocket) { Sounds.launch(); scene.classList.add('go'); }
            api.done(rocket ? scene : box, rocket ? 1100 : 500);
          });
        });
        box.appendChild(b);
        return b;
      });
    },

    /* תחבר את הנקודות */
    dots(q, { visualEl }, api) {
      const P = DOT_PICS[q.dots.pic];
      const s = dotsSvg(P, 0);
      visualEl.appendChild(s);
      const gs = Array.from(s.querySelectorAll('.cd-dot')), line = s.querySelector('.cd-line');
      let k = 0;
      const mark = () => gs.forEach((g, i) => { g.classList.toggle('next', i === 0 && k === 0); });
      mark();
      let guide = false;
      gs.forEach((g, i) => g.addEventListener('click', () => {
        if (i < k) return;
        guard(api, g, () => {
          if (i !== k) {
            if (api.miss(null, { lockMs: 1500 }) >= 3 || api.isTest()) { guide = true; gs.forEach((x, j) => x.classList.toggle('next', j === k)); }
            return;
          }
          k++;
          g.classList.add('hit');
          mark();
          if (guide) gs.forEach((x, j) => x.classList.toggle('next', j === k));
          line.setAttribute('points', P.pts.slice(0, k).map(p => p.join(',')).join(' '));
          api.stepSound(k);
          Speech.speak(String(k), { rate: 1.1 });
          if (k < P.pts.length) return;
          s.classList.add('done');
          api.done(s, 700);
        });
      }));
    },

    /* לפי הסדר: אריחים למטה, משבצות למעלה */
    order(q, { exprEl, optionsEl }, api) {
      const { style, seq, tiles, says, joined } = q.order;
      const row = el('div', 'ord-slots s-' + style);
      const slots = seq.map(() => { const s = el('span', 'ord-slot'); row.appendChild(s); return s; });
      exprEl.appendChild(row);
      const n = tiles.length;
      optionsEl.style.gridTemplateColumns = `repeat(${n <= 4 ? n : 3}, 1fr)`;
      let k = 0, guide = false;
      const btns = tiles.map(v => {
        const b = el('button', 'tile ord-tile s-' + style);
        b.dataset.v = v;
        b.appendChild(node(style, v));
        b.addEventListener('click', () => {
          if (b.classList.contains('used')) return;
          guard(api, b, () => {
            if (String(v) !== String(seq[k])) {
              if (api.miss(b, { lockMs: 1800 }) >= 3 || api.isTest()) { guide = true; hl(); }
              return;
            }
            Sounds.click();
            b.classList.add('used');
            slots[k].appendChild(node(style, v));
            slots[k].classList.add('filled');
            if (says && says[k]) Speech.speak(says[k], { rate: 1 });
            k++;
            api.stepSound(k);
            hl();
            if (k < seq.length) return;
            if (joined) row.classList.add('joined');
            api.done(row, says ? 900 : 450);
          });
        });
        optionsEl.appendChild(b);
        return b;
      });
      const hl = () => {
        btns.forEach(b => b.classList.toggle('guide', guide && !b.classList.contains('used') && b.dataset.v === String(seq[k])));
        slots.forEach((s, i) => s.classList.toggle('guide', i === k));
      };
      hl();
    },

    /* הצפרדע קופצת על אבנים: לוחצים איפה היא תנחת */
    line(q, { visualEl }, api) {
      const L = q.line;
      const pond = pondNode(L);
      visualEl.appendChild(pond);
      const stones = Array.from(pond.querySelectorAll('.stone'));
      const frog = pond.querySelector('.frog');
      const at = n => stones[n - L.min];
      const put = n => {
        const s = at(n);
        frog.style.left = s.offsetLeft + s.offsetWidth / 2 + 'px';
        frog.style.top = s.offsetTop + 'px';
      };
      requestAnimationFrame(() => put(L.from));
      const step = L.to > L.from ? 1 : -1, total = Math.abs(L.to - L.from);
      const hop = (n, done) => {
        range(1, total).forEach(i => later(i * 420, () => {
          put(L.from + i * step);
          at(L.from + i * step).classList.add('lit');
          Sounds.jump();
          Speech.speak(String(i), { rate: 1.1 });
        }));
        later(total * 420 + 500, done);
      };
      let busy = false;
      stones.forEach(s => s.addEventListener('click', () => guard(api, s, () => {
        if (busy) return;
        const n = Number(s.dataset.n);
        if (n === L.to) {
          busy = true;
          s.classList.add('good');
          hop(n, () => api.done(s));
          return;
        }
        const tries = api.miss(s, { lockMs: 1800 });
        if (tries >= 2 || api.isTest()) range(1, total).forEach(i => at(L.from + i * step).classList.add('path'));
        if (tries >= 3 || api.isTest()) at(L.to).classList.add('guide');
      })));
    },

    /* מתופפים את המילה: נקודה לכל תיפוף, ואז סיימתי */
    drum(q, { visualEl, optionsEl }, api) {
      const { n, e, word } = q.drum;
      const dots = el('div', 'drum-dots');
      visualEl.append(el('div', 'vis-emoji pop-in', e), dots);
      optionsEl.style.gridTemplateColumns = '1.4fr 1fr';
      const d = el('button', 'drum-btn big', '🥁');
      let k = 0;
      d.addEventListener('click', () => guard(api, d, () => {
        if (k >= 6) return;
        k++;
        Sounds.drum();
        once(d, 'hit', 160);
        dots.appendChild(el('i', 'on'));
      }));
      optionsEl.append(d, doneBtn(b => guard(api, b, () => {
        if (!k) { wobble(d); return; }
        if (k === n) { Speech.speak(word + '!', { rate: 0.7 }); api.done(d, 900); return; }
        const tries = api.miss(b, { lockMs: 2200 });
        k = 0;
        dots.innerHTML = '';
        // אחרי טעות שנייה רואים כמה חלקים יש
        if (tries >= 2 || api.isTest()) { dots.style.setProperty('--n', n); dots.classList.add('guided'); dots.style.width = n * 34 + 'px'; }
      })));
    },

    /* זיכרון: קלפים {k: מי הזוג, s: סגנון, v: ערך, say: מה אומרים}. open - קודם מראים הכול */
    memory(q, { visualEl, optionsEl }, api) {
      const { cards, pairs, open } = q.memory;
      optionsEl.style.gridTemplateColumns = `repeat(${cards.length <= 6 ? 3 : 4}, 1fr)`;
      const prog = el('div', 'mem-progress');
      range(1, pairs).forEach(() => prog.appendChild(el('span', 'mem-slot', '❓')));
      visualEl.appendChild(prog);
      let up = [], busy = !!open, found = 0;
      const flip = (c, face, on) => {
        c.classList.toggle('open', on);
        face.innerHTML = '';
        face.appendChild(on ? node(c._it.s, c._it.v) : document.createTextNode('❓'));
      };
      const all = cards.map((it, i) => {
        const c = el('button', 'mem-card s-' + it.s);
        c._it = it;
        c.style.animationDelay = i * 40 + 'ms';
        const face = el('span', 'mem-face', '❓');
        c.appendChild(face);
        c._face = face;
        c.addEventListener('click', () => {
          if (busy || c.classList.contains('open') || c.classList.contains('matched')) return;
          guard(api, c, () => {
            Sounds.click();
            flip(c, face, true);
            if (it.say) Speech.speak(it.say, { rate: 1 });
            up.push(c);
            if (up.length < 2) return;
            busy = true;
            const [a, b] = up;
            const ok = a._it.k === b._it.k;
            setTimeout(() => {
              if (ok) {
                found++;
                [a, b].forEach(x => x.classList.add('matched'));
                const slot = prog.children[found - 1];
                slot.textContent = '⭐';
                slot.classList.add('found');
                api.stepSound(found);
              } else [a, b].forEach(x => flip(x, x._face, false));
              up = [];
              busy = false;
              if (found === pairs) api.done(prog, 500);
            }, ok ? 450 : 1150);
          });
        });
        optionsEl.appendChild(c);
        return c;
      });
      if (open) {
        later(500, () => {
          all.forEach(c => flip(c, c._face, true));
          later(1500 + pairs * 900, () => { all.forEach(c => flip(c, c._face, false)); Sounds.whoosh(); busy = false; });
        });
      }
    },

    /* כותבים אות באצבע: עוקבים אחרי הדרך, מהעיגול הירוק */
    trace(q, { visualEl }, api) {
      const strokes = STROKES[q.trace.ch];
      const s = svg('0 0 100 100',
        strokes.map(d => `<path class="tr-road" d="${d}"/>`).join('') +
        strokes.map(d => `<path class="tr-mid" d="${d}"/>`).join('') +
        strokes.map(d => `<path class="tr-ink" d="${d}"/>`).join('') +
        '<g class="tr-start"><circle r="6.5"/><path d="M-2.6 -1.4 L0 2 L2.6 -1.4"/></g>', 'trace');
      visualEl.appendChild(s);
      const inks = Array.from(s.querySelectorAll('.tr-ink')), start = s.querySelector('.tr-start');
      let si = 0, at = 0, pts = [], len = 0, down = false;
      const load = () => {
        const p = inks[si];
        len = p.getTotalLength();
        const n = Math.max(8, Math.round(len / 2.5));
        pts = range(0, n).map(i => p.getPointAtLength(len * i / n));
        at = 0;
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
        const a = Math.atan2(pts[2].y - pts[0].y, pts[2].x - pts[0].x) * 180 / Math.PI - 90;
        start.setAttribute('transform', `translate(${pts[0].x} ${pts[0].y}) rotate(${a})`);
      };
      inks.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      load();
      const pos = ev => {
        const r = s.getBoundingClientRect();
        return { x: (ev.clientX - r.left) * 100 / r.width, y: (ev.clientY - r.top) * 100 / r.height };
      };
      const near = (p, i, tol) => Math.hypot(pts[i].x - p.x, pts[i].y - p.y) < tol;
      const move = ev => {
        if (!down || si >= inks.length) return;
        const p = pos(ev);
        const was = at;
        for (let i = Math.min(pts.length - 1, at + 9); i > at; i--) if (near(p, i, 12)) { at = i; break; }
        if (at === was) return;
        inks[si].style.strokeDashoffset = len * (1 - at / (pts.length - 1));
        if (at < pts.length - 2) return;
        inks[si].style.strokeDashoffset = 0;
        si++;
        api.stepSound(si);
        if (si < inks.length) { load(); return; }
        down = false;
        start.style.display = 'none';
        s.classList.add('done');
        api.done(s, 350);
      };
      s.addEventListener('pointerdown', ev => {
        if (si >= inks.length) return;
        ev.preventDefault();
        const p = pos(ev);
        down = near(p, at, 17);
        if (!down) once(start, 'look', 700);
        try { s.setPointerCapture(ev.pointerId); } catch (e) { }
        move(ev);
      });
      s.addEventListener('pointermove', move);
      ['pointerup', 'pointercancel'].forEach(t => s.addEventListener(t, () => { down = false; }));
    },

    /* מיון לסלים: דבר אחד בכל פעם, ולוחצים על הסל שלו */
    sort(q, { visualEl, optionsEl }, api) {
      const { bins, items } = q.sort;
      const stage = el('div', 'sort-stage'), left = el('div', 'sort-left');
      visualEl.append(stage, left);
      optionsEl.style.gridTemplateColumns = `repeat(${bins.length}, 1fr)`;
      let k = 0;
      const show = () => {
        stage.innerHTML = '';
        left.textContent = '';
        if (k >= items.length) return;
        const c = el('div', 'sort-item s-' + items[k].s);
        c.appendChild(node(items[k].s, items[k].v));
        stage.appendChild(c);
        left.appendChild(miniDots(items.length - k));
        if (items[k].say) later(k ? 150 : Speech.estimate(q.speech) + 200, () => Speech.speak(items[k].say, { rate: 1 }));
      };
      const boxes = bins.map((bin, bi) => {
        const b = el('button', 'sort-bin');
        const head = el('span', 'bin-head');
        head.append(node(bin.s, bin.v), el('span', 'bin-label', bin.label));
        const inn = el('span', 'bin-in');
        b.append(inn, head);
        b.addEventListener('click', () => {
          if (k >= items.length) return;
          guard(api, b, () => {
            if (items[k].bin !== bi) {
              if (api.miss(b, { lockMs: 1800 }) >= 3 || api.isTest()) boxes[items[k].bin].classList.add('guide');
              return;
            }
            boxes.forEach(x => x.classList.remove('guide'));
            const m = el('span', 'bin-got');
            m.appendChild(node(items[k].s, items[k].v));
            inn.appendChild(m);
            once(b, 'gulp', 300);
            k++;
            api.stepSound(k);
            show();
            if (k === items.length) api.done(optionsEl, 450);
          });
        });
        optionsEl.appendChild(b);
        return b;
      });
      show();
    }
  };

  function giveScene(e, n, given) {
    const scene = el('div', 'give-scene');
    const who = el('div', 'give-who', '🐻');
    const ask = el('div', 'give-ask');
    ask.append(el('b', '', String(n)), el('span', '', e));
    const plate = el('div', 'give-plate');
    range(1, n).forEach(() => plate.appendChild(el('span', 'give-ghost')));
    range(1, given).forEach(() => plate.appendChild(el('span', 'give-got', e)));
    scene.append(who, ask, plate);
    return scene;
  }

  function drawLink(box, lines, a, b, color) {
    const R = box.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const [l, r] = ra.left < rb.left ? [ra, rb] : [rb, ra];
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const X = x => (x - R.left) * 100 / R.width, Y = y => (y - R.top) * 100 / R.height;
    p.setAttribute('x1', X(l.right));
    p.setAttribute('x2', X(r.left));
    p.setAttribute('y1', Y(l.top + l.height / 2));
    p.setAttribute('y2', Y(r.top + r.height / 2));
    p.setAttribute('stroke', color);
    lines.appendChild(p);
  }

  /* האבנים בשביל מתפתל: עד 5 בשורה, השורה השנייה חוזרת - שיהיה מקום לאצבע */
  function pondNode(L) {
    const pond = el('div', 'pond');
    const ns = range(L.min, L.max);
    const per = ns.length <= 5 ? ns.length : Math.ceil(ns.length / 2);
    ns.forEach((n, i) => {
      const s = el('button', 'stone', String(n));
      s.dataset.n = n;
      const row = Math.floor(i / per), col = row % 2 ? per - 1 - (i % per) : i % per;
      s.style.gridColumn = String(col + 1);
      s.style.gridRow = String(2 - row);
      pond.appendChild(s);
    });
    pond.style.gridTemplateColumns = `repeat(${per}, 1fr)`;
    if (ns.length <= 5) pond.classList.add('one');
    else {
      const way = svg('0 0 100 226', '<path d="M8 182H92C101 182 101 80 92 80H8"/>', 'pond-way');
      way.setAttribute('preserveAspectRatio', 'none');
      pond.insertBefore(way, pond.firstChild);
    }
    pond.appendChild(el('span', 'frog', L.e));
    return pond;
  }

  /* ─── ציורים של "תחבר את הנקודות" ─── */
  const DOT_PICS = {
    star5: { c: '#ffd23f', pts: [[50, 9], [75, 87], [10, 39], [90, 39], [25, 87]] },
    house: { c: '#ff8a72', pts: [[20, 90], [80, 90], [80, 46], [50, 10], [20, 46]], extra: '<rect x="42" y="64" width="16" height="26" rx="3" fill="#8a4a2f"/><rect x="60" y="52" width="13" height="13" rx="2" fill="#bfe8ff"/>' },
    kite: { c: '#4aa8ff', pts: [[24, 95], [42, 85], [50, 68], [22, 36], [50, 6], [78, 36]], close: 2, extra: '<path d="M50 6V68M22 36H78" stroke="#fff" stroke-width="2.5"/>' },
    fish: { c: '#ff9736', pts: [[8, 50], [24, 27], [47, 20], [68, 36], [92, 16], [84, 50], [92, 84], [68, 64], [47, 80], [24, 73]], extra: '<circle cx="26" cy="44" r="5" fill="#fff"/><circle cx="25" cy="44" r="2.5" fill="#222"/>' },
    boat: { c: '#45bf7f', pts: [[6, 72], [26, 95], [74, 95], [94, 72], [56, 72], [56, 54], [90, 54], [51, 5], [12, 54]], via: [[46, 54], [46, 72]] },
    heart: { c: '#ff5c7a', pts: [[50, 92], [24, 68], [8, 44], [12, 20], [32, 10], [50, 26], [68, 10], [88, 20], [92, 44], [76, 68]] },
    crown: { c: '#ffd23f', pts: [[16, 86], [6, 32], [24, 54], [33, 16], [50, 48], [67, 16], [76, 54], [94, 32], [84, 86]], extra: '<circle cx="30" cy="74" r="4" fill="#ff5c7a"/><circle cx="50" cy="74" r="4" fill="#4aa8ff"/><circle cx="70" cy="74" r="4" fill="#45bf7f"/>' }
  };

  /* k: עד איזו נקודה כבר חיברו. solved: הציור הגמור */
  function dotsSvg(P, k, solved) {
    const join = arr => arr.map(p => p.join(',')).join(' ');
    const ring = P.pts.slice(P.close || 0).concat(P.via || []);
    const s = svg('-6 -6 112 112',
      `<polygon class="cd-fill" points="${join(ring)}" fill="${P.c}"/>` +
      (P.close ? `<polyline class="cd-tail" points="${join(P.pts.slice(0, P.close + 1))}"/>` : '') +
      `<g class="cd-extra">${P.extra || ''}</g>` +
      `<polyline class="cd-line" points="${join(P.pts.slice(0, k))}"/>` +
      P.pts.map(([x, y], i) => `<g class="cd-dot" transform="translate(${x} ${y})"><circle class="hitbox" r="11"/><circle class="cd-c" r="6.6"/><text y="3.1">${i + 1}</text></g>`).join(''),
      'cdots');
    if (solved) s.classList.add('done');
    return s;
  }

  /* ─── איך כותבים כל אות: קווים בסדר ובכיוון שכותבים ─── */
  const STROKES = {
    א: ['M24 20 L78 84', 'M74 18 Q76 40 58 58', 'M40 42 Q24 56 26 84'],
    ב: ['M28 22 L58 22 Q70 22 70 36 L70 80', 'M84 80 L20 80'],
    ג: ['M42 20 L54 20 Q62 20 62 32 L62 60 L72 84', 'M62 62 L38 84'],
    ד: ['M22 24 L80 24', 'M66 24 L66 84'],
    ה: ['M24 22 L58 22 Q72 22 72 38 L72 84', 'M32 46 L32 84'],
    ו: ['M42 20 L50 20 Q58 20 58 32 L58 84'],
    ז: ['M34 22 L68 22', 'M52 22 L52 84'],
    ח: ['M26 22 L60 22 Q72 22 72 38 L72 84', 'M32 24 L32 84'],
    ט: ['M28 20 L28 60 Q28 82 50 82 Q74 82 74 58 L74 40 Q74 20 52 26'],
    י: ['M42 22 L50 22 Q58 22 58 34 L58 50'],
    כ: ['M28 22 L48 22 Q72 22 72 51 Q72 80 48 80 L28 80'],
    ל: ['M34 8 L34 34 L60 34 Q72 34 68 50 Q62 70 44 88'],
    מ: ['M24 20 L36 40 L26 84', 'M36 40 Q48 20 62 24 Q76 28 76 50 L76 82 L48 82'],
    נ: ['M44 20 L54 20 Q62 20 62 32 L62 80 L34 80'],
    ס: ['M24 22 L54 22 Q78 22 78 48 Q78 82 52 82 Q28 82 28 50 L28 24'],
    ע: ['M74 20 L70 48 Q64 76 24 88', 'M34 20 L48 74'],
    פ: ['M30 22 L52 22 Q74 22 74 50 Q74 82 50 82 L26 82', 'M32 24 L32 48 L50 48'],
    צ: ['M26 20 L72 80 L26 82', 'M74 20 Q74 40 54 54'],
    ק: ['M24 22 L56 22 Q76 22 74 42 Q70 62 54 72', 'M32 44 L32 96'],
    ר: ['M26 22 L52 22 Q72 22 72 44 L72 84'],
    ש: ['M78 20 L74 54 Q68 82 48 82 L36 82', 'M24 20 L36 82', 'M52 20 L52 46 Q50 62 32 64'],
    ת: ['M28 22 L60 22 Q74 22 74 38 L74 84', 'M38 24 L38 72 Q38 84 24 84']
  };

  /* ═══════════ דוגמה פתורה לחלון ההסבר ═══════════ */
  const solved = {
    give: q => giveScene(q.give.e, q.give.n, q.give.n),
    tower(q) {
      const w = el('div', 'tower-scene');
      w.append(el('div', 'tower-goal', String(q.tower.n)), blockTower(q.tower.n));
      return w;
    },
    match(q) {
      const w = el('div', 'demo-match');
      q.match.left.forEach(l => {
        const r = q.match.right.find(x => x.k === l.k), row = el('div', 'dm-row');
        row.append(node(l.s, l.v), el('span', 'dm-link'), node(r.s, r.v, { item: r.e, options: [] }));
        w.appendChild(row);
      });
      return w;
    },
    pop(q) {
      const w = el('div', 'balloons demo');
      q.pop.seq.forEach((n, i) => { const b = el('span', 'balloon', String(n)); b.style.setProperty('--bc', BLOCKS[(i * 3) % BLOCKS.length]); w.appendChild(b); });
      if (q.type === 'rocket') w.appendChild(el('span', 'rocket', '🚀'));
      return w;
    },
    dots: q => dotsSvg(DOT_PICS[q.dots.pic], DOT_PICS[q.dots.pic].pts.length, true),
    order(q) {
      const w = el('div', 'ord-slots s-' + q.order.style + (q.order.joined ? ' joined' : ''));
      q.order.seq.forEach(v => { const s = el('span', 'ord-slot filled'); s.appendChild(node(q.order.style, v)); w.appendChild(s); });
      return w;
    },
    line(q) {
      const L = q.line, p = pondNode(L), step = L.to > L.from ? 1 : -1;
      const st = Array.from(p.querySelectorAll('.stone'));
      range(1, Math.abs(L.to - L.from)).forEach(i => st[L.from + i * step - L.min].classList.add('lit'));
      st[L.to - L.min].classList.add('good');
      p.querySelector('.frog').remove();
      st[L.from - L.min].appendChild(el('span', 'frog here', L.e));
      return p;
    },
    drum(q) {
      const w = el('div', 'drum-demo'), d = el('div', 'drum-dots');
      range(1, q.drum.n).forEach(() => d.appendChild(el('i', 'on')));
      w.append(el('div', 'vis-emoji', q.drum.e), el('div', 'drum-word', q.drum.word), d);
      return w;
    },
    memory(q) {
      const w = el('div', 'demo-pairs'), seen = {};
      q.memory.cards.forEach(c => { (seen[c.k] = seen[c.k] || []).push(c); });
      Object.keys(seen).slice(0, 3).forEach(k => {
        const p = el('div', 'dp');
        seen[k].forEach(c => p.appendChild(node(c.s, c.v)));
        w.appendChild(p);
      });
      return w;
    },
    trace(q) {
      return svg('0 0 100 100', STROKES[q.trace.ch].map(d => `<path class="tr-road" d="${d}"/>`).join('') +
        STROKES[q.trace.ch].map(d => `<path class="tr-ink" d="${d}"/>`).join(''), 'trace done demo');
    },
    sort(q) {
      const w = el('div', 'demo-bins');
      q.sort.bins.forEach((bin, i) => {
        const b = el('div', 'sort-bin'), head = el('span', 'bin-head'), inn = el('span', 'bin-in');
        head.append(node(bin.s, bin.v), el('span', 'bin-label', bin.label));
        q.sort.items.filter(x => x.bin === i).forEach(x => { const m = el('span', 'bin-got'); m.appendChild(node(x.s, x.v)); inn.appendChild(m); });
        b.append(inn, head);
        w.appendChild(b);
      });
      return w;
    }
  };

  /* כל התשובות, והנכונה מסומנת */
  function demoOptions(q) {
    const w = el('div', 'demo-opts s-' + q.optStyle);
    q.options.forEach(v => {
      const o = el('span', 'demo-opt' + (String(v) === String(q.answer) ? ' right' : ''));
      o.appendChild(node(q.optStyle, v, q));
      w.appendChild(o);
    });
    return w;
  }

  /* תרגיל כמו 3 + 4 = ? */
  function expr(box, q, reveal) {
    box.innerHTML = '';
    box.classList.toggle('long', !!q.tokens && q.tokens.length > 7); // 10 + 10 + 10 + 10 = ? נכנס בשורה אחת
    (q.tokens || []).forEach(t => {
      let cls = 'tok', text = String(t);
      if (t === '?') {
        cls += reveal ? ' revealed' : ' q-mark';
        if (reveal) text = q.answerText || String(q.answer);
      } else if (typeof t === 'string') cls += ' op';
      box.appendChild(el('span', cls, text));
    });
  }

  /* ═══════════ החיבור למנוע ═══════════ */
  const actOf = q => Object.keys(build).find(k => q[k]);

  function renderQuestion(q, { promptEl, visualEl, exprEl }, reveal = false) {
    if (!reveal) $('question-area').classList.toggle('slim', !q.visual && !q.tokens && !!(q.match || (q.pop && q.type !== 'rocket')));
    promptEl.textContent = q.prompt || '';
    visualEl.innerHTML = '';
    visualEl.className = 'q-visual';
    exprEl.innerHTML = '';
    if (q.visual && visual[q.visual.t]) {
      // עזר שמגיע רק אחרי טעויות (q.hideVisual + aidAfter): בהתחלה פותרים בלעדיו
      if (reveal || !q.hideVisual) visualEl.appendChild(visual[q.visual.t](q.visual, q, { reveal }));
    }
    if (q.tokens) expr(exprEl, q, reveal);
    if (q.kind === 'build') {
      const act = actOf(q);
      if (reveal && solved[act]) visualEl.appendChild(solved[act](q));
      return;
    }
    if (reveal) visualEl.appendChild(demoOptions(q));
  }

  function revealAnswer(q, { visualEl, exprEl }) {
    if (q.visual && solve[q.visual.t]) solve[q.visual.t](visualEl, q);
    [visualEl, exprEl].forEach(r => r.querySelectorAll('.slot').forEach(x => fill(x, q.answerText || q.answer)));
    if (q.tokens) expr(exprEl, q, true);
  }

  /* העזר הדחוי: q.aid - ציור אחר, hideVisual - הציור שהוסתר, ואם אין - נקודות מתחת למספרים */
  function revealAid(q, { visualEl }) {
    if (q.aid || q.hideVisual) {
      const v = q.aid || q.visual;
      visualEl.innerHTML = '';
      visualEl.appendChild(visual[v.t](v, q, { reveal: false, aid: true }));
      visualEl.classList.add('aid');
      return;
    }
    if (q.visual && q.visual.t === 'flash') { solve.flash(visualEl); return; }
    document.querySelectorAll('#options .opt').forEach(b => {
      if (!b.querySelector('.mini-dots')) b.appendChild(miniDots(Number(b.dataset.value)));
    });
  }

  function optionColumns(q) {
    const n = q.options.length;
    if (columns[q.optStyle]) return columns[q.optStyle](n);
    if (n === 4) return 'repeat(2, 1fr)';
    if (n > 4) return 'repeat(3, 1fr)';
    return `repeat(${n}, 1fr)`;
  }

  return {
    /* להרחבה ולמשחקים אחרים */
    visual, option, columns, build, solve, solved, node, el, svg, later, afterSpeech, guard, once, wobble,
    obj, objGrid, scattered, frame, qty, miniDots, blockTower, nikWord, die, doneBtn, BLOCKS, STROKES, DOT_PICS,
    renderQuestion, revealAnswer, revealAid, expr, demoOptions,
    /* מה שמועבר ל-createEngine */
    engine: {
      renderQuestion, revealAnswer, revealAid, optionColumns,
      optionClass: q => 'w-opt s-' + q.optStyle,
      optionContent: (q, v) => node(q.optStyle, v, q),
      build: { render: (q, els, api) => build[actOf(q)](q, els, api) }
    }
  };
})();
