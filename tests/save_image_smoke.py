"""Phone-width Chromium: numbered projects, offline PNG, simulated file share and reopening."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    ctx.add_init_script("""Object.defineProperty(navigator,'canShare',{value:x=>window.mockShare && x.files[0] instanceof File});Object.defineProperty(navigator,'share',{value:async x=>{window.shared={name:x.files[0].name,size:x.files[0].size,active:navigator.userActivation.isActive};if(window.mockShare==='fail')throw new DOMException('No activation','NotAllowedError');}});""")
    page=ctx.new_page();page.goto('http://localhost:8765/')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    ctx.set_offline(True)
    def shape(kind):
        page.locator('[data-drawer=shapePanel]').click();page.locator('#shapeKind').select_option(kind);page.locator('#addShape').click()
    shape('arrow')
    page.evaluate("window.mockShare='ok'")
    page.get_by_role('button',name='Save Image',exact=True).tap()
    expect(page.locator('#status')).to_have_text('Image 001 saved to Gallery.')
    page.wait_for_function('window.shared && window.shared.size>0')
    assert page.evaluate('shared.name')=='Image 001.png'
    assert page.evaluate('shared.active')
    page.get_by_role('button',name='New Project',exact=True).tap()
    expect(page.locator('#empty')).to_be_visible()
    shape('star')
    page.evaluate("window.mockShare='fail'")
    page.get_by_role('button',name='Save Image',exact=True).tap()
    expect(page.locator('#imageActions')).to_be_visible()
    with page.expect_download() as dl: page.locator('#imageDownload').click()
    assert dl.value.suggested_filename=='Image 002.png'
    page.reload()
    page.locator('#gallery').click()
    expect(page.locator('#projects img')).to_have_count(2)
    page.get_by_role('button',name='Image 001',exact=True).click()
    expect(page.locator('#layers button')).to_have_text('Arrow')
    page.locator('#jumpShape').click()
    page.locator('#shapeRight').click()
    expect(page.locator('#shapeAngle')).to_have_value('15')
    with page.expect_download() as dl: page.locator('#export').click()
    assert dl.value.suggested_filename=='Image 001.png'
    page.locator('#gallery').click()
    expect(page.locator('#projectCount')).to_have_text('2 saved')
    assert page.evaluate("new Promise((ok,no)=>{let o=indexedDB.open('image-composer-pro',1);o.onsuccess=()=>{let db=o.result;let r=db.transaction(['projects','assets']).objectStore('projects').get('active');r.onsuccess=()=>{let t=db.transaction('assets').objectStore('assets').get('finished:'+r.result);t.onsuccess=()=>{ok(t.result?.type==='image/png'&&t.result.size>0);db.close()}}};o.onerror=no})")
    print('PASS: numbered creations, native file-share call and fallback, saved PNG, offline gallery reopen and editing')
