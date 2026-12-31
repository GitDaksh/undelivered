# Bakes the outer world: ice coast, desert, jungle, city plain, reefs, burning isles, shallows
import numpy as np, numba as nb, sys, time, json
sys.path.insert(0,'bake')
from bake import pn,fbm,ridged,ss,segd,sea,isl,h2,up,dn,carve
from PIL import Image
N=4096; CELL=10.0; HALF=N*CELL/2; M=0xFFFFFFFF
P=lambda a:np.array(a,dtype=np.float64)
FJ1=P([[-2500,-12000],[-2900,-13800],[-2100,-15200],[-2800,-16600],[-2000,-17700]])
FJ1b=P([[-2100,-15200],[-700,-15900],[500,-16000]])
FJ2=P([[3200,-12000],[3600,-13900],[4700,-15000],[4500,-16300]])
FJ3=P([[-7700,-12000],[-7300,-14000],[-8100,-15400]])
GL1=P([[620,-16010],[1300,-16600],[1700,-17400]])
GL2=P([[4480,-16420],[3600,-17000],[2300,-17500]])
SL=P([[10900,-1900],[12400,-1450],[13300,-2400],[14600,-2050],[15500,-3150],[16700,-2900]])
SL2=P([[14600,-2050],[14900,-900],[15900,-300],[15600,900],[15250,2150]])
OAR=P([[10800,2700],[12700,2950],[14000,2350],[15200,2600]])
RIV=P([[900,11900],[1250,13500],[500,14600],[1500,15450],[2700,15700]])
CHN=P([[-10600,800],[-12200,650],[-13400,350],[-14400,-250]])
DAM=P([[-16800,-2300],[-15700,-2000],[-14900,-1200],[-14450,-350]])
@nb.njit(fastmath=True)
def pl(x,z,p):
    m=1e18; tt=0.0
    for k in range(p.shape[0]-1):
        q,t=segd(x,z,p[k,0],p[k,1],p[k+1,0],p[k+1,1])
        if q<m: m=q; tt=(k+t)/(p.shape[0]-1)
    return m,tt
@nb.njit(fastmath=True)
def north(x,z,fj1,fj1b,fj2,fj3,g1,g2):
    wx=fbm(x/2600,z/2600,4,2001)*2300; wz=fbm(x/2600+7,z/2600-3,4,2011)*2100
    wx2=fbm(x/420,z/420,4,2021)*170; wz2=fbm(x/420+7,z/420-3,4,2031)*170
    X=x+wx+wx2; Z=z+wz+wz2
    L=min(min(X+10300,7300-X),min(-12950-Z,Z+19500))
    e=1.1
    if L>0:
        t=ss(0,2600,L); r=ridged(X/2900+.3,Z/2900-.7,7,2101); r2=ridged(x/640,z/640,5,2131)
        v=ss(0,240,L)*26+t*(200+1500*r)+r2*190*t+fbm(x/220,z/220,5,2140)*40*ss(0,400,L)
        dc=np.sqrt((X-1800)**2+(Z+17250)**2); cap=ss(2500,900,dc)
        if cap>0: v=v*(1-cap)+(960+200*(1-(dc/2500)**2)+fbm(x/900,z/900,4,2160)*60)*cap; e=1.1*(1-cap)
    else: v=sea(-L,60,x,z)
    infj=False
    # fjords: flooded U-shaped valleys
    for k in range(4):
        p=fj1 if k==0 else fj1b if k==1 else fj2 if k==2 else fj3
        w=250.0 if k==0 else 190.0 if k==1 else 230.0 if k==2 else 210.0
        d,_=pl(x+wx2*0.8,z+wz2*0.8,p); d-=w*(1+0.45*pn(x/600,z/600,2170+k))
        if d<120: infj=True
        if d<900:
            lim=-7-min(45.0,-d*0.35) if d<0 else 1.5+(d/520)**1.3*1300
            if lim<v: v=lim; e=min(e,0.25+max(0.0,d)/400)
    # glaciers
    for k in range(2):
        p=g1 if k==0 else g2; w=250.0 if k==0 else 270.0
        d,t=pl(x+wx2*0.5,z+wz2*0.5,p); d+=pn(x/260,z/260,2190+k)*50
        if d<w+260:
            vg=52+1070*t**0.95+fbm(x/130,z/130,3,2200)*10-(d/w)**2*14; kk=ss(.98,.72,t)
            if d<w: v=v*(1-kk)+vg*kk; e=0.0
            else: v=v*(1-kk)+min(v,vg+(d-w)**1.25*1.4)*kk
    # ice shelf with a sheer edge
    L2=isl(x,z,8300,-14700,1250,0.9,1.0,2211)
    if L2>-300:
        vs=ss(0,16,L2)*27+fbm(x/300,z/300,3,2220)*2.2 if L2>0 else sea(-L2,30,x,z)-9
        if vs>v: v=vs; e=0.0
    # skerries
    if v<0 and L<-40 and L>-1500 and not infj:
        n=fbm(x/210,z/210,4,2230)+.12*fbm(x/1400,z/1400,2,2235)
        if n>0.27: v=max(v,ss(0.27,0.40,n)*24+fbm(x/40,z/40,3,2236)*5); e=0.2
    return v,e
