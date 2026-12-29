from playwright.sync_api import sync_playwright
import sys

base = sys.argv[1].rstrip('/')
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(390, 844), (1440, 900)]:
        page = browser.new_page(viewport={'width': width, 'height': height})
        page.goto(base + '/', wait_until='domcontentloaded')
        if page.get_by_role('button', name='Reject', exact=True).count():
            page.get_by_role('button', name='Reject', exact=True).click()
        if page.locator('.menu-toggle').is_visible():
            page.locator('.menu-toggle').click()
        page.locator('#simulator-menu > summary').click()
        link = page.locator('#simulator-menu a[href="/battery-discharge-simulator/"]')
        assert link.is_visible() and link.bounding_box()['height'] >= 44
        link.click()
        page.wait_for_url('**/battery-discharge-simulator/')
        assert page.locator('h1').inner_text() == 'Battery discharge investigation'
        assert page.locator('.case-button').count() == 3
        assert page.locator('link[rel="canonical"]').get_attribute('href') == 'https://tracemethod.co.uk/battery-discharge-simulator/'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

        for index, cause in enumerate(['tailgate', 'camera', 'battery']):
            page.locator('.case-button').nth(index).click()
            for name in ['Assess battery condition after correct charge', 'Check charging behaviour against this case pack']:
                page.locator('#stageContent').get_by_role('button', name=name).click()
            page.locator('#stageContent').get_by_role('button', name='Continue to sleep-current measurement').click()
            page.locator('#stageContent').get_by_role('button', name='Measure current after the case interval').click()
            expected = ['118 mA', '24 mA', '19 mA'][index]
            assert expected in page.locator('#currentValue').inner_text()
            page.locator('#stageContent').get_by_role('button', name='Trace the current path').click()
            branch_name = ['Trace branch current and inspect relevant state data',
                           'Log a 60 minute trace and isolate accessory',
                           'Log 12 hours and compare battery evidence'][index]
            page.locator('#stageContent').get_by_role('button', name=branch_name).click()
            if index == 2:
                page.locator('#stageContent').get_by_role('button', name='Review battery condition test result').click()
            page.locator('#flow button').nth(3).click()
            wrong_cause = ['battery', 'normal', 'lamp'][index]
            page.locator('input[name="cause"][value="' + wrong_cause + '"]').check()
            page.locator('#stageContent').get_by_role('button', name='Check the diagnosis').click()
            assert 'conflicts with the recorded evidence' in page.locator('#status').inner_text()
            page.locator('input[name="cause"][value="' + cause + '"]').check()
            page.locator('#stageContent').get_by_role('button', name='Check the diagnosis').click()
            assert 'Diagnosis supported by the recorded measurements' in page.locator('#status').inner_text()
            page.locator('#stageContent').get_by_role('button', name='Choose a repair action').click()
            wrong_repair = ['battery', 'battery', 'lamp'][index]
            page.locator('input[name="repairAction"][value="' + wrong_repair + '"]').check()
            page.locator('#stageContent').get_by_role('button', name='Confirm repair choice').click()
            assert 'does not address the proven cause' in page.locator('#status').inner_text()
            page.locator('input[name="repairAction"][value="' + cause + '"]').check()
            page.locator('#stageContent').get_by_role('button', name='Confirm repair choice').click()
            page.locator('#stageContent').get_by_role('button', name='Repeat post-repair verification').click()
            assert 'Apply the selected repair' in page.locator('#status').inner_text()
            page.locator('#stageContent').get_by_role('button', name='Apply the recorded repair').click()
            page.locator('#stageContent').get_by_role('button', name='Repeat post-repair verification').click()
            assert 'Repair verified in this case' in page.locator('#stageContent').inner_text()
            assert 'Post-repair verification' in page.locator('#log').inner_text()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        print('Battery discharge simulator passed at', width, 'px')
        page.close()
    browser.close()
