#!/usr/bin/env python3
"""
Create transparent PNGs, favicons, and PWA icons from original TASSEI logos.
This script does NOT modify the logo design - only processes the existing images.
"""

from PIL import Image
import os

# Paths
PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files (original logos)
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def make_transparent(img, target_color, tolerance=30):
    """
    Make pixels close to target_color transparent.
    target_color: tuple (R, G, B)
    tolerance: how close a pixel needs to be to target_color to be made transparent
    """
    img = img.convert("RGBA")
    data = img.getdata()
    
    new_data = []
    for item in data:
        r, g, b = item[0], item[1], item[2]
        # Check if pixel is close to target color
        if (abs(r - target_color[0]) < tolerance and 
            abs(g - target_color[1]) < tolerance and 
            abs(b - target_color[2]) < tolerance):
            # Make transparent
            new_data.append((r, g, b, 0))
        else:
            # Keep original with full opacity
            new_data.append((item[0], item[1], item[2], 255))
    
    img.putdata(new_data)
    return img

def extract_icon_area(img):
    """
    Extract just the icon (arm) area from the full logo for favicon/PWA icons.
    The icon is on the left side of the image.
    """
    width, height = img.size
    # The icon takes roughly the left 40% of the image
    icon_width = int(width * 0.42)
    # Crop to square centered on the icon
    left = 0
    top = 0
    right = icon_width
    bottom = height
    
    icon = img.crop((left, top, right, bottom))
    
    # Make it square by padding or cropping
    icon_w, icon_h = icon.size
    size = max(icon_w, icon_h)
    
    # Create a new transparent image
    square_icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    # Paste the icon centered
    paste_x = (size - icon_w) // 2
    paste_y = (size - icon_h) // 2
    square_icon.paste(icon, (paste_x, paste_y))
    
    return square_icon

def create_favicon_ico(icon_img, output_path):
    """Create a multi-size ICO file for favicon."""
    sizes = [(16, 16), (32, 32), (48, 48)]
    icons = []
    for size in sizes:
        resized = icon_img.resize(size, Image.Resampling.LANCZOS)
        icons.append(resized)
    
    # Save as ICO with multiple sizes
    icons[0].save(output_path, format='ICO', sizes=[(16, 16), (32, 32), (48, 48)], 
                  append_images=icons[1:])

def main():
    print("Loading original logos...")
    
    # Load original images
    logo_light = Image.open(LOGO_WHITE_BG)
    logo_dark = Image.open(LOGO_BLACK_BG)
    
    print(f"Light logo size: {logo_light.size}")
    print(f"Dark logo size: {logo_dark.size}")
    
    # 1. Create transparent PNGs (full logos)
    print("\n1. Creating transparent full logos...")
    
    # Light mode: white background -> transparent, keep black logo
    transparent_light = make_transparent(logo_light, (255, 255, 255), tolerance=40)
    # Also handle near-white colors
    transparent_light = make_transparent(transparent_light, (250, 250, 250), tolerance=20)
    transparent_light.save(os.path.join(PUBLIC_DIR, "logo-full-light-transparent.png"))
    print("   Created: logo-full-light-transparent.png")
    
    # Dark mode: black background -> transparent, keep white logo
    transparent_dark = make_transparent(logo_dark, (0, 0, 0), tolerance=40)
    transparent_dark.save(os.path.join(PUBLIC_DIR, "logo-full-dark-transparent.png"))
    print("   Created: logo-full-dark-transparent.png")
    
    # 2. Extract icon area and create transparent icons
    print("\n2. Creating icon-only transparent images...")
    
    icon_light = extract_icon_area(transparent_light)
    icon_dark = extract_icon_area(transparent_dark)
    
    icon_light.save(os.path.join(PUBLIC_DIR, "logo-icon-light-transparent.png"))
    icon_dark.save(os.path.join(PUBLIC_DIR, "logo-icon-dark-transparent.png"))
    print("   Created: logo-icon-light-transparent.png")
    print("   Created: logo-icon-dark-transparent.png")
    
    # 3. Create favicon.ico (using light mode icon with transparent background)
    print("\n3. Creating favicon.ico...")
    create_favicon_ico(icon_light, os.path.join(PUBLIC_DIR, "favicon.ico"))
    print("   Created: favicon.ico")
    
    # 4. Create PWA icons (various sizes)
    print("\n4. Creating PWA icons...")
    
    pwa_sizes = [
        (16, "favicon-16x16.png"),
        (32, "favicon-32x32.png"),
        (180, "apple-touch-icon.png"),
        (192, "android-chrome-192x192.png"),
        (512, "android-chrome-512x512.png"),
    ]
    
    for size, filename in pwa_sizes:
        # Use light mode icon (black on transparent) for most uses
        resized = icon_light.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(PUBLIC_DIR, filename))
        print(f"   Created: {filename}")
    
    # Also create dark versions for PWA
    for size, filename in [(192, "android-chrome-192x192-dark.png"), (512, "android-chrome-512x512-dark.png")]:
        resized = icon_dark.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(PUBLIC_DIR, filename))
        print(f"   Created: {filename}")
    
    print("\n✅ All icons created successfully!")
    print("\nFiles created in client/public/:")
    for f in os.listdir(PUBLIC_DIR):
        if 'logo' in f.lower() or 'icon' in f.lower() or 'favicon' in f.lower() or 'android' in f.lower() or 'apple' in f.lower():
            print(f"  - {f}")

if __name__ == "__main__":
    main()