@nb.njit(fastmath=True)
def east(x,z,sl,sl2,oar):
    wx=fbm(x/2300,z/2300,4,3001)*1900; wz=fbm(x/2300+7,z/2300-3,4,3011)*1900
    wx2=fbm(x/300,z/300,4,3021)*110; wz2=fbm(x/300+7,z/300-3,4,3031)*110
    X=x+wx+wx2*0.7; Z=z+wz+wz2*0.7
    q=((abs(X-15500)/4150)**3+(abs(Z+700)/7500)**3)**(1/3.); L=(1-q)*4150
    e=0.35
    if L>0:
        m=(fbm(X/1700,Z/1700,5,3101)*.5+.5)*.72+.28*ridged(x/1500,z/1500,4,3111)
        t=min(1.0,max(0.0,(m-.44)/.34))*3.0; k=np.floor(t); f=t-k
        tr=(k+ss(0.0,0.16,f)*0.86+f*0.14)/3
        v=ss(0,420,L)*22+tr*470*ss(160,800,L)+fbm(x/130,z/130,4,3120)*7
        du=ss(2700,3900,Z)*ss(200,700,L)
        if du>0:
            u=(x*.92+z*.38+fbm(x/700,z/700,3,3130)*320)/300; s=u-np.floor(u); tri=s/.72 if s<.72 else (1-s)/.28
            u2=(x*.80-z*.55+fbm(x/300,z/300,3,3140)*120)/110; s2=u2-np.floor(u2); tri2=s2/.7 if s2<.7 else (1-s2)/.3
            v=v*(1-du)+du*(22+(tri**1.4)*46*(.75+.6*fbm(x/900,z/900,3,3150))+tri2*7+tr*160); e=0.35*(1-du)
    else: v=sea(-L,110,x,z)
    # flooded slot canyons, walls in ledges
    for k in range(2):
        p=sl if k==0 else sl2
        d,_=pl(x+wx2*0.9,z+wz2*0.9,p); w=58.0 if k==0 else 46.0; d-=w*(1+.35*pn(x/210,z/210,3160+k))
        if d<520 and L>-600:
            if d>0: v=max(v,(150+110*(fbm(x/500,z/500,3,3170)+.3))*ss(500,140,d)*ss(-500,300,L))
            lim=-8.0-min(8.0,-d*.2) if d<0 else 2+62*ss(0,16,d)+10*ss(16,60,d)+75*ss(46,64,d)+80*ss(96,118,d)+900*ss(140,170,d)
            if lim<v: v=lim; e=0.05
    d,_=pl(x+wx2,z+wz2,oar); d-=120*(1+.5*pn(x/330,z/330,3180)); do=np.sqrt((x-15200+wx2)**2+(z-2600+wz2)**2)-460; d=min(d,do)
    if d<700:
        lim=-5.0-min(9.0,-d*.12) if d<0 else 1.2+(d/300)**1.7*70
        if lim<v: v=lim; e=0.1
    # meteor crater
    r=np.sqrt((x-17500+wx2*.4)**2+(z+5000+wz2*.4)**2)
    if r<1100:
        b=135.0; rim=b+62*np.exp(-((r-430)/95)**2) if r>430 else b+62-(1-(r/430)**2.2)*118
        m=ss(1100,640,r); v=v*(1-m)+rim*m+fbm(x/60,z/60,3,3190)*4*m; e=0.2
    return v,e
