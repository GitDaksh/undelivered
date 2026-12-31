/* ===================== FRAME: draw order, exposure, bloom, colour ===================== */
/* scene: everything solid. scene2: water and see-through things, drawn second so water can mirror the first */
const scene=new THREE.Scene(),scene2=new THREE.Scene();scene.add(land,skyMesh);scene2.add(sea,...LAKES.map(l=>l.m));
const cam=new THREE.PerspectiveCamera(56,1,1.4,62000);
const Q={scale:.70,volDiv:2.5,steps:34,trees:1,cap:2.75e6};
let W=0,H=0,OW=0,OH=0,sceneRT,opRT,hdrRT,taaA,taaB,histOk=0;const PV=new M4,IVP=new M4,VP=new M4,VPu=new M4,IVPu=new M4,PVu=new M4,P0=new M4,pCam=new V3,pPl=new M4;
let aoRT;let blo=[];const lumRT=RT(64,64,{mip:1});let expA=RT(1,1,{x:{type:THREE.FloatType,minFilter:NEA,magFilter:NEA}}),expB=expA.clone();{const p=pass(`out vec4 o;void main(){o=vec4(-1.5,1.,0.,1.);}`);p.run(expA);p.run(expB)}
/* OW x OH is what reaches the screen, W x H is what gets drawn each frame; the frames add up to the full picture */
function resize(){const dpr=Math.min(window.devicePixelRatio||1,2),cw=innerWidth,ch=innerHeight;const k=Math.min(1,Math.sqrt(Q.cap/(cw*ch*dpr*dpr)));const ow=Math.max(320,Math.round(cw*dpr*k/2)*2),oh=Math.max(180,Math.round(ch*dpr*k/2)*2);
 if(ow!==OW||oh!==OH){OW=ow;OH=oh;canvas.width=OW;canvas.height=OH;renderer.setViewport(0,0,OW,OH);cam.aspect=cw/ch;cam.updateProjectionMatrix();taaA?.dispose();taaB?.dispose();taaA=RT(OW,OH);taaB=RT(OW,OH);blo.forEach(b=>{b[0].dispose();b[1].dispose()});blo=[];let bw=OW>>2,bh=OH>>2;for(let i=0;i<6&&bw>7&&bh>7;i++){blo.push([RT(bw,bh),RT(bw,bh)]);bw>>=1;bh>>=1}histOk=0;W=0}
 const w=Math.max(320,Math.round(OW*Q.scale/2)*2),h=Math.max(180,Math.round(OH*Q.scale/2)*2);if(w===W&&h===H)return;W=w;H=h;
 sceneRT?.dispose();sceneRT?.depthTexture?.dispose();sceneRT=new THREE.WebGLRenderTarget(W,H,{type:HF,minFilter:LIN,magFilter:LIN,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});sceneRT.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);sceneRT.depthTexture.minFilter=sceneRT.depthTexture.magFilter=NEA;
 opRT?.dispose();opRT=RT(W>>1,H>>1);aoRT?.dispose();aoRT=RT(W>>1,H>>1);hdrRT?.dispose();hdrRT=RT(W,H);volA?.dispose();volB?.dispose();const vw=Math.ceil(W/Q.volDiv),vh=Math.ceil(H/Q.volDiv);volA=RT(vw,vh);volB=RT(vw,vh);volOk=0}
