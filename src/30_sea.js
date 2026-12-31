await step('Filling the sea');
/* ===================== SEA: a wave spectrum summed into three tiling sheets ===================== */
const WVN=128,NW=44,CAS=[{L:760,lo:3,hi:17,n:NW},{L:118,lo:3,hi:19,n:NW},{L:15.7,lo:3,hi:24,n:NW}];
const f1=x=>x.toFixed(3);
const seaU={uAmp:u(new V3(1,1,1)),uChop:u(1.15)};
{const r=rng(9117),wind=0.6;
 CAS.forEach((c,ci)=>{c.w=[];let s2=0;
  for(let i=0;i<c.n;i++){const m=c.lo*Math.pow(c.hi/c.lo,(i+r()*.9)/c.n);let a=wind+(r()+r()+r()-1.5)*(ci==0?.95:ci==1?1.5:2.4);
   const nx=Math.round(Math.cos(a)*m),nz=Math.round(Math.sin(a)*m)||(nx?0:1);const kx=nx*TAU/c.L,kz=nz*TAU/c.L,k=Math.hypot(kx,kz);
   const pk=TAU/(ci==0?150:1e9);const amp=Math.pow(k,-1.55)*(ci==0?Math.exp(-1.1*Math.pow(pk/k,2)):1)*(.6+.8*r());
   c.w.push({nx,nz,kx,kz,k,om:Math.sqrt(9.81*k),amp,ph:r()*TAU});s2+=amp*amp*k*k*.5}
  const target=[.0036,.0085,.0125][ci];const g=Math.sqrt(target/s2);c.w.forEach(w=>w.amp*=g);
  c.rt=RT(WVN,WVN,{rep:1,mip:1,x:{count:2}});c.rt.textures[1].anisotropy=ANISO;c.a={texture:c.rt.textures[0]};c.b={texture:c.rt.textures[1]};
  c.uw=c.w.map(w=>new V4(w.nx,w.nz,w.amp,0));
 })}
const WAVE=`uniform vec4 uW[${NW}];uniform float uL;`;
const wavePass=pass(WAVE+`layout(location=0)out vec4 o;layout(location=1)out vec4 o1;void main(){vec2 p=gl_FragCoord.xy/${WVN}.;vec3 d=vec3(0);vec2 g=vec2(0);float jx=0.,jz=0.,jq=0.;
 for(int i=0;i<${NW};i++){vec4 w=uW[i];vec2 k=w.xy*TAU/uL;float K=1./length(k),t=dot(w.xy,p)*TAU+w.w,c=cos(t),s=sin(t);d.y+=w.z*c;d.xz-=k*K*w.z*s;vec2 q=k*k*K*w.z*c;jx+=q.x;jz+=q.y;jq+=k.x*k.y*K*w.z*c;g-=k*w.z*s;}
 o=vec4(d,(1.-1.3*jx)*(1.-1.3*jz)-1.69*jq*jq);o1=vec4(g,dot(g,g),1);}`,{uW:u([]),uL:u(1)});
function updateWaves(t){for(const c of CAS){c.w.forEach((w,i)=>{c.uw[i].w=(w.ph-w.om*t)%TAU});wavePass.u.uW.value=c.uw;wavePass.u.uL.value=c.L;wavePass.run(c.rt)}}
/* the same waves on the CPU so floats and boats ride them */
let shelter=null;
const shelAt=(x,z)=>{if(!shelter)return 1;const n=512,fx=(x/WORLD+.5)*n-.5,fz=(z/WORLD+.5)*n-.5,i=Math.floor(fx),j=Math.floor(fz),a=fx-i,b=fz-j;const g=(p,q)=>p<0||q<0||p>=n||q>=n?1:shelter[q*n+p];
 return lerp(lerp(g(i,j),g(i+1,j),a),lerp(g(i,j+1),g(i+1,j+1),a),b)};
function waveH(x,z,t,lvl=0){if(lvl>5)return lvl+Math.sin(x*.05+t*.6)*.05+Math.sin(z*.07-t*.7)*.04;const sh=shelAt(x,z);let y=0;
 for(let c=0;c<2;c++){const C=CAS[c],A=(c?seaU.uAmp.value.y:seaU.uAmp.value.x)*lerp(c?.45:.06,1,sh);let s=0;for(let i=0;i<C.n;i+=c?2:1){const w=C.w[i];s+=w.amp*Math.cos(w.kx*x+w.kz*z+w.ph-w.om*t)}y+=s*A}return y}
