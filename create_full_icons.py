#!/usr/bin/env python3
"""
Create full-size icons where the arm logo fills the entire square.
Minimal padding for maximum visibility on home screens.
"""

from PIL import Image, ImageDraw
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def extract_arm_icon_tight(input_png):
    """Extract the arm icon with tight cropping."""
    img = Image.open(input_png).convert('RGBA')
    width, height = img.size
    
    # Tighter crop to just the arm icon
    arm_left = int(width * 0.07)
    arm_right = int(width * 0.39)
    arm_top = int(height * 0.14)
    arm_bottom = int(height * 0.86)
    
    arm_img = img.crop((arm_left, arm_top, arm_right, arm_bottom))
    return arm_img

def create_full_icon(arm_img, output_path, size, bg_color, padding_ratio=0.05):
    """Create an icon where the arm fills most of the square."""
    # Create background
    icon = Image.new('RGBA', (size, size), bg_color)
    
    # Minimal padding (5% on each side = 90% of the icon is the arm)
    padding = int(size * padding_ratio)
    available_size = size - (padding * 2)
    
    # Resize arm icon to fit the available space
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
    
    # Convert to RGB
    icon_rgb = Image.new('RGB', (size, size), bg_color[:3] if len(bg_color) == 4 else bg_color)
    icon_rgb.paste(icon, (0, 0), icon)
    
    icon_rgb.save(output_path, 'PNG', quality=95)
    return output_path

def create_maskable_icon(arm_img, output_path, size, bg_color, safe_zone_ratio=0.8):
    """Create a maskable icon with safe zone consideration.
    Maskable icons need content within 80% safe zone (10% padding on each side).
    """
    icon = Image.new('RGBA', (size, size), bg_color)
    
    # Safe zone is 80% of the icon size
    safe_size = int(size * safe_zone_ratio)
    padding = (size - safe_size) // 2
    
    # Resize arm to fit safe zone with minimal internal padding
    arm_width, arm_height = arm_img.size
    aspect = arm_width / arm_height
    
    # Use 95% of safe zone
    target_size = int(safe_size * 0.95)
    
    if aspect > 1:
        new_width = target_size
        new_height = int(target_size / aspect)
    else:
        new_height = target_size
        new_width = int(target_size * aspect)
    
    resized_arm = arm_img.resize((new_width, new_height), Image.Resampling.LANCZOS)
    
    # Center in the icon
    paste_x = (size - new_width) // 2
    paste_y = (size - new_height) // 2
    
    icon.paste(resized_arm, (paste_x, paste_y), resized_arm)
    
    # Convert to RGB
    icon_rgb = Image.new('RGB', (size, size), bg_color[:3] if len(bg_color) == 4 else bg_color)
    icon_rgb.paste(icon, (0, 0), icon)
    
    icon_rgb.save(output_path, 'PNG', quality=95)
    return output_path

