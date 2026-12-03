# Hand-authored painterly art for Gutter Surf. Every shape below is placed by hand, then
# given a gouache-style paint pass (brush-noise tint, light/shade, dark-brown outline).
import numpy as np, math, io, json, base64, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
OUT=(0x3a,0x1d,0x08); S=2
def hexc(h,a=255):
    h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),a)
def pnoise(w,h,sx,sy,seed):
    rng=np.random.default_rng(seed)
    f=np.fft.rfft2(rng.standard_normal((h,w)))
    fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None,:]
    filt=np.exp(-2*math.pi**2*((fx*sx)**2+(fy*sy)**2))
    n=np.fft.irfft2(f*filt,s=(h,w)); n=(n-n.min())/(n.max()-n.min()+1e-9); return n
def tint(img,seed,amt=0.25,sx=1.2,sy=5.0,grain=0.06):
    a=np.asarray(img).astype(np.float32); h,w=a.shape[:2]
    n=pnoise(w,h,sx,sy,seed)-0.5; g=pnoise(w,h,0.6,0.6,seed+7)-0.5
    m=1+amt*n*2+grain*g*2
    a[...,:3]*=m[...,None]; return Image.fromarray(np.clip(a,0,255).astype(np.uint8),img.mode)
def shade(img,top=1.14,bot=0.82,left=0.04):
    a=np.asarray(img).astype(np.float32); h,w=a.shape[:2]
    y=np.linspace(top,bot,h)[:,None]; x=np.linspace(1+left,1-left,w)[None,:]
    a[...,:3]*=(y*x)[...,None]; return Image.fromarray(np.clip(a,0,255).astype(np.uint8),'RGBA')
def outline(img,r):
    al=img.split()[3]; d=al.filter(ImageFilter.MaxFilter(2*r+1))
    base=Image.new('RGBA',img.size,OUT+(0,)); base.putalpha(d)
    base.alpha_composite(img); return base
class Cv:
    def __init__(s,w,h): s.w,s.h=w,h; s.im=Image.new('RGBA',(w*S,h*S),(0,0,0,0)); s.d=ImageDraw.Draw(s.im)
    def P(s,pts): return [(x*S,y*S) for x,y in pts]
    def poly(s,pts,fill,out=None,ow=2):
        s.d.polygon(s.P(pts),fill=fill)
        if out: s.d.line(s.P(list(pts)+[pts[0]]),fill=out,width=ow*S,joint='curve')
    def ell(s,b,fill,out=None,ow=2): s.d.ellipse([b[0]*S,b[1]*S,b[2]*S,b[3]*S],fill=fill,outline=out,width=ow*S)
    def rect(s,b,fill,r=0,out=None,ow=2):
        s.d.rounded_rectangle([b[0]*S,b[1]*S,b[2]*S,b[3]*S],radius=r*S,fill=fill,outline=out,width=ow*S)
    def line(s,pts,fill,w=2): s.d.line(s.P(pts),fill=fill,width=int(w*S),joint='curve')
    def circ(s,x,y,r,fill): s.ell((x-r,y-r,x+r,y+r),fill)
    def finish(s,seed,ol=2,amt=0.22,sh=True,hi=1.12,lo=0.84):
        im=s.im
        im=tint(im,seed,amt)
        if sh: im=shade(im,hi,lo)
        im=outline(im,ol*S) if ol else im
        return im.resize((s.w,s.h),Image.LANCZOS)