let volOk=0;
const VOLUP=`uniform sampler2D tDepth,tVol;uniform vec2 uHR,uNF;
float lz(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
float gZ;vec4 volUp(vec2 q){float z=gZ=lz(textureLod(tDepth,q,0.).r);vec2 h=q*uHR-.5,i=floor(h),f=h-i;vec4 s=vec4(0);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y);vec2 k=(i+o+.5)/uHR;float a=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+1e-4;float d=abs(lz(textureLod(tDepth,k,0.).r)-z)/z;a/=1e-3+d*d*40.+d;s+=textureLod(tVol,k,0.)*a;w+=a;}return s/w;}`;
const copyPass=pass(`uniform sampler2D t,tD;uniform vec2 uNF;out vec4 o;void main(){vec2 q=gl_FragCoord.xy*2./vec2(textureSize(t,0));float z=textureLod(tD,q,0.).r;vec3 c=textureLod(t,q,0.).rgb;if(bad3(c))c=vec3(0.);o=vec4(clamp(c,0.,80.),min(uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)),60000.));}`,{t:u(null),tD:u(null),uNF:u(new V2(1.4,62000))});
/* soft shade where things meet: under eaves, between houses, at the foot of walls, rocks and trees */
const aoPass=pass(`uniform sampler2D tOp;uniform vec2 uK;out vec4 o;vec3 vp(vec2 q,float z){return vec3((q*2.-1.)*uK*z,-z);}
void main(){vec2 r=vec2(textureSize(tOp,0)),e=1./r,q=gl_FragCoord.xy*e;ivec2 i=ivec2(gl_FragCoord.xy);float z=texelFetch(tOp,i,0).a;if(z>3600.){o=vec4(1.,z,0.,1.);return;}vec3 P=vp(q,z);
 float a=texelFetch(tOp,i-ivec2(1,0),0).a,b=texelFetch(tOp,i+ivec2(1,0),0).a,c=texelFetch(tOp,i-ivec2(0,1),0).a,d=texelFetch(tOp,i+ivec2(0,1),0).a;
 vec3 dx=abs(b-z)<abs(z-a)?vp(q+vec2(e.x,0.),b)-P:P-vp(q-vec2(e.x,0.),a),dy=abs(d-z)<abs(z-c)?vp(q+vec2(0.,e.y),d)-P:P-vp(q-vec2(0.,e.y),c);vec3 n=normalize(cross(dx,dy));
 float R=clamp(z*.034,.75,9.),R2=R*R;vec2 pr=R/(z*uK)*.5;float an=ign(gl_FragCoord.xy+mod(uFrame,16.)*5.588238)*TAU,s=0.;vec2 g=vec2(cos(an),sin(an));
 for(int k=0;k<9;k++){vec2 h=q+g*pr*sqrt((float(k)+.6)/9.);g=vec2(-.7373688*g.x-.6754903*g.y,.6754903*g.x-.7373688*g.y);vec3 v=vp(h,textureLod(tOp,h,0.).a)-P;float vv=dot(v,v),f=max(0.,1.-vv/R2);s+=f*max(0.,dot(v,n)/sqrt(vv+1e-4)-.10);}
 float ao=sat(1.-s*(2.6/9.));o=vec4(mix(ao*ao,1.,smoothstep(2200.,3500.,z)),z,0.,1.);}`,{tOp:u(null),uK:u(new V2(1,1))});
