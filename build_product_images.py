import cv2, numpy as np, os, sys
from PIL import Image, ImageFilter
S=sys.argv[1]; A="D:/GENBLE - Website/assets-src/"; O="D:/GENBLE - Website/public/seed/"; os.makedirs(O,exist_ok=True)
def save(bgr,name,size=None,q=86,sharpen=True):
    im=Image.fromarray(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB))
    if size: im=im.resize(size,Image.LANCZOS)
    if sharpen: im=im.filter(ImageFilter.UnsharpMask(1.2,60,2))
    im.save(O+name,"WEBP",quality=q,method=6)
W,H=1200,1500
def extend_sleeve():
    """Photo 2 crops the right sleeve tip at the frame edge: continue it by a few pixels."""
    c=cv2.imread(f"{S}/cut2.png",cv2.IMREAD_UNCHANGED)
    if c.shape[1]>1199: return
    pad=24; c=cv2.copyMakeBorder(c,0,0,0,pad,cv2.BORDER_REPLICATE); c[:,1197:]=c[:,1194:1195]
    y,x=np.mgrid[0:c.shape[0],0:c.shape[1]].astype(np.float32)
    edge=np.clip(1197+(y-667)*.25-x+.5,0,1)*np.clip(757-(x-1197)*.25-y+.5,0,1)*(y>640)
    c[:,1197:,3]=(255*edge[:,1197:]).astype(np.uint8)
    cv2.imwrite(f"{S}/cut2.png",c); b=np.load(f"{S}/bg2.npy"); np.save(f"{S}/bg2.npy",cv2.copyMakeBorder(b,0,0,0,pad,cv2.BORDER_REPLICATE))
