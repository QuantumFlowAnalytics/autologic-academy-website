#!/usr/bin/env python3
"""Improve discovery of the combined site's actual public canonical pages; no app logic edits."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re
import sys
import xml.etree.ElementTree as ET

ORIGIN = "https://tracemethod.co.uk"
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
# Bounded, manually audited additions: all are public HTTP 200 pages.
PUBLIC = {
    "/simulator-centre/": ("Automotive Diagnostic Simulators | Trace Method",
        "Practise diagnosing engine running faults, starting and charging problems and air conditioning issues in interactive automotive training simulators."),
    "/bay-17/": ("Bay 17 – After Dark | Trace Method",
        "Investigate an unusual rear-lighting fault with interactive circuit diagrams, multimeter, current clamp, component isolation and evidence-led repair verification."),
    "/bay-17-front-rear/": ("Bay 17 – Front & Rear | Trace Method",
        "Explore front and rear vehicle electrics, headlamps, wipers, windows, mirrors and two diagnostic work orders in an interactive simulated training workshop."),
    "/living-vehicle/": ("The Living Vehicle – Experimental Diagnostic Lab | Trace Method",
        "Explore a simulated 12 V diagnostic laboratory with live circuits, thermal behaviour, evidence-led reasoning and repair verification. Experimental training beta; not real-vehicle validated."),
    "/can-network-diagnostic-lab/": ("CAN Bus Network Diagnostic Laboratory | Trace Method",
        "Investigate high-speed CAN communication faults in four interactive training cases. Measure termination, scope waveforms, isolate branches and prove repair."),
    "/bcm-diagnostic-lab/": ("Body Control Module Diagnostic Lab | Trace Method",
        "Learn BCM fault-finding in four interactive cases. Trace body-module feeds, earths, network messages, relay switching and headlamp faults; then prove the repair."),
    "/engine-running-fault-simulator/": ("Engine Running Fault Simulator | Trace Method",
        "Investigate rough idle, misfires and loss of power in three interactive petrol engine training cases. Compare fuel trims, check pressures and verify a repair."),
    "/battery-discharge-simulator/": ("12 V Battery Discharge Simulator | Trace Method",
        "Investigate repeated battery discharge in three interactive 12 V training cases. Check battery condition, charging, sleep current and circuit evidence, then verify a repair."),
    "/starting-charging-simulator/": ("12 V Starting and Charging Simulator | Trace Method",
        "Practise evidence-led 12 V starting, charging and battery circuit fault investigation with an interactive automotive training simulator."),
    "/air-conditioning-simulator/": ("Automotive Air Conditioning Diagnostic Simulator | Trace Method",
        "Explore simulated automotive refrigeration and climate-control fault investigation, test-point measurements and evidence-led diagnosis."),
    "/interactive-instrument-cluster/": ("Interactive Instrument Cluster Simulator | Trace Method",
        "Explore an interactive automotive instrument cluster and simulated ICE, hybrid and electric vehicle warning-light behaviour. Training only."),
    "/dashboard/": ("Interactive Automotive Diagnostic Dashboard | Trace Method",
        "Open the Trace Method automotive diagnostic dashboard for interactive simulators, fault-code reference, inspection, learning and PDF resources."),
    "/vehicle-lookup/": ("UK Vehicle Registration Lookup and Fault Code Reference | Trace Method",
        "Look up available UK vehicle details by registration, confirm the vehicle and check a supplied OBD-II fault code. No scanner connection."),
    "/tools/loaded-voltage-drop-calculator/": (None, None),
    "/tools/parasitic-current-draw-estimator/": (None, None),
    "/reviews.html": (None, None),
}

class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_head = False
        self.in_title = False
        self.titles = []
        self.canonicals = []
        self.descriptions = []
        self.robots = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "head":
            self.in_head = True
        if not self.in_head:
            return
        if tag == "title":
            self.in_title = True
            self.titles.append("")
        if tag == "link" and attrs.get("rel", "").lower() == "canonical":
            self.canonicals.append(attrs.get("href", ""))
        if tag == "meta":
            name = attrs.get("name", "").lower()
            if name == "description":
                self.descriptions.append(attrs.get("content", ""))
            elif name == "robots":
                self.robots.append(attrs.get("content", ""))
    def handle_endtag(self, tag):
        if tag == "head":
            self.in_head = False
        if tag == "title":
            self.in_title = False
    def handle_data(self, text):
        if self.in_head and self.in_title:
            self.titles[-1] += text

def parse_head(html):
    parser = Head()
    parser.feed(html)
    return parser

def route_path(root, route):
    parsed = urlsplit(route)
    if not route.startswith("/") or parsed.query or parsed.fragment or parsed.netloc:
        raise ValueError(f"Unsafe/noncanonical route: {route}")
    path = root / route.lstrip("/")
    return path / "index.html" if route.endswith("/") else path

def adjust_head(html, canonical, title=None, description=None, index=None):
    match = re.search(r"<head\b[^>]*>[\s\S]*?</head>", html, re.I)
    if match is None:
        raise ValueError("Page head not found")
    head = match.group()
    def replace_single(pattern, replacement):
        nonlocal head
        found = list(re.finditer(pattern, head, re.I))
        if len(found) > 1:
            raise ValueError("Duplicate metadata: " + replacement[:100])
        if found:
            head = head[:found[0].start()] + replacement + head[found[0].end():]
        else:
            at = head.lower().rfind("</head>")
            head = head[:at] + replacement + "\n" + head[at:]
    replace_single(r'<link\b(?=[^>]*\brel\s*=\s*["\']canonical["\'])[^>]*>',
                   f'<link rel="canonical" href="{escape(canonical, quote=True)}">')
    if title:
        replace_single(r"<title\b[^>]*>[\s\S]*?</title>",
                       f"<title>{escape(title)}</title>")
    if description:
        replace_single(r'<meta\b(?=[^>]*\bname\s*=\s*["\']description["\'])[^>]*>',
                       f'<meta name="description" content="{escape(description, quote=True)}">')
    if index is not None:
        replace_single(r'<meta\b(?=[^>]*\bname\s*=\s*["\']robots["\'])[^>]*>',
                       '<meta name="robots" content="' + ("index,follow" if index else "noindex,follow") + '">')
    return html[:match.start()] + head + html[match.end():]

def heading_only(html, route):
    # A real accessible heading for the existing visual title; no hidden marketing text.
    if route == "/dashboard/":
        stage = re.search(r'<main class="stage"[^>]*>', html)
        if stage is None:
            raise ValueError("Dashboard stage missing")
        if '<h1 class="tm-accessible-heading">' not in html:
            html = (html[:stage.end()] +
                    '<h1 class="tm-accessible-heading" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Interactive automotive diagnostic dashboard</h1>' +
                    html[stage.end():])
    elif route == "/interactive-instrument-cluster/":
        old = '<div class="brand">TraceMethod Virtual Cockpit</div>'
        new = '<h1 class="brand" style="margin:0">TraceMethod Virtual Cockpit</h1>'
        if old not in html:
            raise ValueError("Existing cockpit heading missing")
        html = html.replace(old, new, 1)
    return html

def write_if_changed(path, original, updated):
    if updated != original:
        path.write_text(updated, encoding="utf-8")

def refresh(root):
    sitemap = root / "sitemap.xml"
    tree = ET.parse(sitemap)
    urlset = tree.getroot()
    if urlset.tag != f"{{{NS}}}urlset":
        raise ValueError("Unexpected sitemap format")
    entries = {}
    for item in urlset.findall(f"{{{NS}}}url"):
        loc = item.findtext(f"{{{NS}}}loc")
        parts = urlsplit(loc or "")
        if parts.scheme != "https" or parts.netloc != "tracemethod.co.uk" or parts.query or parts.fragment:
            raise ValueError(f"Noncanonical URL in existing sitemap: {loc}")
        if loc in entries:
            raise ValueError(f"Duplicate sitemap URL: {loc}")
        entries[loc] = item
    for route in PUBLIC:
        loc = ORIGIN + route
        if loc not in entries:
            item = ET.SubElement(urlset, f"{{{NS}}}url")
            ET.SubElement(item, f"{{{NS}}}loc").text = loc
            entries[loc] = item

    # The homepage's old December 7 timestamp predates its newer product content;
    # omit unsupported lastmod rather than invent a publication date.
    home = entries.get(ORIGIN + "/")
    if home is not None:
        old_lastmod = home.find(f"{{{NS}}}lastmod")
        if old_lastmod is not None:
            home.remove(old_lastmod)

    for loc in entries:
        route = urlsplit(loc).path
        if any(part in route for part in ("/legacy/", "/preview", "uat-preview", "/privacy/", "/website/")):
            raise ValueError(f"Private/retired URL in sitemap: {route}")
        path = route_path(root, route)
        if not path.is_file():
            raise ValueError(f"Sitemap entry does not exist in assembled site: {route}")
        original = path.read_text(encoding="utf-8")
        metadata = parse_head(original)
        title, desc = PUBLIC.get(route, (None, None))
        # Only intentionally index the public generic lookup landing.
        index = True if route == "/vehicle-lookup/" else None
        if metadata.canonicals not in ([], [loc]):
            raise ValueError(f"Existing canonical points elsewhere: {route} {metadata.canonicals}")
        updated = adjust_head(original, loc, title, desc, index)
        updated = heading_only(updated, route)
        parsed = parse_head(updated)
        if parsed.canonicals != [loc]:
            raise ValueError(f"Canonical verification failed: {route}")
        if len(parsed.titles) != 1 or not parsed.titles[0].strip():
            raise ValueError(f"Missing/duplicate title: {route}")
        if len(parsed.descriptions) != 1 or not parsed.descriptions[0].strip():
            raise ValueError(f"Missing/duplicate description: {route}")
        if any("noindex" in value.lower() or "none" == value.lower().strip() for value in parsed.robots):
            raise ValueError(f"Noindex URL in sitemap: {route}")
        write_if_changed(path, original, updated)

    # Keep the inherited /app/ duplicate of the registration form out of the
    # index. Only the canonical, generic public landing is intentionally indexed.
    alias = root / "app/vehicle-lookup/index.html"
    if alias.exists():
        original = alias.read_text(encoding="utf-8")
        write_if_changed(alias, original, adjust_head(original, ORIGIN+"/vehicle-lookup/", index=False))
    # Canonicalise any calculator duplicates copied by the build.
    for route in ("/tools/loaded-voltage-drop-calculator/", "/tools/parasitic-current-draw-estimator/"):
        alias = route_path(root, "/app" + route)
        if alias.exists():
            original = alias.read_text(encoding="utf-8")
            write_if_changed(alias, original, adjust_head(original, ORIGIN + route))

    # No private vehicle identifiers or user-specific result pages are ever
    # included: sitemap entries are the public static routes above only.
    ET.register_namespace("", NS)
    ET.indent(tree, space="  ")
    tree.write(sitemap, encoding="utf-8", xml_declaration=True)
    robots = (root / "robots.txt").read_text(encoding="utf-8")
    if "Sitemap: " + ORIGIN + "/sitemap.xml" not in robots:
        raise ValueError("robots.txt does not advertise canonical sitemap")
    print(f"Verified {len(entries)} crawlable public sitemap URLs with self-canonicals, title and description; {len(PUBLIC)} audited route additions. Private and legacy paths excluded.")

if __name__ == "__main__":
    refresh(Path(sys.argv[1]))