const compU={tAO:u(null),tE:u(null),tScene:u(null),tDepth:u(null),tVol:u(null),uHR:u(new V2),uNF:u(new V2(1.4,62000))};
const compPass=pass(VOLUP+`uniform sampler2D tScene,tE,tAO;out vec4 o;
/* the shade is worked out at half size: take it from neighbours at the same depth, and leave water and glass alone */
float shade(vec2 q){vec2 r=vec2(textureSize(tAO,0)),h=q*r-.5,i=floor(h),f=h-i;float s=0.,w=1e-5;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y),t=textureLod(tAO,(i+o+.5)/r,0.).rg;float d=abs(t.g-gZ)/gZ,a=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+.02;a*=d<.045?1./(.004+d):0.;s+=t.r*a;w+=a;}return w<.01?1.:s/w;}
void main(){vec2 q=gl_FragCoord.xy/vec2(textureSize(tScene,0));vec4 v=volUp(q);vec4 sc=texture(tScene,q);if(bad3(sc.rgb)){/* borrow from the neighbours */sc.rgb=v.rgb;for(int i=0;i<8;i++){float a=float(i)*2.4;vec3 s=textureLod(tScene,q+vec2(cos(a),sin(a))*(3.+float(i)*4.)/vec2(textureSize(tScene,0)),0.).rgb;if(!bad3(s)){sc.rgb=s;break;}}}{float a=shade(q);/* a little light always bounces back in, in the colour of the thing itself */vec3 t=sc.rgb/(max(sc.r,max(sc.g,sc.b))+1e-4);sc.rgb*=mix(vec3(a),vec3(1.),t*.22*(1.-a)+.10);}vec3 c=sc.rgb*pow(vec3(max(v.a,0.)),vec3(.82,1.,1.24))+v.rgb;/* one bad pixel must never black out the picture */if(bad3(c))c=vec3(0.);float iz=1./gZ,E=texelFetch(tE,ivec2(0),0).g;c=clamp(c,0.,600.)*E;c/=1.+max(c.r,max(c.g,c.b));o=vec4(dot(c,vec3(.25,.5,.25)),(c.r-c.b)*.5,dot(c,vec3(-.25,.5,-.25)),sc.a<.5?-iz:sc.a<.9?iz*65536.:iz);}`,compU);
/* adds up many slightly shifted frames into one clean, full-resolution picture */
const taaU={tC:u(null),tH:u(null),tE:u(null),uIV:u(new M4),uPV:u(new M4),uPlane:u(new M4),uDC:u(new V3),uJ:u(new V2),uIn:u(new V2),uOutR:u(new V2),uOk:u(0)};
const taaPass=pass(`uniform sampler2D tC,tH,tE;uniform mat4 uIV,uPV,uPlane;uniform vec3 uDC;uniform vec2 uJ,uIn,uOutR;uniform float uOk;out vec4 o;float E;
vec3 ycc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 rg(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 tm(vec3 c){c=max(c,0.)*E;return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){c=max(c,0.);return c/(max(1.-max(c.r,max(c.g,c.b)),2e-4)*E);}
vec3 hs(vec2 q){vec2 p=q*uOutR,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);vec2 w=w1+w2,m=(c+w2/w)/uOutR,a=(c-1.)/uOutR,b=(c+2.)/uOutR;
 vec4 s=vec4(texture(tH,vec2(m.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture(tH,vec2(a.x,m.y)).rgb,1.)*w0.x*w.y+vec4(texture(tH,m).rgb,1.)*w.x*w.y+vec4(texture(tH,vec2(b.x,m.y)).rgb,1.)*w3.x*w.y+vec4(texture(tH,vec2(m.x,b.y)).rgb,1.)*w.x*w3.y;return max(s.rgb/s.w,0.);}
void main(){E=texelFetch(tE,ivec2(0),0).g;vec2 uv=gl_FragCoord.xy/uOutR,pj=uv*uIn+uJ;ivec2 ip=ivec2(floor(pj)),mxp=ivec2(uIn)-1;vec2 d=pj-vec2(ip)-.5;
 vec3 m1=vec3(0),m2=vec3(0),lo=vec3(1e9),hi=vec3(-1e9),ce=vec3(0);float zn=-1.,mk=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(ip+ivec2(x,y),ivec2(0),mxp);vec4 s=texelFetch(tC,q,0);vec3 c=s.rgb;if(x==0&&y==0)ce=c;m1+=c;m2+=c*c;lo=min(lo,c);hi=max(hi,c);float z=abs(s.a),k=s.a<0.?0.:z>1.?.75:1.;if(z>1.)z/=65536.;if(z>zn){zn=z;mk=k;}}
 zn=1.0000225812*(1.-1.4*zn);
 vec3 bl=texture(tC,pj/uIn).rgb;vec4 w=uIV*vec4(uv*2.-1.,zn*2.-1.,1.);vec3 r=w.xyz/w.w;vec4 pc=mk<.5?uPlane*vec4(r,1.):uPV*vec4(r+uDC,1.);vec2 hu=pc.xy/pc.w*.5+.5;
 if(uOk<.5||pc.w<=0.||any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.)))){o=vec4(it(rg(bl)),1);return;}
 vec3 mu=m1/9.,sd=sqrt(max(m2/9.-mu*mu,0.));lo=max(lo,mu-sd*1.35);hi=min(hi,mu+sd*1.35);vec3 h0=hs(hu);if(bad3(h0)){o=vec4(it(rg(bl)),1);return;}vec3 h=ycc(tm(h0));vec3 cn=(lo+hi)*.5,ex=(hi-lo)*.5+1e-4,df=h-cn,ts=abs(df/ex);float mt=max(ts.x,max(ts.y,ts.z));if(mt>1.)h=cn+df/mt;
 float cf=exp(-dot(d,d)*3.);float v=length((uv-hu)*uOutR);float a=mix(.035,.135,cf);if(mk>.6&&mk<.9)a=mix(.09,.26,cf);a=mix(a,max(a,.16),smoothstep(6.,60.,v));vec3 cu=mix(bl,ce,cf);vec3 res=mix(h,cu,a);o=vec4(min(it(rg(res)),vec3(600.)),1);if(bad3(o.rgb))o=vec4(it(rg(bl)),1);}`,taaU);
