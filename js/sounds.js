/* ═══════════════ צלילים ═══════════════
 * הצלילים הקטנים (לחיצה, ספירה, תוף) מיוצרים כאן עם Web Audio, כי הם חייבים להישמע מיד ובגובה
 * מדויק. הצלילים הגדולים (תשובה נכונה, כוכב, עליית רמה) מוקלטים, ונמצאים ב-audio/ יחד עם הקול.
 * עד שההקלטה נטענת, או כשאין רשת, מנגנים במקומה צליל שמיוצר כאן. */
const Sounds = (() => {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (!window.AudioContext && !window.webkitAudioContext) return null;
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* נגינת תו בודד */
  function tone({ freq = 440, type = 'sine', dur = 0.2, at = 0, vol = 1, slide = 0 }) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /* רעש קצר (לאפקט מחיאות/ווש) */
  function noise({ dur = 0.3, at = 0, vol = 0.3, freq = 1800 }) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime + at;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter).connect(g).connect(master);
    src.start(t);
  }

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0]; // סולם פנטטוני שמח

  /* מנגן צליל מוקלט. false = עוד לא נטען, או שהצלילים כבויים */
  const recorded = (name, vol, at) => enabled && typeof Voice !== 'undefined' && Voice.sfx(name, { vol, at });

  return {
    ensure,
    setEnabled(v) { enabled = v; },

    click() { tone({ freq: 700, type: 'triangle', dur: 0.08, vol: 0.5 }); },

    /* צליל ספירה - כל לחיצה על חפץ עולה בגובה */
    count(n) {
      const idx = (n - 1) % PENTA.length;
      const oct = Math.floor((n - 1) / PENTA.length);
      tone({ freq: PENTA[idx] * Math.pow(2, oct), type: 'triangle', dur: 0.22, vol: 0.7 });
    },

    correct() {
      if (recorded('good' + (1 + Math.floor(Math.random() * 3)), 0.7)) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.24, at: i * 0.09, vol: 0.7 }));
      noise({ dur: 0.25, at: 0.05, vol: 0.12, freq: 5000 });
    },

    wrong() {
      if (recorded('oops', 0.6)) return;
      tone({ freq: 320, type: 'sine', dur: 0.25, vol: 0.5, slide: -80 });
      tone({ freq: 240, type: 'sine', dur: 0.3, at: 0.18, vol: 0.5, slide: -60 });
    },

    star() {
      if (recorded('star', 0.5)) return;
      tone({ freq: 1318.5, type: 'sine', dur: 0.35, vol: 0.6 });
      tone({ freq: 1975.5, type: 'sine', dur: 0.4, at: 0.08, vol: 0.4 });
    },

    unlock() {
      tone({ freq: 500, type: 'triangle', dur: 0.1, vol: 0.5 });
      tone({ freq: 900, type: 'triangle', dur: 0.15, at: 0.08, vol: 0.6 });
    },

    tick() { tone({ freq: 260, type: 'square', dur: 0.06, vol: 0.15 }); },

    whoosh() { noise({ dur: 0.5, vol: 0.25, freq: 900 }); },

    /* תוף: מכה נמוכה עם קצת רעש */
    drum() {
      tone({ freq: 190, type: 'sine', dur: 0.28, vol: 1, slide: -130 });
      tone({ freq: 95, type: 'triangle', dur: 0.2, vol: 0.6, slide: -40 });
      noise({ dur: 0.07, vol: 0.35, freq: 1400 });
    },

    /* בלון שמתפוצץ / משהו שקופץ החוצה */
    pop() {
      if (recorded('pop', 0.9)) return;
      noise({ dur: 0.09, vol: 0.45, freq: 2600 });
      tone({ freq: 420, type: 'square', dur: 0.07, vol: 0.2, slide: 500 });
    },

    /* ארבעה צלילים קבועים, אחד לכל חיה ב"תעשה כמוני" */
    note(i) {
      const f = [261.63, 329.63, 392, 523.25][i % 4];
      tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.8 });
      tone({ freq: f * 2, type: 'sine', dur: 0.36, vol: 0.25 });
    },

    jump() {
      if (recorded('boing', 0.6)) return;
      tone({ freq: 300, type: 'triangle', dur: 0.2, vol: 0.55, slide: 420 });
    },

    /* קטר */
    train() {
      if (recorded('toytrain', 0.35, 0.3)) return;
      noise({ dur: 0.5, vol: 0.25, freq: 900 });
    },

    /* טיל */
    launch() {
      noise({ dur: 1.3, vol: 0.4, freq: 420 });
      tone({ freq: 110, type: 'sawtooth', dur: 1.2, vol: 0.18, slide: 700 });
    },

    /* עליית רמה: תרועה, וילדים מריעים */
    levelup() {
      if (recorded('level', 0.8)) { recorded('cheer', 0.4, 0.3); return; }
      const seq = [523.25, 523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5];
      seq.forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, at: i * 0.13, vol: 0.75 }));
      seq.forEach((f, i) => tone({ freq: f / 2, type: 'sine', dur: 0.3, at: i * 0.13, vol: 0.35 }));
      noise({ dur: 0.8, at: 0.9, vol: 0.2, freq: 4000 });
    },

    /* מדליה: מנגינה קצרה שמחה, חלשה מספיק כדי לשמוע את הדיבור */
    party() {
      if (recorded('party', 0.45)) recorded('cheer', 0.35, 0.2);
      else this.levelup();
    },

    /* עוצר מנגינה ארוכה שעוד מתנגנת, כשעוברים הלאה */
    hush() { if (typeof Voice !== 'undefined') Voice.hushSfx(); },

    sticker() {
      if (recorded('prize', 0.7)) return;
      [880, 1108.7, 1318.5].forEach((f, i) =>
        tone({ freq: f, type: 'sine', dur: 0.3, at: i * 0.07, vol: 0.55 }));
    }
  };
})();

if (typeof module !== 'undefined') module.exports = Sounds;
