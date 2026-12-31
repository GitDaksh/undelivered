/* ===================== STREETS: lanes between the houses, yards, gardens and squares =====================
   every village gets one tile of a painted sheet: red = distance to the edge of a lane, green = how close to a wall,
   blue = garden beds, alpha = paved squares. the ground shader reads it */
/* what the ground is made of: 0 warm cobbles, 1 grey setts, 2 farm track, 3 desert, 4 trodden snow, 5 coral sand */
const GSTY={gray:1,abbey:1,light:1,meridian:1,reach:2,harrow:2,highwater:2,mills:2,kesh:3,oasis:3,skarn:4,zero:4,tamarua:5,atoll:5,moon:5,candles:5,crater:2,wreck:2,hollow:2,halley:2};
const SQUARES={},TILES=[];
{const N=256,TN=5,S=N*TN,D=new Uint8Array(S*S*4),tiles=Array.from({length:25},()=>new V4(0,0,1,0));let ti=0;
 for(const k in HARB){const H=HARB[k],T=T1.find(t=>t.k==k),root=H.P.root,dir=H.P.dir,pts=T?T.houses:[],LN=LANES[k]||[],st=GSTY[k]??0;
  let x0=root[0]-20,x1=root[0]+20,z0=root[1]-20,z1=root[1]+20;const inc=(x,z)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)};for(const p of pts)inc(p.x,p.z);for(const l of LN)for(const q of l.p)inc(q[0],q[1]);if(k=='orso')inc(-1024,4010);const cx=(x0+x1)/2,cz=(z0+z1)/2,hs=clamp(Math.max(x1-x0,z1-z0)/2+26,60,460);const t=ti++;tiles[t].set(cx,cz,hs,st);
  TILES.push([cx-hs,cz-hs,cx+hs,cz+hs]);
  const R=new Float32Array(N*N).fill(9),G=new Float32Array(N*N).fill(99),B=new Float32Array(N*N).fill(9),A=new Float32Array(N*N).fill(9),px=2*hs/N,X=i=>cx-hs+(i+.5)*px;
  const area=(ax,ay,bx,by,m,f)=>{const i0=Math.max(1,Math.floor((ax-m-cx+hs)/px)),i1=Math.min(N-2,Math.ceil((bx+m-cx+hs)/px)),j0=Math.max(1,Math.floor((ay-m-cz+hs)/px)),j1=Math.min(N-2,Math.ceil((by+m-cz+hs)/px));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f(j*N+i,X(i),cz-hs+(j+.5)*px)};
  const seg=(a,b,c,d,w)=>area(Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d),12,(q,x,z)=>{const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));R[q]=Math.min(R[q],Math.hypot(x-a-dx*t,z-b-dz*t)-w)});
  for(const l of LN)for(let i=0;i<l.p.length-1;i++)seg(l.p[i][0],l.p[i][1],l.p[i+1][0],l.p[i+1][1],l.w);
  const r=rng(t*77+3);for(const h of pts){const[w,d]=HDIM[h.v],W=w*h.k/2,L=d*h.k/2,c=Math.cos(h.ry),s=Math.sin(h.ry),far=Math.max(W,L)+13;/* the path from the door */{const u=L+7;seg(h.x+s*L,h.z+c*L,h.x+s*Math.min(u,L+3.2),h.z+c*Math.min(u,L+3.2),.55)}
   area(h.x,h.z,h.x,h.z,far,(q,x,z)=>{const dx=x-h.x,dz=z-h.z,lx=Math.abs(c*dx-s*dz)-W,lz=Math.abs(s*dx+c*dz)-L;G[q]=Math.min(G[q],Math.hypot(Math.max(lx,0),Math.max(lz,0))+Math.min(Math.max(lx,lz),0))});
   if(r()<.7){const gw=W*(.8+r()*.45),gl=2.4+r()*2.4,ox=(r()-.5)*2,oz=-(L+1.5+gl);const gx=h.x+c*ox+s*oz,gz=h.z-s*ox+c*oz;if(laneD(k,gx,gz)>gl+.6&&!pts.some(o=>o!==h&&Math.hypot(o.x-gx,o.z-gz)<gl+4.6))h.gd=[gx,gz,gw,gl],area(h.x,h.z,h.x,h.z,far+9,(q,x,z)=>{const dx=x-h.x,dz=z-h.z,lx=Math.abs(c*dx-s*dz-ox)-gw,lz=Math.abs(s*dx+c*dz-oz)-gl;B[q]=Math.min(B[q],Math.max(lx,lz))})}}
  const sq=SQUARES[k]=[[root[0]-dir[0]*6,root[1]-dir[1]*6,st==5||st==3?8:11]];if(k=='orso')sq.push([-1022,4010,13]);if(pts.length>30&&LN[0].p.length>8){const m=LN[0].p[Math.min(LN[0].p.length-2,Math.round(LN[0].p.length*.45))];sq.push([m[0],m[1],8.5])}for(const[a,b,q0]of sq)area(a,b,a,b,q0+9,(q,x,z)=>{A[q]=Math.min(A[q],Math.max(Math.abs(x-a),Math.abs(z-b))*.5+Math.hypot(x-a,z-b)*.5-q0*.86)});
  const ox=(t%TN)*N,oy=(t/TN|0)*N;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,o=((oy+j)*S+ox+i)*4,e=v=>Math.round(clamp(.5-v/12)*255);D[o]=e(R[q]);D[o+1]=Math.round(clamp(1-Math.max(0,G[q])/11)*255);D[o+2]=e(B[q]);D[o+3]=e(A[q])}}
 const tx=(a,w,f)=>{const t=new THREE.DataTexture(a,w,w,f,THREE.UnsignedByteType);t.needsUpdate=true;return t};const a=tx(D,S,THREE.RGBAFormat);a.magFilter=LIN;a.minFilter=MIP;a.generateMipmaps=true;landU.tTA.value=a;landU.uTile.value=tiles}
