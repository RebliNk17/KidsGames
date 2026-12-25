/* ═══════════════ דיבור ═══════════════
 * כל מה שנאמר באתר עובר כאן. אם כל המשפט מוקלט (js/voice.js) - מנגנים את ההקלטות.
 * אם לא - קול הדפדפן מקריא את כולו. במכשיר שאין בו בכלל קול עברי משמיעים לפחות את
 * המשפטים שכן מוקלטים. */
const Speech = (() => {
  let enabled = true;
  let voice = null;
  let voicesKnown = false;  // הדפדפן מסר רשימת קולות (רשימה ריקה = עוד לא יודעים)
  let onTalkChange = null;  // כדי להזיז את החיה בזמן דיבור

  const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  const supported = !!synth || (typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext));

  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices() || [];
    voicesKnown = voices.length > 0;
    const hebrew = voices.filter(v => /^(he|iw)/i.test(v.lang || ''));
    // עדיפות לקול של גוגל, אחר כך כל קול עברי אחר
    voice = hebrew.find(v => /google/i.test(v.name)) || hebrew[0] || null;
  }

  function init() {
    if (!synth) return;
    pickVoice();
    synth.onvoiceschanged = pickVoice;
  }

  const talk = on => { if (onTalkChange) onTalkChange(on); };

  function stop() {
    Voice.stop();
    if (synth) synth.cancel();
    talk(false);
  }

  function browserSpeak(text, rate, onend) {
    if (!synth) { if (onend) setTimeout(onend, 50); return; }
    const u = new SpeechSynthesisUtterance(Voice.plain(text));
    u.lang = 'he-IL';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 1.05;
    u.onstart = () => talk(true);
    const done = () => {
      if (!synth.speaking) talk(false);
      if (onend) onend();
    };
    u.onend = done;
    u.onerror = done;
    synth.speak(u);
  }

  /* רק המשפטים שמוקלטים, למכשיר בלי קול עברי */
  function recordedPart(text) {
    return (String(text).replace(/[\[\]]/g, '').match(/[^.!?]+[.!?]*/g) || []).filter(s => Voice.has(s)).join(' ');
  }

  /**
   * הקראת טקסט בעברית.
   * @param {string} text
   * @param {object} opts - rate (מתחת ל-0.88 גם ההקלטה מואטת), interrupt (ברירת מחדל:
   *                        מבטל דיבור קודם), onend, lead (שקט לפני ההקלטה, באלפיות שנייה)
   */
  function speak(text, opts = {}) {
    const { rate = 0.92, interrupt = true, onend = null, lead = 0 } = opts;
    if (!enabled || !supported || !text) {
      if (onend) setTimeout(onend, 50);
      return;
    }
    if (interrupt) { Voice.stop(); if (synth) synth.cancel(); }

    let { plan } = Voice.fit(text);
    if (!plan.ok && (!synth || (voicesKnown && !voice))) {
      const part = recordedPart(text);
      if (part) plan = Voice.plan(part);
    }
    if (!plan.ok) { browserSpeak(text, rate, onend); return; }

    Voice.play(plan, {
      rate,
      lead,
      onstart: () => talk(true),
      onend: () => { talk(false); if (onend) onend(); }
    }).catch(() => browserSpeak(text, rate, onend));
  }

  /* כמה זמן בערך תימשך ההקראה, במילישניות */
  function estimate(text) {
    if (!enabled || !supported || !text) return 0;
    const { text: said, plan } = Voice.fit(text);
    if (plan.ok) return Voice.durationOf(plan);
    return 800 + said.length * 65; // קול הדפדפן: בערך 15 תווים בשנייה
  }

  return {
    init,
    speak,
    stop,
    supported,
    estimate,
    setEnabled(v) { enabled = v; if (!v) stop(); },
    hasHebrewVoice() { return !!voice; },
    setTalkListener(fn) { onTalkChange = fn; }
  };
})();

if (typeof module !== 'undefined') module.exports = Speech;
