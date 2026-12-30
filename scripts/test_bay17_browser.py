"""Exercise the reviewed Bay 17 public route and its actual job-card entry point."""
from playwright.sync_api import expect

def check_bay17(page, base):
    page.goto(base + '/simulator-centre/', wait_until='domcontentloaded')
    page.locator('main a[href="/bay-17/"]').click()
    page.wait_for_url(base + '/bay-17/')
    reject = page.locator('#al-consent-reject')
    if reject.is_visible():
        reject.click()
    btn = lambda action, key='': page.locator(f'button[data-action="{action}"][data-id="{key}"]').first
    expect(btn('toggle','side')).to_have_attribute('aria-pressed','false')
    expect(page.locator('link[rel="canonical"]')).to_have_attribute('href','https://tracemethod.co.uk/bay-17/')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    btn('toggle','side').click()
    expect(page.locator('svg.scene')).to_have_attribute('aria-label','Left rear Bright, right rear Bright, high stop On, plate On')
    btn('scene').click()
    btn('tab','meter').click()
    btn('probe','S').click()
    expect(page.locator('#page')).to_contain_text('10.89')
    btn('measure').click()
    btn('tab','isolate').click()
    btn('component','X6').click()
    expect(page.locator('#page')).to_contain_text('0.01 V')
    btn('measure').click()
    btn('refit').click()
    btn('tab','repair').click()
    page.locator('#choice').select_option('unit')
    btn('submit').click()
    expect(page.get_by_role('dialog')).to_contain_text('Confirm virtual repair')
    btn('fit').click()
    for side, brake, label in [
        (False,False,'Left rear Off, right rear Off, high stop Off, plate Off'),
        (False,True,'Left rear Bright, right rear Bright, high stop On, plate Off'),
        (True,True,'Left rear Bright, right rear Bright, high stop On, plate On'),
        (True,False,'Left rear Low, right rear Low, high stop Off, plate On')]:
        for key,val in [('side',side),('brake',brake)]:
            if btn('toggle',key).get_attribute('aria-pressed') != str(val).lower():
                btn('toggle',key).click()
        expect(page.locator('svg.scene')).to_have_attribute('aria-label',label)
        btn('verify').click()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    btn('recall').click()
    expect(page.locator('#page')).to_contain_text('0.01')
    btn('measure').click()
    btn('tab','repair').click()
    expect(btn('finish')).to_be_enabled()
    btn('finish').click()
    expect(page.locator('#page')).to_contain_text('4 / 4')
    btn('print').click()
    report=page.get_by_role('dialog').locator('.job-card')
    expect(report).to_contain_text('VERIFIED — REPAIR COMPLETE')
    expect(report).to_contain_text('Stop-lamp feed to Battery negative (S to N)')
    expect(report).to_contain_text('10.89 V')
    expect(report).to_contain_text('0.01 V')
    expect(report.locator('.job-checks li')).to_have_count(4)
    assert report.locator('.job-checks span').all_inner_texts()==['PASS']*4
    assert report.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
    assert page.evaluate("document.querySelector('#paper').innerHTML===document.querySelector('#dialogBody .job-card').outerHTML")
    page.get_by_role('button',name='Close card',exact=True).click()
    page.get_by_role('link',name='Return to Simulator Centre').click()
    page.wait_for_url(base+'/simulator-centre/')
    print('Bay 17 public challenge, completed repair, four states, report and return route passed',page.viewport_size)
