from pathlib import Path
from playwright.sync_api import sync_playwright
file=Path(__file__).resolve().parent.parent/"index.html"
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(file.as_uri())
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert page.get_by_role("link",name="Return to Trace Method homepage").get_attribute("href")=="https://tracemethod.co.uk/"
    cases=page.evaluate("JSON.parse(document.getElementById('kb').textContent).validated_scenarios")
    page.locator('[data-test="TP-05"]').click()
    assert page.locator("#capture").is_disabled()
    page.locator('[data-test="TP-03"]').click()
    page.locator("#capture").click()
    assert page.locator("#high").inner_text()=="5.6"
    assert page.locator("#low").inner_text()=="—"
    assert page.locator("#mass").inner_text()=="—"
    page.locator("#role").select_option("technician")
    page.locator('[data-test="TP-05"]').click()
    page.locator("#capture").click()
    assert page.locator("#low").inner_text()=="5.5"
    assert page.locator("#mass").inner_text()=="476"
    page.locator("#role").select_option("owner")
    assert page.locator("#low").inner_text()=="—"
    assert page.locator("#capture").is_disabled()
    page.locator("#architecture").select_option("BEV_HV")
    assert "Architecture mismatch" in page.locator("#gate").inner_text()
    assert page.locator("#submit").is_disabled()
    page.locator("#role").select_option("technician")
    for i,c in enumerate(cases):
        if i==0: page.locator("#reset").click()
        else: page.locator("#scenario").select_option(str(i))
        f=c["review_fixture"]
        for tp in f["mandatory"]:
            page.locator('[data-test="'+tp+'"]').click()
            page.locator("#capture").click()
        assert "Evidence gate ready" in page.locator("#gate").inner_text(), c["scenario_id"]
        assert page.locator("#submit").is_disabled()
        for stage in range(7):
            page.locator('[data-stage="'+str(stage)+'"]').click()
            page.locator("#stageDone").check()
        page.locator("#claim").select_option(f["claim"])
        page.locator("#submit").click()
        expected=c["evidence_gate"]["stage_8_outcome"].replace("_"," ")
        assert expected in page.locator("#final").inner_text(), c["scenario_id"]
        page.locator("#verification").click()
        assert "Verification record acknowledged" in page.locator("#final").inner_text()
    page.locator("#scenario").select_option("0")
    for tp in cases[0]["review_fixture"]["mandatory"]:
        page.locator('[data-test="'+tp+'"]').click()
        page.locator("#capture").click()
    page.locator('[data-test="TP-01"]').click()
    page.locator("#measure-ecv_current_a").fill("0")
    page.locator("#measure-ecv_current_a").dispatch_event("change")
    assert "Contradictory evidence" in page.locator("#gate").inner_text()
    page.locator("#restoreProbe").click()
    assert "Evidence gate ready" in page.locator("#gate").inner_text()
    for width,height in [(390,844),(1440,900)]:
        page.set_viewport_size({"width":width,"height":height})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.screenshot(path=f"accd-review-{width}.png",full_page=True)
    assert not errors,errors
    print("Real browser: all six case paths, split telemetry, role lock, architecture mismatch, changed numerical measurement, restore, mobile/desktop layout and verification PASS")
    browser.close()
