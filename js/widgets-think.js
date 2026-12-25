/* ═══════════════ הציורים והפעולות של משחק החשיבה (רמות 21 עד 40) ═══════════════
 * מוסיף ל-Widgets את מה ש-js/thinking-more.js צריך. אותם כללים כמו ב-widgets.js:
 * visual = מה רואים, option = איך נראית תשובה, build = תרגיל שעושים ביד,
 * solved = הדוגמה הפתורה בחלון ההסבר. */

(() => {
  const { ri, shuffle, range } = Kit;
  const { visual, option, columns, build, solve, solved, node, el, svg, later, afterSpeech, guard, once, wobble } = Widgets;

  const COLOR = { red: '#ff5a5a', blue: '#3d8bff', yellow: '#ffc928', green: '#3fc060', purple: '#a45cf0', gray: '#b9bfd0' };
  const DARK = { red: '#c93434', blue: '#2163c4', yellow: '#d99a00', green: '#248a41', purple: '#7534bd', gray: '#8a91a6' };
  const FORM = {
    circ: '<circle cx="50" cy="50" r="40"/>',
    sq: '<rect x="13" y="13" width="74" height="74" rx="12"/>',
    tri: '<path d="M50 12L92 84H8Z"/>',
    star: '<path d="M50 6L63 36L95 39L71 60L78 92L50 75L22 92L29 60L5 39L37 36Z"/>',
    heart: '<path d="M50 90C16 64 6 46 8 30C11 10 36 6 50 28C64 6 89 10 92 30C94 46 84 64 50 90Z"/>',
    blob: '<path d="M52 8C76 6 94 24 91 48C94 72 78 93 52 91C26 95 7 76 9 51C6 26 26 9 52 8Z"/>'
  };
  /* צורה צבעונית: 'star:red' */
  const cshape = v => {
    const [f, c] = String(v).split(':');
    return svg('0 0 100 100', `<g fill="${COLOR[c]}" stroke="${DARK[c]}" stroke-width="5" stroke-linejoin="round">${FORM[f]}</g>`, 'cshape');
  };
  option.cshape = v => cshape(v);
  columns.cshape = n => (n === 4 ? 'repeat(2, 1fr)' : `repeat(${n}, 1fr)`);

  /* ═══════════ מה רואים בשאלה ═══════════ */

  /* רק חלק מהתמונה: חצי, מאחורי גדר, דרך חור, או מקרוב מאוד */
  visual.peek = (v, q, o) => {
    const w = el('div', `peek p-${v.mode}` + (o.reveal ? ' open' : ''));
    const pic = el('span', 'peek-e', v.e);
    if (v.mode === 'zoom') pic.classList.add(`zx${v.at[0]}`, `zy${v.at[1]}`);
    if (v.mode === 'hole') w.classList.add(`hx${v.at[0]}`);
    w.append(pic, el('span', 'peek-cover'));
    return w;
  };
  solve.peek = root => { const p = root.querySelector('.peek'); if (p) p.classList.add('open'); };

  /* שלושה חברים, ומקום אחד פנוי */
  visual.club = (v, q, o) => {
    const w = el('div', 'club');
    v.items.forEach((e, i) => { const s = el('span', 'club-e', e); s.style.animationDelay = i * 120 + 'ms'; w.appendChild(s); });
    const s = el('span', 'club-e club-free', o.reveal ? q.answer : '?');
    if (o.reveal) s.classList.add('in');
    w.appendChild(s);
    return w;
  };
  solve.club = (root, q) => { const s = root.querySelector('.club-free'); if (s) { s.textContent = q.answer; s.classList.add('in'); } };

  visual.matrix = (v, q, o) => {
    const g = el('div', 'matrix');
    g.style.gridTemplateColumns = `repeat(${v.cs.length}, 1fr)`;
    v.fs.forEach((f, r) => v.cs.forEach((c, i) => {
      const cell = el('span', 'mx-cell'), hole = r === v.r && i === v.c;
      if (hole) { cell.classList.add('mx-hole'); if (o.reveal) { cell.appendChild(cshape(`${f}:${c}`)); cell.classList.add('in'); } else cell.textContent = '?'; }
      else cell.appendChild(cshape(`${f}:${c}`));
      g.appendChild(cell);
    }));
    return g;
  };
  solve.matrix = (root, q) => { const c = root.querySelector('.mx-hole'); if (c) { c.textContent = ''; c.appendChild(cshape(q.answer)); c.classList.add('in'); } };

  /* חוטים מסובכים: מי שלמעלה מחובר למי שלמטה. נגיעה בחוט מדגישה אותו לרגע */
  const YARN = ['#ff5a5a', '#3d8bff', '#3fc060', '#ff9a1f'];
  visual.tangle = (v, q, o) => {
    const n = v.from.length, W = 300, H = 170, x = i => (i + 0.5) * W / n;
    // מספר קבוע לכל תרגיל, כדי שאותו תרגיל ייראה אותו דבר כשהוא חוזר
    const wob = k => ((v.seed * (k + 3) * 37) % 100) / 100 - 0.5;
    const d = i => {
      const a = x(i), b = x(v.perm[i]), m1 = a + (b - a) * 0.3 + wob(i) * 130, m2 = a + (b - a) * 0.7 + wob(i + 9) * 130;
      const cl = z => Math.max(14, Math.min(W - 14, z));
      return `M${a} 4C${a} 40 ${cl(m1)} 40 ${cl(m1)} 68S${cl(m2)} 92 ${cl(m2)} 112S${b} 140 ${b} 166`;
    };
    const w = el('div', 'tangle');
    const row = (items, cls) => { const r = el('div', 'tg-row ' + cls); items.forEach((e, i) => { const s = el('span', 'tg-e', e); if (cls === 'top' && i === v.ask) s.classList.add('ask'); if (cls === 'bot' && i === v.perm[v.ask]) s.dataset.goal = 1; r.appendChild(s); }); return r; };
    const lines = range(0, n - 1).sort((a, b) => (a === v.ask) - (b === v.ask));
    const art = svg(`0 0 ${W} ${H}`, lines.map(i => `<path class="yarn-edge" d="${d(i)}"/><path class="yarn y${i}" d="${d(i)}" stroke="${YARN[i % YARN.length]}"/>`).join('')
      + `<circle class="yarn-start" cx="${x(v.ask)}" cy="10" r="8.5" fill="${YARN[v.ask % YARN.length]}"/>`, 'yarns');
    w.append(row(v.from, 'top'), art, row(v.to, 'bot'));
    if (o.reveal) mark(w, v);
    return w;
  };
  const mark = (root, v) => {
    root.classList.add('told');
    const y = root.querySelector('.y' + v.ask), g = root.querySelector('[data-goal]');
    if (y) y.classList.add('hot');
    if (g) g.classList.add('ask');
  };
  solve.tangle = (root, q) => { const t = root.querySelector('.tangle'); if (t) mark(t, q.visual); };

  /* נדנדות: הכבד למטה */
  visual.seesaws = v => {
    const w = el('div', 'seesaws' + (v.pairs.length > 1 ? ' two' : ''));
    v.pairs.forEach(p => {
      const s = el('div', 'seesaw' + (p.flip ? ' tilt-r' : ''));
      const plank = el('div', 'ss-plank');
      const down = el('span', 'ss-e down', p.down), up = el('span', 'ss-e up', p.up);
      plank.append(p.flip ? up : down, p.flip ? down : up);
      s.append(plank, el('span', 'ss-foot'));
      w.appendChild(s);
    });
    return w;
  };

  /* כמו: כלב ועצם, ארנב ו... */
  visual.like = (v, q, o) => {
    const w = el('div', 'like');
    [[v.a, v.b], [v.c, null]].forEach(([a, b]) => {
      const r = el('div', 'lk-row');
      const box = el('span', 'lk-e' + (b ? '' : ' lk-free'), b || (o.reveal ? q.answer : '?'));
      if (!b && o.reveal) box.classList.add('in');
      r.append(el('span', 'lk-e', a), svg('0 0 60 30', '<path d="M52 15H8M20 4L8 15L20 26"/>', 'lk-arrow'), box);
      w.appendChild(r);
    });
    return w;
  };
  solve.like = (root, q) => { const s = root.querySelector('.lk-free'); if (s) { s.textContent = q.answer; s.classList.add('in'); } };

  /* ═══════════ תרגילים שעושים ביד ═══════════ */

  /* תמצא את כולם */
  build.hunt = (q, { visualEl, optionsEl }, api) => {
    const { target, n, cells } = q.hunt;
    const ask = el('div', 'hunt-ask');
    const left = el('div', 'hunt-left');
    const slots = range(1, n).map(() => { const s = el('span', 'hunt-slot', target); left.appendChild(s); return s; });
    ask.append(el('span', 'hunt-target', target), left);
    visualEl.appendChild(ask);
    optionsEl.style.gridTemplateColumns = `repeat(${cells.length > 9 ? 4 : 3}, 1fr)`;
    let k = 0;
    const btns = cells.map(e => {
      const b = el('button', 'tile hunt-cell');
      b.appendChild(el('span', 'o-emoji', e));
      b.addEventListener('click', () => {
        if (b.classList.contains('found')) return;
        guard(api, b, () => {
          if (e !== target) { if (api.miss(b, { lockMs: 1500 }) >= 3 || api.isTest()) glow(); return; }
          b.classList.add('found');
          b.classList.remove('guide');
          slots[k].classList.add('on');
          api.stepSound(++k);
          if (k === n) api.done(left, 400);
        });
      });
      optionsEl.appendChild(b);
      return b;
    });
    const glow = () => btns.forEach((b, i) => b.classList.toggle('guide', cells[i] === target && !b.classList.contains('found')));
  };

  /* ארבע חיות שרות: מסתכלים ומקשיבים, ואז חוזרים על אותו סדר */
  const SINGERS = [['🐶', '#ff8a8a'], ['🐱', '#ffcf4a'], ['🐸', '#6fd67c'], ['🐵', '#7fb7ff']];
  const note = i => Sounds.note(i);
  build.simon = (q, { visualEl, optionsEl }, api) => {
    const { seq } = q.simon;
    const dots = el('div', 'simon-dots');
    const marks = seq.map(() => { const d = el('i'); dots.appendChild(d); return d; });
    visualEl.appendChild(dots);
    optionsEl.style.gridTemplateColumns = 'repeat(2, 1fr)';
    optionsEl.classList.add('bright'); // לא דהוי בזמן הנעילה: צריך לראות אותם נדלקים
    let k = 0, showing = true, guide = false;
    const pads = SINGERS.map(([e, c], i) => {
      const b = el('button', 'simon-pad');
      b.style.setProperty('--pc', c);
      b.appendChild(el('span', 'o-emoji', e));
      b.addEventListener('click', () => {
        if (showing) { wobble(b); return; }
        guard(api, b, () => {
          sing(i);
          if (i !== seq[k]) {
            const tries = api.miss(b, { lockMs: 1200 });
            guide = guide || tries >= 3 || api.isTest();
            k = 0;
            marks.forEach(m => m.classList.remove('on'));
            // רואים שוב את כל הסדר, ומתחילים מההתחלה
            showing = true;
            later(api.isTest() ? 1500 : 2300, show);
            return;
          }
          marks[k].classList.add('on');
          k++;
          hint();
          if (k === seq.length) { showing = true; api.done(dots, 550); }
        });
      });
      optionsEl.appendChild(b);
      return b;
    });
    const sing = i => { note(i); once(pads[i], 'lit', 420); };
    const hint = () => pads.forEach((p, i) => p.classList.toggle('guide', guide && i === seq[k]));
    const show = () => {
      showing = true;
      pads.forEach(p => p.classList.remove('guide'));
      seq.forEach((i, j) => later(j * 720, () => sing(i)));
      later(seq.length * 720, () => { showing = false; hint(); });
    };
    afterSpeech(q, show, 200);
  };
  solved.simon = q => {
    const w = el('div', 'simon-demo');
    q.simon.seq.forEach(i => { const s = el('span', 'sd', SINGERS[i][0]); s.style.background = SINGERS[i][1]; w.appendChild(s); });
    return w;
  };

  /* שלוש כוסות: הכדור נכנס מתחת לאחת, והן מתחלפות */
  const cupSvg = () => svg('0 0 100 100', '<path d="M22 8H78Q83 8 84 13L94 88Q95 95 88 95H12Q5 95 6 88L16 13Q17 8 22 8Z" fill="#ff6b5e"/><path d="M14 26H86L88 40H12Z" fill="#fff" opacity=".85"/><path d="M9 66H91L93 78H7Z" fill="#fff" opacity=".85"/><path d="M22 8H34L26 95H12Q5 95 6 88L16 13Q17 8 22 8Z" fill="#fff" opacity=".22"/>', 'cup-art');
  build.cups = (q, { visualEl }, api) => {
    const { n, start, moves, end } = q.cups;
    const box = el('div', 'cups c' + n);
    visualEl.appendChild(box);
    let playing = true;
    const place = c => { c.style.left = (c._at + 0.5) * 100 / n + '%'; };
    const cups = range(0, n - 1).map(i => {
      const c = el('button', 'cup');
      c._at = i;
      if (i === start) c.appendChild(el('span', 'cup-ball', '🔴'));
      c.appendChild(cupSvg());
      place(c);
      box.appendChild(c);
      c.addEventListener('click', () => {
        if (playing) return;
        guard(api, c, () => {
          c.classList.add('up');
          if (c._at === end) { playing = true; Sounds.pop(); api.done(c, 500); return; }
          later(900, () => c.classList.remove('up'));
          const tries = api.miss(c, { lockMs: 1800 });
          // רואים את זה שוב, לאט יותר
          if (tries >= 2 && !api.isTest()) { playing = true; later(2200, () => { reset(); show(950); }); }
          if (tries >= 3 || api.isTest()) cups.find(x => x._at === end).classList.add('guide');
        });
      });
      return c;
    });
    const reset = () => cups.forEach((c, i) => { c._at = i; place(c); c.classList.remove('up'); });
    const show = ms => {
      playing = true;
      box.style.setProperty('--swap', ms * 0.8 + 'ms');
      const s = cups[start];
      later(150, () => s.classList.add('up'));
      later(1250, () => { s.classList.remove('up'); Sounds.click(); });
      moves.forEach(([a, b], j) => later(1850 + j * ms, () => {
        const x = cups.find(c => c._at === a), y = cups.find(c => c._at === b);
        x._at = b; y._at = a;
        x.classList.add('front'); y.classList.remove('front');
        place(x); place(y);
        Sounds.whoosh();
      }));
      later(1850 + moves.length * ms, () => { playing = false; cups.forEach(c => once(c, 'ready', 500)); });
    };
    show(720);
  };
  solved.cups = q => {
    const box = el('div', 'cups demo c' + q.cups.n);
    range(0, q.cups.n - 1).forEach(i => {
      const c = el('span', 'cup' + (i === q.cups.start ? ' up' : ''));
      if (i === q.cups.start) c.appendChild(el('span', 'cup-ball', '🔴'));
      c.appendChild(cupSvg());
      c.style.left = (i + 0.5) * 100 / q.cups.n + '%';
      box.appendChild(c);
    });
    return box;
  };

  /* מעתיקים ציור: דוגמה, ולידה לוח ריק. mirror - הלוח הוא המראה של הדוגמה */
  const gridOf = (size, cells, color, tag) => {
    const g = el('div', 'cg s' + size);
    g.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    range(0, size * size - 1).forEach(i => {
      const c = el(tag, 'cg-c');
      if (cells.includes(i)) { c.classList.add('on'); c.style.background = COLOR[color]; }
      g.appendChild(c);
    });
    return g;
  };
  build.copy = (q, { visualEl, optionsEl }, api) => {
    const { size, cells, want, color, mirror } = q.copy;
    const w = el('div', 'copy-row' + (mirror ? ' mir' : ''));
    const src = gridOf(size, cells, color, 'span'), dst = gridOf(size, [], color, 'button');
    w.append(src, el('span', mirror ? 'cg-mirror' : 'cg-gap'), dst);
    visualEl.appendChild(w);
    optionsEl.style.gridTemplateColumns = '1fr';
    const on = i => dst.children[i].classList.contains('on');
    Array.from(dst.children).forEach((c, i) => c.addEventListener('click', () => guard(api, c, () => {
      const now = !on(i);
      c.classList.toggle('on', now);
      c.classList.remove('fix');
      c.style.background = now ? COLOR[color] : '';
      if (now) Sounds.pop(); else Sounds.click();
    })));
    optionsEl.appendChild(Widgets.doneBtn(b => guard(api, b, () => {
      if (!range(0, size * size - 1).some(on)) { wobble(dst); return; }
      const wrong = range(0, size * size - 1).filter(i => on(i) !== want.includes(i));
      if (!wrong.length) { api.done(dst); return; }
      // אחרי טעות שנייה מסומנות המשבצות שצריך לתקן
      if (api.miss(b, { lockMs: 1800 }) >= 2 || api.isTest()) wrong.forEach(i => dst.children[i].classList.add('fix'));
    })));
  };
  solved.copy = q => {
    const { size, cells, want, color, mirror } = q.copy, w = el('div', 'copy-row' + (mirror ? ' mir' : ''));
    w.append(gridOf(size, cells, color, 'span'), el('span', mirror ? 'cg-mirror' : 'cg-gap'), gridOf(size, want, color, 'span'));
    return w;
  };

  /* מה השתנה: מסתכלים, המסך מתכסה לרגע, ואחת התמונות התחלפה */
  build.changed = (q, { visualEl, optionsEl }, api) => {
    const { items, i, to } = q.changed, n = items.length;
    optionsEl.style.gridTemplateColumns = `repeat(${n === 4 ? 2 : 3}, 1fr)`;
    const before = el('div', 'ch-before');
    visualEl.appendChild(before);
    let ready = false;
    const btns = items.map((e, j) => {
      const b = el('button', 'tile ch-cell');
      b.appendChild(el('span', 'o-emoji', e));
      b.addEventListener('click', () => {
        if (!ready) { wobble(b); return; }
        guard(api, b, () => {
          if (j === i) { b.classList.add('found'); api.done(b); return; }
          const tries = api.miss(b, { lockMs: 2000 });
          if (tries >= 2 || api.isTest()) peek();
          if (tries >= 3 || api.isTest()) btns[i].classList.add('guide');
        });
      });
      optionsEl.appendChild(b);
      return b;
    });
    /* הרמז: איך זה היה קודם */
    const peek = () => { if (!before.firstChild) items.forEach(e => before.appendChild(el('span', 'ch-was', e))); };
    const look = el('div', 'ch-eyes', '👀');
    before.appendChild(look);
    later(Speech.estimate(q.speech) + 900 + n * 350, () => {
      optionsEl.classList.add('covered');
      Sounds.whoosh();
      later(900, () => {
        btns[i].firstChild.textContent = to;
        optionsEl.classList.remove('covered');
        look.remove();
        ready = true;
        Speech.speak('מה השתנה?');
      });
    });
  };
  solved.changed = q => {
    const w = el('div', 'ch-demo'), row = list => { const r = el('div', 'ch-line'); list.forEach((e, j) => r.appendChild(el('span', 'ch-was' + (list !== q.changed.items && j === q.changed.i ? ' new' : ''), e))); return r; };
    w.append(row(q.changed.items), svg('0 0 30 30', '<path d="M15 3V25M5 16L15 26L25 16"/>', 'lk-arrow down'), row(q.changed.items.map((e, j) => (j === q.changed.i ? q.changed.to : e))));
    return w;
  };

  /* הרובוט: ארבעה חיצים, סלעים, ואולי סוללה בדרך */
  const roomNode = R => {
    const g = el('div', 'room');
    g.style.gridTemplateColumns = `repeat(${R.w}, 1fr)`;
    range(0, R.w * R.h - 1).forEach(i => {
      const c = el('span', 'room-c');
      if (R.rocks.includes(i)) c.appendChild(el('span', 'rm-e', '🪨'));
      if (i === R.goal) { c.classList.add('goal'); c.appendChild(el('span', 'rm-e', '⭐')); }
      if (i === R.bat) c.appendChild(el('span', 'rm-e', '🔋'));
      g.appendChild(c);
    });
    return g;
  };
  build.robot = (q, { visualEl, optionsEl }, api) => {
    const R = q.robot, room = roomNode(R), bot = el('span', 'robo', '🤖');
    room.appendChild(bot);
    visualEl.appendChild(room);
    let at = R.start, charged = R.bat < 0, busy = false, bumps = 0;
    const put = () => {
      bot.style.left = (at % R.w + 0.5) * 100 / R.w + '%';
      bot.style.top = (Math.floor(at / R.w) + 0.5) * 100 / R.h + '%';
    };
    put();
    room.children[at].classList.add('trail');
    optionsEl.style.gridTemplateColumns = '1fr';
    const keys = el('div', 'arrows');
    const dirs = { up: [-1, 0, 90], left: [0, -1, 0], right: [0, 1, 180], down: [1, 0, 270] };
    const btns = {};
    /* אחרי שלוש פגיעות מאיר החץ של הדרך הקצרה */
    const hint = () => {
      const help = bumps >= 3 || api.isTest() && bumps;
      const goal = charged ? R.goal : R.bat;
      const best = help && Object.keys(dirs).find(d => { const to = go(d); return to >= 0 && ThinkingMore.steps(R.w, R.h, to, goal, R.rocks) === ThinkingMore.steps(R.w, R.h, at, goal, R.rocks) - 1; });
      Object.keys(btns).forEach(d => btns[d].classList.toggle('guide', d === best));
    };
    const go = d => {
      const r = Math.floor(at / R.w) + dirs[d][0], c = at % R.w + dirs[d][1];
      return r < 0 || c < 0 || r >= R.h || c >= R.w ? -1 : r * R.w + c;
    };
    Object.keys(dirs).forEach(d => {
      const b = el('button', 'arrow a-' + d);
      const a = svg('0 0 60 60', '<path d="M52 30H12M28 12L10 30L28 48"/>');
      a.style.transform = `rotate(${dirs[d][2]}deg)`;
      b.appendChild(a);
      b.addEventListener('click', () => guard(api, b, () => {
        if (busy) return;
        const to = go(d);
        if (to < 0) { wobble(b); Sounds.tick(); return; }
        if (R.rocks.includes(to)) { bumps++; once(bot, 'bump', 400); api.miss(b, { lockMs: 1200 }); hint(); return; }
        at = to;
        put();
        Sounds.jump();
        room.children[at].classList.add('trail');
        if (at === R.bat && !charged) { charged = true; later(260, () => { room.children[at].innerHTML = ''; bot.classList.add('charged'); Sounds.star(); }); }
        if (at === R.goal && !charged) { once(bot, 'bump', 400); Speech.speak(q.speech); }
        else if (at === R.goal) { busy = true; bot.classList.add('win'); api.done(bot, 450); return; }
        hint();
      }));
      btns[d] = b;
      keys.appendChild(b);
    });
    optionsEl.appendChild(keys);
  };
  solved.robot = q => {
    const R = q.robot, room = roomNode(R), bot = el('span', 'robo', '🤖');
    // הדרך הקצרה, צבועה
    let at = R.start;
    const walk = goal => {
      while (at !== goal) {
        room.children[at].classList.add('trail');
        const d = ThinkingMore.steps(R.w, R.h, at, goal, R.rocks);
        at = [at - R.w, at + R.w, at % R.w ? at - 1 : -1, (at + 1) % R.w ? at + 1 : -1].find(x => x >= 0 && x < R.w * R.h && !R.rocks.includes(x) && ThinkingMore.steps(R.w, R.h, x, goal, R.rocks) === d - 1);
      }
    };
    if (R.bat >= 0) walk(R.bat);
    walk(R.goal);
    bot.style.left = (R.start % R.w + 0.5) * 100 / R.w + '%';
    bot.style.top = (Math.floor(R.start / R.w) + 0.5) * 100 / R.h + '%';
    room.appendChild(bot);
    return room;
  };

  /* פאזל: לוחצים על שני חלקים, והם מתחלפים. מאחורי התמונה יש נוף, כדי שלכל חלק יהיה
     סימן משלו: ענן, שמש, פרח ופטרייה בפינות */
  const scenery = () => {
    const s = svg('0 0 90 60', '<rect width="90" height="60" fill="#bfe8ff"/><path d="M0 44Q24 36 46 43T90 41V60H0Z" fill="#8fd97a"/>' +
      '<circle cx="79" cy="11" r="7" fill="#ffd23f" stroke="#ffb300" stroke-width="1.5"/>' +
      '<g fill="#fff"><circle cx="9" cy="12" r="5"/><circle cx="15" cy="9" r="6"/><circle cx="21" cy="12" r="5"/><rect x="8" y="11" width="14" height="6" rx="3"/></g>' +
      '<path d="M11 54V46" stroke="#2f8f3e" stroke-width="1.6"/><g fill="#ff5c7a"><circle cx="11" cy="42.5" r="2.4"/><circle cx="8.3" cy="45" r="2.4"/><circle cx="13.7" cy="45" r="2.4"/><circle cx="9.5" cy="48" r="2.4"/><circle cx="12.5" cy="48" r="2.4"/></g><circle cx="11" cy="45.5" r="1.8" fill="#ffe27a"/>' +
      '<rect x="77" y="48" width="5" height="7" rx="2" fill="#fff3dc"/><path d="M71 49Q72 41 79.5 41Q87 41 88 49Z" fill="#e8453c"/><g fill="#fff"><circle cx="76" cy="46" r="1.4"/><circle cx="81" cy="44.5" r="1.6"/><circle cx="85" cy="47" r="1.2"/></g>', 'pz-bg');
    s.setAttribute('preserveAspectRatio', 'none');
    return s;
  };
  const piece = (P, i) => {
    const p = el('span', 'pz-in'), pic = el('span', 'pz-e', P.e);
    pic.style.left = -(i % P.cols) * 100 + '%';
    pic.style.top = -Math.floor(i / P.cols) * 100 + '%';
    pic.style.width = P.cols * 100 + '%';
    pic.style.height = P.rows * 100 + '%';
    pic.appendChild(scenery());
    p.appendChild(pic);
    return p;
  };
  build.puzzle = (q, { visualEl, optionsEl }, api) => {
    const P = q.puzzle, now = P.from.slice(), n = now.length;
    const goal = el('div', 'pz-goal');
    goal.appendChild(el('span', 'pz-small', P.e));
    visualEl.appendChild(goal);
    optionsEl.style.gridTemplateColumns = '1fr';
    const board = el('div', `pz r${P.rows} c${P.cols}`);
    board.style.gridTemplateColumns = `repeat(${P.cols}, 1fr)`;
    optionsEl.appendChild(board);
    let sel = -1, moves = 0;
    const cells = range(0, n - 1).map(j => {
      const b = el('button', 'pz-cell');
      b.addEventListener('click', () => guard(api, b, () => {
        if (b.classList.contains('ok') && moves >= 0 && sel < 0) { Sounds.tick(); return; }
        Sounds.click();
        if (sel < 0) { sel = j; b.classList.add('sel'); return; }
        cells[sel].classList.remove('sel');
        if (sel === j) { sel = -1; return; }
        const t = now[sel]; now[sel] = now[j]; now[j] = t;
        const a = sel;
        sel = -1;
        moves++;
        draw();
        const good = [a, j].filter(x => now[x] === x).length;
        if (good) api.stepSound(now.filter((x, i) => x === i).length);
        else if (moves > n + 1) { api.miss(null, { lockMs: 1200 }); moves = 1; }
        if (now.every((x, i) => x === i)) { board.classList.add('done'); api.done(board, 550); }
      }));
      board.appendChild(b);
      return b;
    });
    const draw = () => cells.forEach((c, j) => { c.innerHTML = ''; c.appendChild(piece(P, now[j])); c.classList.toggle('ok', now[j] === j); });
    draw();
  };
  solved.puzzle = q => {
    const P = q.puzzle, w = el('div', 'pz-demo'), make = list => { const b = el('div', `pz r${P.rows} c${P.cols} demo`); b.style.gridTemplateColumns = `repeat(${P.cols}, 1fr)`; list.forEach(i => { const c = el('span', 'pz-cell'); c.appendChild(piece(P, i)); b.appendChild(c); }); return b; };
    w.append(make(P.from), svg('0 0 60 30', '<path d="M52 15H8M20 4L8 15L20 26"/>', 'lk-arrow'), make(range(0, P.rows * P.cols - 1)));
    return w;
  };

  solved.hunt = q => {
    const w = el('div', 'hunt-demo');
    q.hunt.cells.forEach(e => w.appendChild(el('span', 'hd' + (e === q.hunt.target ? ' on' : ''), e)));
    return w;
  };

  Widgets.cshape = cshape;
})();
