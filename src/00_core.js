import * as THREE from 'three';
/* =====================================================================
   UNDELIVERED  -  a small seaplane adventure
   Everything you see is generated in code: no models, photos or audio files.
   Sections: core, sky, clouds, sea, land, builder, plane, world, flight,
   effects, sound, story, interface, main loop.
   ===================================================================== */
const {Vector2:V2,Vector3:V3,Vector4:V4,Matrix4:M4,Quaternion:Quat,Euler}=THREE;
const TAU=Math.PI*2,DEG=Math.PI/180;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const WORLD=40960,CELL=10,MAPN=4096,HOLD=!!window.HOLD;
const $=id=>document.getElementById(id);
/* loading steps give the browser a moment to paint */
let loadN=0;const step=async t=>{loadN++;$('loadt').textContent=t;$('bar').style.clipPath=`inset(0 ${Math.max(0,100-loadN*7.2)}% 0 0)`;await new Promise(r=>setTimeout(r,30))};
await Promise.race([document.fonts.load('700 90px "Josefin Sans"'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});

const canvas=$('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,depth:false,powerPreference:'high-performance'});
renderer.autoClear=false;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.sortObjects=true;
renderer.info.autoReset=false;
const gl=renderer.getContext();
gl.getExtension('OES_texture_float_linear');gl.getExtension('EXT_color_buffer_float');
const mxA=renderer.capabilities.getMaxAnisotropy(),ANISO=Math.min(4,mxA),ANISO2=Math.min(2,mxA);

/* ---- uniforms every material shares ---- */
const u=v=>({value:v});
const G={uTime:u(0),uFrame:u(0),uCam:u(new V3),uSun:u(new V3(.5,.5,0)),uSunCol:u(new V3(8,7.5,7)),uSunHi:u(new V3(8,7.5,7)),
 uSkySun:u(new V3(.5,.5,0)),uMoon:u(new V3(0,1,0)),uNight:u(0),uTG:u(new V4(0,0,1,0)),uFlash:u(0),uFlashP:u(new V3),uRain:u(0),
 tHeight:u(null),tNrm:u(null),tCeil:u(null),tCSh:u(null),uCSA:u(new V3(0,0,1/16000)),tPano:u(null),tNoise:u(null),tSky:u(null),
 tShel:u(null),tBio:u(null),tBio2:u(null),tWx:u(null),tC3:u(null),
 uCl:u(new V4(1100,2100,.5,.035)),uCl2:u(new V4(.35,1,0,0)),
 uHaze:u(new V4(2.2e-5,700,.72,1)),uHazeCol:u(new V3(1,1,1)),
 tShA:u(null),uShA:u(new M4),tShB:u(null),uShB:u(new M4),tShC:u(null),uShC:u(new M4),uShOn:u(new V3(0,0,0)),
 uBeam:u(new V4(0,0,0,0)),uBeamP:u(new V3)};

const HEAD=`precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;
#define PI 3.14159265
#define TAU 6.2831853
#define sat(x) clamp(x,0.,1.)
uniform float uTime,uFrame,uNight,uFlash,uRain;uniform vec4 uTG;uniform vec3 uCam,uSun,uSunCol,uSunHi,uSkySun,uMoon,uCSA,uHazeCol,uFlashP,uBeamP;
uniform sampler2D tHeight,tNrm,tCeil,tCSh,tPano,tNoise,tSky,tShel,tBio,tBio2,tWx,tShA,tShB,tShC;uniform sampler3D tC3;
uniform vec4 uCl,uCl2,uHaze,uBeam;uniform mat4 uShA,uShB,uShC;uniform vec3 uShOn;
vec2 wuv(vec2 p){return p/40960.+.5;}
bool badf(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}bool bad3(vec3 c){return badf(c.r)||badf(c.g)||badf(c.b);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
/* smooth (B-spline) terrain height from four bilinear taps */
float terr(vec2 p){vec2 q=wuv(p)*4096.-.5,i=floor(q),f=q-i;vec2 f2=f*f,f3=f2*f;
 vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.,w3=f3/6.;
 vec2 a=w0+w1,b=w2+w3;vec2 c=(i-.5+w1/a)/4096.,d=(i+1.5+w3/b)/4096.;
 return a.y*(a.x*textureLod(tHeight,c,0.).r+b.x*textureLod(tHeight,vec2(d.x,c.y),0.).r)
  +b.y*(a.x*textureLod(tHeight,vec2(c.x,d.y),0.).r+b.x*textureLod(tHeight,d,0.).r);}
vec2 dirUv(vec3 d){return vec2(atan(d.z,d.x)/TAU+.5,acos(clamp(d.y,-1.,1.))/PI);}
vec3 pano(vec3 d,float l){return textureLod(tPano,dirUv(d),l).rgb;}
vec3 skyLut(vec3 d){float el=asin(clamp(d.y,-1.,1.));float v=.5+.5*sign(el)*sqrt(abs(el)/(PI*.5));
 float c=clamp(dot(normalize(d.xz+1e-5),normalize(uSkySun.xz+1e-5)),-1.,1.);return texture(tSky,vec2(acos(c)/PI,v)).rgb;}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*k*sqrt(k));}
`;
/* light that reaches a point: mountains, clouds and nearby objects can all block it */
const LIGHT=`
float farVis(vec3 p){vec2 c=textureLod(tCeil,wuv(p.xz),0.).rg;float s=smoothstep(-1.,1.,(p.y-c.r)/c.g);
 vec2 q=p.xz-uSun.xz/max(uSun.y,.12)*p.y;vec2 k=(q-uCSA.xy)*uCSA.z;float e=smoothstep(.5,.42,max(abs(k.x),abs(k.y)));
 float cs=mix(1.,textureLod(tCSh,k+.5,0.).r,e);cs=mix(cs,1.,smoothstep(uCl.x,uCl.y,p.y));return s*cs;}
/* a small spiral, turned a little every frame; the frames are averaged later */
float shTap(sampler2D t,vec3 c,float r,vec2 px){float s=0.,a=ign(px+mod(uFrame,16.)*5.588238)*TAU;vec2 d=vec2(cos(a),sin(a))*r;
 for(int i=0;i<5;i++){s+=step(c.z,textureLod(t,c.xy+d*sqrt((float(i)+.5)*.2),0.).r);d=vec2(-.7373688*d.x-.6754903*d.y,.6754903*d.x-.7373688*d.y);}return s*.2;}
float nearVis(vec3 p,vec3 n,vec2 px){float v=1.;
 /* the plane: sharp on itself, softer and paler the further its shadow falls */if(uShOn.x>0.){vec4 q=uShA*vec4(p+n*.035,1.);vec3 c=q.xyz*.5+.5;vec2 e=abs(c.xy-.5);if(c.z>.01&&max(e.x,e.y)<.49){float D=max(c.z-.49,0.)*59.;v=mix(1.,shTap(tShA,vec3(c.xy,min(c.z-.0011,.9995)),min(.034+max(D-8.,0.)*.0047,1.5)*uShOn.x,px),min(1.,170./max(D,1.)));}}
 float k=0.;if(uShOn.y>.5){vec4 q=uShB*vec4(p+n*.45,1.);vec3 c=q.xyz*.5+.5;vec2 e=abs(c.xy-.5);k=c.z<1.?smoothstep(.5,.44,max(e.x,e.y)):0.;if(k>0.)v*=mix(1.,shTap(tShB,c-vec3(0,0,.0011),.0011,px),k);}
 /* further out: woods, streets and towers over the next kilometre */if(k<1.&&uShOn.z>.5){vec4 q=uShC*vec4(p+n*1.4+uSun*.8,1.);vec3 c=q.xyz*.5+.5;vec2 e=abs(c.xy-.5);float f=c.z<1.?smoothstep(.5,.43,max(e.x,e.y))*(1.-k):0.;if(f>0.)v*=mix(1.,shTap(tShC,c-vec3(0,0,.0005),.0008,px),f);}
 return v;}
vec3 amb(vec3 n){vec3 a=pano(n,6.2);return mix(vec3(dot(a,vec3(.30,.50,.20))),a,.60)*(1.28+uNight*1.9);}
/* one physically based surface used by everything solid */
vec3 surf(vec3 P,vec3 N,vec3 V,vec3 alb,float ro,float me,float ao,float vis){
 vec3 L=uSun,H=normalize(L+V);float nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),lh=max(dot(L,H),0.);
 vec3 f0=mix(vec3(.04),alb,me);vec3 dif=alb*(1.-me);
 float a=max(ro*ro,.02),a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(PI*d*d);float k=a*.5;float Vis=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
 vec3 F=f0+(1.-f0)*pow(max(1.-lh,0.),5.);
 vec3 c=(dif/PI+D*Vis*F)*uSunCol*nl*vis;
 vec3 Fr=f0+(max(vec3(1.-ro),f0)-f0)*pow(max(1.-nv,0.),5.);vec3 R=reflect(-V,N);
 float so=sat(pow(max(nv+ao,0.),exp2(-16.*ro-1.))-1.+ao);
 vec3 am=amb(N);c+=dif*am*ao;/* rough things mirror nothing you could make out */c+=(ro>.8?am*.74:pano(R,ro*6.5))*(Fr*(1.-ro*.45))*so;
 /* bounce from the sunlit ground or sea */
 c+=dif*uSunCol*(max(uSun.y,0.)*.8+.06)*vec3(.100,.084,.060)*sat(.5-N.y*.5)*ao;/* and what every sunlit thing around throws back into the shade */c+=dif*uSunCol*max(uSun.y,0.)*vec3(.0235,.0205,.0165)*ao;
 /* lamplight in the nearest town after dark */if(uTG.w>.001){vec2 q=P.xz-uTG.xy;float g=uTG.w*exp(-dot(q,q)/(uTG.z*uTG.z));c+=dif*vec3(1.,.55,.24)*g*exp(-max(P.y-9.,0.)/16.)*(.75+.25*N.y)*ao;}
 if(uFlash>.001){vec3 l=normalize(uFlashP-P);c+=dif*vec3(.75,.85,1.)*uFlash*(max(dot(N,l),0.)*.8+.12);}
 return c;}
`;
const FSV=`in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`;
const fsCam=new THREE.Camera(),fsScene=new THREE.Scene(),fsGeo=new THREE.BufferGeometry();
fsGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const fsMesh=new THREE.Mesh(fsGeo);fsMesh.frustumCulled=false;fsScene.add(fsMesh);
const mat=(vs,fs,un={},o={})=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:HEAD+vs,fragmentShader:HEAD+fs,uniforms:Object.assign({},G,un),...o});
const pass=(fs,un={},o={})=>{const m=mat(FSV,fs,un,{depthTest:false,depthWrite:false,...o});
 return{m,u:m.uniforms,run(rt,layer=0){fsMesh.material=m;renderer.setRenderTarget(rt,layer);renderer.render(fsScene,fsCam)}}};
