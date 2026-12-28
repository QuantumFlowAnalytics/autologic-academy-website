from playwright.sync_api import sync_playwright
from pathlib import Path
cases=[
("JOB-101","crank","dmm","dc","TP1","TP2","Corroded positive battery post-to-clamp connection","Clean, inspect and secure battery post / clamp connection"),
("JOB-102","crank","dmm","dc","TP10","TP8","High-resistance engine earth strap","Clean or replace engine-to-chassis earth strap"),
("JOB-103","crank","dmm","dc","TP3","TP4","Burnt / high-resistance starter solenoid main contacts","Replace or repair starter solenoid main contacts"),
("JOB-104","run","dmm","dc","TP5","TP1","High-resistance alternator B+ cable / megafuse path","Repair alternator B+ cable or megafuse connection"),
("JOB-105","run","dmm","ac","TP1","TP8","Alternator rectifier diode fault","Repair or replace alternator rectifier assembly"),
("JOB-106","off","dmm","ohms","TP11","TP12","Open LIN communication wire","Repair open circuit in LIN communication wiring"),
]
with sync_playwright() as p:
 b=p.chromium.launch()
 page=b.new_page(viewport={"width":1440,"height":900})
 errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(Path("starting-charging-simulator/index.html").resolve().as_uri())
 def sel(s,v): page.locator(s).select_option(value=v)
 def click(s): page.locator(s).click()
 def state(s): click('[data-state="'+s+'"]')
 def dmm(mode,a,b):
  click('[data-tool="dmm"]');sel("#modeSelect",mode);sel("#redSelect",a);sel("#blackSelect",b)
  if mode=="ohms": page.locator("#batteryIsolationConfirm").check()
 def log(): click("#logMeasurement")
 def enabled(s): assert page.locator(s).is_enabled(),s
 def disabled(s): assert page.locator(s).is_disabled(),s
 for job,st,tool,mode,a,n,diagnosis,repair in cases:
  sel("#jobSelect",job);state(st);dmm(mode,a,n)
  log();log()
  sel("#diagnosis",diagnosis);click("#submitDiagnosis")
  assert "Insufficient" in page.locator("#diagnosisStatus").inner_text(),job
  disabled("#applyRepair")
  if job=="JOB-106":
   state("koeo");click('[data-tool="lin"]');log()
  else:
   dmm("dc","TP1","TP8");log()
  sel("#diagnosis","Battery internal failure");click("#submitDiagnosis")
  assert "not supported" in page.locator("#diagnosisStatus").inner_text(),job
  sel("#diagnosis",diagnosis);click("#submitDiagnosis")
  assert "accepted" in page.locator("#diagnosisStatus").inner_text(),job
  sel("#repairSelect","Replace battery");click("#applyRepair")
  assert "not supported" in page.locator("#repairStatus").inner_text(),job
  sel("#repairSelect",repair);click("#applyRepair")
  disabled("#verifyBtn")
  state("run" if st!="run" else "off")
  if st=="off":dmm("dc","TP11","TP12")
  else:dmm("dc","TP1","TP8")
  log();disabled("#verifyBtn")
  state(st);dmm(mode,a,n);log()
  if job=="JOB-106":
   disabled("#verifyBtn");state("koeo");click('[data-tool="lin"]');log()
  enabled("#verifyBtn");click("#verifyBtn")
  assert "Verified in this scenario" in page.locator("#verifyStatus").inner_text(),job
  print(job,"PASS: duplicate, diagnosis, repair, unmatched and matched numerical verification gates")
  click("#resetTop");assert "0 ENTRIES" in page.locator("#entryCount").inner_text()
 # instrument safety and state controls
 sel("#jobSelect","JOB-101");state("crank");click('[data-tool="inline"]')
 assert "INHIBITED" in page.locator("#mainRead").inner_text()
 log();assert "0 ENTRIES" in page.locator("#entryCount").inner_text()
 click('[data-tool="dmm"]');sel("#modeSelect","ohms")
 assert "INHIBITED" in page.locator("#mainRead").inner_text()
 state("off");dmm("ohms","TP1","TP2");first=page.locator("#mainRead").inner_text()
 click("#swapLeads");assert page.locator("#mainRead").inner_text()==first
 state("crank");assert "INHIBITED" in page.locator("#mainRead").inner_text()
 state("off");assert not page.locator("#batteryIsolationConfirm").is_checked()
 state("run");click('[data-tool="scope"]');sel("#scopeSelect","alternator")
 assert "VPP" in page.locator("#scopeReadout").inner_text()
 sel("#scopeTimebase","20")
 assert page.locator("#tmSpeedInput").is_visible()
 page.locator("#tmSpeedInput").fill("100")
 assert page.locator("#tmSpeedValue").text_content()=="100"
 click("#tmDriveToggle");page.wait_for_timeout(4200);assert "00000.0" not in page.locator("#tmOdoTrip").inner_text();click("#tmDriveToggle")
 state("off");assert page.locator("#tmSpeedValue").text_content()=="0"
 assert page.locator("#tmSpeedInput").is_disabled()
 page.screenshot(path="scs-desktop.png",full_page=True)
 page.set_viewport_size({"width":390,"height":844})
 assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
 page.screenshot(path="scs-mobile.png",full_page=True)
 # representative mobile evidence interaction
 sel("#jobSelect","JOB-101");state("crank");dmm("dc","TP1","TP2");log()
 assert "1 ENTRIES" in page.locator("#entryCount").inner_text()
 assert not errors,errors
 print("Desktop + 390px mobile, all six scenarios, instrument inhibition, controls and no JS errors PASS")
 b.close()
