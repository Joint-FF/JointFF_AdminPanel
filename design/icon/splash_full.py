# Draws the full-screen splash (older phones) at an exact size: JFF mark, name and tagline on green.
import sys, subprocess
s = open('jff-icon-512-letters.svg').read()
defs = s[s.index('<defs>'):s.index('</defs>')+7]
art = s[s.index('<!-- Roof'):s.rindex('</svg>')]
bgdefs = '''<defs>
    <linearGradient id="sbg" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#047857"/><stop offset="1" stop-color="#064e3b"/></linearGradient>
    <radialGradient id="sglow" cx="0.5" cy="0.42" r="0.55"><stop offset="0" stop-color="#34d399" stop-opacity="0.28"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></radialGradient>'''
def svg(w, h):
    m = min(w, h); cy = h * 0.44
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">' + defs.replace('<defs>', bgdefs) +
      f'<rect width="{w}" height="{h}" fill="url(#sbg)"/><rect width="{w}" height="{h}" fill="url(#sglow)"/>' +
      f'<g transform="translate({w/2} {cy}) scale({m/1080*0.95:.4f}) translate(-256 -252)">{art}</g>' +
      f'<text x="{w/2}" y="{cy+m*0.30}" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="800" font-size="{m*0.062:.1f}" fill="#ffffff">Joint Family Fund</text>' +
      f'<text x="{w/2}" y="{cy+m*0.36}" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="600" font-size="{m*0.030:.1f}" letter-spacing="{m*0.004:.1f}" fill="#a7f3d0">FAMILY WELFARE SAVINGS</text></svg>')
w, h, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), '-o', out, '-'], input=svg(w, h).encode(), check=True)
