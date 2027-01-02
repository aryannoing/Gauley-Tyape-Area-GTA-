// Picture effects: ambient occlusion, soft sun shadows, light through leaves, planar reflections, water caustics, rim light, volumetric fog, glow.
{
const T=THREE,{min,max,abs,sin,cos,PI}=Math,{clamp,damp}=JK.util;
/* ---------- soft sun shadows: sharp where things touch, softer further away ---------- */
{T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );','float fogD=max(vFogDepth-fogNear*.35,0.)/fogFar*1.72;float fogFactor=1.-exp(-fogD*fogD);');}
{const C=T.ShaderChunk,k='shadowmap_pars_fragment';C[k]=C[k].replace('#ifdef USE_SHADOWMAP',`#ifdef USE_SHADOWMAP
float jkIGN(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 jkDisc(int i,float a){float r=sqrt((float(i)+.5)/14.),t=float(i)*2.3999632+a;return r*vec2(cos(t),sin(t));}

#ifndef JKS
#define JKS 1
#define JKN 14.
#endif
float jkSoft(sampler2D m,vec3 c){float a=jkIGN(gl_FragCoord.xy)*6.2831853,b=0.,n=0.;for(int i=0;i<14;i+=3){float d=unpackRGBAToDepth(texture2D(m,c.xy+jkDisc(i,a)*.011));if(d<c.z){b+=d;n+=1.;}}if(n<.5)return 1.;float w=clamp((c.z-b/n)*.11,.0007,.013),s=0.;for(int i=0;i<14;i+=JKS)s+=step(c.z-w*.06,unpackRGBAToDepth(texture2D(m,c.xy+jkDisc(i,a)*w)));return s/JKN;}
`).replace('#if defined( SHADOWMAP_TYPE_PCF )','return jkSoft(shadowMap,shadowCoord.xyz);\n#if defined( SHADOWMAP_TYPE_PCF )')}
/* ---------- shared numbers for the patched materials ---------- */
const U={uT:{value:0},uRef:{value:null},uRM:{value:new T.Matrix4()},uRoad:{value:0},uSea:{value:0},uWL:{value:-1e4},uRA:{value:new T.Vector4()},uCau:{value:0},uWd:{value:new T.Vector2()}};
const CAU=`uniform float uT,uWL,uCau;uniform vec4 uRA;
float jkCau(vec2 p){float t=uT*.55;mat2 m=mat2(.8,.6,-.6,.8);vec2 q=p*.62;float c=0.,a=1.;for(int i=0;i<3;i++){q=m*q*1.35+vec2(t*.35,-t*.28);vec2 w=q+vec2(sin(q.y*1.7+t),cos(q.x*1.5-t));c+=a*pow(1.-abs(sin(w.x)*.5+sin(w.y)*.5),7.);a*=.62;}return c;}
float jkRiver(vec2 p){vec2 d=p-uRA.xy;float L=length(uRA.zw);vec2 e=uRA.zw/max(L,.01);float s=dot(d,e);return step(0.,s)*step(s,L)*step(abs(dot(d,vec2(-e.y,e.x))),900.);}
`;
const patch=(m,key,{vp='',vm='',fp='',fm=''})=>{const old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old&&old.call(m,s,r);Object.assign(s.uniforms,U);if(vm){s.vertexShader=(vp+s.vertexShader).replace('#include <project_vertex>','#include <project_vertex>\n'+vm)}s.fragmentShader=(fp+s.fragmentShader).replace('#include <opaque_fragment>',fm+'\n#include <opaque_fragment>')};const pk=m.customProgramCacheKey();m.customProgramCacheKey=()=>'jk'+key;m.needsUpdate=true;return m};
let gritT;const grit=()=>{if(gritT)return gritT;const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N),H=new Float32Array(N*N).fill(.34),r=JK.rng(21);
  // stones pressed into tar, each a little dome
  for(let i=0;i<2600;i++){const x=r()*N,y=r()*N,R=1.4+r()*r()*4.2,h=.45+r()*.55;for(let a=-Math.ceil(R);a<=R;a++)for(let b=-Math.ceil(R);b<=R;b++){const q=(a*a+b*b)/(R*R);if(q>1)continue;const k=(((y+b|0)+N)%N)*N+((x+a|0)+N)%N;H[k]=Math.max(H[k],h*Math.sqrt(1-q)*.75+.25)}}
  for(let i=0;i<N*N;i++){const x=i%N,y=i/N|0,w=JK.fbm(x/32,y/32,3);d.data[i*4]=H[i]*255;d.data[i*4+1]=Math.max(0,Math.min(255,(.5+(.5+.5*Math.sin(x/N*6.283*2+Math.sin(y/N*6.283)*2)*Math.sin(y/N*6.283*3))*.0+(w-.5)*1.6)*255));d.data[i*4+2]=r()*255;d.data[i*4+3]=255}
  g.putImageData(d,0,0);gritT=new T.CanvasTexture(c);gritT.colorSpace=T.NoColorSpace;gritT.wrapS=gritT.wrapT=T.RepeatWrapping;gritT.anisotropy=8;return gritT};
