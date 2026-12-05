import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "icons"

C1 = (109, 77, 255)
C2 = (25, 200, 230)
ARROW = (255, 255, 255, 255)
COIN = (255, 209, 102, 255)
COIN_DARK = (226, 164, 61, 255)
COIN_LIGHT = (255, 236, 173, 255)


def spin_grid(n=20):
    grid = [["." for _ in range(n)] for _ in range(n)]
    cx = cy = (n - 1) / 2
    radius = 6.6
    gap_start, gap_end = 300, 352
    for y in range(n):
        for x in range(n):
            dx, dy = x - cx, y - cy
            d = math.hypot(dx, dy)
            angle = math.degrees(math.atan2(dy, dx)) % 360
            in_gap = gap_start < angle < gap_end
            if d <= 3.9:
                grid[y][x] = "C"
            elif 2.8 < d <= 3.3:
                grid[y][x] = "D"
            elif 1.1 < d <= 1.6:
                grid[y][x] = "L"
            elif 5.8 <= d <= 7.2 and not in_gap:
                grid[y][x] = "A"

    def point(angle, r):
        rad = math.radians(angle)
        return (cx + r * math.cos(rad), cy + r * math.sin(rad))

    end = point(gap_start, radius)
    rad = math.radians(gap_start)
    tangent = (-math.sin(rad), math.cos(rad))
    radial = (math.cos(rad), math.sin(rad))
    tip = (end[0] + tangent[0] * 2.6, end[1] + tangent[1] * 2.6)
    base_a = (end[0] - tangent[0] * 1.3 + radial[0] * 2.1, end[1] - tangent[1] * 1.3 + radial[1] * 2.1)
    base_b = (end[0] - tangent[0] * 1.3 - radial[0] * 2.1, end[1] - tangent[1] * 1.3 - radial[1] * 2.1)

    def inside(px, py):
        (ax, ay), (bx, by), (cx_, cy_) = tip, base_a, base_b
        d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by)
        d2 = (px - cx_) * (by - cy_) - (bx - cx_) * (py - cy_)
        d3 = (px - ax) * (cy_ - ay) - (cx_ - ax) * (py - ay)
        has_neg = d1 < 0 or d2 < 0 or d3 < 0
        has_pos = d1 > 0 or d2 > 0 or d3 > 0
        return not (has_neg and has_pos)

    for y in range(n):
        for x in range(n):
            if inside(x, y):
                grid[y][x] = "A"
    return grid


GRID = spin_grid()
COLORS = {
    "A": ARROW,
    "C": COIN,
    "D": COIN_DARK,
    "L": COIN_LIGHT,
}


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
    scale = 0.8 if maskable else 0.86
    cell = round(size * scale / len(GRID))
    gw = cell * len(GRID)
    ox = (size - gw) // 2
    oy = (size - gw) // 2
    for gy, row in enumerate(GRID):
        for gx, key in enumerate(row):
            if key not in COLORS:
                continue
            color = COLORS[key]
            for yy in range(oy + gy * cell, oy + (gy + 1) * cell):
                for xx in range(ox + gx * cell, ox + (gx + 1) * cell):
                    if 0 <= xx < size and 0 <= yy < size:
                        px[yy][xx] = color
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
    palette = {
        "A": "#ffffff",
        "C": "#ffd166",
        "D": "#e2a43d",
        "L": "#ffecad",
    }
    parts = []
    for y, row in enumerate(GRID):
        x = 0
        while x < len(row):
            key = row[x]
            if key not in palette:
                x += 1
                continue
            run = 1
            while x + run < len(row) and row[x + run] == key:
                run += 1
            parts.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{palette[key]}"/>')
            x += run
    c1 = "#%02x%02x%02x" % C1
    c2 = "#%02x%02x%02x" % C2
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" '
        'shape-rendering="crispEdges" role="img" aria-label="Giro">'
        f'<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/>'
        "</linearGradient></defs>"
        '<rect width="20" height="20" rx="5" fill="url(#bg)"/>'
        + "".join(parts)
        + "</svg>"
    )
    (ICONS / "spin.svg").write_text(svg)


ICONS.mkdir(exist_ok=True)
write_png(ICONS / "icon-192.png", render(192))
write_png(ICONS / "icon-512.png", render(512))
write_png(ICONS / "maskable-512.png", render(512, maskable=True))
write_png(ICONS / "apple-touch-icon.png", render(180))
write_svg()
print("ícones gerados")
