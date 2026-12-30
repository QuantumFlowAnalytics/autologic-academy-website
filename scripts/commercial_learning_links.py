"""Attach optional, verified learning recommendations to completed public tools.
Do not alter simulation logic or promise unavailable products.
"""
import re, json, sys
from pathlib import Path
from html import escape as esc
root=Path(sys.argv[1])
shop=(root/'shop/index.html').read_text(encoding='utf-8')
catalog=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',shop,re.S).group(1))
products={item['item']['offers']['url'].rsplit('/',1)[-1]:item['item'] for item in catalog['itemListElement']}
# Every recommendation is specific to existing verified PDF content.
mappings = {
 'starting-charging-simulator/index.html': ('VGenN','Continue learning: 12 V starting and charging','Starting, Charging & Battery Drain','9.99','Three investigations, cranking-chart exercise and parked-current test record. Extend your free simulator practice with the fillable 29-page PDF.','Included in Diagnostic Essentials and Complete Workshop. No need to buy it again if you own either bundle.','diagnostic-essentials'),
 'guides/no-start-diagnostic-lab/index.html': ('up7dT','Continue learning: evidence-led no-start investigation','Why Won’t My Car Start? – No-Start Investigation','9.99','34-page fillable PDF v1.0, 68 fields and four original investigations: silent no-crank/range permission, petrol cranking/mechanical timing, diesel rail pressure/excess return, and starts/stalls authorisation. Educational practice, not a vehicle-specific repair procedure.','Standalone workbook; not included in Diagnostic Essentials or Complete Workshop. The free guide and simulator remain available without purchase.',''),
 'guides/car-wont-start-battery-fine/index.html': ('up7dT','Continue learning: evidence-led no-start investigation','Why Won’t My Car Start? – No-Start Investigation','9.99','34-page fillable PDF v1.0, 68 fields and four original investigations: silent no-crank/range permission, petrol cranking/mechanical timing, diesel rail pressure/excess return, and starts/stalls authorisation. Educational practice, not a vehicle-specific repair procedure.','Standalone workbook; not included in Diagnostic Essentials or Complete Workshop. The free guide and simulator remain available without purchase.',''),
 'engine-running-fault-simulator/index.html': ('DJ5pZ','Continue learning: advanced fault investigation','Advanced Diagnostic Investigations','14.99','Four complex investigations, including an uphill P0300 example. The 34-page PDF provides selectable test records, comparison exercises and self-assessment; it is not a vehicle-specific repair manual.','Included in Complete Workshop. No need to buy it again if you own that collection.','complete-workshop'),
 'virtual-workshop/index.html': ('RPpLl','Continue learning: electrical evidence','Wiring Fault-Finding','9.99','Three investigations, a labelled circuit, voltage comparison, reusable test record and self-assessment in a 29-page interactive PDF.','Included in Diagnostic Essentials and Complete Workshop. No need to buy it again if you own either bundle.','diagnostic-essentials'),
 'code-reader/index.html': ('ntz83','Continue learning: interpreting diagnostic codes','OBD-II Fault Investigation','9.99','Three case studies (P0171, P0302 and P0420), fuel correction comparison, evidence record and self-assessment in a 28-page interactive PDF. Codes alone are not a diagnosis.','Included in Diagnostic Essentials and Complete Workshop. No need to buy it again if you own either bundle.','diagnostic-essentials'),
 'simulator-centre/index.html': ('sOu0A','Optional professional learning resources','Complete Workshop','29.99','A 123-page PDF collection of five existing workbooks covering wiring, starting/charging, OBD-II, workshop reporting and advanced investigations. This is a workbook collection, not the planned advanced virtual cockpit.','Includes all five individual workbooks and the Diagnostic Essentials subjects. Avoid buying overlapping products.',''),
}
css='<style id="tm-learning-resource-style">.tm-learning-resource{box-sizing:border-box;width:min(calc(100% - 32px),960px);margin:24px auto;padding:20px;background:#102531;color:#f1f7fa;border:1px solid #31576d;border-radius:14px;font:16px/1.5 system-ui,sans-serif;text-align:left;display:block}.tm-learning-resource *{box-sizing:border-box}.tm-learning-resource h2{color:#f1f7fa;font:800 clamp(20px,3vw,27px)/1.18 system-ui,sans-serif;margin:0 0 10px}.tm-learning-resource .tm-kicker{color:#8aeaff!important;text-transform:uppercase;letter-spacing:.08em;font-size:11px;font-weight:800;margin:0 0 8px}.tm-learning-resource .tm-learning-grid{display:grid;grid-template-columns:156px minmax(0,1fr);gap:18px;align-items:start}.tm-learning-resource img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;border-radius:9px;border:1px solid #31576d}.tm-learning-resource p{font-size:15px;color:#d2e2ea!important;margin:6px 0 12px;max-width:none}.tm-learning-resource .tm-price{color:white;font-size:22px;font-weight:850}.tm-learning-resource .tm-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:12px 0}.tm-learning-resource .tm-buy{display:inline-flex;min-height:44px;align-items:center;background:#50d8ea;color:#07131d!important;border-radius:8px;padding:9px 13px;text-decoration:none!important;font-weight:800}.tm-learning-resource a{color:#8aeaff!important}.tm-learning-resource .tm-buy:focus-visible,.tm-learning-resource a:focus-visible{outline:3px solid white;outline-offset:3px}.tm-learning-resource .tm-note{font-size:13px;color:#c0d3dc!important;border-top:1px solid #31576d;padding-top:11px;margin:12px 0 0}.tm-learning-resource .tm-extra{display:flex;flex-wrap:wrap;gap:9px 16px;margin:9px 0 0;font-size:14px}@media(max-width:560px){.tm-learning-resource{width:calc(100% - 24px);padding:15px}.tm-learning-resource .tm-learning-grid{grid-template-columns:minmax(0,1fr);gap:12px}.tm-learning-resource img{max-width:146px}.tm-learning-resource .tm-buy{width:100%;justify-content:center}}</style>'
for path,(pid,heading,short,price,summary,overlap,bundle) in mappings.items():
    p=root/path
    assert p.is_file(),path
    product=products[pid]
    assert product['name']=='Trace Method Academy | '+short, (pid,product['name'],short)
    assert product['offers']['priceCurrency']=='GBP' and product['offers']['price']==price
    cover='/assets/product-covers/'+pid+'.webp'
    assert product['image']=='https://tracemethod.co.uk'+cover and (root/cover.lstrip('/')).is_file(),cover
    url=product['offers']['url']; detail=product['url'].replace('https://tracemethod.co.uk','')
    assert url=='https://payhip.com/b/'+pid and detail.startswith('/shop/#')
    links=f'<a href="{esc(detail)}">Workbook details</a> <a href="/shop/#free-sample">Try the free Dim Headlamp sample (wiring)</a>'
    if bundle: links+=f' <a href="/shop/#{esc(bundle)}">Compare bundle</a>'
    if pid=='up7dT': links+=' <a href="/shop/#starting-charging">Related Starting, Charging &amp; Battery Drain workbook (£9.99 separately; included in current bundles)</a>'
    content=f'<aside class="tm-learning-resource" id="tm-learning-resource" aria-label="Optional paid learning resources"><p class="tm-kicker">Optional next step · free learning remains available</p><h2>{esc(heading)}</h2><div class="tm-learning-grid"><img src="{cover}" alt="{esc(short)} workbook cover" width="156" height="156" loading="lazy"><div><p><strong>{esc(short)}</strong></p><p>{esc(summary)}</p><div class="tm-actions"><span class="tm-price">£{price}</span><a class="tm-buy" data-analytics="learning-workbook-{pid}" href="{url}" target="_blank" rel="noopener">View paid workbook on Payhip ↗</a></div><p class="tm-note">{esc(overlap)}</p><div class="tm-extra">{links}</div></div></div></aside>'
    source=p.read_text(encoding='utf-8')
    assert 'id="tm-learning-resource"' not in source, path
    if path=='guides/car-wont-start-battery-fine/index.html':
        # Replace the existing optional workbook panel in place. Never duplicate
        # the offer or touch the free article, FAQs or free diagnostic controls.
        panels=list(re.finditer(r'<section class="panel"><p class="eyebrow">Optional deeper learning</p>.*?</section>',source,re.S))
        assert len(panels)==1, ('Expected exactly one old optional guide panel',path)
        panel=panels[0]; old=panel.group()
        assert 'Starting, Charging &amp; Battery Drain workbook' in old and 'https://tracemethod.co.uk/shop/#starting-charging' in old,path
        idx=panel.start()
        source=source[:idx]+content+source[panel.end():]
        assert 'Optional deeper learning</p><h2 style="margin-top:0">Starting, Charging' not in source,path
    else:
        # Place below the free tool's content, immediately before its footer (or close of main).
        if '<footer' in source: idx=source.rfind('<footer')
        else: idx=source.lower().rfind('</main>')
        assert idx>=0, path
        source=source[:idx]+content+'\n'+source[idx:]
    end=source.lower().find('</head>')
    assert 0<=end<idx, path
    source=source[:end]+css+'\n'+source[end:]
    p.write_text(source,encoding='utf-8')
    print(path,short,price,url)