const HALT=Array.from({length:16},(_,i)=>{const h=(n,b)=>{let f=1,r=0;while(n>0){f/=b;r+=f*(n%b);n=Math.floor(n/b)}return r};return[h(i+1,2)-.5,h(i+1,3)-.5]});
const downPass=pass(`uniform sampler2D t;uniform float uFirst,uS;out vec4 o;vec3 s(vec2 p){vec3 c=texture(t,p).rgb;if(uFirst>.5)c/=1.+max(c.r,max(c.g,c.b))*.035;return c;}
void main(){vec2 r=vec2(textureSize(t,0)),q=gl_FragCoord.xy*uS/r,e=uS*.5/r;vec3 c=s(q)*.125;c+=(s(q+e*vec2(-1,-1))+s(q+e*vec2(1,-1))+s(q+e*vec2(-1,1))+s(q+e*vec2(1,1)))*.125;c+=(s(q+e*vec2(-2,0))+s(q+e*vec2(2,0))+s(q+e*vec2(0,-2))+s(q+e*vec2(0,2)))*.0625;c+=(s(q+e*vec2(-2,-2))+s(q+e*vec2(2,-2))+s(q+e*vec2(-2,2))+s(q+e*vec2(2,2)))*.03125;o=vec4(c,1);}`,{t:u(null),uFirst:u(0),uS:u(2)});
const upPass=pass(`uniform sampler2D t,tL;uniform float uK;out vec4 o;void main(){vec2 r=vec2(textureSize(tL,0)),q=gl_FragCoord.xy/r,e=1./vec2(textureSize(t,0));vec3 c=texture(t,q).rgb*4.;c+=(texture(t,q+e*vec2(1,0)).rgb+texture(t,q-e*vec2(1,0)).rgb+texture(t,q+e*vec2(0,1)).rgb+texture(t,q-e*vec2(0,1)).rgb)*2.;c+=texture(t,q+e).rgb+texture(t,q-e).rgb+texture(t,q+e*vec2(1,-1)).rgb+texture(t,q-e*vec2(1,-1)).rgb;o=vec4(mix(texture(tL,q).rgb,c/16.,uK),1);}`,{t:u(null),tL:u(null),uK:u(.62)});
const lumPass=pass(`uniform sampler2D t;out vec4 o;void main(){vec2 q=gl_FragCoord.xy/64.;vec3 c=texture(t,q).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float w=exp(-dot(q-.5,q-.5)*3.);o=vec4(log(max(l,1e-5))*w,w,0,1);}`,{t:u(null)});
const expPass=pass(`uniform sampler2D t,tP;uniform float uK,uExp,uAd;out vec4 o;void main(){vec4 a=textureLod(t,vec2(.5),6.);float l=a.r/max(a.g,1e-4);float p=texture(tP,vec2(.5)).r;if(badf(l)||abs(l)>30.)l=-1.;if(badf(p)||abs(p)>30.)p=l;p=mix(p,l,uK);o=vec4(p,clamp(uExp*pow(.18/max(exp(p),3e-4),uAd),1e-4,1e4),0,1);}`,{t:u(null),tP:u(null),uK:u(1),uExp:u(1),uAd:u(.72)});
const gradeU={t:u(null),tB:u(null),tE:u(null),uExp:u(1),uAd:u(.72),uBloom:u(.07),uTintS:u(new V3(1,1,1)),uTintH:u(new V3(1,1,1)),uSat:u(1.08),uCon:u(1.05),uVig:u(.32),uFade:u(0),uGrain:u(.018),uWetL:u(0),uAsp:u(1),uSharp:u(.17),tDp:u(null),uBm:u(new THREE.Vector4()),uBp:u(new THREE.Vector4())};
const gradePass=pass(`uniform sampler2D t,tB,tE;uniform float uExp,uAd,uBloom,uSat,uCon,uVig,uFade,uGrain,uWetL,uAsp,uSharp;uniform vec3 uTintS,uTintH;uniform sampler2D tDp;uniform vec4 uBm,uBp;out vec4 o;
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;
 v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;
 float l=dot(v,vec3(.2126,.7152,.0722));vec3 k=mix(uTintS,uTintH,smoothstep(.15,.75,l));v=pow(max(v,0.)*k,vec3(uCon*1.12));l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*uSat*1.22;
 return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;}
void main(){vec2 r=vec2(textureSize(t,0)),q=gl_FragCoord.xy/r;
 if(uWetL>.01){vec2 g=q*vec2(uAsp,1.)*7.;for(int k=0;k<2;k++){vec2 i=floor(g),f=fract(g);float n=h21(i+float(k)*9.1);float tm=fract(uTime*.35+n*7.);vec2 c=vec2(h21(i+2.),h21(i+5.))*.6+.2;c.y+=.12*(1.-tm);float d=length(f-c);float s=.13*n*step(.62,n)*smoothstep(1.,.2,tm);if(d<s){vec2 e=(f-c)/s;q+=e*(1.-dot(e,e))*-.055*uWetL;}g=g*1.7+3.;}}
 float e=texelFetch(tE,ivec2(0),0).g;vec2 px=1./r;vec3 c=texture(t,q).rgb,n1=texture(t,q+vec2(px.x,0.)).rgb,n2=texture(t,q-vec2(px.x,0.)).rgb,n3=texture(t,q+vec2(0.,px.y)).rgb,n4=texture(t,q-vec2(0.,px.y)).rgb;{vec3 mn=min(c,min(min(n1,n2),min(n3,n4))),mx=max(c,max(max(n1,n2),max(n3,n4)));vec3 am=sqrt(clamp(min(mn,1./e-min(mx,1./e*.999))/max(mx,1e-5),0.,1.));vec3 k=-am*uSharp;c=clamp((c+(n1+n2+n3+n4)*k)/(1.+4.*k),mn*.8,mx*1.2);}vec3 b=texture(tB,q).rgb;c=mix(c,b,uBloom);c*=e;vec2 v=(q-.5)*vec2(1.,.82);c*=1.-uVig*smoothstep(.08,.62,dot(v,v)*1.55);
 /* the light over the place you are flying to: behind the plane, faint behind hills */
 if(uBp.y>.004){vec2 a=uBm.xy*r,ab=uBm.zw*r-a,p=gl_FragCoord.xy-a;float L=max(length(ab),1.),t=dot(p,ab)/(L*L),dd=abs(p.x*ab.y-p.y*ab.x)/L;if(dd<uBp.x*9.&&t<1.05){float zz=texture(tDp,q).r;zz=1.4*62000./(62000.-zz*61998.6);float f=smoothstep(1.,.25,t)*smoothstep(-4./L,3./L,t);float k=smoothstep(uBp.x+.8,uBp.x-.8,dd)*.80+exp(-dd/(uBp.x*2.2))*.42;k*=f*uBp.y*smoothstep(35.,60.,zz)*(zz<uBp.w*.97?.38:1.)*(.86+.14*sin(t*34.-uTime*2.6));c=mix(c,mix(vec3(1.7,.52,.06),vec3(3.2,1.9,.8),smoothstep(uBp.x*1.1,0.,dd)*.55),clamp(k,0.,.95));}}
 c=agx(c);c+=(h21(gl_FragCoord.xy+fract(uTime)*311.)-.5)*uGrain*(1.-.5*c);c*=1.-uFade;o=vec4(sat(c),1);}`,gradeU);
