await step('Rolling out the clouds');
/* ===================== CLOUDS + HAZE: ray-marched, lit, shadow-casting ===================== */
{const n=96,rt=new THREE.WebGL3DRenderTarget(n,n,n,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,minFilter:LIN,magFilter:LIN,depthBuffer:false,wrapS:REP,wrapT:REP});
 rt.texture.wrapR=REP;
 const p=pass(`uniform float uZ;out vec4 o;
 vec3 hh(vec3 p,float n){p=mod(p,n);p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
 float pn(vec3 p,float n){vec3 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);float r=0.;
  #define Q(a) dot(hh(i+a,n)*2.-1.,f-a)
  return mix(mix(mix(Q(vec3(0,0,0)),Q(vec3(1,0,0)),w.x),mix(Q(vec3(0,1,0)),Q(vec3(1,1,0)),w.x),w.y),mix(mix(Q(vec3(0,0,1)),Q(vec3(1,0,1)),w.x),mix(Q(vec3(0,1,1)),Q(vec3(1,1,1)),w.x),w.y),w.z);}
 float wn(vec3 p,float n){vec3 i=floor(p),f=fract(p);float d=1.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=vec3(x,y,z);vec3 r=c+hh(i+c,n)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
 float wf(vec3 p,float n){return wn(p*n,n)*.625+wn(p*n*2.,n*2.)*.25+wn(p*n*4.,n*4.)*.125;}
 void main(){vec3 p=vec3(gl_FragCoord.xy,uZ+.5)/${n}.;float f=pn(p*4.,4.)*.55+pn(p*8.,8.)*.28+pn(p*16.,16.)*.16;f=sat(f*.95+.5);
  float w=wf(p,4.);float pw=sat((f-(1.-w)*.0)/(1.));pw=sat(mix(1.,f,.5)-(1.-w)*.62+.12);o=vec4(pw,w,wf(p,8.),wn(p*24.,24.));}`,{uZ:u(0)});
 for(let i=0;i<n;i++){p.u.uZ.value=i;p.run(rt,i)}G.tC3.value=rt.texture;}
const wxRT=RT(512,512,{mip:1,rep:1,x:{type:THREE.UnsignedByteType}});G.tWx.value=wxRT.texture;
pass(NOISE+`out vec4 o;void main(){vec2 p=gl_FragCoord.xy/512.;float a=pf(p*5.,5.,5),b=wf(p*11.,11.,3),c=pf(p*4.+.37,4.,4),d=pf(p*22.,22.,4);
 float k=sat(.5+a*.72+(b-.5)*.42+d*.10);o=vec4(k,sat(.5+c*.9),sat(.5+pf(p*3.+.7,3.,3)*.9),b);}`).run(wxRT);