const WP={vp:'varying vec3 vWP;\n',vm:'{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWP=(modelMatrix*q).xyz;}'};
JK.fx={U,
  // light shining through leaves, grass and flags when you look towards the sun
  leaf:m=>patch(m,'leaf'+(m.alphaTest||0)+(m.vertexColors?1:0),{fm:`#if NUM_DIR_LIGHTS > 0
{vec3 V=normalize(vViewPosition),L=directionalLights[0].direction;float b=pow(clamp(dot(-V,normalize(L+normal*.25)),0.,1.),2.6),w=clamp(dot(-normal,L)*.5+.5,0.,1.)*.16;outgoingLight+=diffuseColor.rgb*vec3(1.05,1.12,.55)*directionalLights[0].color*(b*.62+w*.32);}
#endif`}),
  // thin bright edge on the bike and rider
  rim:m=>patch(m,'rim'+m.type,{fm:`{float f=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.6);vec3 c=vec3(.2);
#if NUM_HEMI_LIGHTS > 0
c=hemisphereLights[0].skyColor*(.45+.55*clamp(dot(normal,hemisphereLights[0].direction)*.5+.5,0.,1.));
#endif
#if NUM_DIR_LIGHTS > 0
c+=directionalLights[0].color*pow(clamp(dot(-normalize(vViewPosition),directionalLights[0].direction)*.5+.5,0.,1.),3.)*.8;
#endif
outgoingLight+=c*f*(.07+.32*dot(diffuseColor.rgb,vec3(.3333)))+c*f*.05;}`}),
  road:m=>{const q=patch(m,'road',{...WP,fp:'varying vec3 vWP;uniform sampler2D uRef;uniform mat4 uRM;uniform float uRoad;\n',fm:`if(uRoad>.001){vec4 q=uRM*vec4(vWP,1.);vec3 V=normalize(vViewPosition);float g=clamp(1.-roughnessFactor*1.25,0.,1.),f=.04+.96*pow(1.-clamp(dot(normal,V),0.,1.),4.2);vec2 o=(normal.xy-normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz).xy)*.10;vec2 p=q.xy/q.w+o;vec3 r=vec3(0.);for(int i=0;i<4;i++)r+=min(texture2D(uRef,p+vec2(0.,float(i)*.012*(1.-g))).rgb,vec3(3.));outgoingLight=mix(outgoingLight,r*.25,clamp(f*(.18+g*.95),0.,.86)*uRoad);}`});const o=q.onBeforeCompile;q.onBeforeCompile=(s,r)=>{o.call(q,s,r);s.uniforms.uGrit={value:grit()};
    s.fragmentShader='uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
vec2 gU=vec2(vMapUv.x*7.,vMapUv.y*12.);float gK=smoothstep(46.,3.,length(vViewPosition));vec4 gr=texture2D(uGrit,gU),g2=texture2D(uGrit,gU*.23+.31);diffuseColor.rgb*=mix(1.,.50+gr.r*1.0,gK*.62)*(.84+.32*g2.g);`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{float u=vMapUv.x,tk=smoothstep(.055,.0,min(min(abs(u-.215),abs(u-.325)),min(abs(u-.675),abs(u-.785))));roughnessFactor*=mix(1.,.80,tk)*mix(1.,.72+gr.g*.5,gK);}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(gK>.01){vec2 e=vec2(1./256.,0.);float hx=texture2D(uGrit,gU+e.xy).r-gr.r,hy=texture2D(uGrit,gU+e.yx).r-gr.r;vec3 rx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),rz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);normal=normalize(normal-(rx*hx+rz*hy)*.55*gK);}`)};return q},
  // shaded cracks, rough and shiny parts, metal: read from one picture
  orm:m=>{const old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old&&old.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\niblIrradiance*=.12;\n#endif')};m.customProgramCacheKey=()=>'jkorm';return m},
  water:m=>patch(m,'water',{...WP,fp:'varying vec3 vWP;uniform sampler2D uRef;uniform mat4 uRM;uniform float uSea;\n'+CAU,fm:`{vec3 V=normalize(vViewPosition);float f=.03+.97*pow(1.-clamp(dot(normal,V),0.,1.),5.);if(uSea>.001){vec4 q=uRM*vec4(vWP,1.);vec2 o=(normal.xy-normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz).xy)*.16;outgoingLight=mix(outgoingLight,min(texture2D(uRef,q.xy/q.w+o).rgb,vec3(3.)),clamp(f*1.05,0.,.92)*uSea);}
float n=length(vViewPosition);
#if NUM_DIR_LIGHTS > 0
outgoingLight+=directionalLights[0].color*vec3(.55,.8,.72)*jkCau(vWP.xz)*uCau*.085*(1.-f)*exp(-n*.022);
#endif
diffuseColor.a=mix(.70,1.,clamp(f*1.6+n*.012,0.,1.));}`}),
  wet:m=>patch(m,'cau'+m.type+(m.map?1:0),{...WP,fp:'varying vec3 vWP;\n'+CAU,fm:`if(uCau>.001&&vWP.y<uWL+2.6&&jkRiver(vWP.xz)>.5){float h=vWP.y-uWL,k=h<0.?exp(h*.35):(1.-h/2.6)*.55;
#if NUM_DIR_LIGHTS > 0
outgoingLight+=diffuseColor.rgb*directionalLights[0].color*jkCau(vWP.xz+vWP.yy*vec2(.7,.4))*uCau*k*.62;
#endif
}`})};

