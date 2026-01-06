#!/usr/bin/env python3
"""
Improve PWA icons - make the arm icon larger and more visible.
Also add proper padding for maskable icons.
"""

from PIL import Image
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def create_pwa_icon(input_png, output_png, size, bg_color, is_maskable=False):
    """
    Create a PWA icon with the arm icon centered and properly sized.
    For maskable icons, add safe zone padding (10% on each side).
    """
    # Load the image
    img = Image.open(input_png).convert('RGBA')
    
    # The arm icon is roughly in the left 40% of the image
    width, height = img.size
    
    arm_left = int(width * 0.08)
    arm_right = int(width * 0.38)
    arm_top = int(height * 0.15)
    arm_bottom = int(height * 0.85)
    
    # Crop the arm portion
    arm_img = img.crop((arm_left, arm_top, arm_right, arm_bottom))
    
    # Make it square
    arm_width, arm_height = arm_img.size
    max_dim = max(arm_width, arm_height)
    
    # Create square canvas with the arm centered
    square_img = Image.new('RGBA', (max_dim, max_dim), (0, 0, 0, 0))
    paste_x = (max_dim - arm_width) // 2
    paste_y = (max_dim - arm_height) // 2
    square_img.paste(arm_img, (paste_x, paste_y), arm_img)
    
    # For maskable icons, the safe zone is 80% of the icon
    # So we need to make the content fit within that
    if is_maskable:
        # Add 20% padding (10% on each side)
        padded_size = int(max_dim * 1.25)
        padded_img = Image.new('RGBA', (padded_size, padded_size), (0, 0, 0, 0))
        paste_offset = (padded_size - max_dim) // 2
        padded_img.paste(square_img, (paste_offset, paste_offset), square_img)
        square_img = padded_img
    else:
        # For regular icons, add smaller padding
        padding = int(max_dim * 0.08)
        padded_size = max_dim + padding * 2
        padded_img = Image.new('RGBA', (padded_size, padded_size), (0, 0, 0, 0))
        padded_img.paste(square_img, (padding, padding), square_img)
        square_img = padded_img
    
    # Resize to target size
    square_img = square_img.resize((size, size), Image.Resampling.LANCZOS)
    
    # Add background color
    bg_img = Image.new('RGBA', (size, size), bg_color)
    bg_img.paste(square_img, (0, 0), square_img)
    
    # Convert to RGB
    final_img = bg_img.convert('RGB')
    final_img.save(output_png, 'PNG', quality=95)
    print(f"Created: {output_png} ({size}x{size})")

def main():
    print("Improving PWA icons...")
    print("=" * 50)
    
    # Light theme icons (white background, black arm)
    print("\n1. Creating light theme icons...")
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "pwa-icon-light-192x192.png"), 192, (255, 255, 255, 255))
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "pwa-icon-light-512x512.png"), 512, (255, 255, 255, 255))
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "pwa-icon-light-maskable-192x192.png"), 192, (255, 255, 255, 255), is_maskable=True)
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "pwa-icon-light-maskable-512x512.png"), 512, (255, 255, 255, 255), is_maskable=True)
    
    # Dark theme icons (dark background, white arm)
    print("\n2. Creating dark theme icons...")
    create_pwa_icon(LOGO_BLACK_BG, os.path.join(PUBLIC_DIR, "pwa-icon-dark-192x192.png"), 192, (10, 10, 10, 255))
    create_pwa_icon(LOGO_BLACK_BG, os.path.join(PUBLIC_DIR, "pwa-icon-dark-512x512.png"), 512, (10, 10, 10, 255))
    create_pwa_icon(LOGO_BLACK_BG, os.path.join(PUBLIC_DIR, "pwa-icon-dark-maskable-192x192.png"), 192, (10, 10, 10, 255), is_maskable=True)
    create_pwa_icon(LOGO_BLACK_BG, os.path.join(PUBLIC_DIR, "pwa-icon-dark-maskable-512x512.png"), 512, (10, 10, 10, 255), is_maskable=True)
    
    # Apple Touch Icons
    print("\n3. Creating Apple Touch Icons...")
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "apple-touch-icon.png"), 180, (255, 255, 255, 255))
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "apple-touch-icon-light.png"), 180, (255, 255, 255, 255))
    create_pwa_icon(LOGO_BLACK_BG, os.path.join(PUBLIC_DIR, "apple-touch-icon-dark.png"), 180, (10, 10, 10, 255))
    
    # Favicon PNGs
    print("\n4. Creating favicon PNGs...")
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "favicon-16x16.png"), 16, (255, 255, 255, 255))
    create_pwa_icon(LOGO_WHITE_BG, os.path.join(PUBLIC_DIR, "favicon-32x32.png"), 32, (255, 255, 255, 255))
    
    print("\n" + "=" * 50)
    print("✅ PWA icons improved successfully!")

if __name__ == "__main__":
    main()
