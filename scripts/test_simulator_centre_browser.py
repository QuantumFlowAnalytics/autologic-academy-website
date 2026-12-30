from playwright.sync_api import sync_playwright
from pathlib import Path
import urllib.request, time
base = 'http://127.0.0.1:8765'
for _ in range(20):
    try:
        urllib.request.urlopen(base, timeout=1).close()
        break
    except Exception:
        time.sleep(.5)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(390,844),(1440,900)]:
        page = browser.new_page(viewport={'width':width,'height':height})
        page.goto(base + '/', wait_until='domcontentloaded')
        # The homepage campaign adds only an optional free learning entry point.
        assert page.locator('#tm-no-start-focus').count()==1
        assert page.locator('.hero-free').count()==1 and page.locator('.hero-toolkit').count()==1
        for route,label in [('/guides/car-wont-start-battery-fine/','car won'),('/guides/no-start-diagnostic-lab/','no-start diagnostic lab')]:
            page.goto(base+'/',wait_until='domcontentloaded')
            reject=page.locator('#al-consent-reject')
            if reject.is_visible():
                reject.click()
            cta=page.locator('#tm-no-start-focus a[href="'+route+'"]')
            assert cta.is_visible() and cta.bounding_box()['height'] >= 44, (route,width)
            overflow=page.evaluate("""() => ({width:innerWidth, scroll:document.documentElement.scrollWidth,
                elements:[...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right>innerWidth+1 && el.getBoundingClientRect().width>0).map(el=>({tag:el.tagName,id:el.id,cls:String(el.className).slice(0,100),rect:el.getBoundingClientRect().right})).slice(0,12)})""")
            assert overflow['scroll']<=width+1, overflow
            cta.click()
            page.wait_for_url(base+route)
            assert label in page.locator('h1').first.inner_text().lower(), route
            assert page.locator('#tm-learning-resource .tm-buy').get_attribute('href')=='https://payhip.com/b/up7dT'
        print('Homepage no-start links and verified workbook pathway passed',width)
        page.goto(base+'/',wait_until='domcontentloaded')
        if page.locator('.menu-toggle').is_visible():
            page.locator('.menu-toggle').click()
        page.locator('#main-nav summary').filter(has_text='Diagnostic Tools').click()
        page.locator('#main-nav details[open] a[href="/simulator-centre/"]').click()
        page.wait_for_url('**/simulator-centre/')
        assert page.locator('h1').inner_text() == 'Simulator Centre'
        assert page.locator('main .card .sim-preview:not(.sim-planned) img').count() == 13
        assert page.locator('main .card .sim-planned img').count() == 4
        assert page.locator('main .card .sim-banner h3').count() == 17
        assert page.locator('main .summary .stat strong').all_text_contents() == ['3','10','4']
        assert page.locator('section[aria-labelledby="development"] .card').count() == 10
        planned_columns=page.locator('section[aria-labelledby="planned"] .grid').evaluate('el=>getComputedStyle(el).gridTemplateColumns.split(" ").length')
        assert planned_columns == (1 if width <= 560 else 2), planned_columns

        assert page.evaluate('''() => [...document.querySelectorAll('main .card')].every(c => {
            const banner=c.querySelector('.sim-banner'), image=c.querySelector('.sim-preview');
            return banner && image && Math.abs(banner.getBoundingClientRect().width-image.getBoundingClientRect().width)<2;
        })''')

        for visual in page.locator('main .card .sim-preview img').all():
            visual.scroll_into_view_if_needed()
            page.wait_for_function('(el) => el.complete && el.naturalWidth === 1200 && el.naturalHeight === 800', arg=visual.element_handle())

        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        for module in ('starting-charging-simulator','air-conditioning-simulator','engine-running-fault-simulator','battery-discharge-simulator','bcm-diagnostic-lab','can-network-diagnostic-lab'):
            page.locator('main a[href="/'+module+'/"]').click()
            page.wait_for_url('**/'+module+'/')
            assert page.locator('body').inner_text().strip()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), module
            page.goto(base+'/simulator-centre/')
        import sys
        sys.path.insert(0, '../v4/scripts')
        from test_bcm_browser import check_bcm
        check_bcm(page, base)
        from test_can_browser import check_can
        check_can(page, base)
        from test_bay17_browser import check_bay17
        check_bay17(page, base)
        from test_bay17_dual_browser import check_dual
        check_dual(page, base)
        # The Living Vehicle public beta preserves the original bench and its model.
        page.goto(base+'/simulator-centre/')
        page.locator('main a[href="/living-vehicle/"]').click()
        page.wait_for_url('**/living-vehicle/')
        assert page.locator('h1').inner_text() == 'The Living Vehicle'
        assert 'Not validated on real vehicles' in page.locator('#tm-experimental').inner_text()
        assert page.locator('#telemetry .tile').count() >= 3
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        before = page.locator('#lights').get_attribute('aria-pressed')
        page.locator('#lights').click()
        assert page.locator('#lights').get_attribute('aria-pressed') != before
        page.locator('#capture').click()
        assert page.locator('#history').inner_text().strip()
        page.locator('#evidenceNav').click()
        assert page.locator('#evidence').is_visible()
        assert page.locator('#fixtures button').count() >= 5
        page.locator('#examinerNav').click()
        assert page.locator('#caseChoice option').count() == 9
        page.locator('#tm-experimental a').click()
        page.wait_for_url('**/simulator-centre/')
        assert page.locator('main a[href="/interactive-instrument-cluster/"]').count()==1
        # Verify the optional recommendations without altering free simulation entry points.
        for route,pid,price in [
            ('/starting-charging-simulator/','VGenN','£9.99'),
            ('/guides/no-start-diagnostic-lab/','up7dT','£9.99'),
            ('/guides/car-wont-start-battery-fine/','up7dT','£9.99'),
            ('/engine-running-fault-simulator/','DJ5pZ','£14.99'),
            ('/virtual-workshop/','RPpLl','£9.99'),
            ('/code-reader/','ntz83','£9.99'),
            ('/simulator-centre/','sOu0A','£29.99'),
        ]:
            page.goto(base+route,wait_until='domcontentloaded')
            offer=page.locator('#tm-learning-resource')
            assert offer.count()==1, route
            assert offer.locator('.tm-price').inner_text()==price, route
            assert offer.locator('.tm-buy').get_attribute('href')=='https://payhip.com/b/'+pid, route
            assert offer.locator('.tm-buy').get_attribute('data-analytics')=='learning-workbook-'+pid, route
            assert offer.locator('a[href="/shop/#free-sample"]').count()==1, route
            offer.scroll_into_view_if_needed()
            page.wait_for_function("document.querySelector('#tm-learning-resource img').complete && document.querySelector('#tm-learning-resource img').naturalWidth > 0")
            assert offer.locator('.tm-buy').is_visible() and offer.locator('.tm-buy').bounding_box()['height']>=44, route
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), route
        for route in ('/air-conditioning-simulator/','/interactive-instrument-cluster/'):
            page.goto(base+route,wait_until='domcontentloaded')
            assert page.locator('#tm-learning-resource').count()==0, route
        page.goto(base+'/battery-discharge-simulator/',wait_until='domcontentloaded')
        assert page.locator('a[href="https://payhip.com/b/VGenN"]').count()==1
        print('Six optional verified product journeys, covers, no duplicate battery CTA and no unrelated paid promises passed',width)
        page.goto(base+'/',wait_until='domcontentloaded')
        if page.locator('.menu-toggle').is_visible(): page.locator('.menu-toggle').click()
        page.get_by_text('Simulators',exact=True).click()
        engine_link = page.locator('#simulator-menu a[href="/engine-running-fault-simulator/"]')
        assert engine_link.is_visible() and engine_link.bounding_box()['height'] >= 44
        engine_link.click()
        page.wait_for_url(base+'/engine-running-fault-simulator/')
        assert page.locator('h1').inner_text() == 'Engine running fault simulator'
        assert page.locator('#cases button').count() == 3
        assert page.locator('link[rel="canonical"]').get_attribute('href') == 'https://tracemethod.co.uk/engine-running-fault-simulator/'
        page.get_by_role('button',name='P0300 guide').click()
        page.wait_for_function("document.querySelector('dialog img')?.naturalWidth > 0")
        page.get_by_role('button',name='Close',exact=True).click()
        def press(label):
            page.get_by_role('button', name=label, exact=True).click(timeout=5000)
        for case, baseline, tests, diagnosis, repair in [
            (0, 'Record 2,500 rpm', ['Smoke-test intake', 'Temporarily seal visible split'], 'Split intake hose after the airflow meter', 'Replace the split intake hose'),
            (1, 'Record under load', ['Exchange coils 2 and 3', 'Record exchanged coils under load'], 'Faulty ignition coil originally on cylinder 2', 'Replace the proven faulty coil'),
            (2, 'Record under load', ['Measure across fuel filter'], 'Restricted fuel filter', 'Replace the restricted filter')
        ]:
            page.locator('#cases button').nth(case).click()
            for label in ['Read fault memory','Record warm idle',baseline,'3 Prove',diagnosis,'Check diagnosis']:
                press(label)
            assert 'does not yet isolate' in page.locator('#feedback').inner_text()
            for label in ['2 Test', *tests, 'Assess evidence', diagnosis, 'Check diagnosis', repair, 'Retest warm idle', 'Retest under load']:
                press(label)
            assert 'Verified.' in page.locator('#feedback').inner_text()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            press('View report')
            assert 'Verified in simulation' in page.locator('dialog pre').inner_text()
            press('Close')
        page.get_by_role('link',name='Simulator Centre',exact=True).click()
        page.wait_for_url(base+'/simulator-centre/')
        print('Simulators dropdown, Engine Running Fault Simulator, P0300 guide, three diagnoses, repairs, reports and return route passed',width)
        # Synthetic browser transport fixture only. The actual provider was verified independently.
        endpoint='https://tracemethod-vehicle-data-review.autologic-academy.workers.dev/api/vehicle-lookup'
        seen=[]
        def mock_lookup(route):
            if route.request.method=='OPTIONS':
                route.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'})
                return
            seen.append(route.request.post_data_json)
            route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'vehicle':{'registration':'TEST123','source':'GetFreeCarCheck','make':'QA MAKE','model':'QA MODEL','year':2020,'yearBasis':'manufacture','engineCc':1234,'fuel':'Petrol','mot':{'status':'valid','expiry':'2027-06-01'},'checkedAt':'2026-12-28T21:00:00Z'}})
        page.route(endpoint,mock_lookup)
        page.goto(base+'/',wait_until='domcontentloaded')
        if page.locator('.menu-toggle').is_visible(): page.locator('.menu-toggle').click()
        page.locator('#main-nav summary').filter(has_text='Diagnostic Tools').click()
        page.locator('#main-nav a[href="/vehicle-lookup/"]').click()
        page.wait_for_url('**/vehicle-lookup/')
        assert page.locator('h1').inner_text()=='Vehicle Registration Lookup'
        page.locator('#al-reg').fill('TEST123')
        assert page.locator('#al-find').is_enabled()
        page.locator('#al-find').click()
        page.wait_for_function("document.querySelector('#al-make').value === 'QA MAKE'")
        assert seen==[{'registration':'TEST123'}]
        assert page.locator('#al-model').input_value()=='QA MODEL'
        assert page.url == base+'/vehicle-lookup/'
        assert 'TEST123' not in page.url
        assert page.evaluate("()=>[...document.links].every(link=>!link.href.includes('TEST123'))")
        assert page.locator('meta[name="robots"]').get_attribute('content')=='index,follow'
        assert page.locator('link[rel="canonical"]').get_attribute('href')=='https://tracemethod.co.uk/vehicle-lookup/'
        assert page.locator('#al-engine').input_value()=='1234 cc (capacity)'
        assert '2027-06-01' in page.locator('#al-mot-info').inner_text()
        page.locator('#al-save').click()
        assert 'Vehicle record saved' in page.locator('#al-vstatus').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        page.goto(base+'/code-reader/',wait_until='domcontentloaded')
        assert page.locator('#al-reg').input_value()=='TEST123'
        assert page.locator('#al-find').is_enabled()
        if 'review/vehicle-diagnosis-preview' == '${{ github.head_ref }}':
            # Actual assembled site; synthetic transport only, never a real vehicle finding.
            page.goto(base+'/vehicle-lookup/',wait_until='domcontentloaded')
            # The user can now analyse directly from the integrated vehicle panel.
            assert page.locator('.al-vehicle-context #code').count()==1
            assert page.locator('.al-vehicle-context .trace-submit').count()==1
            assert page.locator('#al-advanced-evidence').get_attribute('open') is None
            assert page.locator('#al-reg').input_value()=='TEST123'
            page.wait_for_function("document.querySelector('#diagnosis-context').textContent.includes('QA MAKE')")
            page.locator('#code').fill('P0299-00')
            page.locator('input[name="origin"][value="scanner"]').check()
            page.locator('#al-advanced-evidence > summary').click()
            page.locator('#observation-module').fill('QA engine module')
            page.locator('#observation-status').select_option('Pending')
            page.locator('#observation-symptoms').fill('QA observation fixture')
            page.locator('.trace-submit').click()
            page.wait_for_url(base+'/app/')
            page.locator('#trace-diagnostic-context').wait_for()
            page.wait_for_function("document.activeElement===document.querySelector('#detail h2')")
            assert page.locator('#al-result-vehicle-editor').get_attribute('open') is None
            assert page.locator('#detail h2').is_in_viewport() if hasattr(page.locator('#detail h2'),'is_in_viewport') else page.evaluate("document.querySelector('#detail h2').getBoundingClientRect().bottom>0 && document.querySelector('#detail h2').getBoundingClientRect().top<innerHeight")
            content=page.locator('#trace-diagnostic-context').inner_text()
            assert 'QA MAKE' in content and 'P0299-00' in content and 'Customer-reported scanner reading' in content
            assert 'QA engine module' in content and 'Pending' in content and 'QA observation fixture' in content
            assert 'general reference only' in content and 'No exact manufacturer procedure' in content
            assert 'What to collect next' in content and 'TEST123' not in page.url
            assert page.locator('#detail details').count()==1
            assert page.locator('#detail details').get_attribute('open') is None
            assert 'not verified specifications' in page.locator('#detail details summary').inner_text()
            record=page.evaluate("window.AutoLogicVehicleContext.get()")
            assert len(record['diagnostic_session']['scan_observations'])==1
            assert record['diagnostic_session']['scan_observations'][0]['raw']=='P0299-00'
            assert record['diagnostic_session']['fault_codes']==['P0299']
            assert seen==[{'registration':'TEST123'}]
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            page.goto(base+'/code-reader/',wait_until='domcontentloaded')
            assert page.locator('.al-vehicle-context #code').count()==1 and page.locator('#code').count()==1
            assert page.locator('.al-vehicle-context .trace-submit').count()==1
            page.locator('#code').fill('P0300')
            page.locator('.trace-submit').click()
            page.wait_for_url(base+'/app/')
            page.locator('#trace-diagnostic-context').wait_for()
            assert 'Reference search only' in page.locator('#trace-diagnostic-context').inner_text()
            record=page.evaluate("window.AutoLogicVehicleContext.get()")
            assert record['diagnostic_session']['fault_codes']==['P0299']
            assert record['diagnostic_session']['search_history']==['P0300']
            assert page.locator('#al-result-vehicle-editor').get_attribute('open') is None
            page.locator('#al-result-vehicle-editor > summary').click()
            page.locator('#al-engine-code').fill('QA variant change')
            page.locator('#al-save').click()
            assert page.evaluate("window.AutoLogicVehicleContext.get().diagnostic_session.fault_codes.length")==0
            assert page.evaluate("sessionStorage.getItem('tracemethod.diagnostic-handoff.v1')") is None
            page.goto(base+'/code-reader/',wait_until='domcontentloaded')
            page.locator('#without-vehicle').check()
            page.locator('#code').fill('U0100')
            page.locator('.trace-submit').click()
            page.wait_for_url(base+'/app/')
            page.locator('#trace-diagnostic-context').wait_for()
            assert 'No vehicle selected' in page.locator('#trace-diagnostic-context').inner_text()
            assert 'QA MAKE' not in page.locator('#trace-diagnostic-context').inner_text()
            assert seen==[{'registration':'TEST123'}]
            print('One-panel diagnosis, direct results and heading focus, scanner evidence, variant invalidation, generic fallback and no duplicate provider request passed',width)

        page.goto(base+'/',wait_until='domcontentloaded')
        page.locator('a.hero-toolkit[href="/shop/"]').click()
        page.wait_for_url(base+'/shop/')
        assert page.locator('.product').count()==13
        assert page.locator('.product a[href^="https://payhip.com/b/"]').count()==13
        owner=page.locator('#car-owner-toolkit')
        assert owner.locator('h3').inner_text()=='The Car Owner’s Money-Saving Toolkit'
        assert owner.locator('.price').inner_text()=='£9.99'
        assert owner.locator('a').get_attribute('href')=='https://payhip.com/b/ETX1t'
        assert '12-page fillable PDF with 92 fields' in owner.inner_text()
        assert 'offline interactive HTML toolkit' in owner.inner_text()
        owner.scroll_into_view_if_needed()
        page.wait_for_function("document.querySelector('#car-owner-toolkit img').complete && document.querySelector('#car-owner-toolkit img').naturalWidth===880 && document.querySelector('#car-owner-toolkit img').naturalHeight===880")
        assert page.locator('#complete-workshop .price').inner_text()=='£29.99'
        assert page.locator('#diagnostic-essentials .price').inner_text()=='£19.99'
        assert page.locator('#free-sample .price').inner_text()=='Free'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        page.goto(base+'/dashboard/',wait_until='domcontentloaded')
        assert page.locator('.hotspot').count()==12
        assert page.locator('h1.tm-accessible-heading').inner_text()=='Interactive automotive diagnostic dashboard'
        assert page.locator('link[rel="canonical"]').get_attribute('href')=='https://tracemethod.co.uk/dashboard/'
        assert page.locator('.hotspot[aria-label="Open Professional Resources"]').get_attribute('href')=='/shop/'
        assert page.locator('.hotspot[aria-label="Toolkit Downloads"]').get_attribute('href')=='/shop/#complete-workshop'
        page.locator('.hotspot[aria-label="Open Professional Resources"]').click()
        page.wait_for_url(base+'/shop/')
        page.goto(base+'/dashboard/',wait_until='domcontentloaded')

        page.wait_for_function("document.querySelector('.artwork').complete && document.querySelector('.artwork').naturalWidth===1344")
        assert page.locator('.artwork').get_attribute('src').startswith('data:image/svg+xml;base64,')
        assert page.evaluate("()=>{const svg=atob(document.querySelector('.artwork').src.split(',')[1]);return svg.includes('tm-artwork-without-legacy-header') && svg.includes('Trace ') && svg.includes('Method</tspan>') && svg.includes('AUTOMOTIVE DIAGNOSTICS ACADEMY') && svg.includes('STOP GUESSING. START DIAGNOSING.');}")
        assert not page.get_by_text('AutoLogic Academy',exact=False).count()

        assert page.locator('.tm-sim-caption').inner_text().startswith('Simulator Centre')
        for tile,route,label in [('simulator','/simulator-centre/','Open Simulator Centre'),('vehicle','/vehicle-lookup/','Vehicle Lookup & Diagnosis')]:
            tile_link=page.locator(f'.hotspot[data-tm-tile="{tile}"]')
            assert tile_link.get_attribute('href')==route and tile_link.get_attribute('aria-label')==label
            assert tile_link.is_visible()
            pos=tile_link.bounding_box()
            assert pos and pos['width']>0 and pos['height']>0
            assert page.evaluate("([x,y,t])=>document.elementFromPoint(x,y).closest('a')?.dataset.tmTile===t",[pos['x']+pos['width']/2,pos['y']+pos['height']/2,tile])
            # Actual coordinate click, rather than clicking hidden markup.
            page.mouse.click(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
            page.wait_for_url(base+route)
            page.goto(base+'/dashboard/',wait_until='domcontentloaded')
        assert page.locator('a.hotspot[aria-label="EV and Hybrid Diagnostics"]').get_attribute('href')=='https://tracemethod.co.uk/electric-vehicle-diagnostics/'
        assert page.locator('a.hotspot[aria-label="Open Inspection and Testing"]').get_attribute('href')=='https://tracemethod.co.uk/technical-procedures/'
        if width==390:
            for route in ['/simulator-centre/','/vehicle-lookup/']:
                shortcut=page.locator(f'.tm-dashboard-mobile-links a[href="{route}"]')
                assert shortcut.is_visible() and shortcut.bounding_box()['height']>=44
                shortcut.click()
                page.wait_for_url(base+route)
                page.goto(base+'/dashboard/',wait_until='domcontentloaded')
        else:
            assert not page.locator('.tm-dashboard-mobile-links').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        page.goto(base+'/dashboard/legacy/',wait_until='domcontentloaded')
        page.wait_for_url(base+'/dashboard/')
        assert page.locator('.artwork').get_attribute('src').startswith('data:image/svg+xml;base64,')
        print('Existing dashboard: clipped Trace Method brand, legacy redirect, 12 original hotspots, physical clicks on two new tile targets, responsive touch shortcuts and unchanged EV/Inspection links passed',width)
        page.close()
    browser.close()
print('Desktop and mobile: Simulator Centre, registration lookup mock transport, session transfer, dashboard link verified. Live provider authentication and data retrieval were separately tested.')
