// Engine, clutch, gearbox, brakes, wheelies, and the bike's motion. Metres, seconds, radians.
{
const {min,max,abs,sin,cos,PI,sqrt,atan,tan}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,rad=d=>d*PI/180,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const ramp=(c,t,u,d,dt)=>t>c?min(t,c+u*dt):max(t,c-d*dt);
const CB=JK.cfg.bike,G=9.81,RP=PI/30;
JK.util={clamp,rad,damp,ramp};
JK.modes={Rain:{Power:.7,Map:1.5,TC:5,WC:5,ABS:3},Road:{Power:.92,Map:1.15,TC:3,WC:3,ABS:2},Sport:{Power:1,Map:1,TC:2,WC:1,ABS:1},Track:{Power:1,Map:.9,TC:0,WC:0,ABS:0}};
JK.stats=id=>{const b=JK.bikes[id],s={...b,Id:id};s.Final=b.Final*(b.FinalTune||1);s.TotalMass=b.Mass+75;s.MaxLean=min(62,b.MaxLean*CB.maxLean);s.LeanRate=b.LeanRate*CB.leanSpeed;s.Grip=b.Grip*CB.grip;s.BrakeF=b.BrakeF*CB.brakes;s.BrakeR=b.BrakeR*CB.brakes;const v=b.TopKmh/3.6;s.CdA=.8*b.PowerKW*1000/(.6*v**3);return s};

class Engine{
  constructor(st){Object.assign(this,{st,rpm:0,gear:0,v:0,spin:0,wheelie:0,wheelieRate:0,stoppie:0,stoppieRate:0,key:false,kill:false,running:false,cranking:0,temp:28,fuel:st.Fuel,clutch:0,shiftCut:0,blip:0,events:[],limiter:0,load:0,launch:false,assist:'NORMAL',autoTimer:0,shiftLock:0,stallT:0,thr:0,acc:0,t:0})}
  ev(n){this.events.push(n)}
  torqueAt(r){const s=this.st,tp=s.PowerKW*1000/(s.PowerRPM*RP);if(r<=0)return 0;
    if(r<s.TorqueRPM){const low=s.Engine==='twin'?.62:s.Engine==='single'?.8:s.TorqueRPM<8000?.68:.52;return s.TorqueNm*(low+(1-low)*sin(r/s.TorqueRPM*PI/2)**1.4)}
    if(r<s.PowerRPM){const x=(r-s.TorqueRPM)/(s.PowerRPM-s.TorqueRPM);return s.TorqueNm+(tp-s.TorqueNm)*x**1.3}
    return tp*max(0,1-((r-s.PowerRPM)/(s.Limiter*1.12-s.PowerRPM))**1.5*.6)}
  ratio(g=this.gear){return g<1?0:this.st.Primary*this.st.Gears[g-1]*this.st.Final}
  rpmAt(v,g){return v/this.st.WheelR*this.ratio(g)/RP}
  shift(d){ // sequence 1-N-2-3-4-5-6
    if(this.shiftLock>0)return;const g=this.gear,s=this.st;let n;
    if(d>0)n=g===0?2:g===1?(this.v<3&&this.assist!=='EASY'&&this.rpm<s.Idle*2?0:2):g+1;else n=g===0?1:g===2?(this.v<3?0:1):g-1;
    if(n<0||n>s.Gears.length||(g===1&&d<0))return;
    if(d<0&&n>=1&&this.rpmAt(this.v,n)>s.Limiter*1.02){this.ev('denied');return}
    if(this.assist==='PRO'&&d>0&&g>=2&&this.clutch<.5&&this.rpm<s.Idle*2.2&&this.thr>.1){this.ev('missed');this.shiftLock=.35;this.shiftCut=.3;return}
    this.gear=n;this.shiftLock=.14;this.ev(n===0?'neutral':'clunk');
    if(g>0&&n>0){if(d>0){this.shiftCut=.055;if(this.rpm>s.Redline*.55&&this.thr>.5)this.ev('qs')}else{this.blip=.16;if(this.rpm>s.Redline*.4)this.ev('pops')}}}
  step(inp,env,dt){
    const st=this.st,m=st.TotalMass,md=env.mode;this.t+=dt;
    this.shiftLock=max(0,this.shiftLock-dt);this.shiftCut=max(0,this.shiftCut-dt);this.blip=max(0,this.blip-dt);
    const thr=this.thr=clamp(inp.throttle,0,1);
    if(this.key&&!this.kill&&this.cranking>0){this.cranking-=dt;this.rpm+=(260-this.rpm)*min(1,dt*12);if(this.cranking<=0){this.running=true;this.rpm=st.Idle*1.55;this.ev('fire')}}
    if(this.running&&(!this.key||this.kill||this.fuel<=0)){this.running=false;this.ev('off')}
    let cl=clamp(inp.clutch,0,1);const idle=st.Idle*(1+.35*clamp((60-this.temp)/40,0,1)),wi=this.gear>0?this.rpmAt(this.v+this.spin,this.gear):0;
    if(this.assist!=='PRO'){
      if(this.gear>0){
        if(wi<idle*1.7){const target=this.launch?st.Redline*.62:idle*1.3;let bite=clamp((this.rpm-target)/(idle*1.6),0,1);if(thr<.03&&wi<idle*1.05)bite=0;if(thr>=.03)bite=max(bite,wi>idle*1.2?.5:0);cl=max(cl,1-bite*.75)}
        if(this.shiftLock>.05)cl=max(cl,.35)}
      if(this.assist==='EASY'){this.autoTimer-=dt;
        if(this.gear===0&&thr>.05&&this.running){this.gear=1;this.ev('clunk')}
        if(this.gear>=1&&this.autoTimer<=0){const up=st.Redline*(.52+.44*thr);
          if(wi>up&&this.gear<st.Gears.length&&this.spin<3){if(!(this.gear===1&&this.v<3)){this.shift(1);this.autoTimer=.45}}
          else if(this.gear>1&&this.rpmAt(this.v,this.gear-1)<st.Redline*(.3+.4*thr)){this.shift(-1);if(this.gear===0)this.gear=1;this.autoTimer=.28}}}}
    this.clutch=cl;
    const engage=clamp((1-cl-.12)/.62,0,1),capacity=engage**1.8*st.TorqueNm*2.4;
    let map=thr**md.Map;if(this.blip>0)map=max(map,.75);let cut=1;
    if(this.shiftCut>0)cut=0;if(this.launch&&this.v<2&&this.rpm>st.Redline*.68)cut=0;
    if(this.rpm>=st.Limiter){this.limiter=.045;this.limitHit=.12}
    this.limitHit=max(0,(this.limitHit||0)-dt);if(this.limiter>0){this.limiter-=dt;cut=0}
    this.tcOn=this.wcOn=false;
    if(md.TC>0&&this.spin>(7-md.TC)*.55){cut*=clamp(1-(this.spin-(7-md.TC)*.55)*.35,.15,1);this.tcOn=true}
    if(md.WC>0&&!inp.pop&&this.wheelie>rad((6-md.WC)*4)){cut*=clamp(1-(this.wheelie-rad((6-md.WC)*4))*6,0,1);this.wcOn=true}
    let Te=0;if(this.running)Te=max(this.torqueAt(this.rpm)*map*md.Power*cut,clamp((idle-this.rpm)/250,0,1)*st.TorqueNm*.42);
    let fr=this.rpm<=0?0:st.TorqueNm*(.045+(st.Engine==='single'?.3:.26)*(this.rpm/st.Redline)*(1-map));
    let Tc=0;const r=this.ratio(),Ie=st.Inertia;let we=this.rpm*RP;const w=(this.v+this.spin)/st.WheelR*r;
    if(this.gear>0&&capacity>0){const Iv=m*(st.WheelR/r)**2;Tc=clamp(((we-w)/dt+(Te-fr)/Ie)/(1/Ie+1/Iv),-capacity,capacity)}
    we=max(0,we+(Te-fr-Tc)*dt/Ie);this.rpm=we/RP;
    this.load+=((this.running?map*cut:0)-this.load)*min(1,dt*20);
    if(this.running&&this.rpm<idle*.42&&this.assist==='PRO'){this.stallT+=dt;if(this.stallT>.12){this.running=false;this.stallT=0;this.ev('stall')}}
    else{this.stallT=0;if(this.running&&this.rpm<idle*.5)this.rpm=idle*.5}
    const drive=Tc*r/st.WheelR*.93,mu=env.mu,Nr=clamp(m*G*.52+drive*st.CGHeight/st.Wheelbase,m*G*.15,m*G),lat=clamp(env.latUse||0,0,.97),gripR=mu*1.1*Nr*sqrt(1-lat*lat);
    let F=drive;
    if(drive>gripR){this.spin+=(drive-gripR)/m*2.2*dt*(st.Slide||1);F=gripR*.93}else this.spin=max(0,this.spin-(6+gripR/m*1.5)*dt);
    this.lockR=drive<-gripR;if(this.lockR)F=-gripR*.9;this.spin=min(this.spin,22);
    let wF=inp.brakeF*st.BrakeF*m*G,wR=inp.brakeR*st.BrakeR*m*G;const maxF=mu*m*G*sqrt(1-lat*lat)*(st.BrakeF/st.Grip)*1.12;
    this.absOn=false;this.frontLock=false;this.rearSlide=0;
    if(wF>maxF){if(md.ABS>0&&!inp.dip){wF=maxF*(.9+.08*sin(this.t*90));this.absOn=this.v>2}else{wF=maxF*.72;this.frontLock=true}}
    const maxR=mu*max(.05,.5-wF/m*st.CGHeight/st.Wheelbase/G)*m*G;
    if(wR>maxR){if(md.ABS>1){wR=maxR*.95;this.absOn=this.v>2}else{this.rearSlide=clamp((wR-maxR)/(m*G*.2),0,1);wR=maxR*.8}}
    const brake=this.v>0?wF+wR:0,cda=st.CdA*(1.28-.28*clamp(inp.tuck||0,0,1));
    const drag=.6*cda*this.v*this.v*(this.v>=0?1:-1)+m*G*.012*(this.v>.1?1:0),surf=(env.roll||0)*m*G*(this.v>.5?1:0);
    const a=(F-drag-surf)/m-G*sin(env.slope||0);let nv=this.v+a*dt;const b=brake/m*dt,held=inp.brakeF+inp.brakeR>.05;
    if(nv>0)nv=max(0,nv-b);else if(held||thr<.02)nv=min(0,nv+max(held?20*dt:0,3*dt));
    if(this.v>=0&&nv<0&&(held||abs(env.slope||0)<.03||thr<.02))nv=0;
    this.acc=(nv-this.v)/dt;this.v=nv;
    const sd=inp.stand||0,lift=(F*st.CGHeight*(1+.14*sd)-.43*(1-.12*sd)*m*G*(env.load||1)*st.Wheelbase*cos(this.wheelie*.9))/(m*.42);
    if(inp.pop){const as=this.assist!=='PRO',tg=rad(as?(14+30*thr)*CB.wheelie:26+58*thr)*(1-inp.brakeR);this.wheelieRate+=((tg-this.wheelie)*(as?20:9)-this.wheelieRate*(as?7.5:2.2))*dt;this.wheelie=max(0,this.wheelie+this.wheelieRate*dt);if(this.v>12)this.v-=max(0,a)*dt*.55}
    else if(this.wheelie>0||lift>0){this.wheelieRate+=(lift*.55-.0016*this.v*this.v-this.wheelieRate*1.8-inp.brakeR*9)*dt;this.wheelie+=this.wheelieRate*dt;if(this.wheelie<=0){this.wheelie=0;if(this.wheelieRate<-.8)this.ev('land');this.wheelieRate=0}}else this.wheelieRate=0;
    const s0=(brake*st.CGHeight-.56*m*G*st.Wheelbase)/(m*.42);
    if(inp.dip){const tg=rad(34)*clamp(inp.brakeF*1.1,0,1)*clamp((this.v-1.2)/5,0,1);this.stoppieRate+=((tg-this.stoppie)*17-this.stoppieRate*7)*dt;this.stoppie=max(0,this.stoppie+this.stoppieRate*dt)}
    else if(md.ABS<=1&&(s0>0||this.stoppie>0)&&this.v>1){this.stoppieRate+=(s0*.8-this.stoppieRate*2-(s0<=0?3:0))*dt;this.stoppie=clamp(this.stoppie+this.stoppieRate*dt,0,1.3);if(this.stoppie===0)this.stoppieRate=0}else{this.stoppie=max(0,this.stoppie-3*dt);this.stoppieRate=0}
    if(inp.burn&&this.running){this.v=0;this.wheelie=this.wheelieRate=0;this.spin=ramp(this.spin,6+13*thr,16,30,dt);this.rpm+=(st.Redline*(.55+.42*thr)-this.rpm)*min(1,dt*6);this.load=max(this.load,.8)}
    if(this.running){this.temp+=((86+10*this.load-this.v*.05)-this.temp)*dt*.012;this.fuel=max(0,this.fuel-(.00016+this.load*st.PowerKW*.0000009*this.rpm/st.Redline*14)*dt)}else this.temp+=(25-this.temp)*dt*.002}
}

// The bike on the road. world: {ground(x,z)->{y,surf}, track, hit(x,z,r)->text|null, edge(s,off)->limit|null}
const hypot=Math.hypot,TAU=PI*2,gnd=(W,x,z,h)=>{const g=W.ground(x,z,h);if(!JK.ramp)return g;const r=JK.ramp(x,z);return r>0?{y:g.y+r,surf:'concrete',rp:r}:g};JK.gnd=gnd;JK.TRK={air:['rock','hand','cliff','lazy','sup','noh','heel','nac'],road:['gno','surf','side','lie'],all:['rock','hand','cliff','lazy','sup','noh','heel','nac','gno','surf','side','lie'],name:{rock:'Rock solid',hand:'Handstand',cliff:'Cliffhanger',lazy:'Lazy boy',sup:'Superman',noh:'No hands',heel:'Heel clicker',nac:'Nac nac',gno:'No hands',surf:'Seat surf',side:'Side saddle',lie:'Lie back'}};
// Suspension: a spring and a damper at each wheel, holding up the weight above it. c is how far it is squashed (metres), z how high the body rides.
JK.springs=(id,st)=>{const mx=/YZ|KTM450|CRF/.test(id),up=st.Upright,k=mx?.62:/Classic|Bob/.test(id)?.8:up?.86:1,su=(JK.getMods?JK.getMods(id):{}).su||0;return{cs:mx?[.062,.056]:up?[.040,.034]:[.034,.028],tr:mx?[.24,.22]:up?[.135,.12]:[.118,.10],k:k*[1,1.14,1.3,.78][su],d:[1,1.12,1.3,1.08][su],hop:mx?3.7:up?2.9:2.6,z:[0,0],v:[0,0],c:[.034,.028],w:[0,0],hit:0,top:0}};
// the road's own bumps at distance u along it: patches, dips and a slow float
const rough=(u,o,f)=>{const p=sin(u*1.31)*sin(u*.417+2)*sin(u*.173+1),q=max(0,abs(p)-.36)/.64,b=q*q*(3-2*q)*(sin(u*.093+o*.4)>-.25?.036:-.024),hard=f==='asphalt'||f==='concrete';return b*(hard?1:1.5)+.0030*sin(u*1.9+o*3)+.0016*sin(u*4.7)+.010*sin(u*.37+1)*sin(u*.11)+(hard?0:.011*sin(u*2.9+o)+.006*sin(u*6.1))};
class Rider{
  constructor(id,world,s,off){this.st=JK.stats(id);this.sus=JK.springs(id,this.st);this.world=world;this.e=new Engine(this.st);this.mode='Road';this.inp={throttle:0,clutch:0,brakeF:0,brakeR:0,tuck:0};this.kc=0;this.fuelOk=true;this.trip=0;this.odo=0;this.tyre=40;this.place(s,off)}
  place(s,off=-this.world.track.hw*.45){const c=this.world.track.at(s);Object.assign(this,{x:c.x+c.rx*off,z:c.z+c.rz*off,yaw:Math.atan2(-c.dx,-c.dz),lean:0,leanV:0,leanIn:0,steer:0,vy:0,slope:0,slideT:0,drift:0,fork:.034,shock:.028,wf:0,wr:0,pit:0,head:0,headV:0,lf:1,abS:0,hop:0,hopT:0,hopQ:0,skT:9,crash:null,air:false,wob:0,stand:0,foot:1,tuck:0,flip:0,flipV:0,whip:0,spin:0,spV:0,trk:null,trkA:0,airT:0,airH:0,paddle:0,s,off,surf:'asphalt',gearAnim:0,hint:c.i});
    this.y=this.world.ground(this.x,this.z).y;const e=this.e;e.v=e.spin=e.wheelie=e.wheelieRate=e.stoppie=e.stoppieRate=0;this.inp.throttle=0}
  start(quick){const e=this.e;e.key=true;e.kill=false;if(quick){e.running=true;e.cranking=0;e.rpm=this.st.Idle*1.3;e.temp=max(e.temp,70)}else if(!e.running)e.cranking=.75}
  fall(why){if(this.crash)return;this.hop=this.hopQ=0;this.flip=0;this.spin=0;this.whip=0;this.crash={t:0,side:this.lean>=0?1:-1,v:this.e.v,why};const e=this.e;e.spin=e.wheelie=e.stoppie=0;this.on&&this.on('crash',why)}
  // want: raw controls {throttle,brakeF,brakeR,clutch,lean,tuck}
  // everything solid: the world, and the walls, pads and furniture of shops and homes
  solid(W,x,z,r){return W.hit(x,z,r)||(JK.hw&&JK.hw.hit(x,z,r))||(JK.life2&&JK.life2.hit&&JK.life2.hit(x,z,r,this.y)?'Hit a wall':null)}
  // the wheels at both ends are solid too: d=-1 front, 1 back. Anything already inside something may still move out
  ends(W,nx,nz,d){const sx=sin(this.yaw)*d,sz=cos(this.yaw)*d;for(const f of this.e.v>7?[0]:[0,.84,.58]){const r=f?.2:.35,h=this.solid(W,nx+sx*f,nz+sz*f,r);if(h&&!this.solid(W,this.x+sx*f,this.z+sz*f,r))return h}return null}
  update(want,dt){
    const e=this.e,st=this.st,W=this.world,tr=W.track,inp=this.inp,cr=this.crash;let L=clamp(want.lean||0,-1,1)*(this.trkA>.3&&!this.air?.6:1),thr=want.throttle||0,bF=want.brakeF||0;
    if(e.assist==='EASY'&&!cr&&e.v>3){ // helps you round the bend and slows you before tight ones
      const c0=tr.at(this.s),dr=-sin(this.yaw)*c0.dx-cos(this.yaw)*c0.dz>=0?1:-1,t=tr.at(this.s+dr*(6+e.v*.75)),lo=(this.lane??-tr.hw*.42)*dr,cx=t.x+t.rx*lo,cz=t.z+t.rz*lo,w=Math.atan2(-(cx-this.x),-(cz-this.z)),er=Math.atan2(sin(this.yaw-w),cos(this.yaw-w));
      const h=clamp(er*(2.4+e.v*.12),-1,1);L=clamp(h*(1-abs(L)*.55)+L*.75,-1,1);
      const vm=tr.speedLimit(dr>0?this.s:max(tr.s0,this.s-e.v*1.6-8),e.v,(.62-.17*(W.wet||0))*G);const rv=max(0,e.v-(this.hazV||0));if((this.haz??1e9)<4+e.v*.35+rv*rv/11&&rv>.2){thr=0;bF=max(bF,clamp(rv*rv/(2*max(1.5,this.haz-3.2)*9),.1,1))}if(e.v>vm){thr*=clamp(1-(e.v-vm)*.5,0,1);bF=max(bF,clamp((e.v-vm)*.16,0,.75))}}
    if(cr&&cr.sim){const S=cr.sim;cr.t+=dt;S.step(dt);this.x=S.p.x;this.z=S.p.z;this.y=S.p.y-.5;const q=tr.nearest(this.x,this.z,this.hint);this.s=q.s;this.off=q.off;this.hint=q.i;e.v=S.speed;e.gear=0;inp.throttle=inp.brakeF=inp.brakeR=0;this.lean=this.leanV=this.leanIn=this.lr=0;this.slope=0;this.air=false;this.fork=.034;this.shock=.028;this.head=0;this.pit=0;this.psv=null;
      if(e.running&&cr.t>1.1){e.running=false;e.ev('off');this.on&&this.on('off')}e.rpm+=((e.running?st.Redline*.42*Math.max(0,1-cr.t)+st.Idle:0)-e.rpm)*Math.min(1,dt*(e.running?7:4));e.load=0;
      if(cr.over){const s=clamp(this.s-4,tr.s0,tr.s1-30),c1=tr.at(this.s),bk=-sin(this.yaw)*c1.dx-cos(this.yaw)*c1.dz<-.2;S.end&&S.end();this.crash=null;this.place(s,bk?tr.hw*.45:undefined);if(bk)this.yaw+=PI;if(e.key){this.start(true);if(e.gear>1)e.gear=1}this.on&&this.on('reset')}return}
    inp.throttle=cr?0:ramp(inp.throttle,thr,want.fast?12:2.8,want.fast?14:6,dt);inp.brakeF=ramp(inp.brakeF,bF,want.fast?10:3.2,8,dt);inp.brakeR=ramp(inp.brakeR,want.brakeR||0,4,8,dt);
    this.kc=ramp(this.kc,want.clutch||0,10,e.gear>0&&e.v<5?1.5:5,dt);inp.clutch=this.kc;inp.tuck=want.tuck&&!want.stand?1:0;this.stand=damp(this.stand||0,want.stand&&!cr?1:0,7,dt);inp.stand=this.stand;
    {const st_=this.stand>.5&&!cr&&!this.air,burn=st_&&(want.brakeF||0)>.3&&(want.throttle||0)>.35&&e.v<1.6&&e.running;if(burn){inp.throttle=max(inp.throttle,want.throttle);if(!inp.burn&&e.gear<1)e.gear=1}inp.burn=burn;inp.pop=st_&&!burn&&inp.throttle>.3&&inp.brakeF<.1&&e.v>2.2&&e.v<62&&abs(this.lean)<.45;inp.dip=st_&&!burn&&inp.brakeF>.3&&inp.throttle<.12&&(e.v>7||e.stoppie>.05&&e.v>1.3);if(burn)this.yaw-=this.leanIn*2.3*dt;if(inp.dip&&e.stoppie>.2&&e.v<11)this.yaw-=this.leanIn*3*dt}
    // push the bike back with your feet: stop, then hold the front brake again
    {const b=(want.brakeF||0)>.4;if(b&&!this.pb&&abs(e.v)<.15&&!cr&&(want.throttle||0)<.05&&this.stand<.4)this.paddle=1;if(!b||cr)this.paddle=0;this.pb=b;if(this.paddle){e.v=0;const u=.95*dt,nx=this.x+sin(this.yaw)*u,nz=this.z+cos(this.yaw)*u;if(!W.hit(nx,nz,.35)&&!this.ends(W,nx,nz,1)){this.x=nx;this.z=nz}this.yaw+=this.leanIn*.55*dt}}{ // the same speed both ways; gentler at high speed so a tap is a small move; quick to let go
      const q=this.lr||0,pro=e.assist==='PRO',go=abs(L)>abs(q)&&L*q>=0,vq=clamp(e.v/60,0,1),u=pro?4.8:go?(6.4-3.6*vq)*(want.sens||1):11,gain=pro?1:min(1.15,(1-.34*clamp((e.v-14)/50,0,1))*(.6+.4*(want.sens||1)));this.lr=ramp(q,L*min(1,gain),u,u,dt);this.leanIn=damp(this.leanIn,this.lr,pro?13:19,dt)}
    if(cr){cr.t+=dt;e.v=max(0,e.v-14*dt);if(cr.t>1.9){const s=clamp(this.s-4,tr.s0,tr.s1-30),c1=tr.at(this.s),bk=-sin(this.yaw)*c1.dx-cos(this.yaw)*c1.dz<-.2;this.place(s,bk?tr.hw*.45:undefined);if(bk)this.yaw+=PI;if(e.key){this.start(true);if(e.gear>1)e.gear=1}this.on&&this.on('reset')}}
    const v=e.v,fx=-sin(this.yaw),fz=-cos(this.yaw),hl=st.Wheelbase/2,f=gnd(W,this.x+fx*hl,this.z+fz*hl,this.hint),b=gnd(W,this.x-fx*hl,this.z-fz*hl,this.hint);{const m=gnd(W,this.x,this.z,this.hint);if(m.rp>.15&&!f.rp&&!this.air)f.y=m.y+max(0,m.y-b.y)}
    this.surf=f.surf;const pro_=e.assist==='PRO',SL=pro_?max(.75,CB.slip):CB.slip;let mu=(pro_?{asphalt:1,concrete:.97,dirt:.72}[f.surf]||.58:{asphalt:1.15,concrete:1.12,dirt:.90}[f.surf]||.80);if(st.Dirt&&mu<1)mu=Math.min(1,mu+.2);
    this.tyre=damp(this.tyre,clamp(38+v*.55+abs(this.lean)*22+e.spin*6,35,105),.12,dt);mu*=clamp(.9+(this.tyre-35)*.004,.9,1.02)*(1-(pro_?.30:.19)*(W.wet||0));{const o=abs(this.off),w=W.wet||0;/* wet paint: the lines in the middle and at the edges */this.onPaint=w>.2&&(f.surf==='asphalt'||f.surf==='concrete')&&(o<.10||abs(o-(tr.hw-.28))<.12);if(this.onPaint)mu*=1-(pro_?.30:.16)*w}
    this.slope=damp(this.slope,Math.atan2(f.y-b.y,hl*2),this.air?(this.airT>.2?.7:3):16,dt);
    let maxL=rad(st.MaxLean)*clamp(v/7,.12,1);const gm=mu*st.Grip*G*1.32;if(e.assist!=='PRO')maxL=min(maxL,atan(gm*(e.assist==='EASY'?.88:.94)/(G*1.3)));
    const rate=rad(st.LeanRate)*(1-.5*st.Stability*clamp(v/75,0,1))*(1-.35*clamp(v/90,0,1)),tl=this.leanIn*maxL*(inp.dip&&e.stoppie>.06?.12:1);
    {const pro=e.assist==='PRO',up=!pro&&abs(tl)<abs(this.lean)?1.9:pro?1:1.15;this.leanV=damp(this.leanV,clamp((tl-this.lean)*(pro?5.5:up>1.5?9:7),-rate*up,rate*up),pro?13:18,dt)}this.lean+=this.leanV*dt;
    const k=clamp((v-4)/6,0,1);let om=k*G*tan(this.lean)/max(v,5)*1.3+(1-k)*this.leanIn*min(v,4)*.36;if(e.assist!=='PRO'&&!cr&&!this.air){ // let go and it stops turning instead of drifting on; then it settles along the road by itself
      this.hold=damp(this.hold||0,abs(L)<.06&&!inp.burn?1:0,abs(L)<.06?14:22,dt);om*=1-.72*this.hold;if(v>4&&abs(this.off)<tr.hw+2.5&&!inp.burn&&!(e.stoppie>.1)){const at_=q=>{const c=tr.at(q);return Math.atan2(-c.dx,-c.dz)},t0=at_(this.s),bk=cos(this.yaw-t0)<0,sg=bk?-1:1,wr=(a,b)=>Math.atan2(sin(a-b),cos(a-b)),me=this.yaw+(bk?PI:0),er=wr(t0,me),ea=wr(at_(this.s+sg*(3+v*.45)),me);
        if(this.hold>.5&&abs(er)<.4)this.yaw+=er*min(1,dt*1.3)*this.hold;
        // above walking pace it resists swinging far away from where the road goes
        const f=clamp((v-6)/4,0,1);if(f>0&&om*ea>0)om*=1-f*.85*clamp((abs(ea)-.10)/.42,0,1);else if(f>0&&om*ea<0&&abs(L)>.06)om*=1+f*.25*clamp((abs(ea)-.12)/.4,0,1)}}
    if(v>6&&!this.air)om*=1+.15*clamp(inp.brakeF*1.7,0,1)*clamp(abs(this.lean)/.5,0,1); // trailing the front brake loads the front tyre and it turns tighter
    const ratio=abs(om*v)/gm;if(ratio>1)om/=ratio;
    const sl=max(0,ratio-1)+(e.lockR?.4:0)+(e.frontLock&&abs(this.lean)>.25&&!(inp.dip&&e.assist!=='PRO')?1.2:0)+(e.spin>3&&abs(this.lean)>.35?(e.spin-3)*.1*(st.Slide||1)*SL:0);
    this.slideT=sl>0&&!this.air&&!inp.burn&&!(this.gt>0)?min(pro_?9:.3,this.slideT+sl*dt*(pro_?2.2:1.15*SL)):max(0,this.slideT-dt*2.4);if(this.slideT>.75)this.fall(e.frontLock?'Front tucked':'Lost grip');
    // a drift only when it is meant: lean hard and keep the rear brake down
    {const m=inp.brakeR>.7&&abs(this.leanIn)>.5&&!this.air&&!cr;this.dl=clamp((this.dl||0)+(m?dt/.55:-dt*3),0,1)}const SD=max(SL,this.dl>=1||this.dm_>.05&&inp.brakeR>.4?1:0);this.dm_=damp(this.dm_||0,this.dl>=1?1:0,5,dt);
    {const tb=!this.air&&!this.crash&&v>8&&abs(this.lean)>.28?clamp((abs(this.lean)-.28)*1.5,0,1)*clamp(inp.brakeR+(pro_?inp.brakeF*.35:0)-(pro_?.2:SD===1?.2:.45),0,1)*CB.rearSlip*SD:0;this.trail=damp(this.trail||0,tb,tb?5:4,dt);e.rearSlide=max(e.rearSlide||0,this.trail*.5)}
    this.drift=damp(this.drift,SD*clamp(this.trail*.30+min(e.rearSlide||0,1)*.4+(e.spin>1.5?min(e.spin-1.5,6)*.035:0)+min(this.slideT,.6)*.3,0,.45)*(this.lean>=0?1:-1)*(abs(this.lean)>.08?1:.15),6,dt);
    if(!this.crash)this.yaw-=om*dt;
    this.steer=damp(this.steer,(1-k)*this.leanIn*rad(26)+k*clamp((this.lean-tl)*.1,-.05,.05)-k*this.lean*.03,10,dt);
    // tank slapper: fast, light front wheel, rough steering
    {const jerk=abs(L-(this.pL??L))/max(dt,.001);this.pL=L;const f=clamp((v-46)/40,0,1)*(e.assist==='EASY'?0:e.assist==='NORMAL'?.55:1),lt=clamp(inp.throttle+.4*(e.wheelie>0?1:0)-inp.brakeF*.6,0,1.2);this.wob=clamp((this.wob||0)+f*lt*min(jerk,8)*.05*dt*10+(this.wob>.22?f*abs(L)*.9*dt:0)-(.32+.75*(1-inp.throttle)+(abs(L)<.05?.25:0))*dt,0,1.15);if(this.landed){this.wob=max(this.wob,min(1,f*1.5*abs(this.lean)*3));this.landed=0}this.wobT=(this.wobT||0)+dt*46;if(this.wob>1.1&&!this.crash)this.fall('Tank slapper')}
    e.launch=!!this.launch&&v<3;if(v>12)this.launch=false;
    const env={load:this.air?1:clamp(this.lf,.45,1.3),mu:this.air?.02:mu*st.Grip*(pro_?clamp(.75+.25*this.lf,.82,1.06):1),slope:this.air?0:this.slope,latUse:min(ratio,.97),mode:e.assist==='PRO'?JK.modes[this.mode]:{...JK.modes[this.mode],ABS:max(2,JK.modes[this.mode].ABS),TC:max(6,JK.modes[this.mode].TC)},roll:{asphalt:0,concrete:0,dirt:.035}[f.surf]??.07};
    for(let i=0;i<8;i++)e.step(inp,env,dt/8);
    for(const n of e.events){if(n==='land'){this.sus.v[0]-=clamp(.5+abs(e.v)*.02,0,1.3);this.landed=1}this.on&&this.on(n)}e.events.length=0;
    if(e.wheelie>rad(72))this.fall('Looped it');if(e.stoppie>rad(62))this.fall('Over the bars');
    // tricks in the air: throttle tips it back, brake tips it forward, lean whips it round
    if(this.air&&!cr){this.airT=(this.airT||0)+dt;if(this.airT>.16){const p=this.hop&&this.airT<.75?0:(want.throttle||0)-(want.brakeF||0),as=e.assist!=='PRO',k_=TAU*Math.round((this.flip||0)/TAU);this.flipV=damp(this.flipV||0,p*6.2,abs(p)>.1?5:as?0:1.2,dt);if(abs(p)<.1&&as)this.flipV+=((k_-(this.flip||0))*26-this.flipV*8)*dt;this.flip=(this.flip||0)+this.flipV*dt;{const sp=((want.clutch||0)>.5||want.trick)&&abs(L)>.5;this.spV=damp(this.spV||0,sp?Math.sign(L)*7.4:0,sp?9:as?0:1,dt);if(!sp&&as&&(this.spin||this.spV))this.spV+=((TAU*Math.round(((this.spin||0)+this.spV*.18)/TAU)-(this.spin||0))*30-this.spV*9)*dt;this.spin=(this.spin||0)+this.spV*dt;this.whip=damp(this.whip||0,sp||abs(this.spV)>1?0:L*(as?.74:.95)*(this.hop&&this.airT<.75?.45:1),abs(L)>.1?4.5:6,dt)}}this.airH=max(this.airH||0,this.y-(this.gy0||this.y))}
    else if(this.flip||this.whip||this.spin){this.spin=damp(this.spin||0,0,14,dt);this.spV=0;if(abs(this.spin)<.002)this.spin=0;this.flip=damp(this.flip||0,0,14,dt);this.whip=damp(this.whip||0,0,10,dt);if(abs(this.flip)<.002)this.flip=0;if(abs(this.whip)<.002)this.whip=0}
    // move
    let nx=this.x-sin(this.yaw)*e.v*cos(this.slope)*dt,nz=this.z-cos(this.yaw)*e.v*cos(this.slope)*dt;
    if(this.crash){nx+=cos(this.yaw)*this.crash.side*e.v*.15*dt;nz-=sin(this.yaw)*this.crash.side*e.v*.15*dt}
    let q=tr.nearest(nx,nz,this.hint);const lim=W.edge(q.s,q.off);
    if(lim!=null&&abs(q.off)>lim){const c=tr.at(q.s),sg=q.off>0?1:-1,ty=Math.atan2(-c.dx,-c.dz),er=Math.atan2(sin(ty-this.yaw),cos(ty-this.yaw)),imp=abs(sin(er))*e.v;
      nx=c.x+c.rx*sg*(lim-.02);nz=c.z+c.rz*sg*(lim-.02);if(!this.crash){if(imp>7)this.fall('Hit the barrier');else if(imp>.3){e.v=max(0,e.v-imp*.6-6*dt);this.yaw+=er*min(1,dt*9);this.on&&this.on('scrape')}}else e.v*=.9;q=tr.nearest(nx,nz,q.i)}
    {const a=gnd(W,nx,nz,q.i),o=gnd(W,this.x,this.z,this.hint);if(a.rp&&!this.air&&a.rp-(o.rp||0)>.45&&!this.crash){if(e.v>6)this.fall('Hit the ramp');nx=this.x;nz=this.z;e.v*=.3}}
    // a hillside too steep to climb stops the bike; it is not a ramp
    if(abs(q.off)>tr.hw+.6&&e.v>.3){const dx=nx-this.x,dz=nz-this.z,d=hypot(dx,dz)||1,o=gnd(W,this.x,this.z,this.hint),a=gnd(W,this.x+dx/d*1.3,this.z+dz/d*1.3,q.i),gr=a.rp||o.rp?0:(a.y-max(o.y,this.air?this.y:-1e9))/1.3;
      if(gr>(this.crash?.5:.8)){if(!this.crash&&e.v>7)this.fall('Hit the hillside');e.v=this.crash?e.v*.2:0;nx=this.x;nz=this.z}else if(gr>.4&&!this.air)e.v=max(0,e.v-(gr-.4)*55*dt)}
    let h=W.hit(nx,nz,.35)||JK.hw&&JK.hw.hit(nx,nz,.3);if(!h&&!cr)h=this.ends(W,nx,nz,-1);if(h){if(e.v>7)this.fall(h);else{e.v=0}nx=this.x;nz=this.z}
    this.x=nx;this.z=nz;this.s=q.s;this.off=q.off;this.hint=q.i;
    const g1=gnd(W,nx,nz,q.i),gy=this.gy0=g1.y,svy=e.v*sin(this.slope),free=this.vy-G*1.1*dt,err=gy-this.y,ny=svy+clamp(err*16,-1.5,16),was=this.air;
    // hop: a quick tap on Stand squashes the springs, letting go fires them. Just before the end of a ramp it adds to the jump
    {const k=!!want.stand&&!cr;if(k&&!this.sk0)this.skT=0;if(k)this.skT+=dt;if(!k&&this.sk0&&this.skT<.32&&!this.air&&e.v>1.5&&e.wheelie<.2&&e.stoppie<.1&&!inp.burn)this.hopQ=.085;this.sk0=k;
      if(this.hopQ>0&&!this.air&&(this.hopQ-=dt)<=0){this.hopQ=0;const J=this.sus.hop*(g1.rp?1.15:1);this.vy=max(svy,0)+J;this.y+=.02;this.air=true;this.hop=g1.rp?0:1;this.hopT=.13;this.ax=this.x;this.az=this.z;this.on&&this.on('hop')}this.hopT=max(0,this.hopT-dt)}
    const hopping=this.hopT>0;if(hopping&&!was)this.airT=0;else
    this.rT=g1.rp?.5:max(0,(this.rT||0)-dt);if(hopping){if(was){this.vy=free}}else if(free>ny||err<-.3){this.vy=was?free:min(free,this.crash?1:this.rT>0?99:abs(q.off)<tr.hw+.6?1+e.v*.17:4.5);this.air=err<-.2}else{this.vy=ny;this.air=false}
    this.y+=this.vy*dt;if(this.y<gy-.05)this.y=damp(this.y,gy,25,dt);if(!this.air&&abs(gy-this.y)<.12)this.y=damp(this.y,gy,20,dt);
    this.gt=was?.35:max(0,(this.gt||0)-dt);if(was&&!this.air&&!this.crash){const n=Math.round((this.flip||0)/TAU),res=(this.flip||0)-n*TAU,ok=e.assist==='PRO'?.55:.95,sn=Math.round((this.spin||0)/TAU),sr=(this.spin||0)-sn*TAU;if(this.airT>.35)this.on&&this.on(abs(res)>ok||abs(sr)>1.1||abs(this.whip||0)>.85?'badland':'landed',{dist:hypot(this.x-(this.ax||this.x),this.z-(this.az||this.z)),t:this.airT,flips:n,spins:sn,whip:this.whip||0,h:this.airH||0});if(this.trkA>.55&&e.assist!=='EASY'&&'sup heel rock hand cliff lazy'.includes(this.trk||'-')&&this.airT>.35)this.fall('Still off the seat');else if(abs(res)>ok||abs(sr)>1.1){this.fall('Landed badly')}else{this.flip=res;this.spin=sr}this.flipV=0}
    if(this.air&&!was){this.ax=this.x;this.az=this.z}{const n=want.trick|0,home=this.air&&e.assist!=='PRO'&&this.vy<0&&(this.y-this.gy0)<-this.vy*.30, // back in the saddle in time to land
        t=cr||home?null:this.air?(this.airT>.12?(n?JK.TRK.air[(n-1)%8]:want.tuck?'sup':want.stand?'noh':(want.brakeR||0)>.4?'heel':want.back?'nac':null):null):n&&e.v>4&&inp.brakeF<.3&&abs(this.lean)<.62&&!inp.burn&&e.stoppie<.1?JK.TRK.road[(n-1)%4]:null;if(t)this.trk=t;this.trkA=damp(this.trkA||0,t?1:0,t?9:11,dt);if(!t&&this.trkA<.02)this.trk=null}
    if(!this.air){this.airT=0;this.airH=0;this.hop=0}
    const ab=clamp(e.acc,-14,14);this.springs(dt,ab,svy,was&&!this.air?clamp(svy-free,0,9):0,f,cr);
    this.ab=damp(this.ab||0,ab,8,dt);this.trip+=e.v*dt/1000;this.foot=damp(this.foot,e.v<.8&&!this.crash?1:0,9,dt);this.tuck=damp(this.tuck,inp.tuck,7,dt);this.gearAnim=damp(this.gearAnim,0,9,dt);
    if(abs(q.off)>62&&!this.crash){this.place(clamp(q.s,tr.s0,tr.s1));this.on&&this.on('lost')}}
  springs(dt,ab,svy,drop,f,cr){
    const S=this.sus,e=this.e,st=this.st,C=CB,air=this.air,fm=this.firm||1,K=C.springs*S.k*fm,D=C.damping*S.d*Math.sqrt(S.k)*fm**.85,hl=st.Wheelbase/2,c0=this.world.track.at(this.s),dir=-sin(this.yaw)*c0.dx-cos(this.yaw)*c0.dz>=0?1:-1;
    // how heavy the bike feels right now: more in a dip, less over a crest
    const g_=this.psv==null||air||drop?1:1+(svy-this.psv)/max(dt,.004)/G;this.psv=air?null:svy;this.lf=damp(this.lf,clamp(g_,0,2.4),9,dt);this.abS=damp(this.abS,ab,16,dt);
    const q=this.abS,brk=max(0,-q),go=max(0,q),bend=min(1.2,1/max(.45,cos(this.lean))-1),pre=(this.sk0&&this.skT<.32||this.hopQ>0)?.045:0,wh=clamp(e.wheelie/.12,0,1),sp=clamp(e.stoppie/.10,0,1);
    const sf=fm**-.55,T=[S.cs[0]*this.lf+(brk*.0062-go*.0046+bend*.040+pre)*sf,S.cs[1]*this.lf+(-brk*.0036+go*.0058+bend*.034+pre)*sf];T[0]=T[0]*(1-wh)+sp*.03;T[1]=(T[1]+wh*.03)*(1-sp);for(let i=0;i<2;i++)T[i]=clamp(T[i],.001,S.tr[i]*.94);
    const amp=C.bumps*(air||cr?0:1),u=this.s,wn=[amp*rough(u+dir*hl,this.off,f.surf)*(1-wh),amp*rough(u-dir*hl,this.off,f.surf)*(1-sp)];
    if(abs(u-(this.pu??u))>8||S.air)S.w=wn.slice();S.air=air;this.pu=u;let acc=0,hit=0,kick=0;const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;
    for(let i=0;i<2;i++){let z=S.z[i],v=S.v[i];const v0=v,mx=S.tr[i],w0=S.w[i],wv=clamp((wn[i]-w0)/dt,-4,4);
      if(air){S.c[i]=damp(S.c[i],0,11,dt);S.z[i]=S.cs[i]-S.c[i];S.v[i]=0;S.w[i]=0;continue}
      if(drop)v-=min(4.2,drop*(this.stand>.5?.50:.62));
      for(let k=0;k<n;k++){const w=w0+(wn[i]-w0)*(k+1)/n;let c=S.cs[i]+w-z;const cv=wv-v,end=max(0,c-mx*.72)/(mx*.28);
        if(c<0){v-=K*max(T[i],S.cs[i]*.7)*h;if(c<-.012){z=S.cs[i]+w+.012;v=min(v,0)}}else v+=(K*(c-T[i])*(1+2.2*end*end)+(cv>0?D*.72:D*1.18)*cv)*h;
        z+=v*h;c=S.cs[i]+w-z;if(c>mx){z=S.cs[i]+w-mx;if(v<wv){hit=max(hit,wv-v);v=wv+(wv-v)*.12}}}
      S.z[i]=z;S.v[i]=v;S.w[i]=wn[i];S.c[i]=clamp(S.cs[i]+wn[i]-z,0,mx);acc+=(v-v0)/2;kick=max(kick,abs(wv))}
    this.fork=S.c[0];this.shock=S.c[1];this.wf=air?0:S.w[0];this.wr=air?0:S.w[1];
    this.pit=((S.z[0]-S.z[1])/st.Wheelbase)*C.pitch; // nose up is positive
    // your head is carried on your neck and arms: it lags behind the bike, then catches up
    this.headV+=-acc*.85;const hn=Math.ceil(dt/.008);for(let k=0;k<hn;k++){const d=dt/hn;this.headV+=(-this.head*150-this.headV*9)*d;this.head+=this.headV*d}this.head=clamp(this.head,-.10,.06);
    if(hit>.7)this.on&&this.on('bottom',min(1,hit/3));if(drop>.9)this.on&&this.on('land',min(1,drop/5));
    if(kick>1.15+e.v*.02&&!air){if((this.kT||0)<=0){this.kT=.3;this.on&&this.on('bump',min(1,(kick-.8)/4))}}this.kT=max(0,(this.kT||0)-dt)}
}
JK.Engine=Engine;JK.Rider=Rider;
}
