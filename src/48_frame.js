/* ===================== FRAME: draw order, exposure, bloom, colour ===================== */
const scene=new THREE.Scene();scene.matrixWorldAutoUpdate=true;scene.add(land,sea,lake,skyMesh);
const cam=new THREE.PerspectiveCamera(56,1,1.4,62000);
const Q={scale:1,maxScale:1,samples:4,volDiv:2,steps:48,trees:1,auto:true};
let W=0,H=0,sceneRT,histOk=0;const PV=new M4,IVP=new M4,VP=new M4,pCam=new V3;
let blo=[],ldrRT;const lumRT=RT(64,64,{mip:1});let expA=RT(1,1,{x:{type:THREE.FloatType,minFilter:NEA,magFilter:NEA}}),expB=expA.clone();
function resize(force){const dpr=Math.min(window.devicePixelRatio||1,2),cw=innerWidth,ch=innerHeight;const w=Math.max(320,Math.round(cw*dpr*Q.scale/2)*2),h=Math.max(180,Math.round(ch*dpr*Q.scale/2)*2);
 if(w===W&&h===H&&!force)return;W=w;H=h;/* touching the canvas size wipes the screen, so only do it when the window itself changes */{const ow=Math.round(cw*dpr),oh=Math.round(ch*dpr);if(canvas.width!==ow||canvas.height!==oh){canvas.width=ow;canvas.height=oh;renderer.setViewport(0,0,ow,oh)}}
 cam.aspect=cw/ch;cam.updateProjectionMatrix();
 sceneRT?.dispose();sceneRT?.depthTexture?.dispose();sceneRT=new THREE.WebGLRenderTarget(W,H,{type:HF,minFilter:LIN,magFilter:LIN,samples:Q.samples,depthBuffer:true,stencilBuffer:false});sceneRT.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);sceneRT.depthTexture.minFilter=sceneRT.depthTexture.magFilter=NEA;
 volA?.dispose();volB?.dispose();const vw=Math.ceil(W/Q.volDiv),vh=Math.ceil(H/Q.volDiv);volA=RT(vw,vh);volB=RT(vw,vh);histOk=0;
 blo.forEach(b=>{b[0].dispose();b[1].dispose()});blo=[];let bw=W>>1,bh=H>>1;for(let i=0;i<6&&bw>7&&bh>7;i++){blo.push([RT(bw,bh),RT(bw,bh)]);bw>>=1;bh>>=1}
 ldrRT?.dispose();ldrRT=RT(W,H,{x:{type:THREE.UnsignedByteType}})}