/* ---- a "look" is the time of day plus the weather; the story blends between them ---- */
const LK={el:14,az:115,cov:.42,base:1150,top:2050,den:.034,ero:.34,type:1,haze:2.6e-5,hh:650,hz:1,hc:[1,1,1],mie:1,sea:[.9,.9,1],foam:.74,exp:1.32,ad:.72,sat:1.06,con:1.05,ts:[1,1,1],th:[1,1,1],night:0,star:0,rain:0,moon:[40,200],glow:0,wind:9,bloom:.07,snow:1050};
const look=structuredClone(LK);
const mixLook=(a,b,t)=>{for(const k in LK){const x=a[k]??LK[k],y=b[k]??LK[k];look[k]=Array.isArray(LK[k])?LK[k].map((_,i)=>lerp(x[i],y[i],t)):lerp(x,y,t)}return look};
const sph=(e,a,o)=>{e*=DEG;a*=DEG;return o.set(Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a))};
let ceilKey=1e9,windT=0;const _s=new V3;
function applyLook(dt){const L=look;sph(L.el,L.az,G.uSkySun.value);sph(L.moon[0],L.moon[1],G.uMoon.value);
 const t=sunTransmit(Math.max(L.el,-1.2)*DEG,.05),t2=sunTransmit(Math.max(L.el,-3)*DEG,1.6),E=uE0.value.x;const useMoon=L.el<-2.2;const dim=smooth(-1.6,.6,L.el);
 if(!useMoon){G.uSun.value.copy(G.uSkySun.value);G.uSunCol.value.set(t[0]*E*dim,t[1]*E*dim,t[2]*E*dim);G.uSunHi.value.set(t2[0]*E,t2[1]*E,t2[2]*E)}
 else{G.uSun.value.copy(G.uMoon.value);const m=smooth(-2.2,-6,L.el)*.085*L.night*(1-.75*L.rain);G.uSunCol.value.set(.62*m,.78*m,1.05*m);G.uSunHi.value.copy(G.uSunCol.value)}
 uSunDisc.value=useMoon?0:dim;G.uNight.value=L.night;uStar.value=L.star;G.uRain.value=L.rain;G.uCl.value.set(L.base,L.top,L.cov,L.den);windT+=dt*L.wind;G.uCl2.value.set(L.ero,1,windT*.82,windT*.57);uClType.value=L.type;
 G.uHaze.value.set(L.haze,L.hh,.74,L.hz);G.uHazeCol.value.fromArray(L.hc);uMie.value=L.mie;seaU.uAmp.value.fromArray(L.sea);seaMatU.uFoam.value=L.foam;seaMatU.uGlow.value=L.glow;landU.uSnow.value=L.snow;
 gradeU.uExp.value=L.exp;gradeU.uAd.value=L.ad;gradeU.uSat.value=L.sat;gradeU.uCon.value=L.con;gradeU.uTintS.value.fromArray(L.ts);gradeU.uTintH.value.fromArray(L.th);gradeU.uBloom.value=L.bloom}
