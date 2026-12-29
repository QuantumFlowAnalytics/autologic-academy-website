const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const fixture = 'http://127.0.0.1:4173';
  const origin = 'https://tracemethod.co.uk';
  const privateOrigin = 'https://private-trace-preview.invalid';
  const key = 'autologic_analytics_consent_v1';
  const paid = 'https://payhip.com/b/VGenN';
  const sample = 'https://payhip.com/b/49JSb';
  const ownerPaid = 'https://payhip.com/b/ETX1t';
  const noStartPaid = 'https://payhip.com/b/up7dT';
  const towbarPaid = ['Rf2wF','FIn0l','WCqKm'].map(id => 'https://payhip.com/b/'+id);

  async function freshContext() {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    let tagRequests = 0;
    // Run the final staged site at the production origin with local-only responses.
    // Every network request is intercepted; no live analytics or Payhip requests leave CI.
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin || url.origin === privateOrigin) {
        const response = await context.request.get(fixture + url.pathname + url.search);
        return route.fulfill({ response });
      }
      if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js') {
        tagRequests++;
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* GA4 network stub */' });
      }
      return route.abort();
    });
    return { context, count: () => tagRequests };
  }

  const entries = page => page.evaluate(() => (window.dataLayer || []).map(args => Array.from(args)).filter(args => args[0] === 'event'));
  // Prevent native navigation during event inspection, while the click still bubbles.
  async function inspectClick(locator) {
    await locator.evaluate(el => {
      el.addEventListener('click', event => event.preventDefault(), { once: true });
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }));
    });
  }

  try {
    {
      const { context, count } = await freshContext();
      const page = await context.newPage();
      await page.goto(origin + '/shop/', { waitUntil: 'networkidle' });
      await inspectClick(page.locator('a[href="' + paid + '"]').first());
      await inspectClick(page.locator('a[href="' + ownerPaid + '"]').first());
      await inspectClick(page.locator('a[href="' + noStartPaid + '"]').first());
      for (const url of towbarPaid) await inspectClick(page.locator('a[href="'+url+'"]').first());
      assert.equal(count(), 0, 'No choice must not request Google tag');
      assert.deepEqual(await entries(page), [], 'No choice must not emit events');
      await page.locator('#al-consent-reject').click();
      await inspectClick(page.locator('a[href="' + paid + '"]').first());
      await inspectClick(page.locator('a[href="' + ownerPaid + '"]').first());
      await inspectClick(page.locator('a[href="' + noStartPaid + '"]').first());
      for (const url of towbarPaid) await inspectClick(page.locator('a[href="'+url+'"]').first());
      assert.equal(count(), 0, 'Rejected consent must not request tag');
      assert.deepEqual(await entries(page), [], 'Rejected consent must not emit events');
      const state = await page.evaluate(key => ({
        choice: localStorage.getItem(key),
        started: !!window.__autoLogicAnalyticsStarted,
        tag: !!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')
      }), key);
      assert.deepEqual(state, { choice: 'rejected', started: false, tag: false });
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('#autologic-analytics-consent').count(), 0, 'Rejected banner reappeared');
      await page.goto(origin + '/battery-discharge-simulator/', { waitUntil: 'networkidle' });
      assert.equal(await page.locator('#autologic-analytics-consent').count(), 0, 'Simulator disregarded saved rejection');
      assert.equal(count(), 0);
      assert.deepEqual(await entries(page), []);
      await context.close();
    }

    {
      const { context, count } = await freshContext();
      const page = await context.newPage();
      await page.goto(origin + '/', { waitUntil: 'networkidle' });
      await page.locator('#al-consent-accept').click();
      await page.waitForFunction(() => !!window.__autoLogicAnalyticsStarted && !!window.gtag);
      await page.waitForLoadState('networkidle');
      assert.equal(count(), 1);
      const reader = () => page.locator('a.btn[href*="/code-reader/"], a.start-card[href*="/code-reader/"]').first();
      await inspectClick(reader());
      assert.equal((await entries(page)).filter(e => e[1] === 'website_cta_click').length, 1, 'First acceptance click missing');
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await page.locator('#autologic-analytics-consent').count(), 0, 'Accepted consent banner reappeared');
      assert.ok(await page.evaluate(() => !!window.__autoLogicAnalyticsStarted));
      await inspectClick(reader());
      assert.equal((await entries(page)).filter(e => e[1] === 'website_cta_click').length, 1, 'Saved acceptance click missing');
      await page.goto(origin + '/shop/?test=not-collected', { waitUntil: 'networkidle' });
      for (const url of [paid, ownerPaid, noStartPaid, ...towbarPaid, sample]) await inspectClick(page.locator('a[href="' + url + '"]').first());
      const e = await entries(page);
      const paidEvents = e.filter(x => x[1] === 'payhip_purchase_click');
      const freeEvents = e.filter(x => x[1] === 'payhip_free_sample_click');
      assert.equal(paidEvents.length, 6, 'Each paid CTA should create exactly one paid outbound event');
      assert.equal(freeEvents.length, 1, 'Free sample CTA should create exactly one free outbound event');
      assert.equal(paidEvents[0][2].product_id, 'VGenN');
      assert.equal(paidEvents[1][2].product_id, 'ETX1t');
      assert.equal(paidEvents[1][2].link_url, ownerPaid);
      assert.equal(paidEvents[2][2].product_id, 'up7dT');
      assert.equal(paidEvents[2][2].link_url, noStartPaid);
      assert.ok(e.some(x=>x[1]==='website_cta_click' && x[2].cta_action==='shop-product-no-start-investigation'), 'No-start workbook named CTA missing');
      assert.ok(e.some(x=>x[1]==='website_cta_click' && x[2].cta_action==='shop-product-car-owner-toolkit'), 'Owner toolkit named CTA missing');
      for (let i=0;i<towbarPaid.length;i++) {
        assert.equal(paidEvents[i+3][2].product_id, towbarPaid[i].split('/').pop());
        assert.equal(paidEvents[i+3][2].link_url, towbarPaid[i]);
      }
      for (const action of ['shop-product-towbar-7-pin','shop-product-towbar-13-pin','shop-product-towbar-collection']) {
        assert.ok(e.some(x=>x[1]==='website_cta_click' && x[2].cta_action===action));
      }
      assert.equal(freeEvents[0][2].product_id, '49JSb');
      assert.equal(paidEvents[0][2].link_url, paid);
      assert.equal(e.filter(x => x[1] === 'toolkit_checkout_click').length, 7, 'Historical series compatibility');
      assert.equal(e.filter(x => x[1] === 'website_cta_click').length, 7, 'Saved acceptance CTA coverage after navigation');
      assert.equal(e.find(x=>x[1]==='website_cta_click')[2].page_location, origin+'/shop/', 'Avoid recording URL query');
      for (const route of ['/simulator-centre/','/starting-charging-simulator/','/air-conditioning-simulator/','/engine-running-fault-simulator/','/battery-discharge-simulator/','/interactive-instrument-cluster/']) {
        const before = count();
        await page.goto(origin + route, { waitUntil: 'networkidle' });
        assert.equal(await page.locator('script[src="/analytics-consent.js"]').count(), 1, 'Exact loader coverage: '+route);
        assert.ok(await page.evaluate(() => !!window.__autoLogicAnalyticsStarted), 'Saved consent not honoured: '+route);
        assert.equal(count(), before+1, 'Expected one mocked tag per navigation: '+route);
      }
      for (const route of ['/guides/no-start-diagnostic-lab/','/guides/car-wont-start-battery-fine/']) {
        await page.goto(origin + route, { waitUntil: 'networkidle' });
        const cta=page.locator('#tm-learning-resource a[href="' + noStartPaid + '"]');
        assert.equal(await cta.count(),1, 'Expected exactly one primary no-start CTA: '+route);
        await inspectClick(cta);
        const routeEvents=await entries(page);
        assert.equal(routeEvents.filter(x=>x[1]==='payhip_purchase_click' && x[2].product_id==='up7dT').length,1, 'No-start learning paid click missing: '+route);
        assert.equal(routeEvents.filter(x=>x[1]==='website_cta_click' && x[2].cta_action==='learning-workbook-up7dT').length,1, 'No-start learning named CTA missing: '+route);
      }
      await page.goto(origin + '/privacy/', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Change analytics preferences' }).click();
      await page.waitForSelector('#autologic-analytics-consent');
      assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
      assert.ok(!(await page.evaluate(() => !!window.__autoLogicAnalyticsStarted)));
      await inspectClick(page.locator('a[href="/"]').first());
      assert.deepEqual(await entries(page), [], 'No events after withdrawal');
      await context.close();
    }

    {
      const { context, count } = await freshContext();
      // Even a saved "accepted" value on a private preview cannot load analytics.
      await context.addInitScript(key => localStorage.setItem(key, 'accepted'), key);
      const page = await context.newPage();
      await page.goto(privateOrigin + '/shop/', { waitUntil: 'networkidle' });
      await inspectClick(page.locator('a[href="' + paid + '"]').first());
      assert.equal(await page.locator('#autologic-analytics-consent').count(), 0);
      assert.equal(count(), 0);
      assert.deepEqual(await entries(page), []);
      await context.close();
    }

    console.log('PASS: no consent, rejection, persisted acceptance, paid/free CTA distinction, query minimisation, final simulator coverage, withdrawal and private preview suppression. All external requests mocked or blocked.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error.stack || error.message); process.exit(1); });
