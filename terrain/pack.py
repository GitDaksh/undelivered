import numpy as np, zlib, base64, json
from scipy.ndimage import gaussian_filter
d=np.load('terrain/raw.npz'); H=d['H']; W=d['W']; D=d['D']
N=H.shape[0]
Q=0.125
# keep deep water cheap: smooth and floor it
deep=np.clip((-H-14)/20,0,1); H=H*(1-deep)+gaussian_filter(H,3)*deep
H=np.maximum(H,-60)
q=np.round((H+64)/Q).astype(np.int32)
p=np.zeros_like(q); p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]; p[0,1:]=q[0,:-1]; p[1:,0]=q[:-1,0]
r=q-p; z=np.where(r>=0,2*r,-2*r-1).astype(np.uint16)
buf=np.concatenate([(z&255).astype(np.uint8).ravel(),(z>>8).astype(np.uint8).ravel()]).tobytes()
c=zlib.compress(buf,9)
# flow / sediment mask, half res, 5 bits
w=np.log1p(W); w=gaussian_filter(w,0.7); w=w.reshape(N//2,2,N//2,2).mean((1,3)); land=H.reshape(N//2,2,N//2,2).mean((1,3))>0
w=np.where(land,w,0); w=np.clip(w/np.percentile(w[land],99.6),0,1)
wq=np.round(w*31).astype(np.int32)
p=np.zeros_like(wq); p[:,1:]=wq[:,:-1]; r=(wq-p)&255
c2=zlib.compress(r.astype(np.uint8).tobytes(),9)
print('height',len(c)/1e6,'MB  flow',len(c2)/1e6,'MB  b64 total',(len(c)+len(c2))*4/3/1e6)
open('terrain/h.b64','w').write(base64.b64encode(c).decode()); open('terrain/w.b64','w').write(base64.b64encode(c2).decode())
