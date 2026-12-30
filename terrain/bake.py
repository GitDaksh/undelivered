# Bakes the archipelago: shape -> hydraulic erosion -> pack
import numpy as np, numba as nb, zlib, base64, sys
from PIL import Image
N=2048; CELL=8.0; HALF=N*CELL/2
M=0xFFFFFFFF

@nb.njit(inline='always')
def h2(ix,iy,s):
    n=((ix&M)*374761393+(iy&M)*668265263+s*974634777)&M
    n=((n^(n>>13))*1274126177)&M
    return n^(n>>16)

@nb.njit(fastmath=True)
def pn(x,y,s):
    ix=int(np.floor(x)); iy=int(np.floor(y)); fx=x-ix; fy=y-iy
    u=fx*fx*fx*(fx*(fx*6-15)+10); v=fy*fy*fy*(fy*(fy*6-15)+10)
    r=0.0
    a=h2(ix,iy,s)*1.4629180792671596e-09;   n00=np.cos(a)*fx+np.sin(a)*fy
    a=h2(ix+1,iy,s)*1.4629180792671596e-09; n10=np.cos(a)*(fx-1)+np.sin(a)*fy
    a=h2(ix,iy+1,s)*1.4629180792671596e-09; n01=np.cos(a)*fx+np.sin(a)*(fy-1)
    a=h2(ix+1,iy+1,s)*1.4629180792671596e-09; n11=np.cos(a)*(fx-1)+np.sin(a)*(fy-1)
    return ((n00+(n10-n00)*u)+((n01+(n11-n01)*u)-(n00+(n10-n00)*u))*v)*1.5

@nb.njit(fastmath=True)
def fbm(x,y,o,s,g=0.5):
    a=0.5; r=0.0
    for i in range(o):
        r+=a*pn(x,y,s+i*17); a*=g
        x,y=1.6*x-1.2*y+3.1,1.2*x+1.6*y-7.7
    return r

@nb.njit(fastmath=True)
def ridged(x,y,o,s,g=0.5):
    a=0.5; r=0.0; w=1.0
    for i in range(o):
        n=1-abs(pn(x,y,s+i*17)); n*=n; n*=w; w=min(1.0,max(0.0,n*2.0))
        r+=a*n; a*=g
        x,y=1.6*x-1.2*y+3.1,1.2*x+1.6*y-7.7
    return r

@nb.njit(inline='always')
def ss(a,b,x):
    t=(x-a)/(b-a); t=min(1.0,max(0.0,t)); return t*t*(3-2*t)

