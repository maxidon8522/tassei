#!/usr/bin/env python3
"""
Create SVG logos from original TASSEI PNG logos using potrace.
This script traces the PNG to create vector SVG without modifying the design.
"""

import subprocess
import os
from PIL import Image

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def png_to_svg_potrace(input_png, output_svg, invert=False):
    """
    Convert PNG to SVG using potrace.
    invert: If True, invert colors before tracing (for dark logos on light bg)
    """
    # Create temporary PBM file for potrace
    temp_pbm = "/tmp/temp_logo.pbm"
    
    # Load image and convert to grayscale
    img = Image.open(input_png).convert('L')
    
    # Threshold to create binary image
    threshold = 128
    if invert:
        # For white logo on black bg, we need to invert
        img = img.point(lambda x: 255 if x > threshold else 0)
    else:
        # For black logo on white bg
        img = img.point(lambda x: 0 if x > threshold else 255)
    
    # Save as PBM
    img.save(temp_pbm)
    
    # Run potrace
    subprocess.run([
        'potrace',
        temp_pbm,
        '-s',  # SVG output
        '-o', output_svg,
        '--flat',  # No grouping
        '-t', '10',  # Turdsize (suppress speckles)
        '-a', '1.0',  # Corner threshold
        '-O', '0.2',  # Optimization tolerance
    ], check=True)
    
    # Clean up
    os.remove(temp_pbm)
    
    print(f"Created: {output_svg}")

def create_colored_svg(input_svg, output_svg, fill_color):
    """
    Create a colored version of the SVG.
    """
    with open(input_svg, 'r') as f:
        svg_content = f.read()
    
    # Replace fill color
    svg_content = svg_content.replace('fill="#000000"', f'fill="{fill_color}"')
    svg_content = svg_content.replace('fill="black"', f'fill="{fill_color}"')
    
    # If no fill specified, add it to path
    if 'fill=' not in svg_content:
        svg_content = svg_content.replace('<path', f'<path fill="{fill_color}"')
    
    with open(output_svg, 'w') as f:
        f.write(svg_content)
    
    print(f"Created colored SVG: {output_svg}")

def main():
    print("Creating SVG logos from original PNGs...")
    print("=" * 50)
    
    # 1. Create black logo SVG (from white background PNG)
    print("\n1. Creating black logo SVG (for light backgrounds)...")
    black_svg = os.path.join(PUBLIC_DIR, "tassei-logo-black.svg")
    png_to_svg_potrace(LOGO_WHITE_BG, black_svg, invert=False)
    
    # 2. Create white logo SVG (from black background PNG)
    print("\n2. Creating white logo SVG (for dark backgrounds)...")
    white_svg_temp = "/tmp/white_logo_temp.svg"
    png_to_svg_potrace(LOGO_BLACK_BG, white_svg_temp, invert=True)
    
    # Color the white SVG
    white_svg = os.path.join(PUBLIC_DIR, "tassei-logo-white.svg")
    create_colored_svg(white_svg_temp, white_svg, "#FFFFFF")
    os.remove(white_svg_temp)
    
    # 3. Also copy to user-accessible location
    user_svg_dir = os.path.join(PROJECT_DIR, "svg_logos")
    os.makedirs(user_svg_dir, exist_ok=True)
    
    import shutil
    shutil.copy(black_svg, os.path.join(user_svg_dir, "tassei-logo-black.svg"))
    shutil.copy(white_svg, os.path.join(user_svg_dir, "tassei-logo-white.svg"))
    
    print("\n" + "=" * 50)
    print("✅ SVG logos created successfully!")
    print(f"\nFiles in client/public/:")
    print(f"  - tassei-logo-black.svg (black logo, transparent bg)")
    print(f"  - tassei-logo-white.svg (white logo, transparent bg)")
    print(f"\nFiles also copied to: {user_svg_dir}/")

if __name__ == "__main__":
    main()