@nb.njit(fastmath=True)
def south(x,z,riv):
    wx2=fbm(x/360,z/360,4,4021)*130; wz2=fbm(x/360+7,z/360-3,4,4031)*130
    wx=fbm(x/1500,z/1500,4,4041)*600; wz=fbm(x/1500+7,z/1500-3,4,4051)*600
    h=-90.0; e=1.0
    L=isl(x,z,1100,15800,4300,0.80,1.38,4001)
    if L>0:
        r=ridged((x+wx)/1500,(z+wz)/1500,6,4101); r2=ridged(x/360,z/360,4,4111)
        v=ss(0,1500,L)*(90+880*r)+ss(0,90,L)*7+r2*110*ss(200,1200,L)+fbm(x/170,z/170,4,4120)*20*ss(0,200,L)
    else: v=sea(-L,170,x,z)
    d,t=pl(x+wx2*.9,z+wz2*.9,riv); d-=82*(1+.4*pn(x/300,z/300,4130)); dp=np.sqrt((x-2750+wx2*.6)**2+(z-15700+wz2*.6)**2)-250; d=min(d,dp)
    if d<700:
        if d>0 and L>300: v=max(v,(170+150*t)*ss(640,220,d))
        lim=-5.0-min(9.0,-d*.2) if d<0 else 1.0+(d/200)**1.25*330
        if lim<v: v=lim; e=0.25
    if v>h: h=v
    # stone towers standing in the sea
    dk=np.sqrt(((x-7900)/1.2)**2+(z-14500)**2)
    if dk<3000:
        b=-9-ss(1800,3000,dk)*60; best=b
        cx=np.floor(x/330); cz=np.floor(z/330)
        for oj in range(-1,2):
            for oi in range(-1,2):
                a=int(cx+oi); c=int(cz+oj); p=h2(a,c,4201)/M
                if p>0.70*ss(2900,2100,dk)+0.05: continue
                px=(a+.2+.6*h2(a,c,4202)/M)*330; pz=(c+.2+.6*h2(a,c,4203)/M)*330; q=h2(a,c,4204)/M
                R=34+92*q**1.6; hh=(62+175*(h2(a,c,4205)/M))*(.7+.5*q)
                an=h2(a,c,4206)/M*3.14; ux=(x-px)*np.cos(an)+(z-pz)*np.sin(an); uz=-(x-px)*np.sin(an)+(z-pz)*np.cos(an)
                s=R-np.sqrt((ux*.8)**2+(uz*1.25)**2)+fbm(x/46,z/46,3,4210)*17
                if s>0: best=max(best,hh*(ss(0,17,s)*.80+ss(8,R,s)*.20)+fbm(x/30,z/30,3,4220)*7)
        if best>h: h=best; e=0.06 if best>0 else e
    # atolls
    for k in range(3):
        cx=12600.0 if k==0 else 9700.0 if k==1 else 12100.0; cz=16300.0 if k==0 else 18500.0 if k==1 else 19000.0; R=1150.0 if k==0 else 720.0 if k==1 else 430.0
        rr=np.sqrt((x-cx)**2+(z-cz)**2)
        if rr<R+1500:
            a=np.arctan2(z-cz,x-cx); r=rr*(1+.07*pn(a*1.3+k*9,2.0,4230)+.03*pn(a*4,7.0,4231)); g=pn(a*1.9+k*5,4.0,4240)+.35*pn(a*6.,k*3.,4241); w=(95 if k==0 else 70)*max(0.0,.62+1.1*g)
            d=abs(r-R)
            if r<R: v=-2.0-ss(0,R*.55,R-r)*6.5+fbm(x/90,z/90,3,4250)*1.6
            else: v=-1.6-(r-R)*.10-max(0.0,r-R-60)*.55
            if d<w: v=max(v,3.6*(1-(d/w)**2)+fbm(x/50,z/50,3,4260)*1.0)
            if k==0:
                bh=np.sqrt((x-12380)**2+(z-16520)**2)-165+fbm(x/60,z/60,2,4270)*12
                if bh<0: v=-8-min(52.0,-bh*2.2)
                elif bh<34: v=max(v,-1.1)
            v=max(v,-90.0)
            if v>h: h=v; e=0.0
    # horseshoe island
    L=isl(x,z,-5700,16400,1450,0.95,1.0,4301); bx=x+5500+wx2*.7; bz=z-15900+wz2*.7; bay=max(690-np.sqrt((bx*.95)**2+(bz*1.02)**2), 210-pl(x+wx2*.6,z+wz2*.6,np.array([[-5500.,15900.],[-5200.,14300.]]))[0])
    L=min(L,-bay)
    if L>0: v=ss(0,46,L)*70+ss(30,620,L)*(60+330*ridged(x/800,z/800,5,4311))+fbm(x/120,z/120,4,4320)*13*ss(0,60,L)
    else: v=max(sea(-L,140,x,z),-3-bay*.02 if bay>0 else -90.0)
    if v>h: h=v; e=0.7
    return h,e
