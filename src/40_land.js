await step('Raising the islands');
/* ===================== LAND ===================== */
async function inflate(id){const b=atob($(id).textContent.trim()),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
 return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
const HM=new Float32Array(MAPN*MAPN),FLOW=new Uint8Array(MAPN*MAPN/4);
{const b=await inflate('mapH'),n=MAPN,m=n*n,q=new Int32Array(m);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,z=b[k]|b[k+m]<<8,r=z&1?-((z+1)>>1):z>>1;const l=i?q[k-1]:0,up=j?q[k-n]:0,ul=i&&j?q[k-n-1]:0;q[k]=r+(i&&j?l+up-ul:i?l:up)}
 for(let k=0;k<m;k++)HM[k]=q[k]*.125-64;
 const w=await inflate('mapW'),h=n/2;for(let j=0;j<h;j++){let a=0;for(let i=0;i<h;i++){a=(a+w[j*h+i])&255;FLOW[j*h+i]=a*17}}}
/* clear the rocks that would block the way into the sea canyon */
for(const[x,z,r]of[[1690,4870,190],[1650,5190,170],[1420,5190,120],[915,6375,150]]){const c=(x/WORLD+.5)*MAPN,d=(z/WORLD+.5)*MAPN,q=Math.ceil(r/CELL);for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++){const k=Math.round(d+j)*MAPN+Math.round(c+i),t=Math.hypot(i,j)*CELL/r;if(t<1)HM[k]=Math.min(HM[k],lerp(-22,HM[k]>0?-14:HM[k],smooth(.6,1,t)))}}
const padLand=(x,z,r,h)=>{const c=(x/WORLD+.5)*MAPN,d=(z/WORLD+.5)*MAPN,q=Math.ceil(r*1.75/CELL);for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++){const k=Math.round(d+j)*MAPN+Math.round(c+i),t=Math.hypot(i,j)*CELL/r;if(t<1.7&&HM[k]>-.6)HM[k]=lerp(h,HM[k],smooth(.85,1.7,t))}};
for(const a of[[-2060,-14300,165,8.5],[15400,-13000,60,14],[-14900,-14480,150,127],[-1800,-14950,90,30]])padLand(...a);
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
/* the outer world: ice, desert, jungle, farmland, reefs, burning isles, shallows */
const boxW=(x,z,x0,x1,z0,z1,s=900)=>smooth(x0-s,x0,x)*smooth(x1+s,x1,x)*smooth(z0-s,z0,z)*smooth(z1+s,z1,z);
const segDist=(x,z,p)=>{let m=1e9;for(let k=0;k<p.length-1;k++){const[a,b]=p[k],[c,d]=p[k+1],dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));m=Math.min(m,Math.hypot(x-a-dx*t,z-b-dz*t))}return m};
const GLACIER=[[[620,-16010],[1300,-16600],[1700,-17400]],[[4480,-16420],[3600,-17000],[2300,-17500]]];
function regionAt(x,z){const ice=boxW(x,z,-12900,10500,-20480,-11600),jun=boxW(x,z,-8000,15300,12000,20480),des=boxW(x,z,11300,20480,-9000,7400),farm=boxW(x,z,-20480,-11300,-7500,9300);
 return{ice,des,jun,farm,ne:boxW(x,z,11200,20480,-20480,-10700,500)*(1-ice),nw:boxW(x,z,-20480,-13400,-20480,-9000,500)*(1-ice),se:boxW(x,z,12300,20480,8000,14300,500)*(1-jun*.0),sw:boxW(x,z,-20480,-8700,10300,20480,600)*(1-jun)}}
const BN=256,BIO=new Uint8Array(BN*BN*4),BIO2=new Uint8Array(BN*BN*4);for(let j=0;j<BN;j++)for(let i=0;i<BN;i++){const x=(i+.5)/BN*WORLD-WORLD/2,z=(j+.5)/BN*WORLD-WORLD/2,o=(j*BN+i)*4;let s=1e-4,b=[0,0,0,0];for(const k of ISL){const w=Math.exp(-Math.pow(Math.hypot(x-k.x,z-k.z)/k.r,4));s+=w;for(let c=0;c<4;c++)b[c]+=w*k.b[c]}b=b.map(v=>v/s);
 const R=regionAt(x,z);if(Math.max(Math.abs(x),Math.abs(z))>10300){const gl=Math.max(smooth(420,230,Math.min(...GLACIER.map(g=>segDist(x,z,g)))),smooth(1650,1250,Math.hypot(x-8300,z+14700)))*R.ice,kar=smooth(3300,2600,Math.hypot((x-7900)/1.2,z-14500)),at=smooth(1900,1500,Math.min(Math.hypot(x-12600,z-16300),Math.hypot(x-9700,z-18500)+350,Math.hypot(x-12100,z-19000)+500));
  b=[Math.max(R.ne*.85,R.se,gl),Math.max(R.jun*.25,kar*.85,at,R.sw*.35,R.nw*.3),R.des*.3+R.sw*.7+R.nw*.45+R.ne*.2+(1-Math.min(1,R.ice+R.jun+R.des+R.farm+R.ne+R.nw+R.se+R.sw))*.35,R.ice]}
 for(let c=0;c<4;c++)BIO[o+c]=clamp(b[c])*255;BIO2[o]=R.ice*255;BIO2[o+1]=R.des*255;BIO2[o+2]=Math.max(R.jun,R.sw*.35)*255;BIO2[o+3]=R.farm*255}