const VOLUP=`uniform sampler2D tDepth,tVol;uniform vec2 uHR,uNF;
float lz(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
vec4 volUp(vec2 q){float z=lz(textureLod(tDepth,q,0.).r);vec2 h=q*uHR-.5,i=floor(h),f=h-i;vec4 s=vec4(0);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y);vec2 k=(i+o+.5)/uHR;float a=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+1e-4;float d=abs(lz(textureLod(tDepth,k,0.).r)-z)/z;a/=1e-3+d*d*40.+d;s+=textureLod(tVol,k,0.)*a;w+=a;}return s/w;}`;
const compU={tScene:u(null),tDepth:u(null),tVol:u(null),uHR:u(new V2),uNF:u(new V2(1.4,62000))};
const compPass=pass(VOLUP+`uniform sampler2D tScene;out vec4 o;void main(){vec2 q=gl_FragCoord.xy/vec2(textureSize(tScene,0));vec4 v=volUp(q);vec3 c=texture(tScene,q).rgb*pow(vec3(max(v.a,0.)),vec3(.82,1.,1.24))+v.rgb;/* one bad pixel must never black out the picture */if(!(c.r+c.g+c.b>=0.&&c.r+c.g+c.b<1e5))c=vec3(0.);o=vec4(min(c,vec3(600.)),1.);}`,compU);
let hdrRT;
const downPass=pass(`uniform sampler2D t;uniform float uFirst;out vec4 o;vec3 s(vec2 p){vec3 c=texture(t,p).rgb;if(uFirst>.5)c/=1.+max(c.r,max(c.g,c.b))*.035;return c;}
void main(){vec2 r=vec2(textureSize(t,0)),q=gl_FragCoord.xy*2./r,e=1./r;vec3 c=s(q)*.125;c+=(s(q+e*vec2(-1,-1))+s(q+e*vec2(1,-1))+s(q+e*vec2(-1,1))+s(q+e*vec2(1,1)))*.125;c+=(s(q+e*vec2(-2,0))+s(q+e*vec2(2,0))+s(q+e*vec2(0,-2))+s(q+e*vec2(0,2)))*.0625;c+=(s(q+e*vec2(-2,-2))+s(q+e*vec2(2,-2))+s(q+e*vec2(-2,2))+s(q+e*vec2(2,2)))*.03125;o=vec4(c,1);}`,{t:u(null),uFirst:u(0)});
const upPass=pass(`uniform sampler2D t,tL;uniform float uK;out vec4 o;void main(){vec2 r=vec2(textureSize(tL,0)),q=gl_FragCoord.xy/r,e=1./vec2(textureSize(t,0));vec3 c=texture(t,q).rgb*4.;c+=(texture(t,q+e*vec2(1,0)).rgb+texture(t,q-e*vec2(1,0)).rgb+texture(t,q+e*vec2(0,1)).rgb+texture(t,q-e*vec2(0,1)).rgb)*2.;c+=texture(t,q+e).rgb+texture(t,q-e).rgb+texture(t,q+e*vec2(1,-1)).rgb+texture(t,q-e*vec2(1,-1)).rgb;o=vec4(mix(texture(tL,q).rgb,c/16.,uK),1);}`,{t:u(null),tL:u(null),uK:u(.62)});
const lumPass=pass(`uniform sampler2D t;out vec4 o;void main(){vec2 q=gl_FragCoord.xy/64.;vec3 c=texture(t,q).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float w=exp(-dot(q-.5,q-.5)*3.);o=vec4(log(max(l,1e-5))*w,w,0,1);}`,{t:u(null)});
const expPass=pass(`uniform sampler2D t,tP;uniform float uK;out vec4 o;void main(){vec4 a=textureLod(t,vec2(.5),6.);float l=a.r/max(a.g,1e-4);float p=texture(tP,vec2(.5)).r;if(!(l>-30.&&l<30.))l=-1.;if(!(p>-30.&&p<30.))p=l;o=vec4(mix(p,l,uK),0,0,1);}`,{t:u(null),tP:u(null),uK:u(1)});
const gradeU={t:u(null),tB:u(null),tE:u(null),uExp:u(1),uAd:u(.72),uBloom:u(.07),uTintS:u(new V3(1,1,1)),uTintH:u(new V3(1,1,1)),uSat:u(1.08),uCon:u(1.05),uVig:u(.32),uFade:u(0),uGrain:u(.018),uWetL:u(0),uAsp:u(1)};
const gradePass=pass(`uniform sampler2D t,tB,tE;uniform float uExp,uAd,uBloom,uSat,uCon,uVig,uFade,uGrain,uWetL,uAsp;uniform vec3 uTintS,uTintH;out vec4 o;
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;
 v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;
 float l=dot(v,vec3(.2126,.7152,.0722));vec3 k=mix(uTintS,uTintH,smoothstep(.15,.75,l));v=pow(max(v,0.)*k,vec3(uCon*1.12));l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*uSat*1.22;
 return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;}
void main(){vec2 r=vec2(textureSize(t,0)),q=gl_FragCoord.xy/r;
 if(uWetL>.01){vec2 g=q*vec2(uAsp,1.)*7.;for(int k=0;k<2;k++){vec2 i=floor(g),f=fract(g);float n=h21(i+float(k)*9.1);float tm=fract(uTime*.35+n*7.);vec2 c=vec2(h21(i+2.),h21(i+5.))*.6+.2;c.y+=.12*(1.-tm);float d=length(f-c);float s=.13*n*step(.62,n)*smoothstep(1.,.2,tm);if(d<s){vec2 e=(f-c)/s;q+=e*(1.-dot(e,e))*-.055*uWetL;}g=g*1.7+3.;}}
 float e=uExp*pow(.18/max(exp(texture(tE,vec2(.5)).r),3e-4),uAd);vec3 c=texture(t,q).rgb;vec3 b=texture(tB,q).rgb;c=mix(c,b,uBloom);c*=e;vec2 v=(q-.5)*vec2(1.,.82);c*=1.-uVig*smoothstep(.08,.62,dot(v,v)*1.55);
 c=agx(c);c+=(h21(gl_FragCoord.xy+fract(uTime)*311.)-.5)*uGrain*(1.-.5*c);c*=1.-uFade;o=vec4(sat(c),1);}`,gradeU);
const outPass=pass(`uniform sampler2D t;uniform vec2 uOut;out vec4 o;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec2 q=gl_FragCoord.xy/uOut,e=1./vec2(textureSize(t,0));vec3 m=texture(t,q).rgb;float n=L(textureOffset(t,q,ivec2(0,1)).rgb),s=L(textureOffset(t,q,ivec2(0,-1)).rgb),w=L(textureOffset(t,q,ivec2(-1,0)).rgb),ea=L(textureOffset(t,q,ivec2(1,0)).rgb),c=L(m);
 float mx=max(c,max(max(n,s),max(w,ea))),mn=min(c,min(min(n,s),min(w,ea)));float rg=mx-mn;if(rg<max(.05,mx*.13)){vec3 b=(texture(t,q+e*vec2(0,1)).rgb+texture(t,q-e*vec2(0,1)).rgb+texture(t,q+e*vec2(1,0)).rgb+texture(t,q-e*vec2(1,0)).rgb)*.25;o=vec4(m+(m-b)*.32,1);return;}
 vec2 d=vec2(-(n-s),(w-ea));float dm=1./(min(abs(d.x),abs(d.y))+max((n+s+w+ea)*.03125,.0078));d=clamp(d*dm,-6.,6.)*e;vec3 A=.5*(texture(t,q+d*-.16667).rgb+texture(t,q+d*.16667).rgb);vec3 B=A*.5+.25*(texture(t,q+d*-.5).rgb+texture(t,q+d*.5).rgb);float l=L(B);o=vec4(l<mn||l>mx?A:B,1);}`,{t:u(null),uOut:u(new V2)});