@nb.njit(fastmath=True)
def west(x,z,chn,dam):
    wx=fbm(x/2700,z/2700,4,5001)*2100; wz=fbm(x/2700+7,z/2700-3,4,5011)*2300
    wx2=fbm(x/330,z/330,4,5021)*90; wz2=fbm(x/330+7,z/330-3,4,5031)*90
    X=x+wx+wx2; Z=z+wz+wz2
    q=((abs(X+15800)/4100)**3.2+(abs(Z-1300)/7400)**3.2)**(1/3.2); L=(1-q)*4100
    e=0.8
    if L>0:
        w=ss(-14300,-17300,X)+ss(4600,6600,Z)*.55+ss(-3000,-4700,Z)*.5; w=min(1.0,w)
        v=ss(0,60,L)*6.5+w*(70+400*(.5+fbm(X/1600,Z/1600,5,5101)))+(1-w)*(1.5+11*max(0.0,.4+fbm(x/700,z/700,4,5111)))+w*ridged(x/800,z/800,5,5121)*90
        # keep the city plain level on both sides of the channel
        cp=ss(2700,1500,np.sqrt(((x+13400)/1.25)**2+((z-500)/1.05)**2)); v=v*(1-cp)+7.5*cp+fbm(x/260,z/260,3,5130)*1.4; e=0.8*w*(1-cp)
    else: v=sea(-L,200,x,z)
    d,t=pl(x+wx2*.35,z+wz2*.35,chn); d-=470-190*ss(0.15,.45,t)+300*ss(.80,1.0,t); 
    if d<0: v=min(v,-7-min(14.0,-d*.12)); e=0.0
    elif d<90 and L>200: v=max(min(v,7.5),6.2); e=0.0
    # reservoir behind the dam, at 185 metres
    r=np.sqrt((x+17450+wx2*.8)**2+((z+2300+wz2*.8)*1.1)**2); R=620.0
    if r<1500:
        if r<R: v=184-min(26.0,(R-r)*.09)-3; e=0.0
        else:
            v=max(v,(190+ (r-R)*.30)*ss(1400,900,r)+v*(1-ss(1400,900,r))); e=0.25
    d2,t=pl(x+wx2*.5,z+wz2*.5,dam)
    if d2<560:
        fl=66*(1-t)**1.2-2+18*ss(0.05,0.0,t); lim=fl+max(0.0,d2-60)**1.18*.62
        if lim<v and r>R-60: v=lim; e=0.1
    return v,e
