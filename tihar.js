// Tihar, the festival of lights: fairy lights, diyo, rangoli and sayapatri garlands on the house fronts, lanterns and
// fireworks far off. Lights are drawn as tiny glowing cards, one draw for each piece of road, and only look bright:
// none of them is a real light source.
{
const T=THREE,{min,max,abs,floor,sqrt,sin,cos,PI,hypot}=Math,{clamp,damp}=JK.util;
const U={uT:{value:0},uPx:{value:.0016},uHdr:{value:4},uFog:{value:150},uOn:{value:1}};
/* ---------- glowing cards: 0 bulb, 1 flame, 2 tungsten bulb, 3 sky lantern, 4 firework ---------- */
let quad;const Q4=()=>quad||(quad=new T.PlaneGeometry(2,2));
const glowM=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec3 iP,iC;attribute vec4 iK;uniform float uT,uPx;varying vec2 vU;varying vec3 vC;varying float vD,vY,vB;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){vU=position.xy;vC=iC;vY=iK.y;vec3 p=iP;float s=iK.z,b=1.;
if(iK.y<.5){float m=iK.w;b=m<.5?.92+.08*sin(uT*3.+iK.x*40.):m<1.5?.28+.72*smoothstep(-.3,.5,sin(uT*2.4-iK.x*6.2832)):.35+.65*smoothstep(-.2,.3,sin(uT*1.5+step(.5,fract(iK.x*.5))*3.1416));}
else if(iK.y<1.5){float a=uT*9.+iK.x*50.;b=.80+.13*sin(a)+.10*sin(a*1.73+2.)+.07*sin(a*3.1);s*=.93+.09*sin(a*1.3);p.x+=.004*sin(a*.7);}
else if(iK.y<2.5)b=.97+.03*sin(uT*17.);
else if(iK.y<3.5){p.y=24.+mod(iP.y+uT*(1.1+iK.x),250.);p.x+=sin(uT*.07+iK.x*30.)*22.;b=(.75+.25*sin(uT*2.+iK.x*60.))*smoothstep(24.,50.,p.y)*(1.-smoothstep(200.,270.,p.y));}
else{float T0=5.5,c=uT+iK.x*T0*3.,n=floor(c/T0),t=fract(c/T0)*T0/1.9,i=float(gl_InstanceID);vec3 o=iP+vec3((h1(n+iK.x*9.)-.5)*420.,h1(n*1.7+iK.x)*90.,0.);float a=h1(i)*6.2832,z=h1(i+7.3)*2.-1.,r=sqrt(1.-z*z),R=46.+34.*h1(n*3.1+iK.x);p=o+vec3(r*cos(a),z,r*sin(a))*R*(1.-exp(-2.6*t))*(.86+.14*h1(i+3.));p.y-=t*t*13.;b=t<1.?(1.-t)*(1.-t)*1.9:0.;float q=h1(n*5.3+iK.x*3.);vC=q<.25?vec3(1.,.72,.25):q<.5?vec3(.35,1.,.45):q<.75?vec3(1.,.25,.35):vec3(.45,.6,1.);s*=1.-.4*t;}
vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;float z=max(s,vD*uPx);float k=s/z;vB=b*mix(k*k,1.,.42);vec2 q=position.xy;if(iK.y>.5&&iK.y<1.5)q=vec2(q.x*.62,q.y*1.25+.55);else if(iK.y>2.5&&iK.y<3.5)q.y*=1.25;mv.xy+=q*z;gl_Position=projectionMatrix*mv;if(b<.002)gl_Position=vec4(2.,2.,2.,1.);}`,
fragmentShader:`uniform float uHdr,uFog,uOn;varying vec2 vU;varying vec3 vC;varying float vD,vY,vB;void main(){float d=length(vU),e;vec3 c;
if(vY<.5||vY>1.5&&vY<2.5){e=smoothstep(.46,.20,d)+exp(-d*d*4.5)*.26*(1.-smoothstep(.8,1.,d));c=mix(vC,vec3(1.),smoothstep(.20,.0,d)*.30);}
else if(vY<1.5){float y=vU.y*.5+.5,w=.52*pow(max(0.,y*(1.-y)*(1.35-y)*3.2),.6);e=smoothstep(w,w*.35,abs(vU.x))*step(.02,y)+exp(-d*d*4.)*.12*(1.-smoothstep(.8,1.,d));c=mix(vec3(1.,.50,.10),vec3(1.,.88,.52),smoothstep(.9,.15,y));}
else if(vY<3.5){vec2 a=abs(vU)/vec2(.50,.62);float m=max(a.x+.12*vU.y,a.y);e=smoothstep(1.,.82,m)*(.45+.75*smoothstep(.7,-.8,vU.y))+exp(-d*d*4.)*.10*(1.-smoothstep(.8,1.,d));c=vec3(1.,.50,.14);}
else{e=smoothstep(.9,.1,d);c=vC;}
float f=vY>2.5?1.:exp(-vD/uFog);gl_FragColor=vec4(c*e*vB*uHdr*f*uOn,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
// L: flat list x,y,z, r,g,b, phase,kind,size,mode
JK.glow=(L,far)=>{const n=L.length/10,g=new T.InstancedBufferGeometry(),q=Q4(),P=new Float32Array(n*3),C=new Float32Array(n*3),K=new Float32Array(n*4),b=new T.Box3(),v=new T.Vector3();for(let i=0;i<n;i++){for(let j=0;j<3;j++){P[i*3+j]=L[i*10+j];C[i*3+j]=L[i*10+3+j]}for(let j=0;j<4;j++)K[i*4+j]=L[i*10+6+j];b.expandByPoint(v.fromArray(P,i*3))}
  g.setAttribute('position',q.attributes.position);g.setIndex(q.index);g.setAttribute('iP',new T.InstancedBufferAttribute(P,3));g.setAttribute('iC',new T.InstancedBufferAttribute(C,3));g.setAttribute('iK',new T.InstancedBufferAttribute(K,4));g.instanceCount=n;g.boundingSphere=b.getBoundingSphere(new T.Sphere());g.boundingSphere.radius+=1;const m=new T.Mesh(g,glowM);m.renderOrder=6;if(far)m.frustumCulled=false;m.userData.lod=1;return m};
const COL=[[1,.16,.10],[.14,1,.22],[.16,.34,1],[1,.62,.10],[1,.20,.75]],WARM=[1,.60,.22];
/* ---------- pictures: garland, rangoli, soft pool of light ---------- */
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
let M=null;const mats=()=>{if(M)return M;const r=JK.rng(44);
  const gar=cv(256,64,(g,w,h)=>{for(let x=0;x<w;x+=16)for(const l of[0,1]){const mk=(x/16|0)%7===3,X=x+8,Y=h/2+(r()-.5)*8,R=mk?11:15;for(let i=0;i<46;i++){const a=r()*6.28,q=Math.sqrt(r())*R,k=.62+r()*.5;g.fillStyle=mk?`rgb(${168*k},${26*k},${96*k})`:(x/16|0)%2?`rgb(${255*k},${128*k},${8*k})`:`rgb(${255*k},${190*k},${20*k})`;for(const o of[-w,0,w]){g.beginPath();g.ellipse(X+o+cos(a)*q,Y+sin(a)*q,3.4,2.1,a,0,7);g.fill()}}}});gar.wrapS=T.RepeatWrapping;
  const ran=cv(1024,512,(g,w,h)=>{const C=['#e8232a','#f6a21a','#ffe24a','#1fa84a','#2166d8','#c22ad0','#ffffff','#ff6fa8'];for(let k=0;k<8;k++){const cx=128+k%4*256,cy=128+(k>>2)*256,n=[8,6,12,8,10,6,16,8][k];g.save();g.translate(cx,cy);g.beginPath();g.arc(0,0,122,0,7);g.clip();for(let q=0;q<5;q++){const R=120-q*23,c=C[(k*3+q*2)%8],c2=C[(k*3+q*2+3)%8];g.fillStyle=c;g.beginPath();g.arc(0,0,R,0,7);g.fill();g.fillStyle=c2;for(let i=0;i<n;i++){g.save();g.rotate(i/n*6.2832+q*.3);g.beginPath();if((k+q)%3===0){g.ellipse(0,-R*.80,R*.16,R*.20,0,0,7)}else if((k+q)%3===1){g.moveTo(-R*.16,-R*.62);g.quadraticCurveTo(0,-R*1.18,R*.16,-R*.62);g.closePath()}else g.arc(0,-R*.84,R*.10,0,7);g.fill();g.restore()}g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2.5;g.beginPath();g.arc(0,0,R-1,0,7);g.stroke()}g.fillStyle='#fff6c8';g.beginPath();g.arc(0,0,11,0,7);g.fill();g.restore()}
    const d=g.getImageData(0,0,w,h);for(let i=3;i<d.data.length;i+=4)if(d.data[i]&&r()<.20)d.data[i]=120;g.putImageData(d,0,0)});
  const pool=cv(64,64,(g,w,h)=>{const q=g.createRadialGradient(32,32,1,32,32,31);q.addColorStop(0,'#fff');q.addColorStop(.35,'#777');q.addColorStop(.7,'#1c1c1c');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,w,h)});
  const add={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3};
  return M={gar:new T.MeshLambertMaterial({map:gar,alphaTest:.4,side:T.DoubleSide,emissive:0xffffff,emissiveMap:gar,emissiveIntensity:.16}),ran:new T.MeshLambertMaterial({map:ran,...add,emissive:0xffffff,emissiveMap:ran,emissiveIntensity:.22}),pool:new T.MeshBasicMaterial({map:pool,color:new T.Color(.72,.38,.12),blending:T.AdditiveBlending,fog:false,...add}),
    clay:new T.MeshLambertMaterial({color:new T.Color().setRGB(.56,.25,.13,T.SRGBColorSpace),emissive:0x3a1604}),bowl:new T.LatheGeometry([[0,.004],[.030,.0],[.052,.022],[.060,.030],[.052,.030],[.034,.014],[0,.012]].map(a=>new T.Vector2(...a)),9)}};
JK.tiharMats=mats;
class Flat{constructor(){this.p=[];this.u=[];this.n=[];this.i=[]}quad(a,b,c,d,u0,v0,u1,v1,N){const k=this.p.length/3;this.p.push(...a,...b,...c,...d);this.u.push(u0,v0,u1,v0,u1,v1,u0,v1);for(let i=0;i<4;i++)this.n.push(...N);this.i.push(k,k+1,k+2,k,k+2,k+3)}mesh(m,o=0){if(!this.p.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setIndex(this.i);const q=new T.Mesh(g,m);q.renderOrder=o;q.userData.lod=1;return q}}
// a hanging string between two points: f(x,y,z,t)
const swag=(a,b,sag,step,f)=>{const L=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=max(2,Math.round(L/step));for(let i=0;i<=n;i++){const t=i/n;f(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t,t,i)}};
const garland=(F,a,b,sag,N,w=.085)=>{let p=null,u=0;swag(a,b,sag,.32,(x,y,z)=>{if(p){const l=hypot(x-p[0],y-p[1],z-p[2]),du=l/.55;if(abs(y-p[1])>abs(x-p[0])+abs(z-p[2])){const tx=-N[2]*w,tz=N[0]*w;F.quad([p[0]-tx,p[1],p[2]-tz],[x-tx,y,z-tz],[x+tx,y,z+tz],[p[0]+tx,p[1],p[2]+tz],u,0,u+du,1,N)}else F.quad([p[0],p[1]-w,p[2]],[x,y-w,z],[x,y+w,z],[p[0],p[1]+w,p[2]],u,0,u+du,1,N);u+=du}p=[x,y,z]})};
const E={garland,swag,Flat,COL,WARM};
/* ---------- dress one piece of road ---------- */
E.dress=(w,lv,Q,H,n_)=>{const r=JK.rng(900+w.k*131+n_*17),G=new T.Group(),L=[],gar=new Flat(),ran=new Flat(),pool=new Flat(),D=[],m=mats(),hw=w.track.hw,fl=3.15,low=Q===1,st=low?.66:Q===2?.50:.42;
  for(const[a,b,y0,lvls,shop]of H){if(r()>(lv>1?.95:.62))continue;const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);if(l<2.5)continue;const ux=dx/l,uz=dz/l,nx=uz,nz=-ux,ox=-nx,oz=-nz;
    // outward is towards the road
    const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2,q=w.track.info(cx+w.px,cz+w.pz);let sx=ox,sz=oz;{const t=w.track.at(q?q.s:0);if((t.x-w.px-cx)*sx+(t.z-w.pz-cz)*sz<0){sx=-sx;sz=-sz}}
    const P=(t,o,y)=>[a[0]+ux*t+sx*o,y,a[1]+uz*t+sz*o],top=y0+lvls*fl,mode=floor(r()*3),mono=r()<.45?WARM:r()<.3?COL[floor(r()*5)]:null,line=(t0,t1,y,o,sag)=>{const n=max(1,Math.round((t1-t0)/2));for(let i=0;i<n;i++)swag(P(t0+(t1-t0)*i/n,o,y),P(t0+(t1-t0)*(i+1)/n,o,y),sag,st,(x,y,z,t,k)=>{const c=mono||COL[k%5];L.push(x,y,z,c[0],c[1],c[2],(k*.13)%1+i*.07,0,.078,mode)})};
    line(0,l,top+.05,.52,.16);const back=q&&q.d>hw+14;if(!back)for(let f=shop?2:1;f<lvls;f++)if(r()<(lv>1?.75:.4))line(.1,l-.1,y0+f*fl+.02,.24,.12);
    // curtains of light down the front
    if(lvls>1&&!low&&!back&&r()<(lv>1?.45:.15)){const h=min((lvls-1)*fl-.3,2.2+r()*3.5);for(let t=.3;t<l;t+=.55)for(let y=.2;y<h*(.6+.4*abs(sin(t*2.1)));y+=.42){const c=mono||WARM;L.push(...P(t,.56,top-y),c[0],c[1],c[2],y*.35+t*.1,0,.066,1)}}
    if(q&&q.d>hw+14)continue;const g0=P(l/2,1.0,0),gy=w.ground(g0[0]+w.px,g0[2]+w.pz).y,near=q?q.d:99;
    if(shop){const y=y0+fl-.42,n=max(2,Math.round(l/1.9));for(let i=0;i<n;i++)garland(gar,P(l*i/n,.30,y),P(l*(i+1)/n,.30,y),.28,[sx,0,sz]);for(const t of[.08,l-.08])garland(gar,P(t,.30,y),P(t,.30,y-1.35),0,[sx,0,sz],.075)}
    // lamps along the doorstep
    {const n=low?3:lv>1?7:5,w0=min(l*.72,3.4);for(let i=0;i<n;i++){const p=P(l/2+(i/(n-1)-.5)*w0,.42+.10*(i%2),0),y=w.ground(p[0]+w.px,p[2]+w.pz).y;if(abs(y-y0)>1.6)continue;D.push(p[0],y,p[2]);L.push(p[0],y+.052,p[2],1,.7,.3,r(),1,.085,0)}}
    const dec=(F,o,R,u0,v0,u1,v1,up)=>{const c=P(l/2,o,0),k=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>{const x=c[0]+ux*i*R+sx*j*R,z=c[2]+uz*i*R+sz*j*R;return[x,w.ground(x+w.px,z+w.pz).y+up,z]});const ys=k.map(v=>v[1]);if(max(...ys)-min(...ys)>.5)return;F.quad(k[0],k[1],k[2],k[3],u0,v0,u1,v1,[0,1,0]);F.quad(k[3],k[2],k[1],k[0],u0,v1,u1,v0,[0,1,0])};
    if(r()<(lv>1?.55:.3)&&near-l*0>hw+1.9+.9){const i=floor(r()*8);dec(ran,1.45,.72,i%4/4+.004,1-(1+(i>>2))/2+.008,(i%4+1)/4-.004,1-(i>>2)/2-.008,.028)}
    if(abs(gy-y0)<2)dec(pool,1.7,min(4.2,l*.62),0,0,1,1,.036)}
  if(L.length)G.add(JK.glow(L));for(const[F,M_,o]of[[gar,m.gar,0],[ran,m.ran,2],[pool,m.pool,3]]){const q=F.mesh(M_,o);if(q){q.userData.fx=1;G.add(q)}}
  if(D.length){const im=new T.InstancedMesh(m.bowl,m.clay,D.length/3),x=new T.Matrix4();for(let i=0;i<D.length/3;i++)im.setMatrixAt(i,x.makeTranslation(D[i*3],D[i*3+1],D[i*3+2]));im.computeBoundingSphere();im.userData.lod=1;G.add(im)}
  for(const c of G.children)c.matrixAutoUpdate=false;return G};