def main():
    print("Creating full-size icons (arm fills the square)...")
    print("=" * 60)
    
    # Extract arm icons
    arm_light = extract_arm_icon_tight(LOGO_WHITE_BG)  # Black arm for light bg
    arm_dark = extract_arm_icon_tight(LOGO_BLACK_BG)   # White arm for dark bg
    
    # Colors
    WHITE_BG = (255, 255, 255, 255)
    DARK_BG = (10, 10, 10, 255)
    
    # ===== Apple Touch Icons (iOS Safari) =====
    print("\n1. Creating Apple Touch Icons (iOS Safari)...")
    apple_sizes = [180, 152, 144, 120, 114, 76, 72, 60, 57]
    
    for size in apple_sizes:
        # Light theme (white bg, black arm)
        filename = f"apple-touch-icon-{size}x{size}.png"
        create_full_icon(arm_light, os.path.join(PUBLIC_DIR, filename), size, WHITE_BG, padding_ratio=0.05)
        print(f"  Created: {filename}")
    
    # Default and precomposed
    create_full_icon(arm_light, os.path.join(PUBLIC_DIR, "apple-touch-icon.png"), 180, WHITE_BG, padding_ratio=0.05)
    create_full_icon(arm_light, os.path.join(PUBLIC_DIR, "apple-touch-icon-precomposed.png"), 180, WHITE_BG, padding_ratio=0.05)
    create_full_icon(arm_light, os.path.join(PUBLIC_DIR, "apple-touch-icon-light.png"), 180, WHITE_BG, padding_ratio=0.05)
    create_full_icon(arm_dark, os.path.join(PUBLIC_DIR, "apple-touch-icon-dark.png"), 180, DARK_BG, padding_ratio=0.05)
    print("  Created: apple-touch-icon.png, precomposed, light, dark")
    
    # ===== PWA Icons (Chrome) =====
    print("\n2. Creating PWA Icons (Chrome)...")
    pwa_sizes = [192, 512]
    
    for size in pwa_sizes:
        # Light theme - regular
        create_full_icon(arm_light, os.path.join(PUBLIC_DIR, f"pwa-icon-light-{size}x{size}.png"), size, WHITE_BG, padding_ratio=0.05)
        # Light theme - maskable
        create_maskable_icon(arm_light, os.path.join(PUBLIC_DIR, f"pwa-icon-light-maskable-{size}x{size}.png"), size, WHITE_BG)
        # Dark theme - regular
        create_full_icon(arm_dark, os.path.join(PUBLIC_DIR, f"pwa-icon-dark-{size}x{size}.png"), size, DARK_BG, padding_ratio=0.05)
        # Dark theme - maskable
        create_maskable_icon(arm_dark, os.path.join(PUBLIC_DIR, f"pwa-icon-dark-maskable-{size}x{size}.png"), size, DARK_BG)
        print(f"  Created: pwa-icon-*-{size}x{size}.png (light/dark, regular/maskable)")
    
    # ===== Android Chrome Icons =====
    print("\n3. Creating Android Chrome Icons...")
    android_sizes = [192, 512]
    
    for size in android_sizes:
        # Light theme
        create_full_icon(arm_light, os.path.join(PUBLIC_DIR, f"android-chrome-{size}x{size}.png"), size, WHITE_BG, padding_ratio=0.05)
        create_full_icon(arm_light, os.path.join(PUBLIC_DIR, f"android-chrome-{size}x{size}-light.png"), size, WHITE_BG, padding_ratio=0.05)
        # Dark theme
        create_full_icon(arm_dark, os.path.join(PUBLIC_DIR, f"android-chrome-{size}x{size}-dark.png"), size, DARK_BG, padding_ratio=0.05)
        print(f"  Created: android-chrome-{size}x{size}.png (light/dark)")
    
    # ===== Favicon =====
    print("\n4. Creating Favicons...")
    create_full_icon(arm_light, os.path.join(PUBLIC_DIR, "favicon-16x16.png"), 16, WHITE_BG, padding_ratio=0.05)
    create_full_icon(arm_light, os.path.join(PUBLIC_DIR, "favicon-32x32.png"), 32, WHITE_BG, padding_ratio=0.05)
    print("  Created: favicon-16x16.png, favicon-32x32.png")
    
    # Create favicon.ico with multiple sizes
    from PIL import Image
    sizes_for_ico = [16, 32, 48]
    ico_images = []
    for size in sizes_for_ico:
        img = Image.new('RGBA', (size, size), WHITE_BG)
        arm_resized = arm_light.resize((int(size * 0.9), int(size * 0.9 / (arm_light.width / arm_light.height))), Image.Resampling.LANCZOS)
        paste_x = (size - arm_resized.width) // 2
        paste_y = (size - arm_resized.height) // 2
        img.paste(arm_resized, (paste_x, paste_y), arm_resized)
        ico_images.append(img)
    
    ico_images[0].save(
        os.path.join(PUBLIC_DIR, "favicon.ico"),
        format='ICO',
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=ico_images[1:]
    )
    print("  Created: favicon.ico (16x16, 32x32, 48x48)")
    
    print("\n" + "=" * 60)
    print("✅ All icons created successfully!")
    print("   - Apple Touch Icons: 5% padding (arm fills 90% of icon)")
    print("   - PWA/Android Icons: 5% padding for regular, 10% for maskable")

if __name__ == "__main__":
    main()