/* polar grid that follows the camera, dense near and sparse far */
const seaGeo=(()=>{const A=300,R=250,p=[],ix=[];const r=i=>i==0?0:1.2*Math.pow(1.0445,i-1)+i*.5;for(let i=0;i<R;i++)for(let a=0;a<A;a++){const q=(a+(i%2)*.5)/A*TAU;const s=r(i)*(i>R-4?6:1);p.push(Math.cos(q)*s,0,Math.sin(q)*s)}
 for(let i=0;i<R-1;i++)for(let a=0;a<A;a++){const b=(a+1)%A,i0=i*A+a,i1=i*A+b,j0=(i+1)*A+a,j1=(i+1)*A+b;if(i%2)ix.push(i0,i1,j1,i0,j1,j0);else ix.push(i0,i1,j0,i1,j1,j0)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);return g})();
const SEA_VS=`in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform sampler2D tA0,tA1;uniform vec3 uAmp;uniform float uChop,uLvl;uniform vec2 uCen;out vec3 vP;out vec2 vQ;out float vH;
void main(){vec2 q=position.xz+uCen;float d=length(vec3(position.x,uCam.y-uLvl,position.z));float sh=uLvl>5.?0.:textureLod(tShel,wuv(q),0.).r;
 float f0=smoothstep(5200.,1500.,d),f1=smoothstep(620.,180.,d);vec3 a=textureLod(tA0,q/${f1(CAS[0].L)},0.).xyz*uAmp.x*f0*mix(.06,1.,sh)+textureLod(tA1,q/${f1(CAS[1].L)},0.).xyz*uAmp.y*f1*mix(.45,1.,sh);
 vQ=q;vH=a.y;vec3 P=vec3(q.x+a.x*uChop,uLvl+a.y,q.y+a.z*uChop);vP=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const SEA_FS=LIGHT+`in vec3 vP;in vec2 vQ;in float vH;out vec4 o;uniform sampler2D tA0,tA1,tA2,tB0,tB1,tB2,tWake,tOp;uniform mat4 uVPc;uniform vec3 uAmp;uniform float uChop,uLvl,uFoam,uBio;uniform vec4 uWakeA;uniform vec4 uShip,uShipB;uniform vec3 uSea,uShal;
