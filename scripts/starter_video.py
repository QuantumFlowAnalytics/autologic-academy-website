"""Inject the approved native starter video into the existing free no-start guide."""
from html import escape as esc
from pathlib import Path
import hashlib, re, sys

# Final production constants must be filled exclusively from the approved media.
VIDEO = '/assets/videos/TraceMethod-Starter.mp4'
CAPTIONS = '/assets/videos/TraceMethod-Starter.en.vtt'
POSTER = '/assets/videos/TraceMethod-Starter-poster.jpg'
WIDTH, HEIGHT = 1080, 1920
TRANSCRIPT = ["Your starter clicks, but the engine won't turn. Don't condemn the starter yet!","The solenoid closes. Current flows, but a corroded earth connection steals voltage from the motor.","Measure across the earth path during the start attempt. Six volts lost! Now localise the resistance.","Repair the connection. Retest under load. Voltage loss drops, and the engine cranks. Trace the evidence, prove the fault."]
VISUAL_ALTERNATIVE = "Visual example: During the loaded start attempt, the illustrated voltage loss from starter case to battery negative is 6.0 V; 5.9 V is across the example corroded connection. After repairing the connection, the loaded loss is 0.10 V and example cranking speed is 250 RPM. These simulated training values are not universal vehicle specifications. No-load readings do not prove battery capacity."
SECTION_ID = 'tm-starter-video'
ANCHOR = '<h2>What should I ask my garage before authorising a repair?</h2>'

root = Path(sys.argv[1])
guide = root/'guides/car-wont-start-battery-fine/index.html'
assert guide.is_file(), guide
assert WIDTH>0 and HEIGHT>0 and TRANSCRIPT, 'Approved media dimensions and transcript required before deployment'
media=root/VIDEO.lstrip('/')
assert media.is_file(), VIDEO
assert hashlib.sha256(media.read_bytes()).hexdigest()=='8644d46ad853f535dc9db41eba1f134e970d02386d8cf6707ce44a5ace19cca8', 'Video does not match reviewed asset'
assert (root/POSTER.lstrip('/')).is_file(), POSTER
captions=(root/CAPTIONS.lstrip('/'))
assert captions.is_file() and captions.read_text(encoding='utf-8').startswith('WEBVTT'), CAPTIONS

source=guide.read_text(encoding='utf-8')
assert source.count(ANCHOR)==1, 'Existing guide placement anchor changed'
assert 'id="'+SECTION_ID+'"' not in source and VIDEO not in source, 'Duplicate video integration'
assert source.count('id="tm-learning-resource"')==1, 'Expected existing no-start paid offer; preserve it'
end=source.lower().find('</head>')
idx=source.index(ANCHOR)
assert 0<=end<idx
style='<style id="tm-starter-video-style">#tm-starter-video video{display:block;width:100%;height:auto;max-width:400px;margin:14px auto;border-radius:12px;background:#07111c}#tm-starter-video details{margin-top:12px}#tm-starter-video video:focus-visible{outline:3px solid #fff;outline-offset:4px}</style>'
transcript=''.join('<p>'+esc(paragraph)+'</p>' for paragraph in TRANSCRIPT)
section=f'''<section class="panel" id="{SECTION_ID}" aria-labelledby="tm-starter-video-title">
<p class="eyebrow">Free video learning</p>
<h2 id="tm-starter-video-title" style="margin-top:0">Why a starter clicks: prove the earth-path fault</h2>
<video controls playsinline preload="none" poster="{POSTER}" width="{WIDTH}" height="{HEIGHT}" aria-labelledby="tm-starter-video-title" aria-describedby="tm-starter-video-alternative">
  <source src="{VIDEO}" type="video/mp4">
  <track src="{CAPTIONS}" kind="captions" srclang="en" label="English" default>
  Your browser does not support this video player. <a href="{VIDEO}">Open the MP4 video</a>.
</video>
<p id="tm-starter-video-alternative"><strong>What the example shows:</strong> {esc(VISUAL_ALTERNATIVE)}</p>
<p class="small">Educational guidance only. Use the vehicle manufacturer's approved diagnostic procedures; live high-current tests require training and suitable equipment.</p>
<details><summary>Read the video transcript</summary>{transcript}</details>
</section>'''
source=source[:idx]+section+'\n'+source[idx:]
source=source[:end]+style+'\n'+source[end:]
guide.write_text(source,encoding='utf-8')
print('Native starter video added once to existing free no-start guide; original paid and free content preserved.')
