const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  const base = 'http://127.0.0.1:4173';

  async function freshContext() {
    const context = await browser.newContext();
    await context.route('https://www.googletagmanager.com/gtag/js**', route =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* GA4 network stub */' })
    );
    return context;
  }

  try {
    {
      const context = await freshContext();
      const page = await context.newPage();
      let requests = 0;
      page.on('request', request => { if (request.url().includes('googletagmanager.com/gtag/js')) requests++; });
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.locator('#al-consent-reject').click();
      const state = await page.evaluate(() => ({
        choice: localStorage.getItem('autologic_analytics_consent_v1'),
        started: !!window.__autoLogicAnalyticsStarted,
        tag: !!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')
      }));
      if (state.choice !== 'rejected' || state.started || state.tag || requests !== 0) failures.push('Reject consent test failed.');
      await page.reload({ waitUntil: 'networkidle' });
      if (await page.locator('#autologic-analytics-consent').count()) failures.push('Rejected consent banner reappeared.');
      await context.close();
    }

    {
      const context = await freshContext();
      const page = await context.newPage();
      let requests = 0;
      page.on('request', request => { if (request.url().includes('googletagmanager.com/gtag/js')) requests++; });
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.locator('#al-consent-accept').click();
      await page.waitForFunction(() => !!window.__autoLogicAnalyticsStarted && !!window.gtag);
      if (requests !== 1) failures.push('Accept consent did not request GA tag exactly once.');
      const codeReader = page.locator('a.btn[href*="/code-reader/"], a.start-card[href*="/code-reader/"]').first();
      if (await codeReader.count() !== 1) failures.push('V4 Code Reader CTA missing.');
      else {
        await codeReader.evaluate(el => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true })));
        const events = await page.evaluate(() => (window.dataLayer || []).map(args => Array.from(args)).filter(args => args[0] === 'event').map(args => args[1]));
        if (!events.includes('website_cta_click')) failures.push('V4 website CTA event missing.');
      }
      await page.reload({ waitUntil: 'networkidle' });
      if (await page.locator('#autologic-analytics-consent').count()) failures.push('Accepted consent banner reappeared.');
      if (!(await page.evaluate(() => !!window.__autoLogicAnalyticsStarted))) failures.push('Saved acceptance did not restart analytics.');
      await page.goto(base + '/privacy/', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Change analytics preferences' }).click();
      await page.waitForSelector('#autologic-analytics-consent');
      const choice = await page.evaluate(() => localStorage.getItem('autologic_analytics_consent_v1'));
      if (choice !== null) failures.push('Consent withdrawal did not clear saved choice.');
      await context.close();
    }
  } catch (error) {
    failures.push(error.stack || error.message);
  } finally {
    await browser.close();
  }

  if (failures.length) {
    console.error(failures.join('\\n'));
    process.exit(1);
  }
  console.log('V4 consent, Code Reader CTA tracking, persistence and withdrawal tests passed.');
})();