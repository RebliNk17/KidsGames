/* ═══════════════ משחק החשבון - רנדור וחיבור למנוע המשותף ═══════════════ */

const MathGame = (() => {
  const LEVELS = Levels.LEVELS;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /* ─── ויזואליים ─── */

  function buildObjGrid(emoji, count, { startDelay = 0, flyLast = 0 } = {}) {
    const grid = el('div', 'obj-grid');
    grid.style.gridTemplateColumns = `repeat(${Math.min(count, 5)}, auto)`;
    for (let i = 0; i < count; i++) {
      const o = el('span', 'obj', emoji);
      o.style.animationDelay = (startDelay + i * 70) + 'ms';
      if (i >= count - flyLast) o.dataset.fly = '1';
      grid.appendChild(o);
    }
    return grid;
  }

  function buildBlocks(part) {
    const box = el('div', 'block-num');
    if (part.tens > 0) {
      const bars = el('div', 'tens-bars');
      for (let i = 0; i < part.tens; i++) {
        const b = el('div', 'ten-bar');
        b.style.animationDelay = (i * 80) + 'ms';
        bars.appendChild(b);
      }
      box.appendChild(bars);
    }
    if (part.units > 0) {
      const dots = el('div', 'unit-dots');
      for (let i = 0; i < part.units; i++) {
        const d = el('div', 'unit-dot');
        d.style.animationDelay = (part.tens * 80 + i * 60) + 'ms';
        dots.appendChild(d);
      }
      box.appendChild(dots);
    }
    return box;
  }

  /* deferred - הציורים של התרגיל הזה מגיעים רק אחרי טעויות (revealAid), לא עכשיו */
  function renderVisual(container, qq, { deferred = false } = {}) {
    container.innerHTML = '';
    const v = qq.visual;
    if (!v) {
      if (qq.kind === 'seq') {
        const row = el('div', 'seq-row');
        qq.seq.forEach((n, i) => {
          const b = el('div', 'seq-box' + (n === null ? ' missing' : ''), n === null ? '?' : String(n));
          b.style.animationDelay = (i * 90) + 'ms';
          row.appendChild(b);
        });
        container.appendChild(row);
      }
      return;
    }
    if (deferred) return;

    if (v.type === 'objects') {
      container.appendChild(buildObjGrid(v.emoji, v.count));
    }

    if (v.type === 'sub') {
      container.appendChild(buildObjGrid(v.emoji, v.total, { flyLast: v.take }));
      setTimeout(() => {
        if (App.state.soundOn) Sounds.whoosh();
        container.querySelectorAll('[data-fly]').forEach((o, i) => {
          setTimeout(() => o.classList.add('flyaway'), i * 130);
        });
      }, 1100);
    }

    if (v.type === 'groups') {
      const row = el('div', 'groups-row' + (v.groups.reduce((s, g) => s + g.count, 0) > 9 ? ' many' : ''));
      v.groups.forEach((g, gi) => {
        if (gi > 0 && v.op === '+') row.appendChild(el('span', 'group-op', '+'));
        const box = el('div', 'group-box');
        box.appendChild(buildObjGrid(g.emoji, g.count, { startDelay: gi * 200 }));
        row.appendChild(box);
      });
      container.appendChild(row);
    }

    if (v.type === 'blocks') {
      const row = el('div', 'blocks-row');
      v.parts.forEach((p, pi) => {
        if (pi > 0) row.appendChild(el('span', 'group-op', v.op));
        row.appendChild(buildBlocks(p));
      });
      container.appendChild(row);
    }
  }

  function renderExpr(container, qq, reveal) {
    container.innerHTML = '';
    if (qq.kind !== 'expr') return;
    qq.tokens.forEach(t => {
      let cls = 'tok', text = String(t);
      if (t === '?') {
        if (reveal) { cls += ' revealed'; text = String(qq.answer); }
        else { cls += ' q-mark'; text = '?'; }
      } else if (typeof t === 'string') {
        cls += ' op';
      }
      container.appendChild(el('span', cls, text));
    });
  }

  function renderQuestion(qq, { promptEl, visualEl, exprEl }, reveal = false) {
    promptEl.textContent = qq.prompt || '';
    visualEl.classList.remove('aid');
    // חיבור וחיסור (q.aidAfter) מתחילים בלי ציורים - רואים רק את התרגיל ומחשבים.
    // בדוגמה הפתורה של חלון ההסבר (reveal) הציורים כן מוצגים: שם הם מלמדים.
    renderVisual(visualEl, qq, { deferred: !!qq.aidAfter && !reveal });
    renderExpr(exprEl, qq, reveal);
    if (qq.kind === 'seq' && reveal) {
      const miss = visualEl.querySelector('.seq-box.missing');
      if (miss) { miss.textContent = String(qq.answer); miss.classList.add('revealed'); }
    }
  }

  /* העזר הדחוי: הציורים/הקוביות של תרגיל חיבור או חיסור, כשהמנוע מחליט שהגיע
     הזמן (אחרי הטעות השנייה, או כשהתשובה נחשפת). הספירה בלחיצה עובדת עליהם כרגיל. */
  function revealAid(qq, { visualEl }) {
    renderVisual(visualEl, qq);
    visualEl.classList.add('aid');
  }

  /* חשיפת התשובה בלי לרנדר מחדש את הוויזואל (שלא יעופו שוב בלונים) */
  function revealAnswer(qq, { visualEl, exprEl }) {
    renderExpr(exprEl, qq, true);
    if (qq.kind === 'seq') {
      const miss = visualEl.querySelector('.seq-box.missing');
      if (miss) { miss.textContent = String(qq.answer); miss.classList.add('revealed'); }
    }
  }

  /* ─── ספירת חפצים בלחיצה (משותף לכל המשחקים: כל .obj בתוך הציור של השאלה) ───
     .cgroup - קבוצה שנספרת לבד, מ-1 (למשל כל צד ב"יש אותו מספר בשני הצדדים?") */
  function setupCounting() {
    const visual = document.getElementById('q-visual');
    visual.addEventListener('pointerdown', ev => {
      const o = ev.target.closest && ev.target.closest('.obj');
      if (!o || o.classList.contains('flyaway') || o.classList.contains('ghost')) return;
      if (o.classList.contains('counted')) {
        o.style.transform = 'scale(1.25)';
        setTimeout(() => { o.style.transform = ''; }, 150);
        return;
      }
      const group = o.closest('.cgroup') || visual;
      const n = group.querySelectorAll('.obj.counted').length + 1;
      o.classList.add('counted');
      o.dataset.n = String(n);
      Sounds.count(n);
      Speech.speak(String(n), { rate: 1.1 });
    });
  }

  /* ─── חיבור למנוע ─── */

  const engine = createEngine({
    key: 'math',
    levels: LEVELS,
    renderQuestion,
    revealAnswer,
    revealAid,
    optionClass: qq => (qq.kind === 'compare' ? 'compare-card' : ''),
    optionColumns: qq => (qq.options.length === 3 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)'),
    optionContent: (qq, val) => {
      if (qq.kind === 'compare') {
        const wrap = el('span');
        wrap.appendChild(el('span', 'cmp-num', String(val)));
        const dots = el('span', 'cmp-dots');
        for (let i = 0; i < val; i++) dots.appendChild(el('span', 'cmp-dot'));
        wrap.appendChild(dots);
        return wrap;
      }
      return String(val);
    },
    defaultRevealSpeech: qq => `${qq.answer}! לחץ על ${qq.answer}.`
  });

  engine.init = setupCounting;
  return engine;
})();

/* שם ישן לתאימות (בדיקות אוטומטיות) */
const Game = MathGame;