@nb.njit(fastmath=True)
def corners(x,z):
    h=-90.0; e=0.3
    wx2=fbm(x/260,z/260,4,6021)*80; wz2=fbm(x/260+7,z/260-3,4,6031)*80
    # north-east: reefs and wrecks
    d=np.sqrt((x-14300)**2+(z+14200)**2)
    if d<4600:
        v=-7-ss(2100,4300,d)*70+fbm(x/300,z/300,3,6040)*5; n=fbm(x/230,z/230,4,6050)-.10*ss(1500,3600,d)
        if n>.20: v=max(v,ss(.20,.33,n)*(9+62*max(0.0,fbm(x/800,z/800,3,6060)+.30))+fbm(x/34,z/34,3,6061)*7)
        L=isl(x,z,15100,-14900,1000,1.0,1.1,6071)
        if L>0: v=max(v,ss(0,40,L)*46+ss(60,800,L)*300*ridged(x/620,z/620,5,6081)+fbm(x/60,z/60,3,6090)*8)
        if v>h: h=v
    # north-west: a listening island
    L=isl(x,z,-14700,-14500,1000,0.9,1.0,6101)
    if L>-1500:
        v=ss(0,38,L)*62+ss(40,700,L)*66+fbm(x/260,z/260,4,6110)*14*ss(0,200,L) if L>0 else sea(-L,60,x,z)
        if v>h: h=v; e=0.35
    # south-east: burning isles
    for k in range(4):
        cx=15300.0 if k==0 else 17500.0 if k==1 else 13500.0 if k==2 else 17000.0
        cz=10500.0 if k==0 else 12700.0 if k==1 else 12200.0 if k==2 else 9000.0
        R=1350.0 if k==0 else 950.0 if k==1 else 620.0 if k==2 else 420.0; Hh=640.0 if k==0 else 430.0 if k==1 else 230.0 if k==2 else 120.0; rc=170.0 if k==0 else 125.0 if k==1 else 80.0 if k==2 else 50.0
        dx=x-cx+wx2; dz=z-cz+wz2; r=np.sqrt(dx*dx+dz*dz); L=isl(x,z,cx,cz,R,1.0,1.0,6201+k*20)*.55+(R-r)*.45
        if L>-1600:
            if L>0:
                t=min(1.0,L/R); v=Hh*1.28*t**1.55+30*ss(0,60,L)*.5+fbm(x/150,z/150,5,6210)*36*ss(0,250,L)*(.3+t)+ridged(x/210,z/210,4,6215)*46*t
                rim=Hh+14*pn(np.arctan2(dz,dx)*2,k*3.,6220); 
                if r<rc*2.2: v=min(v,rim+max(0.0,r-rc)*.05) if r>rc else rim-62*ss(rc,rc*.45,r)
            else: v=sea(-L,40,x,z)
            if v>h: h=v; e=0.6 if r>rc*2.4 else 0.0
    # south-west: shallows, sandbars, a cape
    d=np.sqrt(((x+13500)/1.15)**2+(z-13700)**2)
    if d<5200:
        f=ss(3900,2500,d); a=fbm(x/900,z/900,5,6301); b=ridged(x/700,z/700,4,6311)
        v=(-1.2-4.0*(.5-a))*f+(-2-ss(2500,5000,d)*62)*(1-f)-ss(.52,.7,b)*6*f
        a=a-.5*(1-f); v=v*(1-ss(.12,.34,a))+3.4*ss(.12,.34,a)
        if v>h: h=v; e=0.0
    L=isl(x,z,-16800,16400,1700,0.95,1.05,6401)
    if L>-1200:
        v=ss(0,90,L)*8+fbm(x/300,z/300,3,6410)*1.6*ss(0,200,L)+ss(700,1500,L)*4 if L>0 else sea(-L,300,x,z)
        if v>h: h=v; e=0.0
    return h,e
