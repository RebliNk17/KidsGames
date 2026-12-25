/* ═══════════════ הגדרת 20 הרמות של משחק החשבון ═══════════════
 * כל רמה: שם, אייקון (מדבקה), הסבר קולי, דוגמה להסבר, ומחולל תרגילים.
 * המחוללים טהורים (בלי DOM) כדי שאפשר לבדוק אותם ב-node.
 *
 * שדות של תרגיל: kind, prompt (טקסט על המסך), speech (הקראה), answer, options,
 * visual (הציורים/הקוביות), hint (רמז אחרי הטעות השנייה), ובחיבור ובחיסור גם
 * strategy (איך פותרים - אחרי הטעות הראשונה), aidAfter (אחרי כמה טעויות
 * הציורים מופיעים) ו-revealSpeech (הפתרון צעד אחרי צעד כשהתשובה נחשפת).
 */

const Levels = (() => {
  const { ri, pick, shuffle, addHow, subHow, talk } = typeof Kit !== 'undefined' ? Kit : require('./kit.js');

  const EMOJIS = [
    { e: '🍎', name: 'תפוחים' },  { e: '🐶', name: 'כלבים' },
    { e: '⭐', name: 'כוכבים' },  { e: '🎈', name: 'בלונים' },
    { e: '🚗', name: 'מכוניות' }, { e: '🐟', name: 'דגים' },
    { e: '🦆', name: 'ברווזים' }, { e: '🍓', name: 'תותים' },
    { e: '⚽', name: 'כדורים' },  { e: '🐸', name: 'צפרדעים' },
    { e: '🦋', name: 'פרפרים' },  { e: '🍪', name: 'עוגיות' },
    { e: '🐥', name: 'אפרוחים' }, { e: '🌸', name: 'פרחים' },
    { e: '🍬', name: 'סוכריות' }, { e: '🐢', name: 'צבים' }
  ];

  const emojiByChar = ch => EMOJIS.find(x => x.e === ch) || { e: ch, name: 'ציורים' };

  /* ─── סולם העזרה בחיבור ובחיסור ───
   * הציורים (והקוביות) לא מוצגים עם התרגיל: קודם רואים רק "4 + 3 = ?" ומחשבים -
   * אחרת הילד סופר ציורים במקום לחשב. המנוע מפעיל את הסולם אחרי כל טעות:
   *   טעות ראשונה ← strategy: איך פותרים (ספירה קדימה או אחורה, השלמה לעשר), בלי התשובה.
   *   טעות שנייה  ← הציורים מופיעים (aidAfter) + hint: איך לספור אותם.
   *   טעות שלישית ← התשובה מהבהבת, ו-revealSpeech מקריא את הפתרון צעד אחרי צעד.
   * במבחן אין סולם ואין ציורים. לתרגיל כזה צריכות להיות לפחות aidAfter + 2 אפשרויות,
   * אחרת התשובה נחשפת (כשנשארת אפשרות אחת) לפני שהציורים מספיקים להגיע. */
  const AID_AFTER = 2;

  /* המשפטים קצרים וקבועים, כי הם מוקלטים (tools/voice). מה שמשתנה הוא רק המספרים */
  const PIC = 'הנה הציור. ';
  const ALL = 'ספור את כולם.', BLOCKS = 'ספור עשרות, ואז אחדות.';
  const solution = (sum, answer) => ({ sayRight: `${sum} זה ${answer}!`, revealSpeech: `${sum} זה ${answer}. לחץ על ${answer}.` });

  /**
   * בניית אפשרויות תשובה: התשובה + מסיחים קרובים והגיוניים.
   * prefer - מסיחים מועדפים (טעויות נפוצות) שינוסו קודם.
   */
  function makeOptions(answer, { count = 4, min = 0, max = Infinity, prefer = [] } = {}) {
    const set = new Set([answer]);
    const tryAdd = v => {
      if (Number.isInteger(v) && v >= min && v <= max && !set.has(v)) set.add(v);
    };
    prefer.forEach(tryAdd);
    let delta = 1;
    let guard = 0;
    while (set.size < count && guard++ < 200) {
      tryAdd(answer + delta);
      tryAdd(answer - delta);
      delta++;
      if (delta > 6) tryAdd(ri(Math.max(min, answer - 9), Math.min(max === Infinity ? answer + 9 : max, answer + 9)));
    }
    return shuffle([...set].slice(0, count));
  }

  /* הקראה של תרגיל: [3,'+',2,'=','?'] ← "3 ועוד 2. כמה זה?", [3,'+','?','=',5] ← "3 ועוד כמה זה 5?" */
  const OP_WORDS = { '+': 'ועוד', '−': 'פחות', '×': 'כפול', '=': 'זה' };
  const words = tokens => tokens.map(t => (t === '?' ? 'כמה' : OP_WORDS[t] || String(t))).join(' ');

  function tokensSpeech(tokens) {
    const n = tokens.length;
    if (tokens[n - 2] === '=' && tokens[n - 1] === '?') return words(tokens.slice(0, n - 2)) + '. כמה זה?';
    return words(tokens) + '?';
  }

  /* ─── בוני תרגילים ─── */

  function qCount(n, emo, optCount = 3) {
    const { e, name } = emojiByChar(emo);
    return {
      kind: 'count',
      key: `count:${n}:${e}`,
      prompt: `כמה ${name} יש?`,
      speech: 'כמה יש?',
      hint: 'ספור לאט, ותיגע בכל אחד.',
      sayRight: `${n}!`,
      answer: n,
      options: makeOptions(n, { count: optCount, min: 1, max: n + 4 }),
      visual: { type: 'objects', emoji: e, count: n }
    };
  }

  function qCompare(a, b, mode, optCount = 2) {
    const answer = mode === 'big' ? Math.max(a, b) : Math.min(a, b);
    const text = `איזה מספר ${mode === 'big' ? 'גדול' : 'קטן'} יותר?`;
    return {
      kind: 'compare',
      key: `compare:${mode}:${a}:${b}`,
      prompt: text,
      speech: text,
      hint: 'ספור את הנקודות.',
      sayRight: `${answer}!`,
      answer,
      options: shuffle([a, b]),
      compare: { a, b, mode },
      visual: null
    };
  }

  function qAdd(a, b, optCount = 4) {
    const { e } = pick(EMOJIS);
    const tokens = [a, '+', b, '=', '?'];
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      strategy: addHow(a, b),
      hint: PIC + ALL,
      ...solution(`${a} ועוד ${b}`, a + b),
      answer: a + b,
      options: makeOptions(a + b, { count: optCount, min: 0 }),
      aidAfter: AID_AFTER,
      visual: { type: 'groups', op: '+', groups: [{ emoji: e, count: a }, { emoji: e, count: b }] }
    };
  }

  function qSub(a, b, optCount = 4) {
    const { e } = pick(EMOJIS);
    const tokens = [a, '−', b, '=', '?'];
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      strategy: subHow(a, b),
      hint: PIC + 'ספור מה שנשאר.',
      ...solution(`${a} פחות ${b}`, a - b),
      answer: a - b,
      options: makeOptions(a - b, { count: optCount, min: 0, max: a + 2 }),
      aidAfter: AID_AFTER,
      visual: { type: 'sub', emoji: e, total: a, take: b }
    };
  }

  function qSeq(start, missIdx, optCount = 4) {
    const nums = [0, 1, 2, 3, 4].map(i => start + i);
    const answer = nums[missIdx];
    const seq = nums.map((n, i) => (i === missIdx ? null : n));
    return {
      kind: 'seq',
      key: `seq:${start}:${missIdx}`,
      prompt: 'איזה מספר מתחבא?',
      speech: 'איזה מספר חסר?',
      hint: 'ספור לאט מההתחלה.',
      sayRight: `${answer}!`,
      answer,
      options: makeOptions(answer, { count: optCount, min: 1 }),
      seq,
      visual: null
    };
  }

  function qMissAdd(a, c, optCount = 4) {
    const tokens = [a, '+', '?', '=', c];
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      hint: `ספור כמה חסר, עד ${c}.`,
      ...solution(`${a} ועוד ${c - a}`, c),
      revealSpeech: `${c - a}! לחץ על ${c - a}.`,
      answer: c - a,
      options: makeOptions(c - a, { count: optCount, min: 0, max: c }),
      visual: null
    };
  }

  function qMissSub(a, c, optCount = 4) {
    const tokens = [a, '−', '?', '=', c];
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      hint: `ספור אחורה, עד ${c}.`,
      ...solution(`${a} פחות ${a - c}`, c),
      revealSpeech: `${a - c}! לחץ על ${a - c}.`,
      answer: a - c,
      options: makeOptions(a - c, { count: optCount, min: 0, max: a }),
      visual: null
    };
  }

  function qChain(a, b, c, optCount = 4) {
    const { e } = pick(EMOJIS);
    const tokens = [a, '+', b, '+', c, '=', '?'];
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      strategy: `${a} ועוד ${b} זה ${a + b}. ועוד ${c}. כמה זה?`,
      hint: PIC + ALL,
      ...solution(`${a} ועוד ${b} ועוד ${c}`, a + b + c),
      answer: a + b + c,
      options: makeOptions(a + b + c, { count: optCount, min: 0 }),
      aidAfter: AID_AFTER,
      visual: {
        type: 'groups', op: '+',
        groups: [{ emoji: e, count: a }, { emoji: e, count: b }, { emoji: e, count: c }]
      }
    };
  }

  function qTens(A, op, B, optCount = 4) {
    const tokens = [A, op, B, '=', '?'];
    const answer = op === '+' ? A + B : A - B;
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      strategy: `${A / 10} ${OP_WORDS[op]} ${B / 10} זה ${answer / 10}. כמה עשרות?`,
      hint: PIC + BLOCKS,
      ...solution(`${A} ${OP_WORDS[op]} ${B}`, answer),
      answer,
      options: makeOptions(answer, {
        count: optCount, min: 0, max: 100,
        prefer: [answer + 10, answer - 10, answer + 20]
      }),
      aidAfter: AID_AFTER,
      visual: {
        type: 'blocks', op,
        parts: [{ tens: A / 10, units: 0 }, { tens: B / 10, units: 0 }]
      }
    };
  }

  function qTwoDigitSmall(a, op, d, optCount = 4) {
    const tokens = [a, op, d, '=', '?'];
    const answer = op === '+' ? a + d : a - d;
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      strategy: `${a % 10} ${OP_WORDS[op]} ${d} זה ${answer % 10}. העשרות נשארות.`,
      hint: PIC + BLOCKS,
      ...solution(`${a} ${OP_WORDS[op]} ${d}`, answer),
      answer,
      options: makeOptions(answer, {
        count: optCount, min: 0,
        prefer: [answer + 10, answer - 10, answer + 1, answer - 1]
      }),
      aidAfter: AID_AFTER,
      visual: {
        type: 'blocks', op,
        parts: [
          { tens: Math.floor(a / 10), units: a % 10 },
          { tens: Math.floor(d / 10), units: d % 10 }
        ]
      }
    };
  }

  function qGroups(k, n, optCount = 4) {
    const { e } = pick(EMOJIS);
    const tokens = [k, '×', n, '=', '?'];
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      hint: ALL,
      ...solution(`${k} כפול ${n}`, k * n),
      answer: k * n,
      options: makeOptions(k * n, {
        count: optCount, min: 0,
        prefer: [k * n + n, k * n - n, k + n]
      }),
      visual: {
        type: 'groups', op: '×',
        groups: Array.from({ length: k }, () => ({ emoji: e, count: n }))
      }
    };
  }

  function qMult(m, n, optCount = 4) {
    const tokens = [m, '×', n, '=', '?'];
    const hint = m === 2 ? `${n} ועוד ${n}. כמה זה?` : `כל פעם מוסיפים ${m}.`;
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      hint,
      ...solution(`${m} כפול ${n}`, m * n),
      answer: m * n,
      options: makeOptions(m * n, {
        count: optCount, min: 0,
        prefer: [m * n + m, m * n - m, m + n]
      }),
      visual: null
    };
  }

  function qBigAdd(a, b, carry, optCount = 4) {
    const tokens = [a, '+', b, '=', '?'];
    const answer = a + b;
    const t1 = Math.floor(a / 10), u1 = a % 10, t2 = Math.floor(b / 10), u2 = b % 10;
    return {
      kind: 'expr',
      tokens,
      prompt: '',
      speech: tokensSpeech(tokens),
      strategy: carry
        ? `${u1} ועוד ${u2} זה ${u1 + u2}. ועוד ${(t1 + t2) * 10}. כמה זה?`
        : `${BLOCKS} ${t1 * 10} ועוד ${t2 * 10} זה ${(t1 + t2) * 10}.`,
      hint: PIC + BLOCKS,
      ...solution(`${a} ועוד ${b}`, answer),
      answer,
      options: makeOptions(answer, {
        count: optCount, min: 0,
        prefer: carry ? [answer - 10, answer + 1, answer - 1] : [answer + 10, answer - 10, answer + 1]
      }),
      aidAfter: AID_AFTER,
      visual: {
        type: 'blocks', op: '+',
        parts: [{ tens: t1, units: u1 }, { tens: t2, units: u2 }]
      }
    };
  }

  /* ─── הגדרות הרמות ─── */

  const LEVELS = [
    {
      id: 1, name: 'סְפִירָה עַד 3', icon: '🐥',
      explain: talk,
      demo: () => qCount(3, '🐥'),
      gen: () => qCount(ri(1, 3), pick(EMOJIS).e)
    },
    {
      id: 2, name: 'סְפִירָה עַד 5', icon: '🍓',
      explain: talk,
      demo: () => qCount(5, '🍓'),
      gen: () => qCount(ri(3, 5), pick(EMOJIS).e)
    },
    {
      id: 3, name: 'סְפִירָה עַד 10', icon: '⭐',
      explain: talk,
      demo: () => qCount(8, '⭐'),
      gen: () => qCount(ri(5, 10), pick(EMOJIS).e)
    },
    {
      id: 4, name: 'גָּדוֹל אוֹ קָטָן?', icon: '🐘',
      explain: talk,
      demo: () => qCompare(3, 7, 'big'),
      gen: () => {
        const a = ri(1, 10);
        let b = ri(1, 10);
        while (b === a) b = ri(1, 10);
        return qCompare(a, b, pick(['big', 'small']));
      }
    },
    {
      id: 5, name: 'חִבּוּר עַד 5', icon: '🦆',
      explain: talk,
      demo: () => qAdd(2, 1),
      gen: () => {
        const a = ri(1, 4);
        return qAdd(a, ri(1, 5 - a));
      }
    },
    {
      id: 6, name: 'חִבּוּר עַד 10', icon: '🐬',
      explain: talk,
      demo: () => qAdd(4, 3),
      gen: () => {
        let a, b;
        do { a = ri(1, 9); b = ri(1, 9); } while (a + b < 6 || a + b > 10);
        return qAdd(a, b);
      }
    },
    {
      id: 7, name: 'חִסּוּר עַד 5', icon: '🎈',
      explain: talk,
      demo: () => qSub(4, 1),
      gen: () => {
        const a = ri(2, 5);
        return qSub(a, ri(1, a));
      }
    },
    {
      id: 8, name: 'חִסּוּר עַד 10', icon: '🐙',
      explain: talk,
      demo: () => qSub(9, 3),
      gen: () => {
        const a = ri(6, 10);
        return qSub(a, ri(1, a - 1));
      }
    },
    {
      id: 9, name: 'הַמִּסְפָּר הַמִּתְחַבֵּא', icon: '🕵️',
      explain: talk,
      demo: () => qSeq(3, 2),
      gen: () => qSeq(ri(1, 16), ri(0, 4))
    },
    {
      id: 10, name: 'בַּלַּשׁ הַחִבּוּר', icon: '🔍',
      explain: talk,
      demo: () => qMissAdd(3, 5),
      gen: () => {
        const c = ri(4, 10);
        return qMissAdd(ri(1, c - 1), c);
      }
    },
    {
      id: 11, name: 'חִבּוּר עַד 20', icon: '🚀',
      explain: talk,
      demo: () => qAdd(8, 5, 4),
      gen: () => {
        let a, b;
        do { a = ri(3, 17); b = ri(3, 17); } while (a + b < 11 || a + b > 20);
        return qAdd(a, b, 4);
      }
    },
    {
      id: 12, name: 'חִסּוּר עַד 20', icon: '🦖',
      explain: talk,
      demo: () => qSub(13, 3, 4),
      gen: () => {
        const a = ri(11, 20);
        return qSub(a, ri(2, 9), 4);
      }
    },
    {
      id: 13, name: 'בַּלַּשׁ הַחִסּוּר', icon: '🧩',
      explain: talk,
      demo: () => qMissSub(8, 5),
      gen: () => {
        const a = ri(5, 10);
        const ans = ri(1, a - 1);
        return qMissSub(a, a - ans);
      }
    },
    {
      id: 14, name: 'שְׁלוֹשָׁה חֲבֵרִים', icon: '🎪',
      explain: talk,
      demo: () => qChain(2, 3, 1),
      gen: () => {
        let a, b, c;
        do { a = ri(1, 6); b = ri(1, 6); c = ri(1, 6); } while (a + b + c > 15);
        return qChain(a, b, c);
      }
    },
    {
      id: 15, name: 'עֲשָׂרוֹת', icon: '🏰',
      explain: talk,
      demo: () => qTens(10, '+', 20),
      gen: () => {
        if (Math.random() < 0.5) {
          const A = 10 * ri(1, 8);
          return qTens(A, '+', 10 * ri(1, Math.min(9, (100 - A) / 10)));
        }
        const A = 10 * ri(3, 9);
        return qTens(A, '−', 10 * ri(1, A / 10 - 1));
      }
    },
    {
      id: 16, name: 'גָּדוֹל וְעוֹד קָטָן', icon: '🦒',
      explain: talk,
      demo: () => qTwoDigitSmall(23, '+', 4),
      gen: () => {
        const t = ri(1, 8);
        if (Math.random() < 0.5) {
          const u = ri(1, 8);
          return qTwoDigitSmall(10 * t + u, '+', ri(1, 9 - u));
        }
        const u = ri(2, 9);
        return qTwoDigitSmall(10 * t + u, '−', ri(1, u - 1));
      }
    },
    {
      id: 17, name: 'קְבוּצוֹת שָׁווֹת', icon: '🍬',
      explain: talk,
      demo: () => qGroups(3, 2),
      gen: () => {
        let k, n;
        do { k = ri(2, 4); n = ri(2, 5); } while (k * n > 20);
        return qGroups(k, n);
      }
    },
    {
      id: 18, name: 'כֶּפֶל רִאשׁוֹן', icon: '🧙',
      explain: talk,
      demo: () => qMult(2, 4),
      gen: () => qMult(pick([2, 5, 10]), ri(2, 9))
    },
    {
      id: 19, name: 'חִבּוּר עֲנָק', icon: '🐳',
      explain: talk,
      demo: () => qBigAdd(23, 14, false),
      gen: () => {
        const t1 = ri(1, 5), t2 = ri(1, Math.min(4, 8 - t1));
        const u1 = ri(1, 8), u2 = ri(0, 9 - u1);
        return qBigAdd(10 * t1 + u1, 10 * t2 + u2, false);
      }
    },
    {
      id: 20, name: 'אַלּוּף הַחֶשְׁבּוֹן', icon: '🏆',
      explain: talk,
      demo: () => qBigAdd(17, 8, true),
      gen: () => {
        const t1 = ri(1, 2), u1 = ri(4, 9);
        const u2 = ri(10 - u1, 9), bt = ri(0, 1);
        return qBigAdd(10 * t1 + u1, 10 * bt + u2, true);
      }
    }
  ];

  return { LEVELS, tokensSpeech, makeOptions };
})();

if (typeof module !== 'undefined') module.exports = Levels;
