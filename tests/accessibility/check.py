import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
    p=b.new_page(viewport={'width':390,'height':844})
    errors=[]
    p.on('pageerror',lambda e: errors.append(e))
    p.set_default_timeout(3000)
    url=Path('index.html').resolve().as_uri()
    def snap(name):
        p.wait_for_timeout(300)
        p.evaluate('document.fonts.ready')
        p.screenshot(path='../../docs/accessibility/'+name+'.png')
    def click(t):p.get_by_text(t,exact=True).first.click()
    p.goto(url)
    snap('welcome')
    click('Get started')
    click('For someone else')
    snap('role')
    click('Continue')
    click('Allow camera')
    assert p.get_by_text('Allow microphone',exact=True).count()==0
    assert p.get_by_text('Camera allowed.',exact=True).is_visible()
    assert p.get_by_text('Allow location',exact=True).count()==0
    assert p.get_by_role('heading', name='Talk recordings').is_visible()
    assert p.get_by_role('heading', name='FAST speech check').is_visible()
    assert p.get_by_text('You can listen to your Talk recording', exact=False).is_visible()
    assert 'transcript to suggest wording' in p.locator('body').inner_text()
    assert p.get_by_text('FAST can send a recording to OpenAI', exact=False).is_visible()
    snap('access')
    click('Continue')
    snap('profile')
    for i,v in enumerate(['Alex','Sam','Friend']):
        p.locator('input,textarea').nth(i).fill(v)
    click('Continue')
    click('Open AphaSay')
    assert p.evaluate('window.done')
    p.goto(url+'?comfort#SessionSummary')
    snap('summary')
    assert 'improving' not in p.locator('body').inner_text()
    assert p.get_by_text('2',exact=True).is_visible()
    assert p.get_by_text('8',exact=True).is_visible()
    p.set_viewport_size({'width':320,'height':568})
    for route in ['Welcome','RoleSelect','Permissions','ProfileSetup','Complete','SessionSummary','Navigation']:
        p.goto(url+'?case='+route+'#'+route)
        p.locator('[role=button]').first.wait_for()
        assert p.evaluate('document.body.scrollWidth <= 320'),route
        if route=='Navigation':
            click('Speak')
            assert p.get_by_role('tab',selected=True).inner_text().endswith('Speak')
            click('Back')
            assert p.get_by_role('tab',selected=True).inner_text().endswith('Home')
        elif route=='RoleSelect':
            assert p.get_by_role('button',name='Continue').is_disabled()
            click('For me')
            assert p.get_by_role('radio',checked=True).count()==1
            p.add_style_tag(content='[dir=auto], [dir=ltr] [dir] {font-size: 28px !important; line-height: 36px !important}')
            assert p.get_by_text('For me',exact=True).evaluate('e=>getComputedStyle(e).fontSize')=='28px'
            p.get_by_role('button',name='Continue').scroll_into_view_if_needed()
            assert p.evaluate('document.body.scrollWidth <= 320')
            click('Continue')
            click('Continue')
            assert p.locator('input,textarea').count()==1
            click('Skip profile')
            assert p.get_by_text('Setup complete',exact=True).is_visible()
        print('PASS',route)
    assert not errors,errors
    b.close()
