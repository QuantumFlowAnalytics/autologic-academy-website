"""Review-only functional checks of the native free starter video."""
import sys, shutil
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip('/')
route='/guides/car-wont-start-battery-fine/'
asset='/assets/videos/TraceMethod-Starter.mp4'
captions='/assets/videos/TraceMethod-Starter.en.vtt'
with sync_playwright() as p:
    # Use system Chrome when present for proprietary H.264/AAC browser decoding.
    chrome=shutil.which('google-chrome') or shutil.which('google-chrome-stable')
    browser=p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    for width,height in [(390,844),(1440,900)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        page.goto(base+route,wait_until='domcontentloaded')
        assert page.locator('h1').inner_text()=="Car won't start but the battery is fine?"
        assert page.locator('#tm-learning-resource').count()==1
        assert page.locator('a[href="https://payhip.com/b/up7dT"]').count()==1
        assert page.locator('a[href="/guides/no-start-diagnostic-lab/"]').count()>=1
        section=page.locator('#tm-starter-video')
        assert section.count()==1
        assert page.evaluate("""()=>{let v=document.getElementById('tm-starter-video'),g=[...document.querySelectorAll('h2')].find(x=>x.textContent.includes('What should I ask my garage')),a=document.getElementById('tm-learning-resource');return !!(v.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(v.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING)}""")
        player=section.locator('video')
        assert player.count()==1
        assert player.locator('source').get_attribute('src')==asset
        assert player.locator('source').get_attribute('type')=='video/mp4'
        assert player.locator('track').get_attribute('src')==captions
        assert player.locator('track').get_attribute('kind')=='captions'
        assert player.get_attribute('poster')=='/assets/videos/TraceMethod-Starter-poster.jpg'
        assert '6.0 V' in section.locator('#tm-starter-video-alternative').inner_text()
        assert 'not universal' in section.locator('#tm-starter-video-alternative').inner_text()
        assert player.get_attribute('controls') is not None and player.get_attribute('playsinline') is not None
        assert player.get_attribute('autoplay') is None
        assert player.evaluate('v=>v.paused && v.currentTime===0')
        section.scroll_into_view_if_needed()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert player.is_visible()
        transcript=section.locator('details')
        transcript.locator('summary').click()
        assert transcript.locator('p').count()>0 and transcript.locator('p').first.is_visible()
        # Test actual media decoding, not only successful HTTP retrieval.
        player.evaluate("v=>{v.preload='metadata';v.load();v.textTracks[0].mode='hidden'}")
        page.wait_for_function("()=>{const v=document.querySelector('#tm-starter-video video');return v.readyState>=1&&Number.isFinite(v.duration)&&v.duration>0&&v.videoWidth===1080&&v.videoHeight===1920&&Math.abs(v.duration-26.6)<0.1}",timeout=20000)
        page.wait_for_function("()=>{const v=document.querySelector('#tm-starter-video video');return v.textTracks[0].cues?.length===4}",timeout=10000)
        player.evaluate("v=>{v.muted=true;return v.play()}")
        page.wait_for_function("document.querySelector('#tm-starter-video video').currentTime>0.1",timeout=10000)
        player.evaluate("v=>v.pause()")
        assert player.evaluate("v=>v.paused")
        print('Native video loads, captions and controls work, previous free/paid links preserved:',width)
        page.close()
    browser.close()
