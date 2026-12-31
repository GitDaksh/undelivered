/* ===================== FLYING ===================== */
/* the four aircraft: speeds in m/s */
const PLANES={
 petrel:{n:'Petrel',d:'Mara’s old mail plane. Slow, honest, forgiving.',cost:0,vmax:76,thr:7.6,stall:24,roll:1.0,turn:1.0,land:1,hold:1,len:4},
 albatross:{n:'Albatross',d:'Twin engines and a deep hull. Carries double parcels and shrugs off big waves.',cost:45,vmax:100,thr:8.4,stall:25,roll:.72,turn:.92,land:1.75,hold:2,len:6},
 kestrel:{n:'Kestrel',d:'A racing seaplane built to win one trophy. Lands fast.',cost:70,vmax:136,thr:13,stall:31,roll:1.45,turn:1.12,land:.95,hold:1,len:4.4},
 comet:{n:'Comet',d:'Experimental. The faster you go, the quieter everything gets.',cost:130,vmax:205,thr:22,stall:35,roll:1.6,turn:1.2,land:1.05,hold:1,len:4.6}};
const F={p:new V3(-5240,1,5430),v:new V3,psi:0,th:0,ph:0,dps:0,V:0,thr:0,rpm:0,water:true,moored:null,kind:'petrel',S:PLANES.petrel,crash:0,vy:0,g:1,load:0,bump:0,roll:0,rollT:0,agl:0,wl:0,eng:0,up:{e:0,f:0,w:0},stat:{td:null},inp:{x:0,y:0,b:0,s:0},ap:null,sink:0,wind:0,flaps:0,air:0,lo:0,co:0,hold:0,ch:0,cT:0,re:0,fl:0,dec:0,gnd:0,hop:0,gp:null,dx:0,dz:0};
const fwd=(o=new V3)=>o.set(-Math.sin(F.psi)*Math.cos(F.th),Math.sin(F.th),-Math.cos(F.psi)*Math.cos(F.th));
const keys={};let steer='keys',invY=false;const mouse={x:0,y:0,on:false};
function readInput(dt){const i=F.inp;let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);if(invY)y=-y;
 if(steer=='mouse'&&!x&&!y){const dz=v=>Math.abs(v)<.06?0:Math.sign(v)*Math.pow((Math.abs(v)-.06)/.94,1.35);x=clamp(dz(mouse.x)*1.25,-1,1);y=clamp(-dz(mouse.y)*1.25,-1,1)}
 if(F.ap){x=F.ap.x;y=F.ap.y}i.x=damp(i.x,x,x?6.5:9,dt);i.y=damp(i.y,y,y?5.5:8,dt);if(F.hold&&(F.ap||['ShiftLeft','ShiftRight','KeyW','KeyS','ArrowUp','ArrowDown','KeyF','KeyG','KeyB','Space'].some(k=>keys[k])))F.hold=0;const br=!F.ap&&(keys.Space||keys.KeyB);F.bo=keys.KeyF&&!br&&!F.water&&!F.moored&&ST.boost>.01&&!F.ap?1:0;if(F.ap&&F.ap.f)F.bo=ST.boost>.01?1:0;i.h=!F.ap&&(keys.KeyB||F.hold)?1:0;i.s=F.ap?F.ap.s:(keys.Space?1:0);i.b=F.ap?F.ap.b:((keys.ShiftLeft||keys.ShiftRight||F.bo)&&!br?1:0)}
