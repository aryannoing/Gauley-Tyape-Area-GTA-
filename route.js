// The whole road from Dhanusmod in Chandragadhi, Jhapa to Boudha: real shape and distance (OpenStreetMap), real heights (SRTM).
// "Route frame": metres, x east, -z north. Everything else asks this file where the road and the land are.
{
const {min,max,abs,floor,sqrt,sin,cos,hypot,atan2}=Math,{clamp}=JK.util,D=JK.routeData,st=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const raw=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
const R=JK.route={places:D.pl.map(p=>({S:p[0]*1000,en:p[1],np:p[2],k:p[3]}))};
/* ---------- the road, one point every 2 m ---------- */
{const n=D.n,d=raw(D.p,Int16Array),h=raw(D.py,Uint16Array),x=new Float64Array(n),z=new Float64Array(n),y=new Float64Array(n);x[0]=D.o[0];z[0]=D.o[2];y[0]=h[0]/10;for(let i=1;i<n;i++){x[i]=x[i-1]+d[i*2-2]/10;z[i]=z[i-1]+d[i*2-1]/10;y[i]=h[i]/10}
  // smooth curve through the map's points (centripetal), then even steps
  const fx=[],fy=[],fz=[],T=(i,j)=>Math.pow(max(1e-3,hypot(x[j]-x[i],z[j]-z[i])),.5);for(let i=0;i<n-1;i++){const a=max(0,i-1),b=i,c=i+1,e=min(n-1,i+2),t1=max(.03,a===b?1:T(a,b)),t2=max(.03,T(b,c)),t3=max(.03,c===e?1:T(c,e)),L=hypot(x[c]-x[b],z[c]-z[b]),m=clamp(Math.ceil(L/6),1,60);const tan=(v)=>{const v0=a===b?2*v[b]-v[c]:v[a],v3=c===e?2*v[c]-v[b]:v[e];let m1=(v[b]-v0)/t1-(v[c]-v0)/(t1+t2)+(v[c]-v[b])/t2,m2=(v[c]-v[b])/t2-(v3-v[b])/(t2+t3)+(v3-v[c])/t3;return[m1*t2,m2*t2]};const mx=tan(x),mz=tan(z);for(let k=0;k<m;k++){const t=k/m,t2_=t*t,t3_=t2_*t,q=(v,m)=>(2*t3_-3*t2_+1)*v[b]+(t3_-2*t2_+t)*m[0]+(-2*t3_+3*t2_)*v[c]+(t3_-t2_)*m[1];fx.push(q(x,mx));fz.push(q(z,mz));fy.push(y[b]+(y[c]-y[b])*t)}}fx.push(x[n-1]);fy.push(y[n-1]);fz.push(z[n-1]);
  const X=[],Y=[],Z=[];let acc=0,nx=0;for(let i=0;i<fx.length-1;i++){const L=hypot(fx[i+1]-fx[i],fz[i+1]-fz[i]);while(nx<acc+L){const f=(nx-acc)/L;X.push(fx[i]+(fx[i+1]-fx[i])*f);Y.push(fy[i]+(fy[i+1]-fy[i])*f);Z.push(fz[i]+(fz[i+1]-fz[i])*f);nx+=2}acc+=L}
  const N=R.n=X.length;R.X=Float64Array.from(X);R.Y=Float64Array.from(Y);R.Z=Float64Array.from(Z);const sm=(a,k)=>{for(let r=0;r<k;r++){let p=a[0];for(let i=1;i<N-1;i++){const c=a[i];a[i]=c*.5+(p+a[i+1])*.25;p=c}}};sm(R.Y,14);sm(R.X,3);sm(R.Z,3);
  R.S=new Float64Array(N);R.first=R.S[0]=D.s0||0;for(let i=1;i<N;i++)R.S[i]=R.S[i-1]+hypot(R.X[i]-R.X[i-1],R.Z[i]-R.Z[i-1]);R.total=R.S[N-1];R.K=new Float32Array(N);for(let i=3;i<N-3;i++){const a=atan2(R.X[i]-R.X[i-3],R.Z[i]-R.Z[i-3]),b=atan2(R.X[i+3]-R.X[i],R.Z[i+3]-R.Z[i]);R.K[i]=atan2(sin(b-a),cos(b-a))/(R.S[i+3]-R.S[i])}}
R.idx=S=>{let a=0,b=R.n-1;while(b-a>1){const m=(a+b)>>1;if(R.S[m]<=S)a=m;else b=m}return a};
R.at=S=>{const i=min(R.n-2,R.idx(clamp(S,R.first,R.total))),f=clamp((S-R.S[i])/(R.S[i+1]-R.S[i]),0,1);return{x:R.X[i]+(R.X[i+1]-R.X[i])*f,y:R.Y[i]+(R.Y[i+1]-R.Y[i])*f,z:R.Z[i]+(R.Z[i+1]-R.Z[i])*f,i}};
/* ---------- the 8 surveyed pieces, placed where they really are ---------- */
{for(const q of D.sec){const s=JK.sections[q[0]-1],near=(px,pz)=>{let b=1e18,bi=0;for(let i=0;i<R.n;i+=1){const d=(R.X[i]-px)**2+(R.Z[i]-pz)**2;if(d<b){b=d;bi=i}}return bi},r=s.road,n=r.length;const a=near(r[0]+q[1],r[2]+q[2]),b=near(r[n-3]+q[1],r[n-1]+q[2]);s.ox=q[1];s.oz=q[2];s.dy=q[3];s.A=R.S[a];s.B=R.S[b];s.S0=s.A+max(s.start,20);s.S1=min(s.S0+s.length,s.B-40);
  // bridges and other marks were measured along the piece's own road
  s.gbr=s.bridges.map(v=>[s.A+v[0]*(s.B-s.A)/q[4],s.A+v[1]*(s.B-s.A)/q[4],v[2]])}}
R.bridges=[...JK.sections.flatMap(s=>s.gbr),...D.br.filter(b=>!JK.sections.some(s=>b[1]>s.A-30&&b[0]<s.B+30))].sort((a,b)=>a[0]-b[0]);
/* ---------- what kind of country it is ---------- */
R.hill=S=>st(274500,280000,S)*(1-st(436000,440000,S));R.city=S=>st(437500,441000,S);
{const F=[[25200,27400],[29000,30600],[33800,41500],[60500,62800],[66800,69000],[72000,79600],[86800,90000],[152500,155500],[160500,164800],[190000,194500],[203000,206500],[219500,225500],[233500,242500],[248600,262000],[269500,285000],[288500,295500]];R.forest=S=>{let f=0;for(const[a,b]of F)f=max(f,st(a-300,a+300,S)*(1-st(b-300,b+300,S)));if(S>296000&&S<436000){const n=JK.fbm?JK.fbm(S/2600+3,7.7,3):.5;f=max(f,clamp((n-.36)*4.5,0,1)*(S>307000&&S<342000?1:.7))}return f}}
R.town=S=>{let t=.05;for(const p of R.places){const d=abs(S-p.S),r=[0,520,1250,2300][p.k];if(d<r*1.4)t=max(t,[0,.55,.8,.95][p.k]*(1-st(r*.45,r*1.4,d)))}return max(t,R.city(S)*.93)};
R.lanes=S=>S>439200?[12.5,4,1.3]:S>88800&&S<95300?[14,4,1.3]:S>276500&&S<425600?[5.58,1,1.3]:[7,2,1.6];
R.name=S=>{let b=null,bd=1e9;for(const p of R.places){const d=abs(S-p.S)/[1,1,1.35,1.6][p.k];if(d<bd){bd=d;b=p}}const s=JK.sections.find(s=>S>s.A&&S<s.B);return s?{en:s.name.replace(/ to .*|, .*/,''),np:s.np}:bd<2600?b:S<17500?{en:'Bhadrapur Road',np:'भद्रपुर सडक'}:S>276000&&S<425000?{en:'BP Highway',np:'बीपी राजमार्ग'}:S>=425000?{en:'Araniko Highway',np:'अरनिको राजमार्ग'}:{en:'Mahendra Highway',np:'महेन्द्र राजमार्ग'}};
/* ---------- stretches that load one after another ---------- */
{const segs=R.segs=[],add=(a,b,sec)=>segs.push({k:segs.length,a,b,sec});let p=R.first;for(const s of JK.sections){const n=max(1,Math.round((s.A-p)/1150));for(let i=0;i<n;i++)add(p+(s.A-p)*i/n,p+(s.A-p)*(i+1)/n,0);add(s.A,s.B,s.id);p=s.B}if(R.total-p>30)segs[segs.length-1].b=R.total;
  for(const g of segs){const m=R.at((g.a+g.b)/2);g.ox=Math.round(m.x/48)*48;g.oz=Math.round(m.z/48)*48}}
R.seg=S=>{let a=0,b=R.segs.length-1;while(a<b){const m=(a+b)>>1;if(R.segs[m].b<=S)a=m+1;else b=m}return R.segs[a]};
/* ---------- the land: real heights, joined smoothly to the road ---------- */
const grid=(b,gy,gx,fill)=>{const a=raw(b,Int32Array),M=new Map(),K=(i,j)=>(i+40000)*100000+j+0;for(let i=0;i<a.length;i+=3)M.set(K(a[i],a[i+1]),a[i+2]);let edge=[...M.keys()];for(let r=0;r<fill;r++){const nx=new Map();for(const k of edge)for(const d of[1,-1,100000,-100000]){const q=k+d;if(!M.has(q)){const c=nx.get(q)||[0,0];c[0]+=M.get(k);c[1]++;nx.set(q,c)}}edge=[];for(const[q,c]of nx){M.set(q,c[0]/c[1]);edge.push(q)}}return(la,lo)=>{const u=la/gy,v=lo/gx,i=floor(u),j=floor(v),f=u-i,g=v-j,k=K(i,j),h0=M.get(k),h1=M.get(k+100000),h2=M.get(k+1),h3=M.get(k+100001);if(h0==null||h1==null||h2==null||h3==null)return null;const s=t=>t*t*(3-2*t)*.5+t*.5,F=s(f),Gg=s(g);return(h0*(1-F)+h1*F)*(1-Gg)+(h2*(1-F)+h3*F)*Gg}};
const Hh=grid(D.h,.00135,.0015,15),Hf=grid(D.f,.0045,.005,6);
const secAt=(x,z)=>{for(const s of JK.sections){const G=s.grid,u=(x-s.ox-G.x0)/G.g,v=(z-s.oz-G.z0)/G.g;if(u>0&&v>0&&u<G.nx-1.01&&v<G.nz-1.01){const a=floor(u),b=floor(v),f=u-a,g=v-b,i=b*G.nx+a,h=G.h,e=min(u,v,G.nx-1-u,G.nz-1-v)*G.g;return{h:(h[i]*(1-f)+h[i+1]*f)*(1-g)+(h[i+G.nx]*(1-f)+h[i+G.nx+1]*f)*g+s.dy,w:st(0,170,e)}}}return null};
const rawH=(x,z,S)=>{const la=D.la0-z/D.kz,lo=D.lo0+x/D.kx,w=st(275000,279000,S);let a=w>0?Hh(la,lo):null,b=w<1?Hf(la,lo):null;if(a==null&&b==null)a=Hh(la,lo)??Hf(la,lo);let h=a==null&&b==null?null:a==null?b:b==null?a:a*w+b*(1-w);const s=secAt(x,z);if(s)h=h==null?s.h:h+(s.h-h)*s.w;return h};
const BK=new Map(),STEP=20,bk=(i,j)=>(i+4000)*10000+j+4000;{const m=floor(R.n/STEP);R.res=new Float32Array(m+1).fill(NaN);for(let k=0;k<=m;k++){const i=min(R.n-1,k*STEP),q=bk(floor(R.X[i]/240),floor(R.Z[i]/240));(BK.get(q)||BK.set(q,[]).get(q)).push(k)}}
const res=k=>{let v=R.res[k];if(v!==v){const i=min(R.n-1,k*STEP),h=rawH(R.X[i],R.Z[i],R.S[i]);v=R.res[k]=h==null?0:R.Y[i]-h}return v};
/* ---------- rivers: where the water is, how wide, how high ---------- */
const RB=new Map();R.rivers=(JK.riverData||[]).map(([name,w,f,b],k)=>{const d=raw(b,Int16Array),n=d.length/3+1,P=new Float32Array(n*3);let a=f.slice();P.set(a.map(v=>v/2));for(let i=1;i<n;i++){for(let j=0;j<3;j++){a[j]+=d[i*3-3+j];P[i*3+j]=a[j]/2}}for(let i=0;i<n-1;i++){const q=bk(floor(P[i*3]/240),floor(P[i*3+2]/240));(RB.get(q)||RB.set(q,[]).get(q)).push(k,i)}return{name,w,P,n}});
// nearest river within about 240 m: d from its middle, half its width here, water level
R.river=(x,z)=>{const a=floor(x/240),b=floor(z/240);let bd=1e18,r=null;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=RB.get(bk(a+i,b+j));if(l)for(let m=0;m<l.length;m+=2){const P=R.rivers[l[m]].P,q=l[m+1]*3,dx=P[q+3]-P[q],dz=P[q+5]-P[q+2],t=clamp(((x-P[q])*dx+(z-P[q+2])*dz)/(dx*dx+dz*dz||1),0,1),d=(P[q]+dx*t-x)**2+(P[q+2]+dz*t-z)**2;if(d<bd){bd=d;r=[l[m],l[m+1],t]}}}
  if(!r)return null;const V=R.rivers[r[0]],q=r[1]*3;return{d:sqrt(bd),y:V.P[q+1]+(V.P[q+4]-V.P[q+1])*r[2],w:R.rw(V,r[1]+r[2]),V,i:r[1]}};
