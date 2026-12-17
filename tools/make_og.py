#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""og-image.png (1200x630) 생성 — 속마음 번역기 공유 썸네일"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
FONT = "/workspace/seoul-2046-film/fonts/NotoSansCJKkr-Regular.ttf"

def font(size):
    return ImageFont.truetype(FONT, size)

# ---------- 1. 배경 그라디언트 ----------
yy = np.linspace(0, 1, H).reshape(H, 1)
xx = np.linspace(0, 1, W).reshape(1, W)
t = np.clip(xx * 0.45 + yy * 0.75, 0, 1)

c1 = np.array([20, 19, 38], dtype=float)
c2 = np.array([36, 26, 70], dtype=float)
c3 = np.array([72, 30, 68], dtype=float)

base = np.zeros((H, W, 3), dtype=float)
for i in range(3):
    base[:, :, i] = np.where(
        t < 0.55,
        c1[i] + (c2[i] - c1[i]) * (t / 0.55),
        c2[i] + (c3[i] - c2[i]) * np.clip((t - 0.55) / 0.45, 0, 1),
    )

img = Image.fromarray(base.astype(np.uint8), "RGB").convert("RGBA")

# ---------- 2. 글로우 ----------
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([760, -180, 1420, 400], fill=(255, 95, 143, 66))
gd.ellipse([-200, 420, 480, 900], fill=(109, 94, 252, 62))
glow = glow.filter(ImageFilter.GaussianBlur(90))
img = Image.alpha_composite(img, glow)

# ---------- 3. 반투명 도형 (별도 레이어) ----------
shapes = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shapes)

PAD = 80
# 결과 카드
sd.rounded_rectangle([PAD, 330, W - PAD, 578], radius=28,
                     fill=(255, 255, 255, 20), outline=(255, 255, 255, 52), width=2)

# 기능 칩
CHIPS = ["로그인 없음", "브라우저에서 즉시", "답장 3종 + 이미지 저장"]
chip_boxes = []
cx = PAD
for s in CHIPS:
    w = sd.textlength(s, font=font(19))
    sd.rounded_rectangle([cx, 262, cx + w + 32, 300], radius=19,
                         fill=(255, 255, 255, 22), outline=(255, 255, 255, 46), width=1)
    chip_boxes.append((cx, s))
    cx += w + 32 + 10

img = Image.alpha_composite(img, shapes)

# ---------- 4. 텍스트 (불투명) ----------
d = ImageDraw.Draw(img)

def text(xy, s, size, fill, bold=False, anchor="la"):
    f = font(size)
    if bold:
        d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=2, stroke_fill=fill)
    else:
        d.text(xy, s, font=f, fill=fill, anchor=anchor)

text((PAD, 70), "첫선 제1회 AI 창작·메이커 등단전 출품작", 20, (178, 167, 232))
text((PAD - 3, 112), "속마음 번역기", 74, (255, 255, 255), bold=True)
text((PAD, 212), "겉말을 속마음으로. 답장까지 3초.", 27, (216, 208, 246))

for bx, s in chip_boxes:
    d.text((bx + 16, 281), s, font=font(19), fill=(222, 216, 245), anchor="lm")

inner = PAD + 34
text((inner, 352), "겉말", 18, (163, 153, 206))
text((inner, 382), "확인 후 공유드리겠습니다.", 32, (232, 227, 255))
text((inner, 436), "↓", 24, (150, 140, 195))
text((inner, 470), "속마음", 18, (255, 159, 190))
text((inner, 500), "지금은 답하기 싫다는 뜻. 기한을 붙이세요.", 33, (255, 255, 255), bold=True)

text((PAD, 596), "brad880221-arch.github.io/sokmaeum-translator", 19, (168, 158, 208))
text((W - PAD, 596), "제작 brad2911", 19, (168, 158, 208), anchor="ra")

img.convert("RGB").save("/workspace/sokmaeum-translator/og-image.png", "PNG", optimize=True)
print("saved", img.size)
