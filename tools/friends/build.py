"""בונה את הבובות של החברים: חותך כל ציור לחלקים (rig.py, לפי parts.py), אורז את כל החלקים של תנוחה בתמונה אחת
ב-img/friends, וכותב ל-js/friends-rig.js איפה כל חלק ומה המפרק שלו. צריך Pillow ו-numpy.

    python3 tools/friends/build.py                                    בונה הכול
    python3 tools/friends/build.py --look out.png math-hi count-yay   רק תמונה לבדיקה: מנוחה, קצה אחד, קצה שני

אחרי שינוי ב-parts.py מעלים כאן את VERSION: הוא חלק משמות הקבצים, כי הטלפון שומר תמונות לתמיד. ואז node tools/bump.js
"""
import glob, json, os, sys
import numpy as np
from multiprocessing import Pool
from PIL import Image
import rig
from parts import PARTS

VERSION = 2
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SIZE, BIG, GAP = 420, 528, 6              # הגודל של חבר ושל הדמויות הגדולות במסך הראשון, והרווח בין חלקים


def kind(name, pose, part):
    """המחלקה של החלק. התנועה של כל סוג ב-css/style.css"""
    side = ' r' if name.endswith('R') else ' l'
    if name == 'lids': return 'lids head' if 'with' in part else 'lids'
    if name.startswith('leg'): return 'leg' + side
    if name.startswith('sole'): return 'sole' + side
    if name.startswith('arm'): return ('flap' if pose == 'yay' else 'wave' if isinstance(part['lim'], list) else 'swing') + side
    return name


def shelves(boxes, width):
    """מסדר את החלקים בשורות, מהגבוה לנמוך"""
    x = y = row = 0; at = {}
    for i, (w, h) in sorted(enumerate(boxes), key=lambda b: -b[1][1]):
        if x and x + w > width: x, y, row = 0, y + row + GAP, 0
        at[i] = (x, y); x += w + GAP; row = max(row, h)
    return at, max(at[i][0] + b[0] for i, b in enumerate(boxes)), y + row


def pack(name):
    pose = name.split('-')[-1]; size = BIG if name.startswith('child') else SIZE
    parts = {p['n']: p for p in PARTS[name]}; lim = rig.limits(PARTS[name]); items = []
    for n, _, at, col, a in rig.cut(name, PARTS[name]):
        im = rig.rgba(col, a).convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
        ys, xs = np.nonzero(np.asarray(im)[..., 3] > 6)
        x0, y0, x1, y1 = max(xs.min() - 1, 0), max(ys.min() - 1, 0), min(xs.max() + 2, size), min(ys.max() + 2, size)
        joint = []
        if at and n in lim:                # ביד ימין של המסך למעלה = נגד כיוון השעון
            up, down = lim[n] if n.endswith('R') or n == 'foot' else lim[n][::-1]
            joint = [round(float(v) * size / 100, 1) for v in at] + [up, down]
        items.append(([kind(n, pose, parts.get(n)), int(x0), int(y0), int(x1 - x0), int(y1 - y0)], joint, im.crop((x0, y0, x1, y1))))
    boxes = [(r[3], r[4]) for r, _, _ in items]
    at, w, h = min((shelves(boxes, width) for width in range(300, 1100, 10)), key=lambda b: b[1] * b[2] + abs(b[1] - b[2]) * 40)
    sheet = Image.new('RGBA', (w, h), (0, 0, 0, 0)); rows = []
    for i, (row, joint, im) in enumerate(items):
        sheet.paste(im, at[i]); rows.append(row + list(at[i]) + joint)
    f = f'{SITE}/img/friends/{name}-{VERSION}.webp'; sheet.save(f, quality=84, alpha_quality=90, method=6)
    return name, [w, h, size], rows, os.path.getsize(f)


def build():
    with Pool(4) as pool: done = pool.map(pack, PARTS)
    for f in glob.glob(f'{SITE}/img/friends/*.webp'):
        if os.path.basename(f) not in {f'{name}-{VERSION}.webp' for name in PARTS}: os.remove(f)       # גרסאות ישנות
    line = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    poses = ',\n'.join(f"  '{name}': [{', '.join(map(str, box))}, [\n    " + ',\n    '.join(map(line, rows)) + ']]' for name, box, rows, _ in done)
    with open(f'{SITE}/js/friends-rig.js', 'w', encoding='utf-8') as f:
        f.write('/* נוצר אוטומטית: python3 tools/friends/build.py. לא לערוך ביד.\n'
                ' * לכל תנוחה: רוחב וגובה של התמונה, הגודל של הדמות השלמה, ואז החלקים מהאחורי לקדמי:\n'
                ' * [סוג, x, y, רוחב, גובה (בתוך הדמות), x ו-y בתמונה, ואם החלק זז: x ו-y של המפרק, זווית למעלה, זווית למטה] */\n'
                f'const FRIENDS_RIG = {{ version: {VERSION}, poses: {{\n{poses}\n}} }};\n\n'
                "if (typeof module !== 'undefined') module.exports = FRIENDS_RIG;\n")
    print(f'{len(done)} תנוחות, {sum(len(r[2]) for r in done)} חלקים, {sum(r[3] for r in done) // 1024}KB')


def look(out, names):
    with Pool(4) as pool: done = pool.starmap(rig.strip, [(n, PARTS[n]) for n in names])
    sheet = Image.new('RGB', (done[0][0].width, len(done) * (done[0][0].height + 10)), 'white')
    for i, (im, text) in enumerate(done): sheet.paste(im, (0, i * (im.height + 10))); print(text)
    sheet.save(out)


if __name__ == '__main__':
    if sys.argv[1:2] == ['--look']: look(sys.argv[2], sys.argv[3:] or list(PARTS))
    else: build()
