#!/usr/bin/env python3
"""PWAアイコン生成(依存なし)。ダーク背景+白いボール+緑のスイング軌道。"""
import math
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "docs" / "icons"

BG = (15, 23, 42)
BALL = (241, 245, 249)
BALL_EDGE = (148, 163, 184)
ARC = (52, 211, 153)


def make(size, path):
    px = bytearray()
    s = size
    # ボール
    bx, by, br = 0.60 * s, 0.60 * s, 0.205 * s
    # スイング軌道(円弧帯): 中心を左下外に置いた大円の帯
    ax, ay, ar = 0.05 * s, 1.05 * s, 0.80 * s
    band = 0.045 * s
    for y in range(s):
        row = bytearray([0])  # filter: none
        for x in range(s):
            c = BG
            # 軌道(ボールより奥)
            d_arc = abs(math.hypot(x - ax, y - ay) - ar)
            if d_arc < band and y < 0.62 * s + (x / s) * 0.25 * s:
                t = 1 - d_arc / band
                c = tuple(int(BG[i] + (ARC[i] - BG[i]) * min(1, t * 1.8)) for i in range(3))
            # ボール(手前)
            d_ball = math.hypot(x - bx, y - by)
            if d_ball < br:
                edge = max(0.0, min(1.0, (br - d_ball) / (0.05 * s)))
                base = tuple(int(BALL_EDGE[i] + (BALL[i] - BALL_EDGE[i]) * edge) for i in range(3))
                # 軽いハイライト
                hl = max(0.0, 1 - math.hypot(x - (bx - 0.07 * s), y - (by - 0.07 * s)) / br)
                c = tuple(min(255, int(base[i] + 20 * hl)) for i in range(3))
            row += bytes(c)
        px += row

    def chunk(tag, data):
        raw = tag + data
        return struct.pack(">I", len(data)) + raw + struct.pack(">I", zlib.crc32(raw))

    ihdr = struct.pack(">IIBBBBB", s, s, 8, 2, 0, 0, 0)
    png = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr)
           + chunk(b"IDAT", zlib.compress(bytes(px), 9)) + chunk(b"IEND", b""))
    path.write_bytes(png)
    print(f"{path.name}: {len(png):,} bytes")


OUT.mkdir(parents=True, exist_ok=True)
make(180, OUT / "icon-180.png")
make(512, OUT / "icon-512.png")