/* ---------- far away: lanterns in the sky and fireworks over the next big town ---------- */
const skyShow=()=>{const r=JK.rng(3),L=[];for(let i=0;i<30;i++){const a=(r()-.5)*2.6,d=420+r()*700;L.push(sin(a)*d,r()*250,-cos(a)*d,1,.5,.15,r(),3,5.0+r()*3,0)}const A=[];for(let b=0;b<3;b++){const a=(b-1)*.42+(r()-.5)*.2,d=900+r()*350;for(let i=0;i<80;i++)A.push(sin(a)*d,110+r()*0,-cos(a)*d,1,.7,.3,b/3+.07,4,4.2,0)}const g=new T.Group();g.add(JK.glow(L,1),JK.glow(A,1));return g};
/* ---------- settings and time ---------- */
E.level=s=>{const S=s||E.set;if(!S||S.tihar==='Off')return 0;if(S.tihar==='On'&&S.time==='Night')return 2;return S.time==='Day'?0:1};
E.now=0;let wait=0,show=null;const drop=(w,b)=>{b.lv=0;if(!b.g)return;w.root.remove(b.g);b.g.traverse(c=>{if(c.isMesh&&c.geometry!==mats().bowl)c.geometry.dispose();if(c.isInstancedMesh)c.dispose()});b.g=null};
// live: pieces of road on show; S: how far along; snd: the sound
E.tick=(dt,o)=>{U.uT.value=(U.uT.value+dt)%3600;const lv=E.now=E.level();JK.lod&&(U.uPx.value=.0052);U.uHdr.value=o.set.time==='Night'?3.3:2.4;
  {const n=o.set.time==='Night'?1:o.set.time==='Evening'?.6:0;JK.winU.value=n;FE.value=lv?n*(lv>1?1:.55):0}
  if((wait-=dt)<=0){wait=.07;let job=null,jd=1e9;for(const w of o.live.values()){if(!w.hs||!w.hs.length)continue;if(!w.fb){w.fb=new Map();for(const h of w.hs){const x=(h[0][0]+h[1][0])/2+w.px,z=(h[0][1]+h[1][1])/2+w.pz,q=w.track.info(x,z);if(!q)continue;const n=floor(q.s/200);if(!w.fb.has(n))w.fb.set(n,{n,H:[],lv:0,g:null});w.fb.get(n).H.push(h)}}
      for(const b of w.fb.values()){const d=max(0,abs((b.n+.5)*200+w.track.base-o.S)-100),want=lv&&d<(o.Q===1?260:420)?lv:lv&&d<620&&b.lv===lv?lv:0;if(b.lv!==want){if(!want||b.g){drop(w,b)}if(want&&d<jd){jd=d;job=[w,b,want]}}if(b.g)for(const c of b.g.children)c.visible=c.isInstancedMesh||c.userData.fx?d<130:true}}
    if(job){const[w,b,L]=job;b.lv=L;b.g=E.dress(w,L,o.Q,b.H,b.n);w.root.add(b.g);b.g.updateMatrixWorld(true)}}
  const R=JK.route,K=clamp((o.S-398000)/30000,0,1),far=lv>1&&o.Q>1&&(K>0||R.town(o.S)>.7);if(far&&!show){show=skyShow();o.scene.add(show)}if(show){show.visible=far;if(far){show.position.set(o.at.x,o.at.y,o.at.z);const e=R.at(R.total),c=R.at(o.S);show.rotation.y=Math.atan2(-(e.x-c.x),-(e.z-c.z));show.children[1].visible=K>0}}
  const near=clamp(R.town(o.S)*1.25-.1,0,1);if(o.snd.fest)o.snd.fest(o.on&&lv>1?.35+.65*near:lv?.25*near:0,o.on&&lv?near*(lv>1?1:.5):0)};