const bioTex=a=>{const t=new THREE.DataTexture(a,BN,BN);t.minFilter=t.magFilter=LIN;t.needsUpdate=true;return t};G.tBio.value=bioTex(BIO);G.tBio2.value=bioTex(BIO2);
/* sheltered water is calmer */
{const n=512;let a=new Float32Array(n*n);const s=MAPN/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let c=0;for(let y=0;y<s;y+=2)for(let x=0;x<s;x+=2)c+=HM[(j*s+y)*MAPN+i*s+x]>0?1:0;a[j*n+i]=c/(s*s/4)}
 const blur=(a,r)=>{const o=new Float32Array(n*n),t=new Float32Array(n*n);for(let j=0;j<n;j++){let s=0;for(let i=-r;i<n;i++){s+=i+r<n?a[j*n+i+r]:0;s-=i-r-1>=0?a[j*n+i-r-1]:0;if(i>=0)t[j*n+i]=s/(2*r+1)}}for(let i=0;i<n;i++){let s=0;for(let j=-r;j<n;j++){s+=j+r<n?t[(j+r)*n+i]:0;s-=j-r-1>=0?t[(j-r-1)*n+i]:0;if(j>=0)o[j*n+i]=s/(2*r+1)}}return o};
 let b=blur(blur(a,5),4);shelter=new Float32Array(n*n);for(let k=0;k<n*n;k++)shelter[k]=1-smooth(.10,.52,b[k]);const t=tex1(shelter,n);t.minFilter=t.magFilter=LIN;t.needsUpdate=true;G.tShel.value=t}
/* normals, ambient occlusion and water flow, baked once on the GPU */
const NRN=HOLD?2048:4096,nrmRT=RT(NRN,NRN,{mip:1,aniso:2,x:{type:THREE.UnsignedByteType}});
const tiled=(P,rt,k,f)=>{rt.scissorTest=true;const n=rt.width,q=n/k;for(let j=0;j<k;j++)for(let i=0;i<k;i++)if(!f||f(i,j)){rt.scissor.set(i*q,j*q,q,q);P.run(rt)}rt.scissorTest=false;rt.scissor.set(0,0,n,n)};
{const gm=nrmRT.texture.generateMipmaps;nrmRT.texture.generateMipmaps=false;const P=pass(`uniform sampler2D tF;out vec4 o;void main(){vec2 q=gl_FragCoord.xy/${NRN}.;float e=1./4096.;float h=texture(tHeight,q).r;
 float a=texture(tHeight,q-vec2(e,0)).r,b=texture(tHeight,q+vec2(e,0)).r,c=texture(tHeight,q-vec2(0,e)).r,d=texture(tHeight,q+vec2(0,e)).r;vec3 n=normalize(vec3(a-b,20.,c-d));
 float ao=0.;for(int i=0;i<8;i++){float t=float(i)*TAU/8.+.3;vec2 v=vec2(cos(t),sin(t));float m=0.;float s=18.;for(int k=0;k<6;k++){m=max(m,(texture(tHeight,q+v*s/40960.).r-h)/s);s*=1.9;}ao+=1.-m/sqrt(1.+m*m);}
 o=vec4(n.xz*.5+.5,pow(ao/8.,1.25),texture(tF,q).r);}`,{tF:u(fTex)});const T=HOLD?1:4;for(let j=0;j<T;j++)for(let i=0;i<T;i++){if(j==T-1&&i==T-1)nrmRT.texture.generateMipmaps=gm;const q=NRN/T;nrmRT.scissorTest=true;nrmRT.scissor.set(i*q,j*q,q,q);P.run(nrmRT)}nrmRT.scissorTest=false;nrmRT.scissor.set(0,0,NRN,NRN);G.tNrm.value=nrmRT.texture}