/* cloud density shared by the view ray, light ray, ground shadows and reflections */
const CLOUD=`
uniform float uClType;float gT=0.;
/* under a closed sky the blue goes out of the light */
float overc(){return smoothstep(.80,.96,uCl.z);}
vec3 greyer(vec3 c,float k){float l=dot(c,vec3(.2126,.7152,.0722));return mix(c,vec3(.90,.965,1.03)*l*k,overc());}
float cloudD(vec3 p,bool fine){float h=(p.y-uCl.x)/(uCl.y-uCl.x);if(h<=-.02||h>=1.)return 0.;vec2 w=p.xz+uCl2.zw;vec4 wx=textureLod(tWx,w/21000.,0.);if(uClType<.5){vec4 b=textureLod(tWx,w/4700.+.37,0.);h-=(wx.a*.16+b.r*.20+textureLod(tC3,(p+vec3(uCl2.z,0.,uCl2.w)*1.05)/1150.,0.).g*.15)-.10;}if(h<=0.)return 0.;
 float cv=smoothstep(1.-uCl.z,1.-uCl.z+.34,wx.r);if(cv<=.001)return 0.;
 float top=mix(1.,mix(.28,1.,sat(wx.g*1.25-.12)*cv),uClType);
 float g=mix(smoothstep(0.,.22,h)*smoothstep(1.,.45,h),smoothstep(0.,.09,h)*smoothstep(top,top*.42,h),uClType);
 vec3 q=(p+vec3(uCl2.z,0.,uCl2.w)*1.05);float n=textureLod(tC3,q/2400.,0.).r;float n2=textureLod(tC3,q/760.+.31,0.).g;
 float d=cv*g-(1.-n)*.62-(1.-n2)*.36+.10;if(d<=0.)return 0.;
 if(fine){vec3 e=textureLod(tC3,q/255.+vec3(0,uTime*.0016,0),0.).gba;float k=mix(e.y,1.-e.y,sat(h*3.));d-=((1.-k)*.55+(1.-e.z)*.22)*uCl2.x*(1.-d*.6);if(d>0.&&gT<9000.){vec3 e2=textureLod(tC3,q/88.+vec3(.17,uTime*.0024,.4),0.).gba;float k2=mix(e2.y,1.-e2.y,sat(h*2.2));d-=((1.-k2)*.24+(1.-e2.z)*.11)*uCl2.x*(1.-d*.8);}return sat(d*5.2);}
 return sat(d*3.4);}
float cloudLight(vec3 p,vec3 l,float k){float s=0.,t=0.;float dt=38.;for(int i=0;i<5;i++){t+=dt;s+=cloudD(p+l*(t-dt*.5),false)*dt;dt*=1.72;}return s*uCl.w*k;}
vec3 cloudShadeO(vec3 p,float c,float d,vec3 skyA,vec3 gndA,float od){float h=sat((p.y-uCl.x)/(uCl.y-uCl.x));
 float a=exp(-od)*(hg(c,.78)*.62+hg(c,-.18)*.38)+exp(-od*.30)*.42*hg(c,.42)+exp(-od*.085)*.20*(1./(4.*PI))*1.6;
 float pw=1.-.55*exp(-d*6.-od*.6);vec3 s=uSunHi*a*pw*3.25;vec3 am=mix(gndA,skyA,.35+.65*h)*(.42+.62*h)*(1.-.30*d);if(uClType<.5){float th=textureLod(tWx,(p.xz+uCl2.zw)/3300.+.13,0.).r,t2=textureLod(tWx,(p.xz+uCl2.zw)/9100.+.61,0.).a;am*=mix(1.,.34+1.15*smoothstep(.30,.72,th*.55+t2*.45),overc());}
 vec3 r=s+am;if(uFlash>.001){vec3 q=uFlashP-p;r+=vec3(.6,.72,1.)*uFlash*6./(1.+dot(q,q)*1.2e-6);}return r;}
vec3 cloudShade(vec3 p,float c,float d,vec3 l,vec3 skyA,vec3 gndA){return cloudShadeO(p,c,d,skyA,gndA,cloudLight(p,l,1.));}
`;
const uClType=u(1);
let cshA=RT(384,384),cshB=RT(384,384);G.tCSh.value=cshA.texture;
const cshPass=pass(CLOUD+`uniform vec3 uNew;out vec4 o;void main(){vec2 g=(gl_FragCoord.xy/384.-.5)/uNew.z+uNew.xy;vec3 l=vec3(uSun.x,max(uSun.y,.12),uSun.z);l/=l.y;float s=0.;float th=uCl.y-uCl.x;
 for(int i=0;i<10;i++){float y=uCl.x+th*(float(i)+.5)/10.;s+=cloudD(vec3(g.x,0,g.y)+l*y,false);}s*=th/10.*length(l)*uCl.w;o=vec4(mix(.10,1.,exp(-s*.55)),0,0,1);}`,{uClType,uNew:u(new V3(0,0,1/18000))});
