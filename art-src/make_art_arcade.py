# Arcade overhaul art: everything from make_art.py plus cars, puddles, whirlpool, stars, skyline, signs.
import sys, math, random, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import make_art as A
from make_art import Cv, hexc, put, lerp, tint, shade, outline, OUT, S
FB='/tmp/Bungee-Regular.ttf'; FT='/tmp/TitanOne-Regular.ttf'

def base():
    A.tile_asphalt(); A.tile_concrete(); A.tile_paver(); A.tile_grass(); A.tile_water(); A.tile_sparkle(); A.tile_wood(); A.tile_fur(); A.tile_tail()
    A.leaf_maple('leaf1',hexc('#ff7a1c'),hexc('#8a3a14'),301); A.leaf_maple('leaf2',hexc('#ffc21c'),hexc('#a0661a'),302)
    A.leaf_oak('leaf3',hexc('#8ccc2e'),hexc('#4a6a1e'),303); A.leaf_oak('leaf4',hexc('#d0602a'),hexc('#6a3a14'),304)
    A.pickup_cap(); A.pickup_coin(); A.can_sprite(); A.brick_sprite(); A.stick_sprite(); A.wrapper_sprite(); A.drain_sprite(); A.foam_sprite()
    A.glow_sprite('glow',(255,238,170)); A.ring_sprite(); A.drop_sprite(); A.moon(); A.cloud(); A.banner()
    A.house('houseA','#ffc48a','#e0503a','#3f7fe0','#fff6e0',2,311)
    A.house('houseB','#8fe0c8','#5a6ad0','#ff6f9a','#fff6e0',1,312,chimney=False)
    A.house('houseC','#ffe27a','#9a5ad0','#3fb860','#fff6e0',2,313)
    A.house('houseD','#bcd0ff','#e08a3a','#ff4a3a','#fff6e0',1,314)
    A.tree('tree1','#3fb04a','#9ae25a',321); A.tree('tree2','#ff9a2a','#ffd84a',322); A.tree('tree3','#2fa07a','#7ee0a0',323,trunkh=90)
    A.bush(); A.fence(); A.lamp(); A.hydrant(); A.mailbox(); A.trashcan()

def car(name, body, seed):
    W,H=240,176; c=Cv(W,H); b=hexc(body); dk=lerp(b[:3],(0,0,0),.28)+(255,); lt=lerp(b[:3],(255,255,255),.3)+(255,)
    c.rect((20,130,64,172),hexc('#26262e'),10); c.rect((176,130,220,172),hexc('#26262e'),10)
    c.poly([(48,22),(192,22),(214,78),(26,78)],b)                     # cabin
    c.poly([(60,32),(180,32),(198,74),(42,74)],hexc('#2a4a6a'))          # rear glass
    c.poly([(70,36),(104,36),(80,70),(52,70)],hexc('#7fb8e0')); c.poly([(112,36),(124,36),(100,70),(90,70)],hexc('#7fb8e0'))
    c.rect((8,74,232,146),b,22)                                         # body
    c.rect((8,74,232,92),lt,14)
    c.rect((14,96,62,120),hexc('#ff3a3a'),8); c.rect((178,96,226,120),hexc('#ff3a3a'),8)
    c.rect((20,100,40,112),hexc('#ffb0a0'),4); c.rect((184,100,204,112),hexc('#ffb0a0'),4)
    c.rect((92,100,148,124),hexc('#fff4cf'),5)                          # blank plate, no text
    c.rect((4,132,236,150),hexc('#9aa4ae'),8); c.rect((4,132,236,138),hexc('#d6dde2'),4)
    c.line([(26,80),(214,80)],dk,3)
    put(name,c.finish(seed,3,0.16,hi=1.12,lo=0.86))

