"""Phone-width Chromium regression for direct selection and clean exports."""
import io, os
from PIL import Image
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page=ctx.new_page()
    page.goto('http://localhost:8765/')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    page.locator('[data-drawer=shapePanel]').click()
    page.locator('#shapeKind').select_option('square')
    page.locator('#addShape').click()
    page.locator('#shapeKind').select_option('circle')
    page.locator('#addShape').click()
    canvas=page.locator('#stage')
    page.evaluate('scrollTo(0,0)')
    box=canvas.bounding_box()
    assert box
    def tap(x,y):
        box=canvas.bounding_box()
        page.touchscreen.tap(box['x']+x*box['width']/1200, box['y']+y*box['height']/900)
    # Square and circle share a position, but the square corners are exposed.
    tap(735,585)
    expect(page.locator('#layers [aria-pressed=true]')).to_have_text('Square')
    expect(page.locator('#shapeTransform')).to_be_visible()
    expect(page.locator('#selectionRing')).to_be_visible()
    page.locator('#shapeRight').click()
    expect(page.locator('#shapeAngle')).to_have_value('15')
    tap(600,450)
    expect(page.locator('#layers [aria-pressed=true]')).to_have_text('Circle')
    expect(page.locator('#shapeAngle')).to_have_value('0')
    with page.expect_download() as png:
        page.locator('#export').click()
    assert Image.open(png.value.path()).getpixel((600,450))[3]==255
    expect(page.locator('#saveState')).to_have_text('Autosaved on this device')
    page.reload()
    tap(716,585)
    expect(page.locator('#layers [aria-pressed=true]')).to_have_text('Square')
    expect(page.locator('#shapeAngle')).to_have_value('15')
    # A mostly transparent PNG should capture only its opaque pixels.
    im=Image.new('RGBA',(180,180),(0,0,0,0));im.paste((0,255,90,255),(75,75,105,105))
    f=io.BytesIO();im.save(f,'PNG')
    page.locator('#images').set_input_files(dict(name='overlay.png',mimeType='image/png',buffer=f.getvalue()))
    expect(page.locator('#layers [aria-pressed=true]')).to_have_text('overlay.png')
    tap(700,450)
    expect(page.locator('#layers [aria-pressed=true]')).to_have_text('Circle')
    tap(600,450)
    expect(page.locator('#layers [aria-pressed=true]')).to_have_text('overlay.png')
    expect(page.locator('#photoOnly')).to_be_visible()
    print('PASS: tap-select older and overlapping shapes, transparent photos, reopen, edit and export')