ASSETS={}
def put(name,img,fmt='PNG',q=82,quant=True):
    b=io.BytesIO()
    if fmt=='JPEG':
        img.convert('RGB').save(b,'JPEG',quality=q,optimize=True)
        mime='image/jpeg'
    else:
        if quant and img.mode=='RGBA':
            img=img.quantize(colors=160,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
        img.save(b,'PNG',optimize=True); mime='image/png'
    ASSETS[name]='data:%s;base64,%s'%(mime,base64.b64encode(b.getvalue()).decode())
    print(name,len(b.getvalue()),file=sys.stderr)
    img.save('/workspace/gutter-surf/art-src/preview_%s.png'%name) if '--prev' in sys.argv else None

def lerp(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
def ramp(n,stops):
    # n in 0..1 -> rgb through stops [(pos,color)...]
    out=np.zeros(n.shape+(3,),np.float32)
    for i in range(len(stops)-1):
        p0,c0=stops[i]; p1,c1=stops[i+1]
        m=(n>=p0)&(n<=p1); t=((n-p0)/(p1-p0))[...,None]
        out=np.where(m[...,None],np.array(c0)*(1-t)+np.array(c1)*t,out)
    return out
def wrapdraw(img,fn):
    w,h=img.size
    for ox in (-w,0,w):
        for oy in (-h,0,h): fn(ImageDraw.Draw(img),ox,oy)

# ---------------- tiles ----------------
def tile_asphalt():
    N=256; n=pnoise(N,N,3,3,1); n2=pnoise(N,N,1,1,2)
    rgb=ramp(n,[(0,(86,96,110)),(.5,(108,118,130)),(1,(132,140,148))])
    rgb+= (n2[...,None]-0.5)*46
    im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('RGBA')
    rng=random.Random(4)
    def sp(d,ox,oy):
        for _ in range(0): pass
    d=ImageDraw.Draw(im)
    for _ in range(900):
        x,y=rng.randrange(N),rng.randrange(N); r=rng.choice([1,1,1,2]); c=rng.choice([(70,78,92),(150,156,164),(182,176,168),(96,104,118)])
        for ox in (-N,0,N):
            for oy in (-N,0,N): d.ellipse([x+ox-r,y+oy-r,x+ox+r,y+oy+r],fill=c+(255,))
    for _ in range(3):
        x,y=rng.randrange(N),rng.randrange(N); pts=[(x,y)]
        for k in range(7): x+=rng.randint(-14,14); y+=rng.randint(6,20); pts.append((x,y))
        for ox in (-N,0,N):
            for oy in (-N,0,N): d.line([(a+ox,b+oy) for a,b in pts],fill=(52,58,70,255),width=2)
    im=tint(im,5,0.12,4,2); put('asphalt',im,'JPEG',80)
def tile_concrete():
    N=256; n=pnoise(N,N,2,14,11); n2=pnoise(N,N,1,1,12); n3=pnoise(N,N,8,8,13)
    rgb=ramp(n,[(0,(190,180,160)),(.5,(214,205,184)),(1,(232,224,204))])+(n2[...,None]-.5)*26-(n3[...,None]-.5)*30
    im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(im); rng=random.Random(9)
    for _ in range(220):
        x,y=rng.randrange(N),rng.randrange(N); r=rng.choice([1,1,2])
        for ox in (-N,0,N):
            for oy in (-N,0,N): d.ellipse([x+ox-r,y+oy-r,x+ox+r,y+oy+r],fill=(150,140,124,255))
    put('concrete',im,'JPEG',80)
def tile_paver():
    N=256; n=pnoise(N,N,2,2,21); n2=pnoise(N,N,10,10,22)
    rgb=ramp(n,[(0,(205,190,168)),(1,(236,222,198))])-(n2[...,None]-.5)*34
    im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(im)
    for k in range(0,N+1,128):
        d.line([(k,0),(k,N)],fill=(132,116,96,255),width=4); d.line([(0,k),(N,k)],fill=(132,116,96,255),width=4)
        d.line([(k+3,0),(k+3,N)],fill=(244,236,218,255),width=1)
    put('paver',tint(im,23,0.1),'JPEG',80)
def tile_grass():
    N=256; n=pnoise(N,N,6,6,31); n2=pnoise(N,N,1,1,32)
    rgb=ramp(n,[(0,(86,150,86)),(.5,(120,178,92)),(1,(160,206,104))])+(n2[...,None]-.5)*30
    im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(im); rng=random.Random(33)
    for _ in range(1400):
        x,y=rng.randrange(N),rng.randrange(N); L=rng.randint(4,9); dx=rng.randint(-3,3)
        c=rng.choice([(70,130,76),(168,214,108),(100,160,84),(190,226,120)])+(255,)
        for ox in (-N,0,N):
            for oy in (-N,0,N): d.line([(x+ox,y+oy),(x+ox+dx,y+oy-L)],fill=c,width=2)
    for _ in range(26):
        x,y=rng.randrange(N),rng.randrange(N); c=rng.choice([(250,244,210),(252,196,210),(255,232,120)])+(255,)
        for ox in (-N,0,N):
            for oy in (-N,0,N): d.ellipse([x+ox-2,y+oy-2,x+ox+2,y+oy+2],fill=c)
    put('grass',im,'JPEG',80)
def tile_water():
    # flow runs along the image's vertical axis
    N=256; a=pnoise(N,N,10,36,41); b=pnoise(N,N,5,18,42); c=pnoise(N,N,2.5,10,43)
    rgb=ramp(a*0.6+b*0.4,[(0,(30,136,160)),(.5,(46,176,184)),(1,(88,214,206))])
    ridge=1-np.abs(2*c-1); ridge=np.clip((ridge-0.78)/0.22,0,1)**1.5
    ridge2=1-np.abs(2*pnoise(N,N,4,22,44)-1); ridge2=np.clip((ridge2-0.86)/0.14,0,1)
    rgb=rgb*(1-ridge[...,None]*0.55)+np.array((200,246,236))*ridge[...,None]*0.55
    rgb=rgb*(1-ridge2[...,None]*0.5)+np.array((236,255,250))*ridge2[...,None]*0.5
    dk=np.clip((0.3-pnoise(N,N,7,26,45))/0.3,0,1)[...,None]*0.35
    rgb=rgb*(1-dk)+np.array((20,92,124))*dk
    put('water',Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)),'JPEG',82)
