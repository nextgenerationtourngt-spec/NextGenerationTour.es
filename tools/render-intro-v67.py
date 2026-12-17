"""Offline NGT cosmic film. Native video only, no runtime particle rendering."""
from pathlib import Path
import math,random,subprocess
from PIL import Image,ImageFilter
import numpy as np
ROOT=Path(__file__).resolve().parents[1];DIR=ROOT/'origin-preview'
TAU=math.tau;FPS=30;SECONDS=18
PALETTE=[(28,180,239),(147,221,237),(169,82,170),(137,34,110)]
rng=random.Random(67)
logo=Image.open(DIR/'intro-logo.webp').convert('RGBA')
logo.thumbnail((160,80),Image.Resampling.LANCZOS)
points=[]
for y in range(logo.height):
 for x in range(logo.width):
  r,g,b,a=logo.getpixel((x,y))
  if a>115 and max(r,g,b)>65:
   points.append(((x+.5)/logo.width-.5,((y+.5)/logo.height-.5)*logo.height/logo.width,0 if b>r*1.12 else 2 if r>b*.9 else 1))
rng.shuffle(points);points=points[:480]
dust=[(rng.random(),rng.random(),rng.random()*TAU,rng.randrange(4),rng.random()) for _ in range(125)]
def sprite(color,size,kind):
 n=45;m=n//2;yy,xx=np.mgrid[-m:m+1,-m:m+1];rr=np.hypot(xx,yy)
 halo=np.exp(-rr**2/(2*(size*2.0)**2))*.30
 inner=np.exp(-rr**2/(2*(size*.85)**2))*.70
 core=np.exp(-rr**2/(2*(size*.43)**2))
 rays=np.zeros_like(rr)
 if kind:
  rays=(np.exp(-abs(xx)/(.18+size*.15)-abs(yy)/(size*2.8))+np.exp(-abs(yy)/(.18+size*.15)-abs(xx)/(size*2.1)))*.70
 if kind==2:
  rays+=(np.exp(-abs(xx-yy)/(.12+size*.21)-rr/(size*1.65))+np.exp(-abs(xx+yy)/(.12+size*.21)-rr/(size*1.65)))*.29
 alpha=np.clip(halo+inner+core+rays,0,1)
 rgb=np.array(color,dtype=float)[None,None,:];rgb=rgb+(255-rgb)*np.clip((core*.95+inner*.2)[:,:,None],0,1)
 return Image.fromarray(np.uint8(np.clip(np.concatenate([rgb,alpha[:,:,None]*255],axis=2),0,255)),'RGBA')
sprites={(k,j):sprite(c,[.78,1.28,1.85][j],j) for k,c in enumerate(PALETTE) for j in range(3)}
def render(w,h,name):
 size=min(w,h);cx=w/2;cy=h/2
 yy,xx=np.mgrid[0:h,0:w];x=(xx-cx)/size;y=(yy-cy)/size
 # Full-frame, asymmetrical nebula with broad cyan and violet clouds and fine dark structure.
 bg=np.zeros((h,w,3),np.float32);bg[:]=[5,7,20]
 for ox,oy,sx,sy,col,strength in [(-.65,-.16,.73,.34,PALETTE[2],.24),(.62,.20,.70,.37,PALETTE[0],.19),(.02,-.46,.58,.30,PALETTE[3],.26),(-.22,.26,.40,.28,PALETTE[0],.08)]:
  q=np.exp(-((x-ox)/sx)**2-((y-oy)/sy)**2)
  n=.66+.17*np.sin(x*12+y*8)+.10*np.sin(x*29-y*19)+.07*np.cos(x*53+y*41)
  bg+=q[:,:,None]*n[:,:,None]*np.array(col)*strength
 # subtle static stellar depth, no square boundary, no live filters
 background=Image.fromarray(np.uint8(np.clip(bg,0,255)),'RGB').convert('RGBA')
 cache={}
 def draw_star(im,x,y,col,k,scale=1):
  d=max(5,round(45*size/640*scale));key=(col,k,d)
  if key not in cache:cache[key]=sprites[(col,k)].resize((d,d),Image.Resampling.BILINEAR)
  im.alpha_composite(cache[key],(round(x-d/2),round(y-d/2)))
 cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','-g',str(FPS*2),str(DIR/f'intro-v67-{name}.mp4')]
 enc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(FPS*SECONDS):
  t=TAU*i/(FPS*SECONDS);im=background.copy()
  for u,v,p,k,s in dust:
   draw_star(im,w*u+size*.008*math.sin(t+p),h*v+size*.008*math.cos(t+p),k,1 if s>.96 else 0,.52+.28*s+.14*math.sin(t+p)**2)
  # Three concentric rings like V64, with slow harmonic contraction.
  shrink=.83+.15*math.cos(t)
  for k,(n,rad,turn) in enumerate([(24,.19,1),(32,.30,-1),(40,.42,1)]):
   for j in range(n):
    a=TAU*j/n+turn*t+k*.17;rr=rad*shrink*(1+.022*math.cos(a*8))
    draw_star(im,cx+size*math.cos(a)*rr,cy+size*math.sin(a)*rr,k,2 if j%8==0 else 1,.86+.12*math.cos(t+a))
  # Preserve four phase-shifted sinusoidal groups, with small luminous stellar cores.
  for j,(px,py,k) in enumerate(points):
   a=t+j%4*TAU/4;scale=1.12+.12*math.cos(t)
   draw_star(im,cx+size*(px*.62*scale+.023*math.cos(a)),cy+size*(py*.62*scale+.016*math.sin(a)),k,1 if j%7==0 else 0,.86)
  if i==0:im.convert('RGB').save(DIR/f'intro-v67-{name}.webp',quality=87)
  enc.stdin.write(im.convert('RGB').tobytes())
 enc.stdin.close()
 if enc.wait()!=0:raise RuntimeError('encoder failed')
for w,h,name in [(960,540,'desktop'),(480,854,'mobile')]:render(w,h,name)
