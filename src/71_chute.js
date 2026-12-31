/* ===================== THE PARACHUTE: hold B and the plane stops where it is =====================
   it fires out of the top of the wing, swings overhead as the speed goes, and lets you down gently.
   let go, and the engine has you flying again within a second */
function chuteTick(dt){const i=F.inp;F.cT+=dt;F.re=Math.max(0,F.re-dt);const on=!F.water&&!F.man&&!F.crash&&(i.h||(F.co&&F.cT<.42));
 if(on&&!F.co){F.co=1;F.cT=0;F.re=0;F.cv=Math.max(F.V,1);F.rollT=0;F.roll=0;SFX.chute();CAM.shake=Math.max(CAM.shake,clamp(F.V/90,.12,.9))}
 else if(!on&&F.co){F.co=0;if(!F.water){F.re=1.5;SFX.cut()}}
 F.ch=clamp(F.ch+(F.co?dt*5:-dt*3))}
/* what is under the plane: ground, water, or the roof of something */
function under(){const g=landH(F.p.x,F.p.z);return{g:Math.max(g,topH(F.p.x,F.p.z)),sea:g<F.wl-.6}}
function hang(dt){const i=F.inp,t=G.uTime.value,k=Math.exp(-dt*12*F.ch),u=under(),h=F.p.y-Math.max(u.g,F.wl)-1.9;
 F.v.x*=k;F.v.z*=k;F.V=Math.hypot(F.v.x,F.v.z);
 F.dps=damp(F.dps,-i.x*1.15,4,dt);F.psi+=F.dps*dt;const sw=clamp(F.V/40);F.ph=damp(F.ph,Math.sin(t*1.45)*.045+F.dps*.10,3.4,dt);F.th=damp(F.th,.02+Math.sin(t*1.13+1)*.03+sw*.34,4.6,dt);
 /* W holds your height, S comes down faster, and it always slows for the last few metres */
 let dn=i.y>.3?0:i.y<-.3?clamp(h*.55,2.3,22):clamp(h*.12,1.7,4);if(!u.sea)dn=h<8?-clamp((8-h)*.9,0,6):Math.min(dn,(h-8)*.9);
 if(dn>0&&hitTest(_v.set(F.p.x,F.p.y-Math.min(9,2+dn*.5),F.p.z)))dn=0;
 F.v.y=damp(F.v.y,-dn,F.ch>.9?3.4:1.6,dt);F.p.addScaledVector(F.v,dt);F.vy=F.v.y;F.sink=0;F.edge=0}
const CHU=(()=>{const b=new Builder(),N=20,M=10,K=4,R=5.4,H=3.7,L=9.6,Q=[[.60,.050,.032],[.80,.78,.72],[.050,.14,.35],[.80,.78,.72]];const at=(i,k,j)=>{const u=.055+.945*j/M,w=Math.sin(k/K*Math.PI),a=(i+k/K)/N*TAU,q=u*1.70,r=R*Math.sin(q)*(1+.050*w*u);return[Math.cos(a)*r,L+H*Math.cos(q)+.16*w*Math.sin(q)+(j==M?.34*w:0),Math.sin(a)*r]};
 for(let i=0;i<N;i++){const P=[],I=[];for(let j=0;j<=M;j++)for(let k=0;k<=K;k++)P.push(...at(i,k,j));for(let j=0;j<M;j++)for(let k=0;k<K;k++){const a=j*(K+1)+k;I.push(a,a+1,a+K+1,a+1,a+K+2,a+K+1)}b.raw(P,I,{c:Q[i%4],r:.9,p:PT.silk});b.rod(at(i,0,M),[Math.cos(i/N*TAU)*.10,1.9,Math.sin(i/N*TAU)*.10],.016,{c:[.62,.60,.54],r:.9,p:PT.cloth},3)}
 const o=mesh(b,solidP);o.visible=false;o.rotation.order='YXZ';o.frustumCulled=false;scene.add(o);casters.push([o,depM]);o.userData.near=()=>o.visible;
 /* the straps from the lines to the wing */const s=new Builder();for(const q of[-1,1])s.rod([0,1.95,0],[q*.62,0,.1],.030,{c:[.20,.18,.15],r:.9,p:PT.cloth},4);const e=mesh(s,solidP);e.visible=false;e.frustumCulled=false;scene.add(e);
 return{o,e,p:new V3,d:new V3(0,1,0),v:new V3,free:0,s:0}})();
