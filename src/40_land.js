await step('Raising the islands');
/* ===================== LAND ===================== */
async function inflate(id){const b=atob($(id).textContent.trim()),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
 return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
const HM=new Float32Array(MAPN*MAPN),FLOW=new Uint8Array(MAPN*MAPN/4);
{const b=await inflate('mapH'),n=MAPN,m=n*n,q=new Int32Array(m);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,z=b[k]|b[k+m]<<8,r=z&1?-((z+1)>>1):z>>1;const l=i?q[k-1]:0,up=j?q[k-n]:0,ul=i&&j?q[k-n-1]:0;q[k]=r+(i&&j?l+up-ul:i?l:up)}
 for(let k=0;k<m;k++)HM[k]=q[k]*.125-64;
 const w=await inflate('mapW'),h=n/2;for(let j=0;j<h;j++){let a=0;for(let i=0;i<h;i++){a=(a+w[j*h+i])&255;FLOW[j*h+i]=a*8}}}
/* clear the rocks that would block the way into the sea canyon */
for(const[x,z,r]of[[1690,4870,190],[1650,5190,170],[1420,5190,120],[915,6375,150]]){const c=(x/WORLD+.5)*MAPN,d=(z/WORLD+.5)*MAPN,q=Math.ceil(r/CELL);for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++){const k=Math.round(d+j)*MAPN+Math.round(c+i),t=Math.hypot(i,j)*CELL/r;if(t<1)HM[k]=Math.min(HM[k],lerp(-22,HM[k]>0?-14:HM[k],smooth(.6,1,t)))}}
/* a few older GPUs cannot blend 32-bit textures; give those a 16-bit copy */
const F32=!!gl.getExtension('OES_texture_float_linear'),tex1=(a,n)=>F32?new THREE.DataTexture(a,n,n,THREE.RedFormat,THREE.FloatType):new THREE.DataTexture(Uint16Array.from(a,v=>THREE.DataUtils.toHalfFloat(v)),n,n,THREE.RedFormat,THREE.HalfFloatType);
const hTex=tex1(HM,MAPN);hTex.minFilter=hTex.magFilter=LIN;hTex.needsUpdate=true;G.tHeight.value=hTex;
const fTex=new THREE.DataTexture(FLOW,MAPN/2,MAPN/2,THREE.RedFormat,THREE.UnsignedByteType);fTex.minFilter=fTex.magFilter=LIN;fTex.needsUpdate=true;
const hmAt=(i,j)=>HM[clamp(j,0,MAPN-1)*MAPN+clamp(i,0,MAPN-1)];
function landH(x,z){const q=(x/WORLD+.5)*MAPN-.5,w=(z/WORLD+.5)*MAPN-.5,i=Math.floor(q),j=Math.floor(w),a=q-i,b=w-j;
 const B=t=>{const s=t*t,c=s*t;return[(1-3*t+3*s-c)/6,(4-6*s+3*c)/6,(1+3*t+3*s-3*c)/6,c/6]},X=B(a),Y=B(b);let h=0;for(let n=0;n<4;n++)for(let m=0;m<4;m++)h+=X[m]*Y[n]*hmAt(i-1+m,j-1+n);return h}
