#!/usr/bin/env python3
"""Write paper-desk PNG icons without Pillow."""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public"


def png(size: int, path: Path) -> None:
    rows = []
    pad = int(size * 0.14)
    for y in range(size):
        row = [0]
        for x in range(size):
            # paper background
            r, g, b = 236, 234, 226
            # sheet
            if pad <= x < size - pad and pad <= y < size - pad:
                r, g, b = 247, 245, 239
                # text lines
                rel = y - pad
                line_h = max(2, size // 18)
                gap = max(4, size // 10)
                if 2 * gap <= rel < size - 2 * pad - gap and (rel - gap) % gap < line_h:
                    if x < size - pad - size // 5:
                        r, g, b = 31, 92, 74
                # key block
                if x > size * 0.58 and y > size * 0.55 and x < size - pad - 2 and y < size - pad - 2:
                    r, g, b = 31, 92, 74
            row += [r, g, b, 255]
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def main() -> None:
    for s in (192, 512):
        png(s, OUT / f"icon-{s}.png")
        print("wrote", OUT / f"icon-{s}.png")


if __name__ == "__main__":
    main()
