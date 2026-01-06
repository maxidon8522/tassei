#!/usr/bin/env python3
"""
Create better Apple Touch Icons with the arm logo prominently displayed.
iOS requires specific icon formats and sizes.
"""

from PIL import Image, ImageDraw
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def extract_arm_icon_better(input_png):
    """Extract the arm icon from the full logo with better cropping."""
    img = Image.open(input_png).convert('RGBA')
    width, height = img.size
    
    # Crop to just the arm icon area (left portion of the logo)
    arm_left = int(width * 0.06)
    arm_right = int(width * 0.40)
    arm_top = int(height * 0.12)
    arm_bottom = int(height * 0.88)
    
    arm_img = img.crop((arm_left, arm_top, arm_right, arm_bottom))
    return arm_img

def create_apple_touch_icon(arm_img, output_path, size, bg_color, padding_ratio=0.15):
    """Create an Apple Touch Icon with the arm icon."""
    # Create background with rounded corners effect (iOS will apply this)
    icon = Image.new('RGBA', (size, size), bg_color)
    
    # Calculate padding
    padding = int(size * padding_ratio)
    available_size = size - (padding * 2)
    
    # Resize arm icon to fit
    arm_width, arm_height = arm_img.size
    aspect = arm_width / arm_height
    
    if aspect > 1:
        new_width = available_size
        new_height = int(available_size / aspect)
    else:
        new_height = available_size
        new_width = int(available_size * aspect)
    
    resized_arm = arm_img.resize((new_width, new_height), Image.Resampling.LANCZOS)
    
    # Center the icon
    paste_x = (size - new_width) // 2
    paste_y = (size - new_height) // 2
    
    # Paste with alpha channel
    icon.paste(resized_arm, (paste_x, paste_y), resized_arm)
    
    # Convert to RGB for PNG (iOS doesn't need alpha for touch icons)
    icon_rgb = Image.new('RGB', (size, size), bg_color[:3] if len(bg_color) == 4 else bg_color)
    icon_rgb.paste(icon, (0, 0), icon)
    
    icon_rgb.save(output_path, 'PNG', quality=95)
    return output_path

def main():
    print("Creating better Apple Touch Icons...")
    print("=" * 50)
    
    # Extract arm icons
    arm_light = extract_arm_icon_better(LOGO_WHITE_BG)  # Black arm for light bg
    arm_dark = extract_arm_icon_better(LOGO_BLACK_BG)   # White arm for dark bg
    
    # Apple Touch Icon sizes
    sizes = [180, 152, 144, 120, 114, 76, 72, 60, 57]
    
    # Create light theme icons (white background, black arm)
    print("\n1. Creating light theme Apple Touch Icons...")
    for size in sizes:
        filename = f"apple-touch-icon-{size}x{size}.png"
        output_path = os.path.join(PUBLIC_DIR, filename)
        create_apple_touch_icon(arm_light, output_path, size, (255, 255, 255, 255), padding_ratio=0.12)
        print(f"  Created: {filename}")
    
    # Create default (180x180)
    create_apple_touch_icon(arm_light, os.path.join(PUBLIC_DIR, "apple-touch-icon.png"), 180, (255, 255, 255, 255), padding_ratio=0.12)
    print("  Created: apple-touch-icon.png (180x180)")
    
    # Create precomposed version
    create_apple_touch_icon(arm_light, os.path.join(PUBLIC_DIR, "apple-touch-icon-precomposed.png"), 180, (255, 255, 255, 255), padding_ratio=0.12)
    print("  Created: apple-touch-icon-precomposed.png (180x180)")
    
    # Create light version
    create_apple_touch_icon(arm_light, os.path.join(PUBLIC_DIR, "apple-touch-icon-light.png"), 180, (255, 255, 255, 255), padding_ratio=0.12)
    print("  Created: apple-touch-icon-light.png (180x180)")
    
    # Create dark theme icon (dark background, white arm)
    print("\n2. Creating dark theme Apple Touch Icon...")
    create_apple_touch_icon(arm_dark, os.path.join(PUBLIC_DIR, "apple-touch-icon-dark.png"), 180, (10, 10, 10, 255), padding_ratio=0.12)
    print("  Created: apple-touch-icon-dark.png (180x180)")
    
    print("\n" + "=" * 50)
    print("✅ Apple Touch Icons created successfully!")

if __name__ == "__main__":
    main()
