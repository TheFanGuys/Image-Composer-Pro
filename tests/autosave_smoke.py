"""Run against the repo on port 8765 with Playwright and Chromium."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page=ctx.new_page()
    page.goto('http://localhost:8765/')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    ctx.set_offline(True)

    def drawer(name): page.locator(f'[data-drawer={name}Panel]').click()
    def shape(name):
        drawer('shape');page.locator('#shapeKind').select_option(name);page.locator('#addShape').click()
        expect(page.locator('#saveState')).to_have_text('Autosaved on this device')
    def rename(name):
        drawer('project');page.locator('#name').fill(name)
        expect(page.locator('#saveState')).to_have_text('Autosaved on this device')
    shape('star')
    rename('First creation')
    page.locator('#new').click()
    expect(page.locator('#status')).to_have_text('New composition.')
    shape('circle')
    rename('Second creation')
    page.close()
    page=ctx.new_page()
    page.goto('http://localhost:8765/')
    expect(page.locator('#layers button')).to_have_text('Circle')
    drawer('project')
    expect(page.locator('#name')).to_have_value('Second creation')
    expect(page.locator('#projects img')).to_have_count(2)
    expect(page.locator('#projectCount')).to_have_text('2 saved')
    page.locator('#projectSearch').fill('first')
    expect(page.locator('#projects button')).to_have_count(1)
    page.get_by_role('button',name='First creation',exact=True).click()
    expect(page.locator('#layers button')).to_have_text('Star')
    # Exercise lifecycle flush immediately after an edit, without waiting for the debounce timer.
    drawer('project')
    page.locator('#name').evaluate("(e)=>{e.value='Renamed offline';e.dispatchEvent(new Event('input'));window.dispatchEvent(new Event('pagehide'));}")
    expect(page.locator('#saveState')).to_have_text('Autosaved on this device')
    page.reload()
    expect(page.locator('#name')).to_have_value('Renamed offline')
    print('PASS: offline autosave, reopen without Save, gallery thumbnails and search, lifecycle flush')
