#!/usr/bin/env python3
"""Draws the app icon: the two white drums of a counter, reading 42, in their dark window.

Needs Pillow and the Inter font (or pass a bold font file as first argument).
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"
OUT = Path(__file__).resolve().parent.parent / "App/Assets.xcassets/AppIcon.appiconset/icon.png"
S = 2048  # drawn twice as large, then reduced


def gradient(size, stops, horizontal=False):
    """A linear gradient through (position, rgba) stops."""
    w, h = size
    n = w if horizontal else h
    line = Image.new("RGBA", (n, 1))
    for i in range(n):
        t = i / max(1, n - 1)
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if a <= t <= b:
                k = (t - a) / (b - a) if b > a else 0
                line.putpixel((i, 0), tuple(round(x + (y - x) * k) for x, y in zip(ca, cb)))
                break
    if horizontal:
        return line.resize((w, h))
    return line.transpose(Image.Transpose.ROTATE_270).resize((w, h))


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius, fill=255)
    return mask


def drum(digit, w, h, font):
    face = gradient((w, h), [(0, (222, 225, 230, 255)), (0.45, (250, 251, 252, 255)), (1, (206, 210, 216, 255))])
    radius = h * 0.78
    for offset in (-1, 0, 1):
        angle = offset * math.pi / 5
        glyph = Image.new("RGBA", (w, int(h * 0.8)), (0, 0, 0, 0))
        ImageDraw.Draw(glyph).text((w / 2, glyph.height / 2), str((digit + offset) % 10), font=font, fill=(14, 16, 19, 255), anchor="mm")
        squeezed = glyph.resize((w, max(1, int(glyph.height * math.cos(angle)))), Image.Resampling.LANCZOS)
        y = int(h / 2 + radius * math.sin(angle) - squeezed.height / 2)
        face.alpha_composite(squeezed, (0, y)) if y >= 0 else face.alpha_composite(squeezed.crop((0, -y, w, squeezed.height)), (0, 0))
    k = (0, 0, 0)
    face.alpha_composite(gradient((w, h), [(0, k + (200,)), (0.2, k + (60,)), (0.34, k + (0,)), (0.66, k + (0,)), (0.82, k + (75,)), (1, k + (210,))]))
    face.alpha_composite(gradient((w, h), [(0, k + (90,)), (0.13, k + (0,)), (0.87, k + (0,)), (1, k + (120,))], horizontal=True))
    face.putalpha(rounded_mask((w, h), 26))
    return face


def main():
    icon = gradient((S, S), [(0, (36, 42, 52, 255)), (0.6, (17, 19, 23, 255)), (1, (10, 11, 13, 255))])
    drum_w, drum_h, gap, pad = 620, 1000, 36, 70
    box_w, box_h = drum_w * 2 + gap + pad * 2, drum_h + pad * 2
    x, y = (S - box_w) // 2, (S - box_h) // 2

    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([x + 30, y + 60, x + box_w + 30, y + box_h + 60], 120, fill=(0, 0, 0, 190))
    icon.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(55)))

    # The bezel catches the light on the top left.
    rim = gradient((box_w, box_h), [(0, (126, 136, 150, 255)), (0.5, (48, 53, 62, 255)), (1, (84, 92, 104, 255))])
    rim.putalpha(rounded_mask((box_w, box_h), 120))
    icon.alpha_composite(rim, (x, y))
    inner = Image.new("RGBA", (box_w - 20, box_h - 20), (3, 4, 5, 255))
    inner.putalpha(rounded_mask(inner.size, 112))
    icon.alpha_composite(inner, (x + 10, y + 10))

    font = ImageFont.truetype(FONT, 640)
    for i, digit in enumerate((4, 2)):
        icon.alpha_composite(drum(digit, drum_w, drum_h, font), (x + pad + i * (drum_w + gap), y + pad))

    icon.convert("RGB").resize((1024, 1024), Image.Resampling.LANCZOS).save(OUT, optimize=True)


main()