R.rw=(V,i)=>V.w*.5*(.78+.44*(JK.fbm?JK.fbm(i/9+V.w,2.2,2)*1.33:.5))*min(1,(i+2)/12,(V.n+1-i)/12);
const carve=(x,z,h,S)=>{o.rv=null;if(S<279000||S>406500)return h;const v=R.river(x,z);if(!v)return h;const e=v.d-v.w;if(e>70)return h;o.rv=v;if(e<0)return v.y-.5-1.3*clamp(-e/6,0,1);const t=clamp(e/60,0,1),s=t*t*(3-2*t),bar=v.y+.25+e*.05;return max(bar,bar+(h-bar)*s)};
const o={h:0,d:0,S:0,rv:null};
// height of the land, distance to the nearest piece of road, and how far along that piece is
R.land=(x,z)=>{const a=floor(x/240),b=floor(z/240);let bd=1e18,bk_=-1,w=0,r=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=BK.get(bk(a+i,b+j));if(l)for(const k of l){const q=min(R.n-1,k*STEP),d=(R.X[q]-x)**2+(R.Z[q]-z)**2;if(d<bd){bd=d;bk_=k}if(d<62500){const e=1/((d+500)*(d+500));w+=e;r+=e*res(k)}}}
  if(bk_<0)for(let s=2;s<8&&bk_<0;s++)for(let i=-s;i<=s;i++)for(let j=-s;j<=s;j++){if(max(abs(i),abs(j))!==s)continue;const l=BK.get(bk(a+i,b+j));if(l)for(const k of l){const q=min(R.n-1,k*STEP),d=(R.X[q]-x)**2+(R.Z[q]-z)**2;if(d<bd){bd=d;bk_=k}}}
  o.d=sqrt(bd);o.S=bk_<0?R.first:R.S[min(R.n-1,bk_*STEP)];const h=rawH(x,z,o.S);if(h==null){o.h=bk_<0?0:R.Y[min(R.n-1,bk_*STEP)];return o}o.h=carve(x,z,h+(w>0?r/w*(1-st(70,245,o.d)):0),o.S);return o};
}
