"""Skylines of named Sierra Nevada summits, from public elevation data.

Names and places: U.S. Geological Survey, Geographic Names Information System (California, current file).
Elevations: Terrain Tiles on AWS Open Data (in the United States these are built from the USGS 3D Elevation Program).
For each summit: the skyline seen from one side (the highest ground along each line of sight, 1.5 km each way in depth),
cut where the mountain meets its shoulders, and the arete that runs from the top toward the viewer.
Writes skylines.json: name, feet, lat, lon, seen from, half width in meters, skyline 0..99 at 65 points, arete points, and
the summit's own contour lines as letters. pack_ridges.py turns it into the file COBI's front end reads.

  python3 prototype/cobi_front/skylines.py fetch     downloads about 600 tiles into tiles/ (kept out of the repository)
  python3 prototype/cobi_front/skylines.py           writes skylines.json from them (numpy and Pillow)
"""
import json, math, os, io, sys, concurrent.futures as cf, urllib.request
import numpy as np
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__)); Z = 13; N = 2 ** Z
W = json.load(open(S + '/summits.json'))
PICK = {'Castle Peak': 39.366, 'Twin Peaks': 39.112, 'Pyramid Peak': 38.845, 'Mount Tom': 37.339, 'Mount Stanford': 37.489, 'Sawtooth Peak': 36.455,
        'Triple Divide Peak': 36.593, 'Mount Florence': 37.74, 'Grouse Mountain': 37.306, 'Table Mountain': 36.66, 'Thunder Mountain': 36.669}
# The bearing a person looks along from the place the summit is best known from.
LOOK = {'Half Dome': 64, 'Mount Whitney': 262, 'Mount Ritter': 285, 'Banner Peak': 262, 'Cathedral Peak': 215, 'North Palisade': 225, 'Mount Humphreys': 235, 'Mount Williamson': 230,
        'Mount Morrison': 195, 'Matterhorn Peak': 205, 'Mount Tallac': 225, 'Temple Crag': 195, 'Split Mountain': 262, 'Lone Pine Peak': 255, 'El Capitan': 62, 'Clouds Rest': 225,
        'Sierra Buttes': 215, 'Olancha Peak': 265, 'Mount Tom': 245, 'Mount Langley': 250, 'Bear Creek Spire': 200, 'Castle Peak': 350, 'Round Top': 190, 'Mount Clark': 95,
        'Mount Starr King': 110, 'Mount Sill': 215, 'Middle Palisade': 225, 'Mount Russell': 225, 'Fin Dome': 200, 'Unicorn Peak': 190, 'Tower Peak': 170, 'Mount Conness': 250}
# A summit whose own face is hidden by higher ground close behind it is cut from a thinner slice.
DEEP = {'Half Dome': 330, 'El Capitan': 420, 'Temple Crag': 450, 'Fin Dome': 260, 'Mount Starr King': 700}
P = []
for w, v in W.items():
    if not v: continue
    c = [o for o in v if abs(o[1] - PICK[w]) < .02] if w in PICK else v
    P.append(dict(name=w, lat=c[0][1], lon=c[0][2]))
def px(lat, lon):
    r = math.radians(lat); return ((lon + 180) / 360 * N * 256, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * N * 256)
