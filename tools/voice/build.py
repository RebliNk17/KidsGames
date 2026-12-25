"""חותך את ההקלטות לקטעים קצרים ובונה מהם את קובצי הקול של האתר (audio/ ו-js/voice-index.js).

    python3 -I tools/voice/build.py <תיקיית הקלטות> [--effects=<תיקיית צלילים>] [--check]

בתיקיית ההקלטות יש לכל הקלטה שני קבצים: <שם>.mp3 מ-ElevenLabs, ו-<שם>.items.json שכתב batch.js.
אפשר להוסיף <שם>.cuts.json: {"מפתח": [התחלה, סוף]} בשניות, כדי לתקן חיתוך ביד (null = לוותר על הקטע).
שם מאוחר יותר באלף-בית מנצח, כך שהקלטה חוזרת של מילה פשוט מחליפה את הקודמת.
רק מה שכתוב היום ב-clips.js נכנס לאתר: משפט שנמחק משם נעלם גם מההקלטות.
קטעים שכבר נמצאים באתר ואין להם הקלטה בתיקייה נשארים כמו שהם - אז אפשר להוסיף מילים חדשות
בלי ההקלטות הישנות. --check רק מדפיס את החיתוך, בלי לכתוב.
צלילים (כלב נובח, מחיאות כפיים): קובץ אחד לכל צליל, <שם>.mp3 בתיקיית הצלילים נכנס לאתר בתור {שם}.

צריך ffmpeg, node ו-numpy. האתר עצמו לא צריך את הכלי הזה."""
import sys, os, re, json, glob, hashlib, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 44100
OUT_SR, OUT_RATE = 24000, '48k'
TARGET_DB, PEAK = -19.0, 0.89     # עוצמה אחידה לכל הקטעים
MAX_PACK = 360_000                # חבילה גדולה מזה מתחלקת לכמה קבצים, כדי שכל משחק יביא רק את מה שהוא צריך עכשיו


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def loudness(x, win=0.02, hop=0.005):
    w, h = int(win * SR), int(hop * SR)
    n = max(1, 1 + (len(x) - w) // h)
    c = np.concatenate([[0], np.cumsum(x.astype(np.float64) ** 2)])
    i = np.arange(n) * h
    return 10 * np.log10((c[np.minimum(i + w, len(x))] - c[i]) / w + 1e-12), h / SR   # h שלם, אז הצעד לא בדיוק 5ms


def silences(db, hop, thr=-42.0, least=0.05):
    """קטעים שקטים בין דיבור לדיבור: [(התחלה, סוף)], ועוד תחילת הדיבור וסופו"""
    on = db > thr
    idx = np.flatnonzero(on)
    first, last = idx[0], idx[-1]
    out, i = [], first
    while i <= last:
        if not on[i]:
            j = i
            while not on[j]:
                j += 1
            if (j - i) * hop >= least:
                out.append((i * hop + 0.01, j * hop + 0.005))
            i = j
        else:
            i += 1
    return out, first * hop + 0.005, last * hop + 0.015


def expected(say):
    s = re.sub(r'\[[^\]]*\]', '', say)
    s = re.sub(r'[\u0591-\u05C7]', '', s)
    inner = len(re.findall(r'[.!?,…:]', s.rstrip('.!?,…:')))
    letters = len(re.findall(r'[א-ת]', s)) + sum(len(p) for p in re.findall(r'/([^/ ]+)/', s))
    return 0.22 + 0.085 * letters + 0.25 * inner, inner


def align(items, db, hop):
    """מתאים לכל פריט את הקטע שלו: בוחר אילו שתיקות הן הגבולות בין הפריטים"""
    sil, t0, t1 = silences(db, hop)
    n, k = len(items), len(sil)
    exp = [expected(x['say']) for x in items]
    scale = (t1 - t0 - 0.33 * (n - 1)) / sum(e for e, _ in exp)
    starts = [t0] + [b for _, b in sil]           # אחרי שתיקה j (0 = תחילת ההקלטה)
    ends = [a for a, _ in sil] + [t1]             # לפני שתיקה j
    lens = np.array([b - a for a, b in sil])
    INF = 1e18
    cost = np.full((n + 1, k + 1), INF)           # cost[i][j]: i פריטים ראשונים נגמרים בשתיקה j-1
    back = np.zeros((n + 1, k + 1), int)
    # j: 0..k-1 = נגמר לפני שתיקה j, k = סוף ההקלטה
    prev = {-1: 0.0}
    table = []
    for i in range(n):
        e, inner = exp[i][0] * scale, exp[i][1]
        cur, trace = {}, {}
        for p, pc in prev.items():
            s = starts[p + 1]
            for j in range(p + 1, k + 1):
                d = ends[j] - s
                if d > e * 3.2 + 0.6:
                    break
                if i == n - 1 and j != k:
                    continue
                if j == k and i != n - 1:
                    continue
                gaps = np.sort(lens[p + 1:j])[::-1][inner:]
                c = pc + (np.log(max(d, 0.05) / e) / 0.3) ** 2 + float(np.sum(np.maximum(0, (gaps - 0.1) / 0.07) ** 2))
                if j < k:
                    c += max(0.0, (0.26 - lens[j]) / 0.07) ** 2
                if c < cur.get(j, INF):
                    cur[j] = c
                    trace[j] = p
        table.append(trace)
        prev = cur
        if not cur:
            raise SystemExit(f'לא מצליח להתאים: {items[i]["say"]}')
    j, cuts = k, []
    for i in range(n - 1, -1, -1):
        p = table[i][j]
        cuts.append((starts[p + 1], ends[j]))
        j = p
    cuts.reverse()
    rows = []
    for i, (a, b) in enumerate(cuts):
        inside = sorted([y - x for x, y in sil if x > a and y < b], reverse=True)[exp[i][1]:]
        after = cuts[i + 1][0] - b if i + 1 < n else 9
        ratio = (b - a) / (exp[i][0] * scale)
        odd = abs(np.log(ratio)) > 0.5 or (inside and inside[0] > 0.17) or after < 0.15
        rows.append((a, b, ratio, inside[0] if inside else 0, after, odd))
    return rows


def burst(db, hop, j, key, until):
    """ "אחת", "דק": העיצור האחרון הוא שתיקה קצרה ואחריה פיצוץ קטן, והוא שייך למילה. מחזיר איפה הוא נגמר, או את j.
    until: תחילת הפריט הבא. "פיצוץ" שנגמר אחריה הוא כבר המילה הבאה"""
    if not re.search('[תטקדגבפךכ]$', key):
        return j
    q = j + 1
    while q < len(db) and db[q] <= -52 and (q - j) * hop < 0.16:
        q += 1
    r = q
    while r < len(db) and db[r] > -52:
        r += 1
    return r if 0.02 <= (r - q) * hop < 0.3 and r * hop < until - 0.04 and db[q:r].max() > -48 else j


def cut(x, db, hop, a, b, before, after, key=''):
    """מרחיב מעט את הגבולות כדי לא לבלוע עיצור חלש בהתחלה או בסוף"""
    i, j = int(a / hop), int(b / hop)
    lo, hi = max(0.0, a - min(0.3, before * 0.6)), b + min(0.3, after * 0.6)   # "פֶה", "אלף": ה-פ הרפה שקטה וארוכה
    while i > 0 and i * hop > lo and db[i - 1] > -54:
        i -= 1
    while j < len(db) - 1 and j * hop < hi and db[j + 1] > -52:
        j += 1
    if after:
        j = burst(db, hop, j, key, b + after)
    s, e = max(0, int((i * hop - 0.004) * SR)), min(len(x), int((j * hop + 0.03) * SR))
    y = x[s:e].copy()
    f, g = int(0.004 * SR), int(0.025 * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-g:] *= np.linspace(1, 0, g)
    return y


def level(y):
    db, _ = loudness(y)
    top = db.max()
    rms = 10 * np.log10(np.mean(10 ** (db[db > top - 14] / 10)))
    gain = 10 ** (np.clip(TARGET_DB - rms, -12, 14) / 20)
    y = y * gain
    peak = np.abs(y).max()
    return y * (PEAK / peak) if peak > PEAK else y


LONG = {'party': 5.2, 'cheer': 2.6, 'level': 2.6, 'monkey': 2.55}      # שאר הצלילים נחתכים אחרי 2.2 שניות


def effect(path, name):
    """צליל אחד: בלי השקט שמסביב, לא ארוך מדי, ובעוצמה דומה לזאת של הדיבור"""
    x = load(path)
    x = x * (0.9 / max(1e-6, np.abs(x).max()))
    db, hop = loudness(x)
    on = np.flatnonzero(db > db.max() - 34)
    a, b = max(0.0, on[0] * hop - 0.01), on[-1] * hop + 0.06
    end = min(b, a + LONG.get(name, 2.2))
    y = x[int(a * SR):int(end * SR)].copy()
    f, g = int(0.004 * SR), int((0.05 if end == b else 0.3) * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-g:] *= np.linspace(1, 0, g) ** 2
    db, _ = loudness(y)
    y = y * 10 ** ((TARGET_DB - 1 - 10 * np.log10(np.mean(10 ** (db[db > db.max() - 14] / 10)))) / 20)
    peak = np.abs(y).max()
    return y * (PEAK / peak) if peak > PEAK else y


def encode(y):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(OUT_SR),
                           '-c:a', 'libmp3lame', '-b:a', OUT_RATE, '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1',
                           '-f', 'mp3', '-'], input=y.astype(np.float32).tobytes(), capture_output=True, check=True).stdout


