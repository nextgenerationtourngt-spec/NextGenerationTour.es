"""V73 real browser navigation regression test."""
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
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page(viewport={'width':1024,'height':768},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m: print('browser:',m.text,flush=True) if m.type in ['error','warning'] else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
    page.add_init_script("""window.addEventListener('ngt-intro-ready',()=>{window.entryProbe={start:performance.now(),gaps:[],frames:0};let last=performance.now();function frame(t){const p=window.entryProbe;p.gaps.push(t-last);p.frames++;last=t;if(t-p.start<12000)requestAnimationFrame(frame);else p.done=true;}requestAnimationFrame(frame);});""")
    page.goto(base+'/?v=75&motion=1&introdebug=1',wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("window.brandIntro?.phase==='done'",timeout=240000)
    state=page.evaluate("""()=>({version:document.querySelector('#world').dataset.version,error:document.querySelector('#world').dataset.error,result:document.querySelector('#brand-intro').dataset.result,ready:document.documentElement.classList.contains('ready'),cta: getComputedStyle(document.querySelector('#discover-experiences')).backgroundImage,booking:document.querySelector('.ngt-booking-link').href,sky:document.querySelector('#world').dataset.sky,ratio:document.querySelector('#world').dataset.pixelRatio})""")
    print(json.dumps({'test':'entry','state':state,'errors':errors}),flush=True)
    assert state['version']=='75' and state['result']=='rendered' and state['ready'] and 'gradient' in state['cta'],state
    assert 'calendar.google.com/calendar/' in state['booking']
    assert state['sky']=='precomputed' and float(state['ratio'])>=.99,state
    assert page.evaluate("document.querySelector('#world canvas').width >= innerWidth")
    assert page.locator('#brand-intro').get_attribute('data-logo-painted')=='true'
    assert page.locator('#brand-intro').get_attribute('data-logo-formed')=='true'
    assert page.locator('#brand-intro').get_attribute('data-logo-source')=='official-png'
    (root/'artifacts').mkdir(exist_ok=True)
    try:
        page.screenshot(path=str(root/'artifacts/hero-v76.png'),timeout=90000)
    except Exception as e:
        print('Optional hero screenshot unavailable:',e,flush=True)
    page.wait_for_function("window.entryProbe?.done",timeout=45000)
    idle=page.evaluate("""()=>({frames:window.entryProbe.frames,maxGap:Math.max(...window.entryProbe.gaps),chapter:document.querySelector('#world').dataset.chapterBuild,triangles:document.querySelector('#world').dataset.triangles,drawCalls:document.querySelector('#world').dataset.drawCalls,lod:document.querySelector('#world').dataset.rockDetailTriangles,stages:window.ngtIntroDiagnostics.stages.map(s=>s.name)})""")
    print(json.dumps({'test':'idle-entry','state':idle}),flush=True)
    assert 'initial-catalogue-ready' in idle['stages'],idle
    assert idle['lod']!='1850,2850',idle
    assert idle['maxGap']<1500,idle # Software renderer: catch major stalls
    page.wait_for_function("document.querySelector('audio[loop]')?.readyState>=2",timeout=20000)
    page.locator('#audio-toggle').click(timeout=30000)
    if page.evaluate("document.querySelector('audio[loop]').paused"):
        page.locator('#audio-toggle').click(timeout=20000)
    page.wait_for_function("!document.querySelector('audio[loop]').paused",timeout=20000)
    t=page.evaluate("document.querySelector('audio[loop]').currentTime")
    page.wait_for_function("(t)=>document.querySelector('audio[loop]').currentTime>t+.15",arg=t,timeout=15000)
    print(json.dumps({'test':'audio','playing':True}),flush=True)
    assert page.locator('#brand-intro').get_attribute('data-intro-engine')=='galaxy-v76'
    page.evaluate("window.scrollProbe={gaps:[],last:performance.now(),active:true};requestAnimationFrame(function f(t){let p=window.scrollProbe;p.gaps.push(t-p.last);p.last=t;if(p.active)requestAnimationFrame(f);})")
    page.mouse.wheel(0,450)
    page.wait_for_timeout(700)
    assert page.evaluate('scrollY')>0
    scroll_probe=page.evaluate("()=>{window.scrollProbe.active=false;return window.scrollProbe.gaps}")
    print(json.dumps({'test':'manual-scroll','maxGap':max(scroll_probe,default=0),'samples':len(scroll_probe)}),flush=True)
    page.evaluate('scrollTo({top:0,behavior:"instant"})')
    page.wait_for_timeout(500)
    page.locator('#discover-experiences').click(timeout=30000)
    page.wait_for_function("document.querySelector('#world').dataset.extensionReady==='true'",timeout=240000)
    page.wait_for_function("scrollY>=document.querySelector('#catalogo').offsetTop",timeout=120000)
    state=page.evaluate("""()=>({scrollY:scrollY,catalogue:document.querySelector('#catalogo').offsetTop,chapter:document.querySelector('#world').dataset.chapter,ready:document.querySelector('#world').dataset.extensionReady,gaps:window.entryProbe?.gaps?.length,maxGap:Math.max(0,...(window.entryProbe?.gaps||[]))})""")
    print(json.dumps({'test':'catalogue navigation','state':state,'errors':errors}),flush=True)
    assert not errors,errors
    page.locator('.hero-orbit-link[href=\"#contact\"]').first.evaluate('(e)=>e.click()')
    page.wait_for_function("document.querySelector('#world').dataset.endReady==='true'",timeout=240000)
    page.wait_for_function("scrollY>=document.querySelector('#contact').offsetTop-4",timeout=120000)
    assert page.locator('.ngt-booking-link').count()==1
    print(json.dumps({'test':'end chapter','ready':True}),flush=True)
    browser.close()
server.shutdown()