def mpp(lat): return 156543.03392 * math.cos(math.radians(lat)) / N
R = 3400
need = set()
for p in P:
    x, y = px(p['lat'], p['lon']); r = R / mpp(p['lat'])
    for tx in range(int((x - r) // 256), int((x + r) // 256) + 1):
        for ty in range(int((y - r) // 256), int((y + r) // 256) + 1): need.add((tx, ty))
def get(t):
    os.makedirs(S + '/tiles', exist_ok=True)
    f = f'{S}/tiles/{Z}_{t[0]}_{t[1]}.png'
    if not os.path.exists(f):
        for k in range(3):
            try:
                b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png', timeout=30).read(); open(f, 'wb').write(b); break
            except Exception as e:
                if k == 2: return t, None
    return t, f
if 'fetch' in sys.argv:
    with cf.ThreadPoolExecutor(16) as ex: got = list(ex.map(get, sorted(need)))
    print(len(P), 'summits', len(need), 'tiles', sum(1 for g in got if g[1]), 'held', round(sum(os.path.getsize(g[1]) for g in got if g[1]) / 1e6, 1), 'MB'); sys.exit()
cache = {}
def tile(t):
    if t not in cache:
        a = np.asarray(Image.open(f'{S}/tiles/{Z}_{t[0]}_{t[1]}.png').convert('RGB')).astype(np.float32); cache[t] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return cache[t]
def patch(p):
    x, y = px(p['lat'], p['lon']); r = R / mpp(p['lat']); x0, x1, y0, y1 = int((x - r) // 256), int((x + r) // 256), int((y - r) // 256), int((y + r) // 256)
    g = np.vstack([np.hstack([tile((tx, ty)) for tx in range(x0, x1 + 1)]) for ty in range(y0, y1 + 1)]); return g, x - x0 * 256, y - y0 * 256
def sample(g, X, Y):
    X = np.clip(X, 0, g.shape[1] - 1.001); Y = np.clip(Y, 0, g.shape[0] - 1.001); i, j = Y.astype(int), X.astype(int); a, b = Y - i, X - j
    return g[i, j] * (1 - a) * (1 - b) + g[i + 1, j] * a * (1 - b) + g[i, j + 1] * (1 - a) * b + g[i + 1, j + 1] * a * b
SIDE = ['south', 'southwest', 'west', 'northwest', 'north', 'northeast', 'east', 'southeast']   # looking north = seen from the south
def view(g, cx, cy, m, bearing, half=2400, deep=1500, st=15.0):
    u = np.arange(-half, half + 1, st); v = np.arange(-deep, deep + 1, st); th = math.radians(bearing)
    fx, fy = math.sin(th), -math.cos(th); rx, ry = math.cos(th), math.sin(th)          # forward (away), right
    U, V = np.meshgrid(u, v); return u, v, sample(g, cx + (U * rx + V * fx) / m, cy + (U * ry + V * fy) / m)
def cut(u, sky):
    """The window where the mountain stands boldest: relief over width, at least 220 m of it."""
    c = len(u) // 2; best = None
    for hw in (500, 650, 800, 1000, 1250, 1500, 1800, 2200):
        k = int(hw / 15); a, b = sky[c - k:c - k + 6].mean(), sky[c + k - 6:c + k].mean(); rel = sky[c] - (a + b) / 2
        s = rel / (2 * hw) * (1 if rel > 220 else .55) * (1.0 if hw >= 800 else .85)
        if best is None or s > best[0]: best = (s, hw, min(a, b, sky[c - k:c + k].min()))
    return best
def face(g, cx, cy, m):
    """Half Dome: the line of sight, near Glacier Point's, that runs along its sheer face."""
    return max(((lambda q: q[2].max(0)[160] - q[2].max(0)[160 - 14])(view(g, cx, cy, m, float(b), deep=d)), float(b), d) for b in range(30, 100, 4) for d in (150, 240, 330))
TILT = .42
def contours(u, q, h, base, hi, hw):
    """The summit's own contour lines on the side that faces the viewer, 14 heights, 33 places across: each starts on the
    skyline and falls as the ground runs out toward the viewer, so a rib bends it down and a gully up. One letter a place."""
    g = sum(np.roll(np.roll(q, a, 0), b, 1) for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0, 1, 2)) / 25
    c = len(u) // 2; L = []
    cols = [int(round(c + x * hw / 15)) for x in np.linspace(-1, 1, 33)]; rel = hi - base
    for n in range(14, 0, -1):
        z = base + rel * n / 15; ys = []
        for i, x in enumerate(cols):
            col = g[:, x]; r0 = int(col.argmax()); sk = float(col[r0])
            if sk <= z: ys.append(np.nan); continue
            r = r0
            while r > 0 and col[r] > z: r -= 1
            ys.append(float(h[i * 2]) - (sk - z) / rel - TILT * (r0 - r) * 15 / rel)
        a = np.array(ys); b = a.copy()
        for i in range(1, 32):
            if not np.isnan(a[i - 1:i + 2]).any(): b[i] = (a[i - 1] + 2 * a[i] + a[i + 1]) / 4
        L.append(''.join(' ' if np.isnan(y) or y < .02 else chr(35 + int(round(min(1, y) * 88))) for y in b).rstrip())
    return L
out = []
for p in P:
    g, x, y = patch(p); m = mpp(p['lat']); r = int(420 / m); a, b = int(y), int(x); w = g[max(0, a - r):a + r + 1, max(0, b - r):b + r + 1]
    i, j = np.unravel_index(w.argmax(), w.shape); cy, cx = max(0, a - r) + i, max(0, b - r) + j; top = float(g[cy, cx]); best = None
    if p['name'] == 'Half Dome': fc = face(g, cx, cy, m); LOOK['Half Dome'], DEEP['Half Dome'] = fc[1], fc[2]; print('Half Dome drop', round(fc[0]), 'm in 210 m, looking along', fc[1])
    for br in ([LOOK[p['name']]] if p['name'] in LOOK else np.arange(0, 360, 22.5)):
        u, v, q = view(g, cx, cy, m, float(br), deep=DEEP.get(p['name'], 1500)); sky = q.max(0); c = len(u) // 2
        near = sky[c - 24:c + 25].argmax() + c - 24                                       # keep the summit on the centerline
        s, hw, lo = cut(u, sky); high = (sky[c - int(hw / 15):c + int(hw / 15)] > top + 12).mean()
        rough = np.abs(np.diff(sky[c - int(hw / 15):c + int(hw / 15) + 1], 2)).mean() / 15
        sc = s * (1 - high) + min(rough, .12) * .5
        if best is None or sc > best[0]: best = (sc, float(br), u, v, q, sky, hw, lo)
    sc, br, u, v, q, sky, hw, lo = best; c = len(u) // 2; k = int(hw / 15); t = np.linspace(-hw, hw, 65); h = np.interp(t, u, sky); hi = h.max(); base = lo - (hi - lo) * .04; h = (h - base) / (hi - base)
    e = np.clip((1 - np.abs(t) / hw) / .24, 0, 1); h = h * (e * e * (3 - 2 * e)); h = h / h.max()
    # the arete: from the top toward the viewer (v falls), following the highest ground
    ar, uu, row = [(0.0, 1.0)], c, len(v) // 2
    for step in range(4, min(row, 80), 4):
        zone = q[row - step, max(0, uu - 9):uu + 10]; uu = max(0, uu - 9) + int(zone.argmax()); z = (float(q[row - step, uu]) - base) / (hi - base)
        if z < .12 or abs(u[uu]) > hw * .8 or z > ar[-1][1]: break
        ar.append((float(u[uu]) / hw, z))
    out.append(dict(l=contours(u, q, h, base, hi, hw), n=p['name'], ft=round(top * 3.28084), lat=round(p['lat'], 4), lon=round(p['lon'], 4), side=SIDE[int(((br + 22.5) % 360) // 45)], hw=hw, score=round(sc, 4), known=p['name'] in LOOK,
                    s=[int(round(a * 99)) for a in h], a=[[round(a, 2), int(round(b * 99))] for a, b in ar]))
json.dump(out, open(S + '/skylines.json', 'w')); print(len(out), 'skylines')
for o in sorted(out, key=lambda o: -o['score'])[:12]: print(o['n'], o['ft'], 'ft from the', o['side'], o['hw'], o['score'])
