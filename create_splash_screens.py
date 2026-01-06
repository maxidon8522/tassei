#!/usr/bin/env python3
"""
Create splash screen images for iOS and Android PWA.
"""

from PIL import Image, ImageDraw
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

# iOS splash screen sizes (width x height)
IOS_SPLASH_SIZES = [
    # iPhone
    (1170, 2532),  # iPhone 12/13/14 Pro
    (1284, 2778),  # iPhone 12/13/14 Pro Max
    (1179, 2556),  # iPhone 14 Pro
    (1290, 2796),  # iPhone 14 Pro Max
    (1125, 2436),  # iPhone X/XS/11 Pro
    (1242, 2688),  # iPhone XS Max/11 Pro Max
    (828, 1792),   # iPhone XR/11
    (750, 1334),   # iPhone 8/SE
    (1080, 1920),  # iPhone 8 Plus
    # iPad
    (2048, 2732),  # iPad Pro 12.9"
    (1668, 2388),  # iPad Pro 11"
    (1640, 2360),  # iPad Air
    (1536, 2048),  # iPad
]

def extract_arm_icon(input_png):
    """Extract the arm icon from the full logo."""
    img = Image.open(input_png).convert('RGBA')
    width, height = img.size
    
    arm_left = int(width * 0.08)
    arm_right = int(width * 0.38)
    arm_top = int(height * 0.15)
    arm_bottom = int(height * 0.85)
    
    arm_img = img.crop((arm_left, arm_top, arm_right, arm_bottom))
    return arm_img

def create_splash_screen(arm_img, output_path, width, height, bg_color):
    """Create a splash screen with the arm icon centered."""
    # Create background
    splash = Image.new('RGB', (width, height), bg_color)
    
    # Calculate icon size (about 20% of the smaller dimension)
    icon_size = int(min(width, height) * 0.2)
    
    # Resize arm icon maintaining aspect ratio
    arm_width, arm_height = arm_img.size
    aspect = arm_width / arm_height
    
    if aspect > 1:
        new_width = icon_size
        new_height = int(icon_size / aspect)
    else:
        new_height = icon_size
        new_width = int(icon_size * aspect)
    
    resized_arm = arm_img.resize((new_width, new_height), Image.Resampling.LANCZOS)
    
    # Center the icon
    paste_x = (width - new_width) // 2
    paste_y = (height - new_height) // 2
    
    # Paste with alpha channel
    splash.paste(resized_arm, (paste_x, paste_y), resized_arm)
    
    splash.save(output_path, 'PNG', quality=95)
    return output_path

def main():
    print("Creating splash screen images...")
    print("=" * 50)
    
    # Extract arm icons
    arm_light = extract_arm_icon(LOGO_WHITE_BG)  # Black arm for light bg
    arm_dark = extract_arm_icon(LOGO_BLACK_BG)   # White arm for dark bg
    
    # Create splash screens directory
    splash_dir = os.path.join(PUBLIC_DIR, "splash")
    os.makedirs(splash_dir, exist_ok=True)
    
    # Create light theme splash screens
    print("\n1. Creating light theme splash screens...")
    for width, height in IOS_SPLASH_SIZES:
        filename = f"splash-light-{width}x{height}.png"
        output_path = os.path.join(splash_dir, filename)
        create_splash_screen(arm_light, output_path, width, height, (255, 255, 255))
        print(f"  Created: {filename}")
    
    # Create dark theme splash screens
    print("\n2. Creating dark theme splash screens...")
    for width, height in IOS_SPLASH_SIZES:
        filename = f"splash-dark-{width}x{height}.png"
        output_path = os.path.join(splash_dir, filename)
        create_splash_screen(arm_dark, output_path, width, height, (10, 10, 10))
        print(f"  Created: {filename}")
    
    # Create default splash screens (for Android)
    print("\n3. Creating default splash screens for Android...")
    android_sizes = [(512, 512), (1024, 1024), (2048, 2048)]
    for size, _ in android_sizes:
        # Light
        filename = f"splash-light-{size}x{size}.png"
        output_path = os.path.join(splash_dir, filename)
        create_splash_screen(arm_light, output_path, size, size, (255, 255, 255))
        print(f"  Created: {filename}")
        
        # Dark
        filename = f"splash-dark-{size}x{size}.png"
        output_path = os.path.join(splash_dir, filename)
        create_splash_screen(arm_dark, output_path, size, size, (10, 10, 10))
        print(f"  Created: {filename}")
    
    print("\n" + "=" * 50)
    print("✅ Splash screens created successfully!")
    print(f"   Location: {splash_dir}")

if __name__ == "__main__":
    main()
