await step('Oiling the engine');
/* ===================== THE SEAPLANE.  nose = -z, right wing = +x ===================== */
const RED=[-2,0,0],CREAM=[-3,0,0],DARK=[-4,0,0],WOODC=[.23,.105,.045],STEEL=[.36,.36,.37],BRASS=[.55,.36,.13],LEATH=[.17,.075,.035];
const foil=(le,te,th,y,k=9)=>{const r=[],c=te-le;for(let i=0;i<=k;i++){const t=1-i/k,x=t*t*(3-2*t)*.35+t*.65;r.push([le+c*x,y+th*(1.48*Math.sqrt(x)-.63*x-1.76*x*x+1.42*x*x*x-.52*x**4)*1.7+th*.35*Math.sin(Math.PI*x)])}for(let i=1;i<k;i++){const t=i/k,x=t*t*(3-2*t)*.35+t*.65;r.push([le+c*x,y-th*(1.48*Math.sqrt(x)-.63*x-1.76*x*x+1.42*x*x*x-.52*x**4)*.95+th*.35*Math.sin(Math.PI*x)])}return r};
const spanX=(b,st,o)=>b.loft(st.map(([x,le,te,th,y])=>foil(le,te,th,y).map(([z,yy])=>[x,yy,z])),o);
const spanY=(b,st,o)=>b.loft(st.map(([y,le,te,th])=>foil(le,te,th,0).map(([z,xx])=>[xx,y,z])),o);
const oval=(z,w,h,cy,n=2.5,k=20)=>Array.from({length:k},(_,i)=>{const a=i/k*TAU,c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.pow(Math.abs(c),2/n)*w,cy+Math.sign(s)*Math.pow(Math.abs(s),2/n)*h,z]});
function textTex(lines,w,h,font,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=font;lines.forEach((l,i)=>x.fillText(l,w/2,h*(i+.5)/lines.length+(o.dy||0)));const t=new THREE.CanvasTexture(c);t.minFilter=MIP;t.anisotropy=ANISO;t.colorSpace=THREE.NoColorSpace;return t}
const decalMat=(tex,colr)=>mat(`in vec3 position,normal;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 vP,vN;out vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
 LIGHT+`in vec3 vP,vN;in vec2 vU;out vec4 o;uniform sampler2D tD;uniform vec3 uC;void main(){float a=texture(tD,vU).r;float w=texture(tNoise,vU*2.3).r;a*=smoothstep(.30,.44,w);if(a<.02)discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uCam-vP);o=vec4(surf(vP,N,V,uC,.6,0.,1.,farVis(vP)*nearVis(vP,N,gl_FragCoord.xy)),a*.92);}`,{tD:u(tex),uC:colr},{transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const plane=new THREE.Group();const PL={};
const hingeOn=(g)=>(st,o,x,y,z,axis)=>{const q=new Builder();axis=='y'?spanY(q,st,o):spanX(q,st,o);const m=mesh(q);m.position.set(x,y,z);g.add(m);return m};
/* propeller plus the blurred disc you see when it spins */
function mkProp(R0,n,o={}){const pr=new Builder();for(let q=0;q<n;q++){pr.at(0,0,0,0,0,q/n*TAU);const R=[];for(let k=0;k<=12;k++){const t=k/12,r=.10+t*(R0-.10);const ch=(.075+.115*Math.sin(Math.PI*Math.min(1,t*1.15+.08))*(1-.25*t)*(t>.93?.72:1))*R0/1.42,tw=lerp(1.08,.26,Math.pow(t,.7))*(o.d||1),th=lerp(.050,.010,t);R.push(Array.from({length:10},(_,i)=>{const a=i/10*TAU,x=Math.cos(a)*ch,z=Math.sin(a)*th;return[x*Math.cos(tw)-z*Math.sin(tw),r,x*Math.sin(tw)+z*Math.cos(tw)]}))}
  pr.loft(R,{r:o.metal?.25:.22,me:o.metal?.9:0,p:o.metal?PT.metal:PT.plain,cf:(x,y)=>y>R0*.93?[.72,.58,.12]:!o.metal&&y>R0*.79&&y<R0*.83?[.5,.08,.04]:o.metal?[.42,.42,.44]:WOODC});pr.pop()}
 const s=o.sp||1;pr.at(0,0,0,-Math.PI/2).lathe([[.155*s,-.10],[.165*s,.02],[.13*s,.14*s],[.07*s,.23*s],[.0,.26*s]],{c:RED,r:.28,p:PT.paint},18).pop();const m=mesh(pr);
 const disc=new THREE.Mesh(new THREE.CircleGeometry(R0*1.012,48),mat(`in vec3 position;in vec2 uv;uniform mat4 modelViewMatrix,projectionMatrix,modelMatrix;out vec2 vU;out vec3 vP;void main(){vU=uv*2.-1.;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,LIGHT+`in vec2 vU;in vec3 vP;out vec4 o;uniform float uR,uN;void main(){float r=length(vU),a=atan(vU.y,vU.x);if(r>1.)discard;float s=.5+.5*cos(a*uN-uTime*31.);float k=smoothstep(.08,.2,r)*smoothstep(1.,.97,r);float d=k*(.075+.09*pow(s,6.)+.018*smoothstep(.90,.93,r));vec3 A=r>.92?vec3(.60,.48,.12):vec3(.13,.07,.04);vec3 c=A*(uSunCol*farVis(vP)*.16+amb(vec3(0,1,0)))*1.2+uSunCol*.012*pow(s,24.)*farVis(vP);o=vec4(c,d*uR);}`,{uR:u(0),uN:u(n)},{transparent:true,depthWrite:false,side:THREE.DoubleSide}));disc.renderOrder=41;
 return{m,disc,d:o.d||1,put(g,x,y,z){m.position.set(x,y,z);disc.position.set(x,y,z-.04);g.add(m,disc);return this}}}
