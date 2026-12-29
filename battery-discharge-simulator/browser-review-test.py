from pathlib import Path
from playwright.sync_api import sync_playwright
cases=[('BD-01','tailgate','24 mA','tailgate CLOSED','CRANKING TEST PASS'),('BD-02','camera','24 mA','camera events absent','CRANKING TEST PASS'),('BD-03','battery','19 mA','replacement cranking test PASS','Replacement cranking test PASS')]
with sync_playwright() as p:
 browser=p.chromium.launch()
 page=browser.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(Path('battery-discharge-simulator/index.html').resolve().as_uri())
 def click_text(t):page.get_by_role('button',name=t,exact=False).click()
 for idx,(case,cause,ma,path,bat) in enumerate(cases):
  page.locator('#cases button').nth(idx).click()
  assert case in page.locator('#caseTag').inner_text()
  click_text('Assess battery condition after correct charge')
  click_text('Check charging behaviour')
  click_text('Continue to sleep-current measurement')
  click_text('Measure current after the case interval')
  click_text('Trace the current path')
  click_text(['Trace branch current','Log a 60 minute trace','Log 12 hours'][idx])
  click_text('Review diagnosis with evidence')
  page.locator('input[name=cause][value='+cause+']').check()
  click_text('Check the diagnosis')
  click_text('Choose a repair action')
  page.locator('input[name=repairAction][value='+cause+']').check()
  click_text('Confirm repair choice')
  click_text('Repeat post-repair verification')
  assert 'Apply the selected repair' in page.locator('#status').inner_text()
  click_text('Apply the recorded repair')
  assert page.locator('#currentValue').inner_text()=='Retest required'
  assert 'repeat the matching checks' in page.locator('#pathLabel').text_content()
  if idx==2: assert 'retest required' in page.locator('#batteryValue').inner_text()
  click_text('Repeat post-repair verification')
  assert page.locator('#currentValue').inner_text()==ma
  outcome=page.locator('#stageContent .metrics .metric').first.inner_text()
  assert outcome.splitlines()[-1]==ma,(case,outcome)
  assert path in page.locator('#pathLabel').text_content()
  assert bat in page.locator('#batteryValue').inner_text()
  assert 'branch-active' not in page.locator('#path'+str(idx+1)).get_attribute('class')
  assert 'VERIFIED' in page.locator('#caseState').inner_text()
  assert page.locator('#currentValue').get_attribute('class')=='good'
  if idx==2: assert page.locator('#batteryValue').get_attribute('class')=='good'
  assert 'Evidence-supported diagnosis' not in page.locator('#stageContent').inner_text()
  print(case,ma,'PASS exact units/state/repair lock')
 # revisit completed case and check no stale active path
 page.locator('#cases button').nth(0).click()
 assert page.locator('#currentValue').inner_text()=='24 mA'
 assert 'Verified:' in page.locator('#pathLabel').text_content()
 page.set_viewport_size({'width':390,'height':844})
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 assert not errors,errors
 print('Mobile width + persistent verified state + no browser runtime errors PASS')
 browser.close()