let wCam=new V3(1e9,0,0);
const hooks={pre:[],shadow:null};
function renderFrame(dt,first){
 const jump=first||cam.position.distanceToSquared(pCam)>1e4;if(jump)histOk=volOk=0;
 renderer.info.reset();G.uFrame.value=(G.uFrame.value+1)%1024;cam.updateMatrixWorld();G.uCam.value.copy(cam.position);
 skyPass.u.uAlt.value=clamp(cam.position.y*.001,.03,3);skyPass.run(skyRT);
 updateWaves(G.uTime.value);
 const k=G.uSun.value;const key=Math.round(k.x*170)*1e6+Math.round(k.y*170)*1e3+Math.round(k.z*170);if(key!==ceilKey||first){ceilKey=key;ceilPass.run(ceilRT)}
 cloudShadow(jump);paintPano(jump);landU.uPix.value=2*Math.tan(cam.fov*DEG/2)/H;
 hooks.shadow&&hooks.shadow(jump);
 sea.material.uniforms.uCen.value.set(cam.position.x,cam.position.z);updateLand(cam);for(const L of LAKES)L.m.visible=cam.position.distanceTo(_s.set(L.x,L.y,L.z))<9000&&cam.position.y>L.y-20;
 /* camera matrices relative to the eye, once clean and once shifted by a fraction of a pixel */
 const rot=m=>{m.copy(cam.matrixWorldInverse);m.elements[12]=m.elements[13]=m.elements[14]=0;return m};P0.copy(cam.projectionMatrix);rot(VPu).premultiply(P0);IVPu.copy(VPu).invert();
 const j=HALT[G.uFrame.value%16];cam.projectionMatrix.elements[8]-=2*j[0]/W;cam.projectionMatrix.elements[9]-=2*j[1]/H;rot(VP).premultiply(cam.projectionMatrix);IVP.copy(VP).invert();skyMat.uniforms.uISky.value.copy(IVP);
 renderer.setRenderTarget(sceneRT);renderer.setClearColor(0,1);renderer.clear(true,true,false);renderer.render(scene,cam);
 copyPass.u.t.value=sceneRT.texture;copyPass.u.tD.value=sceneRT.depthTexture;copyPass.run(opRT);seaMatU.tOp.value=opRT.texture;fx.m.uniforms.tOp.value=opRT.texture;seaMatU.uVPc.value.copy(VP);for(const L of LAKES){L.m.material.uniforms.tOp.value=opRT.texture;L.m.material.uniforms.uVPc.value.copy(VP)}
 plane2.position.copy(plane.position);plane2.quaternion.copy(plane.quaternion);plane2.visible=plane.visible;renderer.setRenderTarget(sceneRT);renderer.render(scene2,cam);cam.projectionMatrix.copy(P0);
 const v=volPass.u;v.tDepth.value=sceneRT.depthTexture;v.tHist.value=volA.texture;v.uIVP.value.copy(IVP);v.uPVP.value.copy(PV);v.uRes.value.set(volA.width,volA.height);v.uDCam.value.copy(cam.position).sub(pCam);v.uSteps.value=Q.steps;v.uHistOk.value=histOk&&volOk;volPass.run(volB);[volA,volB]=[volB,volA];volOk=1;PV.copy(VPu);
 aoPass.u.tOp.value=opRT.texture;{const t=Math.tan(cam.fov*DEG/2);aoPass.u.uK.value.set(t*cam.aspect,t)}aoPass.run(aoRT);compU.tAO.value=aoRT.texture;compU.tE.value=expA.texture;compU.tScene.value=sceneRT.texture;compU.tDepth.value=sceneRT.depthTexture;compU.tVol.value=volA.texture;compU.uHR.value.set(volA.width,volA.height);compU.uNF.value.set(cam.near,cam.far);compPass.run(hdrRT);
 /* resolve */
 const T=taaU;T.tC.value=hdrRT.texture;T.tH.value=taaA.texture;T.tE.value=expA.texture;T.uIV.value.copy(IVPu);T.uPV.value.copy(PVu);T.uDC.value.copy(cam.position).sub(pCam);T.uJ.value.set(j[0],j[1]);T.uIn.value.set(W,H);T.uOutR.value.set(OW,OH);T.uOk.value=histOk;
 plane.updateMatrixWorld();_m1.makeTranslation(cam.position.x,cam.position.y,cam.position.z);_m2.copy(plane.matrixWorld).invert().multiply(_m1);_m2.premultiply(pPl);_m1.makeTranslation(-pCam.x,-pCam.y,-pCam.z);_m2.premultiply(_m1);T.uPlane.value.copy(PVu).multiply(_m2);
 taaPass.run(taaB);[taaA,taaB]=[taaB,taaA];histOk=1;PVu.copy(VPu);pPl.copy(plane.matrixWorld);pCam.copy(cam.position);
 let src=taaA;blo.forEach((b,i)=>{downPass.u.t.value=src.texture;downPass.u.uFirst.value=i==0?1:0;downPass.u.uS.value=i==0?4:2;downPass.run(b[0]);src=b[0]});
 let up=blo[blo.length-1][0];for(let i=blo.length-2;i>=0;i--){upPass.u.t.value=up.texture;upPass.u.tL.value=blo[i][0].texture;upPass.run(blo[i][1]);up=blo[i][1]}
 lumPass.u.t.value=blo[Math.min(2,blo.length-1)][0].texture;lumPass.run(lumRT);expPass.u.t.value=lumRT.texture;expPass.u.tP.value=expA.texture;expPass.u.uExp.value=gradeU.uExp.value;expPass.u.uAd.value=gradeU.uAd.value;expPass.u.uK.value=first?1:1-Math.exp(-dt*1.6);expPass.run(expB);[expA,expB]=[expB,expA];
 gradeU.tDp.value=sceneRT.depthTexture;gradeU.t.value=taaA.texture;gradeU.tB.value=up.texture;gradeU.tE.value=expA.texture;gradeU.uAsp.value=cam.aspect;gradePass.run(null)}
const _m1=new M4,_m2=new M4;