const GP=new THREE.Group();plane.add(GP);
{const b=new Builder();
 /* fuselage */
 const FU=[[-2.55,.60,.60,0,2.1],[-2.1,.62,.66,.01,2.3],[-1.4,.62,.71,.02,2.6],[-.4,.61,.73,.03,2.7],[.6,.57,.70,.05,2.6],[1.6,.49,.60,.09,2.4],[2.6,.385,.49,.14,2.3],[3.6,.28,.385,.20,2.2],[4.6,.175,.29,.26,2.1],[5.45,.075,.20,.31,2.0]];
 b.loft(FU.map(f=>oval(f[0],f[1],f[2],f[3],f[4],28)),{r:.40,p:PT.paint,cf:(x,y,z)=>{const c=.03+Math.max(0,z)*.045;return Math.abs(y-c)<.115-z*.008&&Math.abs(x)>.02?RED:(y>.42&&z<.2)?DARK:CREAM}});
 /* cowling ring, crankcase, nine cylinders */
 const ring=[[.70,-2.58],[.765,-2.72],[.80,-2.95],[.785,-3.18],[.735,-3.28],[.70,-3.20],[.715,-2.95],[.685,-2.62]];b.at(0,0,0,Math.PI/2,0,0);b.lathe(ring.map(([r,z])=>[r,z]),{c:RED,r:.33,p:PT.paint},40,0);
 b.lathe([[.0,-3.32],[.10,-3.31],[.17,-3.25],[.20,-3.12],[.27,-3.02],[.29,-2.85],[.27,-2.62],[.40,-2.55]],{c:[.13,.135,.14],r:.42,me:.8,p:PT.metal},20,0);b.pop();
 for(let i=0;i<9;i++){const a=i/9*TAU;b.at(0,0,-2.90,0,0,a);b.lathe([[.085,.26],[.085,.33],[.118,.335],[.118,.35],[.09,.355],[.09,.375],[.122,.38],[.122,.395],[.09,.40],[.09,.42],[.124,.425],[.124,.44],[.09,.445],[.09,.465],[.124,.47],[.124,.485],[.09,.49],[.09,.51],[.12,.515],[.12,.53],[.10,.54],[.10,.60],[.06,.64]],{c:[.17,.165,.16],r:.5,me:.75,p:PT.metal},10);b.rod([.09,.28,-.10],[.09,.62,-.10],.014,{c:STEEL,r:.3,me:1},5);b.pop()}
 /* exhaust */
 b.at(0,0,0,Math.PI/2,0,0);b.pop();b.tube([[.52,-.46,-2.62],[.60,-.60,-2.35],[.63,-.64,-1.6],[.66,-.66,-.7],[.70,-.70,-.45]],.062,{c:[.30,.19,.12],r:.5,me:.85,p:PT.rust},9);b.tube([[-.52,-.46,-2.62],[-.60,-.60,-2.35],[-.63,-.64,-1.6],[-.66,-.66,-.7],[-.70,-.70,-.45]],.062,{c:[.30,.19,.12],r:.5,me:.85,p:PT.rust},9);
 /* parasol wing, cut out for ailerons */
 const W=(x,te)=>{const t=Math.abs(x)/6.9,tip=Math.sqrt(Math.max(.0,1-Math.pow(clamp((t-.84)/.16),2.1)));const c=lerp(1.92,1.70,t);const mid=-.68;const le=mid-c*.5*lerp(.18,1,tip),e=te??mid+c*.5*lerp(.18,1,tip);return[x,le,e,.115*lerp(1,.62,t)*lerp(.35,1,tip),1.44+Math.abs(x)*.045]};
 const xs=[];for(const s of[-1,1]){const L=[0,.9,1.8,2.9,4.0,4.02,5.0,6.0,6.02,6.25,6.45,6.62,6.75,6.84,6.89];const st=L.map(x=>W(s*x,x>4.01&&x<6.01?-.02:undefined));if(s<0)st.reverse();spanX(b,st,{r:.5,p:PT.fabric,cf:(x)=>Math.abs(x)>5.35&&Math.abs(x)<5.95?CREAM:Math.abs(x)<.78?CREAM:RED})}
 /* wing root fairing and fuel cap */
 b.at(0,1.66,-.75).cyl(.07,.06,.05,{c:BRASS,r:.3,me:1},10).pop();
 const S={c:CREAM,r:.4,p:PT.paint},SW={c:[.12,.12,.125],r:.4,me:.6};
 for(const s of[-1,1]){/* cabane */b.rod([s*.44,.62,-1.35],[s*.72,1.44,-1.22],.030,S,8,1.9);b.rod([s*.44,.66,-.10],[s*.72,1.44,-.16],.030,S,8,1.9);b.rod([s*.44,.66,-.10],[s*.72,1.44,-1.22],.017,S,6,1.6);
  /* main struts */b.rod([s*.56,-.42,-1.30],[s*4.25,1.60,-1.18],.040,S,8,2.3);b.rod([s*.56,-.42,-.05],[s*4.25,1.60,-.16],.036,S,8,2.3);b.rod([s*2.35,.56,-1.24],[s*2.45,1.50,-1.20],.018,S,6,1.6);b.rod([s*2.35,.56,-.10],[s*2.45,1.50,-.18],.018,S,6,1.6);
  /* float legs */b.rod([s*.52,-.50,-1.55],[s*1.22,-1.42,-1.75],.036,S,8,2.2);b.rod([s*.52,-.50,.35],[s*1.22,-1.44,.55],.034,S,8,2.2);b.rod([s*.52,-.50,.35],[s*1.22,-1.42,-1.75],.018,SW,6);b.rod([s*.40,-.60,-1.55],[s*-.95,-1.46,-1.70],.010,SW,5);b.rod([s*.40,-.60,.35],[s*-.95,-1.48,.50],.010,SW,5);
  /* wing wires */b.rod([s*.50,.62,-1.30],[s*4.2,1.60,-1.16],.007,SW,4);b.rod([s*.14,.95,4.75],[s*1.75,.40,4.85],.007,SW,4);b.rod([s*.16,.12,4.6],[s*1.75,.36,4.85],.010,SW,4)}
 b.rod([-1.22,-1.55,-1.75],[1.22,-1.55,-1.75],.030,S,8,2);b.rod([-1.22,-1.55,.55],[1.22,-1.55,.55],.030,S,8,2);
 /* floats: veed hull with a step */
 for(const s of[-1,1]){const fl=[[-3.95,.04,-1.42,-1.50],[-3.85,.17,-1.36,-1.62],[-3.55,.27,-1.34,-1.80],[-3.0,.34,-1.33,-1.97],[-2.2,.37,-1.33,-2.07],[-1.0,.375,-1.34,-2.10],[-.1,.37,-1.35,-2.10],[-.08,.365,-1.35,-2.00],[.8,.33,-1.37,-1.92],[1.7,.26,-1.40,-1.80],[2.5,.16,-1.44,-1.68],[2.95,.05,-1.48,-1.58]];
  b.loft(fl.map(([z,w,t,k])=>{const ch=lerp(t,k,.58);return[[s*1.24+w,ch,z],[s*1.24+w*.98,lerp(t,k,.3),z],[s*1.24+w*.80,t+.03,z],[s*1.24+w*.4,t+.055,z],[s*1.24,t+.06,z],[s*1.24-w*.4,t+.055,z],[s*1.24-w*.80,t+.03,z],[s*1.24-w*.98,lerp(t,k,.3),z],[s*1.24-w,ch,z],[s*1.24-w*.5,lerp(ch,k,.55),z],[s*1.24,k,z],[s*1.24+w*.5,lerp(ch,k,.55),z]]}),{r:.38,p:PT.paint,cf:(x,y,z)=>y<-1.74?DARK:(z<-3.3?RED:CREAM)});
  for(const z of[-3.1,1.3]){b.at(s*1.24,-1.30,z).cyl(.045,.045,.09,{c:STEEL,r:.3,me:1},8).sphere(.05,{c:STEEL,r:.3,me:1},1,[1.4,.5,.6]).pop()}
  /* water rudder */b.box(.03,.42,.24,{c:STEEL,r:.4,me:.8},s*1.24,-1.74,3.08)}
 /* tailplane and fin */
 for(const s of[-1,1]){const T=[[0,4.35,5.12],[.9,4.42,5.12],[1.5,4.56,5.12],[1.85,4.76,5.12],[2.0,4.98,5.12]].map(([x,a,c])=>[s*x,a,c,.05,.43]);if(s<0)T.reverse();spanX(b,T,{c:RED,r:.5,p:PT.fabric})}
 spanY(b,[[.40,3.7,5.40,.045],[.75,4.25,5.40,.045],[1.2,4.62,5.40,.04],[1.6,4.88,5.40,.035],[1.85,5.12,5.40,.028]],{c:RED,r:.5,p:PT.fabric});
 /* open cockpit, headrest fairing, mail hatch */
 b.at(0,.735,1.02,.05).torus(.36,.045,{c:LEATH,r:.55,p:PT.leather},28,8).pop();b.at(0,.725,1.02,.05).lathe([[.35,0],[.0,.004]],{c:[.012,.010,.009],r:.95},24).pop();
 b.loft([oval(1.42,.20,.03,.70),oval(1.52,.21,.20,.73,2.2),oval(1.9,.17,.15,.72,2.1),oval(2.7,.09,.06,.66),oval(3.3,.03,.02,.60)],{c:CREAM,r:.4,p:PT.paint});b.at(0,.86,1.43).sphere(.15,{c:LEATH,r:.55,p:PT.leather},2,[1.05,.9,.4]).pop();
 b.at(0,.735,-.12,.02).torus(.33,.035,{c:LEATH,r:.55,p:PT.leather},24,8).pop();b.at(0,.76,-.12).sphere(.30,{c:[.36,.26,.15],r:.9,p:PT.leather},2,[1,.34,1]).pop();b.box(.60,.03,.05,{c:LEATH,r:.5,p:PT.leather},0,.865,-.22).box(.60,.03,.05,{c:LEATH,r:.5,p:PT.leather},0,.865,-.02).box(.07,.05,.06,{c:BRASS,r:.3,me:1},.12,.88,-.22);
 /* small fittings */
 b.rod([4.1,1.50,-1.62],[4.1,1.48,-2.15],.012,{c:BRASS,r:.3,me:1},6);b.at(-2.2,1.32,-1.60).cyl(.10,.11,.16,{c:STEEL,r:.35,me:.9},14).pop();b.at(.0,.80,-1.8).cyl(.03,.03,.10,{c:BRASS,r:.3,me:1},8).pop();
 for(const s of[-1,1])b.at(s*.56,-.05,1.15).box(.06,.03,.22,{c:STEEL,r:.4,me:.8}).pop();
 /* navigation lamps */
 b.at(-6.86,1.77,-.72).sphere(.05,{c:[1,.05,.03],g:3.2,p:PT.glow},1).pop();b.at(6.86,1.77,-.72).sphere(.05,{c:[.05,1,.25],g:3.2,p:PT.glow},1).pop();b.at(0,.33,5.62).sphere(.045,{c:[1,.9,.7],g:3,p:PT.glow},1).pop();
 /* pilot */
 b.loft([oval(0,.24,.0,0,2,12)].concat([[.23,.62],[.27,.80],[.25,.93],[.13,1.03],[.07,1.07]].map(([w,y])=>Array.from({length:12},(_,i)=>{const a=-i/12*TAU;return[Math.cos(a)*w,y,1.04+Math.sin(a)*w*.72]}))).slice(1),{c:[.115,.052,.026],r:.6,p:PT.leather});
 PL.body=mesh(b);GP.add(PL.body);
 const hd=new Builder();hd.sphere(.128,{c:[.10,.045,.022],r:.55,p:PT.leather},2,[.92,1.06,1.05]);hd.at(0,-.035,-.065).sphere(.098,{c:[.52,.33,.24],r:.75,p:PT.skin},2,[.86,1.0,.85]).pop();hd.at(0,.028,0,.0).torus(.125,.012,{c:[.05,.03,.02],r:.6},20,5).pop();for(const s of[-1,1]){hd.at(s*.047,.026,-.125,Math.PI/2).torus(.036,.010,{c:BRASS,r:.25,me:1},14,6).pop();hd.at(s*.047,.026,-.130).sphere(.032,{c:[.02,.03,.03],r:.05},1,[1,1,.35]).pop();hd.at(s*.118,-.03,.01).sphere(.045,{c:[.08,.035,.018],r:.6},1,[.4,1,.8]).pop()}
 PL.head=mesh(hd);PL.head.position.set(0,1.20,1.02);GP.add(PL.head);
 /* scarf */
 const sg=new THREE.PlaneGeometry(1.25,.13,22,2);sg.rotateY(-Math.PI/2);sg.translate(0,0,.62);PL.scarf=new THREE.Mesh(sg,mat(`in vec3 position,normal;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uFl;out vec3 vP,vN;void main(){vec3 p=position;float t=p.z;float k=t*uFl;p.x+=sin(t*7.-uTime*17.)*.075*k+sin(t*3.1-uTime*7.)*.10*k;p.y+=sin(t*5.-uTime*13.+1.)*.05*k-t*t*(1.-uFl)*.55-t*.05;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=mat3(modelMatrix)*normalize(vec3(1.,.1,-cos(t*7.-uTime*17.)*.5*uFl));gl_Position=projectionMatrix*viewMatrix*w;}`,
  LIGHT+`in vec3 vP,vN;out vec4 o;void main(){vec3 N=normalize(vN);vec3 V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;o=vec4(surf(vP,N,V,vec3(.78,.70,.55),.95,0.,1.,farVis(vP)),1);}`,{uFl:u(1)},{side:THREE.DoubleSide}));PL.scarf.position.set(.05,1.05,1.12);GP.add(PL.scarf);
 /* glass */
 const g=new Builder();const wx=[[-.34,.02],[-.20,-.13],[.20,-.13],[.34,.02]];for(let i=0;i<3;i++){const[a,c]=[wx[i],wx[i+1]];g.raw([a[0],.70,.50+a[1],c[0],.70,.50+c[1],c[0]*.86,1.02,.60+c[1],a[0]*.86,1.02,.60+a[1]],[0,1,2,0,2,3],{c:[.02,.03,.03],r:.04,p:PT.glass})}PL.glass=mesh(g,solidT);PL.glass.renderOrder=40;GP.add(PL.glass);
 const fr=new Builder();for(let i=0;i<4;i++){const a=wx[i];fr.rod([a[0],.70,.50+a[1]],[a[0]*.86,1.02,.60+a[1]],.009,{c:BRASS,r:.35,me:1},5);if(i<3){const c=wx[i+1];fr.rod([a[0]*.86,1.02,.60+a[1]],[c[0]*.86,1.02,.60+c[1]],.009,{c:BRASS,r:.35,me:1},5)}}GP.add(mesh(fr));
 /* moving surfaces, each hinged at its leading edge */
 const hinge=(st,o,x,y,z,axis)=>{const q=new Builder();axis=='y'?spanY(q,st,o):spanX(q,st,o);const m=mesh(q);m.position.set(x,y,z);GP.add(m);return m};
 for(const s of[-1,1]){const st=[4.04,5.0,5.98].map(x=>{const t=x/6.9;const te=-.68+lerp(1.92,1.70,t)*.5;return[s*x,0,te+.02,.045,x*.045-.23]});if(s<0)st.reverse();PL[s<0?'ailL':'ailR']=hinge(st,{r:.5,p:PT.fabric,cf:x=>Math.abs(x)>5.35&&Math.abs(x)<5.95?CREAM:RED},0,1.67,0,'x')}
 {const st=[[-2.0,.05,.30],[-1.7,.02,.50],[-.9,.01,.60],[-.12,.01,.62]].map(([x,a,c])=>[x,a,c,.032,0]);PL.elL=hinge(st,{c:RED,r:.5,p:PT.fabric},0,.44,5.13,'x');PL.elR=hinge(st.map(q=>[-q[0],q[1],q[2],q[3],q[4]]).reverse(),{c:RED,r:.5,p:PT.fabric},0,.44,5.13,'x')}
 PL.rud=hinge([[.10,.02,.34,.03],[.45,.01,.62,.035],[1.1,.01,.70,.035],[1.6,.01,.56,.03],[1.85,.02,.36,.022],[1.97,.06,.20,.012]],{r:.5,p:PT.fabric,cf:(x,y)=>y>.75&&y<1.2?CREAM:RED},0,0,5.42,'y');
 const pr0=mkProp(1.42,2);pr0.put(GP,0,0,-3.36);PL.petrel={g:GP,len:4,head:PL.head,scarf:PL.scarf,ailL:PL.ailL,ailR:PL.ailR,el:[PL.elL,PL.elR],rud:[PL.rud],props:[pr0]};
 /* lettering */
 const f1t=textTex(['VESPER  MAIL'],1024,128,'700 92px "Josefin Sans","Futura","Trebuchet MS",sans-serif',{dy:6}),f2t=textTex(['V·M·7'],512,256,'700 190px "Josefin Sans","Futura","Trebuchet MS",sans-serif',{dy:12});
 for(const s of[-1,1]){const n=14,P=[],U=[],I=[],N=[];for(let i=0;i<=n;i++){const t=i/n,z=s>0?lerp(3.0,.2,t):lerp(.2,3.0,t);let k=0;while(k<FU.length-2&&FU[k+1][0]<z)k++;const q=(z-FU[k][0])/(FU[k+1][0]-FU[k][0]);const w=lerp(FU[k][1],FU[k+1][1],q),h=lerp(FU[k][2],FU[k+1][2],q),cy=lerp(FU[k][3],FU[k+1][3],q),e=lerp(FU[k][4],FU[k+1][4],q);for(const v of[0,1]){const y=-.36+v*.30+z*.03;const sy=clamp((y-cy)/h,-.98,.98);P.push(s*(w*Math.pow(1-Math.pow(Math.abs(sy),e),1/e)+.006),y,z);U.push(t,v);N.push(s,0,0)}}for(let i=0;i<n;i++){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));ge.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));ge.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));ge.setIndex(I);const m=new THREE.Mesh(ge,decalMat(f1t,solU.uP3));m.renderOrder=30;GP.add(m)}
 {const P=[],U=[],I=[],N=[],nx=10,nz=8;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=lerp(1.5,3.9,i/nx),z=lerp(.02,-1.36,j/nz);const w=W(x);const f=foil(w[1],w[2],w[3],w[4]);let y=w[4];for(let k=0;k<8;k++){const a=f[k],c=f[k+1];if((z<=a[0]&&z>=c[0])){y=lerp(a[1],c[1],(z-a[0])/(c[0]-a[0]));break}}P.push(x,y+.012,z);U.push(i/nx,j/nz);N.push(0,1,0)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;I.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));ge.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));ge.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));ge.setIndex(I);const m=new THREE.Mesh(ge,decalMat(f2t,solU.uP2));m.renderOrder=30;GP.add(m)}
 scene.add(plane)}