const landN=(x,z,o=new V3)=>o.set(landH(x-6,z)-landH(x+6,z),12,landH(x,z-6)-landH(x,z+6)).normalize();
/* which kind of island is this: volcanic, limestone, dry grass, alpine */
const ISL=[{n:'hearth',x:-5400,z:5600,r:1500,b:[0,.1,.05,0]},{n:'orso',x:-1025,z:4225,r:1900,b:[0,.35,.42,0]},{n:'candles',x:3700,z:5900,r:2300,b:[0,1,.12,0]},{n:'smoke',x:6250,z:-375,r:3500,b:[1,0,.1,0]},{n:'highmost',x:-5100,z:-4700,r:4300,b:[.08,.15,0,1]},{n:'mills',x:-7560,z:812,r:1800,b:[0,.2,1,0]},{n:'light',x:5890,z:-7602,r:600,b:[.25,.15,.35,0]}];
const BIO=new Uint8Array(128*128*4);for(let j=0;j<128;j++)for(let i=0;i<128;i++){const x=(i+.5)/128*WORLD-WORLD/2,z=(j+.5)/128*WORLD-WORLD/2;let s=1e-4,b=[0,.0,.05*s,0];for(const k of ISL){const w=Math.exp(-Math.pow(Math.hypot(x-k.x,z-k.z)/k.r,4));s+=w;for(let c=0;c<4;c++)b[c]+=w*k.b[c]}for(let c=0;c<4;c++)BIO[(j*128+i)*4+c]=clamp(b[c]/s)*255}
const bTex=new THREE.DataTexture(BIO,128,128);bTex.minFilter=bTex.magFilter=LIN;bTex.needsUpdate=true;G.tBio.value=bTex;
/* sheltered water is calmer */
{const n=256;let a=new Float32Array(n*n);const s=MAPN/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let c=0;for(let y=0;y<s;y+=2)for(let x=0;x<s;x+=2)c+=HM[(j*s+y)*MAPN+i*s+x]>0?1:0;a[j*n+i]=c/(s*s/4)}
 const blur=(a,r)=>{const o=new Float32Array(n*n),t=new Float32Array(n*n);for(let j=0;j<n;j++){let s=0;for(let i=-r;i<n;i++){s+=i+r<n?a[j*n+i+r]:0;s-=i-r-1>=0?a[j*n+i-r-1]:0;if(i>=0)t[j*n+i]=s/(2*r+1)}}for(let i=0;i<n;i++){let s=0;for(let j=-r;j<n;j++){s+=j+r<n?t[(j+r)*n+i]:0;s-=j-r-1>=0?t[(j-r-1)*n+i]:0;if(j>=0)o[j*n+i]=s/(2*r+1)}}return o};
 let b=blur(blur(a,5),4);shelter=new Float32Array(n*n);for(let k=0;k<n*n;k++)shelter[k]=1-smooth(.10,.52,b[k]);const t=tex1(shelter,n);t.minFilter=t.magFilter=LIN;t.needsUpdate=true;G.tShel.value=t}
/* normals, ambient occlusion and water flow, baked once on the GPU */
const nrmRT=RT(2048,2048,{mip:1,aniso:1,x:{type:THREE.UnsignedByteType}});
pass(`uniform sampler2D tF;out vec4 o;void main(){vec2 q=gl_FragCoord.xy/2048.;float e=1./2048.;float h=texture(tHeight,q).r;
 float a=texture(tHeight,q-vec2(e,0)).r,b=texture(tHeight,q+vec2(e,0)).r,c=texture(tHeight,q-vec2(0,e)).r,d=texture(tHeight,q+vec2(0,e)).r;vec3 n=normalize(vec3(a-b,20.,c-d));
 float ao=0.;for(int i=0;i<10;i++){float t=float(i)*TAU/10.+.3;vec2 v=vec2(cos(t),sin(t));float m=0.;float s=18.;for(int k=0;k<6;k++){m=max(m,(texture(tHeight,q+v*s/20480.).r-h)/s);s*=1.9;}ao+=1.-m/sqrt(1.+m*m);}
 o=vec4(n.xz*.5+.5,pow(ao/10.,1.25),texture(tF,q).r);}`,{tF:u(fTex)}).run(nrmRT);G.tNrm.value=nrmRT.texture;
