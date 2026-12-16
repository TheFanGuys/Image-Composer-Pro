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
    ok('no page errors',not errs,errs);print('\n%d failed'%len(bad))
    sys.exit(bool(bad))
