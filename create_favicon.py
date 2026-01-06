#!/usr/bin/env python3
"""
Create proper favicon.ico with the arm icon.
"""

from PIL import Image
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")

def extract_arm_icon_for_favicon(input_png, output_ico, sizes=[16, 32, 48]):
    """
    Extract the arm icon and create a proper favicon.ico with multiple sizes.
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
    
    # Add padding for square
    padding = int(max_dim * 0.1)
    final_size = max_dim + padding * 2
    
    square_img = Image.new('RGBA', (final_size, final_size), (255, 255, 255, 255))
    paste_x = (final_size - arm_width) // 2
    paste_y = (final_size - arm_height) // 2
    square_img.paste(arm_img, (paste_x, paste_y), arm_img)
    
    # Create icons at different sizes
    icons = []
    for size in sizes:
        resized = square_img.resize((size, size), Image.Resampling.LANCZOS)
        icons.append(resized)
    
    # Save as ICO with multiple sizes
    icons[0].save(output_ico, format='ICO', sizes=[(s, s) for s in sizes])
    print(f"Created: {output_ico} with sizes {sizes}")

def main():
    print("Creating favicon.ico with arm icon...")
    print("=" * 50)
    
    # Create favicon.ico
    favicon_ico = os.path.join(PUBLIC_DIR, "favicon.ico")
    extract_arm_icon_for_favicon(LOGO_WHITE_BG, favicon_ico, sizes=[16, 32, 48])
    
    print("\n✅ Favicon created successfully!")

if __name__ == "__main__":
    main()
