#!/usr/bin/env python3
"""
Create OGP (Open Graph Protocol) image for SNS sharing.
Size: 1200x630px (recommended for Facebook, Twitter, LinkedIn)
"""

from PIL import Image, ImageDraw, ImageFont
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source logo
LOGO_LIGHT = os.path.join(PUBLIC_DIR, "logo-full-light-transparent.png")

def create_ogp_image():
    """Create OGP image with logo and tagline."""
    
    # OGP dimensions
    width, height = 1200, 630
    
    # Create gradient background (light purple to white)
    img = Image.new('RGB', (width, height), '#ffffff')
    draw = ImageDraw.Draw(img)
    
    # Create a subtle gradient background
    for y in range(height):
        # Gradient from light purple (#f8f5ff) to white
        r = int(248 + (255 - 248) * (y / height))
        g = int(245 + (255 - 245) * (y / height))
        b = int(255)
        draw.line([(0, y), (width, y)], fill=(r, g, b))
    
    # Add decorative elements
    # Purple accent circles
    draw.ellipse([(-100, -100), (200, 200)], fill='#e9d5ff', outline=None)
    draw.ellipse([(1000, 430), (1300, 730)], fill='#e9d5ff', outline=None)
    
    # Load and resize logo
    logo = Image.open(LOGO_LIGHT).convert('RGBA')
    
    # Calculate logo size (fit within center area)
    logo_max_width = 800
    logo_max_height = 300
    
    logo_ratio = min(logo_max_width / logo.width, logo_max_height / logo.height)
    new_logo_width = int(logo.width * logo_ratio)
    new_logo_height = int(logo.height * logo_ratio)
    
    logo = logo.resize((new_logo_width, new_logo_height), Image.Resampling.LANCZOS)
    
    # Position logo in center-top
    logo_x = (width - new_logo_width) // 2
    logo_y = 120
    
    # Paste logo onto image
    img.paste(logo, (logo_x, logo_y), logo)
    
    # Add tagline text
    tagline = "目標と行動をつなぐツール"
    
    # Try to use a Japanese font, fallback to default
    try:
        # Try common Japanese fonts
        font_paths = [
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/fonts-japanese-gothic.ttf",
        ]
        font = None
        for fp in font_paths:
            if os.path.exists(fp):
                font = ImageFont.truetype(fp, 48)
                break
        if font is None:
            font = ImageFont.load_default()
    except:
        font = ImageFont.load_default()
    
    # Draw tagline
    text_bbox = draw.textbbox((0, 0), tagline, font=font)
    text_width = text_bbox[2] - text_bbox[0]
    text_x = (width - text_width) // 2
    text_y = logo_y + new_logo_height + 60
    
    draw.text((text_x, text_y), tagline, fill='#6b7280', font=font)
    
    # Add subtitle
    subtitle = "日々の行動を目標達成への一歩に変える"
    
    try:
        subtitle_font = ImageFont.truetype(font_paths[0] if font_paths else "", 28)
    except:
        subtitle_font = font
    
    sub_bbox = draw.textbbox((0, 0), subtitle, font=subtitle_font)
    sub_width = sub_bbox[2] - sub_bbox[0]
    sub_x = (width - sub_width) // 2
    sub_y = text_y + 70
    
    draw.text((sub_x, sub_y), subtitle, fill='#9ca3af', font=subtitle_font)
    
    # Save OGP image
    output_path = os.path.join(PUBLIC_DIR, "og-image.png")
    img.save(output_path, 'PNG', quality=95)
    print(f"Created: {output_path}")
    
    # Also create Twitter card image (same dimensions work)
    twitter_path = os.path.join(PUBLIC_DIR, "twitter-card.png")
    img.save(twitter_path, 'PNG', quality=95)
    print(f"Created: {twitter_path}")

if __name__ == "__main__":
    create_ogp_image()
    print("\n✅ OGP images created successfully!")
