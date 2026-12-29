#!/usr/bin/env python3
"""Overlay approved controls and a text-only brand on the archived dashboard."""
import base64
import re
import sys
from pathlib import Path
from html.parser import HTMLParser

class Dashboard(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hotspots = []
        self.artwork = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("class") == "hotspot":
            self.hotspots.append(a)
        if tag == "img" and a.get("class") == "artwork":
            self.artwork.append(a.get("src"))

def inspect(html):
    parser = Dashboard()
    parser.feed(html)
    if len(parser.hotspots) != 12 or len(parser.artwork) != 1:
        raise ValueError("Archived dashboard must contain exactly 12 original hotspots and one artwork image")
    return parser

def replace_tile(html, old_label, new_label, target, tile, expected_style, inside):
    pattern = re.compile(r'<a\b(?=[^>]*aria-label="' + re.escape(old_label) + r'")[^>]*>.*?</a>', re.S)
    matches = list(pattern.finditer(html))
    if len(matches) != 1:
        raise ValueError("Expected exactly one archived hotspot: " + old_label)
    anchor = matches[0].group(0)
    opening = anchor[:anchor.index(">") + 1]
    if f'style="{expected_style}"' not in opening:
        raise ValueError("Archived hotspot coordinates differ: " + old_label)
    # Retain the complete original style attribute, including left/top/width/height.
    opening = re.sub(r'href="[^"]*"', lambda _: f'href="{target}"', opening, count=1)
    opening = re.sub(r'aria-label="[^"]*"', lambda _: f'aria-label="{new_label}"', opening, count=1)
    opening = re.sub(r'title="[^"]*"', lambda _: f'title="{new_label}"', opening, count=1)
    opening = opening.replace("<a ", f'<a data-tm-tile="{tile}" ', 1)
    return html[:matches[0].start()] + opening + inside + "</a>" + html[matches[0].end():]

def branded_artwork(source):
    """Composite the image with a clipped-out legacy header, not a CSS hide layer.

    The browser receives a single rendered SVG image. Its original JPEG is not the
    directly downloadable image; the clipped composite is. The rest of the image
    remains the approved JPEG, byte-for-byte, and no invented logo is introduced.
    """
    if not re.fullmatch(r"data:image/jpeg;base64,[A-Za-z0-9+/=]+", source):
        raise ValueError("Unexpected original artwork source")
    # Original image is 1344 x 756. The entire old logo/name/subtitle is at
    # x=137..512, y=86..169; preserve all image pixels outside this rectangle.
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        'width="1344" height="756" viewBox="0 0 1344 756" role="img">'
        '<title>Trace Method automotive diagnostic dashboard</title>'
        '<defs><clipPath id="tm-artwork-without-legacy-header" clipPathUnits="userSpaceOnUse">'
        '<rect x="0" y="0" width="1344" height="86"/>'
        '<rect x="0" y="169" width="1344" height="587"/>'
        '<rect x="0" y="86" width="137" height="83"/>'
        '<rect x="512" y="86" width="832" height="83"/>'
        '</clipPath><linearGradient id="tm-brand-back" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%" stop-color="#10222e"/><stop offset="100%" stop-color="#0b1c28"/>'
        '</linearGradient></defs>'
        '<image width="1344" height="756" clip-path="url(#tm-artwork-without-legacy-header)" '
        'xlink:href="' + source + '"/>'
        '<rect x="137" y="86" width="375" height="83" fill="url(#tm-brand-back)"/>'
        '<g font-family="Arial, Helvetica, sans-serif" font-weight="700">'
        '<text x="151" y="115" font-size="29" fill="#f2fbff">Trace <tspan fill="#43d9ef">Method</tspan></text>'
        '<text x="152" y="137" font-size="12.4" letter-spacing=".42" fill="#e5edf2">AUTOMOTIVE DIAGNOSTICS ACADEMY</text>'
        '<text x="152" y="153.5" font-size="11.4" letter-spacing=".33" fill="#9ae0ed">STOP GUESSING. START DIAGNOSING.</text>'
        '</g></svg>'
    )
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode("utf-8")).decode("ascii")

