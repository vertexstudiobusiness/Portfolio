"""With python -m http.server 8111 running, run python tools/check.py [chromium|firefox|webkit]."""
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8111/'
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
errors = []


def page_for(browser, width, **options):
    page = browser.new_page(viewport=dict(width=width, height=844), **options)
    page.set_default_timeout(6000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
    return page


def layout(browser):
    t = page_for(browser, 1440, reduced_motion='reduce')
    for path in ['', 'work/'] + sorted(d.name+'/' for d in Path('.').glob('*-india')):
        t.goto(BASE+path)
        assert t.locator('h1').count() == 1
        assert t.locator('link[rel=canonical]').count() == 1
        assert t.evaluate("""[...document.querySelectorAll('a[href^="#"]')].every(
          link => document.getElementById(link.hash.slice(1)))""")
        for w, h in [(320,568),(360,740),(390,844),(430,932),(600,900),(740,390),
                     (768,1024),(844,390),(960,770),(961,700),(1024,768),(1180,820),
                     (1440,900),(1920,1080)]:
            t.set_viewport_size(dict(width=w, height=h))
            assert t.evaluate('document.documentElement.scrollWidth <= innerWidth'), (path, w)
            assert not t.evaluate("""[...document.querySelectorAll('h1,h2,h3,button,.actions,.tier-choice,article')]
                .some(el=>el.clientWidth && el.scrollWidth>el.clientWidth+3)"""), (path,w)
        if not path:
            assert t.locator('.model img').is_visible() and not t.locator('.model.active').count()
            assert not t.evaluate('document.getAnimations().length')
            assert t.evaluate("""[...document.querySelectorAll('[data-service]')].every(
              a => [...document.querySelector('#f-service').options].some(o=>o.value===a.dataset.service))""")
        t.evaluate("""Promise.all([...document.images].filter(i=>i.hasAttribute('src')).map(i=>{
          i.loading='eager';return i.decode()}))""")
        print('Layout, images and anchors passed',path or '/')
    t.close()


def journey(browser, width):
    t = page_for(browser, width, reduced_motion='reduce', has_touch=width<961)
    requests = []

    def mock(route):
        if route.request.method == 'POST':
            requests.append(route.request.post_data_json)
        route.fulfill(json={'success': len(requests)>1},headers={'Access-Control-Allow-Origin':'*'})

    # Fail closed if a subsequent change points the form to another host.
    t.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
    t.route('https://api.web3forms.com/submit',mock)
    t.goto(BASE)
    if width < 961:
        t.tap('.menu-btn')
        assert t.evaluate("document.activeElement.matches('.menu-close')")
        t.keyboard.press('Escape')
        assert t.evaluate("document.activeElement.matches('.menu-btn')")
        t.tap('.menu-btn')
        t.tap('.mobile-nav a[href="#up-plans"]')
        assert not t.locator('#mobile-menu').is_visible()
    else:
        t.click('.intro .talk')
    t.wait_for_url('**/#up-plans')
    t.click('.compare-mode')
    assert t.locator('.up-plan li:visible').count()==12
    t.click('.compare-mode')
    assert t.locator('.up-plan li:visible').count()>12
    for button in t.locator('.inspect').all():
        button.click()
        t.locator('.pins button').last.click()
        assert t.locator('.case-caption strong').inner_text()
        t.keyboard.press('Escape')
    for question in t.locator('#faq .question').all():
        question.focus()
        question.press('Enter')
        assert question.get_attribute('aria-expanded')=='true'
        question.press('Space')
        assert question.get_attribute('aria-expanded')=='false'
    t.click('#plan-standard a[data-service]')
    assert '9,999' in t.inner_text('#selection')
    t.click('.plan-kind label:last-of-type')
    t.click('#apply-plan')
    assert '24,999' in t.input_value('#f-service') and t.is_visible('#brief')
    t.click('.app-selector label:last-of-type')
    assert t.is_checked('[name=demo][value=team]')
    t.locator('.app-option').first.click()
    t.locator('#app-plans a[data-service]').first.click()
    assert '14,999' in t.inner_text('#selection')
    submit = '#enquiry-form .btn-submit'
    t.click(submit)
    assert t.evaluate("document.activeElement.id")=='f-name'
    for name, value in [('name','Site Test'),('email','test@example.com'),('phone','abc'),('message','Test only')]:
        t.fill('#f-'+name,value)
    t.click(submit)
    assert not requests and t.get_attribute('#f-phone','aria-invalid')=='true'
    t.fill('#f-phone','+91 12345 67890')
    t.click(submit)
    t.wait_for_selector('#form-error')
    t.click(submit)
    t.wait_for_selector('#form-success.show')
    assert requests[0]==requests[1]
    assert '14,999' in requests[1]['service'] and 'Design & prototyping' in requests[1]['message']
    t.click('#new-enquiry')
    assert not t.is_visible('#selection') and not t.is_visible('#brief')
    t.close()
    print('Navigation, package, planner, apps, FAQs, validation, mock failure and retry passed',width)


def graphics(browser):
    t = page_for(browser,390)
    t.add_init_script("""const old=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:old.call(this,type,...args)}""")
    t.goto(BASE)
    t.locator('.landscapes button').nth(1).click()
    assert 'amber' in t.get_attribute('.model img','src') and t.is_visible('.model img')
    assert not t.is_visible('.expand')
    t.close()
    print('Disabled WebGL fallback passed')
    t = page_for(browser,1360)
    t.add_init_script('''window.framesDrawn=0;
      const draw = WebGL2RenderingContext.prototype.drawElements;
      WebGL2RenderingContext.prototype.drawElements=function(...args){
        window.framesDrawn++; return draw.apply(this,args)
      }''')
    t.goto(BASE)
    t.wait_for_selector('.model.active')
    t.click('.cycle-toggle')
    t.click('.replay')
    t.wait_for_selector('#entrance')
    t.keyboard.press('Escape')
    t.wait_for_selector('#entrance',state='hidden')
    rect = t.locator('.model canvas').bounding_box()
    x,y = rect['x']+rect['width']/2,rect['y']+rect['height']/2
    t.mouse.move(x,y)
    t.mouse.down()
    t.mouse.move(x+90,y+40,steps=4)
    t.mouse.up()
    t.locator('.controls button').first.press('ArrowRight')
    t.locator('.controls button').last.click()
    assert t.locator('.landscapes button').nth(1).get_attribute('aria-pressed')=='true'
    t.evaluate("document.querySelector('#templates').scrollIntoView({behavior:'instant'})")
    t.wait_for_timeout(600)
    count = t.evaluate('framesDrawn')
    t.wait_for_timeout(500)
    assert count>0 and t.evaluate('framesDrawn')==count
    t.evaluate("scrollTo({top:0,behavior:'instant'})")
    t.wait_for_function('n=>framesDrawn>n',arg=count)
    t.click('.expand')
    t.click('[data-finish="1"]')
    assert t.get_attribute('[data-finish="1"]','aria-pressed')=='true'
    t.keyboard.press('Escape')
    assert not t.is_visible('#viewer')
    t.click('.motion-toggle')
    t.wait_for_selector('.model.active',state='detached')
    assert t.is_visible('.model img')
    t.close()
    print('3D viewer, materials, keyboard and motion toggle passed')


with sync_playwright() as runtime:
    opts = dict(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader']) if engine=='chromium' else {}
    browser = getattr(runtime,engine).launch(**opts)
    print(engine,browser.version)
    layout(browser)
    for w in [390,768,1440]:
        journey(browser,w)
    graphics(browser)
    assert not errors,errors
    browser.close()