const HF=THREE.HalfFloatType,LIN=THREE.LinearFilter,NEA=THREE.NearestFilter,REP=THREE.RepeatWrapping,CLA=THREE.ClampToEdgeWrapping,MIP=THREE.LinearMipmapLinearFilter;
const RT=(w,h,o={})=>{const t=new THREE.WebGLRenderTarget(w,h,{type:HF,format:THREE.RGBAFormat,minFilter:o.mip?MIP:LIN,magFilter:LIN,generateMipmaps:!!o.mip,depthBuffer:false,wrapS:o.rep?REP:(o.wrapS||CLA),wrapT:o.rep?REP:CLA,...o.x});
 if(o.aniso)t.texture.anisotropy=o.aniso>1?ANISO2:ANISO;return t};

/* tileable noise sheet: perlin fbm, cellular fbm, fine grain, ridges */
const NOISE=`
vec2 g2(vec2 p,float per){p=mod(p,per);float a=h21(p+.5)*TAU;return vec2(cos(a),sin(a));}
float pt(vec2 p,float per){vec2 i=floor(p),f=fract(p);vec2 w=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(dot(g2(i,per),f),dot(g2(i+vec2(1,0),per),f-vec2(1,0)),w.x),mix(dot(g2(i+vec2(0,1),per),f-vec2(0,1)),dot(g2(i+vec2(1,1),per),f-vec2(1,1)),w.x),w.y)*1.5;}
float wt(vec2 p,float per){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,per);vec2 r=o+vec2(h21(c+3.3),h21(c+17.7))-f;d=min(d,dot(r,r));}return sqrt(d);}
float pf(vec2 p,float per,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*pt(p,per);p*=2.;per*=2.;a*=.5;p+=.0;}return s;}
float wf(vec2 p,float per,int o){float a=.55,s=0.;for(int i=0;i<o;i++){s+=a*(1.-wt(p,per));p*=2.;per*=2.;a*=.5;}return s;}
float rf(vec2 p,float per,int o){float a=.5,s=0.;for(int i=0;i<o;i++){float n=1.-abs(pt(p,per));s+=a*n*n;p*=2.;per*=2.;a*=.5;}return s;}
`;
const noiseRT=RT(512,512,{mip:1,rep:1,aniso:2,x:{type:THREE.UnsignedByteType}});
pass(NOISE+`out vec4 o;void main(){vec2 p=gl_FragCoord.xy/512.;o=vec4(sat(pf(p*6.,6.,6)*.75+.5),sat(wf(p*9.,9.,3)*1.05),sat(pf(p*48.,48.,3)*.8+.5),sat(rf(p*7.+pt(p*5.,5.)*.0,7.,6)*.95));}`).run(noiseRT);
G.tNoise.value=noiseRT.texture;
/* detail sheets: xy = normal, z = height, w = colour variation */
const detailSheet=(n,hexpr,k,pre='')=>{const a=RT(n,n,{rep:1}),b=RT(n,n,{mip:1,rep:1,aniso:1,x:{type:THREE.UnsignedByteType}});
 pass(NOISE+pre+`out vec4 o;void main(){vec2 p=gl_FragCoord.xy/${n}.;float h,v;${hexpr}o=vec4(h,v,0,1);}`).run(a);
 pass(`uniform sampler2D t;out vec4 o;void main(){vec2 p=gl_FragCoord.xy/${n}.,e=vec2(1./${n}.,0);vec2 c=texture(t,p).rg;
  float x=texture(t,p+e).r-texture(t,p-e).r,y=texture(t,p+e.yx).r-texture(t,p-e.yx).r;vec3 N=normalize(vec3(-x*${k.toFixed(1)},-y*${k.toFixed(1)},1.));o=vec4(N.xy*.5+.5,sat(c.r),sat(c.g));}`,{t:u(a.texture)}).run(b);a.dispose();return b.texture};
