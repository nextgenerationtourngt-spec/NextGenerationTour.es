"""Exercise the real worker and exact official asset, independent of the slow software WebGL scene."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import functools, threading, json
root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
out=root/'artifacts';out.mkdir(exist_ok=True)
fixture='''<!doctype html><html><head><style>html,body{margin:0;background:#070918}#brand-intro{position:fixed;inset:0}#brand-intro[hidden]{display:none}canvas{position:absolute;inset:0}#intro-continue{position:absolute;bottom:20px}</style><link rel="stylesheet" href="/origin-preview/galaxy-intro-v76.css"></head><body><div id="brand-intro"><canvas id="brand-intro-canvas"></canvas><button id="intro-continue" hidden>Continue</button></div><script src="/origin-preview/brand-intro-v76.js"></script></body></html>'''
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox'])
    for name,viewport in [('desktop',{'width':1440,'height':900}),('mobile',{'width':390,'height':844})]:
        page=browser.new_page(viewport=viewport,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route(base+'/fixture',lambda route:route.fulfill(content_type='text/html',body=fixture))
        page.goto(base+'/fixture')
        page.wait_for_function("document.querySelector('#brand-intro').dataset.logoSource==='official-png'",timeout=30000)
        page.wait_for_function("document.querySelector('#brand-intro').dataset.logoSampled==='true'")
        page.wait_for_timeout(1400)
        page.screenshot(path=str(out/f'galaxy-{name}.png'))
        page.evaluate("window.brandIntro.setProgress(.9);window.brandIntro.finish(true)")
        page.wait_for_timeout(1050)
        page.screenshot(path=str(out/f'formation-{name}.png'))
        page.wait_for_function("document.querySelector('#brand-intro').dataset.logoFormed==='true'",timeout=12000)
        page.screenshot(path=str(out/f'logo-{name}.png'))
        page.wait_for_function("window.brandIntro.phase==='done'",timeout=12000)
        assert page.locator('#brand-intro').is_hidden()
        assert page.locator('#brand-intro').get_attribute('data-intro-engine')=='galaxy-v76'
        assert not errors,errors
        print(json.dumps({'viewport':name,'officialLogo':True,'formed':True,'released':True,'errors':errors}),flush=True)
        page.close()
    browser.close()
server.shutdown()
