"""Genera public/topografia.svg: curvas de nivel de un terreno inventado, para el fondo de la portada.

Uso: python scripts/topografia.py
"""
import math
import random
from pathlib import Path

import numpy as np

W, H = 1600, 1000
NX, NY = 200, 125
LEVELS = 22
random.seed(7)

xs = np.linspace(0, 1, NX)
ys = np.linspace(0, 1, NY)
X, Y = np.meshgrid(xs, ys)

# Suma de colinas gaussianas y ondulaciones suaves: relieve orgánico y determinista.
Z = np.zeros_like(X)
for _ in range(9):
    cx, cy = random.uniform(-0.1, 1.1), random.uniform(-0.1, 1.1)
    s = random.uniform(0.12, 0.32)
    a = random.uniform(-1, 1.4)
    Z += a * np.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / (2 * s * s))
for k in range(1, 4):
    Z += 0.06 / k * np.sin(k * 5.1 * X + random.uniform(0, 6)) * np.cos(k * 4.3 * Y + random.uniform(0, 6))

def interp(p1, p2, v1, v2, level):
    t = (level - v1) / (v2 - v1) if v2 != v1 else 0.5
    return (p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1]))

def segments(level):
    segs = []
    for j in range(NY - 1):
        for i in range(NX - 1):
            c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            v = [Z[j, i], Z[j, i + 1], Z[j + 1, i + 1], Z[j + 1, i]]
            idx = sum(1 << n for n in range(4) if v[n] > level)
            if idx in (0, 15):
                continue
            edges = []
            for e in range(4):
                a, b = e, (e + 1) % 4
                if (v[a] > level) != (v[b] > level):
                    edges.append(interp(c[a], c[b], v[a], v[b], level))
            if len(edges) == 2:
                segs.append((edges[0], edges[1]))
            elif len(edges) == 4:
                segs.append((edges[0], edges[1]))
                segs.append((edges[2], edges[3]))
    return segs

def key(p):
    return (round(p[0], 4), round(p[1], 4))

def chain(segs):
    """Une segmentos sueltos en polilíneas."""
    adj = {}
    for s in segs:
        adj.setdefault(key(s[0]), []).append(s)
        adj.setdefault(key(s[1]), []).append(s)
    used = set()
    lines = []
    for s in segs:
        if id(s) in used:
            continue
        used.add(id(s))
        line = [s[0], s[1]]
        for forward in (True, False):
            while True:
                end = line[-1] if forward else line[0]
                nxt = next((t for t in adj.get(key(end), []) if id(t) not in used), None)
                if nxt is None:
                    break
                used.add(id(nxt))
                other = nxt[1] if key(nxt[0]) == key(end) else nxt[0]
                if forward:
                    line.append(other)
                else:
                    line.insert(0, other)
        lines.append(line)
    return lines

def to_path(line):
    pts = [(p[0] / (NX - 1) * W, p[1] / (NY - 1) * H) for p in line[::2] + [line[-1]]]
    if len(pts) < 3:
        return ""
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for k in range(1, len(pts) - 1):
        mx, my = (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2
        d += f"Q{pts[k][0]:.1f} {pts[k][1]:.1f} {mx:.1f} {my:.1f}"
    d += f"L{pts[-1][0]:.1f} {pts[-1][1]:.1f}"
    return d

lo, hi = float(Z.min()), float(Z.max())
paths = []
for n in range(1, LEVELS):
    level = lo + (hi - lo) * n / LEVELS
    for line in chain(segments(level)):
        if len(line) > 6:
            d = to_path(line)
            if d:
                paths.append(f'<path d="{d}"/>')

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">'
    f'<g fill="none" stroke="#0a0a0b" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">'
    + "".join(paths)
    + "</g></svg>"
)
out = Path(__file__).resolve().parent.parent / "public" / "topografia.svg"
out.write_text(svg, encoding="utf-8")
print(out, len(paths), f"{len(svg) / 1024:.0f} KB")
