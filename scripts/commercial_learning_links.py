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
 'guides/no-start-diagnostic-lab/index.html': ('VGenN','Related electrical fault-finding workbook','Starting, Charging & Battery Drain','9.99','Practise battery, cranking and charging investigation with the existing 29-page PDF. This covers related electrical evidence; it is not a complete guide to every no-start cause.','Included in Diagnostic Essentials and Complete Workshop. No need to buy it again if you own either bundle.','diagnostic-essentials'),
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
    content=f'<aside class="tm-learning-resource" id="tm-learning-resource" aria-label="Optional paid learning resources"><p class="tm-kicker">Optional next step · free learning remains available</p><h2>{esc(heading)}</h2><div class="tm-learning-grid"><img src="{cover}" alt="{esc(short)} workbook cover" width="156" height="156" loading="lazy"><div><p><strong>{esc(short)}</strong></p><p>{esc(summary)}</p><div class="tm-actions"><span class="tm-price">£{price}</span><a class="tm-buy" data-analytics="learning-workbook-{pid}" href="{url}" target="_blank" rel="noopener">View paid workbook on Payhip ↗</a></div><p class="tm-note">{esc(overlap)}</p><div class="tm-extra">{links}</div></div></div></aside>'
    source=p.read_text(encoding='utf-8')
    assert 'id="tm-learning-resource"' not in source, path
    # Place below the free tool's content, immediately before its footer (or close of main).
    if '<footer' in source: idx=source.rfind('<footer')
    else: idx=source.lower().rfind('</main>')
    assert idx>=0, path
    end=source.lower().find('</head>')
    assert 0<=end<idx, path
    source=source[:idx]+content+'\n'+source[idx:]
    source=source[:end]+css+'\n'+source[end:]
    p.write_text(source,encoding='utf-8')
    print(path,short,price,url)
# Check no duplicate purchase link on existing battery page and do not introduce unrelated AC or uncompleted products.
battery=(root/'battery-discharge-simulator/index.html').read_text(encoding='utf-8')
assert battery.count('https://payhip.com/b/VGenN')==1,'Battery existing recommendation unexpectedly changed'
ac=(root/'air-conditioning-simulator/index.html').read_text(encoding='utf-8')
assert 'id="tm-learning-resource"' not in ac,'Do not promise an unfinished A/C workbook'
print('Six accurate optional pathways verified against current shop; A/C and original cockpit unchanged.')