/* weathered rock: beds lying on each other, joints across them, broken edges and grit. v is up on a cliff face */
const tRock=detailSheet(1024,`vec2 w=vec2(pf(p*5.,5.,5),pf(p*5.+3.,5.,5));float r=rf(p*4.+w*.10,4.,7),f=pf(p*16.,16.,6),g=pf(p*3.+1.7,3.,3);
 vec3 A=beds(p+vec2(w.x*.030,0.),7.,pf(p*vec2(3.,2.),3.,4)*2.1,1.,.13),B=beds(p.xy+vec2(w.y*.022,.013),19.,pf(p*vec2(5.,4.)+2.,5.,4)*2.6,5.,.16);vec4 C=facet((p+w*.02)*31.,31.);
 float kA=smoothstep(.02,.30,g+.18),kB=smoothstep(.25,-.10,g);
 h=.10+.30*mix(.5,A.x,.35+.65*kA)+.20*mix(.5,B.x,.25+.75*kB)+.09*C.x+.34*r+.24*f;
 float cr=mix(1.,mix(.56,1.,A.y),.30+.70*kA)*mix(1.,mix(.70,1.,B.y),.25+.75*kB)*mix(.94,1.,C.y);h*=cr;
 v=.44+.42*pf(p*6.,6.,6)+(A.z-.5)*.26*(.4+.6*kA)+(B.z-.5)*.18-.22*(1.-cr);`,8.,`
/* flat-faced lumps with a seam between them: height, seam, id */
vec4 facet(vec2 p,float per){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.;vec2 r1=vec2(0),c1=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,per);vec2 r=o+vec2(h21(c+3.3),h21(c+17.7))*.86+.07-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;r1=r;c1=c;}else if(d<d2)d2=d;}float e=sqrt(d2)-sqrt(d1);vec2 t=vec2(h21(c1+1.1),h21(c1+6.2))-.5;return vec4(sat(.5+dot(r1,t)*1.5+(h21(c1+9.4)-.5)*.6),smoothstep(0.,.13,e),h21(c1+12.7),e);}
/* n beds one above the other, each cut into blocks of its own length: height, seam, id */
vec3 beds(vec2 p,float n,float wob,float sd,float sw){float y=p.y*n+wob,i=floor(y),f=y-i,ri=mod(i,n);float cnt=max(2.,floor(n*(.22+.50*h21(vec2(ri+.5,sd)))));float x=p.x*cnt+h21(vec2(ri+2.5,sd+3.))*7.,ix=mod(floor(x),cnt),fx=fract(x);
 float id=h21(vec2(ix*7.3+ri*3.1+.7,sd+ri*1.7)),rw=h21(vec2(ri+7.7,sd+9.));vec2 t=vec2(h21(vec2(id*91.,sd+.2)),h21(vec2(id*57.,sd+1.4)))-.5;
 float ex=min(fx,1.-fx)/cnt*n,ey=min(f,1.-f);return vec3(sat(.5+(rw-.5)*.55+(id-.5)*.55+(fx-.5)*t.x*.55+(f-.5)*(.35+t.y*.6)),smoothstep(0.,sw,min(ex*.9,ey)),id);}`);
