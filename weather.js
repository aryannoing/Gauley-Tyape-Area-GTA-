// Mountain weather: fog banks that drift through the hills and rain that comes and goes.
// It is worked out from the clock and the place, so everybody in a lobby has the same weather without sending anything.
{
const T=THREE,{min,max,abs,floor,sin}=Math,{clamp,damp}=JK.util,R=JK.route,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const X=JK.wx={rain:0,wet:0,mist:0,see:1,say:'',T:780,now:()=>Date.now()/1000};
// one spell of weather every 13 minutes; about two in five bring a shower
X.cast=t=>{const n=floor(t/X.T),u=t/X.T-n,r=JK.rng(n*6151+17);r();if(r()>.42)return 0;const a=.08+r()*.22,l=.34+r()*.22,k=.35+.65*r();return k*ss(a,a+.07,u)*(1-ss(a+l,a+l+.10,u))};
// banks of fog about 300 to 900 m long that move slowly along the road
X.bank=(S,t,set)=>{const h=R.hill(S);if(set==='Clear'||h<.02&&set!=='Mist')return 0;const y=R.at(S).y,hi=.55+.45*ss(350,1100,y),n=JK.fbm(S/430+t*.011,t*.0023+3.7,3),m=ss(.34,.56,n+(set==='Mist'?.14:0));return clamp(m*hi*(h*.95+(1-h)*(set==='Mist'?.55:0)),0,1)};
let first=true,chk=0,tg={r:0,m:0};
X.jump=()=>{first=true};
X.tick=(dt,S,set,time,lamp)=>{if((chk-=dt)<=0||first){chk=.25;const t=X.now();tg.r=set==='Rain'?1:set==='Auto'?X.cast(t):0;tg.m=X.bank(S,t,set);if(tg.r>0&&R.hill(S)>.3)tg.m=max(tg.m,tg.r*.28);if(time!=='Day')tg.m=min(1,tg.m*1.12)}
  const k=first?1e3:1;X.rain=damp(X.rain,tg.r,.35*k,dt);X.mist=damp(X.mist,tg.m,.55*k,dt);if(X.mist<.004)X.mist=0;if(X.rain<.01&&!tg.r)X.rain=0;
  // the road gets wet in half a minute and dries in about a minute and a half
  X.wet=first?(tg.r>.04?1:0):clamp(X.wet+(X.rain>.04?dt/22:-dt/85),0,1);first=false;
  // how far the lamps let you see: high beam only lights up the fog in front of you, yellow fog lamps go under it
  const L=!lamp.on?.82:lamp.fog?1.55:lamp.high?.66:1.12;X.see=damp(X.see,1+(L-1)*ss(.12,.5,X.mist),3.2,dt)};
// metres you can see: n near, f far
X.dome=()=>dome;X.fog=(n,f)=>{const m=X.mist;if(m<=0&&X.rain<=0)return[n,f];const q=f+(min(f,620)-f)*X.rain,F=Math.exp(Math.log(q)*(1-m)+Math.log(min(q,98*X.see))*m);return[n*(1-max(m,X.rain*.7)),F]};
// the sky disappears in the fog too
let dome=null;X.sky=(scene,cam,col)=>{const a=max(X.mist,X.rain*.22);if(!dome){dome=new T.Mesh(new T.SphereGeometry(1,20,12),new T.ShaderMaterial({uniforms:{c:{value:new T.Color()},a:{value:0}},side:T.BackSide,transparent:true,depthWrite:false,vertexShader:'varying float y;void main(){y=normalize(position).y;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:'uniform vec3 c;uniform float a;varying float y;void main(){gl_FragColor=vec4(c,a*(1.-.72*smoothstep(.10,.95,y)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));dome.frustumCulled=false;dome.renderOrder=-5;scene.add(dome)}dome.visible=a>.01;if(!dome.visible)return;dome.position.copy(cam.position);dome.scale.setScalar(50);dome.material.uniforms.c.value.copy(col);dome.material.uniforms.a.value=min(1,a*1.25)};
}
