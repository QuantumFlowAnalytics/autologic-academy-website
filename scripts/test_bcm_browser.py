"""Assembled-site browser checks for approved BCM Lab."""
def check_bcm(page, base):
    page.locator('main a[href="/bcm-diagnostic-lab/"]').click()
    page.wait_for_url('**/bcm-diagnostic-lab/')
    assert page.locator('link[rel="canonical"]').get_attribute('href')=='https://tracemethod.co.uk/bcm-diagnostic-lab/'
    assert page.locator('.diagram .component').count()==9
    assert page.locator('.diagram .point').count()==9
    page.get_by_role('button', name='Job D').click()
    page.locator('#traceIgn').click()
    page.locator('#traceLights').click()
    page.locator('.component[data-probe="lampDrop"]').click()
    assert '5.58 V DC' in page.locator('#traceReading').inner_text()
    assert 'active' in page.locator('#flowLightFeed').get_attribute('class')
    page.get_by_role('button',name='Job C').click()
    page.locator('#traceIgn').click()
    page.locator('#traceLights').click()
    assert 'active' in page.locator('#flowNetworkUp').get_attribute('class')
    assert 'active' not in page.locator('#flowNetworkDown').get_attribute('class')
    assert 'OPEN' in page.locator('#traceRelay').inner_text()
    page.goto(base+'/simulator-centre/')
