#!/usr/bin/env python3
"""
ホーム画面アイコンを最大サイズで作成
パディングを0%にして、💪上腕二頭筋を四角いっぱいに表示
"""

from PIL import Image
import os

# 元のロゴファイル
WHITE_LOGO = "tassei_logo_full_white.png"  # 白背景用（黒い腕）
BLACK_LOGO = "tassei_logo_full_black.png"  # 黒背景用（白い腕）

# 出力先
OUTPUT_DIR = "client/public"

def extract_arm_icon_max(input_path, output_path, size, bg_color):
    """腕アイコンを抽出して最大サイズで配置"""
    img = Image.open(input_path).convert("RGBA")
    
    # 元画像のサイズ
    orig_width, orig_height = img.size
    
    # 腕アイコン部分を抽出（左側約40%の領域）
    arm_region = img.crop((0, 0, int(orig_width * 0.4), orig_height))
    
    # 透明でない部分のバウンディングボックスを取得
    bbox = arm_region.getbbox()
    if bbox:
        arm_cropped = arm_region.crop(bbox)
    else:
        arm_cropped = arm_region
    
    # 新しいキャンバスを作成
    canvas = Image.new("RGBA", (size, size), bg_color)
    
    # 腕アイコンを最大サイズにリサイズ（パディング0%）
    arm_width, arm_height = arm_cropped.size
    aspect = arm_width / arm_height
    
    # アイコン全体を使用（パディングなし）
    target_size = size
    
    if aspect > 1:
        # 横長の場合
        new_width = target_size
        new_height = int(target_size / aspect)
    else:
        # 縦長の場合
        new_height = target_size
        new_width = int(target_size * aspect)
    
    arm_resized = arm_cropped.resize((new_width, new_height), Image.Resampling.LANCZOS)
    
    # 中央に配置
    x = (size - new_width) // 2
    y = (size - new_height) // 2
    
    canvas.paste(arm_resized, (x, y), arm_resized)
    
    # PNG形式で保存
    canvas.save(output_path, "PNG")
    print(f"Created: {output_path} ({size}x{size})")

def create_ico(input_path, output_path, bg_color):
    """ICO形式のファビコンを作成"""
    sizes = [16, 32, 48]
    images = []
    
    for size in sizes:
        img = Image.open(input_path).convert("RGBA")
        orig_width, orig_height = img.size
        arm_region = img.crop((0, 0, int(orig_width * 0.4), orig_height))
        bbox = arm_region.getbbox()
        if bbox:
            arm_cropped = arm_region.crop(bbox)
        else:
            arm_cropped = arm_region
        
        canvas = Image.new("RGBA", (size, size), bg_color)
        arm_width, arm_height = arm_cropped.size
        aspect = arm_width / arm_height
        
        if aspect > 1:
            new_width = size
            new_height = int(size / aspect)
        else:
            new_height = size
            new_width = int(size * aspect)
        
        arm_resized = arm_cropped.resize((new_width, new_height), Image.Resampling.LANCZOS)
        x = (size - new_width) // 2
        y = (size - new_height) // 2
        canvas.paste(arm_resized, (x, y), arm_resized)
        images.append(canvas)
    
    images[0].save(output_path, format='ICO', sizes=[(s, s) for s in sizes])
    print(f"Created: {output_path}")

def main():
    os.chdir("/home/ubuntu/sensemaking")
    
    # ライトモード用アイコン（白背景に黒い腕）
    light_sizes = [57, 60, 72, 76, 114, 120, 144, 152, 180, 192, 512]
    for size in light_sizes:
        extract_arm_icon_max(
            WHITE_LOGO,
            f"{OUTPUT_DIR}/apple-touch-icon-{size}x{size}.png",
            size,
            (255, 255, 255, 255)
        )
    
    # メインのApple Touch Icon
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/apple-touch-icon.png", 180, (255, 255, 255, 255))
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/apple-touch-icon-precomposed.png", 180, (255, 255, 255, 255))
    
    # PWAアイコン（ライト）
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/pwa-icon-light-192x192.png", 192, (255, 255, 255, 255))
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/pwa-icon-light-512x512.png", 512, (255, 255, 255, 255))
    
    # Android Chrome アイコン
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/android-chrome-192x192.png", 192, (255, 255, 255, 255))
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/android-chrome-512x512.png", 512, (255, 255, 255, 255))
    
    # ダークモード用アイコン（黒背景に白い腕）
    extract_arm_icon_max(BLACK_LOGO, f"{OUTPUT_DIR}/pwa-icon-dark-192x192.png", 192, (0, 0, 0, 255))
    extract_arm_icon_max(BLACK_LOGO, f"{OUTPUT_DIR}/pwa-icon-dark-512x512.png", 512, (0, 0, 0, 255))
    extract_arm_icon_max(BLACK_LOGO, f"{OUTPUT_DIR}/apple-touch-icon-dark.png", 180, (0, 0, 0, 255))
    
    # ファビコン
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/favicon-16x16.png", 16, (255, 255, 255, 255))
    extract_arm_icon_max(WHITE_LOGO, f"{OUTPUT_DIR}/favicon-32x32.png", 32, (255, 255, 255, 255))
    create_ico(WHITE_LOGO, f"{OUTPUT_DIR}/favicon.ico", (255, 255, 255, 255))
    
    print("\nAll icons created with maximum size (0% padding)!")

if __name__ == "__main__":
    main()
