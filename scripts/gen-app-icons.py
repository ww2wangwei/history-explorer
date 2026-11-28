"""
生成 Android 应用图标（朱砂印章「史」）

用法：python scripts/gen-app-icons.py

产出：
  android/app/src/main/res/mipmap-*/ic_launcher.png        （方形）
  android/app/src/main/res/mipmap-*/ic_launcher_round.png  （圆形）
  android/app/src/main/res/mipmap-*/ic_launcher_foreground.png（自适应前景，透明底）

设计：墨底 #100E0B + 朱砂圆角方印 #B8433A + 印面深墨 + 米白「史」字
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")

INK_BG = (16, 14, 11, 255)
INK_SEAL = (26, 23, 20, 255)
VERMILION = (184, 67, 58, 255)
BONE = (230, 220, 199, 255)

# 各密度对应的图标边长（px）
DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}

# 自适应图标前景：108dp 画布，安全区为中心 72dp
FG_DENSITIES = {
    "mdpi": 108,
    "hdpi": 162,
    "xhdpi": 216,
    "xxhdpi": 324,
    "xxxhdpi": 432,
}


def _find_cjk_font() -> str:
    """找一个能渲染「史」字的中文字体"""
    candidates = [
        "C:/Windows/Fonts/msyh.ttc",
        "C:/Windows/Fonts/msyhbd.ttc",
        "C:/Windows/Fonts/simhei.ttf",
        "C:/Windows/Fonts/simsun.ttc",
        "C:/Windows/Fonts/Deng.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    raise RuntimeError("未找到中文字体，无法生成图标")


def _draw_seal(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float) -> None:
    """在 (cx, cy) 处画一个边长为 size 的朱砂印章"""
    x0, y0 = cx - size / 2, cy - size / 2
    x1, y1 = cx + size / 2, cy + size / 2
    radius = size * 0.16

    # 印章主体（朱砂红圆角方）
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=VERMILION)
    # 印面内凹（深墨）
    inset = size * 0.09
    draw.rounded_rectangle(
        [x0 + inset, y0 + inset, x1 - inset, y1 - inset],
        radius=radius * 0.7,
        fill=INK_SEAL,
    )


def _draw_glyph(img: Image.Image, cx: float, cy: float, glyph_size: float) -> None:
    """在 (cx, cy) 处画「史」字（米白）"""
    draw = ImageDraw.Draw(img)
    font = ImageFont.truetype(_find_cjk_font(), int(glyph_size))
    # 用 anchor="mm" 让文字以中心对齐
    draw.text((cx, cy), "史", font=font, fill=BONE, anchor="mm")


def make_launcher(size: int, round_icon: bool) -> Image.Image:
    """方形 / 圆形 legacy 图标"""
    scale = 4  # 超采样后缩回，边缘更平滑
    s = size * scale
    img = Image.new("RGBA", (s, s), INK_BG)

    # 圆形图标：先画圆形底
    if round_icon:
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, s - 1, s - 1], fill=255)
        circle = Image.new("RGBA", (s, s), INK_BG)
        circle.putalpha(mask)
        img = circle

    seal_size = s * 0.60
    _draw_seal(ImageDraw.Draw(img), s / 2, s / 2, seal_size)
    _draw_glyph(img, s / 2, s / 2, seal_size * 0.56)

    return img.resize((size, size), Image.LANCZOS)


def make_foreground(size: int) -> Image.Image:
    """自适应图标前景：透明底，印章居中（占安全区 ~60%）"""
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    # 安全区是中心 72/108 = 66.7%，印章再取其 60% ≈ 40% 画布
    seal_size = s * 0.40
    _draw_seal(ImageDraw.Draw(img), s / 2, s / 2, seal_size)
    _draw_glyph(img, s / 2, s / 2, seal_size * 0.56)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    for density, size in DENSITIES.items():
        out_dir = os.path.join(RES, f"mipmap-{density}")
        os.makedirs(out_dir, exist_ok=True)
        make_launcher(size, round_icon=False).save(os.path.join(out_dir, "ic_launcher.png"))
        make_launcher(size, round_icon=True).save(os.path.join(out_dir, "ic_launcher_round.png"))
        print(f"mipmap-{density}: ic_launcher.png / ic_launcher_round.png ({size}x{size})")

    for density, size in FG_DENSITIES.items():
        out_dir = os.path.join(RES, f"mipmap-{density}")
        os.makedirs(out_dir, exist_ok=True)
        make_foreground(size).save(os.path.join(out_dir, "ic_launcher_foreground.png"))
        print(f"mipmap-{density}: ic_launcher_foreground.png ({size}x{size})")


if __name__ == "__main__":
    main()