/* ---------- picture passes ---------- */
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',HEAD=`precision highp float;varying vec2 vU;uniform sampler2D tD;uniform mat4 uIP;uniform vec2 uPx;
vec3 vp(vec2 u){float d=texture2D(tD,u).x;vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
class Post{
  constructor(R){this.R=R;this.ok=R.capabilities.isWebGL2&&(R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float'));this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new T.Scene();this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);const M=(f,u,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,...o});const v=x=>({value:x});
    this.ao=M(HEAD.replace('vec3 vp(vec2 u){','vec3 vp(vec2 u){u=(floor(u/uPx)+.5)*uPx;')+`uniform float uSc;uniform float uN;void main(){vec2 vU=(floor(vU/uPx+.01)+.5)*uPx;float d=texture2D(tD,vU).x;if(d>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(vU);if(-p.z>110.){gl_FragColor=vec4(1.);return;}
      vec3 r=vp(vU+vec2(uPx.x,0.))-p,l=p-vp(vU-vec2(uPx.x,0.)),u=vp(vU+vec2(0.,uPx.y))-p,b=p-vp(vU-vec2(0.,uPx.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(u.z)<abs(b.z)?u:b,n=normalize(cross(dx,dy));
      float R0=clamp(-p.z*.16,.10,1.1),a=ign(gl_FragCoord.xy)*6.2832,o=0.;float s=R0*uSc/max(-p.z,.15);s=min(s,.16);
      for(int i=0;i<18;i++){if(float(i)>=uN)break;float t=(float(i)+.5)/uN,g=float(i)*2.39996+a;vec2 q=vU+vec2(cos(g),sin(g)*uPx.y/uPx.x)*s*t;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 w=vp(q)-p;float L=length(w);o+=max(0.,dot(w/max(L,1e-4),n)-.12)*smoothstep(R0*1.6,R0*.25,L);}
      float k=clamp(1.-o/uN*2.5,0.,1.);gl_FragColor=vec4(mix(k,1.,smoothstep(60.,110.,-p.z)));}`,{tD:v(null),uIP:v(new T.Matrix4()),uPx:v(new T.Vector2()),uSc:v(1),uN:v(12)});this.lv=2;
    this.fog=M('#include <packing>\n'+HEAD+`uniform mat4 uCW,uSM;uniform sampler2D tS;uniform vec3 uSun,uSc,uAm,uHP,uHD,uHC;uniform float uD,uB,uF,uT,uSh,uWind,uVb,uVf,uVd,uMs;
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 p=vp(vU);float L=length(p);vec3 o=uCW[3].xyz,d=mat3(uCW)*(p/L);float E=min(L,170.);const int N=14;float j=ign(gl_FragCoord.xy),T0=1.;vec3 S=vec3(0.);float mu=dot(d,uSun),ph=.10+.9*pow(clamp(mu*.5+.5,0.,1.),9.);float pt=0.;
      for(int i=0;i<N;i++){float a=(float(i)+j)/float(N),t=E*a*a,dt=t-pt;pt=t;if(dt<=0.)continue;vec3 w=o+d*t;float y=max(w.y-uB,0.),m=uD*exp(-y*uF)*(.35+1.3*n3(w*vec3(.055,.11,.055)+vec3(uT*uWind,0.,uT*uWind*.6)));float lit=1.;if(uSh>.5){vec4 c=uSM*vec4(w,1.);c.xyz/=c.w;if(all(greaterThan(c.xyz,vec3(0.)))&&all(lessThan(c.xyz,vec3(1.))))lit=step(c.z-.002,unpackRGBAToDepth(texture2D(tS,c.xy)));}
        vec3 c=uSc*ph*lit+uAm;vec3 h=w-uHP;float hd=length(h);c+=uHC*smoothstep(.80,.97,dot(h/max(hd,.01),uHD))/(1.+hd*hd*.035);float e=exp(-m*dt);S+=T0*(1.-e)*c;T0*=e;}
      // thin air above, thick air below: fog that fills the valleys
      {float a=30.,b=min(L,4200.),k=d.y*uVf,h0=uVd*exp(clamp(-(o.y-uVb)*uVf,-8.,3.)),I=abs(k)<1e-5?h0*(b-a):h0*(exp(clamp(-k*a,-9.,9.))-exp(clamp(-k*b,-9.,9.)))/k;if(b>a){vec3 q=o+d*min(b,900.);I*=.55+.9*n3(q*vec3(.006,.02,.006)+vec3(uT*.012,0.,uT*.008));float e=max(exp(-max(I,0.)),L>4000.?mix(.45,.10,uMs):.10);S+=T0*(1.-e)*(uSc*ph*.75+uAm*1.12);T0*=e;}}
      gl_FragColor=vec4(S,T0);}`,{tD:v(null),tS:v(null),uIP:v(new T.Matrix4()),uPx:v(new T.Vector2()),uCW:v(new T.Matrix4()),uSM:v(new T.Matrix4()),uSun:v(new T.Vector3()),uSc:v(new T.Vector3()),uAm:v(new T.Vector3()),uHP:v(new T.Vector3()),uHD:v(new T.Vector3()),uHC:v(new T.Vector3()),uD:v(0),uB:v(0),uF:v(.08),uT:v(0),uSh:v(0),uWind:v(.25),uVb:v(0),uVf:v(.02),uVd:v(0),uMs:v(0)});
    this.hi=M(`varying vec2 vU;uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)s+=min(texture2D(tC,vU+(vec2(x,y)-.5)*uPx*2.).rgb,vec3(12.));s*=.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(1.0,2.2,l),1.);}`,{tC:v(null),uPx:v(new T.Vector2())});
    this.bl=M(`varying vec2 vU;uniform sampler2D tC;uniform vec2 uDir;void main(){vec3 s=texture2D(tC,vU).rgb*.20;for(int i=1;i<5;i++){float w=i==1?.17:i==2?.12:i==3?.075:.035;vec2 o=uDir*float(i)*1.4;s+=(texture2D(tC,vU+o).rgb+texture2D(tC,vU-o).rgb)*w;}gl_FragColor=vec4(s,1.);}`,{tC:v(null),uDir:v(new T.Vector2())});
    this.out=M(`varying vec2 vU;uniform sampler2D tC,tD,tA,tF,tB;uniform vec2 uHx;uniform float uAO,uFg;
      void main(){vec4 c=texture2D(tC,vU);float d=texture2D(tD,vU).x;bool sky=d>=.99999;vec3 k=c.rgb;if(!sky&&uAO>0.){float a=0.;for(int y=0;y<3;y++)for(int x=0;x<3;x++)a+=texture2D(tA,vU+(vec2(x,y)-1.)*uHx*.9).r;a/=9.;k*=mix(1.,a,uAO);}
      k+=texture2D(tB,vU).rgb*.85;vec3 S=vec3(0.);float t=1.;if(uFg>0.){vec4 f=vec4(0.);for(int y=0;y<3;y++)for(int x=0;x<3;x++)f+=texture2D(tF,vU+(vec2(x,y)-1.)*uHx*1.1);f/=9.;S=f.rgb;t=f.a;}
      if(sky){gl_FragColor=vec4(k*t+S*.55,1.);}else{gl_FragColor=vec4(k*t+S,1.);
      #include <tonemapping_fragment>
      }
      #include <colorspace_fragment>
      }`,{tC:v(null),tD:v(null),tA:v(null),tF:v(null),tB:v(null),uHx:v(new T.Vector2()),uAO:v(.9),uFg:v(1)},{toneMapped:true})}
  size(w,h,q){w=max(2,w|0);h=max(2,h|0);if(this.w===w&&this.h===h&&this.Q===q)return;this.free();this.w=w;this.h=h;this.Q=q;const H={type:T.HalfFloatType,depthBuffer:false};this.c=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:q>2?4:2});this.c.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);const a=w>>1,b=h>>1;this.aoSize();this.f=new T.WebGLRenderTarget(a,b,H);this.b1=new T.WebGLRenderTarget(w>>2,h>>2,H);this.b2=new T.WebGLRenderTarget(w>>2,h>>2,H)}
  // ambient occlusion by step: 0 rough and small, 1 light, 2 full, 3 extra fine
  aoSize(){const k=[.34,.5,.5,.75][this.lv],a=Math.max(2,this.w*k|0),b=Math.max(2,this.h*k|0);if(this.a&&this.a.width===a&&this.a.height===b)return;if(this.a)this.a.dispose();this.a=new T.WebGLRenderTarget(a,b,{depthBuffer:false})}
  ao_(lv){lv=Math.max(0,Math.min(3,lv));if(lv===this.lv)return;this.lv=lv;if(this.c)this.aoSize()}
  free(){for(const k of['a','f','b1','b2']){this[k]&&this[k].dispose();this[k]=null}if(this.c){this.c.depthTexture.dispose();this.c.dispose()}this.c=null}
  pass(m,t){this.q.material=m;this.R.setRenderTarget(t);this.R.render(this.sc,this.cam)}
  render(scene,cam,o){const R=this.R,D=this.c.depthTexture,sm=R.shadowMap.autoUpdate;R.setRenderTarget(this.c);R.render(scene,cam);R.shadowMap.autoUpdate=false;const px=(m,t)=>{const u=m.uniforms;u.tD.value=D;u.uIP.value.copy(cam.projectionMatrixInverse);u.uPx.value.set(1/this.w,1/this.h)};
    px(this.ao);this.ao.uniforms.uSc.value=cam.projectionMatrix.elements[0]*.5;this.ao.uniforms.uN.value=[6,8,12,18][this.lv];this.pass(this.ao,this.a);const f=this.fog.uniforms,fg=o.fog.d>1e-5;if(fg){px(this.fog);f.uCW.value.copy(cam.matrixWorld);const s=o.sun.shadow;f.uSh.value=this.Q>2&&s.map&&o.sun.castShadow?1:0;f.tS.value=s.map?s.map.texture:null;f.uSM.value.copy(s.matrix);f.uSun.value.copy(o.dir);f.uD.value=o.fog.d;f.uB.value=o.fog.base;f.uF.value=o.fog.fall;f.uWind.value=o.fog.wind;f.uVb.value=o.fog.vb;f.uVf.value=o.fog.vf;f.uVd.value=o.fog.vd;f.uMs.value=o.fog.ms||0;f.uT.value=o.t;f.uSc.value.set(o.sun.color.r,o.sun.color.g,o.sun.color.b).multiplyScalar(o.sun.intensity*o.fog.sun);f.uAm.value.set(o.amb.r,o.amb.g,o.amb.b).multiplyScalar(o.fog.amb);f.uHP.value.copy(o.head.position);f.uHD.value.copy(o.head.target.position).sub(o.head.position).normalize();const h=o.hc||[0,0,0];f.uHC.value.set(h[0],h[1],h[2]);this.pass(this.fog,this.f)}
    this.hi.uniforms.tC.value=this.c.texture;this.hi.uniforms.uPx.value.set(1/this.w,1/this.h);this.pass(this.hi,this.b1);for(let i=1;i<3;i++){this.bl.uniforms.tC.value=this.b1.texture;this.bl.uniforms.uDir.value.set(i/this.b1.width,0);this.pass(this.bl,this.b2);this.bl.uniforms.tC.value=this.b2.texture;this.bl.uniforms.uDir.value.set(0,i/this.b1.height);this.pass(this.bl,this.b1)}
    const u=this.out.uniforms;u.tC.value=this.c.texture;u.tD.value=D;u.tA.value=this.a.texture;u.tF.value=this.f.texture;u.tB.value=this.b1.texture;u.uHx.value.set(1/this.a.width,1/this.a.height);u.uFg.value=fg?1:0;this.pass(this.out,null);R.shadowMap.autoUpdate=sm}
}
JK.Post=Post;
/* ---------- planar reflection: draws the scene upside down through the road or water surface ---------- */
class Mirror{constructor(R){this.R=R;this.cam=new T.PerspectiveCamera();this.rt=null;this.pl=new T.Plane();this.v=new T.Vector3();this.n=new T.Vector3();this.p=new T.Vector3()}
  render(scene,cam,point,normal,w,h,hide){if(!this.rt||this.rt.width!==w||this.rt.height!==h){this.rt&&this.rt.dispose();this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType});U.uRef.value=this.rt.texture}const c=this.cam,n=this.n.copy(normal),refl=q=>q.addScaledVector(n,-2*(q.dot(n)-point.dot(n))),rd=q=>q.addScaledVector(n,-2*q.dot(n));
    c.position.setFromMatrixPosition(cam.matrixWorld);if((c.position.dot(n)-point.dot(n))<.05)return false;const look=new T.Vector3(0,0,-1).transformDirection(cam.matrixWorld),up=new T.Vector3(0,1,0).transformDirection(cam.matrixWorld);refl(c.position);rd(look);rd(up);c.up.copy(up);c.lookAt(look.add(c.position));c.near=cam.near;c.far=900;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
    U.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl=this.pl.setFromNormalAndCoplanarPoint(n,this.p.copy(point).addScaledVector(n,-.03)).applyMatrix4(c.matrixWorldInverse),q=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=c.projectionMatrix.elements,z=new T.Vector4((Math.sign(q.x)+e[8])/e[0],(Math.sign(q.y)+e[9])/e[5],-1,(1+e[10])/e[14]);q.multiplyScalar(2/q.dot(z));e[2]=q.x;e[6]=q.y;e[10]=q.z+1;e[14]=q.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const R=this.R,a=R.shadowMap.autoUpdate,on=hide.map(o=>o&&o.visible);hide.forEach(o=>o&&(o.visible=false));R.shadowMap.autoUpdate=false;const t=R.getRenderTarget(),kr=U.uRoad.value,ks=U.uSea.value;U.uRoad.value=U.uSea.value=0;U.uRef.value=this.blank||(this.blank=new T.DataTexture(new Uint8Array(4),1,1));this.blank.needsUpdate=this.blank.version===0;R.setRenderTarget(this.rt);R.clear();R.render(scene,c);R.setRenderTarget(t);U.uRef.value=this.rt.texture;U.uRoad.value=kr;U.uSea.value=ks;R.shadowMap.autoUpdate=a;hide.forEach((o,i)=>o&&(o.visible=on[i]));return true}}
