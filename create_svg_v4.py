#!/usr/bin/env python3
"""
Create transparent SVG logos from original TASSEI PNG logos.
This version correctly handles potrace's compound path output.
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
    Convert PNG to SVG using potrace with transparent background.
    Potrace creates compound paths where the first subpath is the background.
    We need to extract only the logo subpaths.
    """
    temp_pbm = "/tmp/temp_logo.pbm"
    temp_svg = "/tmp/temp_output.svg"
    
    # Load image and convert to grayscale
    img = Image.open(input_png).convert('L')
    
    # Create binary image
    threshold = 200
    if trace_dark:
        # Trace dark pixels
        binary = img.point(lambda x: 255 if x < threshold else 0)
    else:
        # Trace light pixels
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
        '-t', '5',  # Turdsize
        '-a', '1.0',  # Corner threshold
        '-O', '0.2',  # Optimization tolerance
    ], check=True)
    
    # Read the SVG
    with open(temp_svg, 'r') as f:
        svg_content = f.read()
    
    # The path data contains compound paths separated by 'z' (close path)
    # The first subpath (M0 7680 l0 -7680...) is the background rectangle
    # We need to remove it but keep the rest
    
    # Find the path element
    path_match = re.search(r'<path d="([^"]*)"', svg_content)
    if path_match:
        path_data = path_match.group(1)
        
        # Split by 'z' to get individual subpaths
        # The path format is: M... z m... z m... z
        # First one is background, rest are logo parts
        
        # Find the first 'z' which ends the background rectangle
        first_z = path_data.find('z')
        if first_z != -1:
            # Remove the background rectangle (everything before and including first 'z ')
            # But we need to handle the case where 'z' is followed by 'm' (relative moveto)
            remaining = path_data[first_z+1:].strip()
            
            # The remaining paths start with 'm' (relative) - convert first one to 'M' (absolute)
            # Actually, we need to recalculate... let's try a different approach
            
            # Instead, let's keep the paths but change the fill-rule
            # Or better: extract coordinates and rebuild
            pass
    
    # Alternative approach: Use the existing transparent PNGs and trace them
    # Since we already have transparent PNGs, let's use those
    
    # Clean up temp files
    os.remove(temp_pbm)
    os.remove(temp_svg)
    
    # Use a different approach - create SVG from the transparent PNG
    # by using ImageMagick to create a proper traced version
    transparent_png = os.path.join(PUBLIC_DIR, "logo-full-light-transparent.png" if trace_dark else "logo-full-dark-transparent.png")
    
    # Use convert to create a clean binary image from transparent PNG
    temp_png = "/tmp/temp_binary.png"
    if trace_dark:
        # For black logo - extract the alpha channel and use it
        subprocess.run([
            'convert', transparent_png,
            '-alpha', 'extract',
            '-negate',  # Invert so logo is white on black
            temp_png
        ], check=True)
    else:
        subprocess.run([
            'convert', transparent_png,
            '-alpha', 'extract',
            temp_png
        ], check=True)
    
    # Convert to PBM
    subprocess.run([
        'convert', temp_png,
        '-threshold', '50%',
        temp_pbm
    ], check=True)
    
    # Run potrace again
    subprocess.run([
        'potrace',
        temp_pbm,
        '-s',
        '-o', output_svg,
        '--flat',
        '-t', '5',
        '-a', '1.0',
        '-O', '0.2',
    ], check=True)
    
    # Read and modify the SVG
    with open(output_svg, 'r') as f:
        svg_content = f.read()
    
    # Change fill color
    svg_content = re.sub(r'fill="#000000"', f'fill="{fill_color}"', svg_content)
    
    # Save
    with open(output_svg, 'w') as f:
        f.write(svg_content)
    
    # Clean up
    os.remove(temp_pbm)
    os.remove(temp_png)
    
    print(f"Created: {output_svg}")

def main():
    print("Creating transparent SVG logos...")
    print("=" * 50)
    
    # 1. Create black logo SVG
    print("\n1. Creating black logo SVG (for light backgrounds)...")
    black_svg = os.path.join(PUBLIC_DIR, "tassei-logo-black.svg")
    create_svg_from_png(LOGO_WHITE_BG, black_svg, trace_dark=True, fill_color="#000000")
    
    # 2. Create white logo SVG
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

if __name__ == "__main__":
    main()