def wanted():
    """כל מה שכתוב ב-clips.js, לפי הסדר: {מפתח: (קובץ, אחרי אילו מילים יש הפסקה באמצע)}"""
    js = ("const V = require('./js/voice.js'); console.log(JSON.stringify([].concat(...require('./tools/voice/clips.js').map(g => g.texts.map(t => {"
          "const tk = V.tokens(t); return [V.keyOf(t), g.pack, tk.map((x, i) => (x.pause && i < tk.length - 1 ? i + 1 : 0)).filter(Boolean)]; })))))")
    out = {}
    for k, pack, breaks in json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, check=True, text=True).stdout):
        out.setdefault(k, (pack, breaks))
    return out


def effects():
    """[(קובץ, מפתח)] של הצלילים שב-clips.js"""
    js = "console.log(JSON.stringify([].concat(...require('./tools/voice/clips.js').filter(g => g.effects).map(g => g.texts.map(t => [g.pack, t])))))"
    return json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, check=True, text=True).stdout)


def old_index():
    p = os.path.join(ROOT, 'js', 'voice-index.js')
    m = re.search(r'const VOICE_INDEX = (\{.*?\});\n', open(p, encoding='utf-8').read(), re.S) if os.path.exists(p) else None
    try:
        return json.loads(m.group(1))
    except Exception:
        return {'packs': [], 'clips': {}}


