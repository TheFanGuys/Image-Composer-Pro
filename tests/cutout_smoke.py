"""Check that graph cut removes background *inside* the lasso, retains the subject and survives persistence."""
import io, os
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect
im=Image.new('RGB',(240,240),(40,110,140))
ImageDraw.Draw(im).ellipse((65,42,175,200),fill=(238,118,40))
f=io.BytesIO();im.save(f,'PNG')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844})
 page=ctx.new_page();page.goto('http://localhost:8765/')
 page.wait_for_function('navigator.serviceWorker.controller !== null')
 page.locator('#images').set_input_files(dict(name='test.png',mimeType='image/png',buffer=f.getvalue()))
 expect(page.locator('#status')).to_have_text('1 image added.')
 ctx.set_offline(True)
 page.locator('#cutout').click()
 cv=page.locator('#cutPreview');box=cv.bounding_box()
 def point(x,y):return box['x']+x/240*box['width'],box['y']+y/240*box['height']
 points=[(33,33),(100,25),(200,30),(211,110),(205,220),(120,224),(35,220),(30,110),(33,33)]
 page.mouse.move(*point(*points[0]));page.mouse.down()
 for pos in points[1:]:page.mouse.move(*point(*pos),steps=4)
 page.mouse.up();page.locator('#detect').click()
 expect(page.locator('#cutStatus')).to_contain_text('Refine the edges',timeout=13500)
 expect(page.locator('#smoothEdge')).to_be_enabled()
 page.locator('#smoothEdge').fill('3')
 page.locator('#applyCut').click()
 expect(page.locator('#status')).to_have_text('Cutout applied. Original kept.')
 def px(x,y):return page.evaluate('([x,y])=>Array.from(document.querySelector("#stage").getContext("2d").getImageData(x,y,1,1).data)',[x,y])
 assert px(300,380)[3]==0 # inside drawn loop but far from subject
 assert px(600,450)==[238,118,40,255]
 page.reload();expect(page.locator('#layers button')).to_have_count(1)
 assert px(300,380)[3]==0
 page.locator('[data-drawer=projectPanel]').click()
 with page.expect_download() as dl:page.locator('#backup').click()
 other=b.new_page()
 other.goto('http://localhost:8765/');other.wait_for_function('navigator.serviceWorker.controller !== null')
 other.locator('#restore').set_input_files(dl.value.path())
 expect(other.locator('#status')).to_have_text('Backup restored as a separate project.')
 assert other.evaluate('document.querySelector("#stage").getContext("2d").getImageData(300,380,1,1).data[3]')==0
 with page.expect_download() as png:page.locator('#export').click()
 assert Image.open(png.value.path()).getpixel((300,380))[3]==0
 page.locator('[data-drawer=layerPanel]').click()
 page.locator('#clearMask').click()
 assert px(300,380)==[40,110,140,255]
 print('PASS: offline worker removes background within rough loop, preserves source, mask persists and restores; PNG transparency verified')
