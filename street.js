// The rider in everyday clothes: real skin, hair, jacket or tee, jeans and trainers. Body, clothes and hair from MakeHuman (CC0).
{
const T=THREE,{min,max,abs,sin,cos,PI,sqrt,hypot}=Math,{clamp,damp}=JK.util,V=(x,y,z)=>new T.Vector3(x,y,z),BACK=V(0,0,1),UP=V(0,1,0),PH=matchMedia('(pointer:coarse)').matches;
JK.WEAR=['Jacket','Tee','Shirt'];
const pic=(u8,srgb,an,half)=>new Promise((ok,no)=>{const u=URL.createObjectURL(new Blob([u8],{type:'image/webp'})),i=new Image();i.onload=()=>{let im=i;if(half){im=document.createElement('canvas');im.width=i.width>>1;im.height=i.height>>1;const g=im.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,im.width,im.height)}const t=new T.Texture(im);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=an;t.needsUpdate=true;URL.revokeObjectURL(u);ok(t)};i.onerror=()=>no(new Error('Could not read the clothes picture'));i.src=u});
const X0=V(0,0,0),Y0=V(0,0,0),Z0=V(0,0,0);
const frame=(m,a,b,pole,L0)=>{Y0.copy(b).sub(a);const L=Y0.length()||1e-6;Y0.multiplyScalar(1/L);X0.crossVectors(Y0,pole);if(X0.lengthSq()<1e-8)X0.set(1,0,0);X0.normalize();Z0.crossVectors(X0,Y0);m.makeBasis(X0,Y0,Z0);if(L0)m.scale(X0.set(1,L/L0,1));m.setPosition(a);return m};
const poleA=(s,a,j,c)=>j.clone().addScaledVector(a,-.5).addScaledVector(c,-.5).add(V(s*.004,-.008,.03)),poleL=(s,a,j,c)=>j.clone().addScaledVector(a,-.5).addScaledVector(c,-.5).add(V(0,.004,-.03));
let pk=null;const sets={};
const pack=()=>pk||(pk=JK.asset('street').then(async buf=>{const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,part=(k,C)=>{const[a,l]=h.parts[k];return C===Uint8Array?new C(buf,o+a,l):new C(buf.slice(o+a,o+a+l))},J={};for(const k in h.joints)J[k]=V(...h.joints[k]);
  const pole=b=>{const s=b.endsWith('R')?1:-1,k=s>0?'R':'L',t=b.slice(0,2);if(b==='pel'||b==='nek'||b.length===2)return BACK;if(t==='ua'||t==='fa')return poleA(s,J['sh'+k],J['el'+k],J['wr'+k]);if(t==='th'||t==='sn')return poleL(s,J['hp'+k],J['kn'+k],J['an'+k]);return t==='ft'?UP:BACK},O=V(...h.O);
  const bones=h.bones.map(([n,a,b])=>({n,L:J[a].distanceTo(J[b]),inv:frame(new T.Matrix4(),J[a],J[b],pole(n)).invert()}));bones.push({n:'hed',L:1,inv:new T.Matrix4().makeTranslation(-O.x,-O.y,-O.z)});const ix={};bones.forEach((b,i)=>ix[b.n]=i);
  return{h,part,J,O,bones,ix,skin:await pic(part('skin',Uint8Array),1,PH?2:8,PH)}}).catch(e=>{pk=null;throw e}));
