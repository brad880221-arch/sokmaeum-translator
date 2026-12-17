#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""booth-card.png (1200x900, 4:3) — 첫선 홍보관 카드용 대표 이미지"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 900
FONT = "/workspace/seoul-2046-film/fonts/NotoSansCJKkr-Regular.ttf"

def font(size):
    return ImageFont.truetype(FONT, size)

yy = np.linspace(0, 1, H).reshape(H, 1)
xx = np.linspace(0, 1, W).reshape(1, W)
t = np.clip(xx * 0.35 + yy * 0.8, 0, 1)

c1 = np.array([19, 18, 36], dtype=float)
c2 = np.array([38, 27, 74], dtype=float)
c3 = np.array([80, 30, 72], dtype=float)

base = np.zeros((H, W, 3), dtype=float)
for i in range(3):
    base[:, :, i] = np.where(t < 0.55, c1[i] + (c2[i] - c1[i]) * (t / 0.55),
                             c2[i] + (c3[i] - c2[i]) * np.clip((t - 0.55) / 0.45, 0, 1))

img = Image.fromarray(base.astype(np.uint8), "RGB").convert("RGBA")

glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([700, -260, 1480, 460], fill=(255, 95, 143, 70))
gd.ellipse([-260, 520, 520, 1200], fill=(109, 94, 252, 70))
glow = glow.filter(ImageFilter.GaussianBlur(100))
img = Image.alpha_composite(img, glow)

shapes = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shapes)
PAD = 80
sd.rounded_rectangle([PAD, 400, W - PAD, 790], radius=30,
                     fill=(255, 255, 255, 20), outline=(255, 255, 255, 52), width=2)

chips = ["로그인 없음", "브라우저에서 즉시", "답장 3종 + 이미지 저장"]
cx = PAD
chip_boxes = []
for s in chips:
    w = sd.textlength(s, font=font(20))
    sd.rounded_rectangle([cx, 318, cx + w + 34, 358], radius=20,
                         fill=(255, 255, 255, 22), outline=(255, 255, 255, 46), width=1)
    chip_boxes.append((cx, s))
    cx += w + 34 + 10

for i in range(3):
    bx0 = PAD + 40 + i * 340
    sd.rounded_rectangle([bx0, 736, bx0 + 290, 752], radius=8, fill=(255, 255, 255, 38))

img = Image.alpha_composite(img, shapes)
d = ImageDraw.Draw(img)

def text(xy, s, size, fill, bold=False, anchor="la"):
    f = font(size)
    if bold:
        d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=2, stroke_fill=fill)
    else:
        d.text(xy, s, font=f, fill=fill, anchor=anchor)

text((PAD, 84), "첫선 제1회 AI 창작·메이커 등단전 출품작", 21, (178, 167, 232))
text((PAD - 3, 130), "속마음 번역기", 82, (255, 255, 255), bold=True)
text((PAD, 240), "겉말은 예쁜데, 속은 글쎄.", 30, (219, 212, 248))
text((PAD, 282), "관계를 고르고 붙여넣으면 속마음과 센스 답장이 나옵니다.", 26, (186, 178, 224))

for bx, s in chip_boxes:
    d.text((bx + 17, 338), s, font=font(20), fill=(226, 220, 248), anchor="lm")

text((PAD + 36, 432), "겉말", 19, (163, 153, 206))
text((PAD + 36, 466), "확인 후 공유드리겠습니다.", 34, (233, 228, 255))
text((PAD + 36, 528), "↓", 26, (150, 140, 195))
text((PAD + 36, 566), "속마음 · 매운맛", 19, (255, 159, 190))
text((PAD + 36, 598), "지금은 답하기 싫다는 뜻.", 36, (255, 255, 255), bold=True)
text((PAD + 36, 646), "기다리지 말고 기한을 붙이세요.", 36, (255, 255, 255), bold=True)

# 온도계 (트랙은 반투명 레이어, 채움은 불투명)
gauges = [("진심도", 62, (109, 94, 252)), ("호감도", 46, (255, 95, 143)), ("긴장도", 56, (31, 200, 179))]
gx = PAD + 40
for i, (k, v, col) in enumerate(gauges):
    bx0 = gx + i * 340
    text((bx0, 706), k, 18, (190, 182, 226))
    d.rounded_rectangle([bx0, 736, bx0 + int(290 * v / 100), 750], radius=7, fill=col)

text((PAD, 830), "brad880221-arch.github.io/sokmaeum-translator", 19, (168, 158, 208))
text((W - PAD, 830), "제작 brad2911", 19, (168, 158, 208), anchor="ra")

img.convert("RGB").save("/workspace/sokmaeum-translator/booth-card.png", "PNG", optimize=True)
print("saved", img.size)