# Check no duplicate purchase link on existing battery page and do not introduce unrelated AC or uncompleted products.
battery=(root/'battery-discharge-simulator/index.html').read_text(encoding='utf-8')
assert battery.count('https://payhip.com/b/VGenN')==1,'Battery existing recommendation unexpectedly changed'
ac=(root/'air-conditioning-simulator/index.html').read_text(encoding='utf-8')
assert 'id="tm-learning-resource"' not in ac,'Do not promise an unfinished A/C workbook'
print('Seven accurate optional pathways verified against current shop; A/C and original cockpit unchanged.')

# Make the proven no-start pathway visible to visitors arriving on the homepage.
# Preserve the original hero, product pricing, navigation and simulator logic.
home=root/'index.html'
s=home.read_text(encoding='utf-8')
focus='tm-no-start-focus'
assert f'id="{focus}"' not in s
offer=re.search(r'<p class="hero-offer-note">[^<]*</p>',s)
assert offer and len(re.findall(r'<p class="hero-offer-note">[^<]*</p>',s))==1
for route in ('guides/car-wont-start-battery-fine','guides/no-start-diagnostic-lab'):
    assert (root/route/'index.html').is_file(),route
callout=('<aside id="tm-no-start-focus" aria-label="Free no-start diagnostic help">'
         '<strong>Car won’t start?</strong> '
         '<span>Understand the symptoms before replacing parts.</span>'
         '<div><a href="/guides/car-wont-start-battery-fine/" data-analytics="homepage_no_start_guide">Read the free guide →</a>'
         '<a href="/guides/no-start-diagnostic-lab/" data-analytics="homepage_no_start_lab">Try the free diagnostic lab →</a></div>'
         '</aside>')