JK.Mirror=Mirror;
/* ---------- exhaust glow and flame: follows revs, load and pops ---------- */
const EX={Ninja400:[[.226,.516,.795]],Classic350:[[.148,.165,1.05]],R1:[[.213,.576,.728]],ZX10R:[[.165,.49,.688],[.165,.405,.69]],S1000RR:[[.214,.602,.80]],PanigaleV4:[[.125,.228,.35],[-.125,.228,.35]],Hayabusa:[[.246,.562,1.095],[-.246,.562,1.095]],H2R:[[.205,.403,.505]],...JK.bikes2.ex};JK.exAt=id=>EX[id];
// where the holes are right now: the bike's own, or those of a fitted pipe
JK.pipesAt=id=>{const L=EX[id]||[],o=[];for(const t of L)if(!o.some(q=>q[0]*t[0]>0))o.push(t);return o.map(([x,y,z])=>{const s=Math.sign(x)||1;return[x+s*.012,y+.004,z+.030]})};
JK.exNow=(id,m)=>!m||!m.ex?EX[id]||[]:m.ex===3?JK.pipesAt(id).flatMap(([x,y,z])=>[[x,y+.051,z+.008],[x,y-.051,z-.008]]):JK.pipesAt(id);
/* fire and sparks: every flame lick and spark is its own particle */
const FIRE_V=`attribute vec4 iP;attribute vec4 iV;attribute vec3 iK;varying vec2 vU;varying vec3 vK;varying float vA;
void main(){vU=position.xy;vK=iK;vA=iP.w;vec4 c=modelViewMatrix*vec4(iP.xyz,1.);vec3 v=(modelViewMatrix*vec4(iV.xyz,0.)).xyz;float l=length(v.xy),e=l/max(length(v),1e-4);vec2 d=l>1e-4?v.xy/l:vec2(0.,1.);vec2 q=position.xy*iV.w;q.y*=1.+1.15*e;c.xy+=d*q.y+vec2(d.y,-d.x)*q.x;gl_Position=projectionMatrix*c;}`;
const FIRE_F=`varying vec2 vU;varying vec3 vK;varying float vA;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 o=vec2(vK.x*37.,vK.x*91.);vec2 w=vU*1.5+o+vec2(0.,-vA*2.2);w+=.55*vec2(ns(w*1.3+7.),ns(w*1.3+31.));float n=ns(w*1.6)*.55+ns(w*3.4)*.3+ns(w*7.)*.15;
float r=length(vU*vec2(1.+.45*vU.y,1.));float m=1.-r;float a=smoothstep(0.,.24,m*1.3-(1.-n)*(.5+1.25*vA));if(a<.004)discard;
float hot=clamp(a*(1.1-vA*1.05)*(.4+.6*m)+.55*(n-.36),0.,1.);
vec3 c=mix(vec3(.28,.018,.002),vec3(1.25,.2,.006),smoothstep(.1,.5,hot));c=mix(c,vec3(2.3,.78,.04),smoothstep(.48,.78,hot));c=mix(c,vec3(3.1,1.9,.55),smoothstep(.82,1.05,hot));
vec3 b=mix(vec3(.03,.05,.5),vec3(.75,.5,2.5),hot);c=mix(c,b,vK.y*(1.-smoothstep(.1,.5,vA)));
float s=smoothstep(.62,1.,vA);c=mix(c,vec3(.035,.03,.028),s*.9);a*=mix(.55,.1,s)*vK.z*(1.-smoothstep(.85,1.,vA));
gl_FragColor=vec4(c*a,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const SPK_V=`attribute vec4 iP;attribute vec4 iV;attribute vec3 iK;varying vec2 vU;varying float vA,vB;
void main(){vU=position.xy;vA=iP.w;vB=iK.x;vec4 a=modelViewMatrix*vec4(iP.xyz,1.),b=modelViewMatrix*vec4(iP.xyz-iV.xyz*iK.z,1.);vec2 d=a.xy/max(-a.z,.05)-b.xy/max(-b.z,.05);float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);float w=max(iV.w,-a.z*.0011);vec4 c=mix(b,a,position.y*.5+.5);c.xy+=(vec2(d.y,-d.x)*position.x+d*position.y)*w;gl_Position=projectionMatrix*c;}`;
const SPK_F=`varying vec2 vU;varying float vA,vB;
void main(){float x=1.-abs(vU.x),y=vU.y*.5+.5;float a=x*x*mix(.12,1.,y*y)*smoothstep(1.,.93,abs(vU.y));vec3 c=mix(vec3(9.,6.6,3.6),vec3(7.,2.7,.42),smoothstep(0.,.45,vA));c=mix(c,vec3(2.4,.32,.03),smoothstep(.45,1.,vA));a*=vB*(1.-smoothstep(.8,1.,vA));gl_FragColor=vec4(c*a,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
class Bits{constructor(n,v,f){this.n=n;this.i=0;this.live=0;this.p=Array.from({length:n},()=>({t:9,L:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:1,b:1,c:1,s:.1}));const g=this.g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const at=(k,s)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a};this.P=at('iP',4);this.V=at('iV',4);this.K=at('iK',3);g.instanceCount=0;
  const m=this.m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:v,fragmentShader:f,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));m.frustumCulled=false;m.renderOrder=6;m.updateMatrixWorld=function(){this.matrixWorld.makeTranslation(this.position.x,this.position.y,this.position.z)}}
  add(){const q=this.p[this.i];this.i=(this.i+1)%this.n;q.t=0;return q}
  put(j,q,x,y,z,vx,vy,vz,s,k3){const a=this.P.array,b=this.V.array,c=this.K.array;a[j*4]=x;a[j*4+1]=y;a[j*4+2]=z;a[j*4+3]=q.t/q.L;b[j*4]=vx;b[j*4+1]=vy;b[j*4+2]=vz;b[j*4+3]=s;c[j*3]=q.a;c[j*3+1]=q.b;c[j*3+2]=k3}
  done(j){this.g.instanceCount=j;this.m.visible=j>0;this.P.needsUpdate=this.V.needsUpdate=this.K.needsUpdate=true}}
