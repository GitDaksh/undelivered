/* ===================== HOLD G: a long way, quickly =====================
   the plane flies itself towards the light, high enough to clear everything, and hands back before you get there */
const FF={on:0,k:0,sp:0};
function ffFar(){const g=GD.g;if(!g||mode!='fly'||busy||F.water||F.moored||F.crash||F.man||RACE||(g.hide&&!(MS&&MS.d.shown)))return 0;if(JOB&&JOB.limit&&GD.track=='job')return 0;if(MS&&GD.track=='ms'){const s=stepOf();if(MS.m.limit||(s&&(s.limit||s.k=='chase'||s.k=='form'||s.k=='duel')))return 0}const D=Math.hypot(g.x-F.p.x,g.z-F.p.z);return D>(FF.on?1450:2300)&&(FF.on||F.agl>25)?D:0}
function ffTick(dt){const D=keys.KeyG&&!keys.KeyS&&!keys.KeyW&&!keys.Space&&!keys.KeyB?ffFar():0;if(!D){if(FF.on){FF.on=0;F.V=F.S.vmax*.92;F.vy=0;F.v.set(-Math.sin(F.psi)*F.V,0,-Math.cos(F.psi)*F.V);F.th*=.3;F.lo=0;F.inp.b=0;ST.hi=F.p.y;for(const q of GAPS)q.s0=undefined}FF.k=Math.max(0,FF.k-dt*1.6);return false}
 if(!FF.on){FF.on=1;FF.v=F.V;SFX.whoosh&&SFX.whoosh(.5)}FF.k=Math.min(1,FF.k+dt*.8);const g=GD.g,e=wrap(Math.atan2(-(g.x-F.p.x),-(g.z-F.p.z))-F.psi),t=G.uTime.value;
 F.dps=damp(F.dps,clamp(e*1.7,-1.25,1.25),4,dt);F.psi+=F.dps*dt;const sp=FF.sp=lerp(F.S.vmax,clamp((D-1300)*.6+90,90,460),FF.k*FF.k*(3-2*FF.k))*lerp(1,.22,smooth(.4,1.5,Math.abs(e)));
 const s=Math.sin(F.psi),c=Math.cos(F.psi);let top=0;for(let q=0;q<=16;q++){const L=q/16*Math.min(D,2700);top=Math.max(top,topH(F.p.x-s*L,F.p.z-c*L)-Math.max(0,L-700)*.10)}const y=top+lerp(88,125,smooth(1500,4500,D));F.vy=damp(F.vy,clamp((y-F.p.y)*1.3,-60,140),3.2,dt);
 F.p.x-=s*sp*dt;F.p.z-=c*sp*dt;F.p.y=Math.max(F.p.y+F.vy*dt,topH(F.p.x,F.p.z)+34,34);F.V=damp(F.V,F.S.vmax,1.4,dt);F.v.set(-s*F.V,F.vy*.4,-c*F.V);F.ph=damp(F.ph,clamp(F.dps*.95,-.85,.85),4,dt);F.th=damp(F.th,clamp(F.vy/Math.max(90,sp),-.3,.34),3,dt);F.wl=waterLevel(F.p.x,F.p.z);F.agl=F.p.y-Math.max(landH(F.p.x,F.p.z),F.wl);F.thr=damp(F.thr,1,2,dt);F.eng=damp(F.eng,1,1.8,dt);F.air+=dt;F.roll=0;F.rollT=0;F.bo=0;
 const r=Math.random;for(let i=0;i<3;i++)if(r()<dt*60*FF.k)fx.add(F.p.x-s*(20+r()*40)+(r()-.5)*46,F.p.y+(r()-.5)*24,F.p.z-c*(20+r()*40)+(r()-.5)*46,-s*(sp-150),F.vy,-c*(sp-150),.13+r()*.1,.05,.5,[.92,.96,1],.42*FF.k,0,0);
 return true}