@nb.njit(parallel=True,fastmath=True)
def shape(fj1,fj1b,fj2,fj3,g1,g2,sl,sl2,oar,riv,chn,dam,IS):
    H=np.full((N,N),np.float32(-90.0)); E=np.zeros((N,N),np.float32)
    for j in nb.prange(N):
        z=(j+.5)*CELL-HALF
        for i in range(N):
            x=(i+.5)*CELL-HALF
            if abs(x)<10240 and abs(z)<10240: continue
            h=-90.0; e=0.0
            if z<-10300 and x>-13500 and x<12000:
                v,q=north(x,z,fj1,fj1b,fj2,fj3,g1,g2)
                if v>h: h=v; e=q
            if x>10250 and abs(z+700)<9800:
                v,q=east(x,z,sl,sl2,oar)
                if v>h: h=v; e=q
            if z>10250 and x>-9000 and x<15500:
                v,q=south(x,z,riv)
                if v>h: h=v; e=q
            if x<-10250 and abs(z-1300)<9700:
                v,q=west(x,z,chn,dam)
                if v>h: h=v; e=q
            if abs(x)>9000 and abs(z)>7000:
                v,q=corners(x,z)
                if v>h: h=v; e=q
            for k in range(IS.shape[0]):
                R=IS[k,2]; dx=x-IS[k,0]; dz=z-IS[k,1]
                if abs(dx)>R+1300 or abs(dz)>R+1300: continue
                L=R-np.sqrt(dx*dx+dz*dz)+fbm(x/(R*.8),z/(R*.8),4,7000+k)*R*.75
                v=ss(0,R*.5,L)*R*IS[k,3]+ss(0,14,L)*6+fbm(x/55,z/55,4,7100+k)*8*ss(0,30,L) if L>0 else sea(-L,50,x,z)
                if v>h: h=v; e=.3
            # the world ends in open water
            ed=ss(20380,19750,max(abs(x),abs(z)))
            if ed<1: h=min(h,-70+(h+70)*ed) if h>-70 else h
            H[j,i]=h; E[j,i]=e
    return H,E
@nb.njit(fastmath=True)
def erode(H,E,land,drops,seed):
    np.random.seed(seed); W=np.zeros_like(H)
    inertia=0.06; cap=4.5; dep=0.28; ero=0.34; evap=0.018; grav=5.0; nl=land.shape[0]
    for n in range(drops):
        q=land[int(np.random.random()*nl)]; x=q%N+np.random.random()-.5; y=q//N+np.random.random()-.5
        if x<3 or y<3 or x>N-4 or y>N-4: continue
        if H[int(y),int(x)]<2: continue
        dx=0.0; dy=0.0; sp=1.0; wat=1.0; sed=0.0
        for st in range(90):
            ix=int(x); iy=int(y); u=x-ix; v=y-iy
            a=H[iy,ix]; b=H[iy,ix+1]; c=H[iy+1,ix]; d=H[iy+1,ix+1]
            gx=(b-a)*(1-v)+(d-c)*v; gy=(c-a)*(1-u)+(d-b)*u; h=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v
            dx=dx*inertia-gx*(1-inertia); dy=dy*inertia-gy*(1-inertia); l=np.sqrt(dx*dx+dy*dy)
            if l<1e-6: break
            dx/=l; dy/=l; nx=x+dx; ny=y+dy
            if nx<2 or ny<2 or nx>N-3 or ny>N-3: break
            jx=int(nx); jy=int(ny); u2=nx-jx; v2=ny-jy
            h2_=H[jy,jx]*(1-u2)*(1-v2)+H[jy,jx+1]*u2*(1-v2)+H[jy+1,jx]*(1-u2)*v2+H[jy+1,jx+1]*u2*v2; dh=h2_-h
            C=max(-dh,0.02)*sp*wat*cap*0.25; k=E[iy,ix]; W[iy,ix]+=wat
            if sed>C or dh>0:
                q2=min(dh,sed) if dh>0 else (sed-C)*dep
                sed-=q2; H[iy,ix]+=q2*(1-u)*(1-v); H[iy,ix+1]+=q2*u*(1-v); H[iy+1,ix]+=q2*(1-u)*v; H[iy+1,ix+1]+=q2*u*v
            else:
                q2=min((C-sed)*ero,-dh)*k; sed+=q2
                for oy in range(-1,3):
                    for ox in range(-1,3):
                        w=max(0.0,2.0-np.sqrt((ox-u)**2+(oy-v)**2))/11.0; H[iy+oy,ix+ox]-=q2*w
            sp=min(np.sqrt(max(0.0,sp*sp-dh*grav*0.12)),7.0); wat*=1-evap; x=nx; y=ny
            if h2_<-1.5: break
    return W