const EDGE=20150;const _v=new V3,_f1=new V3,_f2=new V3;
/* loops and quick turns fly themselves for a moment */
function manoeuvre(k){if(F.water||F.gnd||F.hop||F.co||F.man||F.rollT>0||F.crash||F.moored)return 0;if(F.V<F.S.stall*1.35||F.agl<16)return 0;const R=clamp(F.V*.40,15,58);F.man={k,t:0,R,T:k=='loop'?clamp(R*TAU/F.V/.95,1.7,3.2):clamp(R*Math.PI/F.V/.8,1.1,2)+.55,p:F.p.clone(),psi:F.psi,V:F.V};F.ph=0;return 1}
function manTick(dt){const m=F.man;m.t+=dt*(F.inp.s||F.inp.h?2.2:1);const fx0=-Math.sin(m.psi),fz0=-Math.cos(m.psi);F.th=0;F.ph=damp(F.ph,0,6,dt);F.dps=0;F.air+=dt;
 if(m.k=='loop'){const u=Math.min(1,m.t/m.T),a=u*TAU,h=m.R*Math.sin(a)+u*m.V*m.T*.22;F.p.set(m.p.x+fx0*h,m.p.y+m.R*(1-Math.cos(a)),m.p.z+fz0*h);F.loopA=a;if(u>=1){F.loopA=0;F.man=null;F.V=m.V;F.v.copy(fwd()).multiplyScalar(F.V);F.did=['Loop',120]}}
 else{const T1=m.T-.55,u=Math.min(1,m.t/T1);if(u<1){const a=u*Math.PI;F.p.set(m.p.x+fx0*m.R*Math.sin(a),m.p.y+m.R*(1-Math.cos(a)),m.p.z+fz0*m.R*Math.sin(a));F.loopA=a}else{if(!m.f){m.f=1;F.psi=wrap(m.psi+Math.PI);F.loopA=0}const w=(m.t-T1)/.55;F.roll=Math.PI*(1-smooth(0,1,w));F.p.addScaledVector(fwd(),m.V*dt);if(w>=1){F.roll=0;F.man=null;F.V=m.V;F.v.copy(fwd()).multiplyScalar(F.V);F.did=['Half loop',80]}}}
 F.wl=waterLevel(F.p.x,F.p.z);const g=landH(F.p.x,F.p.z);F.agl=F.p.y-Math.max(g,F.wl);if(F.p.y-g<2&&g>F.wl-.4){F.man=null;F.loopA=0;F.roll=0;return doCrash('the ground')}const c=hitTest(F.p);if(c){F.man=null;F.loopA=0;F.roll=0;return doCrash(c.n)}}
