"""Verify editable photo borders and exported/restored pixels on a phone viewport."""
import io,os
from PIL import Image
from playwright.sync_api import sync_playwright,expect

f=io.BytesIO();Image.new('RGB',(400,300),'blue').save(f,'PNG')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 page=ctx.new_page();page.goto('http://localhost:8765/')
 page.wait_for_function('navigator.serviceWorker.controller !== null')
 page.locator('#images').set_input_files(dict(name='blue.png',mimeType='image/png',buffer=f.getvalue()))
 expect(page.locator('#status')).to_have_text('1 image added.')
 page.locator('#photoBorder summary').click()
 page.locator('#photoBorderOn').check()
 page.locator('#photoBorderColor').fill('#ff0000')
 page.locator('#photoBorderWidth').fill('10')
 assert page.locator('#photoBorderValue').inner_text()=='10%'
 px=lambda q,x,y:q.evaluate('([x,y])=>[...document.querySelector("#stage").getContext("2d").getImageData(x,y,1,1).data]',[x,y])
 assert px(page,20,450)==[255,0,0,255]
 assert px(page,600,450)==[0,0,255,255]
 page.locator('#undo').click()
 assert px(page,55,450)==[0,0,255,255]
 page.locator('#redo').click()
 assert px(page,55,450)==[255,0,0,255]
 page.locator('[data-drawer=projectPanel]').click()
 with page.expect_download() as dl:page.locator('#backup').click()
 other=b.new_page();other.goto('http://localhost:8765/')
 other.wait_for_function('navigator.serviceWorker.controller !== null')
 other.locator('#restore').set_input_files(dl.value.path())
 expect(other.locator('#status')).to_have_text('Backup restored as a separate project.')
 assert px(other,55,450)==[255,0,0,255]
 with other.expect_download() as png:other.locator('#export').click()
 assert Image.open(png.value.path()).getpixel((55,450))==(255,0,0,255)
 print('PASS: color and thickness, undo/redo, backup restore and PNG border pixels')
