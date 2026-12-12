"""Phone-width Chromium: shape controls, canvas pinch and page scroll isolation."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page=ctx.new_page()
    page.goto('http://localhost:8765/')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    page.locator('[data-drawer=shapePanel]').click()
    page.locator('#shapeKind').select_option('arrow')
    page.locator('#addShape').click()
    expect(page.locator('#shapeTransform')).to_be_visible()
    initial=int(page.locator('#shapeScale').input_value())
    page.get_by_role('button',name='Make shape larger').tap()
    assert int(page.locator('#shapeScale').input_value())>initial
    page.get_by_role('button',name='Make shape smaller').tap()
    assert abs(int(page.locator('#shapeScale').input_value())-initial)<=1
    page.get_by_role('button',name='Rotate shape right').tap()
    expect(page.locator('#shapeAngle')).to_have_value('15')
    page.get_by_role('button',name='Rotate shape left').tap()
    expect(page.locator('#shapeAngle')).to_have_value('0')
    page.locator('#shapeAngle').press('ArrowRight')
    expect(page.locator('#shapeAngle')).to_have_value('1')
    page.get_by_role('button',name='Undo',exact=True).tap()
    expect(page.locator('#shapeAngle')).to_have_value('0')
    cdp=ctx.new_cdp_session(page)
    def touch(kind,*pts):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    page.evaluate('scrollTo(0,0)')
    box=page.locator('#stage').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    before=page.evaluate('window.scrollY')
    buffer_hash=lambda:page.locator('#stage').evaluate('(c)=>c.toDataURL()')
    start=buffer_hash()
    touch('touchStart',(x,y))
    for j in range(1,6):touch('touchMove',(x+4*j,y-11*j))
    touch('touchEnd')
    assert buffer_hash()!=start
    assert page.evaluate('window.scrollY')==before
    touch('touchStart',(x-20,y),(x+20,y))
    touch('touchMove',(x-39,y-23),(x+39,y+23))
    touch('touchEnd')
    assert abs(int(page.locator('#shapeAngle').input_value()))>15
    assert int(page.locator('#shapeScale').input_value())>initial
    assert page.evaluate('window.scrollY')==before
    expect(page.locator('#saveState')).to_have_text('Autosaved on this device')
    page.reload()
    page.locator('#jumpShape').click()
    assert abs(int(page.locator('#shapeAngle').input_value()))>15
    print('PASS: arrow resize/rotate, undo, touch drag/pinch/twist without page scroll, reload')
