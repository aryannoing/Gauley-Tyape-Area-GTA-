// What makes each part of the road look like itself: the Terai plains, the hill highway and the Kathmandu Valley.
{
const T=THREE,{min,max,abs,floor,sqrt,sin,cos,PI,hypot,atan2}=Math,{clamp}=JK.util;
const st01=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/* stepped fields: drawn on the slope itself, one step every 2.3 m of height, so they show near and far and cost nothing */
JK.terrace=(m,far)=>{const o=m.onBeforeCompile,k=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=function(s,r){if(o)o.call(this,s,r);
  s.vertexShader='attribute float aT;varying vec3 vTr;varying float vTk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTr=position;vTk=aT;');
  s.fragmentShader='varying vec3 vTr;varying float vTk;\nfloat tH(float n){return fract(sin(n*12.9898)*43758.5453);}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(vTk>.02){float hs=vTr.y/${far?'7.5':'2.3'}+.35*sin(vTr.x*.021)+.35*sin(vTr.z*.017+1.);float w=fwidth(hs),id=floor(hs),f=hs-id,pl=floor(vTr.x/31.+vTr.z/47.+id*.37),q=tH(id*1.7+pl*7.3);
    vec3 cr=q<.30?vec3(.30,.44,.10):q<.52?vec3(.46,.52,.14):q<.70?vec3(.60,.50,.22):q<.84?vec3(.24,.36,.10):vec3(.40,.28,.16);float a=clamp(vTk*1.25,0.,1.)*(1.-smoothstep(.45,1.1,w));
    vec3 c0=diffuseColor.rgb;diffuseColor.rgb=mix(c0,cr*(.62+.75*dot(c0,vec3(.5,.9,.3))),a*.86);
    float ed=(1.-smoothstep(.17-w,.20+w,f));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.125,.07),ed*a*.88);float lip=smoothstep(.18,.24,f)*(1.-smoothstep(.24,.36,f));diffuseColor.rgb*=1.+lip*a*.28;}`)};
  m.customProgramCacheKey=()=>k+'ter'+(far?1:0);return m};
/* haze by zone: warm dust over the plains, clean blue air in the hills, grey-brown smog in the valley */
const TINT={plain:[1.07,1.0,.865],hill:[.90,.99,1.035],city:[1.04,.945,.845]};
JK.air=S=>{const R=JK.route,h=R.hill(S),c=R.city(S),p=max(0,1-h-c),o=[0,0,0];for(let i=0;i<3;i++)o[i]=TINT.plain[i]*p+TINT.hill[i]*h+TINT.city[i]*c;o.p=p;o.h=h;o.c=c;return o};
/* which side of the hill road has a built wall, and of what kind: 0 none (rock or earth), 1 stone masonry, 2 wire baskets */
JK.wallAt=(S,sd)=>{const n=JK.fbm(S/95+sd*13.7,4.4,2);return n<.40?0:JK.fbm(S/410+sd*3.1,9.2,1)>.30?1:2};
JK.railAt=(S,sd)=>JK.fbm(S/260+sd*5.3,2.2,1);

const MT={};
const gabion=(C)=>C.share('gabion',()=>{const t=C.tex(C.cv(256,256,(g,w,h)=>{g.fillStyle='#4b463e';g.fillRect(0,0,w,h);const r=JK.rng(5);for(let i=0;i<230;i++){const l=118+r()*85,x=r()*w,y=r()*h,s=9+r()*13;g.fillStyle=`rgb(${l},${l*.97},${l*.9})`;for(const[a,b]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){g.beginPath();g.ellipse(x+a,y+b,s,s*.72,r()*.01+i,0,7);g.fill()}}g.strokeStyle='rgba(205,212,216,.75)';g.lineWidth=1.5;for(let i=-16;i<32;i++)for(const d of[1,-1]){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+d*256,256);g.stroke()}g.strokeStyle='rgba(60,62,64,.9)';g.lineWidth=4;g.strokeRect(0,0,w,h)}),{an:4});return new T.MeshLambertMaterial({map:t,vertexColors:true})});

JK.biome=async C=>{
  const{g,sec,st,tr,hw,height,R,Q,root,share,Geo,mat4,addSolid,okP,placed,own,dist,RT,brk,town,det,slot,board,onLot,stop,river,GX,GZ,nearS,clearOf,house,B,tx}=C,kind=st.kind,low=Q===1,base=tr.base;
  const paint=new Geo(),stone=new Geo(),gab=new Geo(),tin=new Geo(),lamp=new Geo(),pool=new Geo();
  const yawOf=c=>atan2(-c.dx,-c.dz),at=(s,o)=>{const c=tr.at(s);return{x:c.x+c.rx*o,z:c.z+c.rz*o,y:c.y,c,yaw:yawOf(c)}},free=(x,z,r,m=2.4)=>{const q=tr.info(x,z);return(!q||q.d>hw+m+r)&&!river(x,z)&&!onLot(x,z,r)&&!nearS(x,z)&&hypot(x-stop.x,z-stop.z)>14+r&&clearOf(x,z,r)};
  // a set of boxes placed round one point: f(side, up, along, width, height, depth, colour, geometry)
  const kit=(x,y,z,yaw)=>{const c=cos(yaw),s=sin(yaw);return(a,h,b,w,H,d,k,G=paint,us=0,ry=0)=>G.box(mat4(x+a*c+b*s,y+h,z-a*s+b*c,yaw+ry),w,H,d,k,us)};
  const bar=(G,a,b,t,k)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=hypot(...d)||1,m=new T.Matrix4().compose(new T.Vector3(...a),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(d[0]/L,d[1]/L,d[2]/L)),new T.Vector3(1,1,1));G.box(m,t,L,t,k)};
  const slope=(G,p,u,v,k,uv)=>G.quad(p,[p[0]+u[0],p[1]+u[1],p[2]+u[2]],[p[0]+u[0]+v[0],p[1]+u[1]+v[1],p[2]+u[2]+v[2]],[p[0]+v[0],p[1]+v[1],p[2]+v[2]],uv,k);
  /* a wooden or bamboo shed with a tin or straw roof, open towards the road: tea, snacks, fruit */
  const shed=(s,sd,straw)=>{const o=sd*(hw+5.0),p=at(s,o);if(!free(p.x,p.z,2.6,2.2)||tr.bridge(s,5))return;const y=max(height(p.x,p.z),p.y-1.1),b=kit(p.x,y,p.z,p.yaw),w=3.6+R(),d=2.6,ps=straw?[.50,.38,.20]:[.36,.26,.17];
    b(0,-.5,0,d+.3,.62,w+.3,[.52,.44,.34]);for(const a of[-1,1])for(const e of[-1,0,1])b(a*d/2,.1,e*w/2*.96,.09,a*sd>0?2.15:2.5,.09,ps);
    b(sd*d/2*.96,.1,0,.05,2.1,w*.96,straw?[.58,.46,.27]:[.40,.31,.22]);b(-sd*(d/2-.35),.1,-.25,.55,.86,w*.62,[.45,.30,.17]);b(-sd*(d/2-.35),.96,-.25,.66,.05,w*.66,[.62,.60,.55]);
    for(let i=0;i<5;i++)b(-sd*(d/2-.35),1.0,-.25+(i-2)*.36,.18,.12+R()*.16,.2,[[.75,.45,.08],[.70,.10,.08],[.15,.35,.12],[.8,.72,.55],[.1,.25,.55]][floor(R()*5)]);b(-sd*(d/2+.75),.1,.2,.32,.42,w*.7,[.48,.34,.2]);
    // roof: low at the back, high towards the road
    const c=cos(p.yaw),q=sin(p.yaw),L=(a,h,e)=>[p.x+a*c+e*q,y+h,p.z-a*q+e*c],hi=-sd*(d/2+.75),lo=sd*(d/2+.35),W=w/2+.35,k=straw?[.66,.54,.30]:[[.62,.63,.64],[.50,.18,.12],[.22,.36,.46]][floor(R()*3)],G=straw?paint:tin;
    const P=[L(hi,2.75,-W),L(hi,2.75,W),L(lo,2.15,W),L(lo,2.15,-W)];G.quad(P[0],P[1],P[2],P[3],[0,0,w/1.2,1],k);G.quad(P[3],P[2],P[1],P[0],[0,0,w/1.2,1],k.map(v=>v*.6));if(straw)for(const e of[-W,W])bar(paint,L(hi,2.72,e),L(lo,2.12,e),.14,k.map(v=>v*.8));
    addSolid({x:p.x,z:p.z,w:d,d:w,yaw:p.yaw,t:'Hit a stall'});placed.push([p.x,p.z,2.9])};
  /* bus stop: a roof, a bench, a blue board */
  const busStop=(s,sd,city)=>{const o=sd*(hw+(city?3.0:3.9)),p=at(s,o);if(!free(p.x,p.z,1.2,city?.9:1.6)||tr.bridge(s,6))return false;const y=city?p.y+.02:max(height(p.x,p.z),p.y-.4),b=kit(p.x,y,p.z,p.yaw),W=5;
    b(0,-.6,0,1.7,.72,W+.4,[.62,.61,.58]);for(const e of[-1,1]){b(sd*.55,.1,e*W*.46,.1,2.5,.1,[.16,.28,.46]);b(-sd*.55,.1,e*W*.46,.1,2.6,.1,[.16,.28,.46])}b(sd*.6,.55,0,.05,1.5,W*.9,[.62,.72,.78]);b(sd*.30,.5,0,.42,.07,W*.8,[.62,.64,.66]);b(0,2.62,0,1.95,.13,W+.7,[.10,.30,.55]);b(-sd*.99,2.58,0,.05,.36,W+.5,[.92,.92,.90]);
    board(s-4.2,sd*(hw+(city?.95:1.9)),.95,.95,1.6,slot('bus',c=>{c.fillStyle='#124a9c';c.fillRect(0,0,256,128);c.fillStyle='#fff';c.textAlign='center';c.font='bold 52px "Mukta","Nirmala UI","Noto Sans Devanagari",sans-serif';c.fillText('बस',128,58,230);c.font='700 34px sans-serif';c.fillText('BUS STOP',128,106,230)}));
    addSolid({x:p.x,z:p.z,w:1.6,d:W,yaw:p.yaw,t:'Hit the bus stop'});placed.push([p.x,p.z,2.8]);return true};

  /* ================= the hills ================= */
  if(kind==='hill'){
    // stone and wire-basket walls that hold up the cut side of the road
    for(const sd of[-1,1])for(let i=tr.iA;i<tr.iB;i++){if(i%40===0)await brk();const s=tr.S[i],kd=JK.wallAt(s+base,sd);if(!kd||tr.bridge(s,4))continue;const p=at(s+1,sd*(hw+3.0)),c=p.c,up=height(c.x+c.rx*sd*(hw+8.5),c.z+c.rz*sd*(hw+8.5))-c.y;if(up<1.5||onLot(p.x,p.z,2)||nearS(p.x,p.z)||hypot(p.x-stop.x,p.z-stop.z)<15||!clearOf(p.x,p.z,.8))continue;
      const q=tr.info(p.x,p.z);if(q&&q.d<hw+2.4)continue;const e=JK.fbm((s+base)/23,sd*2+8,2),n=clamp(up*.62+e-.3,1,low?2.6:3.2),b=kit(p.x,p.y,p.z,p.yaw);
      if(kd===1){b(0,-1,0,.62,1+n,2.16,[1.05,1.0,.92],stone,2);b(-sd*.03,n,0,.74,.13,2.16,[.66,.65,.61]);if(i%3===0&&!low)b(-sd*.33,.55,0,.03,.10,.10,[.05,.05,.05])}
      else for(let k=0;k<Math.ceil(n);k++)b(sd*k*.42,k-(k?0:.9),0,1.0,k?1:1.9,2.12,[1,.98,.94],gab,0);
      if(i%4===0)addSolid({x:p.x,z:p.z,w:.9,d:8.4,yaw:p.yaw,t:'Hit the wall'})}
    // where the ground falls straight away below the road edge, a stone face carries the road
    for(const sd of[-1,1])for(let i=tr.iA;i<tr.iB;i++){if(i%40===0)await brk();const s=tr.S[i];if(tr.bridge(s,3))continue;const c=tr.at(s+1),o=sd*(hw+3.25),x=c.x+c.rx*o,z=c.z+c.rz*o,q=tr.info(x,z);if(q&&q.d<hw+2.9)continue;const dr=c.y-min(height(x+c.rx*sd*.5,z+c.rz*sd*.5),height(x+c.rx*sd*1.6,z+c.rz*sd*1.6));if(dr<1.3)continue;stone.box(mat4(x,c.y-dr-.8,z,yawOf(c)),.55,dr+.28,2.16,[.98,.94,.86],2)}
    // a warning before sharp bends
    let last=-999;for(let s=tr.lo+60;s<tr.hi-4;s+=4){const k=tr.K[floor(s/2)];if(abs(k)>1/30&&s-last>150){last=s;const a=s-58,left=k>0;if(a>tr.lo&&!tr.bridge(a,3))board(a,-(hw+1.5),.95,.95,1.55,slot('warn'+left,c=>{c.fillStyle='#f4f2ea';c.fillRect(0,0,256,128);c.fillStyle='#c4161c';c.beginPath();c.moveTo(128,4);c.lineTo(222,122);c.lineTo(34,122);c.closePath();c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(128,26);c.lineTo(196,112);c.lineTo(60,112);c.closePath();c.fill();c.strokeStyle='#111';c.lineWidth=11;c.lineCap='round';c.beginPath();const d=left?-1:1;c.moveTo(128-d*16,106);c.lineTo(128-d*16,80);c.quadraticCurveTo(128-d*16,60,128+d*14,60);c.stroke();c.fillStyle='#111';c.beginPath();c.moveTo(128+d*34,60);c.lineTo(128+d*12,46);c.lineTo(128+d*12,74);c.fill()}))}}
    // hillside hamlets: ochre and white houses with slate or tin roofs, up and down the slope
    {const HG=new Geo(),RG=new Geo(),clusters=(low?2:Q===2?4:7);for(let k=0;k<clusters;k++){await brk();const c=tr.at(tr.lo+R()*(tr.hi-tr.lo)),o=(R()<.5?-1:1)*(70+R()*(low?150:420)),cx=c.x+c.rx*o,cz=c.z+c.rz*o;for(let i=0,n=3+floor(R()*(low?4:8));i<n;i++){const x=cx+(R()-.5)*110,z=cz+(R()-.5)*80,q=tr.info(x,z);if(q&&q.d<hw+16||river(x,z)||!own(tr.near(x,z).s))continue;const h=height(x,z),sx=height(x+5,z)-h,sz=height(x,z+5)-h;if(hypot(sx,sz)>4||!clearOf(x,z,6)||onLot(x,z,6))continue;
        // long side along the slope
        const yaw=atan2(sx,sz)+(R()-.5)*.3,w=6.5+R()*3,d=4.4+R(),H=R()<.6?4.9:2.8,m=mat4(x,h-2.2,z,yaw),e=m.elements,L=(a,b,c_)=>[e[0]*a+e[8]*c_+x,h+b,e[2]*a+e[10]*c_+z],wall=[[.80,.47,.24],[.90,.87,.80],[.72,.38,.20],[.86,.74,.55]][floor(R()*4)],roof=[[.27,.28,.30],[.33,.33,.34],[.48,.20,.14],[.52,.55,.57]][floor(R()*4)];
        HG.box(m,w,H+2.2,d,wall);HG.box(mat4(x,h-2.2,z,yaw),w+.25,2.9,d+.25,[.46,.26,.15]);const W=w/2+.7,D=d/2+.8,rr=H+1.5;RG.quad(L(-W,H-.25,D),L(W,H-.25,D),L(W,rr,0),L(-W,rr,0),[0,0,1,1],roof);RG.quad(L(W,H-.25,-D),L(-W,H-.25,-D),L(-W,rr,0),L(W,rr,0),[0,0,1,1],roof);for(const s of[1,-1])HG.quad(L(s*w/2,H,s*d/2),L(s*w/2,H,-s*d/2),L(s*w/2,rr-.2,0),L(s*w/2,rr-.2,0),[0,0,1,1],wall);
        for(const s of[-1,1])for(let a=-1;a<2;a++)for(let f=0;f<(H>4?2:1);f++){if(f===0&&a===0){HG.box(mat4(x+e[8]*s*(d/2+.02),h+.1,z+e[10]*s*(d/2+.02),yaw),1,1.9,.06,[.16,.10,.06]);continue}const X=a*w*.3,Z=s*(d/2+.02),P=L(X,f*2.35+1.05,Z);HG.box(mat4(P[0],P[1],P[2],yaw),.8,.95,.07,[.20,.13,.08])}
        placed.push([x,z,5.5])}}
      const hm=HG.mesh(share('paint',()=>new T.MeshLambertMaterial({vertexColors:true})),{cast:Q>2}),rm=RG.mesh(share('roof2',()=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),{cast:Q>2});for(const m of[hm,rm])if(m)root.add(m)}
    /* the river, its stones, and a hanging footbridge now and then */
    {const wm=share('water',()=>new T.MeshStandardMaterial()),rw=share('riv',()=>{const m=wm.clone();m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'riv';m.normalMap=wm.normalMap?wm.normalMap.clone():null;if(m.normalMap){m.normalMap.repeat.set(1,1);m.normalMap.needsUpdate=true}m.normalScale=new T.Vector2(.34,.34);m.color=C.col(92,122,108);m.roughness=.24;m.metalness=.1;m.vertexColors=true;m.transparent=!low;m.userData.flow=1;JK.rivMat=m;return m});
      const near=RT.river?RT.rivers:[],mine=(x,z)=>own(tr.near(x-GX,z-GZ).s);let bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9;for(let i=tr.iA;i<=tr.iB;i+=8){bx0=min(bx0,tr.X[i]);bx1=max(bx1,tr.X[i]);bz0=min(bz0,tr.Z[i]);bz1=max(bz1,tr.Z[i])}bx0+=GX-950;bx1+=GX+950;bz0+=GZ-950;bz1+=GZ+950;
      near.forEach((V,vi)=>{const p=[],u=[],c=[],nn=[],ix=[];let n=0,prev=false;const P=V.P;for(let i=0;i<V.n;i++){const x=P[i*3],z=P[i*3+2];if(x<bx0||x>bx1||z<bz0||z>bz1||!(mine(x,z)||i+1<V.n&&mine(P[i*3+3],P[i*3+5])||i&&mine(P[i*3-3],P[i*3-1]))){prev=false;continue}
          const a=max(0,i-1),b=min(V.n-1,i+1),dx=P[b*3]-P[a*3],dz=P[b*3+2]-P[a*3+2],l=hypot(dx,dz)||1,rx=-dz/l,rz=dx/l,w=RT.rw(V,i)+1.6,fall=clamp((P[a*3+1]-P[b*3+1])/l*26,0,1);for(const k of[-1,-.72,0,.72,1]){p.push(x+rx*w*k-GX,P[i*3+1],z+rz*w*k-GZ);nn.push(0,1,0);u.push(k*w/14,i*24/14);const e=abs(k)>.9?1.25:1,f=1+fall*.55;c.push(.92*e*f,1.0*e*f,1.0*e*f)}if(prev){const q=(n-1)*5;for(let k=0;k<4;k++)ix.push(q+k,q+k+5,q+k+1,q+k+1,q+k+5,q+k+6)}prev=true;n++}
        if(!ix.length)return;const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(nn,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));G.setAttribute('color',new T.Float32BufferAttribute(c,3));G.setIndex(ix);
        // whichever way round it came out, the top must face up
        {const A=ix[0]*3,B_=ix[1]*3,D=ix[2]*3,ny=(p[B_+2]-p[A+2])*(p[D]-p[A])-(p[B_]-p[A])*(p[D+2]-p[A+2]);if(ny<0)for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];G.setIndex(ix)}
        const m=new T.Mesh(G,rw);m.receiveShadow=false;m.renderOrder=1;m.userData.river=1;root.add(m);
        // footbridge: every 5 km or so of river
        for(let i=40+vi*30;i<V.n-12;i+=205){const x=P[i*3],z=P[i*3+2];if(!mine(x,z))continue;const dx=P[i*3+3]-P[i*3-3],dz=P[i*3+5]-P[i*3-1],l=hypot(dx,dz)||1,rx=-dz/l,rz=dx/l,w=RT.rw(V,i)+16,E=[-1,1].map(s=>{const X=x+rx*w*s-GX,Z=z+rz*w*s-GZ,q=tr.info(X,Z);return{X,Z,h:height(X,Z),d:q?q.d:99}});if(E.some(e=>e.d<hw+4))continue;const y0=max(P[i*3+1]+7,E[0].h+.4),y1=max(P[i*3+1]+7,E[1].h+.4),yw=atan2(E[1].X-E[0].X,E[1].Z-E[0].Z),N=26,W=.62,sag=w*.055,pt=(t,o,up)=>[E[0].X+(E[1].X-E[0].X)*t+rz*0+cos(yw)*o,y0+(y1-y0)*t-sag*4*t*(1-t)+up,E[0].Z+(E[1].Z-E[0].Z)*t-sin(yw)*o];
          for(const[e,y]of[[E[0],y0],[E[1],y1]]){const k=kit(e.X,e.h,e.Z,yw);k(0,-2,0,2.6,y-e.h+2,2.6,[.62,.61,.58],stone,2);for(const s of[-1,1])k(s*.95,y-e.h,0,.34,3.4,.34,[.55,.58,.60]);k(0,y-e.h+3.2,0,2.3,.24,.3,[.55,.58,.60])}
          const fl=[[.05,.16,.55],[.85,.85,.82],[.70,.06,.08],[.08,.40,.16],[.85,.66,.08]];for(let j=0;j<N;j++){const a=j/N,b=(j+1)/N;{const p0=pt(a,-W,0),p1=pt(a,W,0),p2=pt(b,W,0),p3=pt(b,-W,0);paint.quad(p0,p1,p2,p3,[0,0,1,1],[.50,.50,.49]);paint.quad(p3,p2,p1,p0,[0,0,1,1],[.3,.3,.3])}
            for(const s of[-1,1]){const up=t=>1.15+2.1*(2*t-1)**4;bar(paint,pt(a,s*W*1.05,up(a)),pt(b,s*W*1.05,up(b)),.055,[.42,.43,.44]);bar(paint,pt(a,s*W*1.05,0),pt(a,s*W*1.05,up(a)),.028,[.45,.46,.47]);if(!low&&s>0){const q=pt(a+.5/N,s*W*1.08,up(a)-.05);for(let f=0;f<2;f++){const p0=pt(a+(f*.5+.06)/N,s*W*1.1,up(a)-.04),p1=pt(a+(f*.5+.42)/N,s*W*1.1,up(a)-.04),c_=fl[(j*2+f)%5],dn=.34;const A=[p0[0],p0[1]-dn,p0[2]],B2=[p1[0],p1[1]-dn,p1[2]];paint.quad(A,B2,p1,p0,[0,0,1,1],c_);paint.quad(p0,p1,B2,A,[0,0,1,1],c_)}}}}}
      })}
  }
  /* ================= the plains ================= */
  if(kind==='terai'){
    for(let s=tr.lo+30;s<tr.hi-20;s+=low?260:150){await brk();const S=s+base;if(R()<.30+.55*min(1,RT.town(S)*1.3))shed(s+R()*60,R()<.5?-1:1,R()<.45)}
    // straw stacks and small ponds among the fields
    const SG=share('stack',()=>{const P=[[0,3.1],[.25,2.7],[.95,1.9],[1.45,1.1],[1.55,.55],[1.35,0]].map(a=>new T.Vector2(...a));return{g:new T.LatheGeometry(P.reverse(),10),m:new T.MeshLambertMaterial({color:C.col(196,166,96)})}}),L=[];
    for(let i=0,n=(low?5:16);i<n;i++){const c=tr.at(tr.lo+R()*(tr.hi-tr.lo)),o=(R()<.5?-1:1)*(hw+14+R()**1.4*(low?60:150)),x=c.x+c.rx*o,z=c.z+c.rz*o;if(C.areaAt(x,z)!=='farmland'&&R()<.8||!free(x,z,2.4,6))continue;L.push([x,height(x,z)-.1,z,.8+R()*.7]);placed.push([x,z,2])}
    if(L.length){const im=new T.InstancedMesh(SG.g,SG.m,L.length),m=new T.Matrix4();L.forEach((a,i)=>im.setMatrixAt(i,m.compose(new T.Vector3(a[0],a[1],a[2]),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),i),new T.Vector3(a[3],a[3]*(1+.2*sin(i*3)),a[3]))));im.userData.keepGeo=1;im.castShadow=Q>1;im.receiveShadow=true;root.add(im)}
    // brick kilns: a tall chimney over a long low kiln, a true sight of the eastern plains
    if(!det&&g.k%11===5){const s=(tr.lo+tr.hi)/2,sd=R()<.5?-1:1,p=at(s,sd*(150+R()*120));if(free(p.x,p.z,26,30)){const y=height(p.x,p.z),b=kit(p.x,y,p.z,p.yaw+.3);b(0,-1,0,15,4.2,44,[.60,.30,.19]);b(0,3.2,0,11,1.0,40,[.52,.26,.17]);for(let i=0;i<9;i++){const r=2.5-i*.19;b(0,3+i*3.6,0,r,3.7,r,i%2?[.66,.32,.21]:[.60,.29,.19]);b(0,3+i*3.6,0,r,3.7,r,i%2?[.66,.32,.21]:[.60,.29,.19],paint,0,PI/4)}for(let i=0;i<(low?4:14);i++)b((R()<.5?-1:1)*(12+R()*12),0,(R()-.5)*50,2.2,1.5,5,[.62,.28,.17]);placed.push([p.x,p.z,26])}}
    if(!det&&town>.3||g.k%7===2)busStop(tr.lo+(tr.hi-tr.lo)*.35,-1,false);
  }
  if(kind==='hill'&&(town>.3||g.k%9===4))busStop(tr.lo+(tr.hi-tr.lo)*.3,-1,false);
  /* ================= the valley ================= */
  if(kind==='city'){
    // footpath lamps, a second run of poles with thick bundles of cable, bus stops, crossings, rooftop boards
    const W=[],pc=[.48,.46,.43];let pv=null;for(let s=tr.lo+14;s<tr.hi;s+=low?38:29){await brk();const p=at(s,hw+1.9);if(tr.bridge(s,4)||onLot(p.x,p.z,1)||nearS(p.x,p.z)){pv=null;continue}const b=kit(p.x,p.y,p.z,p.yaw);b(0,-.6,0,.26,8.6,.26,pc);b(0,7.3,0,1.5,.1,.1,pc);b(-1.1,7.75,0,2.2,.07,.07,[.5,.52,.54]);b(-2.1,7.66,0,.62,.07,.22,[1,1,1],lamp);{const r=7.5,X=p.x-2.1*cos(p.yaw),Z=p.z+2.1*sin(p.yaw),H=(a,e)=>{const q=tr.info(X+a,Z+e);return(q&&q.d<hw?q.y+.05*(1-q.d/hw)+.03:p.y+.13)};pool.quad([X-r,H(-r,r),Z+r],[X+r,H(r,r),Z+r],[X+r,H(r,-r),Z-r],[X-r,H(-r,-r),Z-r],[0,0,1,1]);const c=tr.at(s),f=1.1;for(const[ax,az]of[[c.rx,c.rz]])pool.quad([X-ax*f,p.y+6.55,Z-az*f],[X+ax*f,p.y+6.55,Z+az*f],[X+ax*f,p.y+8.75,Z+az*f],[X-ax*f,p.y+8.75,Z-az*f],[0,0,1,1],[1.5,1.5,1.5])}if(R()<.3){b(.3,5.1,0,.5,.8,.6,[.42,.45,.46])}else if(R()<.5)for(let i=0;i<3;i++){const r=.34+.08*i;b(0,5.5+i*.05,0,.05,r*2,r*1.9,[.03,.03,.035])}
      addSolid({x:p.x,z:p.z,r:.2,t:'Hit a pole'});const n=low?4:9,pts=[];for(let i=0;i<n;i++)pts.push([p.x+(i%3-1)*.14,p.y+5.35+i*.21+(i%2)*.06,p.z]);if(pv)pts.forEach((a,k)=>{const b_=pv[k],sg=.55+((k*7)%5)*.16;for(let m=0;m<5;m++){const f=m/5,f2=(m+1)/5,h=t=>[b_[0]+(a[0]-b_[0])*t,b_[1]+(a[1]-b_[1])*t-sg*4*t*(1-t),b_[2]+(a[2]-b_[2])*t];W.push(...h(f),...h(f2))}});
      // and across the street to the other poles
      if(!low&&R()<.35){const q=at(s+6,-(hw+3.1));for(let k=0;k<2;k++)for(let m=0;m<6;m++){const h=t=>[p.x+(q.x-p.x)*t,p.y+6.3+k*.3-1.0*4*t*(1-t),p.z+(q.z-p.z)*t];W.push(...h(m/6),...h((m+1)/6))}}pv=pts}
    if(W.length){const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(W,3));root.add(new T.LineSegments(G,share('wire',()=>new T.LineBasicMaterial({color:0x1c1c1e}))))}
    for(const[f,sd]of[[.28,-1],[.72,1]])for(let k=0;k<12;k++)if(busStop(tr.lo+(tr.hi-tr.lo)*f+k*7,sd,true))break;
    for(let s=tr.lo+90;s<tr.hi-30;s+=330){if(tr.bridge(s,8)||abs(tr.K[floor(s/2)]||0)>.01)continue;const c=tr.at(s);for(let o=-hw+.8;o<hw-.5;o+=1.15){const P=(a,b)=>{const q=tr.at(s+b);return[q.x+q.rx*a,q.y+.05*(1-abs(a)/hw)+.022,q.z+q.rz*a]};paint.quad(P(o,0),P(o+.58,0),P(o+.58,3),P(o,3),[0,0,1,1],[.80,.79,.74])}}
  }
  for(const[G,m,o]of[[paint,share('paint',()=>new T.MeshLambertMaterial({vertexColors:true})),{cast:Q>1}],[stone,share('b_stone'),{cast:Q>1}],[gab,gab.p.length?gabion(C):null,{cast:Q>1}],[tin,share('b_tin'),{cast:Q>1}],[lamp,share('lamp',()=>new T.MeshBasicMaterial({color:0xcccabd})),{}],[pool,share('pool',()=>{const m=new T.MeshBasicMaterial({map:C.tex(C.cv(128,128,(g,w,h)=>{const q=g.createRadialGradient(64,64,1,64,64,63);q.addColorStop(0,'rgb(255,214,150)');q.addColorStop(.25,'rgb(150,112,66)');q.addColorStop(.6,'rgb(46,32,17)');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,h)}),{clamp:1}),vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});m.visible=false;return m}),{recv:false}]]){if(!G.p.length)continue;const q=G.mesh(m,o);if(q)root.add(q);await brk()}
};
}