def tile_sparkle():
    N=256; im=Image.new('RGBA',(N,N),(0,0,0,255)); d=ImageDraw.Draw(im); rng=random.Random(51)
    for _ in range(70):
        x,y=rng.randrange(N),rng.randrange(N); L=rng.randint(5,16); c=rng.randint(150,255)
        for ox in (-N,0,N):
            for oy in (-N,0,N):
                d.line([(x+ox-L,y+oy),(x+ox+L,y+oy)],fill=(c,c,c,255),width=1)
                d.line([(x+ox,y+oy-L//2),(x+ox,y+oy+L//2)],fill=(c//2,c//2,c//2,255),width=1)
    put('sparkle',im.filter(ImageFilter.GaussianBlur(0.6)),'JPEG',85)
def tile_wood():
    N=256; n=pnoise(N,N,40,2.2,61); n2=pnoise(N,N,1,6,62)
    rgb=ramp(n,[(0,(176,122,70)),(.5,(206,152,92)),(1,(228,180,118))])+(n2[...,None]-.5)*30
    im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(im)
    for y in range(18,N,52): d.line([(0,y),(N,y+random.Random(y).randint(-3,3))],fill=(120,78,40,255),width=2)
    put('wood',im,'JPEG',80)
def tile_fur():
    N=128; n=pnoise(N,N,1.2,5,71); n2=pnoise(N,N,2,2,72)
    rgb=ramp(n,[(0,(214,214,214)),(.5,(244,244,244)),(1,(255,255,255))])*(0.9+0.2*n2[...,None])
    im=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(im); rng=random.Random(73)
    for _ in range(260):
        x,y=rng.randrange(N),rng.randrange(N); L=rng.randint(5,10); dx=rng.randint(-2,2)
        c=rng.choice([(190,190,190),(255,255,255)])+(255,)
        for ox in (-N,0,N):
            for oy in (-N,0,N): d.line([(x+ox,y+oy),(x+ox+dx,y+oy+L)],fill=c,width=1)
    put('fur',im,'JPEG',82)
def tile_tail():
    N=128; im=Image.new('RGBA',(N,N),(150,150,150,255)); d=ImageDraw.Draw(im)
    for r in range(0,N//16+2):
        for c in range(0,N//16+2):
            x=c*16+(8 if r%2 else 0); y=r*16
            for ox in (-N,0,N):
                for oy in (-N,0,N): d.ellipse([x+ox-8,y+oy-8,x+ox+8,y+oy+8],fill=(214,214,214,255),outline=(96,96,96,255))
    im=tint(im,81,0.2); put('tail',im,'JPEG',82)

# ---------------- sprites ----------------
def leaf_maple(name,body,vein,seed):
    c=Cv(96,96); cx,cy=48,52; pts=[]
    for i in range(20):
        a=-math.pi/2+i*math.pi*2/20; r=40 if i%2==0 else 20
        if i%4==0: r=42
        pts.append((cx+r*math.cos(a)*0.95,cy+r*math.sin(a)*0.95))
    c.poly(pts,body); c.poly([(cx-3,cy+10),(cx+3,cy+10),(cx+2,cy+40),(cx-2,cy+40)],vein)
    for a in (-2.2,-1.57,-0.94,-2.8,-0.34):
        c.line([(cx,cy+8),(cx+30*math.cos(a),cy+8+30*math.sin(a))],vein,2)
    c.poly([(cx-18,cy-12),(cx-6,cy-30),(cx-8,cy-14)],lerp(body,(255,255,255),.35)+(255,))
    put(name,c.finish(seed,2,0.25))
def leaf_oak(name,body,vein,seed):
    c=Cv(96,96); cx,cy=48,48; pts=[]
    for i in range(60):
        a=i*math.pi*2/60; r=(36+7*math.sin(a*7)); pts.append((cx+r*0.62*math.cos(a)*(1.0),cy+r*math.sin(a)))
    c.poly(pts,body); c.line([(cx,cy-34),(cx,cy+40)],vein,3)
    for k in range(-24,28,12):
        c.line([(cx,cy+k),(cx+14,cy+k-9)],vein,2); c.line([(cx,cy+k),(cx-14,cy+k-9)],vein,2)
    put(name,c.finish(seed,2,0.25))
def pickup_cap():
    c=Cv(72,72); cx=cy=36; pts=[]
    for i in range(24):
        a=i*math.pi*2/24; r=31 if i%2==0 else 27; pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    c.poly(pts,hexc('#25b7b5')); c.circ(cx,cy,21,hexc('#f6d36b')); c.circ(cx,cy,15,hexc('#37cfc8'))
    # embossed ripple mark
    c.line([(cx-9,cy+3),(cx-4,cy-3),(cx+1,cy+3),(cx+6,cy-3),(cx+10,cy)],hexc('#f6f0c8'),3)
    c.poly([(cx-20,cy-14),(cx-9,cy-24),(cx-6,cy-20),(cx-16,cy-9)],hexc('#d6fff2'))
    put('cap',c.finish(101,2,0.12))
def pickup_coin():
    c=Cv(72,72); cx=cy=36
    c.circ(cx,cy,31,hexc('#f2b51f')); c.circ(cx,cy,24,hexc('#ffd860')); c.circ(cx,cy,24,hexc('#ffd860'))
    c.ell((cx-24,cy-24,cx+24,cy+24),None,hexc('#c9861a'),3)
    # embossed leaf + log mark
    c.poly([(cx,cy-16),(cx+12,cy-2),(cx+3,cy+8),(cx-9,cy+2)],hexc('#e3a021'),hexc('#b87414'),1)
    c.line([(cx-12,cy+14),(cx+12,cy+14)],hexc('#b87414'),3)
    c.poly([(cx-22,cy-12),(cx-12,cy-22),(cx-8,cy-18),(cx-18,cy-8)],hexc('#fff5c0'))
    put('coin',c.finish(102,2,0.1))
def can_sprite():
    c=Cv(72,96)
    c.rect((16,16,56,84),hexc('#7fd0c6'),8); c.rect((16,16,56,30),hexc('#c9d6dc'),6); c.rect((16,72,56,84),hexc('#c9d6dc'),6)
    c.poly([(16,40),(56,34),(56,56),(16,62)],hexc('#fff6e0')); c.line([(20,50),(52,46)],hexc('#e86a4a'),4)
    c.poly([(36,60),(48,62),(44,74),(30,70)],hexc('#4f9f98'))  # dent
    c.ell((20,10,52,24),hexc('#e6edf0'),None); c.ell((30,13,42,19),hexc('#9aa8ae'))
    c.poly([(22,22),(28,22),(28,80),(22,80)],hexc('#c4f2ea'))
    put('can',c.finish(111,2,0.12))
def brick_sprite():
    c=Cv(96,72)
    c.poly([(8,30),(60,14),(90,34),(86,60),(30,66),(10,52)],hexc('#c0643c'))
    c.poly([(8,30),(60,14),(90,34),(46,42)],hexc('#dc8458'))
    c.poly([(46,42),(90,34),(86,60),(30,66)],hexc('#9c4a2c'))
    c.poly([(24,38),(34,36),(30,44)],hexc('#e8c8a8')); c.line([(54,50),(70,46)],hexc('#7a3a22'),2)
    put('brick',c.finish(112,2,0.2))
def stick_sprite():
    c=Cv(128,64)
    c.line([(8,42),(60,32),(120,22)],hexc('#8a5a34'),10); c.line([(62,32),(88,50),(104,56)],hexc('#8a5a34'),7); c.line([(40,36),(52,14),(58,8)],hexc('#8a5a34'),6)
    c.line([(10,38),(60,29),(118,19)],hexc('#b57d4c'),3); c.circ(120,22,6,hexc('#d9b27c')); c.circ(58,8,4,hexc('#d9b27c'))
    put('stick',c.finish(113,2,0.2))
def wrapper_sprite():
    c=Cv(96,80)
    c.poly([(8,22),(36,10),(60,18),(88,10),(84,40),(90,66),(58,56),(34,70),(10,56),(16,38)],hexc('#f3e7c4'))
    c.poly([(20,24),(38,16),(56,22),(78,16),(76,34),(22,38)],hexc('#e86a4a'))
    c.poly([(24,44),(60,40),(82,48),(80,58),(34,62)],hexc('#ffd860'))
    c.line([(34,28),(50,26)],hexc('#fff6e0'),3); c.line([(26,40),(70,36)],hexc('#c9b988'),2)
    put('wrapper',c.finish(114,2,0.12))
def drain_sprite():
    W,H=256,176; c=Cv(W,H)
    c.rect((2,2,W-2,H-2),hexc('#b9ad98'),14)
    c.rect((16,16,W-16,H-16),hexc('#1b2a3a'),8)
    c.rect((22,22,W-22,H-22),hexc('#0f1824'),6)
    for y in range(34,H-24,22): c.rect((14,y,W-14,y+11),hexc('#6c7684'),4); c.rect((14,y,W-14,y+4),hexc('#a7b0bb'),2)
    c.rect((10,10,W-10,22),hexc('#8e8472'),6); c.rect((10,H-22,W-10,H-10),hexc('#8e8472'),6)
    for x in (26,W-34): c.rect((x,10,x+8,H-10),hexc('#8e8472'),3)
    # glint of water going down
    c.line([(40,H-36),(100,H-30)],hexc('#4fd0d4'),3)
    im=c.finish(121,3,0.16,sh=False); put('drain',im)
def foam_sprite():
    c=Cv(128,48)
    for x,y,r in [(14,26,10),(30,20,14),(52,26,12),(70,18,15),(92,26,12),(112,22,10),(40,30,8),(84,32,8)]:
        c.circ(x,y,r,(255,255,255,255))
    im=c.im.filter(ImageFilter.GaussianBlur(1.6*S)); im=tint(im,131,0.1).resize((128,48),Image.LANCZOS); put('foam',im)
def glow_sprite(name,rgb,size=128,power=2.2):
    N=size; y,x=np.mgrid[0:N,0:N]; r=np.hypot(x-N/2+.5,y-N/2+.5)/(N/2); a=np.clip(1-r,0,1)**power
    arr=np.zeros((N,N,4),np.uint8); arr[...,0]=rgb[0]; arr[...,1]=rgb[1]; arr[...,2]=rgb[2]; arr[...,3]=(a*255).astype(np.uint8)
    put(name,Image.fromarray(arr,'RGBA'),quant=False)
def ring_sprite():
    N=64; y,x=np.mgrid[0:N,0:N]; r=np.hypot(x-N/2+.5,y-N/2+.5)/(N/2); a=np.clip(1-np.abs(r-0.8)/0.14,0,1)
    arr=np.zeros((N,N,4),np.uint8); arr[...,:3]=255; arr[...,3]=(a*255).astype(np.uint8); put('ring',Image.fromarray(arr,'RGBA'),quant=False)
def drop_sprite():
    N=32; y,x=np.mgrid[0:N,0:N]; r=np.hypot(x-N/2+.5,y-N/2+.5)/(N/2); a=np.clip((1-r)*2.4,0,1)
    arr=np.zeros((N,N,4),np.uint8); arr[...,:3]=255; arr[...,3]=(a*255).astype(np.uint8); put('drop',Image.fromarray(arr,'RGBA'),quant=False)

# ---------------- scenery ----------------
def house(name,wall,roof,door,trim,floors,seed,porch=True,chimney=True):
    W=320; H=190+floors*70; c=Cv(W,H); top=H-(70*floors+60)
    wall=hexc(wall); roof=hexc(roof); door=hexc(door); trim=hexc(trim)
    base=H-8; wy0=H-floors*70-18
    c.rect((30,wy0,290,base),wall,4)
    for y in range(wy0+10,base,14): c.line([(30,y),(290,y)],lerp(wall,(0,0,0),.12)+(255,),2)
    if chimney: c.rect((212,top-6,246,top+70),hexc('#b4694a'),3); c.rect((208,top-12,250,top-2),hexc('#8e4a32'),3)
    c.poly([(8,wy0+6),(160,top-40),(312,wy0+6),(312,wy0+22),(8,wy0+22)],roof)
    for r in range(5):
        yy=wy0-6-r*14
        c.line([(40+r*22,yy),(280-r*22,yy)],lerp((roof[0],roof[1],roof[2]),(0,0,0),.22)+(255,),3)
    c.poly([(8,wy0+22),(312,wy0+22),(300,wy0+30),(20,wy0+30)],lerp((roof[0],roof[1],roof[2]),(0,0,0),.3)+(255,))
    # door
    dx=140; c.rect((dx,base-84,dx+46,base),door,10); c.ell((dx+34,base-44,dx+40,base-38),hexc('#f6d36b'))
    c.rect((dx-6,base-92,dx+52,base-82),trim,3); c.rect((dx+8,base-76,dx+38,base-52),lerp(door[:3],(255,255,255),.25)+(255,),6)
    for fl in range(floors):
        yb=base-fl*70
        for wx in (58,214):
            if fl==0 and wx==140: continue
            wyy=yb-96+ (0 if fl else 6)
            c.rect((wx-6,wyy-6,wx+50,wyy+58),trim,4); c.rect((wx,wyy,wx+44,wyy+52),hexc('#a9d8ea'),3)
            c.line([(wx+22,wyy),(wx+22,wyy+52)],trim,3); c.line([(wx,wyy+26),(wx+44,wyy+26)],trim,3)
            c.poly([(wx+4,wyy+4),(wx+16,wyy+4),(wx+4,wyy+20)],hexc('#e8f8ff'))
            c.rect((wx-12,wyy,wx-4,wyy+52),lerp(door[:3],(255,255,255),.1)+(255,),2); c.rect((wx+48,wyy,wx+56,wyy+52),lerp(door[:3],(255,255,255),.1)+(255,),2)
    if floors>1: pass
    if porch:
        c.rect((120,base-4,206,base+4),hexc('#cdbfa6'),2)
    # flower box
    c.rect((52,base-44,108,base-30),hexc('#8b5a3a'),3)
    for fx in range(58,106,10): c.circ(fx,base-48,6,hexc('#f08fa8')); c.circ(fx+3,base-52,3,hexc('#ffd860'))
    put(name,c.finish(seed,3,0.2,hi=1.1,lo=0.88))
def tree(name,leafa,leafb,seed,trunkh=70,w=260,h=300):
    c=Cv(w,h); cx=w//2
    c.poly([(cx-12,h-6),(cx-8,h-trunkh-20),(cx+8,h-trunkh-20),(cx+14,h-6)],hexc('#8a5a34'))
    c.line([(cx-4,h-10),(cx-3,h-trunkh)],hexc('#b57d4c'),4); c.line([(cx,h-trunkh-10),(cx-30,h-trunkh-44)],hexc('#8a5a34'),8)
    rng=random.Random(seed); A=hexc(leafa); B=hexc(leafb)
    blobs=[(cx,110,88),(cx-62,140,66),(cx+62,140,66),(cx-30,70,60),(cx+34,66,58),(cx-8,160,60),(cx+30,170,48),(cx-48,176,44)]
    for x,y,r in blobs: c.circ(x,y,r,lerp(A[:3],(0,0,0),.15)+(255,))
    for x,y,r in blobs: c.circ(x-r*.08,y-r*.12,r*.82,A)
    for x,y,r in blobs: c.circ(x-r*.28,y-r*.34,r*.46,B)
    for _ in range(26):
        x=cx+rng.randint(-86,86); y=rng.randint(40,190); c.circ(x,y,rng.randint(4,8),lerp(B[:3],(255,255,255),.3)+(255,))
    put(name,c.finish(seed,3,0.22,hi=1.08,lo=0.86))
def bush():
    c=Cv(128,84)
    for x,y,r in [(30,50,28),(62,38,34),(98,52,28),(48,60,22),(82,62,24)]: c.circ(x,y,r,hexc('#4d9a5c'))
    for x,y,r in [(30,44,18),(62,30,22),(96,46,18)]: c.circ(x,y,r,hexc('#76c46c'))
    for x,y in [(24,38),(50,26),(76,34),(100,44),(66,52),(38,58)]: c.circ(x,y,5,hexc('#f08fa8')); c.circ(x,y,2,hexc('#ffe8a0'))
    put('bush',c.finish(141,2,0.2))
def fence():
    c=Cv(256,72)
    c.rect((0,24,256,34),hexc('#e9e2d0'),2); c.rect((0,50,256,60),hexc('#e9e2d0'),2)
    for x in range(8,256,32):
        c.poly([(x,16),(x+10,4),(x+20,16),(x+20,70),(x,70)],hexc('#f6f0de'))
        c.line([(x+4,20),(x+4,68)],hexc('#ffffff'),2)
    put('fence',c.finish(151,2,0.1,hi=1.06,lo=0.9))
def lamp():
    c=Cv(96,260)
    c.poly([(42,254),(46,70),(54,70),(58,254)],hexc('#3f5a50')); c.rect((34,236,66,256),hexc('#2f463e'),4)
    c.line([(50,76),(50,36)],hexc('#3f5a50'),6); c.line([(50,36),(74,24)],hexc('#3f5a50'),6)
    c.poly([(60,16),(92,16),(98,34),(54,34)],hexc('#2f463e')); c.rect((62,30,90,42),hexc('#fff0b0'),4)
    c.rect((46,100,54,120),hexc('#4b6a5e'),2)
    put('lamp',c.finish(161,2,0.14))
def hydrant():
    c=Cv(72,96)
    c.rect((18,30,54,86),hexc('#4f86c6'),10); c.rect((10,76,62,92),hexc('#3a6aa8'),4); c.ell((16,12,56,44),hexc('#6aa3e0')); c.rect((14,40,58,50),hexc('#3a6aa8'),2)
    c.rect((6,50,20,64),hexc('#f1dcb0'),3); c.rect((52,50,66,64),hexc('#f1dcb0'),3); c.circ(36,22,5,hexc('#f1dcb0'))
    c.poly([(22,34),(28,34),(28,78),(22,78)],hexc('#9cc9f4'))
    put('hydrant',c.finish(171,2,0.14))
def mailbox():
    c=Cv(72,120)
    c.rect((32,56,40,116),hexc('#8a5a34'),2); c.rect((10,20,62,60),hexc('#58a86c'),16); c.rect((10,20,62,34),hexc('#76c88a'),12)
    c.rect((50,8,56,32),hexc('#f2b51f'),1); c.rect((50,8,64,16),hexc('#f2b51f'),1)
    c.rect((16,38,32,48),hexc('#fff6e0'),2)
    put('mailbox',c.finish(181,2,0.14))
def trashcan():
    c=Cv(72,96)
    c.poly([(14,26),(58,26),(52,90),(20,90)],hexc('#8a98a0')); c.rect((10,16,62,28),hexc('#a9b7bd'),5); c.rect((28,8,44,18),hexc('#6e7c84'),4)
    for x in (24,36,48): c.line([(x,32),(x-1,84)],hexc('#6e7c84'),3)
    put('trash',c.finish(191,2,0.14))
def cloud():
    c=Cv(256,96)
    for x,y,r in [(54,60,30),(100,44,40),(150,48,38),(196,62,30),(120,66,34)]: c.circ(x,y,r,(255,255,255,255))
    im=tint(c.im,201,0.05); im=shade(im,1.05,0.9).resize((256,96),Image.LANCZOS); put('cloud',im)
def banner():
    W,H=512,128; c=Cv(W,H)
    c.line([(0,18),(256,36),(512,18)],hexc('#8a5a34'),6)
    cols=['#f08fa8','#ffd860','#58c9c0','#ff8a4a','#8ad06c','#7aa8f0']
    for i in range(12):
        x=20+i*41; y=18+18*math.sin((x/512)*math.pi)  # sag
        y=18+ (1-((x-256)/256)**2)*18
        c.poly([(x-16,y),(x+16,y+2),(x,y+44)],hexc(cols[i%6]))
    put('banner',c.finish(211,2,0.12,sh=False))
def sunray():
    N=256; y,x=np.mgrid[0:N,0:N]; a=np.clip(1-np.hypot((x-N/2)/(N/2),(y-N/2)/(N/2)),0,1)**1.6
    arr=np.zeros((N,N,4),np.uint8); arr[...,0]=255; arr[...,1]=244; arr[...,2]=190; arr[...,3]=(a*200).astype(np.uint8)
    put('sun',Image.fromarray(arr,'RGBA'),quant=False)
def moon():
    c=Cv(128,128); c.circ(64,64,50,hexc('#fdf6d8')); c.circ(46,50,10,hexc('#e6dcb4')); c.circ(78,74,14,hexc('#e6dcb4')); c.circ(80,44,6,hexc('#e6dcb4'))
    put('moon',c.finish(221,2,0.08))

if __name__=='__main__':
    tile_asphalt(); tile_concrete(); tile_paver(); tile_grass(); tile_water(); tile_sparkle(); tile_wood(); tile_fur(); tile_tail()
    leaf_maple('leaf1',hexc('#e8802c'),hexc('#8a3a14'),301); leaf_maple('leaf2',hexc('#f1b52b'),hexc('#a0661a'),302)
    leaf_oak('leaf3',hexc('#8ab43e'),hexc('#4a6a1e'),303); leaf_oak('leaf4',hexc('#b8692c'),hexc('#6a3a14'),304)
    pickup_cap(); pickup_coin(); can_sprite(); brick_sprite(); stick_sprite(); wrapper_sprite(); drain_sprite(); foam_sprite()
    glow_sprite('glow',(255,238,170)); ring_sprite(); drop_sprite(); sunray(); moon(); cloud(); banner()
    house('houseA','#f4c9a0','#c9604a','#4f86c6','#fff6e0',2,311)
    house('houseB','#a8d4c4','#6a7aa8','#f08fa8','#fff6e0',1,312,chimney=False)
    house('houseC','#f6e2a0','#8a6a9c','#58a86c','#fff6e0',2,313)
    house('houseD','#cfd8f0','#c98a4a','#e86a4a','#fff6e0',1,314)
    tree('tree1','#5aa85a','#9ad06a',321); tree('tree2','#e8a03a','#f6d060',322); tree('tree3','#4e9a74','#86c89a',323,trunkh=90)
    bush(); fence(); lamp(); hydrant(); mailbox(); trashcan()
    json.dump(ASSETS,open('/workspace/gutter-surf/art-src/assets.json','w'))
    print('TOTAL b64 bytes',sum(len(v) for v in ASSETS.values()),file=sys.stderr)
