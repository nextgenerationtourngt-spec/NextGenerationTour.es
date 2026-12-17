"""Build the original procedural NGT sky once, not on customers' devices."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import base64, functools, io, re, threading
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
src=(root/'origin-preview/origin-v73.js').read_text()
fragment=src.split('const skyMat=new T.ShaderMaterial',1)[1].split('fragmentShader:`',1)[1].split('`',1)[0]
assert 'planet(c,q' in fragment and 'vec3 q=normalize(d);' in fragment
fragment=fragment.replace('varying vec3 d;','varying vec3 d; varying vec2 u;').replace('vec3 q=normalize(d);','float lon=(u.x-.5)*6.28318530718;float lat=(u.y-.5)*3.14159265359;vec3 q=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));')
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':800,'height':600})
    page.set_default_timeout(180000)
    page.route(base+'/__sky_fixture__',lambda r:r.fulfill(content_type='text/html',body='<!doctype html><html><body></body></html>'))
    page.goto(base+'/__sky_fixture__')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    data=page.evaluate("""async ({fragment})=>{
      const T=await import('/assets/immersive/vendor/three.module.min.js');
      const r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:false,alpha:false});
      r.setPixelRatio(1);r.setSize(5120,2560,false);r.outputColorSpace=T.SRGBColorSpace;
      r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.94;
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);camera.position.z=1;
      const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{time:{value:0}},vertexShader:'varying vec3 d;varying vec2 u;void main(){u=uv;d=vec3(0.);gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fragment});
      const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);mesh.frustumCulled=false;scene.add(mesh);
      if(r.compileAsync)await r.compileAsync(scene,camera);
      r.render(scene,camera);
      r.getContext().finish();
      return r.domElement.toDataURL('image/png').split(',')[1];
    }""",{'fragment':fragment})
    assert not errors,errors
    im=Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')
    assert im.size==(5120,2560) and max(im.getextrema()[2])>120,im.getextrema()
    im.save(root/'origin-preview/sky-v73-desktop.webp',quality=96,method=6)
    im.resize((2560,1280),Image.Resampling.LANCZOS).save(root/'origin-preview/sky-v73-mobile.webp',quality=94,method=6)
    print('Sky projection:',im.size,im.getextrema(),flush=True)
    browser.close()
server.shutdown()