let onCrash=()=>{},onTouch=()=>{},onLift=()=>{};
function hitTest(p,list=colliders){for(const c of list){if(p.y<c.y0-2||p.y>c.y1+1.5)continue;if(c.seg){const[a,b,d,e]=c.seg,dx=d-a,dz=e-b,t=clamp(((p.x-a)*dx+(p.z-b)*dz)/(dx*dx+dz*dz));if(Math.hypot(p.x-a-dx*t,p.z-b-dz*t)<c.r+1.2)return c}else if(Math.hypot(p.x-c.x,p.z-c.z)<c.r+1.6)return c}return null}
function setPlane(x,z,psi,air=0,V=0){F.wl=waterLevel(x,z);F.p.set(x,F.wl+air+1.7,z);F.psi=psi;F.th=0;F.ph=0;F.dps=0;F.V=V;F.v.copy(fwd()).multiplyScalar(V);F.water=!air;F.vy=0;F.crash=0;F.sink=0;F.moored=null;F.roll=0;F.lo=0;F.man=null;F.loopA=0;F.bo=0;F.co=F.ch=F.re=F.dec=F.hold=F.gnd=F.hop=F.dx=F.dz=0;F.gp=null;F.thr=air?.62:0}
function physics(dt){const S=F.S,i=F.inp,t=G.uTime.value,up=F.up;readInput(dt);
 if(F.moored){F.V=0;const m=F.moored;F.psi+=Math.atan2(Math.sin(m.psi-F.psi),Math.cos(m.psi-F.psi))*Math.min(1,dt*1.6);F.p.x=damp(F.p.x,m.x,1.5,dt);F.p.z=damp(F.p.z,m.z,1.5,dt);F.thr=damp(F.thr,0,2,dt);F.eng=damp(F.eng,0,.9,dt);F.co=F.ch=F.re=F.dec=0;floatOn(dt);return}if(F.gnd){gndTick(dt);return}if(F.hop){hopTick(dt);return}
 if(i.b||F.water)F.lo=0;else if(i.s||i.h)F.lo=1;const V00=F.V;chuteTick(dt);const vs=S.stall*1.7/S.vmax;const tgt=i.s||i.h?0:i.b||F.re>0?1:F.water?.0:F.lo?.44*vs*vs/(1-vs/1.8)+.02+clamp((S.stall*1.7-F.V)*.09,-.25,.7):.62;F.thr=damp(F.thr,tgt,i.s||i.h?9:F.re>0?6:i.b?2.2:1.1,dt);F.eng=damp(F.eng,F.water&&!i.b&&F.V<2?.22:.35+F.thr*.65,1.8,dt);F.wl=waterLevel(F.p.x,F.p.z);
 const vmax=S.vmax*(1+up.e*.09),k=S.thr*.44/(vmax*vmax),T=S.thr*(1+up.e*.07)*F.thr*Math.max(.25,1-F.V/(vmax*1.8))+F.bo*S.thr*1.35;const rough=look.sea[0]*shelAt(F.p.x,F.p.z);
 if(F.man){manTick(dt);return}
 if(F.water){/* on the floats */
  const V=F.V,pl=smooth(8,20,V);let drag=.10*V+.012*V*V*(1-pl)+.0011*V*V*pl+(i.s?9+V*.35:0);if(V<9&&!i.b)drag+=V*.16;F.V=Math.max(0,V+(T*1.12-drag)*dt);if(i.h){F.V*=Math.exp(-dt*7.5);if(F.V<.25)F.V=0}if(!i.b&&!i.s&&F.V<1.2)F.V=damp(F.V,.0,.5,dt);
  const st=V<14?lerp(.35,.66,smooth(.2,7,V)):lerp(.66,.22,smooth(14,34,V));F.dps=damp(F.dps,-i.x*st*(V<.4&&!i.b?.25:1),3.2,dt);F.psi+=F.dps*dt;floatOn(dt);F.air=0;
  F.p.x+=-Math.sin(F.psi)*F.V*dt;F.p.z+=-Math.cos(F.psi)*F.V*dt;
  /* close to the pier, Shift alone is for taxiing: it keeps to harbour speed, and only pulling up as well takes off */const tx=GD.taxi&&i.y<.15;if(tx){const cap=clamp(9+GD.dD*.040,11,30);if(F.V>cap)F.V=Math.max(cap,F.V-(4+(F.V-cap)*1.6)*dt)}
  const lo=S.stall*(1-up.w*.10)*1.10;if(F.V>lo&&!i.s&&!i.h&&(i.y>.15||(F.V>lo*1.22&&!tx))){F.water=false;F.air=0;F.vy=1.6;F.p.y+=.25;F.th=.07;F.v.set(-Math.sin(F.psi)*F.V,1.6,-Math.cos(F.psi)*F.V);onLift()}
  F.dec=damp(F.dec,Math.max(0,V00-F.V)/dt,14,dt);
  /* running aground */const gx=F.p.x-Math.sin(F.psi)*3.4,gz=F.p.z-Math.cos(F.psi)*3.4,g=landH(gx,gz);if(g>F.wl-.3){if(F.V>19)return doCrash('the shore');F.V*=Math.exp(-dt*5);F.p.x+=Math.sin(F.psi)*dt*2.2;F.p.z+=Math.cos(F.psi)*dt*2.2;F.bump=.3}
  const c=hitTest(_v.set(F.p.x,F.wl+1.5,F.p.z));if(c){if(F.V>18)return doCrash(c.n);let X=c.x,Z=c.z;if(c.seg){const[a,b,d,e]=c.seg,dx=d-a,dz=e-b,t=clamp(((F.p.x-a)*dx+(F.p.z-b)*dz)/(dx*dx+dz*dz));X=a+dx*t;Z=b+dz*t}const a=Math.atan2(F.p.x-X,F.p.z-Z);F.p.x+=Math.sin(a)*dt*5;F.p.z+=Math.cos(a)*dt*5;F.V*=Math.exp(-dt*3);if(F.V>3&&F.bump<.05)SFX.thud&&SFX.thud(.3)}
  return}
 /* in the air: bank to turn, trade height for speed */
 F.air+=dt;if(F.co)hang(dt);else{const V=Math.max(F.V,1),stall=S.stall*(1-up.w*.10),re=F.re>0;const auth=Math.max(re?.7:0,clamp((V-stall*.55)/(stall*.8)));
 const tb=(Math.sin(t*1.9)+Math.sin(t*3.13+1)+Math.sin(t*5.3+2)*.6)*.33,storm=look.rain*1.2+smooth(9,16,look.wind)*.5;
 let bank=-i.x*1.13,pit=i.y>0?i.y*.56:i.y*.72;const hw=F.p.y-F.wl-1.6,soft=!i.b&&hw<60&&landH(F.p.x,F.p.z)<F.wl-.4;if(soft){pit=Math.max(pit,-.07-hw*.011);const lb=.30+hw*.045;bank=clamp(bank,-lb,lb)}else if(hw<16&&landH(F.p.x,F.p.z)<F.wl-.4){const lb=.36+Math.max(0,hw)*.06;bank=clamp(bank,-lb,lb)}if(Math.abs(i.y)<.03&&Math.abs(i.x)>.2)pit=.03;if(re)pit=Math.max(pit,.03);
 const pr=2.7*S.roll*auth;F.ph+=clamp((bank-F.ph)*pr,-2.4*S.roll,2.4*S.roll)*dt+tb*storm*.10*dt;
 F.th+=clamp((pit-F.th)*(i.y?1.75:1.25)*Math.max(auth,soft?.6:0)*(soft&&F.th<pit?1.9:1),-1.05,.95)*dt+Math.sin(t*2.3)*storm*.05*dt;
 if(F.rollT>0){F.rollT-=dt;F.roll=(1-clamp(F.rollT/1.15))*TAU*F.rollD;if(F.rollT<=0)F.roll=0}
 const turn=9.81*Math.tan(clamp(F.ph,-1.2,1.2))/Math.max(V,26)*1.30*S.turn;F.dps=damp(F.dps,turn*auth,4,dt);F.psi+=F.dps*dt;
 let a=T-k*V*V-Math.abs(F.ph)*.5-9.81*Math.sin(F.th)*.92;/* after the parachute the engine catches you */if(re)a=Math.max(a,clamp((stall*1.8-V)*4,0,46));F.V=clamp(V+a*dt,6,vmax*(F.bo||F.V>vmax*1.36?1.95:1.35));
 /* the brake: hard, and never below a speed you can fly at, except to settle on the water */if(i.s){const vf=stall*lerp(1.18,.80,soft?smooth(52,12,hw):0);F.V=V>vf?Math.max(vf,Math.min(F.V,V)-(14+.0045*V*V)*dt):Math.max(F.V,Math.min(vf,V+9*dt))}
 /* lift falls away near the stall */
 const lift=re?1:smooth(stall*.62,stall*1.02,F.V);if(lift<1){F.th=damp(F.th,-.22,(1-lift)*1.4,dt)}F.sink=damp(F.sink,(1-lift)*9.5,1.4,dt);
 const ge=smooth(7,1.5,F.p.y-F.wl-1.6);fwd(_f1).multiplyScalar(F.V);_f1.y-=F.sink*(1-ge*.55);if(soft){/* measured from the wave below, not from flat water */const hv=Math.max(0,Math.min(hw,F.p.y-1.95-waveH(F.p.x,F.p.z,t,F.wl)));_f1.y=Math.max(_f1.y,i.y<-.3?-3.1-hv*.42:-2.1-hv*.34)}
 /* thermals over the volcano, gusts in weather */const dv=Math.hypot(F.p.x-VENT.x,F.p.z-VENT.z);_f1.y+=smooth(420,120,dv)*9*smooth(1600,500,F.p.y);_f1.x+=storm*3.5*Math.sin(t*.7+F.p.z*.004);_f1.z+=storm*3.5*Math.cos(t*.53+F.p.x*.004);_f1.y+=storm*2.2*tb;
 if(re)_f1.y=Math.max(_f1.y,.6);else if(i.s&&soft&&Math.abs(i.y)<.3)_f1.y-=Math.min(2.8,hw*.10);F.v.lerp(_f1,1-Math.exp(-dt*(re?7:soft&&_f1.y>F.v.y?6:i.s?4:2.6)*S.turn));F.p.addScaledVector(F.v,dt);F.vy=F.v.y;}F.dec=damp(F.dec,Math.max(0,V00-F.V)/dt,14,dt);if(F.gnd)return;
 if(F.p.y>2600)F.p.y=damp(F.p.y,2600,1,dt);
 const R=EDGE,rr=Math.max(Math.abs(F.p.x),Math.abs(F.p.z));F.edge=rr>R;if(rr>R){const h=Math.atan2(F.p.x,F.p.z);const d=Math.atan2(Math.sin(h-F.psi),Math.cos(h-F.psi));F.psi+=d*Math.min(1,dt*.55*smooth(R,R+900,rr))}
 const g=landH(F.p.x,F.p.z);F.agl=F.p.y-Math.max(g,F.wl);
 if(F.p.y-g<1.9&&g>F.wl-.4){if(F.co&&F.V<18){F.p.y=g+1.92;F.v.y=Math.max(0,F.v.y);const u=under();if(u.flat&&!u.sea)return setDown(u)}else return doCrash(g>900?'the mountain':'the ground')}
 const c=hitTest(F.p);if(c)return doCrash(c.n);
 const w=waveH(F.p.x,F.p.z,t,F.wl);if(F.p.y-1.95<w&&(F.air>1||F.v.y<-1)){const hard=-F.v.y,lim=6.4*S.land*(1+up.f*.35)*(1-rough*.05)*(i.s||i.h?1.25:1);if(hard>lim||F.th<-.34||Math.abs(F.ph)>.62)return doCrash('the water',hard);
  F.water=true;F.co=F.re=0;F.V*=.94;F.vy=-hard*.35;F.p.y=Math.max(F.p.y,w+1.2);F.stat.td={v:hard,b:Math.abs(F.ph)};fx.splash(F.p.x,w,F.p.z,clamp(hard*.4,.6,2.2));F.bump=clamp(hard*.10,0,.8);F.roll=0;F.rollT=0;onTouch(hard,hard/lim)}}
