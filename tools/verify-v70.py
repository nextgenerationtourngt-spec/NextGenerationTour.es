"""V70: confirm the booking CTA and observe the first seconds after intro."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json, threading, functools
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
link='https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ12pdurCkn6EUukXM_MdATq8iKvFTa-6VIMoBdQKME-mh0x64c2oGuBs_4znjwO1aDIpZXb1WX-?gv=true'
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    for path in ['/', '/en/', '/de/', '/fr/']:
        page=browser.new_page(viewport={'width':390,'height':844})
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
        page.goto(base+path+'?motion=0',wait_until='domcontentloaded')
        button=page.locator('.ngt-booking-link')
        assert button.count()==1 and button.get_attribute('href')==link
        assert button.get_attribute('target')=='_blank'
        assert page.locator('#booking-location').inner_text()
        print(json.dumps({'test':'booking','path':path,'title':button.inner_text(),'result':'PASS'}),flush=True)
        page.close()
    page=browser.new_page(viewport={'width':1024,'height':768},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
    page.add_init_script("""window.addEventListener('ngt-intro-ready',()=>{window.entryProbe={start:performance.now(),gaps:[],frames:0};let last=performance.now();function frame(t){const p=window.entryProbe;p.gaps.push(t-last);p.frames++;last=t;if(t-p.start<6000)requestAnimationFrame(frame);else p.done=true;}requestAnimationFrame(frame);});""")
    page.goto(base+'/?v=70&motion=1&introdebug=1',wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("window.brandIntro?.phase==='done'",timeout=180000)
    page.wait_for_function("window.entryProbe?.done",timeout=45000)
    state=page.evaluate("""()=>({version:document.querySelector('#world').dataset.version,result:document.querySelector('#brand-intro').dataset.result,ready:document.documentElement.classList.contains('ready'),policy:document.querySelector('#world').dataset.chapterLoadingPolicy,chapter:document.querySelector('#world').dataset.chapterBuild,frames:window.entryProbe.frames,maxGap:Math.max(...window.entryProbe.gaps),afterIntroStages:window.ngtIntroDiagnostics.stages.filter(x=>x.at>=window.entryProbe.start-5)})""")
    print(json.dumps({'test':'entry','state':state,'errors':errors}),flush=True)
    assert state['version']=='70' and state['result']=='rendered' and state['ready'] and state['policy']=='on-demand',state
    assert not any(x['name']=='catalogue-build-start' for x in state['afterIntroStages']),state
    assert not errors,errors
    browser.close()
server.shutdown()
