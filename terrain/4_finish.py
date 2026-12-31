# last touches on the finished height map: joins the slot canyon, deepens the harbours, then packs it
import numpy as np, zlib, base64, json, os
from scipy.ndimage import distance_transform_edt, gaussian_filter
N=4096; W=40960.
src='bake/final0.npy'
if not os.path.exists(src): np.save(src,np.load('bake/final.npy'))
H=np.load(src).astype(np.float32)
X=(np.arange(N)/N-.5)*W; rng=np.random.default_rng(4)
noise=gaussian_filter(rng.standard_normal((N,N)).astype(np.float32),2.2); noise/=noise.std()
def carve(pts,half=66,wall=150,floor=-11.):
    pts=np.array(pts,float); P=[]
    for a,b in zip(pts[:-1],pts[1:]):
        n=max(2,int(np.hypot(*(b-a))/12)); P+= [a+(b-a)*t for t in np.linspace(0,1,n)]
    P=np.array(P)
    for _ in range(14): P[1:-1]=(P[:-2]+P[1:-1]*2+P[2:])/4
    x0,x1=P[:,0].min()-400,P[:,0].max()+400; z0,z1=P[:,1].min()-400,P[:,1].max()+400
    i0,i1=[int((v/W+.5)*N) for v in(x0,x1)]; j0,j1=[int((v/W+.5)*N) for v in(z0,z1)]
    gx,gz=np.meshgrid(X[i0:i1],X[j0:j1]); d=np.full(gx.shape,1e9)
    for p in P: d=np.minimum(d,np.hypot(gx-p[0],gz-p[1]))
    d=d+noise[j0:j1,i0:i1]*11
    t=np.clip((d-half)/wall,0,1); t=t*t*(3-2*t); prof=np.where(d<half,floor,floor+t*420)
    H[j0:j1,i0:i1]=np.minimum(H[j0:j1,i0:i1],prof)
carve([(13960,-2235),(14200,-2210),(14430,-2190),(14640,-2260),(14860,-2480),(15020,-2620)])
carve([(14430,-2190),(14560,-2120),(14640,-1960)],60,140)
carve([(10900,-1905),(10700,-1950),(10480,-2010)],80,130)
# a gully through each of the red arches, so you can fly on after the disc
def saddle(x,z,nx,nz,L,half=40,reach=380):
    r=reach+420; i0,i1=[int((v/W+.5)*N) for v in(x-r,x+r)]; j0,j1=[int((v/W+.5)*N) for v in(z-r,z+r)]
    gx,gz=np.meshgrid(X[i0:i1],X[j0:j1]); al=np.abs((gx-x)*nx+(gz-z)*nz); b=np.abs((gx-x)*nz-(gz-z)*nx)+noise[j0:j1,i0:i1]*6
    k=np.clip((al-30)/110,0,1); k=k*k*(3-2*k); t=np.maximum(0,b-half); lim=L-10*k+np.maximum(0,al-reach)*.35+t*.35+(t/60)**2*20
    h=H[j0:j1,i0:i1]; d=h-lim; H[j0:j1,i0:i1]=np.where(d>0,lim+noise[j0:j1,i0:i1]*.8,h); print('gully',int((d>0).sum()),'cells')
saddle(16300,900,.891,.454,116)
saddle(12800,1050,-.296,.955,134)
# harbours: water you can taxi on
land=H>=.35
for k,mx,mz,zx,zz,lake in json.load(open('terrain/harbours.json')):
    if lake: continue
    cx,cz=(mx+zx)/2,(mz+zz)/2; R=640; i0,i1=[int((v/W+.5)*N) for v in(cx-R,cx+R)]; j0,j1=[int((v/W+.5)*N) for v in(cz-R,cz+R)]
    i0,j0=max(0,i0),max(0,j0); L=land[j0:j1,i0:i1]
    # specks of sand in the way of the pier are taken out, real shores stay
    from scipy.ndimage import label
    lb,n=label(L); 
    if n:
        sz=np.bincount(lb.ravel()); small=np.isin(lb,np.where(sz<14)[0])&(lb>0); L=L&~small
    d=distance_transform_edt(~L); gx,gz=np.meshgrid(X[i0:i1],X[j0:j1]); f=np.clip((R-np.hypot(gx-cx,gz-cz))/160,0,1)
    want=-np.minimum(3.8,.35+d*.95); h=H[j0:j1,i0:i1]; q=np.where(~L,np.minimum(h,want),h); H[j0:j1,i0:i1]=h*(1-f)+q*f
    print(k,'cells deepened',int(((q<h-.05)&(f>.5)).sum()))
Q=0.125; a=1024
q=np.round((H+64)/Q).astype(np.int32); out=np.ones((N,N),bool); out[a:a+2048,a:a+2048]=False
c=(np.round((H+64)/(Q*4))*4).astype(np.int32); c2=(np.round((H+64)/(Q*2))*2).astype(np.int32); q=np.where(out&(H>30),c,np.where(out&((H>6)|(H<-9)),c2,q))
p=np.zeros_like(q); p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]; p[0,1:]=q[0,:-1]; p[1:,0]=q[:-1,0]
r=q-p; z=np.where(r>=0,2*r,-2*r-1).astype(np.uint16)
buf=np.concatenate([(z&255).astype(np.uint8).ravel(),(z>>8).astype(np.uint8).ravel()]).tobytes(); c=zlib.compress(buf,9)
print('height',len(c)/1e6,'MB'); open('bake/h.b64','w').write(base64.b64encode(c).decode()); np.save('bake/final.npy',H)
