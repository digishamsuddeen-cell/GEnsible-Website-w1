"""Gensible Display: an original octagonal face for the GENSIBLE identity.
Every glyph is a mitred stroke skeleton, so weight is a single parameter.
Run: pip install fonttools brotli shapely && python brand/build_typeface.py"""
import os
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

H = 700
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "fonts")

def build(w, side, name, weight):
    h = w / 2
    T, B, M = H - h, h, H / 2
    c = 118 if w > 100 else 128          # chamfer on the centre line
    def s(*pts, closed=False):
        if closed:
            p = Polygon(pts)
            return p.buffer(h, join_style=2, mitre_limit=8).difference(p.buffer(-h, join_style=2, mitre_limit=8))
        return LineString(pts).buffer(h, cap_style=2, join_style=2, mitre_limit=8)
    def u(*a): return unary_union(a)
    def box(x0, y0, x1, y1): return Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    g = {}
    def dims(W): return h, W - h
    W = 600; L, R = dims(W); mid = W / 2
    k = c * .82                          # tighter chamfer inside half-height bowls
    oct_ = [(L, B + c), (L + c, B), (R - c, B), (R, B + c), (R, T - c), (R - c, T), (L + c, T), (L, T - c)]
    term = 34                            # vertical return on open terminals
    g["A"] = (W, u(s((L, 0), (L, T - c), (L + c, T), (R - c, T), (R, T - c), (R, 0)), s((L, M - 70), (R, M - 70))))
    g["B"] = (W, u(s((L, B), (L, T), (R - k - 18, T), (R - 18, T - k), (R - 18, M + k), (R - 18 - k, M), (L, M)), s((L, T), (L, B), (R - k, B), (R, B + k), (R, M - k), (R - k, M), (L, M))))
    g["C"] = (W, s((R, T - c - term), (R, T - c), (R - c, T), (L + c, T), (L, T - c), (L, B + c), (L + c, B), (R - c, B), (R, B + c), (R, B + c + term)))
    g["D"] = (W, s((L, B), (R - c, B), (R, B + c), (R, T - c), (R - c, T), (L, T), closed=True))
    WE = 520
    g["E"] = (WE, u(s((WE, T), (L, T), (L, B), (WE, B)), s((L, M), (WE - 46, M))))
    g["F"] = (WE, u(s((WE, T), (L, T), (L, 0)), s((L, M - 10), (WE - 46, M - 10))))
    g["G"] = (W, s((R, T - c - term), (R, T - c), (R - c, T), (L + c, T), (L, T - c), (L, B + c), (L + c, B), (R - c, B), (R, B + c), (R, M - 6), (mid + 10, M - 6)))
    g["H"] = (W, u(s((L, 0), (L, H)), s((R, 0), (R, H)), s((L, M), (R, M))))
    g["I"] = (w, s((h, 0), (h, H)))
    WJ = 500; LJ, RJ = dims(WJ)
    g["J"] = (WJ, s((LJ, B + c + term + 30), (LJ, B + c), (LJ + c, B), (RJ - c, B), (RJ, B + c), (RJ, H)))
    g["K"] = (590, u(s((L, 0), (L, H)), s((L, M), (L + 130, M), (590 - h * 1.02, T + 4), (590 - h * 1.02, H)), s((L + 120, M), (590 - h * 1.02, B - 4), (590 - h * 1.02, 0))))
    g["L"] = (490, s((L, H), (L, B), (490, B)))
    WM = 740; LM, RM = dims(WM); mm = WM / 2
    g["M"] = (WM, s((LM, 0), (LM, T), (LM + 62, T), (mm, M - 40), (RM - 62, T), (RM, T), (RM, 0)))
    g["N"] = (W, u(s((L, 0), (L, H)), s((R, 0), (R, H)), Polygon([(0, H), (w * 1.12, H), (W, 0), (W - w * 1.12, 0)])))
    g["O"] = (W, s(*oct_, closed=True))
    g["P"] = (580, s((L, 0), (L, T), (580 - h - c, T), (580 - h, T - c), (580 - h, M - 30 + c * .9), (580 - h - c * .9, M - 30), (L, M - 30)))
    g["Q"] = (W, u(s(*oct_, closed=True), s((mid + 40, B + 150), (R + h * .7, -10))))
    g["R"] = (W, u(s((L, 0), (L, T), (R - c, T), (R, T - c), (R, M - 10 + k), (R - k, M - 10), (L, M - 10)), s((R - k - 60, M - 10), (R - 4, B + 90), (R - 4, 0))))
    g["S"] = (580, (lambda r: s((r, T - k - term), (r, T - k), (r - k, T), (L + k, T), (L, T - k), (L, M + k), (L + k, M), (r - k, M), (r, M - k), (r, B + k), (r - k, B), (L + k, B), (L, B + k), (L, B + k + term)))(580 - h))
    g["T"] = (560, u(s((0, T), (560, T)), s((280, 0), (280, T))))
    g["U"] = (W, s((L, H), (L, B + c), (L + c, B), (R - c, B), (R, B + c), (R, H)))
    g["V"] = (W, s((L, H), (L, M - 20), (mid - 34, B), (mid + 34, B), (R, M - 20), (R, H)))
    WW = 800; LW, RW = dims(WW); wm = WW / 2
    g["W"] = (WW, u(s((LW, H), (LW, B + c * .8), (LW + c * .8, B), (wm - c * .6, B), (wm, B + c * .6), (wm, H - 120)), s((wm, H - 120), (wm, B + c * .6), (wm + c * .6, B), (RW - c * .8, B), (RW, B + c * .8), (RW, H))))
    g["X"] = (W, u(s((L, H), (L, T - 60), (R, B + 60), (R, 0)), s((R, H), (R, T - 60), (L, B + 60), (L, 0))))
    g["Y"] = (W, u(s((L, H), (L, M + c), (L + c, M - 10), (R - c, M - 10), (R, M + c), (R, H)), s((mid, M), (mid, 0))))
    g["Z"] = (570, s((0, T), (570 - h * 1.1, T), (570 - h * 1.1, T - 50), (h * 1.1, B + 50), (h * 1.1, B), (570, B)))
    N = 560; l, r = dims(N); m = N / 2
    g["zero"] = (N, s((l, B + c), (l + c, B), (r - c, B), (r, B + c), (r, T - c), (r - c, T), (l + c, T), (l, T - c), closed=True))
    g["one"] = (330, u(s((210, 0), (210, H)), s((20, T - 60), (110, T), (210, T))))
    g["two"] = (N, s((l, T - k - term), (l, T - k), (l + k, T), (r - k, T), (r, T - k), (r, M + k * .8), (r - k * .8, M), (l + k, M), (l, M - k), (l, B), (N, B)))
    g["three"] = (N, u(s((l, T - k - 10), (l, T - k), (l + k, T), (r - k, T), (r, T - k), (r, M + k), (r - k, M), (m - 60, M)), s((m - 60, M), (r - k, M), (r, M - k), (r, B + k), (r - k, B), (l + k, B), (l, B + k), (l, B + k + 10))))
    g["four"] = (N, u(s((l, H), (l, M - 60), (N, M - 60)), s((r - 70, 0), (r - 70, H * .72))))
    g["five"] = (N, s((N - 10, T), (l, T), (l, M + 20), (r - k, M + 20), (r, M + 20 - k), (r, B + k), (r - k, B), (l + k, B), (l, B + k), (l, B + k + 10)))
    g["six"] = (N, u(s((r, T - k - 6), (r, T - k), (r - k, T), (l + c, T), (l, T - c), (l, M)), s((l, B + k), (l + k, B), (r - k, B), (r, B + k), (r, M + 10 - k), (r - k, M + 10), (l, M + 10), closed=True)))
    g["seven"] = (520, s((0, T), (520 - h, T), (520 - h, T - 90), (230, M - 40), (230, 0)))
    g["eight"] = (N, u(s((l, M + k), (l + k, M), (r - k, M), (r, M + k), (r, T - k), (r - k, T), (l + k, T), (l, T - k), closed=True), s((l, B + k), (l + k, B), (r - k, B), (r, B + k), (r, M - k), (r - k, M), (l + k, M), (l, M - k), closed=True)))
    g["nine"] = (N, u(s((l, T - k), (l + k, T), (r - k, T), (r, T), (r, M - 10), (l + k, M - 10), (l, M - 10 + k), closed=True).intersection(box(0, 0, N, H)), s((r - k, T), (r, T - k), (r, B + c), (r - c, B), (l + k, B), (l, B + k), (l, B + k + 6))))
    g["nine"] = (N, g["nine"][1].difference(Polygon([(N - k * .72, H), (N, H), (N, H - k * .72)])))
    d = w * 1.05
    g["period"] = (d, box(0, 0, d, d))
    g["comma"] = (d, Polygon([(0, d), (d, d), (d, 0), (d * .45, -d * .8), (0, -d * .8), (d * .3, 0), (0, 0)]))
    g["colon"] = (d, u(box(0, 60, d, 60 + d), box(0, H - 190 - d, d, H - 190)))
    g["hyphen"] = (260, box(0, M - h * .9, 260, M + h * .9))
    g["endash"] = (420, box(0, M - h * .9, 420, M + h * .9))
    g["emdash"] = (680, box(0, M - h * .9, 680, M + h * .9))
    g["periodcentered"] = (d, box(0, M - d / 2, d, M + d / 2))
    g["quotesingle"] = (w * .9, box(0, H - 230, w * .9, H))
    g["quoteright"] = (w * .9, Polygon([(0, H), (w * .9, H), (w * .9, H - 170), (w * .4, H - 260), (0, H - 260), (w * .2, H - 170), (0, H - 170)]))
    g["quotedbl"] = (w * 2.3, u(box(0, H - 230, w * .85, H), box(w * 1.45, H - 230, w * 2.3, H)))
    g["exclam"] = (d, u(box(0, 0, d, d), box(0, d + 70, d, H)))
    g["question"] = (520, u(s((h, T - k - term), (h, T - k), (h + k, T), (520 - h - k, T), (520 - h, T - k), (520 - h, M + k), (520 - h - k, M + 10), (260, M + 10), (260, d + 60)), box(260 - d / 2, 0, 260 + d / 2, d)))
    g["slash"] = (420, Polygon([(0, 0), (w * 1.08, 0), (420, H), (420 - w * 1.08, H)]))
    g["ampersand"] = (640, u(s((640, B), (L + k, B), (L, B + k), (L, M - k), (L + k, M), (L + 40 + k * .4, M), (L + 40, M + k * .6), (L + 40, T - k), (L + 40 + k, T), (440 - k, T), (440, T - k), (440, T - k - 30)), s((L + k, M), (640, M)), s((520, B), (520, M + 110))))
    g["parenleft"] = (260, s((260, T + 20), (h + c * .9, T + 20), (h, T - c), (h, B + c), (h + c * .9, B - 20), (260, B - 20)))
    g["parenright"] = (260, s((0, T + 20), (260 - h - c * .9, T + 20), (260 - h, T - c), (260 - h, B + c), (260 - h - c * .9, B - 20), (0, B - 20)))
    g["plus"] = (420, u(box(0, M - h * .9, 420, M + h * .9), box(210 - h * .9, M - 210, 210 + h * .9, M + 210)))
    g["percent"] = (720, u(*[s((x + q, y), (x + e - q, y), (x + e, y + q), (x + e, y + e - q), (x + e - q, y + e), (x + q, y + e), (x, y + e - q), (x, y + q), closed=True) for x, y, e, q in ((h, H - 250 + 0, 250 - h, 60), (720 - 250, h, 250 - h, 60))], Polygon([(170, 0), (170 + w * .9, 0), (550, H), (550 - w * .9, H)])))
    rw = min(w, 84)
    def rs(*pts): return LineString(pts).buffer(rw / 2, cap_style=2, join_style=2, mitre_limit=8)
    g["uni20B9"] = (500, u(rs((0, H - rw / 2), (500, H - rw / 2)), rs((0, H - 190), (500, H - 190)), rs((150, H - rw / 2), (330 - 40, H - rw / 2), (375, H - 120), (375, H - 250), (290, H - 340), (20, H - 340), (20, H - 345), (400, 0)) if False else u(rs((200, H - rw / 2), (290, H - rw / 2), (380, H - 120), (380, H - 255), (290, H - 345), (0, H - 345)), Polygon([(40, H - 345), (40 + rw * 1.35, H - 345), (470, 0), (470 - rw * 1.35, 0)]))))
    g["arrowright"] = (640, u(box(0, M - h * .7, 600, M + h * .7), LineString([(430, M + 190), (615, M), (430, M - 190)]).buffer(h * .7, cap_style=2, join_style=2)))

    order = [".notdef", "space"] + list(g)
    glyphs, metrics = {}, {}
    pen = TTGlyphPen(None); pen.moveTo((60, 0)); pen.lineTo((60, 700)); pen.lineTo((440, 700)); pen.lineTo((440, 0)); pen.closePath()
    glyphs[".notdef"] = pen.glyph(); metrics[".notdef"] = (500, 60)
    glyphs["space"] = TTGlyphPen(None).glyph(); metrics["space"] = (270, 0)
    for n, (W_, shp) in g.items():
        pen = TTGlyphPen(None)
        shp = shp.simplify(.4)
        for p in (shp.geoms if hasattr(shp, "geoms") else [shp]):
            if p.area < 5: continue
            p = orient(p, -1)
            for ring in [p.exterior, *p.interiors]:
                pts = [(round(x + side), round(y)) for x, y in ring.coords[:-1]]
                pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
        glyphs[n] = pen.glyph(); metrics[n] = (round(W_ + 2 * side), round(shp.bounds[0] + side))
    cmap = {32: "space", 160: "space", 0x20B9: "uni20B9", 0x2192: "arrowright", 0x2019: "quoteright", 0x2018: "quoteright", 0x201C: "quotedbl", 0x201D: "quotedbl", 0x2013: "endash", 0x2014: "emdash", 0xB7: "periodcentered", 0x2022: "periodcentered"}
    for ch, n in zip("0123456789", "zero one two three four five six seven eight nine".split()): cmap[ord(ch)] = n
    for ch, n in {".": "period", ",": "comma", ":": "colon", "-": "hyphen", "'": "quotesingle", '"': "quotedbl", "!": "exclam", "?": "question", "/": "slash", "&": "ampersand", "(": "parenleft", ")": "parenright", "+": "plus", "%": "percent"}.items(): cmap[ord(ch)] = n
    for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ": cmap[ord(ch)] = ch; cmap[ord(ch.lower())] = ch
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=860, descent=-160)
    fb.setupNameTable({"familyName": "Gensible Display", "styleName": name})
    fb.setupOS2(sTypoAscender=860, sTypoDescender=-160, sTypoLineGap=0, usWinAscent=900, usWinDescent=200, usWeightClass=weight, sCapHeight=700, sxHeight=700)
    # a handful of optical pairs
    fb.addOpenTypeFeatures("feature kern { pos L T -70; pos L Y -60; pos L V -50; pos T A -50; pos A T -50; pos F A -40; pos P A -40; pos T period -90; pos F period -90; pos P period -90; pos V A -20; pos A V -20; pos L quoteright -60; } kern;")
    fb.setupPost(); fb.font.flavor = "woff2"
    os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, f"gensible-display-{name.lower()}.woff2"); fb.save(path)
    return g, side

build(132, 34, "Bold", 700)
build(84, 46, "Medium", 500)
print("ok")