style=('<style id="tm-no-start-focus-style">'
       '#tm-no-start-focus{box-sizing:border-box;margin:14px 0 0;padding:12px 15px;max-width:100%;'
       'border:1px solid #2e6276;border-left:3px solid #67dff4;border-radius:9px;'
       'background:#102531;color:#f1f7fa;font:15px/1.55 system-ui,sans-serif;text-align:left;width:100%;min-width:0;overflow-wrap:anywhere}'
       '#tm-no-start-focus strong{color:#fff;font-size:17px}'
       '#tm-no-start-focus span{color:#d2e5ef}'
       '#tm-no-start-focus div{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:4px;min-width:0}'
       '#tm-no-start-focus a{color:#84eaff;font-weight:650;text-decoration:underline;text-underline-offset:3px;'
       'display:inline-flex;align-items:center;min-height:44px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}'
       '#tm-no-start-focus a:focus-visible{outline:2px solid #fff;outline-offset:3px}'
       '@media(max-width:850px){.hero-copy-block{min-width:0}}'
       '@media(max-width:480px){#tm-no-start-focus{font-size:14px;padding:10px 12px}'
       '#tm-no-start-focus div{gap:0 12px}}'
       '@media(max-width:430px){.document-stack .doc-four{transform:translate(26px,16px) rotate(10deg)}}'
       '</style>')
s=s[:offer.end()]+callout+s[offer.end():]
assert s.count('</head>')==1
s=s.replace('</head>',style+'\n</head>',1)
assert s.count(f'id="{focus}"')==1
home.write_text(s,encoding='utf-8')
print('Homepage no-start guidance links verified; existing hero and shop preserved.')
