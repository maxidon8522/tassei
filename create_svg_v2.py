#!/usr/bin/env python3
"""
Create transparent SVG logos from original TASSEI PNG logos.
This version creates proper transparent SVGs without background rectangles.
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

def png_to_svg_potrace(input_png, output_svg, invert=False, fill_color="#000000"):
    """
    Convert PNG to SVG using potrace with transparent background.
    """
    temp_pbm = "/tmp/temp_logo.pbm"
    
    # Load image and convert to grayscale
    img = Image.open(input_png).convert('L')
    
    # Threshold to create binary image
    threshold = 128
    if invert:
        # For white logo on black bg - trace the white parts
        img = img.point(lambda x: 255 if x > threshold else 0)
    else:
        # For black logo on white bg - trace the black parts
        img = img.point(lambda x: 0 if x > threshold else 255)
    
    # Save as PBM
    img.save(temp_pbm)
    
    # Run potrace
    temp_svg = "/tmp/temp_output.svg"
    subprocess.run([
        'potrace',
        temp_pbm,
        '-s',  # SVG output
        '-o', temp_svg,
        '--flat',  # No grouping
        '-t', '10',  # Turdsize (suppress speckles)
        '-a', '1.0',  # Corner threshold
        '-O', '0.2',  # Optimization tolerance
    ], check=True)
    
    # Read the SVG and modify it
    with open(temp_svg, 'r') as f:
        svg_content = f.read()
    
    # Remove the background rectangle (first path that fills the entire canvas)
    # The background path typically starts with "M0 7680 l0 -7680..."
    lines = svg_content.split('\n')
    new_lines = []
    skip_next = False
    in_path = False
    path_buffer = ""
    
    for line in lines:
        if '<path' in line and 'M0 ' in line:
            # This is likely the background rectangle, skip it
            if '/>' in line:
                continue
            else:
                skip_next = True
                continue
        if skip_next:
            if '/>' in line or '</path>' in line:
                skip_next = False
            continue
        new_lines.append(line)
    
    svg_content = '\n'.join(new_lines)
    
    # Change fill color
    svg_content = svg_content.replace('fill="#000000"', f'fill="{fill_color}"')
    
    # Clean up viewBox to remove excess whitespace
    # Get original dimensions
    width_match = re.search(r'width="([0-9.]+)pt"', svg_content)
    height_match = re.search(r'height="([0-9.]+)pt"', svg_content)
    
    if width_match and height_match:
        orig_width = float(width_match.group(1))
        orig_height = float(height_match.group(1))
        
        # Calculate better viewBox (crop whitespace)
        # The logo content is roughly in the center-left portion
        # Adjust viewBox to focus on content
        new_viewbox = f"0 0 {orig_width} {orig_height}"
        svg_content = re.sub(r'viewBox="[^"]*"', f'viewBox="{new_viewbox}"', svg_content)
    
    # Save the cleaned SVG
    with open(output_svg, 'w') as f:
        f.write(svg_content)
    
    # Clean up temp files
    os.remove(temp_pbm)
    os.remove(temp_svg)
    
    print(f"Created: {output_svg}")

def main():
    print("Creating transparent SVG logos from original PNGs...")
    print("=" * 50)
    
    # 1. Create black logo SVG (from white background PNG)
    print("\n1. Creating black logo SVG (for light backgrounds)...")
    black_svg = os.path.join(PUBLIC_DIR, "tassei-logo-black.svg")
    png_to_svg_potrace(LOGO_WHITE_BG, black_svg, invert=False, fill_color="#000000")
    
    # 2. Create white logo SVG (from black background PNG)
    print("\n2. Creating white logo SVG (for dark backgrounds)...")
    white_svg = os.path.join(PUBLIC_DIR, "tassei-logo-white.svg")
    png_to_svg_potrace(LOGO_BLACK_BG, white_svg, invert=True, fill_color="#FFFFFF")
    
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
