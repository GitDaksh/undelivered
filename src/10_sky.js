await step('Mixing the sky');
/* ===================== SKY: physically based atmosphere ===================== */
const SKYLIB=`
const float Rg=6360.,Rt=6460.;uniform sampler2D tTr;uniform float uMie;
vec2 rsi(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
void med(float h,out vec3 sR,out float sM,out vec3 e){float r=exp(-h/8.),m=exp(-h/1.2);float o=max(0.,1.-abs(h-25.)/15.);
 sR=vec3(5.802,13.558,33.1)*1e-3*r;sM=3.996e-3*m*uMie;e=sR+sM*1.11+vec3(.650,1.881,.085)*1e-3*o;}
vec3 trLut(float r,float mu){return texture(tTr,vec2(.5+.5*sign(mu)*sqrt(abs(mu)),sat((r-Rg)/(Rt-Rg)))).rgb;}
`;
const trRT=RT(256,64),msRT=RT(32,32),skyRT=RT(192,128),panO={mip:1,wrapS:REP};let panA=RT(512,256,panO),panB=RT(512,256,panO);
G.tSky.value=skyRT.texture;G.tPano.value=panA.texture;
const uMie=u(1),uE0=u(new V3(11,11,11));
pass(SKYLIB+`out vec4 o;void main(){vec2 q=gl_FragCoord.xy/vec2(256.,64.);float x=q.x*2.-1.,mu=sign(x)*x*x,r=Rg+.01+q.y*(Rt-Rg-.02);
 vec3 p=vec3(0,r,0),d=vec3(sqrt(1.-mu*mu),mu,0);float t=rsi(p,d,Rt).y;vec2 g=rsi(p,d,Rg);vec3 s=vec3(0);float dt=t/40.;
 for(int i=0;i<40;i++){vec3 k=p+d*(float(i)+.5)*dt;vec3 a,e;float b;med(max(0.,length(k)-Rg),a,b,e);s+=e*dt;}
 vec3 T=exp(-s);if(g.x>0.)T*=0.;o=vec4(T,1);}`,{uMie,tTr:u(null)}).run(trRT);
const msPass=pass(SKYLIB+`out vec4 o;void main(){vec2 q=gl_FragCoord.xy/32.;float mu=q.x*2.-1.,r=Rg+.05+q.y*(Rt-Rg-.1);vec3 s=vec3(sqrt(1.-mu*mu),mu,0),p=vec3(0,r,0),L2=vec3(0),fs=vec3(0);
 for(int a=0;a<8;a++)for(int b=0;b<8;b++){float ph=TAU*(float(a)+.5)/8.,ct=1.-2.*(float(b)+.5)/8.,st=sqrt(1.-ct*ct);vec3 d=vec3(st*cos(ph),ct,st*sin(ph));
  float t=rsi(p,d,Rt).y;vec2 g=rsi(p,d,Rg);bool hit=g.x>0.;if(hit)t=g.x;float dt=t/20.;vec3 T=vec3(1),L=vec3(0),f=vec3(0);
  for(int i=0;i<20;i++){vec3 k=p+d*(float(i)+.5)*dt;float kr=length(k);vec3 sR,e;float sM;med(max(0.,kr-Rg),sR,sM,e);vec3 sc=sR+sM;vec3 Ts=exp(-e*dt);
   vec3 S=sc*trLut(kr,dot(k/kr,s))/(4.*PI);L+=T*(S-S*Ts)/e;f+=T*(sc-sc*Ts)/e;T*=Ts;}
  if(hit){vec3 k=p+d*t;float kr=length(k);L+=T*trLut(kr,dot(k/kr,s))*max(dot(k/kr,s),0.)*.1/PI;}
  L2+=L/64.;fs+=f/64.;}
 o=vec4(L2/(1.-fs),1);}`,{uMie,tTr:u(trRT.texture)});msPass.run(msRT);
