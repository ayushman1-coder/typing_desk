#!/usr/bin/env python3
"""Write simple teal PNG icons without Pillow."""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public"


def png(size: int, path: Path) -> None:
    rows = []
    cx = cy = size / 2
    r = size * 0.38
    for y in range(size):
        row = [0]
        for x in range(size):
            dx, dy = x - cx, y - cy
            inside = dx * dx + dy * dy <= r * r
            if inside:
                row += [13, 148, 136, 255]
            else:
                row += [232, 244, 241, 255]
        rows.append(bytes(row))
    raw = b"".join(rows)
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def main() -> None:
    png(192, OUT / "icon-192.png")
    png(512, OUT / "icon-512.png")
    print("wrote icons")


if __name__ == "__main__":
    main()