/* long mountain shadows: height of the shadow ceiling over every point */
const CRN=HOLD?1024:2048,ceilRT=RT(CRN,CRN);G.tCeil.value=ceilRT.texture;
const ceilPass=pass(`out vec4 o;void main(){vec2 p=(gl_FragCoord.xy/${CRN}.-.5)*40960.;float hl=max(length(uSun.xz),1e-3),te=max(uSun.y,.012)/hl;vec2 d=uSun.xz/hl;float c=-300.,w=1.,t=14.;for(int i=0;i<72;i++){float h=textureLod(tHeight,wuv(p+d*t),0.).r-t*te;if(h>c){c=h;w=t;}t=t*1.068+7.;}o=vec4(c,2.2+w*.014,0,1);}`);
/* forests: decided once, used by both the trees and the ground colour */
const FOR=new Uint8Array(1024*1024);const clearings=[];
/* patch quadtree */
const PG=32,patchGeo=(()=>{const p=[],ix=[];for(let j=0;j<=PG;j++)for(let i=0;i<=PG;i++)p.push(i,0,j);for(let j=0;j<PG;j++)for(let i=0;i<PG;i++){const a=j*(PG+1)+i,b=a+1,c=a+PG+1,d=c+1;if((i+j)%2)ix.push(a,c,b,b,c,d);else ix.push(a,c,d,a,d,b)}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(2600*4),4).setUsage(THREE.DynamicDrawUsage));return g})();
const LAND_K=4.2;
const LAND_VS=`in vec3 position;in vec4 iP;uniform mat4 viewMatrix,projectionMatrix;out vec3 vP;
void main(){vec2 g=position.xz;vec2 w=iP.xy+g/32.*iP.z;float h=terr(w);float d=distance(uCam,vec3(w.x,h,w.y));float s=iP.z*${LAND_K.toFixed(1)};float k=smoothstep(s*1.45,s*1.9,d);
 g-=fract(g*.5)*2.*k;w=iP.xy+g/32.*iP.z;h=terr(w);vec3 P=vec3(w.x,h,w.y);
 /* crags on steep ground near the camera */
 float nf=smoothstep(1500.,500.,d);if(nf>0.&&h>.5){vec3 n=normalize(vec3(terr(w-vec2(7,0))-terr(w+vec2(7,0)),14.,terr(w-vec2(0,7))-terr(w+vec2(0,7))));float st=smoothstep(.72,.42,n.y);if(st>0.){float a=vn3(P*vec3(.052,.022,.052))-.5,b=vn3(P*vec3(.15,.07,.15))-.5;P+=n*(a*15.+b*6.)*st*nf*smoothstep(.5,9.,h);}}
 vP=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const LAND_FS=LIGHT+`in vec3 vP;out vec4 o;uniform sampler2D tRock,tGround,tFor,tTurf;uniform float uSnow;uniform vec4 uTown[7],uCity,uVol[3];uniform float uLit;
uniform float uPix;uniform sampler2D tTA,tTI;uniform vec4 uTile[25];
/* three-way projection that only reads the sides that matter, with the level of detail worked out from the distance */
vec3 gW;vec4 tri(sampler2D t,vec3 p,float s,float ld,out vec3 dn){vec3 q=p/s;float l=max(ld-log2(s),0.);dn=vec3(0);vec4 r=vec4(0);
 if(gW.x>0.){vec4 c=textureLod(t,q.zy,l);vec2 m=c.xy*2.-1.;dn+=vec3(0,m.y,m.x)*gW.x;r+=c*gW.x;}
 if(gW.y>0.){vec4 c=textureLod(t,q.xz,l);vec2 m=c.xy*2.-1.;dn+=vec3(m.x,0,m.y)*gW.y;r+=c*gW.y;}
 if(gW.z>0.){vec4 c=textureLod(t,q.xy,l);vec2 m=c.xy*2.-1.;dn+=vec3(m.x,m.y,0)*gW.z;r+=c*gW.z;}return r;}
