"""חותך ציור של חבר לשכבות (גוף, ידיים, רגליים, זנב, עפעפיים), כדי שהאתר יוכל לסובב כל אחת סביב המפרק שלה.
מריצים דרך build.py. כל החלקים מוגדרים ב-parts.py, באחוזים מהקנבס:
  n      שם: armL, armR, legL, legR, tail, foot, head, soleL, soleR (L ו-R הם הצד של המסך)
  poly   גבול החלק. כל מה שבתוכו שייך לחלק
  lim    כמה מעלות לכל כיוון, או [נמוך, גבוה]. חיובי = עם כיוון השעון, כמו ב-CSS
  at     המפרק שמסביבו מסתובבים
  cap    רדיוס העיגול של המפרק, שנשאר גם בגוף וגם בחלק (0 = החלק יוצא מאחורי הגוף, בלי עיגול)
  z      back = מאחורי הגוף, front = לפניו
  ext    כמה (באחוזים) הצבע של חלק אחורי ממשיך מתחת לגוף, כדי שלא ייפתח חריץ כשהוא זז (near = רק במרחק הזה מהמפרק, off = לא בתוך הפוליגון הזה)
  under  מה מהגוף מסתתר מתחת לחלק קדמי, ומשלימים אותו לפי הצבעים שמסביב (פוליגון אחד או כמה)
  more   לאן חלק קדמי ממשיך מתחת לשכבה שמכסה אותו (z = over: עותק של הציור שנשאר במקום, למשל רצועה של תיק)
  with   עפעפיים שזזים יחד עם חלק אחר (ראש)
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
C = 600


def mask(poly, blur=0.0):
    """פוליגון חלק, בלי שיניים"""
    k = 4
    m = Image.new('L', (C * k, C * k), 0)
    ImageDraw.Draw(m).polygon([(x * C * k / 100, y * C * k / 100) for x, y in poly], fill=255)
    m = m.resize((C, C), Image.LANCZOS)
    if blur: m = m.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(m, np.float32) / 255


def disc(at, r, soft):
    y, x = np.mgrid[0:C, 0:C].astype(np.float32) + 0.5
    d = np.hypot(x - at[0] * C / 100, y - at[1] * C / 100)
    return np.clip((r * C / 100 - d) / soft + 0.5, 0, 1)


def window(area, pad):
    """המלבן שסביב האזור, כדי לא לחשב את כל הקנבס"""
    ys, xs = np.nonzero(area)
    if not len(ys): return slice(0, 1), slice(0, 1)
    return slice(max(ys.min() - pad, 0), ys.max() + pad + 1), slice(max(xs.min() - pad, 0), xs.max() + pad + 1)


def spread(rgb, known, want, steps):
    """ממשיך את הצבעים של known אל תוך want, פיקסל בכל צעד"""
    full = rgb * known[..., None]; has = known.copy(); at = window(want & ~known, 2)
    rgb, k, want = full[at], known[at].astype(np.float32), want[at]
    for _ in range(steps):
        todo = want & (k == 0)
        if not todo.any(): break
        s = np.zeros_like(rgb); n = np.zeros_like(k)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            kk = np.roll(k, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * kk[..., None]; n += kk
        hit = todo & (n > 0)
        if not hit.any(): break
        rgb[hit] = s[hit] / n[hit][:, None]; k[hit] = 1
    full[at] = rgb; has[at] = k > 0
    return full, has


def grow(m, n):
    for _ in range(n): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m


def smooth(rgb, area, times, known=None):
    """ממוצע מקומי בתוך האזור שהושלם, שלא יישארו פסים. known = איפה בכלל יש צבע"""
    full = rgb.copy(); at = window(area, 2); rgb = full[at]; spot = area[at][..., None]
    k = np.ones(rgb.shape[:2], np.float32) if known is None else known[at].astype(np.float32)
    turns = ((1, 0), (-1, 0), (1, 1), (-1, 1))
    n = np.maximum(sum(np.roll(k, v, ax) for v, ax in turns), 1e-3)[..., None]; k = k[..., None]
    for _ in range(times):
        c = rgb * k; rgb = np.where(spot, sum(np.roll(c, v, ax) for v, ax in turns) / n, rgb)
    full[at] = rgb
    return full


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def grown(m, r):
    """הרחבה ב-r פיקסלים (עיגול בקירוב)"""
    for i in range(r):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        if i % 2: m = m | np.roll(m, (1, 1), (0, 1)) | np.roll(m, (1, -1), (0, 1)) | np.roll(m, (-1, 1), (0, 1)) | np.roll(m, (-1, -1), (0, 1))
    return m


def opened(m, r): return grown(~grown(~m, r), r)


def within(m, r, area):
    """הרחבה ב-r פיקסלים שלא יוצאת מהאזור, ולכן לא קופצת מעל רווח (למשל מהיד אל הלחי שלידה)"""
    for _ in range(r): m = m | grown(m, 1) & area
    return m


def joint(p, P):
    """ממרכז את המפרק ברוחב החלק. מחזיר מפרק, רדיוס וכיוון (פיקסלים)"""
    at = np.array(p['at'], np.float32) * C / 100
    y, x = np.nonzero(P); c = np.array([x.mean(), y.mean()], np.float32)
    d = (c - at) / np.hypot(*(c - at)); n = np.array([-d[1], d[0]])
    cap = p.get('cap', 5) * C / 100
    if not cap: return at, 0, d, (0, 0)
    o = at + d * cap * 0.55; ends = []
    for sg in (1, -1):
        k = 0
        while k < 90:
            q = o + n * sg * k
            if not P[int(np.clip(q[1], 0, C - 1)), int(np.clip(q[0], 0, C - 1))]: break
            k += 0.5
        ends.append(k)
    if 'fix' not in p and min(ends) > 3 and max(ends) < 80:
        at = at + n * (ends[0] - ends[1]) / 2
        cap = max(cap * 0.7, min(cap * 1.45, sum(ends) / 2 + 0.5))
    return at, cap, d, ends


def eye(rgb, solid, e):
    """מודד את העין לפי הציור: כל מה שבצבע שונה מהעור שמסביב, סביב המרכז המשוער. מחזיר אליפסה (מרכז, רדיוסים, נטייה)"""
    cx, cy, rx, ry = [v * C / 100 for v in e[:4]]
    y, x = np.mgrid[0:C, 0:C].astype(np.float32) + 0.5
    d = np.hypot((x - cx) / rx, (y - cy) / ry)
    ring = (d > 1.08) & (d < 1.3) & solid
    skin = np.median(rgb[ring & (y > cy - ry * 0.3)], 0)
    diff = (np.abs(rgb - skin).sum(2) > 75) & (d < 1.22) & solid
    m = d < 0.35                                           # גדל מהמרכז
    while True:
        g = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1) | m) & (diff | (d < 0.6))
        if (g == m).all(): break
        m = g
    m = opened(m, 5)
    w = m.sum(); mx, my = (x * m).sum() / w, (y * m).sum() / w
    cov = np.array([[((x - mx) ** 2 * m).sum(), ((x - mx) * (y - my) * m).sum()], [0, ((y - my) ** 2 * m).sum()]]) / w; cov[1, 0] = cov[0, 1]
    val, vec = np.linalg.eigh(cov); k = int(np.argmax(np.abs(vec[1])))      # הציר שקרוב יותר לאנכי הוא הגובה
    ax = vec[:, k] * np.sign(vec[1, k]); t = float(np.arctan2(-ax[0], ax[1]))
    a, b = 2 * np.sqrt(val[1 - k]), 2 * np.sqrt(val[k])
    if min(a, b) / max(a, b) > 0.92: t = 0.0               # עין עגולה: הנטייה שנמדדה היא רעש
    lim = lambda v, c, r: float(np.clip(v, c - r, c + r))  # המדידה רק מדייקת את ההערכה, כדי שלא תברח ללחי לבנה
    return lim(mx, cx, 5), lim(my, cy, 5), float(np.clip(a, rx, rx * 1.1)), float(np.clip(b, ry, ry * 1.1)), t


def cut(name, parts, log=None):
    """מחזיר [(שם, z, מפרק, RGB, שקיפות)], מהאחורי לקדמי. סביב כל מפרק יש עיגול שנשאר גם בגוף וגם בחלק,
    אז כשהחלק מסתובב המתאר נשאר רציף ולא נפתח חריץ"""
    im = np.asarray(Image.open(f'{SRC}/{name}.webp').convert('RGBA'), np.float32)
    rgb, al = im[..., :3], im[..., 3] / 255
    solid = al > 0.5
    yy, xx = np.mgrid[0:C, 0:C].astype(np.float32) + 0.5
    taken = np.zeros((C, C), bool); L = []
    for p in [p for p in parts if p.get('poly') and p['z'] != 'over']:
        P = (mask(p['poly']) > 0.5) & solid & ~taken
        at, cap, d, ends = joint(p, P)
        if log is not None: log.append(f"{p['n']} {at[0] * 100 / C:.1f},{at[1] * 100 / C:.1f} r{cap * 100 / C:.1f} ({ends[0] / 6:.1f}/{ends[1] / 6:.1f})")
        t = (xx - at[0]) * d[0] + (yy - at[1]) * d[1]; dist = np.hypot(xx - at[0], yy - at[1])
        if cap and not p.get('keep'): P &= ~((t < 0) & (dist > cap))
        rest = solid & ~P & ~taken
        near = grown(grown(P, 1) & grown(rest, 1), 9)
        sl = rest & ~grown(opened(rest, 3), 2) & near      # פס דק שנשאר על הגוף שייך לחלק, ולהפך
        P = P | sl
        P &= ~(P & ~grown(opened(P, 3), 2) & near)
        f = lambda m, r: blur(m.astype(np.float32), r)
        P = solid & ~taken & (f(P, 2.6) > 0.5 * np.maximum(f(solid & ~taken, 2.6), 1e-3))        # גבול חלק
        taken |= P
        D = (dist < cap) & solid if cap else np.zeros((C, C), bool)
        soft = np.clip((cap - dist) / (0.4 * cap), 0, 1) if cap else np.zeros((C, C), np.float32)
        rim = grown(P, 5) & ~solid & (f(P, 2.0) >= 0.5 * np.maximum(f(solid, 2.0), 1e-3))
        L.append(dict(p=p, P=P, rim=rim, at=at, cap=cap, D=D, soft=soft, t=t, dist=dist))
    out = []; edge = lambda m: blur(m.astype(np.float32), 0.7)

    def fill(own, want, skip, steps):
        """ממשיך את הצבעים של own לתוך want. skip = פיקסלים שליד הגבול, שהצל שביניהם לא צריך להימרח"""
        known = own & ~skip
        if known.sum() < 200: known = own
        c, got = spread(rgb.copy(), known, want | own, steps)
        return smooth(c, (want | (own & skip)) & got, 12, got), got

    # ─── מאחורי הגוף ───
    for i, q in enumerate(L):
        p, P = q['p'], q['P']
        if p['z'] != 'back': continue
        rest = solid & ~P
        for o in L[:i]:
            if o['p']['z'] == 'back': rest &= ~o['P']      # חלק שצויר מאחוריו לא מסתיר אותו
        for o in L:
            if o['p']['z'] == 'front': rest &= ~grown(o['P'], 3)       # וגם לא חלק קדמי שזז ממקומו
        # ממשיך מתחת לגוף, אבל רק במקום שבאף זווית לא יוצא מהמתאר של הציור המקורי
        ok = np.ones((C, C), bool); lo, hi = p['lim'] if isinstance(p['lim'], list) else (-p['lim'], p['lim'])
        for deg in (lo, lo / 2, hi / 2, hi):
            back = Image.fromarray(opened(solid, 4).astype(np.uint8) * 255).rotate(deg, Image.NEAREST, center=tuple(q['at']))
            ok &= np.asarray(back) > 127
        more = within(P, round(p.get('ext', 0.17) * C / 100), ok & rest) & rest
        if 'near' in p: more &= q['dist'] < p['near'] * C / 100
        if 'off' in p: more &= mask(p['off']) < 0.5
        full = P | more | ~solid
        more = ((blur(opened(full, 5).astype(np.float32), 3.0) > 0.55) & grown(more | P, 3) & grown(ok, 1) if 'ext' in p else more) & rest | grown(P, 1) & rest      # בלי שיניים
        c, got = fill(P, more, grown(rest, 4), 90)
        more &= got
        body = P | q['D'] | q['rim']
        col = np.where(body[..., None], rgb, c)
        A = np.where(P | more | q['rim'], edge(P | more | q['D'] | ~solid) * np.where(more & ~P, 1, al), 0)
        A = np.maximum(A, np.clip(q['cap'] - q['dist'] + 0.5, 0, 1) * al if q['cap'] else 0)
        out.append((p['n'], 'back', list(q['at'] * 100 / C), col, A))
    # ─── הגוף ───
    A = al.copy(); col = rgb.copy(); allP = np.zeros((C, C), bool)
    for q in L: allP |= q['P']
    rest = solid & ~allP
    under = np.zeros((C, C), bool)
    for q in L:
        if q['p']['z'] == 'front' and q['p'].get('under'):
            u = q['p']['under']
            for one in u if isinstance(u[0], list) else [u]: under |= (mask(one) > 0.5) & q['P']
        if q['p']['z'] == 'front': under |= grown(rest, 3) & q['P']                       # שלא ייראה קו דק בתפר
    under &= opened(rest | under, 4)                       # בלי קוצים בפינות, איפה שהמתאר של הגוף פוגש את החלק
    ring = grown(allP, 4) & rest                           # הצל שבין החלק לגוף
    lip = grown(rest, 2) & allP                            # הצבע של הגוף ממשיך מעט אחרי הקו, שהמעבר יהיה רק בשקיפות
    c, got = fill(rest, under | ring | lip, grown(allP, 5), 130)
    w = np.clip(blur(grown(allP, 3).astype(np.float32), 1.2), 0, 1)
    for q in L: w = np.minimum(w, 1 - q['soft'])           # ליד המפרק נשארים הצבעים המקוריים
    col = np.where(rest[..., None], rgb * (1 - w[..., None]) + c * w[..., None], np.where(((under | lip) & got)[..., None], c, rgb))
    for q in L:
        gone = edge((q['P'] | q['rim']) & ~under)
        A = A * np.maximum(1 - gone, q['soft'])
        A = np.where(q['rim'], al * q['soft'], A)
    A = np.where(under, np.maximum(A, edge(under | rest | ~solid) * 1.0), A)
    for q in L:                                            # בתוך העיגול של המפרק הגוף נשאר כמו בציור המקורי
        k = q['soft'][..., None]; col = col * (1 - k) + rgb * k
    out.append(('body', 'mid', None, col, A))
    # ─── לפני הגוף ───
    for q in L:
        if q['p']['z'] != 'front': continue
        a, col = edge(q['P'] | q['rim']), rgb
        if q['p'].get('more'):                             # ממשיך מתחת לשכבה שמכסה אותו, באותם צבעים
            more = (mask(q['p']['more']) > 0.5) & ~q['P']
            c, got = fill(q['P'], more, np.zeros((C, C), bool), 60)
            more &= got; col = np.where(more[..., None], c, rgb); a = edge(q['P'] | q['rim'] | more); al2 = np.where(more, 1, al)
        else: al2 = al
        if q['cap']: a = np.where(q['t'] > 0, np.maximum(a, np.clip(q['cap'] - q['dist'] + 0.5, 0, 1)), np.maximum(np.where(q['P'], q['soft'], 0), q['soft']))
        out.append((q['p']['n'], 'front', list(q['at'] * 100 / C), col, a * al2))
    for p in parts:
        if p.get('z') == 'over': out.append((p['n'], 'over', None, rgb, mask(p['poly']) * al))
    # עפעפיים: העין מתכסה בצבע שמסביבה, ועליה קו העין העצומה
    lids = [p for p in parts if p['n'] == 'lids']
    if lids:
        A = np.zeros((C, C), np.float32); col = rgb.copy()
        (x1, y1), (x2, y2) = [e[:2] for e in lids[0]['eyes']]
        head = 0.8 * np.arctan2(y2 - y1, x2 - x1)          # הראש נטוי, אז גם הקו של העין העצומה
        for e in lids[0]['eyes']:
            cx, cy, rx, ry, t = eye(rgb, solid, e)
            if log is not None: log.append(f"eye {cx / 6:.1f},{cy / 6:.1f} {rx / 6:.1f}x{ry / 6:.1f} {np.degrees(t):.0f}")
            rx, ry = rx * 1.07 + 2.5, ry * 1.07 + 2.5       # מכסה גם את קו המתאר של העין
            y, x = np.mgrid[0:C, 0:C].astype(np.float32) + 0.5
            u, v = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
            d = np.hypot(u / rx, v / ry)
            inside = d < 1.0
            ring = (d >= 1.0) & (d < 1.3) & solid
            tone = np.median(rgb[ring], 0)                 # רק הצבע שמסביב לעין, בלי קווי מתאר ובלי נוצות
            good = ring & (np.abs(rgb - tone).sum(2) < 110)
            fill, got = spread(rgb.copy(), good, inside | ring, 260)
            fill = smooth(fill, inside, 500, got)
            vol = np.clip(1 - np.hypot(u / rx, (v / ry + 0.25)) * 0.9, 0, 1)[..., None]     # קצת נפח
            fill = np.clip(fill * (1 + 0.10 * vol) + 6 * vol, 0, 255)
            # קשת: קו עבה שיורד באמצע, במקום שבו העפעפיים נפגשים
            u, v = (x - cx) * np.cos(head) + (y - cy) * np.sin(head), -(x - cx) * np.sin(head) + (y - cy) * np.cos(head)
            depth, w = 0.34, 0.085 * (rx + ry) / 2 * 1.35
            line = v - ry * (0.22 + depth * (1 - (u / (rx * 0.86)) ** 2))
            slope = np.hypot(1, 2 * depth * ry * u / (rx * 0.86) ** 2)
            taper = np.clip(1.25 - np.abs(u / (rx * 0.86)) ** 3 * 0.75, 0, 1.2)
            ink = np.clip((w * taper - np.abs(line / slope)) + 0.5, 0, 1) * np.clip((rx * 0.9 - np.abs(u)) + 0.5, 0, 1)
            fill = fill * (1 - ink[..., None]) + np.array([30, 22, 24], np.float32) * ink[..., None]
            a = np.clip((1.0 - d) * min(rx, ry) / 1.6, 0, 1)
            col = np.where((a > 0)[..., None], fill, col); A = np.maximum(A, a)
        to = [list(q['at'] * 100 / C) for q in L if q['p']['n'] == lids[0].get('with')]
        out.append(('lids', 'top', to[0] if to else None, col, A * al))
    return out


def rgba(col, a):
    x = np.dstack([np.clip(col, 0, 255), np.clip(a, 0, 1) * 255])
    x[a <= 0.004] = 0
    return Image.fromarray(np.round(x).astype(np.uint8), 'RGBA')


def turn(img, at, deg):
    """כמו CSS: מעלות חיוביות = עם כיוון השעון"""
    return img.rotate(-deg, Image.BICUBIC, center=(at[0] * C / 100, at[1] * C / 100))


def pose(layers, angles, lids=False, bg=(150, 205, 235)):
    v = Image.new('RGBA', (C, C), bg + (255,))
    for n, z, at, img in layers:
        if n == 'lids' and not lids: continue
        v.alpha_composite(turn(img, at, angles.get(n, 0)) if at and angles.get(n) else img)
    return v


def limits(parts):
    """שם -> [זווית נמוכה, זווית גבוהה]"""
    lim = {p['n']: (p['lim'] if isinstance(p['lim'], list) else [-p['lim'], p['lim']]) for p in parts if p.get('lim')}
    for p in parts:
        if 'with' in p: lim[p['n']] = lim[p['with']]
    return lim


def strip(name, parts):
    """שלוש תמונות: מנוחה, הקצה הנמוך, והקצה הגבוה עם עיניים עצומות. מחזיר גם כמה המנוחה שונה מהציור"""
    log = []; layers = [(n, z, at, rgba(c, a)) for n, z, at, c, a in cut(name, parts, log)]; lim = limits(parts)
    ref = Image.new('RGBA', (C, C), (150, 205, 235, 255)); ref.alpha_composite(Image.open(f'{SRC}/{name}.webp').convert('RGBA'))
    rest = pose(layers, {})
    diff = np.abs(np.asarray(ref, np.float32) - np.asarray(rest, np.float32))[..., :3].max(2)
    s = Image.new('RGB', (C * 3 + 20, C), 'white')
    frames = [rest, pose(layers, {k: v[0] for k, v in lim.items()}), pose(layers, {k: v[1] for k, v in lim.items()}, lids=True)]
    for i, f in enumerate(frames): s.paste(f.convert('RGB'), (i * (C + 10), 0))
    return s, f"{name}: {int((diff > 24).sum())} פיקסלים שונים מהציור, לכל היותר {int(diff.max())} | " + ' | '.join(log)