/* long mountain shadows: height of the shadow ceiling over every point */
const ceilRT=RT(1024,1024);G.tCeil.value=ceilRT.texture;
const ceilPass=pass(`out vec4 o;void main(){vec2 p=(gl_FragCoord.xy/1024.-.5)*20480.;float hl=max(length(uSun.xz),1e-3),te=max(uSun.y,.012)/hl;vec2 d=uSun.xz/hl;float c=-300.,w=1.,t=14.;for(int i=0;i<72;i++){float h=textureLod(tHeight,wuv(p+d*t),0.).r-t*te;if(h>c){c=h;w=t;}t=t*1.068+7.;}o=vec4(c,2.2+w*.014,0,1);}`);
/* forests: decided once, used by both the trees and the ground colour */
const FOR=new Uint8Array(512*512);const clearings=[];
/* patch quadtree */
const PG=32,patchGeo=(()=>{const p=[],ix=[];for(let j=0;j<=PG;j++)for(let i=0;i<=PG;i++)p.push(i,0,j);for(let j=0;j<PG;j++)for(let i=0;i<PG;i++){const a=j*(PG+1)+i,b=a+1,c=a+PG+1,d=c+1;if((i+j)%2)ix.push(a,c,b,b,c,d);else ix.push(a,c,d,a,d,b)}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(1600*4),4).setUsage(THREE.DynamicDrawUsage));return g})();
const LAND_K=4.2;
const LAND_VS=`in vec3 position;in vec4 iP;uniform mat4 viewMatrix,projectionMatrix;out vec3 vP;
void main(){vec2 g=position.xz;vec2 w=iP.xy+g/32.*iP.z;float h=terr(w);float d=distance(uCam,vec3(w.x,h,w.y));float s=iP.z*${LAND_K.toFixed(1)};float k=smoothstep(s*1.45,s*1.9,d);
 g-=fract(g*.5)*2.*k;w=iP.xy+g/32.*iP.z;h=terr(w);vec3 P=vec3(w.x,h,w.y);
 /* crags on steep ground near the camera */
 float nf=smoothstep(1500.,500.,d);if(nf>0.&&h>.5){vec3 n=normalize(vec3(terr(w-vec2(7,0))-terr(w+vec2(7,0)),14.,terr(w-vec2(0,7))-terr(w+vec2(0,7))));float st=smoothstep(.72,.42,n.y);if(st>0.){float a=vn3(P*vec3(.052,.022,.052))-.5,b=vn3(P*vec3(.15,.07,.15))-.5;P+=n*(a*15.+b*6.)*st*nf*smoothstep(.5,9.,h);}}
 vP=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const LAND_FS=LIGHT+`in vec3 vP;out vec4 o;uniform sampler2D tRock,tGround,tFor;uniform float uSnow;uniform vec4 uTown[7];
vec4 tri(sampler2D t,vec3 p,vec3 n,float s,out vec3 dn){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;vec4 a=texture(t,p.zy/s),b=texture(t,p.xz/s),c=texture(t,p.xy/s);
 vec2 x=a.xy*2.-1.,y=b.xy*2.-1.,z=c.xy*2.-1.;dn=vec3(0,x.y,x.x)*w.x+vec3(y.x,0,y.y)*w.y+vec3(z.x,z.y,0)*w.z;return a*w.x+b*w.y+c*w.z;}