const _ca=new V3,_cq=new Quat,_cu=new V3(0,1,0);
function poseChute(dt){const C=CHU,o=C.o;if(F.ch>.01&&!C.free&&(F.co||F.ch>.6&&!F.water)){/* overhead when you hang still, streaming out behind while there is still speed on */const t=G.uTime.value,sp=F.V;{const q=Math.min(.42,sp*.022)/Math.max(sp,.1);_ca.set(-F.v.x*q,1,-F.v.z*q)}_ca.x+=Math.sin(t*1.45)*.05;_ca.z+=Math.cos(t*1.13)*.05;_ca.normalize();C.d.lerp(_ca,F.cT<.05?1:1-Math.exp(-dt*6)).normalize();
  _ca.set(0,F.kind=='petrel'?1.82:F.kind=='albatross'?1.2:.75,.1);plane.updateMatrixWorld();C.p.copy(_ca).applyMatrix4(plane.matrixWorld);o.position.copy(C.p);_cq.setFromUnitVectors(_cu,C.d);o.quaternion.copy(_cq);const f=F.ch,r=f<1?.10+1.02*f*f*(1.35-.35*f):1+.025*Math.sin(t*2.6)+.10*Math.exp(-(F.cT-.2)*7)*Math.cos((F.cT-.2)*17);C.s=r;o.scale.set(r,.55+.45*Math.min(1,f*1.8)-(r-1)*.35,r);o.visible=C.e.visible=true;C.e.position.copy(C.p);C.e.quaternion.copy(_cq);C.v.set(0,3,0);return}
 if(o.visible){/* let go: it drifts up and away behind you and folds */if(!C.free){C.free=1;C.ft=0;C.e.visible=false}C.ft+=dt;C.v.y+=5*dt;C.v.x-=F.v.x*.05*dt;o.position.addScaledVector(C.v,dt);const q=Math.max(0,1-C.ft/(F.water?1.5:.8));o.scale.set(C.s*(.25+.75*q)*q**.4,Math.max(.01,(.7+.3*q)*q**.3),C.s*(.25+.75*q)*q**.4);if(F.water){o.rotateX(dt*.7);C.v.y=-1.2}if(q<=.01){o.visible=false;C.free=0}}else C.free=0}
/* what the bottom line says while you hang there */
function hangCoach(g){if(F.hold)return{id:'hh',need:[],keys:['Shift'],t:'Press Shift to fly on',w:'You’re right where you left off',hot:1};const u=under(),h=F.p.y-Math.max(u.g,F.wl)-1.9,z=g&&g.k=='land'&&(g.zone||g);if(u.sea&&z&&!g.via&&Math.hypot(z.x-F.p.x,z.z-F.p.z)<(z.r||60)*1.25){const lo=h>16;return{id:'hg'+lo,need:['B',...(lo?[down()]:[])],t:lo?`Keep B down, and hold ${down()} to drop faster`:'Keep B down',w:lo?'The parachute puts you right on the ring':'Nearly there',D:0,h}}
 if(g&&(g.k=='form'||g.k=='chase')&&MS&&MS.d.o){const o=MS.d.o,D=Math.hypot(o.x-F.p.x,o.z-F.p.z),q=wrap(Math.atan2(-(o.x-F.p.x),-(o.z-F.p.z))-F.psi);if(F.cT<7&&D<460&&Math.abs(q)>1.0&&(F.p.x-o.x)*(o.vx||0)+(F.p.z-o.z)*(o.vz||0)>0)return{id:'hf',need:['B'],t:'Keep B down',w:'It’s still behind you'}}
 /* turn on the spot until the way ahead is open, then let go */const T=G.uTime.value;if(!(T-GD.hqT<.8)){GD.hqT=T;const w=g?Math.atan2(-(g.x-F.p.x),-(g.z-F.p.z)):F.psi,V=F.S.stall*1.7,sl=a=>{let m=-9;for(let s=26;s<=560;s+=26)m=Math.max(m,(topH(F.p.x-Math.sin(a)*s,F.p.z-Math.cos(a)*s)+12-F.p.y)/Math.max(12,s-V*.9));return m};let b=null;for(const k of[0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,1.75,-1.75,2.1,-2.1,2.5,-2.5,3.1]){const q=sl(w+k);if(q<.16){b={a:w+k,q};break}if(!b||q<b.q)b={a:w+k,q}}GD.hq=b.a}
 const e=wrap(GD.hq-F.psi);if(Math.abs(e)>.24)return{id:'ht'+(e>0),need:['B',e>0?'A':'D'],t:`Turn ${e>0?'left':'right'} while you hang here`,w:'Keep B down until the way is clear'};return{id:'hl',need:[],t:'Let go of B to fly on',w:'The engine picks you up again'}}
