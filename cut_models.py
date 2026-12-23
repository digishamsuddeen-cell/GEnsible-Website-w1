import cv2, numpy as np, sys
A="D:/GENBLE - Website/assets-src/"; S=sys.argv[1]
def bgmodel(img, fgmask):
    # smooth background estimated from pixels known to be background
    f=img.astype(np.float32); w=(1-fgmask).astype(np.float32)
    h,wd=w.shape; sm=cv2.resize(f*w[...,None],(wd//8,h//8),interpolation=cv2.INTER_AREA); sw=cv2.resize(w,(wd//8,h//8),interpolation=cv2.INTER_AREA)
    num=np.zeros_like(sm); den=np.zeros_like(sw); 
    out=None
    for s in (4,10,25,60,120):
        n=cv2.GaussianBlur(sm,(0,0),s,borderType=cv2.BORDER_REPLICATE); d=cv2.GaussianBlur(sw,(0,0),s,borderType=cv2.BORDER_REPLICATE)
        e=n/np.maximum(d,1e-6)[...,None]; c=np.clip(d/0.15,0,1)
        if out is None: out=e*c[...,None]; acc=c
        else:
            r=(1-acc)*c; out+=e*r[...,None]; acc=acc+r
    out/=np.maximum(acc,1e-6)[...,None]
    return cv2.resize(out,(wd,h),interpolation=cv2.INTER_CUBIC)
def cut(n):
    img=cv2.imread(f"{A}{n}.jpg"); h,w=img.shape[:2]
    ref=np.median(np.concatenate([img[:40,:60].reshape(-1,3),img[:40,-60:].reshape(-1,3)]),0)
    lab=cv2.cvtColor(img,cv2.COLOR_BGR2LAB).astype(np.float32)
    rl=cv2.cvtColor(np.uint8([[ref]]),cv2.COLOR_BGR2LAB).astype(np.float32)[0,0]
    d=np.linalg.norm(lab-rl,axis=2)
    m=np.full((h,w),cv2.GC_PR_BGD,np.uint8)
    m[d>14]=cv2.GC_PR_FGD
    strong=cv2.erode((d>30).astype(np.uint8),np.ones((9,9)))
    m[strong>0]=cv2.GC_FGD
    far=cv2.dilate((d>7).astype(np.uint8),np.ones((25,25)))
    m[(far==0)]=cv2.GC_BGD
    m[:6,:]=np.where(d[:6]<12,cv2.GC_BGD,m[:6])
    b=np.zeros((1,65)); f=np.zeros((1,65))
    cv2.grabCut(img,m,None,b,f,6,cv2.GC_INIT_WITH_MASK)
    fg=((m==1)|(m==3)).astype(np.uint8)
    # keep big components, fill small holes
    k,l,st,_=cv2.connectedComponentsWithStats(fg); 
    fg=np.isin(l,[i for i in range(1,k) if st[i,4]>8000]).astype(np.uint8)
    inv=1-fg; k,l,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4)
    for i in range(1,k):
        if st[i,4]<150: fg[l==i]=1
    if n==7: fg[455:765,775:1005]=1
    fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3)))
    cv2.imwrite(f"{S}/m{n}.png",fg*255)
    bg=bgmodel(img,cv2.dilate(fg,np.ones((15,15))))
    I=img.astype(np.float32)
    # solid edge alpha (slightly choked)
    solid=cv2.GaussianBlur(cv2.erode(fg,np.ones((3,3))).astype(np.float32),(0,0),0.9)
    # dark hair matting: luminance ratio against the local background
    Y=I.mean(2); BY=bg.mean(2); dark=45.0
    ha=np.clip((BY-Y-5)/(BY-dark-5),0,1)
    core=cv2.erode(fg,np.ones((21,21)))
    hy=int(h*HAIR[n]); 
    near=cv2.dilate(fg,np.ones((31,31)))
    hairzone=((near>0)&(core==0)).astype(np.float32); hairzone[hy:]=0
    # only where neighbourhood is dark hair
    drk=cv2.GaussianBlur((Y<75).astype(np.float32),(0,0),9); hairzone*=np.clip((drk-0.12)/0.25,0,1)
    hairzone=cv2.GaussianBlur(hairzone,(0,0),2)
    a=solid*(1-hairzone)+np.maximum(ha,0)*hairzone
    a=np.maximum(a,core.astype(np.float32)); a=np.clip(a,0,1)
    F=(I-(1-a[...,None])*bg)/np.maximum(a,0.08)[...,None]; F=np.clip(F,0,255)
    lum=F.mean(2,keepdims=True); cap=np.where((hairzone>0.3)&(a<0.97),55.0,255.0)[...,None]
    F=F*np.minimum(1,cap/np.maximum(lum,1))
    # for solid edges pull colour from inside to kill halo
    ins=cv2.erode(fg,np.ones((5,5))).astype(np.float32)
    bl=cv2.GaussianBlur(I*ins[...,None],(0,0),3)/np.maximum(cv2.GaussianBlur(ins,(0,0),3),1e-4)[...,None]
    edge=((ins==0)&(hairzone<0.3))[...,None]
    F=np.where(edge,np.clip(bl,0,255),F)
    out=np.dstack([F,a*255]).astype(np.uint8)
    cv2.imwrite(f"{S}/cut{n}.png",out); np.save(f"{S}/bg{n}.npy",bg.astype(np.uint8))
    # preview on black/cream/split
    prev=[]
    for col in ((20,20,20),(215,224,235),(0,0,0)):
        prev.append(F*a[...,None]+np.array(col,np.float32)*(1-a[...,None]))
    cv2.imwrite(f"{S}/prev{n}.jpg",cv2.resize(np.hstack(prev[:2]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
HAIR={2:.26,7:.26,6:.25,9:.25,3:.24,4:.24,5:.2,8:.22}
for n in map(int,sys.argv[2:]): cut(n); print(n)
