#!/usr/bin/env python3
"""
Create PWA icons with only the arm icon (without TASSEI text).
Creates both light and dark theme versions.
"""

from PIL import Image
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def extract_arm_icon(input_png, output_png, size, bg_color=None, invert=False):
    """
    Extract the arm icon from the full logo and create a square icon.
    """
    # Load the image
    img = Image.open(input_png).convert('RGBA')
    
    # The arm icon is roughly in the left 40% of the image
    # Calculate crop box for the arm portion
    width, height = img.size
    
    # Arm icon is approximately from x=150 to x=550 in the original image
    # and vertically centered
    arm_left = int(width * 0.08)
    arm_right = int(width * 0.38)
    arm_top = int(height * 0.15)
    arm_bottom = int(height * 0.85)
    
    # Crop the arm portion
    arm_img = img.crop((arm_left, arm_top, arm_right, arm_bottom))
    
    # Make it square by adding padding
    arm_width, arm_height = arm_img.size
    max_dim = max(arm_width, arm_height)
    
    # Create a new square image with transparent background
    square_img = Image.new('RGBA', (max_dim, max_dim), (0, 0, 0, 0))
    
    # Paste the arm in the center
    paste_x = (max_dim - arm_width) // 2
    paste_y = (max_dim - arm_height) // 2
    square_img.paste(arm_img, (paste_x, paste_y), arm_img)
    
    # Resize to target size
    square_img = square_img.resize((size, size), Image.Resampling.LANCZOS)
    
    # If background color is specified, add it
    if bg_color:
        bg_img = Image.new('RGBA', (size, size), bg_color)
        bg_img.paste(square_img, (0, 0), square_img)
        square_img = bg_img
    
    # Convert to RGB if saving as non-transparent
    if bg_color:
        square_img = square_img.convert('RGB')
    
    square_img.save(output_png, 'PNG', quality=95)
    print(f"Created: {output_png} ({size}x{size})")

def create_transparent_arm_icon(input_png, output_png, size, is_dark_theme=False):
    """
    Create a transparent arm icon from the source logo.
    For dark theme: white arm on transparent background
    For light theme: black arm on transparent background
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
    padding = int(max_dim * 0.1)  # 10% padding
    final_size = max_dim + padding * 2
    
    square_img = Image.new('RGBA', (final_size, final_size), (0, 0, 0, 0))
    paste_x = (final_size - arm_width) // 2
    paste_y = (final_size - arm_height) // 2
    square_img.paste(arm_img, (paste_x, paste_y), arm_img)
    
    # Resize to target size
    square_img = square_img.resize((size, size), Image.Resampling.LANCZOS)
    
    square_img.save(output_png, 'PNG')
    print(f"Created: {output_png} ({size}x{size})")

def main():
    print("Creating PWA arm icons...")
    print("=" * 50)
    
    # Icon sizes needed for PWA
    sizes = [192, 512]
    
    # Create icons for light theme (black arm on white background)
    print("\n1. Creating light theme icons (black arm)...")
    for size in sizes:
        output = os.path.join(PUBLIC_DIR, f"pwa-icon-light-{size}x{size}.png")
        extract_arm_icon(LOGO_WHITE_BG, output, size, bg_color=(255, 255, 255, 255))
    
    # Create icons for dark theme (white arm on dark background)
    print("\n2. Creating dark theme icons (white arm)...")
    for size in sizes:
        output = os.path.join(PUBLIC_DIR, f"pwa-icon-dark-{size}x{size}.png")
        extract_arm_icon(LOGO_BLACK_BG, output, size, bg_color=(10, 10, 10, 255))
    
    # Create Apple Touch Icons
    print("\n3. Creating Apple Touch Icons...")
    # Light theme (for light mode devices)
    apple_light = os.path.join(PUBLIC_DIR, "apple-touch-icon-light.png")
    extract_arm_icon(LOGO_WHITE_BG, apple_light, 180, bg_color=(255, 255, 255, 255))
    
    # Dark theme (for dark mode devices)
    apple_dark = os.path.join(PUBLIC_DIR, "apple-touch-icon-dark.png")
    extract_arm_icon(LOGO_BLACK_BG, apple_dark, 180, bg_color=(10, 10, 10, 255))
    
    # Update the default apple-touch-icon.png (use light theme as default)
    apple_default = os.path.join(PUBLIC_DIR, "apple-touch-icon.png")
    extract_arm_icon(LOGO_WHITE_BG, apple_default, 180, bg_color=(255, 255, 255, 255))
    
    # Create favicon versions with arm only
    print("\n4. Creating favicon with arm icon...")
    favicon_32 = os.path.join(PUBLIC_DIR, "favicon-32x32.png")
    extract_arm_icon(LOGO_WHITE_BG, favicon_32, 32, bg_color=(255, 255, 255, 255))
    
    favicon_16 = os.path.join(PUBLIC_DIR, "favicon-16x16.png")
    extract_arm_icon(LOGO_WHITE_BG, favicon_16, 16, bg_color=(255, 255, 255, 255))
    
    print("\n" + "=" * 50)
    print("✅ PWA arm icons created successfully!")
    print("\nCreated files:")
    print("  - pwa-icon-light-192x192.png (light theme)")
    print("  - pwa-icon-light-512x512.png (light theme)")
    print("  - pwa-icon-dark-192x192.png (dark theme)")
    print("  - pwa-icon-dark-512x512.png (dark theme)")
    print("  - apple-touch-icon.png (default)")
    print("  - apple-touch-icon-light.png")
    print("  - apple-touch-icon-dark.png")
    print("  - favicon-32x32.png")
    print("  - favicon-16x16.png")

if __name__ == "__main__":
    main()
