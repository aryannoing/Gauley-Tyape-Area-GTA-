// Leaves out what a hill hides. Uses the lowest point of every 24 m square of the land as it is really drawn,
// so something is only called hidden when the ground on screen truly covers it, with a margin on top.
{
const T=THREE,C=24,key=(i,j)=>(i+4000)*8192+j+4000,v=new T.Vector3(),m=new T.Matrix4(),p=new T.Vector3();
JK.occGrid=()=>{const g=new Map();return{g,add(x,z,s,y){for(let i=Math.floor(x/C);i<=Math.floor((x+s-.01)/C);i++)for(let j=Math.floor(z/C);j<=Math.floor((z+s-.01)/C);j++){const k=key(i,j),o=g.get(k);if(o===undefined||y<o)g.set(k,y)}}}};
JK.Cull=class{
  constructor(){this.q=[];this.i=0;this.hid=new Set();this.near=110;this.ms=matchMedia('(pointer:coarse)').matches?.3:.45;this.on=true;this.f=0}
  // the tops of a sample of the things in one mesh, relative to its stretch of road
  static tops(o){const g=o.geometry,L=[];if(o.isInstancedMesh){if(!g.boundingBox)g.computeBoundingBox();const h=g.boundingBox.max.y,n=o.count,k=Math.max(1,n/40);for(let a=0;a<n;a+=k){o.getMatrixAt(a|0,m);const e=m.elements;L.push(e[12],e[13]+h*Math.hypot(e[4],e[5],e[6]),e[14])}}
    else{const a=g.attributes.position,n=a.count,k=Math.max(1,n/40);for(let b=0;b<n;b+=k){let y=-1e9,t=0;const e=Math.min(n,b+k|0),s=Math.max(1,(e-b)/12|0);for(let i=b|0;i<e;i+=s)if(a.getY(i)>y){y=a.getY(i);t=i}v.fromBufferAttribute(a,t).applyMatrix4(o.matrix);L.push(v.x,v.y,v.z)}}
    return new Float32Array(L)}
  blocked(ws,ex,ey,ez,x,y,z){const dx=x-ex,dz=z-ez,d=Math.hypot(dx,dz);if(d<this.near)return false;const st=18,n=(d-34)/st|0;
    for(let i=1;i<=n;i++){const t=i*st/d,X=ex+dx*t,Z=ez+dz*t,Y=ey+(y-ey)*t+2.2+i*st*.008;for(const w of ws){const h=w.occ.g.get(key(Math.floor((X-w.px)/C),Math.floor((Z-w.pz)/C)));if(h!==undefined){if(h>Y)return true;break}}}return false}
  hides(ws,e,r){const w=r.w,L=r.L||(r.L=JK.Cull.tops(r.o)),n=L.length/3;if(!n)return false;let k=r.k||0;for(let a=0;a<n;a++,k=(k+1)%n)if(!this.blocked(ws,e.x,e.y,e.z,L[k*3]+w.px,L[k*3+1]+2.2,L[k*3+2]+w.pz)){r.k=k;return false}return true} // the point seen last time is asked first
  set(r,h){if(r.h===h)return;r.h=h;r.o.layers.mask=h?0:1;h?this.hid.add(r):this.hid.delete(r)}
  clear(){for(const r of[...this.hid])this.set(r,false)}
  /** worlds: the stretches on show, each with cl = its list of things; e: the eye */
  tick(worlds,e){if(!this.on){if(this.hid.size)this.clear();return}const ws=[];let n=0;for(const w of worlds.values())if(w.cl&&w.occ){ws.push(w);n+=w.cl.length}
    if(n!==this.n||ws.length!==this.wn){this.n=n;this.wn=ws.length;this.q=[];for(const w of ws)for(const c of w.cl){const r=c.r||(c.r={o:c[0],w,s:0,h:false});this.q.push(r)}for(const r of[...this.hid])if(!this.q.includes(r))this.set(r,false)}
    const t0=performance.now(),q=this.q;let done=0;
    // things that are hidden now are asked again first, so they are back before you can see round the hill
    if(this.f++&1)for(const r of[...this.hid]){if(!this.hides(ws,e,r)){r.s=0;this.set(r,false)}else{this.hid.delete(r);this.hid.add(r)}if((++done&3)===0&&performance.now()-t0>this.ms*.7)break}
    for(let c=0;c<q.length;c++){const r=q[this.i=(this.i+1)%q.length];if(r.h)continue;if(this.hides(ws,e,r)){if(++r.s>1)this.set(r,true)}else r.s=0;if((c&3)===3&&performance.now()-t0>this.ms)break}}
};
}