const skyPass=pass(SKYLIB+`uniform sampler2D tMs;uniform vec3 uE0;uniform float uAlt;out vec4 o;void main(){vec2 q=gl_FragCoord.xy/vec2(192.,128.);
 float az=q.x*PI,x=q.y*2.-1.,el=sign(x)*x*x*PI*.5;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)),s=vec3(sqrt(max(0.,1.-uSkySun.y*uSkySun.y)),uSkySun.y,0.);
 vec3 p=vec3(0,Rg+uAlt,0);float t=rsi(p,d,Rt).y;vec2 g=rsi(p,d,Rg);if(g.x>0.)t=g.x;float c=dot(d,s);
 float pR=3./(16.*PI)*(1.+c*c),gg=.8,pM=3./(8.*PI)*((1.-gg*gg)*(1.+c*c))/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*c,1.5));vec3 T=vec3(1),L=vec3(0);float t0=0.;
 for(int i=0;i<36;i++){float f=(float(i)+1.)/36.;float t1=t*f*f;float dt=t1-t0;vec3 k=p+d*(t0+dt*.5);t0=t1;float kr=length(k);vec3 sR,e;float sM;med(max(0.,kr-Rg),sR,sM,e);vec3 Ts=exp(-e*dt);
  float mu=dot(k/kr,s);vec3 su=trLut(kr,mu);vec3 ms=texture(tMs,vec2(mu*.5+.5,(kr-Rg)/(Rt-Rg))).rgb;
  vec3 S=su*(sR*pR+sM*pM)+ms*(sR+sM);L+=T*(S-S*Ts)/e;T*=Ts;}
 L*=uE0;o=vec4(min(L,vec3(400.)),1);}`,{uMie,uE0,uAlt:u(.05),tTr:u(trRT.texture),tMs:u(msRT.texture)});
