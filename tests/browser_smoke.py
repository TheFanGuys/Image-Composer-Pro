"""Run from repo root with python -m http.server 8765 and Playwright + Chromium."""
import io
import os
from PIL import Image
from playwright.sync_api import sync_playwright, expect

url = "http://localhost:8765/"

def image_file(color, name):
    out = io.BytesIO()
    Image.new('RGB', (80, 60), color).save(out, 'PNG')
    return dict(name=name, mimeType='image/png', buffer=out.getvalue())

red = image_file('red', 'red.png')
blue = image_file('blue', 'blue.png')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.locator('#images').set_input_files([red, blue])
    expect(page.locator('#layers button')).to_have_count(2)
    expect(page.locator('#status')).to_have_text('2 images added.')
    assert page.evaluate("Array.from(document.querySelector('canvas').getContext('2d').getImageData(600,450,1,1).data)") == [0,0,255,255]
    page.locator('#layerActions summary').click()
    expect(page.get_by_role('button',name='Hide layer')).to_be_visible()
    assert page.get_by_role('button',name='Undo',exact=True).bounding_box()['width'] == 44
    assert page.get_by_role('button',name='Redo',exact=True).bounding_box()['height'] == 44
    assert page.locator('#undo svg').count() == 1 and page.locator('#redo svg').count() == 1
    page.get_by_role('button',name='Hide layer').click()
    expect(page.get_by_role('button',name='Show layer')).to_be_visible()
    assert page.evaluate("Array.from(document.querySelector('canvas').getContext('2d').getImageData(600,450,1,1).data)") == [255,0,0,255]
    page.locator('#undo').click()
    page.locator('#redo').click()
    page.locator('#undo').click()
    page.locator('#stage').scroll_into_view_if_needed()
    box = page.locator('#stage').bounding_box()
    x,y = box['x']+box['width']/2, box['y']+box['height']/2
    cdp = ctx.new_cdp_session(page)
    for event, points in [('touchStart',[(x-20,y),(x+20,y)]),('touchMove',[(x-39,y-22),(x+36,y+27)]),('touchEnd',[])]:
        cdp.send('Input.dispatchTouchEvent', {'type':event,'touchPoints':[{'x':a,'y':b,'id':i} for i,(a,b) in enumerate(points)]})
    assert abs(int(page.locator('#angle').input_value())) > 10
    page.locator("[data-drawer=projectPanel]").click()
    with page.expect_download() as gesture_dl:
        page.locator("#backup").click()
    import json
    saved = json.load(open(gesture_dl.value.path()))
    assert saved["scene"]["layers"][1]["scale"] > (1200 / 80) * .62 * 1.5
    page.locator('#name').fill('Shop poster')
    page.locator('#save').click()
    expect(page.locator('#status')).to_have_text('Saved on this device.')
    page.reload()
    expect(page.locator('#name')).to_have_value('Shop poster')
    expect(page.locator('#layers button')).to_have_count(2)
    with page.expect_download() as dl:
        page.locator('#export').click()
    assert Image.open(dl.value.path()).size == (1200,900)
    page.locator("[data-drawer=projectPanel]").click()
    with page.expect_download() as dl:
        page.locator('#backup').click()
    backup = dl.value.path()
    other = browser.new_page()
    other.goto(url)
    other.wait_for_function("navigator.serviceWorker.controller !== null")
    other.locator('#restore').set_input_files(backup)
    expect(other.locator('#name')).to_have_value('Shop poster')
    expect(other.locator('#layers button')).to_have_count(2)
    ctx.set_offline(True)
    page.reload()
    expect(page.locator('#name')).to_have_value('Shop poster')
    expect(page.locator('#layers button')).to_have_count(2)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    ctx.set_offline(False)
    page.get_by_role('link',name='Meme Vault').click()
    page.locator('#files').set_input_files(red)
    expect(page.locator('#status')).to_have_text('1 locally saved memes')
    with page.expect_download() as dl:
        page.locator('#backup').click()
    vault_backup=dl.value.path()
    other.goto(url+'meme-vault.html')
    expect(other.locator('#status')).to_have_text('0 locally saved memes')
    other.locator('#restore').set_input_files(vault_backup)
    expect(other.locator('#status')).to_have_text('1 locally saved memes')
    page.get_by_role('button',name='Open in Composer').click()
    expect(page.locator('#layers button')).to_have_count(3)
    expect(page.locator('#status')).to_have_text('Vault image added as a layer.')
    assert not errors, errors
    print('PASS: layered pixels, touch pinch/rotate, undo/redo, reload, PNG, new-browser restore, offline reload, vault backup/restore and handoff')