/* big pictures that change slowly are painted a strip at a time, on a second sheet that is swapped in when it is done */
function paintStrip(P,rt,k,n){if(n==1){P.run(rt);return}const h=rt.height/n;rt.scissorTest=true;rt.scissor.set(0,k*h,rt.width,h);P.run(rt);rt.scissorTest=false;rt.scissor.set(0,0,rt.width,rt.height)}
let cshK=0,panK=0;const STR=8;
function cloudShadow(all){const N=cshPass.u.uNew.value;if(all||cshK==0)N.set(Math.round(cam.position.x/200)*200,Math.round(cam.position.z/200)*200,1/18000);if(all){cshPass.run(cshB);cshK=STR}else paintStrip(cshPass,cshB,cshK++,STR);if(cshK>=STR){cshK=0;[cshA,cshB]=[cshB,cshA];G.tCSh.value=cshA.texture;G.uCSA.value.copy(N)}}
function paintPano(all){panB.texture.generateMipmaps=all||panK==STR-1;if(all){panoPass.run(panB);panK=STR}else paintStrip(panoPass,panB,panK++,STR);if(panK>=STR){panK=0;[panA,panB]=[panB,panA];G.tPano.value=panA.texture}}
/* 360 degree picture of the sky, blurred copies light the world and fill reflections */
const panoPass=pass(SKYCOL+CLOUD+`out vec4 o;void main(){vec2 q=gl_FragCoord.xy/vec2(512.,256.);float a=(q.x-.5)*TAU,t=q.y*PI;vec3 d=vec3(cos(a)*sin(t),cos(t),sin(a)*sin(t));
 vec3 r=vec3(d.x,abs(d.y),d.z);vec3 c=greyer(skyLut(normalize(vec3(r.x,max(r.y,.004),r.z)))+nightSky(r),.60);
 float cy=clamp(uCam.y*.25,20.,uCl.x-60.);vec3 ro=vec3(uCam.x,cy,uCam.z);float ta=(uCl.x-ro.y)/max(r.y,.012),tb=(uCl.y-ro.y)/max(r.y,.012);
 if(ta<30000.){tb=min(tb,ta+7000.);float T=1.;vec3 S=vec3(0);float ds=(tb-ta)/14.;vec3 hz=greyer(skyLut(normalize(vec3(r.x,.02,r.z)))+nightSky(vec3(0,.05,0)),.60);float cc=dot(r,uSun);
  for(int i=0;i<14;i++){vec3 p=ro+r*(ta+ds*(float(i)+.5));float k=cloudD(p,false);if(k>.01){float e=exp(-k*uCl.w*ds);vec3 l=cloudShade(p,cc,k,uSun,greyer(skyLut(vec3(0,1,0))*1.6+nightSky(vec3(0,1,0)),.80),hz*.5);S+=T*(1.-e)*l;T*=e;if(T<.03)break;}}
  float f=exp(-ta*uHaze.x*.55);c=mix(c,S+T*c,f);}
 if(d.y<0.){float k=smoothstep(0.,-.35,d.y);c=mix(c*.55,c*.10+uSunCol*max(uSun.y,0.)*vec3(.010,.020,.024)+vec3(0),k);}
 o=vec4(min(c,vec3(60.)),1);}`,{uClType});