/* everything behind the world: atmosphere, stars, moon, sun disc */
const SKYCOL=`
vec3 nightSky(vec3 d){float h=sat(d.y);return (mix(vec3(.0052,.0085,.0155),vec3(.0014,.0026,.0062),pow(h,.45))+vec3(.010,.013,.018)*pow(max(dot(d,uMoon),0.),6.)*.5)*uNight;}
vec3 stars(vec3 d){if(d.y<-.02)return vec3(0);float a=.35;d.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*d.xy;vec3 c=vec3(0);
 vec3 ad=abs(d);vec2 q;float f;if(ad.x>ad.y&&ad.x>ad.z){q=d.yz/ad.x;f=d.x>0.?0.:1.;}else if(ad.y>ad.z){q=d.xz/ad.y;f=d.y>0.?2.:3.;}else{q=d.xy/ad.z;f=d.z>0.?4.:5.;}
 for(int k=0;k<3;k++){float s=70.+float(k)*85.;vec2 g=q*s;vec2 i=floor(g);float r=h21(i+f*91.7+float(k)*37.1);if(r>.955){vec2 o=vec2(h21(i+3.1+f),h21(i+8.7+f))*.7+.15;float m=3.4*exp2(-8.5*pow(1.-(r-.955)*22.2,.62));
  float l=length(fract(g)-o)/s*1050.;float tw=.75+.25*sin(uTime*(2.+r*5.)+r*600.);c+=m*tw*exp(-l*l*1.15)*mix(vec3(.65,.78,1.),vec3(1.,.82,.62),h21(i+5.5));}}
 float b=exp(-pow(dot(d,normalize(vec3(.35,.25,.9)))*3.1,2.));float n=vn3(d*7.)*.34+vn3(d*19.)*.30+vn3(d*47.)*.20+vn3(d*110.)*.16;float n2=vn3(d*9.+7.);
 c+=vec3(.55,.6,.8)*b*b*pow(n,2.8)*.13*mix(1.,.35,smoothstep(.45,.75,n2)*b);return c;}
vec3 moonDisc(vec3 d,float bl){float c=dot(d,uMoon);float a=acos(min(c,1.));float r=.0125;if(a>r*8.)return vec3(0);float m=smoothstep(r,r*.93,a);vec3 t=normalize(cross(uMoon,vec3(.2,1.,.1))),b=cross(uMoon,t);vec2 q=vec2(dot(d,t),dot(d,b))/r;
 float n=vn3(vec3(q*2.2,1.))*.6+vn3(vec3(q*5.,4.))*.4;return vec3(1.,.96,.88)*m*(.62+.55*smoothstep(.3,.7,n))*.55+vec3(.55,.65,.9)*.010*exp(-a*55.);}
`;
const uSunDisc=u(1),uStar=u(0);
const skyMat=mat(`in vec3 position;out vec3 vD;uniform mat4 uISky;void main(){vec4 p=uISky*vec4(position.xy,1.,1.);vD=p.xyz/p.w;gl_Position=vec4(position.xy,1.,1.);}`,
SKYCOL+`in vec3 vD;out vec4 o;uniform float uSunDisc,uStar,uAur,uCir;uniform vec3 uE0;
/* northern lights: folded curtains, green below and violet above */
vec3 aurora(vec3 d){vec3 s=vec3(0);float j=ign(gl_FragCoord.xy+uFrame*5.3);for(int i=0;i<18;i++){float h=(float(i)+j)/18.;float r=(1.+h*1.5)/(d.y+.10);vec2 p=d.xz*r;vec2 w=vec2(texture(tNoise,p*.021+vec2(uTime*.0016,0.)).r,texture(tNoise,p*.017-vec2(0.,uTime*.0013)).g)-.5;p+=w*7.;float b=abs(sin(p.y*.62+p.x*.16+w.x*5.));float c=exp(-b*b*46.);float ray=.45+.9*texture(tNoise,vec2(p.x*.115+uTime*.004,.3)).b;s+=mix(vec3(.05,.95,.38),vec3(.50,.10,.85),smoothstep(.15,.85,h))*c*ray*exp(-h*2.1);}return s*smoothstep(.02,.20,d.y)*.030;}
/* thin ice clouds a long way up: fibres combed by the wind, in patches, with clear sky between them */
vec4 cirrus(vec3 d){float hy=max(d.y,0.)+.055;vec2 p=d.xz/hy*1.25+uCl2.zw*.000021+uCam.xz*.000012;vec2 w=vec2(texture(tNoise,p*.021).r,texture(tNoise,p*.017+.4).g)-.5;vec2 r=mat2(.86,.51,-.51,.86)*p+w*vec2(.6,1.7);
 float m=texture(tNoise,p*.0125+.23).r*.60+texture(tNoise,p*.046+.61).g*.40,f1=texture(tNoise,vec2(r.x*.016,r.y*.165)).r,f2=texture(tNoise,vec2(r.x*.042+.37,r.y*.51+.11)).g,f3=texture(tNoise,vec2(r.x*.11+.71,r.y*1.42+.53)).r;
 float body=smoothstep(.46,.68,m),f=f1*.44+f2*.34+f3*.22,k=body*smoothstep(.40,.72,f+body*.10)+smoothstep(.58,.74,m)*.16;float rp=texture(tNoise,r*vec2(.30,.70)+w*.4+.2).b;k*=mix(1.,smoothstep(.30,.68,rp)*1.25,smoothstep(.52,.66,texture(tNoise,p*.019+.77).b)*.55);
 k*=smoothstep(.02,.16,d.y);float cc=dot(d,uSun);vec3 l=uSunHi*(.050+.30*hg(cc,.55))+skyLut(vec3(0,1,0))*.55;return vec4(l,min(k,1.)*.72);}
void main(){vec3 d=normalize(vD);vec3 c=skyLut(d);c+=nightSky(d);{float oc=smoothstep(.80,.96,uCl.z),l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(.90,.965,1.03)*l*.60,oc);}
 if(uCir>.01&&d.y>.02){vec4 ci=cirrus(d);c=mix(c,c*.55+ci.rgb,ci.a*uCir);}
 if(uStar>.001)c+=stars(d)*uStar*.35;if(uNight>.001)c+=moonDisc(d,0.)*uNight;if(uAur>.01&&d.y>.02)c+=aurora(d)*uAur;
 float a=acos(min(dot(d,uSkySun),1.));float R=.0062;float m=smoothstep(R,R*.86,a);float lm=1.-.55*(1.-sqrt(max(0.,1.-a*a/(R*R))));
 c+=uSunHi*uSunDisc*(m*lm*26.+.05*exp(-a*40.)+.55*exp(-a*260.));o=vec4(min(c,vec3(900.)),1.);}`,{uISky:u(new M4),uSunDisc,uStar,uAur:u(0),uCir:u(.8),uE0},{depthTest:true,depthWrite:false,depthFunc:THREE.LessEqualDepth});
const skyMesh=new THREE.Mesh(fsGeo,skyMat);skyMesh.frustumCulled=false;skyMesh.renderOrder=50;
/* sunlight colour on the CPU, same atmosphere */
function sunTransmit(elev,altKm){const Rg=6360,Rt=6460;const r0=Rg+altKm,mu=Math.sin(elev),b=r0*mu,t=-b+Math.sqrt(b*b-r0*r0+Rt*Rt),n=48,dt=t/n;let R=0,M=0,O=0;
 if(mu<0&&r0*r0*(1-mu*mu)<Rg*Rg)return[0,0,0];
 for(let i=0;i<n;i++){const s=(i+.5)*dt,h=Math.max(0,Math.sqrt(r0*r0+s*s+2*r0*mu*s)-Rg);R+=Math.exp(-h/8)*dt;M+=Math.exp(-h/1.2)*dt;O+=Math.max(0,1-Math.abs(h-25)/15)*dt}
 const m=M*3.996e-3*1.11*uMie.value;return[[5.802,.65],[13.558,1.881],[33.1,.085]].map(([a,o])=>Math.exp(-(R*a*1e-3+O*o*1e-3+m)))}