@nb.njit(inline='always')
def segd(px,pz,ax,az,bx,bz):
    dx=bx-ax; dz=bz-az; t=((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz); t=min(1.0,max(0.0,t))
    ex=px-ax-dx*t; ez=pz-az-dz*t
    return np.sqrt(ex*ex+ez*ez),t

@nb.njit(inline='always')
def sea(dist, shelf, x, z):
    # metres outside the coast -> depth. gentle shelf, then a drop
    d=dist*0.045+ (max(0.0,dist-shelf)**1.25)*0.06
    return -min(90.0,d)

@nb.njit(fastmath=True)
def isl(x,z,cx,cz,R,sx,sz,seed):
    q=R*1.15
    wx=fbm(x/q,z/q,3,seed)*R*0.95+fbm(x/(R*0.30),z/(R*0.30),4,seed+7)*R*0.17
    wz=fbm(x/q+5,z/q-9,3,seed+3)*R*0.95+fbm(x/(R*0.30)+3,z/(R*0.30)-2,4,seed+13)*R*0.17
    dx=(x-cx+wx)*sx; dz=(z-cz+wz)*sz
    return R-np.sqrt(dx*dx+dz*dz)

CANYON=np.array([[1560,3980],[1980,4160],[2300,4420],[2620,4440],[2900,4640],[3260,4880]],dtype=np.float64)

@nb.njit(parallel=True,fastmath=True)
def shape(cy):
    H=np.empty((N,N),np.float32); E=np.zeros((N,N),np.float32)
    for j in nb.prange(N):
        z=(j+0.5)*CELL-HALF
        for i in range(N):
            x=(i+0.5)*CELL-HALF
            h=-90.0; e=1.0
            wx=fbm(x/900,z/900,4,11)*260; wz=fbm(x/900+9,z/900-4,4,31)*260
            wx2=fbm(x/260,z/260,4,51)*70; wz2=fbm(x/260+9,z/260-4,4,71)*70
            X=x+wx+wx2; Z=z+wz+wz2
            # 1 Little Hearth (home)
            L=isl(x,z,-4350,4480,900,0.92,1.08,1001)
            cove,_=segd(x+wx2*0.5,z+wz2*0.5,-3700,3900,-4080,4260)
            bay=210-cove
            L=min(L,-bay*1.0) if bay>-160 else L
            if L>0:
                r=ridged(x/700,z/700,6,101)
                v=ss(0,420,L)*(60+150*r)+ss(0,60,L)*10+fbm(x/150,z/150,5,120)*16*ss(0,150,L)
            else: v=sea(-L,120,x,z)
            h=max(h,v)
            # 2 Saint Orso, crescent with a harbour facing west
            L=isl(x,z,-820,3380,1220,0.95,0.85,1101)
            bx=x+1900+wx*0.35+wx2*0.6; bz=z-3260+wz*0.35+wz2*0.6
            bay=620-np.sqrt((bx*0.72)**2+(bz*1.12)**2)
            L=min(L,-bay)
            if L>0:
                r=ridged(x/900+4,z/900,6,201)
                v=ss(0,620,L)*(70+290*r)+ss(0,80,L)*8+fbm(x/170,z/170,5,220)*22*ss(0,200,L)
            else: v=sea(-L,150,x,z)
            h=max(h,v)
            # 3 The Candles: limestone plateau, sea canyon, lagoon
            L=isl(x,z,2950,4720,1240,0.88,1.05,1201)+fbm(x/330,z/330,4,340)*160
            cd=1e9
            for k in range(cy.shape[0]-1):
                q,t=segd(x+wx2*0.55,z+wz2*0.55,cy[k,0],cy[k,1],cy[k+1,0],cy[k+1,1])
                cd=min(cd,q)
            q=np.sqrt(((x-3210+wx2*0.4)*0.66+(z-4860)*0.0)**2+((z-4860+wz2*0.4))**2)
            lag=250-q
            can=max(66-cd+fbm(x/90,z/90,3,360)*16,lag)
            pil=0.0
            if L>-420 and can<40:
                # detached stacks off the coast
                c=ridged(x/210+3,z/210,3,380)
                n1=pn(x/120,z/120,390)
                if L<20 and n1>0.30: pil=ss(0.30,0.42,n1)*(60+120*abs(pn(x/300,z/300,395)))
            Lc=min(L,-can*1.0)
            if Lc>0:
                top=175+150*fbm(x/420,z/420,4,320)+95*ridged(x/380,z/380,4,330)
                step=ss(0,34,Lc)*0.72+ss(40,150,Lc)*0.28
                v=top*step+fbm(x/70,z/70,4,350)*14*ss(0,40,Lc)
                e2=0.10
            else:
                dd=-Lc
                v=sea(dd,90,x,z); e2=0.05
                if can>0: v=max(v,-3.0-can*0.055)
            if pil>v and pil>2: v=pil
            if v>h: h=v; e=e2
            # 4 Old Smoke: volcano with a crater lake
            dx=X-5000; dz=Z+300; rr=np.sqrt(dx*dx+dz*dz)
            rx=x-5000+wx2*1.1; rz=(z+300+wz2*1.1)*1.08; rc=np.sqrt(rx*rx+rz*rz)
            Lz=isl(x,z,5000,-300,2250,0.96,1.03,1301); L=Lz*0.75+(2250-rr)*0.25
            if L>0:
                t=max(0.0,L/2250)
                cone=1180*t**1.75+90*ss(0,300,L)*t
                ang=np.arctan2(rz,rx)
                rimh=880+90*np.sin(ang*3+1.0)+60*pn(ang*2.2,3.0,410)-230*np.exp(-((((ang+2.45+np.pi)%(2*np.pi))-np.pi)/0.42)**2)
                v=min(cone+fbm(x/420,z/420,6,420)*150*ss(0,500,L)*(0.35+t)+ridged(x/600,z/600,5,440)*120*ss(100,900,L), rimh+ (rc-540)*0.10 if rc>540 else 1e9)
                if rc<760:
                    bowl=600+ max(0.0,rc-330)**1.35*0.72 -10*ss(330,0,rc) + fbm(x/80,z/80,4,430)*20*ss(380,470,rc)
                    v=min(v,max(bowl,0)) if rc<560 else min(v, max(bowl, v if rc>640 else bowl))
                # small second vent
                vx=x-5950; vz=z-420; vr=np.sqrt(vx*vx+vz*vz)+fbm(x/90,z/90,3,450)*40
                v+= 170*np.exp(-(vr/300)**2)-150*np.exp(-(vr/95)**2)
            else: v=sea(-L,70,x,z)
            if v>h: h=v; e=1.0 if rc>620 else 0.15
            # 5 Highmost: the big mountain
            L=isl(x,z,-4050,-3650,2480,0.95,0.92,1401)
            if L>0:
                t=max(0.0,min(1.0,L/2480))
                r=ridged((x+wx*1.4)/2300+1.3,(z+wz*1.4)/2300+0.4,7,501,0.5)
                r2=ridged(x/520,z/520,5,530)
                v=ss(0,700,L)*70+ (t**1.25)*(520+1050*r)+ r2*150*t + fbm(x/200,z/200,5,520)*34*ss(0,300,L)
            else: v=sea(-L,160,x,z)
            if v>h: h=v; e=1.15
            # 6 The Mills: low green island in the west
            L=isl(x,z,-6050,650,980,1.05,0.8,1501)
            if L>0:
                v=ss(0,500,L)*(50+95*(0.5+fbm(x/600,z/600,4,601)))+ss(0,70,L)*9+fbm(x/160,z/160,4,620)*10*ss(0,120,L)
            else: v=sea(-L,260,x,z)
            if v>h: h=v; e=0.8
            # 7 Last Light: a bare rock
            dx=x-4700+wx2*0.9; dz=z+6050+wz2*0.9; d=np.sqrt((dx*0.8)**2+(dz*1.1)**2)
            L=190-d
            cq=np.sqrt((x-4610)**2+(z+5900)**2)
            L=min(L,cq-78)
            if L>0:
                v=ss(0,34,L)*27+ss(10,120,L)*17+fbm(x/50,z/50,4,701)*11*ss(0,30,L)
            else: v=sea(-L,40,x,z)
            if v>h: h=v; e=0.12
            # 8 the sandbar
            dx=x-1400; dz=z+3300; an=0.5
            ux=dx*np.cos(an)+dz*np.sin(an); uz=-dx*np.sin(an)+dz*np.cos(an)
            uz+=min(ux*ux,40000.0)*0.0022-14+wx2*0.12
            d=np.sqrt((ux/150)**2+(uz/26)**2)
            rq=np.sqrt(dx*dx+dz*dz); v=2.3*(1-d) if d<1 else -min((d-1)*0.95,1.5+rq*0.016)-max(0.0,rq-230)**1.25*0.045
            v+=fbm(x/60,z/60,3,801)*0.5
            v=max(-90.0,v)
            if v>h: h=v; e=0.0
            # scattered islets
            for k in range(13):
                a=h2(k,5,77)/M*2*np.pi; rad=2300+5200*(h2(k,9,77)/M)
                ix_=np.cos(a)*rad+300; iz_=np.sin(a)*rad-300; R=60+190*(h2(k,2,78)/M)**1.6
                q=np.sqrt((x-ix_+wx2*0.8)**2+(z-iz_+wz2*0.8)**2)
                L=R-q
                if L>-900:
                    if L>0: v=ss(0,R*0.55,L)*R*0.42+ss(0,16,L)*7+fbm(x/60,z/60,4,850+k)*9*ss(0,30,L)
                    else: v=sea(-L,50,x,z)
                    if v>h: h=v; e=0.35
            H[j,i]=h; E[j,i]=e
    return H,E

@nb.njit(fastmath=True)
def erode(H,E,drops,seed):
    np.random.seed(seed)
    W=np.zeros_like(H); D=np.zeros_like(H)
    inertia=0.06; cap=4.5; dep=0.28; ero=0.34; evap=0.018; grav=5.0
    for n in range(drops):
        x=np.random.random()*(N-4)+1; y=np.random.random()*(N-4)+1
        if H[int(y),int(x)]<2: continue
        dx=0.0; dy=0.0; sp=1.0; wat=1.0; sed=0.0
        for st in range(90):
            ix=int(x); iy=int(y); u=x-ix; v=y-iy
            a=H[iy,ix]; b=H[iy,ix+1]; c=H[iy+1,ix]; d=H[iy+1,ix+1]
            gx=(b-a)*(1-v)+(d-c)*v; gy=(c-a)*(1-u)+(d-b)*u
            h=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v
            dx=dx*inertia-gx*(1-inertia); dy=dy*inertia-gy*(1-inertia)
            l=np.sqrt(dx*dx+dy*dy)
            if l<1e-6: break
            dx/=l; dy/=l
            nx=x+dx; ny=y+dy
            if nx<2 or ny<2 or nx>N-3 or ny>N-3: break
            jx=int(nx); jy=int(ny); u2=nx-jx; v2=ny-jy
            h2_=H[jy,jx]*(1-u2)*(1-v2)+H[jy,jx+1]*u2*(1-v2)+H[jy+1,jx]*(1-u2)*v2+H[jy+1,jx+1]*u2*v2
            dh=h2_-h
            C=max(-dh,0.02)*sp*wat*cap*0.25
            k=E[iy,ix]
            W[iy,ix]+=wat
            if sed>C or dh>0:
                q=min(dh,sed) if dh>0 else (sed-C)*dep
                sed-=q
                H[iy,ix]+=q*(1-u)*(1-v); H[iy,ix+1]+=q*u*(1-v); H[iy+1,ix]+=q*(1-u)*v; H[iy+1,ix+1]+=q*u*v
                D[iy,ix]+=q
            else:
                q=min((C-sed)*ero,-dh)*k
                sed+=q
                for oy in range(-1,3):
                    for ox in range(-1,3):
                        w=max(0.0,2.0-np.sqrt((ox-u)**2+(oy-v)**2))/11.0
                        H[iy+oy,ix+ox]-=q*w
            sp=np.sqrt(max(0.0,sp*sp-dh*grav*0.12)); sp=min(sp,7.0)
            wat*=1-evap
            x=nx; y=ny
            if h2_<-1.5: break
    return W,D

@nb.njit(fastmath=True)
def thermal(H,E,it,talus):
    for t in range(it):
        for j in range(1,N-1):
            for i in range(1,N-1):
                if H[j,i]<1 or E[j,i]<0.5: continue
                m=0.0; mi=0; mj=0
                for oj in range(-1,2):
                    for oi in range(-1,2):
                        if oi==0 and oj==0: continue
                        q=(H[j,i]-H[j+oj,i+oi])/(1.0 if oi*oj==0 else 1.414)
                        if q>m: m=q; mi=oi; mj=oj
                if m>talus:
                    q=(m-talus)*0.22; H[j,i]-=q; H[j+mj,i+mi]+=q

def up(A,k):
    from scipy.ndimage import zoom
    return zoom(A,k,order=3,mode='nearest',grid_mode=True).astype(np.float32)
def dn(A,k):
    n=A.shape[0]//k; return A.reshape(n,k,n,k).mean((1,3)).astype(np.float32)

@nb.njit(fastmath=True)
def carve(H,E,it,cell,K,m,ex):
    # stream-power erosion on a small grid: gives connected ridges and valleys
    n=H.shape[0]
    for t in range(it):
        idx=np.argsort(-H.ravel())
        A=np.ones(n*n,np.float32); rec=np.empty(n*n,np.int32); ds=np.empty(n*n,np.float32)
        for q in idx:
            j=q//n; i=q%n
            rec[q]=q; ds[q]=1
            if i<1 or j<1 or i>n-2 or j>n-2 or H[j,i]<=0: continue
            b=0.0
            for oj in range(-1,2):
                for oi in range(-1,2):
                    if oi==0 and oj==0: continue
                    l=1.0 if oi*oj==0 else 1.41421
                    g=(H[j,i]-H[j+oj,i+oi])/l
                    if g>b: b=g; rec[q]=(j+oj)*n+i+oi; ds[q]=l*cell
            if rec[q]!=q: A[rec[q]]+=A[q]
        for q in idx[::-1]:
            r=rec[q]
            if r==q: continue
            j=q//n; i=q%n; k=K*E[j,i]*(A[q]*cell*cell)**m
            hr=max(H[r//n,r%n],0.0); f=k/ds[q]
            H[j,i]=(H[j,i]+f*hr)/(1+f)
        # hillslope diffusion
        P=H.copy()
        for j in range(1,n-1):
            for i in range(1,n-1):
                if P[j,i]>0: H[j,i]=P[j,i]+ex*E[j,i]*(P[j-1,i]+P[j+1,i]+P[j,i-1]+P[j,i+1]-4*P[j,i])
    return H

@nb.njit(fastmath=True)
def canyon(H,X,Z,cy):
    for j in range(N):
        for i in range(N):
            x=X[j,i]; z=Z[j,i]
            if x<900 or x>4300 or z<3300 or z>5900: continue
            wx2=fbm(x/260,z/260,4,51)*70; wz2=fbm(x/260+9,z/260-4,4,71)*70
            cd=1e9
            for k in range(cy.shape[0]-1):
                q,t=segd(x+wx2*0.55,z+wz2*0.55,cy[k,0],cy[k,1],cy[k+1,0],cy[k+1,1]); cd=min(cd,q)
            q=np.sqrt(((x-3210+wx2*0.4)*0.62)**2+(z-4860+wz2*0.4)**2)
            can=max(74-cd+fbm(x/90,z/90,3,360)*16,262-q)
            if can>-10:
                f=-2.0-min(can,60)*0.13 if can>0 else 0.0
                if can>0: H[j,i]=min(H[j,i],f)
                else: H[j,i]=min(H[j,i], 1.0+(-can)*18.0)
    # crater: level lake bed, notch in the rim to the north-west
    for j in range(N):
        for i in range(N):
            x=X[j,i]; z=Z[j,i]
            rx=x-5000; rz=z+300; rc=np.sqrt(rx*rx+rz*rz)
            if rc>1500: continue
            wob=fbm(x/160,z/160,4,470)*46
            r=rc+wob
            if r<392: H[j,i]=min(H[j,i],640.0-3.0-14.0*ss(392,250,r))
            a=np.arctan2(rz,rx); da=((a+2.30+np.pi)%(2*np.pi))-np.pi
            if r>=392 and r<1150:
                w=np.exp(-(da/0.30)**2)
                fl=655+max(0.0,r-430)*0.02 - max(0.0,r-640)*0.42
                if H[j,i]>fl: H[j,i]=H[j,i]*(1-w)+(fl+(H[j,i]-fl)*0.12)*w

def bake():
    H,E=shape(CANYON)
    h=dn(H,8); e=dn(E,8); e=np.clip(e,0,1.2)
    h1=carve(h.copy(),e,34,64.0,0.055,0.42,0.05)
    # keep the peaks: stretch each island back to its old height
    H=H+up(h1-h,8)*np.clip(E,0,1)
    h=dn(H,4); e=dn(E,4); h1=carve(h.copy(),e,10,32.0,0.030,0.42,0.03)
    H=H+up(h1-h,4)*np.clip(E,0,1)
    H=H.astype(np.float32)
    W,D=erode(H,E,4_200_000,7)
    thermal(H,E,10,8.8)
    W2,D2=erode(H,E,900_000,99); W+=W2; D+=D2
    xs=(np.arange(N)+0.5)*CELL-HALF; X,Z=np.meshgrid(xs,xs)
    # taller mountain
    d=np.hypot(X+4308,Z+4300); m=np.clip(1-d/3600,0,1)
    H=np.where((X<-1200)&(Z<-900)&(H>0),H*(1+0.24*np.clip((H-250)/900,0,1)*np.minimum(1,m*2.2)),H).astype(np.float32)
    canyon(H,X.astype(np.float64),Z.astype(np.float64),CANYON)
    # beaches: flatten the first metres above and below the waterline where the coast is gentle
    gy,gx=np.gradient(H); sl=np.sqrt(gx*gx+gy*gy)/CELL
    soft=np.clip(1-sl/0.42,0,1)
    a=np.abs(H); f=np.where(a<9,(a/9)**(1+0.75*soft)*9,a)
    H=np.where(H>0,f,-f).astype(np.float32)
    d=np.hypot(X-1400,Z+3300); H=np.where((d<230)&(H>-0.6),H*1.5+0.75,H).astype(np.float32)
    def pad(cx,cz,r,h=None,soft=1.8):
        d=np.hypot(X-cx,Z-cz); m=np.clip((r*soft-d)/(r*(soft-1)),0,1); m=m*m*(3-2*m)
        hh=H[d<r].mean() if h is None else h
        H[:]=H*(1-m)+hh*m; return float(hh)
    info={}
    # observatory shoulder just under the summit of Highmost
    reg=(np.hypot(X+4050,Z+3650)<2400)
    k=np.argmax(np.where(reg,H,-1e9)); pj,pi=np.unravel_index(k,H.shape)
    info['peak']=(float(xs[pi]),float(xs[pj]),float(H[pj,pi]))
    px,pz,_=info['peak']
    info['obs']=None
    # flattest-to-carve shoulder 170..330 m south-west of the summit
    best=None
    for a in np.linspace(0,2*np.pi,48,endpoint=False):
        for r in (190,240,300):
            cx=px+np.cos(a)*r; cz=pz+np.sin(a)*r
            d=np.hypot(X-cx,Z-cz); v=H[d<52]
            sc=v.std()*1.0-(v.mean()-1000)*0.06
            if best is None or sc<best[0]: best=(sc,cx,cz,v.mean(),v.std())
    info['obs']=(float(best[1]),float(best[2]),pad(best[1],best[2],50,float(best[3])))
    info['light']=(4712.0,-6082.0,pad(4712,-6082,34,None,1.7))
    return H,W,D,E,info,pad,X,Z

def view(H,W=None,name='map.png',box=None,sun=(-0.62,-0.45,0.64)):
    gy,gx=np.gradient(H,CELL)
    n=np.stack([-gx,-gy,np.ones_like(H)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    s=np.array(sun); s=s/np.linalg.norm(s)
    l=np.clip((n*s).sum(-1),0,1)
    col=np.zeros(H.shape+(3,))
    land=H>0; sl=1-n[...,2]
    g=np.array([.36,.42,.22]); r=np.array([.55,.5,.44]); sn=np.array([.95,.96,1.]); sa=np.array([.84,.77,.6])
    t=np.clip((sl-.12)/.18,0,1)[...,None]; c=g*(1-t)+r*t
    t=np.clip((H-980)/120,0,1)[...,None]*np.clip(1-(sl-.3)/.2,0,1)[...,None]; c=c*(1-t)+sn*t
    t=np.clip(1-(H-2)/4,0,1)[...,None]*np.clip(1-sl/.1,0,1)[...,None]; c=c*(1-t)+sa*t
    c=c*(0.25+0.95*l[...,None])
    dp=np.exp(np.minimum(H,0)/9)[...,None]; w=np.array([.03,.13,.24])*(1-dp)+np.array([.35,.75,.70])*dp
    col=np.where(land[...,None],c,w)
    im=(np.clip(col,0,1)**0.8*255).astype(np.uint8)
    if box:
        x0,z0,x1,z1=[int((v+HALF)/CELL) for v in box]; im=im[z0:z1,x0:x1]
    I=Image.fromarray(im); 
    if max(I.size)<900: I=I.resize((I.size[0]*2,I.size[1]*2),Image.LANCZOS)
    I.save(name)

if __name__=='__main__':
    import json
    H,W,D,E,info,pad,X,Z=bake()
    np.savez('terrain/raw.npz',H=H,W=W,D=D)
    json.dump(info,open('terrain/info.json','w'))
    print(info, H.max(), (H>0).mean())
    view(H,name='terrain/map.png')
    Image.open('terrain/map.png').resize((1000,1000),Image.LANCZOS).save('terrain/map_s.png')
    tiles=[(-5200,3500,-3200,5500),(-2400,2300,-400,4300),(1500,3300,4300,6100),(3600,-1700,6400,1100),(-5600,-5700,-3000,-3100),(4300,-6500,5100,-5700)]
    ims=[]
    for k,b in enumerate(tiles):
        view(H,name='terrain/t.png',box=b); ims.append(Image.open('terrain/t.png').resize((500,500),Image.LANCZOS))
    S=Image.new('RGB',(1500,1000))
    for k,i in enumerate(ims): S.paste(i,((k%3)*500,(k//3)*500))
    S.save('terrain/tiles.png')