def islets():
    r=np.random.RandomState(11); out=[]
    boxes=[(-12500,-20480,9800,-12100),(10900,-9000,20480,7600),(-5500,11600,15400,20480),(-20480,-6800,-10900,9500),(10500,-18500,20480,-10400),(12000,7600,19500,14500),(-19000,9500,-8500,19500),(-16500,-16500,-12800,-12500)]
    n=0
    while len(out)<30 and n<20000:
        n+=1; x,z=r.uniform(-19000,19000,2)
        if max(abs(x),abs(z))<10900: continue
        if any(a-500<x<c+500 and b-500<z<d+500 for a,b,c,d in boxes): continue
        if any(np.hypot(x-o[0],z-o[1])<1500 for o in out): continue
        out.append((x,z,70+190*r.rand()**1.5,.25+.35*r.rand()))
    return P(out)
def bake():
    T=time.time(); IS=islets(); print(len(IS),'islets')
    H,E=shape(FJ1,FJ1b,FJ2,FJ3,GL1,GL2,SL,SL2,OAR,RIV,CHN,DAM,IS); print('shape',time.time()-T)
    h=dn(H,8); e=np.clip(dn(E,8),0,1.2); h1=carve(h.copy(),e,30,80.0,0.050,0.42,0.05); H=H+up(h1-h,8)*np.clip(E,0,1)
    h=dn(H,4); e=dn(E,4); h1=carve(h.copy(),e,8,40.0,0.028,0.42,0.03); H=(H+up(h1-h,4)*np.clip(E,0,1)).astype(np.float32); print('carve',time.time()-T)
    land=np.flatnonzero((H>2)&(E>.04)).astype(np.int64); print('land cells',(H>0).sum()/1e6,'M')
    W=erode(H,E,land,11_000_000,7); print('erode',time.time()-T)
    gy,gx=np.gradient(H); sl=np.sqrt(gx*gx+gy*gy)/CELL; soft=np.clip(1-sl/0.42,0,1); a=np.abs(H); f=np.where(a<9,(a/9)**(1+0.75*soft)*9,a); keep=E>0.0; H=np.where(keep,np.where(H>0,f,-f),H).astype(np.float32)
    return H,W,E,IS
def view(H,name,box=None,k=1):
    gy,gx=np.gradient(H,CELL); n=np.stack([-gx,-gy,np.ones_like(H)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); s=np.array((-0.62,-0.45,0.64)); s=s/np.linalg.norm(s); l=np.clip((n*s).sum(-1),0,1)
    land=H>0; sl=1-n[...,2]; g=np.array([.36,.42,.22]); r=np.array([.55,.5,.44]); sa=np.array([.84,.77,.6]); t=np.clip((sl-.12)/.18,0,1)[...,None]; c=g*(1-t)+r*t; t=np.clip(1-(H-2)/4,0,1)[...,None]*np.clip(1-sl/.1,0,1)[...,None]; c=c*(1-t)+sa*t; c=c*(0.25+0.95*l[...,None])
    dp=np.exp(np.minimum(H,0)/9)[...,None]; w=np.array([.03,.13,.24])*(1-dp)+np.array([.35,.75,.70])*dp; col=np.where(land[...,None],c,w); im=(np.clip(col,0,1)**0.8*255).astype(np.uint8)
    if box: x0,z0,x1,z1=[int((v+HALF)/CELL) for v in box]; im=im[z0:z1,x0:x1]
    I=Image.fromarray(im); I=I.resize((I.size[0]//k,I.size[1]//k),Image.LANCZOS); I.save(name)
if __name__=='__main__':
    H,W,E,IS=bake()
    np.savez('bake/outer.npz',H=H,W=W); np.save('bake/islets.npy',IS)
    view(H,'shots/omap.png',k=3)
