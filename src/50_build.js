/* ===================== BUILDER: solid things made of simple shapes, one shared material ===================== */
/* pattern ids used by the material */
const PT={plain:0,paint:1,fabric:2,wood:3,plaster:4,tile:5,stone:6,glass:7,glow:8,leather:9,metal:10,plank:11,rust:12,skin:13,lens:14,cloth:15,facade:16,glassf:17,ice:18,thatch:19,steel:20,strata:21,silk:22};
/* the layered desert rock, the same bands the cliffs have */
const STRATA=`vec3 strataC(vec3 P,float k,float dist){float ly=P.y+dot(P.xz,vec2(.09,-.05))*.35+(texture(tNoise,P.xz/271.).r-.5)*11.+(texture(tNoise,P.xz/37.).r-.5)*1.3;float st=texture(tNoise,vec2(ly/61.,.31)).r*.6+texture(tNoise,vec2(ly/13.,.77)).b*.4;vec3 r=mix(vec3(.30,.115,.055),vec3(.62,.315,.165),sat(st*1.7-.35+k*.55));r=mix(r,mix(vec3(.72,.50,.33),vec3(.36,.125,.065),smoothstep(.40,.60,texture(tNoise,vec2(ly/190.,.57)).r)),.62);r=mix(r,vec3(.80,.63,.46),smoothstep(.58,.66,texture(tNoise,vec2(ly/34.,.13)).g)*.62);return r*(1.-.34*smoothstep(.56,.66,texture(tNoise,vec2(ly/7.5,.41)).b)*smoothstep(2600.,500.,dist));}
`;
class Builder{constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.i=[];this.M=new M4;this.st=[]}
 push(m){this.st.push(this.M.clone());this.M.multiply(m);return this}pop(){this.M=this.st.pop();return this}
 at(x,y,z,rx=0,ry=0,rz=0,s=1){return this.push(new M4().compose(new V3(x,y,z),new Quat().setFromEuler(new Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?new V3(...s):new V3(s,s,s)))}
 /* raw: pos[], idx[], opts; normals are computed with an optional crease */
 raw(P,I,o,N){const b=this.p.length/3,v=new V3,q=new THREE.Matrix3().getNormalMatrix(this.M);const col=o.c||[.8,.8,.8],ma=[o.r??.6,o.me??0,o.g??0,o.p??0];const flip=this.M.determinant()<0;
  if(!N){N=new Float32Array(P.length);const a=new V3,e=new V3,f=new V3;for(let k=0;k<I.length;k+=3){const[x,y,z]=[I[k]*3,I[k+1]*3,I[k+2]*3];a.set(P[x],P[x+1],P[x+2]);e.set(P[y]-a.x,P[y+1]-a.y,P[y+2]-a.z);f.set(P[z]-a.x,P[z+1]-a.y,P[z+2]-a.z);e.cross(f);for(const w of[x,y,z]){N[w]+=e.x;N[w+1]+=e.y;N[w+2]+=e.z}}}
  for(let k=0;k<P.length;k+=3){v.set(P[k],P[k+1],P[k+2]).applyMatrix4(this.M);this.p.push(v.x,v.y,v.z);v.set(N[k],N[k+1],N[k+2]).applyMatrix3(q).normalize();this.n.push(v.x,v.y,v.z);const cc=o.cf?o.cf(P[k],P[k+1],P[k+2]):col;this.c.push(...cc);this.m.push(...ma)}
  for(let k=0;k<I.length;k+=3)flip?this.i.push(b+I[k],b+I[k+2],b+I[k+1]):this.i.push(b+I[k],b+I[k+1],b+I[k+2]);return this}
 box(w,h,d,o,x=0,y=0,z=0){const P=[],I=[],N=[];const f=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];for(const n of f){const u=n[1]?[1,0,0]:[0,1,0],t=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];const b=P.length/3;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x+(n[0]+t[0]*a+u[0]*c)*w/2,y+(n[1]+t[1]*a+u[1]*c)*h/2,z+(n[2]+t[2]*a+u[2]*c)*d/2);N.push(...n)}/* counter-clockwise from outside: the other way round every wall is lit from behind */I.push(b,b+2,b+1,b,b+3,b+2)}return this.raw(P,I,o,N)}
 /* loft through rings: rings[k] = array of [x,y,z], all the same length, closed */
 loft(R,o,cap=1,open=0){const n=R[0].length,P=[],I=[];R.forEach(r=>r.forEach(v=>P.push(...v)));const w=open?n-1:n;for(let k=0;k<R.length-1;k++)for(let i=0;i<w;i++){const a=k*n+i,b=k*n+(i+1)%n,c=a+n,d=b+n;I.push(a,b,c,b,d,c)}
  const N=new Float32Array(P.length),a=new V3,e=new V3,f=new V3;for(let k=0;k<I.length;k+=3){const[x,y,z]=[I[k]*3,I[k+1]*3,I[k+2]*3];a.set(P[x],P[x+1],P[x+2]);e.set(P[y]-a.x,P[y+1]-a.y,P[y+2]-a.z);f.set(P[z]-a.x,P[z+1]-a.y,P[z+2]-a.z);e.cross(f);for(const w of[x,y,z]){N[w]+=e.x;N[w+1]+=e.y;N[w+2]+=e.z}}
  this.raw(P,I,o,N);if(cap&&!open)for(const[k,s]of[[0,1],[R.length-1,-1]]){const r=R[k],q=[],J=[];const m=[0,1,2].map(c=>r.reduce((a,v)=>a+v[c],0)/n);q.push(...m);r.forEach(v=>q.push(...v));for(let i=0;i<n;i++)s>0?J.push(0,1+(i+1)%n,1+i):J.push(0,1+i,1+(i+1)%n);this.raw(q,J,o)}return this}
 lathe(pr,o,n=16,cap=1){return this.loft(pr.map(([r,y])=>Array.from({length:n},(_,i)=>{const a=-i/n*TAU;return[Math.cos(a)*r,y,Math.sin(a)*r]})),o,cap)}
 cyl(r0,r1,h,o,n=12){return this.lathe([[r0,0],[r1,h]],o,n)}
 sphere(r,o,d=2,s=[1,1,1]){const q=ico(d),P=[],I=[],N=[];q.p.forEach(v=>{P.push(v[0]*r*s[0],v[1]*r*s[1],v[2]*r*s[2]);const l=Math.hypot(v[0]/s[0],v[1]/s[1],v[2]/s[2]);N.push(v[0]/s[0]/l,v[1]/s[1]/l,v[2]/s[2]/l)});q.f.forEach(f=>I.push(...f));return this.raw(P,I,o,N)}
 torus(R,r,o,n=24,m=8,arc=TAU){const P=[],I=[],N=[];const cl=arc>=TAU-.01;for(let i=0;i<=n;i++)for(let j=0;j<m;j++){const a=i/n*arc,b=j/m*TAU;P.push(Math.cos(a)*(R+r*Math.cos(b)),r*Math.sin(b),Math.sin(a)*(R+r*Math.cos(b)));N.push(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b))}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;I.push(a,b,a+m,b,b+m,a+m)}return this.raw(P,I,o,N)}
 /* strut between two points; ax>1 makes it a streamlined blade along z */
 rod(a,b,r,o,n=8,ax=1){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),L=d.length();d.normalize();let s=new V3(0,0,1);s.addScaledVector(d,-s.dot(d));if(s.lengthSq()<.02)s.set(1,0,0).addScaledVector(d,-d.x);s.normalize();const t=new V3().crossVectors(d,s);const ring=c=>Array.from({length:n},(_,i)=>{const q=i/n*TAU,u=Math.cos(q)*r*ax,v=Math.sin(q)*r;return[c.x+s.x*u+t.x*v,c.y+s.y*u+t.y*v,c.z+s.z*u+t.z*v]});return this.loft([ring(A),ring(B)],o)}
 tube(pts,r,o,n=6){for(let i=0;i<pts.length-1;i++)this.rod(pts[i],pts[i+1],r,o,n);return this}
 geo(inst){const g=inst?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.n),3));g.setAttribute('col',new THREE.BufferAttribute(new Float32Array(this.c),3));g.setAttribute('mt',new THREE.BufferAttribute(new Float32Array(this.m),4));g.setIndex(this.i);g.computeBoundingSphere();return g}}
