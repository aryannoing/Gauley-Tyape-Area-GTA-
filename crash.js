// Crashes: the bike and the rider come apart and each follows its own physics. Metres, seconds, radians.
{
const T=THREE,{min,max,abs,sin,cos,PI,sqrt,hypot,exp,sign}=Math,{clamp,damp}=JK.util,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),G=9.81,rn=(a,b)=>a+Math.random()*(b-a),hard=s=>s==='asphalt'||s==='concrete';
/* ---------- sparks, clods and broken bits: one set, shared by everyone ---------- */
let FX=null;class Fx{
  constructor(scene,phone){this.sp=JK.sparkBits(phone?70:190);scene.add(this.sp.m);this.n=phone?26:54;
    const s=new T.BufferGeometry(),k=.5;s.setAttribute('position',new T.Float32BufferAttribute([-k,0,-k*.7, k,0,-k*.4, k*.2,.12,k*.8, -k*.6,.05,k*.5, 0,-.14,0],3));s.setIndex([0,2,1,0,3,2,0,1,4,1,2,4,2,3,4,3,0,4]);s.computeVertexNormals();
    this.m=new T.InstancedMesh(s,new T.MeshStandardMaterial({color:0xffffff,roughness:.55,side:T.DoubleSide,flatShading:true}),this.n);this.m.frustumCulled=false;this.m.castShadow=true;this.m.count=0;this.p=Array.from({length:this.n},()=>({t:9,L:1,p:V(),v:V(),r:new T.Euler(),w:V(),s:V(1,1,1),c:new T.Color(),y:0}));this.i=0;this.M=new T.Matrix4();this.Q=new T.Quaternion();scene.add(this.m)}
  spark(p,v,n,gy){for(let i=0;i<n;i++){const q=this.sp.add(),k=rn(.25,.8);q.x=p.x+rn(-.04,.04);q.y=p.y+.02;q.z=p.z+rn(-.04,.04);q.vx=v.x*k+rn(-1.6,1.6);q.vy=rn(.4,3.4);q.vz=v.z*k+rn(-1.6,1.6);q.L=rn(.18,.62);q.a=rn(.6,1.2);q.b=1;q.s=rn(.0035,.0075);q.g=gy}}
  bit(p,v,col,s,gy,L=5){const q=this.p[this.i];this.i=(this.i+1)%this.n;q.t=0;q.L=L;q.p.copy(p);q.v.copy(v);q.r.set(rn(0,6),rn(0,6),rn(0,6));q.w.set(rn(-16,16),rn(-16,16),rn(-16,16));q.s.set(s*rn(.6,1.3),s*rn(.5,1.1),s*rn(.5,1.2));q.c.set(col);q.y=gy}
  shift(dx,dz){for(const q of this.sp.p){q.x-=dx;q.z-=dz}for(const q of this.p){q.p.x-=dx;q.p.z-=dz}}
  update(dt){const S=this.sp;let j=0;const o=S.m.position;if(this.o)o.copy(this.o);for(const q of S.p){if((q.t+=dt)>=q.L)continue;q.vy-=G*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<q.g){q.y=q.g;q.vy*=-.35;q.vx*=.7;q.vz*=.7}S.put(j++,q,q.x-o.x,q.y-o.y,q.z-o.z,q.vx,q.vy,q.vz,q.s,.022)}S.done(j);
    let n=0;for(const q of this.p){if((q.t+=dt)>=q.L)continue;q.v.y-=G*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<q.y+.015){q.p.y=q.y+.015;if(q.v.y<0)q.v.y*=-.3;q.v.x*=exp(-7*dt);q.v.z*=exp(-7*dt);q.w.multiplyScalar(exp(-6*dt))}q.r.x+=q.w.x*dt;q.r.y+=q.w.y*dt;q.r.z+=q.w.z*dt;const f=min(1,(q.L-q.t)*2);this.M.compose(q.p,this.Q.setFromEuler(q.r),V(q.s.x*f,q.s.y*f,q.s.z*f));this.m.setMatrixAt(n,this.M);this.m.setColorAt(n,q.c);n++}this.m.count=n;if(n){this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true}}
}
JK.crashFx={get on(){return FX},init(scene,phone){FX=FX||new Fx(scene,phone)},update(dt,at){if(FX){FX.o=at;FX.update(dt)}},shift(dx,dz){FX&&FX.shift(dx,dz)}};
/* ---------- one crash ---------- */
const P_=['H','N','HD','shR','shL','elR','elL','wrR','wrL','hpR','hpL','knR','knL','anR','anL'],RAD={H:.13,N:.12,HD:.125,shR:.09,shL:.09,elR:.05,elL:.05,wrR:.045,wrL:.045,hpR:.12,hpL:.12,knR:.065,knL:.065,anR:.075,anL:.075},INV={H:.55,N:.6,HD:1.1,shR:.8,shL:.8,hpR:.7,hpL:.7,elR:1.4,elL:1.4,wrR:1.9,wrL:1.9,knR:1.1,knL:1.1,anR:1.5,anL:1.5};
// [a, b, shortest, longest] as a share of the resting length
const LK=[['H','N',.90,1],['shR','shL',1,1],['hpR','hpL',1,1],['H','hpR',1,1],['H','hpL',1,1],['N','shR',1,1],['N','shL',1,1],['shR','hpR',.86,1.03],['shL','hpL',.86,1.03],['shR','hpL',.86,1.03],['shL','hpR',.86,1.03],['N','HD',1,1],['shR','elR',1,1],['shL','elL',1,1],['elR','wrR',1,1],['elL','wrL',1,1],['hpR','knR',1,1],['hpL','knL',1,1],['knR','anR',1,1],['knL','anL',1,1]];
const REST={H:[0,.972,0],N:[0,1.550,-.01],HD:[0,1.673,-.03],shR:[.205,1.44,0],shL:[-.205,1.44,0],elR:[.40,1.24,0],elL:[-.40,1.24,0],wrR:[.60,1.05,0],wrL:[-.60,1.05,0],hpR:[.108,.972,0],hpL:[-.108,.972,0],knR:[.12,.527,0],knL:[-.12,.527,0],anR:[.12,.082,0],anL:[-.12,.082,0]};
const LEN=LK.map(([a,b])=>hypot(...REST[a].map((v,i)=>v-REST[b][i])));
// shortest distances that stop joints folding through each other
const GAP=[['HD','shR',.20],['HD','shL',.20],['shR','wrR',.17],['shL','wrL',.17],['hpR','anR',.27],['hpL','anL',.27],['knR','knL',.13],['anR','anL',.11],['N','knR',.36],['N','knL',.36],['H','wrR',.17],['H','wrL',.17],['H','HD',.52],['HD','wrR',.16],['HD','wrL',.16]];
JK.Crash=class{
  // o: W world, bike, fig, r (who), v speed, why, yaw, side, hit(x,z,rad,y), on(event,strength,point)
  constructor(o){Object.assign(this,o);const b=o.bike,r=o.r,wb=b.F.wb,F=b.F,tf=b.tf||F.rf,tr=b.tr||F.rr;this.t=0;this.quiet=0;this.over=false;this.settled=false;this.hint=r.hint;this.big=min(1,o.v/26);
    b.body.updateWorldMatrix(true,true);const M=b.body.matrixWorld,q=this.q=new T.Quaternion(),s=V(),p0=V();M.decompose(p0,q,s);const dx=r.x-b.root.position.x,dz=r.z-b.root.position.z;this.C=V(0,.55,0);this.p=this.C.clone().applyQuaternion(q).add(p0).add(V(dx,0,dz));
    const f=this.f=V(-sin(o.yaw),0,-cos(o.yaw)),sd=o.side,R=V(cos(o.yaw),0,-sin(o.yaw)),v=min(o.v,62),vy=clamp(r.vy||0,-9,9),w=o.why||'',veh=/bus|truck|car|scoot|rick|taxi|tractor|cow|buff|bike|police|van|micro/i.test(w)||o.soft,wall=/^Hit/.test(w)&&!veh;
    const fw=f.clone().multiplyScalar(v),bv=fw.clone(),rv=fw.clone();bv.y=rv.y=vy;const om=V(),rw=V(); // om and rw: spin about right, up, back
    if(veh){bv.multiplyScalar(-.10).addScaledVector(R,rn(-.10,.10)*v);bv.y=.8+v*.055;om.set(-2.2-v*.12,rn(-2.5,2.5),rn(-1.5,1.5));rv.multiplyScalar(.70);rv.y=min(5.6,1.8+v*.13);rw.set(-3-v*.09,rn(-1,1),rn(-1,1))}
    else if(wall){om.set(-.8,rn(-1,1),-sd*.8);rv.multiplyScalar(.90);rv.y=min(4.6,1.2+v*.085);rw.set(-2.6-v*.06,rn(-1.5,1.5),rn(-1,1))}
    else if(/bars/.test(w)){bv.y+=1.2;om.set(-4.6,rn(-.6,.6),rn(-.6,.6));rv.addScaledVector(f,1.6);rv.y+=2.4;rw.set(-4.4,0,rn(-.8,.8))}
    else if(/Looped/.test(w)){om.set(4.2,rn(-.5,.5),rn(-.8,.8));rv.multiplyScalar(.74);rv.y+=.9;rw.set(2.4,0,0)}
    else if(/slapper/.test(w)){om.set(-.6,sd*2.2,sd*5.4);rv.multiplyScalar(.95).addScaledVector(R,sd*2.2);rv.y+=3.5;rw.set(-2.6,sd*1.5,-sd*3)}
    else if(/badly|seat/.test(w)){om.set(clamp((r.flipV||0)*.5,-3.5,3.5)-.8,rn(-1,1),-sd*2.2);rv.addScaledVector(R,sd*rn(-1,1));rv.y=max(rv.y*-.25,.9);rw.set(-2.4,rn(-1,1),rn(-1.5,1.5))}
    else{om.set(0,-sd*rn(.7,1.7),-sd*3.4);rv.multiplyScalar(.97).addScaledVector(R,sd*.5);rv.y-=.2;rw.set(rn(-.4,.4),-sd*.6,-sd*2.4)}
    this.v=bv;this.w=om.applyQuaternion(q);this.steer=0;this.stV=0;this.ws=[v/tf,v/tr];this.c0=null;
    const g=F.grip,h=wb/2,sy=F.sy||0;this.wh=[[V(0,tf,-h),tf],[V(0,tr,h),tr]];
    this.pt=[[g[0]+.13,g[1],g[2]],[-g[0]-.13,g[1],g[2]],[.27,.36,.24],[-.27,.36,.24],[.12,.86+sy*.6,h+.24],[-.12,.86+sy*.6,h+.24],[.10,.88,-h-.05],[-.10,.88,-h-.05],[0,1.10,-h+.22],[.13,.97+sy,.02],[-.13,.97+sy,.02],[.24,.62,-.32],[-.24,.62,-.32],[.20,.17,.02],[-.20,.17,.02],[.25,.52,h]].map(a=>V(...a));
    this.im=[1/.27,1/.27,1/.105];
    // the rider, from exactly how he sat
    const J=b.jp,X={};this.x={};this.o_={};const at=k=>{const[a,s_]=k.length===3&&/[RL]$/.test(k)?[k.slice(0,2),k[2]==='R'?1:-1]:[k,0];return a==='H'?J.H:a==='N'?J.N:a==='HD'?J.HD:J[a][s_]};
    const cg=V();for(const k of P_){const a=at(k).clone().applyMatrix4(M).add(V(dx,0,dz));this.x[k]=a}{const d=V(),X=this.x,lk=(a,b_,lo,hi)=>{const A=X[a],B=X[b_];d.copy(B).sub(A);const L=d.length()||1e-6,t=L<lo?lo:L>hi?hi:0;if(!t)return;const k=(L-t)/L/(INV[a]+INV[b_]);A.addScaledVector(d,k*INV[a]);B.addScaledVector(d,-k*INV[b_])};for(let n=0;n<40;n++){LK.forEach(([a,b_,lo,hi],i)=>lk(a,b_,LEN[i]*lo,LEN[i]*hi));for(const[a,b_,m]of GAP)lk(a,b_,m,9)}}cg.copy(this.x.H).lerp(this.x.N,.5);const wR=rw.clone().applyAxisAngle(V(0,1,0),o.yaw);this.h=1/240;for(const k of P_){const a=this.x[k],u=V().crossVectors(wR,a.clone().sub(cg)).add(rv);this.o_[k]=a.clone().addScaledVector(u,-this.h)}
    this.ga=[V(0,1,0),V(0,1,0),V(0,1,0)];this.hq=new T.Quaternion();this.look();this.spin0=0;this.dr=0}
  shift(dx,dz){this.p.x-=dx;this.p.z-=dz;for(const k of P_){this.x[k].x-=dx;this.x[k].z-=dz;this.o_[k].x-=dx;this.o_[k].z-=dz}if(this.cam){this.cam.p.x-=dx;this.cam.p.z-=dz;this.cam.l.x-=dx;this.cam.l.z-=dz}if(this.sc){this.sc.x-=dx;this.sc.z-=dz}}
  // what the ground looks like near three places: nose, tail, rider
  look(){const W=this.W,a=[this.wh[0][0],this.wh[1][0]].map(c=>c.clone().sub(this.C).applyQuaternion(this.q).add(this.p));a.push(this.x.H);a.forEach((p,i)=>{const e=.35,y=JK.gnd(W,p.x,p.z,this.hint).y,gx=(JK.gnd(W,p.x+e,p.z,this.hint).y-y)/e,gz=(JK.gnd(W,p.x,p.z+e,this.hint).y-y)/e;this.ga[i].set(-clamp(gx,-3,3),1,-clamp(gz,-3,3)).normalize()});
    const tk=W.track,q=tk.nearest(this.p.x,this.p.z,this.hint);this.hint=q.i;this.s=q.s;this.off=q.off;const l=W.edge(q.s,q.off);this.lim=l==null?null:l;const c=tk.at(q.s);this.rx=c.rx;this.rz=c.rz;this.cx=c.x;this.cz=c.z;this.cy=c.y}
  wallAt(x,z,y,r,gy){if(this.lim!=null){const o=(x-this.cx)*this.rx+(z-this.cz)*this.rz;if(abs(o)>this.lim-r&&abs(o)<this.lim+.9&&y<gy+.92){const s=sign(o);return[-this.rx*s,-this.rz*s,min(.25,abs(o)-this.lim+r)]}}
    if(this.hit(x,z,r,y-gy)){let nx=0,nz=0;for(let i=0;i<8;i++){const a=i*PI/4,c=cos(a),s=sin(a);if(!this.hit(x+c*(r+.35),z+s*(r+.35),r*.5,y-gy)){nx+=c;nz+=s}}const l=hypot(nx,nz);if(l<.2){const u=hypot(this.v.x,this.v.z)||1;return[-this.v.x/u,-this.v.z/u,.05]}return[nx/l,nz/l,.05]}return null}
  step(dt){if(!(dt>0)||this.frozen)return;this.t+=dt;this.look();this.bikeStep(dt);this.manStep(dt);
    const sb=this.v.length()+this.w.length()*.3,H=this.x.H,h=this.o_.H,sr=H.distanceTo(h)/this.h;this.speed=this.v.length();this.rs=sr;this.quiet=sb<.55&&sr<.6?this.quiet+dt:0;if(this.t>1.2&&this.quiet>.45||this.t>7||this.t>3.5&&this.x.H.y<this.cy-26)this.settled=true}
  bikeStep(dt){const n=max(1,Math.ceil(dt/.0046)),h=dt/n,W=this.W,p=this.p,v=this.v,w=this.w,q=this.q,r=V(),u=V(),t=V(),a=V(),nl=V(),qi=new T.Quaternion(),im=this.im;
    // contact points in the world, with the height of the ground under each, looked up once
    const N=this.pt.length+2,gy=[],sf=[],wl=[];for(let i=0;i<N;i++){const c=i<2?this.wh[i][0]:this.pt[i-2];r.copy(c).sub(this.C).applyQuaternion(q).add(p);const g=JK.gnd(W,r.x,r.z,this.hint);gy.push([g.y,r.x,r.z]);sf.push(g.surf);const x=i<9?this.wallAt(r.x+v.x*dt,r.z+v.z*dt,r.y,i<2?.12:.05,g.y):null;if(x)wl.push([i,x])}
    let slide=0,sh=null,hit=0,hp=null,nc=0,spk=0;const iw=(x)=>{t.copy(x).applyQuaternion(qi.copy(q).invert());t.x*=im[0];t.y*=im[1];t.z*=im[2];return t.applyQuaternion(q)};
    const push=(nx,ny,nz,pen,mu,e,roll,i,wallC)=>{ // r: from the middle of the bike to the contact
      u.crossVectors(w,r).add(v);const vn=u.x*nx+u.y*ny+u.z*nz;a.set(r.y*nz-r.z*ny,r.z*nx-r.x*nz,r.x*ny-r.y*nx);const I1=iw(a).clone(),K=1+a.dot(I1);let j=0;if(vn<0){j=-(1+(vn<-1.2?e:0))*vn/K;v.x+=nx*j;v.y+=ny*j;v.z+=nz*j;w.addScaledVector(I1,j)}
      if(j>hit&&(i>1||wallC||j>2.2)){hit=j;hp=r.clone().add(p)}
      // drag along the surface; a rolling wheel only resists sideways
      let tx=u.x-nx*vn,ty=u.y-ny*vn,tz=u.z-nz*vn;if(roll){const k=(tx*roll.x+ty*roll.y+tz*roll.z)*.97;tx-=roll.x*k;ty-=roll.y*k;tz-=roll.z*k}const vt=hypot(tx,ty,tz);if(vt>1e-3&&(j>0||pen>0)){tx/=vt;ty/=vt;tz/=vt;a.set(r.y*tz-r.z*ty,r.z*tx-r.x*tz,r.x*ty-r.y*tx);const I2=iw(a).clone(),jt=min(vt/(1+a.dot(I2)),mu*(j+pen*3*G*h));v.x-=tx*jt;v.y-=ty*jt;v.z-=tz*jt;w.addScaledVector(I2,-jt)}
      if(pen>0){const c=min(pen,.25)*.28;p.x+=nx*c;p.y+=ny*c;p.z+=nz*c}return vt};
    for(let k=0;k<n;k++){v.y-=G*h;v.multiplyScalar(1-.02*h);p.addScaledVector(v,h);const wl_=w.length();if(wl_>1e-5){if(wl_>16)w.multiplyScalar(16/wl_);qi.setFromAxisAngle(a.copy(w).normalize(),min(wl_,16)*h);q.premultiply(qi).normalize()}nc=0;
      for(let i=0;i<N;i++){const nn=this.ga[(i<2?i:this.pt[i-2].z<0?0:1)];let roll=null;if(i<2){const[c,R]=this.wh[i];nl.copy(nn).applyQuaternion(qi.copy(q).invert());const ax=nl.x;nl.x=0;const L=nl.length();if(L<.12)nl.set(0,0,0);else nl.multiplyScalar(-R/L);nl.x=-sign(ax)*.05*(abs(ax)>.2?1:0);r.copy(c).add(nl).sub(this.C).applyQuaternion(q);if(L>.35){u.set(1,0,0).applyQuaternion(q);roll=V().crossVectors(u,nn).normalize()}}else r.copy(this.pt[i-2]).sub(this.C).applyQuaternion(q);
        const g=gy[i],X=r.x+p.x,Z=r.z+p.z,Y=r.y+p.y,gh=g[0]-(nn.x*(X-g[1])+nn.z*(Z-g[2]))/nn.y,pen=(gh-Y)*nn.y;if(pen<=0)continue;nc++;const H_=hard(sf[i]),vt=push(nn.x,nn.y,nn.z,pen,i<2?.85:H_?.56:.74,i<2?.22:.16,roll,i);
        if(i<2&&roll){u.crossVectors(w,r).add(v);this.ws[i]=-u.dot(roll)/this.wh[i][1]}if(i>1&&vt>1.8){slide=max(slide,vt);sh=[X,gh,Z,H_];if(H_&&vt>3.2&&FX&&!W.wet&&Math.random()<h*(18+vt*5.5)){FX.spark(V(X,gh,Z),v,1+(Math.random()*vt*.10|0),gh);spk=1}}}
      for(const[i,x]of wl){const c=i<2?this.wh[i][0]:this.pt[i-2];r.copy(c).sub(this.C).applyQuaternion(q);if(k===0||r.x*0===0&&k<2)push(x[0],0,x[1],k?0:x[2]*.6,.35,.22,null,i,1)}
      w.multiplyScalar(exp(-(nc>2?1.9:.22)*h));if(nc>2&&v.length()<.7){v.multiplyScalar(exp(-6*h));w.multiplyScalar(exp(-6*h))}}
    // the bars flop to one side
    const tg=clamp(-this.w.y*.2,-.5,.5)+(this.t>.4?.35*this.side:0);this.stV+=((tg-this.steer)*60-this.stV*7)*dt;this.steer=clamp(this.steer+this.stV*dt,-.55,.55);for(const i of[0,1])if(nc<1)this.ws[i]*=exp(-.25*dt);
    this.slide=slide;this.hardS=!!(sh&&sh[3]);if(hit>1.1&&this.t-(this.lh||-1)>.09){this.lh=this.t;const k=min(1,hit/9);this.on('hit',k,hp,this.hardS);if(FX&&hit>2.2){const n=min(9,1+hit*.8|0);for(let i=0;i<n;i++)FX.bit(hp,V(v.x*.6+rn(-2.5,2.5),rn(1,4.2),v.z*.6+rn(-2.5,2.5)),this.cols[Math.random()*this.cols.length|0],rn(.035,.13),JK.gnd(W,hp.x,hp.z,this.hint).y,rn(4,7))}}
    if(sh){const g=V(sh[0],sh[1],sh[2]);if((this.dr-=dt)<0&&slide>2.2){this.dr=sh[3]?.05:.035;this.on(sh[3]?'scrape':'dirt',min(1,slide/20),g);if(!sh[3]&&FX&&Math.random()<.6)FX.bit(g,V(v.x*.5+rn(-1.5,1.5),rn(1,3.4),v.z*.5+rn(-1.5,1.5)),Math.random()<.5?0x4a3a22:0x3f5a26,rn(.03,.075),sh[1],rn(1.2,2.4))}if(sh[3]&&slide>1.5){if(this.sc)this.on('mark',.5,this.sc,g);this.sc=g}else this.sc=null}else this.sc=null}
  manStep(dt){const X=this.x,O=this.o_,W=this.W,h=this.h;this.ac=(this.ac||0)+min(dt,.05);let n=Math.floor(this.ac/h);this.ac-=n*h;if(!n)return;
    const gy={},wl={};let hit=0,hp=null,nc=0,sl=0,sp=null;for(const k of P_){const a=X[k],g=JK.gnd(W,a.x,a.z,this.hint);gy[k]=[g.y,a.x,a.z,g.surf];if(k==='H'||k==='N'||k==='HD'||k==='knR'||k==='knL'){const o=O[k],w=this.wallAt(a.x+(a.x-o.x)*n,a.z+(a.z-o.z)*n,a.y,RAD[k],g.y);if(w)wl[k]=w}}
    const d=V(),nn=this.ga[2],up=V(),rt=V(),bk=V(),qi=this.q.clone().invert(),b=V();
    const link=(a,b_,lo,hi)=>{const A=X[a],B=X[b_];d.copy(B).sub(A);const L=d.length()||1e-6,t=L<lo?lo:L>hi?hi:0;if(!t)return;const wa=INV[a],wb=INV[b_],k=(L-t)/L/(wa+wb);A.addScaledVector(d,k*wa);B.addScaledVector(d,-k*wb)};
    for(let s=0;s<n;s++){
      for(const k of P_){const a=X[k],o=O[k],vx=(a.x-o.x)*.9995,vy=(a.y-o.y)*.9995,vz=(a.z-o.z)*.9995;o.copy(a);a.x+=vx;a.y+=vy-G*h*h;a.z+=vz}
      for(let it=0;it<5;it++){for(let i=0;i<LK.length;i++){const[a,b_,lo,hi]=LK[i],L=LEN[i];link(a,b_,L*lo,L*hi)}for(const[a,b_,m]of GAP)link(a,b_,m,9)}
      // knees bend forward, elbows back
      up.copy(X.N).sub(X.H).normalize();rt.copy(X.shR).sub(X.shL).add(b.copy(X.hpR).sub(X.hpL)).normalize();bk.crossVectors(rt,up).normalize();
      for(const S of['R','L']){const kn=X['kn'+S],e=X['el'+S];d.copy(X['hp'+S]).lerp(X['an'+S],.5);let z=b.copy(kn).sub(d).dot(bk);if(z>.0){kn.addScaledVector(bk,-z*.5);X['an'+S].addScaledVector(bk,z*.25)}z=b.copy(kn).sub(X['hp'+S]).dot(bk);if(z>.16)kn.addScaledVector(bk,-(z-.16)*.4);d.copy(X['sh'+S]).lerp(X['wr'+S],.5);z=b.copy(e).sub(d).dot(bk);if(z<0)e.addScaledVector(bk,-z*.35)}
      // the head cannot swing far
      d.copy(X.HD).sub(X.N).normalize();const c=d.dot(up);if(c<.55)X.HD.addScaledVector(up,(.55-c)*.05);
      nc=0;for(const k of P_){const a=X[k],g=gy[k],R=RAD[k],gh=g[0]-(nn.x*(a.x-g[1])+nn.z*(a.z-g[2]))/nn.y;const pen=(gh+R-a.y)*nn.y;if(pen>0){nc++;const o=O[k];let vx=a.x-o.x,vy=a.y-o.y,vz=a.z-o.z;const vn=vx*nn.x+vy*nn.y+vz*nn.z;const pc=min(pen,.05);a.x+=nn.x*pc;a.y+=nn.y*pc;a.z+=nn.z*pc;let tx=vx-nn.x*vn,ty=vy-nn.y*vn,tz=vz-nn.z*vn;const vt=hypot(tx,ty,tz),H_=hard(g[3]),mu=H_?.55:.72,f=vt>1e-9?max(0,1-mu*(G*h*h*min(4,15/max(4,this.nc||4))+max(0,-vn)*.55)/vt):0,vb=vn<0?-vn*(-vn/h>2?.18:0):0;o.x=a.x-tx*f-nn.x*vb;o.y=a.y-ty*f-nn.y*vb;o.z=a.z-tz*f-nn.z*vb;const iv=-vn/h;if(iv>hit&&/^(H|N|HD|sh|hp)/.test(k)){hit=iv;hp=a}if(vt/h>sl){sl=vt/h;sp=a;this.rh=H_}}
        const w=wl[k];if(w){const o=O[k],vn=(a.x-o.x)*w[0]+(a.z-o.z)*w[1];if(vn<0){a.x-=w[0]*vn*1.18;a.z-=w[1]*vn*1.18;if(-vn/h>hit){hit=-vn/h;hp=a}}if(s===0){a.x+=w[0]*w[2]*.5;a.z+=w[1]*w[2]*.5;O[k].x+=w[0]*w[2]*.5;O[k].z+=w[1]*w[2]*.5}}}
      this.nc=nc;
      // he does not pass through the bike
      if(this.t>.22)for(const k of['H','N','HD','knR','knL']){b.copy(X[k]).sub(this.p).applyQuaternion(qi).add(this.C);const ex=.24-abs(b.x),ey=b.y>.1&&b.y<.95?min(b.y-.1,.95-b.y):-1,ez=.95-abs(b.z);if(ex>0&&ey>0&&ez>0){d.set(0,0,0);if(ex<ey)d.x=sign(b.x)*ex;else d.y=(b.y>.5?1:-1)*ey;d.applyQuaternion(this.q).multiplyScalar(.10);X[k].add(d);O[k].addScaledVector(d,.93)}}}
    if(hit>2&&this.t-(this.lr||-1)>.13){this.lr=this.t;this.on('body',min(1,hit/11),hp,this.rh)}if(sl>2.5&&!this.rh&&(this.dm=(this.dm||0)-dt)<0){this.dm=.08;this.on('dirt',min(1,sl/16),sp)}}
  draw(b){ // the bike
    const q=this.q,r=b.root;r.quaternion.copy(q);r.position.copy(this.p).sub(this.C.clone().applyQuaternion(q));b.lean.rotation.z=0;b.pitch.position.set(0,0,0);b.pitch.rotation.x=0;b.body.position.set(0,0,0);b.body.rotation.x=0;b.fw.rotation.x-=this.ws[0]*1/60;b.rw.rotation.x-=this.ws[1]*1/60;b.fw.position.y=b.tf||b.F.rf;b.rw.position.y=b.tr||b.F.rr;if(b.fkU)b.fkU.value=0;b.steer.quaternion.setFromAxisAngle(b.axis,this.steer);b.curLean=0;this.man()}
  man(){const f=this.fig;if(!f||!f.body)return;const X=this.x,up=X.N.clone().sub(X.H).normalize(),rt=X.shR.clone().sub(X.shL).add(X.hpR.clone().sub(X.hpL)),bk=V().crossVectors(rt,up).normalize();rt.crossVectors(up,bk).normalize();const M=new T.Matrix4().makeBasis(rt,up,bk),g=f.g;g.visible=true;g.quaternion.setFromRotationMatrix(M);g.position.copy(X.H);g.scale.setScalar(1);const iq=g.quaternion.clone().invert(),L=k=>X[k].clone().sub(X.H).applyQuaternion(iq);
    const j={H:L('H'),N:L('N'),HD:L('HD')},hd=j.HD.clone().sub(j.N).normalize();for(const a of['sh','el','wr','hp','kn','an'])j[a]={1:L(a+'R'),'-1':L(a+'L')};j.to={};for(const s of[1,-1]){const sn=j.kn[s].clone().sub(j.an[s]).normalize(),fw=V(0,-.15,-1);fw.addScaledVector(sn,-fw.dot(sn)).normalize();j.to[s]=j.an[s].clone().addScaledVector(fw,.128).addScaledVector(sn,-.055)}
    const t=new T.Quaternion().setFromUnitVectors(V(0,1,0),hd.lerp(V(0,1,0),.25).normalize());this.hq.slerp(t,.5);j.hq=this.hq;f.rag(j)}
  manV(o){return o.copy(this.x.H).sub(this.o_.H).multiplyScalar(1/this.h)}
  chest(o){return o.copy(this.x.H).lerp(this.x.N,.6)}
};
}
