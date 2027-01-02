// Sounds for everything that is not your own bike. Made by code once, then shared.
{
const {sin,PI,random,min,max,abs,exp,floor,hypot}=Math,{clamp}=JK.util;
const RATE=22050,make=(c,sec,f)=>{const n=floor(sec*RATE),b=c.createBuffer(1,n,RATE),d=b.getChannelData(0);let m=0;const S={};for(let i=0;i<n;i++){d[i]=f(i/RATE,i,S);m=max(m,abs(d[i]))}for(let i=0;i<n;i++)d[i]*=.9/(m||1);return b};
// an engine as a train of pulses: f0 firings a second, how rough, how clattery, how muffled
const engine=(c,f0,o)=>{const N=round(f0*2),sec=N/f0,J=Array.from({length:N},()=>1+(random()-.5)*o.rough),A=Array.from({length:N},(_,i)=>(o.beat?o.beat[i%o.beat.length]:1)*(1+(random()-.5)*o.rough));return make(c,sec,(t,i,S)=>{const p=t*f0,k=floor(p)%N,x=(p%1)/f0,e=exp(-x*o.decay),v=A[k]*e*(sin(2*PI*o.body*J[k]*x)+.5*sin(2*PI*o.body*2.1*x))+A[k]*exp(-x*o.decay*2.6)*(random()*2-1)*o.clat;S.y=(S.y||0)+(v-(S.y||0))*o.lp;S.z=(S.z||0)+(S.y-(S.z||0))*min(1,o.lp*1.6);return S.z})},round=Math.round;
const voiceB=(c,sec,f,form,env,trem=0)=>make(c,sec,(t,i,S)=>{const u=t/sec;S.p=(S.p||0)+f(u)/RATE;const q=(S.p%1),s=(q<.5?q*4-1:3-q*4)*.4+(q*2-1)*.6+(random()*2-1)*.10;let o=0;form.forEach((F,k)=>{const w=2*PI*F[0]/RATE,r=1-F[1]*PI/RATE,a=S['a'+k]||0,b=S['b'+k]||0,y=s*(1-r)+2*r*Math.cos(w)*a-r*r*b;S['b'+k]=a;S['a'+k]=y;o+=y*F[2]});return o*env(u)*(1-trem*.5+trem*.5*sin(2*PI*9.5*t))});
const hum=(a,b)=>u=>min(1,u/a)*min(1,(1-u)/b);
const BUF={
 diesel:c=>engine(c,30,{rough:.35,clat:.55,decay:95,body:62,lp:.30,beat:[1,.82,.94,.78]}),truck:c=>engine(c,24,{rough:.40,clat:.62,decay:80,body:48,lp:.26,beat:[1,.75,.92,.7,.96,.8]}),petrol:c=>engine(c,46,{rough:.16,clat:.20,decay:150,body:96,lp:.24}),scoot:c=>engine(c,34,{rough:.22,clat:.34,decay:150,body:150,lp:.42}),tractor:c=>engine(c,11,{rough:.30,clat:.7,decay:42,body:55,lp:.34,beat:[1,.86]}),electric:c=>make(c,1,(t)=>.5*sin(2*PI*310*t)+.28*sin(2*PI*620*t+.6)+.16*sin(2*PI*1240*t)+.10*(random()*2-1)),
 tyre:c=>make(c,1.5,(t,i,S)=>{S.y=(S.y||0)+((random()*2-1)-(S.y||0))*.16;return S.y*(1-abs(t-.75)*.0)}),
 step:c=>make(c,.13,(t,i,S)=>{S.y=(S.y||0)+((random()*2-1)-(S.y||0))*.35;return S.y*exp(-t*42)+.5*sin(2*PI*75*t)*exp(-t*55)}),hoof:c=>make(c,.12,t=>sin(2*PI*(210-600*t)*t)*exp(-t*50)+.3*(random()*2-1)*exp(-t*90)),
 cow:c=>voiceB(c,1.7,u=>128+46*sin(PI*min(1,u*1.25))-18*u,[[320,90,1],[760,130,.7],[1900,260,.16]],hum(.14,.4)),buff:c=>voiceB(c,1.5,u=>92+26*sin(PI*u),[[260,90,1],[620,130,.6],[1500,260,.12]],hum(.12,.4)),goat:c=>voiceB(c,.95,u=>395+30*sin(PI*u)-40*u,[[620,130,1],[1450,200,.8],[2600,300,.3]],hum(.06,.35),.85),
 dog:c=>make(c,.52,(t,i,S)=>{const k=t<.24?t:t-.26,on=k>=0&&k<.17,f=560-1500*max(0,k-.03);S.p=(S.p||0)+f/RATE;return on?((S.p%1)*2-1)*exp(-k*17)*min(1,k*160)*.8+(random()*2-1)*.35*exp(-k*26):0}),
 hen:c=>make(c,.85,(t,i,S)=>{const n=[0,.17,.33,.52],k=n.reduce((a,b)=>t>=b?t-b:a,t),L=t>.52?.26:.085,f=(t>.52?760+380*sin(PI*min(1,k/.26)):900-2200*k);S.p=(S.p||0)+f/RATE;return k<L?sin(2*PI*S.p)*sin(PI*k/L)*(1+.6*sin(4*PI*S.p)):0}),
 bell:c=>make(c,.8,t=>{const k=t%.19;return t<.57?(sin(2*PI*2350*k)+.6*sin(2*PI*3900*k)+.3*sin(2*PI*5600*k))*exp(-k*17):(sin(2*PI*2350*k))*exp(-(t-.38)*17)*.5}),clink:c=>make(c,.4,t=>(sin(2*PI*3100*t)+.7*sin(2*PI*4720*t)+.4*sin(2*PI*6900*t))*exp(-t*18)+.2*(random()*2-1)*exp(-t*90)),
 boil:c=>make(c,1.8,(t,i,S)=>{if(random()<.0016)S.k=1;S.k=(S.k||0)*.996;S.p=(S.p||0)+(240+500*S.k)/RATE;S.y=(S.y||0)+((random()*2-1)-(S.y||0))*.08;return sin(2*PI*S.p)*S.k*.5+S.y*.7})};
const ENG={bus:['diesel',.62,1.25,1],truck:['truck',.60,1.3,1.15],micro:['diesel',.95,1.7,.8],jeep:['diesel',1.05,1.75,.8],car:['petrol',.75,1.9,.62],auto:['scoot',.55,1.55,.85],rick:['electric',.35,1.35,.38],tractor:['tractor',.8,1.35,1.25]};
JK.Sfx=class{
  constructor(snd){this.snd=snd;this.b={};this.v=[];this.t=0;this.shots=0}
  buf(k){return this.b[k]||(this.b[k]=BUF[k](this.snd.ctx))}
  place(x,z,ref){const c=this.cam,dx=x-c.position.x,dz=z-c.position.z,d=hypot(dx,dz),y=c.rotation.y;return{d,g:1/(1+(d/ref)**1.9),pan:clamp((dx*Math.cos(y)-dz*sin(y))/max(d,2),-1,1)*.75}}
  chain(g,pan){const c=this.snd.ctx;let p=null;if(c.createStereoPanner){p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(this.snd.helmet)}else g.connect(this.snd.helmet);return p}
  shot(k,x,z,vol=1,rate=1,ref=6){const s=this.snd;if(!s.ctx||!s.helmet||s.vol<=0||this.shots>9||!this.cam)return;const p=this.place(x,z,ref),v=p.g*vol;if(v<.02)return;const c=s.ctx,q=c.createBufferSource(),g=c.createGain();q.buffer=this.buf(k);q.playbackRate.value=rate;g.gain.value=v;q.connect(g);this.chain(g,p.pan);q.start();this.shots++;q.onended=()=>{this.shots--;g.disconnect()}}
  stop(){for(const v of this.v)this.end(v);this.v=[]}
  end(v){try{v.s.stop();v.r.stop()}catch(e){}v.g.disconnect()}
  // the nearest few vehicles get an engine and tyre noise each
  update(dt,cam,cars,crowd,on,phone){this.cam=cam;const s=this.snd;if(!s.on||!s.helmet)return;if(!on){if(this.v.length)this.stop();return}if((this.t-=dt)>0)return;const st=.09;this.t=st;const T=s.ctx.currentTime,L=cars?cars.L.map(v=>({v,d:hypot(v.x-cam.position.x,v.z-cam.position.z)})).filter(q=>q.d<85).sort((a,b)=>a.d-b.d).slice(0,phone?3:5):[];
    for(const q of[...this.v])if(!L.some(l=>l.v===q.o)){q.g.gain.setTargetAtTime(0,T,.08);const w=q;setTimeout(()=>this.end(w),400);this.v.splice(this.v.indexOf(q),1)}
    for(const{v}of L){let q=this.v.find(a=>a.o===v);const E=ENG[v.k];if(!q){const c=s.ctx,g=c.createGain(),e=c.createBufferSource(),eg=c.createGain(),r=c.createBufferSource(),rg=c.createGain();g.gain.value=0;e.buffer=this.buf(E[0]);e.loop=true;r.buffer=this.buf('tyre');r.loop=true;rg.gain.value=0;e.connect(eg);eg.connect(g);r.connect(rg);rg.connect(g);const pan=this.chain(g,0);e.start(0,random());r.start(0,random());q={o:v,g,s:e,eg,r,rg,pan,pv:v.v,ld:0};this.v.push(q)}
      const p=this.place(v.x,v.z,v.k==='bus'||v.k==='truck'?9:6.5),f=clamp(v.v/v.K.v,0,1.2),acc=(v.v-q.pv)/st;q.pv=v.v;q.ld+=(clamp(.35+acc*.45,0,1)-q.ld)*.3;const gear=v.k==='rick'?f:.30+.70*((f*3.2)%1)*(f>.03?1:0),vr=clamp(p.dop||0,-.08,.08);q.s.playbackRate.setTargetAtTime((E[1]+(E[2]-E[1])*(f<.03?0:gear))*(1+vr),T,.12);q.eg.gain.setTargetAtTime(E[3]*(.45+.55*q.ld),T,.1);q.rg.gain.setTargetAtTime(f*f*.7,T,.1);q.g.gain.setTargetAtTime(p.g*.55,T,.08);if(q.pan)q.pan.pan.setTargetAtTime(p.pan,T,.08)}
    if(!crowd)return;for(const n of crowd.all){const d=hypot(n.x-cam.position.x,n.z-cam.position.z);if(d>38)continue;
      if(n.beast){n.sf=(n.sf??2+random()*14)-st;const run=n.flee>0;if(n.sf<0||run&&!n.yl){n.yl=run;n.sf=(run?1.4:n.beast==='hen'?4:n.beast==='goat'?7:n.beast==='dog'?11:13)+random()*12;this.shot(n.beast,n.x,n.z,{cow:.8,buff:.8,goat:.55,dog:.6,hen:.35}[n.beast],.92+random()*.2,8)}if(!run)n.yl=0;if(n.act==='herd'&&d<14&&(n.hf=(n.hf||0)-st)<0&&n.beast!=='hen'){n.hf=.32+random()*.2;this.shot('hoof',n.x,n.z,.16,n.beast==='goat'?1.5:.85,3.5)}}
      else if(n.act==='thing'){n.sf=(n.sf??random()*3)-st;if(n.sf<0&&d<22){n.sf=1.8+random()*4;this.shot(random()<.45?'clink':'boil',n.x,n.z,.32,.9+random()*.25,4)}}
      else if(n.act==='cycle'){n.sf=(n.sf??random()*5)-st;if(n.sf<0&&d<26){n.sf=7+random()*9;this.shot('bell',n.x,n.z,.4,.95+random()*.1,6)}}
      else if(n.rig&&n.rig.ph!=null&&d<13&&n.act!=='sit'){const k=floor(n.rig.ph/PI);if(n.sk!=null&&k!==n.sk)this.shot('step',n.x,n.z,.22,.85+random()*.35,3);n.sk=k}
      if((n.act==='talk'||n.act==='sit')&&d<13){n.ch=(n.ch??4+random()*16)-st;if(n.ch<0){n.ch=14+random()*20;const w={daura:'o',modern:'m',lungi:'m',gunyu:'w',kurta:'w',sari:'w',boy:'k',girl:'k'}[n.kind]||'m';JK.voice&&JK.voice((random()<.5?'p_chat_':'p_chat2_')+w,n,.5)}}}}
};
}
