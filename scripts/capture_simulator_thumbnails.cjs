/** Actual screenshots of the assembled Trace Method pages, never fabricated app images. */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const routes = require('./simulator-preview-routes.json');
const root = process.argv[2];
if (!root || routes.length !== 12) throw Error('Expected 12 verified simulator routes');
const output = path.join(root, 'assets', 'simulator-previews');
fs.mkdirSync(output, { recursive:true });
// These are AI-created photographic references for planned modules, not screenshots.
for(const key of ['abs','ev','sensors']){
  const b64=fs.readFileSync(path.join(__dirname,'planned-preview-assets',key+'.jpg.b64'),'utf8');
  const bytes=Buffer.from(b64,'base64');
  if(bytes.length<12000 || bytes[0]!==0xff || bytes[1]!==0xd8)throw Error('Invalid planned reference: '+key);
  fs.writeFileSync(path.join(output,'planned-'+key+'.jpg'),bytes);
}

(async()=>{
  const browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1200,height:800},deviceScaleFactor:1,locale:'en-GB',reducedMotion:'reduce'});
  // Offline assembled site only. Do not contact public analytics or any external service.
  await context.route(/^https?:\/\//,r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort());
  const hashes=new Set();
  try {
    for(const item of routes){
      const page=await context.newPage();
      const response=await page.goto('http://127.0.0.1:4173'+item.route,{waitUntil:'load',timeout:25000});
      if(!response || response.status()!==200) throw Error('Preview route not live in build: '+item.route);
      const reject=page.locator('#al-consent-reject');
      if(await reject.isVisible()) await reject.click();
      await page.evaluate(async()=>{
        if(document.fonts) await document.fonts.ready;
        // Visible graphics must be decoded before capture; no hidden offscreen images required.
        await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode().catch(()=>{})));
      });
      if((await page.locator('body').innerText()).trim().length<40)throw Error('Blank simulator: '+item.route);
      if(item.focus_heading){
        const focus=page.getByRole('heading',{name:item.focus_heading,exact:true});
        if(await focus.count()!==1) throw Error('Missing unique visual section: '+item.focus_heading);
        await focus.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await page.evaluate(()=>new Promise(requestAnimationFrame));
      }

      const file=path.join(output,item.slug+'.jpg');
      const bytes=await page.screenshot({path:file,type:'jpeg',quality:82,animations:'disabled',caret:'hide'});
      if(bytes.length<12000)throw Error('Suspiciously empty preview: '+item.route);
      const hash=crypto.createHash('sha256').update(bytes).digest('hex');if(hashes.has(hash))throw Error('Duplicate screenshot: '+item.route);hashes.add(hash);
      console.log('Actual simulator screenshot:',item.title,item.route,bytes.length,'bytes');
      await page.close();
    }
  } finally {await browser.close();}
  if(hashes.size!==12)throw Error('Screenshot catalogue incomplete');
})().catch(error=>{console.error(error);process.exitCode=1});
