import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, size: int, draw) -> None:
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            raw.extend(draw(x, y, size))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def mark(x: int, y: int, size: int, bleed: bool) -> bytes:
    cx = cy = (size - 1) / 2
    dx = x - cx
    dy = y - cy
    dist = (dx * dx + dy * dy) ** 0.5
    radius = size * (0.5 if bleed else 0.46)
    if dist > radius:
        return (243, 240, 234, 255) if not bleed else (31, 111, 104, 255)
    nx = dx / size
    ny = dy / size
    bar = abs(nx) < 0.08 and abs(ny) < 0.22
    post = abs(ny) < 0.22 and 0.12 < abs(nx) < 0.24
    if bar:
        return (255, 252, 248, 255)
    if post:
        return (246, 232, 196, 255)
    return (31, 111, 104, 255)


write_png(OUT / "icon-192.png", 192, lambda x, y, s: mark(x, y, s, False))
write_png(OUT / "apple-touch-icon.png", 180, lambda x, y, s: mark(x, y, s, False))
write_png(OUT / "icon-512.png", 512, lambda x, y, s: mark(x, y, s, False))
write_png(OUT / "icon-512-maskable.png", 512, lambda x, y, s: mark(x, y, s, True))