let _fy=0;function floatOn(dt){const t=G.uTime.value,s=Math.sin(F.psi),c=Math.cos(F.psi);const at=(x,z)=>waveH(F.p.x+x*c+z*s,F.p.z-x*s+z*c,t,F.wl);const a=at(-1.3,-2.6),b=at(1.3,-2.6),d=at(-1.3,1.8),e=at(1.3,1.8);const pl=smooth(9,24,F.V);const y=(a+b+d+e)/4+1.62+pl*.30;
 F.vy+=(26*(y-F.p.y)-6.2*F.vy)*dt;F.p.y+=F.vy*dt;F.agl=0;const hump=smooth(4,11,F.V)*smooth(24,14,F.V)*.10*(F.inp.b?1:.4);const k=1-pl*.55;
 F.th=damp(F.th,((a+b)-(d+e))/2/4.4*k+hump+pl*.035+F.inp.y*pl*.05,4.5,dt);F.ph=damp(F.ph,(b+e-a-d)/2/2.6*k+F.dps*.10*smooth(3,12,F.V),4.5,dt)}
function doCrash(what,hard){if(F.crash)return;F.crash=.001;F.co=F.ch=F.re=0;const w=waveH(F.p.x,F.p.z,G.uTime.value,F.wl);fx.splash(F.p.x,Math.max(w,F.p.y-2),F.p.z,3.4);if(landH(F.p.x,F.p.z)>1)for(let i=0;i<14;i++)fx.smoke(F.p.x,F.p.y,F.p.z,4,2,3,3,[.35,.30,.24],.5);F.V=0;F.v.set(0,0,0);onCrash(what,hard)}
function barrel(d){if(F.water||F.gnd||F.hop||F.co||F.rollT>0||F.V<F.S.stall*1.25||F.agl<14)return;F.rollT=1.15;F.rollD=d;F.didRoll=G.uTime.value}
/* pose the model */
const qA=new Quat,eA=new Euler(0,0,0,'YXZ');
function posePlane(dt){eA.set(F.th+(F.loopA||0),F.psi,F.ph+F.roll);plane.position.copy(F.p);F.bump=damp(F.bump,0,3,dt);plane.position.y+=Math.sin(G.uTime.value*38)*F.bump*.12;plane.quaternion.setFromEuler(eA);const i=F.inp,P=PL.cur||PL;
 F.rpm=damp(F.rpm,F.eng,3,dt);for(const p of P.props||[]){p.m.rotation.z-=dt*F.rpm*34*(p.d||1);p.m.visible=F.rpm<.42;p.disc.material.uniforms.uR.value=smooth(.16,.5,F.rpm);p.disc.visible=F.rpm>.1}
 const e=clamp(i.y,-1,1),a=clamp(i.x,-1,1);F.fl=damp(F.fl,!F.moored&&(i.s||F.co)?1:0,7,dt);if(P.ailL){P.ailL.rotation.x=damp(P.ailL.rotation.x,-a*.36+F.fl*.62,9,dt);P.ailR.rotation.x=damp(P.ailR.rotation.x,a*.36+F.fl*.62,9,dt)}poseChute(dt);for(const m of P.el||[])m.rotation.x=damp(m.rotation.x,e*.38,9,dt);for(const m of P.rud||[])m.rotation.y=damp(m.rotation.y,a*.34,7,dt);
 if(P.head){P.head.rotation.y=damp(P.head.rotation.y,-a*.6+Math.sin(G.uTime.value*.31)*.12,4,dt);P.head.rotation.z=damp(P.head.rotation.z,a*.12,4,dt)}if(P.scarf)P.scarf.material.uniforms.uFl.value=damp(P.scarf.material.uniforms.uFl.value,clamp(.12+F.V/32),2,dt);
 /* spray and wake */const st=[];if(F.water&&F.V>.6&&!F.crash){const s=Math.sin(F.psi),c=Math.cos(F.psi),k=smooth(1,20,F.V),off=F.kind=='albatross'?[0]:[-1.24,1.24];for(const q of off){const x=F.p.x+q*c+.6*s,z=F.p.z-q*s+.6*c;st.push([x,z,1.2+k*1.7,.22+k*.78]);if(F.V>5&&Math.random()<dt*70*k){for(const w of[-1,1])fx.spray(x+w*c*.4,F.wl+waveH(x,z,G.uTime.value,0)*(F.wl?0:1)+.15,z-w*s*.4,w*c*F.V*.20-s*F.V*.25,1.6+F.V*.085,-w*s*F.V*.20-c*F.V*.25,.55+k*.8)}}}
 else if(!F.water&&F.agl<9&&F.V>30&&!F.crash){const g=landH(F.p.x,F.p.z);if(g<F.wl-1){const k=smooth(9,2.5,F.agl);st.push([F.p.x+Math.sin(F.psi)*7,F.p.z+Math.cos(F.psi)*7,3.2,.34*k]);if(Math.random()<dt*46*k)fx.spray(F.p.x+Math.sin(F.psi)*7+(Math.random()-.5)*5,F.wl+.3,F.p.z+Math.cos(F.psi)*7+(Math.random()-.5)*5,(Math.random()-.5)*6,2.4,(Math.random()-.5)*6,.8)}}
 if(F.dec>7&&!F.crash){const r=Math.random,s=Math.sin(F.psi),c=Math.cos(F.psi);if(F.water&&F.V>2){for(let n=0;n<3;n++)if(r()<dt*70){const w=r()<.5?-1:1,x=F.p.x-s*3.2+w*c*1.3,z=F.p.z-c*3.2-w*s*1.3;fx.spray(x,F.p.y-1.2,z,w*c*(3+r()*5)-s*F.V*.5,3+r()*4,-w*s*(3+r()*5)-c*F.V*.5,.9+r()*.5)}}else if(!F.water&&F.V>22)for(let n=0;n<3;n++)if(r()<dt*60){const w=(r()-.5)*2*5.8,x=F.p.x+c*w+s*1.2,z=F.p.z-s*w+c*1.2;fx.add(x,F.p.y+1.5,z,F.v.x*.55,F.v.y*.6-.5,F.v.z*.55,.14,1.0,.36,[.94,.96,1],.24,0,.6)}}
 updateWake(F.p.x,F.p.z,dt,st)}