void main(){vec3 P=vP;vec3 E=uCam-P;float dist=length(E);vec3 V=E/dist;
 vec4 nm=texture(tNrm,wuv(P.xz));vec3 N;N.xz=nm.xy*2.-1.;N.y=sqrt(max(.01,1.-dot(N.xz,N.xz)));float ao=nm.z,flow=nm.w;
 vec4 bio=texture(tBio,wuv(P.xz)),b2=texture(tBio2,wuv(P.xz));float blue=bio.x*b2.r;bio.x*=1.-b2.r;vec4 n1=texture(tNoise,P.xz/1730.),n2=texture(tNoise,P.xz/271.),n3=texture(tNoise,P.xz/37.);
 float slope=1.-N.y;float nr=smoothstep(900.,120.,dist),md=smoothstep(5200.,700.,dist);
 float brn=smoothstep(11700.,12500.,P.x)*smoothstep(7300.,8200.,P.z)*smoothstep(14900.,14000.,P.z),cst=smoothstep(.40,.56,n1.r*.55+n2.r*.45+(1.-(P.y<14.?textureLod(tShel,wuv(P.xz),0.).r:1.))*.10-bio.x*.06);
 /* can any bare rock show here at all? */bool rky=slope+(n2.r-.5)*.13+bio.y*.05+flow*.03+.06>.13||P.y<9.||brn*bio.x>.01||b2.r>.3;
 float ld=log2(dist*uPix*1024.)-.5*log2(clamp(dot(N,V),.16,1.))-.7;vec3 d1=vec3(0),d2=vec3(0),d3=vec3(0);vec4 rk=vec4(.5,.5,.5,.5),rk2=vec4(.5),rk3=vec4(.5);if(rky){gW=abs(N);gW*=gW;gW*=gW*abs(N);gW/=gW.x+gW.y+gW.z;gW=max(gW-.06,0.);gW/=gW.x+gW.y+gW.z;if(md>.02)rk=tri(tRock,P,46.,ld,d1);}
 /* how much rock, sand, snow, wood and town: decided first, so nothing that ends up covered is ever worked out */
 float rm=smoothstep(.13,.30,slope+(rk.z-.5)*.13+(n2.r-.5)*.13+bio.y*.05+flow*.03);
 /* rough lava rock over the burning isles */rm=max(rm,brn*bio.x*smoothstep(.38,.56,n2.g*.55+n3.r*.5+(rk.z-.5)*.35)*smoothstep(40.,130.,P.y));
 float fr=texture(tFor,wuv(P.xz)).r;
 float sm=smoothstep(5.6,2.4,P.y+(n2.r-.5)*4.)*smoothstep(.15,.04,slope)*cst;rm=max(rm,smoothstep(5.5,1.8,P.y+(n3.r-.5)*3.)*(1.-cst));
 float ct=0.;if(uCity.z>1.){vec2 c=(P.xz-uCity.xy)/uCity.zw;float cl=length(c);if(cl<1.2)ct=smoothstep(1.04,.98,cl+(n2.r-.5)*.16)*smoothstep(3.2,4.6,P.y)*smoothstep(.2,.1,slope);}rm*=1.-ct;
 float us=mix(uSnow,-190.,b2.r),sn=smoothstep(us,us+190.,P.y+(n2.r-.5)*340.+(n3.r-.5)*60.)*smoothstep(.50,.24,slope-(rk.z-.5)*.2)*step(.05,bio.w);if(blue>.004){float cr=smoothstep(.10,.0,abs(fract(dot(P.xz,vec2(.8,.6))/52.+n2.r*2.2)-.5));sn=mix(sn,smoothstep(.34,.10,slope)*(1.-.75*cr),blue);}
 bool stone=rky&&rm>.004,ground=rm<.985,soil=ground&&sn<.985;
 if(stone){rk3=tri(tRock,P+3.1,211.,ld,d3);if(nr>.01)rk2=tri(tRock,P+7.3,9.7,ld,d2);}
 vec4 gr=ground&&md>.02?texture(tGround,P.xz/13.):vec4(.5),gr2=ground?texture(tGround,P.zx/61.):vec4(.5);
 vec3 rock=vec3(.3);float st=.5;if(stone||blue>.004){
 /* rock colour with tilted strata */
 float ly=P.y+dot(P.xz,vec2(.09,-.05))*mix(1.,.35,b2.g)+(n2.r-.5)*mix(30.,11.,b2.g)+(n3.r-.5)*mix(4.,1.3,b2.g);st=texture(tNoise,vec2(ly/61.,.31)).r*.6+texture(tNoise,vec2(ly/13.,.77)).b*.4;
 rock=mix(vec3(.215,.190,.165),vec3(.390,.345,.290),sat(st*1.5-.25+(rk3.w-.5)*.8));
 vec3 lime=mix(vec3(.45,.405,.33),vec3(.74,.69,.59),sat(st*1.5-.2+(rk3.w-.5)*.7));
 vec3 bas=mix(vec3(.045,.042,.044),vec3(.125,.105,.095),sat(st*1.3-.2+(rk3.w-.5)));bas=mix(bas,vec3(.235,.090,.050),smoothstep(.52,.74,n2.r+(rk3.w-.5)*.5)*.75*smoothstep(380.,760.,P.y));
 rock*=.78;rock=mix(rock,lime,bio.y);rock=mix(rock,bas,bio.x);rock=mix(rock,vec3(.150,.150,.158)*(.55+1.0*rk3.w),bio.w*.75);
 if(b2.g>.004){vec3 red=mix(vec3(.30,.115,.055),vec3(.62,.315,.165),sat(st*1.7-.35+(rk3.w-.5)*.55));float bd1=texture(tNoise,vec2(ly/190.,.57)).r,bd2=texture(tNoise,vec2(ly/34.,.13)).g,bd3=texture(tNoise,vec2(ly/7.5,.41)).b;red=mix(red,mix(vec3(.72,.50,.33),vec3(.36,.125,.065),smoothstep(.40,.60,bd1)),.62);red=mix(red,vec3(.80,.63,.46),smoothstep(.58,.66,bd2)*.62);red*=1.-.34*smoothstep(.56,.66,bd3)*smoothstep(2600.,500.,dist);rock=mix(rock,red,b2.g);}rock=mix(rock,rock*vec3(.60,.66,.50),b2.b*.8);rock=mix(rock,vec3(.155,.165,.185)*(.55+.9*rk3.w),b2.r*.75);
 float cav=mix(1.,.45+.9*rk.z,md)*mix(1.,.62+.62*rk2.z,nr);rock*=cav*(.86+.28*rk.w);
 rock=mix(rock,vec3(.115,.12,.055),smoothstep(.50,.74-.22*b2.b,n3.r+(rk.z-.5)*.4)*(.42+.4*b2.b)*(1.-bio.x*.6)*(1.-b2.g)*(1.-b2.r)*smoothstep(.75,.25,slope));}
 /* grass, scrub and soil */
 vec3 gs=vec3(.12),tdn=vec3(0);if(soil){gs=mix(vec3(.066,.092,.030),vec3(.155,.165,.058),sat(n2.r*1.35-.18+(gr2.w-.5)*.7));gs=mix(gs,vec3(.290,.232,.110),sat(bio.z*.85+(n1.r-.5)*.9*bio.z)*(.55+.45*n2.a));gs=mix(gs,vec3(.105,.125,.052),bio.w*.6);
 gs=mix(gs,vec3(.215,.165,.105),smoothstep(.60,.86,n3.a+(n2.g-.5)*.5)*.52);gs=mix(gs,vec3(.055,.085,.028),flow*.75*(1.-bio.x*.4));gs=mix(gs,mix(vec3(.052,.092,.022),vec3(.140,.170,.048),sat(n2.r*1.3-.15+(gr2.w-.5)*.6)),b2.a*.85);gs=mix(gs,mix(vec3(.026,.058,.012),vec3(.092,.135,.028),sat(n2.r*1.3-.15+(gr2.w-.5)*.8)),b2.b*.85);
 if(b2.g>.004){vec3 dry=mix(vec3(.47,.255,.125),vec3(.70,.455,.25),sat(n2.r*1.2-.1+(gr2.w-.5)*.35));dry=mix(dry,vec3(.17,.155,.07),smoothstep(.60,.78,n3.a+(gr.w-.5)*.9)*.55*smoothstep(3400.,2600.,P.z)*smoothstep(.35,.7,n1.g+.2));gs=mix(gs,dry,b2.g);}
 /* patches of heather, thicker grass and worn ground */{float p1=texture(tNoise,P.xz/96.+.31).r,p2=dist<3600.?texture(tNoise,P.xz/19.+.11).r:.5,wl=(1.-b2.g)*(1.-b2.r);gs=mix(gs,gs*vec3(.56,.66,.58),smoothstep(.54,.66,p1*.55+p2*.45+(gr.w-.5)*.35)*.85*wl);gs=mix(gs,mix(vec3(.205,.180,.078),vec3(.150,.122,.075),p2),smoothstep(.60,.72,p2*.62+(1.-p1)*.36+(gr.w-.5)*.35)*.55*wl*(1.-b2.b*.6));}
 gs*=(.52+.92*mix(.5,gr.z,md))*(.72+.56*gr2.z);
 /* tussocks you can see from the air */float n4=smoothstep(620.,180.,dist)*(1.-b2.r)*(1.-.6*b2.g);vec4 t3=n4>.004?texture(tTurf,(P.xz+n3.rg*5.)/21.):vec4(.5,.5,.37,.5);gs*=mix(1.,.50+1.35*t3.z,n4);
 /* single blades close to you */float nt=smoothstep(150.,25.,dist)*(1.-b2.r)*(1.-.8*b2.g);tdn=vec3(t3.x*2.-1.,0.,t3.y*2.-1.)*n4*.6;if(nt>.004){vec4 t1=texture(tTurf,P.xz/3.7),t2=texture(tTurf,(P.zx+1.7)/5.9);float th=mix(t1.z,t2.z,smoothstep(.40,.60,n3.g));vec2 tn=mix(t1.xy,t2.yx,smoothstep(.40,.60,n3.g))*2.-1.;gs=mix(gs,gs*(.30+1.75*th)*mix(vec3(1.),vec3(1.12,1.05,.78),smoothstep(.35,.7,th)*.6),nt);tdn+=vec3(tn.x,0.,tn.y)*nt;
  /* small flowers in drifts */float fp=smoothstep(.56,.70,texture(tNoise,P.xz/71.+.6).g)*smoothstep(110.,30.,dist);if(fp>.01){vec2 fq=P.xz/.46,fi=floor(fq),ff=fract(fq)-.5;float fh=h21(fi+.5);if(fh>.80){vec2 fo=(vec2(h21(fi+3.),h21(fi+7.))-.5)*.6;float fd1=smoothstep(.17,.09,length(ff-fo));float kind=texture(tNoise,P.xz/190.+.2).r;vec3 fcol=kind<.46?vec3(.80,.78,.70):kind<.56?vec3(.78,.52,.05):vec3(.48,.055,.035);gs=mix(gs,fcol,fd1*fp*(1.-b2.g)*(1.-b2.r)*(1.-bio.x));}}}
 if(bio.x>.004){vec3 ash=mix(vec3(.070,.062,.058),vec3(.135,.108,.088),n2.r)*(.7+.6*gr.z);ash=mix(ash,vec3(.040,.036,.036)*(.55+.9*gr.w)*(.6+.7*n3.r),brn);gs=mix(gs,ash,bio.x*smoothstep(mix(330.,70.,brn),mix(640.,210.,brn),P.y+(n2.r-.5)*mix(260.,150.,brn)));}
 /* terraced fields around the towns */
 if(slope<.24&&P.y>4.&&fr<.3){float fd=0.;if(max(abs(P.x),abs(P.z))<10400.)for(int i=0;i<7;i++){float q=length(P.xz-uTown[i].xy)/uTown[i].z;fd=max(fd,uTown[i].w*smoothstep(1.,.62,q+(n2.r-.5)*.5));}
 fd=max(fd,b2.a*smoothstep(5.,8.5,P.y)*smoothstep(230.,150.,P.y+(n1.r-.5)*90.));fd*=(1.-ct);fd*=(1.-sm)*smoothstep(.24,.13,slope)*smoothstep(4.,8.,P.y)*(1.-smoothstep(.12,.3,fr));
 if(fd>.01){float an=floor(n1.r*7.)*.45;mat2 r=mat2(cos(an),sin(an),-sin(an),cos(an));vec2 q=r*P.xz/vec2(66.,38.)+n1.gb*.8;vec2 ci=floor(q),cf=fract(q);float id=h21(ci+7.),id2=h21(ci+31.);float hed=smoothstep(.0,.035,min(min(cf.x,1.-cf.x)*1.7,min(cf.y,1.-cf.y)));
  vec3 fc=id<.24?vec3(.30,.235,.095):id<.44?vec3(.085,.125,.035):id<.62?vec3(.16,.115,.07):id<.82?vec3(.12,.15,.045):vec3(.21,.20,.075);float pr=(id2>.5?q.x*66.:q.y*38.)*TAU/(id<.62?3.1:5.2),fw=fwidth(pr);float rw=.5+.5*sin(pr);fc*=mix(1.,.60+.70*rw,smoothstep(1.9,.5,fw));/* tractor lines, wide enough to see from higher up */float p2=(id2>.5?q.x*66.:q.y*38.)/22.;fc*=1.-.22*smoothstep(.055,.02,abs(fract(p2)-.5))*smoothstep(.10,.03,fwidth(p2));fc*=.8+.4*n3.r;gs=mix(gs,mix(vec3(.036,.055,.02),fc,hed),fd);}}}
 vec3 sand=vec3(.6);if(sm>.004){sand=mix(vec3(.60,.52,.375),vec3(.70,.63,.49),n3.r);sand=mix(sand,vec3(.095,.088,.085),bio.x*.92);sand=mix(sand,vec3(.70,.44,.25),b2.g*.8);sand=mix(sand,vec3(.83,.79,.69),max(b2.b,bio.y*.5)*.7);sand=mix(sand,vec3(.34,.34,.35),b2.r*.8);sand*=.86+.24*gr.z;}
 vec3 em=vec3(0);
 /* cracks that still glow, close to the craters */
 if(brn>.01){float q=1e9;for(int i=0;i<3;i++)q=min(q,length(P.xz-uVol[i].xy)/uVol[i].z);float hot=smoothstep(3.6,1.1,q);if(hot>.01){float c1=texture(tNoise,P.xz/83.+n3.rg*.05).g,c2=texture(tNoise,P.xz/31.).g;float ck=smoothstep(.035,.0,abs(c1-.5))*.8+smoothstep(.022,.0,abs(c2-.5))*.5;float pu=.6+.4*sin(uTime*.7+c1*40.);em+=vec3(5.2,.95,.10)*ck*hot*hot*pu*smoothstep(.35,.7,n2.a+.25*hot);}}
 /* city streets: a grid of blocks, pavements, lane marks, lamps and moving headlights after dark */
 if(ct>.01){vec2 pit=vec2(112.,92.),q=P.xz/pit,ci=floor(q),cf=(fract(q)-.5)*pit;float hs=h21(ci+3.);vec2 ed=pit*.5-abs(cf);float rd=min(ed.x,ed.y),av=step(.5,fract(ci.x*.25+.1))*0.;float road=smoothstep(9.2,8.4,rd),walk=smoothstep(12.4,11.8,rd)*(1.-road);vec3 pv=mix(vec3(.20,.19,.175),vec3(.27,.255,.23),n3.r);if(hs<.13)pv=mix(vec3(.045,.085,.022),vec3(.10,.14,.04),n3.r);vec3 as=vec3(.062,.063,.068)*(.8+.5*gr.z);
  bool vx=ed.x<ed.y;float al=vx?P.z:P.x,la=min(ed.x,ed.y);float side=vx?sign(cf.x):sign(cf.y);as=mix(as,vec3(.55,.54,.48),smoothstep(.35,.15,abs(la-.18))*step(.5,fract(al/9.))*step(12.,vx?ed.y:ed.x)*smoothstep(900.,300.,dist));vec3 cg=mix(pv,vec3(.30,.29,.275),walk);cg=mix(cg,as,road);gs=mix(gs,cg,ct);
  if(uLit>.01){float w=step(12.,vx?ed.y:ed.x);float lp=exp(-pow(length(vec2(la-10.,(fract(al/27.)-.5)*27.))/7.5,2.));em+=vec3(1.,.60,.26)*lp*.55;float sp=al/52.+uTime*side*(.17+.05*h21(vec2(vx?ci.x:ci.y,side)));float id=floor(sp),h=h21(vec2(id,(vx?ci.x:ci.y+91.)*7.+side));float cr=exp(-pow(length(vec2(la-4.4,(fract(sp)-.5)*52.))/1.7,2.))*step(.42,h)*w;em+=(side>0.?vec3(1.,.90,.72)*3.2:vec3(1.,.07,.03)*2.0)*cr;em*=uLit*ct*road+uLit*ct*walk*.4;}
  else{float sp=al/60.+uTime*side*(.16+.05*h21(vec2(vx?ci.x:ci.y,side)));float id=floor(sp),h=h21(vec2(id,(vx?ci.x:ci.y+91.)*7.+side));float w=step(12.,vx?ed.y:ed.x);float cr=smoothstep(1.05,.85,abs(la-4.4))*smoothstep(2.5,2.2,abs(fract(sp)-.5)*60.)*step(.38,h)*w*road;gs=mix(gs,mix(vec3(.45,.43,.40),mix(vec3(.42,.05,.03),vec3(.05,.12,.25),step(.7,fract(h*7.))),step(.62,fract(h*13.))),cr*ct);}}
 float ro=.94;vec3 A=mix(gs,rock,rm);A=mix(A,sand,sm*(1.-rm*.7));
 /* forest canopy seen from far away */
 float fm=smoothstep(.16,.55,fr)*(1.-rm*.8)*(1.-sm);float cn=.5,ff=smoothstep(900.,2800.,dist);if(fm>.004){cn=texture(tNoise,P.xz/58.).g;vec3 can=mix(vec3(.018,.030,.011),vec3(.062,.082,.026),cn*(.6+.8*n3.r));can=mix(can,vec3(.030,.038,.024),bio.w*.5);A=mix(A,mix(A*.36,can,.55+.45*ff),fm*.92);}
 if(blue>.004){vec3 bi=mix(vec3(.16,.42,.56),vec3(.62,.80,.88),sat(rk.w*.8+st*.5-.15));A=mix(A,bi,blue);ro=mix(ro,.28,blue*.6);}
 A=mix(A,vec3(.80,.84,.90)*(.93+.1*gr.z),sn);
 /* lanes, yards, gardens and squares in the villages */float pave=0.;
 if(dist<6500.&&P.y>1.1){int ti=int(texelFetch(tTI,ivec2(P.xz/640.+32.),0).r*255.+.5);if(ti<25){vec4 T=uTile[ti];vec2 q=(P.xz-T.xy)/T.z*.5+.5;if(all(greaterThan(q,vec2(.006)))&&all(lessThan(q,vec2(.994)))){
  float px=dist*uPix/max(dot(N,V),.15);vec4 m=textureLod(tTA,(vec2(ti%5,ti/5)+q)*.2,max(0.,log2(px*128./T.z)));float w=max(.022,px/12.),sty=T.w,ok=smoothstep(.55,.32,slope)*smoothstep(1.1,2.1,P.y);
  if(max(max(m.r,m.a),max(m.g,m.b))>.10){vec4 s1=texture(tRock,P.xz/(sty<.5?3.4:2.9)),s2=texture(tRock,P.zx/7.3+.3);float e1=(n3.r-.5)*.10+(gr.w-.5)*.05;
   /* yards: beaten earth, gravel, swept snow */float yd=smoothstep(.40,.74,m.g+(n3.g-.5)*.42+(gr.z-.5)*.12)*ok;vec3 yc=sty<.5?vec3(.335,.265,.175):sty<1.5?vec3(.235,.215,.180):sty<2.5?vec3(.255,.195,.125):sty<3.5?vec3(.60,.415,.255):sty<4.5?vec3(.60,.63,.69):vec3(.60,.51,.37);A=mix(A,yc*(.66+.62*gr.z)*(.82+.36*n3.r),yd*.92);
   /* garden beds in rows, each with its own crop */float gd=smoothstep(.5-w,.5+w,m.b)*ok*(sty>3.5&&sty<4.5?0.:sty>2.5&&sty<3.5?.35:1.);if(gd>.01){vec2 gp=P.xz*mat2(.82,-.57,.57,.82)+(n3.rg-.5)*.8;float id=h21(floor(gp/vec2(5.2,3.4))+3.),rw=.5+.5*sin(gp.y*TAU/1.15),rk1=smoothstep(.35,.75,rw)*smoothstep(260.,60.,dist)+.5*smoothstep(60.,260.,dist);vec3 pl=id<.34?vec3(.062,.120,.028):id<.60?vec3(.120,.165,.045):id<.70?vec3(.120,.095,.150):id<.86?vec3(.090,.140,.070):id<.94?vec3(.190,.165,.045):vec3(.165,.075,.045);A=mix(A,mix(vec3(.105,.068,.042)*(.7+.6*gr.z),pl*(.55+.9*gr.w),rk1*.85),gd*(1.-smoothstep(.80,.95,m.g)));}
   /* lanes and squares */float rd=smoothstep(.5-w,.5+w,m.r+e1)*ok,sq=smoothstep(.5-w,.5+w,m.a+e1*.4)*ok;if(sty<1.5){vec3 cb=(sty<.5?mix(vec3(.30,.255,.195),vec3(.50,.43,.34),s1.w):mix(vec3(.17,.165,.16),vec3(.33,.32,.30),s1.w))*(.42+.95*s1.z)*(.85+.3*n3.r);pave=max(rd,sq);A=mix(A,cb,pave*.95);}
   else{vec3 tc=sty<2.5?vec3(.315,.235,.150):sty<3.5?vec3(.66,.475,.30):sty<4.5?vec3(.50,.53,.60):vec3(.70,.62,.47);/* wheel ruts */float ru=smoothstep(.035,.0,abs(m.r-.575))*(sty<2.5?.35:.16);A=mix(A,tc*(.70+.55*gr.z)*(1.-ru),max(rd,sq*.9)*.9);pave=max(rd,sq)*.4;}
   /* dirt and shade at the foot of the walls */A*=1.-.50*smoothstep(.80,1.,m.g)*ok;sm*=1.-max(rd,yd);rm*=1.-max(rd,yd)*.8;fm*=1.-max(rd,yd);
   /* pools of lamplight */if(uNight>.01)em+=vec3(1.,.52,.20)*uNight*(.006+.055*smoothstep(.52,.74,texture(tNoise,P.xz/43.).r))*smoothstep(.30,.60,max(max(m.r,m.a),m.g*.62));}}}}
 /* detail relief */
 vec3 dn=mix(vec3(gr.x*2.-1.,0,gr.y*2.-1.)*.75*md+vec3(gr2.x*2.-1.,0,gr2.y*2.-1.)*.55*md+tdn*.8*(1.-sm)*(1.-ct),(d1*1.25*md+d2*.95*nr+d3*.8),max(rm,.0));dn*=1.-sn*.7;dn*=1.-.62*sm*(1.-rm);if(pave>.01){vec4 s1=texture(tRock,P.xz/3.1);dn=mix(dn,vec3(s1.x*2.-1.,0.,s1.y*2.-1.)*1.1*nr,pave*.9);}
 if(fm>.01){vec2 ce=vec2(.012,0.);float cb=(texture(tNoise,P.xz/58.+ce).g-texture(tNoise,P.xz/58.-ce).g),cbb=(texture(tNoise,P.xz/58.+ce.yx).g-texture(tNoise,P.xz/58.-ce.yx).g);dn=mix(dn,vec3(-cb,0.,-cbb)*2.4,fm*(1.-rm*.7)*(.35+.65*ff));}
 N=normalize(N+dn);
 float wet=smoothstep(1.7,.25,P.y+(n3.r-.5)*.8)*step(-3.,P.y);A*=1.-.52*wet;ro=mix(ro,.34,wet*.8);ro=mix(ro,.62,uRain*.7);A*=1.-uRain*.28;
 float vis=farVis(P+vec3(0,.6,0));if(dist<2000.&&vis>.01&&dot(N,uSun)>0.)vis*=nearVis(P,N,gl_FragCoord.xy);
 vec3 c=surf(P,N,V,A,ro,0.,ao*mix(1.,.72,fm),vis);

 /* light thrown down into the streets by the walls around them */if(ct>.01)c+=A*uSunCol*(max(uSun.y,0.)*.05+.004)*ct*vec3(1.,.93,.84)*(1.-uNight);
 c+=em*(.25+.75*(1.-sm));o=vec4(c,1);}`;
const landU={tTA:u(null),tTI:u(null),uTile:u(Array.from({length:25},()=>new V4(0,0,1,0))),tRock:u(tRock),tGround:u(tGround),tTurf:u(tTurf),tFor:u(null),uSnow:u(1050),uTown:u(Array.from({length:7},()=>new V4(0,0,1,0))),uCity:u(new V4(0,0,0,0)),uVol:u([new V4(0,0,1,0),new V4(0,0,1,0),new V4(0,0,1,0)]),uLit:u(0),uPix:u(.0012)};
const landMat=mat(LAND_VS,LAND_FS,landU);const land=new THREE.Mesh(patchGeo,landMat);land.frustumCulled=false;land.renderOrder=10;
/* height bounds for culling: 32 cells of 64 texels down to 80 m leaves */
const LV=[];{let n=MAPN/8;let mx=new Float32Array(n*n).fill(-1e9),mn=new Float32Array(n*n).fill(1e9);for(let j=0;j<MAPN;j++)for(let i=0;i<MAPN;i++){const k=(j>>3)*n+(i>>3),h=HM[j*MAPN+i];if(h>mx[k])mx[k]=h;if(h<mn[k])mn[k]=h}/* a patch also owns the slope that runs into its neighbour */for(let b=0;b<n;b++)for(let a=0;a<n;a++){const k=b*n+a;let m=mx[k];const x0=a*8-2,z0=b*8-2;for(let q=0;q<12;q++)for(const[i,j]of[[x0+q,z0],[x0+q,z0+1],[x0+q,z0+10],[x0+q,z0+11],[x0,z0+q],[x0+1,z0+q],[x0+10,z0+q],[x0+11,z0+q]]){if(i<0||j<0||i>=MAPN||j>=MAPN)continue;const h=HM[j*MAPN+i];if(h>m)m=h}mx[k]=m}LV.push({n,mx,mn});
 while(n>8){const m=n/2,a=new Float32Array(m*m).fill(-1e9),b=new Float32Array(m*m).fill(1e9),p=LV[LV.length-1];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j>>1)*m+(i>>1);a[k]=Math.max(a[k],p.mx[j*n+i]);b[k]=Math.min(b[k],p.mn[j*n+i])}LV.push({n:m,mx:a,mn:b});n=m}}
const frus=new THREE.Frustum(),_b=new THREE.Box3,_m=new M4;
function updateLand(cam){_m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frus.setFromProjectionMatrix(_m);const at=patchGeo.attributes.iP,a=at.array;let c=0;const cp=cam.position;
 const go=(l,i,j)=>{const L=LV[l],s=WORLD/L.n,k=j*L.n+i,hi=L.mx[k];if(hi<-1.2)return;const x=i*s-WORLD/2,z=j*s-WORLD/2,lo=Math.max(L.mn[k],-8);_b.min.set(x-14,lo-6,z-14);_b.max.set(x+s+14,hi+14,z+s+14);if(!frus.intersectsBox(_b))return;
  const d=_b.distanceToPoint(cp);if(l>0&&d<s*LAND_K*.5*1.9){for(let q=0;q<4;q++)go(l-1,i*2+(q&1),j*2+(q>>1));return}
  if(c<2600){a[c*4]=x;a[c*4+1]=z;a[c*4+2]=s;a[c*4+3]=l;c++}};
 const T=LV.length-1;for(let j=0;j<LV[T].n;j++)for(let i=0;i<LV[T].n;i++)go(T,i,j);patchGeo.instanceCount=c;at.clearUpdateRanges();at.addUpdateRange(0,c*4);at.needsUpdate=true}