extend_sleeve()
# single-figure plates rebuilt on the photo's own backdrop
def plate(n,x0,x1,keep,name,top=40,scale=None):
    c=cv2.imread(f"{S}/cut{n}.png",cv2.IMREAD_UNCHANGED).astype(np.float32); bg=np.load(f"{S}/bg{n}.npy")
    a=c[...,3]/255.; a=a.copy(); a[:, :x0]=0; a[:, x1:]=0
    a=keep(a)
    col=np.median(bg.reshape(-1,3),0)
    s=1.35 if scale is None else scale
    h,w=a.shape
    canvas=np.zeros((H,W,3),np.float32)+col
    yy=np.linspace(1.015,.985,H)[:,None,None]; canvas*=yy
    xs=np.where(a.max(0)>.5)[0]; cx=(xs[0]+xs[-1])/2
    M=np.float32([[s,0,W/2-cx*s],[0,s,top]])
    ca=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC); cf=cv2.warpAffine(c[...,:3],M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    ca=np.clip(ca,0,1)[...,None]; out=np.clip(cf*ca+canvas*(1-ca),0,255)
    out+=np.random.default_rng(1).normal(0,1.2,(H,W,1)); save(np.clip(out,0,255).astype(np.uint8),name)
def poly(pts,inside):
    def f(a):
        m=np.zeros(a.shape,np.uint8); cv2.fillPoly(m,[np.int32(pts)],1); return a*(m if inside else 1-m)
    return f
def largest(a):
    k,l,st,_=cv2.connectedComponentsWithStats((a>.35).astype(np.uint8)); i=1+np.argmax(st[1:,4]); m=cv2.dilate((l==i).astype(np.uint8),np.ones((7,7))); return a*m

FE={2:[(574,440),(586,474),(600,520),(615,580),(620,605),(640,680),(654,740),(637,750),(620,758)],7:[(530,440),(541,470),(560,528),(580,598),(594,650),(607,700),(617,736),(600,748),(590,753)]}
BE={2:[(652,440),(640,478),(620,560),(613,600),(606,650),(601,700),(598,748),(600,754)],7:[(656,440),(641,475),(620,540),(605,600),(597,640),(592,680),(587,720),(585,742),(588,747)]}
def xat(pts,y): return np.interp(y,[p[1] for p in pts],[p[0] for p in pts])
_plate=plate
def front(n,name,top):
    pts=FE[n]; tail={2:[(596,769),(600,1312)],7:[(562,767),(560,1312)]}[n]
    _plate(n,0,1240,lambda a:largest(poly([(0,0),(pts[0][0]+30,0),(pts[0][0]+20,400)]+pts+tail+[(0,1312)],True)(a)),name,top=top)
def back(n,name,top):
    c=cv2.imread(f"{S}/cut{n}.png",cv2.IMREAD_UNCHANGED); 
    y0,y1=FE[n][2][1]+30,FE[n][-1][1]
    for y in range(y0,y1+1):
        xe=xat(FE[n],y)+3; xb=xat(BE[n],y)
        if xb<xe:
            xs=np.arange(int(xb)-2,int(np.ceil(xe))); src=(2*xe-xs); lo=np.floor(src).astype(int); t=(src-lo)[:,None]
            c[y,xs,:3]=(c[y,lo,:3]*(1-t)+c[y,lo+1,:3]*t).astype(np.uint8); c[y,xs,3]=255
    cv2.imwrite(f"{S}/cut{n}b.png",c); np.save(f"{S}/bg{n}b.npy",np.load(f"{S}/bg{n}.npy"))
    _plate(f"{n}b",0,1240,lambda a:largest(cv2.GaussianBlur(poly([(BE[n][0][0],0)]+BE[n]+{2:[(620,759),(630,763),(632,1312)],7:[(601,750),(614,760),(612,1312)]}[n]+[(1240,1312),(1240,0)],True)(a).astype(np.float32),(0,0),.8)),name,top=top)
front(2,"namma-burgundy-front.webp",24); back(2,"namma-burgundy-back.webp",24); front(7,"namma-cream-front.webp",0); back(7,"namma-cream-back.webp",0)
def crop(n,x,y,w,name,ratio=1.25,img=None,size=(W,H)):
    im=cv2.imread(f"{A}{n}.jpg") if img is None else img
    h=int(w*ratio); c=im[y:y+h,x:x+w]; assert c.shape[:2]==(h,w),(n,c.shape,(h,w)); save(c,name,size)
crop(6,0,0,768,"barsa-umber-front.webp"); crop(6,768,0,768,"barsa-umber-back.webp")
crop(9,0,0,768,"barsa-indigo-front.webp"); crop(9,768,0,768,"barsa-indigo-back.webp")
crop(3,24,0,762,"vesha-bone-front.webp"); crop(3,838,0,762,"vesha-bone-back.webp")
crop(4,24,0,762,"vesha-black-front.webp"); crop(4,838,0,762,"vesha-black-back.webp")
crop(5,110,0,1049,"dakke-navy-front.webp")
# 8: remove the swatch overlay
i8=cv2.imread(A+"8.jpg"); m=np.zeros(i8.shape[:2],np.uint8); m[95:300,905:1199]=1
soft=i8.copy().astype(np.float32); x=np.linspace(0,1,1199-905)[None,:,None]; L=i8[95:300,893:903].mean(1,keepdims=True).astype(np.float32)
top=i8[80:92,905:1199].mean(0,keepdims=True); bot=i8[302:314,905:1199].mean(0,keepdims=True); t=np.linspace(0,1,205)[:,None,None]
fill=cv2.GaussianBlur((top*(1-t)+bot*t).astype(np.float32),(0,0),12); fill+=np.random.default_rng(2).normal(0,.8,fill.shape[:2]+(1,))
feather=np.clip(np.linspace(0,1,294)*12,0,1)[None,:,None]
i8[95:300,905:1199]=np.clip(soft[95:300,905:1199]*(1-feather)+fill*feather,0,255).astype(np.uint8)
crop(8,75,0,1049,"dakke-sand-front.webp",img=i8); cv2.imwrite(f"{S}/i8.jpg",i8)
# details
D=(1200,1500)
crop(2,150,395,330,"namma-burgundy-detail.webp"); crop(2,745,395,330,"namma-burgundy-stamp.webp")
crop(7,130,400,330,"namma-cream-detail.webp"); crop(7,730,410,330,"namma-cream-stamp.webp")
crop(6,260,370,310,"barsa-umber-detail.webp"); crop(6,235,555,340,"barsa-umber-swirl.webp",ratio=.95*1.25 if False else 1.1,size=(1200,1320))
crop(9,260,370,310,"barsa-indigo-detail.webp"); crop(9,235,555,340,"barsa-indigo-swirl.webp",ratio=1.1,size=(1200,1320))
crop(3,270,290,320,"vesha-bone-detail.webp"); crop(4,270,290,320,"vesha-black-detail.webp")
crop(4,560,370,230,"vesha-black-cuff.webp"); crop(3,560,370,230,"vesha-bone-cuff.webp")
crop(5,400,430,400,"dakke-navy-detail.webp"); crop(5,700,320,430,"dakke-navy-sleeve.webp")
crop(8,420,480,400,"dakke-sand-detail.webp"); crop(8,130,380,400,"dakke-sand-sleeve.webp")
# hero cut-outs
for n,name in ((2,"hero-namma-burgundy"),(7,"hero-namma-cream"),(6,"hero-barsa-umber"),(9,"hero-barsa-indigo")):
    c=cv2.imread(f"{S}/cut{n}.png",cv2.IMREAD_UNCHANGED); im=Image.fromarray(cv2.cvtColor(c,cv2.COLOR_BGRA2RGBA)); 
    k=1600/im.width if im.width<1600 else 1; im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); im.save(O+name+".webp","WEBP",quality=88,method=6,alpha_quality=95); print(name,im.size)
fs=sorted(os.listdir(O)); print(len(fs),sum(os.path.getsize(O+f) for f in fs)//1024,"KB")
t=[f for f in fs if not f.startswith("hero")]; sh=Image.new("RGB",(8*200,((len(t)+7)//8)*250),"white")
for i,f in enumerate(t): sh.paste(Image.open(O+f).convert("RGB").resize((196,245)),((i%8)*200,(i//8)*250))
sh.save(f"{S}/sheet.jpg")