/* half-resolution volume pass: haze with light shafts, then clouds */
const VOL=`uniform sampler2D tDepth,tHist;uniform mat4 uIVP,uPVP;uniform vec2 uRes;uniform vec3 uDCam;uniform float uSteps,uHistOk,uShaft;uniform float uClType2;
layout(location=0)out vec4 o;
vec3 rel(vec2 q,float z){vec4 p=uIVP*vec4(q*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}
void main(){vec2 q=gl_FragCoord.xy/uRes;float z=texture(tDepth,q).r;vec3 p=rel(q,z);float dist=length(p);vec3 rd=p/dist;bool sky=z>=.9999999;float ts=sky?60000.:dist;
 float jit=fract(ign(gl_FragCoord.xy)+uFrame*.61803399);vec3 ro=uCam;float cc=dot(rd,uSun);
 vec3 zen=greyer(skyLut(vec3(0,1,0))*1.5+nightSky(vec3(0,1,0)),.80);vec3 hd=normalize(vec3(rd.x,max(rd.y,.012),rd.z));vec3 hzc=greyer(skyLut(hd)+nightSky(hd),.60);
 /* clouds */
 float T=1.;vec3 S=vec3(0);float dc=0.,wc=0.;
 {float a=(uCl.x-ro.y)/rd.y,b=(uCl.y-ro.y)/rd.y;float t0=max(0.,min(a,b)),t1=max(a,b);if(ro.y>uCl.x&&ro.y<uCl.y)t0=0.;t1=min(min(t1,ts),t0+16000.);if(t0>42000.)t1=t0;
  if(t1>t0+1.){int N=int(uSteps);float len=t1-t0;float od=-1.;bool fresh=false;
   for(int i=0;i<N;i++){float f=(float(i)+jit)/float(N);float s=len*pow(f,1.45);float ds=len*(pow((float(i)+1.)/float(N),1.45)-pow(float(i)/float(N),1.45));vec3 x=ro+rd*(t0+s);
    gT=t0+s;float k=cloudD(x,gT<26000.);if(k>.004){float e=exp(-k*uCl.w*ds);if(!fresh)od=cloudLight(x,uSun,1.);fresh=!fresh;vec3 l=cloudShadeO(x,cc,k,zen,hzc*.45,od);float w=T*(1.-e);S+=w*l;dc+=w*(t0+s);wc+=w;T*=e;if(T<.012){T=0.;break;}}else fresh=false;}
   if(wc>0.)dc/=wc;}}
 if(wc<=0.)dc=ts;
 /* haze */
 float H=1.;vec3 A=vec3(0),Ac=vec3(0);float Hc=1.;bool got=false;float te=min(ts,sky?46000.:ts);
 {const int M=12;float t0=0.;float ph=hg(cc,uHaze.z)*.72+hg(cc,.1)*.28;vec3 amb0=hzc*uHazeCol;
  for(int i=0;i<M;i++){float f1=(float(i)+1.)/float(M);float t1=te*pow(f1,2.1);float ds=t1-t0;float tt=t0+ds*jit;vec3 x=ro+rd*tt;
   float dn=uHaze.x*exp(-max(x.y,0.)/uHaze.y)+4e-6;dn+=uRain*7e-5*exp(-max(x.y,0.)/1500.);float vis=tt<26000.?mix(1.,farVis(x),smoothstep(26000.,9000.,tt)):1.;
   if(!got&&t1>=dc){float d2=max(dc-t0,0.);float e=exp(-dn*d2);Ac=A+H*(1.-e)*(amb0+uSunCol*ph*vis*uHaze.w);Hc=H*e;got=true;}
   float e=exp(-dn*ds);vec3 src=amb0*mix(1.,.55+.45*vis,uShaft)+uSunCol*ph*vis*uHaze.w;
   if(uFlash>.001)src+=vec3(.55,.65,.95)*uFlash*.10;
   A+=H*(1.-e)*src;H*=e;t0=t1;}
  if(!got){Ac=A;Hc=H;}}
 /* lighthouse beam: solved exactly where the line of sight passes the shaft of light */
 vec3 bm=vec3(0);if(uBeam.w>.001){for(int i=0;i<2;i++){vec3 bd=vec3(uBeam.x,0.,uBeam.z)*(i==0?1.:-1.);vec3 w0=ro-uBeamP;float b=dot(rd,bd),d=dot(rd,w0),e=dot(bd,w0),den=max(1.-b*b,.0004);float t=(b*e-d)/den,sb=(e-b*d)/den;sb=max(sb,1.);t=dot(uBeamP+bd*sb-ro,rd);if(t<=0.||t>min(ts,dc+400.))continue;vec3 q1=ro+rd*t;float D=length(q1-uBeamP-bd*sb),R=1.1+sb*.017;float k=exp(-D*D/(R*R)*2.2);bm+=vec3(1.,.84,.55)*uBeam.w*k/(sqrt(den)+.05)*(1.6/(1.+sb*.010))*exp(-sb/3600.)*exp(-t*uHaze.x*.6);}
  float gd=length(uBeamP-ro);if(gd<ts+30.){float g=acos(clamp(dot(rd,(uBeamP-ro)/gd),-1.,1.));float fc=pow(max(dot(normalize(vec3(ro.x-uBeamP.x,0.,ro.z-uBeamP.z)),vec3(uBeam.x,0.,uBeam.z)),0.),700.)+pow(max(-dot(normalize(vec3(ro.x-uBeamP.x,0.,ro.z-uBeamP.z)),vec3(uBeam.x,0.,uBeam.z)),0.),700.);bm+=vec3(1.,.84,.55)*uBeam.w*(exp(-g*180.)*.9+exp(-g*34.)*fc*2.4+exp(-g*7.)*fc*.28);}}
 vec3 c;float tr;if(wc>0.){c=Ac+Hc*S+T*(A-Ac);tr=T*H;}else{c=A;tr=H;}
 vec4 r=vec4(min(c+bm*(.35+uRain*.5),vec3(500.)),tr);
 /* reuse last frame */
 if(uHistOk>.5){float dd=wc>0.&&T<.9?dc:min(ts,30000.);vec4 h=uPVP*vec4(rd*dd+uDCam,1.);vec2 hq=h.xy/h.w*.5+.5;
  if(h.w>0.&&all(greaterThan(hq,vec2(.002)))&&all(lessThan(hq,vec2(.998)))){vec4 hv=texture(tHist,hq);float k=.12+.5*smoothstep(.10,.5,abs(hv.a-r.a));r=mix(hv,r,k);}}
 o=r;}`;
let volA,volB;const volPass=pass(SKYCOL+CLOUD+LIGHT.split('float shTap')[0]+VOL,{tDepth:u(null),tHist:u(null),uIVP:u(new M4),uPVP:u(new M4),uRes:u(new V2),uDCam:u(new V3),uSteps:u(48),uHistOk:u(0),uShaft:u(1),uClType,uClType2:u(1)});