const tGround=detailSheet(1024,`float a=pf(p*18.,18.,5),b=wf(p*46.,46.,3),c=pf(p*110.,110.,2);h=.4+.35*a+.45*(b-.4)+.18*c;v=.5+.55*pf(p*9.,9.,6)+.18*c;`,7.);
/* close-up turf: thousands of single blades lying every way, thicker in clumps */
const tTurf=detailSheet(1024,`float cl=1.-wt(p*9.,9.),cl2=1.-wt(p*23.+.3,23.);float a=blades(p*34.,34.,.13),b=blades(p*52.+.5,52.,.12),c=blades(p*80.+.25,80.,.13);h=max(max(a*(.55+.6*cl2),b*.86),c*.66);h=h*.80+cl*.16;v=sat(h*.75+cl*.30+pf(p*5.,5.,4)*.30);`,6.,`
float blades(vec2 p,float per,float wd){vec2 i=floor(p),f=fract(p);float h=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,per);float a=h21(c+1.7)*TAU;vec2 q=f-o-vec2(h21(c+3.3),h21(c+17.7)),d=vec2(cos(a),sin(a));float u=dot(q,d)/.82,t=u*.5+.5,w=dot(q,vec2(-d.y,d.x))+(h21(c+9.1)-.5)*.5*t*t;float m=smoothstep(wd*(1.15-t),wd*.30*(1.15-t),abs(w))*step(abs(u),1.);h=max(h,m*(.30+.70*t)*(.55+.45*h21(c+5.1)));}return h;}`);
