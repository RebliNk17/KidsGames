/* ═══════════════ תמונות במקום אמוג'י ═══════════════
 * כל מכשיר מצייר אמוג'י אחרת, ובאנדרואיד ישן הם שטוחים או חסרים. לכן האתר נושא
 * איתו תמונות תלת-ממד (img/e, ראה LICENSE.txt שם), וכל אמוג'י שמופיע על המסך מוחלף
 * בתמונה שלו. הקוד של המשחקים ממשיך לכתוב אמוג'י רגיל ('🐶') - ההחלפה קורית כאן,
 * לפני שהדף מצויר. תמונה שלא נטענה חוזרת להיות אמוג'י רגיל.
 *
 * הגודל נקבע ב-CSS (1em), כך שכל כלל font-size קיים ממשיך לעבוד. */

const Art = (() => {
  const BASE = './img/e/';
  const known = new Set(typeof ART_INDEX !== 'undefined' ? ART_INDEX : []);
  const failed = new Set();

  const codeOf = s => Array.from(s).map(c => c.codePointAt(0).toString(16)).filter(h => h !== 'fe0f').join('-');
  const has = e => { const c = codeOf(e); return known.has(c) && !failed.has(c); };

  /* ביטוי רגולרי אחד מכל התמונות הידועות, הארוכות קודם (רצפים עם מחבר לפני החלקים שלהם) */
  const RE = known.size ? new RegExp(
    [...known].sort((a, b) => b.length - a.length)
      .map(c => c.split('-').map(h => '\\u{' + h + '}').join('\\u{fe0f}?') + '\\u{fe0f}?')
      .join('|'), 'gu') : null;

  function img(e, cls) {
    const code = codeOf(e);
    const i = document.createElement('img');
    i.className = 'em' + (cls ? ' ' + cls : '');
    i.alt = e;
    i.draggable = false;
    i.onerror = () => {
      failed.add(code);
      if (i.parentNode) i.parentNode.replaceChild(document.createTextNode(e), i);
    };
    i.src = BASE + code + '.webp';
    return i;
  }

  /* מחליף אמוג'י בתמונות בתוך צומת טקסט אחד */
  function paintText(t) {
    const s = t.nodeValue;
    if (!s || !t.parentNode) return;
    RE.lastIndex = 0;
    let m, last = 0, frag = null;
    while ((m = RE.exec(s))) {
      if (failed.has(codeOf(m[0]))) continue;
      frag = frag || document.createDocumentFragment();
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      frag.appendChild(img(m[0]));
      last = m.index + m[0].length;
    }
    if (!frag) return;
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    t.parentNode.replaceChild(frag, t);
  }

  const skip = n => n.nodeType === 1 && /^(SCRIPT|STYLE|TITLE|TEXTAREA|INPUT)$/.test(n.tagName);

  function paint(node) {
    if (!RE || !node) return;
    if (node.nodeType === 3) { if (node.parentNode && !skip(node.parentNode)) paintText(node); return; }
    if (node.nodeType !== 1 || skip(node)) return;
    const w = document.createTreeWalker(node, 4 /* SHOW_TEXT */, null, false);
    const texts = [];
    while (w.nextNode()) texts.push(w.currentNode);
    texts.forEach(t => { if (!skip(t.parentNode)) paintText(t); });
  }

  /* מכאן והלאה כל טקסט שנכנס לדף נצבע לבד, לפני הציור הבא של הדפדפן */
  function start() {
    if (!RE || typeof MutationObserver === 'undefined') return;
    paint(document.body);
    new MutationObserver(recs => recs.forEach(r => {
      if (r.type === 'characterData') paint(r.target);
      else r.addedNodes.forEach(paint);
    })).observe(document.body, { childList: true, characterData: true, subtree: true });
  }

  /* טעינה מוקדמת, כדי שתמונה שעומדת להופיע לא תקפוץ באיחור */
  function preload(list) {
    list.forEach(e => { if (has(e)) { const i = new Image(); i.src = BASE + codeOf(e) + '.webp'; } });
  }

  const url = e => BASE + codeOf(e) + '.webp';
  const files = () => Array.from(known).map(c => BASE + c + '.webp');

  return { start, paint, img, has, url, files, preload, codeOf };
})();

if (typeof module !== 'undefined') module.exports = Art;
