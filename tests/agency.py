"""Run with python tests/agency.py chromium|firefox|webkit and a static server on port 8020."""
import shutil
import sys
from playwright.sync_api import sync_playwright

engine = sys.argv[1]
base = 'http://localhost:8020/'
with sync_playwright() as pw:
    options = {}
    if engine == 'chromium':
        options.update(executable_path=shutil.which('chromium'), args=['--disable-webgl'])
    browser = getattr(pw, engine).launch(**options)
    page = browser.new_page(reduced_motion='reduce',viewport={'width':1440,'height':900})
    errors = []
    requests = []
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.on('response',lambda res: errors.append(res.url) if res.status>=400 else None)

    def submit(route):
        requests.append(route.request.post_data_json)
        route.fulfill(json={'success':len(requests)>1})

    page.route('https://api.web3forms.com/submit',submit)
    page.goto(base)
    page.wait_for_selector('#planner',state='visible')
    page.evaluate('document.fonts.ready')
    assert page.is_visible('.model img') and not page.is_visible('.model canvas')
    assert page.get_attribute('.intro .talk','href')=='#up-plans'
    assert page.evaluate("""[...document.querySelectorAll('a[href^="#"]')].every(a=>!!document.getElementById(a.hash.slice(1)))""")
    problems = []
    for w in (1440,1024,961,900,768,720,430,390,360,320):
        page.set_viewport_size(dict(width=w,height=820))
        issues = page.evaluate("""() => {
          const issues = [];
          if (document.documentElement.scrollWidth>innerWidth) issues.push('body');
          for(const el of document.querySelectorAll('.intro,.top-nav,.wrap,.app-layout,.up-wrap,.up-plan,.up-service,.up-meal,.form-card,.estimate,.step,.card,.card-body,.question,.price-index,.app-option')) {
            if(el.clientWidth && el.scrollWidth > el.clientWidth+3) issues.push([el.className,el.scrollWidth-el.clientWidth]);
          }
          const intro=document.querySelector('.intro').getBoundingClientRect();
          const scene=document.querySelector('.model').getBoundingClientRect();
          if (intro.bottom>scene.top+1 && intro.right>scene.left+1) issues.push('overlap');
          return issues;
        }""")
        if issues: problems.append((w,issues))
        assert page.evaluate('document.body.scrollWidth<=innerWidth'), w
    print(engine,'layout checked')
    page.set_viewport_size(dict(width=390,height=844))
    page.click('.menu-btn')
    assert page.locator('.menu-close:focus').count()
    page.keyboard.press('Escape')
    page.wait_for_selector('#mobile-menu',state='hidden')
    assert page.locator('.menu-btn:focus').count()
    page.click('.menu-btn')
    page.click('.mobile-nav a[href="#up-plans"]')
    page.wait_for_url('**/#up-plans')
    assert not page.is_visible('#mobile-menu')
    assert page.locator('#up-plans:focus').count()
    page.click('.inspect >> nth=0')
    page.click('.pins button >> nth=1')
    assert page.get_attribute('.pins button >> nth=1','aria-pressed')=='true'
    page.keyboard.press('Escape')
    page.focus('.question >> nth=0')
    for key,state in [('Enter','true'),('Space','false')]:
        page.keyboard.press(key)
        assert page.get_attribute('.question >> nth=0','aria-expanded')==state
    print(engine,'menu, project notes and FAQ passed')
    # Check every service value against the select, including the commerce tiers.
    assert page.evaluate("""() => [...document.querySelectorAll('[data-service]')].every(a=>{
      a.click();return document.getElementById('f-service').value===a.dataset.service;
    })""")
    page.locator('.app-option').first.click()
    page.click('#app-services .talk')
    assert 'prototyping' in page.inner_text('#brief')
    page.click('#ecommerce-plans .plan-jump')
    page.select_option('#care',index=1)
    page.click('#apply-plan')
    assert 'Basic Care' in page.inner_text('#brief')
    assert 'Starter' in page.input_value('#f-service')
    page.click('.up-plan--featured [data-service]')
    assert page.input_value('#f-service')=='Standard Package (₹9,999)'
    assert not page.is_visible('#brief')
    page.click('#enquiry-form .btn-submit')
    assert page.locator('#f-name:focus').count()
    assert not requests
    for name,value in dict(name='Test',phone='9999999999',message='Local test',email='test@example.com').items():
        page.fill('#f-'+name,value)
    page.click('#enquiry-form .btn-submit')
    page.wait_for_selector('#form-error')
    assert page.input_value('#f-message')=='Local test'
    page.click('#enquiry-form .btn-submit')
    page.wait_for_selector('#form-success')
    assert len(requests)==2 and requests[-1]['service']=='Standard Package (₹9,999)'
    assert requests[-1]['access_key'] and requests[-1]['message']=='Local test'
    page.click('#up-plans [data-service] >> nth=0')
    assert page.input_value('#f-service')=='Normal Package (₹6,999)'
    assert not page.input_value('#f-name')
    print(engine,'package choices, validation, simulated failure and success passed')
    if engine=='chromium':
        page.emulate_media(reduced_motion='no-preference')
        page.goto(base)
        assert page.is_visible('.model img')
        assert page.is_hidden('.model canvas')
    assert not errors,errors
    assert not problems,problems
    print(engine,'fallback passed, no console or network errors')
    browser.close()
