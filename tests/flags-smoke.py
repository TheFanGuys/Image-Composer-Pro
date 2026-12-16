"""Test searchable flag stickers, persistence, offline and PNG exports at phone width."""
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8770/'
with sync_playwright() as p:
    chrome = '/workspace/shared/forgotten-law-treaties/browsers/chrome-headless-shell-linux64/chrome-headless-shell'
    from pathlib import Path
    import os
    launch={'executable_path':os.environ['CHROME']} if 'CHROME' in os.environ else {'executable_path':chrome} if Path(chrome).is_file() else {}
    b=p.webkit.launch() if os.environ.get('ENGINE')=='webkit' else p.chromium.launch(**launch,args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,accept_downloads=True)
    page=c.new_page()
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_selector('html[data-ready]')
    page.evaluate("async()=>{await navigator.serviceWorker.ready; if(!navigator.serviceWorker.controller) await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));}")
    def flags():
        if page.locator('#done').is_visible():page.locator('#done').tap()
        page.locator('[data-tool=stickers]').tap()
        tab=page.get_by_role('button',name='Flags',exact=True)
        if tab.get_attribute('aria-pressed')!='true':tab.tap()
        expect(page.get_by_role('combobox',name='Category')).to_be_visible()
    def add(group,search,name):
        page.get_by_role('combobox',name='Category').select_option(label=group)
        page.get_by_role('searchbox',name='Search stickers').fill(search)
        tile=page.get_by_role('button',name='Add '+name,exact=True)
        expect(tile).to_be_visible()
        tile.locator('img').evaluate("el => el.decode()")
        tile.tap()
        expect(page.locator('#what')).to_have_text(name)
    flags()
    more=page.get_by_role('button',name='Show more',exact=True)
    expect(more).to_be_visible()
    more.tap()
    expect(page.locator('#stickerGrid button.s')).to_have_count(80)
    add('U.S. states','minnesota','Minnesota')
    flags()
    add('Countries','nepal','Nepal')
    page.locator('#export').tap()
    page.locator('#outFormat').get_by_text('PNG').tap()
    with page.expect_download() as download:page.locator('#outSave').tap()
    with Image.open(download.value.path()) as export:
        assert export.format=='PNG' and len(export.convert('RGBA').resize((70,70)).getcolors(4_900))>3
    page.locator('#out [data-close]').tap()
    c.set_offline(True)
    page.reload()
    page.wait_for_selector('html[data-ready]')
    page.locator('#layersBtn').tap()
    expect(page.locator('#layerList')).to_contain_text('Nepal')
    expect(page.locator('#layerList')).to_contain_text('Minnesota')
    page.locator('#layersBtn').tap()
    flags()
    add('U.S. states','arizona','Arizona')
    assert not errors,errors
    print('PASS: phone-sized sticker grid, Show more, state and country filtering, PNG export, offline reload/add and saved layers.')
