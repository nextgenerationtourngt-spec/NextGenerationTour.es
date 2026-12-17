"""Validate actual committed MP4 assets and intro lifecycle in Chromium."""
import json, threading, functools
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
results=root/'v67-test-results';results.mkdir(exist_ok=True)
fixture=root/'v67-intro-test.html'
fixture.write_text("""<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#111}#brand-intro{position:fixed;inset:0;z-index:99999;overflow:hidden}#brand-intro[hidden]{display:none}#brand-intro.intro-dissolving{animation:out 1.2s linear both}@keyframes out{to{opacity:0}}</style></head><body><div id="brand-intro"><canvas id="brand-intro-canvas"></canvas><button id="intro-continue" hidden>Continue</button></div><script src="/origin-preview/brand-intro.js?v=67"></script></body></html>""")
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
def log(data):
    print(json.dumps(data),flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    for name,size in [('desktop',{'width':1440,'height':900}),('mobile',{'width':390,'height':844})]:
        context=browser.new_context(viewport=size,device_scale_factor=1,is_mobile=name=='mobile',has_touch=name=='mobile')
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'/v67-intro-test.html?motion=1',wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#brand-intro')?.dataset.videoFrame==='ready'",timeout=15000)
        page.wait_for_function("document.querySelector('video')?.currentTime>0.7",timeout=10000)
        stats=page.evaluate("""()=>{const v=document.querySelector('video');return {file:v.currentSrc.split('/').pop(),w:v.videoWidth,h:v.videoHeight,duration:v.duration,time:v.currentTime,paused:v.paused,logo:Number(getComputedStyle(document.querySelector('.v66-logo')).opacity),quality:v.getVideoPlaybackQuality?.().totalVideoFrames}}""")
        assert stats['w']==(960 if name=='desktop' else 480),stats
        assert stats['duration']>=17.9 and not stats['paused'] and stats['logo']==0,stats
        assert page.evaluate("""()=>{const v=document.querySelector('video'),r=v.getBoundingClientRect();return Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2&&getComputedStyle(v).objectFit==='cover'}""")
        page.screenshot(path=str(results/(name+'-particles.png')))
        page.evaluate("window.__v67video=document.querySelector('video')")
        # Ensure the video survives a full loop, including startup-like CPU bursts.
        page.evaluate("""()=>{let n=0;const timer=setInterval(()=>{const until=performance.now()+35;while(performance.now()<until){}if(++n>=24)clearInterval(timer)},200)}""")
        page.wait_for_timeout(18500)
        before=page.evaluate("""()=>{const v=window.__v67video,q=v.getVideoPlaybackQuality();return {time:v.currentTime,paused:v.paused,total:q.totalVideoFrames,dropped:q.droppedVideoFrames,logo:Number(getComputedStyle(document.querySelector('.v66-logo')).opacity),phase:window.brandIntro.phase}}""")
        assert before['phase']=='loading' and not before['paused'] and before['total']>=120 and before['logo']==0,before
        page.evaluate("window.brandIntro.finish(true)")
        page.wait_for_timeout(1350)
        assert page.evaluate("Number(getComputedStyle(document.querySelector('.v66-logo')).opacity)")>.9
        page.screenshot(path=str(results/(name+'-logo.png')))
        page.wait_for_function("window.brandIntro.phase==='done'",timeout=6000)
        assert page.evaluate("document.querySelector('#brand-intro').hidden")
        assert not errors,errors
        log({'test':name,'media':stats,'loop':before,'errors':errors,'result':'PASS'})
        context.close()
    # Real immersive startup, not a mocked finish() signal.
    ctx=browser.new_context(viewport={'width':1024,'height':768},device_scale_factor=1)
    page=ctx.new_page();errors=[];console_errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' else None)
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) or route.request.url.startswith('data:') else route.abort())
    page.add_init_script("""window.addEventListener('ngt-intro-ready',()=>{const v=window.__captureIntroVideo; if(v&&!window.__introVideoStats){const q=v.getVideoPlaybackQuality();window.__introVideoStats={total:q.totalVideoFrames,dropped:q.droppedVideoFrames,mediaTime:v.currentTime};}});new MutationObserver(()=>{const v=document.querySelector('#brand-intro video');if(v&&!window.__captureIntroVideo){window.__captureIntroVideo=v;v.addEventListener('pause',()=>{const q=v.getVideoPlaybackQuality();window.__introVideoStats={total:q.totalVideoFrames,dropped:q.droppedVideoFrames,mediaTime:v.currentTime};});}}).observe(document,{subtree:true,childList:true});""")
    page.goto(base+'/?v=67&motion=1&introdebug=1',wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("window.brandIntro?.phase==='done'",timeout=180000)
    state=page.evaluate("""()=>({result:document.querySelector('#brand-intro').dataset.result,version:document.querySelector('#world').dataset.version,state:document.querySelector('#world').dataset.state,videoStats:window.__introVideoStats,diagnostics:window.ngtIntroDiagnostics,ready:document.documentElement.classList.contains('ready')})""")
    page.screenshot(path=str(results/'hero.png'))
    log({'test':'actual-hero','state':state,'errors':errors,'consoleErrors':console_errors[-10:]})
    assert state['result']=='rendered' and state['version']=='67' and state['ready'],state
    assert not errors,errors
    browser.close()
server.shutdown();fixture.unlink(missing_ok=True)
