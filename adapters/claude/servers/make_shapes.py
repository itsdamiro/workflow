#!/usr/bin/env python3
"""Turn the logos below into the small boxes of hooks/shapes.ts (ADR 033): the place the mod draws them in takes no SVG.

Usage: make_shapes.py > hooks/shapes.ts      (macOS only: it draws them with qlmanage; run it after adding a logo)
"""
import json
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

GRID = 28  # boxes across a logo of 14 px: one for each dot of a high-resolution screen
SIZE = GRID * 16

# The single-colour logos of Simple Icons 13 (CC0 1.0). The marks belong to their owners and stand here for their products.
PATHS = {
    "nextjs": "M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z",
    "vite": "m8.286 10.578.512-8.657a.306.306 0 0 1 .247-.282L17.377.006a.306.306 0 0 1 .353.385l-1.558 5.403a.306.306 0 0 0 .352.385l2.388-.46a.306.306 0 0 1 .332.438l-6.79 13.55-.123.19a.294.294 0 0 1-.252.14c-.177 0-.35-.152-.305-.369l1.095-5.301a.306.306 0 0 0-.388-.355l-1.433.435a.306.306 0 0 1-.389-.354l.69-3.375a.306.306 0 0 0-.37-.36l-2.32.536a.306.306 0 0 1-.374-.316zm14.976-7.926L17.284 3.74l-.544 1.887 2.077-.4a.8.8 0 0 1 .84.369.8.8 0 0 1 .034.783L12.9 19.93l-.013.025-.015.023-.122.19a.801.801 0 0 1-.672.37.826.826 0 0 1-.634-.302.8.8 0 0 1-.16-.67l1.029-4.981-1.12.34a.81.81 0 0 1-.86-.262.802.802 0 0 1-.165-.67l.63-3.08-2.027.468a.808.808 0 0 1-.768-.233.81.81 0 0 1-.217-.6l.389-6.57-7.44-1.33a.612.612 0 0 0-.64.906L11.58 23.691a.612.612 0 0 0 1.066-.004l11.26-20.135a.612.612 0 0 0-.644-.9z",
    "slack": "M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z",
    # Any other server: two stacked machines, each with its light cut out.
    "plain": "M3 3h18v8H3zM6 6v2h2V6zM3 13h18v8H3zM6 16v2h2v-2z",
}


def read_png(data):
    """The rows of an 8-bit RGBA picture, each a bytearray, with the filters of the format undone."""
    at, packed, width = 8, b"", 0
    while at < len(data):
        (length,), kind = struct.unpack(">I", data[at:at + 4]), data[at + 4:at + 8]
        body = data[at + 8:at + 8 + length]
        at += 12 + length
        if kind == b"IHDR":
            width, _, depth, colour = struct.unpack(">IIBB", body[:10])
            if (depth, colour) != (8, 6):
                raise ValueError("expected an 8-bit RGBA picture")
        elif kind == b"IDAT":
            packed += body
    raw, step = zlib.decompress(packed), width * 4 + 1
    rows, above = [], bytearray(width * 4)
    for start in range(0, len(raw), step):
        how, row = raw[start], bytearray(raw[start + 1:start + step])
        for i in range(len(row)):
            left, up, corner = (row[i - 4], above[i], above[i - 4]) if i >= 4 else (0, above[i], 0)
            guess = left + up - corner
            nearest = min((left, up, corner), key=lambda value: abs(guess - value))
            row[i] = (row[i] + (0, left, up, (left + up) // 2, nearest)[how]) & 255
        rows.append(row)
        above = row
    return rows


def draw(path, folder):
    """The logo as GRID rows of GRID booleans."""
    svg = Path(folder) / "logo.svg"
    svg.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="{SIZE}" height="{SIZE}">'
        f'<rect width="24" height="24" fill="#fff"/><path fill-rule="evenodd" d="{path}"/></svg>'
    )
    subprocess.run(["qlmanage", "-t", "-s", str(SIZE), "-o", folder, str(svg)], capture_output=True, check=True, timeout=30)
    rows = read_png(Path(f"{svg}.png").read_bytes())
    cell = len(rows) // GRID
    return [[sum(rows[y * cell + j][(x * cell + i) * 4] for j in range(cell) for i in range(cell)) < 128 * cell * cell for x in range(GRID)] for y in range(GRID)]


def to_boxes(grid):
    """The same picture as [x, y, width, height] boxes that do not overlap."""
    boxes = []
    for y in range(GRID):
        for x in range(GRID):
            if not grid[y][x]:
                continue
            right, below = x, y
            while right < GRID and grid[y][right]:
                right += 1
            while below < GRID and all(grid[below][x:right]):
                grid[below][x:right] = [False] * (right - x)
                below += 1
            boxes.append([x, y, right - x, below - y])
    return boxes


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        shapes = {name: to_boxes(draw(path, folder)) for name, path in PATHS.items()}
    print("// Written by make_shapes.py: each logo as boxes [x, y, width, height] on a grid of 28 by 28.")
    print("export const SHAPES: Record<string, number[][]> = {")
    for name, boxes in shapes.items():
        print(f"  {name}: {json.dumps(boxes, separators=(',', ':'))},")
    print("}")
