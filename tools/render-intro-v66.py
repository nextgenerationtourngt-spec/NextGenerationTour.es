"""Offline, deterministic NGT intro. Never runs in the visitor's browser."""
from pathlib import Path
import math, random, subprocess
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
DIR=ROOT/'origin-preview'
TAU=math.tau
FPS=30
SECONDS=12
PALETTE=[(28,180,239),(147,221,237),(169,82,170),(137,34,110)]
rng=random.Random(61)
logo=Image.open(DIR/'intro-logo.webp').convert('RGBA')
logo.thumbnail((140,70), Image.Resampling.LANCZOS)
points=[]
for y in range(logo.height):
    for x in range(logo.width):
        r,g,b,a=logo.getpixel((x,y))
        if a>115 and max(r,g,b)>65:
            points.append(((x+.5)/logo.width-.5,((y+.5)/logo.height-.5)*logo.height/logo.width,0 if b>r*1.12 else 2 if r>b*.9 else 1))
rng.shuffle(points)
points=points[:290]
dust=[(rng.uniform(-.47,.47),rng.uniform(-.47,.47),rng.random()*TAU,rng.randrange(4),rng.randrange(3)) for _ in range(80)]
def sprite(color,size,kind):
    n=41; mid=n//2
    yy,xx=np.mgrid[-mid:mid+1,-mid:mid+1]
    rr=np.sqrt(xx*xx+yy*yy)
    sigma=size*1.55
    halo=np.exp(-rr**2/(2*sigma*sigma))*.36
    core=np.exp(-rr**2/(2*(size*.44)**2))*.95
    rays=np.zeros_like(rr)
    if kind:
        rays=(np.exp(-np.abs(xx)/(size*.20+.12)-np.abs(yy)/(size*2.0)) + np.exp(-np.abs(yy)/(size*.20+.12)-np.abs(xx)/(size*1.65)))*.68
        if kind==2:
            rays+=(np.exp(-np.abs(xx-yy)/(size*.27+.1)-rr/(size*1.25))+np.exp(-np.abs(xx+yy)/(size*.27+.1)-rr/(size*1.25)))*.27
    intensity=np.clip(halo+core+rays,0,1)
    rgb=np.array(color,dtype=float)
    rgb=rgb[None,None,:]+(255-rgb[None,None,:])*np.clip(core[:,:,None]*.94,0,1)
    rgba=np.concatenate([np.broadcast_to(rgb,(n,n,3)),intensity[:,:,None]*255],axis=2)
    return Image.fromarray(np.clip(rgba,0,255).astype(np.uint8),'RGBA')
sprites={(k,j):sprite(c,[.62,1.05,1.65][j],j) for k,c in enumerate(PALETTE) for j in range(3)}
def render(size):
    bg=np.zeros((size,size,3),dtype=np.uint8)
    yy,xx=np.mgrid[0:size,0:size]
    r=np.sqrt(((xx-size/2)/(size*.58))**2+((yy-size/2)/(size*.58))**2)
    glow=np.exp(-r*r*3.6)
    for k,(base,delta) in enumerate([(5,8),(6,5),(16,16)]):bg[:,:,k]=np.clip(base+delta*glow,0,255)
    background=Image.fromarray(bg,'RGB').convert('RGBA')
    def draw_star(im,x,y,col,k,scale=1):
        sp=sprites[(col,k)]
        d=max(3,int(sp.width*size/640*scale))
        if d!=sp.width:sp=sp.resize((d,d),Image.Resampling.BILINEAR)
        im.alpha_composite(sp,(int(x-d/2),int(y-d/2)))
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size}x{size}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart','-g',str(FPS*2),str(DIR/f'intro-v66-{size}.mp4')]
    enc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(FPS*SECONDS):
        t=TAU*i/(FPS*SECONDS)
        im=background.copy()
        for x,y,p,k,s in dust:
            dx=.010*math.sin(t+p);dy=.012*math.cos(t+p)
            draw_star(im,size*(.5+x+dx),size*(.5+y+dy),k,0 if s<2 else 1,.74+.24*math.sin(t+p)**2)
        for k,(n,rad,turn) in enumerate([(30,.202,1),(40,.312,-1),(50,.425,1)]):
            for j in range(n):
                a=TAU*j/n+turn*t*(1 if k!=2 else 1)+k*.17
                rr=rad*(1+.035*math.sin(t*2+k*.9+a*6))
                x=size*(.5+math.cos(a)*rr);y=size*(.5+math.sin(a)*rr)
                draw_star(im,x,y,k if k<2 else 2,2 if j%10==0 else 1 if j%3==0 else 0,.86+.16*math.cos(t+a))
        for j,(x,y,k) in enumerate(points):
            phase=j%4*TAU/4
            a=t+phase
            scale=1.13+.10*math.sin(t)
            x1=x*.58*scale+.024*math.cos(a)
            y1=y*.58*scale+.017*math.sin(a)
            draw_star(im,size*(.5+x1),size*(.5+y1),k,1 if j%13==0 else 0,.80)
        enc.stdin.write(im.convert('RGB').tobytes())
    enc.stdin.close()
    if enc.wait()!=0:raise RuntimeError('ffmpeg failed')
for size in (480,720):render(size)
