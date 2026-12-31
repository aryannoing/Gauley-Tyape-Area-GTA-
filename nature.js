// Scanned rock and grown plants for the roadside (rock, ferns, grass and ground pictures: Poly Haven, CC0).
{
let P=null;
JK.nature=small=>P||(P=JK.asset('nature').then(async buf=>{
  const T=THREE,n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,cut=(k,C)=>{const[a,l]=h.parts[k];return new C(buf.slice(o+a,o+a+l))},geo={};
  for(const k in h.geo){const[s,us]=h.geo[k],q=cut(k+'p',Int16Array),c=q.length/4,p=new Float32Array(c*3),cc=cut(k+'c',Uint8Array),col=new Float32Array(c*3),g=new T.BufferGeometry();for(let i=0;i<c;i++){for(let j=0;j<3;j++){p[i*3+j]=q[i*4+j]*s;col[i*3+j]=cc[i]/255*1.4}}
    const uv=cut(k+'u',Uint16Array),u=new Float32Array(uv.length);for(let i=0;i<u.length;i++)u[i]=uv[i]/65535*us;g.setAttribute('position',new T.BufferAttribute(p,3));const nr=cut(k+'n',Int8Array),nn=new Float32Array(c*3);for(let i=0;i<c;i++)for(let j=0;j<3;j++)nn[i*3+j]=nr[i*4+j]/127;g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(cut(k+'i',Uint16Array),1));g.computeBoundingSphere();const[nm,lv,t]=k.split('.');((geo[nm]||(geo[nm]={}))[lv]||(geo[nm][lv]={}))[t]=g}
  const pic=async(k,type,div=1)=>{const u=URL.createObjectURL(new Blob([cut('t_'+k,Uint8Array)],{type})),im=new Image();await new Promise((a,b)=>{im.onload=a;im.onerror=b;im.src=u});let s=im;if(div>1){s=document.createElement('canvas');s.width=im.width/div;s.height=im.height/div;s.getContext('2d').drawImage(im,0,0,s.width,s.height)}URL.revokeObjectURL(u);return s};
  const d=small?2:1,W=T.RepeatWrapping,mk=(im,srgb,wrap,an)=>{const t=new T.Texture(im);t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;if(wrap)t.wrapS=t.wrapT=W;t.anisotropy=an||4;t.needsUpdate=true;return t},J='image/jpeg';
  const[leaf,rock,rockn,bark]=await Promise.all([pic('leaf','image/webp',d),pic('rock',J,d),small?null:pic('rockn',J),pic('bark',J)]),gr={};for(const k of['litter','dirt','stones','grass'])gr[k]=await pic(k,J);
  return{geo,size:h.size,leaf:mk(leaf,1),rock:mk(rock,1),rockN:rockn&&mk(rockn,0),bark:mk(bark,1,1),pics:gr}}));
}
