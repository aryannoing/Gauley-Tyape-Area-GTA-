// Every lamp on the road in one draw call: headlights, high beams, fog lamps, brakes and indicators of friends, traffic and your own bike.
{
const T=THREE,{min,max,abs,sin,cos,hypot}=Math,N=260;
const A=JK.lamps={n:0};const P=new Float32Array(N*4),C=new Float32Array(N*4),D=new Float32Array(N*4);let g,m,nn=0;
const make=scene=>{g=new T.InstancedBufferGeometry();const q=new T.PlaneGeometry(2,2);g.setAttribute('position',q.attributes.position);g.setIndex(q.index);const at=(n,a)=>{const b=new T.InstancedBufferAttribute(a,4);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b};A.b=[at('iP',P),at('iC',C),at('iD',D)];g.instanceCount=0;
  m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uF:{value:600},uH:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
   vertexShader:`attribute vec4 iP,iC,iD;varying vec2 vU;varying vec4 vC;varying float vM,vZ;void main(){vU=position.xy;vC=iC;vM=iD.w;vec4 p;if(iD.w>.5){vec3 d=vec3(iD.x,iD.z,iD.y),s=vec3(-iD.y,0.,iD.x);float t=position.y*.5+.5;vec3 w=iP.xyz+d*(t*iP.w)+s*position.x*iP.w*(.07+.30*t);p=viewMatrix*vec4(w,1.);}else{p=viewMatrix*vec4(iP.xyz,1.);float z=-p.z;p.xy+=position.xy*iP.w*(1.+.055*z);p.z+=.10;}vZ=-p.z;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform float uF,uH;varying vec2 vU;varying vec4 vC;varying float vM,vZ;void main(){float a;if(vM>.5){float t=vU.y*.5+.5;a=smoothstep(0.,.10,t)*pow(1.-t,1.6)*(1.-smoothstep(.25,1.,abs(vU.x)))*.55;}else{float d=length(vU);a=exp(-d*d*16.)*1.6+exp(-d*d*3.2)*.30;a*=1.-smoothstep(.85,1.,d);}gl_FragColor=vec4(vC.rgb*a*vC.a*uH*exp(-vZ/uF),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));m.frustumCulled=false;m.renderOrder=6;m.name='lamps';scene.add(m)};
const put=(x,y,z,w,r,gg,b,a,dx=0,dz=0,dy=0,k=0)=>{if(nn>=N)return;const i=nn++*4;P[i]=x;P[i+1]=y;P[i+2]=z;P[i+3]=w;C[i]=r;C[i+1]=gg;C[i+2]=b;C[i+3]=a;D[i]=dx;D[i+1]=dz;D[i+2]=dy;D[i+3]=k};
// s: x y z yaw slope lean, wb; f: on high fog brake ind(-1 1 2) flash
A.bike=(s,f,dark,cam,me)=>{const c=cos(s.yaw),n=sin(s.yaw),fx=-n,fz=-c,W=(x,y,z)=>[s.x+x*c+z*n+y*(s.lean||0)*-c*.9*0,s.y+y+z*-sin(s.slope||0),s.z-x*n+z*c],to=hypot(cam.x-s.x,cam.z-s.z)||1,fa=((cam.x-s.x)*fx+(cam.z-s.z)*fz)/to;
  if((f.on||f.flash)&&me!==1){const k=max(0,fa),q=W(0,.86,-.78),b=f.flash?2.6:f.high?1.9:1;if(k>.02)put(...q,(.20+.16*b),1,.95,.84,(.55+.9*dark)*b*k**.6);if(!me&&dark>.2){const l=f.high||f.flash?30:17,p=W(0,.06,-1.6);put(...p,l,1,.92,.76,.42*dark*b,fx,fz,sin(s.slope||0),1)}}
  if(f.fog&&f.on){const k=max(0,fa);for(const x of[-.16,.16]){const q=W(x,.52,-.70);if(k>.02)put(...q,.17,1,.72,.16,(.5+.6*dark)*k**.6)}if(dark>.05||me){const p=W(0,.05,-1.3);put(...p,13,1,.70,.20,(me?.16:.26)*max(.4,dark),fx,fz,sin(s.slope||0),1)}}
  if(fa<.25&&me!==1){const k=min(1,max(.1,-fa+.25)),q=W(0,.80,.86);if(f.brake)put(...q,.26,1,.07,.03,1.9*k);else if(f.on)put(...q,.13,1,.05,.03,.8*k*(.4+.6*dark))}
  if(f.ind&&A.blink&&me!==1){for(const d of[-1,1])if(f.ind===2||f.ind===d)for(const z of[-.55,.82]){const q=W(d*.30,.82,z);put(...q,.15,1,.48,.04,1.5)}}};
A.car=(v,dark,cam,mist)=>{const c=cos(v.yw),n=sin(v.yw),fx=-n,fz=-c,dx=cam.x-v.x,dz=cam.z-v.z,to=hypot(dx,dz)||1,fa=(dx*fx+dz*fz)/to,l=v.K.l/2,w=v.K.w*.36,big=v.k==='bus'||v.k==='truck',hy=v.k==='auto'?.80:big?.88:.78,lit=max(dark,mist);if(v.yw==null||to>360)return;
  const one=v.k==='auto'||v.k==='tractor';if(lit>.12&&v.k!=='rick'){if(fa>0)for(const x of one?[0]:[-w,w])put(v.x+x*c-l*n,v.y+hy,v.z-x*n-l*c,big?.42:.34,1,.93,.78,(1.5*lit)*fa**.6);if(dark>.2&&to<150)put(v.x-(l+.3)*n,v.y+.07,v.z-(l+.3)*c,one?12:20,1,.90,.72,.34*dark,fx,fz,sin(-v.g.rotation.x||0)*-1,1)}
  const br=v.sl>0||v.v<.25;if(fa<0&&(lit>.12||br)&&to<220)for(const x of one?[0]:[-w*1.1,w*1.1])put(v.x+x*c+l*n,v.y+(big?.9:.86),v.z-x*n+l*c,br?.26:.16,1,.06,.03,(br?1.3:.7)*-fa)};
A.begin=()=>{nn=0};
A.end=(scene,fogFar,hdr)=>{if(!m){if(!nn)return;make(scene);}g.instanceCount=nn;m.visible=nn>0;for(const b of A.b){b.clearUpdateRanges();b.addUpdateRange(0,nn*4);b.needsUpdate=true}m.material.uniforms.uF.value=max(40,fogFar*.55);m.material.uniforms.uH.value=hdr?1.5:1;A.n=nn};
A.add=(scene)=>{if(!m)make(scene)};A.put=put;
}
