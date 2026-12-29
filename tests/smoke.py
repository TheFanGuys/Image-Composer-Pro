"""Drives the editor at phone size in Chromium. Serve the repo folder, then:  python tests/smoke.py [url]"""
import io,json,sys
from PIL import Image
from playwright.sync_api import sync_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8770/'
bad=[]
def ok(name,v,info=''):
    print(('PASS ' if v else 'FAIL ')+name,info if not v else '');v or bad.append(name)
def jpg(w,h,color):
    f=io.BytesIO();Image.new('RGB',(w,h),color).save(f,'JPEG',quality=90);return dict(name=f'{w}x{h}.jpg',mimeType='image/jpeg',buffer=f.getvalue())
ACTIVE="""async()=>{await new Promise(r=>setTimeout(r,700));const db=await new Promise(r=>{const q=indexedDB.open('image-composer-pro');q.onsuccess=()=>r(q.result)});const g=k=>new Promise(r=>{const q=db.transaction('projects').objectStore('projects').get(k);q.onsuccess=()=>r(q.result)});const p=await g(await g('active'));db.close();delete p.thumbnail;return p}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,accept_downloads=True)
    pg=c.new_page();pg.set_default_timeout(8000);errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(URL);pg.wait_for_selector('html[data-ready]');pg.wait_for_timeout(500)
    doc=lambda:pg.evaluate(ACTIVE)
    box=lambda:pg.evaluate("()=>{const r=document.querySelector('#stage').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
    def at(x,y):a=box();return a[0]+a[2]*x,a[1]+a[3]*y
    px=lambda x,y:pg.evaluate("([x,y])=>[...document.querySelector('#stage').getContext('2d').getImageData(x,y,1,1).data]",[x,y])
    cdp=c.new_cdp_session(pg)
    def T(t,pts):cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':a,'y':d,'id':i} for i,(a,d) in enumerate(pts)]})
    def drag(a,z,n=8):
        T('touchStart',[a])
        for i in range(1,n+1):T('touchMove',[(a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n)])
        T('touchEnd',[]);pg.wait_for_timeout(120)
    def slider(label,v):pg.evaluate("([l,v])=>{const e=document.querySelector(`#tray input[type=range][aria-label=\"${l}\"]`);e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}",[label,v])
    tool=lambda t:pg.click(f'[data-tool={t}]')
    # touch
    pg.touchscreen.tap(*at(.5,.115));ok('tap picks a small line of text',pg.inner_text('#what')=='Top line',pg.inner_text('#what'))
    d0=doc()['layers'][1];x,y=at(.5,.115)
    T('touchStart',[(x-30,y+30)]);T('touchStart',[(x-30,y+30),(x+30,y-25)])
    for k in range(1,8):T('touchMove',[(x-30-k*6,y+30+k*3),(x+30+k*6,y-25-k)])
    T('touchEnd',[]);d1=doc()['layers'][1]
    ok('pinching around a small layer resizes it',d1['scale']>d0['scale']*1.3,(d0['scale'],d1['scale']))
    pg.click('#undo');ok('undo restores it',abs(doc()['layers'][1]['scale']-d0['scale'])<1e-9)
    pg.touchscreen.tap(*at(.5,.28));drag(at(.5,.28),at(.508,.62));m=doc()['layers'][2];ok('drag moves, center snaps',m['x']==.5 and m['y']>.5,m['x']);
    a=box();cs=pg.evaluate("[...document.querySelectorAll('#marks .knob')].map(k=>[+k.getAttribute('cx'),+k.getAttribute('cy')])");mt=pg.evaluate("()=>{const r=document.querySelector('#mat').getBoundingClientRect();return [r.x,r.y]}")
    k=(cs[2][0]+mt[0],cs[2][1]+mt[1]);drag(k,(k[0]+20,k[1]+14));ok('corner handle resizes',doc()['layers'][2]['scale']>m['scale']*1.08)
    # text
    tool('toutline');slider('Outline',12);tool('font');pg.click('.fontpick >> text=Meme');t=doc()['layers'][2]['text'];ok('outline and font saved',t['strokeWidth']==12 and t['font']=='poster',t)
    pg.click('#done');tool('addtext');pg.keyboard.type('Hello');ok('typing replaces the new text',doc()['layers'][-1]['text']['value']=='Hello')
    n=len(doc()['layers']);pg.click('#del');ok('delete',len(doc()['layers'])==n-1);pg.click('#toast button');ok('delete can be undone',len(doc()['layers'])==n)
    # shape, color, background
    pg.evaluate("document.querySelector('#done').click()");tool('addshape');pg.click('#tray [aria-label=Square]');pg.click('#tray [data-c="#1f6feb"]');pg.wait_for_timeout(100);ok('shape color on canvas',px(540,675)==[31,111,235,255],px(540,675))
    # stretch a shape by its sides
    def side(i):return pg.evaluate("i=>{const r=document.querySelectorAll('#marks .side')[i].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",i)
    m=doc()['layers'][-1];k=side(1);drag(k,(k[0]+50,k[1]));e=doc()['layers'][-1];ok('side handle stretches width only',e['shape']['w']>e['shape']['h']*1.2 and e['scale']==m['scale'] and e['x']>m['x'] and e['y']==m['y'],e)
    k=side(1);drag(k,(k[0]-47,k[1]));e=doc()['layers'][-1];ok('sides catch at a true square',e['shape']['w']==e['shape']['h'],e['shape'])
    pg.click('#undo');pg.click('#undo');ok('undo restores the shape',doc()['layers'][-1]['shape']==m['shape'])
    # order
    pg.click('#layersBtn');g=pg.locator('#layerList .grip').first.bounding_box();drag((g['x']+20,g['y']+20),(g['x']+20,g['y']+20+108));L=[l['name'] for l in doc()['layers']];ok('drag to reorder layers',L[-3]=='Square',L)
    # new project with phone-size photos
    def start(name,files):
        pg.click('#openProjects');pg.click('#newProject')
        with pg.expect_file_chooser() as f:pg.click(f'#starters button:has-text("{name}")')
        f.value.set_files(files);pg.wait_for_function("!document.querySelector('dialog[open]')",timeout=40000);pg.wait_for_timeout(400)
    start('Before and after',[jpg(8064,6048,(200,30,30)),jpg(3024,4032,(30,160,60))]);e=doc()
    ok('48 megapixel photo opens',len(e['layers'])==4 and px(900,300)[0]>180 and px(900,1000)[1]>140,(px(900,300),px(900,1000)));ok('before and after gap',px(540,675)==[255]*4,px(540,675))
    start('Photo grid',[jpg(900,600,c) for c in [(255,0,0),(0,255,0),(0,0,255)]]);ok('photo grid',len(doc()['layers'])==3 and px(540,200)[0]>240 and px(200,900)[1]>240 and px(900,900)[2]>240)
    start('Meme',[jpg(1000,800,(90,90,90))]);e=doc();ok('meme fits its photo',(e['width'],e['height'])==(1200,960) and e['layers'][1]['text']['caps'])
    # photo tools
    pg.click('#layersBtn');pg.click('#layerList [aria-label^=Unlock]');pg.click('#layersBtn');pg.evaluate("document.querySelector('#done').click()");pg.touchscreen.tap(*at(.5,.5));ok('photo selected',pg.is_visible('[data-tool=crop]'))
    tool('adjust');q=px(600,480);slider('Brightness',60);pg.wait_for_timeout(150);ok('brightness',px(600,480)[0]>q[0]+40,(q,px(600,480)));slider('Blur',30);pg.click('.look >> text=Mono')
    tool('pborder');pg.click('#tray [data-c="#d92d20"]');pg.wait_for_timeout(150);ok('border on canvas',px(4,480)[:3]==[217,45,32],px(4,480));slider('Round',40);pg.wait_for_timeout(150);ok('round corners',px(2,2)[3]==0)
    tool('crop');pg.click('#cropRatios >> text=Square');pg.click('#cropApply');l=doc()['layers'][0];ok('crop',abs(l['crop']['w']*1000-l['crop']['h']*800)<2,l.get('crop'))
    tool('shadow');slider('Size',50);full=doc()
    # export
    pg.click('#export');pg.click('#outFormat >> text=PNG');pg.wait_for_selector('#outSave:enabled')
    with pg.expect_download() as d:pg.click('#outSave')
    im=Image.open(d.value.path()).convert('RGBA');pts=[(600,480),(300,700),(5,5)];ok('export matches canvas',im.size==(1200,960) and all(list(im.getpixel(z))==px(*z) for z in pts),[(im.getpixel(z),px(*z)) for z in pts]);pg.click('#out [data-close]')
    # backup, restore, projects
    pg.click('#openProjects')
    with pg.expect_download() as d:pg.click('#backup')
    count=lambda:pg.locator('#projectGrid .card').count()
    n0=count();pg.set_input_files('#restore',d.value.path());pg.wait_for_function("!document.querySelector('dialog[open]')");r=doc();strip=lambda s:[{k:v for k,v in l.items() if k not in('id','asset')} for l in s['layers']]
    ok('backup keeps every setting',strip(r)==strip(full) and r['id']!=full['id'])
    pg.click('#openProjects');pg.wait_for_timeout(300);ok('restored separately',count()==n0+1,(n0,count()))
    pg.click('#saveVersion');pg.wait_for_selector('.ver');pg.locator('.card .ic').first.click();pg.click('.more >> text=Delete');pg.wait_for_timeout(500);ok('project can be deleted',count()==n0,count());pg.click('#toast button');pg.wait_for_timeout(400);ok('and brought back',count()==n0+1)
    pg.wait_for_function("!document.querySelector('#clean').disabled",timeout=3000) if 0 else None
    pg.click('#projects [data-close]')
    # offline
    pg.wait_for_function("navigator.serviceWorker.controller!==null");pg.wait_for_timeout(2500);c.set_offline(True);pg.reload();pg.wait_for_selector('html[data-ready]');pg.wait_for_timeout(500)
    ok('opens with no signal',pg.evaluate("document.fonts.check('20px Anton')") and pg.is_visible('#tools'));tool('stickers')
    pg.fill('#tray input[type=search]','fire');pg.wait_for_timeout(300);pg.click('.dense .s[aria-label="Add Fire"]');pg.wait_for_timeout(900);l=doc()['layers'][-1];ok('emoji offline',l['name']=='Fire' and bool(l.get('asset')),l['name']);pg.click('#done')
    tool('stickers');pg.click('#tray >> text="Icons"');pg.fill('#tray input[type=search]','wrench');pg.wait_for_timeout(300);pg.click('.dense .s >> nth=0');pg.click('#tray [data-c="#ffd23f"]');l=doc()['layers'][-1];ok('icon can be recolored',l['shape']['kind']=='icon' and l['shape']['color']=='#ffd23f',l['name'])
    pg.click('#done');c.set_offline(False)
    for style,word,want in [('Work','arizona','Arizona'),('Wild','wolf head','Wolf head'),('Faith','three','Three crosses')]:
        tool('stickers');pg.click('#tray >> text="Icons"');pg.click(f'#tray >> text="{style}"');pg.fill('#tray input[type=search]',word);pg.click(f'.dense .s[aria-label="Add {want}"]');ok('icon pack '+style,doc()['layers'][-1]['name']==want);pg.click('#done')
    tool('stickers');pg.click('#tray >> text="Flags"');pg.fill('#tray input[type=search]','texas');pg.click('.dense .s[aria-label="Add Texas flag"]');pg.wait_for_timeout(800);ok('state flag',doc()['layers'][-1]['name']=='Texas flag');ok('state flag is full size',pg.evaluate("async()=>{const r=await Promise.all('ga in me tx'.split(' ').map(async k=>{const b=await createImageBitmap(await (await fetch('./emoji/us/'+k+'.webp')).blob());return b.width}));return r.every(w=>w===1024)}"));pg.click('#done')
    tool('stickers');pg.click('#tray >> text="Emoji"');pg.click('#tray >> text="Flat"');pg.fill('#tray input[type=search]','fire');pg.click('.dense .s[aria-label="Add Fire"]');pg.wait_for_timeout(800);ok('flat emoji',doc()['layers'][-1]['name']=='Fire');pg.click('#done')
    tool('stickers');pg.click('#tray >> text="Art"');pg.select_option('#tray select','Faith');ok('verse stickers',pg.locator('.stk').count()==18);pg.click('.stk [aria-label="Add Pray First"]');pg.wait_for_timeout(800);ok('verse sticker adds',doc()['layers'][-1]['name']=='Pray First');pg.click('#done')
    pg.click('#export');ok('credit reminder','game-icons.net' in pg.inner_text('#outNote'));pg.click('#out [data-close]')
    c.set_offline(True);pg.reload();pg.wait_for_selector('html[data-ready]');tool('stickers');pg.click('#tray >> text="Icons"');pg.click('#tray >> text="Wild"');pg.wait_for_selector('.dense .s',timeout=6000);ok('opened pack stays offline',True);pg.click('#trayClose')
    l=doc()['layers'][-1]
    pg.click('#openProjects')
    with pg.expect_download() as d:pg.click('#backup')
    pg.set_input_files('#restore',d.value.path());pg.wait_for_function("!document.querySelector('dialog[open]')");ok('icon survives a backup',doc()['layers'][-1]['name']==l['name'] and any(x.get('credit') for x in doc()['layers']))
    tool('stickers');pg.click('#tray >> text="Art"');pg.wait_for_selector('.stk img');pg.click('.stk button.s');pg.wait_for_timeout(700);ok('art sticker offline',pg.is_visible('#done'));c.set_offline(False)
    # curved text
    if pg.is_visible('#done'):pg.click('#done')
    pg.click('[data-tool=addtext]');pg.keyboard.type('CURVED WORDS');tool('curve');slider('Curve',60);t=doc()['layers'][-1];ok('curve is saved',t['text']['curve']==60,t['text']);pg.click('#done')
    r=pg.evaluate('''async()=>{const m=await import('/app/text.js'),out={};for(const kind of ['slam','karaoke','roll'])for(const at of [.3,3]){const cv=document.createElement('canvas');cv.width=cv.height=500;const g=cv.getContext('2d');g.translate(250,250);m.paintText(g,{...m.textDefaults,value:'one two three',size:50,curve:50,fill:'gradient'},undefined,{kind,at,span:1.6,cues:[]});out[kind+at]=g.getImageData(0,0,500,500).data.filter((v,i)=>i%4==3&&v>99).length;}return out}''');ok('curved words animate',all(r[k+'3']>1500 for k in ['slam','karaoke','roll']) and r['slam0.3']<r['slam3'] and r['roll0.3']<r['roll3'],r)
    # drawing on the picture
    n=len(doc()['layers']);pg.click('[data-tool=draw]');drag(at(.2,.3),at(.5,.4));drag(at(.2,.5),at(.5,.6));l=doc()['layers'];ok('pen strokes share a layer',len(l)==n+1 and l[-1]['shape']['kind']=='ink' and len(l[-1]['shape']['ink'])==2,l[-1]['name'])
    pg.click('#undo');ok('undo takes back one stroke',len(doc()['layers'][-1]['shape']['ink'])==1)
    for t in ['Arrow','Line','Circle','Box']:pg.click(f'#tray >> text="{t}"');drag(at(.25,.3),at(.7,.6))
    l=doc()['layers'];ok('arrow, line, circle and box',[x['name'] for x in l[-4:]]==['Arrow','Line','Circle','Box'] and len(l)==n+5 and abs(l[-1]['x']-.475)<.02 and abs(l[-1]['y']-.45)<.02,[x['name'] for x in l[-4:]])
    T('touchStart',[at(.4,.4)]);T('touchStart',[at(.4,.4),at(.6,.6)])
    for k in range(1,6):T('touchMove',[at(.4-k*.02,.4-k*.02),at(.6+k*.02,.6+k*.02)])
    T('touchEnd',[]);ok('two fingers zoom, not draw',len(doc()['layers'])==n+5 and pg.is_visible('#unzoom'));pg.click('#unzoom')
    pg.click('#tray >> text="Add a note"');pg.keyboard.type('Bad bolt');e=doc()['layers'][-1];ok('note',e['text']['value']=='Bad bolt' and e['text']['plate']=='box',e.get('text'));pg.click('#done')
    pg.touchscreen.tap(*at(.7,.45));ok('a mark can be picked after',pg.inner_text('#what')=='Box',pg.inner_text('#what'));pg.click('#done')
    # hide something: left half white, right half black stripes would average to gray
    st=Image.new('RGB',(1200,900),'white')
    for i in range(0,1200,20):st.paste((0,0,0),(i,0,i+10,900))
    f=io.BytesIO();st.save(f,'PNG');stripes=dict(name='plate.png',mimeType='image/png',buffer=f.getvalue())
    spread=lambda x0,y0,x1,y1:pg.evaluate("([a,b,c,d])=>{const g=document.querySelector('#stage').getContext('2d').getImageData(a,b,c-a,d-b).data;let lo=255,hi=0;for(let i=0;i<g.length;i+=4){lo=Math.min(lo,g[i]);hi=Math.max(hi,g[i])}return hi-lo}",[x0,y0,x1,y1])
    start('Meme',[stripes]);pg.click('#layersBtn');pg.click('#layerList [aria-label^=Unlock]');pg.click('#layersBtn');pg.evaluate("document.querySelector('#done').click()");pg.touchscreen.tap(*at(.5,.5))
    ok('stripes show before',spread(500,400,700,500)>240,spread(500,400,700,500));tool('hide');pg.wait_for_timeout(200)
    hv=lambda x,y:(lambda r:(r[0]+r[2]*x,r[1]+r[3]*y))(pg.evaluate("()=>{const r=document.querySelector('#hideView').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}"))
    drag(hv(.3,.3),hv(.7,.7))
    for style in ['Blocks','Solid','Blur']:pg.click(f'#hideStyle >> text={style}')
    pg.click('#hideApply');pg.wait_for_timeout(300);v=doc()['layers'][0]['hides'];ok('hidden spot leaves no stripes',len(v)==1 and spread(420,330,780,570)<70 and spread(20,400,200,500)>240,(v,spread(420,330,780,570)))
    tool('hide');pg.wait_for_timeout(200);T('touchStart',[hv(.1,.1)]);T('touchStart',[hv(.1,.1),hv(.2,.2)])
    for k in range(1,6):T('touchMove',[hv(.1-.01*k,.1-.01*k),hv(.2+.03*k,.2+.03*k)])
    T('touchEnd',[]);pg.wait_for_timeout(150);ok('pinch zooms in Hide',pg.is_visible('#hideFit'));pg.click('#hideFit');drag(hv(.5,.5),hv(.4,.5));pg.click('#hideShape >> text=Oval');pg.click('#hideApply');w=doc()['layers'][0]['hides'];ok('spot moves and turns oval',len(w)==1 and abs(w[0]['x']-v[0]['x']+.1)<.03 and w[0]['oval'],w)
    pg.click('#undo');ok('undo brings the spot back',doc()['layers'][0]['hides']==v)
    if pg.is_visible('#done'):pg.click('#done')
    # brand kit
    def logo():
        f=io.BytesIO();im=Image.new('RGBA',(400,200),(0,0,0,0));im.paste((240,110,20,255),(20,20,380,180));im.save(f,'PNG');return dict(name='logo.png',mimeType='image/png',buffer=f.getvalue())
    tool('brand');pg.set_input_files('#tray input[type=file]',logo());pg.wait_for_selector('.brandrow img');n=len(doc()['layers']);pg.click('#tray >> text="Put on design"');pg.wait_for_selector('#done:visible');l=doc()['layers'];ok('logo goes on the design',len(l)==n+1 and l[-1]['name']=='Logo' and l[-1]['x']>.6 and l[-1]['y']>.6,l[-1]);pg.click('#done')
    pg.reload();pg.wait_for_selector('html[data-ready]');tool('brand');pg.wait_for_selector('.brandrow img');ok('brand is remembered', pg.locator('.rmc').count()>=1)
    # stamp the logo on many photos
    def many():
        pg.wait_for_selector('#bulkMake:visible:not([disabled])',timeout=30000);pg.click('#bulkMake');pg.wait_for_selector('#bulkSave:visible',timeout=60000);out=[]
        got=lambda d:out.append(d);pg.on('download',got);k=int(pg.inner_text('#bulkInfo').split()[0]);pg.click('#bulkSave')
        for _ in range(60):
            if len(out)>=k:break
            pg.wait_for_timeout(200)
        r=[(d.suggested_filename,Image.open(d.path()).convert('RGB')) for d in out];pg.remove_listener('download',got);return r
    pg.click('#tray >> text="Stamp many photos"');pg.set_input_files('#bulkFiles',[jpg(1600,1200,(20,60,200)),jpg(1200,1600,(20,60,200)),jpg(1200,1600,(20,60,200))]);r=many()
    ok('three stamped photos keep their shape',[i.size for _,i in r]==[(1600,1200),(1200,1600),(1200,1600)] and len({n for n,_ in r})==3,[(n,i.size) for n,i in r])
    near=lambda c,w:all(abs(a-b)<14 for a,b in zip(c,w));ok('logo is in the corner',all(near(i.getpixel((i.width-120,i.height-90)),(240,110,20)) and near(i.getpixel((40,40)),(20,60,200)) for _,i in r));pg.click('#bulk [data-close]')
    # one design on many photos, then every size
    start('Meme',[jpg(1000,800,(90,90,90))]);pg.click('#export');pg.click('#outMany');pg.set_input_files('#bulkFiles',[jpg(1500,1000,(200,30,30)),jpg(900,1200,(30,160,60))]);r=many()
    ok('design moves onto new photos',[i.size for _,i in r]==[(1500,1000),(900,1200)] and near(r[0][1].getpixel((750,500)),(200,30,30)) and near(r[1][1].getpixel((450,600)),(30,160,60)),[(i.size,i.getpixel((i.width//2,i.height//2))) for _,i in r]);pg.click('#bulk [data-close]')
    pg.click('#export');pg.click('#outSizes');pg.click('.sizecard >> text=Banner');r=many();ok('every size at once',sorted(i.size for _,i in r)==sorted([(1080,1350),(1080,1080),(1080,1920),(1920,1080),(1600,1200)]),[i.size for _,i in r]);pg.click('#bulk [data-close]')
    ok('batch leaves nothing behind',pg.evaluate("async()=>{const db=await new Promise(r=>{const q=indexedDB.open('image-composer-pro');q.onsuccess=()=>r(q.result)});return new Promise(r=>{const q=db.transaction('assets').objectStore('assets').getAllKeys();q.onsuccess=()=>{db.close();r(!q.result.some(k=>String(k).startsWith('bulk')))}})}"))
    # job and date stamp, with real camera dates
    def dated(w,h,when=None):
        f=io.BytesIO();im=Image.new('RGB',(w,h),(20,60,200));ex=Image.Exif();ex[0x0132]='2001:01:01 01:01:01'
        if when:ex.get_ifd(0x8769)[0x9003]=when
        im.save(f,'JPEG',exif=ex);return dict(name='x.jpg',mimeType='image/jpeg',buffer=f.getvalue())
    big,small=dated(1600,1200,'2026:03:09 14:05:00'),dated(1200,1600)
    r=pg.evaluate("async a=>{const m=await import('/app/photo-date.js');return a.map(x=>String(m.takenAt(new Uint8Array(x))))}",[list(big['buffer'][:3000]),list(small['buffer'][:3000]),list(range(200))]);ok('camera date is read, never guessed',r[0].startswith('Mon Mar 09 2026 14:05') and r[1:]==['null','null'],r)
    if pg.is_visible('#done'):pg.click('#done')
    tool('brand');pg.click('#tray >> text="Stamp many photos"');pg.fill('#bulkOpts input[maxlength]','2026-43 Wesco Irving TX');pg.set_input_files('#bulkFiles',[big,small]);pg.wait_for_selector('#bulkOpts input[type=date]');ok('says which photos have no date','1 photo carries no date' in pg.inner_text('#bulkOpts'),pg.inner_text('#bulkOpts'));r=many()
    dark=lambda i,x0,x1:sum(max(i.getpixel((x,y)))<60 for x in range(int(i.width*x0),int(i.width*x1),6) for y in range(int(i.height*.86),int(i.height*.97),6))
    ok('job stamp sits across from the logo',all(dark(i,.03,.4)>40 and dark(i,.8,1)<5 and near(i.getpixel((i.width-120,i.height-90)),(240,110,20)) for _,i in r),[(dark(i,.03,.4),dark(i,.8,1)) for _,i in r]);ok('files take the job name',sorted(n for n,_ in r)==['2026-43 Wesco Irving TX 01.jpg','2026-43 Wesco Irving TX 02.jpg'],[n for n,_ in r]);pg.click('#bulk [data-close]')
    # templates
    start('Before and after',[jpg(900,900,(200,30,30)),jpg(900,900,(30,160,60))]);pg.click('#openProjects');pg.fill('#name','Job done');pg.click('#saveTemplate');pg.wait_for_selector('#toast:visible');pg.click('#clean') if pg.is_enabled('#clean') else None;pg.wait_for_timeout(500);pg.click('#newProject');pg.wait_for_selector('#templates .card')
    with pg.expect_file_chooser() as fc:pg.click('[aria-label="Use Job done"]')
    fc.value.set_files([jpg(1200,700,(10,20,220)),jpg(700,1200,(230,220,10))]);pg.wait_for_function("!document.querySelector('dialog[open]')");pg.wait_for_timeout(600);e=doc()
    ok('template takes new photos in place',near(px(900,300),(10,20,220)) and near(px(900,1000),(230,220,10)) and len(e['layers'])==4 and e['name']=='',(px(900,300),px(900,1000)))
    # brand file on a second device
    tool('brand')
    with pg.expect_download() as d:pg.click('#tray >> text="Send brand file"')
    path=d.value.path();c2=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);p2=c2.new_page();p2.on('pageerror',lambda e:errs.append(str(e)));p2.goto(URL);p2.wait_for_selector('html[data-ready]');p2.click('[data-tool=brand]');p2.set_input_files('#tray input[aria-label="Load a brand file"]',path);p2.wait_for_selector('.brandrow img');p2.wait_for_timeout(300)
    p2.click('#openProjects');p2.click('#newProject');p2.wait_for_selector('#templates .card');p2.click('text="Open with these photos"');p2.wait_for_function("!document.querySelector('dialog[open]')");q=p2.evaluate("()=>[...document.querySelector('#stage').getContext('2d').getImageData(900,300,1,1).data]");ok('brand file brings logo and templates',near(q,(200,30,30)),q);c2.close()
    ok('no page errors',not errs,errs);print('\n%d failed'%len(bad))
    sys.exit(bool(bad))