JK.streetPack=k=>sets[k]||(sets[k]=pack().then(async P=>{const f=P.part,g=new T.BufferGeometry(),A=(a,s,n)=>new T.BufferAttribute(a,s,n);g.setAttribute('position',A(Float32Array.from(f('p'+k,Int16Array),v=>v/16000),3));g.setAttribute('normal',A(Float32Array.from(f('n'+k,Int16Array),v=>v/32000),3));g.setAttribute('uv',A(f('u'+k,Uint16Array),2,true));g.setAttribute('aR',A(Float32Array.from(f('r'+k,Uint8Array)),1));g.setAttribute('skinIndex',A(Uint16Array.from(f('b'+k,Uint8Array)),4));g.setAttribute('skinWeight',A(Float32Array.from(f('w'+k,Uint8Array),v=>v/255),4));g.setIndex(A(f('i'+k,Uint16Array),1));let a=0;P.h.sets[k].forEach((n,i)=>{if(n)g.addGroup(a,n,i);a+=n});
  const[c,m]=await Promise.all([pic(f('c'+k,Uint8Array),1,PH?2:8,PH),pic(f('m'+k,Uint8Array),0,PH?2:4,PH)]);return{...P,g,c,m}}).catch(e=>{delete sets[k];throw e}));
const SKC=new T.Color().setRGB(.571,.397,.301,T.SRGBColorSpace);
JK.skinColor=()=>{const U=JK.face&&JK.face.U;return U&&U.uHas.value>.5?U.uSk.value:SKC};
class Street{
  constructor(P,hd){this.P=P;this.street=1;const B=JK.Body.prototype,e=P.h.eye;this.bones=P.bones.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b});
    const F=JK.face?JK.face.U:{tF:{value:null},uHas:{value:0},uSk:{value:SKC}},u={tSk:{value:P.skin},uE:{value:new T.Vector3(abs(e[0]),e[1],0)},uO:{value:P.O},uM0:{value:SKC},...F};
    const mk=i=>{const m=new T.MeshStandardMaterial({color:0xffffff,map:P.c,normalMap:P.m,normalScale:new T.Vector2(1.15,1.15),roughness:.86});if(hd&&i===1)m.alphaToCoverage=true;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute float aR;varying float vR;varying vec3 vL,vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vL=position;vO=normal;');
      s.fragmentShader='varying float vR;varying vec3 vL,vO;uniform sampler2D tSk,tF;uniform vec3 uE,uO,uSk,uM0;uniform float uHas;\n'+s.fragmentShader.replace('#include <map_fragment>',`
vec3 hq=vL-uO;float rCl=step(vR,.5),rHr=step(1.5,vR)*step(vR,2.5),rEy=step(3.5,vR),rSk=step(.5,vR)*step(vR,1.5);
vec4 tx=mix(texture2D(tSk,vMapUv),texture2D(map,vMapUv),rCl);if(rHr>.5&&tx.a<.34)discard;vec3 cc=tx.rgb;float rf=mix(.62,.88,rCl);
if(rEy>.5){vec2 e=vec2(abs(hq.x)-uE.x,hq.y-uE.y);float d=length(e);cc=mix(vec3(.74,.70,.66),vec3(.085,.040,.018)*(.6+1.1*smoothstep(.0058,.002,d)),smoothstep(.0064,.0056,d));cc=mix(cc,vec3(.004),smoothstep(.0030,.0024,d));cc=mix(cc,vec3(.9),smoothstep(.0014,.0007,length(e-vec2(.0020,.0024))));cc*=mix(.42,1.,smoothstep(.0075,.0025,e.y))*mix(.55,1.,smoothstep(.0135,.008,abs(e.x)));rf=.12;}
if(rSk>.5){rf=.60;if(uHas>.5){cc*=clamp(uSk/uM0,.35,2.2);vec2 fq=vec2((.09-hq.x)/.18,1.-(.10-hq.y)/.235);vec2 fe=vec2(hq.x/.071,(hq.y+.030)/.099);float fm=smoothstep(1.,.70,length(fe))*smoothstep(-.02,-.42,normalize(vO).z)*step(-.14,hq.y);if(fm>.0)cc=mix(cc,texture2D(tF,fq).rgb,fm);}}
if(rHr>.5)rf=.52;
diffuseColor=vec4(cc,rHr>.5?smoothstep(.34,.62,tx.a):1.);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=rf;').replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace(/texture2D\(\s*normalMap,\s*vNormalMapUv\s*\)\.xyz \* 2\.0 - 1\.0/g,'mix(vec3(0.,0.,1.),texture2D(normalMap,vNormalMapUv).xyz*2.0-1.0,rCl)'))};if(JK.fx)JK.fx.rim(m);m.customProgramCacheKey=()=>'jkstreet'+(m.alphaToCoverage?1:0);return m};
    this.mats=[mk(0),mk(1),mk(2)];const m=this.m=new T.SkinnedMesh(P.g,this.mats);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;const H=this.helmet=new T.Group(),hb=this.bones[P.ix.hed];hb.updateMatrixWorld=function(f){H.updateMatrix();this.matrix.copy(H.matrix);T.Bone.prototype.updateMatrixWorld.call(this,true)};m.add(...this.bones);m.bind(new T.Skeleton(this.bones,P.bones.map(b=>b.inv)),new T.Matrix4());this.nk=P.J.head.clone().sub(P.O);this.fpv=false}
  set(n,a,b,pole){const P=this.P,i=P.ix[n],o=this.bones[i];frame(o.matrix,a,b,pole,P.bones[i].L);o.matrixWorldNeedsUpdate=true}
  pose(H,N,hd,sh,el,wr,hp,kn,an,to,o){const d=N.clone().sub(H),L=d.length(),up=d.clone().multiplyScalar(1/L),bk=BACK.clone().addScaledVector(up,-up.z).normalize(),g=clamp(sqrt(max(0,3*L*(.585-L)/8)),.022,.12),c=t=>H.clone().addScaledVector(d,t).addScaledVector(bk,4*g*t*(1-t)*(1+.35*(t-.5))),p=[H,c(.167),c(.375),c(.618),N],tw=o&&o.tw||0,pw=o&&o.pw||0,b1=pw?BACK.clone().applyAxisAngle(UP,pw):BACK,b2=tw?BACK.clone().applyAxisAngle(UP,tw):BACK,bm=tw||pw?BACK.clone().applyAxisAngle(UP,(tw+pw)/2):BACK;
    {const x=V(0,0,0).crossVectors(up,bk).normalize();this.bk=(this.bk||new T.Matrix4()).makeBasis(x,up,bk).setPosition(H.clone().addScaledVector(d,.60).addScaledVector(bk,.105+g*.6));if(this.bakG)this.carry()}
    this.set('pel',p[0],p[1],b1);this.set('s1',p[1],p[2],bm);this.set('s2',p[2],p[3],b2);this.set('s3',p[3],p[4],b2);this.set('nek',N,hd.clone().add(V(0,.02,-.01)).add(this.nk),BACK);const t3=p[4].clone().sub(p[3]).normalize();
    for(const s of[1,-1]){const k=s>0?'R':'L',cl=N.clone().addScaledVector(t3,-.076).add(V(s*.023*cos(tw),0,-.010-s*.023*sin(tw))),pa=poleA(s,sh[s],el[s],wr[s]),pl=poleL(s,hp[s],kn[s],an[s]);this.set('cl'+k,cl,sh[s],b2);this.set('ua'+k,sh[s],el[s],pa);this.set('fa'+k,el[s],wr[s],pa);this.set('th'+k,hp[s],kn[s],pl);this.set('sn'+k,kn[s],an[s],pl);this.set('ft'+k,an[s],to[s],UP)}}
  carry(){if(this.bakG&&this.bk){this.bakG.matrix.copy(this.bk);this.bakG.matrixWorldNeedsUpdate=true}}
  visor(){}recolor(){}bare(){}hands(v){this.mats[2].visible=v}
  fp(v){this.mats[1].visible=!v;if(this.bakG)this.bakG.visible=!v}
  dispose(){for(const m of this.mats)m.dispose();this.m.skeleton.dispose()}
}
JK.Street=Street;
/* ---------- how he moves ---------- */
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,TP=PI*2,fr=x=>x-Math.floor(x);
// one foot through one whole step. p: 0 heel lands, d: the toe leaves, 1 heel lands again. Returns the ankle and how the foot is tipped
const rollF=(z,t)=>{if(t>=0)return[z+.05+.1*sin(t)-.05*cos(t),.1*cos(t)+.05*sin(t)];return[z-.128+.065*sin(t)+.128*cos(t),.035+.065*cos(t)-.128*sin(t)]};
const footAt=(p,d,a,run,A)=>{const st=s=>{const z=mix(-a,a,s),t=(mix(.34,.10,run)*(1-ss(0,.18,s))-mix(.80,.95,run)*ss(.52,1,s))*A;return[...rollF(z,t),t]};if(p<d)return st(p/d);
  const u=(p-d)/(1-d),b=st(1),e=st(0),z=mix(b[0],e[0],u*u*(3-2*u)+(run*.05-.03)*sin(TP*u)),y=mix(b[1],e[1],ss(0,.8,u))+A*(mix(.030,.09,run)*sin(PI*u)+mix(.018,.27,run)*sin(PI*Math.pow(u,.62))*(1-u)),t=mix(b[2],e[2],ss(.10,.85,u))-run*.35*sin(PI*Math.pow(u,.6))*(1-u)*A;return[z,y,t]};
JK.gait=(f,v,dt,o={})=>{v=f.vs=damp(f.vs||0,v,v>(f.vs||0)?10:12,dt);const run=f.run=damp(f.run||0,ss(2.5,3.5,v),7,dt),A=f.amp=damp(f.amp||0,ss(.04,.75,v),v>.05?9:7,dt),t=f.idle=(f.idle||0)+dt,hz=mix(clamp(.62+.34*v,.62,1.34),1.22+.075*v,run),d=mix(.61,.35,run);if(v>.03)f.ph+=TP*hz*dt;
  const q=fr(f.ph/TP),a=min(mix(.40,.46,run),v*d/hz/2),j={hand:{},foot:{},fp:{},out:{}},still=1-A;
  // standing: weight on one leg, then the other, a slow breath, eyes wandering
  f.wt=damp(f.wt??1,sin(t*.23)>0?1:-1,1.3,dt);const w=f.wt*still,br=sin(t*1.55);let hx=w*.034+A*mix(.020,.008,run)*cos(TP*(q-d/2)),low=9;const F={};
  for(const s of[1,-1]){const p=fr(q+(s>0?0:.5)),k=footAt(p,d,a,run,1),wd=mix(.105,.052,run*A)-(1-run)*A*.030,x=s*mix(.125,wd,A),z=mix(s*w>0?.015:-.055,k[0],A),y=mix(.1,k[1],A);F[s]=[x,y,z];j.fp[s]=k[2]*A;j.out[s]=s*mix(.045,.008,A);if(p<d||still>.5)low=min(low,y+sqrt(max(.05,.886*.886-(z-.0)**2-(x-hx-s*.1)**2)))}
  const mid=cos(2*TP*(q-d/2)),lean=mix(.02+.045*A,.20,run)+(o.acc||0)*.02;let hy=mix(.982,mix(.958+.016*mid,.925-.032*mid,run),A);hy=min(hy,low);
  const pw=j.pw=-A*mix(.13,.16,run)*cos(TP*q)*-1,tw=j.tw=A*mix(-.15,-.30,run)*cos(TP*q),sq=f.sq||0;
  hy-=sq;const L=lean+sq*2.3,hz0=sq*.42+run*.02,sw=w*-.012;j.hip=V(hx,hy,hz0);j.ch=V(hx*.35+sw,hy+.462*cos(L)+br*.0035,hz0-.462*sin(L)-.004*br);const hl=L*.55+.03;j.hd=V(hx*.15+sw,j.ch.y+.243*cos(hl),j.ch.z-.018-.243*sin(hl)*1.05);
  for(const s of[1,-1]){j.foot[s]=V(...F[s]);
    const c=cos(TP*(q+(s>0?0:.5))),am=A*mix(.12+.20*clamp(v/1.6,0,1),.62,run),th=-am*c+mix(.03,-.06,run)*A-sq*2.2+sin(t*1.1+s)*.012*still,e=mix(.20+.16*A+.10*A*max(0,-c),1.50+.18*-c,run)+still*.05+sq*2.4,ab=mix(.135+.02*still,.10,run),in_=run*.42;
    j.hand[s]=V(j.ch.x+s*(.205*cos(tw)+.262*sin(ab)+.27*(sin(ab)*.55-in_*.62)),j.ch.y-.262*cos(th)*cos(ab)-.27*cos(th+e)*(1-in_*.12),j.ch.z-s*.205*sin(tw)-.262*sin(th)-.27*sin(th+e)*(1-in_*.12))}
  j.hy=still*((sin(t*.37)+sin(t*.83)*.6)*.40)-(o.turn||0)*-1.2;j.hp=-hl*.35+still*sin(t*.29)*.05+run*.03;
  // now and then he puts his hands on his hips or shades his eyes
  if(still>.98&&!o.busy){f.idT=(f.idT||0)+dt;const T_=f.idT%19,n=Math.floor(f.idT/19)%2,g=ss(9,9.8,T_)*(1-ss(14.2,15,T_));if(g>0&&f.idT>8){if(n===0)for(const s of[1,-1])j.hand[s].lerp(V(j.hip.x+s*.205,j.hip.y+.085,-.055),g);else{j.hand[1].lerp(V(j.hd.x+.075,j.hd.y+.062,j.hd.z-.155),g);j.hy=j.hy*(1-g)+sin(t*.9)*.6*g}}}else f.idT=0;
  if(f.wave>0){f.wave-=dt;const w=clamp(f.wave*3,0,1)*clamp((1.8-f.wave)*4,0,1);j.hand[1].lerp(V(.36+sin(t*13)*.09,1.74,-.16),w)}
  // in the air: push off, knees come up, reach for the ground with arms out for balance
  const ar=f.ar=damp(f.ar||0,o.air?1:0,o.air?22:16,dt);if(ar>.01){const r=clamp((o.vy||0)/3.9,-1,1),k=(1-r)/2,tuck=ss(.16,.50,k)*(1-ss(.58,.96,k)),mv=clamp(v/3,0,1),ld=f.ld||1,by=j.hip.y;
    const P={};for(const s of[1,-1]){const lead=s===ld?1:0,z=mix(mix(.10,-.06-.34*mv*lead+.30*mv*(1-lead),tuck),mix(-.10,-.20,mv*lead)+.16*mv*(1-lead),ss(.55,1,k)),y=mix(.085,.115,k)+tuck*(.17+.17*lead+.10*mv);P[s]=V(s*(.10+.02*k),y,z);j.foot[s].lerp(P[s],ar);j.fp[s]=mix(j.fp[s],mix(-.85,.06,ss(.25,1,k)),ar);
      const up=1-ss(.10,.62,k),dn=ss(.55,1,k),opp=mv*(s===ld?1:-1),h=V(s*mix(mix(.55,.31,up),.47,dn),j.ch.y+mix(mix(-.17,-.06,up),-.33,dn),j.ch.z+mix(mix(-.03,-.40,up),-.20,dn)+opp*.20*(1-dn));j.hand[s].lerp(h,ar)}
    j.ch.z-=ar*(.03+.05*tuck);j.hd.z-=ar*(.035+.05*tuck);j.hp=mix(j.hp,-.10+.22*ss(.4,1,k)*-1,ar);j.tw*=1-ar;j.pw*=1-ar}
  return j};
}