def puddle():
    W,H=256,140; c=Cv(W,H); pts=[]
    rng=random.Random(5)
    for i in range(40):
        a=i/40*math.pi*2; r=1+0.12*math.sin(a*3+1)+0.08*math.sin(a*5); pts.append((128+112*r*math.cos(a),70+56*r*math.sin(a)))
    c.poly(pts,hexc('#5d8fb8'))
    im=c.im; arr=np.asarray(im).astype(np.float32); h=arr.shape[0]
    g=np.linspace(0,1,h)[:,None]
    sky=np.array([200,236,255])*(1-g)[...,None]+np.array([70,130,190])*g[...,None]
    m=arr[...,3:4]/255; arr[...,:3]=sky*m+arr[...,:3]*(1-m)
    im=Image.fromarray(arr.astype(np.uint8),'RGBA'); d=ImageDraw.Draw(im)
    for (x0,y0,x1,y1) in [(60,40,120,30),(140,96,200,88),(90,70,110,66)]:
        d.line([(x0*S,y0*S),(x1*S,y1*S)],fill=(255,255,255,230),width=5*S)
    al=im.split()[3]; inner=al.filter(ImageFilter.MinFilter(9))
    rim=Image.new('RGBA',im.size,(40,80,120,0)); rim.putalpha(Image.fromarray(np.clip(np.asarray(al).astype(int)-np.asarray(inner).astype(int),0,255).astype(np.uint8)))
    im.alpha_composite(rim); im=im.resize((W,H),Image.LANCZOS); a=np.asarray(im).copy(); a[...,3]=(a[...,3]*0.92).astype(np.uint8)
    put('puddle',Image.fromarray(a,'RGBA'),quant=False)

def spiral():
    N=256; y,x=np.mgrid[0:N,0:N]; dx=(x-N/2+.5)/(N/2); dy=(y-N/2+.5)/(N/2); r=np.hypot(dx,dy)+1e-6; th=np.arctan2(dy,dx)
    arm=0.5+0.5*np.cos(3*th+np.log(r)*7.0); arm=np.clip((arm-0.45)/0.55,0,1)**1.4
    fall=np.clip(1-r,0,1)**0.7*np.clip(r*3,0,1)
    a=arm*fall; arr=np.zeros((N,N,4),np.uint8); arr[...,0]=220; arr[...,1]=255; arr[...,2]=250; arr[...,3]=(np.clip(a*1.3,0,1)*255).astype(np.uint8)
    put('spiral',Image.fromarray(arr,'RGBA'),quant=False)
    # dark vortex core
    core=np.clip(1-r/0.75,0,1)**1.5; arr2=np.zeros((N,N,4),np.uint8); arr2[...,0]=8; arr2[...,1]=28; arr2[...,2]=48; arr2[...,3]=(core*235).astype(np.uint8)
    put('vortex',Image.fromarray(arr2,'RGBA'),quant=False)

def star():
    N=64; y,x=np.mgrid[0:N,0:N]; dx=np.abs(x-N/2+.5)/(N/2); dy=np.abs(y-N/2+.5)/(N/2)
    s=np.clip(1-(dx*dy*14+np.minimum(dx,dy)*4+np.hypot(dx,dy)*0.6),0,1)
    g=np.clip(1-np.hypot(dx,dy),0,1)**3*0.6
    a=np.clip(s+g,0,1); arr=np.zeros((N,N,4),np.uint8); arr[...,:3]=255; arr[...,3]=(a*255).astype(np.uint8)
    put('star',Image.fromarray(arr,'RGBA'),quant=False)