/* camera */
const CAM={mode:0,yaw:0,pit:0,dist:12.5,idle:9,drag:0,shake:0,fov:56,pos:new V3,lag:new V3,fly:null,ovr:null,k:1,sg:0,hg:0};
function camera(dt,snap){if(snap)firstF=true;const t=G.uTime.value,L=PL.cur?.len||4;if(CAM.ovr){const o=CAM.ovr;cam.position.lerp(o.p,snap?1:1-Math.exp(-dt*(o.k||1.4)));CAM.lag.lerp(o.t,snap?1:1-Math.exp(-dt*(o.k||1.4)*1.3));{const c=cam.position,f=Math.max(landH(c.x,c.z)+.9,waveH(c.x,c.z,t,waterLevel(c.x,c.z))+(o.lift||1.1));if(c.y<f)c.y=damp(c.y,f,9,dt)}cam.up.set(0,1,0);cam.lookAt(CAM.lag);cam.fov=damp(cam.fov,o.fov||42,snap?99:1.5,dt);cam.updateProjectionMatrix();CAM.init=0;return}
 CAM.sg=damp(CAM.sg,clamp(F.dec/60),F.dec/60>CAM.sg?9:3.2,dt);CAM.hg=damp(CAM.hg,F.co?1:0,F.co?2.4:3.4,dt);CAM.idle+=dt;if(CAM.idle>2.6&&!F.moored&&F.V>9){CAM.yaw=damp(CAM.yaw,0,1.5,dt);CAM.pit=damp(CAM.pit,0,1.5,dt)}
 const V=F.V,sp=clamp(V/80,0,1.7);const sz=L/4;
 if(CAM.mode==2){/* a camera left behind on the route, watching you pass */let f=CAM.fly;if(!f||f.p.distanceTo(F.p)>Math.max(190,V*3.1)||f.age>9){const d=V*1.5+24,s=(Math.random()<.5?-1:1)*(9+Math.random()*16),x=F.p.x-Math.sin(F.psi)*d+Math.cos(F.psi)*s,z=F.p.z-Math.cos(F.psi)*d-Math.sin(F.psi)*s;const y=Math.max(landH(x,z),waterLevel(x,z))+2.4;f=CAM.fly={p:new V3(x,Math.max(y,F.p.y+(Math.random()-.6)*9),z),age:0}}f.age+=dt;cam.position.copy(f.p);cam.up.set(0,1,0);cam.lookAt(F.p);cam.fov=damp(cam.fov,clamp(2*Math.atan(9/f.p.distanceTo(F.p))/DEG*1.35,13,52),4,dt);cam.updateProjectionMatrix();CAM.init=0;return}
 if(CAM.mode==3){/* just behind the pilot, leaning with the plane */const h=PL.cur?.head||PL.head;_f1.set(0,1.5*sz,3.1*sz);if(h){h.updateWorldMatrix(true,false);_v.setFromMatrixPosition(h.matrixWorld)}else _v.copy(plane.position);qA.setFromEuler(eA.set(F.th*.9+(F.loopA||0),F.psi+CAM.yaw,(F.ph+F.roll)*.92));_f1.applyQuaternion(qA);cam.position.copy(_v).add(_f1);cam.up.set(0,1,0).applyQuaternion(qA);_f2.set(0,-.10+CAM.pit*-1.2,-1).applyQuaternion(qA).multiplyScalar(60).add(cam.position);cam.lookAt(_f2);cam.fov=damp(cam.fov,62+(F.bo?10:0),3,dt);cam.updateProjectionMatrix();CAM.init=0;return}
 let dist=CAM.dist*sz*(F.water?1.02:1+sp*.10)*(1-.20*CAM.sg)*(1+1.25*CAM.hg),yaw=F.psi+CAM.yaw,pit=.255+CAM.pit-(F.water?.03:F.th*.42)-.20*CAM.hg;
 if(CAM.mode==1){dist=CAM.dist*sz*.62;pit-=.06;yaw+=.55}
 const cp=Math.cos(pit);_f1.set(Math.sin(yaw)*cp,Math.sin(pit),Math.cos(yaw)*cp).multiplyScalar(dist);if(!CAM.init||snap){CAM.off=_f1.clone();CAM.init=1;CAM.lk=new V3}
 const kk=1-Math.exp(-dt*(CAM.idle<.3?16:3.4));CAM.off.lerp(_f1,kk);CAM.off.setLength(dist);cam.position.copy(plane.position).add(CAM.off);
 _f2.set(-Math.sin(F.psi),F.water?0:Math.sin(F.th)*.8,-Math.cos(F.psi)).multiplyScalar((F.water?3:5+sp*3)*Math.max(0,Math.cos(CAM.yaw)));_f2.y+=1.25*sz+5.2*sz*CAM.hg;CAM.lk.lerp(_f2,1-Math.exp(-dt*4.5));
 const floor=Math.max(landH(cam.position.x,cam.position.z),waveH(cam.position.x,cam.position.z,t,waterLevel(cam.position.x,cam.position.z)))+1.1;if(cam.position.y<floor)cam.position.y=floor;
 const sh=CAM.shake+(F.water?smooth(8,30,V)*.05*(1+look.sea[0]*.4):sp*.012+look.rain*.03);cam.position.x+=Math.sin(t*31)*sh;cam.position.y+=Math.sin(t*37+1)*sh;CAM.shake=damp(CAM.shake,0,3,dt);
 cam.up.set(Math.sin(F.ph*.22)*-Math.cos(F.psi),1,Math.sin(F.ph*.22)*Math.sin(F.psi)).normalize();cam.lookAt(_v.copy(plane.position).add(CAM.lk));cam.fov=damp(cam.fov,(F.water?52:54+Math.min(sp,1.5)*14+(F.inp.b?3:0)+(F.bo?9:0)+FF.k*15+DIR.sk*14-CAM.sg*5)*CAM.k,2.2,dt);cam.updateProjectionMatrix()}
