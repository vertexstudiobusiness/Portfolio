"""Exercise WebGL2 with Chromium's software backend, keeping production code uninstrumented."""
from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport=dict(width=1280,height=800))
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.add_init_script("""window.draws=0;
        const proto=WebGL2RenderingContext.prototype;
        const draw=proto.drawElements;
        proto.drawElements=function(...args){window.draws++;return draw.apply(this,args)};
    """)
    page.goto('http://localhost:8020/')
    page.wait_for_function('window.draws>0')
    canvas=page.locator('.model canvas')
    page.wait_for_timeout(2000)
    print('WebGL initial frame',canvas.evaluate('el=>[el.width,el.height]'),
        page.evaluate('performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd'))
    assert canvas.evaluate('el=>el.width<=1280 && el.width===el.height')
    canvas.focus()
    def turn(action):
        before = page.evaluate('window.draws')
        action()
        page.wait_for_function('n=>window.draws>n', arg=before)
    turn(lambda:page.keyboard.press('ArrowRight'))
    box=canvas.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    turn(lambda:page.mouse.move(x+70,y-30))
    page.mouse.up()
    page.click('.expand')
    page.click('[data-finish="1"]')
    page.click('.spin')
    assert page.get_attribute('.spin','aria-pressed')=='true'
    page.click('.exit')
    page.click('.controls button >> nth=1')
    assert '02' in page.inner_text('.controls output')
    page.evaluate("document.querySelector('#contact').scrollIntoView()")
    page.wait_for_timeout(850)
    count = page.evaluate('window.draws')
    page.wait_for_timeout(650)
    assert page.evaluate('window.draws')==count
    print('Keyboard, drag, material, viewer, shape, offscreen pause passed')
    page.evaluate('scrollTo(0,0)')
    page.wait_for_function('n=>window.draws>n', arg=count)
    page.click('.motion-toggle')
    page.wait_for_selector('.model img',state='visible')
    page.click('.motion-toggle')
    page.wait_for_selector('.model.active')
    canvas.evaluate("el=>el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    page.wait_for_selector('.model img',state='visible')
    assert page.is_hidden('.controls')
    assert not errors, errors
    print('Resume, motion preference and context loss passed')
    browser.close()
