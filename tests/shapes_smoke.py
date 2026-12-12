"""Run with the repo served on localhost:8765 and CHROMIUM set as needed."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"), args=["--no-sandbox"])
    ctx = browser.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://localhost:8765/")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    expect(page.locator("#shapeKind option")).to_have_count(12)
    ctx.set_offline(True)
    expect(page.locator("#layerControls")).to_be_hidden()
    expect(page.locator("#projectPanel")).to_be_hidden()
    page.locator("[data-drawer=shapePanel]").click()
    page.locator("#shapeKind").select_option("square")
    page.locator("#addShape").click()
    expect(page.locator("#shapeStyle")).to_be_visible()
    expect(page.locator("#cutout")).to_be_disabled()
    def color(key,value):
        page.locator(key).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))}",value)
    def px(x,y,target=page):
        return target.evaluate("([x,y])=>[...document.querySelector('#stage').getContext('2d').getImageData(x,y,1,1).data]",[x,y])
    color("#shapeColor","#ff0000")
    assert px(600,450)==[255,0,0,255]
    page.locator("#shapeFill").select_option("outline")
    color("#shapeStroke","#00ff00")
    assert px(600,450)==[0,0,0,0]
    assert px(600,288)==[0,255,0,255]
    page.locator("#undo").click()
    assert px(600,288)==[255,255,255,255]
    page.locator("#redo").click()
    assert px(600,288)==[0,255,0,255]
    page.locator("#shapeFill").select_option("gradient")
    color("#shapeEnd","#0000ff")
    assert px(470,450)[0]>px(730,450)[0]
    assert px(470,450)[2]<px(730,450)[2]
    page.locator("#shapeBorder").check()
    assert px(600,288)==[0,255,0,255]
    page.locator("[data-drawer=layerPanel]").click()
    expect(page.locator("#photoOnly")).to_be_hidden()
    page.locator("#layerActions summary").click()
    page.locator("#lock").click()
    page.locator("#jumpShape").click()
    expect(page.locator("#shapeColor")).to_be_disabled()
    page.locator("[data-drawer=layerPanel]").click()
    page.locator("#lock").click()
    page.locator("[data-drawer=projectPanel]").click()
    page.locator("#save").click()
    expect(page.locator("#status")).to_have_text("Saved on this device.")
    page.reload()
    page.locator("#jumpShape").click()
    expect(page.locator("#shapeFill")).to_have_value("gradient")
    page.locator("[data-drawer=projectPanel]").click()
    with page.expect_download() as dl:
        page.locator("#backup").click()
    other=browser.new_page()
    other.goto("http://localhost:8765/")
    other.wait_for_function("navigator.serviceWorker.controller !== null")
    other.locator("#restore").set_input_files(dl.value.path())
    other.locator("#jumpShape").click()
    expect(other.locator("#shapeFill")).to_have_value("gradient")
    assert px(600,288,other)==[0,255,0,255]
    with other.expect_download() as png:
        other.locator("#export").click()
    from PIL import Image
    assert Image.open(png.value.path()).getpixel((600,288))==(0,255,0,255)
    assert not errors, errors
    print("PASS: offline shape controls, solid/outline/gradient pixel checks, lock, undo/redo, project restore and PNG")
