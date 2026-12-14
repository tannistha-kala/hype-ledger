"""Optional UI checks. Run from the repository root with Playwright installed."""
import http.server
import threading
import functools
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


httpd = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Handler, directory="dist"))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(httpd.server_port) + '/'
errors = []
with sync_playwright() as s:
    b = s.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = b.new_page()
    p.set_default_timeout(4000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("response", lambda r: errors.append(str(r.status)+' '+r.url)
         if r.status >= 400 else None)

    def go(route):
        p.goto(url + "#" + route)
        p.wait_for_selector(f'main[data-page="{route.split("/")[0]}"] h1')
        p.evaluate('document.fonts.ready')

    for width in [320, 390, 768, 820, 1024, 1440]:
        p.set_viewport_size({'width': width, 'height': 840})
        for page in ['home', 'orders', 'lab', 'archive', 'replay', 'case', 'twins', 'research']:
            go(page)
            if p.evaluate("document.documentElement.scrollWidth > innerWidth+1"):
                errors.append(f'{page} overflows at {width}')
        print('Checked', width, flush=True)

    go('home')
    assert p.locator('#readout b').all_text_contents() == ['63.5%', '32.4%', '7.8%']
    assert p.locator('#compare option').count() == 48
    p.select_option('#compare','crocs')
    assert '65.4%' in p.inner_text('#readout')
    p.select_option('#compare', 'matcha')
    assert p.is_visible('.nodata')
    p.locator('#month').press('Home')
    assert p.locator('#readout b').all_text_contents() == ['100.0%'] * 3
    p.click('#avg')
    p.click('#readout a:first-child')
    p.wait_for_selector('#entry h2')
    assert p.inner_text('#entry h2') == 'AirPods'
    p.click('details.atlas summary')
    p.select_option('#sort-atlas','ret')
    assert p.locator('.atlas .stripe').count() == 50
    assert '40.4%' in p.inner_text('#atlas-rows')
    for group in ['Toy cupboard','Kitchen shelf','Digital culture','Social apps','Fashion & footwear']:
        p.select_option('#atlas-group',group)
        assert p.locator('.atlas .stripe').count() == 10
    assert '39.5%' in p.inner_text('#atlas-rows')
    assert 'Crocs' in p.locator('.atlas .stripe').first.inner_text()
    p.fill('#search', 'zzzz')
    assert 'No matching' in p.inner_text('#entry')
    p.fill('#search', 'bubble')
    assert p.inner_text('#entry h2') == 'Bubble tea'
    go('orders')
    assert '96 units' in p.inner_text('#answer')
    p.locator('#risk').press('End')
    assert '146 units' in p.inner_text('#answer')
    p.locator('#risk').press('Home')
    assert 'Pass' in p.inner_text('#answer')
    go('orders/100')
    p.click('#matrix tbody tr:first-child td:last-child a')
    p.wait_for_selector('#hl-shop-status')
    assert p.input_value('[name=demand]') == '30'
    assert '-$99.00' in p.inner_text('#hl-shop-accounts')
    go('replay')
    p.locator('input[name=decision]').first.check()
    p.click('#seal')
    p.wait_for_selector('#again')
    p.click('#again')
    p.wait_for_selector('#seal')
    p.set_viewport_size({'width': 390, 'height': 844})
    p.click('#menu')
    p.locator('nav a[href="#twins"]').click()
    p.wait_for_selector('#subject')
    assert not p.is_visible('#nav')
    assert p.locator('#subject option').count()==50
    assert '25.93%' in p.inner_text('#pool-comparison')
    p.select_option('#subject','maggi')
    assert 'Maggi' in p.inner_text('main h2')
    go('archive')
    p.click('details.atlas summary')
    p.select_option('#atlas-group','Social apps')
    assert p.locator('.atlas .stripe').count()==10
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    p.locator('.stripe[href="#archive/tiktok"]').click()
    p.wait_for_selector('#entry h2:text("TikTok")')
    for file in Path("dist/docs").glob('*.html'):
        p.goto(url+'docs/'+file.name)
        p.evaluate("document.fonts.ready")
        if p.evaluate("document.documentElement.scrollWidth > innerWidth+1"):
            errors.append(file.name+' overflows')
    b.close()
httpd.shutdown()
assert not errors, errors
print("All routes and interactions passed.")