def main():
    raw, check = sys.argv[1], '--check' in sys.argv
    only = [a for a in sys.argv[2:] if not a.startswith('--')]
    fx = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--effects=')), None)
    clips = {}                                    # מפתח ← (קובץ, דגימות)
    for f in sorted(glob.glob(os.path.join(raw, '*.items.json'))):
        name = os.path.basename(f)[:-len('.items.json')]
        if only and name not in only:
            continue
        mp3 = os.path.join(raw, name + '.mp3')
        if not os.path.exists(mp3):
            print(f'!! {name}: אין הקלטה')
            continue
        items = json.load(open(f, encoding='utf-8'))
        fix = os.path.join(raw, name + '.cuts.json')
        fix = json.load(open(fix, encoding='utf-8')) if os.path.exists(fix) else {}
        x = load(mp3)
        db, hop = loudness(x)
        manual = all(it['key'] in fix for it in items)
        rows = [(0, 0, 1, 0, 9, False)] * len(items) if manual else align(items, db, hop)
        bad = 0
        for i, it in enumerate(items):
            a, b, ratio, inside, after, odd = rows[i]
            hand = it['key'] in fix
            if hand:
                if fix[it['key']] is None:
                    continue
                a, b = fix[it['key']]
                odd = False
            bad += odd
            if check:
                print(f'{"??" if odd else "  "} {a:7.2f} {b:7.2f}  {b - a:4.2f}  x{ratio:4.2f}  בפנים {inside:4.2f}  אחרי {min(after, 9):4.2f}  {it["key"]}')
            before = a - rows[i - 1][1] if i and not manual else 0.2
            if it['key'] == '-':                      # פתיחה שלא נכנסת לאתר, ראה batch.js
                continue
            clips[it['key']] = (it['pack'], level(cut(x, db, hop, a, b, 0.0 if hand else before, 0.0 if hand else after, it['key'])))
        print(f'{name}: {len(items)} קטעים, {len(x) / SR:.1f} שניות' + (f', לבדוק {bad}' if bad else ''))
    for pack, key in (effects() if fx else []):
        mp3 = os.path.join(fx, key[1:-1] + '.mp3')
        if not os.path.exists(mp3):
            print(f'!! {key}: אין קובץ צליל')
            continue
        clips[key] = (pack, effect(mp3, key[1:-1]))
        if check:
            print(f'   {key} {len(clips[key][1]) / SR:4.2f} שניות')
    if check:
        return

    want = wanted()
    gone = [k for k in clips if k not in want]
    if gone:
        print('לא בשימוש, לא נכנסים: ' + ' | '.join(gone))
    keys = [k for k in clips if k in want]
    with ThreadPoolExecutor(os.cpu_count() or 4) as ex:
        data = dict(zip(keys, ex.map(lambda k: encode(clips[k][1]), keys)))
    have = {k: (data[k], round(1000 * len(clips[k][1]) / SR)) for k in keys}
    old = old_index()
    for k, (p, off, size, ms, *_) in old['clips'].items():
        if k not in clips and k in want:          # כבר באתר, ואין לו הקלטה חדשה
            with open(os.path.join(ROOT, 'audio', old['packs'][p]), 'rb') as fh:
                fh.seek(off)
                have[k] = (fh.read(size), ms)

    os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
    names, index = [], {}
    for pack in sorted({p for p, _ in want.values()}):
        mine = [k for k in want if want[k][0] == pack and k in have]      # הסדר של clips.js: מהקל לקשה
        total = sum(len(have[k][0]) for k in mine)
        parts = max(1, -(-total // MAX_PACK))
        groups, size = [[]], 0
        for k in mine:
            if size >= total * len(groups) / parts and len(groups) < parts:
                groups.append([])
            groups[-1].append(k)
            size += len(have[k][0])
        for i, g in enumerate(groups):
            if not g:
                continue
            blob = b''
            for k in g:
                d, ms = have[k]
                index[k] = [len(names), len(blob), len(d), ms] + ([want[k][1]] if want[k][1] else [])
                blob += d
            fn = f'{pack}{f"-{i + 1}" if parts > 1 else ""}-{hashlib.sha256(blob).hexdigest()[:8]}.mp3'
            with open(os.path.join(ROOT, 'audio', fn), 'wb') as fh:
                fh.write(blob)
            names.append(fn)
            print(f'  audio/{fn}  {len(g)} קטעים, {len(blob) // 1024}KB')
    for fn in old['packs']:
        if fn not in names and os.path.exists(os.path.join(ROOT, 'audio', fn)):
            os.remove(os.path.join(ROOT, 'audio', fn))
    with open(os.path.join(ROOT, 'js', 'voice-index.js'), 'w', encoding='utf-8') as fh:
        fh.write('/* נוצר אוטומטית על ידי tools/voice/build.py - לא לערוך ביד.\n'
                 ' * clips: מה מוקלט ← [קובץ, מאיזה בית, כמה בתים, כמה אלפיות שנייה, אחרי אילו מילים יש בו הפסקה] */\n')
        body = ',\n'.join(f'{json.dumps(k, ensure_ascii=False)}:{json.dumps(v, separators=(",", ":"))}' for k, v in index.items())
        fh.write(f'const VOICE_INDEX = {{"packs":{json.dumps(names)},"clips":{{\n{body}\n}}}};\n\n'
                 "if (typeof module !== 'undefined') module.exports = VOICE_INDEX;\n")
    print(f'{len(index)} הקלטות')


if __name__ == '__main__':
    main()
