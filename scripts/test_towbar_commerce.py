"""Verify the approved towbar storefront and original products on review builds."""
import os, sys
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')
products = {
    'towbar-7-pin': ('Rf2wF', '7.99', '7-Pin Towbar Electrics – Professional Installation & Fault-Finding Guide', '20-page interactive PDF v1.1 with 60 fillable fields'),
    'towbar-13-pin': ('FIn0l','8.99','13-Pin Towbar Electrics – Professional Installation & Fault-Finding Guide','20-page interactive PDF v1.1 with 60 fillable fields'),
    'towbar-collection': ('WCqKm','14.99','Towbar Electrics Collection – 7 & 13-Pin Professional Guides','40 pages and 120 fillable fields')
}
existing = {'RPpLl','TtOYs','VGenN','PHrEQ','DJ5pZ','ntz83','sOu0A','49JSb','ETX1t','up7dT'}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE") or None)
    for width,height in [(390,844),(1440,900)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        # No real external requests or GA events are sent while testing.
        page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base+'/') else route.abort())
        page.goto(base+'/shop/',wait_until='domcontentloaded')
        assert page.locator('.product').count()==13
        links=page.locator('.product a[href^="https://payhip.com/b/"]').evaluate_all('els => els.map(a => a.href.split("/").pop())')
        assert len(links)==13 and set(links)==existing|{v[0] for v in products.values()}
        section=page.locator('#towbar-electrics')
        assert section.locator('.product').count()==3
        assert section.locator('a[href="https://youtube.com/shorts/vwdMqpDZf2Q"]').count()==1
        for slug,(pid,price,title,detail) in products.items():
            card=section.locator('#'+slug);card.scroll_into_view_if_needed()
            assert card.locator('h3').inner_text()==title
            assert card.locator('.price').inner_text()=='£'+price
            assert detail in card.locator('p').inner_text()
            link=card.locator('a.btn')
            assert link.get_attribute('href')=='https://payhip.com/b/'+pid
            assert link.get_attribute('data-analytics')=='shop-product-'+slug
            assert link.bounding_box()['height']>=44 and link.is_visible()
            page.wait_for_function(f'document.querySelector("#{slug} img").complete && document.querySelector("#{slug} img").naturalWidth===880 && document.querySelector("#{slug} img").naturalHeight===880')
        assert 'Save £1.99' in section.inner_text() and 'separate from Diagnostic Essentials and Complete Workshop' in section.inner_text()
        assert not page.locator('a[href$=".pdf"],a[href$=".zip"]').count()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        page.close()
        print(f'All 13 products, 3 towbar offers, images, metadata, touch targets, learning video and layout verified at {width}px')
    browser.close()