def overlay(html):
    before = inspect(html)
    original_source = before.artwork[0]
    composite = branded_artwork(original_source)
    if html.count(original_source) != 1:
        raise ValueError("Expected one original dashboard image source")
    html = html.replace(original_source, composite, 1)
    html = replace_tile(html, "Run Diagnostic Demonstrator", "Open Simulator Centre", "/simulator-centre/", "simulator",
        "left:12.300%;top:47.400%;width:22.500%;height:4.500%",
        '<span aria-hidden="true" class="tm-play-icon">▶</span><span>OPEN SIMULATORS</span>')
    html = replace_tile(html, "Parts Finder", "Vehicle Lookup &amp; Diagnosis", "/vehicle-lookup/", "vehicle",
        "left:30.300%;top:90.800%;width:9.500%;height:4.300%",
        '<svg aria-hidden="true" class="tm-car-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 14l1.5-5A2 2 0 0 1 6.4 7h11.2a2 2 0 0 1 1.9 2l1.5 5v4h-2v-2H5v2H3v-4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 13h14M7 16h.01M17 16h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Vehicle Lookup</span>')
    styles = """
/* Trace Method approved tile overlays. Exact archived artwork and coordinates stay unchanged. */
.tm-sim-caption{position:absolute;left:12.15%;top:40.92%;width:22.75%;height:6.15%;display:flex;flex-direction:column;justify-content:center;gap:0.1em;background:#142b39;color:#e9f8ff;pointer-events:none;font-family:Arial,sans-serif;text-align:left;padding:0 .22%;overflow:hidden}
.tm-sim-caption strong{font-size:clamp(5px,min(1.56vw,2.77vh),24px);font-weight:700;line-height:1.05}
.tm-sim-caption small{font-size:clamp(4px,min(.92vw,1.64vh),14px);line-height:1.15;color:#b9cbd2;white-space:nowrap}
.hotspot[data-tm-tile]{display:flex;align-items:center;justify-content:center;gap:0.25em;box-sizing:border-box;border:1px solid #54e7f3;border-radius:clamp(2px,min(.55vw,.98vh),8px);background:linear-gradient(135deg,#176e92,#238bac);color:white;text-decoration:none;white-space:nowrap;font-family:Arial,sans-serif;font-weight:800;font-size:clamp(5px,min(1.02vw,1.81vh),15px);line-height:1;overflow:hidden}
.hotspot[data-tm-tile="vehicle"]{background:linear-gradient(135deg,#173c4c,#275d72);font-size:clamp(4.5px,min(.86vw,1.53vh),12px);padding:0 .1%}
.tm-car-icon{width:clamp(5px,min(1.45vw,2.58vh),20px);height:auto;flex:0 0 auto}
.hotspot[data-tm-tile]:hover,.hotspot[data-tm-tile]:focus-visible{background:#126c86;color:white;outline:2px solid #c9faff;outline-offset:2px}
.tm-dashboard-mobile-links{display:none}
@media(max-width:600px){
  body{flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:100svh}
  .tm-dashboard-mobile-links{width:calc(100% - 24px);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:0 0 12px}
  .tm-dashboard-mobile-links a{display:flex;align-items:center;justify-content:center;text-align:center;min-height:48px;background:#102f40;color:#e6faff;border:1px solid #4ac9df;border-radius:8px;padding:8px;font:700 14px/1.2 system-ui,Arial,sans-serif;text-decoration:none}
}
"""
    if html.count("</style>") != 1 or html.count("</main>") != 1:
        raise ValueError("Unexpected dashboard document structure")
    html = html.replace("</style>", styles + "</style>", 1)
    caption = '<div class="tm-sim-caption" aria-hidden="true"><strong>Simulator Centre</strong><small>Interactive diagnostic training simulators</small></div>'
    mobile = '<nav class="tm-dashboard-mobile-links" aria-label="Large touch shortcuts"><a href="/simulator-centre/">Simulator Centre</a><a href="/vehicle-lookup/">Vehicle Lookup &amp; Diagnosis</a></nav>'
    html = html.replace("</main>", caption + "</main>\n" + mobile, 1)
    # Refresh only the two archived commercial targets, never alter their geometry.
    product_destinations = {"Open Professional Resources": "/shop/", "Toolkit Downloads": "/shop/#complete-workshop"}
    for label, url in product_destinations.items():
        pattern = re.compile(r'<a\b(?=[^>]*aria-label="' + re.escape(label) + r'")[^>]*>')
        matches = list(pattern.finditer(html))
        if len(matches) != 1 or 'href="https://payhip.com/b/tiKwM"' not in matches[0].group(0):
            raise ValueError("Archived product hotspot differs: " + label)
        html = pattern.sub(lambda match: match.group(0).replace('href="https://payhip.com/b/tiKwM"', 'href="' + url + '"'), html, count=1)
    after = inspect(html)
    if after.artwork != [composite] or original_source in html:
        raise ValueError("Dashboard must expose only the clipped brand composite")
    svg = base64.b64decode(composite.split(",",1)[1]).decode("utf-8")
    if original_source not in svg or 'clip-path="url(#tm-artwork-without-legacy-header)"' not in svg:
        raise ValueError("Original image outside brand region must be preserved")
    if "AUTOMOTIVE DIAGNOSTICS ACADEMY" not in svg or "STOP GUESSING. START DIAGNOSING." not in svg:
        raise ValueError("Trace Method text-only brand missing")
    changed = {"Run Diagnostic Demonstrator": ("Open Simulator Centre", "/simulator-centre/"),
               "Parts Finder": ("Vehicle Lookup & Diagnosis", "/vehicle-lookup/")}
    for old, new in zip(before.hotspots, after.hotspots):
        if old["aria-label"] in product_destinations:
            expected = dict(old, href=product_destinations[old["aria-label"]])
            if new != expected:
                raise ValueError("Archived commercial hotspot changed beyond approved route: " + old["aria-label"])
        elif old["aria-label"] not in changed:
            if old != new:
                raise ValueError("Unrelated original hotspot changed: " + old["aria-label"])
        else:
            label, url = changed[old["aria-label"]]
            if new["aria-label"] != label or new["href"] != url or new["style"] != old["style"]:
                raise ValueError("Updated hotspot label/link/coordinates invalid: " + label)
    print("Verified: clipped legacy brand, original image preserved outside header, 12 original hotspot coordinates, eight unrelated hotspots unchanged, two diagnostic tile destinations and two refreshed shop routes.")
    return html

if __name__ == "__main__":
    path = Path(sys.argv[1])
    path.write_text(overlay(path.read_text(encoding="utf-8")), encoding="utf-8")