/* ---- a "look" is the time of day plus the weather; the story blends between them ---- */
const LK={el:14,az:115,cov:.42,base:1150,top:2050,den:.034,ero:.34,type:1,haze:2.6e-5,hh:650,hz:1,hc:[1,1,1],mie:1,sea:[.9,.9,1],foam:.74,exp:1.32,ad:.72,sat:1.06,con:1.05,ts:[1,1,1],th:[1,1,1],night:0,star:0,rain:0,moon:[40,200],glow:0,wind:9,bloom:.07,snow:1050};
const look=structuredClone(LK);
const mixLook=(a,b,t)=>{for(const k in LK){const x=a[k]??LK[k],y=b[k]??LK[k];look[k]=Array.isArray(LK[k])?LK[k].map((_,i)=>lerp(x[i],y[i],t)):lerp(x,y,t)}return look};
const sph=(e,a,o)=>{e*=DEG;a*=DEG;return o.set(Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a))};
let ceilKey=1e9,panoTick=0,windT=0;const _s=new V3;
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
 if(first)histOk=0;
 renderer.info.reset();G.uFrame.value=(G.uFrame.value+1)%1024;cam.updateMatrixWorld();G.uCam.value.copy(cam.position);
 skyPass.u.uAlt.value=clamp(cam.position.y*.001,.03,3);skyPass.run(skyRT);
 updateWaves(G.uTime.value);
 const k=G.uSun.value;const key=Math.round(k.x*170)*1e6+Math.round(k.y*170)*1e3+Math.round(k.z*170);if(key!==ceilKey||first){ceilKey=key;ceilPass.run(ceilRT)}
 G.uCSA.value.set(Math.round(cam.position.x/200)*200,Math.round(cam.position.z/200)*200,1/18000);if(panoTick%2==0||first)cshPass.run(cshRT);
 if(panoTick%4==0||first)panoPass.run(panoRT);panoTick++;
 hooks.shadow&&hooks.shadow();
 sea.material.uniforms.uCen.value.set(cam.position.x,cam.position.z);updateLand(cam);lake.visible=cam.position.distanceTo(_s.set(LAKE.x,LAKE.y,LAKE.z))<9000&&cam.position.y>LAKE.y-20;
 VP.copy(cam.matrixWorldInverse);VP.elements[12]=VP.elements[13]=VP.elements[14]=0;VP.premultiply(cam.projectionMatrix);IVP.copy(VP).invert();skyMat.uniforms.uISky.value.copy(IVP);
 renderer.setRenderTarget(sceneRT);renderer.setClearColor(0,0);renderer.clear(true,true,false);renderer.render(scene,cam);
 const v=volPass.u;v.tDepth.value=sceneRT.depthTexture;v.tHist.value=volA.texture;v.uIVP.value.copy(IVP);v.uPVP.value.copy(PV);v.uRes.value.set(volA.width,volA.height);v.uDCam.value.copy(cam.position).sub(pCam);v.uSteps.value=Q.steps;v.uHistOk.value=histOk;volPass.run(volB);[volA,volB]=[volB,volA];histOk=1;PV.copy(VP);pCam.copy(cam.position);
 if(!hdrRT||hdrRT.width!==W||hdrRT.height!==H){hdrRT?.dispose();hdrRT=RT(W,H)}
 compU.tScene.value=sceneRT.texture;compU.tDepth.value=sceneRT.depthTexture;compU.tVol.value=volA.texture;compU.uHR.value.set(volA.width,volA.height);compU.uNF.value.set(cam.near,cam.far);compPass.run(hdrRT);
 let src=hdrRT;blo.forEach((b,i)=>{downPass.u.t.value=src.texture;downPass.u.uFirst.value=i==0?1:0;downPass.run(b[0]);src=b[0]});
 let up=blo[blo.length-1][0];for(let i=blo.length-2;i>=0;i--){upPass.u.t.value=up.texture;upPass.u.tL.value=blo[i][0].texture;upPass.run(blo[i][1]);up=blo[i][1]}
 lumPass.u.t.value=blo[Math.min(2,blo.length-1)][0].texture;lumPass.run(lumRT);expPass.u.t.value=lumRT.texture;expPass.u.tP.value=expA.texture;expPass.u.uK.value=first?1:1-Math.exp(-dt*1.6);expPass.run(expB);[expA,expB]=[expB,expA];
 gradeU.t.value=hdrRT.texture;gradeU.tB.value=up.texture;gradeU.tE.value=expA.texture;gradeU.uAsp.value=cam.aspect;gradePass.run(ldrRT);
 outPass.u.t.value=ldrRT.texture;outPass.u.uOut.value.set(canvas.width,canvas.height);outPass.run(null)}