void main(){vec3 P=vP;vec3 E=uCam-P;float dist=length(E);vec3 V=E/dist;
 vec4 nm=texture(tNrm,wuv(P.xz));vec3 N;N.xz=nm.xy*2.-1.;N.y=sqrt(max(.01,1.-dot(N.xz,N.xz)));float ao=nm.z,flow=nm.w;
 vec4 bio=texture(tBio,wuv(P.xz));vec4 n1=texture(tNoise,P.xz/1730.),n2=texture(tNoise,P.xz/271.),n3=texture(tNoise,P.xz/37.);
 float slope=1.-N.y;float nr=smoothstep(900.,120.,dist),md=smoothstep(5200.,700.,dist);
 vec3 d1,d2,d3;vec4 rk=tri(tRock,P,N,46.,d1);vec4 rk2=tri(tRock,P+7.3,N,9.7,d2);vec4 rk3=tri(tRock,P*vec3(1.,1.,1.)+3.1,N,211.,d3);
 vec4 gr=texture(tGround,P.xz/13.),gr2=texture(tGround,P.zx/61.);
 /* rock colour with tilted strata */
 float ly=P.y+dot(P.xz,vec2(.09,-.05))+(n2.r-.5)*46.+(n3.r-.5)*7.;float st=texture(tNoise,vec2(ly/61.,.31)).r*.6+texture(tNoise,vec2(ly/13.,.77)).b*.4;
 vec3 rock=mix(vec3(.215,.190,.165),vec3(.390,.345,.290),sat(st*1.5-.25+(rk3.w-.5)*.8));
 vec3 lime=mix(vec3(.45,.405,.33),vec3(.74,.69,.59),sat(st*1.5-.2+(rk3.w-.5)*.7));
 vec3 bas=mix(vec3(.045,.042,.044),vec3(.125,.105,.095),sat(st*1.3-.2+(rk3.w-.5)));bas=mix(bas,vec3(.235,.090,.050),smoothstep(.52,.74,n2.r+(rk3.w-.5)*.5)*.75*smoothstep(380.,760.,P.y));
 rock*=.78;rock=mix(rock,lime,bio.y);rock=mix(rock,bas,bio.x);rock=mix(rock,vec3(.150,.150,.158)*(.55+1.0*rk3.w),bio.w*.75);
 float cav=mix(1.,.45+.9*rk.z,md)*mix(1.,.62+.62*rk2.z,nr);rock*=cav*(.86+.28*rk.w);
 rock=mix(rock,vec3(.115,.12,.055),smoothstep(.50,.74,n3.r+(rk.z-.5)*.4)*.42*(1.-bio.x*.6)*smoothstep(.75,.25,slope));
 /* grass, scrub and soil */
 vec3 gs=mix(vec3(.066,.092,.030),vec3(.155,.165,.058),sat(n2.r*1.35-.18+(gr2.w-.5)*.7));gs=mix(gs,vec3(.290,.232,.110),sat(bio.z*.85+(n1.r-.5)*.9*bio.z)*(.55+.45*n2.a));gs=mix(gs,vec3(.105,.125,.052),bio.w*.6);
 gs=mix(gs,vec3(.215,.165,.105),smoothstep(.60,.86,n3.a+(n2.g-.5)*.5)*.52);gs=mix(gs,vec3(.055,.085,.028),flow*.75*(1.-bio.x*.4));gs*=(.70+.55*mix(.5,gr.z,nr))*(.80+.4*gr2.z);
 vec3 ash=mix(vec3(.070,.062,.058),vec3(.135,.108,.088),n2.r)*(.7+.6*gr.z);gs=mix(gs,ash,bio.x*smoothstep(330.,640.,P.y+(n2.r-.5)*260.));
 vec3 sand=mix(vec3(.60,.52,.375),vec3(.70,.63,.49),n3.r);sand=mix(sand,vec3(.095,.088,.085),bio.x*.92);sand*=.86+.24*gr.z;
 float rm=smoothstep(.13,.30,slope+(rk.z-.5)*.13+(n2.r-.5)*.13+bio.y*.05+flow*.03);
 float fr=texture(tFor,wuv(P.xz)).r;
 float cst=smoothstep(.40,.56,n1.r*.55+n2.r*.45+(1.-texture(tShel,wuv(P.xz)).r)*.10-bio.x*.06);float sm=smoothstep(5.6,2.4,P.y+(n2.r-.5)*4.)*smoothstep(.15,.04,slope)*cst;rm=max(rm,smoothstep(5.5,1.8,P.y+(n3.r-.5)*3.)*(1.-cst));
 /* terraced fields around the towns */
 float fd=0.;for(int i=0;i<7;i++){float q=length(P.xz-uTown[i].xy)/uTown[i].z;fd=max(fd,uTown[i].w*smoothstep(1.,.62,q+(n2.r-.5)*.5));}
 fd*=(1.-sm)*smoothstep(.24,.13,slope)*smoothstep(4.,8.,P.y)*(1.-smoothstep(.12,.3,fr));
 if(fd>.01){float an=floor(n1.r*7.)*.45;mat2 r=mat2(cos(an),sin(an),-sin(an),cos(an));vec2 q=r*P.xz/vec2(66.,38.)+n1.gb*.8;vec2 ci=floor(q),cf=fract(q);float id=h21(ci+7.),id2=h21(ci+31.);float hed=smoothstep(.0,.035,min(min(cf.x,1.-cf.x)*1.7,min(cf.y,1.-cf.y)));
  vec3 fc=id<.24?vec3(.30,.235,.095):id<.44?vec3(.085,.125,.035):id<.62?vec3(.16,.115,.07):id<.82?vec3(.12,.15,.045):vec3(.21,.20,.075);float rw=.5+.5*sin((id2>.5?cf.x*66.:cf.y*38.)*TAU/(id<.62?3.1:5.2));fc*=mix(1.,.58+.72*rw,smoothstep(1400.,250.,dist));fc*=.8+.4*n3.r;gs=mix(gs,mix(vec3(.036,.055,.02),fc,hed),fd);}
 vec3 A=mix(gs,rock,rm);A=mix(A,sand,sm*(1.-rm*.7));
 /* forest canopy seen from far away */
 float fm=smoothstep(.16,.55,fr)*(1.-rm*.8)*(1.-sm);float cn=texture(tNoise,P.xz/58.).g;vec3 can=mix(vec3(.018,.030,.011),vec3(.062,.082,.026),cn*(.6+.8*n3.r));can=mix(can,vec3(.030,.038,.024),bio.w*.5);
 float ff=smoothstep(900.,2800.,dist);A=mix(A,mix(A*.36,can,.55+.45*ff),fm*.92);
 float sn=smoothstep(uSnow,uSnow+190.,P.y+(n2.r-.5)*340.+(n3.r-.5)*60.)*smoothstep(.50,.24,slope-(rk.z-.5)*.2)*step(.05,bio.w);A=mix(A,vec3(.80,.84,.90)*(.93+.1*gr.z),sn);
 /* detail relief */
 vec3 dn=mix(vec3(gr.x*2.-1.,0,gr.y*2.-1.)*.55*nr+vec3(gr2.x*2.-1.,0,gr2.y*2.-1.)*.45*md,(d1*1.25*md+d2*.95*nr+d3*.8),max(rm,.0));dn*=1.-sn*.7;
 vec2 ce=vec2(.012,0.);float cb=(texture(tNoise,P.xz/58.+ce).g-texture(tNoise,P.xz/58.-ce).g),cbb=(texture(tNoise,P.xz/58.+ce.yx).g-texture(tNoise,P.xz/58.-ce.yx).g);dn=mix(dn,vec3(-cb,0.,-cbb)*2.4,fm*(1.-rm*.7)*(.35+.65*ff));
 N=normalize(N+dn);
 float wet=smoothstep(1.7,.25,P.y+(n3.r-.5)*.8)*step(-3.,P.y);A*=1.-.52*wet;float ro=mix(.94,.34,wet*.8);ro=mix(ro,.62,uRain*.7);A*=1.-uRain*.28;
 float vis=farVis(P+vec3(0,.6,0));if(dist<1400.)vis*=nearVis(P,N,gl_FragCoord.xy);
 vec3 c=surf(P,N,V,A,ro,0.,ao*mix(1.,.72,fm),vis);
 o=vec4(c,1);}`;
const landU={tRock:u(tRock),tGround:u(tGround),tFor:u(null),uSnow:u(1050),uTown:u(Array.from({length:7},()=>new V4(0,0,1,0)))};
const landMat=mat(LAND_VS,LAND_FS,landU);const land=new THREE.Mesh(patchGeo,landMat);land.frustumCulled=false;land.renderOrder=10;
/* height bounds for culling: 32 cells of 64 texels down to 80 m leaves */
const LV=[];{let n=MAPN/8;let mx=new Float32Array(n*n).fill(-1e9),mn=new Float32Array(n*n).fill(1e9);for(let j=0;j<MAPN;j++)for(let i=0;i<MAPN;i++){const k=(j>>3)*n+(i>>3),h=HM[j*MAPN+i];if(h>mx[k])mx[k]=h;if(h<mn[k])mn[k]=h}LV.push({n,mx,mn});
 while(n>8){const m=n/2,a=new Float32Array(m*m).fill(-1e9),b=new Float32Array(m*m).fill(1e9),p=LV[LV.length-1];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j>>1)*m+(i>>1);a[k]=Math.max(a[k],p.mx[j*n+i]);b[k]=Math.min(b[k],p.mn[j*n+i])}LV.push({n:m,mx:a,mn:b});n=m}}
const frus=new THREE.Frustum(),_b=new THREE.Box3,_m=new M4;
function updateLand(cam){_m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frus.setFromProjectionMatrix(_m);const at=patchGeo.attributes.iP,a=at.array;let c=0;const cp=cam.position;
 const go=(l,i,j)=>{const L=LV[l],s=WORLD/L.n,k=j*L.n+i,hi=L.mx[k];if(hi<-1.2)return;const x=i*s-WORLD/2,z=j*s-WORLD/2,lo=Math.max(L.mn[k],-8);_b.min.set(x-14,lo-6,z-14);_b.max.set(x+s+14,hi+14,z+s+14);if(!frus.intersectsBox(_b))return;
  const d=_b.distanceToPoint(cp);if(l>0&&d<s*LAND_K*.5*1.9){for(let q=0;q<4;q++)go(l-1,i*2+(q&1),j*2+(q>>1));return}
  if(c<1600){a[c*4]=x;a[c*4+1]=z;a[c*4+2]=s;a[c*4+3]=l;c++}};
 const T=LV.length-1;for(let j=0;j<LV[T].n;j++)for(let i=0;i<LV[T].n;i++)go(T,i,j);patchGeo.instanceCount=c;at.clearUpdateRanges();at.addUpdateRange(0,c*4);at.needsUpdate=true}
