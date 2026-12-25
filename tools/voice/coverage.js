/* מה מוקלט ומה עוד לא:
 *   node tools/voice/coverage.js          לפי ההקלטות שיש עכשיו (js/voice-index.js)
 *   node tools/voice/coverage.js --plan   כאילו כל מה שב-clips.js כבר הוקלט
 * מדפיס לכל משחק כמה מהדיבור מוקלט, אילו מילים חסרות, ואילו הקלטות אף אחד לא משתמש בהן. */

const groups = require('./clips.js');
const PLAN = process.argv.indexOf('--plan') > 0;

if (PLAN) {
  const V0 = require('../../js/voice.js');
  const clips = {};
  groups.forEach(g => g.texts.forEach(t => { clips[V0.keyOf(t)] = [0, 0, 0, 500]; }));
  delete require.cache[require.resolve('../../js/voice.js')];
  global.VOICE_INDEX = { packs: [], clips };
}
const V = require('../../js/voice.js');
const rows = require('./corpus.js').collect(Number(process.env.N || 200));

/* רצפי המילים שבמשפט ואין להם הקלטה (החלוקה שמשאירה הכי מעט מילים בחוץ) */
const longest = Math.max(1, ...Object.keys(V.CLIPS).map(k => k.split(' ').length));
function uncovered(text) {
  const t = V.tokens(text).map(x => x.t), n = t.length;
  const best = new Array(n + 1);
  best[n] = { cost: 0 };
  for (let i = n - 1; i >= 0; i--) {
    best[i] = { cost: best[i + 1].cost + 100, next: i + 1, out: true };
    for (let L = 1; L <= longest && i + L <= n; L++) {
      if (V.CLIPS[t.slice(i, i + L).join(' ')] && best[i + L].cost + 1 < best[i].cost) best[i] = { cost: best[i + L].cost + 1, next: i + L };
    }
  }
  const out = [];
  let run = [];
  for (let i = 0; i < n; i = best[i].next) {
    if (best[i].out) run.push(t[i]);
    if (run.length && (!best[i].out || best[i].next >= n)) { out.push(run.join(' ')); run = []; }
  }
  return out;
}

const per = {}, missing = new Map(), used = new Set();
rows.forEach(r => {
  const f = V.fit(r.text), p = per[r.game] || (per[r.game] = { all: 0, ok: 0, lv: {} });
  p.all += r.w;
  if (f.plan.ok) { p.ok += r.w; f.plan.clips.forEach(c => used.add(c.key)); }
  const full = r.text.replace(/[\[\]]/g, '');
  if (V.has(full)) return;
  if (!f.plan.ok) r.levels.forEach(l => { p.lv[l] = 1; });
  uncovered(full).forEach(k => {
    const m = missing.get(k) || { w: 0, games: {}, must: false, ex: full };
    m.w += r.w; m.games[r.game] = 1; m.must = m.must || !f.plan.ok; missing.set(k, m);
  });
});
Object.keys(per).forEach(g => {
  const lv = Object.keys(per[g].lv);
  console.log(`${g.padEnd(9)} ${(100 * per[g].ok / per[g].all).toFixed(1)}%${lv.length ? '  לא שלם ברמות ' + lv.join(',') : ''}`);
});
const miss = Array.from(missing.entries()).sort((a, b) => b[1].w - a[1].w);
console.log(`\nחסרים ${miss.length} קטעים:`);
miss.forEach(([k, m]) => console.log(`  ${m.w.toFixed(2).padStart(6)} ${m.must ? '!' : ' '} ${Object.keys(m.games).join(',')} | ${k}${k === V.keyOf(m.ex) ? '' : '   ← ' + m.ex}`));
const idle = Object.keys(V.CLIPS).filter(k => !used.has(k));
console.log(`\nהקלטות שלא בשימוש (${idle.length}): ${idle.join(' | ')}`);
module.exports = { per, miss, idle };
