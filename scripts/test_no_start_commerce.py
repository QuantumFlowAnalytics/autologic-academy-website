"""Review-only browser checks for the standalone no-start workbook and free pathways."""
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')
title = 'Why Won’t My Car Start? – No-Start Investigation'
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(390, 844), (1440, 900)]:
        page = browser.new_page(viewport={'width': width, 'height': height})
        page.goto(base+'/shop/', wait_until='domcontentloaded')
        assert page.locator('.product').count()==10
        nostart=page.locator('#no-start-investigation')
        assert nostart.locator('h3').inner_text()==title
        assert nostart.locator('.price').inner_text()=='£9.99'
        assert nostart.locator('a.btn').get_attribute('href')=='https://payhip.com/b/up7dT'
        assert '34-page fillable PDF v1.0 with 68 fields and four original cases' in nostart.inner_text()
        assert 'not included in Diagnostic Essentials or Complete Workshop' in nostart.inner_text()
        nostart.scroll_into_view_if_needed()
        page.wait_for_function("document.querySelector('#no-start-investigation img').complete && document.querySelector('#no-start-investigation img').naturalWidth===880 && document.querySelector('#no-start-investigation img').naturalHeight===880")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        for route in ['/guides/no-start-diagnostic-lab/', '/guides/car-wont-start-battery-fine/']:
            page.goto(base+route, wait_until='domcontentloaded')
            offer=page.locator('#tm-learning-resource')
            assert offer.count()==1, route
            assert offer.locator('a.tm-buy[href="https://payhip.com/b/up7dT"]').count()==1, route
            assert offer.locator('a[href="/shop/#starting-charging"]').count()==1, route
            assert offer.locator('a[href="/shop/#free-sample"]').count()==1, route
            assert 'not included in Diagnostic Essentials or Complete Workshop' in offer.inner_text(), route
            assert page.locator('a[href="https://payhip.com/b/up7dT"]').count()==1, route
            if route=='/guides/car-wont-start-battery-fine/':
                assert page.locator('h1').inner_text()=="Car won't start but the battery is fine?"
                assert page.locator('a[href="/guides/no-start-diagnostic-lab/"]').count()>=1
                assert page.locator('details').count()>0
                assert page.get_by_role('heading',name='Starting, Charging & Battery Drain workbook').count()==0
            else:
                assert page.locator('h1').inner_text()=='No-Start Diagnostic Lab'
                assert page.locator('#training').count()==1 and page.locator('#consumer').count()==1 and page.locator('#submit').count()==1 and page.locator('#reset').count()==1
            offer.scroll_into_view_if_needed()
            assert offer.locator('.tm-buy').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), route
        page.close()
        print('Verified no-start product and distinct free learning pathways with approved square cover:', width)
    browser.close()