void main(){vec3 P=vP;vec3 E=uCam-P;float dist=length(E);vec3 V=E/dist;vec2 q=vQ;
 float sh=uLvl>5.?0.:texture(tShel,wuv(q)).r;float dep=uLvl-terr(P.xz);if(uLvl>5.)dep=min(dep,30.);
 /* wind patches: gusts roughen the water, slicks smooth it */
 vec2 wd=vec2(.825,.565);vec2 wq=vec2(dot(q,wd),dot(q,vec2(-wd.y,wd.x)));float g1=texture(tNoise,wq/vec2(5200.,1700.)+uTime*.0011).r,g2=texture(tNoise,wq/vec2(1500.,370.)+vec2(uTime*.004,0.)).r;
 float gust=sat(.5+(g1-.5)*1.5+(g2-.5)*1.0);float am1=mix(.62,1.22,gust)*mix(.45,1.,sh),am2=mix(.42,1.30,gust)*mix(.7,1.,sh);
 mat2 R1=mat2(.809,.588,-.588,.809),R2=mat2(.934,-.358,.358,.934);
 vec4 b0=texture(tB0,q/${f1(CAS[0].L)}),b1=texture(tB1,q/${f1(CAS[1].L)}),b1b=vec4(0.,0.,.0085,1.),b2=vec4(0.,0.,.0125,1.),b2b=b2,b3=b2;if(dist<3000.)b1b=texture(tB1,R2*q/${f1(CAS[1].L*1.73)}+.41);if(dist<900.){b2=texture(tB2,q/${f1(CAS[2].L)});b2b=texture(tB2,R1*q/${f1(CAS[2].L*1.61)}+.2);if(dist<230.)b3=texture(tB2,q.yx/${f1(CAS[2].L*.23)}+.37);}
 b1b.xy=transpose(R2)*b1b.xy;b2b.xy=transpose(R1)*b2b.xy;
 /* fine waves fade into roughness with distance, so the sheets never show their tiling */
 float a0=uAmp.x*mix(.06,1.,sh),a1=uAmp.y*am1,a2=uAmp.z*am2;float k0=smoothstep(16000.,5000.,dist),k1=smoothstep(3000.,700.,dist),k2=smoothstep(900.,110.,dist),k3=smoothstep(230.,30.,dist);
 vec2 g=b0.xy*a0*k0+(b1.xy+b1b.xy)*.72*a1*k1+(b2.xy+b2b.xy)*.70*a2*k2+b3.xy*a2*.62*k3;
 float v0=max(0.,b0.z-dot(b0.xy,b0.xy)*k0*k0)*a0*a0,v1=max(0.,(b1.z+b1b.z)*.52-dot(b1.xy+b1b.xy,b1.xy+b1b.xy)*.52*k1*k1)*a1*a1,v2=max(0.,(b2.z+b2b.z)*.49-dot(b2.xy+b2b.xy,b2.xy+b2b.xy)*.49*k2*k2)*a2*a2,v3=max(0.,b3.z*(1.-k3*k3))*a2*a2*.38;
 float s2=v0+v1+v2+v3+.0010+.0030*gust*uAmp.z*smoothstep(30.,300.,dist);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=dot(N,V);if(nv<.02){N=normalize(N+V*(.02-nv));nv=.02;}
 float vis=farVis(P+vec3(0,1.,0));if(vis>.01&&dist<900.&&uShOn.x+uShOn.y+uShOn.z>0.)vis*=nearVis(P,vec3(0,1,0),gl_FragCoord.xy);
 /* reflection */
 float rg=sqrt(s2);nv=min(nv,1.);float F=.02+.98*pow(1.-nv,5.*exp(-2.69*rg))/(1.+22.7*pow(rg,1.5));
 vec3 R=reflect(-V,N);R.y=abs(R.y)+rg*.12;R=normalize(R);vec3 rf=pano(R,clamp(log2(1.+rg*26.),0.,6.));
 /* dark hills mirrored in calm water */
 if(dist<5200.&&sh<.985&&F>.032){float hit=0.;float t=18.;vec3 rr=normalize(vec3(R.x,max(R.y,.012),R.z));for(int i=0;i<9;i++){vec3 k=P+rr*t;float hh=textureLod(tHeight,wuv(k.xz),0.).r-uLvl;float e=hh-rr.y*t;hit=max(hit,smoothstep(-2.,14.,e));t*=1.85;}
  if(hit>0.){vec3 hc=(amb(vec3(0,1,0))*.9+uSunCol*max(uSun.y,.05)*.16)*vec3(.075,.085,.055)*2.2;rf=mix(rf,hc,hit*.72*smoothstep(5200.,2500.,dist)*(1.-sat(rg*2.2)*.5));}}
 /* mirror whatever is on screen: planes, piers, boats, houses */
 if(dist<520.&&F>.027){vec3 r0=P-uCam,rs=normalize(vec3(R.x,max(R.y,.015),R.z));float t=.35,pv=0.,jt=ign(gl_FragCoord.xy+mod(uFrame,64.)*5.588);bool hit=false;vec2 hu=vec2(0);float hs=0.;
  for(int i=0;i<13;i++){float st=t*(1.+jt*.42);vec4 c=uVPc*vec4(r0+rs*st,1.);if(c.w<1.)break;vec2 q2=c.xy/c.w*.5+.5;if(q2.x<0.||q2.x>1.||q2.y<0.||q2.y>1.)break;float dz=c.w-textureLod(tOp,q2,0.).a;
   if(dz>0.&&dz<.8+st*.34){hs=st;float a=pv,b=st;for(int k=0;k<4;k++){float m=(a+b)*.5;vec4 e=uVPc*vec4(r0+rs*m,1.);if(e.w>textureLod(tOp,e.xy/e.w*.5+.5,0.).a)b=m;else a=m;}vec4 e=uVPc*vec4(r0+rs*b,1.);hu=e.xy/e.w*.5+.5;hit=true;break;}pv=st;t=t*1.54+.26;}
  if(hit){vec2 ed=smoothstep(vec2(0.),vec2(.05),hu)*smoothstep(vec2(1.),vec2(.95),hu);rf=mix(rf,textureLod(tOp,hu,0.).rgb,ed.x*ed.y*smoothstep(520.,300.,dist)*exp(-hs*.0075));}}
 /* sun glitter from the slope statistics */
 vec3 H=normalize(uSun+V);float hn=max(dot(H,N),.001);float tn=(1.-hn*hn)/(hn*hn);float D=exp(-tn/(s2*2.))/(PI*2.*s2*hn*hn*hn*hn);float fh=.02+.98*pow(1.-clamp(dot(uSun,H),0.,1.),5.);
 float nl=max(dot(N,uSun),0.);vec3 sp=uSunCol*min(fh*D/(4.*max(nv,.09)),340.)*vis*step(0.,uSun.y);
 /* light coming back out of the water */
 vec3 amU=amb(vec3(0,1,0));float mu=max(uSun.y,.05);vec3 Ed=uSunCol*mu*vis*.92+amU*PI*.8;
 vec3 body=uSea*Ed;float cr=sat(vH*.5+.35);float back=pow(max(dot(-V,normalize(uSun+N*.35)),0.),3.);
 body+=uShal*(uSunCol*vis*(back*.22*cr*uAmp.x+.012*pow(1.-nv,2.)*cr))*.5;
 float d=max(dep,0.)*.92+vH*.25;d=max(d,0.);vec3 ab=vec3(.40,.062,.048)+uMurk.w*vec3(.30,.20,.17);float mv=1./max(nv*.65+.35,.4),ms=1./max(mu*.6+.4,.4);
 float bed=.5,bed2=.5;if(d<60.){bed=texture(tNoise,P.xz/173.).r;bed2=texture(tNoise,P.xz/39.).a;}vec3 sand=mix(vec3(.60,.53,.39),vec3(.42,.39,.29),bed);sand=mix(sand,vec3(.055,.075,.05),smoothstep(.53,.66,bed+bed2*.16-.05)*smoothstep(.8,4.,d));
 if(uBio>.5)sand*=.35;sand=mix(sand,vec3(.17,.17,.16),uMurk.w*.8);
 float ca=1.;if(dist<700.&&d<14.){float c1=texture(tNoise,P.xz/9.+uTime*.021).g,c2=texture(tNoise,P.xz/7.-uTime*.017).g;ca=mix(1.,.55+3.4*pow(min(c1,c2)*1.25,4.),smoothstep(700.,250.,dist)*smoothstep(0.,1.5,d)*smoothstep(14.,4.,d)*vis);}
 vec3 T=exp(-ab*d*(mv+ms));vec3 floorL=sand*Ed*ca/PI*.62*T;vec3 col=floorL+body*(1.-T.g*T.b)+uShal*Ed*.020*(1.-exp(-d*.5))*T.g*(1.-uMurk.w)+uMurk.rgb*Ed*uMurk.w*(1.-T.g);
 /* foam: breaking crests, shoreline, wakes */
 float sdv=99.;
 float J=texture(tA0,q/${f1(CAS[0].L)}).w,J1=texture(tA1,q/${f1(CAS[1].L)}).w;float crest=1.-(1.-(1.-J)*uAmp.x*mix(.06,1.,sh))*(1.-(1.-J1)*a1);
 float far=smoothstep(500.,2600.,dist),ft=.5,ft2=.5,ft3=texture(tNoise,wq/vec2(260.,60.)).r;if(far<1.||dep<9.){ft=texture(tNoise,q/23.+g*.6).g;ft2=texture(tNoise,q/6.1-g*.4).g;}float lace=ft*.6+ft2*.55;
 float fo=smoothstep(uFoam,uFoam+.42,crest+(ft3-.5)*.7+(gust-.5)*.5)*smoothstep(.50,.78,lace);
 fo=mix(fo,smoothstep(uFoam-.1,uFoam+.55,crest+(ft3-.5)*.7+(gust-.5)*.5)*.30,far);
 if(dep<16.){float sw=.5+.5*sin(uTime*.55+texture(tNoise,P.xz/310.).r*14.);float gs=1.;{vec2 w0=wuv(P.xz);float e1=1./4096.;gs=length(vec2(textureLod(tHeight,w0+vec2(e1,0),0.).r-textureLod(tHeight,w0-vec2(e1,0),0.).r,textureLod(tHeight,w0+vec2(0,e1),0.).r-textureLod(tHeight,w0-vec2(0,e1),0.).r))/20.;}float sd=dep+vH*.6;float ds=sd/max(gs,.012);sd=max(sd,ds*.085);float sf=smoothstep(1.9+sw*1.2,.1,sd)*smoothstep(.36,.66,lace+.34*smoothstep(1.4,0.,sd));sf=max(sf,smoothstep(.34,.0,abs(sd-1.2-sw*2.3))*.55*smoothstep(.4,.7,lace));if(uLvl>5.)sf*=.25;
 fo=max(fo,sf*mix(.5,1.,sh)*smoothstep(-1.5,0.,sd+1.2));sdv=sd;}
 vec2 wk=(P.xz-uWakeA.xy)*uWakeA.z;if(max(abs(wk.x),abs(wk.y))<.49){float w=texture(tWake,wk+.5).r;fo=max(fo,smoothstep(.02,.75,w*(.45+.9*lace))*min(1.,w*2.4));}
 /* ship: bow wave and turbulent trail, computed directly */
 if(uShipB.z>.5){vec2 r=P.xz-uShip.xy;vec2 f=uShip.zw;float al=-dot(r,f),la=dot(r,vec2(-f.y,f.x));float L=uShipB.x,Wd=uShipB.y;if(al>-L*.6&&al<1500.){
  float b=al+L*.5;float vee=smoothstep(3.+b*.03,0.,abs(abs(la)-Wd*.45-b*.17))*smoothstep(520.,0.,b)*smoothstep(-2.,8.,b)*uShipB.w;float tr=smoothstep(Wd*.5+max(al,0.)*.018,Wd*.18,abs(la))*smoothstep(-L*.5,-L*.4,al)*smoothstep(1500.,60.,al)*step(L*.42,al+L*.0)*uShipB.w;
  float side=smoothstep(3.2,0.,abs(abs(la)-Wd*.5*sqrt(sat(1.-pow(abs(al)/(L*.52),3.)))))*step(abs(al),L*.52)*(.35+.65*uShipB.w);
  fo=max(fo,max(vee*.8,max(tr*.72,side*.8))*smoothstep(.34,.72,lace+.2));}}
 fo=sat(fo);
 vec3 fc=vec3(.86,.89,.90)*(uSunCol*max(dot(normalize(N+vec3(0,.6,0)),uSun),0.)*vis/PI+amU*.9);
 col=mix(col,rf,F)+sp*(1.-fo*.9);
 if(uFlash>.001)col+=vec3(.6,.7,1.)*uFlash*(F*1.1+.02);
 if(uBeam.w>.001){vec3 bd=P-uBeamP;float bl=length(bd.xz);float al=dot(bd.xz/bl,uBeam.xz);col+=vec3(1.,.84,.55)*uBeam.w*smoothstep(.9975,.99995,abs(al))*exp(-bl/2600.)*(.10+fo*1.2+F*.8);}
 if(uGlow>.001){float w=0.;vec2 k=(P.xz-uWakeA.xy)*uWakeA.z;if(max(abs(k.x),abs(k.y))<.49)w=texture(tWake,k+.5).r;col+=vec3(.02,.55,.75)*uGlow*(w*w*.9*(.4+lace)+smoothstep(.60,.86,lace)*smoothstep(3.6,.4,sdv)*.16+fo*.24);}
 col=mix(col,fc,fo*.93);
 /* thin water at the very edge melts into wet sand */
 float ed=smoothstep(.0,.55,dep+vH*.3);vec3 ws=sand*.42*(uSunCol*max(uSun.y,0.)*vis/PI+amU);col=mix(ws*.8+rf*.12*F,col,mix(ed,1.,fo));
 o=vec4(max(col,0.),.75);}`;
const seaMatU={tA0:u(CAS[0].a.texture),tA1:u(CAS[1].a.texture),tA2:u(CAS[2].a.texture),tB0:u(CAS[0].b.texture),tB1:u(CAS[1].b.texture),tB2:u(CAS[2].b.texture),tWake:u(null),tOp:u(null),uVPc:u(new M4),uWakeA:u(new V4(0,0,1/300,0)),
 ...seaU,uLvl:u(0),uCen:u(new V2),uFoam:u(.75),uMurk:u(new V4(.010,.018,.020,0)),uBio:u(0),uGlow:u(0),uShip:u(new V4(0,0,1,0)),uShipB:u(new V4(62,11,0,1)),uSea:u(new V3(.0022,.0085,.0135)),uShal:u(new V3(.10,.55,.50))};
const seaMat=mat(SEA_VS,SEA_FS.replace('uniform vec3 uSea','uniform float uGlow;uniform vec4 uMurk;uniform vec3 uSea'),seaMatU);
const sea=new THREE.Mesh(seaGeo,seaMat);sea.frustumCulled=false;sea.renderOrder=20;
/* crater lake: same water, higher up and very calm */
const LAKE={x:6250,z:-375,y:640,r:520};
const lakeMat=mat(SEA_VS,SEA_FS.replace('uniform vec3 uSea','uniform float uGlow;uniform vec4 uMurk;uniform vec3 uSea'),{...seaMatU,tOp:u(null),uVPc:u(new M4),uLvl:u(LAKE.y),uCen:u(new V2(LAKE.x,LAKE.z)),uBio:u(1),uAmp:u(new V3(.0,.16,.42)),uFoam:u(9),uSea:u(new V3(.0016,.0105,.0120)),uShal:u(new V3(.08,.62,.60))});
const lakeGeo=(()=>{const g=new THREE.CircleGeometry(LAKE.r,96);g.rotateX(-Math.PI/2);return g})();
const lake=new THREE.Mesh(lakeGeo,lakeMat);lake.position.set(0,0,0);lake.frustumCulled=false;lake.renderOrder=19;
const LAKES=[LAKE,{x:-17450,z:-2290,y:185,r:600}];LAKE.m=lake;
{const L=LAKES[1],m=mat(SEA_VS,SEA_FS.replace('uniform vec3 uSea','uniform float uGlow;uniform vec4 uMurk;uniform vec3 uSea'),{...lakeMat.uniforms,tOp:u(null),uVPc:u(new M4),uLvl:u(L.y),uCen:u(new V2(L.x,L.z)),uSea:u(new V3(.0020,.0095,.0105)),uShal:u(new V3(.10,.42,.40))});const g=new THREE.CircleGeometry(L.r,72);g.rotateX(-Math.PI/2);L.m=new THREE.Mesh(g,m);L.m.frustumCulled=false;L.m.renderOrder=19}
const waterLevel=(x,z)=>{for(const L of LAKES)if(Math.hypot(x-L.x,z-L.z)<L.r)return L.y;return 0};
/* foam that stays on the water behind the floats */
const WK=512,WKS=300;let wkA=RT(WK,WK,{x:{type:HF}}),wkB=RT(WK,WK,{x:{type:HF}});const wkO=new V2(0,0);
const wakePass=pass(`uniform sampler2D t;uniform vec2 uOff;uniform float uFade;uniform vec4 uS[4];out vec4 o;void main(){vec2 p=gl_FragCoord.xy/${WK}.;vec2 q=p+uOff;float e=1./${WK}.;float v=0.;if(all(greaterThan(q,vec2(.004)))&&all(lessThan(q,vec2(.996)))){v=texture(t,q).r*.72+(texture(t,q+vec2(e,0)).r+texture(t,q-vec2(e,0)).r+texture(t,q+vec2(0,e)).r+texture(t,q-vec2(0,e)).r)*.07;}
 v*=uFade;vec2 w=(p-.5)*${WKS}.;for(int i=0;i<4;i++){float d=length(w-uS[i].xy);v=max(v,uS[i].w*smoothstep(uS[i].z,uS[i].z*.25,d));}o=vec4(min(v,1.),0,0,1);}`,{t:u(null),uOff:u(new V2),uFade:u(1),uS:u([new V4,new V4,new V4,new V4])});
function updateWake(cx,cz,dt,st){const s=WKS/WK,nx=Math.round(cx/s)*s,nz=Math.round(cz/s)*s;wakePass.u.uOff.value.set((nx-wkO.x)/WKS,(nz-wkO.y)/WKS);wkO.set(nx,nz);wakePass.u.t.value=wkA.texture;wakePass.u.uFade.value=Math.exp(-dt/7.5);
 for(let i=0;i<4;i++){const q=st[i];if(q)wakePass.u.uS.value[i].set(q[0]-nx,q[1]-nz,q[2],q[3]);else wakePass.u.uS.value[i].set(0,0,1,0)}wakePass.run(wkB);[wkA,wkB]=[wkB,wkA];seaMatU.tWake.value=wkA.texture;for(const L of LAKES)L.m.material.uniforms.tWake.value=wkA.texture;seaMatU.uWakeA.value.set(nx,nz,1/WKS,0)}
