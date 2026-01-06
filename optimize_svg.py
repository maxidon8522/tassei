#!/usr/bin/env python3
"""
Optimize SVG logos to appropriate size while maintaining quality.
Also extract the arm icon only for PWA icons.
"""

import re
import os

PROJECT_DIR = "/home/ubuntu/sensemaking"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "client/public")

def optimize_svg_size(input_svg, output_svg, target_width=300):
    """
    Optimize SVG to a reasonable size while maintaining quality.
    """
    with open(input_svg, 'r') as f:
        svg_content = f.read()
    
    # Extract current dimensions
    width_match = re.search(r'width="([0-9.]+)pt"', svg_content)
    height_match = re.search(r'height="([0-9.]+)pt"', svg_content)
    viewbox_match = re.search(r'viewBox="([^"]*)"', svg_content)
    
    if width_match and height_match and viewbox_match:
        orig_width = float(width_match.group(1))
        orig_height = float(height_match.group(1))
        viewbox = viewbox_match.group(1)
        
        # Calculate new dimensions maintaining aspect ratio
        aspect_ratio = orig_height / orig_width
        new_width = target_width
        new_height = int(target_width * aspect_ratio)
        
        # Update SVG with new dimensions (use px instead of pt)
        svg_content = re.sub(r'width="[0-9.]+pt"', f'width="{new_width}"', svg_content)
        svg_content = re.sub(r'height="[0-9.]+pt"', f'height="{new_height}"', svg_content)
        
        # Remove DOCTYPE and XML declaration for cleaner SVG
        svg_content = re.sub(r'<\?xml[^>]*\?>\s*', '', svg_content)
        svg_content = re.sub(r'<!DOCTYPE[^>]*>\s*', '', svg_content)
        svg_content = re.sub(r'<metadata>.*?</metadata>\s*', '', svg_content, flags=re.DOTALL)
        
        # Clean up whitespace
        svg_content = svg_content.strip()
    
    with open(output_svg, 'w') as f:
        f.write(svg_content)
    
    print(f"Created optimized SVG: {output_svg} ({new_width}x{new_height})")

def main():
    print("Optimizing SVG logos...")
    print("=" * 50)
    
    # Optimize black logo
    black_svg_in = os.path.join(PUBLIC_DIR, "tassei-logo-black.svg")
    black_svg_out = os.path.join(PROJECT_DIR, "svg_logos", "tassei-logo-black-optimized.svg")
    optimize_svg_size(black_svg_in, black_svg_out, target_width=300)
    
    # Optimize white logo
    white_svg_in = os.path.join(PUBLIC_DIR, "tassei-logo-white.svg")
    white_svg_out = os.path.join(PROJECT_DIR, "svg_logos", "tassei-logo-white-optimized.svg")
    optimize_svg_size(white_svg_in, white_svg_out, target_width=300)
    
    # Also update the public folder versions
    optimize_svg_size(black_svg_in, black_svg_in, target_width=300)
    optimize_svg_size(white_svg_in, white_svg_in, target_width=300)
    
    print("\n✅ SVG optimization complete!")

if __name__ == "__main__":
    main()