JK.sparkBits=n=>new Bits(n,SPK_V,SPK_F);
const v3=new T.Vector3(),v4=new T.Vector3(),rn=(a,b)=>a+Math.random()*(b-a);
class Glow{
  // put the rings and flames on the holes; called again when a new pipe is fitted
  aim(){const bike=this.bike;for(const i of this.items||[])bike.body.remove(i.ring);const XX=JK.exNow(bike.id,bike.mods||JK.getMods(bike.own||bike.id));this.items=XX.map(p=>{const ring=new T.Mesh(new T.CircleGeometry(.04,24),new T.MeshBasicMaterial({color:0,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide}));ring.position.set(p[0],p[1],p[2]+.004);bike.body.add(ring);const low=p[2]<.6;return{p:new T.Vector3(...p),d:new T.Vector3(Math.sign(p[0])*(low?.42:.08),low?.1:.16,1).normalize(),ring}});if(this.l&&XX[0])this.l.position.set(XX[0][0]*1.4,XX[0][1]+.05,XX[0][2]+.4)}
constructor(bike,me){this.b=bike;this.h=0;this.f=0;this.k=0;this.cf=0;this.cs=0;this.me=me;this.last=null;this.v=new T.Vector3();const S=bike.id==='H2R'?1:0;this.S=S;
  this.bike=bike;this.aim();
  this.fire=new Bits((me?90:36)*max(1,this.items.length),FIRE_V,FIRE_F);this.spk=new Bits(me?320:90,SPK_V,SPK_F);this.spk.m.renderOrder=7;bike.root.add(this.fire.m,this.spk.m);
  if(me&&this.items.length){this.l=new T.PointLight(0xff7a30,0,7,1.7);const p=JK.exNow(bike.id,bike.mods||JK.getMods(bike.own||bike.id))[0];this.l.position.set(p[0]*1.4,p[1]+.05,p[2]+.4);bike.body.add(this.l)}}
  pop(k=1){this.f=max(this.f,k*rn(.5,1)*(this.S?1.25:1));this.burst=k}
  lick(q,a,big){const o=this.fire.add(),sp=rn(2.4,4.2)*(.6+.6*a),j=.035+.05*a;o.x=q.p.x+rn(-.012,.012);o.y=q.p.y+rn(-.012,.012);o.z=q.p.z+rn(0,.05);o.vx=(q.d.x+rn(-j,j)*1.6)*sp;o.vy=(q.d.y+rn(-j,j)*1.6)*sp;o.vz=q.d.z*sp;o.L=rn(.035,.095)*(.6+.5*a);o.s=rn(.016,.03)*(.7+.45*a);o.a=Math.random();o.b=this.S?rn(.7,1):rn(.45,.95);o.c=big?1:.8}
  spark(q,a){const o=this.spk.add(),sp=rn(2.5,9)*(.6+.6*a),c=rn(.08,.42);v3.copy(q.p);this.b.body.localToWorld(v3).sub(this.o);v4.set(q.d.x+rn(-c,c),q.d.y+rn(-c,c)*.9+.06,q.d.z).normalize().multiplyScalar(sp);v4.applyQuaternion(this.q);o.x=v3.x+this.o.x;o.y=v3.y+this.o.y;o.z=v3.z+this.o.z;o.vx=v4.x+this.v.x*.86;o.vy=v4.y+this.v.y;o.vz=v4.z+this.v.z*.86;o.L=rn(.15,.45);o.s=rn(.0022,.0048);o.a=rn(.7,1.3);o.b=0;o.w=rn(20,70)}
  update(e,redline,dt,slope=0){if(!this.items.length||!(dt>0))return;const B=this.b,rt=B.root;rt.updateMatrixWorld(true);const o=this.o||(this.o=new T.Vector3());o.setFromMatrixPosition(rt.matrixWorld);this.q=B.body.getWorldQuaternion(this.q||new T.Quaternion());
  if(this.last){v3.copy(o).sub(this.last).divideScalar(dt);if(v3.length()>140)v3.copy(this.v);this.v.lerp(v3,.5)}else this.last=new T.Vector3();this.last.copy(o);
  const rev=e.running?clamp((e.rpm/redline-.42)/.58,0,1):0;this.h=damp(this.h,rev*(.4+.6*max(e.load,.3)),rev>this.h?3.5:3,dt);if(e.limitHit>0&&Math.random()<dt*7)this.pop(.6);this.f=max(0,this.f-dt*11);
  this.k=damp(this.k,this.k>.5?(Math.random()<dt*14?rn(.2,.8):1):(Math.random()<dt*22?1:.35),18,dt);
  const h=this.h,a=this.f,n=this.items.length,mul=this.me?1:.4;
  if(a>.06){this.cf+=dt*(170+130*a)*mul;let c=min(this.cf|0,40);this.cf-=c;for(const q of this.items)for(let i=0;i<c;i++){this.lick(q,a,this.f>.4);const l=this.fire.p[(this.fire.i+this.fire.n-1)%this.fire.n];l.t=Math.random()*dt;l.x+=l.vx*l.t;l.y+=l.vy*l.t;l.z+=l.vz*l.t}}
  if(this.burst){this.burst=0;const c=Math.random()<.3?1+rn(0,3)|0:0;for(let i=0;i<c;i++)this.spark(this.items[i%n],1)}
  /* flames live in the bike's space so they stay on the pipe at any speed */
  let j=0;const M=B.body.matrixWorld,wind=min(this.v.length(),45)*.09;for(const m of[this.fire.m,this.spk.m])m.position.copy(o);
  for(const p of this.fire.p){if((p.t+=dt)>=p.L)continue;const dr=Math.exp(-dt*3.4);p.vx*=dr;p.vy=p.vy*dr+2.6*dt;p.vz=p.vz*dr+wind*dt*6;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;v3.set(p.x,p.y,p.z).applyMatrix4(M).sub(o);v4.set(p.vx,p.vy,p.vz).applyQuaternion(this.q);const u=p.t/p.L;this.fire.put(j++,p,v3.x,v3.y,v3.z,v4.x,v4.y,v4.z,p.s*(1+2.3*Math.sqrt(u)),p.c*min(1,.45+u*5))}this.fire.done(j);
  /* sparks fall, bounce off the road and burn out */
  j=0;const fx=-sin(rt.rotation.y),fz=-cos(rt.rotation.y);for(const p of this.spk.p){if((p.t+=dt)>=p.L)continue;const dr=Math.exp(-dt*1.1);p.vx*=dr;p.vz*=dr;p.vy=p.vy*dr-9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const gy=o.y+.012+slope*((p.x-o.x)*fx+(p.z-o.z)*fz);if(p.y<gy){p.y=gy;p.vy=abs(p.vy)*rn(.25,.55);p.vx=p.vx*.72+rn(-.7,.7);p.vz=p.vz*.72+rn(-.7,.7)}const tw=.65+.6*abs(sin(p.t*p.w+p.s*9e3)),bb=p.a;p.a=bb*tw;this.spk.put(j++,p,p.x-o.x,p.y-o.y,p.z-o.z,p.vx-this.v.x*.8,p.vy-this.v.y*.8,p.vz-this.v.z*.8,p.s,.02);p.a=bb}this.spk.done(j);
  for(const q of this.items)q.ring.material.color.setRGB(.3*h**3+.5*a,.05*h**4+.16*a,.05*a);if(this.l){this.l.color.setHex(this.S?0xc070ff:0xff7a30);this.l.intensity=a*(1.1+.8*this.k)*(.75+.5*Math.random())}}}
JK.Glow=Glow;
}