const SOL_VS=`in vec3 position,normal,col;in vec4 mt;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
#ifdef INST
in vec4 iA,iB;in vec3 iC;
#endif
out vec3 vP,vN,vL,vC,vLN;out vec4 vM;out float vS;
void main(){vec3 p=position,n=normal;vS=0.;vC=col;vL=position;vLN=normal;vM=mt;
#ifdef INST
 float c=cos(iB.x),s=sin(iB.x);mat3 R=mat3(c,0,-s,0,1,0,s,0,c);vL=p*vec3(iB.y,iB.z,iB.y);p=R*vL+iA.xyz;n=normalize(R*(n/vec3(iB.y,iB.z,iB.y)));vS=iA.w;if((mt.w>3.5&&mt.w<4.5)||(mt.w>15.5&&mt.w<17.5)||mt.w>18.5)vC=col*iC;if(col.r<0.){if(col.r<-.9)vC=iC.brg*-col;else{/* shutters and doors: one of eight paints for each house */int k=int(fract(iA.w*7.31)*8.);vC=(k==0?vec3(.075,.200,.120):k==1?vec3(.070,.190,.330):k==2?vec3(.120,.330,.340):k==3?vec3(.330,.075,.050):k==4?vec3(.480,.300,.095):k==5?vec3(.270,.340,.370):k==6?vec3(.170,.100,.055):vec3(.200,.300,.170))*(-col*1.9);}}
 /* roofs: fired clay from pale to dark, or slate */if(mt.w>4.5&&mt.w<5.5){float k=fract(iA.w*5.7+.13);vC=iB.w>.5&&k>.22?mix(vec3(.115,.125,.145),vec3(.190,.190,.195),fract(k*3.7)):col*mix(vec3(.66,.74,.86),vec3(1.24,1.16,1.),k);}
#endif
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=mat3(modelMatrix)*n;
#ifdef DEPTH
 gl_Position=projectionMatrix*viewMatrix*w;
#else
 gl_Position=projectionMatrix*viewMatrix*w;
#endif
}`;
const SOL_FS=LIGHT+STRATA+`in vec3 vP,vN,vL,vC,vLN;in vec4 vM;in float vS;out vec4 o;uniform float uGlowK;uniform vec3 uP1,uP2,uP3;
vec4 tn(vec3 p,float s){vec3 w=vLN*vLN;w*=w;w/=w.x+w.y+w.z;w=max(w-.04,0.);w/=w.x+w.y+w.z;vec4 r=vec4(0);if(w.x>0.)r+=texture(tNoise,p.zy/s)*w.x;if(w.y>0.)r+=texture(tNoise,p.xz/s)*w.y;if(w.z>0.)r+=texture(tNoise,p.xy/s)*w.z;return r;}
void main(){vec3 P=vP,E=uCam-P;float dist=length(E);vec3 V=E/dist,N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 A=vC;float ro=vM.x,me=vM.y,em=vM.z;int p=int(vM.w+.5);vec3 q=vL+vS*13.7;float ao=1.;float nr=smoothstep(260.,30.,dist);vec3 ex=vec3(0);
 if(A.r<-1.5){A=A.r>-2.5?uP1:A.r>-3.5?uP2:uP3;}else if(A.r<0.)A=vec3(.60,.61,.62);
 if(p==1||p==2){vec4 a=tn(q,2.3),b=tn(q,.31);float wear=smoothstep(.60,.80,a.r*.55+b.r*.55);A*=.86+.26*a.r;A=mix(A,A*vec3(.72,.66,.58),smoothstep(.45,.85,a.g)*.35);
  if(p==1){A=mix(A,vec3(.40,.39,.37),wear*.55);me=mix(me,.7,wear*.5);ro=mix(ro,.42,wear);/* panel lines and rivets */float ln=min(abs(fract(vL.z*1.05+.5)-.5)/1.05,9.);float k=smoothstep(.007,.002,ln)*nr;vec2 rv=vec2(fract(vL.z*1.05+.5)-.5,fract(atan(vL.x,vL.y-.2)*7.)-.5);float r2=smoothstep(.10,.05,length(vec2((abs(rv.x)-.035)*3.,rv.y)))*nr*smoothstep(26.,7.,dist);A*=1.-.42*k;N=normalize(N+vec3(0,0,sign(rv.x))*r2*.22);}
  else{float rb=abs(fract(vL.x*2.35)-.5);A*=1.-.10*smoothstep(.06,.0,rb)*nr;N=normalize(N+vec3(sign(fract(vL.x*2.35)-.5),0,0)*smoothstep(.16,.0,rb)*.07*nr);ro=.62;}}
 else if(p==3||p==11){float ax=p==11?q.x:q.y;vec4 a=tn(q*vec3(1.,1.,1.),1.9);float pl=p==11?floor(q.x*3.4):floor(q.y*2.8+q.x*0.);float g=texture(tNoise,vec2(q.z*.23+pl*.37,ax*2.2+pl*.13)).r;A*=.62+.62*g+(h11(pl)-.5)*.26;float gp=p==11?abs(fract(q.x*3.4)-.5):abs(fract(q.y*2.8)-.5);A*=1.-.62*smoothstep(.43,.5,gp)*nr;A=mix(A,vec3(.30,.29,.27),smoothstep(.55,.8,a.r)*.35);if(P.y<1.1&&P.y>-3.)A*=mix(.42,1.,smoothstep(.2,1.1,P.y));ro=.86;}
 else if(p==4){vec4 a=tn(q,7.),b=tn(q,1.4);A*=.84+.26*a.r;A=mix(A,A*vec3(.66,.58,.48),smoothstep(.52,.86,a.a*.7+b.r*.35)*.42);A=mix(A,vec3(.42,.34,.27),smoothstep(.74,.82,b.r*.5+a.g*.55)*.6);A*=mix(.74,1.,smoothstep(0.,1.6,vL.y));N=normalize(N+(b.rgb-.5)*.16*nr);ro=.93;}
 else if(p==5){float u=abs(vLN.x)>abs(vLN.z)?q.z:q.x;float v=length(vec2(abs(vLN.x)>abs(vLN.z)?vL.x:vL.z,vL.y));float cu=fract(u*4.2),row=fract(v*2.6);float hh=abs(cu-.5);vec4 a=tn(q,3.1);float id=h21(vec2(floor(u*4.2),floor(v*2.6)+vS*9.));A*=mix(1.,.58+.62*id,.75)*(.72+.5*a.r);float k=nr;A*=1.-.42*smoothstep(.34,.5,hh)*k-.30*smoothstep(.86,1.,row)*k;vec3 t=abs(vLN.x)>abs(vLN.z)?vec3(0,0,1):vec3(1,0,0);N=normalize(N+t*(cu-.5)*1.1*k);A=mix(A,vec3(.17,.17,.10),smoothstep(.60,.86,a.g)*.42);ro=.90;}
 else if(p==6){vec4 a=tn(q,2.7),b=tn(q,.9);vec2 g=abs(vLN.y)>.6?q.xz:vec2(q.x+q.z,q.y);g*=vec2(1.15,1.9);g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);float id=h21(floor(g));A*=(.64+.50*id)*(.75+.5*a.r);A*=1.-.45*smoothstep(.43,.5,max(f.x,f.y))*nr;N=normalize(N+(b.rgb-.5)*.45*nr);if(P.y<1.5&&P.y>-3.){A*=mix(.38,1.,smoothstep(.1,1.5,P.y));A=mix(A,vec3(.05,.07,.03),smoothstep(.9,.2,P.y)*.6);}ro=.9;}
 else if(p==7){ro=.05;A=vec3(.02,.028,.03);ex+=vec3(1.,.62,.27)*em*uGlowK*(.55+.45*h11(vS*3.7+floor(vL.x)+floor(vL.y*.5)*3.));}
 else if(p==8){ex+=A*em;A*=.2;}
 else if(p==9){vec4 a=tn(q,.5);A*=.7+.6*a.r;ro=.55;}
 else if(p==10){vec4 a=tn(q,1.1);ro=clamp(ro+(a.r-.5)*.3,.08,1.);A*=.8+.35*a.b;}
 else if(p==12){vec4 a=tn(q,3.7),b=tn(q,.8);float r=smoothstep(.40,.66,a.r*.6+b.r*.4);A=mix(A,mix(vec3(.17,.065,.028),vec3(.30,.13,.05),b.r),r*.9);ro=mix(ro,.92,r);me*=1.-r;}
 else if(p==20){/* riveted plates: seams, a row of rivets beside them, rust runs and soot */bool sx=abs(vLN.x)>abs(vLN.z),fl=abs(vLN.y)>.6;vec2 g=fl?q.xz:vec2(sx?q.z:q.x,q.y),cs=vec2(2.05,6.4),c=g/cs+vec2(.5,.27);vec2 f=.5-abs(fract(c)-.5);float id=h21(floor(c)+3.);vec4 a=tn(q,13.),b=tn(q*vec3(1.,.16,1.),2.6);float px=dist*.0011;vec2 sd=f*cs;float sm=max(smoothstep(.05+px,.0,sd.x),smoothstep(.05+px,.0,sd.y))*min(1.,.10/max(px,.02));A*=.84+.13*id+.24*a.r;A*=1.-.40*sm;A=mix(A,vec3(.17,.062,.028),smoothstep(.60,.84,b.r*.62+a.g*.48)*.55);A=mix(A,A*vec3(.56,.56,.60),smoothstep(.48,.80,b.g)*.36);vec2 rv=vec2(sd.x-.17,(abs(fract(g.y/.36)-.5))*.36);float rr=smoothstep(.065,.035,length(rv))*smoothstep(95.,22.,dist);A*=1.+.30*rr;vec3 tg=fl||!sx?vec3(1,0,0):vec3(0,0,1);N=normalize(N+tg*(rv.x*6.)*rr+tg*sm*.10);ro=.60;me=0.;}
 else if(p==21){/* carved out of the canyon itself */vec4 a=tn(q,9.),b=tn(q,1.7);A=mix(strataC(P,a.r-.5,dist),A,.50)*(.70+.50*a.b)*(.82+.36*b.r);A*=mix(.50,1.,smoothstep(0.,3.4,P.y));N=normalize(N+(b.rgb-.5)*.34*nr+(a.rgb-.5)*.16);ro=.93;}
 else if(p==15||p==22){vec4 a=tn(q,p==22?2.3:.6);A*=.8+.35*a.r;ro=.95;}
 else if(p==16||p==17){bool sx=abs(vLN.x)>abs(vLN.z);float hu=sx?vL.z:vL.x,hv=vL.y;vec4 a=tn(q,9.);A*=.86+.24*a.r;
  if(abs(vLN.y)>.5){A*=.5+.3*a.b;ro=.95;}
  else{vec2 cs=p==17?vec2(1.8,3.7):vec2(3.3,3.55),g=vec2(hu,hv)/cs+vec2(.5,0.),id=floor(g),f=fract(g),fw=fwidth(g);float sd=floor(vS*97.)+(sx?31.:0.)+(vLN.x+vLN.z>0.?7.:0.),h=h21(id+sd);
   vec2 lo=p==17?vec2(.04,.09):vec2(.25,.20),hi=p==17?vec2(.96,.95):vec2(.75,.80);fw=max(fw,vec2(.01));vec2 w2=smoothstep(lo-fw,lo+fw,f)*(1.-smoothstep(hi-fw,hi+fw,f));float w=mix(w2.x*w2.y,(hi.x-lo.x)*(hi.y-lo.y),smoothstep(.35,.9,max(fw.x,fw.y)));w*=smoothstep(2.,4.2,hv);
   if(p==16){A*=1.-.16*smoothstep(.10,.0,abs(fract(id.y/11.+vS)-.04))*(1.-w);float pi2=step(.5,fract(id.x*.5));A*=1.-.07*pi2;}
   float fl=mix(.14,.44,h21(vec2(sd,3.)));float lit=mix(step(h,fl),fl,smoothstep(.5,1.4,max(fw.x,fw.y)));vec3 lc=mix(vec3(1.,.56,.22),vec3(.80,.86,1.),step(.86,h21(id*1.7+sd)));if(p==17)lc=mix(lc,vec3(.92,.94,1.),.5);
   float fr=.05+.95*pow(1.-sat(dot(N,V)),5.);vec3 rf=pano(reflect(-V,N),p==17?0.:1.5)*fr*(p==17?1.5:1.)+uSunCol*farVis(P)*pow(max(dot(reflect(-V,N),uSun),0.),600.)*3.;A=mix(A,p==17?vec3(.035,.055,.065):vec3(.022,.028,.032),w);ro=.92;ex+=w*(lc*lit*uGlowK*(.08+.36*h21(id+sd+5.))+rf*(1.-.4*lit*uGlowK));
   if(hv<4.2)ex+=lc*uGlowK*.22*step(.35,fract(hu/7.))*smoothstep(.6,1.,hv)*smoothstep(4.,3.4,hv);}}
 else if(p==18){vec4 a=tn(q,38.),b=tn(q,7.);float st=fract(q.y*.09+a.r*1.4);A=mix(vec3(.80,.88,.93),vec3(.22,.55,.68),smoothstep(.45,.80,a.g*.7+(1.-abs(N.y))*.45)*.85);A=mix(A,vec3(.10,.36,.48),smoothstep(.09,.0,abs(st-.5))*.5);A=mix(A,vec3(.86,.90,.94),smoothstep(.35,.7,N.y));if(P.y<3.)A=mix(vec3(.12,.46,.55),A,smoothstep(.2,3.,P.y));N=normalize(N+(b.rgb-.5)*.35);ro=mix(.35,.85,smoothstep(.3,.7,N.y));}
 else if(p==19){vec4 a=tn(q*vec3(1.,.35,1.),.9);A*=.55+.75*a.r;A*=.8+.35*fract(q.y*2.1);ro=.97;}
 float vis=farVis(P);{vec3 gn=normalize(vN)*(gl_FrontFacing?1.:-1.);if(dist<2000.&&vis>.01&&dot(gn,uSun)>-.25)vis*=nearVis(P,gn,gl_FragCoord.xy);}
 vec3 c=surf(P,N,V,A,ro,me,ao,vis)+ex;if(p==22)c+=A*uSunCol*farVis(P)*max(-dot(N,uSun),0.)*.21;
 if(p==7&&em<.01){float f=.04+.96*pow(1.-sat(dot(N,V)),5.);c=pano(reflect(-V,N),0.)*f+uSunCol*vis*pow(max(dot(reflect(-V,N),uSun),0.),900.)*8.;o=vec4(c,mix(.20,.92,f));return;}
#ifdef PLANE
 o=vec4(c,0.);
#else
 o=vec4(c,1.);
#endif
}`;
const solU={uGlowK:u(0),uP1:u(new V3(.52,.085,.045)),uP2:u(new V3(.80,.72,.56)),uP3:u(new V3(.045,.075,.095))};
const solid=mat(SOL_VS,SOL_FS,solU,{side:THREE.DoubleSide}),solidP=mat(SOL_VS,SOL_FS,solU,{defines:{PLANE:1},side:THREE.DoubleSide}),solidI=mat(SOL_VS,SOL_FS,solU,{defines:{INST:1},side:THREE.DoubleSide}),solidT=mat(SOL_VS,SOL_FS,solU,{transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
const depthFS=`out vec4 o;void main(){o=vec4(1);}`;
const depM=mat(SOL_VS.replace(/out vec3 vP[^;]*;out vec4 vM;out float vS;/,'vec3 vP,vN,vL,vC,vLN;vec4 vM;float vS;'),depthFS,{},{side:THREE.DoubleSide}),depI=mat(SOL_VS.replace(/out vec3 vP[^;]*;out vec4 vM;out float vS;/,'vec3 vP,vN,vL,vC,vLN;vec4 vM;float vS;'),depthFS,{},{defines:{INST:1},side:THREE.DoubleSide});
const mesh=(b,m=solid)=>{const o=new THREE.Mesh(b instanceof Builder?b.geo():b,m);return o};
