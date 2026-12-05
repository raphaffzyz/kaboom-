import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "icons"

CLOUD = [
    "........####........",
    "......########......",
    ".....##########.....",
    "....#############...",
    "...###############..",
    "..#################.",
    ".###################",
    ".###################",
    "####################",
    "####################",
    "####################",
    ".##################.",
    "..################..",
]

EYES = [(6, 5, 2, 5), (12, 5, 2, 5)]

SPARKLE = [
    "..X..",
    "..X..",
    ".XXX.",
    "XXXXX",
    ".XXX.",
    "..X..",
    "..X..",
]

C1 = (109, 77, 255)
C2 = (25, 200, 230)
WHITE = (255, 255, 255, 255)
EYE = (16, 18, 38, 255)
GOLD = (255, 209, 102, 255)


def blend(dst, src, a):
    return tuple(round(d * (1 - a) + s * a) for d, s in zip(dst, src))


def render(size, maskable=False):
    px = [[(0, 0, 0, 0)] * size for _ in range(size)]
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            r = round(C1[0] + (C2[0] - C1[0]) * t)
            g = round(C1[1] + (C2[1] - C1[1]) * t)
            b = round(C1[2] + (C2[2] - C1[2]) * t)
            px[y][x] = (r, g, b, 255)
    if not maskable:
        radius = round(size * 0.22)
        for y in range(size):
            for x in range(size):
                cx = min(max(x, radius), size - radius)
                cy = min(max(y, radius), size - radius)
                if (x - cx) ** 2 + (y - cy) ** 2 > radius ** 2:
                    px[y][x] = (0, 0, 0, 0)
    scale = 0.78 if maskable else 0.86
    cell = round(size * scale / len(CLOUD[0]) / 1.0)
    cw = cell * len(CLOUD[0])
    ch = cell * len(CLOUD)
    ox = (size - cw) // 2
    oy = (size - ch) // 2 - round(size * 0.02)
    for ry, row in enumerate(CLOUD):
        for rx, ch_ in enumerate(row):
            if ch_ != "#":
                continue
            for yy in range(oy + ry * cell, oy + (ry + 1) * cell):
                for xx in range(ox + rx * cell, ox + (rx + 1) * cell):
                    if 0 <= xx < size and 0 <= yy < size:
                        px[yy][xx] = WHITE
    for ex, ey, ew, eh in EYES:
        for yy in range(oy + ey * cell, oy + (ey + eh) * cell):
            for xx in range(ox + ex * cell, ox + (ex + ew) * cell):
                if 0 <= xx < size and 0 <= yy < size:
                    px[yy][xx] = EYE
    scell = max(2, round(cell * 0.9))
    sw = scell * 5
    sx = ox + cw - sw - round(cell * 0.2)
    sy = oy + ch - sw + round(cell * 0.4)
    for ry, row in enumerate(SPARKLE):
        for rx, ch_ in enumerate(row):
            if ch_ != "X":
                continue
            for yy in range(sy + ry * scell, sy + (ry + 1) * scell):
                for xx in range(sx + rx * scell, sx + (rx + 1) * scell):
                    if 0 <= xx < size and 0 <= yy < size:
                        px[yy][xx] = GOLD
    return px


def write_png(path, px):
    h = len(px)
    w = len(px[0])
    raw = b"".join(b"\x00" + b"".join(bytes(p) for p in row) for row in px)

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    data = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    path.write_bytes(data)


def write_svg():
    def runs(row):
        out = []
        i = 0
        while i < len(row):
            if row[i] == "#":
                j = i
                while j < len(row) and row[j] == "#":
                    j += 1
                out.append((i, j - i))
                i = j
            else:
                i += 1
        return out

    rects = []
    for y, row in enumerate(CLOUD):
        for x, length in runs(row):
            rects.append(f'<rect x="{x}" y="{y}" width="{length}" height="1"/>')
    eyes = "".join(
        f'<rect class="eye" x="{x}" y="{y}" width="{w}" height="{h}"/>' for x, y, w, h in EYES
    )
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 13" '
        'shape-rendering="crispEdges" role="img" aria-label="Nuvem">'
        f'<g fill="#ffffff">{''.join(rects)}</g>'
        f'<g fill="#101226">{eyes}</g>'
        "</svg>"
    )
    (ICONS / "cloud.svg").write_text(svg)


ICONS.mkdir(exist_ok=True)
write_png(ICONS / "icon-192.png", render(192))
write_png(ICONS / "icon-512.png", render(512))
write_png(ICONS / "maskable-512.png", render(512, maskable=True))
write_png(ICONS / "apple-touch-icon.png", render(180))
write_svg()
print("ícones gerados")