JK.tihar=E;
/* ---------- lit windows: each pane of the wall pictures is on or off ---------- */
JK.winU={value:0};const FE={value:0};
JK.litWin=m=>{const o=m.onBeforeCompile,k=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=function(s,r){if(o)o.call(this,s,r);s.uniforms.uWin=JK.winU;s.uniforms.uFe=FE;s.vertexShader='flat varying vec3 vWc;\n'+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_COLOR\nvWc=color.rgb;\n#else\nvWc=vec3(1.);\n#endif');s.fragmentShader='uniform float uWin,uFe;flat varying vec3 vWc;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
#ifdef USE_MAP
if(uFe>.01){float fv=fract(vMapUv.y),nb=max(exp(-(1.-fv)*3.6),exp(-fv*5.)*.45);float hh=fract(sin(dot(vWc,vec3(12.9,78.2,37.7)))*4375.5);vec3 tint=hh<.6?vec3(1.,.56,.22):hh<.75?vec3(1.,.30,.34):hh<.88?vec3(.45,.62,1.):vec3(.5,1.,.55);totalEmissiveRadiance+=diffuseColor.rgb*tint*nb*uFe*.42;}
if(uWin>.01){vec2 wi=floor(vMapUv),wf=fract(vMapUv);float h=fract(sin(dot(wi,vec2(41.3,17.9))+dot(vWc,vec3(91.7,53.1,27.3)))*43758.5453);vec2 e=smoothstep(vec2(.255,.315),vec2(.275,.335),wf)*(1.-smoothstep(vec2(.725,.735),vec2(.745,.755),wf));float dk=1.-smoothstep(.10,.24,dot(texture2D(map,vMapUv).rgb,vec3(.333)));if(h>.46){vec3 wc=h>.90?vec3(.55,.75,1.):h>.70?vec3(1.,.80,.50):vec3(1.,.60,.26);totalEmissiveRadiance+=wc*e.x*e.y*dk*uWin*(.16+.42*fract(h*17.));}}
#endif`)};m.customProgramCacheKey=()=>k+'win';return m};
}
