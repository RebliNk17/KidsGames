/* ═══════════════ ציורים ותרגילים של "חשבון לכיתה א'" ═══════════════
 * הרחבה של js/widgets.js (קרא קודם את ההסבר שבראש הקובץ ההוא).
 *
 * slot = המקום הריק שהתשובה נכנסת אליו. מקלדת המספרים (build.pad) כותבת לתוכו תוך כדי
 * הקלדה, וכשהתשובה נכונה Widgets.revealAnswer ממלא אותו. אם בתרגיל אין לא slot ולא
 * סימן שאלה בתוך התרגיל עצמו (q.tokens), המקלדת פותחת לעצמה חלון קטן. */

(() => {
  const { el, svg, objGrid, later, guard, once, wobble, doneBtn, visual, option, columns, build, solve, solved } = Widgets;
  const { range, take } = Kit;

  const slot = (cls, q, o) => el('span', 'slot ' + cls + (o.reveal ? ' revealed' : ''), o.reveal ? String(q.answer) : '?');

  /* ═══════════ אבני בניין ═══════════ */

  /* עשרות (עמודות) ואחדות (קוביות). minus: כמה מהן מחוקות. count: נגיעה סופרת 10, 20, 21... */
  function tenBlocks(n, { minus = 0, count = false } = {}) {
    const box = el('div', 'tb'), rods = el('div', 'tb-rods'), ones = el('div', 'tb-ones');
    const T = Math.floor(n / 10), U = n % 10, mt = Math.floor(minus / 10), mu = minus % 10;
    range(1, T).forEach(i => rods.appendChild(el('span', 'rod' + (i > T - mt ? ' xed' : ''))));
    range(1, U).forEach(i => ones.appendChild(el('span', 'cube' + (i > U - mu ? ' xed' : ''))));
    if (T) box.appendChild(rods);
    if (U) box.appendChild(ones);
    if (count) box.querySelectorAll('.rod:not(.xed), .cube:not(.xed)').forEach(b => b.classList.add('tap'));
    return box;
  }

  /* ספירה בנגיעה של עשרות ואחדות יחד */
  function countBlocks(root) {
    let sum = 0;
    root.querySelectorAll('.tap').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('counted')) return;
      b.classList.add('counted');
      sum += b.classList.contains('rod') ? 10 : 1;
      Sounds.count(Math.min(12, root.querySelectorAll('.counted').length));
      Speech.speak(String(sum), { rate: 1 });
    }));
    return root;
  }

  const PLACES = ['עֲשָׂרוֹת', 'אֲחָדוֹת']; // שתי העמודות של לוח העשרות
  const SHAPE = {
    tri: '<path d="M50 12 L90 84 L10 84 Z"/>',
    sq: '<rect x="16" y="16" width="68" height="68"/>',
    rect: '<rect x="6" y="26" width="88" height="48"/>',
    circ: '<circle cx="50" cy="50" r="38"/>',
    pent: '<path d="M50 10 L90 40 L75 87 L25 87 L10 40 Z"/>',
    hex: '<path d="M28 14 L72 14 L94 50 L72 86 L28 86 L6 50 Z"/>',
    heart: '<path d="M50 88 L14 52 A20 20 0 0 1 50 24 A20 20 0 0 1 86 52 Z"/>'
  };
  const SHAPE_COLOR = { tri: '#ff8a5c', sq: '#4dabf7', rect: '#69c86f', circ: '#ffc93c', pent: '#b07cf7', hex: '#ff7eb6', heart: '#ff5c7a' };
  const shapeSvg = (s, cls) => svg('0 0 100 100', `<g fill="${SHAPE_COLOR[s]}">${SHAPE[s]}</g>`, 'shape ' + cls);

  /* צורה שחלק ממנה צבוע, עם קו במקום החיתוך */
  let uid = 0;
  function halfSvg(val) {
    const [s, p] = val.split(':'), x = p === '50' ? 50 : p === '25' ? 34 : 66, id = 'hf' + (++uid);
    return svg('0 0 100 100',
      `<clipPath id="${id}">${SHAPE[s]}</clipPath><g fill="#fff">${SHAPE[s]}</g>` +
      `<g clip-path="url(#${id})"><rect x="0" y="0" width="${x}" height="100" fill="${SHAPE_COLOR[s]}"/><path d="M${x} 0V100" stroke="#3b3350" stroke-width="3"/></g>` +
      `<g fill="none" stroke="#3b3350" stroke-width="3.5" stroke-linejoin="round">${SHAPE[s]}</g>`, 'shape o-half');
  }

  /* שעון מחוגים. m: דקות מאז שתים עשרה */
  function clockSvg(m, cls) {
    const at = (a, r) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)];
    const nums = range(1, 12).map(h => { const [x, y] = at(h * 30, 33.5); return `<text x="${x.toFixed(1)}" y="${(y + 4.2).toFixed(1)}">${h}</text>`; }).join('');
    const ticks = range(0, 59).filter(i => i % 5).map(i => { const [a, b] = at(i * 6, 43), [c, d] = at(i * 6, 45); return `M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}`; }).join('');
    const hand = (a, r, c, w) => { const [x, y] = at(a, r); return `<path d="M50 50L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; };
    return svg('0 0 100 100',
      `<circle cx="50" cy="50" r="48" fill="#ff8a3d"/><circle cx="50" cy="50" r="44" fill="#fffdf7"/><path d="${ticks}" stroke="#c9c2dd" stroke-width="1"/>` +
      `<g class="ck-n">${nums}</g>${hand((m % 60) * 6, 27, '#4a7bff', 4)}${hand((m % 720) / 2, 17, '#ff4d6d', 5.5)}<circle cx="50" cy="50" r="4" fill="#3b3350"/>`, 'clock ' + cls);
  }

  function coin(c, tag = 'span') {
    const b = el(tag, 'coin c' + c);
    b.append(el('b', '', String(c)), el('i', '', '₪'));
    return b;
  }

  /* התנין פותח את הפה למספר הגדול */
  function crocFace(dir) {
    if (dir === '=') return el('span', 'croc-eq', '=');
    const teeth = [[30, 18.5], [39, 14.8], [48, 11]].map(([x, y]) => `<path d="M${x} ${y + 3.2}l3 6 4-9z"/><path d="M${x} ${50 - y - 3.2}l3-6 4 9z"/>`).join('');
    const s = svg('0 0 60 50', `<path d="M4 25C4 16 12 13 20 10L55 -1Q59 -1 58 5L56 12L24 25L56 38L58 45Q59 51 55 51L20 40C12 37 4 34 4 25Z" fill="#4fb84a"/><g fill="#fff">${teeth}</g><circle cx="22" cy="8" r="7" fill="#4fb84a"/><circle cx="22" cy="7" r="4.6" fill="#fff"/><circle cx="23.4" cy="7" r="2.3" fill="#222"/>`, 'croc');
    if (dir === '>') s.classList.add('flip');
    return s;
  }
  const signOf = (a, b) => (a > b ? '>' : a < b ? '<' : '=');
  function amount(n) {
    if (n > 10) return tenBlocks(n);
    const g = el('div', 'dots5');
    range(1, n).forEach(() => g.appendChild(el('i')));
    return g;
  }

  /* ═══════════ מה רואים ═══════════ */
  Object.assign(visual, {
    /* מספרים בשורה, ואחד חסר */
    seq(v, q, o) {
      const row = el('div', 'num-row n' + v.seq.length);
      v.seq.forEach((n, i) => {
        const c = n === null ? slot('nr-cell', q, o) : el('span', 'nr-cell', String(n));
        c.style.animationDelay = i * 70 + 'ms';
        row.appendChild(c);
      });
      return row;
    },

    pairSign(v, q, o) {
      const w = el('div', 'pair-sign');
      w.append(el('span', 'ps-n', String(v.a)), slot('ps-s', q, o), el('span', 'ps-n', String(v.b)));
      return w;
    },

    croc(v) {
      const w = el('div', 'croc-row');
      [v.a, v.b].forEach((n, i) => {
        const c = el('div', 'croc-side');
        c.append(el('span', 'ps-n', String(n)), amount(n));
        if (i) w.appendChild(crocFace(signOf(v.a, v.b)));
        w.appendChild(c);
      });
      return w;
    },

    blocks(v, q, o) {
      const row = el('div', 'tb-row');
      v.parts.forEach((n, i) => {
        if (i) row.appendChild(el('span', 'group-op', v.op || '+'));
        row.appendChild(tenBlocks(n, { minus: v.minus || 0, count: o.aid }));
      });
      return countBlocks(row);
    },

    /* מסגרות של עשר: כל מספר ב-v.ns ממשיך בצבע אחר. total: המקומות שחסרים עד אליו */
    frames(v) {
      const sum = v.ns.reduce((a, n) => a + n, 0), upTo = v.total || sum, w = el('div', 'frames');
      const part = i => { let k = 0, s = 0; while (s + v.ns[k] < i) s += v.ns[k++]; return k; };
      range(0, Math.ceil(upTo / 10) - 1).forEach(f => {
        const t = el('div', 'tenframe small');
        range(f * 10 + 1, f * 10 + 10).forEach(i => {
          const c = el('span', 'tf-cell');
          if (i <= sum) c.appendChild(el('span', `tf-dot p${part(i)}` + (v.total ? '' : ' obj')));
          else if (i <= upTo) c.classList.add('obj', 'blank', 'need');
          t.appendChild(c);
        });
        w.appendChild(t);
      });
      return w;
    },

    /* היו n, ו-k האחרונים נכנסים לקופסה. המספר שכותבים מופיע על המכסה, וכשהוא נכון היא נפתחת */
    hide(v, q, o) {
      const w = el('div', 'hidden-scene'), box = el('div', 'hs-box'), inner = el('div', 'hs-inner'), lid = el('div', 'hs-lid');
      const out = objGrid(v.e, o.reveal ? v.n - v.k : v.n, { cols: 5, cls: 'hs-out' });
      range(1, v.k).forEach(() => inner.appendChild(el('span', '', v.e)));
      lid.appendChild(slot('hs-n', q, o));
      box.append(inner, lid);
      w.append(out, box);
      if (o.reveal) box.classList.add('open');
      else later(1900, () => {
        Sounds.whoosh();
        Array.from(out.children).slice(v.n - v.k).forEach((x, i) => {
          x.classList.add('ghost'); // לא נספר יותר בנגיעה
          setTimeout(() => x.classList.add('to-box'), i * 120);
        });
        box.classList.add('closed');
      });
      return w;
    },

    /* n חפצים, ו-b האחרונים מחוקים */
    cross(v) {
      const g = objGrid(v.e, v.n, { cols: 5 });
      Array.from(g.children).slice(v.n - v.b).forEach(x => { x.className = 'xed-e'; });
      return g;
    },

    /* בית המספרים: הגג הוא הסכום */
    house(v, q, o) {
      const h = el('div', 'house'), body = el('div', 'house-body');
      body.append(el('span', 'house-w', String(v.a)), slot('house-w', q, o));
      h.append(svg('0 0 200 70', '<path d="M100 4 L196 62 Q198 70 188 70 L12 70 Q2 70 4 62 Z" fill="#ff6b5c"/><path d="M100 4 L196 62 Q198 70 188 70 L170 70 L100 26 L30 70 L12 70 Q2 70 4 62 Z" fill="#e5493a"/>', 'roof'),
        el('span', 'house-top', String(v.total)), body);
      return h;
    },

    domino(v) {
      const d = el('div', 'domino');
      [v.a, v.b].forEach(n => {
        const s = el('div', 'dom-side');
        s.style.gridTemplateColumns = `repeat(${n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 5}, 1fr)`;
        range(1, n).forEach(() => s.appendChild(el('span', 'obj dom-dot')));
        d.appendChild(s);
      });
      return d;
    },

    bigNum: v => el('div', 'big-num pop-in', String(v.n)),

    /* בזוגות: מי נשאר לבד? */
    pairs(v) {
      const w = el('div', 'pairs');
      range(1, Math.floor(v.n / 2)).forEach(() => { const p = el('span', 'pr'); p.append(el('i'), el('i')); w.appendChild(p); });
      if (v.n % 2) { const p = el('span', 'pr alone'); p.appendChild(el('i')); w.appendChild(p); }
      return w;
    },

    shape: v => shapeSvg(v.s, 'big'),
    clock: v => clockSvg(v.m, 'big'),
    digital: v => el('div', 'digital', v.text),

    coins(v) {
      const w = el('div', 'coins');
      v.coins.forEach((c, i) => {
        const x = coin(c);
        x.style.animationDelay = i * 90 + 'ms';
        x.addEventListener('click', () => { once(x, 'flip', 500); Sounds.tick(); });
        w.appendChild(x);
      });
      return w;
    },

    balance(v, q, o) {
      const w = el('div', 'balance' + (o.reveal ? ' level' : '')), beam = el('div', 'bal-beam');
      [['l', v.left], ['r', v.right]].forEach(([side, ns]) => {
        const p = el('div', 'bal-pan ' + side), on = el('div', 'bal-on');
        ns.forEach(n => on.appendChild(n === null ? slot('bal-w', q, o) : el('span', 'bal-w', String(n))));
        p.append(on, el('span', 'bal-dish'));
        beam.appendChild(p);
      });
      w.append(beam, el('span', 'bal-post'), el('span', 'bal-foot'));
      return w;
    },

    machine(v, q, o) {
      const w = el('div', 'machine'), num = n => (n === null ? slot('mc-num', q, o) : el('span', 'mc-num', String(n)));
      const box = el('div', 'mc-box');
      box.append(el('span', 'mc-eyes'), el('span', 'mc-op', v.op), el('span', 'mc-lights'));
      w.append(num(v.x), el('span', 'mc-pipe'), box, el('span', 'mc-pipe'), num(v.y));
      return w;
    },

    /* חתיכה מלוח המאה סביב המספר החסר */
    hundred(v, q, o) {
      const g = el('div', 'hundred'), col = (v.n - 1) % 10 + 1, from = Math.max(1, Math.min(6, col - 2));
      const near = [v.n - 1, v.n + 1, v.n - 10, v.n + 10], hide = take(near, 2);
      [-10, 0, 10].forEach(d => range(from, from + 4).forEach(c => {
        const x = v.n - col + c + d;
        if (x === v.n) g.appendChild(slot('hc', q, o));
        else g.appendChild(el('span', 'hc' + (hide.includes(x) && !o.reveal ? ' off' : ''), hide.includes(x) && !o.reveal ? '' : String(x)));
      }));
      return g;
    },

    /* מחלקים לשני ילדים: כל נגיעה נותנת אחד, פעם לזה ופעם לזה */
    halve(v, q, o) {
      const w = el('div', 'halve'), kids = el('div', 'hv-kids'), pile = el('div', 'hv-pile');
      const boxes = ['👦', '👧', '🧒', '👶'].slice(0, v.kids || 2).map(k => {
        const c = el('div', 'hv-kid'), b = el('div', 'hv-box');
        c.append(el('span', 'hv-face', k), b);
        kids.appendChild(c);
        return b;
      });
      let k = 0;
      const give = x => { if (x) x.remove(); boxes[k % boxes.length].appendChild(el('span', 'hv-got', v.e)); k++; };
      w.append(kids, pile);
      range(1, v.n).forEach(() => {
        if (o.reveal) { give(); return; }
        const x = el('button', 'hv-item', v.e);
        x.give = () => give(x);
        x.addEventListener('click', () => { Sounds.pop(); x.give(); });
        pile.appendChild(x);
      });
      if (o.reveal) pile.remove();
      return w;
    },

    /* אותו סידור בכל הצלחות, כמו בקובייה: רואים כמה יש בלי לספור */
    plates(v) {
      const rows = { 1: [1], 2: [2], 3: [1, 2], 4: [2, 2], 5: [2, 1, 2], 6: [3, 3], 10: [3, 4, 3] }[v.each];
      const w = el('div', `plates k${v.k} e${v.each}`);
      range(1, v.k).forEach(() => {
        const p = el('div', 'plate');
        rows.forEach(n => {
          const r = el('div', 'plate-row');
          range(1, n).forEach(() => r.appendChild(el('span', 'obj', v.e)));
          p.appendChild(r);
        });
        w.appendChild(p);
      });
      return w;
    },

    fact(v) {
      const w = el('div', 'fact');
      v.tokens.forEach(t => w.appendChild(el('span', typeof t === 'string' ? 'op' : '', String(t))));
      return w;
    },

    /* סיפור: המספרים שנאמרו, בלי לגלות אם מחברים או מחסרים */
    scene(v, q, o) {
      const w = el('div', 'tale');
      [v.a, v.b].forEach(n => { const c = el('span', 'tale-card'); c.append(el('b', '', String(n)), el('span', '', v.e)); w.appendChild(c); });
      w.appendChild(slot('tale-card', q, o));
      if (o.reveal) return tokensRow([v.a, v.op, v.b, '=', q.answer]);
      return w;
    },

    steps(v, q, o) {
      const w = el('div', 'tale steps');
      v.parts.forEach((p, i) => {
        const c = el('span', 'tale-card');
        c.append(el('b', '', o.aid || o.reveal ? String(p) : String(p).replace(/[+−]/, '')), el('span', '', v.e));
        if (i) w.appendChild(el('span', 'tale-arrow'));
        w.appendChild(c);
      });
      w.append(el('span', 'tale-arrow'), slot('tale-card', q, o));
      return w;
    },

    riddle(v, q, o) {
      const w = el('div', 'riddle');
      w.append(el('div', 'rid-text', v.text), slot('rid-n', q, o));
      return w;
    },

    graph(v) {
      const w = el('div', 'graph'), max = Math.max(...v.bars.map(b => b.n));
      const axis = el('div', 'gr-axis');
      range(1, max).reverse().forEach(n => axis.appendChild(el('span', '', String(n))));
      axis.appendChild(el('span', 'zero', ''));
      w.appendChild(axis);
      v.bars.forEach((b, i) => {
        const c = el('div', 'gr-col');
        range(1, b.n).forEach(() => { const s = el('span', 'gr-cell'); s.style.background = ['#ff8a5c', '#4dabf7', '#69c86f', '#b07cf7'][i % 4]; c.appendChild(s); });
        c.appendChild(el('span', 'gr-e', b.e));
        w.appendChild(c);
      });
      return w;
    },

    /* קו מספרים. הארנב עומד על המספר הראשון; אחרי תשובה נכונה (או בעזר) רואים את הקפיצות */
    ruler(v, q, o) {
      const w = el('div', 'ruler'), row = el('div', 'rl-row');
      range(v.lo, v.hi).forEach(n => row.appendChild(el('span', 'rl-n' + (n === v.from ? ' from' : ''), String(n))));
      w.append(svg('0 0 1100 100', '', 'rl-arcs'), row, el('span', 'rl-who', '🐇'));
      w.querySelector('.rl-arcs').setAttribute('preserveAspectRatio', 'none');
      placeRabbit(w, v, v.from);
      if (o.aid || o.reveal) hopRuler(w, v, !!o.reveal, o.aid);
      return w;
    }
  });

  const tokensRow = toks => { const w = el('div', 'q-expr ltr'); toks.forEach(t => w.appendChild(el('span', 'tok' + (typeof t === 'string' ? ' op' : ''), String(t)))); return w; };

  const xOf = (v, n) => (n - v.lo + 0.5) * 100 / (v.hi - v.lo + 1);
  function placeRabbit(w, v, n) { w.querySelector('.rl-who').style.left = xOf(v, n) + '%'; }
  /* מצייר קשת לכל קפיצה. stay: הארנב נשאר במקום (עזר - שלא יגלה לאן מגיעים) */
  function hopRuler(w, v, now, stay) {
    const step = v.to > v.from ? 1 : -1, arcs = w.querySelector('.rl-arcs');
    range(1, Math.abs(v.to - v.from)).forEach(i => {
      const draw = () => {
        const a = xOf(v, v.from + (i - 1) * step) * 11, b = xOf(v, v.from + i * step) * 11;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${a} 96Q${(a + b) / 2} -40 ${b} 96`);
        arcs.appendChild(p);
        if (!stay) placeRabbit(w, v, v.from + i * step);
      };
      if (now) draw(); else later(i * 300, () => { draw(); Sounds.jump(); });
    });
  }

  /* ═══════════ מה משתנה כשענו נכון (המקום הריק מתמלא לבד, ב-Widgets) ═══════════ */
  Object.assign(solve, {
    hide(root) {
      const b = root.querySelector('.hs-box');
      if (b) b.classList.add('open');
      root.querySelectorAll('.need').forEach(c => c.appendChild(el('span', 'tf-dot p1'))); // ובעזר: המקומות החסרים מתמלאים
    },
    halve(root) { Array.from(root.querySelectorAll('.hv-item')).forEach((x, i) => later(i * 70, x.give)); }, // מחלקים את מה שנשאר
    balance(root) { const b = root.querySelector('.balance'); if (b) b.classList.add('level'); },
    machine(root) { const m = root.querySelector('.machine'); if (m) m.classList.add('run'); },
    ruler(root, q) { const w = root.querySelector('.ruler'); if (w && !w.querySelector('.rl-arcs path')) hopRuler(w, q.visual, false); else if (w) placeRabbit(w, q.visual, q.visual.to); },
    scene(root, q) { root.innerHTML = ''; root.appendChild(tokensRow([q.visual.a, q.visual.op, q.visual.b, '=', q.answer])); },
    pairSign(root) { const s = root.querySelector('.ps-s'); if (s) once(s, 'pop-in', 500); }
  });

  /* ═══════════ תשובות ═══════════ */
  function parity(val) {
    const w = el('span', 'o-parity'), p = el('span', 'pairs mini');
    range(1, 2).forEach(() => { const x = el('span', 'pr'); x.append(el('i'), el('i')); p.appendChild(x); });
    if (val === 'odd') { const x = el('span', 'pr alone'); x.appendChild(el('i')); p.appendChild(x); }
    w.append(p, el('span', 'yn-word', val === 'even' ? 'זוּגִי' : 'אִי זוּגִי'));
    return w;
  }
  Object.assign(option, {
    sign: val => el('span', 'o-sign', String(val)),
    expr: val => el('span', 'o-expr', String(val)),
    shape: val => shapeSvg(val, 'o-shape'),
    time: val => el('span', 'o-time', String(val)),
    clock: val => clockSvg(Number(val), 'o-clock'),
    half: val => halfSvg(val),
    parity
  });
  Object.assign(columns, { expr: n => `repeat(${n}, 1fr)`, sign: () => 'repeat(3, 1fr)' });

  /* ═══════════ תרגילים שעושים ביד ═══════════ */
  const BACK = '<path d="M9 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>';
  const CHECK = '<path d="M4 13l5 5L20 6"/>';

  Object.assign(build, {
    /* מקלדת מספרים: כותבים את התשובה, ואז ✓ */
    pad(q, { visualEl, exprEl, optionsEl }, api) {
      const want = String(q.pad.answer);
      let typed = '', guide = false, over = false;
      /* העזר שמגיע אחרי טעות מחליף את הציור, ולכן מחפשים את המקום הריק כל פעם מחדש */
      const out = () => {
        let s = exprEl.querySelector('.tok.q-mark, .slot') || visualEl.querySelector('.slot');
        if (!s) { s = el('span', 'slot pad-out', '?'); exprEl.appendChild(s); }
        return s;
      };
      const box = el('div', 'pad');
      const key = (cls, fn) => { const b = el('button', 'pad-key ' + cls); b.addEventListener('click', () => { if (!over) guard(api, b, () => fn(b)); }); box.appendChild(b); return b; };
      const paint = () => {
        const s = out();
        s.textContent = typed || '?';
        s.classList.add('typing');
        s.classList.toggle('has', !!typed);
        ok.classList.toggle('ready', !!typed);
        keys.forEach((b, i) => b.classList.toggle('guide', guide && typed.length < want.length && want[typed.length] === String((i + 1) % 10)));
        ok.classList.toggle('guide', guide && typed === want);
      };
      const keys = range(1, 10).map(i => {
        const d = String(i % 10);
        const b = key('num', () => {
          if (typed.length >= Math.max(2, want.length)) return;
          if (guide && d !== want[typed.length]) { wobble(b); Sounds.tick(); return; }
          if (typed === '0') typed = '';
          typed += d;
          Sounds.click();
          paint();
        });
        b.textContent = d;
        return b;
      });
      const del = key('del', () => { typed = typed.slice(0, -1); Sounds.tick(); paint(); });
      del.appendChild(svg('0 0 24 24', BACK, 'pad-ic'));
      const ok = key('ok', b => {
        if (!typed) { wobble(b); Sounds.tick(); return; }
        if (typed === want) { over = true; api.done(out()); return; }
        const tries = api.miss(out(), { lockMs: q.strategy && !api.isTest() ? 3800 : 2600 });
        typed = '';
        if (tries >= 3 || api.isTest()) {
          guide = true;
          if (!api.isTest()) Speech.speak(q.sayRight || want + '!');
        }
        paint();
      });
      ok.appendChild(svg('0 0 24 24', CHECK, 'check'));
      optionsEl.style.gridTemplateColumns = '1fr';
      optionsEl.appendChild(box);
      paint();
    },

    /* כל שני קלפים שהם ביחד target */
    sumPairs(q, { exprEl, optionsEl }, api) {
      const { target, cards } = q.sumPairs;
      exprEl.innerHTML = '';
      const a = el('span', 'sp-in', ''), b = el('span', 'sp-in', '');
      exprEl.append(a, el('span', 'tok op', '+'), b, el('span', 'tok op', '='), el('span', 'tok', String(target)));
      const put = (s, n) => { s.textContent = n === undefined ? '' : String(n); s.classList.toggle('on', n !== undefined); };
      optionsEl.style.gridTemplateColumns = 'repeat(3, 1fr)';
      let sel = null, found = 0, busy = false;
      const btns = cards.map(n => {
        const c = el('button', 'sum-card', String(n));
        c.dataset.n = n;
        c.addEventListener('click', () => {
          if (busy || c.classList.contains('gone')) return;
          guard(api, c, () => {
            Sounds.click();
            if (sel === c) { sel = null; c.classList.remove('sel'); put(a); return; }
            if (!sel) { sel = c; c.classList.add('sel'); put(a, n); return; }
            const first = sel;
            sel = null;
            put(b, n);
            first.classList.remove('sel');
            if (Number(first.dataset.n) + n !== target) {
              const tries = api.miss(c, { lockMs: 1800 });
              later(900, () => { put(a); put(b); });
              if (tries >= 3 || api.isTest()) glow();
              return;
            }
            busy = true;
            [first, c].forEach(x => { x.classList.remove('guide'); x.classList.add('gone'); });
            found += 2;
            api.stepSound(found);
            Speech.speak(`${first.dataset.n} ועוד ${n}!`, { rate: 1 });
            const end = found === cards.length;
            later(end ? 700 : 1000, () => { if (end) { api.done(exprEl); return; } put(a); put(b); busy = false; });
          });
        });
        optionsEl.appendChild(c);
        return c;
      });
      const glow = () => {
        const x = btns.find(c => !c.classList.contains('gone'));
        const y = x && btns.find(c => c !== x && !c.classList.contains('gone') && Number(c.dataset.n) + Number(x.dataset.n) === target);
        [x, y].forEach(c => c && c.classList.add('guide'));
      };
    },

    /* בונים מספר מעשרות ומאחדות. עשר אחדות מתאחדות לעשרת אחת */
    tens(q, { visualEl, optionsEl }, api) {
      const n = q.tens.n, mat = el('div', 'mat');
      const cols = PLACES.map((name, i) => {
        const c = el('div', 'mat-col ' + (i ? 'ones' : 'tens')), b = el('div', 'mat-in');
        c.append(el('span', 'mat-name', name), b);
        mat.appendChild(c);
        return b;
      });
      visualEl.append(el('div', 'mat-goal', String(n)), mat);
      const count = () => [cols[0].children.length, cols[1].children.length];
      const add = i => {
        const [t, u] = count();
        if (i === 0 && t >= 9) return;
        const x = el('button', i ? 'cube drop' : 'rod drop');
        x.addEventListener('click', () => guard(api, x, () => { x.remove(); Sounds.click(); }));
        cols[i].appendChild(x);
        Sounds.count(i ? u + 1 : t + 1);
        if (i && u + 1 === 10) later(450, () => { cols[1].innerHTML = ''; Sounds.whoosh(); add(0); });
      };
      optionsEl.style.gridTemplateColumns = '1fr 1fr';
      const btn = (i, cls) => { const b = el('button', 'blk-add ' + cls); b.append(el('span', 'plus', '+'), el('span', i ? 'cube' : 'rod')); b.addEventListener('click', () => guard(api, b, () => add(i))); return b; };
      const bT = btn(0, 'add-ten'), bU = btn(1, 'add-one');
      const done = doneBtn(b => guard(api, b, () => {
        const [t, u] = count();
        if (t * 10 + u === n) { api.done(mat); return; }
        const tries = api.miss(b, { lockMs: 2200 });
        // אחרי טעות שנייה רואים איזה מספר בנוי עכשיו, ואחרי שלישית - כמה צריך מכל סוג
        if (tries >= 2) names([t, u]);
        if (tries >= 3 || api.isTest()) names([Math.floor(n / 10), n % 10], true);
      }));
      const names = (ns, goal) => mat.querySelectorAll('.mat-name').forEach((s, i) => { s.textContent = `${PLACES[i]}: ${ns[i]}`; s.classList.toggle('goal', !!goal); });
      done.classList.add('wide');
      // בעברית הכפתור הראשון הוא הימני, והאחדות בצד ימין של המספר
      optionsEl.append(bU, bT, done);
    },

    /* משלמים בדיוק */
    pay(q, { visualEl, optionsEl }, api) {
      const { n, e, coins } = q.pay;
      const shop = shopNode(n, e), till = el('div', 'till'), sum = el('span', 'till-sum hidden');
      visualEl.append(shop, till);
      till.appendChild(sum);
      const paid = () => Array.from(till.querySelectorAll('.coin')).reduce((s, c) => s + Number(c.dataset.c), 0);
      const paint = () => { sum.textContent = String(paid()); };
      optionsEl.style.gridTemplateColumns = '1fr';
      const purse = el('div', 'purse');
      coins.forEach(c => {
        const b = coin(c, 'button');
        b.addEventListener('click', () => guard(api, b, () => {
          if (till.querySelectorAll('.coin').length >= 12) return;
          const x = coin(c, 'button');
          x.dataset.c = c;
          x.addEventListener('click', () => { x.remove(); Sounds.click(); paint(); });
          till.appendChild(x);
          Sounds.star();
          paint();
        }));
        purse.appendChild(b);
      });
      optionsEl.append(purse, doneBtn(b => guard(api, b, () => {
        if (paid() === n) { once(shop, 'sold', 1200); api.done(shop); return; }
        const tries = api.miss(b, { lockMs: 2200 });
        if (tries >= 2 || api.isTest()) sum.classList.remove('hidden'); // רואים כמה שמו עד עכשיו
        if (tries >= 3 || api.isTest()) { till.querySelectorAll('.coin').forEach(x => x.remove()); paint(); purse.classList.add('hidden'); easyPay(); }
      })));
      /* אחרי שלוש טעויות: בדיוק המטבעות שצריך, ורק לשים אותם */
      const easyPay = () => {
        let left = n;
        const need = [];
        while (left) { const c = coins.find(x => x <= left); need.push(c); left -= c; }
        purse.innerHTML = '';
        purse.classList.remove('hidden');
        need.forEach(c => {
          const b = coin(c, 'button');
          b.classList.add('guide');
          b.addEventListener('click', () => { const x = coin(c); x.dataset.c = c; till.appendChild(x); b.remove(); Sounds.star(); paint(); });
          purse.appendChild(b);
        });
      };
    }
  });

  function shopNode(n, e) {
    const s = el('div', 'shop'), tag = el('span', 'price');
    tag.append(el('b', '', String(n)), el('i', '', '₪'));
    s.append(el('span', 'shop-e', e), tag);
    return s;
  }

  /* ═══════════ דוגמה פתורה ═══════════ */
  const HAS_SLOT = ['seq', 'house', 'balance', 'machine', 'hundred', 'scene', 'steps', 'riddle'];
  Object.assign(solved, {
    pad: q => (q.tokens || (q.visual && HAS_SLOT.includes(q.visual.t)) ? document.createDocumentFragment() : el('span', 'slot revealed pad-out', String(q.answer))),
    sumPairs(q) {
      const w = el('div', 'demo-sums'), { target, cards } = q.sumPairs;
      cards.filter(n => n < target / 2).forEach(n => { const r = tokensRow([n, '+', target - n, '=', target]); w.appendChild(r); });
      return w;
    },
    tens(q) {
      const w = el('div', 'demo-tens');
      w.append(el('div', 'mat-goal', String(q.tens.n)), tenBlocks(q.tens.n));
      return w;
    },
    pay(q) {
      const w = el('div', 'demo-pay'), c = el('div', 'coins');
      let left = q.pay.n;
      while (left) { const x = q.pay.coins.find(y => y <= left); c.appendChild(coin(x)); left -= x; }
      w.append(shopNode(q.pay.n, q.pay.e), c);
      return w;
    }
  });

  Object.assign(Widgets, { tenBlocks, clockSvg, shapeSvg, coin, slot });
})();
