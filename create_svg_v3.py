#!/usr/bin/env python3
"""
Create transparent SVG logos from original TASSEI PNG logos.
This version properly handles the potrace output to create transparent SVGs.
"""

import subprocess
import os
import re
from PIL import Image

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

# Source files
LOGO_WHITE_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_white.png")
LOGO_BLACK_BG = os.path.join(PROJECT_DIR, "tassei_logo_full_black.png")

def create_svg_from_png(input_png, output_svg, trace_dark=True, fill_color="#000000"):
    """
    Convert PNG to SVG using potrace.
    trace_dark: If True, trace dark pixels (for black logo on white bg)
                If False, trace light pixels (for white logo on black bg)
    """
    temp_pbm = "/tmp/temp_logo.pbm"
    temp_svg = "/tmp/temp_output.svg"
    
    # Load image and convert to grayscale
    img = Image.open(input_png).convert('L')
    
    # Create binary image
    threshold = 200
    if trace_dark:
        # Trace dark pixels - make dark pixels white (will be traced), light pixels black
        binary = img.point(lambda x: 255 if x < threshold else 0)
    else:
        # Trace light pixels - make light pixels white (will be traced), dark pixels black
        binary = img.point(lambda x: 255 if x > threshold else 0)
    
    # Save as PBM (1-bit)
    binary = binary.convert('1')
    binary.save(temp_pbm)
    
    # Run potrace
    subprocess.run([
        'potrace',
        temp_pbm,
        '-s',  # SVG output
        '-o', temp_svg,
        '--flat',  # No grouping
        '-t', '5',  # Turdsize (suppress speckles)
        '-a', '1.0',  # Corner threshold
        '-O', '0.2',  # Optimization tolerance
    ], check=True)
    
    # Read and modify the SVG
    with open(temp_svg, 'r') as f:
        svg_content = f.read()
    
    # Change fill color
    svg_content = svg_content.replace('fill="#000000"', f'fill="{fill_color}"')
    svg_content = svg_content.replace("fill='#000000'", f"fill='{fill_color}'")
    
    # Also update the g element fill
    svg_content = re.sub(r'fill="#000000"', f'fill="{fill_color}"', svg_content)
    
    # Save the SVG
    with open(output_svg, 'w') as f:
        f.write(svg_content)
    
    # Clean up temp files
    os.remove(temp_pbm)
    os.remove(temp_svg)
    
    print(f"Created: {output_svg}")

def main():
    print("Creating transparent SVG logos from original PNGs...")
    print("=" * 50)
    
    # 1. Create black logo SVG (from white background PNG - trace dark pixels)
    print("\n1. Creating black logo SVG (for light backgrounds)...")
    black_svg = os.path.join(PUBLIC_DIR, "tassei-logo-black.svg")
    create_svg_from_png(LOGO_WHITE_BG, black_svg, trace_dark=True, fill_color="#000000")
    
    # 2. Create white logo SVG (from black background PNG - trace light pixels)
    print("\n2. Creating white logo SVG (for dark backgrounds)...")
    white_svg = os.path.join(PUBLIC_DIR, "tassei-logo-white.svg")
    create_svg_from_png(LOGO_BLACK_BG, white_svg, trace_dark=False, fill_color="#FFFFFF")
    
    # 3. Copy to user-accessible location
    user_svg_dir = os.path.join(PROJECT_DIR, "svg_logos")
    os.makedirs(user_svg_dir, exist_ok=True)
    
    import shutil
    shutil.copy(black_svg, os.path.join(user_svg_dir, "tassei-logo-black.svg"))
    shutil.copy(white_svg, os.path.join(user_svg_dir, "tassei-logo-white.svg"))
    
    print("\n" + "=" * 50)
    print("✅ Transparent SVG logos created successfully!")
    print(f"\nFiles in client/public/:")
    print(f"  - tassei-logo-black.svg (black logo, transparent bg)")
    print(f"  - tassei-logo-white.svg (white logo, transparent bg)")
    print(f"\nFiles also copied to: {user_svg_dir}/")

if __name__ == "__main__":
    main()
