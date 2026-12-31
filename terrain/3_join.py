import numpy as np, zlib, base64, json
from scipy.ndimage import gaussian_filter
o=np.load('bake/outer.npz'); H=o['H'].copy(); W=o['W'].copy(); d=np.load('bake/raw.npz'); h0=d['H']; w0=d['W']
N=4096; a=1024
# the old islands keep their place in the middle
H[a:a+2048,a:a+2048]=h0; W[a:a+2048,a:a+2048]=w0*(np.percentile(W[H>0],99)/max(1e-6,np.percentile(w0[h0>0],99)))
# soften the join in deep water
m=np.zeros((N,N),np.float32); m[a-40:a+2088,a-40:a+2088]=1; m[a+40:a+2008,a+40:a+2008]=0; m=gaussian_filter(m,8); G=gaussian_filter(np.minimum(H,-3),14); H=np.where((H<-12)&(m>.01),H*(1-m)+G*m,H)
Q=0.125; deep=np.clip((-H-14)/20,0,1); H=H*(1-deep)+gaussian_filter(H,3)*deep; H=np.maximum(H,-60)
# coarser steps on the outer land: nobody sees 12 cm on a mountain, and it keeps the download small
q=np.round((H+64)/Q).astype(np.int32); out=np.ones((N,N),bool); out[a:a+2048,a:a+2048]=False
c=(np.round((H+64)/(Q*4))*4).astype(np.int32); c2=(np.round((H+64)/(Q*2))*2).astype(np.int32); q=np.where(out&(H>30),c,np.where(out&((H>6)|(H<-9)),c2,q))
p=np.zeros_like(q); p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]; p[0,1:]=q[0,:-1]; p[1:,0]=q[:-1,0]
r=q-p; z=np.where(r>=0,2*r,-2*r-1).astype(np.uint16)
buf=np.concatenate([(z&255).astype(np.uint8).ravel(),(z>>8).astype(np.uint8).ravel()]).tobytes(); c=zlib.compress(buf,9)
w=np.log1p(W); w=gaussian_filter(w,0.7); w=w.reshape(N//2,2,N//2,2).mean((1,3)); land=H.reshape(N//2,2,N//2,2).mean((1,3))>0
w=np.where(land,w,0); w=np.clip(w/np.percentile(w[land],99.6),0,1); wq=np.round(w*15).astype(np.int32); p=np.zeros_like(wq); p[:,1:]=wq[:,:-1]; r=(wq-p)&255; c2=zlib.compress(r.astype(np.uint8).tobytes(),9)
print('height',len(c)/1e6,'MB  flow',len(c2)/1e6,'MB  b64 total',(len(c)+len(c2))*4/3/1e6)
open('bake/h.b64','w').write(base64.b64encode(c).decode()); open('bake/w.b64','w').write(base64.b64encode(c2).decode()); np.save('bake/final.npy',H.astype(np.float32))