/* two shadow maps: a sharp one for the plane, a wide one for trees, houses and boats */
const shA=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.UnsignedByteType}),shB=new THREE.WebGLRenderTarget(2048,2048,{type:THREE.UnsignedByteType});
for(const s of[shA,shB]){s.depthTexture=new THREE.DepthTexture(s.width,s.height,THREE.UnsignedIntType);s.depthTexture.minFilter=s.depthTexture.magFilter=NEA}
const camA=new THREE.OrthographicCamera(-9.5,9.5,9.5,-9.5,1,60),camB=new THREE.OrthographicCamera(-210,210,210,-210,10,1000);G.tShA.value=shA.depthTexture;G.tShB.value=shB.depthTexture;
const shS=new THREE.Scene();shS.matrixWorldAutoUpdate=false;const casters=[];/* [mesh, depth material] */
let shTick=0;const _c=new V3,_u=new V3(0,1,0);
function shadowPass(o,cm,un,rt,list){renderer.setRenderTarget(rt);renderer.clear(false,true,false);const old=list.map(([m,d])=>{const q=m.material;m.material=d;return q});shS.children=list.map(l=>l[0]);renderer.render(shS,cm);list.forEach(([m],i)=>m.material=old[i]);un.value.multiplyMatrices(cm.projectionMatrix,cm.matrixWorldInverse)}
const planeCast=[];plane.traverse(o=>{if(o.isMesh&&o.material===solid)planeCast.push([o,depM])});
hooks.shadow=()=>{const L=G.uSun.value;const on=L.y>.02&&(G.uSunCol.value.x>.002);G.uShOn.value.set(on&&plane.visible?1:0,on?1:0);if(!on)return;plane.updateMatrixWorld(true);
 if(plane.visible){camA.position.copy(plane.position).addScaledVector(L,30);camA.lookAt(plane.position);camA.updateMatrixWorld();shadowPass(plane,camA,G.uShA,shA,planeCast.filter(([m])=>m.visible))}
 if(shTick++%2==0){cam.getWorldDirection(_c);_c.y*=.3;_c.normalize().multiplyScalar(130).add(cam.position);const wl=waterLevel(_c.x,_c.z);_c.y=Math.max(wl,landH(_c.x,_c.z));if(cam.position.y-_c.y>420){G.uShOn.value.y=0;return}
  const s=420/2048;camB.position.copy(_c).addScaledVector(L,500);camB.up.set(0,1,0);camB.lookAt(_c);camB.updateMatrixWorld();/* snap to texels so edges do not crawl */const e=camB.matrixWorldInverse.elements;const x=e[12],y=e[13];camB.matrixWorldInverse.elements[12]=Math.round(x/s)*s;camB.matrixWorldInverse.elements[13]=Math.round(y/s)*s;camB.matrixWorld.copy(camB.matrixWorldInverse).invert();camB.matrixWorldAutoUpdate=false;
  const list=casters.filter(([m])=>m.visible&&(!m.userData.near||m.userData.near()));if(plane.visible)list.push(...planeCast.filter(([m])=>m.visible));for(const T of trees)for(let l=0;l<2;l++)if(T.L[l].me.visible)list.push([T.L[l].me,treeDep]);shadowPass(null,camB,G.uShB,shB,list)}};
const treeDep=mat(TREE_VS.replace('out vec3 vP,vN,vL;out vec2 vA;','vec3 vP,vN,vL;vec2 vA;'),depthFS,{},{side:THREE.DoubleSide});
