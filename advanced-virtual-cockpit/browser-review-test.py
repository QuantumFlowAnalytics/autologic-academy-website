from playwright.sync_api import sync_playwright
from pathlib import Path
import json
path=Path('advanced-virtual-cockpit/index.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(path);page.wait_for_timeout(400)
 print('initial',page.title(),page.locator('.lamp').count(),page.locator('#codes').inner_text(),errors)
 assert page.locator('.lamp').count()==31
 assert page.locator('#codes').inner_text()=='NONE'
 page.locator('#drive').click()
 count=0
 for i in range(31):
  page.locator('#powertrain').select_option('Hybrid')
  lamp=page.locator('.lamp').nth(i)
  code=lamp.locator('.code').inner_text()
  assert lamp.is_enabled(),code
  lamp.click()
  assert page.locator('.lamp').nth(i).get_attribute('aria-pressed')=='true',code
  assert page.locator('#vehicleEffectPanel h3').inner_text()!='Instrument laboratory',code
  page.locator('.lamp').nth(i).click()
  assert page.locator('.lamp').nth(i).get_attribute('aria-pressed')=='false',code
  count+=1
 print('31 tile activation/deactivation:',count)
 page.locator('#powertrain').select_option('ICE')
 page.locator('.lamp').filter(has_text='Check Engine').click()
 assert 'P0300' in page.locator('#codes').inner_text()
 page.locator('#powertrain').select_option('EV')
 assert 'P0300' not in page.locator('#codes').inner_text()
 assert page.locator('.lamp').filter(has_text='Check Engine').is_disabled()
 assert page.locator('#rpmTop').inner_text()=='0'
 page.locator('#ignition').click()
 assert page.locator('#codes').inner_text()=='NONE'
 page.wait_for_timeout(2400)
 assert page.locator('#codes').inner_text()=='NONE'
 print('powertrain and bulb-check isolation PASS')
 for case,correct in [('p0300-misfire','unmetered-air'),('p0171-lean-bank1','post-maf-leak')]:
  page.locator(f'[data-action="case:{case}"]').click()
  assert page.locator('[data-action="repair"]').count()==0
  page.locator('[data-action="scan"]').click()
  page.locator('[data-action="capture"]').click()
  page.locator('[data-action="prove"]').click()
  assert not page.evaluate('TraceMethodDiagnoseMe.getState().proved')
  buttons=page.locator('[data-action^="test:"]')
  for i in range(buttons.count()):
   button=buttons.nth(i);button.locator('xpath=ancestor::details').locator('summary').click();button.click()
  assert len(page.evaluate('TraceMethodDiagnoseMe.getState().tests'))==2
  for check in page.locator('[data-proof]').all():check.check()
  page.locator('#dm-diagnosis').select_option(index=2 if page.locator('#dm-diagnosis option').nth(1).get_attribute('value')==correct else 1)
  page.locator('[data-action="prove"]').click()
  assert not page.evaluate('TraceMethodDiagnoseMe.getState().proved')
  page.locator('#dm-diagnosis').select_option(correct)
  page.locator('#dm-reason').fill('Measured evidence supports the diagnosis.')
  page.locator('[data-action="prove"]').click()
  assert page.evaluate('TraceMethodDiagnoseMe.getState().proved')
  assert page.locator('.dm-conclusion').count()==0
  page.locator("#dm-repair").select_option("gasket" if case=="p0300-misfire" else "duct")
  page.locator('[data-action="repair"]').click()
  assert page.locator('.dm-conclusion').count()==0
  page.locator('[data-action="verify"]').click()
  assert page.evaluate('TraceMethodDiagnoseMe.getState().verified')
  assert page.locator('.dm-conclusion').count()==1
  print(case,'evidence gate, repair and verification PASS')
  page.locator('[data-action="reset"]').click()
 page.set_viewport_size({'width':390,'height':844});page.goto(path);page.wait_for_timeout(500)
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), 'mobile horizontal overflow'
 page.screenshot(path='mobile.png',full_page=True)
 page.set_viewport_size({'width':1440,'height':1000});page.goto(path);page.wait_for_timeout(500);page.screenshot(path='desktop.png',full_page=True)
 assert not errors,errors
 print('JavaScript errors:',errors)
 b.close()