def skyline():
    W,H=1024,300; c=Cv(W,H); rng=random.Random(11)
    # far mountains
    pts=[(0,H)]; 
    for i in range(0,W+1,64): pts.append((i,120+40*math.sin(i*2*math.pi*3/W)+24*math.sin(i*2*math.pi*7/W+1)))
    pts.append((W,H)); c.poly(pts,hexc('#8fa8e8'))
    # hills
    pts=[(0,H)]
    for i in range(0,W+1,32): pts.append((i,190+22*math.sin(i*2*math.pi*4/W+2)+12*math.sin(i*2*math.pi*13/W)))
    pts.append((W,H)); c.poly(pts,hexc('#5cc060'))
    # town silhouettes
    x=10
    while x<W-40:
        w=rng.randint(36,70); h=rng.randint(30,70); col=rng.choice(['#f6a6a0','#ffd98a','#a8d8f0','#c8b0f0','#fff0c8'])
        c.rect((x,236-h,x+w,262),hexc(col),3); c.poly([(x-4,236-h),(x+w/2,236-h-22),(x+w+4,236-h)],hexc(rng.choice(['#d0503a','#5a6ad0','#8a5ac0','#e08a3a'])))
        for wy in range(236-h+10,256,16):
            for wx in range(x+8,x+w-8,14): c.rect((wx,wy,wx+7,wy+8),hexc('#fff6c0'),1)
        x+=w+rng.randint(4,26)
        if rng.random()<0.12:  # water tower
            c.rect((x,150,x+6,250),hexc('#8a98a8')); c.rect((x+28,150,x+34,250),hexc('#8a98a8')); c.ell((x-8,118,x+42,162),hexc('#c8d8e8')); c.poly([(x-8,128),(x+17,100),(x+42,128)],hexc('#a8b8c8')); x+=56
    # front tree line
    for i in range(0,W,22): c.circ(i+rng.randint(-4,4),262+rng.randint(-6,4),rng.randint(16,26),hexc(rng.choice(['#2f9a4a','#3fb058','#4cc066'])))
    c.rect((0,262,W,H),hexc('#3fb058'))
    put('skyline',c.finish(401,2,0.12,sh=False))

def sign(name, text, bg, fg='#ffe24a', w=520, h=150):
    c=Cv(w,h)
    c.poly([(0,30),(40,10),(w-40,10),(w,30),(w-20,h/2+10),(w,h-24),(w-40,h-8),(40,h-8),(0,h-24),(20,h/2+10)],hexc(bg))
    c.poly([(14,34),(44,22),(w-44,22),(w-14,34),(w-14,50),(14,50)],lerp(hexc(bg)[:3],(255,255,255),.3)+(255,))
    im=c.im; d=ImageDraw.Draw(im); sz=int(h*0.5*S)
    while True:
        f=ImageFont.truetype(FB,sz); bb=d.textbbox((0,0),text,font=f); tw=bb[2]-bb[0]; th=bb[3]-bb[1]
        if tw<w*S*0.8: break
        sz-=4
    x=(w*S-tw)/2-bb[0]; y=(h*S-th)/2-bb[1]-4*S
    d.text((x,y+5*S),text,font=f,fill=hexc('#3a1d08'),stroke_width=10*S,stroke_fill=hexc('#3a1d08'))
    d.text((x,y),text,font=f,fill=hexc(fg),stroke_width=7*S,stroke_fill=hexc('#3a1d08'))
    d.text((x,y-2*S),text,font=f,fill=hexc('#fff8c0'))
    d.text((x,y+3*S),text,font=f,fill=hexc(fg))
    c.im=im; put(name,c.finish(501+len(text),3,0.08,hi=1.08,lo=0.9))

if __name__=='__main__':
    base()
    car('carA','#2fc0d0',601); car('carB','#ff7a3a',602); car('carC','#ffd84a',603); car('carD','#9a6ae0',604)
    puddle(); spiral(); star(); skyline()
    sign('signCheck','CHECKPOINT','#ff4a6a'); sign('signGoal','CORNER!','#3fb860')
    import base64
    for n,f in [('font_bungee','bungee'),('font_titan','titan'),('font_pixel','pixel')]:
        A.ASSETS[n]='data:font/woff;base64,'+base64.b64encode(open('/workspace/gutter-surf/fonts-src/%s.woff'%f,'rb').read()).decode()
    json.dump(A.ASSETS,open('/workspace/gutter-surf/art-src/assets.json','w'))
    print('TOTAL',sum(len(v) for v in A.ASSETS.values()),file=sys.stderr)
